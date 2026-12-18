# -*- coding: utf-8 -*-
"""Фақат қисми дуюми деплой: nginx conf + шаблонҳо + reload + HUP + санҷиш.
Барои вақте ки upload_tree аллакай анҷом шудааст."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from deploy_repetitor import (HOST, USER, KEY, PROJECT, UPLOAD_FILES,
                              run, sftp_mkdirs)
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(HOST, username=USER, key_filename=KEY, timeout=20)
sftp = client.open_sftp()

print("--- nginx conf + шаблонҳо ---", flush=True)
for local, remote in UPLOAD_FILES:
    sftp.put(local, remote)
    print(f"   {os.path.basename(local)} -> {remote}", flush=True)
sftp.close()

print("--- nginx тест ва reload ---", flush=True)
code, _, _ = run(client, "nginx -t")
if code != 0:
    print("nginx -t ХАТО")
    sys.exit(1)
run(client, "systemctl reload nginx")

print("--- gunicorn HUP ---", flush=True)
run(client, "cd {} && venv/bin/python manage.py check".format(PROJECT))
run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
time.sleep(2)

print("--- Санҷиш ---", flush=True)
run(client, "curl -sk -o /dev/null -w '%{http_code} %{size_download}B "
            "https://127.0.0.1/apps/repetitor/' -H 'Host: maorif-zafarobod.tj'")
run(client, "curl -sk -o /dev/null -w '%{http_code} "
            "https://127.0.0.1/apps/repetitor/data/catalog.json' "
            "-H 'Host: maorif-zafarobod.tj'")
run(client, "curl -sk -o /dev/null -w '%{http_code} "
            "https://127.0.0.1/apps/games/' -H 'Host: maorif-zafarobod.tj'")
client.close()
print("Тайёр")
