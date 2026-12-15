import { useId } from "react";

/**
 * Schriftzug im Black-Ice-Look (15.12.2026): Unbounded 900 mit echter
 * Eistextur (public/blackice/eis-textur.webp), Raureif und rosa-violetter
 * Kante. Skaliert mit der Breite, die ihm der Aufrufer gibt.
 *
 * Ohne Eiszapfen: Sie waren drin (feine echte Zapfen unter jedem Wort) und
 * sind auf Wunsch wieder raus (15.12.). Die letzte Fassung mit Zapfen steht
 * in Commit 22564a5.
 *
 * Zwei Größen:
 * - `gross` für Titel (BLACK ICE): wenige, breite Buchstaben.
 * - `klein` für lange Zeilen (SEE YOU NEXT YEAR).
 *
 * `breite` ist die Textlänge im viewBox (1200 breit). Lange Texte füllen ihn
 * (Standard 1150); kurze Wörter bekommen weniger, sonst würden die Abstände
 * zwischen den Buchstaben auseinandergezogen. Es werden nur Abstände
 * angepasst, nie die Buchstaben gequetscht (`lengthAdjust="spacing"`).
 */

// viewBox endet knapp unter der rosa-violetten Kante; der weiche Schein
// darunter darf über den Rand (overflow: visible).
const ART = {
  gross: { viewBox: "0 80 1200 175", y: 215, schrift: 162, kante: [7, 10, 14, 19], weich: 18 },
  klein: { viewBox: "0 30 1200 100", y: 112, schrift: 86, kante: [3, 4, 6, 8], weich: 10 },
} as const;
const LUECKE = " ";

export function EisSchrift({
  text,
  groesse = "gross",
  breite = 1150,
  className,
  style,
}: {
  text: string;
  groesse?: keyof typeof ART;
  breite?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const id = useId().replace(/:/g, "");
  const a = ART[groesse];
  // Unbounded hat ein schmales Leerzeichen — mit einem Halbgeviert liest
  // sich „BLACK ICE“ nicht als „BLACKICE“.
  const inhalt = text.replace(/ /g, LUECKE);
  const schrift = {
    x: 600,
    textAnchor: "middle" as const,
    textLength: breite,
    lengthAdjust: "spacing" as const,
    fontSize: a.schrift,
    style: { fontFamily: "var(--font-unbounded), sans-serif", fontWeight: 900 },
  };

  return (
    <svg
      viewBox={a.viewBox}
      role="img"
      aria-label={text}
      className={className}
      style={{ display: "block", width: "100%", height: "auto", overflow: "visible", ...style }}
    >
      <defs>
        <pattern id={`${id}e`} patternUnits="userSpaceOnUse" width="420" height="420">
          <image href="/blackice/eis-textur.webp" width="420" height="420" />
        </pattern>
        {/* Nach unten etwas kälter, damit die helle Textur Tiefe bekommt */}
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".35" stopColor="#b69cff" stopOpacity="0" />
          <stop offset="1" stopColor="#8f73f0" stopOpacity=".45" />
        </linearGradient>
        <filter id={`${id}f`} x="-6%" y="-30%" width="114%" height="190%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves={3} seed={11} result="w" />
          <feColorMatrix in="w" type="matrix" values="0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .85  0 0 0 2.2 -1.05" result="s" />
          <feComposite in="s" in2="SourceAlpha" operator="in" result="sIn" />
          <feTurbulence type="fractalNoise" baseFrequency="0.25" numOctaves={2} seed={4} result="k" />
          <feColorMatrix in="k" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 3 -1.75" result="r" />
          <feComposite in="r" in2="SourceAlpha" operator="in" result="rIn" />
          <feMerge result="eis">
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="sIn" />
            <feMergeNode in="rIn" />
          </feMerge>
          <feFlood floodColor="#ff6fcf" />
          <feComposite in2="SourceAlpha" operator="in" />
          <feOffset dx={-a.kante[0]} dy={a.kante[1]} result="rosa" />
          <feFlood floodColor="#4c1d95" />
          <feComposite in2="SourceAlpha" operator="in" />
          <feOffset dx={-a.kante[2]} dy={a.kante[3]} result="violett" />
          <feGaussianBlur in="SourceAlpha" stdDeviation={a.weich} result="b" />
          <feFlood floodColor="#07021a" floodOpacity=".7" />
          <feComposite in2="b" operator="in" result="glanz" />
          <feMerge>
            <feMergeNode in="glanz" />
            <feMergeNode in="violett" />
            <feMergeNode in="rosa" />
            <feMergeNode in="eis" />
          </feMerge>
        </filter>
      </defs>
      <text {...schrift} y={a.y} fill={`url(#${id}e)`} filter={`url(#${id}f)`} aria-hidden="true">
        {inhalt}
      </text>
      <text {...schrift} y={a.y} fill={`url(#${id}t)`} aria-hidden="true">
        {inhalt}
      </text>
    </svg>
  );
}
