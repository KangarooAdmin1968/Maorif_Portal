"""Regression tests for the Phase 9 N+1 query fixes.

Covers:
  - teacher_list: identical per-teacher output, constant query count.
  - _get_monitoring_stats: identical stat fields, bounded query count.
  - request_deactivation batch mode: same create/skip/dedupe semantics,
    bounded query count.
"""
from django.contrib.auth.models import User
from django.db import connection
from django.test import TestCase
from django.test.utils import CaptureQueriesContext
from django.urls import reverse

from portal.models import (
    ClassSubject,
    Student,
    SubjectDeactivationRequest,
    Teacher,
    TeacherProfile,
)
from portal.tests.helpers import (
    make_class_subject,
    make_school,
    make_student,
    make_teacher_profile,
    make_user,
)


class TeacherListN1Tests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.school = make_school('Мактаб №7')
        cls.zavuch = make_user('zavuch_7', role='teacher', school=cls.school)
        for i in range(15):
            t = Teacher.objects.create(
                school=cls.school, name=f'Омӯзгор {i}')
            u = make_user(f'teacher_7_{i}')
            make_teacher_profile(u, cls.school, full_name=f'Омӯзгор {i}',
                                 custom_password_set=(i % 2 == 0))
        # One teacher with no matching profile — renders '—'.
        Teacher.objects.create(school=cls.school, name='Бе профил')

    def test_output_fields_preserved(self):
        self.client.force_login(self.zavuch)
        resp = self.client.get(reverse('teacher_list',
                                       kwargs={'school_id': self.school.id}))
        self.assertEqual(resp.status_code, 200)
        teachers = list(resp.context['teachers'])
        self.assertEqual(len(teachers), 16)
        with_profile = [t for t in teachers if t.username]
        self.assertEqual(len(with_profile), 15)
        for t in with_profile:
            i = int(t.username.rsplit('_', 1)[1])
            if i % 2 == 0:
                self.assertTrue(t.is_password_private)
                self.assertIn('Рамзи шахсӣ', t.password_display)
            else:
                self.assertFalse(t.is_password_private)
                self.assertIn('@2026', t.password_display)
        no_profile = next(t for t in teachers if t.name == 'Бе профил')
        self.assertEqual(no_profile.password_display, '—')

    def test_query_count_constant(self):
        self.client.force_login(self.zavuch)
        url = reverse('teacher_list', kwargs={'school_id': self.school.id})
        with CaptureQueriesContext(connection) as ctx1:
            resp = self.client.get(url)
        self.assertEqual(resp.status_code, 200)
        n1 = len(ctx1.captured_queries)
        # Ten more teachers must not add ten more queries — under the old
        # per-teacher .first() pattern each row cost one extra lookup.
        for i in range(15, 25):
            t = Teacher.objects.create(school=self.school, name=f'Иловагӣ {i}')
            make_teacher_profile(make_user(f'teacher_7_x{i}'),
                                 self.school, full_name=f'Иловагӣ {i}')
        with CaptureQueriesContext(connection) as ctx2:
            self.client.get(url)
        # Must not grow — it may shrink because once-per-day writes
        # (DailyActivity, session seeding) only cost on the first request.
        self.assertLessEqual(len(ctx2.captured_queries), n1,
                             'teacher_list queries grew with teacher count — N+1 is back')


class MonitoringStatsN1Tests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.school_a = make_school('Мактаб №21')
        cls.school_b = make_school('Мактаб №22')
        cls.zavuch_a = make_user('zavuch_21', role='teacher',
                                 school=cls.school_a)
        make_user('zavuch_22', role='teacher', school=cls.school_b)
        # school A: 3 classes, 5 students, 2 teachers
        for cn in ('5-А', '5-Б', '6-А'):
            for i in range(2 if cn != '6-А' else 1):
                make_student(cls.school_a, cn, f'Хонанда {cn} {i}')
        Teacher.objects.create(school=cls.school_a, name='Омӯзгор А')
        Teacher.objects.create(school=cls.school_a, name='Омӯзгор Б')
        # school B: 1 class, 1 student, 0 teachers
        make_student(cls.school_b, '7-А', 'Хонанда Б')

    def test_stats_identical(self):
        from portal.views import _get_monitoring_stats
        stats = {s['school'].id: s for s in _get_monitoring_stats()}
        a, b = stats[self.school_a.id], stats[self.school_b.id]
        self.assertEqual(a['zavuch_username'], 'zavuch_21')
        self.assertIsNotNone(a['zavuch_user'])
        self.assertEqual(a['class_count'], 3)
        self.assertEqual(a['teacher_count'], 2)
        self.assertEqual(a['student_count'], 5)
        self.assertEqual(b['zavuch_username'], 'zavuch_22')
        self.assertEqual(b['class_count'], 1)
        self.assertEqual(b['teacher_count'], 0)
        self.assertEqual(b['student_count'], 1)

    def test_query_count_bounded(self):
        from portal.views import _get_monitoring_stats
        with CaptureQueriesContext(connection) as ctx:
            _get_monitoring_stats()
        # 4 grouped queries + the School scan — old code ran 4 per school.
        self.assertLess(len(ctx.captured_queries), 10,
                        'monitoring stats ran more than 10 queries')


class RequestDeactivationBatchTests(TestCase):

    @classmethod
    def setUpTestData(cls):
        cls.school = make_school('Мактаб №30')
        cls.zavuch = make_user('zavuch_30', role='teacher',
                               school=cls.school)
        cls.subject = 'ФАНИ ФАЪОЛИЯТ'
        # Ten classes with an existing active ClassSubject.
        for i in range(1, 11):
            make_class_subject(cls.school, f'{i}-А', cls.subject)

    def _post(self, classes):
        self.client.force_login(self.zavuch)
        return self.client.post(
            reverse('request_deactivation'),
            {'subject': self.subject, 'classes': classes, 'reason': 'тест'},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )

    def test_batch_creates_pending(self):
        resp = self._post(['1-А', '2-А', '11-Б'])
        self.assertEqual(resp.json()['status'], 'ok')
        self.assertEqual(
            SubjectDeactivationRequest.objects.filter(
                class_subject__school=self.school,
                class_subject__subject=self.subject,
                status='pending').count(), 2)

    def test_duplicate_blocked(self):
        self._post(['3-А'])
        resp = self._post(['3-А'])
        self.assertEqual(resp.json()['status'], 'exists')
        self.assertEqual(
            SubjectDeactivationRequest.objects.filter(
                class_subject__school=self.school,
                class_subject__subject=self.subject).count(), 1)

    def test_batch_query_count_bounded(self):
        self.client.force_login(self.zavuch)
        with CaptureQueriesContext(connection) as ctx:
            resp = self.client.post(
                reverse('request_deactivation'),
                {'subject': self.subject,
                 'classes': [f'{i}-А' for i in range(1, 11)],
                 'reason': 'тест'},
                HTTP_X_REQUESTED_WITH='XMLHttpRequest')
        self.assertEqual(resp.json()['status'], 'ok')
        self.assertEqual(
            SubjectDeactivationRequest.objects.filter(
                class_subject__school=self.school,
                class_subject__subject=self.subject).count(), 10)
        # 6 fixed queries + one INSERT per class; request-pipeline
        # (session, profile, activity) adds a handful more.
        self.assertLess(len(ctx.captured_queries), 30,
                        'batch deactivation ran more than 30 queries')
