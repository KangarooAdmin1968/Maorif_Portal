"""Меъёри журнал — district-wide teacher rating by journal pace.

Score = share of each teacher's students reaching the TO-DATE quarter
norm (the same pace math norm_pace.py applies per journal:
actual + missed-lesson credits >= norm x elapsed-fraction), summed over
every graded class-subject the teacher owns — including their
TeachingGroup shares on grouped subjects. A student counts once per
subject allocation, so over-grading one class can never cover another.

Scope = quarter_close._graded_class_subjects (sticker classes and
СОАТИ ТАРБИЯВӢ-style ungraded subjects never take part); exempt students
leave the denominator entirely. Ranking is competition ranking on the
score: everyone at 100% shares first place (1,1,1,4), so the noisy tail
above full compliance never breeds disputes.

The payload is computed by the refresh_rankings cron (never inside a
request) and served read-only through the bounded ranking cache, exactly
like the school readiness board.
"""
import datetime
import math
from collections import defaultdict
from types import SimpleNamespace

from django.db.models import Q

from .curriculum_hours import (
    group_min_norm, proportional_min_norm, quarter_min_norm)
from .exemptions import exempt_student_ids
from .models import (Grade, Student, SubjectGroupMembership,
                     TeacherProfile)
from .norm_pace import ATTENDANCE_MARKS, absence_counts
from .tajik_sort import name_key
from .utils import (canonical_grade_values, normalize_class_name,
                    normalize_subject)

TEACHER_NORM_CACHE_KEY = 'rank:v1:teacher_norms'

# Status thresholds — the same green/yellow/red semantics the journal
# norm indicator uses. Teachers without any graded allocation render '—'
# and never enter a ranking.
RATING_OK = 'ok'        # 🟢 meets the to-date norm for >= 95% of students
RATING_WARN = 'warn'    # 🟡 60-94%
RATING_BAD = 'bad'      # 🔴 < 60%

RATING_TITLES = {
    RATING_OK: 'Меъёрро иҷро мекунад',
    RATING_WARN: 'Огоҳӣ',
    RATING_BAD: 'Меъёрро иҷро намекунад',
}


def rating_status(pct):
    """Color bucket for a compliance percentage."""
    if pct >= 95:
        return RATING_OK
    if pct >= 60:
        return RATING_WARN
    return RATING_BAD


def _cs_owner_profiles(class_subjects):
    """{cs_id: TeacherProfile} — allocated_teacher wins, else the plain
    teacher User resolved through its profile (same rule as
    ungraded._cs_teacher_names, but we need the profile id to merge one
    person's allocations and to link the logged-in user)."""
    alloc_ids = [cs.allocated_teacher_id for cs in class_subjects
                 if cs.allocated_teacher_id]
    by_id = {p.id: p for p in TeacherProfile.objects.filter(
        id__in=alloc_ids, is_archived=False)}
    user_ids = [cs.teacher_id for cs in class_subjects
                if cs.teacher_id and not cs.allocated_teacher_id]
    by_user = {p.user_id: p for p in TeacherProfile.objects.filter(
        user_id__in=user_ids, is_archived=False)}
    return {
        cs.id: (by_id.get(cs.allocated_teacher_id)
                or by_user.get(cs.teacher_id))
        for cs in class_subjects}


def _group_maps(class_subjects):
    """(membership map, profile map) for the grouped subject scope.

    members:  {cs_id: {student_id: TeachingGroup}} — active groups only.
    profiles: {tp_id: TeacherProfile} for every group teacher, so a
    member student can be credited to their group's teacher.
    """
    members = defaultdict(dict)
    profiles = {}
    rows = (SubjectGroupMembership.objects
            .filter(class_subject_id__in=[c.id for c in class_subjects])
            .select_related('group'))
    tp_ids = set()
    for m in rows:
        if not m.group.is_active:
            continue
        members[m.class_subject_id][m.student_id] = m.group
        if m.group.teacher_id:
            tp_ids.add(m.group.teacher_id)
    if tp_ids:
        profiles = {p.id: p for p in TeacherProfile.objects.filter(
            id__in=tp_ids, is_archived=False)}
    return members, profiles


