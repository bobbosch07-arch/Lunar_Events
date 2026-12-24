/**
 * Telegram für die Verkaufsmeldung einrichten.
 *
 *   node scripts/telegram.mjs chats            wer dem Bot geschrieben hat
 *   node scripts/telegram.mjs test [chat-id]   Probenachricht
 *
 * Liest nur .env.local, fasst keine Datenbank an und gibt den Schlüssel nie aus.
 */
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .map((z) => z.match(/^([A-Z_0-9]+)=(.*)$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2].trim().replace(/^"|"$/g, "")]),
);
const token = env.TELEGRAM_BOT_TOKEN;
if (!token) {
  console.error("TELEGRAM_BOT_TOKEN fehlt in .env.local.");
  process.exit(1);
}
const ruf = async (methode, inhalt = {}) => {
  const a = await fetch(`https://api.telegram.org/bot${token}/${methode}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(inhalt),
  });
  const j = await a.json();
  if (!j.ok) throw new Error(j.description);
  return j.result;
};

const [befehl, wohin] = process.argv.slice(2);
if (befehl === "chats") {
  const chats = new Map();
  for (const u of await ruf("getUpdates")) {
    const c = (u.message ?? u.my_chat_member)?.chat;
    if (c) chats.set(c.id, `${c.type}  ${c.title ?? c.first_name ?? ""}`);
  }
  if (chats.size === 0) console.log("Noch niemand. Dem Bot erst eine Nachricht schreiben.");
  for (const [id, wer] of chats) console.log(id, wer);
} else if (befehl === "test") {
  const ziele = wohin ? [wohin] : (env.TELEGRAM_CHAT_ID ?? "").split(",").filter(Boolean);
  if (ziele.length === 0) console.log("Keine Chat-Nummer. Erst „chats“, dann TELEGRAM_CHAT_ID eintragen.");
  for (const chat_id of ziele) {
    await ruf("sendMessage", { chat_id, text: "✅ Lunar Verkaufsmeldung ist verbunden. Das ist nur ein Test." });
    console.log("geschickt an", chat_id);
  }
} else {
  console.log("node scripts/telegram.mjs chats | test [chat-id]");
}
