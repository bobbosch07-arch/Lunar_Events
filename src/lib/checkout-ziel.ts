import { gemerkteEinladung, gemerkterCode } from "./rabatt";
import { promoAusAdresse } from "./promoter";

/** Mehr als zwanzig Tickets auf einmal ist keine Bestellung, das ist eine
 *  Gruppenanfrage — die läuft über VIP. Zwanzig laut Fragebogen vom
 *  16.09.2026; dieselbe Grenze prüft die Kasse (checkout/page.tsx). */
export const MAX_JE_PHASE = 20;

/**
 * Der Weg zur Kasse, für Ticketauswahl und Kaufblatt gleich. Nur im Browser.
 *
 * Die Auswahl steht in der Adresse, damit sie einen Neuladen des Browsers
 * übersteht und sich weiterreichen lässt. Ein Code aus einem Link reist mit;
 * eintragen muss ihn niemand. Das Promoter-Kürzel reist nur in der Adresse —
 * gespeichert wird es nie.
 */
export function checkoutZiel(eventSlug: string, auswahl: Record<string, number>, imPresale: boolean): string {
  const teile = Object.entries(auswahl)
    .map(([id, menge]) => `${id}:${menge}`)
    .join(",");
  const code = gemerkterCode();
  const promo = promoAusAdresse();
  const einladung = imPresale ? gemerkteEinladung() : null;
  return (
    `/checkout?event=${eventSlug}&p=${teile}` +
    (code ? `&code=${encodeURIComponent(code)}` : "") +
    (promo ? `&promo=${promo}` : "") +
    (einladung ? `&einladung=${einladung}` : "")
  );
}