def _subject_grade_pools(students, q_start, q_end):
    """{subject: (per-student scored count, missed-lesson credit)} — one
    quarter-scoped query for the whole school, bucketed by subject.

    Mirrors _journal_norm_status: canonical dedup for the real-grade
    tally; '+/-' rows feed the second-degree credit pool only.
    """
    rows = list(Grade.objects.filter(
        student_id__in=[s.id for s in students],
        date__range=(q_start, q_end),
    ).filter(Q(score__isnull=False) | Q(attendance__in=ATTENDANCE_MARKS))
        .order_by().values(
        'pk', 'student_id', 'subject', 'period', 'date',
        'assessment_id', 'lesson_id', 'score', 'attendance'))
    by_subject = defaultdict(list)
    for r in rows:
        by_subject[normalize_subject(r['subject'])].append(r)
    pools = {}
    for subject, srows in by_subject.items():
        scored = canonical_grade_values(
            r for r in srows if r['score'] is not None)
        counts = defaultdict(int)
        for r in scored:
            counts[r['student_id']] += 1
        # absence_counts is attribute-based pure Python — SimpleNamespace
        # keeps the shared logic without instantiating Grade objects.
        absences = absence_counts(
            SimpleNamespace(**r) for r in srows)
        pools[subject] = (dict(counts), absences)
    return pools


def _school_entries(school, q_start, q_end, progress, today, shares=None):
    """Teacher entries for one school — see module docstring.

    ``shares`` — the enrollment_shares map {sid: (share, progress)} for
    the school's students. A mid-quarter enrollee's requirement is the
    proportional norm paced over their own presence window; share <= 0
    students were not enrolled this quarter and leave the denominator.
    """
    from .quarter_close import _graded_class_subjects

    class_subjects = _graded_class_subjects(school)
    if not class_subjects:
        return []

    students = list(Student.objects.filter(
        school=school, is_archived=False).exclude(class_name=''))
    roster = defaultdict(list)
    for st in students:
        roster[normalize_class_name(st.class_name)].append(st)
    exempt = exempt_student_ids([s.id for s in students], today=today)
    pools = _subject_grade_pools(students, q_start, q_end)
    owners = _cs_owner_profiles(class_subjects)
    members, group_profiles = _group_maps(class_subjects)
    profiles = {p.id: p for p in owners.values() if p}
    profiles.update(group_profiles)

    share_map = shares or {}
    accs = {}      # tp_id -> {'met': n, 'total': n, 'subjects': {...}}
    for cs in class_subjects:
        norm = quarter_min_norm(cs.class_name, cs.subject, cs)
        if norm <= 0:
            continue
        counts, absences = pools.get(normalize_subject(cs.subject), ({}, {}))
        cs_members = members.get(cs.id, {})
        group_norms = {
            g.id: group_min_norm(g, cs)
            for g in set(cs_members.values())}
        label = f'{normalize_class_name(cs.class_name)} — {cs.subject}'
        for st in roster.get(normalize_class_name(cs.class_name), []):
            if st.id in exempt:
                continue
            share_s, progress_s = share_map.get(st.id, (1.0, progress))
            if share_s <= 0:
                continue   # not enrolled this quarter
            grp = cs_members.get(st.id)
            in_group = grp is not None and grp.teacher_id in group_profiles
            base = group_norms[grp.id] if in_group else norm
            # Proportional requirement paced over the student's own
            # presence window — for share == 1.0 this is exactly the old
            # ceil(norm * progress).
            required = math.ceil(
                proportional_min_norm(base, share_s) * progress_s - 1e-9)
            if in_group:
                owner = grp.teacher_id
                slabel = f'{label} ({grp.label})'
            else:
                profile = owners.get(cs.id)
                owner = profile.id if profile else None
                slabel = label
            if owner is None or required <= 0:
                continue
            actual = counts.get(st.id, 0)
            met = (actual > 0
                   and actual + absences.get(st.id, 0) >= required)
            acc = accs.setdefault(owner, {'met': 0, 'total': 0,
                                          'subjects': defaultdict(
                                              lambda: {'met': 0,
                                                       'total': 0})})
            acc['total'] += 1
            acc['met'] += 1 if met else 0
            sub = acc['subjects'][slabel]
            sub['total'] += 1
            sub['met'] += 1 if met else 0

    entries = []
    for tp_id, acc in accs.items():
        profile = profiles.get(tp_id)
        if profile is None or not acc['total']:
            continue
        pct = round(acc['met'] / acc['total'] * 100, 1)
        subjects = sorted(
            ({'label': lbl, 'met': s['met'], 'total': s['total'],
              'pct': round(s['met'] / s['total'] * 100, 1)}
             for lbl, s in acc['subjects'].items()),
            key=lambda d: d['pct'])
        entries.append({
            'tp_id': tp_id, 'name': profile.full_name,
            'school_id': school.id,
            'met': acc['met'], 'total': acc['total'], 'pct': pct,
            'subjects': subjects,
        })
    return entries


def _competition_ranks(entries):
    """In-place school/district ranks — competition ranking on the score:
    equal percentages share one rank (all 100% entries take rank 1)."""
    ordered = sorted(entries,
                     key=lambda e: (-e['pct'], name_key(e['name'])))
    rank = 0
    prev = None
    for i, e in enumerate(ordered, 1):
        if e['pct'] != prev:
            rank = i
            prev = e['pct']
        e['rank'] = rank
    return ordered


