/**
 * Der gefrorene Mond (Black Ice, 15.12.2026): das Motiv vom Plakat für die
 * Startseite, wo in Violett-Nacht die Sichel steht. Gelber Vollmond mit
 * Raureif, eisigem Lichtring und Zapfen an der Unterkante. Reines SVG,
 * keine Bewegung — im Teaser bewegt er sich (`SchwarzesLochEis`), hier
 * steht er hinter Text und soll nicht ablenken.
 */

const ZAPFEN = [
  [-48, 0.7, 16], [-38, 0.9, 26], [-28, 0.75, 18], [-18, 1, 34], [-8, 0.8, 22],
  [2, 1, 40], [12, 0.85, 24], [22, 1, 32], [32, 0.8, 20], [42, 0.9, 28], [52, 0.7, 15],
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
        <linearGradient id="eisMondZapfen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe9ff" />
          <stop offset="1" stopColor="#b9a3f5" stopOpacity="0.35" />
        </linearGradient>
        <radialGradient id="eisMondSchein" r="0.5">
          <stop offset="0.55" stopColor="#ffe14a" stopOpacity="0.35" />
          <stop offset="0.75" stopColor="#b69cff" stopOpacity="0.18" />
          <stop offset="1" stopColor="#b69cff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="150" fill="url(#eisMondSchein)" />
      <circle r="100" fill="url(#eisMondLicht)" />
      <g fill="#ffffff" opacity="0.7">
        {REIF.map((p, i) => (
          <circle key={i} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r={p.r} />
        ))}
      </g>
      <circle r="104" fill="none" stroke="#e1d7ff" strokeOpacity="0.75" strokeWidth="3" />
      <g fill="url(#eisMondZapfen)" stroke="#ff6fcf" strokeOpacity="0.6" strokeWidth="1">
        {ZAPFEN.map(([x, b, l]) => {
          const y = Math.sqrt(100 * 100 - x * x) - 3;
          const w = 7 * b;
          return <path key={x} d={`M${x - w} ${y.toFixed(1)} Q${x - w * 0.2} ${(y + l * 0.6).toFixed(1)} ${x} ${(y + l).toFixed(1)} Q${x + w * 0.2} ${(y + l * 0.6).toFixed(1)} ${x + w} ${y.toFixed(1)} Z`} />;
        })}
      </g>
    </svg>
  );
}
