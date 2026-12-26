# -*- coding: utf-8 -*-
"""One-shot repair: latin-letter class names -> canonical Cyrillic.

Production corruption found 2026-12: classes like '6-E' were stored with a
LATIN 'E' (U+0045) instead of Cyrillic 'Е' (U+0415) in schools 5 and 10.
normalize_class_name only transliterated A,B,C,K, so Latin E survived;
add_student/import_excel don't validate, so rows were stored. edit_student
and transfer_class DO validate via CLASS_NAME_RE (Cyrillic only) -> every
edit in those classes failed with "номи синфро дуруст ворид намоед".

What this does, per (school, bad_class) -> good_class:
  1. Re-keys every Student (incl. archived) via _move_student — relinks
     Grade, QuarterGrade (relabels class_name), StudentExemption,
     StudentMovement.
  2. Updates class_name in ClassSubject, SubjectAvailability, QuarterLock,
     StudentMovement (+ QuarterGrade leftovers, if any).
  3. Handles percent-encoded leftovers (e.g. '11-%D0%90' -> '11-А').
  4. On a unique collision (canonical row already exists) the ghost row is
     dropped AFTER the collision is reported — a canonical row already
     covers it. Skips the whole class on a student-name collision.

Run on the server:  PYTHONPATH=/var/www/maorif_zafarobod venv/bin/python repair_latin_e_classes.py
"""
import os, sys, re, time, sqlite3, datetime
sys.stdout = open(sys.stdout.fileno(), mode='w', encoding='utf-8',
                  errors='replace', buffering=1)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'maorif_portal.settings')
import django
django.setup()

from urllib.parse import unquote
from django.db import connection, transaction
from portal.models import (School, Student, ClassSubject, SubjectAvailability,
                           QuarterLock, StudentMovement, QuarterGrade)
from portal.views import _move_student

LAT = {'A': 'А', 'B': 'Б', 'C': 'В', 'E': 'Е', 'H': 'Н', 'K': 'К',
       'M': 'М', 'O': 'О', 'P': 'Р', 'T': 'Т', 'X': 'Х'}

REPORT = []


def log(*a):
    line = ' '.join(str(x) for x in a)
    REPORT.append(line)
    print(repr(line))


def canon(cn):
    """Canonical form of a class name: unquote + latin lookalike -> cyrillic."""
    for _ in range(3):
        d = unquote(cn)
        if d == cn:
            break
        cn = d
    cn = cn.strip().upper().replace('_', '-').replace(' ', '-')
    m = re.match(r'^(\d+)-([A-Za-z])$', cn)
    if m and m.group(2) in LAT:
        return f"{m.group(1)}-{LAT[m.group(2)]}"
    return cn


def retry(fn, tries=6):
    for i in range(tries):
        try:
            return fn()
        except Exception as e:
            if 'locked' in str(e).lower() and i < tries - 1:
                time.sleep(1.5 * (i + 1))
                continue
            raise


def backup():
    ts = datetime.datetime.now().strftime('%Y%m%d-%H%M')
    bak = f'db.sqlite3.bak-latin-e-{ts}'
    src = sqlite3.connect('file:db.sqlite3?mode=ro', uri=True)
    dst = sqlite3.connect(bak)
    src.backup(dst)
    dst.close()
    src.close()
    log('BACKUP', bak, os.path.getsize(bak), 'bytes')


def collect_targets():
    targets = {}
    sources = [
        (Student.all_objects, 'school_id'),
        (ClassSubject.objects, 'school_id'),
        (SubjectAvailability.objects, 'school_id'),
        (QuarterLock.objects, 'school_id'),
        (StudentMovement.objects, 'school_id'),
    ]
    for qs, scol in sources:
        for sid, cn in qs.values_list(scol, 'class_name').distinct():
            if cn:
                nv = canon(cn)
                if nv != cn:
                    targets[(sid, cn)] = nv
    # QuarterGrade has no school column — go through the student FK.
    for sid, cn in QuarterGrade.objects.values_list(
            'student__school_id', 'class_name').distinct():
        if cn:
            nv = canon(cn)
            if nv != cn:
                targets[(sid, cn)] = nv
    return targets


