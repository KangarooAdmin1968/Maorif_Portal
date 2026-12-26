# -*- coding: utf-8 -*-
"""Verify restored teachers are visible for the repaired classes."""
import os, sys, paramiko

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
HOST, USER = '169.58.154.191', 'root'
PROJECT = '/var/www/maorif_zafarobod'
KEY = os.path.expanduser(r'~\.ssh\deploy_key')

REMOTE = r'''
import sqlite3, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')
con = sqlite3.connect('file:/var/www/maorif_zafarobod/db.sqlite3?mode=ro', uri=True)

# Cyrillic-Е classes in the affected schools: assigned vs total subjects
q = """SELECT cs.school_id, cs.class_name, COUNT(*) total,
       SUM(CASE WHEN cs.teacher_id IS NOT NULL
                 OR cs.allocated_teacher_id IS NOT NULL THEN 1 ELSE 0 END) assigned
       FROM portal_classsubject cs
       WHERE cs.class_name GLOB '*-Е'
       GROUP BY cs.school_id, cs.class_name
       HAVING total > 0
       ORDER BY cs.school_id, cs.class_name"""
print('school  class   total  assigned')
for r in con.execute(q):
    print('%-6s  %-6s  %5d  %8d' % r)

# teacher names sample for 6-Е of school with most assignments
q2 = """SELECT cs.school_id, cs.subject, t.name
        FROM portal_classsubject cs
        LEFT JOIN portal_teacher t ON t.id = COALESCE(cs.teacher_id, cs.allocated_teacher_id)
        WHERE cs.class_name='6-Е' ORDER BY cs.school_id, cs.subject LIMIT 60"""
print('--- 6-Е subjects ---')
for r in con.execute(q2):
    print(r)

q3 = """SELECT cs.school_id, cs.class_name, tg.label, t.name,
        (SELECT COUNT(*) FROM portal_subjectgroupmembership m WHERE m.group_id=tg.id) members
        FROM portal_teachinggroup tg
        JOIN portal_classsubject cs ON cs.id=tg.class_subject_id
        LEFT JOIN portal_teacher t ON t.id=tg.teacher_id
        WHERE cs.class_name GLOB '*-Е'
        ORDER BY cs.school_id, cs.class_name"""
print('--- groups on Е classes ---')
for r in con.execute(q3):
    print(r)
'''

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, username=USER, key_filename=KEY, timeout=20)
print('connected')

sftp = c.open_sftp()
with sftp.open(f'{PROJECT}/_verify_restore.py', 'w') as f:
    f.write(REMOTE)
sftp.close()

i, o, e = c.exec_command(
    f'cd {PROJECT} && {PROJECT}/venv/bin/python _verify_restore.py',
    timeout=300)
o.channel.recv_exit_status()
print(o.read().decode('utf-8', 'replace'))
err = e.read().decode('utf-8', 'replace')
if err.strip():
    print('STDERR:', err)
c.close()
