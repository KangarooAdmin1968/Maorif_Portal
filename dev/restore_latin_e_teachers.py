# -*- coding: utf-8 -*-
"""Restore everything the Latin->Cyrillic class repair dropped:

1. ClassSubject.teacher_id / allocated_teacher_id / hours_per_week /
   is_default / is_active — only where the live row has NO teacher now
   (post-repair manual fixes are never overwritten).
2. TeachingGroup rows that were CASCADE-deleted with the Latin
   ClassSubjects — recreated onto the live Cyrillic ClassSubjects.
3. SubjectGroupMembership rows for those groups — the stored student PK
   holds the OLD Latin class name, so it is re-keyed to the new
   Cyrillic id (verified to exist in the live DB).

Backup of the live DB is taken automatically before any write.

Run:  PYTHONPATH=/var/www/maorif_zafarobod venv/bin/python restore_latin_e_teachers.py [--apply]
"""
import sys, re, sqlite3, time, datetime
from urllib.parse import unquote

sys.stdout = open(sys.stdout.fileno(), mode='w', encoding='utf-8',
                  errors='replace', buffering=1)

BAK = 'db.sqlite3.bak-latin-e-20261226-0615'
CUR = 'db.sqlite3'
APPLY = '--apply' in sys.argv

LAT = {'A': 'А', 'B': 'Б', 'C': 'В', 'E': 'Е', 'H': 'Н', 'K': 'К',
       'M': 'М', 'O': 'О', 'P': 'Р', 'T': 'Т', 'X': 'Х'}


def canon(cn):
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


def log(*a):
    print(' '.join(str(x) for x in a))


# === read the pre-repair backup ========================================
bcon = sqlite3.connect(f'file:{BAK}?mode=ro', uri=True)
bak = bcon.execute(
    "SELECT id, school_id, class_name, subject, teacher_id,"
    " allocated_teacher_id, hours_per_week, is_default, is_active"
    " FROM portal_classsubject").fetchall()
bg = bcon.execute(
    "SELECT tg.id, cs.school_id, cs.class_name, cs.subject, tg.label,"
    " tg.teacher_id, tg.is_home, tg.hours_per_week, tg.is_active"
    " FROM portal_teachinggroup tg"
    " JOIN portal_classsubject cs ON cs.id = tg.class_subject_id").fetchall()
bmem = bcon.execute(
    "SELECT m.group_id, m.student_id FROM portal_subjectgroupmembership m"
    ).fetchall()
bcon.close()

bak_cs = {r[0]: r for r in bak}
renamed_names = {r[2] for r in bak if canon(r[2]) != r[2]}

# assignments on renamed classes
assigns = [
    (r[1], canon(r[2]), r[3], r[4], r[5], r[6], r[7], r[8])
    for r in bak if canon(r[2]) != r[2] and (r[4] or r[5])]
# groups on renamed classes
ghost_groups = [g for g in bg if g[2] in renamed_names]
ghost_gids = {g[0] for g in ghost_groups}
ghost_mem = [m for m in bmem if m[0] in ghost_gids]

log(f'assigned rows to review: {len(assigns)}')
log(f'groups on renamed classes: {len(ghost_groups)}')
log(f'memberships on those groups: {len(ghost_mem)}')

# === live state =========================================================
ccon = sqlite3.connect(f'file:{CUR}?mode=ro', uri=True)
cur_by_key = {}
for r in ccon.execute(
        "SELECT id, school_id, class_name, subject, teacher_id,"
        " allocated_teacher_id, is_active FROM portal_classsubject"):
    cur_by_key[(r[1], r[2], r[3])] = r
cur_groups = {(cs_id_key[0], cs_id_key[1], g[0]): g
              for cs_id_key, g in []}
cur_groups = {}
for gid, sid, cn, subj, label in ccon.execute(
        "SELECT tg.id, cs.school_id, cs.class_name, cs.subject, tg.label"
        " FROM portal_teachinggroup tg"
        " JOIN portal_classsubject cs ON cs.id = tg.class_subject_id"):
    cur_groups[(sid, cn, subj, label)] = gid
cur_students = {r[0] for r in ccon.execute(
    'SELECT id FROM portal_student').fetchall()}
class_students = {}
for r in ccon.execute(
        'SELECT id, school_id, class_name FROM portal_student').fetchall():
    class_students.setdefault((r[1], r[2]), []).append(r[0])
cur_mem = {r[0] for r in ccon.execute(
    'SELECT class_subject_id || "|" || student_id'
    ' FROM portal_subjectgroupmembership').fetchall()}
ccon.close()


def fuzzy_student(school_id, ccn, wanted_pk):
    """Closest live student PK in the same class — covers post-repair
    edits like Абдуқодиров -> Абдуқодирова."""
    import difflib
    name = wanted_pk.split('__')[-1].lower().strip()
    best, best_r = None, 0.0
    for pk in class_students.get((school_id, ccn), []):
        r = difflib.SequenceMatcher(
            None, name, pk.split('__')[-1].lower().strip()).ratio()
        if r > best_r:
            best, best_r = pk, r
    return best if best_r >= 0.85 else None

# === plan ===============================================================
todo_cs, skip_manual, missing = [], [], []
for sid, ccn, subj, tid, aid, hrs, dfl, act in assigns:
    cr = cur_by_key.get((sid, ccn, subj))
    if cr is None:
        missing.append((sid, ccn, subj))
    elif cr[4] or cr[5]:
        skip_manual.append((sid, ccn, subj))
    else:
        todo_cs.append((cr[0], tid, aid, hrs, dfl, act, sid, ccn, subj))
