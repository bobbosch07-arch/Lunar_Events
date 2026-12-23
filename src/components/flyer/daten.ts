import type { getFormatter, getTranslations } from "next-intl/server";
import { preisText } from "@/lib/format";
import {
  phasenZustaende,
  streichpreisZu,
  verkaufsHinweis,
  verkaufsstand,
  wartelisteOffen,
  zeigeRest,
  type Phase,
  type Veranstaltung,
  type VerkaufsStand,
} from "@/lib/typen";
import { kannSetzen, titelZeilen } from "./schrift";
import type { FlyerTicket } from "./TicketBuehne";
import type { TicketKnopfText } from "./TicketKnopf";

type T = Awaited<ReturnType<typeof getTranslations<"flyer">>>;
type F = Awaited<ReturnType<typeof getFormatter>>;

const BERLIN = "Europe/Berlin";

/** Tage bis zum Beginn, gezählt in Kalendertagen in Darmstadt. */
export function tageBis(iso: string, jetzt: Date = new Date()): number {
  const tag = (d: Date) => {
    const [j, m, t] = new Intl.DateTimeFormat("en-CA", { timeZone: BERLIN }).format(d).split("-").map(Number);
    return Date.UTC(j, m - 1, t);
  };
  return Math.round((tag(new Date(iso)) - tag(jetzt)) / 86_400_000);
}

/** „Sa 23.01.“, „22 Uhr“, „22:30 Uhr“ — Zeitzone kommt aus i18n/request.ts */
export function zeitTexte(event: Pick<Veranstaltung, "beginn" | "einlass">, locale: string, t: T, f: F) {
  const tagText = (iso: string) =>
    locale === "de"
      ? f.dateTime(new Date(iso), { day: "2-digit", month: "2-digit" })
      : f.dateTime(new Date(iso), { day: "numeric", month: "short" }).split(" ").reverse().join(" ").replace(",", "");
  const uhr = (iso: string) => {
    const roh = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: BERLIN }).format(new Date(iso));
    return t("uhr", { zeit: locale === "de" ? roh.replace(":00", "") : roh });
  };
  const wochentag = f.dateTime(new Date(event.beginn), { weekday: "short" }).replace(".", "");
  const start = event.einlass ?? event.beginn;
  return {
    tag: t("tag", { wochentag, datum: tagText(event.beginn) }),
    datum: tagText(event.beginn),
    ab: t("abUhr", { zeit: uhr(start) }),
    beginn: uhr(event.beginn),
    einlass: event.einlass ? uhr(event.einlass) : null,
    tagText,
  };
}

export type FlyerPhase = {
  id: string;
  name: string;
  hinweis: string;
  /** null = „???“ */
  preis: string | null;
  /** Höhe des Preises, 0 bis 1. Bei „???“ immer gleich, sonst verriete sie ihn. */
  hoehe: number;
  jetzt: boolean;
  weg: boolean;
  wenige: boolean;
  /** Anteil verkauft, erst ab 70 % (LEISTE_AB) */
  prozent: number | null;
};

const HOEHE_VERBORGEN = 0.62;

