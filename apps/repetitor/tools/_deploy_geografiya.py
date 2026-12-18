# -*- coding: utf-8 -*-
"""Бор кардани «Олами география» ба сервер.
Бор мекунад: apps/games/geografiya + apps/games/index.html + base.html.
nginx аллакай /apps/-ро мустақиман мепохшад — тағйири конфиг лозим нест.
    python _deploy_geografiya.py
"""
import os, sys, time
sys.stdout.reconfigure(errors="replace")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

GAMES_LOCAL = r"D:\Loihalar\Maorif_Portal\apps\games"
GAMES_REMOTE = D.PROJECT + "/apps/games"

if not os.path.exists(D.KEY):
    print(f"Калид нест: {D.KEY}")
    sys.exit(1)

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
print(f"Пайваст ба {D.HOST} ...", flush=True)
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()

print("\n--- apps/games (тамоми дарахт) бор мешавад ---", flush=True)
n = D.upload_tree(sftp, GAMES_LOCAL, GAMES_REMOTE)

print("\n--- base.html ---", flush=True)
sftp.put(os.path.join(D.REPO, "portal", "templates", "portal", "base.html"),
         f"{D.PROJECT}/portal/templates/portal/base.html")
print("   base.html -> " + D.PROJECT + "/portal/templates/portal/base.html")
sftp.close()

print("\n--- manage.py check + gunicorn HUP ---", flush=True)
code, _, _ = D.run(client, "cd {} && venv/bin/python manage.py check".format(D.PROJECT))
if code != 0:
    print("manage.py check ХАТО — HUP намешавад!")
    client.close()
    sys.exit(1)
D.run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(2)

print("\n--- Санҷиш (curl тавассути nginx) ---", flush=True)
for path in ["/apps/games/",
             "/apps/games/geografiya/",
             "/apps/games/geografiya/modules/01-globus-3d/",
             "/apps/games/geografiya/modules/02-xarita-jahon/",
             "/apps/games/geografiya/modules/09-testho/",
             "/apps/games/geografiya/data/countries.js",
             "/apps/games/geografiya/data/tjk-map.js",
             "/apps/games/geografiya/lib/world-countries-110m.js"]:
    D.run(client, "curl -sk -o /dev/null -w '%{http_code} " + path +
                  "\\n' 'https://127.0.0.1" + path +
                  "' -H 'Host: maorif-zafarobod.tj'")
client.close()
print("\nТайёр: https://maorif-zafarobod.tj/apps/games/geografiya/")
