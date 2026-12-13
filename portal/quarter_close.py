"""Солҳои таҳсил — quarter closeout (якуни чоряк) and archive export.

The завуч closes a quarter: every active graded class-subject of the
school gets a QuarterLock for that academic year, and a frozen Excel
archive is written to MEDIA_ROOT/archives/<year>-<year+1>/. Reopening
is a маориф/админ action — the lock rows stay (locked=False) so the
admin history keeps showing who closed and when.
"""
import datetime
import io
from collections import defaultdict
from pathlib import Path

from django.conf import settings
from django.core.cache import cache
from django.db.models import Count, Min
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

from .curriculum_hours import UNGRADED_SUBJECTS
from .exemptions import active_exemption_map
from .maorif_report import LEVELS, QUARTER_WORD_ORDINALS
from .models import (ClassSubject, Grade, QuarterLock, Student,
                     normalize_subject)
from .movements import expected_student_ids
from .tajik_sort import name_key
from .utils import class_numeric_part, get_school_number

def _archive_dir():
    # Evaluated per call so tests can override MEDIA_ROOT.
    return Path(settings.MEDIA_ROOT) / 'archives'


def _years_cache_bump(school):
    """Invalidate the 📁 Солҳои таҳсил page cache for this school.

    The view caches its years/quarters payload under a key carrying this
    version; every write path (manual close, маориф reopen, auto relock)
    bumps it so a lock change is never hidden by the 10-minute TTL.
    """
    key = f'years-ver:v1:{school.id}'
    try:
        cache.add(key, 0, None)
        cache.incr(key)
    except Exception:
        pass


def _graded_class_subjects(school):
    """Active class-subjects a quarter close must lock — graded classes
    only (grade-1 sticker classes and UNGRADED_SUBJECTS are skipped,
    matching the Назорат teacher-control scope)."""
    return [cs for cs in ClassSubject.objects
            .filter(school=school, is_active=True)
            .order_by('class_name', 'subject')
            if class_numeric_part(cs.class_name) in LEVELS
            and normalize_subject(cs.subject) not in UNGRADED_SUBJECTS]


def _locked_keys(school, quarter, year):
    return {(l.class_name, l.subject) for l in
            QuarterLock.objects.filter(
                school=school, quarter=quarter, academic_year=year,
                locked=True)}


def collect_quarter_close(school, quarter, year, today=None):
    """Status + deficiencies for one quarter of one academic year.

    `rows` lists every lockable class-subject with whether it is locked
    and how many of its students still lack a чорак grade — the preview
    the завуч reads on the confirmation page.
    """
    from .views import academic_year_quarter_windows  # local import avoids cycles

    today = today or datetime.date.today()
    windows = academic_year_quarter_windows(year)
    start, end = windows[quarter]
    # Break-period marks keep writing to this quarter until the next
    # one opens (01-08.11 -> Q1 etc.), so closing stays possible but the
    # confirmation page warns while that window is still open.
    grading_until = (windows[quarter + 1][0] - datetime.timedelta(days=1)
                     if quarter < 4 else datetime.date(year + 1, 8, 31))
    locked = _locked_keys(school, quarter, year)
    # Earliest «Кушодан» expiry among unlocked rows — the card shows
    # «муваққатан кушода: то X»; NULL everywhere = indefinite reopen.
    reopened_until = QuarterLock.objects.filter(
        school=school, quarter=quarter, academic_year=year,
        locked=False).aggregate(m=Min('reopened_until'))['m']

    graded_css = _graded_class_subjects(school)
    # Quarter-aware roster: a student who joined after this quarter ended
    # is not counted as missing — they could never hold a mark for it.
    expected = expected_student_ids(school.id, start, end)
    students = [st for st in Student.objects.filter(school=school)
                .exclude(class_name='')
                if st.id in expected]
    roster = defaultdict(list)
    for st in students:
        roster[st.class_name].append(st)
    # "Missing" = no mark at all — the shared merged source (stored
    # QuarterGrade + live Ҷ value) is what every report shows, so a
    # student whose teacher entered daily marks is not flagged.
    subjects = {normalize_subject(cs.subject) for cs in graded_css}
    from .class_report import merged_quarter_marks
    marks = merged_quarter_marks(
        students, subjects, quarter, year, class_scoped=True) \
        if subjects else {}
    # Exempt students (дар давлати дигар таҳсил мекунад) stay on the
    # roster and in the archive but never count as missing.
    exempt_ids = set(active_exemption_map(s.id for s in students))

    rows = []
    locked_count = missing_total = 0
    for cs in graded_css:
        norm = normalize_subject(cs.subject)
        is_locked = (cs.class_name, norm) in locked
        class_students = roster.get(cs.class_name, [])
        missing = sum(
            1 for st in class_students
            if st.id not in exempt_ids
            and marks.get(st.id, {}).get(norm) is None)
        locked_count += is_locked
        missing_total += missing
        rows.append({
            'class_name': cs.class_name, 'subject': cs.subject,
            'locked': is_locked,
            'missing': missing, 'total': len(class_students),
        })
    rows.sort(key=lambda r: (class_numeric_part(r['class_name']) or 0,
                             r['class_name'], r['subject']))
    return {
        'quarter': quarter,
        'ordinal': QUARTER_WORD_ORDINALS[quarter],
        'year': year, 'start': start, 'end': end,
        'not_started': today < start,
        'ended': today > end,
        'grading_until': grading_until,
        'grading_still_open': today <= grading_until,
        'total': len(rows), 'locked_count': locked_count,
        'closed': locked_count == len(rows) and len(rows) > 0,
        'missing_total': missing_total,
        'reopened_until': reopened_until,
        'rows': rows,
    }


