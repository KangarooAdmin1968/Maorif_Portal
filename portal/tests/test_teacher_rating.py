"""Меъёри журнал — teacher rating by journal norm pace.

Regression tests for portal/teacher_rating.py: the score is the share of
a teacher's students reaching the to-date quarter norm across every
graded allocation; exempt students leave the denominator; un-graded
subjects never count; equal scores share a competition rank.
"""
import datetime

from portal.academic_calendar import quarter_windows
from portal.curriculum_hours import quarter_min_norm
from portal.exemptions import exempt_student_ids
from portal.models import StudentExemption
from portal.teacher_rating import (
    RATING_BAD, RATING_OK, RATING_WARN, collect_teacher_norm_ratings,
    rating_status)
from portal.views import _current_quarter_bounds, academic_year_start

from .helpers import (GoldenBase, MATH, TAJIK, make_class_subject,
                      make_grade, make_student, make_teacher_profile,
                      make_user)


def _today():
    """A date well inside the current quarter, so progress > 0."""
    q_start, _ = _current_quarter_bounds(datetime.date.today())
    return min(q_start + datetime.timedelta(days=7),
               datetime.date.today())


class TeacherNormRatingTests(GoldenBase):
    """School A: teacher_a on 7-А МАТЕМАТИКА (2 students)."""

    def setUp(self):
        super().setUp()
        self.profile_a = make_teacher_profile(
            self.teacher_a, self.school_a, full_name='Омӯзгор А')
        self.profile_b = make_teacher_profile(
            self.teacher_b, self.school_b, full_name='Омӯзгор Б')
        self.today = _today()

    def _norm_needed(self, class_name='7-А', subject=MATH):
        """To-date requirement (same math the module applies)."""
        from portal.views import _quarter_progress
        norm = quarter_min_norm(class_name, subject)
        import math
        return norm, math.ceil(
            norm * _quarter_progress(self.today) - 1e-9)

    def _payload(self):
        return collect_teacher_norm_ratings(
            [self.school_a, self.school_b], today=self.today)

    def test_teacher_with_no_grades_scores_zero(self):
        payload = self._payload()
        row = payload['teachers'][self.profile_a.id]
        self.assertEqual(row['total'], 2)
        self.assertEqual(row['met'], 0)
        self.assertEqual(row['pct'], 0.0)
        self.assertEqual(row['school_rank'], 1)  # only ranked teacher

    def test_met_students_driven_by_to_date_norm(self):
        _, needed = self._norm_needed()
        # s1 reaches the to-date norm, s2 has nothing.
        for i in range(needed):
            make_grade(self.s1, MATH, score=5,
                       date=_current_quarter_bounds(self.today)[0]
                       + datetime.timedelta(days=i))
        payload = self._payload()
        row = payload['teachers'][self.profile_a.id]
        self.assertEqual(row['met'], 1)
        self.assertEqual(row['total'], 2)
        self.assertEqual(row['pct'], 50.0)

    def test_all_met_shares_rank_one(self):
        _, needed = self._norm_needed()
        q_start, _ = _current_quarter_bounds(self.today)
        for s in (self.s1, self.s2):
            for i in range(needed):
                make_grade(s, MATH, score=5,
                           date=q_start + datetime.timedelta(days=i))
        for i in range(needed):
            make_grade(self.s3, MATH, score=5,
                       date=q_start + datetime.timedelta(days=i))
        payload = self._payload()
        # Both schools' teachers at 100% -> district rank 1 shared.
        self.assertEqual(
            payload['teachers'][self.profile_a.id]['district_rank'], 1)
        self.assertEqual(
            payload['teachers'][self.profile_b.id]['district_rank'], 1)
        self.assertEqual(payload['teachers'][self.profile_a.id]
                         ['district_total'], 2)

    def test_missed_lesson_credit_counts_toward_norm(self):
        _, needed = self._norm_needed()
        q_start, _ = _current_quarter_bounds(self.today)
        # One real grade + enough '+/-' absence rows to reach the norm.
        make_grade(self.s1, MATH, score=4, date=q_start)
        for i in range(1, needed):
            make_grade(self.s1, MATH, attendance='-',
                       date=q_start + datetime.timedelta(days=i))
        payload = self._payload()
        self.assertEqual(payload['teachers'][self.profile_a.id]['met'], 1)

    def test_exempt_student_leaves_denominator(self):
        StudentExemption.objects.create(
            student=self.s2, reason='abroad',
            start_date=self.today - datetime.timedelta(days=1))
        self.assertIn(self.s2.id, exempt_student_ids(
            [self.s1.id, self.s2.id], today=self.today))
        payload = self._payload()
        row = payload['teachers'][self.profile_a.id]
        self.assertEqual(row['total'], 1)

    def test_ungraded_subject_ignored(self):
        # СОАТИ ТАРБИЯВӢ-style: a subject with norm 0 adds no students.
        make_class_subject(self.school_a, '7-А', 'СОАТИ ТАРБИЯВӢ',
                           teacher=self.teacher_a)
        payload = self._payload()
        row = payload['teachers'][self.profile_a.id]
        self.assertEqual(row['total'], 2)  # only МАТЕМАТИКА counts

    def test_multi_subject_sum_and_breakdown(self):
        make_class_subject(self.school_a, '7-А', TAJIK,
                           teacher=self.teacher_a)
        payload = self._payload()
        row = payload['teachers'][self.profile_a.id]
        # 2 students x 2 subjects.
        self.assertEqual(row['total'], 4)
        self.assertEqual(len(row['subjects']), 2)

    def test_no_allocation_teacher_not_ranked(self):
        other = make_user('teacher_x', role='teacher',
                          school=self.school_a)
        profile_x = make_teacher_profile(
            other, self.school_a, full_name='Омӯзгор Х')
        payload = self._payload()
        self.assertNotIn(profile_x.id, payload['teachers'])

    def test_allocated_teacher_wins_over_plain_teacher(self):
        # CS allocated to profile_sub: its students count for the
        # allocated profile, never for the plain teacher User FK.
        sub = make_user('teacher_sub', role='teacher',
                        school=self.school_a)
        profile_sub = make_teacher_profile(
            sub, self.school_a, full_name='Омӯзгор Суб')
        make_class_subject(self.school_a, '7-А', TAJIK,
                           teacher=self.teacher_a,
                           allocated=profile_sub)
        payload = self._payload()
        self.assertEqual(
            payload['teachers'][profile_sub.id]['total'], 2)
        self.assertEqual(
            payload['teachers'][self.profile_a.id]['total'], 2)


