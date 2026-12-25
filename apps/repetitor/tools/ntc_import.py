# -*- coding: utf-8 -*-
"""
NTC (ntc.tj) -> apps/repetitor/data импортер.

PDF-и саволҳо + PDF-и калидҳоро мегирад, парс мекунад ва ба
manifest.json + vNN.json табдил медиҳад (ҳамон формати xlsx_to_repetitor).

Истифода:
    python ntc_import.py --out ../data --raw ./_raw [--chunk 50] [--free 3]
    python ntc_import.py --only zaboni-tojiki,matematika
"""
import argparse
import io
import json
import os
import re
import sys
import urllib.request

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

BASE = "https://www.ntc.tj/images/Downloads/"

# фан -> (pdf, key_pdf | None, навъи кушода pdf | None)
SUBJECTS = {
    "zaboni-tojiki": ("Забони тоҷикӣ", "A1-ALL_Tj.pdf", "keys_2026/A1-ALL_Tj_key.pdf", "namuna_kushoda_z_tj.pdf"),
    "matematika":    ("Математика",    "A2-12_Math_tj.pdf", "keys_2026/A2-12_Math_tj_key.pdf", None, None, None, "spatial"),
    "khimiya":       ("Химия",         "A3-15_Chemistry_tj.pdf", "keys_2026/A3-15_Chemistry_tj_key.pdf", None, None, None, "spatial"),
    "fizika":        ("Физика",        "A4-15_Physics_tj.pdf", "keys_2026/A4-15_Physics_tj_key.pdf", None, None, None, "spatial"),
    "geografiya":    ("География",     "A3-2_Geography_tj.pdf", "keys_2026/A3-2_Geography_tj_key.pdf", None),
    "tarikh":        ("Таърих",        "A2-34_History_tj.pdf", "keys_2026/A2-34_History_tj_key.pdf", None),
    "adabiyot":      ("Адабиёти тоҷик", "A3-3_TjLiterature_tj.pdf", "keys_2026/A3-3_TjLiterature_tj_key.pdf", "namuna_kushoda_tj.pdf"),
    "zaboni-rus":    ("Забон ва адабиёти рус", "A3-3_RusLngLiterature_ru.pdf", "keys_2026/A3-3_RuLiterature_ru_key.pdf", "namuna_kushoda_ru.pdf"),
    "hukuk":         ("Ҳуқуқ",         "A3-4_Law_tj.pdf", "keys_2026/A3-4_Law_tj_key.pdf", None),
    "biologiya":     ("Биология",      "A2-5_Biology_tj.pdf", "keys_2026/A2-5_Biology_tj_key.pdf", None),
    "zaboni-anglisi":("Забони англисӣ", "A4-234_En.pdf", "keys_2026/A4-234_En_key.pdf", "namuna_kushoda_fore.pdf", "PRACTICAL ITEMS", "СООТВЕТСТВИЕ"),
    "zaboni-nemisi": ("Забони немисӣ", "A4-234_De.pdf", None, None),
    "zaboni-fransavi":("Забони франсавӣ", "A4-234_Fr.pdf", None, None),
    "zaboni-arabi":  ("Забони арабӣ",  "A4-234_Ar.pdf", None, None),
}

NOISE = re.compile(
    r"^(РОЙГОН|Дар сомонаи|www\.ntc|НАМУНАИ|саволу масъалаҳои|КАЛИДҲОИ|"
    r"САВОЛУ МАСЪАЛАҲО|САВОЛҲО|аз фанни|ИМД 20|Қисми|\(имтиҳон|имтиҳони|"
    r"умумӣ|асосӣ|синфи|Саҳифаи|.*Саҳифаи \d+|Р/т|Ҷавоб)\s*$", re.I)
OPT = re.compile(r"^([АAВBСCD])\)\s*(.*)$")
LETTER2IDX = {"А": 0, "A": 0, "В": 1, "B": 1, "С": 2, "C": 2, "D": 3}
NUM = re.compile(r"^((?:[_^]?\d)+)\s*(?:[.)]\s*)?(.*)$")

