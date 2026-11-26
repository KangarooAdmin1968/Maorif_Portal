# -*- coding: utf-8 -*-
"""Scrape the Ministry textbook catalog into portal/textbooks_data.py —
a static snapshot like video_lessons.py.

Two official sources, same Ministry (Вазорати маориф ва илми ҶТ):

1. marifat.tj — the e-library: catalog, details pages, PDF/EPUB files
   and an in-browser EPUB reader.
2. maorif.tj  — the ministry site: /libraries?category=23-33 lists the
   same textbooks per grade as raw PDFs. Used to fill the ~40% of
   titles that marifat.tj only ships as EPUB.

Run occasionally (new textbooks appear):  python sync_marifat_books.py

On any fetch/parse failure the script aborts BEFORE overwriting the
data file, so the previous snapshot stays intact.

Only links are stored — files are never downloaded; the portal page
links straight to the ministry sites, so portal load stays zero.
"""
import html as ihtml
import json
import re
import sys
import urllib.request
import urllib.parse

MARIFAT = 'https://marifat.tj'
MAORIF = 'https://maorif.tj'
OUT = 'portal/textbooks_data.py'

# marifat.tj sidebar category ids -> school grade
# ("Адабиёти мактабӣ" section, confirmed from the /books sidebar)
CAT_TO_GRADE = {12: 1, 13: 2, 14: 3, 15: 4, 16: 5, 17: 6,
                18: 7, 19: 8, 20: 9, 21: 10, 22: 11}

# maorif.tj /libraries category ids -> school grade
# ("Китобҳои дарсӣ - синфи N" sidebar)
MAORIF_CAT_TO_GRADE = {23: 1, 24: 2, 25: 3, 26: 4, 27: 5, 28: 6,
                       29: 7, 30: 8, 31: 9, 32: 10, 33: 11}

BOOK_LINK_RE = re.compile(r'href="(https://marifat\.tj/book/details[^"]*)"')
PDF_RE = re.compile(
    r'href="(https://marifat\.tj/admin/booksfiles/[^"]+\.pdf)"', re.I)
EPUB_RE = re.compile(
    r'href="(https://marifat\.tj/admin/booksfiles/[^"]+\.epub)"', re.I)
# EPUB-only books link the in-browser reader instead of a raw file:
#   /book/epub?book=<file>.epub&id=<n>
# The file itself still sits in /admin/booksfiles/ for download.
EPUB_READER_RE = re.compile(
    r'href="(https://marifat\.tj/book/epub\?book=([0-9A-Za-z_-]+\.epub)'
    r'[^"]*)"', re.I)
TITLE_RE = re.compile(
    r'class="breadcrumb-item active"[^>]*>([^<]+)</li>')

# maorif.tj embeds the category's books as a JS-escaped JSON array:
#   libraries: JSON.parse('[{"id":199,"name":"...","path":"..."}]')
LIB_JSON_RE = re.compile(r"libraries:\s*JSON\.parse\('((?:[^'\\]|\\.)*)'\)")
# the book's "open" URL is wrapped in a Google-Docs viewer link:
#   https://docs.google.com/gview?url=<MAORIF_PDF>&embedded=true
GVIEW_RE = re.compile(r'gview\?url=([^&]+)')


