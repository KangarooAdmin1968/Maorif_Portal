"""Official Ministry of Education weekly lesson hours and grading norms.

Weekly hours are taken from the national curriculum annexes:
  - Annex 2: grades 1-4 (ibtidoiy)
  - Annex 3: grades 5-9 (asosiy)
  - Annex 4: grades 10-11 (miyona)

Subject keys are stored in normalized uppercase form (matching
``portal.models.normalize_subject`` output). Grade-level keys match the
leading numeric part of a normalized class name ("7-А" -> "7").
"""
import math
import re

from .models import normalize_subject


# ---------------------------------------------------------------------------
# Weekly hours per subject per grade level (Annexes 2, 3, 4)
# ---------------------------------------------------------------------------
CURRICULUM_HOURS = {
    # ---- Annex 2: grades 1-4 -------------------------------------------------
    '1': {
        'ЗАБОНИ МОДАРӢ': 6, 'АЛИФБО': 4, 'МАТЕМАТИКА': 4,
        'ТАБИАТШИНОСӢ': 1, 'САНЪАТ ВА МЕҲНАТ': 2, 'СУРУД ВА МУСИҚӢ': 1,
        'ТАРБИЯИ ҶИСМОНӢ': 2, 'ҚОИДАҲОИ ҲАРАКАТ ДАР РОҲ': 1,
        'СОАТИ ТАРБИЯВӢ': 1,
    },
    '2': {
        'ЗАБОНИ МОДАРӢ': 9, 'МАТЕМАТИКА': 5, 'РУССКАЯ РЕЧЬ (НУТҚИ РУСӢ)': 3,
        'ТАБИАТШИНОСӢ': 1, 'САНЪАТ ВА МЕҲНАТ': 2, 'СУРУД ВА МУСИҚӢ': 1,
        'ТАРБИЯИ ҶИСМОНӢ': 2, 'ҚОИДАҲОИ ҲАРАКАТ ДАР РОҲ': 1,
        'СОАТИ ТАРБИЯВӢ': 1,
    },
    '3': {
        'ЗАБОНИ МОДАРӢ': 8, 'МАТЕМАТИКА': 5, 'РУССКАЯ РЕЧЬ (НУТҚИ РУСӢ)': 3,
        'ЗАБОНИ АНГЛИСӢ': 2, 'ТАБИАТШИНОСӢ': 1, 'САНЪАТ ВА МЕҲНАТ': 2,
        'СУРУД ВА МУСИҚӢ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '4': {
        'ЗАБОНИ МОДАРӢ': 8, 'МАТЕМАТИКА': 5, 'РУССКАЯ РЕЧЬ (НУТҚИ РУСӢ)': 3,
        'ЗАБОНИ АНГЛИСӢ': 2, 'ТАБИАТШИНОСӢ': 1, 'САНЪАТ ВА МЕҲНАТ': 2,
        'СУРУД ВА МУСИҚӢ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    # ---- Annex 3: grades 5-9 -------------------------------------------------
    '5': {
        'ЗАБОНИ ТОҶИКӢ': 3, 'АДАБИЁТИ ТОҶИК': 2, 'ЗАБОНИ РУСӢ': 3,
        'ЗАБОНИ АНГЛИСӢ': 2, 'МАТЕМАТИКА': 5, 'БОТАНИКА': 2,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1,
        'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 1, 'ТЕХНОЛОГИЯ': 2, 'САНЪАТИ ТАСВИРӢ': 1,
        'СУРУД ВА МУСИҚӢ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '6': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 2, 'ЗАБОНИ РУСӢ': 3,
        'ЗАБОНИ АНГЛИСӢ': 2, 'МАТЕМАТИКА': 5, 'ГЕОГРАФИЯ': 1,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1, 'БОТАНИКА': 2,
        'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 1, 'ТЕХНОЛОГИЯ': 2, 'САНЪАТИ ТАСВИРӢ': 1,
        'СУРУД ВА МУСИҚӢ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '7': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 2, 'ЗАБОНИ РУСӢ': 2,
        'ЗАБОНИ АНГЛИСӢ': 2, 'АЛГЕБРА': 2, 'ГЕОМЕТРИЯ': 2, 'ГЕОГРАФИЯ': 1,
        'ФИЗИКА': 2, 'ЗООЛОГИЯ': 2, 'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1,
        'ТАЪРИХИ УМУМӢ': 1, 'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 1,
        'АЛИФБО ВА МАТНИ НИЁГОН': 1, 'САНЪАТИ ТАСВИРӢ': 1,
        'ТАРБИЯИ ҶИСМОНӢ': 2, 'ТЕХНОЛОГИЯ': 1, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '8': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 2, 'ЗАБОНИ РУСӢ': 2,
        'ЗАБОНИ АНГЛИСӢ': 2, 'АЛГЕБРА': 3, 'ГЕОМЕТРИЯ': 2, 'ФИЗИКА': 2,
        'ХИМИЯ': 2, 'ЗООЛОГИЯ': 2, 'ГЕОГРАФИЯ': 1,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1,
        'АЛИФБО ВА МАТНИ НИЁГОН': 1, 'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 1,
        'ТЕХНОЛОГИЯ': 1, 'АСОСҲОИ ДАВЛАТ ВА ҲУҚУҚИ ҶУМҲУРИИ ТОҶИКИСТОН': 1,
        'НАҚШАКАШӢ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '9': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 3, 'ЗАБОНИ РУСӢ': 2,
        'ЗАБОНИ АНГЛИСӢ': 2, 'АЛГЕБРА': 3, 'ГЕОМЕТРИЯ': 1, 'ФИЗИКА': 2,
        'ХИМИЯ': 2, 'БИОЛОГИЯ': 2, 'ГЕОГРАФИЯ': 1,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1, 'ТАЪРИХИ ДИН': 1,
        'АСОСҲОИ ДАВЛАТ ВА ҲУҚУҚИ ҶУМҲУРИИ ТОҶИКИСТОН': 1,
        'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 1, 'ТЕХНОЛОГИЯ': 1, 'НАҚШАКАШӢ': 1,
        'ТАРБИЯИ ҶИСМОНӢ': 2, 'ЭКОЛОГИЯ': 1, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    # ---- Annex 4: grades 10-11 -----------------------------------------------
    '10': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 3, 'ЗАБОНИ РУСӢ': 2,
        'ЗАБОНИ АНГЛИСӢ': 2, 'АЛГЕБРА': 3, 'ГЕОМЕТРИЯ': 2, 'ФИЗИКА': 2,
        'ХИМИЯ': 3, 'БИОЛОГИЯИ УМУМӢ': 2, 'ГЕОГРАФИЯ': 1,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1, 'ҲУҚУҚИ ИНСОН': 1,
        'МАЪРИФАТИ ОИЛАДОРӢ': 1, 'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 2,
        'ТЕХНОЛОГИЯ': 1, 'ТАРБИЯИ ҶИСМОНӢ': 2,
        'ОМОДАГИИ ИБТИДОИИ ҲАРБӢ': 2, 'АДАБИЁТИ ҶАҲОН': 1,
        'НУҶУМ (АСТРОНОМИЯ)': 1, 'СОАТИ ТАРБИЯВӢ': 1,
    },
    '11': {
        'ЗАБОНИ ТОҶИКӢ': 2, 'АДАБИЁТИ ТОҶИК': 3, 'ЗАБОНИ РУСӢ': 2,
        'ЗАБОНИ АНГЛИСӢ': 2, 'АЛГЕБРА': 3, 'ГЕОМЕТРИЯ': 2, 'ФИЗИКА': 2,
        'ХИМИЯ': 3, 'БИОЛОГИЯИ УМУМӢ': 2, 'ГЕОГРАФИЯ': 1,
        'ТАЪРИХИ ХАЛҚИ ТОҶИК': 1, 'ТАЪРИХИ УМУМӢ': 1,
        'НУҶУМ (АСТРОНОМИЯ)': 1, 'ТЕХНОЛОГИЯИ ИТТИЛООТӢ': 2,
        'ҲУҚУҚИ ИНСОН': 1, 'АСОСҲОИ ИҚТИСОДИЁТ': 1,
        'ОМОДАГИИ ИБТИДОИИ ҲАРБӢ': 2, 'ТАРБИЯИ ҶИСМОНӢ': 2,
        'СОАТИ ТАРБИЯВӢ': 1,
    },
}

# Fallback weekly hours when a subject/level is not listed in the annexes.
DEFAULT_WEEKLY_HOURS = 2

# Sanity cap for an explicitly assigned weekly-hours value on a ClassSubject.
# The national annexes top out at 9 h/week; 12 leaves headroom for
# school-specific arrangements while still catching typos.
MAX_WEEKLY_HOURS = 12

# Un-graded subjects: they still carry weekly hours (workload), but no
# grades are required, so their quarter minimum norm is 0. Their scores
# are also dropped by the journal write paths and never feed rankings.
UNGRADED_SUBJECTS = frozenset({
    'СОАТИ ТАРБИЯВӢ',
    # Traffic-rules hour — canonical curriculum spelling plus the common
    # journal variants (all normalize uppercase, suffixes differ).
    'ҚОИДАҲОИ ҲАРАКАТ ДАР РОҲ',
    'ҚОИДАИ ҲАРАКАТ ДАР РОҲ',
    'ҚОИДАИ ҲАРАКАТИ РОҲ',
})


def is_graded_subject(subject):
    """True when the subject participates in scoring, norms and rankings.

    Un-graded curriculum subjects (СОАТИ ТАРБИЯВӢ, ҚОИДАИ ҲАРАКАТ ДАР РОҲ)
    keep workload hours and attendance/conduct marks, but a stored score
    under any spelling must never reach a GPA or norm calculation.
    """
    return normalize_subject(subject) not in UNGRADED_SUBJECTS


# ---------------------------------------------------------------------------
# Minimum grading norms per quarter per student per subject
# ---------------------------------------------------------------------------
# Band table: (min weekly hours, min grades per quarter)
#   8-10 h/week -> 14 grades
#   4-5  h/week -> 9 grades  (6-7 h also falls here: between the 9 and 14 bands)
#   3    h/week -> 7 grades
#   2    h/week -> 5 grades
#   1    h/week -> 3 grades
MIN_GRADES_BANDS = [
    (8, 14),
    (4, 9),
    (3, 7),
    (2, 5),
    (1, 3),
]


def quarter_minimum_grades(weekly_hours):
    """Return the minimum number of grades per quarter for a subject taught
    ``weekly_hours`` hours per week."""
    for min_hours, min_grades in MIN_GRADES_BANDS:
        if weekly_hours >= min_hours:
            return min_grades
    return 3


def grade_level(class_name):
    """Return the numeric grade level of a class name ('7-А' -> '7')."""
    m = re.match(r'^(\d+)', str(class_name or ''))
    return m.group(1) if m else ''


def disp_hours(value):
    """Display-safe weekly-hours value: whole Decimals collapse to int
    (shows «1», never «1.0»), true halves stay Decimal (shows «0.5»)."""
    if value is None:
        return None
    return int(value) if value == int(value) else value


def weekly_hours(class_name, subject, class_subject=None):
    """Weekly hours for ``subject`` in the grade level of ``class_name``.

    If ``class_subject`` carries an explicit ``hours_per_week`` or
    ``weekly_hours`` value (e.g. specialized/streamed classes), that
    database value wins over the static annex table. Stored values are
    Decimal in 0.5 steps (combined cross-class groups); whole values
    are normalized to int so every consumer keeps integer math.
    """
    if class_subject is not None:
        override = (
            getattr(class_subject, 'hours_per_week', None)
            or getattr(class_subject, 'weekly_hours', None)
        )
        if override:
            return disp_hours(override)
    level = grade_level(class_name)
    table = CURRICULUM_HOURS.get(level, {})
    return table.get(normalize_subject(subject), DEFAULT_WEEKLY_HOURS)


def quarter_min_norm(class_name, subject, class_subject=None):
    """Minimum grades per quarter for ``subject`` in ``class_name``.

    Returns 0 for un-graded subjects (e.g. СОАТИ ТАРБИЯВӢ homeroom hour),
    which still count toward weekly workload hours but require no grades.
    """
    if normalize_subject(subject) in UNGRADED_SUBJECTS:
        return 0
    return quarter_minimum_grades(weekly_hours(class_name, subject, class_subject))


def group_weekly_hours(group, class_subject):
    """Weekly hours credited to one TeachingGroup.

    The group's explicit ``hours_per_week`` (used by таҳсил дар хона
    groups, which never carry the class's full subject load) wins; a NULL
    falls back to the class subject's regular resolution.
    """
    if getattr(group, 'hours_per_week', None) is not None:
        return disp_hours(group.hours_per_week)
    return weekly_hours(
        class_subject.class_name, class_subject.subject, class_subject)


def group_min_norm(group, class_subject):
    """Quarter minimum grades for a group's members — honors group hours."""
    if normalize_subject(class_subject.subject) in UNGRADED_SUBJECTS:
        return 0
    return quarter_minimum_grades(group_weekly_hours(group, class_subject))


def proportional_min_norm(norm, share):
    """Per-student quarter minimum scaled by official enrollment share.

    ``share`` comes from movements.enrollment_shares (enrolled school
    days / quarter school days). share == 1 keeps the full norm
    bit-identical; share <= 0 means not enrolled this quarter (callers
    exclude such students, same rule as expected_student_ids); every
    enrolled student owes at least one grade.
    """
    if not norm or share <= 0:
        return 0
    return max(1, math.ceil(norm * share - 1e-9))


def class_norms(class_name):
    """Return {subject: (weekly_hours, quarter_minimum)} for a class level."""
    level = grade_level(class_name)
    return {
        subj: (hours, quarter_min_norm(class_name, subj))
        for subj, hours in CURRICULUM_HOURS.get(level, {}).items()
    }
