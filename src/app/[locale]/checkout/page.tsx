import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/Logo";
import { CheckoutFluss, type Posten } from "@/components/CheckoutFluss";
import { holeEvent, holePhasen } from "@/lib/events";
import { einlassFlaggen, phasenZustaende, verkaufsstartKommt } from "@/lib/typen";
import { stripeEingerichtet, eigeneAdresse } from "@/lib/stripe";
import { paypalEingerichtet } from "@/lib/paypal";
import { vorkasseMoeglich } from "@/lib/vorkasse";
import { pruefePresaleZugang, pruefeRabattcode } from "@/app/aktionen/bestellung";
import { pruefeKuerzel } from "@/lib/promoter";
import { holeWartelisteEintrag } from "@/lib/warteliste";
import { flyerTicket } from "@/components/flyer/daten";
import { istBlackIce } from "@/lib/look";
import css from "@/components/Checkout.module.css";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    event?: string;
    p?: string;
    code?: string;
    promo?: string;
    einladung?: string;
    /** Token eines Warteliste-Angebots — die Tickets sind schon reserviert. */
    angebot?: string;
  }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  // Eine Kasse gehört nicht in Suchergebnisse.
  return { title: t("titel"), robots: { index: false, follow: false } };
}

/** "phaseId:menge,phaseId:menge" → Liste. Unsinn wird still verworfen. */
function leseAuswahl(roh: string | undefined): Map<string, number> {
  const karte = new Map<string, number>();
  if (!roh) return karte;
  for (const teil of roh.split(",")) {
    const [id, menge] = teil.split(":");
    const zahl = Number(menge);
    if (id && Number.isInteger(zahl) && zahl > 0 && zahl <= 20) {
      karte.set(id, zahl);
    }
  }
  return karte;
}

