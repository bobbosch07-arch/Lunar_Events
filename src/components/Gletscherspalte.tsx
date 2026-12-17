"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Knopf } from "./Knopf";
import { eisRisse, rissPfad, zufall } from "@/lib/eisrisse";
import type { SpaltenMedium } from "@/lib/spalte-medien";
import css from "./Gletscherspalte.module.css";

/**
 * Black Ice, Scroll-Effekt (Wunsch 16.12.2026, trotz Briefing erlaubt).
 *
 * 1. Eine Eisdecke mit „INTO THE ICE.“. Beim Scrollen reißt sie vom
 *    Einschlag aus: Hauptrisse, Ringrisse, Haarrisse (`lib/eisrisse.ts`).
 * 2. Sie zerspringt, die Scherben fliegen auf einen zu. Jede Scherbe ist
 *    eine Kopie der Decke, auf ihre Form zugeschnitten, so bricht auch die
 *    Schrift.
 * 3. Man fällt in die Gletscherspalte. Im Eis der Wände ziehen eingefroren
 *    vorbei: das Plakat des Events, die DJs (ohne Namen mit „?“), Fotos und
 *    Clips der Partys (bei mehr Medien als Rahmen wechseln sie in Schleife),
 *    dazwischen Datum und Dresscode. Tickets bleibt am Ende stehen.
 * 4. Unten glimmt die Party, die Wände laufen weich aus.
 *
 * Bewegt werden nur `transform` und `opacity` (bei den Rissen die
 * Strichlänge), einmal je Bild und nur, solange die Spalte zu sehen ist.
 * Drei Fassungen:
 * - `voll`: alles.
 * - `einfach`: ruckelt es beim Scrollen, fallen Scherben (die Decke blendet
 *   aus) und Nebel weg.
 * - `statisch`: „Bewegung reduzieren“, Datensparmodus oder sehr wenig
 *   Speicher. Ein ruhiger Abschnitt mit Titel, Karten und Bildern, ohne
 *   langes Scrollen, ohne Videos.
 */
export type SpaltenKarte = {
  art: "datum" | "dresscode" | "tickets";
  label: string;
  zeilen: string[];
  knopf?: { href: string; text: string };
};

export type SpaltenDj = {
  /** Ohne Namen steht ein „?“ im Eis */
  name: string | null;
  label: string;
  unten?: string;
  medium?: SpaltenMedium;
};

type Stueck =
  | { art: "karte"; karte: SpaltenKarte }
  | { art: "poster" }
  | { art: "dj"; dj: SpaltenDj }
  | { art: "medien"; liste: SpaltenMedium[] };

type Modus = "voll" | "einfach" | "statisch";

// Ablauf in Bildschirmhöhen Scrollweg (u)
const RISS_AB = 0.03;
const RISS_BIS = 0.63;
const BRUCH_AB = 0.66;
const BRUCH_DAUER = 0.5;
const ABSTIEG_AB = 0.95;
/** Wo das erste Stück zu Beginn des Abstiegs steht (unter der Mitte) */
const EINTRITT = 0.55;
/** Abstand der Stücke im Abstieg */
const ABSTAND = 0.38;
/** Am Ende steht Tickets so lange still */
const HALT = 0.4;
/** Höchstens so viele Rahmen mit Fotos und Clips; mehr Medien wechseln darin */
const MAX_RAHMEN = 6;
const WECHSEL_MS = 4200;

const zwischen = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Die Wände: Ihre gezackten Innenkanten. x in Prozent der Bühnenbreite,
 * y in Prozent der Wandhöhe (die Wände ragen oben und unten 6 % über).
 */
const KANTE: Array<[number, number]> = [
  [51, 0], [47, 7], [54, 15], [46, 24], [55, 34], [47, 45],
  [53, 55], [45, 66], [52, 76], [47, 86], [54, 94], [50, 100],
];
const WAND = 58;
const pkt = (x: number) => `${((x / WAND) * 100).toFixed(2)}%`;
const FORM_LINKS = `polygon(0 0, ${KANTE.map(([x, y]) => `${pkt(x)} ${y}%`).join(", ")}, 0 100%)`;
const FORM_RECHTS = `polygon(100% 0, 100% 100%, ${[...KANTE]
  .reverse()
  .map(([x, y]) => `${pkt(x - (100 - WAND))} ${y}%`)
  .join(", ")})`;