class RatingStatusTests(GoldenBase):
    def test_thresholds(self):
        self.assertEqual(rating_status(100), RATING_OK)
        self.assertEqual(rating_status(95), RATING_OK)
        self.assertEqual(rating_status(94.9), RATING_WARN)
        self.assertEqual(rating_status(60), RATING_WARN)
        self.assertEqual(rating_status(59.9), RATING_BAD)

    def test_quarter_window_used(self):
        # Fixture dates land inside the active quarter's official window.
        today = _today()
        q, _ = _current_quarter_bounds(today)
        windows = quarter_windows(academic_year_start(today))
        self.assertTrue(any(w[0] == q for w in windows.values()))


class SchoolNormRanksTests(GoldenBase):
    """school_norm_ranks — school-level aggregate behind the parent
    modal's «Ҷойи мактаб дар ноҳия» line. School A: teacher_a on 7-А
    МАТЕМАТИКА (2 students); school B: teacher_b (1 student)."""

    def setUp(self):
        super().setUp()
        self.profile_a = make_teacher_profile(
            self.teacher_a, self.school_a, full_name='Омӯзгор А')
        self.profile_b = make_teacher_profile(
            self.teacher_b, self.school_b, full_name='Омӯзгор Б')
        self.today = _today()
        q_start, _ = _current_quarter_bounds(self.today)
        self.q_start = q_start

    def _needed(self):
        from portal.views import _quarter_progress
        import math
        return math.ceil(quarter_min_norm('7-А', MATH)
                         * _quarter_progress(self.today) - 1e-9)

    def _warm_cache(self):
        """Cache entry exactly as the refresh_rankings cron leaves it:
        (computed-at timestamp, payload) — fresh vs the dirty stamp."""
        import time
        from django.core.cache import cache
        from portal.teacher_rating import (
            TEACHER_NORM_CACHE_KEY, collect_teacher_norm_ratings)
        cache.set(TEACHER_NORM_CACHE_KEY, (
            # +1s: on coarse timer resolutions the dirty stamp can land on
            # the same tick as this set, which reads as a miss.
            time.time() + 1,
            collect_teacher_norm_ratings(
                [self.school_a, self.school_b], today=self.today)))

    def test_school_ranks_by_aggregate_pct(self):
        from portal.teacher_rating import school_norm_ranks
        needed = self._needed()
        # School A meets the norm everywhere (100%), school B nowhere.
        for s in (self.s1, self.s2):
            for i in range(needed):
                make_grade(s, MATH, score=5,
                           date=self.q_start + datetime.timedelta(days=i))
        self._warm_cache()
        data = school_norm_ranks()
        self.assertEqual(data['ranks'][self.school_a.id], 1)
        self.assertEqual(data['ranks'][self.school_b.id], 2)
        self.assertEqual(data['total'], 2)

    def test_parent_portal_data_carries_rank(self):
        # Warm the same cache the cron warms — the context processor
        # serves it read-only and never computes inside a request.
        needed = self._needed()
        for s in (self.s1, self.s2):
            for i in range(needed):
                make_grade(s, MATH, score=5,
                           date=self.q_start + datetime.timedelta(days=i))
        self._warm_cache()
        resp = self.client.get('/')
        data = resp.context['parent_portal_data']
        by_id = {s['id']: s for s in data['schools']}
        self.assertEqual(by_id[self.school_a.id]['rank'], 1)
        self.assertEqual(by_id[self.school_b.id]['rank'], 2)
        self.assertEqual(data['rank_total'], 2)

    def test_cold_cache_hides_rank(self):
        resp = self.client.get('/')
        data = resp.context['parent_portal_data']
        for s in data['schools']:
            self.assertIsNone(s['rank'])
        self.assertEqual(data['rank_total'], 0)
