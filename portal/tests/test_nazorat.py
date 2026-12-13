"""🔎 Назорат — per-school control tab.

Zavuch is locked to their own school; superuser/staff/director may pick
any school. The page is a light shell — heavy cards render through the
nazorat_section endpoint (?name=grading|normtree|teachers|attendance|
absence|behavior), so section tests hit that endpoint directly.
"""
from django.urls import reverse

from portal.models import QuarterGrade, StudentMovement

from .helpers import (
    D_Q1, D_Q1_B, D_Q2, GoldenBase, MATH, TAJIK, make_grade,
    make_quarter_grade, make_student, make_user,
)


class NazoratTests(GoldenBase):
    """GoldenBase: school A s1+s2 in 7-А; school B s3 in 7-Б."""

    def _section(self, name, **params):
        params['name'] = name
        return self.client.get(reverse('nazorat_section'), params)

    def test_zavuch_sees_own_school_only(self):
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=9)
        self.client.force_login(self.zavuch_a)
        # Fixtures are quarter 1 — pin ?quarter=1: the page otherwise
        # defaults to today's quarter and reads empty after rollover.
        resp = self.client.get(reverse('nazorat'), {'quarter': 1})
        self.assertEqual(resp.status_code, 200)
        # The shell ships placeholders; the cards stream in per section.
        self.assertContains(resp, 'data-nzcard="grading"')
        # No school picker for a scoped zavuch.
        self.assertNotContains(resp, 'name="school_id"')
        # s1 graded; s2 ungraded -> listed by name, s3 never leaks in.
        # (The norm-pace tree may still render s1's name with her status —
        # what must not happen is her landing in the ungraded list or any
        # school-B data leaking in.)
        sec = self._section('grading', quarter=1)
        self.assertEqual(sec.status_code, 200)
        self.assertContains(sec, 'Мадина Каримова')
        stats = sec.context['stats']
        ungraded_names = [n for c in stats['classes'] for n in c['ungraded']]
        self.assertNotIn('Фирӯз Раҳимов', ungraded_names)
        self.assertIn('Мадина Каримова', ungraded_names)
        self.assertNotContains(sec, 'Ҷаҳонгир Назаров')
        # Even asking for another school_id keeps their own school.
        sec2 = self._section('grading',
                             school_id=self.school_b.id, quarter=1)
        self.assertNotContains(sec2, 'Ҷаҳонгир Назаров')

    def test_director_picks_school_and_sees_low_marks(self):
        make_quarter_grade(self.s3, '7-Б', MATH, 1, grade=3)
        self.client.force_login(self.director)
        resp = self._section(
            'grading', school_id=self.school_b.id, quarter=1)
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'Ҷаҳонгир Назаров')
        # s3 avg 3 -> counted in the 1-3 card and listed with its mean.
        stats = resp.context['stats']
        self.assertEqual(stats['totals']['low'], 1)
        self.assertEqual(
            stats['classes'][0]['low'][0]['name'], 'Ҷаҳонгир Назаров')
        self.assertEqual(stats['classes'][0]['low'][0]['avg'], 3.0)

    def test_low_band_students_listed_by_name(self):
        # s1 avg (3+4)/2 = 3.5 -> the «Холҳои 1-3» card must link to a
        # table that prints her name and mean, not just the count.
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=3)
        make_quarter_grade(self.s1, '7-А', TAJIK, 1, grade=4)
        self.client.force_login(self.zavuch_a)
        resp = self._section('grading', quarter=1)
        self.assertContains(resp, 'id="low-grades"')
        self.assertContains(resp, 'Миёнаи хол')
        html = resp.content.decode()
        low_pos = html.index('id="low-grades"')
        section = html[low_pos:]
        name_pos = section.index('Фирӯз Раҳимов')
        # The mean renders localized (3,5 with Tajik decimal comma).
        self.assertIn('3,5', section[name_pos:name_pos + 500])
        # The weak-subject column names only the dragging subject:
        # МАТЕМАТИКА (3) shows; ЗАБОНИ ТОҶИКӢ at 4 does not.
        self.assertIn('МАТЕМАТИКА (3)', section)
        self.assertNotIn('ЗАБОНИ ТОҶИКӢ', section)

    def test_low_band_empty_shows_ok_note(self):
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=8)
        make_quarter_grade(self.s2, '7-А', MATH, 1, grade=7)
        self.client.force_login(self.zavuch_a)
        resp = self._section('grading', quarter=1)
        self.assertContains(resp, 'Хонандае бо миёнаи 1–3 нест')

    def test_all_graded_shows_ok_note(self):
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=8)
        make_quarter_grade(self.s2, '7-А', MATH, 1, grade=7)
        self.client.force_login(self.zavuch_a)
        resp = self._section('grading', quarter=1)
        self.assertContains(resp, 'Ҳамаи хонандагон баҳо гирифтаанд')

    def test_provisional_only_student_counts_as_graded(self):
        # s1 has only journal marks — her stored quarter row is gone.
        # The Ҳисобот still prints her Ҷ values, so the shared merged
        # source must count her as graded, not «нагирифтаанд».
        make_grade(self.s1, subject=MATH, score=9, date=D_Q1)
        QuarterGrade.objects.filter(student=self.s1).delete()
        self.client.force_login(self.zavuch_a)
        resp = self._section('grading', quarter=1)
        stats = resp.context['stats']
        self.assertEqual(stats['totals']['graded'], 1)
        self.assertEqual(stats['totals']['ungraded'], 1)
        ungraded_names = [n for c in stats['classes'] for n in c['ungraded']]
        self.assertNotIn('Фирӯз Раҳимов', ungraded_names)
        self.assertIn('Мадина Каримова', ungraded_names)

    def test_teacher_and_anonymous_denied(self):
        resp = self.client.get(reverse('nazorat'))
        self.assertEqual(resp.status_code, 302)          # -> login
        # The section endpoint gates the same way — flat 403, no leak.
        resp = self._section('grading')
        self.assertEqual(resp.status_code, 403)
        resp = self._section('unknown-card')
        self.assertEqual(resp.status_code, 403)          # gate first
        self.client.force_login(self.teacher_a)
        resp = self.client.get(reverse('nazorat'))
        self.assertEqual(resp.status_code, 302)          # -> dashboard
        resp = self._section('grading')
        self.assertEqual(resp.status_code, 403)

    def test_unknown_section_404s(self):
        self.client.force_login(self.zavuch_a)
        self.assertEqual(self._section('').status_code, 404)
        self.assertEqual(self._section('shell').status_code, 404)

    def test_nav_link_visible_to_zavuch(self):
        self.client.force_login(self.zavuch_a)
        resp = self.client.get(reverse('dashboard'))
        self.assertContains(resp, reverse('nazorat'))

    def test_movements_link_moved_to_documents(self):
        # Омад-рафт lives under Ҳуҷҷатнигорӣ — the Назорат page no
        # longer links to it.
        self.client.force_login(self.zavuch_a)
        resp = self.client.get(reverse('nazorat'))
        self.assertEqual(resp.status_code, 200)
        self.assertNotContains(resp, reverse('student_movements'))

    def test_staff_sees_school_picker(self):
        staff = make_user('maorif_staff_nz', staff=True)
        self.client.force_login(staff)
        resp = self.client.get(reverse('nazorat'))
        self.assertEqual(resp.status_code, 200)
        self.assertContains(resp, 'name="school_id"')

    def test_attendance_month_and_quarter(self):
        # October (Q1 ends Oct 31): s1 unexcused, s2 excused + unexcused.
        # The Nov mark lands in Q2 under the official calendar.
        make_grade(self.s1, attendance='-', date=D_Q1)      # Oct 15
        make_grade(self.s2, attendance='+', date=D_Q1)      # Oct 15
        make_grade(self.s2, attendance='-', date=D_Q1_B)    # Oct 20
        make_grade(self.s1, attendance='-', date=D_Q2)      # Nov 20 (q2)
        self.client.force_login(self.zavuch_a)

        resp = self._section('attendance', att='m10')
        att = resp.context['attendance']
        cls = att['classes'][0]
        self.assertEqual(cls['class_name'], '7-А')
        self.assertEqual((cls['total'], cls['excused'], cls['unexcused']),
                         (3, 1, 2))
        self.assertEqual(att['totals']['total'], 3)
        self.assertIn('Октябр', att['period_label'])

        resp = self._section('attendance', att='q1')
        att = resp.context['attendance']
        # Q1 = Sep 1 – Oct 31: the three Oct marks; the Nov mark is out.
        self.assertEqual(att['totals']['total'], 3)
        self.assertEqual(att['totals']['unexcused'], 2)

        resp = self._section('attendance', att='m11')
        att = resp.context['attendance']
        self.assertEqual(att['totals']['total'], 1)
        self.assertEqual(att['totals']['unexcused'], 1)

        # Month dropdown offers every academic month + quarters.
        options = [v for v, _ in resp.context['att_options']]
        self.assertIn('m9', options)
        self.assertIn('m8', options)
        self.assertIn('q4', options)

    def test_absence_students_list(self):
        # s1 skips 3 unexcused in October; s2 only 1 -> below the
        # default 3+ threshold. School B's s3 never leaks in.
        for _ in range(3):
            make_grade(self.s1, attendance='-', date=D_Q1)
        make_grade(self.s2, attendance='-', date=D_Q1)
        make_grade(self.s3, attendance='-', date=D_Q1)
        self.client.force_login(self.zavuch_a)

        resp = self._section('absence', att='m10')
        rows = resp.context['absence']['rows']
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['name'], 'Фирӯз Раҳимов')
        self.assertEqual(rows[0]['n'], 3)

        # The threshold selector widens the list.
        resp = self._section('absence', att='m10', abm='1')
        self.assertEqual(len(resp.context['absence']['rows']), 2)

        # 'all' — the whole academic year, matching the student card's
        # all-time count (17-vs-10 confusion scenario).
        make_grade(self.s1, attendance='-', date=D_Q2)  # November = Q2
        resp = self._section('absence', att='all', abm='3')
        rows = resp.context['absence']['rows']
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['n'], 4)

    def test_behavior_issues_match_student_card(self):
        # The list replicates the student card's conduct semantics:
        # latest mark per subject + default 5 elsewhere. Class 7 has 17
        # subjects, so s2 needs several low marks for avg < 4.5;
        # s1's single 5 and s3 (school B) stay out.
        for subj in (MATH, TAJIK, 'АДАБИЁТИ ТОҶИК', 'ЗАБОНИ РУСӢ'):
            make_grade(self.s2, subject=subj, behavior=2, date=D_Q1)
        make_grade(self.s1, subject=MATH, behavior=5, date=D_Q1)
        make_grade(self.s3, subject=MATH, behavior=1, date=D_Q1)
        self.client.force_login(self.zavuch_a)
        resp = self._section('behavior')
        rows = resp.context['behavior']['rows']
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['name'], 'Мадина Каримова')
        self.assertEqual(rows[0]['status'], 'Қаноатбахш')
        self.assertLess(rows[0]['avg'], 4.5)

    def test_attendance_other_school_not_leaked(self):
        make_grade(self.s3, attendance='-', date=D_Q1)
        self.client.force_login(self.zavuch_a)
        resp = self._section('attendance', att='m10')
        att = resp.context['attendance']
        self.assertEqual(att['totals']['total'], 0)   # school A has none

    def test_teacher_gaps_only_listed(self):
        # 7-А МАТЕМАТИКА has 2 students; only s1 has a journal mark this
        # quarter -> teacher_1's row shows 1/2; the auto-seeded default
        # subjects (no teacher assigned) appear as таъйин нашудааст.
        make_grade(self.s1, subject=MATH, score=9, date=D_Q1)
        self.client.force_login(self.zavuch_a)
        resp = self._section('teachers', quarter=1)
        teachers = resp.context['teachers']
        math_rows = [r for r in teachers['rows'] if r['subject'] == MATH]
        self.assertEqual(len(math_rows), 1)
        row = math_rows[0]
        self.assertEqual(
            (row['class_name'], row['graded'], row['total']),
            ('7-А', 1, 2))
        self.assertEqual(row['teacher'], 'teacher_1')
        self.assertTrue(any(r['teacher'] == 'таъйин нашудааст'
                            for r in teachers['rows']))
        # School B's class never leaks into school A's page.
        self.assertFalse(any(r['class_name'] == '7-Б'
                             for r in teachers['rows']))

        # Once s2 has a mark too, the МАТЕМАТИКА gap disappears while
        # still-ungraded subjects remain listed.
        make_grade(self.s2, subject=MATH, score=8, date=D_Q1)
        resp = self._section('teachers', quarter=1)
        math_rows = [r for r in resp.context['teachers']['rows']
                     if r['subject'] == MATH]
        self.assertEqual(math_rows, [])

    def test_principal_sees_own_school_only(self):
        # School directors get the same own-school scope as zavuchs.
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=9)
        self.client.force_login(self.principal_a)
        resp = self.client.get(reverse('nazorat'), {'quarter': 1})
        self.assertEqual(resp.status_code, 200)
        # No school picker; ?school_id= cannot escape the scope.
        self.assertNotContains(resp, 'name="school_id"')
        sec = self._section('grading', quarter=1)
        self.assertContains(sec, 'Мадина Каримова')
        self.assertNotContains(sec, 'Ҷаҳонгир Назаров')
        sec2 = self._section('grading',
                             school_id=self.school_b.id, quarter=1)
        self.assertNotContains(sec2, 'Ҷаҳонгир Назаров')

    def test_principal_nav_shows_nazorat_and_documents(self):
        self.client.force_login(self.principal_a)
        resp = self.client.get(reverse('dashboard'))
        self.assertContains(resp, reverse('nazorat'))
        self.assertContains(resp, reverse('school_documents'))

    def test_teacher_control_school_isolated(self):
        # School A fully graded -> gaps only come from the auto-seeded
        # unassigned subjects; school B's 7-Б never shows up.
        make_grade(self.s1, subject=MATH, score=9, date=D_Q1)
        make_grade(self.s2, subject=MATH, score=9, date=D_Q1)
        self.client.force_login(self.zavuch_a)
        resp = self._section('teachers', quarter=1)
        rows = resp.context['teachers']['rows']
        self.assertFalse(any(r['subject'] == MATH for r in rows))
        self.assertFalse(any(r['class_name'] == '7-Б' for r in rows))
        # Un-graded subjects (СОАТИ ТАРБИЯВӢ) never appear as a gap.
        self.assertFalse(any('ТАРБИЯВ' in r['subject'] for r in rows))

    def test_q2_arrival_not_ungraded_for_q1(self):
        # Students who joined in Q2 are invisible to Q1 stats — they were
        # not enrolled and could never hold a Q1 mark.
        s4 = make_student(self.school_a, '7-А', 'Наврӯз Аҳмадов')
        StudentMovement.objects.create(
            school=self.school_a, student=s4,
            student_name=s4.full_name, class_name='7-А', gender='M',
            movement_type='arrival', date=D_Q2)
        make_quarter_grade(self.s1, '7-А', MATH, 1, grade=9)
        make_quarter_grade(self.s2, '7-А', MATH, 1, grade=8)
        self.client.force_login(self.zavuch_a)
        stats = self._section('grading', quarter=1).context['stats']
        self.assertEqual(stats['totals']['total'], 2)
        self.assertEqual(stats['totals']['ungraded'], 0)
        # In Q2 they ARE enrolled -> counted until they get marks.
        stats2 = self._section('grading', quarter=2).context['stats']
        self.assertEqual(stats2['totals']['total'], 3)
        ungraded = [n for c in stats2['classes'] for n in c['ungraded']]
        self.assertIn('Наврӯз Аҳмадов', ungraded)

    def test_teacher_gap_excludes_late_arrival(self):
        # Same rule on the teacher-gap card: the Q2 arrival must not make
        # Q1 look under-graded (2/2 not 2/3).
        s4 = make_student(self.school_a, '7-А', 'Наврӯз Аҳмадов')
        StudentMovement.objects.create(
            school=self.school_a, student=s4,
            student_name=s4.full_name, class_name='7-А', gender='M',
            movement_type='arrival', date=D_Q2)
        make_grade(self.s1, subject=MATH, score=9, date=D_Q1)
        make_grade(self.s2, subject=MATH, score=8, date=D_Q1)
        self.client.force_login(self.zavuch_a)
        resp = self._section('teachers', quarter=1)
        self.assertFalse(any(r['subject'] == MATH
                             for r in resp.context['teachers']['rows']))
        # In Q2 the gap returns while the new student is unmarked.
        resp = self._section('teachers', quarter=2)
        rows = [r for r in resp.context['teachers']['rows']
                if r['subject'] == MATH]
        self.assertEqual(len(rows), 1)
        self.assertEqual(
            (rows[0]['graded'], rows[0]['total']), (0, 3))
