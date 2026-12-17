"""Frost-Ebenen für Black Ice (Wunsch Bobbo 17.12.2026: Gelb und Rosa
stachen zu sehr heraus, sie sollen eingefroren aussehen).

Quellen (Graustufen, Weiß = Frost, Schwarz = nichts), von Bobbo geliefert:
  assets/blackice/frost-flaeche-quelle.webp  Raureif über die ganze Fläche
  assets/blackice/eis-glanz-quelle.webp      glattes Eis, Haarrisse, Bläschen
  assets/blackice/frost-rahmen-quelle.webp   Raureif, der vom Rand wächst

Daraus werden Bilder mit Alphakanal in einer blassen Eisfarbe (FARBE):
Helligkeit wird Deckkraft. Fläche und Glanz werden gespiegelt zu einer
nahtlosen Kachel (die Quellen hatten eine sichtbare Naht).

    python scripts/eis_frost.py

Einfärben: FARBE ändern und neu laufen lassen. Braucht Pillow und numpy.
"""
import os
import numpy as np
from PIL import Image

FARBE = (234, 246, 255)  # blasses Eisweiß mit einem Hauch Blau

BILDER = [
    # Quelle, Ziel, Kantenlänge, Deckkraft höchstens, kacheln
    ("frost-flaeche", "frost-flaeche", 720, 0.8, True),
    ("eis-glanz", "eis-glanz", 640, 0.5, True),
    ("frost-rahmen", "frost-rahmen", 720, 0.85, False),
]


def kachel(a):
    """Gespiegelt zu 2x2, damit die Ränder nahtlos aneinanderstoßen."""
    oben = np.concatenate([a, a[:, ::-1]], axis=1)
    return np.concatenate([oben, oben[::-1]], axis=0)


def main():
    wurzel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    for quelle, ziel, groesse, deckkraft, kacheln in BILDER:
        im = Image.open(os.path.join(wurzel, "assets/blackice", f"{quelle}-quelle.webp")).convert("L")
        a = np.asarray(im).astype(float)
        # Tonwerte strecken: schwarzer Grund wirklich 0, hellster Frost 1
        tief, hoch = np.percentile(a, 2), np.percentile(a, 99.5)
        a = np.clip((a - tief) / max(hoch - tief, 1), 0, 1)
        if kacheln:
            a = kachel(a)
        alpha = Image.fromarray((a * 255 * deckkraft).round().astype(np.uint8), "L").resize((groesse, groesse), Image.LANCZOS)
        farbe = Image.new("RGB", alpha.size, FARBE)
        farbe.putalpha(alpha)
        pfad = os.path.join(wurzel, "public/blackice", f"{ziel}.webp")
        farbe.save(pfad, quality=62, alpha_quality=50, method=6)
        print(ziel, alpha.size, os.path.getsize(pfad) // 1024, "KB")


if __name__ == "__main__":
    main()
