import re

from django.conf import settings
from django.core.cache import cache

from .models import School, Student, ClassSubject, normalize_class_name
from .monitoring import can_access_monitoring
from .utils import class_numeric_part, is_academic_school

# The «Барои волидон» navbar payload is identical for every render and
# only changes with school/class/student structure — the ranking-input
# signal already drops this key on any such save, so the per-render
# rebuild (two table-wide DISTINCT scans + a regex pass over every row +
# a large pickled rank read) runs at most once per TTL, not once per page.
PARENT_PORTAL_CACHE_KEY = 'parent-portal:v1'
PARENT_PORTAL_TTL = 900


def user_role(request):
    """Expose the current user's role and Zavuch status to all templates."""
    role = ''
    is_zavuch = False
    can_monitor = False
    if request.user.is_authenticated:
        try:
            role = request.user.userprofile.role
        except Exception:
            role = ''
        is_zavuch = (
            (role and role.lower() == 'zavuch') or
            request.user.username.lower().startswith('zavuch_')
        )
        # userprofile was already resolved above, so this check reuses the
        # cached relation and costs no extra query.
        can_monitor = can_access_monitoring(request.user)
    return {
        'user_role': role,
        'ROLE_ZAVUCH': getattr(settings, 'ROLE_ZAVUCH', 'zavuch'),
        'is_zavuch': is_zavuch,
        'can_monitor': can_monitor,
    }


def parent_portal(request):
    """Preload the school -> classes map for the 'Барои волидон' navbar modal.

    Classes are derived the same way as the class_list view: the union of
    Student.class_name and ClassSubject.class_name per school.
    """
    try:
        data = cache.get(PARENT_PORTAL_CACHE_KEY)
    except Exception:
        data = None
    if data is None:
        data = _build_parent_portal_data()
        try:
            cache.set(PARENT_PORTAL_CACHE_KEY, data, PARENT_PORTAL_TTL)
        except Exception:
            pass
    return {'parent_portal_data': data}


def _build_parent_portal_data():
    # Only real general-education schools are offered to parents/students —
    # preschools, kindergartens and education departments stay hidden.
    schools = [s for s in School.objects.all() if is_academic_school(s)]
    eligible_ids = {s.id for s in schools}

    def school_sort_key(school):
        nums = re.findall(r'\d+', school.name or '')
        return (int(nums[0]) if nums else 999999, school.name)

    schools.sort(key=school_sort_key)

    classes_map = {}
    for qs in (
        Student.objects.values('school_id', 'class_name').distinct(),
        ClassSubject.objects.values('school_id', 'class_name').distinct(),
    ):
        for row in qs:
            if row['school_id'] not in eligible_ids:
                continue
            # Canonicalize so stored variants (e.g. legacy percent-encoded
            # names) collapse onto the real class instead of rendering a
            # second chip.
            name = normalize_class_name(row['class_name'])
            if name:
                classes_map.setdefault(row['school_id'], set()).add(name)

    # «Ҷойи мактаб дар ноҳия» — school-level journal-activity rank, served
    # read-only from the warmed teacher-norm cache (the refresh_rankings
    # cron computes it); a cold cache just hides the line — the context
    # processor never computes inside a request.
    norm = {}
    try:
        from .views import _ranking_or_empty, rankings_read_only
        with rankings_read_only():
            from .teacher_rating import school_norm_ranks
            norm = _ranking_or_empty(school_norm_ranks) or {}
    except Exception:
        norm = {}
    ranks = norm.get('ranks', {})

    return {
        'schools': [{'id': s.id, 'name': s.name,
                     'rank': ranks.get(s.id)} for s in schools],
        'rank_total': norm.get('total', 0),
        'classes': {
            str(sid): sorted(names, key=lambda c: (class_numeric_part(c), c))
            for sid, names in classes_map.items()
        },
    }
