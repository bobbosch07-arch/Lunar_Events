import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { preisText } from "@/lib/format";
import { EIS_FARBEN } from "@/lib/look";
import type { Veranstaltung } from "@/lib/typen";
import { schriftBild } from "./bildSchrift";
import { titelZeilen } from "./schrift";

const SCHWARZ = EIS_FARBEN["#14062e"];
const PAPIER = EIS_FARBEN["#f7f0ff"];
const GRAU = EIS_FARBEN["#c4b9d5"];
const BREITE = 1088;

/**
 * Das Bild zu einem geteilten Link in Black Ice: Schwarz, Logo, der Name in
 * Flyer-Schrift, darunter Datum, Ort und Preis. Ohne Event der Slogan.
 */
export async function flyerTeilenBild(event: Veranstaltung | null, size: { width: number; height: number }) {
  const logo = await readFile(join(process.cwd(), "public", "logo", "flyer-hell.png"));
  const zeilen = event ? titelZeilen(event.titel) : ["SEE YOU", "AFTER DARK"];
  const titel = schriftBild(zeilen, BREITE, 300, PAPIER);
  const datum = event
    ? new Intl.DateTimeFormat("de-DE", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        timeZone: "Europe/Berlin",
      }).format(new Date(event.beginn))
    : "";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "40px 56px 48px",
          background: SCHWARZ,
          color: PAPIER,
          fontFamily: "sans-serif",
        }}
      >
        <img src={`data:image/png;base64,${logo.toString("base64")}`} width={138} height={99} alt="" />
        {titel ? (
          <img src={titel} width={BREITE} height={300} alt="" />
        ) : (
          <div style={{ display: "flex", fontSize: 104, fontWeight: 900, lineHeight: 1, textTransform: "uppercase" }}>
            {event?.titel ?? ""}
          </div>
        )}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 40, fontWeight: 700 }}>{event ? datum : "Ausgewählte Nächte in Darmstadt"}</div>
            <div style={{ fontSize: 26, color: GRAU }}>
              {event ? `${event.ort.name}, ${event.ort.stadt} · lunar-events.de` : "lunar-events.de"}
            </div>
          </div>
          {event?.ab_preis_cent ? (
            <div
              style={{ display: "flex", padding: "14px 26px", background: PAPIER, color: SCHWARZ, fontSize: 40, fontWeight: 700 }}
            >
              {`ab ${preisText(event.ab_preis_cent, "de")}`}
            </div>
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}
