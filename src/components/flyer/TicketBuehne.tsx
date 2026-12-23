"use client";

import { useEffect, useRef } from "react";
import type { Eis } from "./eis/wuerfel";
import { Monogramm } from "./Monogramm";
import { eisBuchstabe, kannSetzen } from "./schrift";
import {
  glyphe,
  ladeStoffe,
  wuerfelAufTicket,
  zeichneTicket,
  type TicketInhalt,
  type TicketStoffe,
} from "./ticketBild";
import css from "./TicketBuehne.module.css";

export type FlyerTicket = { zeilen: string[]; inhalt: TicketInhalt };

/**
 * Das Ticket auf Schwarz neben der Kasse und auf der Bestätigung. In der
 * Kasse reißt das Eis mit jedem Schritt weiter (`riss`), ganz bricht es erst,
 * wenn wirklich bezahlt ist (`gebrochen`).
 */
export function TicketBuehne({
  ticket,
  riss = 0,
  gebrochen = false,
  className = "",
}: {
  ticket: FlyerTicket;
  riss?: number;
  gebrochen?: boolean;
  className?: string;
}) {
  const buehne = useRef<HTMLDivElement>(null);
  const bild = useRef<HTMLCanvasElement>(null);
  const stelle = useRef<HTMLSpanElement>(null);
  const eis = useRef<Eis | null>(null);
  const stoffe = useRef<TicketStoffe | null>(null);
  const stand = useRef({ inhalt: ticket.inhalt, riss });
  const { name, fuss } = ticket.inhalt;
  const schluessel = ticket.zeilen.join("|");
  const sitz = ticket.zeilen.every(kannSetzen) ? wuerfelAufTicket(ticket.zeilen) : null;

  useEffect(() => {
    let weg = false;
    let bruch = 0;
    const zeilen = schluessel.split("|");
    const buchstabe = zeilen.every(kannSetzen) ? eisBuchstabe(zeilen) : null;
    const male = () => {
      if (bild.current && stoffe.current) {
        zeichneTicket(bild.current, stoffe.current, zeilen, stand.current.inhalt, eis.current !== null);
      }
    };
    void Promise.all([ladeStoffe(), buchstabe ? import("./eis/wuerfel") : null]).then(([s, modul]) => {
      if (weg || !buehne.current) return;
      stoffe.current = s;
      if (modul && buchstabe && stelle.current) {
        const c = document.createElement("canvas");
        c.className = css.eis;
        buehne.current.append(c);
        eis.current = modul.createIce(c, {
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          glyphe: glyphe(buchstabe.ch),
          onVerlust: () => {
            c.remove();
            eis.current = null;
            male();
          },
        });
        if (!eis.current) c.remove();
      }
      male();
      eis.current?.attach(stelle.current!, (x, r) => {
        const b = bild.current!.getBoundingClientRect();
        x.fillStyle = getComputedStyle(buehne.current!).backgroundColor;
        x.fillRect(r.left, r.top, r.width, r.height);
        x.drawImage(bild.current!, b.left, b.top, b.width, b.height);
      });
      if (stand.current.riss > 0) eis.current?.crack(stand.current.riss);
      if (gebrochen) {
        bruch = window.setTimeout(() => {
          if (!eis.current || !bild.current) return;
          // Der Buchstabe steht wieder auf dem Papier, das Eis fällt davor ab
          zeichneTicket(bild.current, s, zeilen, stand.current.inhalt, false);
          eis.current.repaint();
          navigator.vibrate?.(30);
          eis.current.shatter();
        }, 900);
      }
    });
    return () => {
      weg = true;
      window.clearTimeout(bruch);
      eis.current?.destroy();
      eis.current = null;
    };
  }, [schluessel, gebrochen]);

  // Name und Phase laufen beim Tippen mit
  useEffect(() => {
    stand.current.inhalt = { ...stand.current.inhalt, name, fuss };
    if (!bild.current || !stoffe.current) return;
    zeichneTicket(bild.current, stoffe.current, schluessel.split("|"), stand.current.inhalt, eis.current !== null);
    eis.current?.repaint();
  }, [name, fuss, schluessel]);

  // Es reißt nur weiter, nie zurück
  useEffect(() => {
    if (riss <= stand.current.riss) return;
    stand.current.riss = riss;
    eis.current?.crack(riss);
  }, [riss]);

  return (
    <div ref={buehne} className={`mit-monogramm ${css.buehne} ${className}`} data-grund="dunkel" aria-hidden="true">
      <Monogramm />
      <div className={css.ticket}>
        <canvas ref={bild} />
        {sitz ? <span ref={stelle} className={css.wuerfel} style={sitz} /> : null}
      </div>
    </div>
  );
}
