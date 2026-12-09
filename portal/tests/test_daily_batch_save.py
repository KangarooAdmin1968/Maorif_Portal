"""Daily journal batched-save tests.

The daily journal (grade_entry) stages score/attendance/behavior edits
into the existing localStorage pending queue and flushes them in ONE POST
to daily_save. These tests cover the server contract: per-item results
keyed by input name, identical write semantics to save_grade_ajax /
monthly_save, permission/scope/lock enforcement, partial failures, and
batch atomicity. Assessment-linked cells (the Назорат mode's
ascore_/aatt_/abeh_ inputs) ride the same batch via an explicit
`assessment_id` with the work type's component semantics; quarterly
writes stay on their own endpoint and are never sent here.
"""
import datetime
import json
from unittest import mock

from django.db import connection
from django.db.models.signals import post_delete, post_save, pre_save
from django.test.utils import CaptureQueriesContext
from django.urls import reverse

from portal import views
from portal.models import (
    Assessment, Grade, QuarterGrade, StudentExemption,
    SubjectGroupMembership, TeachingGroup,
)
from portal.tests.helpers import (
    D_Q1, D_Q1_B, MATH, TAJIK, GoldenBase, lock_quarter, make_grade,
    make_student, make_teacher_profile, make_user,
)
from portal.tests.test_phase4_lessons import make_control, make_lesson

DAILY_SAVE_URL = reverse('daily_save')
D = D_Q1  # October of the current academic year, quarter 1


