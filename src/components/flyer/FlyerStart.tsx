import { getTranslations } from "next-intl/server";
import { holeKommendeEvents, holePhasen } from "@/lib/events";
import { verbergeSpaetePreise } from "@/lib/typen";
import { Fusszeile } from "../Fusszeile";
import { Knopf } from "../Knopf";
import { Kopfzeile } from "../Kopfzeile";
import { FlyerEvent } from "./FlyerEvent";
import { FlyerFragen } from "./FlyerFragen";
import { FlyerListe } from "./FlyerListe";
import { FlyerSchrift } from "./FlyerSchrift";
import css from "./FlyerEvent.module.css";
import eigen from "./FlyerStart.module.css";

/** Die Startseite in Black Ice: der Flyer des nächsten Events mit freien Tickets. */
export async function FlyerStart({ promo }: { promo: string | null }) {
  const [t, ts, tn, kommend] = await Promise.all([
    getTranslations("flyer"),
    getTranslations("start"),
    getTranslations("nav"),
    holeKommendeEvents(),
  ]);
  const naechstes = kommend.find((e) => !e.ausverkauft) ?? kommend[0] ?? null;
  const weitere = kommend.filter((e) => e.id !== naechstes?.id);
  const phasen = naechstes ? verbergeSpaetePreise(await holePhasen(naechstes.id)) : [];
  const ziel = naechstes ? `/events/${naechstes.slug}${promo ? `?promo=${promo}` : ""}#tickets` : "/events";

  return (
    <>
      <a href="#inhalt" className="sprunglink">
        {tn("zumInhalt")}
      </a>
      <Kopfzeile ueberHero={naechstes !== null} ticketZiel={ziel} />
      <main id="inhalt">
        {naechstes ? (
          <FlyerEvent
            event={naechstes}
            phasen={phasen}
            ziel={ziel}
            seite="start"
            mehr={
              weitere.length > 0 ? (
                <section className={css.abschnitt} data-nach-papier="">
                  <FlyerSchrift zeilen={t("weitereTitel").split("|")} />
                  <div className={eigen.liste}>
                    <FlyerListe events={weitere} promo={promo} />
                  </div>
                </section>
              ) : null
            }
          />
        ) : (
          <>
            <section className={`${css.abschnitt} ${eigen.leer}`}>
              <FlyerSchrift als="h1" zeilen={t("leerTitel").split("|")} />
              <p className={css.gross}>{ts("kommendLeer")}</p>
              <div className={eigen.knoepfe}>
                <Knopf href="https://www.instagram.com/lunar_events.de" groesse="gross">
                  {ts("sozialInsta")}
                </Knopf>
                <Knopf href="https://chat.whatsapp.com/KJGl6e2ag8t1cwdSMUh2Xf?s=sw&p=i&mlu=4&ilr=4" groesse="gross" stil="linie">
                  {ts("sozialWhatsapp")}
                </Knopf>
              </div>
            </section>
            <FlyerFragen />
          </>
        )}
      </main>
      <Fusszeile />
    </>
  );
}
