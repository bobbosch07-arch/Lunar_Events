"""Unbounded Black als Umrisse für die Flyer-Schrift (src/components/flyer/glyphen.ts).

    python scripts/flyer_glyphen.py <unbounded-latin-wght-normal.woff2>

Braucht fonttools und brotli. Jede Form wird auf Versalhöhe 1000 gebracht.
Fehlt ein Zeichen, zeigt FlyerSchrift den Text als normale Überschrift.
"""
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ZEICHEN = (
    "ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789,.?!€"
    "-&':/+ß()%#"
    "ÀÁÂÃÅÆÇÈÉÊËÌÍÎÏÑÒÓÔÕØÙÚÛÝ"
)
f = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": 900})
gs, cm, k = f.getGlyphSet(), f.getBestCmap(), 1000 / f["OS/2"].sCapHeight
zeilen = []
for ch in ZEICHEN:
    if ord(ch) not in cm:
        print("fehlt:", ch)
        continue
    g = gs[cm[ord(ch)]]
    b = BoundsPen(gs)
    g.draw(b)
    x0, _, x1, _ = b.bounds
    p = SVGPathPen(gs, ntos=lambda v: str(round(v)))
    g.draw(TransformPen(p, (k, 0, 0, -k, -x0 * k, 1000)))
    zeilen.append(f"  {chr(34)}{ch}{chr(34)}: [{round((x1 - x0) * k)}, {chr(34)}{p.getCommands()}{chr(34)}],")
with open("src/components/flyer/glyphen.ts", "w", encoding="utf8", newline="\n") as aus:
    aus.write(
        "// Unbounded Black als Umrisse: [Breite, Pfad], Versalhöhe 1000.\n"
        "// Automatisch erzeugt mit scripts/flyer_glyphen.py, nicht von Hand ändern.\n"
        "export const GLYPHEN: Record<string, [number, string]> = {\n" + "\n".join(zeilen) + "\n};\n"
    )
