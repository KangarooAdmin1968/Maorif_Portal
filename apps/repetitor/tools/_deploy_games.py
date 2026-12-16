# -*- coding: utf-8 -*-
"""Бор кардани apps/games ба сервер + base.html + HUP.
nginx аллакай /apps/-ро медиҳад — тағйири конфиг лозим нест."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

GAMES_LOCAL = r"D:\Loihalar\Maorif_Portal\apps\games"
GAMES_REMOTE = D.PROJECT + "/apps/games"

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()

print("--- apps/games бор мешавад ---", flush=True)
n = D.upload_tree(sftp, GAMES_LOCAL, GAMES_REMOTE)

print("--- base.html ---", flush=True)
sftp.put(os.path.join(D.REPO, "portal", "templates", "portal", "base.html"),
         f"{D.PROJECT}/portal/templates/portal/base.html")
sftp.close()

D.run(client, "cd {} && venv/bin/python manage.py check".format(D.PROJECT))
D.run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(1)
client.close()
print(f"Тайёр: {n} файл -> {GAMES_REMOTE}")
