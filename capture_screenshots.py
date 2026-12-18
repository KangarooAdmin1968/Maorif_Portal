# -*- coding: utf-8 -*-
"""
Скриншотгири автоматӣ барои силсилаи «Портали Маориф дар 30 сония».

Чӣ тавр кор мекунад:
  1. Edge кушода мешавад ва https://maorif-zafarobod.tj бор мешавад
  2. Шумо ДАСТӢ ворид мешавед (login) — скрипт то 5 дақиқа интизор аст
  3. Скрипт синф/фан/мактаби аввалинро худкор меёбад ва аз ҳамаи
     саҳифаҳои лозимӣ скриншот мегирад → fliki_screenshots/vNN_sM.png
  4. manifest.json месозад — generate_fliki_docx.py расмҳоро дар docx мегузорад

Иҷро:  python capture_screenshots.py
"""

import json
import re
import shutil
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "https://maorif-zafarobod.tj"
OUT = Path("fliki_screenshots")
AUTH = Path("fliki_auth.json")             # сессияи воридшуда — барои rerun
VIEWPORT = {"width": 480, "height": 854}   # 9:16 барои YouTube Shorts
LOGIN_TIMEOUT_MS = 600_000                 # 10 дақиқа барои воридшавӣ

# (видео, саҳна) -> кадом саҳифа скриншот мешавад
SHOTS = {
    1:  ["dashboard"] * 4,
    2:  ["grade_entry", "class_list", "grade_entry", "grade_entry"],
    3:  ["monthly"] * 4,
    4:  ["grade_entry", "grade_entry", "monthly", "grade_entry"],
    5:  ["grade_entry", "grade_entry", "monthly", "grade_entry"],
    6:  ["allocation"] * 4,
    7:  ["class_detail", "groups", "groups", "groups"],
    8:  ["teachers"] * 4,
    9:  ["tabel"] * 4,
    10: ["years"] * 4,
    11: ["maorif"] * 4,
    12: ["documents", "class_reports", "class_reports", "documents"],
    13: ["movements"] * 4,
    14: ["excellent", "ungraded", "absences", "documents"],
    15: ["monitoring", "monitoring", "nazorat", "monitoring"],
    16: ["feedback"] * 4,
    17: ["videos", "videos", "textbooks", "videos"],
    18: ["mendeleev", "study", "formulas", "study"],
    19: ["class_detail", "import", "import", "class_detail"],
    20: ["grade_entry"] * 4,
}


def first_href(page, pattern):
    for a in page.locator("a[href]").all():
        h = a.get_attribute("href") or ""
        if re.search(pattern, h):
            return h
    return None


def shot(page, url, dest):
    try:
        page.goto(url, timeout=30_000)
        try:
            page.wait_for_load_state("networkidle", timeout=8_000)
        except Exception:
            pass
        page.wait_for_timeout(700)
        page.screenshot(path=str(dest))
        return True
    except Exception as e:
        print(f"  ! FAILED {url}: {e}")
        return False


