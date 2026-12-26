"""⚖️ Меъёри мутаносиб — proportional quarter norms for mid-quarter enrollees.

enrollment_shares() turns the Омад-рафт journal into a per-student
quarter coverage share; every norm consumer then applies
required = max(1, ceil(norm × share)) paced over the student's own
presence window. Students with no movement records keep the full norm
(share == 1.0 reproduces the pre-existing math bit-identically).
"""
import datetime
import io
import math

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test.utils import CaptureQueriesContext
from django.db import connection
from django.urls import reverse
from openpyxl import Workbook

from portal.academic_calendar import quarter_windows
from portal.curriculum_hours import (
    proportional_min_norm, quarter_min_norm)
from portal.models import Student, StudentMovement, TeacherProfile
from portal.movements import (
    enrollment_shares, expected_student_ids, school_days_between)
from portal.norm_pace import (
    PACE_MET, PACE_UNGRADED, PACE_UNRATED, norm_pace_context)
from portal.views import RANKING_DIRTY_KEY, _journal_norm_status

from .helpers import (D_Q1, GoldenBase, MATH, _AY, make_grade,
                      make_teacher_profile)


def _q(n):
    return quarter_windows(_AY)[n]


def _mv(school, student, mtype, date, user=None):
    return StudentMovement.objects.create(
        school=school, student=student,
        student_name=student.full_name, class_name=student.class_name,
        gender=student.gender or '', movement_type=mtype, date=date,
        is_manual=True, created_by=user)


class SchoolDaysBetweenTests(GoldenBase):
    """The Mon–Sat day counter shared by every share computation."""

    def test_counts_sundays_out(self):
        # Sep 1..7 2026: Tue..Mon — only Sep 6 is a Sunday.
        self.assertEqual(
            school_days_between(datetime.date(2026, 9, 1),
                                datetime.date(2026, 9, 7)), 6)

    def test_empty_range(self):
        self.assertEqual(
            school_days_between(datetime.date(2026, 9, 10),
                                datetime.date(2026, 9, 1)), 0)

    def test_matches_norm_pace_school_day_convention(self):
        from portal.norm_pace import school_days_left
        start, end = _q(1)
        # school_days_left counts strictly after `today`; shifting the
        # start by one day must produce the same count over the window.
        self.assertEqual(
            school_days_between(start, end),
            school_days_left(start - datetime.timedelta(days=1), end))


