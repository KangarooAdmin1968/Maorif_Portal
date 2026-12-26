"""Назорат — per-school control data for the завуч / маориф tab.

Same read-only approach as the maorif reports: collect_* returns plain
JSON-friendly data (so a future quarter closure can freeze it) and the
template only renders what it gets. New sections get their own
collect_* function here and a card in the template.
"""
import calendar
import datetime
from collections import defaultdict

from django.db.models import Count, Min, Q

from .class_report import merged_quarter_marks
from .curriculum_hours import UNGRADED_SUBJECTS
from .exemptions import active_exemption_map
from .maorif_report import LEVELS, QUARTER_WORD_ORDINALS
from .models import ClassSubject, Grade, Student, StudentExemption, normalize_subject
from .movements import expected_student_ids
from .norm_pace import (ATTENDANCE_MARKS, PACE_BEHIND, PACE_CRITICAL,
                        PACE_EXEMPT, PACE_MET, PACE_UNGRADED,
                        absence_counts, norm_pace_context)
from .tajik_sort import name_key, sort_students
from .ungraded import _cs_teacher_names
from .utils import canonical_grade_rows, class_numeric_part

# Academic-year order: September..August; quarter bounds come from the
# official calendar in portal.academic_calendar.
ACADEMIC_MONTHS = (9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8)
MONTH_NAMES = {1: 'Январ', 2: 'Феврал', 3: 'Март', 4: 'Апрел',
               5: 'Май', 6: 'Июн', 7: 'Июл', 8: 'Август',
               9: 'Сентябр', 10: 'Октябр', 11: 'Ноябр', 12: 'Декабр'}


def attendance_period_options(ay):
    """[(value, label)] for the Давомат dropdown — months then quarters."""
    options = [(f'm{m}', f'{MONTH_NAMES[m]} {ay if m >= 9 else ay + 1}')
               for m in ACADEMIC_MONTHS]
    options += [(f'q{q}', f'Чоряки {QUARTER_WORD_ORDINALS[q]}')
                for q in (1, 2, 3, 4)]
    options += [('s1', 'Нимсолаи якум'), ('s2', 'Нимсолаи дуюм')]
    options.append(('all', f'Солона — соли таҳсили {ay}-{ay + 1}'))
    return options


def _month_bounds(year, month):
    start = datetime.date(year, month, 1)
    end = datetime.date(year, month, calendar.monthrange(year, month)[1])
    return start, end


def _period_bounds(period, ay, today):
    """'m9'..'m8' / 'q1'..'q4' / 's1'..'s2' / 'all' -> (start, end, label, value).

    Invalid/missing input falls back to the current calendar month.
    Semester 1 = Q1+Q2 including the winter break (break days attribute
    to the preceding quarter, exactly like the journal does); semester 2
    runs to the end of the academic year.
    """
    if period == 'all':
        return (datetime.date(ay, 9, 1), datetime.date(ay + 1, 8, 31),
                f'Солона {ay}-{ay + 1}', 'all')
    if period and period[0] == 's' and period[1:].isdigit():
        s = int(period[1:])
        if s in (1, 2):
            from .views import academic_year_quarter_windows
            w = academic_year_quarter_windows(ay)
            if s == 1:
                start, end = w[1][0], w[3][0] - datetime.timedelta(days=1)
            else:
                start, end = w[3][0], datetime.date(ay + 1, 8, 31)
            label = f'Нимсолаи {QUARTER_WORD_ORDINALS[s]}'
            return start, end, label, period
    if period and period[0] == 'm' and period[1:].isdigit():
        m = int(period[1:])
        if m in ACADEMIC_MONTHS:
            y = ay if m >= 9 else ay + 1
            start, end = _month_bounds(y, m)
            return start, end, f'{MONTH_NAMES[m]} {y}', period
    if period and period[0] == 'q' and period[1:].isdigit():
        q = int(period[1:])
        if q in (1, 2, 3, 4):
            from .views import academic_year_quarter_windows
            start, end = academic_year_quarter_windows(ay)[q]
            label = f'Чоряки {QUARTER_WORD_ORDINALS[q]}'
            return start, end, label, period
    m = today.month
    y = ay if m >= 9 else ay + 1
    start, end = _month_bounds(y, m)
    return start, end, f'{MONTH_NAMES[m]} {y}', f'm{m}'