def fetch(url, accept='text/html'):
    req = urllib.request.Request(
        url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': accept})
    return urllib.request.urlopen(req, timeout=30).read().decode(
        'utf-8', 'replace')


def norm_title(t):
    return re.sub(r'\s+', ' ', t).strip().lower()


def unescape_js_string(s):
    """Decode a JS single-quoted string body to the JSON text inside."""
    def repl(m):
        esc = m.group(1)
        if esc.startswith('u'):
            return chr(int(esc[1:], 16))
        return {'/': '/', "'": "'", '"': '"', 'n': '\n',
                't': '\t', '\\': '\\'}.get(esc, esc)
    return re.sub(r'\\(u[0-9a-fA-F]{4}|.)', repl, s)


def dl_path(url, base, prefix):
    """Site file URL -> our same-origin proxy path, e.g.
    marifat /admin/booksfiles/x.pdf -> /book-dl/x.pdf"""
    if url and url.startswith(base + '/'):
        return f'{prefix}{url[len(base) + 1:]}'
    return None


# ---------- marifat.tj (e-library) ----------

def listing_books(cat_id):
    """All book links in a category. Paginates via ?page= until a page
    yields no new links."""
    books = {}  # id -> details url
    page = 1
    while True:
        url = f'{MARIFAT}/books?categories={cat_id}'
        if page > 1:
            url += f'&page={page}'
        html = fetch(url)
        links = [ihtml.unescape(m) for m in BOOK_LINK_RE.findall(html)]
        new = 0
        for l in links:
            bid = re.search(r'[?&]id=(\d+)', l)
            if bid and bid.group(1) not in books:
                books[bid.group(1)] = l
                new += 1
        if new == 0 or page >= 20:
            return books
        page += 1


def book_details(url):
    """Fetch a detail page ->
    (title, pdf_url, epub_url, epub_reader_url)."""
    html = fetch(url)
    m = TITLE_RE.search(html)
    title = m.group(1).strip() if m else None
    pdf = PDF_RE.search(html)
    epub = EPUB_RE.search(html)
    reader = EPUB_READER_RE.search(html)
    epub_url = epub.group(1) if epub else None
    reader_url = None
    if reader:
        reader_url = ihtml.unescape(reader.group(1))
        if not epub_url:
            epub_url = f'{MARIFAT}/admin/booksfiles/{reader.group(2)}'
    return (title,
            pdf.group(1) if pdf else None,
            epub_url,
            reader_url)


# ---------- maorif.tj (ministry site) ----------

def maorif_category(cat_id):
    """{normalized title: pdf url} for one grade. The page embeds page
    1 as escaped JSON; later pages come back as JSON when asked."""
    books = {}
    page = 1
    while True:
        url = f'{MAORIF}/libraries?category={cat_id}'
        if page > 1:
            url += f'&page={page}'
        if page == 1:
            html = fetch(url)
            m = LIB_JSON_RE.search(html)
            if not m:
                return books
            try:
                items = json.loads(unescape_js_string(m.group(1)))
            except Exception as e:
                raise SystemExit(
                    f'maorif.tj JSON parse failed (cat {cat_id}): {e}')
        else:
            try:
                data = json.loads(fetch(url, accept='application/json'))
            except Exception as e:
                raise SystemExit(
                    f'maorif.tj page {page} fetch failed '
                    f'(cat {cat_id}): {e}')
            items = data.get('libraries', [])
        if not items:
            return books
        for it in items:
            name = it.get('name') or ''
            path = it.get('path') or ''
            g = GVIEW_RE.search(path)
            pdf = (urllib.parse.unquote(g.group(1)) if g else
                   path if '.pdf' in path.lower() else None)
            if name and pdf and pdf.startswith(MAORIF):
                books[norm_title(name)] = pdf
        # cap: biggest category is ~30 items
        if len(items) < 8 or page >= 10:
            return books
        page += 1


def main():
    # 1) marifat.tj catalog — canonical book list
    grades = {}
    total = 0
    for cat, grade in CAT_TO_GRADE.items():
        listing = listing_books(cat)
        print(f'grade {grade} (marifat cat {cat}): '
              f'{len(listing)} books')
        rows = []
        for bid, url in listing.items():
            try:
                title, pdf, epub, reader = book_details(url)
            except Exception as e:
                print(f'  ! detail fetch failed id={bid}: {e}')
                raise SystemExit(
                    'Aborting — keeping previous snapshot intact.')
            if not title:
                title = f'Китоб №{bid}'
            rows.append([title, url, pdf, epub, reader])
            total += 1
        grades[grade] = rows
    if total < 50:
        raise SystemExit(
            f'Only {total} books found — site layout probably changed. '
            'Keeping previous snapshot intact.')

    # 2) maorif.tj PDFs — fill gaps where marifat only has EPUB
    maorif = {}
    for cat, grade in MAORIF_CAT_TO_GRADE.items():
        maorif[grade] = maorif_category(cat)
        print(f'grade {grade} (maorif cat {cat}): '
              f'{len(maorif[grade])} pdfs')

    filled = 0
    for grade, rows in grades.items():
        for r in rows:
            if not r[2]:  # no marifat PDF
                extra = maorif.get(grade, {}).get(norm_title(r[0]))
                if extra:
                    r.append(extra)
                    filled += 1
                else:
                    r.append(None)
            else:
                r.append(None)
    print(f'maorif.tj filled PDF gaps: {filled}')

    # 3) render rows -> (title, details, view_url, view_kind,
    #                    dl_path, epub_dl_path)
    out = {}
    for grade, rows in grades.items():
        out[grade] = []
        for title, url, pdf, epub, reader, mpdf in rows:
            view = kind = dl = None
            if pdf:
                view, kind = pdf, 'PDF'
                dl = dl_path(pdf, f'{MARIFAT}/admin/booksfiles',
                             '/book-dl/')
            elif mpdf:
                view, kind = mpdf, 'PDF'
                dl = dl_path(mpdf, f'{MAORIF}/storage/libraries',
                             '/lib-dl/')
            elif reader:
                view, kind = reader, 'EPUB'
            elif epub:
                view, kind = epub, 'EPUB'
            epub_dl = dl_path(
                epub, f'{MARIFAT}/admin/booksfiles', '/book-dl/')
            out[grade].append((title, url, view, kind, dl, epub_dl))

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('"""Static directory of school textbooks, grade by '
                'grade.\n\nSources — both belong to Вазорати маориф '
                'ва илми ҶТ:\n- marifat.tj (e-library): catalog, '
                'details, PDF/EPUB, EPUB reader\n- maorif.tj '
                '(ministry site): raw PDFs filling the EPUB-only '
                'gaps\n\nOnly links are stored — files stream from '
                'the ministry sites, so this\npage adds zero load to '
                'the portal. Download links point at our\n/book-dl/ '
                'and /lib-dl/ paths, which nginx proxies to the '
                'source\nwith Content-Disposition: attachment.\n'
                'Snapshot generated by sync_marifat_books.py — '
                're-run it to pick up\nnew textbooks.\n"""\n\n')
        f.write('# grade -> [(title, details_url, view_url, '
                "view_kind, dl_path,\n#           epub_dl_path)]\n")
        f.write('TEXTBOOK_CLASSES = {\n')
        for grade in sorted(out):
            f.write(f'    {grade}: [\n')
            for row in out[grade]:
                f.write(f'        {row!r},\n')
            f.write('    ],\n')
        f.write('}\n')
    print(f'Wrote {OUT}: {total} books across {len(out)} grades')


if __name__ == '__main__':
    main()
