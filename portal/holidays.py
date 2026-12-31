"""Seasonal holiday decorations — registry + active-theme lookup.

Fully isolated from business logic: no DB, no I/O, no cache — a pure
date check. ``active_holiday()`` returns the theme dict for today in the
portal timezone (Asia/Dushanbe via TIME_ZONE) or None when no holiday is
active, so pages render exactly as before outside holiday windows.

Adding a future holiday (8 March — Women's Day, 21–24 March — Navruz,
9 May — Victory Day, 27 June — National Unity Day, 9 September —
Independence Day, 5 October — State Language Day, 6 November —
Constitution Day, 24 November — Flag Day, Teacher's Day):

    1. Append a Holiday entry here with its (month, day) windows.
    2. Create portal/templates/portal/holidays/<key>.html holding that
       theme's decorations and scoped CSS.

Windows are (start_month, start_day, end_month, end_day) inclusive;
a window wrapping the year boundary (start > end) is supported — that
is how the New Year theme covers Dec 31 → Jan 2.
"""
import datetime
from dataclasses import dataclass

from django.utils import timezone


@dataclass(frozen=True)
class Holiday:
    key: str            # template name under portal/holidays/<key>.html
    greeting: str
    windows: tuple      # ((m1, d1, m2, d2), ...)


HOLIDAYS = (
    # Соли нав — active Dec 31 through Jan 2, restored Jan 3.
    Holiday('newyear', 'Соли нави милодӣ муборак, ҳамкорону азиз!',
            ((12, 31, 1, 2),)),
)


def _in_window(today, m1, d1, m2, d2):
    start = datetime.date(today.year, m1, d1)
    end = datetime.date(today.year, m2, d2)
    if start <= end:
        return start <= today <= end
    return today >= start or today <= end  # wraps the year boundary


def active_holiday(today=None):
    """Theme dict {'key', 'greeting'} for today's local date, or None."""
    today = today or timezone.localdate()
    for h in HOLIDAYS:
        if any(_in_window(today, *w) for w in h.windows):
            return {'key': h.key, 'greeting': h.greeting}
    return None