def collect_attendance_control(school, period, today=None):
    """Per-class missed-lesson counts (Grade.attendance rows) for the
    chosen month or quarter; every attendance mark equals one lesson
    hour. All classes appear — zero rows stay visible so the завуч can
    confirm a class really had no absences.
    """
    from .views import academic_year_start  # local import avoids cycles

    ay = academic_year_start(today)
    today = today or datetime.date.today()
    start, end, label, value = _period_bounds(period, ay, today)

    counts = (Grade.objects
              .filter(student__school=school,
                      student__is_archived=False,
                      date__gte=start, date__lte=end,
                      attendance__in=('+', '-'))
              .values('student__class_name', 'attendance')
              .annotate(n=Count('id')))
    per_class = defaultdict(lambda: {'excused': 0, 'unexcused': 0})
    for row in counts:
        key = 'excused' if row['attendance'] == '+' else 'unexcused'
        per_class[row['student__class_name']][key] += row['n']

    class_names = set(
        Student.objects.filter(school=school)
        .exclude(class_name='').values_list('class_name', flat=True))
    classes = []
    totals = {'total': 0, 'excused': 0, 'unexcused': 0}
    for name in sorted(class_names,
                       key=lambda n: (class_numeric_part(n) or 0, n)):
        c = per_class[name]
        t = c['excused'] + c['unexcused']
        classes.append({'class_name': name, 'excused': c['excused'],
                        'unexcused': c['unexcused'], 'total': t})
        totals['excused'] += c['excused']
        totals['unexcused'] += c['unexcused']
        totals['total'] += t
    return {'period': value, 'period_label': label,
            'classes': classes, 'totals': totals}


ABSENCE_MIN_OPTIONS = (1, 3, 5, 10)


def collect_absence_students(school, period, min_hours=3, today=None):
    """Students with >= min_hours unexcused absences in the period —
    the 'skip list' the завуч asks parents about. Same period selector
    (month/quarter) as the attendance table."""
    from .views import academic_year_start  # local import avoids cycles

    ay = academic_year_start(today)
    today = today or datetime.date.today()
    start, end, label, value = _period_bounds(period, ay, today)
    rows = (Grade.objects
            .filter(student__school=school,
                    student__is_archived=False,
                    date__gte=start, date__lte=end,
                    attendance='-')
            .values('student__class_name', 'student__full_name')
            .annotate(n=Count('id'))
            .filter(n__gte=min_hours))
    rows = sorted(rows, key=lambda r: (
        class_numeric_part(r['student__class_name']) or 0,
        r['student__class_name'], -r['n'],
        name_key(r['student__full_name'])))
    return {'period': value, 'period_label': label, 'min': min_hours,
            'rows': [{'class_name': r['student__class_name'],
                      'name': r['student__full_name'], 'n': r['n']}
                     for r in rows]}


def collect_behavior_issues(school):
    """Students whose current conduct is below Намунавӣ (avg < 4.5).

    Replicates Student.behavior_status exactly — latest stored mark per
    subject, unmarked active class subjects counting as the default 5 —
    so the page never disagrees with the parent-facing student card.
    """
    latest_by_student = defaultdict(dict)
    for sid, subj, val in (Grade.objects
            .filter(student__school=school,
                    student__is_archived=False,
                    behavior_score__isnull=False)
            .order_by('-date', '-pk')
            .values_list('student_id', 'subject', 'behavior_score')):
        latest_by_student[sid].setdefault(normalize_subject(subj), val)

    class_subj = defaultdict(set)
    for cls, subj in (ClassSubject.objects
            .filter(school=school, is_active=True)
            .values_list('class_name', 'subject')):
        class_subj[cls].add(normalize_subject(subj))

    rows = []
    for st in (Student.objects.filter(school=school)
               .exclude(class_name='')):
        vals = dict(latest_by_student.get(st.id, {}))
        for s in class_subj.get(st.class_name, ()):
            vals.setdefault(s, 5)
        avg = sum(vals.values()) / len(vals) if vals else 5.0
        if avg >= 4.5:
            continue
        status = 'Қаноатбахш' if avg >= 3.0 else 'Ноқаноатбахш'
        rows.append({'class_name': st.class_name, 'name': st.full_name,
                     'avg': round(avg, 2), 'status': status})
    rows.sort(key=lambda r: (class_numeric_part(r['class_name']) or 0,
                             r['class_name'], r['avg'],
                             name_key(r['name'])))
    return {'rows': rows}


