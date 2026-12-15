import { useId } from "react";
import { ZAPFEN_GROSS, ZAPFEN_KLEIN } from "./eiszapfen";

/**
 * Schriftzug im Black-Ice-Look (15.12.2026): Unbounded 900 mit lila
 * Eistextur, Raureif, rosa-violetter Kante und Eiszapfen, die nur unter den
 * Buchstaben hängen. Alles als SVG-Filter, keine Bilder — skaliert mit der
 * Breite, die ihm der Aufrufer gibt.
 *
 * Zwei Größen, weil die Zapfen an eine Grundlinie gebunden sind:
 * - `gross` für Titel (BLACK ICE): wenige, breite Buchstaben.
 * - `klein` für lange Zeilen (SEE YOU NEXT YEAR).
 *
 * `breite` ist die Textlänge im viewBox (1200 breit). Lange Texte füllen ihn
 * (Standard 1150); kurze Wörter bekommen weniger, sonst würden die Abstände
 * zwischen den Buchstaben auseinandergezogen. Es werden nur Abstände
 * angepasst, nie die Buchstaben gequetscht (`lengthAdjust="spacing"`).
 */

const ART = {
  gross: { viewBox: "0 80 1200 250", y: 215, schrift: 162, zapfen: ZAPFEN_GROSS, kante: [7, 10, 14, 19], weich: 18 },
  klein: { viewBox: "0 30 1200 140", y: 112, schrift: 86, zapfen: ZAPFEN_KLEIN, kante: [3, 4, 6, 8], weich: 10 },
} as const;

export function EisSchrift({
  text,
  groesse = "gross",
  breite = 1150,
  zapfen = true,
  className,
  style,
}: {
  text: string;
  groesse?: keyof typeof ART;
  breite?: number;
  zapfen?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const id = useId().replace(/:/g, "");
  const a = ART[groesse];
  // Unbounded hat ein schmales Leerzeichen — mit einem Halbgeviert liest
  // sich „BLACK ICE“ nicht als „BLACKICE“.
  const inhalt = text.replace(/ /g, " ");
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
        <linearGradient id={`${id}e`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".4" stopColor="#ece6ff" />
          <stop offset="1" stopColor="#a48bf0" />
        </linearGradient>
        <linearGradient id={`${id}z`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#efe9ff" />
          <stop offset="1" stopColor="#b9a3f5" stopOpacity=".55" />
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
          <feFlood floodColor="#b69cff" floodOpacity=".55" />
          <feComposite in2="b" operator="in" result="glanz" />
          <feMerge>
            <feMergeNode in="glanz" />
            <feMergeNode in="violett" />
            <feMergeNode in="rosa" />
            <feMergeNode in="eis" />
          </feMerge>
        </filter>
        {zapfen ? (
          // Die Schrift, nach unten verschoben: Zapfen nur unter Buchstaben.
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="400">
            {[0, 60, 115].map((dy) => (
              <text key={dy} {...schrift} y={a.y + dy} fill="#fff">
                {inhalt}
              </text>
            ))}
          </mask>
        ) : null}
      </defs>
      {zapfen ? (
        <g filter={`url(#${id}f)`}>
          <g mask={`url(#${id}m)`} fill={`url(#${id}z)`}>
            {a.zapfen.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        </g>
      ) : null}
      <text {...schrift} y={a.y} fill={`url(#${id}e)`} filter={`url(#${id}f)`} aria-hidden="true">
        {inhalt}
      </text>
    </svg>
  );
}
