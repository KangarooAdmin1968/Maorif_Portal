# -*- coding: utf-8 -*-
"""Деплойи «Олами химия»: olami-ximiya -> /apps/games/ximiya/ + индекси бозиҳо."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

LOCAL = r"D:\Loihalar\Maorif_Portal\apps\games\ximiya"
REMOTE = D.PROJECT + "/apps/games/ximiya"
SKIP_EXT = {".py", ".pyc", ".md"}
SKIP_FILES = {"_check.py", "fix_index.py"}

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()

# ҷамъ кардани файлҳо
files = []
for root, dirs, names in os.walk(LOCAL):
    for nm in names:
        if nm in SKIP_FILES or os.path.splitext(nm)[1].lower() in SKIP_EXT:
            continue
        full = os.path.join(root, nm)
        rel = os.path.relpath(full, LOCAL).replace(os.sep, "/")
        files.append((full, rel))
print("Файлҳо:", len(files), flush=True)

# mkdir -p барои ҳар директорияи дурдаст
dirs = set()
for _, rel in files:
    d = os.path.dirname(rel)
    while d:
        dirs.add(d); d = os.path.dirname(d)
for d in sorted(dirs):
    D.run(client, "mkdir -p %s/%s" % (REMOTE, d))

n = 0
for full, rel in files:
    sftp.put(full, REMOTE + "/" + rel)
    n += 1
    if n % 20 == 0 or n == len(files):
        print("up %d/%d: %s" % (n, len(files), rel), flush=True)

# индекси бозиҳо (корти нав)
sftp.put(r"D:\Loihalar\Maorif_Portal\apps\games\index.html",
         D.PROJECT + "/apps/games/index.html")
print("up: games/index.html", flush=True)

sftp.close()
client.close()
print("Тайёр — https://maorif-zafarobod.tj/apps/games/ximiya/")
