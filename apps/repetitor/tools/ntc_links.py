# -*- coding: utf-8 -*-
"""PDF-пайвандҳоро аз elon1-2.html мебарорад (савол + калид)."""
import re
import sys
import io
from urllib.parse import urljoin

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
path = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\UsarZokirov\AppData\Local\Temp\elon1-2.html"
html = open(path, encoding="utf-8", errors="replace").read()

links = re.findall(r'<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', html, re.S | re.I)
for href, txt in links:
    t = re.sub(r"<[^>]+>", "", txt).strip()
    if "Downloads" in href and href.lower().endswith(".pdf"):
        print(f"{t[:45]:47} {urljoin('https://www.ntc.tj/', href)}")
