"""Phase 3 tests: assessment-aware teacher journal endpoints.

Covers:
    assessment_save  — create/edit Назорат assessments, auto-numbering,
                       quarter derivation, late АҶМ toggle, lock checks
    save_grade_ajax  — assessment_id/lesson_id validation, component input
                       ('8/9', '8/9/10'), identity/dedup, delete semantics,
                       permission and cross-scope rejection
    legacy behavior  — no assessment_id means the old daily path is intact
"""
import datetime

from django.urls import reverse

from portal.models import Assessment, ClassSubject, Grade, Lesson, QuarterGrade, Student
from portal.tests.helpers import (
    D_Q1, D_Q1_B, D_Q2, MATH, TAJIK, GoldenBase, lock_quarter,
    make_class_subject, make_grade, make_quarter_grade,
)
from portal.views import (
    _all_student_gpas, calc_quarter_value, collect_quarter_inputs,
    parse_result_input,
)

AJAX_URL = reverse('save_grade_ajax')
ASSESS_URL = reverse('assessment_save')


def post_grade(client, student, score=None, assessment=None, subject=MATH,
               date=D_Q1, extra=None):
    data = {
        'student_id': student.id,
        'subject': subject,
        'date': date.isoformat() if date else '',
        'type': 'daily',
    }
    if score is not None:
        data['score'] = score
    if assessment is not None:
        data['assessment_id'] = assessment.id
    if extra:
        data.update(extra)
    return client.post(AJAX_URL, data)


def post_assessment(client, cs, date=D_Q1, title='', number=None, is_ajm=False,
                    assessment=None, extra=None):
    data = {
        'class_subject_id': cs.id,
        'date': date.isoformat() if date else '',
        'title': title,
        'is_ajm': '1' if is_ajm else '0',
    }
    if number is not None:
        data['number'] = number
    if assessment is not None:
        data['assessment_id'] = assessment.id
    if extra:
        data.update(extra)
    return client.post(ASSESS_URL, data)


def make_control(cs, date=D_Q1, quarter=1, number=None, is_ajm=False, title=''):
    return Assessment.objects.create(
        class_subject=cs, date=date, quarter=quarter, category='control',
        number=number, title=title, is_ajm=is_ajm,
    )


# ---------------------------------------------------------------------------
# parse_result_input — the server-side parser
# ---------------------------------------------------------------------------


class ParseResultInputTests(GoldenBase):
    def test_single_score(self):
        self.assertEqual(parse_result_input('9'), (9, None))

    def test_two_components(self):
        self.assertEqual(parse_result_input('8/9'), (8.5, [8, 9]))

    def test_three_components(self):
        self.assertEqual(parse_result_input('8/9/10'), (9.0, [8, 9, 10]))

    def test_empty_clears(self):
        self.assertEqual(parse_result_input(''), (None, None))
        self.assertEqual(parse_result_input('   '), (None, None))
        self.assertEqual(parse_result_input(None), (None, None))

    def test_whitespace_tolerated(self):
        self.assertEqual(parse_result_input(' 8/9 '), (8.5, [8, 9]))

    def test_rejects_malformed(self):
        for bad in ('8/x', '0/9', '11/9', '8/', '/9', '8//9', '8/9/10/9',
                    '8.5/9', 'x/9', '8-9', '8;9'):
            with self.assertRaises(ValueError, msg=f'input {bad!r}'):
                parse_result_input(bad)

    def test_rejects_out_of_range_single(self):
        for bad in ('0', '11', 'abc'):
            with self.assertRaises(ValueError, msg=f'input {bad!r}'):
                parse_result_input(bad)

    def test_score_is_never_a_string(self):
        score, _ = parse_result_input('8/9')
        self.assertIsInstance(score, float)
        score, _ = parse_result_input('9')
        self.assertIsInstance(score, int)


# ---------------------------------------------------------------------------
# assessment_save — create / edit / auto-number / locks
# ---------------------------------------------------------------------------


class AssessmentSaveTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)

    # 1
    def test_create_control_assessment(self):
        resp = post_assessment(self.client, self.cs_a, title='Диктант')
        self.assertTrue(resp.json()['success'])
        a = Assessment.objects.get(class_subject=self.cs_a)
        self.assertEqual(a.category, 'control')
        self.assertEqual(a.title, 'Диктант')
        self.assertFalse(a.is_ajm)

    # 2
    def test_quarter_derived_from_date(self):
        post_assessment(self.client, self.cs_a, date=D_Q2)
        self.assertEqual(
            Assessment.objects.get(class_subject=self.cs_a).quarter, 2
        )

    # 3
    def test_category_always_control(self):
        post_assessment(self.client, self.cs_a, extra={'category': 'current'})
        self.assertEqual(
            Assessment.objects.get(class_subject=self.cs_a).category, 'control'
        )

    # 4
    def test_double_submit_no_duplicate(self):
        data = {'title': 'Кори назоравӣ', 'number': '3'}
        post_assessment(self.client, self.cs_a, **data)
        post_assessment(self.client, self.cs_a, **data)
        self.assertEqual(
            Assessment.objects.filter(class_subject=self.cs_a).count(), 1
        )

    def test_auto_number_increments(self):
        post_assessment(self.client, self.cs_a)
        post_assessment(self.client, self.cs_a, date=D_Q1_B)
        numbers = sorted(
            Assessment.objects.filter(class_subject=self.cs_a)
            .values_list('number', flat=True)
        )
        self.assertEqual(numbers, [1, 2])

    def test_explicit_number_respected(self):
        post_assessment(self.client, self.cs_a, number='5')
        self.assertEqual(
            Assessment.objects.get(class_subject=self.cs_a).number, 5
        )

    def test_edit_title_number_ajm(self):
        a = make_control(self.cs_a, number=1)
        resp = post_assessment(
            self.client, self.cs_a, assessment=a,
            title='Нав', number='2', is_ajm=True,
        )
        self.assertTrue(resp.json()['success'])
        a.refresh_from_db()
        self.assertEqual((a.title, a.number, a.is_ajm), ('Нав', 2, True))

    def test_summative_work_type_pins_ajm(self):
        # «Арзёбии ҷамъбастӣ» belongs to the АҶМ pool by definition — the
        # flag is pinned server-side even when the form posts is_ajm=0.
        resp = post_assessment(self.client, self.cs_a,
                               extra={'work_type': 'summative'})
        self.assertTrue(resp.json()['success'])
        a = Assessment.objects.get(class_subject=self.cs_a)
        self.assertEqual(a.work_type, 'summative')
        self.assertTrue(a.is_ajm)
        label = resp.json()['assessment']['label']
        self.assertIn('Арзёбии ҷамъбастӣ', label)
        self.assertIn('АҶМ', label)

    def test_edit_to_summative_pins_ajm(self):
        a = make_control(self.cs_a, number=1)
        resp = post_assessment(self.client, self.cs_a, assessment=a,
                               extra={'work_type': 'summative'})
        self.assertTrue(resp.json()['success'])
        a.refresh_from_db()
        self.assertEqual(a.work_type, 'summative')
        self.assertTrue(a.is_ajm)

    def test_summative_work_type_in_choices(self):
        from portal.assessment_catalog import get_work_type, work_type_choices
        self.assertIn(('summative', 'Арзёбии ҷамъбастӣ'), work_type_choices())
        cfg = get_work_type('summative')
        self.assertEqual(cfg['semantics'], 'single')
        self.assertEqual(cfg['default_purpose'], 'summative')
        self.assertTrue(cfg['period_contribution'])

    def test_edit_preserves_original_date_and_quarter(self):
        # Regression: the UI always posts the viewed journal date; editing
        # must not silently move the assessment to that date/quarter.
        a = make_control(self.cs_a, date=D_Q1, quarter=1, number=1)
        resp = post_assessment(
            self.client, self.cs_a, assessment=a, date=D_Q2,
            title='Таҳрир', number='4', is_ajm=True,
        )
        self.assertTrue(resp.json()['success'])
        a.refresh_from_db()
        self.assertEqual(a.date, D_Q1)
        self.assertEqual(a.quarter, 1)
        self.assertEqual((a.title, a.number, a.is_ajm), ('Таҳрир', 4, True))

    def test_unauthorized_teacher_cannot_create(self):
        self.client.force_login(self.teacher_b)
        resp = post_assessment(self.client, self.cs_a)
        self.assertEqual(resp.status_code, 403)
        self.assertFalse(
            Assessment.objects.filter(class_subject=self.cs_a).exists()
        )

    # 32
    def test_locked_quarter_blocks_create(self):
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = post_assessment(self.client, self.cs_a, date=D_Q1)
        self.assertFalse(resp.json()['success'])
        self.assertFalse(
            Assessment.objects.filter(class_subject=self.cs_a).exists()
        )

    def test_locked_quarter_blocks_edit(self):
        a = make_control(self.cs_a)
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = post_assessment(self.client, self.cs_a, assessment=a, is_ajm=True)
        self.assertFalse(resp.json()['success'])
        a.refresh_from_db()
        self.assertFalse(a.is_ajm)


# ---------------------------------------------------------------------------
# save_grade_ajax — assessment-linked writes
# ---------------------------------------------------------------------------


class AssessmentGradeSaveTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)
        self.a = make_control(self.cs_a, number=1)

    # 5
    def test_single_score(self):
        resp = post_grade(self.client, self.s1, score='9', assessment=self.a)
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.score, 9)
        self.assertIsNone(g.components)

    # 6
    def test_two_components(self):
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.score, 8.5)
        self.assertEqual(g.components, [8, 9])

    # 7
    def test_three_components(self):
        post_grade(self.client, self.s1, score='8/9/10', assessment=self.a)
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.score, 9.0)
        self.assertEqual(g.components, [8, 9, 10])

    # 8-15
    def test_invalid_components_rejected(self):
        for bad in ('8/x', '0/9', '11/9', '8/', '/9', '8//9', '8/9/10/9', '8.5/9'):
            resp = post_grade(self.client, self.s1, score=bad, assessment=self.a)
            self.assertFalse(resp.json()['success'], f'input {bad!r}')
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    # 16 — legacy daily path unchanged
    def test_daily_slash_still_rejected(self):
        resp = post_grade(self.client, self.s1, score='8/9', date=D_Q1_B)
        self.assertFalse(resp.json()['success'])
        # No score was stored and no assessment link was created.
        self.assertFalse(
            Grade.objects.filter(student=self.s1).exclude(score=None).exists()
        )
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment__isnull=False).exists()
        )

    def test_grade_date_comes_from_assessment(self):
        post_grade(self.client, self.s1, score='9', assessment=self.a, date=D_Q2)
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.date, self.a.date)

    # 17
    def test_repeat_save_converges_to_one_row(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        self.assertEqual(
            Grade.objects.filter(student=self.s1, assessment=self.a).count(), 1
        )
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.score, 8.5)

    # 18
    def test_two_assessments_separate_rows(self):
        b = make_control(self.cs_a, date=D_Q1_B, number=2)
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='9', assessment=b)
        self.assertEqual(Grade.objects.filter(student=self.s1).count(), 2)

    def test_linked_row_coexists_with_daily_row(self):
        post_grade(self.client, self.s1, score='7', date=D_Q1_B)
        post_grade(self.client, self.s1, score='9', assessment=self.a)
        self.assertEqual(Grade.objects.filter(student=self.s1).count(), 2)
        daily = Grade.objects.get(student=self.s1, assessment__isnull=True)
        self.assertIsNone(daily.assessment_id)

    # 19-20
    def test_clearing_removes_only_targeted_grade(self):
        post_grade(self.client, self.s1, score='7', date=D_Q1_B)
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        resp = post_grade(self.client, self.s1, score='', assessment=self.a)
        self.assertTrue(resp.json()['success'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )
        # Assessment itself and the daily row survive.
        self.assertTrue(Assessment.objects.filter(pk=self.a.pk).exists())
        self.assertTrue(
            Grade.objects.filter(student=self.s1, assessment__isnull=True).exists()
        )

    # 27
    def test_linked_grade_carries_attendance_behavior(self):
        post_grade(
            self.client, self.s1, score='8', assessment=self.a,
            extra={'attendance': '+', 'behavior_score': '4'},
        )
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual((g.attendance, g.behavior_score), ('+', 4))

    # 33
    def test_locked_quarter_blocks_linked_save(self):
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = post_grade(self.client, self.s1, score='9', assessment=self.a)
        self.assertFalse(resp.json()['success'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    # 28-30 — forged IDs
    def test_cross_school_assessment_rejected(self):
        foreign = make_control(self.cs_b)
        resp = post_grade(self.client, self.s1, score='9', assessment=foreign)
        self.assertFalse(resp.json()['success'])
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_cross_class_assessment_rejected(self):
        cs_8a = make_class_subject(self.school_a, '8-А', MATH)
        foreign = make_control(cs_8a)
        resp = post_grade(self.client, self.s1, score='9', assessment=foreign)
        self.assertFalse(resp.json()['success'])

    def test_cross_subject_assessment_rejected(self):
        cs_tajik = make_class_subject(self.school_a, '7-А', TAJIK)
        foreign = make_control(cs_tajik)
        resp = post_grade(self.client, self.s1, score='9', assessment=foreign)
        self.assertFalse(resp.json()['success'])

    def test_nonexistent_assessment_rejected(self):
        resp = post_grade(
            self.client, self.s1, score='9',
            extra={'assessment_id': '999999'},
        )
        self.assertFalse(resp.json()['success'])

    # 31 — lesson validation
    def test_cross_class_subject_lesson_rejected(self):
        cs_8a = make_class_subject(self.school_a, '8-А', MATH)
        foreign_lesson = Lesson.objects.create(
            class_subject=cs_8a, date=D_Q1, lesson_number=1,
        )
        resp = post_grade(
            self.client, self.s1, score='9', assessment=self.a,
            extra={'lesson_id': foreign_lesson.id},
        )
        self.assertFalse(resp.json()['success'])

    def test_lesson_without_assessment_accepted_phase4(self):
        # PHASE 4 CONTRACT CHANGE: lesson_id without assessment_id is now a
        # valid lesson-scoped Ҷорӣ save (previously rejected outright).
        lesson = Lesson.objects.create(
            class_subject=self.cs_a, date=D_Q1, lesson_number=1,
        )
        resp = post_grade(
            self.client, self.s1, score='9',
            extra={'lesson_id': lesson.id},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, lesson=lesson)
        self.assertEqual(g.score, 9)
        self.assertIsNone(g.assessment_id)

    def test_valid_lesson_accepted(self):
        lesson = Lesson.objects.create(
            class_subject=self.cs_a, date=D_Q1, lesson_number=1,
        )
        resp = post_grade(
            self.client, self.s1, score='9', assessment=self.a,
            extra={'lesson_id': lesson.id},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.lesson_id, lesson.id)


# ---------------------------------------------------------------------------
# Late АҶМ toggle + Phase 2 integration through the endpoints
# ---------------------------------------------------------------------------


class AjmToggleIntegrationTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)
        self.a = make_control(self.cs_a, number=1)

    # 21-23
    def test_toggle_off_to_on_moves_pool_no_row_changes(self):
        make_grade(self.s1, score=9, date=D_Q1)
        make_grade(self.s1, score=9, date=D_Q1_B)
        post_grade(self.client, self.s1, score='5', assessment=self.a)
        count_before = Grade.objects.filter(student=self.s1).count()

        current, ajm = collect_quarter_inputs(self.s1, MATH, 1)
        self.assertAlmostEqual(
            calc_quarter_value(current, ajm), (9 + 9 + 5) / 3
        )

        resp = post_assessment(
            self.client, self.cs_a, assessment=self.a, is_ajm=True
        )
        self.assertTrue(resp.json()['success'])
        self.assertEqual(
            Grade.objects.filter(student=self.s1).count(), count_before
        )
        current, ajm = collect_quarter_inputs(self.s1, MATH, 1)
        self.assertAlmostEqual(calc_quarter_value(current, ajm), 7.0)

    # 22
    def test_toggle_on_to_off_restores_current_pool(self):
        self.a.is_ajm = True
        self.a.save()
        make_grade(self.s1, score=9, date=D_Q1)
        post_grade(self.client, self.s1, score='5', assessment=self.a)
        count_before = Grade.objects.filter(student=self.s1).count()

        post_assessment(self.client, self.cs_a, assessment=self.a, is_ajm=False)
        self.assertEqual(
            Grade.objects.filter(student=self.s1).count(), count_before
        )
        current, ajm = collect_quarter_inputs(self.s1, MATH, 1)
        self.assertEqual(ajm, [])
        self.assertAlmostEqual(calc_quarter_value(current, ajm), 7.0)

    # 24
    def test_multiple_ajm_all_counted(self):
        a2 = make_control(self.cs_a, date=D_Q1_B, number=2, is_ajm=True)
        a3 = make_control(self.cs_a, date=D_Q2, quarter=1, number=3, is_ajm=True)
        self.a.is_ajm = True
        self.a.save()
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='9', assessment=a2)
        post_grade(self.client, self.s1, score='10', assessment=a3)
        _, ajm = collect_quarter_inputs(self.s1, MATH, 1)
        self.assertEqual(sorted(ajm), [8.0, 9.0, 10.0])

    # 25-26
    def test_component_grade_one_result_and_one_ranking_contribution(self):
        self.a.is_ajm = True
        self.a.save()
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        _, ajm = collect_quarter_inputs(self.s1, MATH, 1)
        self.assertEqual(ajm, [8.5])
        make_grade(self.s1, score=10, date=D_Q1)
        # GPA pools Grade.score plus the derived QuarterGrade row — the
        # component pair contributes exactly once to each. Grade.score:
        # 8.5 + 10; quarter: std_round((10 + 8.5) / 2) = 9.
        self.assertEqual(_all_student_gpas()[self.s1.id],
                         round((8.5 + 10 + 9) / 3, 2))


# ---------------------------------------------------------------------------
# Legacy compatibility + journal page context
# ---------------------------------------------------------------------------


class LegacyAndContextTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)

    # 34
    def test_legacy_payload_still_works(self):
        resp = post_grade(self.client, self.s1, score='9')
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1)
        self.assertIsNone(g.assessment_id)
        self.assertIsNone(g.components)

    # 35 — replayed pending payload (same shape as localStorage params)
    def test_pending_payload_with_assessment_replays(self):
        a = make_control(self.cs_a, number=1)
        params = {
            'student_id': self.s1.id, 'subject': MATH,
            'date': D_Q1.isoformat(), 'type': 'daily',
            'assessment_id': a.id, 'score': '8/9',
        }
        resp = self.client.post(AJAX_URL, params)
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=a)
        self.assertEqual((g.score, g.components), (8.5, [8, 9]))

    # 36
    def test_stale_manual_quartergrade_auto_corrected_on_write(self):
        # A pre-existing manual value is replaced by the derived АҶЧ when
        # a source grade is written; the journal shows the stored result.
        make_quarter_grade(self.s1, quarter=1, grade=10)
        a = make_control(self.cs_a, number=1, is_ajm=True)
        post_grade(self.client, self.s1, score='8', assessment=a)
        resp = self.client.get(reverse(
            'grade_entry', args=[self.school_a.id, '7-А', MATH]
        ))
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.context['quarter_grades'][self.s1.id][1], 8)
        self.assertNotIn(1, resp.context['live_quarter_flags'][self.s1.id])
        self.assertEqual(
            QuarterGrade.objects.get(student=self.s1, quarter=1).grade, 8
        )

    def test_journal_context_exposes_control_assessments(self):
        a = make_control(self.cs_a, number=1, title='Диктант', is_ajm=True)
        post_grade(self.client, self.s1, score='8/9', assessment=a)
        resp = self.client.get(reverse(
            'grade_entry', args=[self.school_a.id, '7-А', MATH]
        ))
        self.assertEqual(resp.status_code, 200)
        items = resp.context['control_assessments']
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]['id'], a.id)
        self.assertTrue(items[0]['is_ajm'])
        self.assertIn('АҶМ', items[0]['label'])
        # Cells display the authoritative combined score, not '8/9'.
        self.assertEqual(
            resp.context['assessment_grade_map'][a.id][self.s1.id], '8.5'
        )


