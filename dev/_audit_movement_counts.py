# -*- coding: utf-8 -*-
"""Read-only: quantify mid-quarter enrollees on prod for the norm audit."""
import os, sys, paramiko

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
KEY = os.path.expanduser(r'~\.ssh\deploy_key')

REMOTE = '''
import sqlite3, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
con = sqlite3.connect("file:/var/www/maorif_zafarobod/db.sqlite3?mode=ro", uri=True)
print("active students:", con.execute(
    "SELECT COUNT(*) FROM portal_student WHERE is_archived=0").fetchone()[0])
print("students w/ any movement:", con.execute(
    "SELECT COUNT(DISTINCT student_id) FROM portal_studentmovement"
    " WHERE student_id IS NOT NULL").fetchone()[0])
print("--- arrivals inside Q2 (2026-11-09..2026-12-31) per school ---")
for r in con.execute(
        "SELECT school_id, COUNT(DISTINCT student_id) FROM portal_studentmovement"
        " WHERE movement_type='arrival' AND date>='2026-11-09' AND date<='2026-12-31'"
        " AND student_id IS NOT NULL GROUP BY school_id ORDER BY school_id"):
    print(r)
print("--- arrivals inside Q1 (2026-09-01..2026-10-31) per school ---")
for r in con.execute(
        "SELECT school_id, COUNT(DISTINCT student_id) FROM portal_studentmovement"
        " WHERE movement_type='arrival' AND date>='2026-09-01' AND date<='2026-10-31'"
        " AND student_id IS NOT NULL GROUP BY school_id ORDER BY school_id"):
    print(r)
print("--- is_manual split ---")
for r in con.execute("SELECT is_manual, COUNT(*) FROM portal_studentmovement GROUP BY is_manual"):
    print(r)
print("--- earliest movement date ---")
print(con.execute("SELECT MIN(date), MAX(date) FROM portal_studentmovement").fetchone())
'''

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect('169.58.154.191', username='root', key_filename=KEY, timeout=20)
sftp = c.open_sftp()
with sftp.open('/var/www/maorif_zafarobod/_mv_q.py', 'w') as f:
    f.write(REMOTE)
sftp.close()
i, o, e = c.exec_command(
    'cd /var/www/maorif_zafarobod && venv/bin/python _mv_q.py', timeout=120)
o.channel.recv_exit_status()
print(o.read().decode('utf-8', 'replace'))
err = e.read().decode('utf-8', 'replace')
if err.strip():
    print('STDERR:', err)
c.close()
