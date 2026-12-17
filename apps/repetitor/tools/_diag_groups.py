# -*- coding: utf-8 -*-
"""Диагностикаи read-only: гурӯҳҳои 7-В ТЕХНОЛОГИЯ дар мактаби №2."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deploy_repetitor as D
import paramiko

PY = r'''
import django, os, sys
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "maorif_portal.settings")
django.setup()
from portal.models import ClassSubject, TeachingGroup, SubjectGroupMembership, Student
from portal.exemptions import home_student_ids
css = ClassSubject.objects.filter(
    subject__icontains="ТЕХНОЛ", class_name="7-В",
    school__name__icontains="№2")
print("CS found:", css.count(), flush=True)
for cs in css:
    gs = list(cs.groups.all())
    st = list(Student.objects.filter(school=cs.school, class_name=cs.class_name).values_list("id","full_name","gender"))
    home = home_student_ids([s[0] for s in st])
    members = set(SubjectGroupMembership.objects.filter(class_subject=cs, group__is_home=False).values_list("student_id", flat=True))
    unassigned = [s for s in st if s[0] not in members and s[0] not in home]
    print("CS", cs.id, cs.school.name, cs.class_name, cs.subject, flush=True)
    print("groups:", [(g.id, g.label, g.is_home, g.is_active, g.teacher_id) for g in gs], flush=True)
    print("students:", len(st), "home:", len(home), "members:", len(members), "unassigned:", len(unassigned), flush=True)
    for s in unassigned:
        print("  unassigned:", s, flush=True)
    bad = [g for g in gs if not g.is_home and g.label not in ("Гурӯҳи 1","Гурӯҳи 2")]
    print("noncanonical non-home groups:", [(g.label, g.is_active) for g in bad], flush=True)
'''

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect(D.HOST, username=D.USER, key_filename=D.KEY, timeout=20)

sftp = client.open_sftp()
with sftp.file("/tmp/diag_groups.py", "w") as f:
    f.write(PY)
sftp.close()

cmd = "cd {p} && PYTHONPATH={p} timeout 60 venv/bin/python -u /tmp/diag_groups.py".format(p=D.PROJECT)
D.run(client, cmd)
client.close()
