"use client";

import { useEffect, useRef } from "react";

/**
 * „See you next year“ (29.11.2026): Der Mond ist das schwarze Loch.
 *
 * Am Abend von THE OPENING (12.11.) ist er ganz schwarz, umkreist von einer
 * Scheibe aus Licht, die in ihn hineinstürzt. Von da an füllt er sich Tag
 * für Tag — eine gelbe Sichel, die wächst, bis er am 15.01.2027 als
 * Vollmond leuchtet. Je voller er wird, desto ruhiger wird das Loch.
 *
 * Ein Canvas, kein WebGL: läuft auf jedem Handy. Geschwindigkeit hängt an
 * der Zeit, nicht an der Bildrate. Bei „Bewegung reduzieren“ ein stilles
 * Bild. Gezeichnet wird erst im Browser — das Datum für die Mondphase ist
 * das des Betrachters.
 */

const NEUMOND = Date.UTC(2026, 10, 11, 23, 0); // 12.11.2026, 00:00 in Berlin
const VOLLMOND = Date.UTC(2027, 0, 14, 23, 0); // 15.01.2027, 00:00 in Berlin

/** Wie viel des Mondes leuchtet (0 = schwarz, 1 = voll). */
export function mondFuellung(jetzt = Date.now()): number {
  const t = (jetzt - NEUMOND) / (VOLLMOND - NEUMOND);
  return Math.min(1, Math.max(0, t));
}

const FARBEN = {
  heiss: [255, 246, 200],
  gelb: [255, 225, 74],
  rosa: [255, 143, 214],
  violett: [132, 103, 201],
} as const;

type Teilchen = { r: number; winkel: number; tempo: number; groesse: number; helle: number };
type Stern = { x: number; y: number; z: number; funkeln: number };

function mische(a: readonly number[], b: readonly number[], t: number) {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
}

/** Farbe nach Abstand: innen weißgelb, dann rosa, außen violett. */
function farbeFuer(anteil: number): number[] {
  if (anteil < 0.18) return mische(FARBEN.heiss, FARBEN.gelb, anteil / 0.18);
  if (anteil < 0.5) return mische(FARBEN.gelb, FARBEN.rosa, (anteil - 0.18) / 0.32);
  return mische(FARBEN.rosa, FARBEN.violett, Math.min(1, (anteil - 0.5) / 0.5));
}

