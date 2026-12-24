import { kannSetzen, titelZeilen } from "@/components/flyer/schrift";
import type { TicketMail } from "./mail";
import { eigeneAdresse } from "./stripe";

/**
 * Die Ticketmail in Black Ice (24.12.2026): oben ein Eiswürfel, der sich
 * dreht, darunter je Person ein Ticket wie auf der Ticketseite, mit Name und
 * QR-Code direkt in der Mail.
 *
 * - Der Würfel ist ein GIF (`scripts/mail_eis.mjs`), weil Mailprogramme kein
 *   WebGL können. Outlook am Rechner zeigt nur das erste Bild.
 * - QR-Codes und Titel sind echte Bilder von der eigenen Adresse
 *   (`/api/mailbild/…`): SVG und eingebettete Bilder zeigt Gmail nicht. Alle
 *   haben einen eigenen hellen Grund, damit sie auch dann stimmen, wenn ein
 *   Mailprogramm im Dunkelmodus die Farben dreht.
 * - Unbounded lädt nur, wer Webschriften in Mails kann (Apple Mail). Alle
 *   anderen sehen Arial; Titel und Kopf sind deshalb Bilder.
 */
const SCHWARZ = "#050505";
const PAPIER = "#e8e8e8";
const GRAU = "#4b4b4b";
const SCHRIFT = "Unbounded,'Helvetica Neue',Helvetica,Arial,sans-serif";
const FETT = "Unbounded,'Arial Black','Helvetica Neue',Arial,sans-serif";

export type MailTicket = {
  code: string;
  name: string | null;
  /** Phase, z. B. „Early Bird" */
  art: string;
  fastlane: boolean;
};

const maskiere = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function ticket(t: MailTicket, daten: TicketMail, slug: string): string {
  const bild = eigeneAdresse();
  const titel = maskiere(daten.eventTitel);
  const titelStil = `font-family:${FETT};font-size:34px;font-weight:900;line-height:1.05;text-transform:uppercase;color:${SCHWARZ};`;
  const kopf = kannSetzen(titelZeilen(daten.eventTitel).join(" "))
    ? `<img src="${bild}/api/mailbild/titel/${encodeURIComponent(slug)}" width="524" alt="${titel}" style="display:block;border:0;width:100%;max-width:524px;height:auto;${titelStil}" />`
    : `<div style="${titelStil}">${titel}</div>`;
  const feld = (name: string, wert: string) =>
    `<td width="50%" valign="top" style="padding:0 8px 0 0;"><div style="font-size:12px;color:${GRAU};">${name}</div><div style="margin-top:3px;font-size:14px;font-weight:700;line-height:1.4;">${wert}</div></td>`;
  const kerbe = (seite: "left" | "right") =>
    `<td width="10" style="width:10px;font-size:0;line-height:0;"><div style="width:10px;height:20px;background:${SCHWARZ};border-radius:${seite === "left" ? "0 10px 10px 0" : "10px 0 0 10px"};">&nbsp;</div></td>`;

  return `<tr><td style="padding:0 0 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${PAPIER}" style="width:100%;background:${PAPIER};color:${SCHWARZ};">
<tr><td style="padding:16px 18px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td valign="middle"><img src="${bild}/mail/logo-papier.png" width="124" alt="Lunar Events" style="display:block;border:0;width:124px;height:auto;" /></td>
<td valign="middle" align="right" style="font-size:12px;font-weight:700;line-height:1.6;text-transform:uppercase;">${maskiere(t.art)}${
    t.fastlane
      ? ` <span style="display:inline-block;padding:3px 8px;background:${SCHWARZ};color:${PAPIER};white-space:nowrap;">Fast Lane</span>`
      : ""
  }</td></tr></table></td></tr>
<tr><td style="padding:0 18px;">${kopf}</td></tr>
<tr><td style="padding:18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${feld("Wann", daten.wann)}${feld("Wo", maskiere(daten.ort))}</tr></table></td></tr>
<tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${kerbe("left")}<td valign="middle" style="padding:0 10px;"><div style="height:0;border-top:4px dotted ${SCHWARZ};font-size:0;line-height:0;">&nbsp;</div></td>${kerbe("right")}</tr></table></td></tr>
<tr><td style="padding:16px 18px 18px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="table-layout:fixed;width:100%;"><tr>
<td width="140" valign="top" style="width:140px;"><img src="${bild}/api/mailbild/qr/${t.code}" width="140" height="140" alt="QR-Code ${t.code}. Wird er nicht angezeigt: Bilder laden oder unten auf Tickets öffnen tippen." style="display:block;border:0;width:140px;height:140px;background:#ffffff;font-size:12px;line-height:1.4;color:${SCHWARZ};" /></td>
<td valign="middle" style="padding-left:16px;">
<div style="font-family:${FETT};font-size:${t.name && Math.max(...t.name.split(/[\s-]+/).map((w) => w.length)) > 9 ? 13 : 17}px;font-weight:900;line-height:1.25;text-transform:uppercase;overflow-wrap:anywhere;word-break:break-word;">${t.name ? maskiere(t.name) : "Name fehlt noch"}</div>
<div style="margin-top:8px;font-size:12px;line-height:1.5;color:${GRAU};">${
    t.name ? "Am Einlass scannen lassen. Helligkeit hochdrehen." : "Trag ihn bitte über „Tickets öffnen“ ein. Am Einlass kontrollieren wir Ausweise."
  }</div></td></tr></table>
<div style="margin-top:14px;font-size:11px;line-height:1.6;color:${GRAU};">${t.code}<br />Bestellnummer ${maskiere(daten.bestellnummer)}</div>
</td></tr></table></td></tr>`;
}

