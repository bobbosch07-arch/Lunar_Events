"use client";

import { useEffect, useRef, useState } from "react";
import type { Eis } from "@/components/flyer/eis/wuerfel";
import { GLYPHEN } from "@/components/flyer/glyphen";
import css from "./countdown.module.css";

/**
 * Die Sichel aus unserem Logo als Umriss. Der Würfel streckt seinen
 * Buchstaben auf 1336 × 1000 Einheiten; hier ist sie entsprechend
 * vorgestreckt, damit der Mond im Eis rund steht. Etwas kleiner und kräftiger
 * als im Logo, sonst verschluckt der Eisrand die obere Spitze.
 */
const SICHEL: [number, string] = [1336, "M904 108A574 430 0 1 0 1242 513A442 331 0 1 1 904 108Z"];

/** Alle Ziffern gleich breit, sonst wackelt die Uhr bei jeder Eins. */
const ZIFFER = 1170;

const zwei = (n: number) => String(n).padStart(2, "0");

/**
 * Uhr und Eiswürfel. Das Eis reißt mit der Zeit immer weiter und zerspringt
 * bei null; danach lädt die Seite neu, und der Proxy lässt sie durch. Ohne
 * WebGL steht die Sichel als Zeichnung da.
 */
export function CountdownWuerfel({
  bis,
  ab,
  jetzt,
  einheiten,
}: {
  bis: number;
  ab: number;
  jetzt: number;
  einheiten: string[];
}) {
  const [rest, setRest] = useState(() => Math.max(0, bis - jetzt));
  const [gefroren, setGefroren] = useState(false);
  const huelle = useRef<HTMLDivElement>(null);
  const stelle = useRef<HTMLDivElement>(null);
  const uhr = useRef<HTMLDivElement>(null);
  const eis = useRef<Eis | null>(null);
  const start = useRef({ bis, ab, jetzt });

  const s = Math.ceil(rest / 1000);
  const teile = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(zwei);
  const vorbei = s <= 0;

  /* ---------- Uhr ---------- */
  useEffect(() => {
    // Abstand zur Serveruhr beim Laden, danach läuft die Uhr des Geräts
    const versatz = start.current.jetzt - Date.now();
    let takt = 0;
    const lauf = () => {
      const r = Math.max(0, start.current.bis - (Date.now() + versatz));
      setRest(r);
      if (r > 0) takt = window.setTimeout(lauf, (r % 1000) + 5 || 1000);
    };
    lauf();
    // Im Hintergrund schläft der Takt; beim Zurückkommen sofort nachstellen
    const zurueck = () => {
      if (document.hidden) return;
      window.clearTimeout(takt);
      lauf();
    };
    document.addEventListener("visibilitychange", zurueck);
    return () => {
      window.clearTimeout(takt);
      document.removeEventListener("visibilitychange", zurueck);
    };
  }, []);

  /* ---------- Würfel ---------- */
  useEffect(() => {
    let weg = false;
    const ziel = stelle.current;
    void import("@/components/flyer/eis/wuerfel").then(({ createIce }) => {
      if (weg || !huelle.current || !ziel) return;
      const c = document.createElement("canvas");
      c.className = css.eis;
      huelle.current.append(c);
      const neu = createIce(c, {
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        glyphe: SICHEL,
        onVerlust: () => {
          c.remove();
          eis.current = null;
          setGefroren(false);
        },
      });
      if (!neu) {
        c.remove();
        return;
      }
      eis.current = neu;
      // Hinter dem Eis: Papier und die Ziffern, damit es sie bricht
      neu.attach(ziel, (x, r) => {
        const stil = getComputedStyle(huelle.current!);
        x.fillStyle = stil.getPropertyValue("--papier").trim();
        x.fillRect(r.left, r.top, r.width, r.height);
        x.fillStyle = stil.color;
        uhr.current?.querySelectorAll<SVGSVGElement>("svg").forEach((bild) => {
          const b = bild.getBoundingClientRect();
          const g = GLYPHEN[bild.dataset.z ?? ""];
          if (!g) return;
          x.save();
          x.translate(b.left, b.top);
          x.scale(b.width / ZIFFER, b.height / 1000);
          x.translate((ZIFFER - g[0]) / 2, 0);
          x.fill(new Path2D(g[1]));
          x.restore();
        });
      });
      setGefroren(true);
    });

    let tipp: { x: number; y: number } | null = null;
    const runter = (e: PointerEvent) => {
      tipp = { x: e.clientX, y: e.clientY };
    };
    const hoch = (e: PointerEvent) => {
      if (!tipp || !eis.current || Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) > 10) return;
      navigator.vibrate?.(18);
      // Antippen lässt es aufblitzen und reißen, brechen kann es nur die Zeit
      eis.current.crack(Math.min(0.9, eis.current.level + 0.12));
    };
    ziel?.addEventListener("pointerdown", runter);
    ziel?.addEventListener("pointerup", hoch);
    return () => {
      weg = true;
      ziel?.removeEventListener("pointerdown", runter);
      ziel?.removeEventListener("pointerup", hoch);
      eis.current?.destroy();
      eis.current = null;
    };
  }, []);

  // Neue Ziffern auch im Eis, und in Schritten weiter reißen
  useEffect(() => {
    const e = eis.current;
    if (!gefroren || !e || vorbei) return;
    e.repaint();
    const { bis: ende, ab: anfang } = start.current;
    const anteil = Math.min(1, Math.max(0, 1 - (s * 1000) / (ende - anfang)));
    const soll = s <= 10 ? 1 - s * 0.012 : 0.1 + anteil * 0.6;
    if (soll > e.level + (s <= 10 ? 0.01 : 0.04)) e.crack(soll);
  }, [s, gefroren, vorbei]);

  // Null: Es bricht, dann öffnet die Seite. Etwas Luft, falls die Uhren
  // auseinanderliegen; ist der Server noch nicht so weit, zählt er zu Ende.
  useEffect(() => {
    if (!vorbei) return;
    navigator.vibrate?.([30, 60, 90]);
    eis.current?.shatter();
    const neu = window.setTimeout(() => window.location.reload(), 1600);
    return () => window.clearTimeout(neu);
  }, [vorbei]);

  return (
    <div ref={huelle} className={css.huelle}>
      <div ref={uhr} className={css.uhr} role="timer" aria-label={teile.map((t, i) => `${t} ${einheiten[i]}`).join(" ")}>
        {teile.map((t, i) => (
          <div key={i} className={css.gruppe} aria-hidden="true">
            <span>{einheiten[i]}</span>
            <div className={css.ziffern}>
              {[...t].map((z, k) => (
                <svg key={k} viewBox={`0 0 ${ZIFFER} 1000`} preserveAspectRatio="none" data-z={z}>
                  <path d={GLYPHEN[z][1]} transform={`translate(${(ZIFFER - GLYPHEN[z][0]) / 2} 0)`} />
                </svg>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div ref={stelle} className={css.wuerfel} data-gefroren={gefroren ? "" : undefined} data-vorbei={vorbei ? "" : undefined}>
        <svg viewBox="0 0 1336 1000" preserveAspectRatio="none" aria-hidden="true">
          <path d={SICHEL[1]} />
        </svg>
      </div>
    </div>
  );
}