export function SchwarzesLoch() {
  const leinwand = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = leinwand.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;

    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fuellung = mondFuellung();
    // Je voller der Mond, desto schwächer das Loch.
    const sog = 1 - fuellung * 0.65;

    let breite = 0;
    let hoehe = 0;
    let dpr = 1;
    let R = 80; // Radius des Mondes in CSS-Pixeln
    let teilchen: Teilchen[] = [];
    let sterne: Stern[] = [];
    const zeiger = { x: 0, y: 0, zielX: 0, zielY: 0 };

    const neuesTeilchen = (aussen: boolean): Teilchen => {
      const innen = 1.18;
      const weit = 3.4;
      // Mehr Teilchen nah am Loch — dort ist die Scheibe dicht und hell.
      const r = aussen ? weit - Math.random() * 0.3 : innen + Math.pow(Math.random(), 1.7) * (weit - innen);
      return {
        r,
        winkel: Math.random() * Math.PI * 2,
        tempo: 0.55 + Math.random() * 0.25,
        groesse: 0.5 + Math.random() * 1.3,
        helle: 0.45 + Math.random() * 0.55,
      };
    };

    const aufbauen = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      breite = window.innerWidth;
      hoehe = window.innerHeight;
      c.width = Math.round(breite * dpr);
      c.height = Math.round(hoehe * dpr);
      c.style.width = `${breite}px`;
      c.style.height = `${hoehe}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.max(54, Math.min(breite, hoehe) * (breite < 640 ? 0.2 : 0.13));
      const viele = breite * hoehe > 900_000;
      teilchen = Array.from({ length: viele ? 1100 : 650 }, () => neuesTeilchen(false));
      sterne = Array.from({ length: viele ? 260 : 150 }, () => ({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: 0.2 + Math.random() * 0.8,
        funkeln: Math.random() * Math.PI * 2,
      }));
    };

    const zeigerBewegt = (e: PointerEvent) => {
      zeiger.zielX = (e.clientX / breite - 0.5) * 2;
      zeiger.zielY = (e.clientY / hoehe - 0.5) * 2;
    };

    /** Der Mond: schwarze Scheibe, beleuchteter Teil wächst von rechts (zunehmend). */
    const zeichneMond = (mx: number, my: number, radius: number, zeit: number) => {
      ctx.save();
      ctx.translate(mx, my);
      // Deckend zeichnen: Im Modus „lighter“ verdeckte Schwarz nichts, und die
      // Scheibe schiene durch das Loch.
      ctx.globalCompositeOperation = "source-over";

      // Schatten des Lochs — tiefer als das All drumherum.
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = "#000";
      ctx.fill();

      if (fuellung > 0.002) {
        const f = fuellung;
        ctx.save();
        // Leuchten des Mondes, stärker je voller
        ctx.shadowColor = `rgba(255, 225, 74, ${0.25 + f * 0.5})`;
        ctx.shadowBlur = radius * (0.25 + f * 0.9);
        ctx.beginPath();
        ctx.moveTo(0, -radius);
        ctx.arc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
        const rx = Math.abs(1 - 2 * f) * radius;
        if (f < 0.5) ctx.ellipse(0, 0, rx, radius, 0, Math.PI / 2, -Math.PI / 2, true);
        else ctx.ellipse(0, 0, rx, radius, 0, Math.PI / 2, (3 * Math.PI) / 2, false);
        ctx.closePath();
        const licht = ctx.createRadialGradient(radius * 0.35, -radius * 0.3, radius * 0.1, 0, 0, radius * 1.05);
        licht.addColorStop(0, "#fffbe0");
        licht.addColorStop(0.45, "#ffe14a");
        licht.addColorStop(1, "#d9a800");
        ctx.fillStyle = licht;
        ctx.fill();
        ctx.restore();

        // Krater, nur im beleuchteten Teil
        ctx.save();
        ctx.clip();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = "#b88a00";
        for (const [kx, ky, kr] of [
          [0.42, -0.35, 0.16],
          [0.18, 0.28, 0.21],
          [0.62, 0.22, 0.1],
          [-0.2, -0.5, 0.12],
          [-0.35, 0.18, 0.18],
          [0.05, -0.05, 0.08],
        ]) {
          ctx.beginPath();
          ctx.arc(kx * radius, ky * radius, kr * radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Photonenring: dünn, hell, pulsierend — verschwindet zum Vollmond hin.
      const puls = 0.75 + 0.25 * Math.sin(zeit * 1.3);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = Math.max(1.2, radius * 0.035);
      ctx.strokeStyle = `rgba(255, 214, 160, ${0.55 * sog * puls})`;
      ctx.shadowColor = "rgba(255, 143, 214, 0.9)";
      ctx.shadowBlur = radius * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.035, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    /** Lichtbogen über und unter dem Loch — die Scheibe, um das Loch gebogen. */
    const zeichneLinse = (mx: number, my: number, radius: number, zeit: number) => {
      ctx.save();
      ctx.translate(mx, my);
      ctx.globalCompositeOperation = "lighter";
      const puls = 0.85 + 0.15 * Math.sin(zeit * 0.9 + 1);
      ctx.lineCap = "round";
      // Oben: breiter, heller Bogen eng am Loch, darunter ein feiner Gegenbogen.
      for (const [von, bis, abstand, staerke, breiteLinie] of [
        [Math.PI * 1.04, Math.PI * 1.96, 1.13, 0.9, 0.085],
        [Math.PI * 1.1, Math.PI * 1.9, 1.24, 0.35, 0.16],
        [Math.PI * 0.12, Math.PI * 0.88, 1.09, 0.4, 0.035],
      ] as const) {
        const g = ctx.createLinearGradient(-radius * 1.3, 0, radius * 1.3, 0);
        g.addColorStop(0, "rgba(255,143,214,0)");
        g.addColorStop(0.3, `rgba(255,143,214,${staerke * 0.7 * sog * puls})`);
        g.addColorStop(0.55, `rgba(255,240,190,${staerke * sog * puls})`);
        g.addColorStop(0.8, `rgba(255,143,214,${staerke * 0.6 * sog * puls})`);
        g.addColorStop(1, "rgba(255,143,214,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = radius * breiteLinie;
        ctx.shadowColor = "rgba(255, 143, 214, 0.8)";
        ctx.shadowBlur = radius * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, radius * abstand, von, bis);
        ctx.stroke();
      }
      ctx.restore();
    };

    let letzte = performance.now();
    let start = letzte;
    let rahmen = 0;

    const zeichne = (jetzt: number) => {
      const dt = Math.min(0.05, (jetzt - letzte) / 1000);
      letzte = jetzt;
      const zeit = (jetzt - start) / 1000;
      // Auftakt: alles kommt aus dem Schwarz, die Scheibe läuft an.
      const auftakt = ruhig ? 1 : Math.min(1, zeit / 3.2);
      const anlauf = auftakt * auftakt * (3 - 2 * auftakt);

      zeiger.x += (zeiger.zielX - zeiger.x) * Math.min(1, dt * 2);
      zeiger.y += (zeiger.zielY - zeiger.y) * Math.min(1, dt * 2);

      const mx = breite / 2 + zeiger.x * R * 0.12;
      const my = hoehe * (breite < 640 ? 0.4 : 0.42) + zeiger.y * R * 0.08;
      const atmen = 1 + 0.018 * Math.sin(zeit * 0.8);
      const radius = R * atmen;

      // Grund
      ctx.globalCompositeOperation = "source-over";
      const grund = ctx.createRadialGradient(mx, my, R * 0.5, mx, my, Math.max(breite, hoehe) * 0.85);
      grund.addColorStop(0, "#14082b");
      grund.addColorStop(0.45, "#0a0418");
      grund.addColorStop(1, "#020106");
      ctx.fillStyle = grund;
      ctx.fillRect(0, 0, breite, hoehe);

      // Sterne: werden langsam ins Zentrum gezogen, verblassen nah am Loch.
      ctx.globalCompositeOperation = "lighter";
      for (const s of sterne) {
        if (!ruhig) {
          const d = Math.hypot(s.x, s.y) + 0.0001;
          const zug = (0.004 + 0.02 / d) * sog * dt;
          s.x -= (s.x / d) * zug;
          s.y -= (s.y / d) * zug;
          if (d < 0.08) {
            const w = Math.random() * Math.PI * 2;
            s.x = Math.cos(w) * 1.2;
            s.y = Math.sin(w) * 1.2;
          }
        }
        const sx = mx + s.x * breite * 0.6 - zeiger.x * 14 * s.z;
        const sy = my + s.y * hoehe * 0.6 - zeiger.y * 14 * s.z;
        const nah = Math.min(1, Math.hypot(sx - mx, sy - my) / (R * 1.6));
        const a = (0.35 + 0.65 * s.z) * (0.55 + 0.45 * Math.sin(zeit * 2 + s.funkeln)) * nah * anlauf;
        ctx.fillStyle = `rgba(235, 225, 255, ${a})`;
        const g = 1.3 * s.z + 0.7;
        ctx.fillRect(sx - g / 2, sy - g / 2, g, g);
      }

      // Akkretionsscheibe: geneigt gesehen, hintere Hälfte vor dem Mond,
      // vordere danach — so liegt das Loch mitten in der Scheibe.
      const neigung = 0.27;
      const drehung = -0.21;
      const cosD = Math.cos(drehung);
      const sinD = Math.sin(drehung);
      // Punkt auf der Bahn: Winkel und Abstand → Bildschirm.
      const punkt = (winkel: number, r: number): [number, number] => {
        const x0 = Math.cos(winkel) * r * radius;
        const y0 = Math.sin(winkel) * r * radius * neigung;
        return [mx + x0 * cosD - y0 * sinD, my + x0 * sinD + y0 * cosD];
      };

      // Jedes Teilchen ist ein Schweif entlang seiner Bahn — innen länger und
      // heller, so dass die Scheibe als Wirbel aus Licht erscheint.
      const zeichneScheibe = (vorn: boolean) => {
        ctx.lineCap = "round";
        for (const t of teilchen) {
          const sinW = Math.sin(t.winkel);
          if (sinW > 0 !== vorn) continue;
          const anteil = Math.min(1, Math.max(0, (t.r - 1.18) / (3.4 - 1.18)));
          const [r, g, b] = farbeFuer(anteil);
          // Doppler-Glanz: die auf uns zukommende Seite leuchtet heller.
          const glanz = 0.55 + 0.45 * -Math.cos(t.winkel);
          const a = Math.min(1, t.helle * glanz * (1.15 - anteil * 0.7) * sog * anlauf);
          if (a < 0.02) continue;
          const schweif = 0.12 + 0.32 * (1 - anteil);
          ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
          ctx.lineWidth = t.groesse * (1.2 + (1 - anteil) * 1.1);
          ctx.beginPath();
          const [x0, y0] = punkt(t.winkel - schweif, t.r);
          ctx.moveTo(x0, y0);
          for (let s = 1; s <= 4; s++) {
            const [x, y] = punkt(t.winkel - schweif + (schweif * s) / 4, t.r);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      };

      // Schein unter der Scheibe: ein flacher, glühender Ring.
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(drehung);
      ctx.scale(1, neigung);
      const schein = ctx.createRadialGradient(0, 0, radius * 1.05, 0, 0, radius * 3.5);
      schein.addColorStop(0, `rgba(255, 214, 140, ${0.32 * sog * anlauf})`);
      schein.addColorStop(0.25, `rgba(255, 143, 214, ${0.2 * sog * anlauf})`);
      schein.addColorStop(0.6, `rgba(132, 103, 201, ${0.1 * sog * anlauf})`);
      schein.addColorStop(1, "rgba(132, 103, 201, 0)");
      ctx.fillStyle = schein;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.globalCompositeOperation = "lighter";

      zeichneScheibe(false);
      zeichneLinse(mx, my, radius, zeit);
      zeichneMond(mx, my, radius, zeit);
      zeichneScheibe(true);

      // Bewegen: Kepler-artig schneller innen, langsames Hineinstürzen.
      if (!ruhig) {
        for (let i = 0; i < teilchen.length; i++) {
          const t = teilchen[i];
          t.winkel += (t.tempo / Math.pow(t.r, 1.5)) * dt * 1.6 * (0.3 + 0.7 * anlauf) * (0.5 + 0.5 * sog);
          t.r -= dt * 0.035 * sog * (1.6 / t.r);
          if (t.r < 1.08) teilchen[i] = neuesTeilchen(true);
        }
        rahmen = requestAnimationFrame(zeichne);
      }
    };

    aufbauen();
    if (ruhig) {
      zeichne(performance.now());
    } else {
      rahmen = requestAnimationFrame((t) => {
        letzte = t;
        start = t;
        zeichne(t);
      });
    }

    const groesse = () => {
      aufbauen();
      if (ruhig) zeichne(performance.now());
    };
    window.addEventListener("resize", groesse);
    window.addEventListener("pointermove", zeigerBewegt);
    return () => {
      cancelAnimationFrame(rahmen);
      window.removeEventListener("resize", groesse);
      window.removeEventListener("pointermove", zeigerBewegt);
    };
  }, []);

  return <canvas ref={leinwand} aria-hidden="true" style={{ position: "fixed", inset: 0, display: "block" }} />;
}
