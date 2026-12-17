# -*- coding: utf-8 -*-
"""Диагностика: кадом member-id дар гурӯҳҳо аз рӯйхати синф берун аст."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

PY = r'''
import django, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "maorif_portal.settings")
django.setup()
from portal.models import ClassSubject, SubjectGroupMembership, Student
cs = ClassSubject.objects.get(id=10121)
st_ids = set(Student.objects.filter(school=cs.school, class_name=cs.class_name).values_list("id", flat=True))
mems = list(SubjectGroupMembership.objects.filter(class_subject=cs, group__is_home=False).values_list("group__label","student_id"))
ghosts = [m for m in mems if m[1] not in st_ids]
print("total memberships:", len(mems), "ghost:", ghosts, flush=True)
for lbl, sid in ghosts:
    try:
        s = Student.objects.get(pk=sid)
        print("ghost student:", s.full_name, "| class:", s.class_name, "| school:", s.school.name, "| archived:", getattr(s, "is_archived", "?"), flush=True)
    except Exception as e:
        print("ghost pk not found at all:", sid, e, flush=True)
'''

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)
sftp = client.open_sftp()
with sftp.file("/tmp/diag_groups2.py", "w") as f:
    f.write(PY)
sftp.close()
D.run(client, "cd {p} && PYTHONPATH={p} timeout 60 venv/bin/python -u /tmp/diag_groups2.py".format(p=D.PROJECT))
client.close()
