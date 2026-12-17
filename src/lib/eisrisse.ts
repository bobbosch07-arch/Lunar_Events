/**
 * Eisrisse (Black Ice, 16.12.2026): feine, verzweigte Sprünge von einem
 * Einschlagpunkt aus, und die Scherben, in die das Eis dabei zerfällt.
 *
 * Aufbau wie bei echtem Eis oder Glas: Hauptrisse laufen strahlenförmig vom
 * Einschlag nach außen, Ringrisse verbinden benachbarte Hauptrisse, dazu
 * Haarrisse, die seitlich abzweigen. Die Scherben sind genau die Flächen
 * zwischen Haupt- und Ringrissen, deshalb passen Risse und Scherben
 * zusammen.
 *
 * Reine Rechnung ohne DOM. Gleicher `seed` ergibt dieselben Risse.
 * Benutzt von EisBruch (Knöpfe). Die Gletscherspalte brauchte sie bis
 * 17.12.2026 für ihre Eisdecke.
 */

export type Punkt = readonly [number, number];

export type Riss = {
  punkte: Punkt[];
  /** Ab welchem Wachstum (0 bis 1) der Riss zu laufen beginnt */
  ab: number;
  /** Wie viel Wachstum er braucht, bis er ganz da ist */
  dauer: number;
  art: "haupt" | "ring" | "haar";
};

export type Scherbe = {
  punkte: Punkt[];
  mitte: Punkt;
  /** Abstand der Mitte vom Einschlag */
  abstand: number;
};

