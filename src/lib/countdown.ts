/**
 * Countdown-Sperre (Wunsch Bobbo, 23.12.2026): Bis zu diesem Zeitpunkt zeigt
 * jede öffentliche Seite nur den Eiswürfel mit der Sichel und die Zeit
 * (`/countdown`). Danach öffnet die Seite **von selbst**, ohne Deploy: Der
 * Proxy vergleicht bei jedem Aufruf die Uhr des Servers.
 *
 * Neuer Countdown: Zeitpunkt eintragen und deployen. Sofort öffnen: `null`.
 * Immer mit Zeitzone schreiben (Winter +01:00, Sommer +02:00).
 */
export const COUNTDOWN_BIS: string | null = "2026-12-24T12:00:00+01:00";

/**
 * Seit wann das Eis steht. Nur für die Risse: Es reißt von hier bis zum Ende
 * immer weiter.
 */
export const COUNTDOWN_AB = "2026-12-23T22:00:00+01:00";

/** Die Seite mit dem Würfel. Der Proxy schreibt alles andere hierhin um. */
export const COUNTDOWN_PFAD = "/countdown";

/**
 * Offen bleibt, was Käufer, Team und Recht brauchen: Tickets, die Rückkehr
 * von der Zahlung, Angebote der Warteliste (sie haben eine Frist), alle
 * Werkzeuge, Abmeldelinks und die Pflichtseiten. Vorschaubilder auch, sonst
 * zeigen geteilte Links nichts.
 */
const OFFEN =
  /^\/(?:(?:de|en)\/)?(?:countdown|see-you|tickets|konto|anmelden|checkout\/bestaetigung|warteliste|backoffice|crew|einlass|kasse|garderobe|plan|partner|promoter|newsletter|werbung|impressum|datenschutz|agb|styleguide)(?:\/|$)|opengraph-image/;

export function countdownLaeuft(jetzt = Date.now()): boolean {
  return COUNTDOWN_BIS !== null && jetzt < Date.parse(COUNTDOWN_BIS);
}

/** Muss dieser Pfad gerade den Countdown zeigen? */
export function hinterDemCountdown(pfad: string): boolean {
  return countdownLaeuft() && !OFFEN.test(pfad);
}
