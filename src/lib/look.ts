/**
 * Welcher Look gilt für die Gästeseiten (15.12.2026)?
 *
 * - `"violett-nacht"`: unser Standard seit 30.09.2026 (tokens.css, :root).
 *   Er bleibt unangetastet und ist jederzeit zurückholbar.
 * - `"blackice"`: Kapitel 2 im Januar 2027. Der Flyer: Off-White und
 *   Schwarz, gestreckte Schrift, ein Eiswürfel (seit 23.12.2026). Schreibt
 *   Tokens um (`:root:has([data-thema="blackice"])` in tokens.css).
 *
 * Die Werkzeuge des Personals behalten „Klassisch“, die Crew-App ihren Skin.
 * Ticketkarte, Mails, Wallet und Teilen-Bilder fragen denselben Schalter.
 * Zurück zum Standard: `"violett-nacht"` eintragen und deployen.
 */
export const GAESTE_LOOK: "violett-nacht" | "blackice" = "blackice";

export const istBlackIce = (GAESTE_LOOK as string) === "blackice";

/**
 * Für alles, was keine CSS-Variablen kennt (Mails, Wallet, Teilen-Bilder):
 * jede Farbe aus Violett-Nacht und ihr Gegenstück in Black Ice. Dieselben Werte wie der Black-Ice-Block
 * in tokens.css — ändert sich dort eine Stufe, muss sie hier mit.
 */
export const EIS_FARBEN: Record<string, string> = {
  "#14062e": "#050505", // nacht-950
  "#1a0840": "#050505", // nacht-900
  "#220a4f": "#050505", // nacht-800
  "#2d1260": "#161616", // nacht-700
  "#2d1266": "#161616",
  "#3a1a73": "#333333", // nacht-600, Linien
  "#4d3579": "#333333",
  "#2e0e6b": "#050505",
  "#3a128a": "#161616",
  "#5a3d9e": "#333333",
  "#5b21c9": "#050505", // Kopfflächen
  "#8a4dff": "#161616",
  "#ffe14a": "#e8e8e8", // mondgelb → Off-White
  "#ff8fd6": "#e8e8e8", // rosa → Off-White
  "#f7f0ff": "#e8e8e8",
  "#c4b9d5": "#b0b0b0", // Text 2
  "#9788b0": "#b0b0b0", // Text 3
  "#2a0b5e": "#050505", // tinte
};

/**
 * Dasselbe für das Stripe-Formular: Es steht in der Kasse auf Papier, also
 * dunkle Schrift auf hellen Feldern (--feld, --schwarz, --auf-grund-2).
 */
export const PAPIER_FARBEN = {
  feld: "#fafafa",
  text: "#050505",
  text2: "#4b4b4b",
} as const;

/** Ersetzt in einem Text (HTML, SVG, JSON) jede Nachtfarbe durch ihr Eis. */
export function inEisFarben(text: string): string {
  if (!istBlackIce) return text;
  return text.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => EIS_FARBEN[hex.toLowerCase()] ?? hex);
}

/** Eine einzelne Farbe, je nach Look. */
export const farbe = (hex: string): string => (istBlackIce ? (EIS_FARBEN[hex.toLowerCase()] ?? hex) : hex);
