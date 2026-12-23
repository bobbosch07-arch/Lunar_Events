import Image from "next/image";
import { istBlackIce } from "@/lib/look";

/**
 * Das Logo als Bild. Seit 30.09.2026 gibt es das farbige Logo für
 * Violett-Nacht (gelbe Sichel, rosa Sterne, "LUNAR" Lila-Weiß, "EVENTS"
 * Rosa) — von Bobbo als fertige Datei geliefert, hier nur zugeschnitten.
 * Die alten Einfärbungen (ivory, navy, gold) bleiben für den klassischen
 * Look der Personal-Werkzeuge. Nichts davon wird zur Laufzeit gefärbt
 * oder verzerrt.
 * Black Ice (23.12.2026): dasselbe Logo als Vektor in Schwarz und Off-White
 * (public/logo/flyer-*.svg). `farbig` steht dort auf Papier und ist schwarz,
 * `partner` behält das Logo der Partnerseite, die nicht mit umgezogen ist,
 * `hell` steht auf Schwarz, `zeile` ist die Fassung für Kopf und Ticket.
 */
const DATEIEN = {
  farbig: { src: istBlackIce ? "/logo/flyer-dunkel.svg" : "/logo/lunar-farbig.png", verhaeltnis: istBlackIce ? 968 / 694 : 718 / 456 },
  hell: { src: istBlackIce ? "/logo/flyer-hell.svg" : "/logo/lunar-farbig.png", verhaeltnis: istBlackIce ? 968 / 694 : 718 / 456 },
  zeile: { src: istBlackIce ? "/logo/flyer-zeile.svg" : "/logo/lunar-farbig.png", verhaeltnis: istBlackIce ? 1246 / 220 : 718 / 456 },
  partner: { src: istBlackIce ? "/logo/lunar-blackice.png" : "/logo/lunar-farbig.png", verhaeltnis: istBlackIce ? 969 / 693 : 718 / 456 },
  ivory: { src: "/logo/lunar-ivory.png", verhaeltnis: 1 },
  navy: { src: "/logo/lunar-navy.png", verhaeltnis: 1 },
  gold: { src: "/logo/lunar-gold-flat.png", verhaeltnis: 1 },
} as const;

const MARKEN = {
  farbig: { src: istBlackIce ? "/logo/flyer-symbol.svg" : "/logo/mark-farbig.png", verhaeltnis: istBlackIce ? 1 : 263 / 268 },
  ivory: { src: "/logo/mark-ivory.png", verhaeltnis: 512 / 317 },
  gold: { src: "/logo/mark-gold.png", verhaeltnis: 512 / 317 },
} as const;

type Props = {
  /** farbig auf Violett-Nacht; ivory auf Navy, navy auf Ivory im klassischen Look. */
  ton?: keyof typeof DATEIEN;
  /** Hoehe in Pixeln; die Breite ergibt sich aus dem Seitenverhaeltnis. */
  hoehe?: number;
  /** Nur Mond und Sterne, ohne Schriftzug. */
  nurMarke?: boolean;
  prioritaet?: boolean;
  className?: string;
};

export function Logo({
  ton = "farbig",
  hoehe = 32,
  nurMarke = false,
  prioritaet = false,
  className,
}: Props) {
  const marke = ton === "navy" ? "gold" : ton === "hell" || ton === "zeile" || ton === "partner" ? "farbig" : ton;
  const datei = nurMarke ? MARKEN[marke] : DATEIEN[ton];

  return (
    <Image
      src={datei.src}
      alt="Lunar Events"
      width={Math.round(hoehe * datei.verhaeltnis)}
      height={hoehe}
      priority={prioritaet}
      unoptimized={datei.src.endsWith(".svg")}
      className={className}
      style={{ height: hoehe, width: "auto" }}
    />
  );
}

/**
 * Das Sub-Logo: Sichel mit dem Slogan "SEE YOU after dark". Für Stellen,
 * an denen der Name schon steht und die Marke nur noch grüßt
 * (Fußzeile, Ticket).
 */
export function SloganLogo({ hoehe = 64, className }: { hoehe?: number; className?: string }) {
  return (
    <Image
      src={istBlackIce ? "/logo/slogan-blackice.png" : "/logo/lunar-slogan.png"}
      alt="Lunar Events · See you after dark"
      width={Math.round((hoehe * 1044) / 389)}
      height={hoehe}
      className={className}
      style={{ height: hoehe, width: "auto" }}
    />
  );
}
