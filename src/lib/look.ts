/**
 * Welcher Look gilt für die Gästeseiten (15.12.2026)?
 *
 * - `"violett-nacht"`: unser Standard seit 30.09.2026 (tokens.css, :root).
 *   Er bleibt unangetastet und ist jederzeit zurückholbar.
 * - `"blackice"`: Kapitel 2 im Januar 2027. Kältere Nacht, Eis-Schrift mit
 *   rosa-violetter Kante, Nebel und Schnee statt Sternenstaub. Schreibt nur
 *   Tokens um (`:root:has([data-thema="blackice"])` in tokens.css) und legt
 *   den Nebel hinter die Seite (`BlackIceLook`).
 *
 * Die Werkzeuge des Personals behalten „Klassisch“, die Crew-App ihren Skin.
 * Ticketkarte, Mails, Wallet und Teilen-Bilder fragen denselben Schalter.
 * Zurück zum Standard: `"violett-nacht"` eintragen und deployen.
 */
export const GAESTE_LOOK: "violett-nacht" | "blackice" = "blackice";

export const istBlackIce = (GAESTE_LOOK as string) === "blackice";

/**
 * Für alles, was keine CSS-Variablen kennt (Mails, Wallet, Teilen-Bilder):
 * jede Farbe aus Violett-Nacht und ihr Gegenstück in Black Ice. Gelb und
 * Rosa bleiben, wie auf dem Plakat. Dieselben Werte wie der Black-Ice-Block
 * in tokens.css — ändert sich dort eine Stufe, muss sie hier mit.
 */
export const EIS_FARBEN: Record<string, string> = {
  "#14062e": "#07021a", // nacht-950
  "#1a0840": "#0c0424", // nacht-900
  "#220a4f": "#120632", // nacht-800
  "#2d1260": "#1b0b44", // nacht-700
  "#2d1266": "#1b0b44",
  "#3a1a73": "#271459", // nacht-600
  "#2e0e6b": "#1b0b44",
  "#3a128a": "#271459",
  "#5a3d9e": "#5a4bb0",
  "#5b21c9": "#5b3fd1", // violett-500
  "#8a4dff": "#b69cff", // violett-400 → Eislicht
  "#c4b9d5": "#cdc6ec", // Text 2
  "#9788b0": "#9d94c4", // Text 3
  "#2a0b5e": "#1a0b3b", // tinte
};

/** Ersetzt in einem Text (HTML, SVG, JSON) jede Nachtfarbe durch ihr Eis. */
export function inEisFarben(text: string): string {
  if (!istBlackIce) return text;
  return text.replace(/#[0-9a-fA-F]{6}\b/g, (hex) => EIS_FARBEN[hex.toLowerCase()] ?? hex);
}

/** Eine einzelne Farbe, je nach Look. */
export const farbe = (hex: string): string => (istBlackIce ? (EIS_FARBEN[hex.toLowerCase()] ?? hex) : hex);
