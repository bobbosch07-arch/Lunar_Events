import { preisText } from "./format";
import { eigeneAdresse, stripe } from "./stripe";
import { dienstClient } from "./supabase/server";

/**
 * Meldet jeden Online-Kauf per Telegram aufs Handy (24.12.2026).
 *
 * Bewusst **ohne Namen und Mailadresse** des Käufers: Telegram sitzt
 * außerhalb der EU, und wer gekauft hat, steht hinter dem Link im
 * Backoffice. Wer hier Kundendaten ergänzt, muss vorher die
 * Datenschutzerklärung ändern. Die Abendkasse meldet nichts.
 *
 * Wirft nie und wartet höchstens ein paar Sekunden: Ein Ausfall von Telegram
 * darf weder den Verkauf noch die Ticketmail aufhalten.
 */

export type VerkaufsDaten = {
  nummer: string;
  gesamtCent: number;
  /** „Karte“, „PayPal“ … */
  weg: string;
  bezahltAm: string;
  event: string;
  /** Tickets dieser Bestellung je Phase, mit dem Stand der Phase */
  phasen: Array<{ name: string; menge: number; verkauft: number; kontingent: number | null }>;
  fastlane: number;
  garderobe: number;
  nachbuchung: boolean;
  code: string | null;
  codeRabattCent: number;
  promoter: string | null;
  promoterWeg: string | null;
  /** Alle bezahlten Tickets des Events (samt Tür) bis zu dieser Bestellung */
  ticketsInsgesamt: number;
  /** Kontingent aller Standardphasen, wie in der Event-Übersicht */
  kontingentInsgesamt: number;
  /** Nur Online-Käufe */
  umsatzCent: number;
  link: string;
};

const zeichen = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** „3/30“, ohne Kontingent nur „3“ */
const stand = (verkauft: number, von: number | null) => (von === null ? `${verkauft}` : `${verkauft}/${von}`);

const PROMOTER_WEG: Record<string, string> = { link: "Link", code: "Code", beides: "Link und Code" };

/** Der Text der Nachricht (Telegram-HTML). */
export function verkaufsText(d: VerkaufsDaten): string {
  const tickets = d.phasen.reduce((s, p) => s + p.menge, 0);
  const uhr = new Intl.DateTimeFormat("de-DE", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d.bezahltAm));
  // Nachgemeldete Käufe sind nicht von heute, dann gehört das Datum dazu
  const tag = (z: Date) =>
    new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit" }).format(z);
  const am = tag(new Date(d.bezahltAm));
  const wann = am === tag(new Date()) ? `${uhr} Uhr` : `${am} um ${uhr} Uhr`;
  const was =
    tickets > 0
      ? `🎟 ${tickets} ${tickets === 1 ? "Ticket" : "Tickets"} verkauft`
      : d.nachbuchung
        ? "🧥 Garderobe nachgebucht"
        : "🧾 Bestellung bezahlt";

  const zeilen = [
    `<b>${was}, ${preisText(d.gesamtCent)}</b>`,
    zeichen([d.event, ...d.phasen.map((p) => `${p.menge} × ${p.name}`)].join(", ")),
    zeichen(`${d.weg}, ${wann}`),
  ];
  const extras = [
    d.fastlane > 0 ? `${d.fastlane} × Fast Lane` : null,
    d.garderobe > 0 ? `${d.garderobe} × Garderobe` : null,
  ].filter(Boolean);
  if (extras.length > 0) zeilen.push(`Dazu: ${extras.join(", ")}`);
  if (d.code) {
    zeilen.push(
      zeichen(`Code: ${d.code}${d.codeRabattCent > 0 ? ` (${preisText(d.codeRabattCent)} Rabatt)` : ""}`),
    );
  }
  if (d.promoter) {
    const weg = d.promoterWeg ? PROMOTER_WEG[d.promoterWeg] : null;
    zeilen.push(zeichen(`Promoter: ${d.promoter}${weg ? ` (${weg})` : ""}`));
  }
  zeilen.push("");
  for (const p of d.phasen) {
    zeilen.push(zeichen(`${p.name}: ${stand(p.verkauft, p.kontingent)}`));
  }
  zeilen.push(
    `<b>Gesamt: ${stand(d.ticketsInsgesamt, d.kontingentInsgesamt || null)}</b>`,
    `Umsatz online: ${preisText(d.umsatzCent)}`,
    `<a href="${d.link}">Bestellung ${zeichen(d.nummer)} ansehen</a>`,
  );
  return zeilen.join("\n");
}