def collect_teacher_control(school, quarter, today=None):
    """Only class-subjects WITH a gap: allocated active subjects where
    fewer students have a journal mark (Grade.score) this quarter than
    are enrolled — i.e. the teacher has not graded everyone yet.

    Daily Grade rows are read, not QuarterGrade: the чорак mark is only
    entered at quarter close, so counting it would falsely show 0 for
    teachers who already work in the journal.
    """
    from .views import academic_year_start  # local import avoids cycles

    ay = academic_year_start(today)
    today = today or datetime.date.today()
    start, end, _, _ = _period_bounds(f'q{quarter}', ay, today)
    subjects = (ClassSubject.objects
                .filter(school=school, is_active=True)
                .select_related('teacher', 'allocated_teacher')
                .order_by('class_name', 'subject'))
    # Quarter-aware roster: students who joined after this quarter ended
    # are not counted — they could never hold a mark for it.
    expected = expected_student_ids(school.id, start, end)
    roster = {r['class_name']: r['n'] for r in
              Student.objects.filter(school=school, id__in=expected)
              .exclude(class_name='')
              .values('class_name').annotate(n=Count('id'))}
    # Exempt students (дар давлати дигар таҳсил мекунад) stay on the
    # roster but never count as a grading gap — subtract them from each
    # class's expected total.
    exempt_per_class = {r['student__class_name']: r['n'] for r in
                        StudentExemption.objects
                        .filter(student__school=school,
                                student_id__in=expected,
                                cancelled_at__isnull=True,
                                start_date__lte=today)
                        .exclude(end_date__lt=today)
                        .values('student__class_name')
                        .annotate(n=Count('student', distinct=True))}
    graded = {(r['student__class_name'], r['subject']): r['n'] for r in
              Grade.objects
              .filter(student__school=school,
                      student__is_archived=False,
                      date__gte=start, date__lte=end,
                      score__isnull=False)
              .values('student__class_name', 'subject')
              .annotate(n=Count('student', distinct=True))}

    rows = []
    for cs in subjects:
        if class_numeric_part(cs.class_name) not in LEVELS:
            continue  # grade-1 classes follow the sticker journal, not marks
        if normalize_subject(cs.subject) in UNGRADED_SUBJECTS:
            continue  # e.g. СОАТИ ТАРБИЯВӢ — no grades are required
        total = max(0, roster.get(cs.class_name, 0)
                    - exempt_per_class.get(cs.class_name, 0))
        got = min(graded.get(
            (cs.class_name, normalize_subject(cs.subject)), 0), total)
        if got >= total:
            continue  # fully graded — only the gaps are listed
        if cs.allocated_teacher_id:
            teacher_name = cs.allocated_teacher.full_name
        elif cs.teacher_id:
            teacher_name = (cs.teacher.get_full_name()
                            or cs.teacher.username)
        else:
            teacher_name = 'таъйин нашудааст'
        rows.append({
            'class_name': cs.class_name,
            'subject': cs.subject,
            'teacher': teacher_name,
            'graded': got,
            'total': total,
        })
    rows.sort(key=lambda r: (class_numeric_part(r['class_name']) or 0,
                             r['class_name'], r['subject']))
    return {'rows': rows, 'gaps': len(rows)}


