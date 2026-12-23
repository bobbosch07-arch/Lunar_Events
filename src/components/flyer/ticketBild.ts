import { GLYPHEN } from "./glyphen";
import { eisBuchstabe, flyerText, kannSetzen, setzeZeile } from "./schrift";

/**
 * Die Ticketvorschau als Bild, für Kaufblatt, Kasse und Bestätigung. Nur
 * Anschauung: Sie trägt weder Code noch Strichmuster, damit niemand sie für
 * ein gültiges Ticket hält. Das echte Ticket ist `TicketKarte`.
 */
export type TicketInhalt = {
  tag: string;
  ab: string;
  ort: string;
  stadt: string;
  /** oben rechts, etwa „Vol. 2“ */
  zusatz: string;
  /** unter der Abrisskante */
  name: string;
  /** kleine Zeile darunter, etwa die Phase */
  fuss?: string;
};

const B = 1080;
const H = 1600;
const T = { x: 53, y: 104, b: 974, h: 906, luecke: 24 };
const ABRISS = 1330;

const reihe = (n: number) => (T.h - T.luecke * (n - 1)) / n;

/** Wo der Würfel auf dem Ticket sitzt, in Prozent der Ticketfläche. */
export function wuerfelAufTicket(zeilen: string[]) {
  const b = eisBuchstabe(zeilen);
  if (!b) return null;
  const r = reihe(zeilen.length);
  return {
    left: `${((T.x + T.b * b.mitte) / B) * 100}%`,
    top: `${((T.y + T.h - r / 2) / H) * 100}%`,
    width: `${(Math.min(Math.max(b.breite, 0.24) * 1.3 * T.b, r * 1.33, T.b * 0.6) / B) * 100}%`,
  };
}

/** Eine Zeile Flyer-Schrift auf ein Canvas, gestreckt auf b × h. */
export function maleZeile(
  x: CanvasRenderingContext2D,
  text: string,
  links: number,
  oben: number,
  b: number,
  h: number,
  ohne = -1,
) {
  const zeile = setzeZeile(text);
  x.save();
  x.translate(links, oben);
  x.scale(b / zeile.b, h / (1000 + zeile.oben));
  x.translate(0, zeile.oben);
  zeile.teile.forEach((t, i) => {
    if (i === ohne) return;
    x.save();
    x.translate(t.x, 0);
    x.fill(new Path2D(t.d));
    x.restore();
  });
  x.restore();
}

export const glyphe = (ch: string): [number, string] => GLYPHEN[ch];

/** Die Schriftfamilie von next/font: Canvas kennt keine CSS-Variablen. */
export function schriftFamilie(): string {
  const wert = getComputedStyle(document.documentElement).getPropertyValue("--font-unbounded").trim();
  return wert || "sans-serif";
}

function bild(src: string): Promise<HTMLImageElement | null> {
  return new Promise((fertig) => {
    const b = new Image();
    b.onload = () => fertig(b);
    b.onerror = () => fertig(null);
    b.src = src;
  });
}

export type TicketStoffe = { korn: HTMLImageElement | null; logo: HTMLImageElement | null; schrift: string };

/** Körnung, Logo und Schrift laden, bevor gezeichnet wird. */
export async function ladeStoffe(): Promise<TicketStoffe> {
  const schrift = schriftFamilie();
  const [korn, logo] = await Promise.all([
    bild("/flyer/koernung.webp"),
    bild("/logo/flyer-zeile.svg"),
    document.fonts.load(`700 80px ${schrift}`).catch(() => null),
    document.fonts.load(`800 80px ${schrift}`).catch(() => null),
  ]);
  return { korn, logo, schrift };
}

export function zeichneTicket(
  canvas: HTMLCanvasElement,
  { korn, logo, schrift }: TicketStoffe,
  zeilen: string[],
  inhalt: TicketInhalt,
  /** Steckt der Buchstabe im Würfel, bleibt seine Stelle leer */
  gefroren: boolean,
) {
  const stil = getComputedStyle(document.documentElement);
  const papier = stil.getPropertyValue("--papier").trim() || "#e8e8e8";
  const tinte = stil.getPropertyValue("--schwarz").trim() || "#050505";
  const L = T.x;
  const R = B - T.x;
  canvas.width = B;
  canvas.height = H;
  const x = canvas.getContext("2d");
  if (!x) return;

  // Papier mit Abrisskerben
  x.beginPath();
  x.rect(0, 0, B, H);
  x.moveTo(30, ABRISS);
  x.arc(0, ABRISS, 30, 0, Math.PI * 2);
  x.moveTo(B + 30, ABRISS);
  x.arc(B, ABRISS, 30, 0, Math.PI * 2);
  x.clip("evenodd");
  x.fillStyle = (korn && x.createPattern(korn, "repeat")) || papier;
  x.fillRect(0, 0, B, H);
  x.fillStyle = x.strokeStyle = tinte;

  const text = (s: string, y: number, groesse: number, dicke: number, rechts = false, max = R - L) => {
    if (!s) return;
    const setze = (px: number) => {
      x.font = `${dicke} ${px}px ${schrift}`;
      x.letterSpacing = `${-px * 0.035}px`;
    };
    setze(groesse);
    const b = x.measureText(s).width;
    if (b > max) setze((groesse * max) / b);
    x.textAlign = rechts ? "right" : "left";
    x.fillText(s, rechts ? R : L, y);
  };

  if (logo) x.drawImage(logo, L, 26, 357, 63);
  text(flyerText(inhalt.zusatz), 78, 32, 700, true, 520);

  const r = reihe(zeilen.length);
  const eis = gefroren ? (eisBuchstabe(zeilen)?.index ?? -1) : -1;
  zeilen.forEach((z, i) => {
    const oben = T.y + i * (r + T.luecke);
    if (kannSetzen(z)) maleZeile(x, z, T.x, oben, T.b, r, i === zeilen.length - 1 ? eis : -1);
    else text(flyerText(z), oben + r * 0.72, Math.min(190, r * 0.6), 800);
  });

  text(flyerText(inhalt.ort), 1118, 28, 700, false, 330);
  text(flyerText(inhalt.stadt), 1156, 28, 700, false, 330);
  text(flyerText(inhalt.tag), 1172, 104, 700, true, 590);
  text(flyerText(inhalt.ab), 1284, 104, 700, true, 680);

  x.setLineDash([3, 18]);
  x.lineCap = "round";
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(L, ABRISS);
  x.lineTo(R, ABRISS);
  x.stroke();
  x.setLineDash([]);

  text(inhalt.name.toLocaleUpperCase("de-DE"), 1450, 62, 800);
  text(flyerText(inhalt.fuss ?? ""), 1528, 34, 700);
}
