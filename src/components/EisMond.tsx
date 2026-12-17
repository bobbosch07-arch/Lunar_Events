/**
 * Der gefrorene Mond (Black Ice, 15.12.2026): das Motiv vom Plakat für die
 * Startseite, wo in Violett-Nacht die Sichel steht. Gelber Vollmond mit
 * Raureif (seit 17.12. mit derselben Eisschicht wie Knöpfe), eisigem Lichtring und echten Zapfen an der Unterkante. SVG,
 * keine Bewegung — im Teaser bewegt er sich (`SchwarzesLochEis`), hier
 * steht er hinter Text und soll nicht ablenken.
 */

// Echte Zapfengruppen (public/blackice/zapfen-gruppe-N.webp) entlang der
// Unterkante: x-Mitte, Gruppe, Breite. Seitenverhältnis je Bild.
const ZAPFEN = [
  [-62, 1, 21, 568 / 392],
  [-36, 2, 27, 548 / 496],
  [-8, 3, 21, 600 / 378],
  [18, 4, 23, 600 / 458],
  [44, 1, 21, 568 / 392],
  [68, 2, 20, 548 / 496],
] as const;

const REIF = Array.from({ length: 46 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const d = Math.sqrt((i + 0.5) / 46) * 86;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.6 + ((i * 7) % 5) * 0.35 };
});

export function EisMond({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-120 -120 240 270" aria-hidden="true" style={{ pointerEvents: "none", overflow: "visible" }}>
      <defs>
        <radialGradient id="eisMondLicht" cx="0.68" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="0.45" stopColor="#ffe14a" />
          <stop offset="1" stopColor="#d9a800" />
        </radialGradient>
        <radialGradient id="eisMondSchein" r="0.5">
          <stop offset="0.55" stopColor="#ffe14a" stopOpacity="0.35" />
          <stop offset="0.75" stopColor="#5fe0e6" stopOpacity="0.16" />
          <stop offset="1" stopColor="#5fe0e6" stopOpacity="0" />
        </radialGradient>
        {/* Eisschicht über dem Gelb (17.12.2026), wie auf Knöpfen und Karten:
            kühler Schleier, glattes Eis, Raureif, zum Rand hin dichter. */}
        <clipPath id="eisMondKreis">
          <circle r="100" />
        </clipPath>
        <linearGradient id="eisMondKalt" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#eaf6ff" stopOpacity="0.26" />
          <stop offset="0.55" stopColor="#5fe0e6" stopOpacity="0.12" />
          <stop offset="1" stopColor="#eaf6ff" stopOpacity="0.22" />
        </linearGradient>
        <radialGradient id="eisMondRand" r="0.5">
          <stop offset="0.62" stopColor="#eaf6ff" stopOpacity="0" />
          <stop offset="1" stopColor="#eaf6ff" stopOpacity="0.55" />
        </radialGradient>
        <pattern id="eisMondGlanz" patternUnits="userSpaceOnUse" width="150" height="150">
          <image href="/blackice/eis-glanz.webp" width="150" height="150" />
        </pattern>
        <pattern id="eisMondFrost" patternUnits="userSpaceOnUse" width="120" height="120">
          <image href="/blackice/frost-flaeche.webp" width="120" height="120" />
        </pattern>
      </defs>
      <circle r="150" fill="url(#eisMondSchein)" />
      <circle r="100" fill="url(#eisMondLicht)" />
      <g clipPath="url(#eisMondKreis)">
        <rect x="-100" y="-100" width="200" height="200" fill="url(#eisMondKalt)" />
        <rect x="-100" y="-100" width="200" height="200" fill="url(#eisMondGlanz)" />
        <rect x="-100" y="-100" width="200" height="200" fill="url(#eisMondFrost)" />
        <circle r="100" fill="url(#eisMondRand)" />
      </g>
      <g fill="#ffffff" opacity="0.7">
        {REIF.map((p, i) => (
          <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r} />
        ))}
      </g>
      <circle r="104" fill="none" stroke="#e1d7ff" strokeOpacity="0.75" strokeWidth="3" />
      {ZAPFEN.map(([x, gruppe, breite, seite]) => {
        // Oberkante knapp innerhalb des Rings, gedreht wie die Rundung
        const y = Math.sqrt(104 * 104 - x * x) - 7;
        const winkel = (-Math.atan2(x, y) * 180) / Math.PI;
        return (
          <image
            key={x}
            href={`/blackice/zapfen-gruppe-${gruppe}.webp`}
            x={-breite / 2}
            y={0}
            width={breite}
            height={breite * seite}
            transform={`translate(${x} ${y.toFixed(1)}) rotate(${winkel.toFixed(1)})`}
          />
        );
      })}
    </svg>
  );
}
