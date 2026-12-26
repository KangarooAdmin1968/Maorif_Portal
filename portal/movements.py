"""Омад-рафт — per-school student mobility journal.

collect_movements() powers both the web journal page and the А.Ҷ.Ч.
export columns (E..H in zavuch_report). Baseline rule: «Аввали чоряк»
is the roster at quarter start = current roster − arrivals + departures
recorded inside the quarter window, so no pre-tracking history has to
be reconstructed; «Охири чоряк» lands back on the live roster.

enrollment_shares() feeds the proportional quarterly grading norm: how
much of a quarter a student was officially enrolled, from the same
arrival/departure spans expected_student_ids uses — one shared pass,
one movement query, never per-student work.
"""
import datetime
from collections import defaultdict

from django.db.models import Count
from django.utils import timezone

from .models import Student, StudentMovement
from .utils import class_numeric_part


def presence_spans(school_ids):
    """{student_id: [(arrival_date, departure_date|None)]} — presence
    intervals [a, b) built from the school's Омад-рафт journal.

    An open arrival yields (a, None) — present until further notice. A
    lone departure without a preceding arrival closes no span (the
    student was original roster, so no explicit start was ever needed).
    """
    if not isinstance(school_ids, (list, tuple, set)):
        school_ids = [school_ids]
    events = defaultdict(list)
    for m in (StudentMovement.objects
              .filter(school_id__in=school_ids, student__isnull=False)
              .order_by('date', 'id')
              .values('student_id', 'date', 'movement_type')):
        events[m['student_id']].append(m)
    spans = {}
    for sid, evs in events.items():
        open_from, cur_spans = None, []
        for m in evs:
            if m['movement_type'] == 'arrival':
                if open_from is None:
                    open_from = m['date']
            elif open_from is not None:
                cur_spans.append((open_from, m['date']))
                open_from = None
        if open_from is not None:
            cur_spans.append((open_from, None))
        spans[sid] = cur_spans
    return spans


def expected_student_ids(school_ids, quarter_start, quarter_end):
    """Active-student IDs expected to hold grades inside a quarter window.

    A student with no «Омад» record at the school belongs to the original
    roster (entered at year start / imported) and counts toward every
    quarter. Otherwise they count only when a presence span — arrival to
    the next departure, or an open arrival — overlaps the quarter: a
    mid-year arrival is invisible to earlier quarters' «баҳо
    нагирифтаанд» math instead of polluting stats they could never
    influence, and a gap between departure and re-arrival is skipped too.
    """
    if not isinstance(school_ids, (list, tuple, set)):
        school_ids = [school_ids]
    spans = presence_spans(school_ids)
    return {r['id'] for r in
            Student.objects.filter(school_id__in=school_ids).values('id')
            if not spans.get(r['id'])
            or any(a <= quarter_end and (b is None or b > quarter_start)
                   for a, b in spans[r['id']])}


def school_days_between(start, end):
    """Mon–Sat day count in [start, end] inclusive (0 when end < start).

    Same working-day convention as norm_pace.school_days_left: Sundays
    carry no lessons anywhere in the journals.
    """
    if end < start:
        return 0
    days = (end - start).days + 1
    first_sun = start + datetime.timedelta(days=(6 - start.weekday()) % 7)
    sundays = 0 if first_sun > end else (end - first_sun).days // 7 + 1
    return days - sundays