class EnrollmentSharesTests(GoldenBase):
    """enrollment_shares — one map for every student's quarter coverage."""

    Q1_S, Q1_E = _q(1)

    def test_no_movements_full_share(self):
        shares = enrollment_shares(
            [self.school_a.id], self.Q1_S, self.Q1_E)
        share, progress = shares[self.s1.id]
        self.assertEqual(share, 1.0)
        # Progress equals the plain quarter progress convention.
        total = (self.Q1_E - self.Q1_S).days + 1
        expected = min(
            max((datetime.date.today() - self.Q1_S).days + 1, 1),
            total) / total
        self.assertAlmostEqual(progress, expected)

    def test_other_school_student_absent(self):
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertNotIn(self.s3.id, shares)

    def test_arrival_on_quarter_start_is_full(self):
        _mv(self.school_a, self.s1, 'arrival', self.Q1_S)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertEqual(shares[self.s1.id][0], 1.0)

    def test_pre_quarter_arrival_is_full(self):
        _mv(self.school_a, self.s1, 'arrival',
            self.Q1_S - datetime.timedelta(days=30))
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertEqual(shares[self.s1.id][0], 1.0)

    def test_mid_quarter_arrival_scales(self):
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s1, 'arrival', mid)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        share, _ = shares[self.s1.id]
        expected = (school_days_between(mid, self.Q1_E)
                    / school_days_between(self.Q1_S, self.Q1_E))
        self.assertAlmostEqual(share, expected)
        self.assertTrue(0 < share < 1)
        # ~half the quarter -> roughly half the norm.
        self.assertEqual(
            proportional_min_norm(9, share),
            max(1, math.ceil(9 * expected - 1e-9)))

    def test_last_days_arrival_min_one(self):
        _mv(self.school_a, self.s1, 'arrival',
            self.Q1_E - datetime.timedelta(days=1))
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        share, _ = shares[self.s1.id]
        self.assertLess(share, 0.1)
        self.assertEqual(proportional_min_norm(9, share), 1)

    def test_span_outside_quarter_is_zero(self):
        # Arrival inside Q2 — the student was not enrolled during Q1.
        q2_s, _ = _q(2)
        _mv(self.school_a, self.s1, 'arrival', q2_s)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertEqual(shares[self.s1.id], (0.0, 0.0))
        # Same verdict as expected_student_ids.
        self.assertNotIn(
            self.s1.id,
            expected_student_ids([self.school_a.id], self.Q1_S, self.Q1_E))

    def test_departure_and_return_sums_spans(self):
        a1 = self.Q1_S
        d1 = self.Q1_S + datetime.timedelta(days=14)
        a2 = d1 + datetime.timedelta(days=14)
        _mv(self.school_a, self.s1, 'arrival', a1)
        _mv(self.school_a, self.s1, 'departure', d1)
        _mv(self.school_a, self.s1, 'arrival', a2)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        share, _ = shares[self.s1.id]
        total_sd = school_days_between(self.Q1_S, self.Q1_E)
        expected = (
            school_days_between(a1, d1 - datetime.timedelta(days=1))
            + school_days_between(a2, self.Q1_E)) / total_sd
        self.assertAlmostEqual(share, expected)

    def test_lone_departure_keeps_full_share(self):
        # Original-roster leaver: no arrival on file -> default 1.0.
        _mv(self.school_a, self.s1, 'departure', D_Q1)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertEqual(shares[self.s1.id][0], 1.0)

    def test_orphan_movement_ignored(self):
        # Unlinked manual rows (student_id NULL) never touch shares.
        StudentMovement.objects.create(
            school=self.school_a, student=None,
            student_name='Номаълум Ҳошимов', class_name='7-А',
            gender='M', movement_type='arrival', date=D_Q1,
            is_manual=True)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        self.assertEqual(shares[self.s1.id][0], 1.0)

    def test_progress_uses_own_window(self):
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s1, 'arrival', mid)
        shares = enrollment_shares(
            [self.school_a.id], self.Q1_S, self.Q1_E,
            today=datetime.date(2026, 10, 15))
        _, progress = shares[self.s1.id]
        # Oct 1..15 = 15 elapsed of Oct 1..31 = 31 own-window days.
        self.assertAlmostEqual(progress, 15 / 31)

    def test_batch_single_queries(self):
        _mv(self.school_a, self.s1, 'arrival', D_Q1)
        _mv(self.school_a, self.s2, 'arrival', D_Q1)
        with CaptureQueriesContext(connection) as ctx:
            enrollment_shares(
                [self.school_a.id, self.school_b.id], self.Q1_S, self.Q1_E)
        self.assertEqual(len(ctx.captured_queries), 2)  # movements + students
        # Callers that already hold the roster skip the Student query.
        with CaptureQueriesContext(connection) as ctx:
            enrollment_shares(
                [self.school_a.id], self.Q1_S, self.Q1_E,
                student_ids=[self.s1.id, self.s2.id])
        self.assertEqual(len(ctx.captured_queries), 1)  # movements only