def collect_grading_control(school, quarter, today=None):
    """Per-class grading control for one school + quarter.

    Two groups per class:
      * ungraded — students with NO quarter grade at all
      * low      — students whose quarter average sits in the 1-3 band

    Both derive from the same merged marks pass the reports use, so
    the numbers always agree with the А.Ҷ.Ч. exports.
    """
    from .views import (academic_year_start,  # local imports avoid cycles
                        academic_year_quarter_windows)

    ay = academic_year_start(today)
    q_start, q_end = academic_year_quarter_windows(ay)[quarter]
    # Roster is quarter-aware: a student who joined after this quarter
    # ended is not counted — they could never hold a mark for it.
    expected = expected_student_ids(school.id, q_start, q_end)
    students = {}
    per_class = defaultdict(lambda: {'total': 0, 'ungraded': [], 'low': []})
    for row in Student.objects.filter(school=school).values(
            'id', 'full_name', 'class_name'):
        if class_numeric_part(row['class_name']) not in LEVELS:
            continue
        if row['id'] not in expected:
            continue
        students[row['id']] = row
        per_class[row['class_name']]['total'] += 1

    # Same merged source the Ҳисобот prints: stored QuarterGrade rows
    # win, gaps take the journal's live Ҷ value — so a student whose
    # report shows quarter marks never lands in «нагирифтаанд».
    subjects = {normalize_subject(s) for s in ClassSubject.objects.filter(
        school=school, is_active=True).values_list(
        'subject', flat=True)} - UNGRADED_SUBJECTS
    marks = merged_quarter_marks(
        Student.objects.filter(school=school, id__in=expected),
        subjects, quarter, ay)
    sums = {sid: [sum(map(float, m.values())), len(m)]
            for sid, m in marks.items() if m}
    # Exempt students stay counted in totals but never land in the
    # ungraded/low lists — grading them is currently not required.
    exempt_ids = set(active_exemption_map(students.keys()))

    totals = {'total': 0, 'graded': 0, 'ungraded': 0, 'low': 0}
    for sid, st in students.items():
        cls = st['class_name']
        totals['total'] += 1
        if sid in exempt_ids:
            continue
        if sid not in sums:
            per_class[cls]['ungraded'].append(st['full_name'])
            totals['ungraded'] += 1
            continue
        totals['graded'] += 1
        total, count = sums[sid]
        avg = total / count
        if avg < 4:
            weak = sorted(
                ((subj, mark) for subj, mark in marks[sid].items()
                 if mark < 4),
                key=lambda sm: (sm[1], sm[0]))
            per_class[cls]['low'].append(
                {'name': st['full_name'], 'avg': round(avg, 2),
                 'weak': weak})
            totals['low'] += 1

    def sort_key(name):
        return (class_numeric_part(name), name)

    classes = [{'class_name': name, **per_class[name]}
               for name in sorted(per_class, key=sort_key)]
    for cls in classes:
        cls['ungraded'].sort(key=name_key)
        cls['low'].sort(key=lambda r: r['avg'])
    return {
        'quarter': quarter,
        'quarter_ordinal': QUARTER_WORD_ORDINALS.get(
            quarter, f'{quarter}-ум'),
        'academic_year': ay,
        'totals': totals,
        'classes': classes,
    }


