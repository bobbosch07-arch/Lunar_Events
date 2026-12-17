"use client";

import { useEffect } from "react";
import { eisRisse, rissPfad } from "@/lib/eisrisse";

/**
 * Ticket-Knöpfe brechen beim Antippen kurz wie Eis (Black Ice, Wunsch
 * 16.12.2026): Risse über dem Knopf, Splitter fliegen, das Handy vibriert
 * leicht, dann geht es wie gewohnt weiter. Gilt für alles mit
 * `data-eisbruch`; läuft nur, solange `BlackIceLook` eingeschaltet ist.
 *
 * Vibrieren können nur Android-Browser; Safari auf dem iPhone kennt
 * `navigator.vibrate` nicht. Bei „Bewegung reduzieren“, Klicks mit
 * Zusatztaste und mittlerer Maustaste passiert nichts Besonderes.
 */
const DAUER = 240;
const SPLITTER = ["scherbe-2", "scherbe-4", "scherbe-5", "scherbe-7", "scherbe-8", "scherbe-1", "scherbe-4", "scherbe-7"];

function bricht(knopf: HTMLElement, x: number, y: number) {
  const r = knopf.getBoundingClientRect();
  // Ohne Mauszeiger (Tastatur) bricht er in der Mitte
  const px = x || r.left + r.width / 2;
  const py = y || r.top + r.height / 2;

  const buehne = document.createElement("div");
  buehne.setAttribute("aria-hidden", "true");
  buehne.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483000;overflow:hidden";
  document.body.append(buehne);

  // Risse: feines Netz vom Antipp-Punkt aus (Haupt-, Ring- und Haarrisse,
  // lib/eisrisse.ts), nur im Knopf selbst. Dunkel mit heller Kante, damit
  // sie auf Gelb wie ein Sprung im Eis wirken.
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("width", String(r.width));
  svg.setAttribute("height", String(r.height));
  svg.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;overflow:hidden`;
  const ox = px - r.left;
  const oy = py - r.top;
  const netz = eisRisse({
    breite: r.width,
    hoehe: r.height,
    x: ox,
    y: oy,
    strahlen: 9,
    ringe: 3,
    haar: 2,
    seed: Math.floor(Math.random() * 1e9),
    reichweite: Math.hypot(r.width, r.height) * 0.7,
  });
  const dicke = { haupt: 1.1, ring: 0.8, haar: 0.55 } as const;
  for (const riss of netz.risse) {
    const d = rissPfad(riss.punkte);
    for (const [farbe, extra, versatz] of [
      ["var(--eis-weiss)", 0.7, 0.6],
      ["var(--tinte)", 0, 0],
    ] as const) {
      const pfad = document.createElementNS(ns, "path");
      pfad.setAttribute("d", d);
      pfad.setAttribute("fill", "none");
      pfad.setAttribute("stroke-width", String(dicke[riss.art] + extra));
      pfad.setAttribute("stroke-linecap", "round");
      pfad.setAttribute("stroke-linejoin", "round");
      pfad.setAttribute("pathLength", "1");
      pfad.setAttribute("transform", `translate(${versatz} ${versatz})`);
      pfad.style.stroke = farbe;
      pfad.style.strokeDasharray = "1";
      pfad.style.strokeDashoffset = "1";
      svg.append(pfad);
      // Vom Einschlag nach außen: erst die Hauptrisse, dann Ringe und Haarrisse
      pfad.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        delay: riss.ab * DAUER * 0.55,
        duration: Math.max(40, riss.dauer * DAUER * 0.6),
        easing: "ease-out",
        fill: "forwards",
      });
    }
  }
  buehne.append(svg);
  svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: DAUER + 260, fill: "forwards" });

  // Heller Punkt am Einschlag
  const blitz = document.createElement("div");
  blitz.style.cssText = `position:absolute;left:${px - 18}px;top:${py - 18}px;width:36px;height:36px;border-radius:50%;background:radial-gradient(closest-side,var(--eis-weiss),transparent)`;
  buehne.append(blitz);
  blitz.animate(
    [
      { transform: "scale(0.3)", opacity: 1 },
      { transform: "scale(1.6)", opacity: 0 },
    ],
    { duration: 220, easing: "ease-out", fill: "forwards" },
  );

  // Splitter: echte Eisscherben (vorab geladen), fliegen vom Punkt weg
  SPLITTER.forEach((name, i) => {
    const bild = document.createElement("img");
    bild.src = `/blackice/${name}.webp`;
    bild.alt = "";
    const groesse = 12 + Math.random() * 16;
    bild.style.cssText = `position:absolute;left:${px - groesse / 2}px;top:${py - groesse / 2}px;width:${groesse}px;height:${groesse}px;object-fit:contain;filter:drop-shadow(0 0 3px rgba(7,2,26,.6))`;
    buehne.append(bild);
    const winkel = (i / SPLITTER.length) * Math.PI * 2 + Math.random() * 0.8;
    const weite = 50 + Math.random() * 50;
    const dreh = (Math.random() - 0.5) * 540;
    bild.animate(
      [
        { transform: "translate(0, 0) rotate(0deg) scale(0.6)" },
        {
          transform: `translate(${Math.cos(winkel) * weite}px, ${Math.sin(winkel) * weite + 30}px) rotate(${dreh}deg) scale(1)`,
        },
      ],
      { duration: DAUER + 300, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "forwards" },
    );
    // Ausblenden gleichmäßig, sonst wären sie bei der schnellen Kurve weg,
    // bevor man sie sieht
    bild.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], {
      duration: DAUER + 300,
      fill: "forwards",
    });
  });

  // Der Knopf selbst gibt kurz nach
  knopf.animate(
    [
      { transform: "none" },
      { transform: "scale(0.95) rotate(-1.2deg)" },
      { transform: "scale(1.02) rotate(0.6deg)" },
      { transform: "none" },
    ],
    { duration: DAUER, easing: "ease-out" },
  );

  window.setTimeout(() => buehne.remove(), DAUER + 600);
}

export function EisBruch() {
  useEffect(() => {
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Splitter vorab laden, sonst fehlen sie beim ersten Tippen
    if (!ruhig.matches) {
      for (const name of new Set(SPLITTER)) new Image().src = `/blackice/${name}.webp`;
    }

    const beimKlick = (e: MouseEvent) => {
      const knopf = (e.target as Element | null)?.closest<HTMLElement>("[data-eisbruch]");
      if (!knopf) return;
      // Zweiter Durchgang: Jetzt darf der Klick seinen normalen Weg gehen
      if (knopf.dataset.eisbruchLos) {
        delete knopf.dataset.eisbruchLos;
        return;
      }
      if (ruhig.matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      e.stopPropagation();
      bricht(knopf, e.clientX, e.clientY);
      navigator.vibrate?.(18);
      window.setTimeout(() => {
        knopf.dataset.eisbruchLos = "1";
        knopf.click();
      }, DAUER);
    };

    // In der Einfangphase, damit der Link (next/link) den Klick erst nach
    // dem Bruch bekommt
    document.addEventListener("click", beimKlick, true);
    return () => document.removeEventListener("click", beimKlick, true);
  }, []);

  return null;
}
