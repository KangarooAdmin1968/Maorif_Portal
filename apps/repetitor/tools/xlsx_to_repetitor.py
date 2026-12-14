# -*- coding: utf-8 -*-
"""
Конвертери Excel (savollar.xlsx) -> JSON-вариантҳо барои apps/repetitor.

Формати Excel (монанди OsarTest):
    Savol | Rasm | Type | A | B | C | D | Javob
    Type: test  -> вариантҳо A..D, Javob = матни ҷавоби дуруст
          match -> A..D ҳуҷайраҳои "термин=таъриф", Javob = дистрактор
          open  -> Javob = матни ҷавоб

Истифода:
    python apps/repetitor/tools/xlsx_to_repetitor.py
        --xlsx D:/Loihalar/MyTestApp/savollar.xlsx
        --subject zaboni-modari --title "Забони модарӣ"
        --out apps/repetitor/data --chunk 50 --free 3
        --images D:/Loihalar/MyTestApp/rasmlar
"""
import argparse
import json
import os
import shutil
import sys

import pandas as pd


def norm(v):
    s = str(v).strip()
    return "" if s.lower() == "nan" else s


def build_question(row, warns):
    qtype = norm(row.get("Type")).lower() or "test"
    text = norm(row.get("Savol"))
    if not text:
        return None
    img = norm(row.get("Rasm")) or None

    if qtype == "test":
        options = [norm(row.get(c)) for c in ("A", "B", "C", "D")]
        options = [o for o in options if o]
        javob = norm(row.get("Javob"))
        answer = next((i for i, o in enumerate(options)
                       if o.casefold() == javob.casefold()), -1)
        if answer < 0 or len(options) < 2:
            warns.append(f"test: ҷавоб дар вариантҳо нест -> {text[:60]!r}")
            return None
        q = {"type": "choice", "q": text, "options": options, "answer": answer}
    elif qtype == "match":
        pairs = []
        for c in ("A", "B", "C", "D"):
            cell = norm(row.get(c))
            if "=" in cell:
                k, v = cell.split("=", 1)
                pairs.append([k.strip(), v.strip()])
        if len(pairs) < 2:
            warns.append(f"match: ҷуфтҳои кӯҳна <2 -> {text[:60]!r}")
            return None
        q = {"type": "match", "q": text, "pairs": pairs}
        distractor = norm(row.get("Javob"))
        if distractor:
            q["distractor"] = distractor
    elif qtype == "open":
        javob = norm(row.get("Javob"))
        if not javob:
            warns.append(f"open: ҷавоб холӣ -> {text[:60]!r}")
            return None
        q = {"type": "open", "q": text, "answer": javob}
    else:
        warns.append(f"навъи ношинос {qtype!r} -> {text[:60]!r}")
        return None

    if img:
        q["img"] = img
    return q


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--xlsx", required=True)
    ap.add_argument("--subject", required=True, help="id-и фан, м-с: zaboni-modari")
    ap.add_argument("--title", required=True, help="номи фан барои нишон додан")
    ap.add_argument("--out", required=True, help="папкаи data/ (apps/repetitor/data)")
    ap.add_argument("--chunk", type=int, default=50)
    ap.add_argument("--free", type=int, default=3, help="чанд варианти аввал ройгон")
    ap.add_argument("--year", type=int, default=2026)
    ap.add_argument("--sheet", type=int, default=0)
    ap.add_argument("--images", default=None, help="папкаи расмҳо (ихтиёрӣ)")
    args = ap.parse_args()

    df = pd.read_excel(args.xlsx, sheet_name=args.sheet)
    df.columns = [str(c).strip() for c in df.columns]

    warns = []
    questions = [q for q in (build_question(r, warns)
                             for _, r in df.iterrows()) if q]

    subj_dir = os.path.join(args.out, args.subject)
    os.makedirs(subj_dir, exist_ok=True)

    used_images = {q["img"] for q in questions if q.get("img")}
    if args.images and used_images:
        img_out = os.path.join(subj_dir, "img")
        os.makedirs(img_out, exist_ok=True)
        for name in used_images:
            src = os.path.join(args.images, name)
            if os.path.exists(src):
                shutil.copy2(src, img_out)
            else:
                warns.append(f"расм ёфт нашуд: {name}")

    variants = []
    for i in range(0, len(questions), args.chunk):
        n = i // args.chunk + 1
        chunk = questions[i:i + args.chunk]
        fname = f"v{n:02d}.json"
        payload = {"subject": args.subject, "year": args.year,
                   "variant": n, "questions": chunk}
        with open(os.path.join(subj_dir, fname), "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, separators=(",", ":"))
        variants.append({"file": fname, "title": f"Варианти {n}",
                         "count": len(chunk), "free": n <= args.free})

    manifest = {"subject": args.subject, "title": args.title,
                "year": args.year, "total": len(questions),
                "variants": variants}
    with open(os.path.join(subj_dir, "manifest.json"), "w",
              encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    cat_path = os.path.join(args.out, "catalog.json")
    catalog = {"subjects": []}
    if os.path.exists(cat_path):
        with open(cat_path, encoding="utf-8") as f:
            catalog = json.load(f)
    catalog["subjects"] = [s for s in catalog.get("subjects", [])
                           if s.get("id") != args.subject]
    catalog["subjects"].append({"id": args.subject, "title": args.title,
                                "dir": f"{args.subject}/",
                                "total": len(questions)})
    with open(cat_path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)

    print(f"OK: {len(questions)} савол -> {len(variants)} вариант "
          f"({args.free}-таи аввал ройгон), subject={args.subject}")
    if warns:
        print(f"ОГОҲӢ ({len(warns)}):")
        for w in warns[:30]:
            print("  -", w)
        if len(warns) > 30:
            print(f"  ... ва {len(warns) - 30} адад дигар")


if __name__ == "__main__":
    sys.exit(main())
