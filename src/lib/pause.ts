/**
 * „See you next year“ (29.11.2026, nach THE OPENING): Die öffentliche Seite
 * verschwindet hinter einem schwarzen Loch — der Mond, der sich bis zum
 * 15.01.2027 füllt (`src/components/SchwarzesLoch.tsx`). Fest im Code
 * (entschieden 29.11.); zurück: `SCHWARZES_LOCH = false`. Seit 16.12.2026
 * aus (Wunsch Bobbo): Die Seite ist offen, BLACK ICE am 23.01. im Verkauf.
 *
 * Was trotzdem erreichbar bleibt: alles, was Käufer, Team und Recht
 * brauchen — Tickets und Konto (wer schon gekauft hat), die Werkzeuge des
 * Personals, Promoter-Übersichten, die Bestätigungslinks des Newsletters und
 * Impressum/Datenschutz/AGB (Pflicht, auch auf einer Teaser-Seite).
 */
export const SCHWARZES_LOCH = false;

/**
 * Wie das Loch aussieht (15.12.2026). `"standard"` ist der Lunar-Look, das
 * Original vom 29.11. (`SchwarzesLoch`) — er bleibt unser Standard und wird
 * nicht angefasst. `"blackice"` ist Kapitel 2 im Januar 2027: gefrorener
 * Mond (`SchwarzesLochEis`) und der Eis-Schriftzug (`EisSchrift`).
 * Zurück zum Standard: hier `"standard"` eintragen.
 */
export const LOCH_LOOK: "standard" | "blackice" = "blackice";

/** Die Seite hinter dem Loch — der Proxy schreibt alles andere hierhin um. */
export const LOCH_PFAD = "/see-you";

const OFFEN =
  /^\/(?:en\/)?(?:see-you|tickets|konto|anmelden|backoffice|crew|einlass|kasse|garderobe|plan|promoter|newsletter|impressum|datenschutz|agb|styleguide)(?:\/|$)/;

/** Muss dieser Pfad das Loch zeigen? */
export function hinterDemLoch(pfad: string): boolean {
  return SCHWARZES_LOCH && !OFFEN.test(pfad);
}
