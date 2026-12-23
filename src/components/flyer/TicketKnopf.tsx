import type { ComponentProps, CSSProperties } from "react";
import { Link } from "@/i18n/navigation";
import { FlyerZeile } from "./FlyerSchrift";
import css from "./TicketKnopf.module.css";

/** Was auf dem Knopf steht, siehe `ticketKnopfText` in flyer/daten.ts. */
export type TicketKnopfText = {
  /** klein über der großen Zeile: „Jetzt sichern“ */
  oben: string;
  /** groß: „Tickets“ */
  gross: string;
  /** der Abriss: Phase und Preis */
  abriss?: { oben: string; gross: string };
  /** für Vorleseprogramme als ganzer Satz */
  vorlesen: string;
};

type Props = {
  text: TicketKnopfText;
  klein?: boolean;
  className?: string;
} & Omit<ComponentProps<typeof Link>, "children" | "className">;

/**
 * Der Kaufknopf ist selbst ein Ticket: links „TICKETS“, rechts der Abriss
 * mit Phase und Preis. Steht an jeder Stelle, die zum Ticketkauf führt, und
 * ist immer ein echter Link; das Kaufblatt fängt den Klick nur ab
 * (`data-kaufen`, siehe Kaufblatt).
 */
export function TicketKnopf({ text, klein = false, className, ...rest }: Props) {
  return (
    <Link
      {...rest}
      className={`${css.pass} ${klein ? css.klein : ""} ${text.abriss ? "" : css.ohneAbriss} ${className ?? ""}`}
      aria-label={text.vorlesen}
      data-ticketknopf=""
    >
      <span className={css.haupt}>
        <small>{text.oben}</small>
        <FlyerZeile text={text.gross} className={css.gross} />
      </span>
      {text.abriss ? (
        <span className={css.abriss} style={{ "--zeichen": Math.max(6, text.abriss.oben.length) } as CSSProperties}>
          <small>{text.abriss.oben}</small>
          <FlyerZeile text={text.abriss.gross} className={css.gross} />
        </span>
      ) : null}
    </Link>
  );
}
