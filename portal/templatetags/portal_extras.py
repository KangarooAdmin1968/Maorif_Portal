import os

from django import template
from django.conf import settings
from django.contrib.staticfiles import finders
from django.templatetags.static import static

from ..views import get_user_role, get_user_school

register = template.Library()

# Resolved on-disk paths don't change per request — memoize the finder
# result and only stat() the file each call for the mtime version.
_static_ver_paths = {}


@register.simple_tag
def static_ver(path):
    """Static asset URL with a ``?v=<mtime>`` cache-busting suffix.

    Browsers cache /static/ files aggressively under nginx expires headers;
    appending the file mtime forces a fresh fetch after each deploy while
    keeping normal caching between deploys.
    """
    url = static(path)
    full = _static_ver_paths.get(path)
    if not full:
        full = finders.find(path)
        _static_ver_paths[path] = full
    if full:
        try:
            return f'{url}?v={int(os.path.getmtime(full))}'
        except OSError:
            pass
    return url


@register.filter
def dict_key(d, k):
    """Return the value for key k in dict d, or empty string."""
    if d is None:
        return ''
    return d.get(k, '')


@register.simple_tag
def active_holiday():
    """Active seasonal decoration theme for today, or None — pure date
    lookup, no DB. See portal.holidays."""
    from ..holidays import active_holiday as _active
    return _active()


@register.simple_tag(takes_context=True)
def can_manage_school(context, school):
    """Return True if the current user can edit/import data for this school."""
    user = context['user']
    if not user or user.is_anonymous:
        return False
    if user.is_superuser:
        return True
    role = get_user_role(user)
    is_zavuch = (role and role.lower() == 'zavuch') or user.username.lower().startswith('zavuch_')
    if not is_zavuch:
        return False
    return get_user_school(user) == school