def collect_norm_tree(school, today=None):
    """Омӯзгор → Синф/Фан → Хонанда norm-pace tree for the Назорат tab.

    Reuses the journals' own math: norm_pace_context consumes the scored
    quarter-row counts, which here come from ONE school-wide query
    bucketed by (student, subject) — never a per-class-subject query loop.
    Class order, teacher names and the graded-subject scope follow the
    same rules as collect_teacher_control.
    """
    from .views import _current_quarter_bounds  # local import avoids cycles

    today = today or datetime.date.today()
    q_start, q_end = _current_quarter_bounds(today)

    class_subjects = [
        cs for cs in (ClassSubject.objects
                      .filter(school=school, is_active=True)
                      .select_related('teacher', 'allocated_teacher')
                      .order_by('class_name', 'subject'))
        if class_numeric_part(cs.class_name) in LEVELS
        and normalize_subject(cs.subject) not in UNGRADED_SUBJECTS
    ]
    if not class_subjects:
        return {'teachers': [], 'indicators': {
            'ungraded': 0, 'behind': 0, 'met': 0, 'exempt': 0}}

    class_names = {cs.class_name for cs in class_subjects}
    subjects = {normalize_subject(cs.subject) for cs in class_subjects}
    students = sort_students(
        s for s in Student.objects.filter(school=school)
        .exclude(class_name='')
        if s.class_name in class_names
    )
    by_class = defaultdict(list)
    for st in students:
        by_class[st.class_name].append(st)

    exempt_map = active_exemption_map(s.id for s in students)

    # Official enrollment shares (Омад-рафт) — mid-quarter enrollees pace
    # against their own presence window, one batch query for the school.
    from .movements import enrollment_shares
    shares = enrollment_shares(
        [school.id], q_start, q_end, today=today,
        student_ids=[s.id for s in students])

    # One quarter-wide query — the same pool _journal_norm_status reads
    # per class-subject — bucketed by subject. Scored rows feed the real
    # grade counts; attendance '+'/'-' rows feed the "Иштирок накардан
    # дар дарс" credit map. Same dedup rules as the journals.
    subject_rows = defaultdict(list)
    for g in Grade.objects.filter(
            student__in=students,
            subject__in=subjects,
            date__range=(q_start, q_end),
    ).filter(Q(score__isnull=False) | Q(attendance__in=ATTENDANCE_MARKS)
             ).iterator():
        subject_rows[normalize_subject(g.subject)].append(g)
    per_subject = {}
    abs_subject = {}
    for subj, rows in subject_rows.items():
        scored = defaultdict(int)
        for g in canonical_grade_rows(r for r in rows
                                      if r.score is not None):
            scored[g.student_id] += 1
        per_subject[subj] = scored
        abs_subject[subj] = absence_counts(rows)

    teacher_names = _cs_teacher_names(class_subjects)
    by_teacher = defaultdict(list)
    # Student-level indicators: behind = ≥1 graded subject behind/critical;
    # met = on pace in EVERY graded subject; ungraded = zero scored rows in
    # ≥1 graded subject (own state, never counted as behind or met);
    # exempt = active exemption row.
    flagged = defaultdict(set)
    for cs in class_subjects:
        cs_students = by_class.get(cs.class_name, [])
        if not cs_students:
            continue
        subj = normalize_subject(cs.subject)
        pace = norm_pace_context(
            cs.class_name, cs.subject, cs, cs_students,
            today, exempt_map, per_subject.get(subj, {}),
            abs_subject.get(subj, {}), shares=shares)
        # Detail rows list only the students a завуч acts on — сурх,
        # хокистарӣ (баҳогузорӣ нашудааст), зард and кабуд. Students on
        # pace surface through the «Иҷро: n» chip, which keeps the page
        # light when a class is in order.
        order = {PACE_CRITICAL: 0, PACE_UNGRADED: 1, PACE_BEHIND: 2,
                 PACE_EXEMPT: 3}
        rows = sorted(
            (r for r in pace['by_id'].values()
             if r['dot'] and r['status'] != PACE_MET),
            key=lambda r: (order.get(r['status'], 9),
                           name_key(r['student'].full_name)))
        by_teacher[teacher_names.get(cs.id) or 'таъйин нашудааст'].append({
            'class_name': cs.class_name, 'subject': cs.subject,
            'rows': rows,
            'n_ungraded': len(pace['ungraded']),
            'n_behind': len(pace['behind']),
            'n_met': len(pace['met']),
            'n_exempt': len(pace['exempt']),
        })
        for rec in pace['behind']:
            flagged[rec['student'].id].add('behind')
        for rec in pace['ungraded']:
            flagged[rec['student'].id].add('ungraded')
        for rec in pace['met']:
            flagged[rec['student'].id].add('met')
        for rec in pace['exempt']:
            flagged[rec['student'].id].add('exempt')

    teachers = [{'name': name,
                 'items': sorted(
                     items,
                     key=lambda i: (class_numeric_part(i['class_name']) or 0,
                                    i['class_name'], i['subject']))}
                for name, items in sorted(by_teacher.items())]

    # «Меъёрро иҷро кардаанд» counts a student only when EVERY graded
    # subject is on pace — a single lagging subject removes them.
    graded_students = {s.id for cs in class_subjects
                       for s in by_class.get(cs.class_name, [])}
    behind_ids = {sid for sid, flags in flagged.items()
                  if 'behind' in flags}
    met_ids = {sid for sid in graded_students
               if sid not in behind_ids
               and 'met' in flagged.get(sid, ())}
    return {
        'teachers': teachers,
        'indicators': {
            'ungraded': len({sid for sid, flags in flagged.items()
                             if 'ungraded' in flags}),
            'behind': len(behind_ids),
            'met': len(met_ids),
            'exempt': len({sid for sid, flags in flagged.items()
                           if 'exempt' in flags}),
        },
    }