# --- Spatial (касрҳои ҷойдошта барои математика/физика/химия) ------------
import unicodedata

MATH_OK = set("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
              "+-−–·∙⋅×*:∶/=(),. \t^%±<>°√π…'\"")

SUP_DIG = str.maketrans("0123456789+-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻")
SUB_DIG = str.maketrans("0123456789+-", "₀₁₂₃₄₅₆₇₈₉₊₋")

JUNK = str.maketrans({
    "െ": "-", "േ": "-", "ാ": "-", "ി": "-", "഻": "-", "൫": "(",
    "൯": ")", "ൌ": "=", "ඥ": "=", "ඨ": "/", "ሺ": "(", "ሻ": ")",
    "ቀ": "(", "ቁ": ")", "।": "-", "∶": ":", "�": " ", "∙": "·",
    "⋅": "·", "−": "-", "‐": "-", "–": "-", "�": " ", "⁄": "/",
})

SUSPECT = re.compile(r"(?:[_^]\w|[ഀ-ൿ඀-෿ሀ-፿￼])")
VISUAL = re.compile(
    r"ҷойи холӣ|расм|шакл|диаграм|ҷадвал|график|ҳалқаи|қаҳра|нуқтаҳои", re.I)
_EXPR = re.compile(r"(?<![\w,])[0-9√πa-zα-ω]+[/=<>·×]")


def norm_text(s):
    s = unicodedata.normalize("NFKC", s)
    s = s.translate(JUNK)
    s = re.sub(r"(\d)\s*,\s*(\d)", r"\1,\2", s)      # 1, 3 -> 1,3 (касри даҳӣ)
    s = re.sub(r"\s*[:∶]\s*", " : ", s)              # тақсим → ' : '
    s = re.sub(r"\s{2,}", " ", s)
    return s.strip()


def _is_math_chars(cs):
    for c in cs:
        ch = unicodedata.normalize("NFKC", c[4])
        if any("Ѐ" <= x <= "ӿ" for x in ch):
            return False
        if not all(x in MATH_OK or x.isspace() for x in ch):
            return False
    return True


def _clusters(chars, gap=7.0):
    out = []
    for c in sorted(chars, key=lambda c: c[1]):
        if out and c[1] - out[-1][-1][2] <= gap:
            out[-1].append(c)
        else:
            out.append([c])
    return out


def _sup_txt(t):
    return t.translate(SUP_DIG) if t.translate(SUP_DIG).isascii() is False or True else t


def _assemble(base, sup_rows, sub_rows):
    """Матни baseline + касрҳо/дараҷаҳо дар ҷойи дуруст."""
    sup = [c for r in sup_rows for c in r]
    sub = [c for r in sub_rows for c in r]
    ncls, dcls = _clusters(sup), _clusters(sub)
    used, events = set(), []
    for nc in ncls:
        nx = nc[0][1]
        nt = "".join(c[4] for c in nc).strip()
        best, bi = None, -1
        for k, dc in enumerate(dcls):
            if k in used:
                continue
            dx = abs(dc[0][1] - nx)
            if dx < 18 and (best is None or dx < best[0]):
                best, bi = (dx, dc), k
        if best is not None:
            used.add(bi)
            dt = "".join(c[4] for c in best[1]).strip()
            events.append((nx, f"{nt}/{dt}" if nt and dt else nt + dt))
        else:
            t = nt.translate(SUP_DIG)
            events.append((nx, t if t != nt else f"^{nt}"))
    for k, dc in enumerate(dcls):
        if k not in used:
            dt = "".join(c[4] for c in dc).strip()
            t = dt.translate(SUB_DIG)
            events.append((dc[0][1], t if t != dt else f"_{dt}"))
    base_s = sorted(base, key=lambda c: c[1])
    base_txt = "".join(c[4] for c in base_s)
    out, prev = [], 0
    for x, t in sorted(events, key=lambda e: e[0]):
        idx = sum(1 for c in base_s if c[1] < x)
        out.append(base_txt[prev:idx])
        if out[-1] and not out[-1].endswith((" ", "(", "/", ":")):
            out.append(" ")
        out.append(t)
        prev = idx
    out.append(base_txt[prev:])
    return "".join(out)


