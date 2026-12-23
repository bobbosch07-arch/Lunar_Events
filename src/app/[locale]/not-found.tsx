import { useTranslations } from "next-intl";
import { Kopfzeile } from "@/components/Kopfzeile";
import { Fusszeile } from "@/components/Fusszeile";
import { Knopf } from "@/components/Knopf";
import { FlyerSchrift } from "@/components/flyer/FlyerSchrift";
import { istBlackIce } from "@/lib/look";
import css from "./meldung.module.css";

export default function NichtGefunden() {
  const t = useTranslations("allgemein");
  const tf = useTranslations("flyer");

  return (
    <>
      <Kopfzeile />
      <main className={css.flaeche}>
        <div className={`seitenbreite ${css.mitte}`}>
          <span className={css.zahl} aria-hidden="true">
            404
          </span>
          {istBlackIce ? (
            <FlyerSchrift als="h1" zeilen={tf("seite.nichtGefunden").split("|")} className={css.flyerTitel} />
          ) : (
            <h1 className={css.titel}>{t("nichtGefundenTitel")}</h1>
          )}
          <p className={css.text}>{t("nichtGefundenText")}</p>
          <div className={css.knoepfe}>
            <Knopf href="/events">{t("alleEvents")}</Knopf>
            <Knopf href="/" stil="linie">
              {t("zurStartseite")}
            </Knopf>
          </div>
        </div>
      </main>
      <Fusszeile />
    </>
  );
}