class DailyBatchSaveTests(GoldenBase):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)

    def _post(self, items):
        return self.client.post(
            DAILY_SAVE_URL, {'payload': json.dumps(items)}
        )

    def _item(self, student=None, field='score', value='8', key=None,
              lesson=None, subject=MATH, date=D):
        sid = student.id if student else self.s1.id
        item = {
            'key': key if key is not None else f'{field}_{sid}',
            'student_id': sid,
            'subject': subject,
            'date': date.isoformat() if date else '',
            # Legacy queue items carry these — the endpoint must ignore them.
            'type': 'daily',
            'lesson_id': str(lesson) if lesson else '',
        }
        item[field] = value
        return item

    def _result(self, data, key):
        return next(r for r in data['results'] if r['key'] == key)

    # -- batch basics --------------------------------------------------------

    def test_multiple_students_one_request(self):
        resp = self._post([
            self._item(self.s1, 'score', '8'),
            self._item(self.s2, 'score', '9'),
        ])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], 2)
        self.assertEqual(
            Grade.objects.get(student=self.s1, date=D, subject=MATH).score, 8)
        self.assertEqual(
            Grade.objects.get(student=self.s2, date=D, subject=MATH).score, 9)

    def test_score_attendance_behavior_same_batch(self):
        resp = self._post([
            self._item(self.s1, 'score', '7'),
            self._item(self.s1, 'attendance', '-'),
            self._item(self.s1, 'behavior_score', '4'),
            self._item(self.s2, 'score', '10'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 4)
        g = Grade.objects.get(student=self.s1, date=D)
        self.assertEqual(g.score, 7)
        self.assertEqual(g.attendance, '-')
        self.assertEqual(g.behavior_score, 4)

    def test_untouched_fields_not_overwritten(self):
        make_grade(self.s1, score=5, attendance='+', behavior=3)
        # Batch writes only the score — attendance/behavior survive.
        resp = self._post([self._item(self.s1, 'score', '9')])
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, date=D)
        self.assertEqual(g.score, 9)
        self.assertEqual(g.attendance, '+')
        self.assertEqual(g.behavior_score, 3)

    # -- validation preserved -------------------------------------------------

    def test_score_range_1_10_enforced_per_item(self):
        resp = self._post([
            self._item(self.s1, 'score', '11'),
            self._item(self.s1, 'score', '0', key='score_zero'),
            self._item(self.s2, 'score', '7'),
        ])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], 1)
        self.assertFalse(self._result(data, f'score_{self.s1.id}')['ok'])
        self.assertFalse(self._result(data, 'score_zero')['ok'])
        self.assertTrue(self._result(data, f'score_{self.s2.id}')['ok'])
        self.assertIn('Хол', self._result(data, f'score_{self.s1.id}')['message'])

    def test_behavior_range_1_5_enforced(self):
        resp = self._post([self._item(self.s1, 'behavior_score', '9')])
        data = resp.json()
        self.assertTrue(data['success'])
        # Out-of-range conduct normalizes to None; an all-empty row is
        # deleted rather than stored — identical to the per-cell path.
        self.assertFalse(Grade.objects.filter(student=self.s1, date=D).exists())

    def test_empty_score_deletes_empty_row(self):
        make_grade(self.s1, score=7)
        resp = self._post([self._item(self.s1, 'score', '')])
        self.assertTrue(resp.json()['success'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, date=D).exists())

    def test_empty_score_keeps_row_with_other_fields(self):
        make_grade(self.s1, score=7, attendance='-')
        resp = self._post([self._item(self.s1, 'score', '')])
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, date=D)
        self.assertIsNone(g.score)
        self.assertEqual(g.attendance, '-')

    # -- permissions / scoping -------------------------------------------------

    def test_anonymous_redirected(self):
        self.client.logout()
        resp = self._post([self._item(self.s1, 'score', '8')])
        self.assertEqual(resp.status_code, 302)

    def test_cross_school_teacher_rejected(self):
        self.client.force_login(self.teacher_b)
        resp = self._post([self._item(self.s1, 'score', '8')])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], 0)
        self.assertFalse(data['results'][0]['ok'])
        self.assertIn('Дастрасӣ', data['results'][0]['message'])
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_student_from_other_school_rejected(self):
        # teacher_a is allocated to School A 7-А; s3 lives in School B.
        resp = self._post([self._item(self.s3, 'score', '8')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('Дастрасӣ', data['results'][0]['message'])

    def test_unassigned_subject_rejected(self):
        resp = self._post([self._item(self.s1, 'score', '8', subject=TAJIK)])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('Дастрасӣ', data['results'][0]['message'])

    def test_other_class_student_rejected(self):
        other = make_student(self.school_a, '8-А', 'Тест Тестов')
        resp = self._post([self._item(other, 'score', '8')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(Grade.objects.filter(student=other).exists())

    def test_unknown_student_item_rejected(self):
        item = self._item(self.s1, 'score', '8', key='score_ghost')
        item['student_id'] = 'no-such-student'
        resp = self._post([item])
        data = resp.json()
        self.assertFalse(data['results'][0]['ok'])
        self.assertIn('ёфт нашуд', data['results'][0]['message'])

    # -- lesson scope (D1/D2/D3 + lesson-less) --------------------------------

    def test_lesson_scoped_items_write_separate_rows(self):
        l1 = make_lesson(self.cs_a, D, 1)
        l2 = make_lesson(self.cs_a, D, 2)
        resp = self._post([
            self._item(self.s1, 'score', '8', lesson=l1.id),
            self._item(self.s1, 'score', '10', lesson=l2.id),
        ])
        self.assertEqual(resp.json()['saved'], 2)
        self.assertEqual(
            Grade.objects.get(student=self.s1, lesson=l1).score, 8)
        self.assertEqual(
            Grade.objects.get(student=self.s1, lesson=l2).score, 10)

    def test_lessonless_slot_stays_distinct(self):
        l1 = make_lesson(self.cs_a, D, 1)
        resp = self._post([
            self._item(self.s1, 'score', '9'),
            self._item(self.s1, 'score', '6', lesson=l1.id),
        ])
        self.assertEqual(resp.json()['saved'], 2)
        legacy = Grade.objects.get(student=self.s1, lesson__isnull=True)
        self.assertEqual(legacy.score, 9)
        self.assertIsNone(legacy.lesson_id)
        self.assertIsNone(legacy.assessment_id)

    def test_wrong_lesson_for_date_rejected(self):
        l_other_day = make_lesson(self.cs_a, D_Q1_B, 1)
        resp = self._post([
            self._item(self.s1, 'score', '8', lesson=l_other_day.id)])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(
            Grade.objects.filter(student=self.s1, lesson=l_other_day).exists())

    def test_control_lesson_write_lands_on_linked_row(self):
        """A staged Ҷорӣ write that flushes after the slot was marked
        Назорат lands on the assessment's linked row — never a stray
        plain row inside a control column."""
        l1 = make_lesson(self.cs_a, D, 1)
        a = make_control(self.cs_a, date=D, lesson=l1)
        resp = self._post([self._item(self.s1, 'score', '8', lesson=l1.id)])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, lesson=l1)
        self.assertEqual(g.assessment_id, a.id)
        self.assertEqual(g.score, 8)

    def test_control_date_lessonless_write_lands_on_linked_row(self):
        a = make_control(self.cs_a, date=D)
        resp = self._post([self._item(self.s1, 'score', '8')])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, date=D)
        self.assertEqual(g.assessment_id, a.id)
        self.assertEqual(g.score, 8)
        self.assertFalse(Grade.objects.filter(
            student=self.s1, date=D, assessment__isnull=True).exists())

    def test_typed_control_lesson_write_rejected(self):
        l1 = make_lesson(self.cs_a, D, 1)
        Assessment.objects.create(
            class_subject=self.cs_a, date=D, quarter=1,
            category='control', number=1, lesson=l1,
            work_type='dictation')
        resp = self._post([self._item(self.s1, 'score', '8', lesson=l1.id)])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(Grade.objects.filter(student=self.s1, lesson=l1).exists())

    # -- quarter lock ----------------------------------------------------------

    def test_locked_quarter_rejected_per_item(self):
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = self._post([
            self._item(self.s1, 'score', '8'),
            self._item(self.s2, 'score', '9', date=D_Q1_B),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('баста', data['results'][0]['message'])

    # -- partial failure / per-item results ------------------------------------

    def test_partial_failure_reports_each_item(self):
        resp = self._post([
            self._item(self.s1, 'score', '99'),
            self._item(self.s2, 'score', '7'),
        ])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], 1)
        bad = self._result(data, f'score_{self.s1.id}')
        good = self._result(data, f'score_{self.s2.id}')
        self.assertFalse(bad['ok'])
        self.assertTrue(bad['message'])
        self.assertTrue(good['ok'])
        self.assertNotIn('message', good)
        self.assertEqual(
            Grade.objects.get(student=self.s2, date=D).score, 7)

    def test_duplicate_item_in_batch_no_duplicate_grade(self):
        resp = self._post([
            self._item(self.s1, 'score', '8'),
            self._item(self.s1, 'score', '8'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 2)
        self.assertEqual(
            Grade.objects.filter(student=self.s1, date=D).count(), 1)

    def test_extra_keys_ignored(self):
        # Old-queue compatibility: params-shaped items keep working and
        # unrelated extra keys are ignored.
        resp = self._post([self._item(self.s1, 'score', '8')
                           | {'quarter': '3', 'bogus_key': 'x'}])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, date=D)
        self.assertIsNone(g.assessment_id)

    def test_unknown_assessment_id_rejected_per_item(self):
        # assessment_id is authoritative now — a bogus/forged id rejects
        # only that item, never binds a stray plain row.
        resp = self._post([
            self._item(self.s1, 'score', '8') | {'assessment_id': '999999'},
            self._item(self.s2, 'score', '7'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        self.assertFalse(data['results'][0]['ok'])
        self.assertIn('Санҷиш', data['results'][0]['message'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, date=D).exists())
        self.assertEqual(
            Grade.objects.get(student=self.s2, date=D).score, 7)

    # -- payload robustness ------------------------------------------------------

    def test_malformed_payload(self):
        resp = self.client.post(DAILY_SAVE_URL, {'payload': 'not-json{'})
        self.assertFalse(resp.json()['success'])

    def test_non_list_payload(self):
        resp = self.client.post(DAILY_SAVE_URL, {'payload': '{"a": 1}'})
        self.assertFalse(resp.json()['success'])

    def test_non_dict_item_reported(self):
        resp = self._post([123, self._item(self.s1, 'score', '8')])
        data = resp.json()
        self.assertFalse(data['results'][0]['ok'])
        self.assertTrue(data['results'][1]['ok'])
        self.assertEqual(data['saved'], 1)

    def test_empty_payload_ok(self):
        resp = self._post([])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], 0)

    def test_get_rejected(self):
        resp = self.client.get(DAILY_SAVE_URL)
        self.assertEqual(resp.status_code, 405)

    # -- atomicity ---------------------------------------------------------------

    def test_unexpected_error_rolls_back_whole_batch(self):
        orig = views._save_journal_cell
        calls = [0]

        def flaky(user, item, ctx=None):
            calls[0] += 1
            if calls[0] == 2:
                raise RuntimeError('boom')
            return orig(user, item, ctx)

        with mock.patch.object(
            views, '_save_journal_cell', side_effect=flaky
        ):
            resp = self._post([
                self._item(self.s1, 'score', '8'),
                self._item(self.s2, 'score', '9'),
            ])
        data = resp.json()
        self.assertFalse(data['success'])
        # Nothing committed — the client keeps every item pending.
        self.assertFalse(Grade.objects.filter(
            student__in=[self.s1, self.s2], subject=MATH).exists())

    # -- WAL write-reservation (B3) -------------------------------------------

    @staticmethod
    def _lock_stmt_index(sqls):
        """Index of the lock-acquisition zero-row UPDATE in a query log."""
        return next(
            i for i, s in enumerate(sqls)
            if s.lstrip().upper().startswith('UPDATE')
            and Grade._meta.db_table in s
            and 'id = -1' in s
        )

    def test_lock_update_is_first_statement_inside_atomic(self):
        # B3: the zero-row UPDATE must run immediately after the
        # transaction opens — a SAVEPOINT under TestCase's outer atomic
        # (BEGIN on production autocommit) — so the SQLite write
        # reservation is taken before any read can pin a WAL snapshot.
        with CaptureQueriesContext(connection) as ctx:
            resp = self._post([self._item(self.s1, 'score', '8')])
        self.assertTrue(resp.json()['success'])
        self.assertEqual(
            Grade.objects.get(student=self.s1, date=D, subject=MATH)
            .score, 8)
        sqls = [q['sql'] for q in ctx.captured_queries]
        upd = self._lock_stmt_index(sqls)
        # The closest transaction opener must be the UPDATE's immediate
        # predecessor: no statement — in particular no SELECT — may run
        # inside the atomic block before the reservation is taken.
        opener = max(
            i for i, s in enumerate(sqls[:upd])
            if s.lstrip().upper().startswith(('SAVEPOINT', 'BEGIN'))
        )
        self.assertEqual(opener, upd - 1)

    def test_lock_update_writes_nothing_and_fires_no_signals(self):
        # With a payload that yields no grade save, the lock UPDATE is
        # the only write inside the transaction; raw SQL must not invoke
        # model signals (Grade carries the ranking-cache invalidation
        # receivers) and must leave the table untouched.
        fired = []

        def receiver(sender, **kwargs):
            fired.append(sender)

        sigs = {'pre_save': pre_save, 'post_save': post_save,
                'post_delete': post_delete}
        for name, sig in sigs.items():
            sig.connect(receiver, sender=Grade, weak=False,
                        dispatch_uid=f'b3-{name}')
        try:
            with CaptureQueriesContext(connection) as ctx:
                # Unknown student: reads run inside the transaction but
                # no grade row is ever saved.
                resp = self._post([
                    self._item(self.s1, 'score', '8')
                    | {'student_id': 'no-such-student'}
                ])
        finally:
            for name, sig in sigs.items():
                sig.disconnect(dispatch_uid=f'b3-{name}')
        self.assertTrue(resp.json()['success'])
        sqls = [q['sql'] for q in ctx.captured_queries]
        self._lock_stmt_index(sqls)  # reservation statement still ran
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())
        self.assertEqual(fired, [])


# ---------------------------------------------------------------------------
# Assessment-linked cells (Назорат mode) in the same batched POST
# ---------------------------------------------------------------------------

class DailyBatchAssessmentTests(GoldenBase):
    """ascore_/aatt_/abeh_ items carry an explicit assessment_id and apply
    the work type's component semantics — identical outcome to the old
    per-cell save_grade_ajax path, one transaction for the whole batch."""

    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)

    def _post(self, items):
        return self.client.post(
            DAILY_SAVE_URL, {'payload': json.dumps(items)})

    def _item(self, student=None, field='score', value='8', key=None,
              lesson=None, subject=MATH, date=D):
        sid = student.id if student else self.s1.id
        item = {
            'key': key if key is not None else f'{field}_{sid}',
            'student_id': sid,
            'subject': subject,
            'date': date.isoformat() if date else '',
            'type': 'daily',
            'lesson_id': str(lesson) if lesson else '',
        }
        item[field] = value
        return item

    def _aitem(self, student, assessment, field='score', value='8',
               key=None, lesson=None, subject=MATH, date=None, extra=None):
        item = {
            'key': key or 'a%s_%s_%s' % (
                (field or 'pts')[:3], assessment.id, student.id),
            'student_id': student.id,
            'subject': subject,
            'date': (date or assessment.date).isoformat(),
            'type': 'daily',
            'lesson_id': str(lesson) if lesson else '',
            'assessment_id': str(assessment.id),
        }
        if field:
            item[field] = value
        if extra:
            item.update(extra)
        return item

    def test_untyped_assessment_score(self):
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([self._aitem(self.s1, a)])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual(g.score, 8)
        res = data['results'][0]
        self.assertEqual(res['score'], 8)
        self.assertEqual(res['display'], '8')

    def test_assessment_attendance_and_behavior(self):
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([
            self._aitem(self.s1, a, 'attendance', '-'),
            self._aitem(self.s1, a, 'behavior_score', '4',
                        key=f'abeh_{a.id}_{self.s1.id}'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 2)
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual(g.attendance, '-')
        self.assertEqual(g.behavior_score, 4)

    def test_paired_work_accepts_slash(self):
        a = make_control(self.cs_a, date=D, number=1)
        a.work_type = 'retelling'
        a.save(update_fields=['work_type'])
        resp = self._post([self._aitem(self.s1, a, 'score', '8/9')])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual(g.score, 8.5)
        self.assertEqual(len(g.components), 2)
        res = data['results'][0]
        self.assertEqual(res['score'], 8.5)
        self.assertEqual(res['display'], '8/9')

    def test_single_semantics_rejects_slash(self):
        a = make_control(self.cs_a, date=D, number=1)
        a.work_type = 'dictation'
        a.save(update_fields=['work_type'])
        resp = self._post([self._aitem(self.s1, a, 'score', '8/9')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(data['results'][0]['ok'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=a).exists())

    def test_test_points_converted(self):
        a = make_control(self.cs_a, date=D, number=1)
        a.work_type = 'test'
        a.save(update_fields=['work_type'])
        resp = self._post([self._aitem(
            self.s1, a, field=None,
            extra={'points_achieved': '18', 'points_possible': '20'})])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual(g.points_achieved, 18)
        self.assertEqual(g.points_possible, 20)
        self.assertEqual(g.score, 9)   # 90% -> conversion band 9

    def test_points_rejected_for_untyped_work(self):
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([self._aitem(
            self.s1, a, field=None,
            extra={'points_achieved': '18', 'points_possible': '20'})])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(data['results'][0]['ok'])

    def test_assessment_date_authoritative(self):
        # A forged/mismatched item date is ignored — the row lands on the
        # assessment's own date.
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([self._aitem(self.s1, a, date=D_Q1_B)])
        self.assertEqual(resp.json()['saved'], 1)
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual(g.date, D)

    def test_foreign_school_assessment_rejected(self):
        a = make_control(self.cs_b, date=D, number=1)
        resp = self._post([self._aitem(self.s1, a)])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('тааллуқ', data['results'][0]['message'])

    def test_locked_quarter_rejected(self):
        a = make_control(self.cs_a, date=D, number=1)
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = self._post([self._aitem(self.s1, a)])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('баста', data['results'][0]['message'])

    def test_two_assessments_same_slot_disambiguated(self):
        a1 = make_control(self.cs_a, date=D, number=1)
        a2 = make_control(self.cs_a, date=D, number=2)
        resp = self._post([
            self._aitem(self.s1, a1, 'score', '8'),
            self._aitem(self.s1, a2, 'score', '5',
                        key=f'ascore_{a2.id}_{self.s1.id}'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 2)
        self.assertEqual(
            Grade.objects.get(student=self.s1, assessment=a1).score, 8)
        self.assertEqual(
            Grade.objects.get(student=self.s1, assessment=a2).score, 5)

    def test_mixed_daily_and_assessment_items(self):
        a = make_control(self.cs_a, date=D_Q1_B, number=1)
        resp = self._post([
            self._item(self.s1, 'score', '9'),
            self._aitem(self.s2, a, 'score', '6'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 2)
        self.assertEqual(
            Grade.objects.get(student=self.s1, date=D,
                              assessment__isnull=True).score, 9)
        self.assertEqual(
            Grade.objects.get(student=self.s2, assessment=a).score, 6)

    def test_clearing_score_deletes_row_and_echoes_empty(self):
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([self._aitem(self.s1, a, 'score', '8')])
        self.assertEqual(resp.json()['saved'], 1)
        resp = self._post([self._aitem(self.s1, a, 'score', '')])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        self.assertIsNone(data['results'][0]['score'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=a).exists())

    def test_quarter_grade_recalculated(self):
        a = make_control(self.cs_a, date=D, number=1)
        resp = self._post([self._aitem(self.s1, a, 'score', '8')])
        self.assertTrue(resp.json()['success'])
        qg = QuarterGrade.objects.get(
            student=self.s1, subject=MATH, quarter=1)
        self.assertEqual(qg.grade, 8)


# ---------------------------------------------------------------------------
# grade_entry page wiring — batched-save UI must be present in the template
# ---------------------------------------------------------------------------

class DailyBatchWiringTests(GoldenBase):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)
        self.url = reverse('grade_entry', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А',
            'subject': MATH,
        })

    def test_page_renders(self):
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, 200)
        self.assertTemplateUsed(resp, 'portal/grade_entry.html')

    def test_batch_endpoint_url_present(self):
        html = self.client.get(self.url).content.decode()
        self.assertIn(reverse('daily_save'), html)

    def test_save_bar_and_leave_modal_markup(self):
        html = self.client.get(self.url).content.decode()
        for marker in (
            'id="save-bar"', 'id="save-count"', 'id="leave-modal"',
            'id="lv-save"', 'id="lv-stay"', 'id="lv-leave"',
        ):
            self.assertIn(marker, html)

    def test_tajik_unsaved_warning_strings(self):
        html = self.client.get(self.url).content.decode()
        self.assertIn('Шумо баҳоҳои сабтнашуда доред', html)
        self.assertIn('Сабт ва гузаштан', html)
        self.assertIn('Дар саҳифа мондан', html)
        self.assertIn('Бе сабт баромадан', html)

    def test_navigation_guard_hooks_present(self):
        html = self.client.get(self.url).content.decode()
        for marker in ('beforeunload', 'requestNav', 'hasPending',
                       'flushDailyBatch', 'savePendingNow'):
            self.assertIn(marker, html)

    def test_legacy_single_save_endpoint_still_wired(self):
        # Quarterly cells keep the per-cell endpoint.
        html = self.client.get(self.url).content.decode()
        self.assertIn(reverse('save_grade_ajax'), html)

    def test_assessment_cells_ride_the_daily_batch(self):
        # Назорат (ascore_/aatt_/abeh_) edits stage into the same pending
        # queue and flush through the batch payload with assessment_id.
        html = self.client.get(self.url).content.decode()
        self.assertIn("item.params.type === 'daily'", html)
        self.assertNotIn("!item.params.assessment_id", html)
        self.assertIn("params.assessment_id = assessmentId", html)
        self.assertIn("assessment_id: p.assessment_id || ''", html)

    def test_writes_use_immutable_page_date(self):
        # Cancelled date navigation must never desync writes: saveDaily's
        # params and the localStorage queue key bind the rendered page date,
        # not the mutable date-picker input.
        html = self.client.get(self.url).content.decode()
        self.assertIn('const pageDate = "', html)
        self.assertIn('date: pageDate', html)
        self.assertIn('_${pageDate}', html)
        self.assertNotIn("getElementById('daily-date').value", html)

    def test_stay_button_restores_page_date(self):
        # "Дар саҳифа мондан" resets the picker to the rendered page date.
        html = self.client.get(self.url).content.decode()
        self.assertIn('dd.value = pageDate', html)

    def test_save_pending_now_releases_inflight_on_error(self):
        # A rejection inside syncPending must not wedge the save UI.
        html = self.client.get(self.url).content.decode()
        self.assertIn('.catch(', html)
        self.assertIn('.finally(', html)
        self.assertIn('flushInFlight = false', html)

    def test_offline_edit_gets_pending_visual_state(self):
        # The pending field styling is applied before the connectivity
        # check, so offline edits show the amber state immediately.
        html = self.client.get(self.url).content.decode()
        branch = html.index('pushPending({name: input.name')
        pending = html.index("input.classList.add('field-pending')", branch)
        offline = html.index(
            'if (!navigator.onLine) showOfflineBanner();', branch
        )
        self.assertLess(pending, offline)

    # -- keyboard navigation wiring -------------------------------------------

    def test_score_enter_uses_vertical_mover(self):
        # Enter on a "Хол" cell moves down the score column, not across
        # the row: .daily-input is bound to a column-scoped mover.
        html = self.client.get(self.url).content.decode()
        self.assertIn('function onScoreKeydown', html)
        self.assertIn('function moveFocusVertical', html)
        self.assertIn("querySelectorAll('.daily-input')", html)
        self.assertIn("'keydown', onScoreKeydown", html)

    def test_shift_enter_direction_and_prevent_default(self):
        # Shift+Enter steps up (-1) vs Enter down (+1), and Enter still
        # suppresses the implicit grade-form submission.
        html = self.client.get(self.url).content.decode()
        fn = html.index('function onScoreKeydown')
        body = html.index('moveFocusVertical(this', fn)
        self.assertIn('e.preventDefault()', html[fn:body])
        self.assertIn('e.shiftKey ? -1 : 1', html[fn:body])

    def test_arrows_and_tab_not_intercepted(self):
        # ArrowUp/ArrowDown keep their native number-input stepping;
        # Tab is never intercepted anywhere in this page.
        html = self.client.get(self.url).content.decode()
        script = html[html.index('<script>'):html.rindex('</script>')]
        self.assertNotIn('ArrowUp', script)
        self.assertNotIn('ArrowDown', script)
        self.assertNotIn("'Tab'", script)
        self.assertNotIn('"Tab"', script)

    def test_other_fields_keep_horizontal_enter(self):
        # Attendance/behavior/quarterly keep the existing flat mover.
        html = self.client.get(self.url).content.decode()
        self.assertIn('function onGradeKeydown', html)
        self.assertIn('function moveFocus(', html)
        self.assertIn(
            "querySelectorAll('.daily-att, .daily-behavior, "
            ".q-input, .att-input')",
            html,
        )

    def test_assessment_cells_keep_flat_mover(self):
        # ascore_* cells reuse .daily-input; the score handler must fall
        # back to moveFocus for them.
        html = self.client.get(self.url).content.decode()
        fn = html.index('function onScoreKeydown')
        body = html.index('moveFocusVertical(this', fn)
        self.assertIn('this.dataset.assessmentId', html[fn:body])
        self.assertIn('moveFocus(this, e.shiftKey ? -1 : 1)',
                      html[fn:body])


# ---------------------------------------------------------------------------
# Per-batch memoization — invariant lookups are resolved once per request.
# These tests lock the boundary: faster, never different.
# ---------------------------------------------------------------------------

class DailyBatchMemoizationTests(GoldenBase):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)
        # Warm the request pipeline once: the first authenticated POST of
        # the day performs one-off session/DailyActivity writes that would
        # skew a query-count comparison.
        self.client.post(DAILY_SAVE_URL, {'payload': '[]'})

    def _post(self, items):
        return self.client.post(
            DAILY_SAVE_URL, {'payload': json.dumps(items)}
        )

    def _item(self, student, field='score', value='8', subject=MATH,
              date=D, lesson=None):
        item = {
            'key': f'{field}_{student.id}',
            'student_id': student.id,
            'subject': subject,
            'date': date.isoformat(),
            'lesson_id': str(lesson) if lesson else '',
        }
        item[field] = value
        return item

    def test_invariant_lookups_do_not_scale_with_items(self):
        # Six cells of one column share (school, class, subject, date):
        # permission, ClassSubject, scope and lock checks must be resolved
        # once, while per-item work (student fetch, grade read/write) keeps
        # running for every item.
        students = [self.s1, self.s2] + [
            make_student(self.school_a, '7-А', f'Хонандаи {i}')
            for i in range(4)
        ]
        with CaptureQueriesContext(connection) as one:
            resp = self._post([self._item(students[0])])
        self.assertTrue(resp.json()['success'])
        with CaptureQueriesContext(connection) as many:
            resp = self._post([self._item(s) for s in students])
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['saved'], len(students))
        # Sub-linear total: one-item request does ~the same per-cell work.
        self.assertLess(len(many), len(one) * len(students) // 2)
        hits = lambda table: sum(
            1 for q in many if table in q['sql'].lower())
        # Each invariant lookup runs once per batch, not once per item —
        # permission CS filter + CS lookup, and the lesson-less Assessment
        # scope check JOINs classsubject (all resolved once):
        self.assertLessEqual(hits('portal_classsubject'), 3)
        # The deferred derived-grade pass adds exactly one batched lock
        # fetch on top of the memoized per-cell lock check.
        self.assertLessEqual(hits('portal_quarterlock'), 2)
        # Scope check (once) + the bulk recalc source pool and the response
        # payload pool, each selecting assessment in one JOINed query.
        self.assertLessEqual(hits('portal_assessment'), 3)
        # Per-item work still happens per item: 6 student fetches.
        self.assertGreaterEqual(
            hits('portal_student'), len(students))

    def test_memoization_does_not_leak_permission_across_subjects(self):
        # An allowed item must not make a denied subject's lookup succeed:
        # the memo is keyed per (school, class, subject).
        resp = self._post([
            self._item(self.s1, subject=MATH),
            self._item(self.s1, subject=TAJIK),   # teacher_a not allocated
            self._item(self.s2, subject=MATH),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 2)
        denied = next(r for r in data['results'] if not r['ok'])
        self.assertIn('Дастрасӣ', denied['message'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, subject=TAJIK).exists())

    def test_memoization_enforces_group_membership_per_student(self):
        # Grouped CS: teacher's own group contains only s1 — the per-CS
        # writable set must still reject s2 inside the same batch.
        profile = make_teacher_profile(self.teacher_a, self.school_a)
        group = TeachingGroup.objects.create(
            class_subject=self.cs_a, label='Гурӯҳи 1', teacher=profile)
        SubjectGroupMembership.objects.create(
            class_subject=self.cs_a, group=group, student=self.s1)
        resp = self._post([
            self._item(self.s1, 'score', '8'),
            self._item(self.s2, 'score', '9'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        self.assertTrue(
            Grade.objects.filter(student=self.s1, date=D).exists())
        self.assertFalse(
            Grade.objects.filter(student=self.s2, date=D).exists())

    def test_home_group_does_not_scope_class_journal(self):
        # Regression (production 14.11): a CS carrying only an active
        # таҳсил дар хона group scoped the writable set to an empty
        # frozenset — every class-teacher cell failed 'Дастрасӣ манъ
        # аст.' A home group alone must NOT group-scope the class journal:
        # the class teacher keeps non-home students, the home student is
        # writable only by their own home-group teacher.
        home_user = make_user(
            'teacher_home', role='teacher', school=self.school_a)
        home_profile = make_teacher_profile(home_user, self.school_a)
        home_group = TeachingGroup.objects.create(
            class_subject=self.cs_a, label='Таҳсил дар хона',
            teacher=home_profile, is_home=True)
        SubjectGroupMembership.objects.create(
            class_subject=self.cs_a, group=home_group, student=self.s2)
        StudentExemption.objects.create(
            student=self.s2, reason='home',
            start_date=datetime.date(2026, 9, 1))
        resp = self._post([
            self._item(self.s1, 'score', '8'),
            self._item(self.s2, 'score', '9'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        self.assertTrue(
            Grade.objects.filter(student=self.s1, date=D).exists())
        self.assertFalse(
            Grade.objects.filter(student=self.s2, date=D).exists())
        # The home group's own teacher reaches the home student.
        self.client.force_login(home_user)
        resp = self._post([self._item(self.s2, 'score', '9')])
        self.assertEqual(resp.json()['saved'], 1)
        self.assertTrue(
            Grade.objects.filter(student=self.s2, date=D).exists())

    def test_scope_error_memoized_with_identical_message(self):
        # Same forged lesson for two students: one resolved (rejected)
        # outcome, identical per-item message — no cross-item leakage.
        lesson = make_lesson(self.cs_a, D_Q1_B, 1)  # wrong date for D
        resp = self._post([
            self._item(self.s1, lesson=lesson.id),
            self._item(self.s2, lesson=lesson.id),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(data['results'][0]['ok'])
        self.assertFalse(data['results'][1]['ok'])
        self.assertEqual(
            data['results'][0]['message'], data['results'][1]['message'])

    def test_monthly_save_unchanged_uses_fresh_per_item_context(self):
        # monthly_save intentionally does not share a memo across items.
        from portal.tests.helpers import make_grade as _mk  # noqa
        resp = self.client.post(
            reverse('monthly_save'),
            {'payload': json.dumps([
                {'key': 'a', 'student_id': self.s1.id, 'subject': MATH,
                 'date': D.isoformat(), 'lesson_id': '', 'score': '8'},
            ])},
        )
        self.assertTrue(resp.json()['success'])
        self.assertEqual(
            Grade.objects.get(student=self.s1, date=D).score, 8)