/* ---------- Telegram ---------- */

function zugang() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  // Mehrere Empfänger mit Komma, zum Beispiel später eine Gruppe
  const chats = (process.env.TELEGRAM_CHAT_ID ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  return token && chats.length > 0 ? { token, chats } : null;
}

const ruf = (token: string, methode: string, inhalt: object) =>
  fetch(`https://api.telegram.org/bot${token}/${methode}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(inhalt),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

/** Der Fehlertext von fetch kann die Adresse samt Schlüssel enthalten. */
const ohneSchluessel = (text: string) => text.replace(/bot\d+:[\w-]+/g, "bot…");

/** Für /api/status: Nimmt Telegram Schlüssel und Empfänger wirklich an? */
export async function pruefeVerkaufsmeldung(): Promise<string> {
  const z = zugang();
  if (!z) return "fehlt";
  try {
    const antworten = await Promise.all(z.chats.map((chat_id) => ruf(z.token, "getChat", { chat_id })));
    const schlecht = antworten.find((a) => !a.ok);
    return schlecht ? `abgelehnt_${schlecht.status}` : "gueltig";
  } catch {
    return "nicht_erreichbar";
  }
}

/* ---------- Melden ---------- */

const STRIPE_WEGE: Record<string, string> = {
  card: "Karte",
  paypal: "PayPal",
  klarna: "Klarna",
  link: "Link",
  sepa_debit: "Lastschrift",
};
const WALLETS: Record<string, string> = { apple_pay: "Apple Pay", google_pay: "Google Pay" };

async function zahlweg(art: string | null, referenz: string | null): Promise<string> {
  if (art === "vorkasse") return "Überweisung";
  if (art === "paypal") return "PayPal";
  if (art === "frei") return referenz === "rabattcode" ? "Kostenlos (Code)" : "Testkauf";
  if (art === "stripe" && referenz?.startsWith("pi_")) {
    try {
      const absicht = await stripe().paymentIntents.retrieve(
        referenz,
        { expand: ["latest_charge"] },
        { timeout: 4000, maxNetworkRetries: 0 },
      );
      const beleg = typeof absicht.latest_charge === "object" ? absicht.latest_charge : null;
      const d = beleg?.payment_method_details;
      if (d) return WALLETS[d.card?.wallet?.type ?? ""] ?? STRIPE_WEGE[d.type] ?? d.type;
    } catch {
      // Dann eben ohne die genaue Zahlart
    }
  }
  return art === "stripe" ? "Stripe" : (art ?? "unbekannt");
}

export async function meldeVerkauf(bestellungId: string): Promise<void> {
  const z = zugang();
  if (!z) return;

  try {
    const db = dienstClient();
    // Erst vermerken, dann schicken: Webhook und Bestätigungsseite kommen oft
    // gleichzeitig, nur einer von beiden bekommt hier eine Zeile zurück.
    const { data: b, error } = await db
      .from("bestellungen")
      .update({ verkauf_gemeldet_am: new Date().toISOString() })
      .eq("id", bestellungId)
      .eq("status", "bezahlt")
      .eq("abendkasse", false)
      .is("verkauf_gemeldet_am", null)
      .select(
        `nummer, event_id, gesamt_cent, zahlungsart, zahlung_ref, bezahlt_am, fastlane_menge,
         garderobe_menge, nachbuchung_zu, rabattcode, code_rabatt_cent, promoter_id, promoter_weg`,
      )
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!b) return;
    const bis = (b.bezahlt_am as string | null) ?? new Date().toISOString();

    const [event, alle, positionen, promoter, insgesamt, umsatzCent, weg] = await Promise.all([
      db.from("events").select("titel").eq("id", b.event_id).single(),
      db.from("phasen").select("kontingent").eq("event_id", b.event_id).eq("art", "standard"),
      db
        .from("bestellpositionen")
        .select("phase_id, phase_name, menge, phase:phasen(kontingent)")
        .eq("bestellung_id", bestellungId),
      b.promoter_id ? db.from("promoter").select("name").eq("id", b.promoter_id).maybeSingle() : null,
      zaehleTickets(b.event_id as string, bis),
      summiereUmsatz(b.event_id as string, bis),
      zahlweg(b.zahlungsart as string | null, b.zahlung_ref as string | null),
    ]);

    const phasen = await Promise.all(
      (positionen.data ?? []).map(async (p) => ({
        name: p.phase_name as string,
        menge: p.menge as number,
        verkauft: await zaehleTickets(b.event_id as string, bis, p.phase_id as string),
        kontingent: (p.phase as unknown as { kontingent: number | null } | null)?.kontingent ?? null,
      })),
    );

    const text = verkaufsText({
      nummer: b.nummer as string,
      gesamtCent: b.gesamt_cent as number,
      weg,
      bezahltAm: bis,
      event: (event.data?.titel as string | undefined) ?? "Event",
      phasen,
      fastlane: b.fastlane_menge as number,
      garderobe: b.garderobe_menge as number,
      nachbuchung: Boolean(b.nachbuchung_zu),
      code: b.rabattcode as string | null,
      codeRabattCent: b.code_rabatt_cent as number,
      promoter: (promoter?.data?.name as string | undefined) ?? null,
      promoterWeg: b.promoter_weg as string | null,
      ticketsInsgesamt: insgesamt,
      kontingentInsgesamt: (alle.data ?? []).reduce((s, p) => s + ((p.kontingent as number | null) ?? 0), 0),
      umsatzCent,
      link: `${eigeneAdresse()}/backoffice/bestellungen?suche=${encodeURIComponent(b.nummer as string)}`,
    });

    const antworten = await Promise.allSettled(
      z.chats.map(async (chat_id) => {
        const inhalt = { chat_id, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } };
        let a = await ruf(z.token, "sendMessage", inhalt);
        // Einmal nachfassen, wenn Telegram gerade klemmt
        if (a.status === 429 || a.status >= 500) a = await ruf(z.token, "sendMessage", inhalt);
        if (!a.ok) throw new Error(`HTTP ${a.status}: ${(await a.text()).slice(0, 200)}`);
      }),
    );
    for (const a of antworten) {
      if (a.status === "rejected") {
        console.error("[verkaufsmeldung] nicht zugestellt:", ohneSchluessel(String(a.reason)));
      }
    }
  } catch (fehler) {
    console.error("[verkaufsmeldung]", ohneSchluessel((fehler as Error).message));
  }
}

/** Gültige Tickets aus bezahlten Käufen, online und Tür, ohne Gästeliste und VIP. */
async function zaehleTickets(eventId: string, bis: string, phaseId?: string): Promise<number> {
  let frage = dienstClient()
    .from("tickets")
    .select("id, bestellung:bestellungen!inner(id)", { count: "exact", head: true })
    .eq("bestellung.event_id", eventId)
    .eq("bestellung.status", "bezahlt")
    .lte("bestellung.bezahlt_am", bis)
    .neq("status", "storniert");
  if (phaseId) frage = frage.eq("phase_id", phaseId);
  const { count, error } = await frage;
  if (error) throw new Error(error.message);
  return count ?? 0;
}

async function summiereUmsatz(eventId: string, bis: string): Promise<number> {
  let summe = 0;
  // Die Schnittstelle liefert höchstens 1000 Zeilen auf einmal
  for (let ab = 0; ; ab += 1000) {
    const { data, error } = await dienstClient()
      .from("bestellungen")
      .select("gesamt_cent")
      .eq("event_id", eventId)
      .eq("status", "bezahlt")
      .eq("abendkasse", false)
      .lte("bezahlt_am", bis)
      .order("id")
      .range(ab, ab + 999);
    if (error) throw new Error(error.message);
    for (const z of data ?? []) summe += z.gesamt_cent as number;
    if ((data ?? []).length < 1000) return summe;
  }
}
