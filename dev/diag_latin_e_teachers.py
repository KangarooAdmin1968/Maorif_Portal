# -*- coding: utf-8 -*-
"""Diag v5: memberships + lessons tied to the 12 deleted TeachingGroups."""
import sys, sqlite3
sys.stdout = open(sys.stdout.fileno(), mode='w', encoding='utf-8',
                  errors='replace', buffering=1)

GIDS = (411, 412, 423, 424, 497, 498, 509, 510, 632, 633, 636, 637)

bcon = sqlite3.connect('file:db.sqlite3.bak-latin-e-20261226-0615?mode=ro',
                       uri=True)
mem = bcon.execute(
    "SELECT m.group_id, cs.school_id, cs.class_name, cs.subject,"
    " m.student_id FROM portal_subjectgroupmembership m"
    " JOIN portal_teachinggroup tg ON tg.id = m.group_id"
    " JOIN portal_classsubject cs ON cs.id = m.class_subject_id"
    f" WHERE m.group_id IN ({','.join(map(str, GIDS))})").fetchall()
les = bcon.execute(
    "SELECT l.id, l.group_id, cs.school_id, cs.class_name, cs.subject,"
    " l.date, l.lesson_number FROM portal_lesson l"
    " JOIN portal_classsubject cs ON cs.id = l.class_subject_id"
    f" WHERE l.group_id IN ({','.join(map(str, GIDS))})").fetchall()
bcon.close()
print(f'memberships on deleted groups: {len(mem)}')
for r in mem:
    print('  ', r)
print(f'lessons referencing deleted groups: {len(les)}')
for r in les[:30]:
    print('  ', r)
