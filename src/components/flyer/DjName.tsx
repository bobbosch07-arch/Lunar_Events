"use client";

import { useEffect, useRef, useState } from "react";
import { FlyerZeile } from "./FlyerSchrift";
import { flyerText } from "./schrift";
import css from "./FlyerEvent.module.css";

/** Ohne Selbstlaute und ohne H, K, N, S, 0, 1, 6, 8: Aus Zufall soll nie ein
    Wort oder ein Kürzel werden, das auf einem Screenshot übel aussieht. */
const ZEICHEN = "BCDFGLPRTXYZ234579";
const TAKT = 95;

/**
 * Ein DJ-Name, der sich entschlüsselt: Die Zeichen rattern und rasten von
 * links nach rechts ein. Ein fester Name tut das einmal, wenn er ins Bild
 * kommt; „???“ rattert alle paar Sekunden wieder. Vom Server kommt immer der
 * fertige Text, ohne JavaScript und bei „Bewegung reduzieren“ bleibt er stehen.
 */
export function DjName({ text, offen, nr }: { text: string; offen: boolean; nr: number }) {
  const ziel = flyerText(text);
  const [zeile, setZeile] = useState(ziel);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let uhr = 0;
    let fertig = false;

    const rattern = (schritt: number) => {
      // Je Zeichen drei Takte, davor kurz alles durcheinander
      const fest = Math.floor((schritt - 4) / 3);
      if (fest >= ziel.length) {
        setZeile(ziel);
        fertig = !offen;
        if (offen) uhr = window.setTimeout(() => rattern(0), 3600 + nr * 500);
        return;
      }
      setZeile(
        [...ziel]
          .map((z, i) => (z === " " || i < fest ? z : ZEICHEN[Math.floor(Math.random() * ZEICHEN.length)]))
          .join(""),
      );
      uhr = window.setTimeout(() => rattern(schritt + 1), TAKT);
    };

    const sicht = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(uhr);
        if (e.isIntersecting && !fertig) uhr = window.setTimeout(() => rattern(0), 120 + nr * 180);
        else setZeile(ziel);
      },
      { threshold: 0.6 },
    );
    sicht.observe(el);
    return () => {
      window.clearTimeout(uhr);
      sicht.disconnect();
    };
  }, [ziel, offen, nr]);

  return (
    <span ref={ref} aria-hidden="true">
      <FlyerZeile text={zeile} className={css.djName} />
    </span>
  );
}