def main():
    OUT.mkdir(exist_ok=True)

    with sync_playwright() as p:
        CTX = dict(viewport=VIEWPORT, device_scale_factor=2, locale="ru-RU")

        # --- 1) Аутентификатсия ---
        browser = None
        if AUTH.exists():
            # сессияи кӯҳна ҳануз кор мекунад? — headless
            browser = p.chromium.launch(channel="msedge", headless=True)
            ctx = browser.new_context(storage_state=str(AUTH), **CTX)
            page = ctx.new_page()
            try:
                page.goto(BASE + "/schools/allocation/", timeout=60_000)
                if "login" in page.url:
                    browser.close()
                    browser = None
            except Exception:
                pass

        if browser is None:
            # Равзанаи Edge ТАНҲО барои login — баъд мепӯшем
            b2 = p.chromium.launch(channel="msedge", headless=False)
            c2 = b2.new_context(**CTX)
            pg2 = c2.new_page()
            pg2.goto(BASE + "/schools/allocation/", timeout=60_000)
            print(">>> Edge kushoda shud -> ba portal VORID SHAVED")
            print(">>> (skript intizor ast, to 5 daqiqa)")
            pg2.wait_for_url(
                lambda u: "login" not in u, timeout=LOGIN_TIMEOUT_MS)
            c2.storage_state(path=str(AUTH))
            b2.close()
            print(">>> Login ok. Skrinshotlar headless megirand...")
            browser = p.chromium.launch(channel="msedge", headless=True)
            ctx = browser.new_context(storage_state=str(AUTH), **CTX)
            page = ctx.new_page()

        # --- 2) Мактаб/синф/фан/гурӯҳи воқеиро меёбем ---
        sid = cls = subj = csid = None
        try:
            page.goto(BASE + "/schools/", timeout=30_000)
            h = first_href(page, r"/school/\d+/classes/")
            if h:
                sid = re.search(r"/school/(\d+)", h).group(1)
                page.goto(BASE + h, timeout=30_000)
                # class_list -> class_detail -> grade link (после login)
                cd = first_href(page, r"/class/[^/]+/?$")
                if cd:
                    cls = re.search(r"/class/([^/]+)", cd).group(1)
                    page.goto(BASE + cd, timeout=30_000)
                    page.wait_for_timeout(800)
                    g = first_href(page, r"/grade/[^/]+/?$")
                    if g:
                        subj = re.search(r"/grade/([^/]+)", g).group(1)
        except Exception as e:
            print(f"  ! Discovery: {e}")

        # Агар фан ёфта нашуд — номҳои маъмулро месанҷем
        if sid and cls and not subj:
            for cand in ["Математика", "Забони тоҷикӣ", "Адабиёт",
                         "Физика", "Таърих", "Английский"]:
                try:
                    u = f"/school/{sid}/class/{cls}/grade/{cand}/"
                    page.goto(BASE + u, timeout=20_000)
                    if "login" not in page.url and "404" not in page.title():
                        subj = cand
                        break
                except Exception:
                    pass

        try:
            page.goto(BASE + "/schools/allocation/", timeout=30_000)
            gh = first_href(page, r"/allocation/\d+/groups/")
            if not gh:
                gh = first_href(page, r"/allocation/\d+")
            if gh:
                csid = re.search(r"/allocation/(\d+)/", gh).group(1)
        except Exception:
            pass

        print(f">>> school={sid} class={cls} subject={subj} group_cs={csid}")

        # --- 3) Рӯйхати URL ---
        U = {
            "dashboard": "/",
            "class_list": f"/school/{sid}/classes/" if sid else None,
            "class_detail": f"/school/{sid}/class/{cls}/" if sid and cls else None,
            "grade_entry": f"/school/{sid}/class/{cls}/grade/{subj}/" if all([sid, cls, subj]) else None,
            "monthly": f"/school/{sid}/class/{cls}/grade/{subj}/month/" if all([sid, cls, subj]) else None,
            "allocation": "/schools/allocation/",
            "groups": f"/schools/allocation/{csid}/groups/" if csid else None,
            "teachers": f"/school/{sid}/teachers/" if sid else None,
            "tabel": "/schools/documents/tabel/",
            "years": "/schools/years/",
            "maorif": "/schools/documents/maorif-report/",
            "documents": "/schools/documents/",
            "class_reports": "/schools/documents/class-reports/",
            "movements": "/schools/documents/movements/",
            "excellent": "/schools/documents/excellent/",
            "ungraded": "/schools/documents/ungraded/",
            "absences": "/schools/documents/absences/",
            "monitoring": "/monitoring-dashboard/",
            "nazorat": "/nazorat/",
            "feedback": "/fikri-volidon/",
            "videos": "/video-lessons/",
            "textbooks": "/textbooks/",
            "study": "/study/",
            "mendeleev": "/study/mendeleev/",
            "formulas": "/study/formulas/",
            "import": f"/school/{sid}/import_excel/" if sid else None,
        }

        # --- 4) Як скриншот барои ҳар URL-и ягона ---
        needed = {k for scenes in SHOTS.values() for k in scenes}
        captured = {}
        for key in sorted(needed):
            path = U.get(key)
            if not path:
                print(f"  ! skip {key} (url not resolved)")
                continue
            tmp = OUT / f"_{key}.png"
            print(f"  {key}: {path}")
            if shot(page, BASE + path, tmp):
                captured[key] = tmp

        browser.close()

    # --- 5) Нусхаҳо барои ҳар саҳна (vNN_sM.png) ---
    manifest = {}
    total = 0
    for v, scenes in SHOTS.items():
        for s, key in enumerate(scenes, start=1):
            name = f"v{v:02d}_s{s}.png"
            if key in captured:
                shutil.copy(captured[key], OUT / name)
                manifest[f"{v}_{s}"] = name
                total += 1

    (OUT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\nDone: {total} screenshots -> {OUT}/")
    print("Next: python generate_fliki_docx.py  (rasemho dar Word meguzarad)")


if __name__ == "__main__":
    sys.exit(main())
