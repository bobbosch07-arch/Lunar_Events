import { useId } from "react";

/**
 * Schriftzug im Black-Ice-Look: Unbounded 900 (unsere Schrift, nie eine
 * andere) aus dunklem, gesprungenem Eis mit heller Kante, links violett beleuchtet, rechts
 * golden, wie der Eisblock darüber. Echte Schrift in SVG: bleibt auf jeder
 * Breite scharf. Ohne Filter, damit das Handy ihn billig malt.
 *
 * `breite` ist die Textlänge im viewBox (1200 breit). Angepasst werden nur
 * die Abstände, nie die Buchstaben (`lengthAdjust="spacing"`).
 */
const ART = {
  gross: { viewBox: "0 0 1200 130", y: 124, schrift: 166, kante: 9 },
  klein: { viewBox: "0 0 1200 74", y: 69, schrift: 86, kante: 5 },
} as const;

export function EisSchrift({
  text,
  groesse = "gross",
  breite = 1180,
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
  // Unbounded hat ein schmales Leerzeichen: Mit einem Halbgeviert liest sich
  // „BLACK ICE“ nicht als „BLACKICE“.
  const inhalt = text.replace(/ /g, "\u2002");
  const schrift = {
    x: 600,
    y: a.y,
    textAnchor: "middle" as const,
    textLength: breite,
    lengthAdjust: "spacing" as const,
    fontSize: a.schrift,
    style: { fontFamily: "var(--font-unbounded), sans-serif", fontWeight: 900 },
    "aria-hidden": true,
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
        {/* Fertig gefärbtes Eis aus scripts/eisblock.py */}
        <pattern id={`${id}e`} patternUnits="userSpaceOnUse" width="1200" height="270">
          <image href="/blackice/eis-schrift.webp" width="1200" height="270" preserveAspectRatio="none" />
        </pattern>
        {/* Kante */}
        <linearGradient id={`${id}k`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1200" y2="0">
          <stop offset="0" stopColor="#a67dff" />
          <stop offset=".45" stopColor="#efe9f7" />
          <stop offset="1" stopColor="#f3c877" />
        </linearGradient>
      </defs>
      {/* Kante zuerst, Füllung darüber: Unbounded besteht innen aus
          überlappenden Formen, deren Linien sonst durch B, A, K und E liefen.
          Sichtbar bleibt die äußere Hälfte. */}
      <text {...schrift} fill="none" stroke={`url(#${id}k)`} strokeWidth={a.kante} strokeLinejoin="round">
        {inhalt}
      </text>
      <text {...schrift} fill={`url(#${id}e)`}>
        {inhalt}
      </text>
    </svg>
  );
}
