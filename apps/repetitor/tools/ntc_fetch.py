# -*- coding: utf-8 -*-
"""Пайвандҳои саҳифаи NTC (elon1-2.html)-ро хонда, маълумот медиҳад.
Истифода: python ntc_fetch.py [index.html]
"""
import re
import sys
import io
from urllib.parse import urljoin

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

path = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\UsarZokirov\AppData\Local\Temp\elon1-2.html"
BASE = "https://www.ntc.tj/tj/elon1-2.html"
html = open(path, encoding="utf-8", errors="replace").read()

links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.S | re.I)
seen = set()
for href, txt in links:
    t = re.sub(r"<[^>]+>", "", txt).strip()
    key = (href, t)
    if key in seen:
        continue
    seen.add(key)
    ext = href.lower().rsplit(".", 1)[-1]
    if ext in ("jpg", "png", "css", "ico", "js", "gif"):
        continue
    print(f"{t[:70]!r:75} -> {urljoin(BASE, href)}")