def enrollment_shares(school_ids, q_start, q_end, today=None,
                      student_ids=None):
    """{student_id: (share, progress)} — per-student quarter coverage.

    ``share``    — enrolled Mon–Sat days / quarter Mon–Sat days in (0,1].
                   1.0 when the student has no movement rows (original
                   roster — an unknown arrival date is never invented) or
                   when their span covers the whole quarter. 0.0 when
                   every span sits outside the quarter — the caller
                   treats such students exactly like expected_student_ids
                   does (not expected this quarter).
    ``progress`` — elapsed share of the student's OWN enrolled window in
                   [q_start, today], calendar days (the same convention
                   _quarter_progress uses: for share == 1.0 students it is
                   numerically identical to the existing quarter
                   progress). Gaps between departure and re-arrival count
                   toward neither the requirement nor the elapsed time.

    One StudentMovement query (+ one Student query when ``student_ids``
    is not supplied by the caller) — O(events + students), no
    per-student SQL.
    """
    today = today or timezone.localdate()
    spans = presence_spans(school_ids)
    total_sd = school_days_between(q_start, q_end)
    elapsed_end = min(today, q_end)
    out = {}
    if student_ids is None:
        sids = [r['id'] for r in Student.objects
                .filter(school_id__in=school_ids).values('id')]
    else:
        sids = list(student_ids)
    for sid in sids:
        # Presence windows clipped to the quarter. A closed span is [a,b)
        # — the departure day itself is not a presence day (same rule
        # expected_student_ids applies via `b > quarter_start`).
        wins = []
        for a, b in spans.get(sid) or [(q_start, None)]:
            lo, hi = max(a, q_start), min(b or q_end + datetime.timedelta(days=1),
                                         q_end + datetime.timedelta(days=1))
            if hi > lo:
                wins.append((lo, hi - datetime.timedelta(days=1)))
        if not wins:
            out[sid] = (0.0, 0.0)
            continue
        enrolled_sd = sum(school_days_between(a, b) for a, b in wins)
        share = enrolled_sd / total_sd if total_sd else 0.0
        enrolled_total = sum((b - a).days + 1 for a, b in wins)
        enrolled_elapsed = sum(
            (min(b, elapsed_end) - a).days + 1
            for a, b in wins if min(b, elapsed_end) >= a)
        if not spans.get(sid):
            # _quarter_progress's first-day floor: a full-window student
            # always measures at least 1/total elapsed.
            enrolled_elapsed = max(enrolled_elapsed, 1)
        progress = enrolled_elapsed / enrolled_total if enrolled_total else 0.0
        out[sid] = (share, progress)
    return out


def collect_movements(school, quarter, today=None):
    """Per-class аввал/омад/рафт/охир counts + quarter's record list."""
    from .views import academic_year_start, academic_year_quarter_windows

    ay = academic_year_start(today)
    start, end = academic_year_quarter_windows(ay)[quarter]

    current = defaultdict(lambda: [0, 0])
    for row in (Student.objects.filter(school=school)
                .exclude(class_name='')
                .values('class_name', 'gender').annotate(n=Count('id'))):
        current[row['class_name']][0] += row['n']
        if row['gender'] == 'F':
            current[row['class_name']][1] += row['n']

    movements = list(
        StudentMovement.objects
        .filter(school=school, date__gte=start, date__lte=end)
        .order_by('-date', '-id')
        .values('id', 'date', 'student_name', 'class_name', 'gender',
                'movement_type', 'is_manual', 'note'))

    moved = defaultdict(lambda: {'arrival': [0, 0], 'departure': [0, 0]})
    for m in movements:
        side = moved[m['class_name']][m['movement_type']]
        side[0] += 1
        if m['gender'] == 'F':
            side[1] += 1

    class_names = set(current) | set(moved)
    total_keys = ('start_total', 'start_f', 'arr_total', 'arr_f',
                  'dep_total', 'dep_f', 'end_total', 'end_f')
    rows, totals = [], dict.fromkeys(total_keys, 0)
    for name in sorted(class_names,
                       key=lambda n: (class_numeric_part(n) or 0, n)):
        cur_t, cur_f = current[name]
        a_t, a_f = moved[name]['arrival']
        d_t, d_f = moved[name]['departure']
        row = {'class_name': name,
               'start_total': cur_t - a_t + d_t,
               'start_f': cur_f - a_f + d_f,
               'arr_total': a_t, 'arr_f': a_f,
               'dep_total': d_t, 'dep_f': d_f,
               'end_total': cur_t, 'end_f': cur_f}
        rows.append(row)
        for k in total_keys:
            totals[k] += row[k]
    return {'quarter': quarter, 'start': start, 'end': end,
            'rows': rows, 'totals': totals, 'movements': movements}
