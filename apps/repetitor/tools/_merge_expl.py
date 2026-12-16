import json, os, re

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, '..', 'data')
BDIR = os.path.join(BASE, '_expl_batches')
ODIR = os.path.join(BASE, '_expl_out')

LETTER_FIX = {'A': 'А', 'B': 'В', 'C': 'С', 'D': 'D',
              'Б': 'В', 'Г': 'D', 'Д': 'D', 'Э': 'D'}


def norm(text):
    def fix(m):
        return 'Ҷавоб: ' + LETTER_FIX.get(m.group(1), m.group(1)) + ')'
    return re.sub(r'Ҷавоб:\s*([A-DБГДЭ])\s*\)', fix, text)


merged = missing = 0
for of in sorted(os.listdir(ODIR)):
    if not of.endswith('.json'):
        continue
    expl = json.load(open(os.path.join(ODIR, of), encoding='utf-8'))
    bn = of[:-5]
    batch = json.load(open(os.path.join(BDIR, bn + '.json'), encoding='utf-8'))
    sid = batch['sid']
    per_file = {}
    for q in batch['questions']:
        vf, idx = q['qid'].split(':')
        t = expl.get(q['qid'])
        if t:
            per_file.setdefault(vf, {})[int(idx)] = norm(t)
            merged += 1
        else:
            missing += 1
    for vf, m in per_file.items():
        p = os.path.join(DATA, sid, vf)
        v = json.load(open(p, encoding='utf-8'))
        for idx, t in m.items():
            v['questions'][idx]['explain'] = t
        json.dump(v, open(p, 'w', encoding='utf-8'), ensure_ascii=False)

print(f'merged={merged} missing={missing}')
