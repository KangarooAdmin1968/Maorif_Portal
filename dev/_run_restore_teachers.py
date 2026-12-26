# -*- coding: utf-8 -*-
"""Upload + run dev/restore_latin_e_teachers.py on the server."""
import os, sys, paramiko

sys.stdout.reconfigure(encoding='utf-8', errors='replace')
HOST, USER = '169.58.154.191', 'root'
PROJECT = '/var/www/maorif_zafarobod'
PY = f'{PROJECT}/venv/bin/python'
KEY = os.path.expanduser(r'~\.ssh\deploy_key')
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = ' '.join(sys.argv[1:])

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, username=USER, key_filename=KEY, timeout=20)
print('connected')

sftp = c.open_sftp()
sftp.put(os.path.join(BASE, 'dev', 'restore_latin_e_teachers.py'),
         f'{PROJECT}/restore_latin_e_teachers.py')
sftp.close()

i, o, e = c.exec_command(
    f'cd {PROJECT} && {PY} restore_latin_e_teachers.py {args}',
    timeout=600)
o.channel.recv_exit_status()
print(o.read().decode('utf-8', 'replace'))
err = e.read().decode('utf-8', 'replace')
if err.strip():
    print('STDERR:', err)
c.close()
