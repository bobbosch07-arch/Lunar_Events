import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/Logo";
import { FlyerSchrift } from "@/components/flyer/FlyerSchrift";
import { COUNTDOWN_AB, COUNTDOWN_BIS, countdownLaeuft } from "@/lib/countdown";
import { CountdownWuerfel } from "./CountdownWuerfel";
import css from "./countdown.module.css";

type Props = { params: Promise<{ locale: string }> };

// Die Uhr entscheidet, nicht der Build
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "countdown" });
  return { title: t("titel") };
}

/**
 * Der Sperrbildschirm (lib/countdown.ts): ein großer Eiswürfel mit der Sichel
 * darin und die Zeit, bis er bricht. Kein Menü, keine Events.
 */
export default async function Countdown({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  if (!COUNTDOWN_BIS || !countdownLaeuft()) redirect(locale === "en" ? "/en" : "/");

  const [t, f] = await Promise.all([getTranslations("countdown"), getFormatter()]);
  const bis = new Date(COUNTDOWN_BIS);
  const datum = f.dateTime(bis, { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Berlin" });
  const zeit = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "de-DE", {
    hour: locale === "en" ? "2-digit" : "numeric",
    ...(locale === "en" ? { minute: "2-digit" as const } : {}),
    timeZone: "Europe/Berlin",
  })
    .format(bis)
    .replace(/\s*Uhr$/, "");

  return (
    <main className={css.buehne}>
      <div className={css.logo}>
        <Logo ton="zeile" hoehe={44} prioritaet />
      </div>
      <CountdownWuerfel
        bis={bis.getTime()}
        ab={Date.parse(COUNTDOWN_AB)}
        // Die Uhr des Servers zählt: Handys gehen gern ein paar Minuten falsch
        // eslint-disable-next-line react-hooks/purity
        jetzt={Date.now()}
        einheiten={[t("std"), t("min"), t("sek")]}
      />
      <div className={css.text}>
        <FlyerSchrift als="h1" zeilen={t("zeilen").split("|")} className={css.satz} />
        <p className={css.wann}>{t("wann", { datum, zeit })}</p>
      </div>
      <nav className={css.rand} aria-label={t("rechtliches")}>
        <Link href="/konto/tickets">{t("tickets")}</Link>
        <Link href="/impressum">{t("impressum")}</Link>
        <Link href="/datenschutz">{t("datenschutz")}</Link>
        <Link href="/agb">{t("agb")}</Link>
      </nav>
    </main>
  );
}
