"use client";

import { useEffect, useRef } from "react";
import { mondFuellung } from "./SchwarzesLoch";

/**
 * Das schwarze Loch im Black-Ice-Look (15.12.2026), Gegenstück zu
 * `SchwarzesLoch`: derselbe Mond, der sich vom 12.11. bis zum 15.01. füllt
 * (`mondFuellung`), aber gefroren — Raureif auf der Sichel, Eiszapfen an der
 * Unterkante, eisiger Lichtring. Statt der warmen Scheibe ein Wirbel aus
 * Eissplittern, dazu Schnee, den das Loch einsaugt, und violetter Nebel.
 *
 * Wartet, bis die Fläche eine Größe hat (beim Start oft 0 × 0), und ein
 * einzelnes Bild, das scheitert, hält die Schleife nicht an. Bei „Bewegung
 * reduzieren“ ein Standbild. Hinter der Leinwand liegt ein fester Mond als
 * Rückfall, falls das Skript nicht läuft (`see-you/page.tsx`).
 */

type Teilchen = { r: number; w: number; v: number; g: number; h: number };
type Flocke = { x: number; y: number; r: number; vy: number; drift: number; a: number };
type Stern = { x: number; y: number; z: number; p: number };
type Reif = { a: number; d: number; r: number };

const STUFEN = [
  [255, 255, 255],
  [233, 226, 255],
  [207, 198, 255],
  [255, 143, 214],
  [143, 106, 224],
] as const;

function farbe(t: number): number[] {
  const p = Math.min(0.999, Math.max(0, t)) * (STUFEN.length - 1);
  const i = Math.floor(p);
  const k = p - i;
  return [0, 1, 2].map((j) => Math.round(STUFEN[i][j] + (STUFEN[i + 1][j] - STUFEN[i][j]) * k));
}