def collect_academic_years(school, today=None):
    """Academic years to display: the current year plus every year the
    school has QuarterLock rows for — i.e. years that were actually
    closed/archived — newest first.

    QuarterGrade data alone does not create a card: stray rows stamped
    with an earlier year (e.g. summer entries attributed to the tail of
    the previous Sep..Aug year) must not surface a phantom year card.
    """
    from .views import academic_year_start  # local import avoids cycles

    current = academic_year_start(today)
    years = {current}
    years.update(QuarterLock.objects.filter(
        school=school, academic_year__isnull=False
    ).values_list('academic_year', flat=True))
    return sorted(years, reverse=True)


def close_quarter(school, quarter, year):
    """Lock every graded class-subject; returns the number locked."""
    n = 0
    for cs in _graded_class_subjects(school):
        _, created = QuarterLock.objects.update_or_create(
            school=school, class_name=cs.class_name,
            subject=normalize_subject(cs.subject), quarter=quarter,
            academic_year=year, defaults={'locked': True})
        n += 1
    if n:
        _years_cache_bump(school)
    return n


def auto_close_due(school, today=None):
    """Close every quarter whose grading window has already ended.

    A quarter becomes due the day the next one opens (01.11-style
    breaks still write to the finished quarter until then). Two guards
    keep the action safe:

    * already closed quarters are skipped;
    * a quarter that has ANY QuarterLock rows is skipped — a маориф
      «Кушодан» leaves locked=False rows behind, and a reopened
      quarter must never be silently re-locked by automation; the
      zavuch closes it again by hand.

    The due/exists checks stay cheap (calendar math + one EXISTS query)
    so the refresh_rankings cron can call this every run; the expensive
    merged scan only happens inside save_quarter_archive when a quarter
    actually closes.

    Returns [(quarter, year)] for the quarters it actually closed
    (each gets its frozen Excel archive, exactly like a manual close).
    """
    from .views import (
        academic_year_quarter_windows, academic_year_start)
    today = today or datetime.date.today()
    year = academic_year_start(today)
    windows = academic_year_quarter_windows(year)
    closed = []
    for quarter in (1, 2, 3, 4):
        grading_until = (
            windows[quarter + 1][0] - datetime.timedelta(days=1)
            if quarter < 4 else datetime.date(year + 1, 8, 31))
        if today <= grading_until:
            continue
        locks = QuarterLock.objects.filter(
            school=school, quarter=quarter, academic_year=year)
        if not locks.exists():
            # Never touched: close it as if the завуч pressed Ҷамъбаст.
            close_quarter(school, quarter, year)
            save_quarter_archive(school, quarter, year)
            closed.append((quarter, year))
            continue
        # A маориф reopen is temporary: once its reopened_until date
        # passes, the quarter re-locks itself and the archive refreezes
        # with whatever marks were added while open. A NULL
        # reopened_until (indefinite reopen) is never auto-relocked.
        n = locks.filter(
            locked=False, reopened_until__lt=today).update(
            locked=True, reopened_until=None)
        if n:
            save_quarter_archive(school, quarter, year)
            _years_cache_bump(school)
            closed.append((quarter, year))
    return closed


def reopen_quarter(school, quarter, year, until=None):
    """Маориф/админ undo: keeps the lock rows (locked=False) so the
    admin history shows who closed the quarter and when.

    ``until`` is the last day grade entry stays open — once it passes,
    auto_close_due re-locks the quarter and refreezes its archive.
    None means an indefinite reopen: the завуч must re-close by hand.
    """
    n = QuarterLock.objects.filter(
        school=school, quarter=quarter, academic_year=year,
        locked=True).update(locked=False, reopened_until=until)
    if n:
        _years_cache_bump(school)
    return n


# ---------------------------------------------------------------- archive

def archive_path(school, quarter, year):
    return (_archive_dir() / f'{year}-{year + 1}'
            / f'maktab{get_school_number(school)}_chorak{quarter}.xlsx')