def update_class_column(qs, scol, sid, old, new, unique_fields=None):
    """Rename class_name old->new on one queryset; merge on unique collisions."""
    for row in qs.filter(**{scol: sid, 'class_name': old}):
        if unique_fields:
            clash = qs.filter(class_name=new, **{
                f: getattr(row, f) for f in unique_fields})
            if scol != 'id':
                clash = clash.filter(**{scol: sid})
            if clash.exists():
                log('MERGE-DROP dup row', type(row).__name__, row.pk,
                    'into canonical', new)
                row.delete()
                continue
        row.class_name = new
        row.save_base(update_fields=['class_name'], raw=True)
        log('RENAMED', type(row).__name__, row.pk, old, '->', new)


def repair_class(sid, old, new):
    school = School.objects.get(pk=sid)
    students = list(Student.all_objects.filter(school_id=sid, class_name=old))
    if students and Student.all_objects.filter(
            school_id=sid, class_name=new).exists():
        log('SKIP COLLISION', sid, old, '->', new, 'canonical class exists')
        return
    log('REPAIR', sid, old, '->', new, f'{len(students)} students')
    moved = 0
    for s in students:
        was_arch, at = s.is_archived, s.archived_at
        gender = s.gender

        def do(s_pk=s.pk, was_arch=was_arch, at=at, gender=gender):
            s = Student.all_objects.get(pk=s_pk)
            ns = _move_student(school, s, new, s.full_name, gender=gender)
            if was_arch:
                Student.all_objects.filter(pk=ns.pk).update(
                    is_archived=True, archived_at=at)
            return ns

        try:
            retry(do)
        except ValueError as e:
            log('  SKIP student', repr(s.pk), '->', e)
            continue
        moved += 1
    log('  moved students:', moved)

    retry(lambda: update_class_column(
        ClassSubject.objects, 'school_id', sid, old, new,
        unique_fields=['subject']))
    retry(lambda: update_class_column(
        SubjectAvailability.objects, 'school_id', sid, old, new,
        unique_fields=['subject']))
    retry(lambda: update_class_column(
        QuarterLock.objects, 'school_id', sid, old, new,
        unique_fields=['subject', 'quarter', 'academic_year']))
    retry(lambda: update_class_column(
        StudentMovement.objects, 'school_id', sid, old, new))
    retry(lambda: QuarterGrade.objects.filter(
        class_name=old, student__school_id=sid).update(class_name=new))
    log('  tables updated for', old)


def verify():
    ok = True
    def bad(where, rows):
        nonlocal ok
        if rows:
            ok = False
            for r in rows:
                log('LEFTOVER', where, r)
    bad('student', list(Student.all_objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'school_id', 'class_name').distinct()))
    bad('classsubject', list(ClassSubject.objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'school_id', 'class_name').distinct()))
    bad('quarterlock', list(QuarterLock.objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'school_id', 'class_name').distinct()))
    bad('quartergrade', list(QuarterGrade.objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'class_name').distinct()))
    bad('availability', list(SubjectAvailability.objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'school_id', 'class_name').distinct()))
    bad('movement', list(StudentMovement.objects.filter(
        class_name__regex=r'.*[A-Za-z%].*').values_list(
        'school_id', 'class_name').distinct()))
    log('VERIFY', 'CLEAN' if ok else 'LEFTOVERS FOUND')
    return ok


if __name__ == '__main__':
    dry = '--dry' in sys.argv
    if not dry:
        backup()
    targets = collect_targets()
    log('TARGETS', len(targets))
    for (sid, old), new in sorted(targets.items()):
        log('  target', sid, repr(old), '->', repr(new))
    if dry:
        sys.exit(0)
    for (sid, old), new in sorted(targets.items()):
        repair_class(sid, old, new)
    verify()
