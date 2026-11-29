import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { SchwarzesLoch } from "@/components/SchwarzesLoch";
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
 */
export default async function SeeYou({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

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
                    {z === " " ? " " : z}
                  </span>
                ))}
              </span>
            );
          })}
        </h1>
        <LochNewsletter />
      </div>
      <nav className={css.rand} aria-label="Rechtliches">
        <Link href="/konto">Meine Tickets</Link>
        <Link href="/impressum">Impressum</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/agb">AGB</Link>
      </nav>
    </main>
  );
}
