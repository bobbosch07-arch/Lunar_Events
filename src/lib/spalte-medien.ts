import { readdir } from "node:fs/promises";
import path from "node:path";
import { dienstClient } from "@/lib/supabase/server";
import { bildUrl } from "@/lib/bilder";

/**
 * Fotos und Clips, die in der Gletscherspalte im Eis eingefroren
 * vorbeiziehen (Black Ice, 16.12.2026). Sie liegen im öffentlichen Speicher
 * `events` im Ordner `spalte/`, hochgeladen mit `scripts/spalte-medien.mjs`
 * (verkleinert, Videos ohne Ton mit Standbild). Keine Tabelle: Was im
 * Ordner liegt, wird gezeigt, nach Namen sortiert.
 *
 * - `dj-1.mp4`, `dj-2.jpg` …: gehört zum DJ-Rahmen mit dieser Nummer
 *   (Reihenfolge des Line-ups).
 * - `name.mp4` mit `name-poster.jpg`: Clip mit Standbild.
 * - `name-farbe.mp4` (mit `name-farbe-poster.jpg`): farbige, bildgleiche
 *   Fassung von `name.mp4`, erscheint beim Antippen.
 * - alles andere: Fotos.
 *
 * Fünf Minuten im Speicher gehalten, damit die Startseite nicht bei jedem
 * Aufruf den Speicher fragt.
 */
export type SpaltenMedium = {
  art: "bild" | "video";
  src: string;
  poster?: string;
  farbe?: { src: string; poster?: string };
};
export type SpaltenMedien = { allgemein: SpaltenMedium[]; djs: Record<number, SpaltenMedium> };

const ORDNER = "spalte";
const VIDEO = /\.(mp4|webm)$/i;
const BILD = /\.(jpe?g|png|webp|avif)$/i;
const POSTER = /-poster\.(jpe?g|png|webp)$/i;
const FARBE = /-farbe\.(mp4|webm)$/i;
const DJ = /^dj-(\d+)[.-]/i;

let gemerkt: { zeit: number; wert: SpaltenMedien } | null = null;

function ordne(namen: string[], url: (name: string) => string): SpaltenMedien {
  const allgemein: SpaltenMedium[] = [];
  const djs: Record<number, SpaltenMedium> = {};
  const vorhanden = new Set(namen);
  const posterZu = (basis: string) => {
    const name = ["jpg", "jpeg", "webp", "png"].map((e) => `${basis}-poster.${e}`).find((p) => vorhanden.has(p));
    return name ? url(name) : undefined;
  };
  for (const name of [...namen].sort()) {
    if (POSTER.test(name) || FARBE.test(name)) continue;
    let medium: SpaltenMedium | null = null;
    if (VIDEO.test(name)) {
      const basis = name.replace(VIDEO, "");
      medium = { art: "video", src: url(name), poster: posterZu(basis) };
      const farbe = ["mp4", "webm"].map((e) => `${basis}-farbe.${e}`).find((f) => vorhanden.has(f));
      if (farbe) medium.farbe = { src: url(farbe), poster: posterZu(`${basis}-farbe`) };
    } else if (BILD.test(name)) {
      medium = { art: "bild", src: url(name) };
    }
    if (!medium) continue;
    const dj = DJ.exec(name);
    if (dj) {
      const nr = Number(dj[1]);
      // Ein Clip geht vor einem Foto desselben DJs
      if (!djs[nr] || medium.art === "video") djs[nr] = medium;
    } else {
      allgemein.push(medium);
    }
  }
  return { allgemein, djs };
}

/** Nur in der Entwicklung: Testmedien aus `public/spalte-test/` (nicht im Repository) */
async function ausTestordner(): Promise<SpaltenMedien> {
  try {
    const namen = await readdir(path.join(process.cwd(), "public", "spalte-test"));
    return ordne(namen, (n) => `/spalte-test/${n}`);
  } catch {
    return { allgemein: [], djs: {} };
  }
}

export async function holeSpaltenMedien(): Promise<SpaltenMedien> {
  if (gemerkt && Date.now() - gemerkt.zeit < 5 * 60_000) return gemerkt.wert;
  try {
    const { data, error } = await dienstClient()
      .storage.from("events")
      .list(ORDNER, { limit: 200, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    const namen = (data ?? []).map((d) => d.name).filter((n) => n && !n.startsWith("."));
    const wert = ordne(namen, (n) => bildUrl(`${ORDNER}/${n}`));
    gemerkt = { zeit: Date.now(), wert };
    return wert;
  } catch (fehler) {
    if (process.env.NODE_ENV !== "production") return ausTestordner();
    console.error("[spalte] Medien nicht lesbar:", fehler instanceof Error ? fehler.message : fehler);
    return { allgemein: [], djs: {} };
  }
}