export default async function CheckoutSeite({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { event: slug, p, code, promo, einladung, angebot } = await searchParams;

  const stripeAktiv = stripeEingerichtet();
  // Die Kennung ist öffentlich — sie steht ohnehin im Skript, das PayPal
  // im Browser lädt.
  // PayPal direkt im Checkout ist aus (14.11.): lief nicht zuverlässig. PayPal
  // gibt es online wieder nur über Stripe. Webhook und Erstattung bleiben an —
  // schon bezahlte Bestellungen müssen weiter laufen. Wieder an: `true`.
  const paypalDirektImCheckout = false;
  const paypalClientId = paypalDirektImCheckout && paypalEingerichtet()
    ? (process.env.PAYPAL_CLIENT_ID ?? null)
    : null;
  const testmodus =
    !process.env.STRIPE_SECRET_KEY && !process.env.PAYPAL_CLIENT_SECRET;

  // Warteliste (0020): Reserviert ist schon, es fehlen Name und Zahlung.
  // Ist das Angebot vorbei, erklärt die Seite des Eintrags, warum.
  if (angebot) {
    const eintrag = await holeWartelisteEintrag(angebot);
    if (!eintrag) redirect("/events");
    if (eintrag.zustand !== "angeboten" || !eintrag.bestellung) {
      redirect(`/warteliste/${angebot}`);
    }
    const [wartelisteEvent, f, tf] = await Promise.all([
      holeEvent(eintrag.event.slug),
      getFormatter(),
      getTranslations("flyer"),
    ]);
    if (!wartelisteEvent) redirect("/events");

    return (
      <Rahmen>
        <CheckoutFluss
          eventId={wartelisteEvent.id}
          eventSlug={wartelisteEvent.slug}
          eventTitel={wartelisteEvent.titel}
          eventWann={f.dateTime(new Date(wartelisteEvent.beginn), "mitZeit")}
          eventOrt={`${wartelisteEvent.ort.name}, ${wartelisteEvent.ort.stadt}`}
          posten={eintrag.bestellung.posten}
          fastlane={null}
          garderobe={null}
          flaggen={einlassFlaggen(wartelisteEvent)}
          vorkasseMoeglich={vorkasseMoeglich(wartelisteEvent.beginn)}
          testmodus={testmodus}
          stripeAktiv={stripeAktiv}
          paypalClientId={paypalClientId}
          rueckkehrBasis={eigeneAdresse()}
          startCode={null}
          promo={null}
          einladung={null}
          presaleCode={null}
          warteliste={{
            token: eintrag.token,
            email: eintrag.email,
            vorname: eintrag.vorname,
            bis: eintrag.bestellung.reserviertBis ?? "",
          }}
          flyer={
            istBlackIce
              ? flyerTicket(wartelisteEvent, eintrag.bestellung.posten[0]?.phase_name ?? "", locale, tf, f)
              : null
          }
        />
      </Rahmen>
    );
  }

  // Wer hier ohne Auswahl landet, hat sich verlaufen oder einen alten Link
  // geöffnet. Eine 404 wäre technisch richtig und trotzdem unfreundlich —
  // die Eventliste ist das, was diese Person sucht.
  if (!slug) redirect("/events");

  const event = await holeEvent(slug);
  if (!event || event.status !== "veroeffentlicht") redirect("/events");

  const [phasen, f, tf] = await Promise.all([
    holePhasen(event.id),
    getFormatter(),
    getTranslations("flyer"),
  ]);

  const gewaehlt = leseAuswahl(p);

  // Die Auswahl aus der Adresse wird gegen die Wirklichkeit geprüft: Preise
  // kommen aus der Datenbank, nicht aus der URL, und was inzwischen
  // ausverkauft ist, fällt heraus.
  const posten: Posten[] = [];
  const zustaende = phasenZustaende(phasen);
  for (const phase of phasen) {
    const menge = gewaehlt.get(phase.id);
    if (!menge) continue;
    const zustand = zustaende.get(phase.id)!;
    if (zustand.art !== "kaufbar") continue;
    posten.push({
      phase_id: phase.id,
      phase_name: phase.name,
      menge: zustand.rest !== null ? Math.min(menge, zustand.rest) : menge,
      einzelpreis_cent: phase.preis_cent,
      gebuehr_cent: phase.gebuehr_cent,
    });
  }

  // Ohne gültige Auswahl gibt es nichts zu bezahlen — zurück zum Event,
  // statt eine leere Kasse zu zeigen.
  if (posten.length === 0) redirect(`/events/${event.slug}#tickets`);

  // Vor dem öffentlichen Verkauf nur mit Presale-Zugang. Ohne ihn zurück zum
  // Event: Dort steht, wann es losgeht, und das Feld für den Code.
  const presale = verkaufsstartKommt(event)
    ? await pruefePresaleZugang({ eventId: event.id, code: code ?? null, einladung: einladung ?? null })
    : null;
  if (presale && (presale.verkauf !== "presale" || presale.zugang === null)) {
    redirect(`/events/${event.slug}#tickets`);
  }

  // Ein Code aus dem Link wird vorab geprüft, damit die Zusammenfassung
  // den Rabatt vom ersten Bild an zeigt — oder gleich sagt, warum nicht.
  // Fast Lane ist hier noch nicht gewählt; die Kasse fragt beim Wechsel neu.
  const startCode = code?.trim()
    ? {
        text: code.trim().toUpperCase(),
        vorschau: await pruefeRabattcode({
          eventId: event.id,
          code,
          auswahl: posten.map((x) => ({ phase_id: x.phase_id, menge: x.menge })),
        }),
      }
    : null;

  return (
    <Rahmen>
      <CheckoutFluss
        eventId={event.id}
        eventSlug={event.slug}
        eventTitel={event.titel}
        eventWann={f.dateTime(new Date(event.beginn), "mitZeit")}
        eventOrt={`${event.ort.name}, ${event.ort.stadt}`}
        posten={posten}
        fastlane={event.fastlane ?? null}
        garderobe={event.garderobe ?? null}
        flaggen={einlassFlaggen(event)}
        vorkasseMoeglich={vorkasseMoeglich(event.beginn)}
        testmodus={testmodus}
        stripeAktiv={stripeAktiv}
        paypalClientId={paypalClientId}
        rueckkehrBasis={eigeneAdresse()}
        startCode={startCode}
        promo={pruefeKuerzel(promo)}
        einladung={
          presale?.verkauf === "presale" && presale.zugang === "einladung"
            ? { token: einladung!, email: presale.email }
            : null
        }
        presaleCode={
          presale?.verkauf === "presale" && presale.zugang === "code" ? presale.code : null
        }
        warteliste={null}
        flyer={istBlackIce ? flyerTicket(event, posten[0].phase_name, locale, tf, f) : null}
      />
    </Rahmen>
  );
}

/** Kopf der Kasse: Logo, sonst nichts — keine Navigation, die vom Kauf wegführt. */
async function Rahmen({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("checkout");
  if (istBlackIce) {
    // Das Ticket auf Schwarz und das <main> bringt CheckoutFluss mit.
    return (
      <div className={css.flyerRahmen}>
        <header className={css.flyerKopf}>
          <Link href="/" aria-label="Lunar Events">
            <Logo ton="zeile" hoehe={34} prioritaet />
          </Link>
          <span className={css.sicher}>{t("titel")}</span>
        </header>
        {children}
      </div>
    );
  }
  return (
    <div className={css.rahmen}>
      <header className={css.kopf}>
        <div className="seitenbreite">
          <div className={css.kopfReihe}>
            <Link href="/" aria-label="Lunar Events">
              <Logo ton="farbig" hoehe={44} prioritaet />
            </Link>
            <span className={css.sicher}>{t("titel")}</span>
          </div>
        </div>
      </header>

      <main className={css.inhalt}>
        <div className="seitenbreite">{children}</div>
      </main>
    </div>
  );
}