export function ticketMailEis(daten: TicketMail & { tickets: MailTicket[]; slug: string }): string {
  const bild = eigeneAdresse();
  const mehrere = daten.tickets.length > 1;
  const marken = daten.garderobe ?? 0;
  const absatz = (t: string) => `<p style="margin:0 0 12px;">${t}</p>`;

  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light only" />
<meta name="supported-color-schemes" content="light only" />
<style>:root{color-scheme:light only;}
@font-face{font-family:Unbounded;src:url('${bild}/mail/unbounded.woff2') format('woff2');font-weight:200 900;font-style:normal;}</style>
<!--[if mso]><style>td,div,p,a,span{font-family:Arial,sans-serif !important;}</style><![endif]-->
</head>
<body style="margin:0;padding:0;background:${SCHWARZ};">
<div style="display:none;max-height:0;overflow:hidden;">${mehrere ? "Deine QR-Codes sind drin, einer je Person." : "Dein QR-Code ist drin."}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${SCHWARZ}" style="background:${SCHWARZ};">
<tr><td align="center" style="padding:16px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;font-family:${SCHRIFT};font-size:14px;line-height:1.6;color:${PAPIER};">
<tr><td bgcolor="${PAPIER}" style="background:${PAPIER};line-height:0;"><img src="${bild}/mail/eis.gif" width="560" alt="Du bist dabei" style="display:block;border:0;width:100%;max-width:560px;height:auto;font-family:${FETT};font-size:40px;font-weight:900;line-height:1.1;text-transform:uppercase;color:${SCHWARZ};" /></td></tr>
<tr><td style="padding:24px 6px 14px;">
${absatz(daten.vorname ? `Hallo ${maskiere(daten.vorname)},` : "Hallo,")}
${absatz(
  mehrere
    ? `hier sind deine ${daten.tickets.length} Tickets für <strong>${maskiere(daten.eventTitel)}</strong>. Jede Person zeigt am Einlass ihren eigenen QR-Code.`
    : `hier ist dein Ticket für <strong>${maskiere(daten.eventTitel)}</strong>. Am Einlass zeigst du einfach den QR-Code.`,
)}
${marken > 0 ? absatz(`${marken === 1 ? "Deine Garderobenmarke steht" : `Deine ${marken} Garderobenmarken stehen`} auf der Ticketseite.`) : ""}
</td></tr>
${daten.tickets.map((t) => ticket(t, daten, daten.slug)).join("\n")}
<tr><td style="padding:4px 0 24px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="${PAPIER}" style="background:${PAPIER};"><a href="${daten.ticketLink}" style="display:block;padding:20px 16px;font-family:${FETT};font-size:16px;font-weight:900;line-height:1.2;text-transform:uppercase;text-decoration:none;color:${SCHWARZ};">${mehrere ? "Tickets öffnen" : "Ticket öffnen"}</a></td></tr></table></td></tr>
<tr><td style="padding:0 6px 24px;font-size:12px;line-height:1.7;color:#b0b0b0;">
${absatz("Dort kannst du bis zum Beginn Namen ändern.")}
${daten.paesse?.length ? absatz("Im Anhang liegen deine Pässe für Apple Wallet. Einmal antippen und hinzufügen.") : ""}
${absatz("Kein Netz am Einlass? Mach vorher einen Screenshot vom QR-Code.")}
${absatz("Jeder QR-Code gilt für eine Person und nur einmal. Leite die Mail nur an Leute weiter, denen du vertraust.")}
</td></tr>
<tr><td style="padding:20px 6px 28px;border-top:3px solid ${PAPIER};font-size:12px;line-height:1.7;color:#b0b0b0;">
<div style="margin-bottom:8px;font-family:${FETT};font-size:16px;font-weight:900;text-transform:uppercase;color:${PAPIER};">See you after dark</div>
Lunar Events · <a href="${bild}" style="color:#b0b0b0;">lunar-events.de</a><br />Fragen? Antworte einfach auf diese Mail.
</td></tr>
</table></td></tr></table></body></html>`;
}
