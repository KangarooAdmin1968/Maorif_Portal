"""Shared fixture factories for the golden-master regression suite.

Test data is intentionally small and deterministic:

    School A ("Мактаб №1")
        class 7-А — graded level, subject МАТЕМАТИКА, teacher_1 assigned
        class 1-А — non-graded level (sticker journal territory)
    School B ("Мактаб №2")
        class 7-Б — graded level, teacher_2 assigned

Users mirror production conventions:
    admin        — is_superuser
    director_1   — role='director', no school (district-wide access)
    principal_1  — role='principal', School A
    zavuch_1     — role='teacher' but username prefix 'zavuch_' (like zavuch_20
                   in the real DB), School A
    teacher_1    — role='teacher', School A, assigned to 7-А МАТЕМАТИКА
    teacher_2    — role='teacher', School B, assigned to 7-Б МАТЕМАТИКА
"""
import datetime
import time
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase

from portal.models import (
    ClassSubject,
    Grade,
    QuarterGrade,
    QuarterLock,
    School,
    Student,
    SubjectDeactivationRequest,
    TeacherProfile,
    UserProfile,
    normalize_subject,
)

# Canonical normalized values used across the suite.
MATH = 'МАТЕМАТИКА'
TAJIK = 'ЗАБОНИ ТОҶИКӢ'
CUSTOM_SUBJECT = 'ФАНИ ФАЪОЛИЯТ'  # not in TJC_SUBJECTS — used for seeding tests
PERIOD = 'Холҳои ҷорӣ (Онлайн)'

# Dates inside each academic quarter of the CURRENT academic year,
# derived from the official quarter windows (portal.academic_calendar)
# so fixtures always land inside their quarter whatever calendar is in
# force. The runtime pipeline only counts source rows dated inside the
# current Sep..Aug academic year, so fixtures must live in it too.
from portal.academic_calendar import quarter_windows as _qw

_AY = (datetime.date.today().year if datetime.date.today().month >= 9
       else datetime.date.today().year - 1)


def _qdate(q, offset):
    """`offset` days after quarter `q`'s official start, current AY."""
    return _qw(_AY)[q][0] + datetime.timedelta(days=offset)


D_Q1 = _qdate(1, 44)    # Oct 15 in the 2026-27 calendar
D_Q1_B = _qdate(1, 49)  # Oct 20
D_Q2 = _qdate(2, 11)    # Nov 20
D_Q3 = _qdate(3, 38)    # Feb 15
D_Q4 = _qdate(4, 16)    # Apr 15
# Same quarter slot one academic year earlier — for year-separation tests.
D_PREV_Q1 = datetime.date(_AY - 1, 10, 15)


def make_school(name, type='Мактаб', language='Тоҷикӣ'):
    return School.objects.create(name=name, type=type, language=language)


def make_user(username, role=None, school=None, superuser=False, staff=False):
    user = User.objects.create_user(username=username, password='pw_test_123')
    user.is_superuser = superuser
    user.is_staff = staff or superuser
    user.save()
    if role is not None:
        UserProfile.objects.create(user=user, role=role, school=school)
    return user


def make_teacher_profile(user, school, full_name='Омӯзгор Санъатбар',
                         custom_password_set=True):
    # Default mirrors a teacher who has already set their own password —
    # the ForceTeacherPasswordMiddleware reroutes flag=False accounts on
    # every request, which would break every test that logs in as a
    # teacher. Tests covering the legacy default-password path pass
    # custom_password_set=False explicitly.
    return TeacherProfile.objects.create(
        user=user, school=school, full_name=full_name,
        custom_password_set=custom_password_set,
    )


def make_student(school, class_name, full_name, gender=None):
    """Create a Student; save() computes the string PK and auto-detects
    gender when left unset, and seeds default ClassSubjects for the class."""
    kwargs = {'school': school, 'class_name': class_name, 'full_name': full_name}
    if gender is not None:
        kwargs['gender'] = gender
    return Student.objects.create(**kwargs)


def make_class_subject(school, class_name, subject, teacher=None,
                       allocated=None, is_active=True, is_default=False):
    """Attach/update a ClassSubject row (students may have already seeded it)."""
    obj, _ = ClassSubject.objects.update_or_create(
        school=school, class_name=class_name, subject=subject,
        defaults={
            'teacher': teacher,
            'allocated_teacher': allocated,
            'is_active': is_active,
            'is_default': is_default,
        },
    )
    return obj


def make_grade(student, subject=MATH, score=None, date=D_Q1, attendance=None,
               behavior=None, sticker=None, period=PERIOD):
    return Grade.objects.create(
        student=student, subject=subject, score=score, period=period,
        date=date, attendance=attendance, behavior_score=behavior,
        sticker=sticker,
    )


