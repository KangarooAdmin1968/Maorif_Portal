# -*- coding: utf-8 -*-
"""End-to-end check: every teacher assigned to a Cyrillic-Е class resolves
to an ACTIVE user account whose journal query would return the classes."""
import os, sys, paramiko

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
HOST, USER = '169.58.154.191', 'root'
PROJECT = '/var/www/maorif_zafarobod'
KEY = os.path.expanduser(r'~\.ssh\deploy_key')

REMOTE = r'''
import sqlite3, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
con = sqlite3.connect('file:/var/www/maorif_zafarobod/db.sqlite3?mode=ro', uri=True)

# every -Е ClassSubject -> the user the teacher page resolves to
q = """SELECT cs.school_id, cs.class_name, cs.subject,
       COALESCE(tp.user_id, cs.teacher_id) uid
       FROM portal_classsubject cs
       LEFT JOIN portal_teacherprofile tp ON tp.id = cs.allocated_teacher_id
       WHERE cs.class_name GLOB '*-Е'
         AND (cs.teacher_id IS NOT NULL OR cs.allocated_teacher_id IS NOT NULL)"""
rows = con.execute(q).fetchall()

by_user = {}
for sid, cn, subj, uid in rows:
    if uid is None:
        continue
    by_user.setdefault((sid, uid), []).append((cn, subj))

users = {r[0]: r for r in con.execute(
    'SELECT id, username, is_active, first_name, last_name FROM auth_user')}
profiles = {r[1]: r[0] for r in con.execute(
    'SELECT id, user_id FROM portal_teacherprofile')}

problems, ok = [], 0
for (sid, uid), lst in sorted(by_user.items()):
    u = users.get(uid)
    if u is None:
        problems.append(f'school {sid}: user #{uid} MISSING ({len(lst)} cs)')
    elif not u[2]:
        problems.append(f'school {sid}: {u[1]} is_active=0 ({len(lst)} cs)')
    else:
        ok += 1
print(f'teachers resolving to active users: {ok}')
print(f'problems: {len(problems)}')
for p in problems:
    print(' ', p)

print('--- sample: teachers of 6-Е / 7-Е school 10 ---')
for (sid, uid), lst in sorted(by_user.items()):
    if sid == 10:
        u = users[uid]
        cls = sorted({c for c, _ in lst})
        print(f'  {u[1]:24s} active={u[2]} classes={",".join(cls)} ({len(lst)} subjects)')
'''
c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, username=USER, key_filename=KEY, timeout=20)
print('connected')
sftp = c.open_sftp()
with sftp.open(f'{PROJECT}/_verify_login.py', 'w') as f:
    f.write(REMOTE)
sftp.close()
i, o, e = c.exec_command(
    f'cd {PROJECT} && {PROJECT}/venv/bin/python _verify_login.py', timeout=300)
o.channel.recv_exit_status()
print(o.read().decode('utf-8', 'replace'))
err = e.read().decode('utf-8', 'replace')
if err.strip():
    print('STDERR:', err)
c.close()
