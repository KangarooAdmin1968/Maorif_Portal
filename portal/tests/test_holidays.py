"""Seasonal decoration windows — portal.holidays.active_holiday.

Pure date logic: the New Year theme is active Dec 31 through Jan 2 and
restored on Jan 3, all in the portal's Asia/Dushanbe timezone. No DB.
"""
import datetime

from django.test import SimpleTestCase

from portal.holidays import _in_window, active_holiday


class ActiveHolidayTests(SimpleTestCase):

    def _h(self, month, day, year=2026):
        return active_holiday(datetime.date(year, month, day))

    def test_dec_30_is_plain(self):
        self.assertIsNone(self._h(12, 30))

    def test_dec_31_activates(self):
        self.assertEqual(self._h(12, 31)['key'], 'newyear')

    def test_jan_1_stays_active(self):
        self.assertEqual(self._h(1, 1)['key'], 'newyear')

    def test_jan_2_stays_active(self):
        self.assertEqual(self._h(1, 2)['key'], 'newyear')

    def test_jan_3_restored(self):
        self.assertIsNone(self._h(1, 3))

    def test_year_boundary_wraps(self):
        # Dec 31 of one year and Jan 1 of the next share one window.
        self.assertEqual(self._h(12, 31, 2026)['key'], 'newyear')
        self.assertEqual(self._h(1, 2, 2027)['key'], 'newyear')

    def test_ordinary_dates_are_plain(self):
        for md in [(1, 15), (3, 8), (6, 27), (9, 9), (11, 30), (12, 25)]:
            with self.subTest(md=md):
                self.assertIsNone(self._h(*md))

    def test_greeting_is_present(self):
        self.assertTrue(self._h(1, 1)['greeting'])


class WindowHelperTests(SimpleTestCase):

    def test_plain_range(self):
        d = datetime.date(2026, 3, 22)
        self.assertTrue(_in_window(d, 3, 21, 3, 24))
        self.assertFalse(_in_window(d, 3, 23, 3, 24))

    def test_wrapped_range(self):
        self.assertTrue(_in_window(datetime.date(2026, 1, 1), 12, 31, 1, 2))
        self.assertTrue(_in_window(datetime.date(2026, 12, 31), 12, 31, 1, 2))
        self.assertFalse(_in_window(datetime.date(2026, 6, 15), 12, 31, 1, 2))
        self.assertFalse(_in_window(datetime.date(2026, 1, 3), 12, 31, 1, 2))
