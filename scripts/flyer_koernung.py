"""Papierkörnung der Black-Ice-Flyerseite: kachelbar, 320 px (public/flyer/koernung.webp).

    python scripts/flyer_koernung.py
"""
import numpy as np
from PIL import Image

N, rng = 320, np.random.default_rng(23)
y, x = np.mgrid[0:N, 0:N]
bild = np.full((N, N), 232.0)
for i in range(26):
    cx, cy, r = rng.random() * N, rng.random() * N, 30 + rng.random() * 60
    dx, dy = np.minimum(abs(x - cx), N - abs(x - cx)), np.minimum(abs(y - cy), N - abs(y - cy))
    a = np.clip(1 - np.hypot(dx, dy) / r, 0, 1)
    bild += (255 - bild) * a * 0.13 if i % 2 else -bild * a * 0.011
bild += (rng.random((N, N)) - 0.5) * 15
bild += 232 - bild.mean()
# In Dreierschritten gerundet: sieht gleich aus und packt verlustfrei gut
bild = np.round(np.clip(bild, 0, 255) / 3) * 3
Image.fromarray(bild.astype("uint8")).convert("RGB").save("public/flyer/koernung.webp", lossless=True, method=6)
