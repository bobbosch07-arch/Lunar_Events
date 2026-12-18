import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { preisText } from "@/lib/format";
import type { Veranstaltung } from "@/lib/typen";
import { Eisblock } from "./Eisblock";
import { EisSchrift } from "./EisSchrift";
import { Knopf } from "./Knopf";
import { TicketLeiste } from "./TicketLeiste";
import css from "./EisHero.module.css";

/**
 * Hero der Startseite in Black Ice (Entwurf Bobbo, 18.12.2026): Eisblock,
 * Schriftzug, Datum und Ort des nächsten Events, sonst nichts. Am Handy
 * sitzt der Kauf in der festen Leiste (TicketLeiste), am Rechner darunter.
 */
export async function EisHero({ event, ziel }: { event: Veranstaltung | null; ziel: string }) {
  const [t, te, f, locale] = await Promise.all([getTranslations("start"), getTranslations("events"), getFormatter(), getLocale()]);
  const zuHaben = event !== null && !event.ausverkauft && event.ab_preis_cent !== null;
  const preis = zuHaben ? te("abPreis", { preis: preisText(event.ab_preis_cent!, locale) }) : event ? te("ausverkauft") : null;
  const knopf = zuHaben ? t("eisKnopf") : event ? te("ansehen") : t("heroCta");
  const href = zuHaben || !event ? ziel : `/events/${event.slug}`;

  return (
    <section className={css.hero}>
      <Eisblock className={css.block} sizes="(max-width: 900px) 92vw, 460px" />
      <h1 className={css.titel}>
        <EisSchrift text={t("eisTitel").toUpperCase()} />
      </h1>
      {event ? (
        <>
          <p className={css.wann}>
            {f.dateTime(new Date(event.beginn), { weekday: "short", day: "2-digit", month: "2-digit" })}
            <span aria-hidden="true"> · </span>
            {t(event.einlass ? "eisEinlass" : "eisBeginn", {
              zeit: f.dateTime(new Date(event.einlass ?? event.beginn), { hour: "2-digit", minute: "2-digit" }),
            })}
          </p>
          <p className={css.wo}>
            {event.ort.name}, {event.ort.stadt}
          </p>
        </>
      ) : null}
      <div className={css.kauf}>
        {preis ? <span className={css.preis}>{preis}</span> : null}
        <Knopf href={href} groesse="gross" ticket data-messen="start_tickets_sichern" data-eisbruch>
          {knopf}
        </Knopf>
      </div>
      <TicketLeiste preis={preis} knopf={knopf} ziel={href} messen="start_leiste" />
    </section>
  );
}
