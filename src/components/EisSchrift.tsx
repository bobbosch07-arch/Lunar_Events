import { useId } from "react";

/**
 * Schriftzug im Black-Ice-Look (15.12.2026): Unbounded 900 mit echter
 * Eistextur (public/blackice/eis-textur.webp), Raureif, rosa-violetter Kante
 * und feinen echten Eiszapfen (zapfen-fein.webp), die nur unter den Buchstaben
 * hängen. Skaliert mit der Breite, die ihm der Aufrufer gibt.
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

// zapfen: Breite einer Kachel der feinen Zapfenreihe (Bild 2000 × 151),
// kanteOben 0: Die Eiskante oben im Bild liegt dann unter dem rosa-violetten
// Schatten der Schrift, sonst schiene sie zwischen den Buchstaben als Balken durch.
const ART = {
  gross: { viewBox: "0 80 1200 250", y: 215, schrift: 162, zapfen: 1500, kanteOben: 0, verschub: [0, 60], dehnen: 22, kante: [7, 10, 14, 19], weich: 18 },
  klein: { viewBox: "0 30 1200 140", y: 112, schrift: 86, zapfen: 800, kanteOben: 0, verschub: [0, 32], dehnen: 12, kante: [3, 4, 6, 8], weich: 10 },
} as const;
const ZAPFEN_SEITE = 151 / 2000;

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
        <pattern id={`${id}e`} patternUnits="userSpaceOnUse" width="420" height="420">
          <image href="/blackice/eis-textur.webp" width="420" height="420" />
        </pattern>
        {/* Nach unten etwas kälter, damit die helle Textur Tiefe bekommt */}
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".35" stopColor="#b69cff" stopOpacity="0" />
          <stop offset="1" stopColor="#8f73f0" stopOpacity=".45" />
        </linearGradient>
        <pattern
          id={`${id}z`}
          patternUnits="userSpaceOnUse"
          x="0"
          y={a.y - a.kanteOben}
          width={a.zapfen}
          height={Math.round(a.zapfen * ZAPFEN_SEITE)}
        >
          <image href="/blackice/zapfen-fein.webp" width={a.zapfen} height={Math.round(a.zapfen * ZAPFEN_SEITE)} />
        </pattern>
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
        {zapfen ? (
          <>
            {/* Buchstaben seitlich verbreitert, bis jedes Wort ein Block ist,
                und danach um etwas mehr wieder zusammengezogen: Die Lücken
                im Wort bleiben zu, aber außen enden die Zapfen knapp
                innerhalb des ersten und letzten Buchstabens, statt
                überzustehen (Rückmeldung 15.12.). */}
            <filter id={`${id}w`} x="-5%" y="-40%" width="110%" height="200%">
              {/* auch nach unten gedehnt: Löcher und Querbalken (A, C)
                  ergäben sonst abgerissene Eisstückchen unter den Zapfen */}
              <feMorphology operator="dilate" radius={`${a.dehnen} ${a.dehnen * 3}`} />
              <feMorphology operator="erode" radius={`${Math.round(a.dehnen * 1.35)} 0`} />
            </filter>
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="1200" height="500">
              <g filter={`url(#${id}w)`}>
                {a.verschub.map((dy) => (
                  <text key={dy} {...schrift} y={a.y + dy} fill="#fff">
                    {inhalt}
                  </text>
                ))}
              </g>
            </mask>
            {/* Nur ein weicher dunkler Schatten: Die Zapfen haben ihr Licht selbst */}
            <filter id={`${id}s`} x="-5%" y="-10%" width="110%" height="130%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceAlpha" stdDeviation={a.weich / 3} />
              <feOffset dy={a.weich / 4} result="o" />
              <feFlood floodColor="#07021a" floodOpacity=".65" />
              <feComposite operator="in" in2="o" />
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </>
        ) : null}
      </defs>
      {zapfen ? (
        <g filter={`url(#${id}s)`}>
          <rect
            mask={`url(#${id}m)`}
            fill={`url(#${id}z)`}
            x="0"
            y={a.y - a.kanteOben}
            width="1200"
            // etwas kürzer als die Kachel, sonst blitzt die Eiskante der
            // nächsten Kachelreihe als Linie am unteren Rand durch
            height={Math.round(a.zapfen * ZAPFEN_SEITE) - 2}
          />
        </g>
      ) : null}
      <text {...schrift} y={a.y} fill={`url(#${id}e)`} filter={`url(#${id}f)`} aria-hidden="true">
        {inhalt}
      </text>
      <text {...schrift} y={a.y} fill={`url(#${id}t)`} aria-hidden="true">
        {inhalt}
      </text>
    </svg>
  );
}
