"""Stage 4 tests: monthly journal view.

Covers: month grid shape, per-lesson columns (no same-day collapse),
legacy lesson-less slot visibility, completion statuses, control markers,
month navigation, permissions, and the mobile day-list markup.
"""
import calendar
import datetime
import json

from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.urls import reverse

from portal.models import Assessment, Grade
from portal.tests.helpers import D_Q1, MATH, GoldenBase, make_grade
from portal.tests.test_phase4_lessons import (
    make_control, make_lesson, post_grade,
)

# The journal month of the D_Q1 fixture (October of the current academic
# year) — resolved dynamically so the grid tests track the fixture dates.
OCT = f'{D_Q1.year}-{D_Q1.month:02d}'
NOV = f'{D_Q1.year}-{D_Q1.month + 1:02d}'
D_OCT_A = D_Q1
D_OCT_B = datetime.date(D_Q1.year, 10, 20)
D_OCT_C = datetime.date(D_Q1.year, 10, 22)
D_NOV = datetime.date(D_Q1.year, 11, 20)  # Q2 under the official calendar


def _sundays(year, month):
    """All Sundays of the given month."""
    return [datetime.date(year, month, d)
            for d in range(1, calendar.monthrange(year, month)[1] + 1)
            if datetime.date(year, month, d).weekday() == 6]


def col_index(ctx, date, lesson_id):
    for i, col in enumerate(ctx['columns']):
        if col['date'] == date and col['lesson_id'] == lesson_id:
            return i
    return None


def cells_for(ctx, student, date, lesson_id):
    idx = col_index(ctx, date, lesson_id)
    assert idx is not None, f'no column for {date} lesson={lesson_id}'
    row = next(r for r in ctx['table_rows'] if r['student'].id == student.id)
    return row['cells'][idx]['items']