def spatial_lines(pdf_path):
    """PDF -> [(page, y0, y1, text)] бо касрҳои ҷамъшуда."""
    import pymupdf
    doc = pymupdf.open(pdf_path)
    lines = []
    for pno, pg in enumerate(doc):
        chars = []
        for b in pg.get_text("rawdict")["blocks"]:
            for ln in b.get("lines", []):
                d = ln.get("dir", (1, 0))
                if abs(d[1]) > 0.01 or d[0] < 0.9:
                    continue  # водемарк/матни каҷ
                for sp in ln["spans"]:
                    for ch in sp["chars"]:
                        x0, y0, x1, y1 = ch["bbox"]
                        chars.append([y0, x0, x1, y1, ch["c"]])
        chars.sort(key=lambda c: (c[0], c[1]))
        rows = []
        for c in chars:
            if rows and c[0] - rows[-1][0] <= 3.5:
                rows[-1][1].append(c)
            else:
                rows.append([c[0], [c]])
        attach, attached = {}, set()
        for i, (y, cs) in enumerate(rows):
            if not _is_math_chars(cs):
                continue
            for j in (i - 1, i + 1):
                if not (0 <= j < len(rows)) or j in attached:
                    continue
                dy = y - rows[j][0]
                if 6 <= abs(dy) <= 15 and not _is_math_chars(rows[j][1]):
                    bx0 = min(c[1] for c in rows[j][1]) - 30
                    bx1 = max(c[2] for c in rows[j][1]) + 30
                    mx = sum(c[1] for c in cs) / len(cs)
                    if bx0 <= mx <= bx1:
                        attach.setdefault(j, {"sup": [], "sub": []})
                        attach[j]["sup" if dy < 0 else "sub"].append(cs)
                        attached.add(i)
                        break
        # pass B: math-сатрҳои ҷудошуда -> блокҳои касрӣ
        # (num/base/den = се сатри пайдарпай бо фосилаи ≤16)
        blocks, i = [], 0
        while i < len(rows):
            if i in attached or not _is_math_chars(rows[i][1]):
                i += 1
                continue
            blk = [i]
            while (i + 1 < len(rows) and i + 1 not in attached
                   and _is_math_chars(rows[i + 1][1])
                   and 6 <= rows[i + 1][0] - rows[i][0] <= 16):
                i += 1
                blk.append(i)
            if len(blk) >= 2:
                blocks.append(blk)
            i += 1
        block_sup, block_sub = {}, {}
        for blk in blocks:
            if len(blk) == 3:
                block_sup[blk[1]] = blk[0]; block_sub[blk[1]] = blk[2]
                attached.add(blk[0]); attached.add(blk[2])
            else:
                for k in range(len(blk) - 1):
                    block_sup[blk[k + 1]] = blk[k]; attached.add(blk[k])
        for i, (y, cs) in enumerate(rows):
            if i in attached:
                continue
            cs = [c for c in cs if c[0] > 55]  # сарлавҳа/footer ҳатф
            if not cs:
                continue
            a = attach.get(i)
            sup = list(a["sup"]) if a else []
            sub = list(a["sub"]) if a else []
            if i in block_sup:
                sup.append(rows[block_sup[i]][1])
            if i in block_sub:
                sub.append(rows[block_sub[i]][1])
            if sup or sub:
                merged = cs + [c for r in sup + sub for c in r]
                txt = _assemble(cs, sup, sub)
            else:
                merged = cs
                txt = "".join(c[4] for c in sorted(cs, key=lambda c: c[1]))
            txt = norm_text(txt)
            if txt and not NOISE.match(txt):
                y0 = min(c[0] for c in merged)
                y1 = max(c[3] for c in merged)
                lines.append((pno, y0, y1, txt))
    return lines


