"use client";

import { useTranslations } from "next-intl";
import { Knopf } from "../Knopf";

const zeit = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d+/g, "");
const sauber = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");

/** Legt den Termin als .ics-Datei ab. Ohne Ende dauert er sechs Stunden wie `eventEnde`. */
export function KalenderKnopf({
  slug,
  titel,
  start,
  ende,
  ort,
}: {
  slug: string;
  titel: string;
  /** Einlass, sonst Beginn */
  start: string;
  ende: string;
  ort: string;
}) {
  const t = useTranslations("flyer");
  function speichere() {
    const datei = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Lunar Events//Tickets//DE",
      "BEGIN:VEVENT",
      `UID:${slug}@lunar-events.de`,
      `DTSTAMP:${zeit(new Date().toISOString())}`,
      `DTSTART:${zeit(start)}`,
      `DTEND:${zeit(ende)}`,
      `SUMMARY:${sauber(titel)}`,
      `LOCATION:${sauber(ort)}`,
      `DESCRIPTION:${sauber(t("kalenderText"))}`,
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([datei], { type: "text/calendar;charset=utf-8" }));
    a.download = `${slug}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }
  return (
    <Knopf stil="linie" onClick={speichere}>
      {t("kalender")}
    </Knopf>
  );
}