class MonthlyJournalTests(GoldenBase):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)
        self.url = reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        })

    def _get(self, **params):
        params.setdefault('month', OCT)
        return self.client.get(self.url, params)

    def _col_index(self, ctx, date, lesson_id):
        return col_index(ctx, date, lesson_id)

    def _cells_for(self, ctx, student, date, lesson_id):
        return cells_for(ctx, student, date, lesson_id)

    # -- grid shape --------------------------------------------------------

    def test_get_renders_200(self):
        resp = self._get()
        self.assertEqual(resp.status_code, 200)
        self.assertTemplateUsed(resp, 'portal/monthly_journal.html')

    def test_all_days_present(self):
        resp = self._get()
        # 31 days minus that October's Sundays.
        expected = 31 - len(_sundays(D_Q1.year, 10))
        self.assertEqual(len(resp.context['header_groups']), expected)
        self.assertEqual(len(resp.context['day_rows']), expected)

    def test_sundays_hidden(self):
        resp = self._get()
        for d in resp.context['header_groups']:
            self.assertNotEqual(d['date'].weekday(), 6)
        for d in resp.context['day_rows']:
            self.assertNotEqual(d['date'].weekday(), 6)
        for c in resp.context['columns']:
            self.assertNotEqual(c['date'].weekday(), 6)
        sunday = _sundays(D_Q1.year, 10)[0]
        self.assertNotIn(
            sunday, [d['date'] for d in resp.context['day_rows']])

    def test_sunday_with_grade_is_shown(self):
        sunday = _sundays(D_Q1.year, 10)[0]
        # Seeded directly — a Sunday row is legacy data: the write guard
        # (is_school_day) refuses NEW grades on Sundays, but existing
        # rows must keep displaying.
        make_grade(self.s1, score=7, date=sunday)
        resp = self._get()
        self.assertIn(
            sunday, [c['date'] for c in resp.context['columns']])
        self.assertIn(
            sunday, [d['date'] for d in resp.context['day_rows']])
        self.assertIn(
            sunday, [g['date'] for g in resp.context['header_groups']])
        cells = self._cells_for(resp.context, self.s1, sunday, None)
        self.assertEqual([c['text'] for c in cells], ['7'])
        self.assertTrue(Grade.objects.filter(
            student=self.s1, date=sunday).exists())

    def test_sunday_with_lesson_only_is_shown(self):
        sunday = _sundays(D_Q1.year, 10)[1]
        make_lesson(self.cs_a, sunday, 1)
        resp = self._get()
        self.assertIn(
            sunday, [c['date'] for c in resp.context['columns']])
        self.assertIn(
            sunday, [d['date'] for d in resp.context['day_rows']])

    def test_sunday_with_control_assessment_is_shown(self):
        sunday = _sundays(D_Q1.year, 10)[2]
        make_control(self.cs_a, date=sunday)
        resp = self._get()
        self.assertIn(
            sunday, [c['date'] for c in resp.context['columns']])
        day = next(
            d for d in resp.context['day_rows'] if d['date'] == sunday)
        self.assertTrue(day['has_control'])

    def test_active_cell_markup_present(self):
        resp = self._get()
        html = resp.content.decode()
        self.assertIn('mcell-active', html)
        self.assertIn('tabindex="-1"', html)

    def test_keyboard_entry_markup_present(self):
        resp = self._get()
        html = resp.content.decode()
        for marker in (
            'keydown', "'Enter'", "'ArrowDown'", "'ArrowUp'",
            "'Backspace'", "'Escape'", 'commitTypeBuf', 'moveFocus',
        ):
            self.assertIn(marker, html)

    def test_extra_panel_button_is_tajik(self):
        resp = self._get()
        html = resp.content.decode()
        self.assertIn('Иловагӣ', html)
        self.assertNotIn('Қӯшимча', html)
        self.assertIn('Ҳозир', html)
        self.assertIn('Бо сабаб', html)
        self.assertIn('Бе сабаб', html)
        self.assertNotIn('Сабабли', html)
        self.assertNotIn('Сабабсиз', html)

    def test_one_column_per_lesson_same_day(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        resp = self._get()
        idx1 = self._col_index(resp.context, D_OCT_A, l1.id)
        idx2 = self._col_index(resp.context, D_OCT_A, l2.id)
        self.assertIsNotNone(idx1)
        self.assertIsNotNone(idx2)
        # No extra legacy column when it holds no data.
        self.assertIsNone(self._col_index(resp.context, D_OCT_A, None))

    def test_same_day_lesson_grades_not_collapsed(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        post_grade(self.client, self.s1, score='8', lesson=l1)
        post_grade(self.client, self.s1, score='10', lesson=l2)
        resp = self._get()
        c1 = self._cells_for(resp.context, self.s1, D_OCT_A, l1.id)
        c2 = self._cells_for(resp.context, self.s1, D_OCT_A, l2.id)
        self.assertEqual([c['text'] for c in c1], ['8'])
        self.assertEqual([c['text'] for c in c2], ['10'])

    def test_legacy_slot_column_only_when_data(self):
        make_lesson(self.cs_a, D_OCT_A, 1)
        post_grade(self.client, self.s1, score='9')  # lesson-less legacy row
        resp = self._get()
        idx = self._col_index(resp.context, D_OCT_A, None)
        self.assertIsNotNone(idx)
        cells = self._cells_for(resp.context, self.s1, D_OCT_A, None)
        self.assertEqual([c['text'] for c in cells], ['9'])

    def test_day_without_lesson_single_column(self):
        post_grade(self.client, self.s1, score='7', date=D_OCT_B)
        resp = self._get()
        idx = self._col_index(resp.context, D_OCT_B, None)
        self.assertIsNotNone(idx)

    # -- status derivation --------------------------------------------------

    def test_status_empty_partial_complete(self):
        post_grade(self.client, self.s1, score='7', date=D_OCT_B)
        post_grade(self.client, self.s1, score='8', date=D_OCT_C)
        post_grade(self.client, self.s2, score='9', date=D_OCT_C)
        resp = self._get()
        status = {d['date']: d['status'] for d in resp.context['day_rows']}
        self.assertEqual(status[D_OCT_A], 'empty')
        self.assertEqual(status[D_OCT_B], 'partial')
        self.assertEqual(status[D_OCT_C], 'complete')

    def test_control_flag_on_date_and_column(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        make_control(self.cs_a, date=D_OCT_A, lesson=l1)
        resp = self._get()
        day = next(d for d in resp.context['day_rows'] if d['date'] == D_OCT_A)
        self.assertTrue(day['has_control'])
        self.assertTrue(day['multi_lesson'])
        idx1 = self._col_index(resp.context, D_OCT_A, l1.id)
        idx2 = self._col_index(resp.context, D_OCT_A, l2.id)
        self.assertTrue(resp.context['columns'][idx1]['control'])
        self.assertFalse(resp.context['columns'][idx2]['control'])

    def test_control_grade_cell_marked(self):
        a = make_control(self.cs_a, date=D_OCT_A)
        post_grade(self.client, self.s1, score='6', assessment=a)
        resp = self._get()
        cells = self._cells_for(resp.context, self.s1, D_OCT_A, None)
        self.assertEqual([c['text'] for c in cells], ['6'])
        self.assertTrue(cells[0]['control'])

    def test_absent_mark_shown(self):
        post_grade(self.client, self.s1, extra={'attendance': '-'})
        resp = self._get()
        cells = self._cells_for(resp.context, self.s1, D_OCT_A, None)
        self.assertEqual([c['text'] for c in cells], ['н'])
        self.assertTrue(cells[0]['absent'])

    def test_paired_work_shows_slash_not_mean(self):
        a = make_control(self.cs_a, date=D_OCT_A)
        a.work_type = 'retelling'
        a.save(update_fields=['work_type'])
        post_grade(self.client, self.s1, score='8/9', assessment=a)
        resp = self._get()
        cells = self._cells_for(resp.context, self.s1, D_OCT_A, None)
        self.assertEqual([c['text'] for c in cells], ['8/9'])

    # -- month navigation ---------------------------------------------------

    def test_month_param_selects_month(self):
        post_grade(self.client, self.s1, score='7', date=D_NOV)  # November
        resp = self._get(month=OCT)
        # Nov 20 is not in the October grid at all.
        self.assertEqual(len(resp.context['day_rows']), 27)
        self.assertNotIn(
            D_NOV, [d['date'] for d in resp.context['day_rows']]
        )
        resp = self._get(month=NOV)
        status = {d['date']: d['status'] for d in resp.context['day_rows']}
        self.assertEqual(status[D_NOV], 'partial')
        # 30 November days minus that year's Sundays.
        self.assertEqual(
            len(resp.context['day_rows']),
            30 - len(_sundays(D_Q1.year, 11)))

    def test_prev_next_month_links(self):
        resp = self._get(month=OCT)
        self.assertEqual(
            resp.context['prev_month'], datetime.date(D_Q1.year, 9, 1))
        self.assertEqual(
            resp.context['next_month'], datetime.date(D_Q1.year, 11, 1))

    def test_invalid_month_falls_back_to_current(self):
        resp = self.client.get(self.url, {'month': 'not-a-month'})
        self.assertEqual(resp.status_code, 200)
        today = datetime.date.today()
        self.assertEqual(
            resp.context['month_start'], today.replace(day=1)
        )

    # -- permissions ---------------------------------------------------------

    def test_cross_school_teacher_redirected(self):
        self.client.force_login(self.teacher_b)
        resp = self._get()
        self.assertEqual(resp.status_code, 302)

    def test_wrong_subject_teacher_forbidden_or_redirect(self):
        self.client.force_login(self.teacher_a)
        url = reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А',
            'subject': 'ЗАБОНИ ТОҶИКӢ',
        })
        resp = self.client.get(url, {'month': OCT})
        self.assertIn(resp.status_code, (302, 403))

    def test_anonymous_redirected(self):
        self.client.logout()
        resp = self._get()
        self.assertEqual(resp.status_code, 302)

    # -- mobile-safe rendering ------------------------------------------------

    def test_mobile_day_list_rendered(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        resp = self._get()
        html = resp.content.decode()
        self.assertIn('day-list', html)
        self.assertIn('month-wrap', html)
        # Lesson chip links into the daily journal for that lesson.
        self.assertIn(f'lesson={l1.id}', html)


class JournalExcelExportTests(GoldenBase):
    """Stage 6: flat lesson-aware export over the same journal data."""

    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)
        self.url = reverse('export_journal_excel', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        })

    def _rows(self, resp):
        import io
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(resp.content))
        ws = wb.active
        return [tuple(c.value for c in r) for r in ws.iter_rows()]

    def test_export_returns_xlsx(self):
        resp = self.client.get(self.url, {'month': OCT})
        self.assertEqual(resp.status_code, 200)
        self.assertIn('spreadsheetml', resp['Content-Type'])
        self.assertIn('attachment', resp['Content-Disposition'])

    def test_lesson_number_preserved_per_row(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        post_grade(self.client, self.s1, score='8', lesson=l1)
        post_grade(self.client, self.s1, score='10', lesson=l2)
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        self.assertEqual(rows[0][:4], ('№', 'Хонанда', 'Сана', 'Дарс'))
        data = [r for r in rows[1:] if r[1] == self.s1.full_name]
        self.assertEqual(len(data), 2)
        self.assertEqual(
            sorted((r[3], r[6]) for r in data), [(1, '8'), (2, '10')]
        )

    def test_legacy_row_exports_empty_lesson(self):
        post_grade(self.client, self.s1, score='9')
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        data = [r for r in rows[1:] if r[1] == self.s1.full_name]
        self.assertEqual(len(data), 1)
        self.assertIn(data[0][3], (None, ''))
        self.assertEqual(data[0][6], '9')
        self.assertEqual(data[0][4], 'Ҷорӣ')

    def test_control_row_marked(self):
        a = make_control(self.cs_a, date=D_OCT_A, title='Санҷиши 1')
        post_grade(self.client, self.s1, score='7', assessment=a)
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        data = [r for r in rows[1:] if r[1] == self.s1.full_name]
        self.assertEqual(data[0][4], 'Назорат')
        self.assertIn('Санҷиши 1', data[0][5])

    def test_out_of_month_grades_excluded(self):
        post_grade(self.client, self.s1, score='7', date=D_NOV)  # Nov
        post_grade(self.client, self.s1, score='8', date=D_OCT_A)
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        self.assertEqual(len(rows), 2)  # header + one grade row

    def test_sunday_with_data_exports(self):
        sunday = _sundays(D_Q1.year, 10)[0]
        # ORM-seeded Sunday row = legacy data (new Sunday writes are
        # refused by the vacation guard); the export must still emit it.
        make_grade(self.s1, score=7, date=sunday)
        post_grade(self.client, self.s1, score='8', date=D_OCT_A)
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        self.assertEqual(len(rows), 3)  # header + Sunday grade + weekday grade
        dates = sorted(r[2] for r in rows[1:])
        self.assertEqual(dates, [
            sunday.strftime('%d.%m.%Y'), D_OCT_A.strftime('%d.%m.%Y')])

    def test_empty_sunday_exports_nothing(self):
        # No grade is posted for the Sunday — the export must not fabricate
        # a row for it (row-per-grade format).
        post_grade(self.client, self.s1, score='8', date=D_OCT_A)
        resp = self.client.get(self.url, {'month': OCT})
        rows = self._rows(resp)
        self.assertEqual(len(rows), 2)

    def test_cross_school_teacher_denied(self):
        self.client.force_login(self.teacher_b)
        resp = self.client.get(self.url, {'month': OCT})
        self.assertIn(resp.status_code, (302, 403))


# ---------------------------------------------------------------------------
# monthly_save — batch write endpoint for the editable monthly journal
# ---------------------------------------------------------------------------

MONTHLY_SAVE_URL = reverse('monthly_save')


class MonthlySaveTests(GoldenBase):
    def setUp(self):
        super().setUp()
        self.client.force_login(self.teacher_a)

    def _post(self, items):
        return self.client.post(
            MONTHLY_SAVE_URL, {'payload': json.dumps(items)}
        )

    def _item(self, student=None, date=D_OCT_A, lesson=None, **fields):
        item = {
            'key': f'{student.id if student else self.s1.id}|{date.isoformat()}|{lesson or ""}',
            'student_id': student.id if student else self.s1.id,
            'subject': MATH,
            'date': date.isoformat(),
        }
        if lesson:
            item['lesson_id'] = lesson
        item.update(fields)
        return item

    def test_create_grade(self):
        resp = self._post([self._item(score='8')])
        self.assertTrue(resp.json()['success'])
        self.assertEqual(resp.json()['saved'], 1)
        g = Grade.objects.get(student=self.s1, date=D_OCT_A)
        self.assertEqual(g.score, 8)
        self.assertIsNone(g.lesson_id)
        self.assertIsNone(g.assessment_id)

    def test_edit_existing_grade(self):
        post_grade(self.client, self.s1, score='7', date=D_OCT_A)
        resp = self._post([self._item(score='9')])
        self.assertTrue(resp.json()['success'])
        g = Grade.objects.get(student=self.s1, date=D_OCT_A)
        self.assertEqual(g.score, 9)

    def test_batch_multiple_cells_one_request(self):
        resp = self._post([
            self._item(self.s1, D_OCT_A, score='8'),
            self._item(self.s2, D_OCT_A, score='9'),
            self._item(self.s1, D_OCT_B, score='7'),
        ])
        self.assertEqual(resp.json()['saved'], 3)
        self.assertEqual(Grade.objects.filter(subject=MATH).count(), 3)

    def test_clear_score_deletes_empty_row(self):
        post_grade(self.client, self.s1, score='7', date=D_OCT_A)
        resp = self._post([self._item(score='')])
        self.assertTrue(resp.json()['success'])
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_lesson_scoped_write(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        resp = self._post([
            self._item(lesson=l1.id, score='8'),
            self._item(lesson=l2.id, score='10'),
        ])
        self.assertEqual(resp.json()['saved'], 2)
        self.assertEqual(
            Grade.objects.get(student=self.s1, lesson=l1).score, 8
        )
        self.assertEqual(
            Grade.objects.get(student=self.s1, lesson=l2).score, 10
        )

    def test_attendance_and_behavior_write(self):
        resp = self._post([self._item(attendance='-', behavior_score='4')])
        self.assertEqual(resp.json()['saved'], 1)
        g = Grade.objects.get(student=self.s1, date=D_OCT_A)
        self.assertEqual(g.attendance, '-')
        self.assertEqual(g.behavior_score, 4)

    def test_invalid_score_rejected_item_only(self):
        resp = self._post([
            self._item(self.s1, D_OCT_A, score='99'),
            self._item(self.s2, D_OCT_A, score='7'),
        ])
        data = resp.json()
        self.assertEqual(data['saved'], 1)
        self.assertEqual(
            Grade.objects.get(student=self.s2, date=D_OCT_A).score, 7
        )
        # The invalid row is reported per-item.
        bad = next(r for r in data['results'] if not r['ok'])
        self.assertIn('Хол', bad['message'])

    def test_quarter_lock_blocks_item(self):
        from portal.tests.helpers import lock_quarter
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = self._post([self._item(score='8')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertIn('баста', data['results'][0]['message'])
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_control_slot_write_lands_on_linked_row(self):
        """A cell write on a control-marked slot is stored on the
        assessment's linked row — the column can never acquire a stray
        plain row while marked Назорат."""
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        a = make_control(self.cs_a, date=D_OCT_A, lesson=l1)
        resp = self._post([self._item(lesson=l1.id, score='8')])
        self.assertEqual(resp.json()['saved'], 1)
        g = Grade.objects.get(student=self.s1, lesson=l1)
        self.assertEqual(g.assessment_id, a.id)
        self.assertEqual(g.score, 8)
        self.assertFalse(
            Grade.objects.filter(
                student=self.s1, lesson=l1,
                assessment__isnull=True).exists()
        )

    def test_typed_control_slot_write_rejected(self):
        """Typed works keep their dedicated daily entry — the month grid
        never bypasses component semantics."""
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        Assessment.objects.create(
            class_subject=self.cs_a, date=D_OCT_A, quarter=1,
            category='control', number=1, lesson=l1,
            work_type='dictation')
        resp = self._post([self._item(lesson=l1.id, score='8')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(data['results'][0]['ok'])
        self.assertFalse(
            Grade.objects.filter(student=self.s1, lesson=l1).exists()
        )

    def test_control_lesson_does_not_block_other_lesson(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        l2 = make_lesson(self.cs_a, D_OCT_A, 2)
        make_control(self.cs_a, date=D_OCT_A, lesson=l1)
        resp = self._post([self._item(lesson=l2.id, score='8')])
        self.assertEqual(resp.json()['saved'], 1)

    def test_foreign_lesson_rejected(self):
        foreign = make_lesson(self.cs_b, D_OCT_A, 1)
        resp = self._post([self._item(lesson=foreign.id, score='8')])
        self.assertEqual(resp.json()['saved'], 0)
        self.assertFalse(Grade.objects.filter(student=self.s1).exists())

    def test_foreign_student_rejected(self):
        # s3 belongs to School B — teacher_a must not write it.
        resp = self._post([self._item(student=self.s3, score='8')])
        data = resp.json()
        self.assertEqual(data['saved'], 0)
        self.assertFalse(
            Grade.objects.filter(student=self.s3).exists()
        )

    def test_malformed_payload(self):
        resp = self.client.post(MONTHLY_SAVE_URL, {'payload': '{oops'})
        self.assertFalse(resp.json()['success'])

    def test_unauthenticated_rejected(self):
        self.client.logout()
        resp = self._post([self._item(score='8')])
        self.assertEqual(resp.status_code, 302)

    # -- daily ↔ monthly synchronization (one source of truth) ---------------

    def test_monthly_write_visible_in_daily(self):
        self._post([self._item(score='8')])
        resp = self.client.get(reverse('grade_entry', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'date': D_OCT_A.isoformat()})
        self.assertEqual(resp.context['daily_grades'].get(self.s1.id), 8)

    def test_daily_write_visible_in_monthly(self):
        post_grade(self.client, self.s1, score='6', date=D_OCT_A)
        resp = self.client.get(reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'month': OCT})
        cells = cells_for(resp.context, self.s1, D_OCT_A, None)
        self.assertEqual([c['text'] for c in cells], ['6'])

    # -- editable flags -------------------------------------------------------

    def test_untyped_control_column_editable(self):
        """A column marked with a single untyped control stays writable —
        its cells write to the assessment-linked row."""
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        make_control(self.cs_a, date=D_OCT_A, lesson=l1)
        resp = self.client.get(reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'month': OCT})
        idx = col_index(resp.context, D_OCT_A, l1.id)
        col = resp.context['columns'][idx]
        self.assertTrue(col['control'])
        self.assertTrue(col['editable'])

    def test_typed_control_column_not_editable(self):
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        Assessment.objects.create(
            class_subject=self.cs_a, date=D_OCT_A, quarter=1,
            category='control', number=1, lesson=l1,
            work_type='dictation')
        resp = self.client.get(reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'month': OCT})
        idx = col_index(resp.context, D_OCT_A, l1.id)
        col = resp.context['columns'][idx]
        self.assertTrue(col['control'])
        self.assertFalse(col['editable'])

    def test_locked_quarter_columns_not_editable(self):
        from portal.tests.helpers import lock_quarter
        lock_quarter(self.school_a, '7-А', MATH, quarter=1)
        resp = self.client.get(reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'month': OCT})
        self.assertFalse(resp.context['can_edit'] is False)
        self.assertTrue(all(
            not col['editable'] for col in resp.context['columns']
        ))

    # -- UI contract ----------------------------------------------------------

    def test_quick_pick_markup_present(self):
        resp = self.client.get(reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'month': OCT})
        html = resp.content.decode()
        for n in range(1, 11):
            self.assertIn(f'data-gp="{n}"', html)
        self.assertIn('Иловагӣ', html)
        self.assertIn('leave-modal', html)
        self.assertIn('beforeunload', html)
        self.assertIn('mcell-editable', html)

    def test_daily_quick_pick_markup_present(self):
        resp = self.client.get(reverse('grade_entry', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А', 'subject': MATH,
        }), {'date': D_OCT_A.isoformat()})
        html = resp.content.decode()
        self.assertIn('quick-pick', html)
        self.assertIn('data-qp', html)
        self.assertIn('showQuickPick', html)


class MonthlyJournalQueryTests(GoldenBase):
    """Regression guard for deduplicated group/permission resolution.

    Baseline before the dedup was 25 queries for a regular teacher; the
    view now resolves the group context and the can_edit flag once. The
    bound below keeps headroom for unrelated plumbing while failing on
    a regression to the duplicated pattern.
    """

    # 21 legacy + 1 for the enrollment_shares StudentMovement lookup
    # (proportional norms for mid-quarter enrollees) — a fixed +1, never
    # per student.
    QUERY_BOUND = 22

    def setUp(self):
        super().setUp()
        self.url = reverse('monthly_journal', kwargs={
            'school_id': self.school_a.id, 'class_name': '7-А',
            'subject': MATH,
        })

    def _measured_get(self):
        # Warm-up creates the session row so the measured request is
        # steady-state.
        self.client.get(self.url, {'month': OCT})
        with CaptureQueriesContext(connection) as ctx:
            resp = self.client.get(self.url, {'month': OCT})
        return resp, ctx

    def test_teacher_view_bounded_and_still_editable(self):
        self.client.force_login(self.teacher_a)
        l1 = make_lesson(self.cs_a, D_OCT_A, 1)
        post_grade(self.client, self.s1, score='8', lesson=l1)
        resp, ctx = self._measured_get()
        self.assertEqual(resp.status_code, 200)
        self.assertLessEqual(
            len(ctx.captured_queries), self.QUERY_BOUND,
            f'monthly journal ran {len(ctx.captured_queries)} queries')
        # Teacher edit permission must survive the can_edit dedup.
        self.assertTrue(resp.context['can_edit'])
        self.assertTrue(
            any(c['editable'] for c in resp.context['columns']))

    def test_principal_view_bounded_and_editable(self):
        self.client.force_login(self.principal_a)
        resp, ctx = self._measured_get()
        self.assertEqual(resp.status_code, 200)
        self.assertLessEqual(
            len(ctx.captured_queries), self.QUERY_BOUND,
            f'monthly journal ran {len(ctx.captured_queries)} queries')
        self.assertTrue(resp.context['can_edit'])
