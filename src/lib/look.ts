/**
 * Welcher Look gilt für die Gästeseiten (15.12.2026)?
 *
 * - `"violett-nacht"`: unser Standard seit 30.09.2026 (tokens.css, :root).
 *   Er bleibt unangetastet und ist jederzeit zurückholbar.
 * - `"blackice"`: Kapitel 2 im Januar 2027. Fast schwarz, Gold, ein
 *   Eisblock mit der Sichel als einziges Motiv (seit 18.12.2026). Schreibt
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
  "#14062e": "#050108", // nacht-950
  "#1a0840": "#08030f", // nacht-900
  "#220a4f": "#0a0413", // nacht-800
  "#2d1260": "#140a22", // nacht-700
  "#2d1266": "#140a22",
  "#3a1a73": "#2d1c47", // nacht-600, als Linie etwas heller
  "#4d3579": "#3a2b52",
  "#2e0e6b": "#0a0413",
  "#3a128a": "#140a22",
  "#5a3d9e": "#4a3570",
  "#5b21c9": "#1b0d31", // Kopfflächen
  "#8a4dff": "#3a1d6e",
  "#ffe14a": "#e3b75f", // mondgelb → Gold
  "#ff8fd6": "#b69cff", // rosa → Flieder
  "#f7f0ff": "#f4f0fa",
  "#c4b9d5": "#c5bdd1", // Text 2
  "#9788b0": "#978da8", // Text 3
  "#2a0b5e": "#150a05", // tinte
};

/** Ersetzt in einem Text (HTML, SVG, JSON) jede Nachtfarbe durch ihr Eis. */
export function inEisFarben(text: string): string {
  if (!istBlackIce) return text;
  return text.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => EIS_FARBEN[hex.toLowerCase()] ?? hex);
}

/** Eine einzelne Farbe, je nach Look. */
export const farbe = (hex: string): string => (istBlackIce ? (EIS_FARBEN[hex.toLowerCase()] ?? hex) : hex);