const KANTE_LINKS = KANTE.map(([x, y]) => `${((x / WAND) * 100).toFixed(2)},${y}`).join(" ");
const KANTE_RECHTS = KANTE.map(([x, y]) => `${(((x - (100 - WAND)) / WAND) * 100).toFixed(2)},${y}`).join(" ");

/** Reihenfolge im Abstieg: Plakat, Datum, dann DJs und Medien im Wechsel, Dresscode dazwischen, Tickets zuletzt */
function baueFolge(karten: SpaltenKarte[], djs: SpaltenDj[], medien: SpaltenMedium[], mitPoster: boolean): Stueck[] {
  const rahmen = Math.min(medien.length, MAX_RAHMEN);
  const gruppen = Array.from({ length: rahmen }, (_, i) => medien.filter((_, j) => j % rahmen === i));
  // Medien gleichmäßig hinter die DJs verteilen; bei zweien dazwischen
  // wechseln die DJs die Seite
  const eis: Stueck[] = mitPoster ? [{ art: "poster" }] : [];
  let m = 0;
  djs.forEach((dj, i) => {
    eis.push({ art: "dj", dj });
    const nimm = Math.ceil((gruppen.length - m) / (djs.length - i));
    for (let k = 0; k < nimm && m < gruppen.length; k++) eis.push({ art: "medien", liste: gruppen[m++] });
  });
  while (m < gruppen.length) eis.push({ art: "medien", liste: gruppen[m++] });
  const infos = karten.filter((k) => k.art !== "tickets");
  const tickets = karten.find((k) => k.art === "tickets");

  const folge: Stueck[] = [];
  const [erstes, ...rest] = eis;
  if (erstes) folge.push(erstes);
  if (infos[0]) folge.push({ art: "karte", karte: infos[0] });
  const weitere = infos.slice(1);
  const nach = weitere.map((_, w) => Math.round(((w + 1) * rest.length) / (weitere.length + 1)) - 1);
  rest.forEach((s, i) => {
    folge.push(s);
    weitere.forEach((k, w) => {
      if (nach[w] === i) folge.push({ art: "karte", karte: k });
    });
  });
  weitere.forEach((k, w) => {
    if (nach[w] < 0 || nach[w] >= rest.length) folge.push({ art: "karte", karte: k });
  });
  if (tickets) folge.push({ art: "karte", karte: tickets });
  return folge;
}

/** Ein paar feste Sprünge im Eis vor jedem Rahmen */
function rahmenRisse(seed: number, hoch: number) {
  const z = zufall(seed);
  return eisRisse({
    breite: 100,
    hoehe: hoch,
    x: 15 + z() * 70,
    y: hoch * (0.15 + z() * 0.7),
    strahlen: 5,
    ringe: 3,
    haar: 1,
    seed,
    reichweite: 40 + z() * 35,
  }).risse.map((r) => rissPfad(r.punkte));
}

function Ebene({ m, aktiv }: { m: SpaltenMedium; aktiv: boolean }) {
  return m.art === "video" ? (
    <video
      className={css.ebene}
      data-ebene=""
      data-aktiv={aktiv || undefined}
      src={m.src}
      poster={m.poster}
      muted
      loop
      playsInline
      preload="none"
    />
  ) : (
    <Image
      className={css.ebene}
      data-ebene=""
      data-aktiv={aktiv || undefined}
      src={m.src}
      alt=""
      fill
      sizes="(max-width: 759px) 56vw, 22vw"
    />
  );
}