class JournalNormSharesTests(GoldenBase):
    """_journal_norm_status consumes the share map per student."""

    Q1_S, Q1_E = _q(1)

    def _status(self, students, shares=None, today=None):
        return _journal_norm_status(
            '7-А', MATH, self.cs_a, students,
            today or self.Q1_E, shares=shares)

    def test_mid_quarter_student_met_at_proportional_norm(self):
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s2, 'arrival', mid)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        norm = quarter_min_norm('7-А', MATH, self.cs_a)
        required = proportional_min_norm(norm, shares[self.s2.id][0])
        self.assertLess(required, norm)
        for i in range(required):
            make_grade(self.s2, score=8,
                       date=mid + datetime.timedelta(days=i))
        status = self._status([self.s1, self.s2], shares=shares)
        # s2 met at the reduced requirement; s1 still owes the full norm.
        self.assertEqual(status['students_met'], 1)
        self.assertEqual(status['required'], norm + required)

    def test_no_shares_full_norm_unchanged(self):
        for i in range(quarter_min_norm('7-А', MATH, self.cs_a)):
            make_grade(self.s1, score=8,
                       date=self.Q1_S + datetime.timedelta(days=i))
        status = self._status([self.s1], shares=None)
        self.assertEqual(status['students_met'], 1)
        self.assertEqual(status['status'], 'complete')

    def test_share_zero_student_leaves_denominator(self):
        q2_s, _ = _q(2)
        _mv(self.school_a, self.s2, 'arrival', q2_s)
        shares = enrollment_shares([self.school_a.id], self.Q1_S, self.Q1_E)
        status = self._status([self.s1, self.s2], shares=shares)
        self.assertEqual(status['students'], 2)
        self.assertEqual(status['required'],
                         quarter_min_norm('7-А', MATH, self.cs_a))

    def test_sick_student_absence_credit_unchanged(self):
        # share == 1 student: missed-lesson credit still tops the count
        # up to the requirement exactly as before.
        norm = quarter_min_norm('7-А', MATH, self.cs_a)
        make_grade(self.s1, score=8, date=self.Q1_S)
        make_grade(self.s1, attendance='-',
                   date=self.Q1_S + datetime.timedelta(days=1))
        shares = {self.s1.id: (1.0, 1.0)}
        status = self._status([self.s1], shares=shares)
        self.assertEqual(status['absences'][self.s1.id], 1)


class NormPaceSharesTests(GoldenBase):
    """norm_pace_context paces mid-quarter students over their own window."""

    def test_mid_quarter_met_at_own_pace(self):
        q_s, q_e = _q(1)
        mid = datetime.date(2026, 10, 15)
        today = datetime.date(2026, 10, 22)
        _mv(self.school_a, self.s1, 'arrival', mid)
        shares = enrollment_shares(
            [self.school_a.id], q_s, q_e, today=today)
        share_s, progress_s = shares[self.s1.id]
        norm = quarter_min_norm('7-А', MATH, self.cs_a)
        required = proportional_min_norm(norm, share_s)
        actual = math.ceil(required * progress_s - 1e-9)
        pace = norm_pace_context(
            '7-А', MATH, self.cs_a, [self.s1], today,
            {}, {self.s1.id: actual}, {self.s1.id: 0},
            shares=shares)
        rec = pace['by_id'][self.s1.id]
        self.assertEqual(rec['status'], PACE_MET)
        self.assertEqual(rec['norm'], required)

    def test_share_zero_unrated(self):
        q2_s, _ = _q(2)
        _mv(self.school_a, self.s1, 'arrival', q2_s)
        q_s, q_e = _q(1)
        shares = enrollment_shares(
            [self.school_a.id], q_s, q_e, today=q_e)
        pace = norm_pace_context(
            '7-А', MATH, self.cs_a, [self.s1], q_e,
            {}, {self.s1.id: 0}, {self.s1.id: 0}, shares=shares)
        rec = pace['by_id'][self.s1.id]
        self.assertEqual(rec['status'], PACE_UNRATED)
        self.assertFalse(rec['dot'])

    def test_ungraded_rule_intact_for_enrollee(self):
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s1, 'arrival', mid)
        q_s, q_e = _q(1)
        shares = enrollment_shares(
            [self.school_a.id], q_s, q_e, today=q_e)
        pace = norm_pace_context(
            '7-А', MATH, self.cs_a, [self.s1], q_e,
            {}, {self.s1.id: 0}, {self.s1.id: 0}, shares=shares)
        self.assertEqual(
            pace['by_id'][self.s1.id]['status'], PACE_UNGRADED)


