/**
 * Fotos und Clips für die Gletscherspalte (Black Ice, Startseite) in den
 * Speicher legen: `events/spalte/`. Gelesen wird der Ordner von
 * `src/lib/spalte-medien.ts`; neue Dateien erscheinen nach höchstens fünf
 * Minuten auf der Seite, ohne Deploy.
 *
 *   node scripts/spalte-medien.mjs liste
 *   node scripts/spalte-medien.mjs hoch <datei> [<datei> …]
 *   node scripts/spalte-medien.mjs hoch <datei> --dj 2     # Foto oder Clip für DJ 2
 *   node scripts/spalte-medien.mjs probe <datei…>          # nur lokal, nach public/spalte-test
 *   node scripts/spalte-medien.mjs weg <name>              # samt Standbild
 *
 * Fotos werden auf höchstens 1600 px verkleinert, Clips auf 720 px Breite,
 * höchstens 15 Sekunden, **ohne Ton**, mit Standbild (`name-poster.jpg`,
 * aus `<clip>.jpg` daneben, sonst aus dem Clip).
 * Eine farbige Fassung heißt wie der Clip mit `-farbe` und erscheint beim
 * Antippen (`party.mp4` und `party-farbe.mp4`).
 * Metadaten (Ort, Kamera, Uhrzeit) fliegen raus. Braucht ffmpeg im Pfad,
 * unter `C:\xampp\ffmpeg\bin` oder in `FFMPEG`.
 *
 * Achtung: Der Ordner ist öffentlich. Nur Bilder hochladen, auf denen die
 * Gäste einverstanden sind, gezeigt zu werden.
 */
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

for (const roh of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const t = roh.trim().match(/^([A-Z_]+)=(.*)$/);
  if (t) process.env[t[1]] ??= t[2].trim();
}

const dienst = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const SPEICHER = "events";
const ORDNER = "spalte";
const VIDEO = /\.(mp4|mov|m4v|webm|mkv)$/i;
const BILD = /\.(jpe?g|png|webp|heic|avif)$/i;

function ffmpeg() {
  const kandidaten = [process.env.FFMPEG, "ffmpeg", "C:/xampp/ffmpeg/bin/ffmpeg.exe"].filter(Boolean);
  for (const k of kandidaten) {
    try {
      execFileSync(k, ["-version"], { stdio: "ignore" });
      return k;
    } catch {}
  }
  throw new Error("ffmpeg nicht gefunden (FFMPEG setzen)");
}

/** H.264 mit dem, was dieses ffmpeg kann */
function h264(ff) {
  const liste = execFileSync(ff, ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (/\blibx264\b/.test(liste)) return ["-c:v", "libx264", "-preset", "slow", "-crf", "26", "-profile:v", "main"];
  if (/\blibopenh264\b/.test(liste)) return ["-c:v", "libopenh264", "-b:v", "1200k"];
  if (/\bh264_mf\b/.test(liste)) return ["-c:v", "h264_mf", "-b:v", "1200k"];
  throw new Error("ffmpeg kann kein H.264");
}

function sauberName(datei) {
  return (
    path
      .basename(datei)
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-poster$/, "-bild") || "medium"
  );
}

/** Mit `probe` geht nichts in den Speicher, sondern in den lokalen Testordner */
let nurProbe = false;

async function lade(datei, ziel, typ) {
  if (nurProbe) {
    mkdirSync("public/spalte-test", { recursive: true });
    copyFileSync(datei, `public/spalte-test/${ziel}`);
    return console.log("  probe:", ziel, `(${Math.round(readFileSync(datei).length / 1024)} KB)`);
  }
  const { error } = await dienst.storage
    .from(SPEICHER)
    .upload(`${ORDNER}/${ziel}`, readFileSync(datei), { contentType: typ, upsert: true, cacheControl: "3600" });
  if (error) throw new Error(`${ziel}: ${error.message}`);
  console.log("  hochgeladen:", ziel, `(${Math.round(readFileSync(datei).length / 1024)} KB)`);
}

