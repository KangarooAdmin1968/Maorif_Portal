# -*- coding: utf-8 -*-
"""Read-only: movement data-quality check for the proportional-norm audit."""
import os, sys, paramiko

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
KEY = os.path.expanduser(r'~\.ssh\deploy_key')

REMOTE = '''
import sqlite3, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
con = sqlite3.connect("file:/var/www/maorif_zafarobod/db.sqlite3?mode=ro", uri=True)
con.row_factory = sqlite3.Row

rows = con.execute(
    "SELECT student_id, date, movement_type FROM portal_studentmovement"
    " WHERE student_id IS NOT NULL ORDER BY student_id, date, id").fetchall()
ev = {}
for r in rows:
    ev.setdefault(r["student_id"], []).append(r)

dep_no_arr, dup_arr, gaps = 0, 0, 0
future = con.execute(
    "SELECT COUNT(*) FROM portal_studentmovement WHERE date > '2026-12-26'"
).fetchone()[0]
for sid, evs in ev.items():
    open_ = False
    seen_arr = 0
    for m in evs:
        if m["movement_type"] == "arrival":
            if open_:
                dup_arr += 1
            open_ = True
            seen_arr += 1
        else:
            if not open_:
                dep_no_arr += 1
            open_ = False
    if seen_arr > 1:
        gaps += 1
print("students w/ movements:", len(ev))
print("departure w/o prior arrival:", dep_no_arr)
print("consecutive arrivals (dup):", dup_arr)
print("students w/ >1 arrival (left+returned):", gaps)
print("future-dated rows:", future)

# Active students w/ movements whose LAST event is departure but not archived
bad = con.execute("""
    SELECT COUNT(*) FROM portal_student s
    JOIN portal_studentmovement m ON m.student_id = s.id
    WHERE s.is_archived = 0
      AND m.id = (SELECT m2.id FROM portal_studentmovement m2
                  WHERE m2.student_id = s.id ORDER BY m2.date DESC, m2.id DESC LIMIT 1)
      AND m.movement_type = 'departure'
""").fetchone()[0]
print("active students whose last event is DEPARTURE:", bad)

# Archived students whose last event is arrival (inconsistent)
bad2 = con.execute("""
    SELECT COUNT(*) FROM portal_student s
    JOIN portal_studentmovement m ON m.student_id = s.id
    WHERE s.is_archived = 1
      AND m.id = (SELECT m2.id FROM portal_studentmovement m2
                  WHERE m2.student_id = s.id ORDER BY m2.date DESC, m2.id DESC LIMIT 1)
      AND m.movement_type = 'arrival'
""").fetchone()[0]
print("archived students whose last event is ARRIVAL:", bad2)

# Movements w/o student link (manual rows for removed students)
print("orphan manual rows:", con.execute(
    "SELECT COUNT(*) FROM portal_studentmovement WHERE student_id IS NULL"
).fetchone()[0])

# Active students with NO movements joined via import during Q2? Can't
# date them, but count first-grade dates before Q2 vs inside it:
print("--- active students w/ no movement, first quarter-2 grade date dist ---")
for r in con.execute("""
    SELECT MIN(g.date) first_grade, COUNT(*) FROM portal_grade g
    JOIN portal_student s ON s.id = g.student_id
    WHERE s.is_archived = 0 AND g.date >= '2026-11-09'
      AND NOT EXISTS (SELECT 1 FROM portal_studentmovement m WHERE m.student_id = s.id)
    GROUP BY MIN(g.date) ORDER BY 1 LIMIT 15
"""):
    print(dict(r))
'''

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root', key_filename=KEY, timeout=20)
sftp = c.open_sftp()
with sftp.open('/var/www/maorif_zafarobod/_mv_q2.py', 'w') as f:
    f.write(REMOTE)
sftp.close()
i, o, e = c.exec_command(
    'cd /var/www/maorif_zafarobod && venv/bin/python _mv_q2.py', timeout=300)
o.channel.recv_exit_status()
print(o.read().decode('utf-8', 'replace'))
err = e.read().decode('utf-8', 'replace')
if err.strip():
    print('STDERR:', err)
c.close()