class ImportArrivalTests(GoldenBase):
    """import_excel records Омад for brand-new students — once."""

    def _xlsx(self, rows):
        wb = Workbook()
        ws = wb.active
        for row in rows:
            ws.append(row)
        buf = io.BytesIO()
        wb.save(buf)
        return SimpleUploadedFile(
            'import.xlsx', buf.getvalue(),
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')

    def _post(self, file):
        self.client.force_login(self.admin)
        return self.client.post(
            reverse('import_excel', args=[self.school_a.id]),
            {'excel': file})

    def test_new_imported_student_gets_arrival(self):
        self._post(self._xlsx([
            ['Ному насаб', 'Синф', 'Математика'],
            ['Аҳмад Қосимов', '7-Б', 8],
        ]))
        st = Student.objects.get(
            id=f'{self.school_a.name}__7-Б__Аҳмад Қосимов')
        m = StudentMovement.objects.get(student=st)
        self.assertEqual(m.movement_type, 'arrival')
        self.assertEqual(m.date, datetime.date.today())
        self.assertFalse(m.is_manual)

    def test_reimport_no_duplicate_arrival(self):
        rows = [['Ному насаб', 'Синф'], ['Аҳмад Қосимов', '7-Б']]
        self._post(self._xlsx(rows))
        self._post(self._xlsx(rows))
        st = Student.objects.get(full_name='Аҳмад Қосимов')
        self.assertEqual(
            StudentMovement.objects.filter(
                student=st, movement_type='arrival').count(), 1)

    def test_existing_active_student_no_arrival(self):
        self._post(self._xlsx([
            ['Ному насаб', 'Синф'],
            ['Фирӯз Раҳимов', '7-А'],  # s1 already on the roster
        ]))
        self.assertFalse(
            StudentMovement.objects.filter(student=self.s1).exists())


class MovementCacheInvalidationTests(GoldenBase):
    """A movement write must dirty the ranking/readiness caches now."""

    def test_movement_save_sets_dirty_stamp(self):
        cache.delete(RANKING_DIRTY_KEY)
        _mv(self.school_a, self.s1, 'arrival', D_Q1, user=self.zavuch_a)
        self.assertIsNotNone(cache.get(RANKING_DIRTY_KEY))

    def test_movement_delete_sets_dirty_stamp(self):
        m = _mv(self.school_a, self.s1, 'arrival', D_Q1)
        cache.delete(RANKING_DIRTY_KEY)
        m.delete()
        self.assertIsNotNone(cache.get(RANKING_DIRTY_KEY))


class ReadinessSharesTests(GoldenBase):
    """The readiness board applies the same proportional requirement."""

    def test_mid_quarter_enrollee_lowers_required(self):
        from portal.views import _compute_school_readiness_payload
        make_teacher_profile(self.teacher_a, self.school_a)
        q_s, q_e = _q(1)
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s1, 'arrival', mid)
        _, activity = _compute_school_readiness_payload(
            [self.school_a], None, quarter_window=(q_s, q_e))
        norm = quarter_min_norm('7-А', MATH, self.cs_a)
        share = enrollment_shares(
            [self.school_a.id], q_s, q_e)[self.s1.id][0]
        required = proportional_min_norm(norm, share)
        teachers = activity[0]['teachers']
        self.assertEqual(len(teachers), 1)
        # Teacher owes required (s1) + full norm (s2) for the quarter.
        self.assertEqual(teachers[0]['min_grades'], norm + required)


class TeacherRatingSharesTests(GoldenBase):
    """District teacher rating uses the proportional requirement too."""

    def test_mid_quarter_student_easier_to_count(self):
        from portal.teacher_rating import collect_teacher_norm_ratings
        tp = make_teacher_profile(self.teacher_a, self.school_a)
        q_s, q_e = _q(1)
        mid = datetime.date(2026, 10, 1)
        _mv(self.school_a, self.s2, 'arrival', mid)
        payload = collect_teacher_norm_ratings(
            [self.school_a], today=q_e)
        # teacher_a owns 7-А МАТЕМАТИКА — two students, none graded yet.
        row = payload['teachers'][tp.id]
        self.assertEqual(row['total'], 2)
        self.assertEqual(row['met'], 0)

    def test_share_zero_student_not_counted(self):
        from portal.teacher_rating import collect_teacher_norm_ratings
        tp = make_teacher_profile(self.teacher_a, self.school_a)
        q_s, q_e = _q(1)
        q2_s, _ = _q(2)
        _mv(self.school_a, self.s2, 'arrival', q2_s)
        payload = collect_teacher_norm_ratings(
            [self.school_a], today=q_e)
        # s2 was not enrolled in Q1 -> only s1 counts for the quarter.
        row = payload['teachers'][tp.id]
        self.assertEqual(row['total'], 1)
