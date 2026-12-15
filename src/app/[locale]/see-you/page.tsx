import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SchwarzesLoch } from "@/components/SchwarzesLoch";
import { SchwarzesLochEis } from "@/components/SchwarzesLochEis";
import { EisSchrift } from "@/components/EisSchrift";
import { LOCH_LOOK } from "@/lib/pause";
import { LochNewsletter } from "./LochNewsletter";
import css from "./see-you.module.css";

export const metadata: Metadata = {
  title: "Lunar Events",
  description: "See you next year.",
};

/**
 * „See you next year“ (pause.ts): Alles Öffentliche zeigt nur noch das hier.
 * Kein Menü, keine Events — nur der Mond, der sich füllt, der Satz und ein
 * Weg, Bescheid zu bekommen. Die Pflicht-Links stehen klein am Rand.
 *
 * Zwei Looks, gewählt über `LOCH_LOOK`: der Lunar-Standard und Black Ice.
 */
export default async function SeeYou({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return LOCH_LOOK === "blackice" ? <BlackIce /> : <Standard />;
}

function PflichtLinks() {
  return (
    <nav className={css.rand} aria-label="Rechtliches">
      <Link href="/konto">Meine Tickets</Link>
      <Link href="/impressum">Impressum</Link>
      <Link href="/datenschutz">Datenschutz</Link>
      <Link href="/agb">AGB</Link>
    </nav>
  );
}

/** Der Lunar-Standard vom 29.11. — unverändert. */
function Standard() {
  return (
    <main className={css.buehne}>
      <SchwarzesLoch />
      <div className={css.inhalt}>
        <h1 className={css.satz} aria-label="See you next year">
          {/* Buchstabe für Buchstabe einblenden, aber paarweise zusammenhalten —
              auf dem Handy steht „SEE YOU / NEXT YEAR“, nie ein halbes Wort. */}
          {["SEE YOU", "NEXT YEAR"].map((haelfte, h, alle) => {
            const vorher = alle.slice(0, h).join(" ").length + h;
            return (
              <span key={haelfte} className={css.wort} aria-hidden="true">
                {haelfte.split("").map((z, i) => (
                  <span key={i} className={css.zeichen} style={{ animationDelay: `${2.2 + (vorher + i) * 0.07}s` }}>
                    {z === " " ? " " : z}
                  </span>
                ))}
              </span>
            );
          })}
        </h1>
        <LochNewsletter />
      </div>
      <PflichtLinks />
    </main>
  );
}

/**
 * Kapitel 2, Black Ice (15.12.2026): oben der Titel wie auf dem Plakat, in
 * der Mitte der gefrorene Mond, darunter der Satz und die Insider-Liste.
 */
function BlackIce() {
  return (
    <main className={`${css.buehne} ${css.eisBuehne}`}>
      {/* Rückfall, falls das Skript nicht läuft — die Leinwand deckt ihn zu. */}
      <svg className={css.eisMondRueckfall} viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r="50" fill="#04020a" />
        <path d="M0 -50 A50 50 0 0 1 0 50 Z" fill="#ffe14a" />
        <circle r="52" fill="none" stroke="#e1d7ff" strokeOpacity=".7" strokeWidth="2" />
      </svg>
      <SchwarzesLochEis />
      <header className={`${css.eisKopf} ${css.eisErst}`}>
        <p className={css.eisKapitel}>Kapitel 2:</p>
        <EisSchrift text="BLACK ICE" className={css.eisTitel} />
      </header>
      <div className={css.eisInhalt}>
        <h1 className={`${css.eisSatz} ${css.eisDann}`}>
          <EisSchrift text="SEE YOU NEXT YEAR" groesse="klein" />
        </h1>
        <p className={`${css.eisBand} ${css.eisDann}`}>the winter edition.</p>
        <div className={css.eisZuletzt}>
          <LochNewsletter eis />
        </div>
      </div>
      <PflichtLinks />
    </main>
  );
}
