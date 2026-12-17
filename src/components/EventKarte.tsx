import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { sichtbaresBild, streichpreisZu, type Veranstaltung } from "@/lib/typen";
import { bildUrl } from "@/lib/bilder";
import { preisText } from "@/lib/format";
import { Streichpreis } from "./Streichpreis";
import { EventPoster } from "./EventPoster";
import { Stern } from "./Deko";
import css from "./EventKarte.module.css";

type Props = {
  event: Veranstaltung;
  /** Die ersten sichtbaren Karten laden ihr Bild bevorzugt. */
  prioritaet?: boolean;
  /** Allein in der Reihe: Bild und Text nebeneinander statt untereinander. */
  breit?: boolean;
};

export function EventKarte({ event, prioritaet = false, breit = false }: Props) {
  const t = useTranslations("events");
  const f = useFormatter();
  const locale = useLocale();
  const beginn = new Date(event.beginn);
  const bild = sichtbaresBild(event);

  const tag = f.dateTime(beginn, { day: "2-digit" });
  const monat = f.dateTime(beginn, { month: "short" }).replace(".", "");

  return (
    <Link href={`/events/${event.slug}`} className={`${css.karte} ${breit ? css.breit : ""}`}>
      <div className={css.bildfeld}>
        {bild ? (
          <Image
            src={bildUrl(bild.pfad)}
            alt={bild.alt ?? event.titel}
            fill
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
            className={css.bild}
            style={{ objectPosition: bild.fokus ?? "center" }}
            priority={prioritaet}
          />
        ) : (
          <EventPoster titel={event.titel} zeile={`${event.ort.name} · ${event.ort.stadt}`} />
        )}

        <span className={`${css.datum} vereist`}>
          <b>{tag}</b>
          <span>{monat}</span>
        </span>

        {event.ausverkauft ? (
          <span className={`${css.marke} ${css.markeAus}`}>{t("ausverkauft")}</span>
        ) : event.vip_verfuegbar ? (
          <span className={`${css.marke} vereist`}>{t("vipFrei")}</span>
        ) : null}
      </div>

      <div className={css.text} data-grund="gelb">
        <span className={css.kategorie}>{event.kategorie}</span>
        <h3 className={css.titel}>{event.titel}</h3>
        <p className={css.ort}>
          {event.ort.stadt} · {event.ort.name}
        </p>

        <div className={css.fuss}>
          {event.ausverkauft || event.ab_preis_cent === null ? (
            <span className={css.preisAus}>{t("ausverkauft")}</span>
          ) : (
            <span className={css.preis}>
              {t("abPreis", {
                preis: preisText(event.ab_preis_cent, locale),
              })}
              {/* Streichpreis (0030), dezent daneben. */}
              {(() => {
                const streich = streichpreisZu(event.ab_preis_cent, event.streichpreis_cent ?? null);
                return streich !== null ? (
                  <>
                    {" "}
                    <Streichpreis cent={streich} />
                  </>
                ) : null;
              })()}
            </span>
          )}
          <span className={css.cta}>
            <Stern className={css.ctaStern} />
            {t("ansehen")}
          </span>
        </div>
      </div>
    </Link>
  );
}