log(f'\nClassSubject: restore={len(todo_cs)} skip={len(skip_manual)}'
    f' missing={len(missing)}')
for m in missing:
    log('  MISSING:', m)

todo_g, gid_map = [], {}
missing_g = []
for gid, sid, cn, subj, label, tid, ih, hw, act in ghost_groups:
    k = (sid, canon(cn), subj, label)
    if k in cur_groups:
        gid_map[gid] = cur_groups[k]
        continue
    cs = cur_by_key.get((sid, canon(cn), subj))
    if cs is None:
        missing_g.append((sid, canon(cn), subj, label))
        continue
    todo_g.append((cs[0], label, tid, ih, hw, act, gid, sid, canon(cn), subj))
log(f'Groups: recreate={len(todo_g)} present={len(gid_map)}'
    f' missing-cs={len(missing_g)}')
for m in missing_g:
    log('  MISSING CS:', m)

todo_m, miss_students = [], []
for gid, sid_pk in ghost_mem:
    g = next((x for x in ghost_groups if x[0] == gid), None)
    if g is None:
        continue
    _, sid_school, cn, subj, label = g[1], g[2], g[3], g[4], g[0]
    cs = cur_by_key.get((g[1], canon(g[2]), g[3]))
    if cs is None:
        continue
    # re-key the student PK: '__<old class>__' -> '__<canon>__'
    parts = sid_pk.split('__')
    if len(parts) >= 3:
        parts[1] = canon(parts[1])
        new_pk = '__'.join(parts)
    else:
        new_pk = sid_pk
    if new_pk not in cur_students:
        new_pk = fuzzy_student(g[1], canon(g[2]), new_pk) or new_pk
        if new_pk not in cur_students:
            miss_students.append((new_pk, g[2], label))
            continue
    if f'{cs[0]}|{new_pk}' in cur_mem:
        continue  # already there
    todo_m.append((cs[0], gid, new_pk, g[2], g[4]))
log(f'Memberships: restore={len(todo_m)} missing-student={len(miss_students)}')
for m in miss_students[:20]:
    log('  NO STUDENT:', m)

if not APPLY:
    log('\nDRY RUN — pass --apply to write.')
    sys.exit(0)

# === apply ==============================================================
ts = datetime.datetime.now().strftime('%Y%m%d-%H%M')
src = sqlite3.connect(f'file:{CUR}?mode=ro', uri=True)
dst = sqlite3.connect(f'{CUR}.bak-teachers-{ts}')
src.backup(dst)
dst.close()
src.close()
log(f'backup: {CUR}.bak-teachers-{ts}')

wcon = sqlite3.connect(CUR)
wcon.execute('PRAGMA busy_timeout=30000')


def work():
    n_cs = n_g = n_m = 0
    for rid, tid, aid, hrs, dfl, act, *_ in todo_cs:
        wcon.execute(
            'UPDATE portal_classsubject SET teacher_id=?,'
            ' allocated_teacher_id=?, hours_per_week=?, is_default=?,'
            ' is_active=? WHERE id=?', (tid, aid, hrs, dfl, act, rid))
        n_cs += 1
    for cs_id, label, tid, ih, hw, act, ogid, *_ in todo_g:
        cur = wcon.execute(
            'INSERT INTO portal_teachinggroup'
            ' (class_subject_id, label, teacher_id, is_home,'
            '  hours_per_week, is_active) VALUES (?,?,?,?,?,?)',
            (cs_id, label, tid, ih, hw, act))
        gid_map[ogid] = cur.lastrowid
        n_g += 1
    for cs_id, ogid, new_pk, _cn, _lbl in todo_m:
        wcon.execute(
            'INSERT INTO portal_subjectgroupmembership'
            ' (class_subject_id, group_id, student_id) VALUES (?,?,?)',
            (cs_id, gid_map[ogid], new_pk))
        n_m += 1
    return n_cs, n_g, n_m


for attempt in range(8):
    try:
        with wcon:
            n = work()
        break
    except sqlite3.OperationalError as exc:
        if 'locked' in str(exc).lower() and attempt < 7:
            time.sleep(2 * (attempt + 1))
            continue
        raise
log(f'UPDATED cs={n[0]} groups={n[1]} memberships={n[2]}')

# verify
vcon = sqlite3.connect(f'file:{CUR}?mode=ro', uri=True)
left = 0
for sid, ccn, subj, tid, aid, hrs, dfl, act in assigns:
    r = vcon.execute(
        'SELECT teacher_id, allocated_teacher_id FROM portal_classsubject'
        ' WHERE school_id=? AND class_name=? AND subject=?',
        (sid, ccn, subj)).fetchone()
    if r is None or not (r[0] or r[1]):
        left += 1
        log('  STILL EMPTY:', sid, ccn, subj)
g_left = sum(1 for g in ghost_groups
             if (g[1], canon(g[2]), g[3], g[4]) not in
             {(s, c, su, l) for (s, c, su, l) in vcon.execute(
                 'SELECT cs.school_id, cs.class_name, cs.subject, tg.label'
                 ' FROM portal_teachinggroup tg JOIN portal_classsubject cs'
                 ' ON cs.id=tg.class_subject_id')})
m_cnt = vcon.execute(
    'SELECT COUNT(*) FROM portal_subjectgroupmembership').fetchone()[0]
vcon.close()
log(f'verify: unassigned left={left}, groups missing={g_left},'
    f' memberships total={m_cnt}')
