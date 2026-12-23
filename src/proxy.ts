import createMiddleware from "next-intl/middleware";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { COUNTDOWN_PFAD, hinterDemCountdown } from "./lib/countdown";
import { hinterDemLoch, LOCH_PFAD } from "./lib/pause";
import { SUPABASE_URL, SUPABASE_OEFFENTLICH } from "./lib/supabase/umgebung";

const sprache = createMiddleware(routing);

/**
 * Zwei Aufgaben in einem Durchlauf:
 *
 * 1. Sprache bestimmen und gegebenenfalls umleiten (next-intl).
 * 2. Die Anmeldesitzung auffrischen. Ohne das läuft der Zugangstoken
 *    irgendwann ab, und der Gast wird mitten im Betrieb abgemeldet —
 *    Server-Komponenten können Cookies nämlich nicht selbst erneuern.
 *
 * Die Reihenfolge zählt: Erst die Antwort von next-intl holen, dann die
 * aufgefrischten Cookies hineinschreiben. Andersherum gingen sie
 * verloren.
 */
export default async function proxy(eingang: NextRequest) {
  // „See you next year“ (pause.ts): Öffentliche Seiten zeigen das schwarze
  // Loch. Umgeschrieben, nicht umgeleitet — die Adresse im Browser bleibt,
  // und nach dem Abschalten führt jeder alte Link wieder dorthin.
  // Der Countdown (countdown.ts) geht denselben Weg. Dort bleiben POSTs
  // unberührt: Das sind Server-Aktionen, und wer beim Start der Sperre schon
  // in der Kasse steht, soll zu Ende zahlen können.
  let anfrage = eingang;
  const lesen = eingang.method === "GET" || eingang.method === "HEAD";
  const sperre =
    lesen && hinterDemCountdown(eingang.nextUrl.pathname)
      ? COUNTDOWN_PFAD
      : hinterDemLoch(eingang.nextUrl.pathname)
        ? LOCH_PFAD
        : null;
  if (sperre) {
    const ziel = eingang.nextUrl.clone();
    ziel.pathname = (/^\/en(?:\/|$)/.test(eingang.nextUrl.pathname) ? "/en" : "") + sperre;
    anfrage = new NextRequest(ziel, eingang);
  }

  let antwort = sprache(anfrage);
  // Bei /en/… schreibt next-intl nicht um, sondern lässt durch — dann gälte
  // wieder der ursprüngliche Pfad. In dem Fall selbst umschreiben und die
  // Kopfzeilen von next-intl (Sprache) mitnehmen.
  if (anfrage !== eingang && !antwort.headers.has("x-middleware-rewrite") && !antwort.headers.has("location")) {
    const umgeschrieben = NextResponse.rewrite(anfrage.nextUrl);
    antwort.headers.forEach((wert, name) => {
      if (name !== "x-middleware-next") umgeschrieben.headers.set(name, wert);
    });
    antwort = umgeschrieben;
  }

  const url = SUPABASE_URL;
  const schluessel = SUPABASE_OEFFENTLICH;
  if (!url || !schluessel) return antwort;

  // Ohne Sitzungscookie gibt es nichts aufzufrischen. Das spart bei jedem
  // Aufruf eines Gastes eine Runde zum Auth-Server — und die Vorabladungen
  // des Backoffice fragen nicht fuenfmal dasselbe nach.
  const hatSitzung = anfrage.cookies
    .getAll()
    .some(({ name }) => name.startsWith("sb-") && name.includes("auth-token"));
  if (!hatSitzung) return antwort;

  const db = createServerClient(url, schluessel, {
    cookies: {
      getAll() {
        return anfrage.cookies.getAll();
      },
      setAll(gesetzte) {
        gesetzte.forEach(({ name, value, options }) => {
          antwort.cookies.set(name, value, options);
        });
      },
    },
  });

  // Der Aufruf selbst ist der Punkt: er erneuert den Token, falls nötig.
  await db.auth.getUser();

  return antwort;
}

export const config = {
  // Alles ausser Next-Interna, API-Routen und Dateien mit Endung.
  //
  // "auth" muss mit heraus: Die Rückkehr vom Anmeldelink liegt außerhalb
  // der Sprachordner. Ohne diese Ausnahme versucht next-intl, daraus
  // eine Sprache zu machen, und jeder Anmeldelink endet auf 404 — die
  // Anmeldung funktioniert dann überhaupt nicht.
  matcher: "/((?!api|auth|_next|_vercel|.*\\..*).*)",
};