async function liste() {
  const { data, error } = await dienst.storage
    .from(SPEICHER)
    .list(ORDNER, { limit: 200, sortBy: { column: "name", order: "asc" } });
  if (error) throw error;
  const namen = (data ?? []).filter((d) => d.name && !d.name.startsWith("."));
  if (!namen.length) return console.log("Noch nichts in spalte/.");
  for (const d of namen) console.log(`${d.name.padEnd(40)} ${Math.round((d.metadata?.size ?? 0) / 1024)} KB`);
}

async function hoch(dateien, dj) {
  if (!dateien.length) throw new Error("Keine Datei angegeben");
  if (dj && dateien.length > 1) throw new Error("--dj geht nur mit einer Datei");
  const ff = ffmpeg();
  const arbeit = mkdtempSync(path.join(tmpdir(), "spalte-"));
  try {
    for (const datei of dateien) {
      if (!existsSync(datei)) throw new Error(`Nicht gefunden: ${datei}`);
      const name = dj ? `dj-${dj}` : sauberName(datei);
      console.log(datei, "→", name);
      if (VIDEO.test(datei)) {
        const mp4 = path.join(arbeit, `${name}.mp4`);
        const bild = path.join(arbeit, `${name}-poster.jpg`);
        execFileSync(ff, ["-v", "error", "-y", "-i", datei, "-t", "15", "-an", "-map_metadata", "-1",
          "-vf", "scale='min(720,iw)':-2", "-fpsmax", "30", ...h264(ff), "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4]);
        // Liegt neben dem Clip ein gleichnamiges .jpg, ist das sein Standbild
        const eigenes = datei.replace(VIDEO, ".jpg");
        execFileSync(ff, ["-v", "error", "-y", ...(existsSync(eigenes) ? ["-i", eigenes] : ["-ss", "0.5", "-i", mp4]),
          "-map_metadata", "-1", "-vf", "scale='min(720,iw)':-2", "-frames:v", "1", "-q:v", "4", bild]);
        await lade(mp4, `${name}.mp4`, "video/mp4");
        await lade(bild, `${name}-poster.jpg`, "image/jpeg");
      } else if (BILD.test(datei)) {
        const jpg = path.join(arbeit, `${name}.jpg`);
        execFileSync(ff, ["-v", "error", "-y", "-i", datei, "-map_metadata", "-1",
          "-vf", "scale='if(gt(iw,ih),min(1600,iw),-2)':'if(gt(iw,ih),-2,min(1600,ih))'", "-q:v", "3", jpg]);
        await lade(jpg, `${name}.jpg`, "image/jpeg");
      } else {
        throw new Error(`Unbekanntes Format: ${datei}`);
      }
    }
  } finally {
    rmSync(arbeit, { recursive: true, force: true });
  }
  if (!nurProbe) console.log("Fertig. Auf der Startseite spätestens in fünf Minuten zu sehen.");
}

async function weg(name) {
  if (!name) throw new Error("Welcher Name? (siehe liste)");
  const basis = name.replace(/\.[^.]+$/, "");
  const { data } = await dienst.storage.from(SPEICHER).list(ORDNER, { limit: 200 });
  const treffer = (data ?? [])
    .map((d) => d.name)
    .filter((n) => n === name || n.replace(/\.[^.]+$/, "") === basis || n.replace(/\.[^.]+$/, "") === `${basis}-poster`);
  if (!treffer.length) return console.log("Nichts gefunden:", name);
  const { error } = await dienst.storage.from(SPEICHER).remove(treffer.map((n) => `${ORDNER}/${n}`));
  if (error) throw error;
  console.log("Entfernt:", treffer.join(", "));
}

const [befehl, ...rest] = process.argv.slice(2);
const djStelle = rest.indexOf("--dj");
const dj = djStelle >= 0 ? Number(rest.splice(djStelle, 2)[1]) : null;
if (djStelle >= 0 && !(dj >= 1 && dj <= 20)) throw new Error("--dj braucht eine Zahl (1, 2, 3 …)");

try {
  if (befehl === "liste") await liste();
  else if (befehl === "hoch") await hoch(rest, dj);
  else if (befehl === "probe") {
    nurProbe = true;
    await hoch(rest, dj);
  } else if (befehl === "weg") await weg(rest[0]);
  else console.log("node scripts/spalte-medien.mjs liste | hoch <datei…> [--dj n] | probe <datei…> | weg <name>");
} catch (fehler) {
  console.error("Fehler:", fehler.message);
  process.exit(1);
}
