import json, os

BASE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(BASE, '..', 'data')
OUT = os.path.join(BASE, '_expl_batches')
os.makedirs(OUT, exist_ok=True)
BATCH = 150

sheets = []
for sid in sorted(os.listdir(DATA)):
    sd = os.path.join(DATA, sid)
    if not os.path.isdir(sd):
        continue
    qs, seen = [], set()
    for f in sorted(os.listdir(sd)):
        if not (f.startswith('v') and f.endswith('.json')):
            continue
        v = json.load(open(os.path.join(sd, f), encoding='utf-8'))
        for i, q in enumerate(v['questions']):
            key = (f, i)
            if q.get('ntc_num') is not None and q['ntc_num'] in seen:
                continue
            if q.get('ntc_num') is not None:
                seen.add(q['ntc_num'])
            if q['type'] == 'match':
                opts = [f"{a} -> {b}" for a, b in q['pairs']]
                ans = None
            elif q['type'] == 'open':
                opts, ans = [], q.get('answer')
            else:
                opts = q['options']
                a = q['answer']
                ans = 'ABCD'[a] if isinstance(a, int) else a
            qs.append({'qid': f'{f}:{i}', 'n': q.get('ntc_num'),
                       'q': q['q'], 'opts': opts, 'ans': ans,
                       'img': (os.path.join(sd, q['img']) if q.get('img') else None)})
    for i in range(0, len(qs), BATCH):
        batch = qs[i:i + BATCH]
        bn = f'{sid}_b{i // BATCH:02d}'
        json.dump({'sid': sid, 'questions': batch},
                  open(os.path.join(OUT, bn + '.json'), 'w', encoding='utf-8'),
                  ensure_ascii=False, indent=1)
        sheets.append((bn, len(batch), sum(1 for q in batch if q['img'])))

print(len(sheets), 'batches')
for s in sheets:
    print(' ', s)
