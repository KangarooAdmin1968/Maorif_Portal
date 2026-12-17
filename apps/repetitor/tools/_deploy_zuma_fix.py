# -*- coding: utf-8 -*-
"""Хотфикс: Зума-Зарб (sticky table-bar + марафон) — 3 файл + HUP."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

BASE_LOCAL = r"D:\Loihalar\Maorif_Portal\apps\games\matematika\games\01-zuma-zarb"
BASE_REMOTE = D.PROJECT + "/apps/games/matematika/games/01-zuma-zarb"
FILES = ["index.html", "style.css", "game.js"]

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()
for rel in FILES:
    sftp.put(os.path.join(BASE_LOCAL, rel), BASE_REMOTE + "/" + rel)
    print("up:", rel, flush=True)
sftp.close()

D.run(client, "cd {p} && PYTHONPATH={p} venv/bin/python manage.py check".format(p=D.PROJECT))
D.run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(1)
client.close()
print("Тайёр")
