"""Gletscherbilder für Black Ice umfärben (Wunsch Bobbo 17.12.2026:
„Lila Türkis Dunkelblau mix“). Die Quellen sind durchgehend violett (um
255°). Gefärbt wird nach Helligkeit, wie Licht im Eis: Lichter türkis,
Mitten dunkelblau, Schatten bleiben lila; dazu weiche Flecken, oben links
mehr Türkis, unten rechts mehr Lila.

    python scripts/gletscher_farbe.py

liest assets/blackice/gletscher*-quelle.webp und schreibt
public/blackice/gletscher.webp und gletscher-hochkant.webp. Braucht
Pillow und numpy."""
import numpy as np
from PIL import Image

def glatt(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def faerbe(im, art):
    hsv = np.asarray(im.convert("HSV")).astype(float)
    h = hsv[..., 0] * 360 / 255
    s = hsv[..., 1] / 255
    v = hsv[..., 2] / 255
    H, W = v.shape
    yy, xx = np.mgrid[0:H, 0:W]
    xn, yn = xx / W, yy / H
    if art == "A":
        neu = h - 35
    else:
        # Ziel-Farbton nach Helligkeit: dunkel 262 (Lila), mittel ~227 (Blau), hell 192 (Türkis)
        t = glatt(v, 0.18, 0.78)
        ziel = 262 - 70 * t
        if art == "C":
            # Flecken: oben links mehr Türkis, unten rechts und Mitte rechts mehr Lila
            fleck_lila = np.exp(-(((xn - 0.82) / 0.28) ** 2 + ((yn - 0.75) / 0.35) ** 2))
            fleck_lila += 0.7 * np.exp(-(((xn - 0.35) / 0.2) ** 2 + ((yn - 0.15) / 0.2) ** 2))
            fleck_tuerkis = np.exp(-(((xn - 0.12) / 0.3) ** 2 + ((yn - 0.35) / 0.4) ** 2))
            ziel = ziel + 22 * np.clip(fleck_lila, 0, 1) - 18 * np.clip(fleck_tuerkis, 0, 1)
        neu = ziel + (h - 255) * 0.5
        s = np.clip(s * (1 + 0.18 * t), 0, 1)
    out = np.stack([(neu % 360) * 255 / 360, s * 255, v * 255], axis=-1).round().astype(np.uint8)
    return Image.fromarray(out, "HSV").convert("RGB")

BILDER = [
    # Quelle, Ziel, Größe (wie bisher ausgeliefert)
    ("assets/blackice/gletscher-quelle.webp", "public/blackice/gletscher.webp", (1536, 1024)),
    ("assets/blackice/gletscher-hochkant-quelle.webp", "public/blackice/gletscher-hochkant.webp", (800, 1200)),
]

if __name__ == "__main__":
    import os
    wurzel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    for quelle, ziel, groesse in BILDER:
        im = Image.open(os.path.join(wurzel, quelle)).convert("RGB").resize(groesse, Image.LANCZOS)
        faerbe(im, "C").save(os.path.join(wurzel, ziel), quality=66, method=6)
        print(ziel, groesse, os.path.getsize(os.path.join(wurzel, ziel)) // 1024, "KB")