def build_quarter_archive(school, quarter, year):
    """Frozen quarter snapshot as xlsx: one sheet per class (students ×
    subjects чорак grades) + attendance + conduct summary sheets."""
    from .views import academic_year_quarter_windows  # local import avoids cycles

    start, end = academic_year_quarter_windows(year)[quarter]
    wb = Workbook()
    wb.remove(wb.active)
    head = Font(bold=True)
    fill = PatternFill('solid', fgColor='E8EEF7')
    center = Alignment(horizontal='center')

    # The frozen sheet lists the quarter's roster: a student who joined
    # after the quarter ended does not belong in it.
    expected = expected_student_ids(school.id, start, end)
    students = [st for st in Student.objects.filter(school=school)
                .exclude(class_name='')
                .order_by('class_name', 'full_name')
                if st.id in expected]
    classes = defaultdict(list)
    for st in students:
        classes[st.class_name].append(st)
    for names in classes.values():
        names.sort(key=lambda st: name_key(st.full_name))

    subjects_by_class = {}
    for cs in ClassSubject.objects.filter(
            school=school, is_active=True).values('class_name', 'subject'):
        subjects_by_class.setdefault(
            cs['class_name'], set()).add(normalize_subject(cs['subject']))

    # Freeze the same marks the Ҳисобот shows: stored QuarterGrade wins,
    # a subject with no stored row keeps the journal's live Ҷ value —
    # so the archive never loses a mark the reports displayed.
    all_subjects = {s for subs in subjects_by_class.values()
                    for s in subs}
    from .class_report import merged_quarter_marks
    marks = merged_quarter_marks(
        students, all_subjects, quarter, year, class_scoped=True) \
        if all_subjects else {}

    for cls in sorted(classes, key=lambda c: (class_numeric_part(c) or 0, c)):
        if class_numeric_part(cls) not in LEVELS:
            continue
        subjects = sorted(subjects_by_class.get(cls, ()) -
                          UNGRADED_SUBJECTS)
        if not subjects:
            continue
        ws = wb.create_sheet(cls.replace('/', '-')[:31])
        ws.append([f'{school.name} — {cls} — чоряки '
                   f'{QUARTER_WORD_ORDINALS[quarter]} '
                   f'({start:%d.%m.%Y}–{end:%d.%m.%Y})'])
        ws['A1'].font = head
        ws.append(['№', 'Хонанда'] + subjects)
        for c in ws[2]:
            c.font, c.fill, c.alignment = head, fill, center
        for i, st in enumerate(classes[cls], 1):
            row = [i, st.full_name]
            for s in subjects:
                row.append(marks.get(st.id, {}).get(s))
            ws.append(row)
        ws.column_dimensions['B'].width = 30
        for col in ws.iter_cols(min_col=3):
            for c in col:
                c.alignment = center

    att = defaultdict(lambda: [0, 0])
    for row in Grade.objects.filter(
            student__school=school, date__gte=start, date__lte=end,
            attendance__in=('+', '-')).values(
            'student__class_name', 'student__full_name',
            'attendance').annotate(n=Count('id')):
        key = (row['student__class_name'], row['student__full_name'])
        att[key][row['attendance'] == '-'] += row['n']
    ws = wb.create_sheet('Давомат')
    ws.append(['Давомат дар чоряк — босабаб / бесабаб соатҳо'])
    ws['A1'].font = head
    ws.append(['Синф', 'Хонанда', 'Босабаб', 'Бесабаб', 'Ҳамагӣ'])
    for c in ws[2]:
        c.font, c.fill = head, fill
    for (cls, name), (exc, unx) in sorted(
            att.items(), key=lambda kv: (class_numeric_part(kv[0][0]) or 0,
                                         kv[0][0], name_key(kv[0][1]))):
        ws.append([cls, name, exc, unx, exc + unx])
    ws.column_dimensions['B'].width = 30

    ws = wb.create_sheet('Ҳолат')
    ws.append(['Камбудиҳо вақти якуни чоряк'])
    ws['A1'].font = head
    ws.append(['Синф', 'Фан', 'Баҳо нагирифтаанд', 'Ҳамагӣ'])
    for c in ws[2]:
        c.font, c.fill = head, fill
    for r in collect_quarter_close(school, quarter, year)['rows']:
        if r['missing']:
            ws.append([r['class_name'], r['subject'],
                       r['missing'], r['total']])
    ws.column_dimensions['B'].width = 25

    out = io.BytesIO()
    wb.save(out)
    return out


def save_quarter_archive(school, quarter, year):
    """Write the archive file at close time; returns the Path."""
    path = archive_path(school, quarter, year)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(build_quarter_archive(school, quarter, year).getvalue())
    return path
