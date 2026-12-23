import { GLYPHEN } from "./glyphen";

/**
 * Die Flyer-Schrift: Unbounded Black als Umrisse. Jede Zeile wird auf ihre
 * Fläche gezogen, egal wie breit sie von Natur aus ist. Kein "use client"
 * und kein React, damit Server, Browser und Canvas dieselbe Rechnung nehmen.
 */
const LUECKE = 66;
const RUND = "COQGSÖ0368";
const OFFEN = "AVYTÄ";
const LEER = 330;

export type Teil = { ch: string; x: number; b: number; d: string };
/** `oben`: Platz für Umlautpunkte und Akzente über der Versalhöhe */
export type Zeile = { b: number; oben: number; teile: Teil[] };

const MIT_AKZENT = /[ÄÖÜÀÁÂÃÅÈÉÊËÌÍÎÏÑÒÓÔÕÙÚÛÝ]/;

/** Großbuchstaben, typografische Zeichen auf das, was es als Umriss gibt. */
export function flyerText(text: string): string {
  return text
    .toLocaleUpperCase("de-DE")
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/[‘’´`]/g, "'")
    .replace(/[–—‐‑]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

/** Gibt es jedes Zeichen als Umriss? Sonst zeigt FlyerSchrift normalen Text. */
export function kannSetzen(text: string): boolean {
  const t = flyerText(text);
  return t.length > 0 && [...t].every((ch) => ch === " " || ch in GLYPHEN);
}

export function setzeZeile(text: string): Zeile {
  let x = 0;
  let davor = "";
  const teile: Teil[] = [];
  for (const ch of flyerText(text)) {
    if (ch === " ") {
      x += LEER;
      davor = "";
      continue;
    }
    const g = GLYPHEN[ch];
    if (!g) continue;
    if (davor) {
      x += OFFEN.includes(davor) || OFFEN.includes(ch) ? 24 : RUND.includes(davor) || RUND.includes(ch) ? 46 : LUECKE;
    }
    teile.push({ ch, x, b: g[0], d: g[1] });
    x += g[0];
    davor = ch;
  }
  return { b: Math.max(x, 1), oben: MIT_AKZENT.test(flyerText(text)) ? 340 : 0, teile };
}

/**
 * Teilt einen Eventnamen in Zeilen, die möglichst gleich breit sind: ein
 * Wort bleibt eine Zeile, kurze Namen werden zwei, lange drei.
 */
export function titelZeilen(titel: string): string[] {
  const worte = flyerText(titel).split(" ");
  if (worte.length === 1) return worte;
  const anzahl = Math.min(worte.length, flyerText(titel).length > 17 ? 3 : 2);
  let beste: string[] = [];
  let bestes = Infinity;
  const teile = (ab: number, rest: number, bisher: string[]) => {
    if (rest === 1) {
      const zeilen = [...bisher, worte.slice(ab).join(" ")];
      const breite = Math.max(...zeilen.map((z) => setzeZeile(z).b));
      if (breite < bestes) {
        bestes = breite;
        beste = zeilen;
      }
      return;
    }
    for (let i = ab + 1; i <= worte.length - rest + 1; i++) teile(i, rest - 1, [...bisher, worte.slice(ab, i).join(" ")]);
  };
  teile(0, anzahl, []);
  return beste;
}

export type EisBuchstabe = {
  /** Stelle in den gesetzten Teilen der letzten Zeile (ohne Leerzeichen) */
  index: number;
  ch: string;
  /** Mitte und Breite als Anteil der Zeilenbreite */
  mitte: number;
  breite: number;
};

/** Der Buchstabe, der im Eis steckt: das C der letzten Zeile, sonst ihr mittlerer. */
export function eisBuchstabe(zeilen: string[]): EisBuchstabe | null {
  const { b, teile } = setzeZeile(zeilen.at(-1) ?? "");
  if (teile.length === 0) return null;
  const c = teile.findIndex((t) => t.ch === "C");
  let index = c;
  if (c < 0) {
    // Der mittlere nach Breite, nicht nach Anzahl: Er soll in der Mitte sitzen
    const abstand = (t: Teil) => Math.abs(t.x + t.b / 2 - b / 2);
    index = teile.reduce((bester, t, i) => (abstand(t) < abstand(teile[bester]) ? i : bester), 0);
  }
  const t = teile[index];
  return { index, ch: t.ch, mitte: (t.x + t.b / 2) / b, breite: t.b / b };
}

/** Breite des Eiswürfels in cqw/cqh des Titels, siehe Vorlage bei "BLACK / ICE". */
export function wuerfelMasse(zeilen: string[]) {
  const b = eisBuchstabe(zeilen);
  if (!b) return null;
  const n = zeilen.length;
  return {
    links: `${(b.mitte * 100).toFixed(2)}%`,
    oben: `${((1 - 0.51 / n) * 100).toFixed(2)}%`,
    breite: `min(${Math.max(26, Math.min(66, b.breite * 142)).toFixed(1)}cqw, ${(114 / Math.max(n, 2)).toFixed(1)}cqh)`,
  };
}