# ---------------------------------------------------------------------------
# Live-sync response contract — the AJAX response must carry everything the
# page needs to reflect the saved result without a reload.
# ---------------------------------------------------------------------------


class AssessmentSyncResponseTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)
        self.a = make_control(self.cs_a, number=1)

    # 1 — current-grade auto-save contract unchanged
    def test_daily_response_shape_unchanged(self):
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1_B)
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(set(data), {'success', 'saved'})

    # 2-3 — 3/2 saves through the same AJAX flow and becomes ONE result.
    # The cell contract: resp.score is what the saved cell displays.
    def test_3_2_components_result_2_5(self):
        resp = post_grade(self.client, self.s1, score='3/2', assessment=self.a)
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['score'], 2.5)   # cell shows "2.5"
        self.assertEqual(data['display'], '3/2')  # component metadata kept
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual((g.score, g.components), (2.5, [3, 2]))
        self.assertEqual(
            Grade.objects.filter(student=self.s1, assessment=self.a).count(), 1
        )

    # 4
    def test_8_9_result_8_5_display(self):
        resp = post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        data = resp.json()
        self.assertEqual(data['score'], 8.5)   # cell shows "8.5"
        self.assertEqual(data['display'], '8/9')

    # 5
    def test_8_9_10_result_9_display(self):
        resp = post_grade(self.client, self.s1, score='8/9/10', assessment=self.a)
        data = resp.json()
        self.assertEqual(data['score'], 9.0)   # cell shows "9"
        self.assertEqual(data['display'], '8/9/10')

    def test_single_score_display_echo(self):
        resp = post_grade(self.client, self.s1, score='9', assessment=self.a)
        self.assertEqual(resp.json()['display'], '9')

    # 6-8 — response carries the authoritative quarter projection
    def test_response_carries_quarter_projection(self):
        make_grade(self.s1, score=9, date=D_Q1)
        self.a.is_ajm = True
        self.a.save()
        resp = post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        data = resp.json()
        # AT = 9, AJM = 8.5 -> АҶЧ = 8.75 -> std_round -> 9
        self.assertEqual(data['quarter'], 1)
        self.assertEqual(data['quarter_value'], 9)
        # The save itself persisted the derived value — it is official now,
        # not a live projection.
        self.assertFalse(data['quarter_live'])
        # Full calc payload for the semi-annual/annual/final spans.
        self.assertEqual(data['semi_annual_1'], 9)
        self.assertTrue(data['semi_annual_1_proj'])

    def test_stale_manual_quartergrade_corrected_in_response(self):
        # A pre-existing manual 10 is overwritten by the derived value the
        # moment a source grade saves — the response carries 9, not 10.
        make_quarter_grade(self.s1, quarter=1, grade=10)
        resp = post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        data = resp.json()
        self.assertEqual(data['quarter_value'], 9)
        self.assertFalse(data['quarter_live'])

    def test_clear_response_marks_empty(self):
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        resp = post_grade(self.client, self.s1, score='', assessment=self.a)
        data = resp.json()
        self.assertTrue(data['success'])
        self.assertEqual(data['display'], '')
        self.assertIsNone(data['score'])
        self.assertIsNone(data['quarter_value'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )


# ---------------------------------------------------------------------------
# Mode exclusivity: a date with a control assessment is Назорат-only.
# ---------------------------------------------------------------------------

DELETE_URL = reverse('assessment_delete')


class ModeExclusivityTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)
        self.a = make_control(self.cs_a, date=D_Q1, number=1)

    def _journal_get(self, date=D_Q1):
        return self.client.get(
            reverse('grade_entry', args=[self.school_a.id, '7-А', MATH]),
            {'date': date.isoformat()},
        )

    def test_assessment_grade_not_in_daily_map(self):
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        resp = self._journal_get()
        self.assertEqual(resp.status_code, 200)
        # Linked grade is invisible to the Ҷорӣ daily cells...
        self.assertNotIn(self.s1.id, resp.context['daily_grades'])
        # ...and present only through the assessment map.
        self.assertEqual(
            resp.context['assessment_grade_map'][self.a.id][self.s1.id], '8.5'
        )
        self.assertTrue(resp.context['date_is_control'])

    def test_non_control_date_flag_false(self):
        make_grade(self.s1, score=8, date=D_Q1_B)
        resp = self._journal_get(date=D_Q1_B)
        self.assertFalse(resp.context['date_is_control'])
        self.assertEqual(resp.context['daily_grades'][self.s1.id], 8)

    def test_daily_write_blocked_on_control_date(self):
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1)
        self.assertFalse(resp.json()['success'])
        # The guard runs before row creation — not even an empty row.
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment__isnull=True).exists()
        )

    def test_daily_write_allowed_on_normal_date(self):
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1_B)
        self.assertTrue(resp.json()['success'])
        self.assertTrue(
            Grade.objects.filter(student=self.s1, assessment__isnull=True).exists()
        )

    def test_batch_post_daily_skipped_on_control_date(self):
        resp = self.client.post(
            reverse('grade_entry', args=[self.school_a.id, '7-А', MATH]),
            {'date': D_Q1.isoformat(), f'score_{self.s1.id}': '9',
             f'q_1_{self.s1.id}': '8'},
        )
        self.assertEqual(resp.status_code, 302)
        # Daily write skipped on a control date, and posted q_* values are
        # ignored entirely — quarter grades are derived, not writable.
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment__isnull=True).exists()
        )
        self.assertFalse(
            QuarterGrade.objects.filter(student=self.s1, quarter=1).exists()
        )

    def test_clearing_one_student_keeps_control_mode(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='', assessment=self.a)
        resp = self._journal_get()
        # The assessment still exists — the date stays Назорат.
        self.assertTrue(resp.context['date_is_control'])
        self.assertTrue(Assessment.objects.filter(pk=self.a.pk).exists())

    def test_assessment_delete_removes_assessment_and_linked_grades(self):
        post_grade(self.client, self.s1, score='8/9', assessment=self.a)
        resp = self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertTrue(resp.json()['success'])
        self.assertFalse(Assessment.objects.filter(pk=self.a.pk).exists())
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment_id=self.a.id).exists()
        )

    def test_assessment_delete_preserves_unrelated_grades(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        daily = make_grade(self.s2, score=7, date=D_Q1)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertTrue(Grade.objects.filter(pk=daily.pk).exists())

    def test_assessment_delete_unlocks_date(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        resp = self._journal_get()
        self.assertFalse(resp.context['date_is_control'])
        # Ҷорӣ entry is accepted again on the same date.
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1)
        self.assertTrue(resp.json()['success'])

    def test_delete_requires_permission(self):
        self.client.force_login(self.teacher_b)
        resp = self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertEqual(resp.status_code, 403)
        self.assertTrue(Assessment.objects.filter(pk=self.a.pk).exists())

    def test_delete_rejects_foreign_assessment(self):
        foreign = make_control(self.cs_b)
        resp = self.client.post(DELETE_URL, {'assessment_id': foreign.id})
        self.assertEqual(resp.status_code, 403)
        self.assertTrue(Assessment.objects.filter(pk=foreign.pk).exists())

    def test_delete_blocked_in_locked_quarter(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertFalse(resp.json()['success'])
        self.assertTrue(Assessment.objects.filter(pk=self.a.pk).exists())
        # A blocked delete is fully atomic — linked grades survive too.
        self.assertTrue(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    # --- narrow deletion scope: ONLY rows linked to THIS assessment ---
    def test_delete_removes_only_linked_rows(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s2, score='9', assessment=self.a)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertFalse(
            Grade.objects.filter(assessment_id=self.a.id).exists()
        )

    def test_delete_preserves_same_student_daily_grade(self):
        # An ordinary Ҷорӣ row — even on the very same date — is never
        # touched by assessment_delete.
        daily_same_date = make_grade(self.s1, score=7, date=D_Q1)
        daily_other_date = make_grade(self.s1, score=6, date=D_Q1_B)
        post_grade(self.client, self.s1, score='9', assessment=self.a)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertTrue(Grade.objects.filter(pk=daily_same_date.pk).exists())
        self.assertTrue(Grade.objects.filter(pk=daily_other_date.pk).exists())

    def test_delete_preserves_other_assessment_grades(self):
        b = make_control(self.cs_a, date=D_Q1_B, number=2)
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        post_grade(self.client, self.s1, score='9', assessment=b)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertTrue(
            Grade.objects.filter(student=self.s1, assessment=b).exists()
        )
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    def test_delete_preserves_unrelated_records(self):
        # The quarter grade is derived: deleting the only source grade
        # removes the derived row too, while genuinely unrelated records
        # (student, class-subject) are untouched.
        make_quarter_grade(self.s1, quarter=1, grade=9)
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        self.assertFalse(
            QuarterGrade.objects.filter(student=self.s1, quarter=1).exists()
        )
        self.assertTrue(Student.objects.filter(pk=self.s1.pk).exists())
        self.assertTrue(ClassSubject.objects.filter(pk=self.cs_a.pk).exists())

    # --- linked rows must never reach Ҷорӣ, with or without a lesson ---
    def test_linked_grade_without_lesson_not_in_daily(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a)
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertIsNone(g.lesson_id)
        resp = self._journal_get()
        self.assertNotIn(self.s1.id, resp.context['daily_grades'])
        self.assertIn(
            self.s1.id, resp.context['assessment_grade_map'][self.a.id]
        )

    def test_linked_grade_with_lesson_not_in_daily(self):
        lesson = Lesson.objects.create(
            class_subject=self.cs_a, date=D_Q1, lesson_number=1
        )
        post_grade(
            self.client, self.s1, score='9', assessment=self.a,
            extra={'lesson_id': lesson.id},
        )
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.lesson_id, lesson.id)
        resp = self._journal_get()
        self.assertNotIn(self.s1.id, resp.context['daily_grades'])
        self.assertIn(
            self.s1.id, resp.context['assessment_grade_map'][self.a.id]
        )

    # --- deletion refreshes the quarter immediately, no stale value ---
    def test_delete_refreshes_quarter_projection(self):
        self.a.is_ajm = True
        self.a.save()
        post_grade(self.client, self.s1, score='8', date=D_Q1_B)
        post_grade(self.client, self.s1, score='10', assessment=self.a)
        # АҶЧ = (АТ 8 + АҶМ 10) / 2 = 9 — stored automatically by the saves.
        resp = self._journal_get()
        self.assertEqual(resp.context['quarter_grades'][self.s1.id][1], 9)
        self.assertNotIn(1, resp.context['live_quarter_flags'][self.s1.id])
        resp = self.client.post(DELETE_URL, {'assessment_id': self.a.id})
        data = resp.json()
        self.assertTrue(data['success'])
        # The response carries the recalculated quarter for each affected
        # student — only s1 had a linked grade.
        self.assertEqual(set(data['students']), {str(self.s1.id)})
        entry = data['students'][str(self.s1.id)]
        self.assertEqual(entry['quarter'], 1)
        self.assertEqual(entry['quarter_value'], 8)
        self.assertFalse(entry['quarter_live'])
        # Reloading shows АТ-only 8 — the deleted АҶМ result is gone, not stale.
        resp = self._journal_get()
        self.assertEqual(resp.context['quarter_grades'][self.s1.id][1], 8)
        self.assertFalse(resp.context['date_is_control'])
        self.assertFalse(resp.context['assessment_grade_map'])


# ---------------------------------------------------------------------------
# Offline pending queue — deterministic rejections must not create zombie
# items that replay forever and keep the offline banner visible.
# ---------------------------------------------------------------------------


class PendingQueueContractTests(GoldenBase):
    """Pin the fetch-outcome classification shipped in grade_entry.html.

    The JS pushes a pending item before fetch() and must drop it on
    deterministic rejections (HTTP 4xx, HTTP 200 + success:false) while
    keeping it for network exceptions and HTTP 5xx. These tests assert the
    shipped script keeps that contract, plus the server response shapes the
    JS keys on.
    """

    def setUp(self):
        self.client.force_login(self.teacher_a)

    def _js(self):
        resp = self.client.get(
            reverse('grade_entry', args=[self.school_a.id, '7-А', MATH])
        )
        self.assertEqual(resp.status_code, 200)
        return resp.content.decode('utf-8')

    def test_5xx_keeps_pending_with_server_message(self):
        js = self._js()
        self.assertIn('r.status >= 500', js)
        self.assertIn('serverDown', js)
        self.assertIn('Сервер дастрас нест', js)

    def test_deterministic_rejections_drop_pending(self):
        js = self._js()
        # saveQuarter drops the item on success, 4xx, and business
        # rejection; syncPending on success, 4xx, business. Daily and
        # assessment cells drop inside flushDailyBatch via
        # removePending(name) once the batch reports them saved.
        self.assertGreaterEqual(js.count('removePending(input.name)'), 3)
        self.assertGreaterEqual(js.count('removePending(item.name)'), 3)
        self.assertIn('removePending(name)', js)

    def test_offline_banner_only_for_network_errors(self):
        js = self._js()
        self.assertIn('networkError = true', js)
        self.assertIn('else if (networkError) { showOfflineBanner(); }', js)

    def test_offline_queue_path_unchanged(self):
        js = self._js()
        # Items are still queued before fetch and kept while offline.
        self.assertIn('pushPending({name: input.name', js)
        self.assertIn(
            'if (!navigator.onLine) { showOfflineBanner(); return; }', js
        )
        # Storage key format is untouched.
        self.assertIn('maorif_grade_', js)

    def test_server_business_rejection_contract(self):
        # HTTP 200 + success:false is the deterministic signal the JS drops.
        make_control(self.cs_a, date=D_Q1, number=1)
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1)
        self.assertEqual(resp.status_code, 200)
        self.assertFalse(resp.json()['success'])

    def test_server_permission_rejection_contract(self):
        # 403 + success:false is the deterministic 4xx signal.
        self.client.force_login(self.teacher_b)
        resp = post_grade(self.client, self.s1, score='9', date=D_Q1_B)
        self.assertEqual(resp.status_code, 403)
        self.assertFalse(resp.json()['success'])


# ---------------------------------------------------------------------------
# Control mode attendance/behavior — marks ride the assessment-linked row.
# ---------------------------------------------------------------------------


class AssessmentAttendanceBehaviorTests(GoldenBase):
    def setUp(self):
        self.client.force_login(self.teacher_a)
        self.a = make_control(self.cs_a, date=D_Q1, number=1)

    def _journal_get(self, date=D_Q1):
        return self.client.get(
            reverse('grade_entry', args=[self.school_a.id, '7-А', MATH]),
            {'date': date.isoformat()},
        )

    def test_excused_absence_saves_on_assessment_row(self):
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '+'},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.attendance, '+')

    def test_unexcused_absence_saves_on_assessment_row(self):
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '-'},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.attendance, '-')

    def test_invalid_attendance_value_rejected(self):
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': 'X'},
        )
        self.assertTrue(resp.json()['success'])
        # An out-of-alphabet value is normalized to "no mark"; with no other
        # field set the empty row is deleted, not stored.
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    def test_behavior_saves_on_assessment_row(self):
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'behavior_score': '3'},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertEqual(g.behavior_score, 3)

    def test_attendance_only_row_is_kept(self):
        # An attendance mark alone is a valid row — it is NOT deleted as
        # "empty" the way a score-only clear is.
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '-'},
        )
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertIsNone(g.score)
        self.assertEqual(g.attendance, '-')

    def test_clearing_attendance_keeps_row_with_score(self):
        post_grade(self.client, self.s1, score='8', assessment=self.a,
                   extra={'attendance': '+'})
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': ''},
        )
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, assessment=self.a)
        self.assertIsNone(g.attendance)
        self.assertEqual(g.score, 8)

    def test_clearing_only_mark_deletes_row(self):
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '+'},
        )
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': ''},
        )
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    def test_marks_do_not_create_daily_row(self):
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '-', 'behavior_score': '4'},
        )
        self.assertEqual(
            Grade.objects.filter(
                student=self.s1, assessment__isnull=True
            ).count(), 0
        )
        self.assertEqual(
            Grade.objects.filter(student=self.s1, assessment=self.a).count(), 1
        )

    def test_locked_quarter_blocks_marks(self):
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '-'},
        )
        self.assertFalse(resp.json()['success'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, assessment=self.a).exists()
        )

    def test_cross_school_assessment_marks_rejected(self):
        foreign = make_control(self.cs_b)
        resp = post_grade(
            self.client, self.s1, assessment=foreign,
            extra={'attendance': '-'},
        )
        self.assertFalse(resp.json()['success'])
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_context_exposes_assessment_marks(self):
        post_grade(
            self.client, self.s1, score='7', assessment=self.a,
            extra={'attendance': '-', 'behavior_score': '4'},
        )
        resp = self._journal_get()
        self.assertEqual(resp.status_code, 200)
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['att'], '-')
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 4)

    def test_assessment_marks_not_in_daily_maps(self):
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '-', 'behavior_score': '2'},
        )
        resp = self._journal_get()
        self.assertNotIn(self.s1.id, resp.context['daily_attendance'])
        self.assertNotIn(self.s1.id, resp.context['daily_behavior'])

    def test_marks_rendered_in_json_script(self):
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'attendance': '+'},
        )
        resp = self._journal_get()
        self.assertIn('assessment-marks-data', resp.content.decode('utf-8'))

    def test_behavior_default_without_stored_mark(self):
        # No mark on the assessment row — the select must show the same
        # neutral default the Ҷорӣ cell would (5), not a blank.
        resp = self._journal_get()
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 5)
        self.assertEqual(marks[self.a.id][self.s1.id]['att'], '')

    def test_behavior_default_carries_subject_prior(self):
        # Latest non-assessment behavior for THIS subject before the
        # assessment's own date is the prefill — same carry-over rule as
        # the daily cell.
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=30),
                   behavior=3)
        resp = self._journal_get()
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 3)

    def test_behavior_default_uses_latest_prior(self):
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=30),
                   behavior=2)
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=10),
                   behavior=4)
        resp = self._journal_get()
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 4)

    def test_behavior_default_ignores_other_subject(self):
        # Conduct is subject-specific — a TAJIK mark never prefills МАТЕМАТИКА.
        make_grade(self.s1, subject=TAJIK, score=9,
                   date=D_Q1 - datetime.timedelta(days=5), behavior=1)
        resp = self._journal_get()
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 5)

    def test_behavior_default_ignores_later_dates(self):
        # A behavior mark AFTER the assessment's own date must not prefill
        # it, even when it precedes the viewed journal date. View the page
        # on D_Q1_B while the assessment stays on D_Q1 — the Oct-20 mark is
        # inside the history queryset but must be skipped for the Oct-15
        # assessment.
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=30),
                   behavior=2)
        make_grade(self.s1, score=8,
                   date=D_Q1 + datetime.timedelta(days=5), behavior=1)
        resp = self._journal_get(date=D_Q1_B)
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 2)

    def test_stored_behavior_beats_carryover(self):
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=5),
                   behavior=2)
        post_grade(
            self.client, self.s1, assessment=self.a,
            extra={'behavior_score': '4'},
        )
        resp = self._journal_get()
        marks = resp.context['assessment_marks']
        self.assertEqual(marks[self.a.id][self.s1.id]['beh'], 4)

    def test_daily_behavior_default_unchanged(self):
        # Regression: the Ҷорӣ carry-over chain is untouched — on a normal
        # (non-control) date the daily map still resolves daily -> prior -> 5.
        make_grade(self.s1, score=8, date=D_Q1 - datetime.timedelta(days=30),
                   behavior=3)
        resp = self._journal_get(date=D_Q1_B)
        self.assertFalse(resp.context['date_is_control'])
        self.assertEqual(resp.context['behavior_default'][self.s1.id], 3)
