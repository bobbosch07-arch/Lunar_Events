/**
 * „See you next year“ (29.11.2026, nach THE OPENING): Die öffentliche Seite
 * verschwindet hinter einem schwarzen Loch — der Mond, der sich bis zum
 * 15.01.2027 füllt (`src/components/SchwarzesLoch.tsx`). Fest im Code
 * (entschieden 29.11.); zurück: `SCHWARZES_LOCH = false`.
 *
 * Was trotzdem erreichbar bleibt: alles, was Käufer, Team und Recht
 * brauchen — Tickets und Konto (wer schon gekauft hat), die Werkzeuge des
 * Personals, Promoter-Übersichten, die Bestätigungslinks des Newsletters und
 * Impressum/Datenschutz/AGB (Pflicht, auch auf einer Teaser-Seite).
 */
export const SCHWARZES_LOCH = true;

/** Die Seite hinter dem Loch — der Proxy schreibt alles andere hierhin um. */
export const LOCH_PFAD = "/see-you";

const OFFEN =
  /^\/(?:en\/)?(?:see-you|tickets|konto|anmelden|backoffice|crew|einlass|kasse|garderobe|plan|promoter|newsletter|impressum|datenschutz|agb|styleguide)(?:\/|$)/;

/** Muss dieser Pfad das Loch zeigen? */
export function hinterDemLoch(pfad: string): boolean {
  return SCHWARZES_LOCH && !OFFEN.test(pfad);
}
