# -*- coding: utf-8 -*-
"""Рамзсоз барои Repetitor — ҳамон формулаи js/app.js:
   key = sha256(subject:deviceId:SECRET)[:12].upper()
Истифода:  python rep_keygen.py zaboni-modari <DEVICE_ID>
"""
import hashlib
import sys

SECRET = "REPETITOR_2026_SECRET"  # бояд бо SECRET дар js/app.js якхела бошад


def make_key(subject: str, device_id: str) -> str:
    raw = f"{subject}:{device_id}:{SECRET}".encode()
    return hashlib.sha256(raw).hexdigest()[:12].upper()


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    print(make_key(sys.argv[1], sys.argv[2].strip()))
