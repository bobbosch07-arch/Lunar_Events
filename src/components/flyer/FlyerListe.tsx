import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { preisText } from "@/lib/format";
import { verkaufsHinweis, type Veranstaltung } from "@/lib/typen";
import { zeitTexte } from "./daten";
import css from "./FlyerListe.module.css";

/** Termine als schlichte Liste: Datum, Name, Ort, Preis. */
export async function FlyerListe({ events, promo }: { events: Veranstaltung[]; promo?: string | null }) {
  const locale = await getLocale();
  const [t, te, f] = await Promise.all([getTranslations("flyer"), getTranslations("spalte"), getFormatter()]);
  return (
    <ul className={css.liste}>
      {events.map((e) => {
        const z = zeitTexte(e, locale, t, f);
        const h = verkaufsHinweis(e);
        const stand =
          h === "ausverkauft"
            ? t("ausverkauft")
            : h === "presale"
              ? t("presale")
              : h === "bald"
                ? t("verkaufAb", { datum: z.tagText(e.presale_ab ?? e.verkauf_ab!) })
                : e.ab_preis_cent !== null
                  ? te("ab", { preis: preisText(e.ab_preis_cent, locale) })
                  : "";
        return (
          <li key={e.id}>
            <Link href={`/events/${e.slug}${promo ? `?promo=${promo}` : ""}`} className={css.zeile}>
              <time dateTime={e.beginn}>{z.tag}</time>
              <span className={css.name}>
                <b>{e.titel}</b>
                <small>
                  {e.ort.name}, {e.ort.stadt}
                </small>
              </span>
              <span className={css.stand}>{stand}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
