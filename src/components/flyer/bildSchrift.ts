import { flyerText, kannSetzen, setzeZeile } from "./schrift";

/**
 * Titelzeilen in Flyer-Schrift als fertiges Bild (data:-Adresse) für die
 * Teilen-Bilder: Dort gibt es keine Schriftdatei, die Umrisse reichen.
 * `rand` lässt oben und unten Platz für Rundungen, die überstehen.
 * null, wenn ein Zeichen fehlt; dann steht der Titel in normaler Schrift.
 */
export function schriftBild(zeilen: string[], breite: number, hoehe: number, farbe: string, rand = 0): string | null {
  if (!zeilen.length || !zeilen.every((z) => kannSetzen(flyerText(z)))) return null;
  const luft = Math.round(hoehe * 0.035);
  const je = (hoehe - luft * (zeilen.length - 1)) / zeilen.length;
  const teile = zeilen.map((zeile, i) => {
    const { b, oben, teile } = setzeZeile(zeile);
    const y = je / (1000 + oben);
    return `<g transform="translate(0 ${i * (je + luft) + oben * y}) scale(${breite / b} ${y})">${teile
      .map((t) => `<path d="${t.d}" transform="translate(${t.x} 0)"/>`)
      .join("")}</g>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${breite}" height="${hoehe + 2 * rand}" viewBox="0 ${-rand} ${breite} ${hoehe + 2 * rand}" fill="${farbe}">${teile.join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
