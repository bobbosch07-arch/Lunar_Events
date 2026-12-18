"""Der Eisblock mit der eingefrorenen Sichel (Wunsch Bobbo 18.12.2026:
„als einziges krasses Asset“) und das Logo in Violett-Gold.

    python scripts/eisblock.py        (braucht Pillow und numpy)

Quelle: assets/blackice/eisblock-quelle.webp, Block auf reinem Schwarz.
Schwarz wird durchsichtig (Helligkeit = Deckkraft), damit der Block ohne
Kante auf jedem dunklen Grund steht:
  public/blackice/eisblock.webp      mit Alphakanal, für die Seite
  public/blackice/eisblock-og.jpg    auf Schwarz, für Teilen-Bilder (dort
                                     gehen weder WebP noch CSS)
  public/blackice/eis-schrift.webp   Füllung des Schriftzugs BLACK ICE

Logo: nur umgefärbt, die Form bleibt Pixel für Pixel (Alphakanal der
gelieferten Dateien), Verlauf von Violett oben links nach Gold unten rechts.
"""
import os
import numpy as np
from PIL import Image

WURZEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
VIOLETT, MITTE, GOLD = (139, 84, 255), (226, 208, 240), (232, 184, 92)


def pfad(*teile):
    return os.path.join(WURZEL, *teile)


def block():
    im = Image.open(pfad("assets/blackice/eisblock-quelle.webp")).convert("RGB")
    im = im.crop((197, 185, 1057, 1125))
    a = np.asarray(im).astype(float)
    hell = a.max(axis=2)
    # Rauschen im Schwarz ganz weg, darüber weich einsetzen
    alpha = np.clip((hell - 6) / 249, 0, 1)
    # Ränder auslaufen lassen, falls dort noch Spiegelung liegt
    h, b = alpha.shape
    x = np.minimum(np.arange(b), np.arange(b)[::-1]) / 50
    y = np.arange(h)[::-1] / 130
    alpha *= np.clip(x, 0, 1)[None, :] * np.clip(y, 0, 1)[:, None]
    farbe = np.where(hell[..., None] > 0, a / np.maximum(hell[..., None], 1) * 255, 0)
    raus = np.dstack([farbe, alpha * 255]).round().clip(0, 255).astype(np.uint8)
    ziel = pfad("public/blackice/eisblock.webp")
    Image.fromarray(raus, "RGBA").save(ziel, quality=82, alpha_quality=85, method=6)
    print("eisblock", im.size, os.path.getsize(ziel) // 1024, "KB")
    og = Image.new("RGB", im.size, (5, 1, 8))
    og.paste(Image.fromarray(raus, "RGBA"), (0, 0), Image.fromarray(raus, "RGBA"))
    og.resize((576, 630), Image.LANCZOS).save(pfad("public/blackice/eisblock-og.jpg"), quality=88)


def schrift():
    """Füllung für den Schriftzug (EisSchrift): gesprungenes Gletschereis,
    links violett, rechts golden beleuchtet. Schon gefärbt, damit das Handy
    keine Mischmodi rechnen muss."""
    im = Image.open(pfad("assets/blackice/gletscher-quelle.webp")).convert("L")
    b, h = im.size
    hoch = int(b * 270 / 1200)
    im = im.crop((0, 120, b, 120 + hoch)).resize((1200, 270), Image.LANCZOS)
    a = np.asarray(im).astype(float)
    tief, hell = np.percentile(a, 3), np.percentile(a, 99)
    a = np.clip((a - tief) / (hell - tief), 0, 1)
    x = np.linspace(0, 1, 1200)
    dunkel = np.stack([np.interp(x, [0, 0.5, 1], [v, m, g]) for v, m, g in zip((58, 22, 140), (52, 46, 66), (84, 54, 22))], axis=1)
    licht = np.stack([np.interp(x, [0, 0.5, 1], [v, m, g]) for v, m, g in zip((190, 150, 255), (240, 234, 250), (255, 218, 150))], axis=1)
    raus = dunkel[None] + (licht - dunkel)[None] * a[..., None]
    ziel = pfad("public/blackice/eis-schrift.webp")
    Image.fromarray(raus.round().astype(np.uint8)).save(ziel, quality=75, method=6)
    print("eis-schrift", os.path.getsize(ziel) // 1024, "KB")


def logo(name, ziel, sichel=None):
    im = Image.open(pfad("public/logo", name)).convert("RGBA")
    a = np.asarray(im)
    h, b = a.shape[:2]
    t = (np.arange(b)[None, :] / b) * 0.8 + (np.arange(h)[:, None] / h) * 0.2
    # Die Sichel trägt den ganzen Verlauf für sich, wie im Eisblock
    if sichel:
        x0, y0, x1, y1 = (sichel[0] * b, sichel[1] * h, sichel[2] * b, sichel[3] * h)
        yy, xx = np.mgrid[0:h, 0:b]
        eigen = np.clip(0.35 * (xx - x0) / (x1 - x0) + 0.65 * (yy - y0) / (y1 - y0), 0, 1)
        t = np.where(yy < y1, eigen, t)
    stufen = [0, 0.5, 0.95]
    rgb = [np.interp(t, stufen, [VIOLETT[i], MITTE[i], GOLD[i]]) for i in range(3)]
    raus = np.dstack([*rgb, a[..., 3]]).round().astype(np.uint8)
    Image.fromarray(raus, "RGBA").save(pfad("public/logo", ziel), optimize=True)
    print(ziel, im.size)


def neues_logo():
    """Bobbos Black-Ice-Logo (18.12.2026) vom dunklen Grund lösen: nur
    freigestellt und zugeschnitten, Form und Farbe wie geliefert. Im
    Slogan-Logo ersetzt seine Sichel die alte mit den Sternen."""
    a = np.asarray(Image.open(pfad("assets/logo/lunar-blackice-quelle.webp")).convert("RGB")).astype(float)
    grund = np.array([17, 6, 32.0])
    alpha = np.clip(((a - grund).max(axis=2) - 12) / 125, 0, 1)
    farbe = np.clip((a - grund * (1 - alpha[..., None])) / np.maximum(alpha, 0.02)[..., None], 0, 255)
    ganz = Image.fromarray(np.dstack([farbe, alpha * 255]).round().astype(np.uint8), "RGBA")
    ganz = ganz.crop(ganz.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
    ganz.save(pfad("public/logo/lunar-blackice.png"), optimize=True)
    oben = ganz.crop((0, 0, ganz.width, int(ganz.height * 0.63)))
    sichel = oben.crop(oben.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox())
    sichel.save(pfad("public/logo/mark-blackice.png"), optimize=True)
    slogan = Image.open(pfad("public/logo/slogan-blackice.png")).convert("RGBA")
    b, h = slogan.size
    grenze = int(h * 0.7)
    slogan.paste((0, 0, 0, 0), (0, 0, b, grenze))
    hoch = int(h * 0.64)
    klein = sichel.resize((round(sichel.width * hoch / sichel.height), hoch), Image.LANCZOS)
    slogan.paste(klein, ((b - klein.width) // 2, 0))
    slogan.save(pfad("public/logo/slogan-blackice.png"), optimize=True)
    print("logo", ganz.size, "sichel", sichel.size)


if __name__ == "__main__":
    block()
    schrift()
    logo("lunar-slogan.png", "slogan-blackice.png", (0.38, 0.0, 0.62, 0.7))
    neues_logo()
