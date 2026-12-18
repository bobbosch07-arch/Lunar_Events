import { useId } from "react";

/**
 * Schriftzug im Black-Ice-Look (18.12.2026): schmale Versalien aus dunklem,
 * gesprungenem Eis mit heller Kante, links violett beleuchtet, rechts
 * golden, wie der Eisblock darüber. Echte Schrift in SVG: bleibt auf jeder
 * Breite scharf. Ohne Filter, damit das Handy ihn billig malt.
 *
 * `breite` ist die Textlänge im viewBox (1200 breit). Angepasst werden nur
 * die Abstände, nie die Buchstaben (`lengthAdjust="spacing"`).
 */
const ART = {
  gross: { viewBox: "0 0 1200 270", y: 255, schrift: 345, kante: 4 },
  klein: { viewBox: "0 0 1200 130", y: 120, schrift: 160, kante: 2.5 },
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
  const schrift = {
    x: 600,
    y: a.y,
    textAnchor: "middle" as const,
    textLength: breite,
    lengthAdjust: "spacing" as const,
    fontSize: a.schrift,
    style: { fontFamily: "var(--font-schmal), sans-serif", fontWeight: 400 },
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
      <text {...schrift} fill={`url(#${id}e)`}>
        {text}
      </text>
      <text {...schrift} fill="none" stroke={`url(#${id}k)`} strokeWidth={a.kante} strokeLinejoin="round">
        {text}
      </text>
    </svg>
  );
}