/** Kleiner Zufallsgenerator mit Startwert (mulberry32) */
export function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function eisRisse({
  breite,
  hoehe,
  x,
  y,
  strahlen = 10,
  ringe = 5,
  haar = 3,
  seed = 7,
  reichweite,
}: {
  breite: number;
  hoehe: number;
  /** Einschlag */
  x: number;
  y: number;
  /** Zahl der Hauptrisse */
  strahlen?: number;
  /** Zahl der Ringe, auf denen Ringrisse liegen können (der äußerste schließt nur) */
  ringe?: number;
  /** Haarrisse je Hauptriss */
  haar?: number;
  seed?: number;
  /** Wie weit die Hauptrisse reichen. Ohne Angabe bis über alle Ecken hinaus. */
  reichweite?: number;
}): { risse: Riss[]; scherben: Scherbe[]; reichweite: number } {
  const z = zufall(seed);
  const n = Math.max(3, Math.round(strahlen));
  const k = Math.max(2, Math.round(ringe));
  const ecke = Math.max(
    Math.hypot(x, y),
    Math.hypot(breite - x, y),
    Math.hypot(x, hoehe - y),
    Math.hypot(breite - x, hoehe - y),
  );
  // Der äußerste Ring ist ein Vieleck; damit keine Ecke der Fläche
  // außerhalb aller Scherben liegt, reicht er etwas weiter.
  const weit = reichweite ?? ((ecke + 24) / Math.cos(Math.PI / n)) * 1.04;
  const radien = [0, ...Array.from({ length: k }, (_, i) => weit * Math.pow((i + 1) / k, 1.45))];

  const um = (w: number, r: number): Punkt => [x + Math.cos(w) * r, y + Math.sin(w) * r];

  // Hauptrisse: Winkel gleichmäßig verteilt, je etwas verschoben
  const versatz = z() * Math.PI * 2;
  const winkel = Array.from({ length: n }, (_, i) => versatz + ((i + (z() - 0.5) * 0.55) / n) * Math.PI * 2);

  // Punkte je Hauptriss: Einschlag, dann je Ring ein Zwischenknick und der Ringpunkt
  const strahl: Punkt[][] = winkel.map((w) => {
    const pkt: Punkt[] = [[x, y]];
    for (let r = 1; r <= k; r++) {
      const mitte = (radien[r - 1] + radien[r]) / 2;
      pkt.push(um(w + (z() - 0.5) * 0.2, mitte));
      pkt.push(um(w + (z() - 0.5) * 0.1, radien[r]));
    }
    return pkt;
  });

  // Ringknicke zwischen zwei Hauptrissen (für Riss und Scherbe derselbe Punkt)
  const ringKnick: Punkt[][] = winkel.map((w, i) => {
    const naechster = i === n - 1 ? winkel[0] + Math.PI * 2 : winkel[i + 1];
    return radien.map((r, ri) =>
      ri === 0 ? ([x, y] as Punkt) : um((w + naechster) / 2 + (z() - 0.5) * 0.12 * (naechster - w), r * (1 + (z() - 0.5) * 0.12)),
    );
  });

  const risse: Riss[] = [];

  // Hauptrisse, unterschiedlich schnell
  strahl.forEach((pkt) => risse.push({ punkte: pkt, ab: 0, dauer: 0.82 + z() * 0.18, art: "haupt" }));

  // Ringrisse: innen häufiger (das Spinnennetz am Einschlag), außen seltener
  const gerissen: number[][] = winkel.map((_, i) => {
    const liste: number[] = [];
    for (let r = 1; r < k; r++) {
      const chance = r === 1 ? 0.75 : r === 2 ? 0.6 : 0.45;
      if (z() < chance) {
        liste.push(r);
        const a = strahl[i][2 * r];
        const b = strahl[(i + 1) % n][2 * r];
        const pkt: Punkt[] = z() < 0.5 ? [a, ringKnick[i][r], b] : [b, ringKnick[i][r], a];
        risse.push({ punkte: pkt, ab: (radien[r] / weit) * 0.95, dauer: 0.1, art: "ring" });
      }
    }
    return liste;
  });

  // Haarrisse: zweigen schräg von den Hauptrissen ab, manchmal noch einmal
  const haarriss = (von: Punkt, w: number, laenge: number, ab: number, tiefe: number) => {
    const pkt: Punkt[] = [von];
    const stuecke = 2 + Math.floor(z() * 2);
    let [px, py] = von;
    let richtung = w;
    for (let s = 0; s < stuecke; s++) {
      richtung += (z() - 0.5) * 0.7;
      px += (Math.cos(richtung) * laenge) / stuecke;
      py += (Math.sin(richtung) * laenge) / stuecke;
      pkt.push([px, py]);
    }
    risse.push({ punkte: pkt, ab, dauer: 0.07 + z() * 0.06, art: "haar" });
    if (tiefe > 0 && z() < 0.45) {
      const mitte = pkt[1];
      haarriss(mitte, richtung + (z() < 0.5 ? -1 : 1) * (0.5 + z() * 0.5), laenge * 0.5, ab + 0.04, tiefe - 1);
    }
  };
  strahl.forEach((pkt, i) => {
    for (let h = 0; h < haar; h++) {
      const stelle = 1 + Math.floor(z() * (pkt.length - 2));
      const t = z();
      const a = pkt[stelle];
      const b = pkt[stelle + 1];
      const von: Punkt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      const r = Math.hypot(von[0] - x, von[1] - y);
      const seite = z() < 0.5 ? -1 : 1;
      haarriss(von, winkel[i] + seite * (0.45 + z() * 0.6), 10 + z() * (24 + r * 0.14), (r / weit) * 0.95, 1);
    }
  });

  // Splitter direkt am Einschlag: winzige Bögen
  for (let i = 0; i < n; i++) {
    if (z() < 0.5) continue;
    const r = radien[1] * (0.25 + z() * 0.3);
    const w = winkel[i] + (z() - 0.5) * 0.3;
    const spanne = ((Math.PI * 2) / n) * (0.5 + z() * 0.5);
    risse.push({ punkte: [um(w, r), um(w + spanne / 2, r * 1.08), um(w + spanne, r)], ab: 0.02, dauer: 0.05, art: "haar" });
  }

  // Scherben: die Flächen zwischen zwei Hauptrissen und zwei gerissenen Ringen
  const scherben: Scherbe[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const grenzen = [0, ...gerissen[i], k];
    for (let g = 0; g < grenzen.length - 1; g++) {
      const a = grenzen[g];
      const b = grenzen[g + 1];
      const pkt: Punkt[] = [];
      for (let p = 2 * a; p <= 2 * b; p++) pkt.push(strahl[i][p]);
      if (b < k) pkt.push(ringKnick[i][b]);
      for (let p = 2 * b; p >= 2 * a; p--) {
        if (a === 0 && p === 0) break; // Einschlag steht schon vorn
        pkt.push(strahl[j][p]);
      }
      if (a > 0) pkt.push(ringKnick[i][a]);
      const mx = pkt.reduce((s, q) => s + q[0], 0) / pkt.length;
      const my = pkt.reduce((s, q) => s + q[1], 0) / pkt.length;
      scherben.push({ punkte: pkt, mitte: [mx, my], abstand: Math.hypot(mx - x, my - y) });
    }
  }

  return { risse, scherben, reichweite: weit };
}

/** SVG-Pfad aus Punkten */
export function rissPfad(punkte: readonly Punkt[]): string {
  return punkte.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`).join(" ");
}
