// Der drehende Eiswürfel im Kopf der Ticketmail (src/lib/mail-eis.ts).
// Mailprogramme können kein WebGL, deshalb rechnet hier Chrome dieselbe Szene
// wie auf der Seite (src/components/flyer/eis) Bild für Bild und ffmpeg macht
// eine Schleife daraus: public/mail/eis.gif. Outlook zeigt das erste Bild.
//   node scripts/mail_eis.mjs [arbeitsordner]     CHROME=… FFMPEG=…
import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const B = 600, H = 610, BILDER = 26, TAKT = 10;
const PAPIER = "#e8e8e8", SCHWARZ = "#050505";
const wurzel = path.resolve(import.meta.dirname, "..");
const arbeit = process.argv[2] ?? mkdtempSync(path.join(tmpdir(), "maileis-"));
mkdirSync(arbeit, { recursive: true });
const lies = (p) => readFileSync(path.join(wurzel, p), "utf8");

// Der Winkel kommt von außen, sonst ist es derselbe Würfel.
const ersetze = (s, a, b) => { if (!s.includes(a)) throw new Error("wuerfel.js hat sich geändert: " + a); return s.replace(a, b); };
let wuerfel = lies("src/components/flyer/eis/wuerfel.js");
wuerfel = ersetze(wuerfel, "const turn = (idle = 0) => rot(", "const turn = (idle = 0) => window.dreh ? rot(...window.dreh) : rot(");
wuerfel = ersetze(wuerfel, "antialias: false,", "antialias: false, preserveDrawingBuffer: true,");
wuerfel = ersetze(wuerfel, "clamp(devicePixelRatio, 1.25, touch ? 2 : 1.75)", "2");

const glyphen = lies("src/components/flyer/glyphen.ts").replace(/export const GLYPHEN[^=]*=/, "export const GLYPHEN =").replace(/ as const;/, ";").replace(/^export type.*$/gm, "");
const seite = `<!doctype html><body style="margin:0;width:${B}px;height:${H}px;overflow:hidden"><canvas id="eis" style="position:absolute;inset:0;width:${B}px;height:${H}px"></canvas><div id="platz" style="position:absolute;left:140px;top:278px;width:320px;height:320px"></div>
<script type="module">
import { createIce } from "/wuerfel.js"; import { GLYPHEN } from "/glyphen.js";
// Sichel wie im Countdown (CountdownWuerfel.tsx)
const SICHEL = [1336, "M904 108A574 430 0 1 0 1242 513A442 331 0 1 1 904 108Z"];
const zeile = (g, text, y, h) => {
  let x = 0; const t = [];
  for (const ch of text) { if (ch === " ") { x += 264; continue; } const [b, d] = GLYPHEN[ch]; t.push([x, d]); x += b + 60; }
  const s = ${B - 48} / (x - 60);
  for (const [dx, d] of t) { g.save(); g.translate(24 + dx * s, y); g.scale(s, h / 1000); g.fill(new Path2D(d)); g.restore(); }
};
const hinten = (g) => { g.fillStyle = "${PAPIER}"; g.fillRect(0, 0, ${B}, ${H}); g.fillStyle = "${SCHWARZ}"; zeile(g, "DU BIST", 28, 140); zeile(g, "DABEI", 180, 140); };
window.dreh = [-0.2, 0.13, 0.26];
const eis = createIce(document.getElementById("eis"), { reduced: true, glyphe: SICHEL });
eis.attach(document.getElementById("platz"), (g) => hinten(g));
eis.crack(0.24);
const aus = document.createElement("canvas"); aus.width = ${B}; aus.height = ${H}; const g = aus.getContext("2d");
window.bild = (p) => {
  const w = p * Math.PI * 2;
  window.dreh = [-0.1 + 0.42 * Math.sin(w), 0.06 + 0.13 * Math.cos(w), 0.2 + 0.07 * Math.sin(w + 0.6)];
  eis.repaint(); hinten(g); g.drawImage(document.getElementById("eis"), 0, 0, ${B}, ${H});
  return aus.toDataURL("image/png").slice(22);
};
window.fertig = true;
</script>`;
const dateien = { "/": ["text/html", seite], "/wuerfel.js": ["text/javascript", wuerfel], "/wuerfel.glsl.js": ["text/javascript", lies("src/components/flyer/eis/wuerfel.glsl.js")], "/glyphen.js": ["text/javascript", glyphen] };
const server = createServer((q, a) => { const d = dateien[q.url]; if (!d) return a.writeHead(404).end(); a.writeHead(200, { "content-type": d[0] + ";charset=utf-8" }).end(d[1]); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 6000);
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "maileis-chrome-"))}`, "--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--no-first-run", `--window-size=${B},${H + 200}`, `http://127.0.0.1:${server.address().port}/`], { stdio: "ignore" });
try {
  let ziel;
  for (let i = 0; i < 60 && !ziel; i++) { await warte(200); ziel = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((x) => x.type === "page")).catch(() => null); }
  const ws = new WebSocket(ziel.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  let nr = 0; const offen = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); offen.get(m.id)?.(m.result); });
  const ev = (expression) => new Promise((r) => { offen.set(++nr, (x) => { if (x?.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description); r(x?.result?.value); }); ws.send(JSON.stringify({ id: nr, method: "Runtime.evaluate", params: { expression, returnByValue: true } })); });
  for (let i = 0; i < 50 && !(await ev("window.fertig")); i++) await warte(200);
  for (let i = 0; i < BILDER; i++) writeFileSync(path.join(arbeit, `b${String(i).padStart(2, "0")}.png`), Buffer.from(await ev(`window.bild(${i / BILDER})`), "base64"));
} finally { chrome.kill(); server.close(); }

const gif = path.join(wurzel, "public/mail/eis.gif");
execFileSync(process.env.FFMPEG ?? "ffmpeg", ["-y", "-v", "error", "-framerate", String(TAKT), "-i", path.join(arbeit, "b%02d.png"), "-filter_complex", "format=gray,format=rgb24,split[a][b];[a]palettegen=max_colors=40:stats_mode=full:reserve_transparent=0[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle", "-loop", "0", gif]);
console.log(gif, Math.round(statSync(gif).size / 1024), "KB");
process.exit(0);
