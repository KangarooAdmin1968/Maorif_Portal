# -*- coding: utf-8 -*-
"""Хотфикс: portal/views.py (ислоҳи ghost-membership дар class_groups) + check + HUP."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

LOCAL = r"D:\Loihalar\Maorif_Portal\portal\views.py"
REMOTE = D.PROJECT + "/portal/views.py"

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()
sftp.put(LOCAL, REMOTE)
sftp.close()
print("up: portal/views.py", flush=True)

D.run(client, "cd {p} && PYTHONPATH={p} venv/bin/python manage.py check".format(p=D.PROJECT))
D.run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(1)
client.close()
print("Тайёр")
