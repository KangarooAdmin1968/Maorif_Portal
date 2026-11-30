"""«Фикри шумо барои маориф» — anonymous parent feedback on the public
student page. One row per student: a resubmission replaces the choice,
never duplicates. The school is inferred from the student, so a vote
can only land on the child's own school."""
from django.test import Client

from portal.models import ParentFeedback
from portal.tests.helpers import GoldenBase


class ParentFeedbackTests(GoldenBase):
    """Feedback submit/revote/report flow."""

    def setUp(self):
        super().setUp()
        self.client = Client()
        self.url = f'/student/{self.s1.id}/'

    def test_post_creates_row(self):
        resp = self.client.post(
            self.url, {'feedback_choice': ParentFeedback.CHOICE_SUPPORT})
        self.assertEqual(resp.status_code, 302)
        fb = ParentFeedback.objects.get(student=self.s1)
        self.assertEqual(fb.choice, ParentFeedback.CHOICE_SUPPORT)
        # School comes from the student, never from the form.
        self.assertEqual(fb.school, self.s1.school)

    def test_revote_replaces_choice(self):
        self.client.post(
            self.url, {'feedback_choice': ParentFeedback.CHOICE_SUPPORT})
        self.client.post(
            self.url, {'feedback_choice': ParentFeedback.CHOICE_PORTAL_HARD})
        self.assertEqual(ParentFeedback.objects.count(), 1)
        self.assertEqual(
            ParentFeedback.objects.get(student=self.s1).choice,
            ParentFeedback.CHOICE_PORTAL_HARD)

    def test_invalid_choice_writes_nothing(self):
        resp = self.client.post(
            self.url, {'feedback_choice': 'bogus'})
        self.assertEqual(resp.status_code, 302)
        self.assertEqual(ParentFeedback.objects.count(), 0)

    def test_get_renders_form(self):
        resp = self.client.get(self.url)
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'Фикри шумо барои маориф')
        self.assertContains(resp, 'feedback_choice')

    def test_thanks_after_submit(self):
        resp = self.client.get(self.url + '?fb=1')
        self.assertContains(resp, 'Фикри шумо расид')

    def test_board_groups_counts_per_school(self):
        ParentFeedback.objects.create(
            student=self.s1, school=self.s1.school,
            choice=ParentFeedback.CHOICE_SUPPORT)
        ParentFeedback.objects.create(
            student=self.s2, school=self.s2.school,
            choice=ParentFeedback.CHOICE_REGULAR_JOURNAL)
        ParentFeedback.objects.create(
            student=self.s3, school=self.s3.school,
            choice=ParentFeedback.CHOICE_PORTAL_HARD)
        resp = self.client.get('/fikri-volidon/')
        self.assertEqual(resp.status_code, 200)
        # counts lists follow CHOICES order: support, regular, hard.
        rows = {r['school'].id: r for r in resp.context['rows']}
        self.assertEqual(rows[self.school_a.id]['counts'], [1, 1, 0])
        self.assertEqual(rows[self.school_b.id]['counts'], [0, 0, 1])
        self.assertEqual(resp.context['totals'], [1, 1, 1])
        self.assertContains(resp, 'Фикрҳои волидон')
        self.assertContains(resp, 'Умумӣ кӯринишда')

    def test_board_sorted_by_journal_rank(self):
        # Warm the norm cache with a minimal payload: school A at 100%
        # (rank 1), school B at 0% (rank 2) — the board must list A first.
        import time
        from django.core.cache import cache
        from portal.teacher_rating import TEACHER_NORM_CACHE_KEY
        payload = {'teachers': {
            1: {'school_id': self.school_a.id, 'met': 1, 'total': 1},
            2: {'school_id': self.school_b.id, 'met': 0, 'total': 1},
        }, 'school_order': {}}
        cache.set(TEACHER_NORM_CACHE_KEY, (time.time() + 1, payload))
        resp = self.client.get('/fikri-volidon/')
        rows = resp.context['rows']
        self.assertEqual(rows[0]['school'], self.school_a)
        self.assertEqual(rows[1]['school'], self.school_b)
        self.assertEqual(rows[0]['rank'], 1)
        self.assertEqual(rows[1]['rank'], 2)

    def test_nazorat_shows_counts_for_admin(self):
        ParentFeedback.objects.create(
            student=self.s1, school=self.s1.school,
            choice=ParentFeedback.CHOICE_REGULAR_JOURNAL)
        ParentFeedback.objects.create(
            student=self.s2, school=self.s2.school,
            choice=ParentFeedback.CHOICE_REGULAR_JOURNAL)
        self.client.force_login(self.admin)
        resp = self.client.get(
            f'/nazorat/?school_id={self.school_a.id}')
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'Фикрҳои волидон')
        rows = {r['label']: r['count'] for r in
                resp.context['parent_feedback']}
        self.assertEqual(rows[dict(ParentFeedback.CHOICES)[
            ParentFeedback.CHOICE_REGULAR_JOURNAL]], 2)
        self.assertEqual(rows[dict(ParentFeedback.CHOICES)[
            ParentFeedback.CHOICE_SUPPORT]], 0)
