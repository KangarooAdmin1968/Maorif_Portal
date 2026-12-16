# -*- coding: utf-8 -*-
"""Хотфикс: танҳо файлҳои тағйирёфтаи fizika-ро бор мекунад + HUP."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

GAMES_LOCAL = r"D:\Loihalar\Maorif_Portal\apps\games\fizika"
GAMES_REMOTE = D.PROJECT + "/apps/games/fizika"

LABS = ["01-harakat-jism", "02-quvva-dinamika", "03-aftishi-ozod", "04-energiya-kor",
        "05-fishor-moe", "06-garmi", "07-zanjir-barq", "08-magnetizm", "09-optika",
        "10-mavj-sado", "11-asbobho", "12-formulaho", "13-fizika-zehni",
        "14-fizikaro-kashf-kun", "15-muhaqqiq-javon"]

FILES = ["labs/%s/index.html" % l for l in LABS] + [
    "labs/03-aftishi-ozod/lab.js",
    "labs/10-mavj-sado/lab.js",
]

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()
for rel in FILES:
    local = os.path.join(GAMES_LOCAL, rel.replace("/", os.sep))
    remote = GAMES_REMOTE + "/" + rel
    sftp.put(local, remote)
    print("up:", rel, flush=True)
sftp.close()

D.run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(1)
client.close()
print("Тайёр")
