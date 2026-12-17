# -*- coding: utf-8 -*-
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko
c = paramiko.SSHClient(); c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
for p in ["", "index.html", "core/elements.js", "core/catalog.js",
          "labs/shared/lab-shell.js", "labs/05-virtual-lab/",
          "labs/09-titr/", "labs/13-organiki/", "labs/16-javon-ximik/"]:
    D.run(c, 'curl -s -o /dev/null -w "%{{http_code}} {p}\n" https://127.0.0.1/apps/games/ximiya/{p} -k -H "Host: maorif-zafarobod.tj"'.format(p=p))
D.run(c, 'curl -s https://127.0.0.1/apps/games/ -k -H "Host: maorif-zafarobod.tj" | grep -o "ximiya/" | head -2')
c.close()
