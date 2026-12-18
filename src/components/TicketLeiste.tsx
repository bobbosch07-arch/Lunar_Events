"use client";

import { useEffect, useState } from "react";
import { Knopf } from "./Knopf";
import css from "./TicketLeiste.module.css";

/**
 * Die feste Leiste am unteren Rand (Black Ice, nur Handy): Preis links,
 * „Ticket kaufen“ rechts. Auf der Eventseite tritt sie zurück, solange die
 * Ticketauswahl zu sehen ist, denn dort hat die Summe ihre eigene Leiste.
 */
export function TicketLeiste({ preis, knopf, ziel, messen }: { preis: string | null; knopf: string; ziel: string; messen: string }) {
  const [versteckt, setVersteckt] = useState(false);

  useEffect(() => {
    const auswahl = document.getElementById("tickets");
    if (!auswahl) return;
    const waechter = new IntersectionObserver(([e]) => setVersteckt(e.isIntersecting));
    waechter.observe(auswahl);
    return () => waechter.disconnect();
  }, []);

  return (
    <div className={css.leiste} data-ticketleiste data-versteckt={versteckt ? "" : undefined} inert={versteckt}>
      {preis ? <span className={css.preis}>{preis}</span> : null}
      <Knopf href={ziel} groesse="gross" ticket data-messen={messen} data-eisbruch>
        {knopf}
      </Knopf>
    </div>
  );
}
