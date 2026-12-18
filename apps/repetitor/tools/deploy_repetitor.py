# -*- coding: utf-8 -*-
"""Бор кардани apps/repetitor ба сервер + nginx /apps/ + корти study.

Меъморӣ: файлҳо мустақиман аз диск nginx медиҳад — gunicorn/DB лозим нест.
    python deploy_repetitor.py
"""
import os
import posixpath
import sys
import time

import paramiko

HOST = "169.58.154.191"
USER = "root"
KEY = os.path.expanduser(r"~\.ssh\deploy_key")
PROJECT = "/var/www/maorif_zafarobod"
ROOT = os.path.dirname(os.path.abspath(__file__))      # tools/
APP_DIR = os.path.dirname(ROOT)                        # apps/repetitor/
REPO = os.path.dirname(os.path.dirname(APP_DIR))       # repo root

SKIP_DIRS = {"_raw", "__pycache__"}
UPLOAD_TREE = [
    (APP_DIR, f"{PROJECT}/apps/repetitor"),
]
UPLOAD_FILES = [
    (os.path.join(REPO, "deploy", "nginx-maorif_zafarobod.conf"),
     "/etc/nginx/sites-available/maorif_zafarobod"),
    (os.path.join(REPO, "portal", "templates", "portal", "study_index.html"),
     f"{PROJECT}/portal/templates/portal/study_index.html"),
    (os.path.join(REPO, "portal", "templates", "portal", "textbooks.html"),
     f"{PROJECT}/portal/templates/portal/textbooks.html"),
    (os.path.join(REPO, "portal", "templates", "portal", "base.html"),
     f"{PROJECT}/portal/templates/portal/base.html"),
]


def run(client, cmd, timeout=120):
    print(f"$ {cmd}", flush=True)
    _, out, err = client.exec_command(cmd, timeout=timeout)
    code = out.channel.recv_exit_status()
    o, e = out.read().decode(errors="replace"), err.read().decode(errors="replace")
    if o.strip():
        print(o, end="", flush=True)
    if e.strip():
        print(f"STDERR: {e}", end="", flush=True)
    return code, o, e


def sftp_mkdirs(sftp, path):
    parts = []
    while True:
        head, tail = posixpath.split(path)
        if not tail:
            break
        parts.append(tail)
        path = head
    for p in reversed(parts):
        path = posixpath.join(path, p)
        try:
            sftp.stat(path)
        except IOError:
            sftp.mkdir(path)


def upload_tree(sftp, local, remote):
    n = 0
    for base, dirs, files in os.walk(local):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        rel = os.path.relpath(base, local).replace(os.sep, "/")
        rdir = remote if rel == "." else f"{remote}/{rel}"
        sftp_mkdirs(sftp, rdir)
        for f in files:
            lp = os.path.join(base, f)
            sftp.put(lp, f"{rdir}/{f}")
            n += 1
            if n % 100 == 0:
                print(f"   ... {n} файл")
    print(f"   {n} файл -> {remote}")
    return n


def main():
    if not os.path.exists(KEY):
        print(f"Калид нест: {KEY}")
        return 1
    client = paramiko.SSHClient()
    client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    print(f"Пайваст ба {HOST} ...", flush=True)
    client.connect(HOST, username=USER,
                   key_filename=KEY, timeout=20)
    sftp = client.open_sftp()

    print("\n--- apps/repetitor бор мешавад ---", flush=True)
    total = 0
    for local, remote in UPLOAD_TREE:
        total += upload_tree(sftp, local, remote)

    print("\n--- nginx conf + шаблонҳо ---", flush=True)
    for local, remote in UPLOAD_FILES:
        sftp.put(local, remote)
        print(f"   {os.path.basename(local)} -> {remote}")
    sftp.close()

    print("\n--- nginx тест ва reload ---", flush=True)
    code, _, _ = run(client, "nginx -t")
    if code != 0:
        print("nginx -t ХАТО — reload намешавад! Кофиги кӯҳна кор дорад.")
        client.close()
        return 1
    run(client, "systemctl reload nginx")

    print("\n--- gunicorn HUP (шаблонҳои нав) ---", flush=True)
    run(client, "cd {} && venv/bin/python manage.py check".format(PROJECT))
    run(client, "kill -HUP $(systemctl show -p MainPID --value gunicorn)")
    time.sleep(2)

    print("\n--- Санҷиш ---", flush=True)
    run(client, "curl -sk -o /dev/null -w '%{http_code} %{size_download}B "
                "https://127.0.0.1/apps/repetitor/' -H 'Host: maorif-zafarobod.tj'")
    run(client, "curl -sk -o /dev/null -w '%{http_code} "
                "https://127.0.0.1/apps/repetitor/data/catalog.json' "
                "-H 'Host: maorif-zafarobod.tj'")
    run(client, "curl -sk -o /dev/null -w '%{http_code} "
                "https://127.0.0.1/apps/games/' -H 'Host: maorif-zafarobod.tj'")
    client.close()
    print("\nТайёр: https://maorif-zafarobod.tj/apps/repetitor/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