/** Alles, was die Abschnitte und das Kaufblatt über den Verkauf wissen müssen. */
export function flyerVerkauf({
  event,
  phasen,
  verkauf,
  warteliste,
  locale,
  t,
  f,
}: {
  event: Veranstaltung;
  /** Schon durch `verbergeSpaetePreise` gelaufen */
  phasen: Phase[];
  /** Nur auf der Eventseite geprüft; sonst aus den Daten des Events */
  verkauf?: VerkaufsStand;
  warteliste: boolean;
  locale: string;
  t: T;
  f: F;
}) {
  const zeiten = zeitTexte(event, locale, t, f);
  const vergangen = new Date(event.beginn).getTime() < Date.now();
  const zustaende = phasenZustaende(phasen);
  const normale = phasen.filter((p) => p.art === "standard");
  const aktuell = normale.find((p) => zustaende.get(p.id)?.art === "kaufbar") ?? null;
  const naechste = aktuell ? (normale.find((p) => zustaende.get(p.id)?.art === "folgt") ?? null) : null;
  const gesamt = (p: Phase) => p.preis_cent + p.gebuehr_cent;
  const hinweis = verkaufsHinweis(event);
  const stand =
    verkauf?.verkauf === "presale" && verkauf.zugang !== null
      ? "zugang"
      : verkauf
        ? verkauf.verkauf
        : hinweis === "presale" || hinweis === "bald"
          ? hinweis
          : "offen";
  const frei = !vergangen && aktuell !== null && stand === "offen";

  /* ---------- Preise ---------- */
  // Der Türpreis steht als „???“ da (Wunsch Bobbo, 23.12.2026). Er wird hier nur
  // verglichen und verlässt den Server nicht.
  const tuer = event.abendkasse ? (event.streichpreis_cent ?? null) : null;
  const sichtbar = normale.filter((p) => !p.preis_verborgen).map(gesamt);
  const hoechster = Math.max(1, ...sichtbar);
  const anteil = (cent: number) => Math.max(0.3, Math.round((cent / hoechster) * 1000) / 1000);
  const zeilen: FlyerPhase[] = normale.map((p) => {
    const z = zustaende.get(p.id)!;
    const jetzt = p.id === aktuell?.id && !vergangen;
    const weg = z.art === "ausverkauft" || z.art === "vorbei";
    const lauf = jetzt ? verkaufsstand(p, phasen, zustaende) : null;
    return {
      id: p.id,
      name: p.name,
      preis: p.preis_verborgen ? null : preisText(gesamt(p), locale),
      hoehe: p.preis_verborgen ? HOEHE_VERBORGEN : anteil(gesamt(p)),
      jetzt,
      weg,
      wenige: jetzt && !lauf && zeigeRest(z, p.kontingent) !== null,
      prozent: lauf ? Math.round(lauf.anteil * 100) : null,
      hinweis: weg
        ? t("phaseWeg")
        : jetzt
          ? frei
            ? p.gebuehr_cent > 0
              ? t("giltJetztGebuehr", { gebuehr: preisText(p.gebuehr_cent, locale) })
              : t("giltJetzt")
            : stand === "bald"
              ? t("phaseAb", { datum: zeiten.tagText(event.presale_ab ?? event.verkauf_ab ?? event.beginn) })
              : t("presale")
          : z.art === "spaeter"
            ? t("phaseAb", { datum: zeiten.tagText(z.ab) })
            : p.preis_verborgen
              ? t("preisFolgt")
              : z.art === "folgt"
                ? t("nurDann", { phase: z.nach })
                : "",
    };
  });
  if (tuer !== null) {
    zeilen.push({
      id: "tuer",
      name: t("abendkasse"),
      hinweis: event.abendkasse_hinweis ?? t("abendkasseNur"),
      preis: null,
      hoehe: HOEHE_VERBORGEN,
      jetzt: false,
      weg: false,
      wenige: false,
      prozent: null,
    });
  }

  /* ---------- Knopf ---------- */
  const abriss = aktuell ? { oben: aktuell.name, gross: preisText(gesamt(aktuell), locale) } : undefined;
  const wartet = warteliste && wartelisteOffen(phasen);
  let knopf: TicketKnopfText | null;
  if (vergangen) knopf = null;
  else if (!aktuell) {
    knopf = wartet
      ? { oben: t("ausverkauft"), gross: t("warteliste"), vorlesen: `${t("ausverkauft")}. ${t("warteliste")}` }
      : { oben: t("onlineWeg"), gross: t("ausverkauft"), vorlesen: `${t("ausverkauft")}. ${t("zumEvent")}` };
  } else if (stand === "bald") {
    const ab = t("verkaufAb", { datum: zeiten.tagText(event.presale_ab ?? event.verkauf_ab ?? event.beginn) });
    knopf = { oben: t("tickets"), gross: ab, vorlesen: `${t("tickets")} ${ab}` };
  } else if (stand === "presale") {
    const ab = t("verkaufAb", { datum: zeiten.tagText(event.verkauf_ab ?? event.beginn) });
    knopf = {
      oben: t("presale"),
      gross: t("tickets"),
      abriss: { oben: ab.split(" ")[0], gross: ab.split(" ").slice(1).join(" ") },
      vorlesen: `${t("presale")}. ${t("tickets")} ${ab}`,
    };
  } else {
    knopf = {
      oben: stand === "zugang" ? t("presaleFrei") : t("jetztSichern"),
      gross: t("tickets"),
      abriss,
      vorlesen: t("ticketsVorlesen", { phase: abriss!.oben, preis: abriss!.gross }),
    };
  }

  const danach =
    aktuell && naechste && !naechste.preis_verborgen
      ? t("danach", { preis: preisText(gesamt(naechste), locale) })
      : null;

  return {
    zeiten,
    vergangen,
    frei,
    aktuell,
    knopf,
    zeilen,
    danach,
    /** „Abendkasse ???“, nur wenn es eine Abendkasse gibt */
    tuerText: tuer !== null ? t("abendkassePreis", { preis: "???" }) : null,
    /** Sonst durchgestrichen ohne Beschriftung (0030) */
    streichCent:
      aktuell && !event.abendkasse ? streichpreisZu(gesamt(aktuell), event.streichpreis_cent ?? null) : null,
    /** „Warten wird teurer“ nur, wenn das auch stimmt */
    wirdTeurer: Boolean(aktuell && !vergangen && (naechste || (tuer !== null && tuer > gesamt(aktuell)))),
    maxMenge: aktuell ? (zustaende.get(aktuell.id) as { rest: number | null }).rest : null,
  };
}

export type FlyerVerkauf = ReturnType<typeof flyerVerkauf>;

export function schlussZeilen(beginn: string, t: T): string[] {
  const tage = tageBis(beginn);
  return (tage > 1 ? t("nochTage", { tage }) : tage === 1 ? t("morgen") : t("heute")).split("|");
}

/** Dresscode ohne einen einzigen Buchstaben (aktuell „/“) ist keiner. */
export const dresscodeText = (d: string | null) => (d && /\p{L}/u.test(d) ? d : null);

export const titelAusTitel = (titel: string) => {
  const zeilen = titelZeilen(titel);
  return { zeilen, setzbar: zeilen.every(kannSetzen) };
};

/** Die Ticketvorschau eines Events für Kasse und Bestätigung. */
export function flyerTicket(
  event: Pick<Veranstaltung, "titel" | "untertitel" | "beginn" | "einlass" | "ort">,
  fuss: string,
  locale: string,
  t: T,
  f: F,
): FlyerTicket {
  const z = zeitTexte(event, locale, t, f);
  return {
    zeilen: titelZeilen(event.titel),
    inhalt: {
      tag: z.tag,
      ab: z.ab,
      ort: event.ort.name,
      stadt: event.ort.stadt,
      zusatz: event.untertitel ?? "",
      name: t("deinName"),
      fuss,
    },
  };
}