def collect_teacher_norm_ratings(schools, today=None):
    """Cached payload: per-teacher score + school/district ranks.

    {teachers: {tp_id: row}, school_order: {school_id: [tp_id]}} — row
    carries name, met/total counts, pct, rank fields and the per-subject
    breakdown for the «Тафсилот» expander.
    """
    from .views import (_current_quarter_bounds, _quarter_progress,
                        get_date_quarter)

    today = today or datetime.date.today()
    q_start, q_end = _current_quarter_bounds(today)
    progress = _quarter_progress(today)
    from .movements import enrollment_shares
    share_map = enrollment_shares(
        [s.id for s in schools], q_start, q_end, today=today)

    teachers = {}
    school_order = {}
    district_entries = []
    for school in schools:
        entries = _school_entries(school, q_start, q_end, progress, today,
                                  shares=share_map)
        ordered = _competition_ranks(entries)
        ids = []
        for e in ordered:
            e['school_rank'] = e.pop('rank')
            e['school_total'] = len(ordered)
            teachers[e['tp_id']] = e
            ids.append(e['tp_id'])
            district_entries.append(e)
        school_order[school.id] = ids

    for e in _competition_ranks(district_entries):
        teachers[e['tp_id']]['district_rank'] = e['rank']
    district_total = len(district_entries)
    for e in teachers.values():
        e['district_total'] = district_total

    return {
        'quarter': get_date_quarter(today) or 1,
        'computed_at': today.isoformat(),
        'teachers': teachers,
        'school_order': school_order,
    }


def cached_teacher_norms():
    """Read-only cache lookup — raises RankingRefreshBusy on a cold
    cache; wrap call sites in _ranking_or_empty inside rankings_read_only."""
    from .views import _ranking_cached
    return _ranking_cached(TEACHER_NORM_CACHE_KEY,
                           lambda: collect_teacher_norm_ratings(
                               _academic_school_list()))


def _academic_school_list():
    from .views import academic_schools
    return academic_schools()


def teacher_norm_strip(user):
    """Template-ready Меъёри журнал strip for one logged-in teacher.

    None when the user has no TeacherProfile, is not ranked (no graded
    allocations) or the cache is cold — the caller hides the strip.
    """
    profile = TeacherProfile.objects.filter(
        user=user, is_archived=False).first()
    if profile is None:
        return None
    payload = cached_teacher_norms()
    row = payload['teachers'].get(profile.id)
    if row is None:
        return None
    return {
        'pct': row['pct'],
        'met': row['met'],
        'total': row['total'],
        'school_rank': row['school_rank'],
        'school_total': row['school_total'],
        'district_rank': row['district_rank'],
        'district_total': row['district_total'],
        'status': rating_status(row['pct']),
        'status_title': RATING_TITLES[rating_status(row['pct'])],
        'subjects': row['subjects'],
        'quarter': payload['quarter'],
    }


def school_norm_table(school_id):
    """Ranked teacher rows for the Назорат «Рейтинги омӯзгорон» card."""
    payload = cached_teacher_norms()
    rows = []
    for tp_id in payload['school_order'].get(school_id, []):
        row = payload['teachers'][tp_id]
        rows.append({
            'rank': row['school_rank'],
            'district_rank': row['district_rank'],
            'name': row['name'],
            'pct': row['pct'],
            'met': row['met'],
            'total': row['total'],
            'status': rating_status(row['pct']),
        })
    return rows


def school_norm_ranks():
    """School-level aggregate of the same payload for the parent modal
    and the readiness leaderboard: each school's score = met/total
    summed over all its teacher entries (an allocation belongs to
    exactly one owner, so nothing counts twice), competition-ranked
    like the teachers — equal percentages share one rank.
    {'ranks': {school_id: rank}, 'pcts': {school_id: pct},
    'total': ranked-count}. Schools with no norm-bearing allocations
    are absent — unrated, not last."""
    payload = cached_teacher_norms()
    agg = defaultdict(lambda: [0, 0])
    for row in payload['teachers'].values():
        a = agg[row['school_id']]
        a[0] += row['met']
        a[1] += row['total']
    ordered = sorted(
        ({'school_id': sid, 'pct': a[0] / a[1] * 100}
         for sid, a in agg.items() if a[1]),
        key=lambda e: -e['pct'])
    ranks = {}
    pcts = {}
    rank = prev = 0
    for i, e in enumerate(ordered, 1):
        if e['pct'] != prev:
            rank = i
            prev = e['pct']
        ranks[e['school_id']] = rank
        pcts[e['school_id']] = round(e['pct'], 1)
    return {'ranks': ranks, 'pcts': pcts, 'total': len(ordered)}