def make_quarter_grade(student, class_name='7-А', subject=MATH, quarter=1,
                       grade=None, att=None, academic_year=_AY):
    # update_or_create: Grade signals may have already written a derived
    # row for this (student, class, subject, quarter, year) — a plain
    # create() would then raise IntegrityError on the unique_together
    # key. The subject is normalized the same way Grade.save() stores it
    # so the lookup hits the derived row. academic_year defaults to the
    # current year; pass academic_year=None for a legacy row without an
    # established year, or an explicit year for historical fixtures.
    obj, _ = QuarterGrade.objects.update_or_create(
        student=student, class_name=class_name,
        subject=normalize_subject(subject),
        quarter=quarter, academic_year=academic_year,
        defaults={'grade': grade, 'att_grade': att},
    )
    return obj


def lock_quarter(school, class_name='7-А', subject=MATH, quarter=1,
                 locked=True, academic_year=_AY):
    return QuarterLock.objects.create(
        school=school, class_name=class_name, subject=subject,
        quarter=quarter, locked=locked, academic_year=academic_year,
    )


def make_deactivation_request(class_subject, user, status='approved'):
    return SubjectDeactivationRequest.objects.create(
        class_subject=class_subject, requested_by=user, status=status,
    )


def prime_readiness_cache():
    """Warm the readiness payload the way refresh_rankings does.

    Requests are read-only — school_readiness_rating only serves the
    shared ranking entries, so tests that hit the page must prime them
    first (cold cache renders the designed empty fallback).
    """
    from portal.models import School
    from portal.views import (
        READINESS_CACHE_KEY, _compute_school_readiness_payload,
        _ranking_cached, calculate_school_rankings, is_academic_school)
    schools = [s for s in School.objects.all() if is_academic_school(s)]
    gpa_map = {item['school'].id: item['gpa']
               for item in calculate_school_rankings()}
    _ranking_cached(
        READINESS_CACHE_KEY,
        lambda: _compute_school_readiness_payload(schools, gpa_map))


class GoldenBase(TestCase):
    """Deterministic two-school fixture shared by the whole suite."""

    @classmethod
    def setUpTestData(cls):
        cls.school_a = make_school('Мактаб №1')
        cls.school_b = make_school('Мактаб №2')

        cls.admin = make_user('admin_test', superuser=True)
        cls.director = make_user('director_1', role='director')
        cls.principal_a = make_user('principal_1', role='principal',
                                  school=cls.school_a)
        # Production zavuch accounts carry role='teacher' + 'zavuch_' username.
        cls.zavuch_a = make_user('zavuch_1', role='teacher',
                                 school=cls.school_a)
        cls.teacher_a = make_user('teacher_1', role='teacher',
                                  school=cls.school_a)
        cls.teacher_b = make_user('teacher_2', role='teacher',
                                  school=cls.school_b)

        cls.s1 = make_student(cls.school_a, '7-А', 'Фирӯз Раҳимов')
        cls.s2 = make_student(cls.school_a, '7-А', 'Мадина Каримова')
        cls.s3 = make_student(cls.school_b, '7-Б', 'Ҷаҳонгир Назаров')

        # Regular-teacher assignments in "Тақсимоти дарсҳо".
        cls.cs_a = make_class_subject(cls.school_a, '7-А', MATH,
                                      teacher=cls.teacher_a)
        cls.cs_b = make_class_subject(cls.school_b, '7-Б', MATH,
                                      teacher=cls.teacher_b)

    def _pre_setup(self):
        super()._pre_setup()
        # The future-date write guard compares Grade/Assessment dates to
        # the real clock — but the suite's quarter fixtures (D_Q2, D_Q3,
        # …) lie ahead of today for most of the academic year, and which
        # dates are 'future' shifts with the calendar. Pin the cutoff
        # far ahead so endpoint tests exercise fixture semantics, not
        # wall-clock luck. This lives in _pre_setup (Django's own hook)
        # so subclass setUp() overrides cannot skip it; the guard itself
        # is verified by dedicated tests that re-patch the real date.
        self._write_cutoff = patch(
            'portal.views._journal_write_today',
            return_value=datetime.date(2100, 1, 1))
        self._write_cutoff.start()
        self.addCleanup(self._write_cutoff.stop)

    def setUp(self):
        # Ranking-result caches live outside the test transaction — clear
        # every derived key (main, shadow, single-flight lock, dirty
        # stamp) so a result computed on rolled-back fixtures cannot leak
        # into the next test. Page-level caches (conduct rows, academic
        # years) have hashed/versioned keys, so flush the whole backend.
        # On Windows a .djcache file can still be open in a stray thread —
        # retry briefly, then accept the residue: it either expires on its
        # TTL or gets overwritten by the very test that re-creates it.
        from portal.views import RANKING_ALL_CACHE_KEYS
        for _ in range(20):
            try:
                cache.delete_many(RANKING_ALL_CACHE_KEYS)
                cache.clear()
                break
            except PermissionError:
                time.sleep(0.1)