def fetch(url, dest):
    if os.path.exists(dest):
        return
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=90) as r, open(dest, "wb") as f:
        f.write(r.read())


def clean_lines(pdf_path):
    from pypdf import PdfReader
    out = []
    for pg in PdfReader(pdf_path).pages:
        for ln in (pg.extract_text() or "").splitlines():
            s = ln.strip()
            if s and not NOISE.match(s):
                out.append(s)
    return out


def parse_keys(pdf_path):
    """{рақами савол: индекси ҷавоб ё рӯйхат (multi)}"""
    keys = {}
    for ln in clean_lines(pdf_path):
        m = re.match(r"^(\d{1,4})\s+([A-DА-ГС]{1,4})\s*$", ln)
        if m:
            n, letters = int(m.group(1)), m.group(2)
            idxs = [LETTER2IDX[c] for c in letters if c in LETTER2IDX]
            keys[n] = idxs if len(idxs) > 1 else (idxs[0] if idxs else None)
    return keys


def parse_lines(lines):
    """[{num, q, options, regions}] аз сатрҳо. lines = [str] ё
    [(page, y0, y1, str)] — мета барои рендери расм нигоҳ дошта мешавад."""
    questions, cur = [], None
    for item in lines:
        ln = item[3] if isinstance(item, tuple) else item
        meta = item if isinstance(item, tuple) else None
        mo = OPT.match(ln)
        mn = NUM.match(ln)
        mnum = int(mn.group(1).replace("_", "").replace("^", "")) if mn else None

        def flush():
            questions.append(cur)

        def track():
            if meta and cur is not None:
                cur.setdefault("regions", {}).setdefault(meta[0], [1e9, -1e9])
                r = cur["regions"][meta[0]]
                r[0] = min(r[0], meta[1]); r[1] = max(r[1], meta[2])

        if cur is not None and mnum == cur["num"] + 1 \
                and len(cur["options"]) >= 2:
            flush()
            cur = {"num": mnum, "q": mn.group(2), "options": []}
            track()
            continue
        if mo and cur is not None:
            cur["options"].append(mo.group(2)); track()
            continue
        if cur is not None:
            if cur["options"]:
                cur["options"][-1] += " " + ln
            else:
                cur["q"] += " " + ln
            track()
            continue
        if mn and cur is None:
            cur = {"num": mnum, "q": mn.group(2), "options": []}
            track()
    if cur is not None and len(cur["options"]) >= 2:
        questions.append(cur)
    return questions


def parse_questions(pdf_path, start_after=None, stop_at=None):
    """start_after/stop_at — фақат бахши байни ин нишонаҳоро мегирад."""
    lines = clean_lines(pdf_path)
    if start_after:
        lines = lines[next((i for i, l in enumerate(lines)
                            if start_after.lower() in l.lower()), 0):]
    if stop_at:
        lines = lines[:next((i for i, l in enumerate(lines)
                             if stop_at.lower() in l.lower()), len(lines))]
    return parse_lines(lines)


CUT = re.compile(
    r"\s*(?:РОЙГОН|БЕСПЛАТНО|Дар сомонаи|На сайте|www\.ntc|САВОЛУ МАСЪАЛАҲО|"
    r"САВОЛҲОИ ТЕСТ|ЗАДАНИЯ|КЛЮЧИ|Саҳифаи \d+|Страница \d+).*$")


def cut_noise(s):
    return CUT.sub("", s).strip()


