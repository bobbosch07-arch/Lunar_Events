"use client";

import { useEffect, useState } from "react";
import { TicketKnopf, type TicketKnopfText } from "./flyer/TicketKnopf";
import css from "./TicketLeiste.module.css";

/**
 * Die Kaufleiste am unteren Rand (Black Ice). Sie ist nur da, wenn gerade
 * kein anderer Kaufknopf im Bild ist, und tritt vor der Ticketauswahl zurück:
 * Dort hat die Summe ihre eigene Leiste.
 */
export function TicketLeiste({
  titel,
  wann,
  text,
  ziel,
  messen,
  kaufblatt,
}: {
  titel: string;
  wann: string;
  text: TicketKnopfText;
  ziel: string;
  messen: string;
  kaufblatt: boolean;
}) {
  const [an, setAn] = useState(false);

  useEffect(() => {
    const zu = new Set<Element>();
    const waechter = new IntersectionObserver((es) => {
      for (const e of es) {
        if (e.isIntersecting) zu.add(e.target);
        else zu.delete(e.target);
      }
      setAn(zu.size === 0);
    });
    for (const n of document.querySelectorAll("[data-kaufknopf], #tickets, footer")) waechter.observe(n);
    return () => waechter.disconnect();
  }, []);

  return (
    <div className={css.leiste} data-ticketleiste="" data-an={an ? "" : undefined} data-grund="dunkel" inert={!an}>
      <p>
        <b>{titel}</b>
        <span>{wann}</span>
      </p>
      <TicketKnopf text={text} href={ziel} klein className={css.pass} data-messen={messen} data-kaufen={kaufblatt ? "" : undefined} />
    </div>
  );
}
