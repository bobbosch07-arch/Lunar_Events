import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { EinwilligungAendern } from "../Einwilligung";
import { Logo } from "../Logo";
import { Newsletter } from "../Newsletter";
import { Monogramm } from "./Monogramm";
import css from "./FlyerFuss.module.css";

const INSTAGRAM = "https://www.instagram.com/lunar_events.de";
const WHATSAPP = "https://chat.whatsapp.com/KJGl6e2ag8t1cwdSMUh2Xf?s=sw&p=i&mlu=4&ilr=4";

/** Die Fußzeile in Black Ice: Logo groß auf dem Monogramm, darunter alle Wege. */
export function FlyerFuss() {
  const t = useTranslations("footer");
  const tn = useTranslations("nav");
  const ts = useTranslations("start");
  const jahr = new Date().getFullYear();

  return (
    <footer className={`mit-monogramm ${css.fuss}`} data-grund="tief">
      <Monogramm />
      <p className={css.zeichen}>
        <Logo ton="hell" hoehe={215} className={css.logo} />
      </p>
      <div className={css.newsletter}>
        <Newsletter />
      </div>
      <nav className={css.wege} aria-label={t("wege")}>
        <ul>
          <li><Link href="/events">{t("events")}</Link></li>
          <li><Link href="/about">{t("about")}</Link></li>
          <li><Link href="/faq">{t("faq")}</Link></li>
          <li><Link href="/kontakt">{t("kontakt")}</Link></li>
        </ul>
        <ul>
          <li><Link href="/konto/tickets">{tn("meineTickets")}</Link></li>
          <li><Link href="/konto">{tn("konto")}</Link></li>
          <li><a href={INSTAGRAM} target="_blank" rel="noreferrer noopener">{ts("sozialInsta")}</a></li>
          <li><a href={WHATSAPP} target="_blank" rel="noreferrer noopener">{ts("sozialWhatsapp")}</a></li>
        </ul>
        <ul>
          <li><Link href="/impressum">{t("impressum")}</Link></li>
          <li><Link href="/datenschutz">{t("datenschutz")}</Link></li>
          <li><Link href="/agb">{t("agb")}</Link></li>
          {/* Widerruf muss so leicht sein wie die Zustimmung. */}
          <li><EinwilligungAendern className={css.textknopf} /></li>
        </ul>
      </nav>
      <p className={`freigestellt ${css.rechte}`}>{t("rechte", { jahr })}</p>
    </footer>
  );
}