export function SchwarzesLochEis({ mondHoehe = 0.42 }: { mondHoehe?: number }) {
  const leinwand = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = leinwand.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;

    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const f = mondFuellung();
    const sog = 1 - f * 0.6;
    let B = 0;
    let H = 0;
    let R = 80;
    let teilchen: Teilchen[] = [];
    let flocken: Flocke[] = [];
    let sterne: Stern[] = [];
    let reif: Reif[] = [];
    let nebel: HTMLCanvasElement | null = null;
    let aus = false;
    let rahmen = 0;

    const neuesTeilchen = (aussen: boolean): Teilchen => ({
      r: aussen ? 3.4 - Math.random() * 0.3 : 1.18 + Math.pow(Math.random(), 1.6) * 2.2,
      w: Math.random() * Math.PI * 2,
      v: 0.55 + Math.random() * 0.25,
      g: 0.6 + Math.random() * 1.3,
      h: 0.45 + Math.random() * 0.55,
    });
    const neueFlocke = (oben: boolean): Flocke => ({
      x: Math.random() * B,
      y: oben ? -10 - Math.random() * H * 0.3 : Math.random() * H,
      r: 0.8 + Math.random() * 2.2,
      vy: 14 + Math.random() * 26,
      drift: Math.random() * Math.PI * 2,
      a: 0.4 + Math.random() * 0.6,
    });

    const nebelMalen = () => {
      nebel = document.createElement("canvas");
      nebel.width = Math.round(B * 1.2);
      nebel.height = Math.round(H * 1.2);
      const n = nebel.getContext("2d");
      if (!n) return;
      for (let i = 0; i < 70; i++) {
        const amRand = Math.random() < 0.75;
        const x = amRand
          ? (Math.random() < 0.5 ? Math.random() * 0.3 : 0.7 + Math.random() * 0.3) * nebel.width
          : Math.random() * nebel.width;
        const y = Math.random() * nebel.height;
        const r = (0.12 + Math.random() * 0.25) * Math.max(B, H);
        const g = n.createRadialGradient(x, y, 0, x, y, r);
        const lila = Math.random() < 0.5 ? "170, 140, 240" : "120, 80, 200";
        g.addColorStop(0, `rgba(${lila}, ${0.025 + Math.random() * 0.045})`);
        g.addColorStop(1, `rgba(${lila}, 0)`);
        n.fillStyle = g;
        n.fillRect(0, 0, nebel.width, nebel.height);
      }
    };

    const aufbauen = (): boolean => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      B = c.clientWidth;
      H = c.clientHeight;
      if (!B || !H) return false;
      c.width = Math.round(B * dpr);
      c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R = Math.max(52, Math.min(B, H) * (B < 640 ? 0.19 : 0.12));
      const viele = B * H > 900_000;
      teilchen = Array.from({ length: viele ? 1000 : 600 }, () => neuesTeilchen(false));
      flocken = Array.from({ length: viele ? 170 : 100 }, () => neueFlocke(false));
      sterne = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), z: 0.2 + Math.random() * 0.8, p: Math.random() * 6.3 }));
      reif = Array.from({ length: 70 }, () => ({ a: Math.random() * 6.3, d: Math.sqrt(Math.random()) * 0.96, r: 0.4 + Math.random() * 1.3 }));
      nebelMalen();
      return true;
    };

    const punkt = (mx: number, my: number, rad: number, w: number, r: number): [number, number] => {
      const x0 = Math.cos(w) * r * rad;
      const y0 = Math.sin(w) * r * rad * 0.27;
      const cd = Math.cos(-0.21);
      const sd = Math.sin(-0.21);
      return [mx + x0 * cd - y0 * sd, my + x0 * sd + y0 * cd];
    };

    const scheibe = (mx: number, my: number, rad: number, vorn: boolean, an: number) => {
      ctx.lineCap = "round";
      for (const t of teilchen) {
        if (Math.sin(t.w) > 0 !== vorn) continue;
        const anteil = Math.min(1, Math.max(0, (t.r - 1.18) / 2.22));
        const [r, g, b] = farbe(anteil);
        const glanz = 0.55 + 0.45 * -Math.cos(t.w);
        const a = Math.min(1, t.h * glanz * (1.15 - anteil * 0.6) * sog * an);
        if (a < 0.02) continue;
        const schweif = 0.1 + 0.28 * (1 - anteil);
        ctx.strokeStyle = `rgba(${r},${g},${b},${a})`;
        ctx.lineWidth = t.g * (1.1 + (1 - anteil));
        ctx.beginPath();
        const [x0, y0] = punkt(mx, my, rad, t.w - schweif, t.r);
        ctx.moveTo(x0, y0);
        for (let s = 1; s <= 4; s++) {
          const [x, y] = punkt(mx, my, rad, t.w - schweif + (schweif * s) / 4, t.r);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const zapfenAmMond = (mx: number, my: number, rad: number) => {
      ctx.save();
      for (let i = 0; i < 13; i++) {
        const phi = ((40 + i * 8.5) * Math.PI) / 180;
        const px = mx + Math.cos(phi) * rad * 0.97;
        const py = my + Math.sin(phi) * rad * 0.97;
        const bw = rad * (0.06 + ((i * 37) % 7) / 100);
        const l = rad * (i % 2 ? 0.16 + ((i * 13) % 5) / 40 : 0.3 + ((i * 7) % 4) / 30);
        const g = ctx.createLinearGradient(0, py, 0, py + l);
        g.addColorStop(0, "rgba(239,233,255,.95)");
        g.addColorStop(1, "rgba(185,163,245,.15)");
        ctx.fillStyle = g;
        ctx.strokeStyle = "rgba(255,111,207,.7)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - bw / 2, py);
        ctx.quadraticCurveTo(px - bw * 0.15, py + l * 0.6, px, py + l);
        ctx.quadraticCurveTo(px + bw * 0.15, py + l * 0.6, px + bw / 2, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    const mond = (mx: number, my: number, rad: number, zeit: number) => {
      ctx.save();
      // Deckend: im Modus „lighter“ verdeckte Schwarz nichts.
      ctx.globalCompositeOperation = "source-over";
      ctx.translate(mx, my);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = "#04020a";
      ctx.fill();
      if (f > 0.002) {
        ctx.save();
        ctx.shadowColor = `rgba(255,225,74,${0.25 + f * 0.5})`;
        ctx.shadowBlur = rad * (0.25 + f * 0.8);
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.arc(0, 0, rad, -Math.PI / 2, Math.PI / 2, false);
        const rx = Math.abs(1 - 2 * f) * rad;
        if (f < 0.5) ctx.ellipse(0, 0, rx, rad, 0, Math.PI / 2, -Math.PI / 2, true);
        else ctx.ellipse(0, 0, rx, rad, 0, Math.PI / 2, (3 * Math.PI) / 2, false);
        ctx.closePath();
        const licht = ctx.createRadialGradient(rad * 0.35, -rad * 0.3, rad * 0.1, 0, 0, rad * 1.05);
        licht.addColorStop(0, "#fffbe0");
        licht.addColorStop(0.45, "#ffe14a");
        licht.addColorStop(1, "#d9a800");
        ctx.fillStyle = licht;
        ctx.fill();
        ctx.restore();
        // Raureif, nur auf dem beleuchteten Teil
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "rgba(255,255,255,.75)";
        for (const q of reif) {
          ctx.beginPath();
          ctx.arc(Math.cos(q.a) * q.d * rad, Math.sin(q.a) * q.d * rad, q.r, 0, 6.3);
          ctx.fill();
        }
        ctx.restore();
      }
      const puls = 0.75 + 0.25 * Math.sin(zeit * 1.3);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineWidth = Math.max(1.4, rad * 0.04);
      ctx.strokeStyle = `rgba(225,215,255,${0.7 * sog * puls})`;
      ctx.shadowColor = "rgba(207,198,255,.95)";
      ctx.shadowBlur = rad * 0.4;
      ctx.beginPath();
      ctx.arc(0, 0, rad * 1.035, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const linse = (mx: number, my: number, rad: number, zeit: number) => {
      ctx.save();
      ctx.translate(mx, my);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const puls = 0.85 + 0.15 * Math.sin(zeit * 0.9 + 1);
      for (const [von, bis, abstand, staerke, breite] of [
        [Math.PI * 1.04, Math.PI * 1.96, 1.13, 0.85, 0.085],
        [Math.PI * 1.1, Math.PI * 1.9, 1.24, 0.3, 0.16],
      ]) {
        const g = ctx.createLinearGradient(-rad * 1.3, 0, rad * 1.3, 0);
        g.addColorStop(0, "rgba(207,198,255,0)");
        g.addColorStop(0.5, `rgba(255,255,255,${staerke * sog * puls})`);
        g.addColorStop(1, "rgba(207,198,255,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = rad * breite;
        ctx.shadowColor = "rgba(255,143,214,.7)";
        ctx.shadowBlur = rad * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, rad * abstand, von, bis);
        ctx.stroke();
      }
      ctx.restore();
    };

    let start = performance.now();
    let letzte = start;

    const bild = (jetzt: number) => {
      const dt = Math.min(0.05, (jetzt - letzte) / 1000);
      letzte = jetzt;
      const zeit = (jetzt - start) / 1000;
      let an = ruhig ? 1 : Math.min(1, zeit / 3);
      an = an * an * (3 - 2 * an);
      const mx = B / 2;
      const my = H * mondHoehe;
      const rad = R * (1 + 0.018 * Math.sin(zeit * 0.8));

      ctx.globalCompositeOperation = "source-over";
      const grund = ctx.createRadialGradient(mx, my, R * 0.5, mx, my, Math.max(B, H) * 0.85);
      // Halb durchsichtig, damit der Gletscher dahinter durchscheint; das
      // Loch selbst bleibt deckend.
      grund.addColorStop(0, "rgba(12, 4, 36, 0.3)");
      grund.addColorStop(0.5, "rgba(9, 3, 30, 0.42)");
      grund.addColorStop(1, "rgba(5, 1, 18, 0.62)");
      ctx.clearRect(0, 0, B, H);
      ctx.fillStyle = grund;
      ctx.fillRect(0, 0, B, H);
      if (nebel && nebel.width && nebel.height) {
        ctx.drawImage(nebel, -B * 0.1 + Math.sin(zeit * 0.03) * B * 0.05, -H * 0.1 + Math.cos(zeit * 0.025) * H * 0.03);
      }

      ctx.globalCompositeOperation = "lighter";
      for (const st of sterne) {
        ctx.fillStyle = `rgba(235,228,255,${(0.25 + 0.6 * st.z) * (0.55 + 0.45 * Math.sin(zeit * 2 + st.p)) * an})`;
        ctx.fillRect(st.x * B, st.y * H, st.z * 1.4 + 0.5, st.z * 1.4 + 0.5);
      }

      // Schein unter der Scheibe: ein flacher, kalter Ring.
      const schein = ctx.createRadialGradient(mx, my, rad, mx, my, rad * 3.4);
      schein.addColorStop(0, `rgba(225,215,255,${0.22 * sog * an})`);
      schein.addColorStop(0.4, `rgba(255,143,214,${0.1 * sog * an})`);
      schein.addColorStop(1, "rgba(120,80,200,0)");
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(-0.21);
      ctx.scale(1, 0.27);
      ctx.translate(-mx, -my);
      ctx.fillStyle = schein;
      ctx.beginPath();
      ctx.arc(mx, my, rad * 3.4, 0, 6.3);
      ctx.fill();
      ctx.restore();

      scheibe(mx, my, rad, false, an);
      linse(mx, my, rad, zeit);
      zapfenAmMond(mx, my, rad);
      mond(mx, my, rad, zeit);
      ctx.globalCompositeOperation = "lighter";
      scheibe(mx, my, rad, true, an);

      // Schnee: fällt, wird nah am Loch in die Bahn gezogen und verschluckt.
      for (let k = 0; k < flocken.length; k++) {
        const fl = flocken[k];
        const dx = mx - fl.x;
        const dy = my - fl.y;
        const d = Math.hypot(dx, dy) + 0.001;
        if (!ruhig) {
          const zug = Math.max(0, 1 - d / (rad * 5)) * 160 * sog;
          fl.x += (Math.sin(zeit * 0.7 + fl.drift) * 10 + (dx / d) * zug - (dy / d) * zug * 0.8) * dt;
          fl.y += (fl.vy + (dy / d) * zug + (dx / d) * zug * 0.8) * dt;
          if (d < rad * 0.9 || fl.y > H + 10) flocken[k] = neueFlocke(true);
        }
        const nah = Math.min(1, d / (rad * 1.4));
        ctx.fillStyle = `rgba(245,240,255,${fl.a * nah * an})`;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, fl.r * nah, 0, 6.3);
        ctx.fill();
      }

      if (!ruhig) {
        for (let i = 0; i < teilchen.length; i++) {
          const t = teilchen[i];
          t.w += (t.v / Math.pow(t.r, 1.5)) * dt * 1.6 * (0.3 + 0.7 * an) * (0.5 + 0.5 * sog);
          t.r -= dt * 0.035 * sog * (1.6 / t.r);
          if (t.r < 1.08) teilchen[i] = neuesTeilchen(true);
        }
      }
    };

    const zeichne = (jetzt: number) => {
      if (aus) return;
      if (!B || !H) {
        if (aufbauen()) {
          start = jetzt;
          letzte = jetzt;
        } else {
          rahmen = requestAnimationFrame(zeichne);
          return;
        }
      }
      try {
        bild(jetzt);
      } catch {
        // Ein Bild darf scheitern, die Schleife läuft weiter.
      }
      if (!ruhig) rahmen = requestAnimationFrame(zeichne);
    };

    aufbauen();
    const beobachter = new ResizeObserver(() => {
      if (aufbauen() && ruhig) zeichne(performance.now());
    });
    beobachter.observe(c);
    rahmen = requestAnimationFrame((t) => {
      start = t;
      letzte = t;
      zeichne(t);
    });
    return () => {
      aus = true;
      cancelAnimationFrame(rahmen);
      beobachter.disconnect();
    };
  }, [mondHoehe]);

  return <canvas ref={leinwand} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />;
}