def build(questions, keys, warns):
    out = []
    for q in questions:
        ans = keys.get(q["num"])
        if ans is None:
            warns.append(f"саволи {q['num']}: калид нест")
            continue
        q["q"] = cut_noise(q["q"])
        opts = [cut_noise(o) for o in q["options"]]
        opts = [o for o in opts if o][:4]
        if len(q["options"]) > 4:
            warns.append(f"саволи {q['num']}: {len(q['options'])} опсия -> 4-таи аввал гирифта шуд")
        if len(opts) < 4 and q.get("regions") and not isinstance(ans, list):
            q["_needimg"] = True
            opts += ["А)", "В)", "С)", "D)"][len(opts):]
            warns.append(f"саволи {q['num']}: опсияҳо нопурра — расм + тугмаҳо")
        entry = {"type": "multi" if isinstance(ans, list) else "choice",
                 "q": q["q"], "options": opts,
                 "answer": ans, "ntc_num": q["num"]}
        if not isinstance(ans, list) and ans >= len(opts):
            warns.append(f"саволи {q['num']}: калид {ans} берун аз вариантҳо")
            continue
        for k in ("regions", "img"):
            if k in q:
                entry[k] = q[k]
        out.append(entry)
    return out


def write_subject(out_dir, sid, title, questions, chunk, free, year):
    subj_dir = os.path.join(out_dir, sid)
    os.makedirs(subj_dir, exist_ok=True)
    variants = []
    for i in range(0, len(questions), chunk):
        n = i // chunk + 1
        part = [{k: v for k, v in q.items()
                 if k not in ("regions", "_needimg")}
            for q in questions[i:i + chunk]]
        fname = f"v{n:02d}.json"
        with open(os.path.join(subj_dir, fname), "w", encoding="utf-8") as f:
            json.dump({"subject": sid, "year": year, "variant": n,
                       "questions": part}, f, ensure_ascii=False,
                      separators=(",", ":"))
        variants.append({"file": fname, "title": f"Варианти {n}",
                         "count": len(part), "free": n <= free})
    with open(os.path.join(subj_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump({"subject": sid, "title": title, "year": year,
                   "total": len(questions), "variants": variants},
                  f, ensure_ascii=False, indent=2)
    return len(variants)


_CJUNK_TAIL = re.compile(r"[\s\d.·:;,()/×+*=<>_-]+$")


def clean_qtext(t):
    """Қисми харобшудаи матни саволи расмдорро мебурад —
    расм ҳақиқати пурраро нишон медиҳад."""
    m = SUSPECT.search(t) or _EXPR.search(t)
    if not m:
        return t
    head = _CJUNK_TAIL.sub("", t[: m.start()]).rstrip()
    if head and not head.endswith((":", "?", ".")):
        head += " :"
    return head


def _dewater(im):
    """Водемарки хокистарии NTC-ро нест мекунад (матн торик мемонад)."""
    g = im.convert("L")
    return g.point(lambda v: 255 if v > 178 else v).convert("RGB")


def render_images(pdf_path, questions, subj_dir):
    """Саволҳои бо матни шубҳанок -> JPG аз минтақаи PDF."""
    import pymupdf
    from PIL import Image
    import io as _io
    doc = pymupdf.open(pdf_path)
    img_dir = os.path.join(subj_dir, "img")
    n = 0
    for q in questions:
        text = q["q"] + " " + " ".join(q["options"])
        if not (SUSPECT.search(text) or VISUAL.search(q["q"])
                or q.get("_needimg")) or not q.get("regions"):
            continue
        imgs = []
        for pno, (y0, y1) in sorted(q["regions"].items())[:3]:
            pg = doc[pno]
            y1 = min(y1, y0 + 650)  # шумораи саҳифа/монстр ҳудуд
            # танги уфуқӣ ба мӯҳтаво — матн дар экран калонтар мешавад
            d = pg.get_text("dict", clip=pymupdf.Rect(
                0, y0 - 5, pg.rect.width, y1 + 5))
            xs0, xs1 = [], []
            for b in d["blocks"]:
                for ln in b.get("lines", []):
                    dd = ln.get("dir", (1, 0))
                    if abs(dd[1]) > 0.01 or dd[0] < 0.9:
                        continue  # водемарки каҷ
                    xs0.append(ln["bbox"][0])
                    xs1.append(ln["bbox"][2])
            x0 = max(0, min(xs0) - 10) if xs0 else 35
            x1 = min(pg.rect.width, max(xs1) + 10) if xs1 \
                else pg.rect.width - 20
            clip = pymupdf.Rect(x0, max(0, y0 - 5), x1, y1 + 5)
            pix = pg.get_pixmap(clip=clip, dpi=170)
            imgs.append(_dewater(
                Image.open(_io.BytesIO(pix.tobytes("png")))))
        w = max(im.width for im in imgs)
        canvas = Image.new("RGB", (w, sum(im.height for im in imgs)), "white")
        y = 0
        for im in imgs:
            canvas.paste(im, (0, y))
            y += im.height
        os.makedirs(img_dir, exist_ok=True)
        fn = f"q{q['ntc_num']:03d}.jpg"
        canvas.save(os.path.join(img_dir, fn), quality=85,
                    subsampling=0, optimize=True)
        q["img"] = f"img/{fn}"
        q["q"] = clean_qtext(q["q"])
        n += 1
    doc.close()
    return n


def update_catalog(out_dir, entries):
    cat_path = os.path.join(out_dir, "catalog.json")
    catalog = {"subjects": []}
    if os.path.exists(cat_path):
        catalog = json.load(open(cat_path, encoding="utf-8"))
    keep = {s["id"]: s for s in catalog.get("subjects", [])}
    for e in entries:
        keep[e["id"]] = e
    catalog["subjects"] = list(keep.values())
    with open(cat_path, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "data"))
    # _raw lives outside apps/ so the ~150MB of source PDFs are never
    # inside the web-served tree (moved 2026-12-25; previously tools/_raw).
    ap.add_argument("--raw", default=os.path.join(
        os.path.dirname(__file__), "..", "..", "..", "dev", "repetitor", "_raw"))
    ap.add_argument("--chunk", type=int, default=50)
    ap.add_argument("--free", type=int, default=3)
    ap.add_argument("--year", type=int, default=2026)
    ap.add_argument("--only", default=None)
    args = ap.parse_args()

    os.makedirs(args.raw, exist_ok=True)
    only = set(args.only.split(",")) if args.only else set(SUBJECTS)
    entries = []

    for sid, row in SUBJECTS.items():
        title, pdf, key_pdf, _open = row[0], row[1], row[2], row[3]
        start_after = row[4] if len(row) > 4 else None
        stop_at = row[5] if len(row) > 5 else None
        if sid not in only:
            continue
        q_path = os.path.join(args.raw, pdf)
        k_path = os.path.join(args.raw, os.path.basename(key_pdf)) if key_pdf else None
        print(f"== {sid}: {title}")
        try:
            fetch(BASE + pdf, q_path)
            if key_pdf:
                fetch(BASE + key_pdf, k_path)
        except Exception as e:
            print(f"   ХАТО download: {e}")
            continue

        warns = []
        spatial = len(row) > 6 and row[6] == "spatial"
        if spatial:
            questions = parse_lines(spatial_lines(q_path))
        else:
            questions = parse_questions(q_path, start_after, stop_at)
        keys = parse_keys(k_path) if k_path else {}
        if not keys:
            warns.append("КАЛИД НЕСТ — вариантҳо бе ҷавоб сохта намешаванд")
            for w in warns:
                print("   -", w)
            continue

        built = build(questions, keys, warns)
        nimg = 0
        if spatial:
            nimg = render_images(q_path, built,
                                 os.path.join(args.out, sid))
        nv = write_subject(args.out, sid, title, built, args.chunk,
                           args.free, args.year)
        entries.append({"id": sid, "title": title, "dir": f"{sid}/",
                        "total": len(built), "year": args.year})
        print(f"   {len(questions)} парс, {len(keys)} калид, "
              f"{len(built)} ҷавобдор -> {nv} вариант"
              + (f", {nimg} расм" if nimg else ""))
        for w in warns[:15]:
            print("   -", w)
        if len(warns) > 15:
            print(f"   ... ва {len(warns) - 15} огоҳӣ дигар")

    update_catalog(args.out, entries)
    print(f"\nКаталог: {len(entries)} фан нав/навсозӣ шуд")


if __name__ == "__main__":
    sys.exit(main())