export function Gletscherspalte({
  label,
  titel,
  hinweis,
  karten,
  djs = [],
  medien = [],
  poster,
  vorlesen,
}: {
  label: string;
  titel: string;
  hinweis: string;
  karten: SpaltenKarte[];
  djs?: SpaltenDj[];
  medien?: SpaltenMedium[];
  /** Plakat oder Bild des Events, eingefroren im Eis */
  poster?: ReactNode;
  /** Für Screenreader, was die Bilder zeigen (z. B. das Line-up) */
  vorlesen?: string;
}) {
  const spalteRef = useRef<HTMLElement>(null);
  const [modus, setModus] = useState<Modus>("voll");

  const folge = baueFolge(karten, djs, medien, Boolean(poster));
  const strecke = ABSTIEG_AB + EINTRITT + (folge.length - 1) * ABSTAND + HALT;

  useEffect(() => {
    const spalte = spalteRef.current;
    if (!spalte) return;

    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const schwach = Boolean(nav.connection?.saveData) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
    if (ruhig || schwach) {
      // Einmaliger Wechsel beim Laden: Die Spalte liegt unter dem Hero,
      // zu sehen ist sie da noch nicht.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModus("statisch");
      return;
    }

    const teil = <T extends Element = HTMLElement>(name: string) => spalte.querySelector<T & Element>(`[data-teil="${name}"]`);
    const alle = <T extends Element = HTMLElement>(name: string) => [...spalte.querySelectorAll<T & Element>(`[data-teil="${name}"]`)];
    const buehne = teil("buehne")!;
    const eisEl = teil("eis")!;
    const decke = teil("decke")!;
    const deckeGlanz = teil("deckeglanz");
    const risseSvg = teil<SVGSVGElement>("risse")!;
    const scherbenEl = teil("scherben")!;
    const blitz = teil("blitz");
    const links = teil("links");
    const rechts = teil("rechts");
    const texturen = alle("textur");
    const nebel = alle("nebel");
    const licht = teil("licht");
    const kanten = alle<SVGElement>("kante");

    type RissEl = { linie: SVGPathElement; glut?: SVGPathElement; laenge: number; ab: number; dauer: number; stand: number };
    type ScherbeEl = { el: HTMLElement; dx: number; dy: number; verz: number; weite: number; dreh: number; kx: number; ky: number; gross: number };
    type StueckEl = {
      el: HTMLElement;
      j: number;
      tiefe: number;
      seite: number;
      ebenen: HTMLElement[];
      aktiv: number;
      glanz: HTMLElement | null;
      sichtbar: boolean;
      spielt: boolean;
      schwach: boolean;
    };

    let risse: RissEl[] = [];
    let scherben: ScherbeEl[] = [];
    const stuecke: StueckEl[] = alle("stueck").map((el, j) => ({
      el,
      j,
      tiefe: Number(el.dataset.tiefe ?? 1),
      seite: el.dataset.seite === "links" ? -1 : el.dataset.seite === "rechts" ? 1 : 0,
      ebenen: [...el.querySelectorAll<HTMLElement>("[data-ebene]")],
      aktiv: 0,
      glanz: el.querySelector<HTMLElement>("[data-teil=glanz]"),
      sichtbar: false,
      spielt: false,
      schwach: false,
    }));
    const anzahl = stuecke.length;

    let einfach = false;
    let letztes = Number.NaN;
    let breite = buehne.clientWidth;
    let hoehe = buehne.clientHeight;
    let bild = 0;
    let zuletzt = 0;
    let langsam = 0;
    let gemessen = 0;

    // Risse und Scherben passend zur Bühne bauen (neu bei anderer Breite)
    const baue = () => {
      breite = buehne.clientWidth;
      hoehe = buehne.clientHeight;
      const handy = breite < 760;
      const ix = breite * 0.5;
      const iy = hoehe * 0.5;
      const netz = eisRisse({
        breite,
        hoehe,
        x: ix,
        y: iy,
        strahlen: handy ? 8 : 11,
        ringe: 5,
        haar: handy ? 2 : 3,
        seed: 23,
      });

      const ns = "http://www.w3.org/2000/svg";
      risseSvg.replaceChildren();
      risseSvg.setAttribute("viewBox", `0 0 ${breite} ${hoehe}`);
      risse = netz.risse.map((r) => {
        const d = rissPfad(r.punkte);
        const pfad = (art: string, dicke: number) => {
          const p = document.createElementNS(ns, "path");
          p.setAttribute("d", d);
          p.setAttribute("data-art", art);
          p.setAttribute("stroke-width", String(dicke));
          risseSvg.append(p);
          return p;
        };
        const glut = r.art === "haar" ? undefined : pfad(r.art === "haupt" ? "glut-haupt" : "glut", r.art === "haupt" ? 6 : 4);
        const linie = pfad("linie", r.art === "haupt" ? 1.6 : r.art === "ring" ? 1.1 : 0.7);
        const laenge = linie.getTotalLength();
        for (const p of [linie, glut]) {
          if (!p) continue;
          p.style.strokeDasharray = `${laenge} ${laenge}`;
          p.style.strokeDashoffset = String(laenge);
        }
        return { linie, glut, laenge, ab: r.ab, dauer: r.dauer, stand: 0 };
      });
      blitz?.style.setProperty("--ix", `${ix}px`);
      blitz?.style.setProperty("--iy", `${iy}px`);

      // Scherben: Kopien der Decke, auf die Fläche zwischen den Rissen zugeschnitten
      scherbenEl.replaceChildren();
      scherben = [];
      if (!einfach) {
        const zz = zufall(91);
        // Wo die Schrift steht: Nur Scherben, die sie berühren, bekommen sie
        // mit (die Eisschrift mit Schatten ist teuer zu malen)
        const b0 = buehne.getBoundingClientRect();
        const schrift = [...decke.querySelectorAll<HTMLElement>("[data-schrift]")].map((el) => {
          const q = el.getBoundingClientRect();
          return { l: q.left - b0.left - 12, t: q.top - b0.top - 12, r: q.right - b0.left + 12, b: q.bottom - b0.top + 12 };
        });
        const weitester = Math.max(...netz.scherben.map((s) => s.abstand), 1);
        for (const s of netz.scherben) {
          const xs = s.punkte.map((q) => q[0]);
          const ys = s.punkte.map((q) => q[1]);
          const bx = Math.max(0, Math.floor(Math.min(...xs)));
          const by = Math.max(0, Math.floor(Math.min(...ys)));
          const bw = Math.min(breite, Math.ceil(Math.max(...xs))) - bx;
          const bh = Math.min(hoehe, Math.ceil(Math.max(...ys))) - by;
          if (bw < 2 || bh < 2) continue;
          const form = s.punkte.map(([px, py]) => `${(px - bx).toFixed(1)}px ${(py - by).toFixed(1)}px`).join(", ");
          const el = document.createElement("div");
          el.className = css.scherbe;
          el.style.cssText = `left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px;clip-path:polygon(${form});transform-origin:${(s.mitte[0] - bx).toFixed(1)}px ${(s.mitte[1] - by).toFixed(1)}px`;
          const kopie = decke.cloneNode(true) as HTMLElement;
          kopie.removeAttribute("data-teil");
          kopie.querySelector("[data-teil]")?.removeAttribute("data-teil");
          const mitSchrift = schrift.some((q) => q.l < bx + bw && q.r > bx && q.t < by + bh && q.b > by);
          if (!mitSchrift) kopie.querySelector("[data-kopf]")?.remove();
          kopie.style.cssText = `left:${-bx}px;top:${-by}px;width:${breite}px;height:${hoehe}px;right:auto;bottom:auto;visibility:inherit;opacity:1;transform:none`;
          el.append(kopie);
          // Helle Bruchkante: die Umrisslinie, halb von der Form abgeschnitten
          const rand = document.createElementNS(ns, "svg");
          rand.setAttribute("class", css.scherbeKante);
          rand.setAttribute("viewBox", `0 0 ${bw} ${bh}`);
          const linie = document.createElementNS(ns, "polygon");
          linie.setAttribute("points", s.punkte.map(([px, py]) => `${(px - bx).toFixed(1)},${(py - by).toFixed(1)}`).join(" "));
          rand.append(linie);
          el.append(rand);
          scherbenEl.append(el);
          const laenge = Math.max(1, s.abstand);
          scherben.push({
            el,
            dx: (s.mitte[0] - ix) / laenge,
            dy: (s.mitte[1] - iy) / laenge,
            verz: 0.3 * (s.abstand / weitester),
            weite: breite * 0.3 + s.abstand * 0.9,
            dreh: (zz() - 0.5) * 120,
            kx: (zz() - 0.5) * 110,
            ky: (zz() - 0.5) * 110,
            gross: 0.5 + zz() * 1.1,
          });
        }
      }
      letztes = Number.NaN;
    };

    const zeichne = (u: number, gesamt: number) => {
      const g = zwischen((u - RISS_AB) / (RISS_BIS - RISS_AB));
      const s = zwischen((u - BRUCH_AB) / BRUCH_DAUER);
      const d = zwischen((u - ABSTIEG_AB) / Math.max(0.1, gesamt - ABSTIEG_AB - HALT));
      const e = zwischen((u - (gesamt - HALT)) / HALT);

      // 1. Risse laufen vom Einschlag nach außen
      for (const r of risse) {
        const f = Math.round(zwischen((g - r.ab) / r.dauer) * 400) / 400;
        if (f === r.stand) continue;
        r.stand = f;
        const rest = (r.laenge * (1 - f)).toFixed(1);
        r.linie.style.strokeDashoffset = rest;
        if (r.glut) r.glut.style.strokeDashoffset = rest;
      }
      // Bei jedem größeren Sprung ruckt das Eis kurz
      const stoss = g > 0 && g < 1 ? [0.03, 0.34, 0.7].reduce((a, k) => a + Math.max(0, 1 - Math.abs(g - k) / 0.05), 0) : 0;
      eisEl.style.transform =
        stoss > 0.01 ? `translate3d(${(Math.sin(u * 900) * 3.5 * stoss).toFixed(2)}px, ${(Math.cos(u * 1300) * 2.5 * stoss).toFixed(2)}px, 0)` : "";
      if (deckeGlanz) deckeGlanz.style.transform = `translate3d(${(-35 + zwischen((u + 0.6) / 1.25) * 70).toFixed(2)}%, 0, 0)`;

      // 2. Bruch: Scherben fliegen auf einen zu (einfach: die Decke blendet aus)
      if (!einfach && scherben.length) {
        decke.style.visibility = s > 0 ? "hidden" : "visible";
        // Die Scherben liegen vorher kaum sichtbar über der Decke: So malt der
        // Browser sie schon beim Hinscrollen und nicht erst im Moment des
        // Bruchs (das kostete einmal über eine halbe Sekunde).
        scherbenEl.style.visibility = "visible";
        scherbenEl.style.opacity = s >= 1 ? "0" : s > 0 ? "1" : "0.01";
        if (s > 0 && s < 1) {
          for (const sc of scherben) {
            const t = zwischen((s - sc.verz) / 0.7);
            const t2 = t * t;
            const tx = sc.dx * t2 * sc.weite;
            const ty = sc.dy * t2 * sc.weite * 0.8 + t2 * t2 * hoehe * 0.35;
            sc.el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) perspective(900px) rotateX(${(sc.kx * t).toFixed(1)}deg) rotateY(${(sc.ky * t).toFixed(1)}deg) rotate(${(sc.dreh * t).toFixed(1)}deg) scale(${(1 + sc.gross * t2).toFixed(3)})`;
            sc.el.style.opacity = (1 - zwischen((t - 0.45) / 0.55)).toFixed(3);
          }
        }
        risseSvg.style.opacity = (1 - zwischen(s / 0.1)).toFixed(3);
      } else {
        decke.style.visibility = s >= 1 ? "hidden" : "visible";
        decke.style.opacity = (1 - s).toFixed(3);
        decke.style.transform = s > 0 ? `scale(${(1 + s * 0.25).toFixed(3)})` : "";
        scherbenEl.style.visibility = "hidden";
        scherbenEl.style.opacity = "0";
        risseSvg.style.opacity = (1 - s).toFixed(3);
      }
      risseSvg.style.visibility = s >= 1 ? "hidden" : "visible";
      if (blitz) blitz.style.opacity = (Math.max(0, 1 - Math.abs(s - 0.05) / 0.14) * 0.85 + g * 0.22 * (1 - s)).toFixed(3);

      // 3. Die Spalte: Wände, Nebel, Licht
      const offen = breite < 760 ? 0.62 : 0.44;
      const naeher = 1 + d * 0.06;
      const wandSicht = (1 - e).toFixed(3);
      for (const k of kanten) k.style.opacity = wandSicht;
      if (links) {
        links.style.transform = `translate3d(${-offen * 100}%, 0, 0) scale(${naeher})`;
        links.style.opacity = wandSicht;
      }
      if (rechts) {
        rechts.style.transform = `translate3d(${offen * 100}%, 0, 0) scale(${naeher})`;
        rechts.style.opacity = wandSicht;
      }
      if (!einfach) {
        for (const t of texturen) t.style.transform = `translate3d(0, ${(-d * 40).toFixed(2)}%, 0)`;
        nebel.forEach((n, i) => {
          const steigt = (1 - d) * (30 + i * 15) - d * 25;
          n.style.transform = `translate3d(0, ${steigt.toFixed(2)}%, 0)`;
          n.style.opacity = ((0.25 + 0.6 * s) * (1 - e * 0.4)).toFixed(3);
        });
      }
      if (licht) licht.style.opacity = Math.max(zwischen((d - 0.35) / 0.65), e).toFixed(3);

      // 4. Was im Eis steckt, zieht vorbei; Tickets bleibt am Ende stehen
      const bahn = EINTRITT + (anzahl - 1) * ABSTAND;
      for (const st of stuecke) {
        const y = (EINTRITT + st.j * ABSTAND - d * bahn) * hoehe * st.tiefe;
        const yn = y / hoehe;
        const zuSehen = s > 0 && Math.abs(yn) < 0.95;
        // Was bald kommt, wird fast unsichtbar schon mitgemalt: Der Browser
        // malt ein Stück sonst erst, wenn es auftaucht, und beim ersten Mal
        // dauerte das bis zu einer halben Sekunde (Ruckler genau im Bruch)
        const vorwaermen = !zuSehen && yn > -0.95 && yn < 1.7;
        if (!zuSehen && !vorwaermen) {
          if (st.sichtbar) {
            st.el.style.visibility = "hidden";
            st.sichtbar = false;
          }
          spiele(st, false);
          continue;
        }
        const o = zuSehen ? zwischen((0.66 - yn) / 0.16) * zwischen((yn + 0.72) / 0.16) : 0;
        const schwach = o < 0.05;
        if (schwach !== st.schwach) {
          // Fast unsichtbar heißt auch: nicht anklickbar, nicht erreichbar
          st.el.inert = schwach;
          st.schwach = schwach;
        }
        const kipp = st.seite === 0 ? 0.4 : 1;
        const gross = st.seite === 0 ? 1 : st.tiefe * (1 - Math.abs(yn) * 0.08);
        st.el.style.transform = `translate3d(-50%, calc(-50% + ${y.toFixed(1)}px), 0) perspective(900px) rotateX(${(-yn * 16 * kipp).toFixed(2)}deg) rotateY(${(st.seite * yn * 10).toFixed(2)}deg) rotate(var(--dreh, 0deg)) scale(${gross.toFixed(3)})`;
        st.el.style.opacity = Math.max(o, 0.01).toFixed(3);
        if (!st.sichtbar) {
          st.el.style.visibility = "visible";
          st.sichtbar = true;
        }
        if (st.glanz) st.glanz.style.transform = `translate3d(${(-yn * 140).toFixed(1)}%, 0, 0)`;
        spiele(st, zuSehen && Math.abs(yn) < 0.62);
      }
    };

    // Clips laufen nur, solange ihr Rahmen zu sehen ist
    function spiele(st: StueckEl, an: boolean) {
      const aktiv = st.ebenen[st.aktiv];
      const video = aktiv instanceof HTMLVideoElement ? aktiv : null;
      if (an && video && !st.spielt) {
        st.spielt = true;
        video.muted = true;
        video.play().catch(() => {
          st.spielt = false;
        });
      } else if (!an && st.spielt) {
        st.spielt = false;
        for (const e of st.ebenen) if (e instanceof HTMLVideoElement) e.pause();
      }
    }

    // Mehr Medien als Rahmen: Sie wechseln im Rahmen, solange er zu sehen ist
    const wechsel = window.setInterval(() => {
      if (document.hidden) return;
      for (const st of stuecke) {
        if (!st.sichtbar || st.ebenen.length < 2) continue;
        const war = st.spielt;
        spiele(st, false);
        delete st.ebenen[st.aktiv].dataset.aktiv;
        st.aktiv = (st.aktiv + 1) % st.ebenen.length;
        st.ebenen[st.aktiv].dataset.aktiv = "";
        if (war || st.ebenen[st.aktiv] instanceof HTMLVideoElement) spiele(st, true);
      }
    }, WECHSEL_MS);

    const schritt = (jetzt: number) => {
      bild = requestAnimationFrame(schritt);
      const r = spalte.getBoundingClientRect();
      const u = -r.top / hoehe;
      const gesamt = (r.height - hoehe) / hoehe;
      if (Math.abs(u - letztes) < 0.0004) {
        zuletzt = jetzt;
        return;
      }

      // Ruckelt es beim Scrollen? Dann die teuren Teile weglassen.
      if (!einfach && zuletzt && document.visibilityState === "visible") {
        const dt = jetzt - zuletzt;
        gemessen++;
        if (dt > 45) langsam++;
        if (gemessen >= 40) {
          if (langsam > gemessen * 0.4) {
            einfach = true;
            scherben = [];
            scherbenEl.replaceChildren();
            setModus("einfach");
          }
          gemessen = 0;
          langsam = 0;
        }
      }
      zuletzt = jetzt;
      letztes = u;
      zeichne(u, gesamt);
    };

    let umbau = 0;
    let alteBreite = breite;
    const groesse = new ResizeObserver(() => {
      window.clearTimeout(umbau);
      umbau = window.setTimeout(() => {
        // Nur die Breite verlangt neue Risse; die Höhe ist svh und bleibt
        if (Math.abs(buehne.clientWidth - alteBreite) > 1 || Math.abs(buehne.clientHeight - hoehe) > 80) {
          alteBreite = buehne.clientWidth;
          baue();
        } else {
          hoehe = buehne.clientHeight;
          letztes = Number.NaN;
        }
      }, 150);
    });
    groesse.observe(buehne);

    // Nur rechnen, solange die Spalte (fast) zu sehen ist
    const beobachter = new IntersectionObserver(
      ([eintrag]) => {
        cancelAnimationFrame(bild);
        if (eintrag.isIntersecting) {
          zuletzt = 0;
          bild = requestAnimationFrame(schritt);
        } else {
          for (const st of stuecke) spiele(st, false);
        }
      },
      { rootMargin: "200px 0px" },
    );

    baue();
    const r = spalte.getBoundingClientRect();
    zeichne(-r.top / hoehe, (r.height - hoehe) / hoehe);
    beobachter.observe(spalte);

    return () => {
      beobachter.disconnect();
      groesse.disconnect();
      cancelAnimationFrame(bild);
      window.clearInterval(wechsel);
      window.clearTimeout(umbau);
      for (const st of stuecke) spiele(st, false);
    };
  }, []);

  // Lage im Eis: Rahmen abwechselnd links und rechts, verschieden tief;
  // Karten in der Mitte. Fest gewürfelt, damit Server und Browser gleich zeichnen.
  const z = zufall(11);
  let eisNr = 0;

  return (
    <section
      ref={spalteRef}
      className={css.spalte}
      data-modus={modus}
      aria-label={label}
      style={{ "--strecke": strecke.toFixed(2) } as CSSProperties}
    >
      <h2 className="nur-sr">{titel}</h2>
      {vorlesen ? <p className="nur-sr">{vorlesen}</p> : null}
      <div className={css.buehne} data-teil="buehne">
        <div className={css.hintergrund} aria-hidden="true">
          <div className={css.tiefe} />
          <div className={css.licht} data-teil="licht" />
          <div className={`${css.nebel} ${css.nebelHinten}`} data-teil="nebel" />
          <div className={`${css.wand} ${css.links}`} data-teil="links" style={{ clipPath: FORM_LINKS }}>
            <div className={css.textur} data-teil="textur" />
            <svg className={css.kante} data-teil="kante" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={KANTE_LINKS} />
            </svg>
          </div>
          <div className={`${css.wand} ${css.rechts}`} data-teil="rechts" style={{ clipPath: FORM_RECHTS }}>
            <div className={css.textur} data-teil="textur" />
            <svg className={css.kante} data-teil="kante" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={KANTE_RECHTS} />
            </svg>
          </div>
          <div className={`${css.nebel} ${css.nebelVorn}`} data-teil="nebel" />
        </div>

        <div className={css.bahn}>
          {folge.map((st, j) => {
            if (st.art === "karte") {
              const k = st.karte;
              return (
                <div
                  key={`karte-${k.art}`}
                  className={`${css.stueck} ${css.karte}`}
                  data-teil="stueck"
                  data-art={k.art}
                  data-seite="mitte"
                  data-tiefe="1"
                  style={{ "--dreh": `${((z() - 0.5) * 3).toFixed(2)}deg` } as CSSProperties}
                >
                  <span className={css.label}>{k.label}</span>
                  {k.zeilen.map((zeile, i) => (
                    <p key={i} className={i === 0 ? css.wert : css.zusatz}>
                      {zeile}
                    </p>
                  ))}
                  {k.knopf ? (
                    <div className={css.knopf}>
                      <Knopf href={k.knopf.href} groesse="gross" data-messen="spalte_tickets" data-eisbruch>
                        {k.knopf.text}
                      </Knopf>
                    </div>
                  ) : null}
                </div>
              );
            }

            const seite = eisNr++ % 2 === 0 ? "links" : "rechts";
            const tiefe = (0.88 + z() * 0.26).toFixed(3);
            const dreh = ((z() - 0.5) * 6).toFixed(2);
            const format = st.art === "medien" && st.liste[0].art === "video" ? "video" : "hoch";
            const hoch = format === "video" ? 178 : 125;
            return (
              <div
                key={`eis-${j}`}
                className={css.stueck}
                data-teil="stueck"
                data-art={st.art}
                data-seite={seite}
                data-tiefe={tiefe}
                style={{ "--dreh": `${dreh}deg` } as CSSProperties}
                aria-hidden="true"
              >
                <div className={css.rahmen} data-format={format}>
                  <div className={css.inhalt}>
                    {st.art === "poster" ? poster : null}
                    {st.art === "medien"
                      ? st.liste.map((m, i) => <Ebene key={m.src} m={m} aktiv={i === 0} />)
                      : null}
                    {st.art === "dj" ? (
                      <>
                        {st.dj.medium ? <Ebene m={st.dj.medium} aktiv /> : null}
                        <div className={css.dj} data-mit-bild={st.dj.medium ? "" : undefined}>
                          <span className={css.djLabel}>{st.dj.label}</span>
                          {st.dj.name ? (
                            <span className={css.djName}>{st.dj.name}</span>
                          ) : (
                            <span className={css.djFrage}>?</span>
                          )}
                          {st.dj.unten ? <span className={css.djLabel}>{st.dj.unten}</span> : null}
                        </div>
                      </>
                    ) : null}
                  </div>
                  <svg className={css.rahmenRisse} viewBox={`0 0 100 ${hoch}`} preserveAspectRatio="none">
                    {rahmenRisse(j * 31 + 5, hoch).map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </svg>
                  <span className={css.frost} />
                  <span className={css.glanz} data-teil="glanz" />
                </div>
              </div>
            );
          })}
        </div>

        <div className={css.eis} data-teil="eis" aria-hidden="true">
          <div className={css.decke} data-teil="decke">
            <span className={css.deckeGlanz} data-teil="deckeglanz" />
            <div className={css.kopf} data-kopf="">
              <p className={`display ${css.titel}`} data-schrift="">
                {titel}
              </p>
              <p className={css.hinweis} data-schrift="">
                {hinweis}
                <span> ↓</span>
              </p>
            </div>
          </div>
          <svg className={css.risse} data-teil="risse" />
          <div className={css.blitz} data-teil="blitz" />
          <div className={css.scherben} data-teil="scherben" />
        </div>
      </div>
    </section>
  );
}
