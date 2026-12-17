# Lunar Events — Ticketing

Website und Handy-Oberflächen für **Lunar Events**, ein Veranstalter für
gehobene Nightlife-Events (Darmstadt). Zielgruppe
18–30. Tickets werden online verkauft, am Einlass gescannt, VIP wird
angefragt statt gekauft.

Das Markenbriefing des Kunden ist Gesetz. Es steht in
[`docs/briefing.md`](docs/briefing.md) — bei gestalterischen Fragen gilt
es vor allem anderen.

## Stack

- Next.js 16 (App Router) + React 19 + TypeScript
- **Vanilla-CSS mit Design-Tokens, kein Tailwind.** Das Briefing verbietet
  willkürliche Farben, Schriftgrade und Radien; ein Token-System in reinem
  CSS ist die direkteste Form davon.
- Supabase (Auth + Postgres) — Migrationen in `supabase/migrations/`
- next-intl, Deutsch ohne Präfix, Englisch unter `/en`
- Bezahlung: Stripe **und** PayPal (beides, nicht entweder/oder)

## Befehle

```bash
npm run dev      # Entwicklung auf :3000
npm run build    # prüft auch die Typen
npm run lint

npx supabase db push --yes    # Migrationen einspielen
node scripts/testdaten.mjs    # Testwelt anlegen, --weg entfernt sie
node scripts/mitarbeiter.mjs  # Personal auflisten/anlegen
node scripts/zahlung-testen.mjs    # Stripe-Kauf ohne Browser durchspielen
node scripts/einlass-testen.mjs    # Entwerten mit echter Anmeldung
node scripts/backoffice-testen.mjs # Zugriffsregeln fürs Backoffice
node scripts/rabattcodes-testen.mjs # Rabattcodes an der echten DB, räumt selbst auf
node scripts/promoter-testen.mjs    # Promoter-Zuordnung und Statistik, räumt selbst auf
node scripts/presale-testen.mjs     # Presale, Einladungen, Abmelden, räumt selbst auf
node scripts/warteliste-testen.mjs  # Warteliste: Reihenfolge, Frist, Freigeben, räumt selbst auf
node scripts/gaesteliste-testen.mjs # Gästeliste mit echten Anmeldungen (Admin/Bar/Einlass), räumt selbst auf
node scripts/rollen-testen.mjs      # Rollen und zweiter Faktor, mit echten Einmalcodes
node scripts/schichtplan-testen.mjs # Schichtplan: einteilen, sehen, ein- und auschecken
node scripts/kasse-testen.mjs       # Abendkasse: bar, QR, Kontingent, Kassenstand, Rechte
node scripts/garderobe-testen.mjs   # Garderobe: Kasse, Verfall, Nachbuchen, Tresen, Rechte
node scripts/vip-testen.mjs         # VIP-Tickets: ausstellen, ändern, Einlass, stornieren
node scripts/ticketnamen-testen.mjs # Namen je Ticket: Kasse, Ändern, Scanner (auch offline)
node scripts/partnerlink-testen.mjs [http://localhost:3007] # Partnerlink: Rechte, mit Adresse auch die Seite
node scripts/einlass-last.mjs [1000] [6]  # Lasttest Einlass: Tickets, Geräte, Sonderfälle, räumt auf
node scripts/einlass-testbogen.mjs anlegen <datei.html> | weg  # QR-Bogen zum Scannen am Handy
```

`zahlung-testen.mjs` und `einlass-testen.mjs` sind älter und nehmen das
**erste veröffentlichte Event** — seit es „The Opening“ gibt, also das echte.
Sie scheitern derzeit an der Phasenfolge (0010), bevor sie etwas anlegen.
Nicht laufen lassen, bis sie wie die anderen ein eigenes Test-Event anlegen.

**`/api/status` sagt, womit eine Auslieferung wirklich verbunden ist** —
Datenbank, Stripe, Mailversand, gefundene Variablennamen. Entstanden,
nachdem die öffentliche Seite eine Weile Beispieldaten zeigte, weil in
Vercel die Zugangsdaten fehlten. Von außen sah alles normal aus.

Die Vorschau im Browser-Pane greift auf `.claude/launch.json` manchmal die
falsche Konfiguration — dann `npm run dev` im Hintergrund starten und die
Seite über `preview_start` mit `url` öffnen.

## Gestaltung — bitte nicht neu erfinden

### Violett-Nacht (seit 30.09.2026) — alles, was Gäste sehen

Lunar Events ist Bobbos eigenes Unternehmen; „der Kunde“ weiter unten meint
ihn. Am 30.09.2026 hat er den Look getauscht: mehr Farbe, mehr Spaß,
Referenz splash-festival.de (nur Stil und Schrift, nicht kopiert). Gewählt
aus zwei Runden Lookboards: **B „Violett-Nacht“ mit der Sichel aus B2**.
Vorlage: [`docs/redesign-final.html`](docs/redesign-final.html), die
Runden davor in `docs/redesign-boards*.html`.

- **Schrift:** Unbounded (900) für Überschriften und Knöpfe, immer
  Versalien (`--tt-display`). Instrument Serif kursiv für **ein**
  Akzentwort im rosa Balken — im Text markiert als `<akzent>…</akzent>`,
  gerendert mit `t.rich(…, { akzent })` aus `components/Deko.tsx`
  (Klasse `.akzentwort`). DM Sans für alles andere.
- **Farben:** Nacht-Violett als Grund, **Mondgelb = alles Anklickbare**
  (`--signal`) mit hartem rosa Schatten, Rosa = Akzentbalken und Sticker
  (`--hl`), Lila-Weiß als Text. Rosa und Gelb tragen keinen kleinen Text
  auf hellem Grund.
- **Flächen über `data-grund`** wie bisher: ohne = Nacht, `tief`,
  `gedaempft`, `gelb`, `rosa`. Auf Gelb und Rosa werden Knöpfe von selbst
  dunkel, weil `--signal` dort Tinte ist.
- **Die Sichel** (`.sichel` in globals.css) ist das wiederkehrende Motiv:
  Hero, Eventposter, später Ticket und Story. Ihr Loch muss über den Rand
  ragen, sonst wird sie ein Ring (Rückmeldung 30.09.2026).
- **Logo (seit 30.09.2026 farbig):** gelbe Sichel, rosa Sterne, „LUNAR“
  Lila-Weiß, „EVENTS“ Rosa — von Bobbo als fertige Datei geliefert
  (Quellen in `assets/logo/*-quelle.png`), nur zugeschnitten:
  `public/logo/lunar-farbig.png`, `mark-farbig.png` (Sichel allein, auch
  Favicon und Apple-Icon) und `lunar-slogan.png` (Sub-Logo mit „SEE YOU
  after dark“, `<SloganLogo />`, steht als Gruß in der Fußzeile).
  `<Logo ton="farbig">` auf Gästeseiten; ivory/navy/gold nur noch im
  klassischen Look. Nicht nachbauen, nicht zur Laufzeit färben.
- **Cosmos-Deko** (Bobbos Designs in `Designs/cosmos/`, README dort;
  ausgeliefert aus `public/cosmos/`): Sternenstaub als `--sternenstaub`
  auf allen Nacht-Flächen (nicht auf Gelb, Rosa, klassisch), einzelne
  Widgets über `<Kosmos teil=… />` aus `Deko.tsx` in einem `cosmos-host`.
  Regeln aus der README: pro Bildschirm höchstens ein großes Widget und
  drei bis fünf Funkeln, nie über Text, große auf dem Handy aus.
- **Events ohne Foto** zeigen ein erzeugtes Poster (`EventPoster`):
  Verlauf, Sichel, Titel. Ein hochgeladenes Bild geht vor, außer im
  Backoffice ist „Automatisches Poster statt Bild zeigen“ angehakt
  (`events.poster_statt_bild`, 0038). Wer eine neue Fläche mit Eventbild
  baut, fragt `sichtbaresBild(event)` statt `event.bild`.
- **Laufband und Sticker** (`Laufband`, `verkaufsHinweis` in typen.ts)
  kommen nur aus echten Daten: „Presale läuft“ steht nur im Presale-Fenster.
- **„Tickets sichern“** oben auf der Startseite und „Tickets“ in der
  Kopfzeile führen zur Ticketauswahl des nächsten Events mit freien Tickets
  (Wunsch 30.09.2026). Auf der Eventseite zur eigenen, mit Promoter-Kürzel.
- **Keine harten Kanten im Hintergrund** (Wunsch 01.10.2026, „wie
  Nordlichter ineinander verlaufen“). Ein festes Nordlicht-Leuchten hinter
  der Seite war kurz drin und ist auf Wunsch wieder raus — es geht um die
  Übergänge, nicht um zusätzliches Licht. Abschnitte ohne `data-grund`
  sind durchsichtig; Nacht-Flächen (`gedaempft`, `tief`, `dunkel`) laufen
  oben und unten über `--uebergang` weich aus. **Gelb und Rosa nicht** —
  die gelten als Karte und behalten ihre Kanten (Wunsch 01.10.2026). Heros malen
  ihren Himmel in `::before` und blenden ihn unten aus, die Fußzeile läuft
  oben ein. Seiten-Rahmen (Kasse, Bestätigung, Ticket) haben deshalb
  **keine** eigene Hintergrundfarbe — sonst verschwindet der Cosmos.
  Karten und Kästen behalten ihre Kanten. Im klassischen Look ist das
  aus (`--uebergang: 0px`).
- **Stripe-Formular** (`StripeZahlung`): dunkle Felder wie die Kasse,
  Auswahl in Mondgelb mit hartem Schatten, Systemschrift (eine `var()`
  im Stripe-Rahmen machte die Schriftangabe ungültig → Serifen). Die
  Zahlarten-Liste ist ein Accordion und braucht eigene Regeln
  (`.AccordionItem`). Farben stehen als Literale, weil Stripe keine
  CSS-Variablen kennt — ändert sich ein Token, muss der Wert mit.
  **Reihenfolge der Zahlarten** (`paymentMethodOrder`, 14.10.2026): Apple
  Pay, Google Pay, Karte, Link, Lastschrift, Klarna, **PayPal zuletzt**.
  Auswertung THE OPENING: 18 von 30 zahlten mit PayPal, über Stripe 0,68 €
  bei 5,99 € (PayPal 0,57 € + Stripe 0,11 €), Karte 0,34 €; PayPal machte
  14,05 € von 19,27 € Gebühren. Direkt über PayPal (schon gebaut, ohne
  Zugangsdaten) spart nur die 0,11 € und lohnt den zweiten Anbieter nicht.
- **Ticket** (`TicketKarte`): violetter Kopf mit angeschnittener Sichel
  (`--sichel-maske`), rosa Typ-Marke, gelbe Beschriftungen, harter rosa
  Schatten (VIP: gelb). Der QR-Code bleibt auf Weiß.
- **Außerhalb der Seite** (Etappe 5): Die **Mails** (`mail.ts`,
  `huelle`/`kopfBalken`) haben Nacht als Grund, einen violetten Kopf mit
  dem farbigen Logo (als Bild von der eigenen Adresse), gelbe Beschriftungen,
  gelbe Knöpfe mit rosa Schattenkante (`border-right/bottom`, weil
  Mailprogramme keinen `box-shadow` können) und unten den Slogan;
  `color-scheme: dark`, damit nichts umgekehrt wird. Zum Ansehen ohne
  Versand: `mail.ts` mit `tsc` nach CommonJS übersetzen und `fetch`
  abfangen. Die **Teilen-Bilder**: `events/[slug]/opengraph-image.tsx`
  als Poster (große Sichel, rosa Datum, gelber Preis), dazu
  `[locale]/opengraph-image.tsx` mit dem Slogan-Logo für alle übrigen
  Seiten. Beide ohne Unbounded (bräuchte eine eingebettete TTF/WOFF).
  Der **Wallet-Pass**: `PASS_FARBEN` in Nacht, Lila-Weiß und Mondgelb,
  Bilder aus `scripts/wallet_bilder.py` (schreibt nach `assets/wallet`
  und `public/wallet`). Google übernimmt Farbe und Logo nur beim ersten
  Anlegen der Event-Klasse — ein schon angelegtes Event behält den alten
  Kopf. In allen dreien stehen die Farben als Literale.
- **Achtung bei Tokens, die andere Tokens benutzen:** `--x: var(--signal)`
  auf `:root` wird dort aufgelöst und wechselt auf Gelb nicht mit.
  Komponenten benutzen deshalb `var(--signal)` direkt.

### Black Ice — Kapitel 2, Januar 2027 (seit 15.12.2026)

Dritter Look neben Violett-Nacht, für alle Gästeseiten, Ticketkarte, Mails,
Wallet und Teilen-Bilder. **Violett-Nacht bleibt unser Standard** und ist
nicht angefasst: Schalter `GAESTE_LOOK` in `src/lib/look.ts`
(`"violett-nacht"` | `"blackice"`), zurück heißt umstellen und deployen.
Entwürfe auf der Claude-Design-Leinwand „Black Ice“ (Frostchrom ausgebaut).

- **Eingeschaltet** durch `<BlackIceLook />` im Layout: setzt
  `data-thema="blackice"`, außer auf Personal-Pfaden und `/crew`. tokens.css
  schreibt unter `:root:has([data-thema="blackice"])` nur die Nachtfarben,
  Verläufe und Textstufen um; Gelb (alles Anklickbare) und Rosa bleiben, wie
  auf dem Plakat. Alle `[data-grund]`-Flächen folgen von selbst.
- **Farben seit 17.12.: Lila, Türkis, Dunkelblau** (Wunsch Bobbo, „bissl
  blauer“). Die Nacht ist Dunkelblau mit lila Unterton (`--nacht-950`
  `#03061a` bis `--nacht-600` `#1c2660`), Türkis kommt als Eislicht dazu
  (`--eis-tuerkis` `#5fe0e6`: Himmel, Schrift-Füllung nach unten, Schein um
  Mond und Blöcke), Lila bleibt in Lavendel, Kante und Poster. Dieselben
  Werte stehen als Literale in `EIS_FARBEN` (look.ts, für Mails und
  Teilen-Bilder), `PASS_FARBEN` (Wallet), `globals.css` (`.eis-gletscher`,
  Nebel, Sichel, Scherben), `EisSchrift` und `EisMond`. Wer eine Stufe
  ändert, zieht sie dort mit.
- **Gelb und Rosa eingefroren** (17.12., Wunsch Bobbo: „stechen sehr stark
  raus“). Über der Farbe liegt eine Eisschicht aus Hintergrundbildern
  (`--eis-frost` in globals.css): kühler Schleier, glattes Eis
  (`eis-glanz.webp`), Raureif (`frost-flaeche.webp`), auf Knöpfen und
  gelben Karten dazu Raureif vom Rand (`frost-rahmen.webp`). Quellen in
  Graustufen von Bobbo in `assets/blackice/*-quelle.webp`, daraus macht
  `python scripts/eis_frost.py` blasse Eisbilder mit Alphakanal (Farbe dort
  einstellbar, Fläche und Glanz gespiegelt zur nahtlosen Kachel). Gilt für
  `.sticker`, `.akzentwort`, `[data-grund="gelb"|"rosa"]` und alles mit der
  Klasse **`vereist`**: gelbe Knöpfe (`Knopf`, primaer/hell), „Tickets“ in der
  Kopfzeile, Laufband, Datum und „VIP frei“ der Eventkarte, Typ-Marke der
  Ticketkarte. Wer eine neue gelbe oder rosa Fläche baut, setzt `vereist`.
  Keine Pseudo-Elemente, keine Mischmodi, damit das Handy es einmal malt.
  Der gelbe Mond (`EisMond`, SVG) trägt dieselben Lagen als SVG-Muster,
  auf den Kreis beschnitten, zum Rand hin dichter.
- **Eis-Schrift:** h1, h2, `.display`, `.hero-titel` bekommen Verlauf in der
  Schrift und rosa-violette Kante als `drop-shadow` (text-shadow würde über
  die ausgeschnittene Füllung gemalt). Auf Gelb/Rosa aus (`--eis-*`).
  Große Schriftzüge: `<EisSchrift text=… />` (SVG, Füllung aus
  `eis-textur.webp`). **Keine Eiszapfen an Schrift und Seitentiteln**
  (Wunsch Bobbo 15.12., nach mehreren Runden): Die letzte Fassung mit
  Zapfen je Wort steht in Commit 22564a5, die Bilder nur noch in `assets`.
- **Nebel und Schnee** hinter der Seite (`.eis-himmel`, nur `transform`
  animiert), Raureif statt Sternenstaub, Cosmos-Planeten aus (Funkeln
  bleibt).
- **Gletscher-Eis als Grund** (Wunsch Niklas 15.12., „black lila ice
  gletscher“): Textur von Bobbo (`assets/blackice/gletscher-quelle.webp`,
  ausgeliefert `public/blackice/gletscher.webp`, Hochformat
  `gletscher-hochkant.webp`) als unterste Ebene in `.eis-himmel`
  (`.eis-gletscher`), abgedunkelt. **Seit 17.12. umgefärbt** mit
  `python scripts/gletscher_farbe.py` (Pillow, numpy): Die Quelle ist ganz
  violett, gefärbt wird nach Helligkeit wie Licht im Eis (Lichter türkis,
  Mitten blau, Schatten lila), dazu weiche Flecken. Fest eingebacken statt
  `hue-rotate`, das das Handy bei jedem Bild rechnen müsste. Damit
  sie durchscheint, sind `--verlauf-himmel`, die Nacht-Flächen (58 %) und der
  Teaser-Grund (Leinwand und `.eisBuehne`) halb durchsichtig. Die Leinwand
  leert dafür jedes Bild (`clearRect`), sonst deckten die Schichten zu.
- **Bilder von Bobbo/Niklas** (15.12., per ChatGPT erzeugt, Quellen in
  `assets/blackice/*-quelle.webp`, ausgeliefert in `public/blackice/`):
  `eis-textur` (Füllung aller Eis-Überschriften, auch `--eis-fuellung`),
  `zapfen-gruppe-1…4` (EisMond; die Zapfenreihen `zapfen-fein`,
  `zapfen-reihe`, `zapfen-fransen` liegen nur in `assets`),
  `gletscher-hochkant` (Hochformat), `scherbe-*` (schweben am Rand ab
  1280 px, `.eis-scherbe`), `funkeln-*` (statt der Cosmos-Sterne,
  `EIS_FUNKELN` in `Deko.tsx`), `schneeflocke-*` → `schnee-flocken.webp`
  (Kachel für den fallenden Schnee), `frost-rand` (Raureif: Ticketkopf als
  schmaler Rand über `border-image`, Eventkarten-Poster als ganzes Bild),
  auf der Ticketkarte `funkeln-1` und `kristall-1` statt Stern und Planet.
  Unbenutzt bisher: `kristall-2`, `farn`. Nichts davon liegt über dem QR-Code.
- **Ohne CSS-Variablen** (Mails, Teilen-Bilder): `inEisFarben()` /
  `EIS_FARBEN` in `look.ts` tauschen jede Nachtfarbe gegen ihr Eis — für
  Mails an einer Stelle (`huelle()`). Wallet: `PASS_FARBEN` je Look; Google
  übernimmt die Farbe nur bei neuen Event-Klassen.
- **Teaser:** `LOCH_LOOK` in `pause.ts` wählt das Loch (`SchwarzesLochEis`,
  oben „Kapitel 2: BLACK ICE“, gelbe Insider-Box). Das alte Loch bleibt.
- **Ideenliste Black Ice (16.12.2026, „alles nach und nach“).** Bobbo hat
  für Black Ice **Countdown und Scroll-Effekt ausdrücklich erlaubt**, obwohl
  das Briefing beides ausschließt („keine Countdown-Uhren“, „Dauerbewegung“);
  beides mit einfacher Fassung für schwache Handys und „Bewegung
  reduzieren“. Gebaut:
  - **`EisCountdown`**: Eisblöcke mit Raureif, zählt bis zum echten Beginn
    des Events (nie bis zu einem Verkaufsende), auf der Startseite fürs
    nächste Event, auf der Eventseite fürs eigene. Ohne Event keiner, nach
    Beginn weg. Nur mit `istBlackIce`.
  - **`EisBruch`** (in `BlackIceLook`): Alles mit `data-eisbruch` bricht beim
    Antippen 240 ms lang (feine Risse vom Tippunkt aus, `eisRisse()`, Scherben fliegen, Android vibriert,
    iPhone kann das nicht), dann läuft der Klick normal weiter. Gesetzt an
    „Tickets“ in der Kopfzeile (die klebt oben, ist also immer sichtbar),
    „Tickets sichern“ und „Tickets kaufen“. Bei „Bewegung reduzieren“ und
    Klicks mit Zusatztaste nichts.
  - **Eisleiste**: die Verkaufsleiste der Ticketauswahl, mit Eistextur
    gefüllt, wächst beim Laden. Erst ab 70 % wie bisher (`LEISTE_AB`,
    bestätigt 16.12.), und sie nennt **keinen Preis der nächsten Phase** mehr
    („Danach Standard“, `fomoDanachEis`). Im Standard-Look bleibt alles alt.
  - **`Gletscherspalte`** („INTO THE ICE.“, Startseite, zwischen Hero und
    Eventkarten). **Seit 17.12. einfach** (Wunsch Bobbo: „auf dem Handy
    brutal laggy“, „nur eine simple Scroll-Animation, wo die Eisblöcke
    reinfaden, ohne dass etwas splittert“): ein normaler Abschnitt mit Titel
    und einem Raster aus Eisblöcken, jeder blendet beim Scrollen einmal ein
    (Deckkraft und 32 px von unten, leicht versetzt). Kein Kleben, keine
    Risse, keine Scherben, keine Unschärfe dahinter. Die Fassung mit
    zerspringender Eisdecke steht in Commit d113863. Blöcke in dieser Folge:
    Eventposter (`sichtbaresBild` oder `EventPoster`), Datum, die DJs mit
    Fotos und Clips dazwischen, Dresscode, am Ende Tickets (Knopf mit
    `data-eisbruch`). Nur Karten mit echten Daten. Raster: vier Spalten am
    Rechner, drei ab 600 px, zwei am Handy; Textkarten nehmen zwei Spalten,
    Tickets die ganze Zeile.
    - **DJs** kommen aus `events.lineup`. **„?“ ist ein Platzhalter**
      (`istDjPlatzhalter` in `typen.ts`): Rahmen „DJ 1“, großes Fragezeichen,
      „Name folgt“; auf der Eventseite „???“ (vorgelesen „Name folgt“).
      Drei DJs, Namen offen: lineup `{?,?,?}`.
    - **Fotos und Clips** liegen im öffentlichen Speicher `events/spalte/`,
      ohne Tabelle (`src/lib/spalte-medien.ts`, fünf Minuten gemerkt, also
      ohne Deploy). Hochladen: `node scripts/spalte-medien.mjs hoch
      <datei…> [--dj n]` (verkleinert, Clips stumm, höchstens 15 s, mit
      Standbild, Metadaten entfernt), dazu `liste` und `weg <name>`.
      `dj-<n>.*` gehört in den Rahmen von DJ n. Höchstens sechs Rahmen; bei
      mehr Medien wechseln sie im Rahmen alle 4,2 s. Nur Bilder, mit denen
      die Gäste darauf einverstanden sind. Lokal ohne Speicher:
      `public/spalte-test/` (ignoriert, nur in der Entwicklung).
    - **Gemessen** (Chrome ohne Fenster über das DevTools-Protokoll, echte
      Grafikkarte, Handy 390 px mit vierfach gedrosselter CPU): ohne Medien,
      wie live am 17.12., durchgehend 60 Bilder pro Sekunde ohne ein langes
      Bild. Drei Dinge waren dafür nötig: **Blöcke warten mit Deckkraft
      0,01** statt 0, sonst malt der Browser jeden erst beim Einblenden
      (mit Fotos ruckelte genau das). **Ein Clip ist bis zu seinem ersten
      Bild ganz aus dem Aufbau** (`display: none`, davor das Standbild als
      normales Bild): Schon ein unsichtbares Video-Element über einem Bild
      kostete lange Bilder. **Es läuft höchstens ein Clip**, der am meisten zu
      sehen ist, erst nach dem Einblenden und erst, wenn das Scrollen 280 ms
      ruht; zwei Clips gleichzeitig halbierten die Bildrate. Das Anhalten
      eines Clips kostete in diesem Chrome unter Windows noch ein langes
      Bild; mit echten Clips am Handy nachprüfen.
    - Bei „Bewegung reduzieren“ steht alles still da, im Datensparmodus
      laufen keine Clips. Ohne Skript ist alles sichtbar (`data-bereit`).
    - Bildzeiten aus dem verborgenen Vorschaufenster taugen nicht
      (Hintergrundseite). Die Seite hat `scroll-behavior: smooth`, vor
      `scrollTo` auf `auto` stellen, sonst stimmen die Positionen nicht.

### „See you next year“ — die Seite hinter dem schwarzen Loch (29.11. bis 16.12.2026)

**Seit 16.12.2026 aus** (`SCHWARZES_LOCH = false`, Wunsch Bobbo, damit Niklas
die Black-Ice-Seite sieht): Die Seite ist wieder offen, BLACK ICE am 23.01.2027
(`black-ice`) ist veröffentlicht und im Verkauf. Angelegt mit den Phasen von
THE OPENING, je 1 € teurer: Early Bird 6,99 € (30), Phase 2 8,99 € + 0,50 (30),
Classic 10,99 € + 0,99 (247), Last Chance 13 € nur Abendkasse (150), VIP auf
Anfrage; Streichpreis 16 €, Fast Lane 5,99 €, Garderobe 3 € (nur Abendkasse),
Dresscode „Black“, noch ohne Line-up und Beschreibung. Das Loch bleibt im Code
für die nächste Pause.

Nach THE OPENING zeigt **jede öffentliche Seite** nur noch `/see-you`: ein
schwarzes Loch, das der Mond ist. Schalter `SCHWARZES_LOCH` in
`src/lib/pause.ts`, **fest im Code** (entschieden 29.11.) — zurück heißt
`false` und deployen. Der Proxy schreibt um, statt umzuleiten: Die Adresse
im Browser bleibt, alte Links führen nach dem Abschalten wieder richtig.
Bei `/en/…` lässt next-intl die Anfrage nur durch statt umzuschreiben —
dann schreibt der Proxy selbst um (sonst sähe Englisch die alte Seite).
- **Offen bleiben** (Liste `OFFEN` in `pause.ts`): Tickets, Konto,
  Anmeldung, alle Werkzeuge des Personals, Promoter, Newsletter-Links und
  **Impressum/Datenschutz/AGB — Pflicht**, sie stehen klein am Rand.
- **Mond = Loch** (`SchwarzesLoch.tsx`, Canvas): am 12.11.2026 ganz schwarz,
  bis zum 15.01.2027 (Vollmond) wächst die Sichel nach dem Datum des
  Betrachters (`mondFuellung`). Je voller, desto schwächer Scheibe und
  Photonenring. Akkretionsscheibe als Schweife, hintere Hälfte vor, vordere
  nach dem Mond; der Mond wird **deckend** gezeichnet (im Modus `lighter`
  verdeckte Schwarz nichts). Bei „Bewegung reduzieren“ ein Standbild.
- Darunter „SEE YOU NEXT YEAR“ (paarweise umbrechend) und der Newsletter
  mit Bestätigungsmail. Kein Cookie-Banner hinter dem Loch
  (`istInternerPfad`), dort wird nichts gezählt.
- Zum Prüfen im Vorschaufenster: Es zeigt im Hintergrund nur das erste Bild
  der Animation — für ein echtes Bild vorübergehend `ruhig` erzwingen.

### Klassisch — nur noch für die Werkzeuge des Personals

Backoffice, Einlass, Abendkasse, Garderobe und Schichtplan behalten den
alten Look (Navy, Ivory, Gold, Syne). Eingeschaltet wird er durch
`<KlassischerLook />` irgendwo auf der Seite; tokens.css hebt ihn per
`:root:has([data-thema="klassisch"])` auf die ganze Seite. Wer ein neues
Personal-Werkzeug baut, setzt ihn dort ein. Alles Folgende beschreibt den
klassischen Look und gilt für Gästeseiten nur noch, wo es nicht Farbe oder
Schrift betrifft (Ton der Texte, Preise, keine erfundene Knappheit, Handy).


- **Gewählte Richtung: 03 „Contemporary Nightlife"** (Syne + DM Sans),
  vom Kunden aus drei Lookboards ausgewählt. Die Lookboards stehen in
  [`docs/lookboards.html`](docs/lookboards.html), der Generator daneben in
  `scripts/lookboards.py`. Die beiden verworfenen Richtungen (Jost +
  Manrope, Bodoni Moda + Work Sans) sind dort dokumentiert — nicht
  versehentlich wiederbeleben.
- **Alle Tokens stehen in `src/styles/tokens.css`.** Komponenten greifen
  nur darauf zu. Keine eigenen Farben, keine eigenen Schriftgrade, keine
  eigenen Radien — das ist die härteste Regel im Briefing.
- **Radien sind seit 19.09.2026 härter: 2 / 3 / 4 px** (`--radius-sm/md/lg`),
  Wunsch des Kunden („weniger KI-mäßig“). Das weicht bewusst vom Briefing ab
  („Radius 6–10 px“). Dieselben Werte stehen als Literale im Stripe-Formular
  (`StripeZahlung`, 3 px) und in den Mails (`mail.ts`, 3 und 4 px) — wer die
  Tokens ändert, muss dort mit.
- **Dunkle Abschnitte laufen über `data-grund`**, nicht über eigene
  Dunkel-Varianten je Komponente: `<section data-grund="dunkel">` (oder
  `"tief"`, `"gedaempft"`) schreibt die semantischen Tokens um — `--grund`,
  `--auf-grund`, `--linie`, `--akzent-text`. Jede Komponente, die
  ausschließlich diese Namen benutzt, funktioniert dadurch auf beiden
  Gründen ohne eine Zeile Zusatz. Wer stattdessen `--navy-900` direkt in
  eine Komponente schreibt, bricht das.
- **Gold ist Schmuck, keine Fläche.** Linien, Trenner, aktive Zustände,
  VIP. Keine großen goldenen Flächen, kein dauerhaftes Leuchten. Und:
  Gold darf nie das *einzige* Merkmal eines Zustands sein — die aktive
  Navigation trägt zusätzlich Gewicht, der Fokusring zusätzlich Dicke.
- **Das Logo wird nicht nachgebaut.** Es liegt in `assets/logo/` und
  `public/logo/` in drei Einfärbungen (gold, ivory, navy) plus Bildmarke
  allein. Erzeugt aus `lunar-outline.png`, die bereits einen sauberen
  Alphakanal hatte — nur eingefärbt, Geometrie unangetastet
  (`scripts/logo_varianten.py`). Das Lockup ist **quadratisch**
  (Mond über Schriftzug): unter ~44 px Höhe ist der Schriftzug nicht mehr
  lesbar. Deshalb ist die Kopfzeile 92 px hoch — nicht aus Laune.
- **Ton der Texte (19.09.2026, vom Kunden bestätigt): wie die About-Seite.**
  Kurze, klare Sätze, „wir“, keine Superlative. **Kein Gedankenstrich als
  Satzverbinder**: Punkt, Doppelpunkt, Komma oder Frage stattdessen. Keine
  „nicht nur X, sondern Y“-Formeln und keine Werbewörter wie „elevated“ oder
  „unvergesslich“, das liest sich nach KI. Striche bleiben nur für Spannen
  („4–6 Gäste“) und leere Werte. Die Überschriften bleiben englische
  Versalien („SEE YOU AFTER DARK.“).
- **Preise ohne Kassenbon-Nullen:** `preisText()` in `src/lib/format.ts`
  setzt glatte Beträge als „29 €", krumme als „29,50 €".
- **Keine erfundene Knappheit.** Restmengen werden nur angezeigt, wenn sie
  echt knapp sind (`KNAPP_AB` in `src/lib/typen.ts`). Ausverkaufte Phasen
  bleiben sichtbar — das ist Transparenz, nicht Druck.

### Handy (geprüft bei 375 px)

Die meisten Gäste kaufen am Telefon. Was dort anders ist, ist Absicht:

- **Kein großes Logo im Hero der Startseite** (unter 860 px). Die
  Kopfzeile trägt es eine Handbreit darüber; doppelt füllte es den ersten
  Bildschirm, und vom Weiter-unten war nichts zu sehen.
- **Die Summenleiste der Ticketauswahl schwebt erst mit Auswahl**
  (`data-leer`, auf allen Breiten). Auf dem Handy ist sie eine
  Leiste über die volle Breite, Summe und „Zur Kasse" in einer Zeile.
- **Die Bestell-Zusammenfassung der Kasse ist eingeklappt** (unter
  900 px): eine Zeile „Deine Bestellung" mit der Summe, antippen klappt
  auf. Aufgeklappt begann das Formular erst am unteren Bildschirmrand.
- Die Schrittleiste zeigt auf dem Handy nur beim aktuellen Schritt den
  Namen; die anderen bleiben für Screenreader lesbar.
- Der Hero der Eventseite hat **oben** einen dunklen Verlauf: Die Kopfzeile
  liegt durchsichtig auf dem Foto, und auf hellen Motiven war sie sonst
  kaum lesbar.
- **Lokal testen zählt in die echte Auswertung**, weil `.env.local` an der
  Live-Datenbank hängt. Vor dem Durchklicken im Browser `sendBeacon`
  stummschalten — auf einer Seite ohne Zähler (Startseite), dann per Klick
  weiter, damit es beim Seitenwechsel bestehen bleibt.

## Daten

- **Alle Texte liegen in `src/messages/{de,en}.json`.** Keine Zeichenkette
  fest in eine Komponente schreiben, auch keine scheinbar einmalige.
- **`src/lib/typen.ts` ist die Wahrheit über die Begriffe.** Die
  Migrationen bilden diese Typen ab, nicht umgekehrt.
- **Events kommen aus `src/lib/events.ts`** — eine Stelle. Solange keine
  Supabase-Zugangsdaten gesetzt sind, liefert sie die Beispielwelt aus
  `src/lib/beispieldaten.ts`. Beim Umstieg wird nur der Rumpf dieser
  Funktionen ersetzt, keine Komponente.
- **Preise stehen in Cent**, nie als Fließkommazahl.

## Verkauf — der Kern

**Überverkauf wird in der Datenbank verhindert, nicht im Anwendungscode.**
Wer erst zählt und dann bucht, verkauft beim letzten Ticket eines zu viel:
zwischen Zählen und Buchen liegt immer eine Lücke. Deshalb macht
`reserviere()` (`0002_reservierung.sql`) beides in einer Transaktion mit
`select … for update` auf der Phase. Zusätzlich steht die Obergrenze als
`check`-Regel in der Tabelle — die Datenbank ist der letzte Ort, an dem es
noch jemand merkt.

**Tickets entstehen erst bei bezahlter Bestellung** (`bestaetige_zahlung`),
nicht bei der Reservierung. Ein Ticket, das nie bezahlt wurde, soll nie
existiert haben. Die Funktion ist mehrfach aufrufbar, ohne doppelte
Tickets zu erzeugen — Zahlungsanbieter melden denselben Vorgang gern
zweimal.

**Phasen laufen nacheinander.** Kaufbar ist immer nur die erste
Standardphase (nach `position`, bei Gleichstand ID), die noch Tickets hat;
spätere stehen sichtbar als „Nach Early Bird“ da. `phasenZustand` beurteilt
eine Phase allein und reicht dafür nicht — Anzeigeflächen nehmen
**`phasenZustaende(phasen)`** (`src/lib/typen.ts`). Die Datenbank prüft
dasselbe in `reserviere()` (0010), weil die Auswahl in der Adresse steht.
Eine Phase ohne Kontingent ist nie ausverkauft; danach kommt eine spätere
nur über `bis`, `aktiv` oder ein Zeitfenster dran.

**Spätere Phasen zeigen „???“** (entschieden 18.09.2026): Die aktuelle Phase
und die nächste zeigen ihren Preis, alle danach „???“ (`SICHTBARE_PHASEN`).
Vergangene (ausverkaufte) Phasen behalten ihren Preis. Ausgeblendet wird **auf
dem Server** (`verbergeSpaetePreise` auf der Eventseite): Preis und Gebühr
stehen dann auf 0 mit `preis_verborgen` — nur „???“ anzuzeigen reichte nicht,
die Ticketauswahl läuft im Browser, und der Preis stünde im Quelltext. Die
Kasse rechnet weiter mit den echten Phasen; kaufbar ist ohnehin nur die
aktuelle. Wer eine neue Anzeigefläche für Phasen baut, muss die Preise dort
ebenfalls verbergen.

**Streichpreis** (0030, `events.streichpreis_cent`): dezent durchgestrichen
neben den sichtbaren Preisen, dem „ab“-Preis im Hero und auf den Eventkarten —
nur, wenn er über dem Preis liegt (`streichpreisZu`). Gemeint ist der Preis an
der Tür; gibt es eine aktive Abendkassen-Phase, gilt deren Preis. **Sichtbar
ohne Beschriftung** — ausdrücklicher Wunsch des Veranstalters (18.09.2026),
das Risiko einer irreführenden Preisgegenüberstellung (§ 5 UWG) ist ihm
bekannt. Er verspricht keine Abendkasse und hängt deshalb nicht an
`events.abendkasse`. Für Screenreader steht unsichtbar „Abendkasse“ davor.
Nicht in der Kasse: Dort läse sich ein Streichpreis wie ein Rabatt.

**Flaggen** (`einlassFlaggen`): woran der Einlass scheitern kann. Die erste
kommt aus dem **Mindestalter** (eine Wahrheit, kein zweites Feld „Ü18“, das
ihm widersprechen könnte). Eventseite: ruhige Zeile mit Goldlinie über der
Ticketauswahl. Kasse: dieselbe Zeile in Schritt 1 und ein **Pflicht-Häkchen**
in Schritt 3 („ohne gültigen Ausweis kein Einlass und keine Erstattung“) — alle
Bezahlwege hängen an `zugestimmt`. Weitere Flaggen kommen als eigene `art` dazu.

### Namen je Ticket (Migration 0046, 14.10.2026)

Am Einlass werden Ausweise kontrolliert, deshalb trägt **jedes online
gekaufte Ticket Vor- und Nachnamen der Person, die damit kommt** (Wunsch
Bobbo). Entschieden am 14.10.: Ändern geht bis Eventbeginn auf der
Ticketseite, der Scanner zeigt den Namen auch ohne Netz, der Bestand wurde
nachgefragt. Abendkasse, Gästeliste und VIP sind ausgenommen: An der Tür
steht die Person selbst da, die beiden anderen hatten schon Namen.

- **Kasse, Schritt 2:** unter „Deine Daten“ ein Feld je Ticket. Ticket 1
  zeigt den Namen des Käufers, bis der Gast dort selbst etwas einträgt.
  Regel: mindestens zwei Teile mit Buchstaben, 3 bis 80 Zeichen, kein Name
  doppelt in einer Bestellung (`src/lib/ticketname.ts`, dieselbe Regel als
  `ist_ticketname()` in der Datenbank, dort ohne Buchstabenprüfung).
  `reserviereBestellung`/`uebernimmAngebot` prüfen sie noch einmal.
- **Gespeichert wird an der Bestellung** (`bestellungen.ticket_namen`), weil
  Tickets erst mit der Zahlung entstehen. `bestaetige_zahlung` gibt Ticket *i*
  den Namen *i*. Fehlt das Feld (vor 0046 reserviert), bekommt Ticket 1 den
  Käufer. **Tickets entstehen seither mit `clock_timestamp()`**: Mit `now()`
  hatten alle Tickets einer Zahlung denselben Zeitstempel und die Reihenfolge
  fiel auf die zufällige ID (die Selbstprüfung von 0046 ist genau daran
  gescheitert, wie 0029 bei VIP). Listen sortieren nach `erstellt_am, id`.
- **Ändern** über `aendere_ticketname(token, code, name)`, nur
  `service_role`, Nachweis ist der Ticketlink: bis Eventbeginn, nur gültige
  Tickets, nicht doppelt. Antwortet mit einer Kennung (`ok`, `name`,
  `doppelt`, `zu_spaet`, `nicht_gueltig`, `unbekannt`). Auf der Ticketseite
  `TicketNameAendern` unter jeder Karte; fehlt ein Name, steht das Feld offen
  und oben ein rosa Band. Ein fehlender Name wird dort **nicht** mehr durch den
  Käufer ersetzt (bei vier Tickets stünde er sonst viermal da).
- **Scanner:** `entwerte_ticket` liefert `gast` auch bei „schon drin“ und
  `name_fehlt` für gekaufte Tickets ohne Namen („Kein Name hinterlegt“). Der
  Name steht groß unter dem Urteil. **Ohne Netz** lädt das Gerät
  `einlass_namen(event)`: Name je Prüfsumme (nicht je Code, wie in 0031),
  ohne Mailadressen, im `localStorage`. Prüfsummen und Namen werden alle fünf
  Minuten neu geholt, solange Netz da ist (vorher nur beim Öffnen).
- **Bestand:** 0046 hat bei bezahlten Bestellungen kommender Events ohne
  einen Namen das erste Ticket auf den Käufer gesetzt (THE OPENING: 27
  Tickets, 7 blieben offen in 4 Bestellungen). Backoffice → Bestellungen
  zeigt die Namen je Bestellung, „N Namen fehlen“, und ein Banner **„Namen
  anfragen“** (`frageNamenNach`, einmal je Bestellung über
  `namen_mail_am`, Mail `sendeNamenNachfrage`). Die Erinnerungsmail am
  Vortag nennt fehlende Namen zusätzlich.
- **Wallet:** Ein Apple-Pass aus der Ticketmail behält den Namen vom Zeitpunkt
  der Mail; maßgeblich am Einlass ist, was der Scanner zeigt.
- Prüfen: `node scripts/ticketnamen-testen.mjs` (eigenes Test-Event, echte
  Einlass-Sitzung, räumt auf).

**Die Verkaufsleiste zeigt nur echte Zahlen** (`verkaufsstand`): Anteil
verkauft und Preis der nächsten Phase, erst ab 70 % (`LEISTE_AB`, bis
30.09.2026 waren es 50 %; am 13.10. bestätigt), ab 80 % in Warnfarbe.
Davor steht bei echter Knappheit „Wenige Tickets verfügbar“ statt der
genauen Zahl — Wunsch Bobbo. **Knapp ist, was zuerst eintritt**
(`zeigeRest`, 13.10.2026): höchstens `KNAPP_AB` (25) Tickets übrig **oder**
höchstens ein Drittel des Kontingents (`KNAPP_ANTEIL`). Kleine Phasen (30
Early Birds von 420 Plätzen) sind damit nach 5 Verkäufen „wenige“, große
früher als bisher (Classic 200 ab 134 statt 175 verkauft). „Wenige“ erscheint weiter nur, wo
es stimmt; auf jeder Phase wäre es erfundene Knappheit (§ 5 UWG). Das Briefing erlaubt Dringlichkeit nur aus wahrheitsgemäßer
Verfügbarkeit — nie erfundene Zahlen, keine Countdowns.

**Fast Lane ist ein Upgrade, keine Phase** (Migration 0011). Es hängt an
den Tickets (`tickets.fastlane`), sonst bekäme jeder Käufer einen zweiten
QR-Code, der allein nichts öffnet. Das Kontingent liegt am Event
(`fastlane_kontingent`/`fastlane_verkauft`), weil der Engpass die Spur am
Eingang ist. Es läuft durch dieselben Stellen wie ein Phasenkontingent:
`reserviere(… p_fastlane)` bucht unter Sperre, `raeume_reservierungen_auf`
gibt zurück, `bestaetige_zahlung` markiert die Tickets, `entwerte_ticket`
meldet es dem Scanner. Wer ein Kontingent anfasst, muss alle vier
mitdenken.

**Seit 30.09.2026 ist „Mit Fast Lane weiter · + Preis“ der große
Hauptknopf im Fenster**, „Ohne Fast Lane weiter“ steht klein und grau
darüber (Wunsch Bobbo). Erlaubt, weil der Gast Fast Lane mit einem eigenen
Klick wählt. Vorab angehakt wird es trotzdem nie: Ein Aufpreis per
Voreinstellung wird nicht Vertragsbestandteil (§ 312a Abs. 3 BGB). Das hat
Bobbo nach Rückfrage so bestätigt — nicht wieder aufmachen.

Angeboten wird es nur für **die ganze Bestellung**: Reichen die freien
Plätze nicht für alle Tickets, gibt es kein Angebot. Das Fenster in der
Kasse (`FastLaneAngebot`, natives `<dialog>`) erscheint einmal, die Wahl
bleibt in Schritt 1 änderbar. **Nie vorangekreuzt** — ein
kostenpflichtiges Extra muss der Gast selbst wählen (§ 312a Abs. 3 BGB).
Das Briefing schließt Pop-ups eigentlich aus; es ist ausdrücklich
gewünscht und deshalb so zurückhaltend gebaut.

**Datenbankfunktionen sind für niemanden aufrufbar, dem sie nicht
ausdrücklich gewährt werden** (Migration 0012). Anlass: `bestaetige_zahlung()`
ließ sich mit dem öffentlichen Schlüssel aufrufen — PostgreSQL gibt EXECUTE
standardmäßig an alle, Supabase macht jede Funktion in `public` über die API
erreichbar, und als `security definer` greifen darin keine Zugriffsregeln.
Wer eine Bestellung reserviert hatte (ID in der Adresse), konnte sich Tickets
ohne Zahlung ausstellen. Seither:

- `reserviere`, `bestaetige_zahlung`: nur `service_role` (Kasse, Webhooks)
- `entwerte_ticket`, `raeume_reservierungen_auf`, `auswertung_je_event`:
  `authenticated` — die Funktion prüft die Rolle selbst.
  `auswertung_je_event` tat das vorher nicht und lieferte jedem die Zahlen.
- `ist_mitarbeiter`, `ist_eigener_kunde` bleiben für alle: Sie stecken in
  den Zugriffsregeln und laufen mit den Rechten des Aufrufers.
- Die Voreinstellung für **neue** Funktionen ist abgeschaltet. Wer eine
  anlegt — oder eine per `drop` + `create` neu anlegt, was die Rechte
  zurücksetzt —, muss `grant execute` selbst schreiben. Sonst ist sie
  unerreichbar, und das ist der sichere Fehler.

**Vorkasse ist ein Rabatt, kein Aufschlag** (Migration 0013). Wer per
Überweisung zahlt, bekommt die Servicegebühren als eigene Minuszeile
„Vorkasse-Rabatt" erlassen. Umgekehrt formuliert — „Karte kostet Gebühr" —
wäre es ein Entgelt für die Zahlungsart, und das verbietet § 270a BGB. Die
Servicegebühr bleibt deshalb für alle Zahlungsarten gleich.

Ablauf: `reserviere()` wie immer, dann `waehle_vorkasse()` (nur
`service_role`): Rabatt = `gebuehr_cent`, Frist 3 Tage, höchstens bis
2 Tage vor Beginn; unter 5 Tagen bis zum Event wird Vorkasse nicht
angeboten. Die Bestellung bleibt `offen` — Tickets entstehen erst, wenn
das Team im Backoffice „Zahlung eingegangen" drückt (`bestaetigeVorkasse`,
prüft die Rolle, dann `bestaetige_zahlung` mit dem Dienstschlüssel).
Verfällt die Frist, gibt der normale Aufräumlauf die Plätze frei; eine
danach eingehende Zahlung stellt **keine** Tickets aus, das Geld geht
zurück. Stripe und PayPal lehnen Vorkasse-Bestellungen ab, sonst würde der
Rabatt ohne Überweisung abgebucht.

Die Bankverbindung steht nur in der Umgebung (`VORKASSE_KONTOINHABER`,
`VORKASSE_IBAN`, optional `VORKASSE_BIC`, `VORKASSE_BANK`). Fehlt sie, gibt
es Vorkasse nicht. Solange kein Mailversand läuft, stehen die Bankdaten nur
auf der Bestätigungsseite und unter dem Ticketlink.

**Personal-Anmeldungen gelten nur begrenzt** (Migration 0014): Admin und
Team 8 Stunden, Einlass 24 Stunden (0015), gemessen ab der echten Anmeldung. Die
Grenze steht in `ist_mitarbeiter()`, also greift sie in jeder Zugriffsregel,
im Scanner und in der Auswertung. Gemessen wird am `amr`-Zeitpunkt im
Token, nicht an `iat`: Supabase frischt Tokens stündlich auf und setzt
`iat` dabei neu, `amr` bleibt gleich. Im kostenlosen Tarif lässt sich die
Sitzungsdauer bei Supabase selbst nicht begrenzen. `src/lib/sitzung.ts`
hält dieselben Zahlen für die Oberfläche: Backoffice und Einlass schicken
eine zu alte Sitzung über `/auth/abmelden` zur neuen Anmeldung, statt leere
Seiten zu zeigen. **Aktionen, die mit dem Dienstschlüssel weiterarbeiten,
prüfen die Rolle über `rpc("ist_mitarbeiter")`**, nicht über die
Mitarbeitertabelle — die eigene Zeile bleibt absichtlich immer lesbar, sonst
wüsste die Oberfläche die Rolle nicht.

**Passwörter** (`src/lib/passwort.ts`): mindestens 12 Zeichen mit Groß-, Kleinbuchstabe,
Zahl und Sonderzeichen, keine Allerweltswörter (auch nicht mit Zahlen dran), keine Folgen wie 123456,
nicht die eigene Mailadresse. Die Prüfung gilt nur über unser Formular —
dieselbe Mindestlänge muss im Supabase-Dashboard stehen, sonst ließe sich
ein kurzes Passwort direkt über die Schnittstelle setzen.

**Reservierungen verfallen** (`reserviert_bis`, voreingestellt 15 Minuten);
`raeume_reservierungen_auf()` gibt die Kontingente zurück.

**`entwerte_ticket()` wirft nie eine Ausnahme**, sondern antwortet immer
mit einem Ergebnis (`gueltig`, `schon_entwertet`, `storniert`, `unbekannt`,
`keine_berechtigung`). Am Eingang steht jemand und wartet — da hilft ein
Fehler niemandem, die Person am Gerät muss sofort sehen, was los ist.

**Gastkäufe sind vorgesehen**: `kunden.user_id` bleibt dann null. Solche
Bestellungen sind über die Zugriffsregeln **nicht** lesbar; die
Bestätigungsseite läuft serverseitig mit dem Dienstschlüssel.

### Rabattcodes (Migration 0016)

Entschieden am 17.09.2026: **Ein Code wirkt nur auf den Ticketpreis**,
Servicegebühr und Fast Lane bleiben voll. Prozent oder fester Betrag,
**beides je Ticket**; ein Betrag über dem Preis macht das Ticket kostenlos,
nie negativ. Alle Grenzen sind freiwillig: Event, Phasen, Zeitraum,
Obergrenze, einmal je Person.

**Die Obergrenze zählt rabattierte Tickets, nicht Bestellungen.** Reicht der
Rest nicht für die ganze Bestellung, bekommen so viele Tickets den Rabatt,
wie übrig sind (die teuersten zuerst). `rabattcodes.eingeloest` wird
behandelt wie ein Kontingent: `reserviere(… p_code)` zählt unter Sperre hoch,
`raeume_reservierungen_auf` gibt beim Verfall zurück, und die Grenze steht
als `check`-Regel in der Tabelle. **`waehle_vorkasse` setzt den
Gesamtbetrag neu** und muss den Code-Rabatt abziehen — die erste Fassung aus
0013 hätte ihn still wieder aufgeschlagen. Wer einen dieser Wege anfasst,
denkt an alle vier.

**Gerechnet wird nur in `code_rabatt()`.** Die Vorschau in der Kasse
(`pruefe_rabattcode`, nur `service_role` — öffentlich ließen sich Codes
in Serie durchprobieren) und die Reservierung rufen dieselbe Funktion. Der
Browser zeigt vor der Reservierung die Vorschau, danach den Betrag, den die
Datenbank zurückgibt. Gilt ein Code bei der Reservierung nicht mehr, fliegt
er heraus und der Gast tippt noch einmal auf Weiter — wie bei Fast Lane.

**Einmal je Person heißt je E-Mail-Adresse**, gezählt werden bezahlte
Bestellungen und ausstehende Überweisungen. Eine liegen gelassene
Kartenreservierung zählt bewusst nicht, sonst sperrte sich aus, wer in der
Kasse zurückgeht und neu anfängt.

**Unter 50 Cent wird erlassen** (`rabatt_ohne_kleinstbetrag`): Stripe bucht
so wenig nicht ab. Kostet eine Bestellung dank Code 0 €, schließt
`schliesseKostenlosAb` sie ohne Zahlung ab (Zahlungsart `frei`, Referenz
`rabattcode` — im Backoffice „kostenlos (Code)“ statt „Testkauf“).

**Code und Betrag werden in die Bestellung kopiert** (`rabattcode`,
`code_rabatt_cent`, `code_tickets`); gelöscht wird ein Code deshalb ohne
Rücksicht auf alte Bestellungen. `gesamt = summe + gebühr − rabatt −
code_rabatt`, wobei `rabatt_cent` der Vorkasse-Rabatt bleibt.

**Links mit `?code=`** merkt sich `CodeMerker` im Layout für die Sitzung
(`sessionStorage`, kein Cookie), die Ticketauswahl reicht den Code an die
Kasse weiter. So funktioniert ein Link auf die Startseite genauso wie einer
aufs Event. In der Kasse steht nur ein unauffälliger Verweis „Rabattcode?“ —
ein offenes Feld schickt Gäste auf Codesuche (Briefing: keine Rabattschlacht).

Im Backoffice unter „Rabattcodes“: lesen darf das Team, anlegen, ändern und
löschen nur ein Admin (Zugriffsregel, nicht Oberfläche).

### Promoter (Migrationen 0017, 0018)

Promoter werden **nicht bezahlt, nur gezählt**. Jeder hat einen **geheimen
Statistik-Link ohne Anmeldung** (`/promoter/<token>`) mit Klicks und
bezahlten Tickets je Event und seinen Links zum Teilen — **keine Namen, kein
Umsatz** (Rückfragen 17.09.2026). Rabatt gibt ein Promoter über Codes, die
ihm zugeordnet sind (`rabattcodes.promoter_id`).

**Zugeordnet wird nur im selben Besuch, und auf dem Gerät wird dafür nichts
gespeichert.** Der Link trägt `?promo=kürzel` (nicht `p` — das belegt die
Kasse), die Adresse reicht es weiter: Eventseite → „Tickets kaufen“ (der Knopf
behält den Parameter, sonst fiele er beim Sprung auf `#tickets` heraus) →
Ticketauswahl → Kasse. Das war die Bedingung, ohne Einwilligungsdialog
auszukommen. **Wer das Kürzel in einen Cookie oder `sessionStorage` legt,
braucht vorher einen Banner.** Ein Code des Promoters hält länger, weil er für
den Rabatt ohnehin gemerkt wird.

**`ordne_promoter_zu()`** setzt die Zuordnung direkt nach der Reservierung
(`reserviere()` bleibt unberührt, es gibt kein Kontingent, um das jemand
konkurriert). **Der Code schlägt den Link:** Wer Lisas Code über Max’ Link
eintippt, hat ihn von Lisa. Pausierte Promoter zählen nicht, eine gesetzte
Zuordnung wird nie überschrieben.

**Klicks** sind `ereignisse` der Art `event_gesehen` mit `promoter_id` —
die Ereignis-Route löst das Kürzel auf. Aufrufe, keine Personen, wie der Rest
der Auswertung.

**`promoter_statistik(token)`** liefert alles, was der Promoter sieht, und
ist nur für `service_role` aufrufbar (sonst ließen sich Tokens durchprobieren).
Das Backoffice benutzt dieselbe Funktion, damit beide Seiten dieselben Zahlen
zeigen; die Links baut `teilLinks()` für beide. „Neuen Link erzeugen“
tauscht den Token — der alte liefert sofort 404.

### Promoter-Staffel und Codes ohne Rabatt (Migration 0040, 06.10.2026)

Grundlage ist das Promo-Konzept für THE OPENING (persönlicher Link plus
„Sicherheitscode“, Staffel 5/10/15/20, Wettbewerb um den Tisch).

- **Promoter-Code: eigene Rabattart `promoter`** (0041/0042, ersetzt den
  0-€-Betrag aus 0040): kein Rabatt, zählt nur, wer den Gast geschickt hat.
  Die Datenbank sichert ab, dass so ein Code immer 0 € hat und einem Promoter
  gehört (`rabattcodes_wert`); ein Betrag von 0 € ohne Presale geht nicht
  mehr. `code_rabatt()` rechnet ihn unverändert (Zweig für Beträge, mit 0).
  Die Kasse zeigt „Code hinzugefügt“ statt „− 0 €“, der Hinweis heißt
  „Promo- oder Rabattcode?“. **Ein solcher Code steht nicht im Teil-Link**
  (`teilLinks`, `mitRabatt`): Sonst sähe jeder Kauf über den Link aus wie
  „Link und Code“, und der Abgleich ginge verloren. Codes mit Rabatt reisen
  weiter im Link mit.
- **Codes in eigener Schreibweise** (0042): `code_anzeige` hält „Niklas“,
  `code` bleibt NIKLAS. **Verglichen wird immer über `code`**, alle
  Funktionen machen aus der Eingabe Großbuchstaben: „niklas“, „NIKLAS“ und
  „Niklas“ treffen denselben Code, und „Niklas“ und „NIKLAS“ können nicht
  nebeneinander existieren. Deshalb mussten `reserviere()` und die Kasse
  nicht angefasst werden; nur `pruefe_rabattcode` und `promoter_statistik`
  liefern zusätzlich `anzeige`. Angezeigt wird überall `codeAnzeige()`.
  **Erlaubte Zeichen** (0043): Buchstaben ohne Umlaute, Ziffern, Punkt,
  Bindestrich, Unterstrich, vorn ein Buchstabe oder eine Ziffer, 3 bis 32
  Zeichen. Dieselbe Regel als `CODE_MUSTER` in `src/lib/rabatt.ts` und als
  `rabattcodes_code_form`/`rabattcodes_anzeige` in der Datenbank.
- **Weg je Bestellung** (`bestellungen.promoter_weg`): `link`, `code` oder
  `beides`, gesetzt von `ordne_promoter_zu` zusammen mit der Zuordnung.
  **Gezählt wird weiter je Bestellung mit ihren Tickets, nie doppelt**: Link
  und Code derselben Person sind eine Bestellung („beides“). Über den Link von
  B mit dem Code von A zählt allein A (`code`). Bestellungen davor haben
  keinen Weg (`null`, im Backoffice „Früher“).
- **Gezählt werden Tickets, nicht Positionen** (`promoter_tickets()`):
  bezahlte Bestellungen, ohne stornierte Tickets. Auch die Promoter-Liste im
  Backoffice zählt so, damit überall dieselbe Zahl steht.
- **Staffel je Event** (`promoter_stufen`: ab Tickets, Belohnung) und
  **Stichtag** (`events.promo_stichtag`): Für Staffel und Rangliste zählen
  nur Bestellungen, die bis dahin bezahlt wurden; danach zählt ein Kauf noch
  als Verkauf, aber nicht mehr für die Staffel. Stufen **stapeln** sich.
  „23:59“ im Formular gilt bis zum Ende dieser Minute. Für THE OPENING aus
  dem Konzept eingetragen: 5 Gratis-Ticket, 10 Fast Lane + Shot, 15 Mische,
  20 zweites Gratis-Ticket + 2 Drinks je Ticket, Stichtag 11.11. 23:59.
  Eigenkäufe der Promoter zählen (entschieden 06.10.).
- **Der Promoter sieht nur sich** (Konzept: Zwischenstände nur als
  Tendenz): auf seiner Seite „Deine Staffel“ mit Zahl bis Stichtag, Balken mit
  Stufenmarken, „noch N bis …“, erreichten Stufen und der Aufteilung nach
  Weg. `staffelStand()` in `lib/promoter.ts` rechnet für Seite und Backoffice
  gleich.
- **Backoffice, Eventseite:** Formular „Promoter-Staffel“ (Stichtag, Stufen,
  `speichereStaffel` ersetzt die Stufen als Ganzes) und die **Rangliste**
  (`promoter_rangliste`, nur Admins): Tickets bis Stichtag, Stufe, Link/Code/
  Beides, „Erreicht am“. **Gleichstand:** vorn, wer die Zahl zuerst hatte,
  also wessen letzte zählende Bestellung früher bezahlt wurde.
- Prüfen: `node scripts/staffel-testen.mjs` (eigenes Test-Event), dazu
  `promoter-testen.mjs` für die alte Zuordnung.

### Partnerlink je Event (Migration 0047, 14.10.2026)

Geschäftspartner sehen die Bestellungen eines Events ohne Backoffice:
`/partner/<token>` zeigt **Name des Käufers und Ticketanzahl** je bezahlter
Online-Bestellung, oben Summe Tickets und Bestellungen. Keine Mailadressen,
keine Beträge, **keine Abendkasse, Gästeliste oder VIP** (entschieden
14.10.: „nur die Bestellungen“). Gezählt werden nicht stornierte Tickets;
ganz erstattete Bestellungen fallen heraus, offene (auch Überweisung) sind
nicht dabei. Neueste zuerst. Unter dem Namen klein die **Ticketart**
(Phasenname, bei mehreren Phasen in einer Bestellung mit Anzahl) und
„Mit Fast Lane“, wenn gebucht, dazu die **Namen auf den Tickets** (nur wenn
dort jemand anderes als der Käufer steht, sonst wäre es doppelt) und in Rosa
der **Promoter** der Bestellung (`bestellungen.promoter_id`), falls einer
zugeordnet ist (Wünsche 14.10.).

- **Ein Link je Event**, den alle Partner teilen (entschieden 14.10.). Im
  Backoffice auf der Event-Übersicht, Karte „Partnerlink“: erzeugen,
  kopieren, „Neuen Link erzeugen“ (der alte liefert sofort 404),
  „Abschalten“. Wer nicht mehr reinschauen soll, bekommt den neuen nicht.
- **Der Schlüssel steht nicht in `events`**, sondern in `partner_links`:
  `events` ist für alle lesbar, ein Token dort wäre über die Schnittstelle
  abfragbar. `partner_links` lesen und schreiben nur Admins
  (Zugriffsregel), `anon` hat gar keine Rechte; die Seite liest mit dem
  Dienstschlüssel. Die Selbstprüfung von 0047 schlägt an, falls je eine
  Token-Spalte in `events` auftaucht.
- `/partner` gilt als interner Pfad (kein Banner, keine Messung) und als
  geheimer Pfad (`bereinigeAdresse`), `referrer: no-referrer` wie beim
  Promoter. Datenschutz (Abschnitt 4) nennt die Weitergabe an Partner.

### Presale (Migration 0019)

Je Event **`presale_ab`** und **`verkauf_ab`**. Davor kauft niemand,
dazwischen nur mit Zugang, danach alle; ohne `verkauf_ab` läuft der Verkauf
wie bisher. Die Sperre steht in **`reserviere()`** (`VERKAUF_NOCH_NICHT`,
`PRESALE_ZUGANG_FEHLT`, `PRESALE_ANDERE_ADRESSE`), weil die Auswahl in der
Adresse steht. Die Anzeige fragt `pruefe_presale_zugang()` — antwortet immer
mit `verkauf: offen | presale | bald` und, im Presale, dem Zugang.

**Zugang Nr. 1: Codes.** Ein Rabattcode mit Häkchen `oeffnet_presale` öffnet
den Presale und darf dann 0 € Rabatt haben (sonst nicht — Regel
`rabattcodes_wert`). Der „Newsletter-Link“ ist einfach der Link mit Code;
Obergrenze = Presale-Kontingent, Zählung je Kanal und Promoter kommen von
den Rabattcodes mit. In der Kasse steht dann „Presale-Zugang“ statt „− 0 €“,
und ein Code, der den Presale öffnet, lässt sich dort nicht entfernen.

**Zugang Nr. 2: Einladungen an frühere Gäste** (`presale_einladungen`), im
Backoffice auf der Bearbeiten-Seite des Events verschickt. Der Link
`?einladung=<token>` **gilt nur für die eingeladene Adresse** — sonst reichte
ein weitergeleiteter Link für beliebig viele. Die Kasse füllt die Adresse vor
und sperrt das Feld. Pro Klick 60 Mails (Zeitgrenze der Serverfunktion);
scheitert ein ganzer Stapel, ist meist Brevos Tageslimit (300) erreicht, der
Rest geht beim nächsten Klick.

**Einladungen sind Werbung (§ 7 Abs. 3 UWG).** Erlaubt nur, wenn beim Kauf
darauf hingewiesen wurde und jede Mail einen Abmeldelink hat:
- Die Kasse zeigt in Schritt 2 den Hinweis (`checkout.werbehinweis`), und
  **`reserviereBestellung` vermerkt ihn** (`bestellungen.werbehinweis`).
  Eingeladen wird nur, wer mit diesem Vermerk bezahlt hat — Käufe vor dem
  17.09.2026 nie. **Wer den Hinweis aus der Kasse nimmt, muss auch den
  Vermerk entfernen.**
- Abmelden über `/werbung/abmelden/<token>` (setzt `kunden.keine_werbung`)
  plus `List-Unsubscribe`-Kopfzeile. Die Seite ändert beim Aufruf nichts,
  erst der Knopf — Mailvorschauen rufen Links selbst auf.
- Die Datenschutzerklärung erwähnt das noch nicht; gehört zur Rechtsprüfung.

Einladung und Code werden wie der Rabattcode für die Sitzung gemerkt
(`sessionStorage`, `CodeMerker`): Der Gast hat sie selbst angeklickt, um zu
kaufen. Anders als das Promoter-Kürzel, das nur Zählung ist.

### Warteliste (Migration 0020)

Entschieden am 17.09.2026: Eintrag mit Mailadresse und **Anzahl 1–4**, auf
der Liste steht erst, wer den **Bestätigungslink** geklickt hat (eine
vertippte Adresse hielte sonst Tickets fest). Reihenfolge ab Bestätigung.
**Wer passt, rückt vor:** Ist weniger frei, als der Erste will, bekommt es der
Nächste mit passender Anzahl; der Erste bleibt vorne. Frist **4 Stunden ab
Versand der Mail**, endet sie zwischen 0 und 10 Uhr, gilt sie bis 10 Uhr,
spätestens bis Beginn (`angebot_frist`, mit Selbstprüfung über die
Zeitumstellung).

**Ein Angebot ist eine Reservierung wie jede andere.** `bediene_warteliste()`
ruft `reserviere()` mit langer Frist; Kontingent, Sperre, Verfall, Kasse und
Bezahlung laufen durch die bestehenden Wege. Die Warteliste merkt sich nur
`angebot_am` und `bestellung_id`. Der Zustand eines Eintrags wird **nicht
gespeichert**, sondern hergeleitet (`wartelisteZustand` in `typen.ts`) — sonst
liefe er auseinander, sobald eine Reservierung verfällt. Merkmal ist
`angebot_am`, nicht `bestellung_id`: Gelöschte Bestellungen dürfen einen
Eintrag nicht wieder auf „wartet" setzen.

**Der Takt** (`lunar_takt`, pg_cron alle fünf Minuten, ersetzt den Auftrag aus
0005): verfallene Reservierungen freigeben, das Freigewordene sofort verteilen,
Mails anstoßen — in einem Lauf, dazwischen kann niemand kaufen. Freie Plätze
entstehen fast nur so (es gibt keine Rückgabe) oder wenn das Team Kontingent
erhöht; deshalb verteilen auch **Event speichern** und der **Aufräumknopf**
sofort (`bedieneWarteliste`). Während des Presale verteilt die Warteliste
nichts, sonst wäre sie ein Zugang am Presale vorbei. In der letzten Stunde vor
Beginn auch nicht.

**Mails verschickt die Anwendung, nicht die Datenbank.** Warten Angebote auf
ihre Mail, ruft der Takt per pg_net `POST /api/warteliste/versand` auf. Der
Schlüssel dafür liegt nur in der Tabelle `betrieb` (von der Migration
erzeugt, ohne Zugriffsregeln) — nicht im Repository, nicht in Vercel; die
Adresse (`https://lunar-events.de`) steht dort ebenfalls. `beanspruche_angebote`
markiert vor dem Versand (Takt und Backoffice schicken sonst doppelt) und setzt
dabei die Frist; scheitert die Mail, nimmt `angebot_nicht_zugestellt` das
zurück. Bis zur Mail hält ein Angebot **höchstens einen Tag** — sonst liefe bei
erreichtem Brevo-Tageslimit die ganze Liste durch, ohne dass jemand davon weiß.

**Ohne Mailversand gibt es keine Warteliste** (`versandEingerichtet()`): Die
Eventseite zeigt das Formular dann nicht. Lokal fehlt `BREVO_API_KEY` — zum
Ansehen den Server mit einem Platzhalter starten (`BREVO_API_KEY=x npx next
dev -p 3007`), echte Mails gehen damit nicht raus.

Kasse über `/checkout?angebot=<token>`: Tickets und Adresse stehen fest, kein
Code, keine Fast Lane; statt `reserviere()` nimmt `uebernimmAngebot` nur Name
und Telefon auf, setzt Werbehinweis und Cookie. `/warteliste/<token>` ist das
Ziel aller Links (bestätigen, kaufen, freigeben, austragen) — wie beim
Abmelden ändert erst der Knopf etwas, nie der Aufruf. **Freigeben** gibt die
Reservierung sofort über `raeume_reservierungen_auf` zurück; wer bezahlt oder
per Überweisung bestellt hat, kann nicht freigeben. Das Backoffice zeigt die
Liste auf der Bearbeiten-Seite des Events, nur lesend.

Bekannte Grenze: Das Formular schickt Mails an eingetippte Adressen. Gebremst
wird je Adresse (10 Minuten) und mit Honigfalle — eine gezielte Flut könnte das
Brevo-Tageslimit (300) aufbrauchen, und damit auch Ticketmails.

### Gästeliste (Migration 0021)

Entschieden: pflegen nur **Admins** (lesen das Team), **Begleitung je Eintrag**
(0–10), am Einlass **QR-Code und Namensliste**, und die Gästeliste **kommt
obendrauf** — sie zieht nichts von den Phasenkontingenten ab. In der
Eventliste des Backoffice steht sie deshalb unter „Verkauft", nicht darin.

**Jeder Eintrag erzeugt echte Tickets, eines je Person** (`speichere_gast`).
QR-Scan (`entwerte_ticket`, unverändert), Prüfsummen für den Betrieb ohne Netz
und Namensliste (`lasse_gast_ein`) entwerten dieselben Zeilen — wer per QR drin
ist, ist auf der Liste abgehakt und umgekehrt, doppelt rein geht nicht.
Gäste-Tickets hängen an `tickets.gast_id` statt an einer Bestellung
(`bestellung_id` und `phase_id` sind dafür nullbar, die Regel
`tickets_herkunft` erzwingt genau eine Herkunft). **Wer Tickets zählt, um
Verkäufe zu meinen, muss `bestellung_id is not null` filtern** — die Kennzahl
„Tickets verkauft" tut das, alles über Bestellungen sieht Gäste ohnehin nicht.

Ändern gleicht die Tickets an: mehr Begleitung → neue Tickets, weniger → die
jüngsten gültigen werden storniert, unter die Zahl der schon Eingelassenen geht
es nicht. **Entfernen löscht nicht**, sondern storniert die offenen Tickets
(`entfernt_am`); der Scanner zeigt dann „Storniert".

Die Funktionen laufen über die Sitzung (`authenticated`) und prüfen die Rolle
selbst; nur der Mailversand (`verschickeGastTickets`) nimmt den Dienstschlüssel
und prüft vorher. Der Link zu den QR-Codes ist `/tickets/<gaeste.token>` —
dieselbe Seite wie beim Kauf, sie fällt auf die Gästeliste zurück, wenn keine
Bestellung den Token hat. Ohne Wallet-Knöpfe (Pässe hängen an Bestellungen).

**Namensliste im Scanner** (`GaesteNamensliste`, Umschalter „Scannen |
Gästeliste"): Die Datenbank liefert sie ohne Mailadressen
(`gaesteliste_einlass`). Ohne Netz wie der Scanner: Die Liste **des gewählten
Events** liegt im `localStorage` des Geräts (Name, Notiz, Personenzahl),
Einlässe werden gepuffert und alle 20 Sekunden nachgereicht; beim Nachreichen
begrenzt die Datenbank, sodass auch zwei Geräte nicht mehr Personen einlassen,
als ein Eintrag hat. Die Notiz sieht der Einlass mit — das steht im Formular.

## Zahlung

**Der Webhook ist die einzige Quelle, der wir glauben** (`api/stripe/webhook`).
Der Browser kann behaupten, was er will — er lässt sich manipulieren, er
stürzt ab, der Gast schließt den Tab. Der Webhook kommt trotzdem. Die
Signatur wird gegen den **rohen** Text geprüft, nicht gegen geparstes
JSON.

Weil der Gast oft schneller zurück ist als die Meldung, fragt die
Bestätigungsseite zusätzlich selbst bei Stripe nach
(`stelleZahlungSicher`). Doppelt bestätigen ist gefahrlos, weil
`bestaetige_zahlung` mehrfach aufrufbar ist.

**Zurück von Stripe heißt nicht bezahlt** (14.10.2026). Nach jeder
Weiterleitung (PayPal, Klarna, Freigabe in der Bank-App) schickt Stripe auf
die Bestätigungsseite, auch nach Abbruch. Bis dahin stand dort „DU BIST
DABEI“ mit 0 Tickets, und `kauf_abgeschlossen` (auch an GA4) wurde gezählt.
Bei THE OPENING: 19 Bestellungen bis zur Zahlung, keine einzige Zahlung bei
Stripe fehlgeschlagen (Abbrüche sind dort „unvollständig“), 7 Käufer fingen
nach 1 bis 4 Minuten mit neuer Bestellung von vorn an; gezählt 38 Käufe bei
30 bezahlten. Jetzt zeigt `ZahlungOffen` „Zahlung nicht abgeschlossen“, die
Reservierungszeit und das Zahlformular für **dieselbe** Bestellung (ein
Zahlvorgang je Bestellung, also nie doppelt), bei `processing` „wird
geprüft“, nach Ablauf „Tickets neu wählen“. Gezählt wird dort nichts.

**Die Kasse übersteht ein Neuladen** (14.10.2026). Handys laden die Seite
gern neu, wenn man zur Freigabe in die Banking-App wechselt; die Kasse begann
dann leer, und Gäste legten eine zweite Bestellung an. Nach der Reservierung
merkt sie sich Bestellung, Daten, Namen, Fast Lane, Garderobe und Code im
Tab (`sessionStorage`, Schlüssel je Event und Auswahl), beim Öffnen fragt
`holeLaufendeBestellung` (Nachweis: Bestell-Cookie, vorher
`stelleZahlungSicher`): läuft die Reservierung, geht es bei Schritt 3 mit
derselben Bestellung weiter; ist sie in der letzten halben Stunde bezahlt
worden, zur Bestätigung; sonst frisch. Zustimmungen werden nicht gemerkt.
Das Fast-Lane-Fenster öffnet nicht, wenn eine gemerkte Bestellung da ist.

**Der Betrag kommt immer aus der Datenbank**, nie aus dem Browser. Pro
Bestellung entsteht nur ein Zahlungsvorgang, auch beim Neuladen —
sonst stünden zwei offene Zahlungen für eine Bestellung in Stripe.

Getestet wird ohne Browser (`scripts/zahlung-testen.mjs`): Das
Zahlformular liegt in einem Stripe-iframe, in den sich von außen keine
Testkarte tippen lässt. Der iframe ist Stripes Code; unsere Seite ist
das, was geprüft werden muss.

## Einlass

**Der Scanner läuft auch ohne Netz.** Er lädt vorab **Prüfsummen** der
gültigen Ticketcodes — bewusst nicht die Codes selbst: So kann das Gerät
sagen „dieser Code gehört zu diesem Event", aber aus einem verlorenen
Telefon lassen sich keine Tickets herstellen. Entwertungen werden
gepuffert und nachgereicht.

### Einlass gehärtet (Migration 0048, 14.10.2026)

Anlass: Audit vor dem ersten großen Abend, mit Lasttest
(`scripts/einlass-last.mjs`: 1000 Tickets, 6 Einlass-Konten gleichzeitig).
Die Datenbank hielt (94 Scans/s, p95 unter 160 ms, Wettlauf von drei Geräten
um dasselbe Ticket immer genau ein „Einlass“), der Scanner nicht:

- **Die Kamera-Schleife arbeitete mit dem Zustand vom Start der Kamera.**
  Ohne Netz überschrieb jeder Scan den vorigen im Puffer (nur der letzte
  wurde nachgetragen), und eine danach geladene Liste kam nie an (jedes
  Ticket „Unbekannt“). Seither steht alles, was die Schleife braucht, in
  **Refs**, und die Schleife ist eine lokale Funktion in `starten`. Wer am
  Scanner etwas ändert: keine Zustandswerte in `verarbeite` lesen.
- **Server-Aktionen laufen in Next nacheinander.** Ein Scan wartete hinter
  jedem anderen Aufruf, nach einem Netzausfall hinter dem Nachtragen aller
  Offline-Scans (bei 200 Stück etwa eine Minute), und ohne Zeitgrenze hing er
  bei schwachem Netz. Der Scanner spricht deshalb **direkt mit Supabase**
  (`src/lib/einlass.ts`, Browser-Client mit der Anmeldung des Personals),
  mit **Zeitgrenze 3,5 s**: Kommt keine Antwort, entscheidet das Gerät aus
  seiner Liste und trägt nach („Schwaches Netz“ unten).
- **Tickets anderer Events wurden eingelassen** und für ihr Event entwertet.
  `entwerte_ticket(code, event, nur_pruefen)` antwortet jetzt
  `anderes_event` mit Titel und Beginn und ändert nichts (entschieden 14.10.).
  Der Aufruf nur mit Code geht weiter (ohne Eventprüfung).
- **Ohne Netz ließ dasselbe Gerät dasselbe Ticket zweimal ein.** Jetzt merkt
  es sich je Event, was es eingelassen hat (`lunar.einlass.drin.<event>`),
  und `einlass_liste` liefert zusätzlich die schon eingelassenen Tickets
  anderer Geräte: ohne Netz „Schon drin“ statt „Unbekannt“.
- **`einlass_pruefsummen` lieferte höchstens 1000 Zeilen** (Grenze der
  Schnittstelle für Mengen-Antworten). `einlass_liste` und die neue
  `einlass_pruefsummen` antworten mit **einem** Wert.
- **Nachtragen in einem Aufruf** (`einlass_nachtragen`, höchstens 500):
  meldet je Code, ob ein *anderes* Konto schneller war (Band „Ein Ticket kam
  zweimal rein“); `eigenes` heißt, der langsame Scan kam doch an (kein Alarm).
  Teilen sich mehrere Geräte ein Konto, sieht man doppelte Einlässe nicht.
- **„Neu anmelden“ statt „Nicht berechtigt“**, wenn die Sitzung abläuft: Das
  Personal hielt sonst gültige Tickets für ungültig.
- **„Nur prüfen“** (Schalter nur für Admins, entschieden 14.10.): dieselbe
  Antwort, nichts wird entwertet, Ergebnis **blau** statt grün, oben ein Band.
  Ohne Eventvergleich, damit sich jedes Ticket erklären lässt. So lassen sich
  echte Tickets testen, ohne sie zu verbrauchen.
- Admins sehen im Scanner auch **Entwürfe** (für Test-Events, die öffentlich
  nicht erscheinen).

**Handy-Test über localhost:** Kamera braucht HTTPS. `tailscale serve 3007`
im Vordergrund (nicht `--bg`, das Tailnet gehört Genesis und die Freigabe
muss danach wieder weg; `tailscale serve status` muss „No serve config“
zeigen) gibt `https://genesisserver-1.tailc8b67a.ts.net` mit gültigem
Zertifikat, nur für Geräte im Tailnet. Server-Aktionen (Login) gehen dort
durch, Next prüft die Herkunft gegen `x-forwarded-host`. Das Vorschaufenster
lädt dort keine Skripte (blockiert), getestet wird am Handy. Den Bogen
erzeugt `scripts/einlass-testbogen.mjs` (Entwurfs-Event „TESTBOGEN“ mit allen
Sonderfällen).

**Personal liest keine Tickets (Migration 0031).** Direkt aus `tickets` und
`garderobe_marken` lesen nur Admins und der Kunde selbst. Vorher durfte
jede Rolle mit Scan-Recht alle Tickets samt Codes lesen und die Garderobe
alle Marken. Ein Code ist das Ticket, eine Marke die Jacke. Die Prüfsummen
für den Scanner rechnet deshalb die Datenbank (`einlass_pruefsummen`), die
Codes verlassen sie nie. `einlass_pruefsumme()` dort und `pruefsumme()` im
Scanner müssen dasselbe liefern; die Selbstprüfung in 0031 hält einen
bekannten Wert fest. **Wer für Personal etwas aus diesen Tabellen braucht,
baut eine Funktion mit eigener Rollenprüfung**, wie Kasse, Garderobe und
Gästeliste. Die Zugriffsregel wieder zu öffnen, ist der falsche Weg.
„Meine Tickets“ filtert zusätzlich selbst auf den eigenen Kunden, weil
Admins sonst dort alle Tickets sähen. Geprüft mit
`scripts/personal-testen.mjs`.

**Die Rolle steht in der Datenbank, nicht im Token.** Wer entzogen wird,
kommt sofort nicht mehr durch, ohne dass eine Sitzung ablaufen muss.

Personal legt `scripts/mitarbeiter.mjs` an — es gibt bewusst keine
Oberfläche dafür. Wer Personal anlegen darf, bestimmt, wer an die Kasse
kommt.

### Crew-App `/crew` (Migrationen 0049–0051, 28.–30.10.2026)

Design: `Designs/crew-app/design_handoff_crew_app_lunar/` (README zuerst).
Skin-Dateien liegen 1:1 unter `src/styles/crew/` (`crew-tokens.css`,
`komponenten.css`), eigene Bildschirm-Styles in `crew.css` mit `crew-`
davor. Schriften kommen aus next/font, Icons aus `@phosphor-icons/web` im
Bündel — **kein CDN**, sonst fehlen sie ohne Netz.

- **PWA statt APK fürs Opening** (entschieden 28.10.): Das Personal hat fast
  nur iPhones. Safari → „Zum Home-Bildschirm“. Danach (Phase 2) derselbe
  Code in Capacitor für iOS und Android mit nativem Scanner; iOS-Build über
  Cloud-Mac + TestFlight. Kein reines Kotlin.
- **Die Seite ist für alle gleich** und prüft Anmeldung und Rolle im
  Browser, nicht auf dem Server wie `/einlass`. Nur so kann der Service
  Worker (`public/crew-sw.js`, liegt im Wurzelverzeichnis, weil ein Worker
  unter `/crew/` den Pfad `/crew` nicht steuern dürfte) sie ohne Netz
  ausliefern: Seite erst Netz, nach 4 s Speicher; `/_next/static` und
  `/crew/*` einmal geladen, bleibt. Daten liegen in **IndexedDB**
  (`src/lib/crew/ablage.ts`), nicht localStorage.
- **Keine Server-Aktionen in der App, die nach dem Laden laufen.** Scanner
  und Gästeliste sprechen direkt mit Supabase (`src/lib/einlass.ts`, Teil
  „Crew-App“). Eine zwischengespeicherte Fassung fände die Aktions-IDs nach
  dem nächsten Deploy nicht mehr. Ausnahme: die Anmeldung (`meldeCrewAn`),
  die ohnehin Netz braucht.
- **Anmeldung mit Passwort** (entschieden 28.10.), Stufe „einlass“ statt
  „team“ (`src/app/aktionen/crew.ts`). Der Mail-Link taugt nicht: Er öffnet
  Safari, und die Home-Bildschirm-App hat einen eigenen Speicher. Wer noch
  keins hat: „Link anfordern“ → in Safari `/crew/passwort` → in der App
  anmelden.
- **Prüfen, dann entscheiden.** `einlass_pruefen` ändert nichts,
  `einlass_reinlassen` entwertet, `einlass_rueckgaengig` nimmt zurück.
  Abweisen braucht keinen Aufruf, das Ticket bleibt gültig. Ab 18 prüft
  die Crew am Ausweis (Name + Alter), **kein Geburtsdatum gespeichert**;
  dafür steht der Ticketname groß auf der Urteilsfläche. Modus je Event
  (`events.einlass_modus`, `entscheiden` | `automatisch`) — je Event statt
  je Veranstalter, weil es keine Veranstalter-Tabelle gibt.
- **Rückgängig: eigenes der letzten 30 Minuten, Admins immer** — für Scan
  (0049) und Gästeliste (`gast_einlass_rueckgaengig`, 0050). Sonst ließe
  sich ein benutztes Ticket wieder gültig machen und weitergeben.
- **„Drin“ ist die Zahl entwerteter Tickets**, kein eigener Zähler. Scanner,
  Gästeliste und Kasse entwerten alle, also zählt jeder Weg von selbst mit.
  Für Realtime hält ein Trigger `einlass_stand` (eine Zeile je Event)
  nach, **mit Deltas unter Zeilensperre**, nicht mit count(*): Zwei
  gleichzeitige Scans sähen die jeweils andere, noch offene Entwertung
  nicht. `events.kapazitaet` (Backoffice, Abschnitt Einlass) speist die
  Ampel der Kassenkarte (`useBelegung`, `src/lib/crew/belegung.ts`).
- **Ohne Netz** entscheidet die Liste (`einlass_liste`), Reinlassen und
  Rückgängig werden in Reihenfolge gesammelt und mit
  `einlass_nachtragen_aktionen` nachgetragen. Ein Rückgängig auf ein noch
  nicht nachgetragenes Reinlassen streicht beides auf dem Gerät.
- „Nur prüfen“ dürfen in der App alle (es entwertet nichts); im alten
  Scanner bleibt es Admins vorbehalten.
- `/einlass` bleibt unverändert als Rückfallweg bis nach dem Opening.
- **Kasse-Tab** (30.10., Design 06/07): verkauft mit denselben Funktionen
  wie `/kasse` (`src/app/aktionen/kasse.ts`), aber über die feste Route
  **`/api/crew/kasse`** statt Server-Aktionen (siehe oben). Die Route prüft
  vorher `ist_mitarbeiter('kasse')`, die Datenbank bei jedem Verkauf noch
  einmal selbst. **Ohne Netz wird nicht verkauft** — Kontingent und Geld
  lassen sich nicht nachtragen wie ein Einlass. Bar wird in einem zweiten
  Tipp bestätigt („50 € erhalten“) statt mit `window.confirm`. Kommt beim
  Verkauf keine Antwort, sagt die App „unklar“ statt den Knopf wieder
  freizugeben — der Verkauf ist womöglich gebucht.
- **PayPal und Überweisung direkt an der Abendkasse** (13.11., Migration
  0052): ohne Stripe und ohne PayPal-Schnittstelle, also ohne Gebühr eines
  Zahlungsdienstes. Der Gast zahlt selbst — paypal.me-Link mit Betrag bzw.
  **GiroCode** (EPC-QR, Banking-App füllt Empfänger, IBAN, Betrag und
  Bestellnummer aus; Echtzeitüberweisung) — und zeigt die Bestätigung. Die
  Kasse sieht das Geld nicht eingehen: Die Crew bucht mit „Zahlung gesehen“
  (zweiter Tipp, `abendkasse_direkt_bestaetigen`), `zahlung_ref` hält fest,
  wer. Bestellung entsteht offen und hält die Tickets 20 Minuten wie bei der
  Karte. Zahlarten `paypal_direkt` / `ueberweisung` (die Zahlart `paypal`
  bleibt der Webshop-Weg über die Schnittstelle), Kassenstand weist sie
  getrennt aus — **Abgleich mit Konto und PayPal nach dem Abend**.
  Einstellungen in `src/lib/kasse-direkt.ts`: `KASSE_PAYPAL_ME`,
  `KASSE_KONTOINHABER`, `KASSE_IBAN`, `KASSE_BIC` — **eigene** Variablen, weil
  `VORKASSE_IBAN` online die Vorkasse einschaltet (fehlen sie, gilt das
  Vorkasse-Konto). Ohne Einstellung kein Knopf. Hingewiesen am 13.11.:
  „Freunde und Familie“ für Ticketverkauf verstößt gegen PayPals Regeln;
  der Gast wählt die Art selbst, wir erzwingen nichts.
- **Garderobe an der Abendkasse** (14.11., Migration 0053): oben verkaufen,
  damit unten keine Kasse steht. Mit oder ohne Ticket (0 Tickets = nur
  Garderobe, für Online-Käufer), alle Zahlwege. **Körperliches Zeichen**
  (Stempel/Bändchen), das System zählt nur Stück und Geld — eigene Spalte
  `bestellungen.kasse_garderobe`, **nicht** `garderobe_menge`, sonst stellte
  `bestaetige_zahlung` digitale Marken aus. Kein Bügel-Kontingent.
  Eingeschaltet je Event: `events.garderobe_abendkasse` (Backoffice,
  Abschnitt Garderobe), Preis = `garderobe_preis_cent` wie online.
- **Kamera-Zoom 1×/2×** in `CrewKamera` (14.11.): nativ `setZoomRatio`, im
  Browser echter Zoom, wo die Kamera ihn kann, sonst digital (Bild größer,
  nur die Mitte durchsuchen). Gemerkt je Gerät.
- **PayPal direkt im Online-Checkout ist aus** (14.11., lief nicht
  zuverlässig): Schalter `paypalDirektImCheckout` in `checkout/page.tsx`.
  PayPal gibt es online nur über Stripe — dort muss es eingeschaltet sein.
  Webhook und Erstattung der PayPal-Schnittstelle bleiben an.
- **Tabs je Rolle** wie im Design (`tabsFuer` in `CrewApp`): Einlass und
  Bar Scanner + Gäste, Kasse Scanner + Kasse, Admin alles, dazu bei allen
  „Mein Plan“. Rollen ohne Scanner (Security, Runner, Toiletten, Garderobe)
  und alle, wenn kein Event ansteht, sehen nur den Plan — deshalb meldet
  `meldeCrewAn` seit 30.10. mit Stufe „personal“ an. Alle Tabs bleiben
  aufgebaut (Kamera, Suche, wartende Kartenzahlung).
- **Garderobe-Tab** (30.10., Design 08/09) nur für die Rolle Garderobe —
  auf dem iPhone läuft nur eine Kamera zugleich, und alle Tabs bleiben
  aufgebaut. Abläufe wie der Tresen `/garderobe` (0027), aber direkt zu
  Supabase (`src/lib/crew/garderobe.ts`) und mit Ablage in IndexedDB.
  **Abholung mit einem Scan wie bisher** (entschieden 30.10.), deshalb kein
  Umschalter Abgabe/Abholung: Was dran ist, weiß die Marke. Die Kamera ist
  `CrewKamera`, dieselbe wie im Scanner — eine Stelle, an der sie läuft.
- **Mein Plan** (30.10., Migration 0051): `meine_schichten()` gibt die
  eigenen Schichten mit Titel, Beginn und Ort des Events heraus — auch bei
  Entwürfen, die das Personal sonst nicht lesen darf (`/plan` nimmt dafür
  den Dienstschlüssel). Kommende alle, vergangene die letzten 20. Liegt in
  der Ablage, gilt also ohne Netz. **Entschieden 30.10.:** kein „Pause
  starten“ (Ein- und Auschecken bleibt beim Admin, 0023), Pause als Dauer,
  statt „Leitung“ die Notiz der Schicht. Abmelden steht im Plan-Kopf, weil
  ihn jeder hat.
- **Team heute** (30.10.): im Plan des Admins alle Schichten des gewählten
  Events mit Einchecken, Auschecken und Zurücksetzen (zweiter Tipp). Wie
  `setzeAnwesenheit`, aber direkt in `schichten` — nur Admins dürfen das
  (`schichten_pflegen`). **Die Uhrzeit kommt vom Gerät**, auch ohne Netz:
  Getippt wird gesammelt und mit der Zeit des Tippens nachgetragen, weil
  die Stunden daran hängen. Auschecken ohne Einchecken lehnt die Datenbank
  ab (23514) — dann ist der Tipp überholt und wird verworfen. Für Kasse und Admin gilt die 8-Stunden-
  Sitzung der Datenbank auch hier; den zweiten Faktor verlangt die
  Datenbank, sobald `betrieb.zwei_faktor` an ist.

**Android-App „Lunar Crew“** (Phase 2, ab 30.10.): Capacitor 8.5 im
Projekt selbst (`android/`, `capacitor.config.ts`), Paket
`de.lunarevents.crew`. Lädt **`https://lunar-events.de/crew`** (`server.url`)
— Änderungen an /crew sind nach dem Deploy in der App, eine neue APK braucht
es nur für Natives. Ohne Netz trägt der Service Worker von /crew, den die
Android-WebView kennt. Verteilt wird **als APK, kein Store** (entschieden
30.10.).
- **Scanner nativ** über `@capacitor-mlkit/barcode-scanning` (ML Kit,
  Modell gebündelt), Weiche in `CrewKamera` (`Capacitor.isNativePlatform()`),
  im Browser weiter jsQR. Das Kamerabild liegt *hinter* der WebView: Seite
  und Kamerafeld werden durchsichtig (`html.crew-nativ-kamera`, crew.css
  „Nativer Scanner“), und **gescannt wird nur, solange das Feld sichtbar
  ist** (ResizeObserver + visibilitychange) — sonst schiene die Kamera durch
  andere Tabs. Mit Taschenlampe, wo es eine gibt.
- **Signierschlüssel** liegt außerhalb des Projekts unter
  `%USERPROFILE%\.lunar-crew\` (`lunar-crew.jks` + Kopie von
  `keystore.properties`); `android/keystore.properties` ist von git
  ignoriert. **Geht der Schlüssel verloren, lässt sich keine neue APK über
  die alte installieren** — dann einmal deinstallieren.
- Bauen: `npm run android:apk` (mit `JAVA_HOME`/`ANDROID_HOME` wie in Love
  OS) → `android/app/build/outputs/apk/release/app-release.apk`. Symbol und
  Startbild: `node scripts/android-symbole.mjs` aus
  `public/crew/app-icon-512.png`.
- **An der Tür:** Bildschirm bleibt an (App: `FLAG_KEEP_SCREEN_ON` in
  `MainActivity`, weil die WebView keinen Wake Lock kennt; iPhone-Web-App:
  Wake Lock, solange die Kamera läuft). Die Zurück-Geste schließt die App
  nicht, sondern führt zum ersten Tab (`@capacitor/app`, in `CrewApp`).
  Statusleiste hell auf dunkel (`SystemBars.style: DARK`). Ränder: Capacitor
  8.5 regelt sie selbst — mit `viewport-fit=cover` stimmt `env()` in beiden
  Fällen (neue WebView reicht durch, alte rückt die WebView weg).
- iOS folgt erst mit dem Apple-Konto (TestFlight/App Store, kein
  Gegenstück zur APK). Dasselbe Plugin kann iOS.

Testwelt fürs Handy: `node scripts/crew-testwelt.mjs anlegen | weg` —
veröffentlichtes, online nicht kaufbares Event, fünf Konten mit Passwort,
Bogen mit Zugangsdaten und QR-Codes in `crew-testwelt.local.html`
(ignoriert). **Steht auf der Website, solange es existiert.**

Lasttest: `node scripts/crew-last.mjs` (1000 Tickets, 6 Geräte, 28.10.:
alles grün, prüfen und reinlassen je p50 61 ms, p95 unter 0,1 s).
Kasse: `node scripts/crew-kasse-testen.mjs http://localhost:3005` gegen
`npx next start -p 3005`, mit echten Sitzungs-Cookies (30.10.: grün).
Plan: `node scripts/crew-plan-testen.mjs`, Team: `node scripts/crew-team-testen.mjs`.

## Wallet-Pässe

Beide Anbieter sind gebaut und warten nur auf Zugangsdaten — die Schritte
dafür stehen in [`docs/wallet.md`](docs/wallet.md).

**Die Knöpfe erscheinen nur, wenn der jeweilige Zugang eingerichtet ist**
(`appleEingerichtet()`, `googleEingerichtet()`), wie beim Testkauf und
beim Mailversand. Ein Knopf, der zu einer Fehlermeldung führt, ist
schlimmer als keiner.

Zwei Fallen, die `scripts/wallet-testen.mjs` gefunden hat, bevor
Zertifikate im Spiel waren:

- **`passkit-generator` nimmt kein `.p12` entgegen**, sondern zwei
  getrennte PEM-Blöcke. `zerlegeP12()` macht das.
- **Eine leere Passphrase wird abgelehnt.** Der herausgelöste Schlüssel
  wird deshalb sofort wieder verschlüsselt, mit einer Zufallsphrase, die
  den Prozess nie verlässt.

Der Zugang zu einem Pass braucht **Ticketcode und Zugangstoken der
Bestellung**. Der Code allein genügt nicht: Er steht im QR und wird am
Einlass herumgezeigt.

**Apple-Pässe hängen an der Ticketmail** (bis sechs Stück; darüber wird
die Mail zu schwer). Google geht nur über den Link auf der Ticketseite.

**Das Apple-Signaturzertifikat gilt 398 Tage.** Die Backoffice-Übersicht
warnt ab 45 Tagen vorher — sonst fällt das mitten im Vorverkauf auf.

## Auswertung

**Gezählt wird ohne Personenbezug** — keine IP, keine Kennung, kein
Cookie, Zeitstempel auf die Stunde gerundet (`ereignisse`,
Migration 0009). Deshalb braucht die Auswertung keinen
Einwilligungsdialog.

Der Preis dafür steht auch auf der Seite: Das sind **Aufrufe, keine
Besucher**. Wer zweimal hinschaut, zählt zweimal. Für „welches Event
zieht besser?" reicht das, für „wie viele verschiedene Leute?" nicht.
Wer das später braucht, kommt um einen Einwilligungsdialog nicht herum.

Gemeldet wird über `sendBeacon` (`src/components/Zaehler.tsx`), damit
ein Seitenwechsel die Meldung nicht abschneidet. Bots werden am
User-Agent grob aussortiert — sie sehen Seiten an und kaufen nie, was
die Quote sonst verzerrt.

### Tracking mit Einwilligung: GA4, vorbereitet Meta (03.10.2026)

**Zusätzlich**, nicht statt der eigenen Zählung: Die läuft ohne Cookie für
alle weiter und bleibt die vollständige Zahl. GA4 zeigt dazu Besucher,
Wege und Klicks derer, die zustimmen (erfahrungsgemäß lehnt ein großer Teil
ab). Mess-ID in `NEXT_PUBLIC_GA_ID` (`G-3WWTS4TB8R`), Meta-Pixel in
`NEXT_PUBLIC_META_PIXEL_ID`. **Ohne ID gibt es weder Banner noch Abschnitt in
der Datenschutzerklärung**; `NEXT_PUBLIC_` wird beim Bauen eingesetzt, nach
dem Eintragen in Vercel also neu ausliefern.

- **Erst nach dem Ja** (§ 25 TDDDG): `Einwilligung.tsx` im Layout zeigt den
  Banner, lädt `gtag.js` bzw. das Pixel erst danach. Kategorien „Statistik“
  (GA4) und „Marketing“ (Meta); Marketing erscheint nur mit Pixel-ID.
  „Akzeptieren“ und „Nur notwendige“ sind **gleich groß und gleich
  auffällig**, so verlangen es die Aufsichtsbehörden. Die Wahl liegt im Cookie
  `lunar_einwilligung` (zwölf Monate, mit `angeboten`: kommt eine Kategorie
  dazu, fragt der Banner neu). Gelesen über `useSyncExternalStore`, damit
  Server und Browser beim ersten Zeichnen nicht auseinanderlaufen.
- **Widerruf** über „Cookie-Einstellungen“ im Fuß und in der
  Datenschutzerklärung (die Ticketseite hat keinen Fuß): löscht `_ga*` bzw.
  `_fbp`/`_fbc` und lädt neu, weil sich ein geladenes Skript nicht entladen
  lässt.
- **Keine Zugänge zu Google oder Meta.** `/tickets/<token>`, Warteliste,
  Promoter, Kasse-Zahlen und die Abmeldelinks tragen den Zugang in der
  Adresse. `bereinigeAdresse()` macht daraus `…/_` und lässt von den
  Parametern nur `utm_*` und `promo` übrig (weg sind u. a. `token_hash`,
  `einladung`, `code`, Stripes `payment_intent_client_secret`). GA4 bekommt
  `page_location` und `page_referrer` nur bereinigt, mit `send_page_view:
  false`: Seitenaufrufe schickt `meldeSeite()` beim Seitenwechsel selbst.
  **In GA4 muss dafür „Seitenänderungen anhand von Browserverlaufsereignissen“
  (Optimierte Analysen → Seitenaufrufe) aus sein**, sonst meldet Google selbst
  die rohe Adresse. Meta lässt sich die Adresse nicht vorschreiben, deshalb
  geht an Meta auf Seiten mit Zugang **gar nichts** (`istSauber`), und
  `disablePushState` schaltet dessen eigene Seitenwechsel ab.
- **Ereignisse:** `zaehle()` gibt jedes eigene Ereignis auch an `messe()`
  weiter, unter GA4-Standardnamen: `view_item`, `add_to_cart`,
  `begin_checkout`, `add_shipping_info`, `purchase` (mit Betrag und
  Bestellnummer als `transaction_id`, GA4 zählt einen neu geladenen Kauf so
  nicht doppelt), `generate_lead` (VIP), `sign_up` (Newsletter). Klicks:
  jedes Element mit `data-messen="name"` meldet `klick` mit `ziel`
  (Kopf-Tickets, Start-Knöpfe, „Tickets kaufen“, VIP). Neue Knöpfe einfach
  markieren.
- **Personal-Werkzeuge** (Backoffice, Kasse, Einlass, Garderobe, Plan)
  bekommen weder Banner noch Messung (`istInternerPfad`). Auf `localhost`
  läuft GA4 mit `debug_mode` und landet in der DebugView.
- GA4-Einstellungen, die dazugehören: Google Signals aus,
  Datenaufbewahrung 14 Monate (so steht es in der Datenschutzerklärung),
  Zusatz zur Datenverarbeitung akzeptiert.

### GA4 im Backoffice („Auswertung“)

Unter der eigenen Zählung zeigt `GaUebersicht` die GA4-Zahlen: Besucher,
Besuche, Käufe und Umsatz, Besucher je Tag, **Weg zum Kauf in Personen**,
je Event, Quellen und Kampagnen, Klicks, Seiten, Geräte, Städte, „gerade auf
der Seite“ (Echtzeit) und der Vergleich mit der eigenen Zählung (grob die
Zustimmungsquote). Zeitraum 7/28/90 Tage über `?ga=`. Gelesen wird über die
**Google Analytics Data API** (`src/lib/ga-daten.ts`, zwei
`batchRunReports` plus Echtzeit und Klicks einzeln), fünf Minuten im
Speicher gehalten. Der Kauf trägt `price`/`quantity`, sonst wiese GA4 keinen
Umsatz je Event aus.

**Zugang ist ein Dienstkonto, kein API-Schlüssel:**
1. Google Cloud Console → Projekt anlegen oder wählen → „APIs & Dienste“ →
   **Google Analytics Data API** aktivieren.
2. IAM → Dienstkonten → Dienstkonto anlegen (keine Rollen nötig) →
   Schlüssel → „Schlüssel hinzufügen“ → JSON herunterladen.
3. GA4 → Verwaltung → Property-Zugriffsverwaltung → die Adresse des
   Dienstkontos (`…@….iam.gserviceaccount.com`) als **Betrachter** hinzufügen.
4. Vercel: `GA_PROPERTY_ID` (Zahl aus Verwaltung → Property-Details, nicht
   `G-…`) und `GA_DIENSTKONTO_JSON` (Inhalt der JSON-Datei, roh oder base64),
   dann neu ausliefern.
5. Für die Klickliste: Verwaltung → Benutzerdefinierte Definitionen →
   Dimension „Klickziel“, Bereich Ereignis, Parameter `ziel`.

Fehler zeigt die Seite wörtlich (403 heißt: Dienstkonto nicht freigegeben
oder API nicht aktiviert, der Text sagt welches).

## Backoffice — warum es so gebaut ist

**Der Rahmen ist ein Layout** (`src/app/[locale]/backoffice/layout.tsx`),
keine Komponente, die jede Seite selbst aufruft. Vorher lief bei jedem
Reiterwechsel alles von vorn: Sitzung beim Auth-Server nachprüfen,
Mitarbeiterzeile laden, Kopf neu bauen — zwei Netzwerkrunden, bevor die
eigentliche Abfrage überhaupt begann. Ein Layout wird beim Wechsel
zwischen Geschwisterseiten **nicht neu gerechnet**; Next lädt nur den
Teil, der sich ändert. Die Rechteprüfung steht damit weiterhin an genau
einer Stelle. Wer eine neue Backoffice-Seite anlegt, braucht sie nicht
zu wiederholen.

**Jede Seite trennt Titel und Daten.** Die Titelzeile (`BackofficeKopf`)
weiß nichts von der Datenbank und steht sofort da; der Inhalt hängt in
einer `<Suspense>`-Grenze mit `BackofficeSkelett`. Dazu kommt
`loading.tsx` — dessen zweiter Zweck ist der wichtigere: Erst dadurch
kann Next beim Vorausladen eines Reiters überhaupt etwas ablegen. Eine
Seite, die bei jedem Aufruf die Datenbank fragt, lässt sich nicht
vorausladen; ihre Ladeansicht schon.

**Die Reiter sind eine Client-Komponente** (`BackofficeReiter`) — nicht
wegen `usePathname`, der weiß es genauso spät wie der Server, sondern
wegen `useLinkStatus`. Daran hängt `:has(.ladepunkt[data-laeuft])` im
Stylesheet: Der angeklickte Reiter sieht **sofort** aktiv aus, der alte
tritt zurück. Ohne das wirkte ein Klick auf eine Abfrage, die eine
Sekunde braucht, wie ein verschluckter Klick.

**Gezählt wird in der Datenbank.** `holeKennzahlen()` holte einmal
*alle* Bestellungen und *alle* Tickets, um vier Zahlen zu bilden. Jetzt
`select("id", { count: "exact", head: true })` — das überträgt keine
Zeilen. Die Umsatzsumme ist die Ausnahme: Summieren kann PostgREST ohne
eigene Datenbankfunktion nicht. `holeEventZeilen({ abJetzt, grenze })`
lädt für die Übersicht nur die sechs kommenden Events statt der
gesamten Historie.

### Event-Übersicht und Kontingente (Migration 0044, 13.10.2026)

**Ein Klick auf ein Event öffnet eine Übersicht, kein Formular**
(`/backoffice/events/[slug]`). Oben „Tickets und Kontingente“
(`PhasenUebersicht`): eine Gesamtleiste über alle Standardphasen mit
Kontingent und je Phase eine Leiste, jeweils **bezahlt** (voll),
**reserviert** (gestreift: offene Kasse oder Überweisung) und frei, dazu der
Stand, den Gäste sehen (läuft, folgt, ausverkauft, geschlossen, nur
Abendkasse). Darunter die Abschnitte als Karten (`EventAbschnitte`), jeder
mit eigenem „Bearbeiten“; immer nur einer ist offen.

**Jede Änderung schreibt nur ihren Teil.** Ein Abschnitt speichert über
`speichereEventTeil` nur seine Spalten (`ABSCHNITT_SPALTEN`, gebaut mit
derselben `eventZeile()` wie das Anlegen). **`speichereEvent` schreibt bei
bestehenden Events keine Phasen mehr**: Das große Formular schrieb früher
alle Phasen mit dem Stand beim Öffnen zurück und überschrieb still, was in
der Zwischenzeit verkauft oder verschoben wurde. Beim Anlegen (`/neu`) bleibt
das ganze Formular mit Phasen.

**Kontingente laufen über eigene Schritte in der Datenbank**, jeder unter
Sperre der betroffenen Phasen, alle nur für Admins (`aktionen/kontingente.ts`,
danach `bedieneWarteliste`):
- `phase_kontingent_setzen`: nie unter `verkauft` (das zählt Reservierungen mit).
- `phase_tickets_verschieben`: höchstens die freien, nur zwischen Phasen mit Kontingent.
- `phase_schliessen(phase, verteilung)`: Die Phase wird **inaktiv** und ihr
  Kontingent sinkt auf das Belegte; die freien Tickets gehen laut Verteilung
  in andere Phasen, der Rest fällt weg. Ganz oder gar nicht. **Inaktiv statt
  nur gekürzt**, weil die Phasen der Reihe nach laufen (`reserviere`, 0010):
  Hätte man nur gekürzt, ginge die Phase wieder auf, sobald dort eine
  Reservierung verfällt. So geht sofort die nächste auf; ein später frei
  gewordener Platz einer geschlossenen Phase wird angezeigt und lässt sich
  verschieben.
- `phase_oeffnen`, `phasen_belegung` (bezahlt und reserviert je Phase).
- **Zähler abgleichen** (0045): `verkauft` ist ein Zähler und wird bei
  Erstattung (Ticket storniert) und bei von Hand gelöschten Bestellungen
  **nicht** zurückgezählt. `phasen_zaehlerstand` rechnet das Soll (offene
  Bestellungen plus nicht stornierte Tickets bezahlter Bestellungen); weicht
  es ab, warnt die Übersicht, und „Zähler abgleichen“ (`phasen_abgleichen`)
  setzt es, außer bei Überbuchung. Bei THE OPENING stand Early Bird am
  13.10. auf 29 bei 28 bezahlten (vermutlich der erstattete Live-Testkauf
  vom 19.09., später gelöscht); beim Schließen ging deshalb 1 statt 2 nach
  Phase 2.
- Name, Preis, Leistungen einer Phase und neue Phasen (hinten angehängt):
  `speicherePhase`. Kontingent, Verkauf und offen/zu fasst das nie an.

Prüfen: `node scripts/kontingente-testen.mjs` (echte Admin-Sitzung, eigenes
Test-Event). Die Oberfläche lässt sich im verdeckten Browserfenster nicht
bedienen (React 19 blendet Suspense-Inhalte erst im nächsten
Animationsbild ein); getestet wurde sie über ein unsichtbares Chrome mit dem
DevTools-Protokoll (Wegwerf-Admin, „Später“-Cookie `lunar_2fa_spaeter`).

### Rollen und zweiter Faktor (Migration 0022)

**Rollen sind Aufgaben, keine Rechtestufen:** `admin`, `kasse`, `einlass`,
`bar`, `security`, `runner`, `toiletten`, seit 0027 auch `garderobe` (Stufe
`garderobe`: die Garderobe selbst und alle, die Tickets scannen dürfen — wer
sonst an der Bar steht, kann dort aushelfen). Die alte Bürorolle `team` ist weg —
**ins Backoffice kommen nur Admins** (17.09.2026). Was eine Rolle darf, steht
an **einer** Stelle: `ist_mitarbeiter()` mit den Stufen `admin`, `team`
(gleichbedeutend mit admin, damit die bestehenden Zugriffsregeln gültig
bleiben), `kasse`, `einlass` (scannen: admin, kasse, einlass, bar) und
`personal`. Dieselben Regeln noch einmal für die Oberfläche in
`src/lib/rollen.ts` — ändert sich eine, muss die andere mit.

**Zwei Faktoren für admin und kasse**, also für alle, die an Geld oder
Kundendaten kommen. Geprüft wird in `ist_mitarbeiter()` am `aal`-Anspruch im
Token, nicht in der Oberfläche: Eine Sitzung ohne Code sieht keine Daten, egal
über welchen Weg sie fragt. Eingerichtet wird im Browser gegen Supabase
(`ZweiFaktor`, TOTP) — der Code läuft nie über unseren Server.

**Die Pflicht ist ein Schalter** (`betrieb.zwei_faktor` = `an`/`aus`). Grund:
Zwischen dem Einspielen der Migration und der Auslieferung der Oberfläche
stünde sonst ein Backoffice, das etwas verlangt, was sich noch nicht
einrichten lässt. Solange er auf `aus` steht, zeigt das Tor die Einrichtung
mit einem „Später"-Knopf (Cookie, 12 Stunden); mit `an` gibt es kein Später.
Umlegen ist ein Update auf einer Zeile — und gehört gemacht, sobald alle
Admins eingerichtet haben.

**Anmelde-Mail nur bei Admins** (`src/lib/anmeldemeldung.ts`), beide Wege
(Passwort und Anmeldelink). Bei zwanzig Leuten am Eventabend wären alle
Anmeldungen zusammen ein gutes Stück des Brevo-Tageslimits, das die Tickets
brauchen — deshalb nur die Zugänge, bei denen es zählt.

**Sitzungsdauer:** admin und kasse 8 Stunden, alle anderen 24 (gemessen am
`amr`-Zeitpunkt, siehe unten).

Personal legt weiterhin `scripts/mitarbeiter.mjs` an; die Liste zeigt, wer
einen zweiten Faktor eingerichtet hat.

### Schichtplan (Migrationen 0023, 0024)

Admins teilen ein (`/backoffice/schichtplan`), alle anderen sehen ihren
eigenen Plan (`/plan`) — dafür meldet sich das Personal überhaupt an. Je
Schicht: Rolle, Person, Beginn und Ende, Station, Pause, Notiz.

**Die Rolle steht an der Schicht, nicht nur an der Person:** Wer sonst an der
Bar steht, kann heute Runner sein. Rechte vergibt der Plan keine — die hängen
weiter an `mitarbeiter.rolle`.

**Ein- und auschecken macht ein Admin für alle** (Rückfrage 17.09.2026);
die Zugriffsregeln lassen niemanden sonst schreiben, auch nicht an der
eigenen Schicht. „Zurücksetzen" räumt einen Fehlgriff weg.

**Stunden: gemessen wird nur, wenn ein- *und* ausgecheckt ist**, sonst gilt
die geplante Zeit, Pause immer abgezogen (`schicht_stunden`, 0024, und
`schichtStunden` in `typen.ts` — dieselbe Regel zweimal, einmal für die
Datenbank, einmal für die Anzeige). Die erste Fassung rechnete vom Einchecken
bis zum *geplanten* Ende; beim Durchklicken standen dann 148 Stunden im Plan,
weil jemand Tage vor seiner Schicht eingecheckt wurde.

**„Mein Plan" liest mit dem Dienstschlüssel**, nachdem die Rolle geprüft ist:
Die eigene Schicht wäre über die Zugriffsregeln sichtbar, das Event dahinter
aber nicht, solange es ein Entwurf ist — und geplant wird meist vor dem
Veröffentlichen.

Die Mail („Plan verschicken") enthält die Schichten **und** den Link auf
„Mein Plan": Dort steht immer der aktuelle Stand, eine Mail von gestern soll
niemanden in die falsche Schicht schicken. Wer aus dem Team genommen wird,
behält seine Schicht in der Abrechnung (`schichten.user_id` hängt an
`auth.users`, nicht an `mitarbeiter`).

### Abendkasse (Migrationen 0025, 0026)

Verkauft wird unter `/kasse` (Rolle kasse oder admin, mit zweitem Faktor wie
das Backoffice). **Der Türpreis ist eine eigene Phase** mit dem Häkchen „Nur
an der Abendkasse" (`phasen.abendkasse`, entschieden 17.09.2026): eigener
Preis, eigenes Kontingent. Online ist sie unsichtbar (`nurOnline` in
`events.ts`) und unkaufbar (`reserviere()` → `PHASE_NUR_ABENDKASSE`), und sie
zählt bei der Phasenfolge nicht mit — sonst blockierte eine Abendkasse mit
Restkarten den Online-Verkauf.

**Nach dem Verkauf ist die Person drin** (Rückfrage 17.09.2026): Die Tickets
werden im selben Zug entwertet. Ohne Häkchen „Sofort einlassen" bekommt der
Gast seine Tickets als QR-Code auf den Bildschirm, zum Abfotografieren.

Zwei Wege, beide über `verkaufe_abendkasse()` — eigene Funktion statt
`reserviere()`, weil Bargeld keine Reservierung kennt; gesperrt wird dieselbe
Phase, also lässt sich auch an der Tür nichts überverkaufen:
- **Bar:** sofort bezahlt (`zahlungsart = abendkasse`), Tickets entstehen sofort.
- **QR am Gasthandy:** Bestellung bleibt 20 Minuten offen, der Gast zahlt unter
  `/kasse/zahlen/<zugangstoken>` mit seinem eigenen Handy. Die Kasse fragt alle
  2,5 Sekunden (`pruefeTuerZahlung`, mit `stelleZahlungSicher` gegen einen zu
  langsamen Webhook) und lässt nach dem Zahlungseingang ein. „Abbrechen" gibt
  die Plätze sofort frei. **An der Tür nur Karte** (samt Apple Pay und Google
  Pay, `payment_method_types: ["card"]`): Eine Lastschrift gälte erst Tage
  später. Ohne Stripe-Schlüssel zeigt die Kasse den QR-Knopf gar nicht.

`bestellungen.abendkasse` markiert Tür-Verkäufe unabhängig von der Zahlart;
daraus rechnet `abendkasse_stand()` den **Kassenstand** (Tickets, bar, QR) —
was am Ende in der Kasse liegen muss, steht unter „bar". Ohne Mailadresse hängt
jeder Verkauf an einem gemeinsamen Kunden „Abendkasse" je Event
(`abendkasse_kunde`), statt je Barverkauf eine leere Kundenzeile anzulegen.

Der erste echte Verkauf im Prüfskript scheiterte daran, dass 0025 den
Bestellstatus als Text eintrug — PostgreSQL wandelt Text beim Einfügen nicht
von selbst in einen Aufzählungstyp. 0026 behebt das.

**Scanner und Kasse zeigen auch laufende Events** (`holeEventsFuerDenAbend`,
beginn bis 18 Stunden zurück). Vorher nahm der Scanner `holeKommendeEvents()`
und ließ ein Event fallen, sobald es begonnen hatte — um 23:30 wäre die Party
von 23 Uhr aus der Auswahl verschwunden.

### Garderobe (Migration 0027)

Entschieden am 18.09.2026: **online bezahlen und QR-Code statt Papiermarke**
(Rückfragen: „Beides“). Preis und freiwilliges Kontingent (Bügel) je Event,
gekauft wird **je Stück**, höchstens **zwei je Ticket** (`garderobe_je_ticket()`
und `GARDEROBE_JE_TICKET` — dieselbe Zahl zweimal). Unter 50 Cent lässt die
Tabelle keine Garderobe zu (Stripe bucht so wenig nicht ab). Wer nichts gebucht
hat, zahlt vor Ort bar mit Papiermarke wie bisher — das läuft nicht über uns.

**Eine Marke ist kein Ticket.** Sie hat einen eigenen QR-Code (`G-` + 20 Zeichen;
das Ticketalphabet hat keinen Bindestrich, so erkennt jeder Scanner sie) und
hängt an der Bestellung, nicht an einem Ticket: Tickets dürfen frei
weitergegeben werden, und bei vier Tickets mit zwei Jacken wäre sonst unklar,
welches Ticket die Jacke hat. Das Kontingent läuft wie Fast Lane durch
`reserviere(… p_garderobe)`, `raeume_reservierungen_auf` und
`bestaetige_zahlung` (stellt die Marken aus); `waehle_vorkasse` braucht nichts,
weil die Garderobe in `summe_cent` steckt.

**Kaufen:** in der Kasse als Zusatz (Mengenwähler, beginnt bei 0 — § 312a
Abs. 3 BGB) und **auf der Ticketseite nachbuchen**, bis `garderobe_bis()` (Ende
des Events, ohne Ende sechs Stunden nach Beginn). Eine Nachbuchung ist eine
**eigene Bestellung** (`nachbuchung_zu`, `reserviere_garderobe`, nur
`service_role`), ohne Tickets, **nur Karte** (die Marke muss sofort gelten),
ihre Marken stehen auf der Seite der ursprünglichen Bestellung, und die Mail
heißt dann „Garderobe gebucht“. Nachweis ist der Ticketlink
(`starteZahlungNachbuchung`), **kein Cookie** — siehe unten, warum. Ohne
Stripe-Schlüssel bietet die Ticketseite kein Nachbuchen an. Bei einer
Erstattung werden nur noch nicht abgegebene Marken storniert: Eine Jacke, die
hängt, muss abholbar bleiben.

**Am Tresen** (`/garderobe`, Rolle `garderobe` oder alle, die Tickets scannen
dürfen): Abgabe = scannen und Bügelnummer eintippen, Abholung = scannen, die
Nummer steht groß da und die Marke ist erledigt — **ein** Scan, kein zweiter
Klick. Ausnahme: in den ersten drei Minuten nach der Abgabe
(`gerade_abgegeben`), sonst gäbe ein versehentlicher zweiter Scan die Jacke
aus, die gerade aufgehängt wurde. Ein **Unique-Index** hält pro Event jeden
Bügel für genau eine hängende Marke frei — auch gegen zwei Geräte in derselben
Sekunde. „Rückgängig“ geht einen Schritt zurück, außer der Bügel ist
inzwischen neu vergeben.

**Ohne Netz** wie der Einlass: `garderobe_liste()` liefert **Prüfsummen** statt
Codes samt Name, Bügel und Zustand; das Gerät legt sie im `localStorage` ab,
entscheidet ohne Netz daraus und reicht Abgaben und Abholungen alle 20 Sekunden
nach. Was beim Nachreichen nicht passt (Bügel doppelt), steht als Hinweis oben.
Eine Serveranfrage, die nach sechs Sekunden nicht antwortet, gilt wie kein Netz.
Fällt der Akku des Gastes aus: **Namenssuche** am Tresen.

### VIP-Tickets auf Namen (Migrationen 0028, 0029)

Entschieden am 18.09.2026: VIP bleibt eine Anfrage; nach der Zusage stellt
**ein Admin im Backoffice** die Tickets aus (`/backoffice/vip/<id>`), **jeder
Gast mit Namen**. **Bezahlt wird außerhalb** (Tisch, Überweisung) — Betrag und
„bezahlt“ stehen an der Anfrage nur zur Übersicht. Keine Ausweiskontrolle.

**Jeder VIP-Gast ist ein Eintrag in `gaeste`** ohne Begleitung, mit
`vip_anfrage_id`. Damit gilt alles aus der Gästeliste auch hier: ein echtes
Ticket je Person (`art = vip`, `platz` = Tisch), QR und Namensliste entwerten
dieselbe Zeile, Namensliste ohne Netz, und jeder Gast hat seinen eigenen Link.
Dazu hat die Anfrage einen `token`: **ein Link mit allen Tickets des Tisches**,
unter jedem Ticket der Link nur für diesen Gast. Die Mail geht an die Person,
die angefragt hat. Die Gästeliste im Backoffice zeigt VIP-Einträge nicht, und
`speichere_gast`/`entferne_gast` lassen sie in Ruhe — gepflegt wird über
`speichere_vip()`, das immer **die ganze Liste** bekommt (mit ID umbenennen,
ohne ID neu, fehlt jemand: storniert). Wer schon drin ist, lässt sich nicht
entfernen; das Event bleibt fest, solange Tickets ausgestellt sind.
`speichere_vip()` prüft alles, bevor es etwas ändert — ein `return` mitten in
einer Funktion rollt nichts zurück. Der Tisch ist freier Text und steht genau
so auf Ticket und Scanner („Tisch 4“, „Lounge links“).

VIP-Tickets kommen obendrauf wie die Gästeliste und zählen nicht als Verkauf;
die Eventliste zeigt sie als eigene Zeile.

**0029:** Die Gäste einer Buchung entstehen in einer Transaktion, und `now()` ist
die Zeit der Transaktion — alle hatten dasselbe `erstellt_am`, die Reihenfolge
fiel auf die zufällige ID zurück, und die Namen standen durcheinander. Jetzt
`clock_timestamp()`. Aufgefallen, weil das Prüfskript mal grün, mal rot war.

### Anmeldung fürs Team

**Gäste melden sich per Link an, das Team zusätzlich mit Passwort.** Das
Backoffice-Tor zeigt die Passwort-Anmeldung (`Anmeldung mitPasswort`),
gesetzt wird es unter „Mein Zugang" (`/backoffice/zugang`). Beide
Server-Aktionen prüfen die Rolle: Wer mit Passwort hereinkommt, aber nicht
(mehr) zum Team gehört, wird sofort wieder abgemeldet — sonst ginge das
Passwort am Rollenentzug vorbei. Ob ein Passwort existiert, verrät Supabase
nicht; `user_metadata.passwort_gesetzt` ist nur für die Beschriftung da.

**Ausgestellte Links führen über `/anmelden`**, eine Zwischenseite mit
Knopf. Messenger rufen Adressen für ihre Vorschau selbst ab und
verbrauchten den Einmal-Link, bevor jemand tippte — so ist der erste
Backoffice-Zugang gescheitert. `scripts/anmeldelink.mjs` baut die Links
entsprechend.

Die Kopfzeile zeigt „Backoffice" nur Team-Mitgliedern und prüft das im
Browser: Sie hängt auch an statisch vorgerenderten Seiten, eine
Serverprüfung machte die alle dynamisch.

### Fallen, die hier zugeschnappt sind

**Eine Funktion lässt sich nicht an eine Client-Komponente reichen.**
`<VipTabelle formatiere={(iso) => …}>` brach die ganze VIP-Seite ab
("Functions cannot be passed directly to Client Components"). Formatiert
wird jetzt auf dem Server, hinübergereicht wird Text.

**Werte aus einem `"use client"`-Modul kommen in einer
Server-Komponente nicht an.** Sie bekommt statt des Wertes einen
Platzhalter, über den React später die Komponente findet.
`{ ...LEERE_PHASE }` ergab so ein Objekt ohne `leistungen`, und „Event
anlegen" brach beim Zeichnen ab — während „Event bearbeiten" lief, weil
dessen Phasen aus der Datenbank kommen. Solche geteilten Werte gehören
in eine Datei **ohne** `"use client"`: `src/lib/event-stand.ts`.

**Next legt gleiche Datenbank-Anfragen innerhalb eines Seitenaufbaus
zusammen** (Request Memoization, gilt für jeden GET-`fetch`). Wer liest, eine
Zahlung bestätigt und wieder liest, bekam beim zweiten Mal die alte Antwort:
Die Ticketseite zeigte die nachgebuchte Garderobenmarke erst nach dem
Neuladen, die Tür-Zahlseite „offen“ statt „bezahlt“. `dienstClient()` gibt
deshalb jeder Anfrage ein eigenes Abbruchsignal mit — so schaltet man es laut
Next-Doku ab. `serverClient()` hat das nicht; wer dort denselben Ablauf baut,
muss es nachziehen.

**Setzt eine Server-Aktion ein Cookie, baut Next die aktuelle Seite neu auf.**
Beim Nachbuchen der letzten freien Garderobe verschwand dadurch das Zahlformular:
Die neu gerechnete Seite sah „nichts mehr frei“ und nahm das Blatt samt Stripe
heraus. Die Nachbuchung setzt deshalb kein Cookie, der Ticketlink ist der
Nachweis.

## Mailversand

**Vom 18.09. bis 01.10.2026 ging keine einzige Mail raus**, und niemand
merkte es: Brevo lehnte jeden Aufruf ab, `versende()` schrieb den Grund ins
Protokoll (das Vercel nach einer Stunde vergisst) und gab still `false`
zurück. `/api/status` zeigte die ganze Zeit „mail: true“, weil es nur
prüfte, ob ein Schlüssel *gesetzt* ist. Zehn echte Kunden von THE OPENING
bekamen keine Ticket-Mail; aufgefallen ist es erst, weil der Newsletter
„nicht funktionierte“.

**Die Ursachen, in dieser Reihenfolge:** In Vercel stand ein
**SMTP-Schlüssel** (`xsmtpsib-…`); die Schnittstelle nimmt nur
**API-Schlüssel** (`xkeysib-…`) und antwortet sonst 401 „Key not found“.
Der neue API-Schlüssel scheiterte dann an Brevos **IP-Sperre** (Sicherheit →
Autorisierte IPs, für API-Schlüssel ausschalten; Vercel wechselt die IP
ständig, eine einzelne freizugeben hilft nicht). Und: **Vercel friert die
Umgebungsvariablen beim Bauen ein.** Ein neuer Wert wirkt erst mit einem
neuen Deploy, und ein wiederhergestellter alter Deploy läuft mit dem alten
Schlüssel. Nach einem Rollback setzt Vercel Pushes außerdem nicht mehr
automatisch live, bis ein Deploy wieder per „Promote“ hochgestuft ist.

Daraus drei Regeln:

- **`/api/status` fragt den Anbieter** (`pruefeVersand`, Brevo
  `GET /v3/account` und `/v3/senders`, ohne eine Mail zu schicken):
  `versand.mailPruefung.schluessel` ist `gueltig`, `abgelehnt_<HTTP>` oder
  `nicht_erreichbar`, dazu `einzelmails` (Transactional freigeschaltet) und
  `absenderAktiv`. Nach jeder Änderung am Mailversand dort nachsehen.
- **`versendeMitGrund`** gibt den Ablehnungsgrund zurück, statt ihn nur zu
  protokollieren. Wo ein Mensch auf das Ergebnis wartet (Backoffice), wird
  er wörtlich angezeigt.
- **Bestellungen ohne Ticket-Mail sind im Backoffice sichtbar:** Marke
  „Mail fehlt“, Knopf „Nachsenden“ je Zeile und ein Banner „Alle
  nachsenden“ (`sendeTicketMailNach`, `sendeFehlendeTicketMails` in
  `aktionen/ticketmail.ts`). Bei verschickter Mail ein stiller Textknopf
  „Mail erneut“ für Gäste, die nichts gefunden haben. Der Weg, eine schon
  verschickte Mail noch einmal zu senden (`schickeTicketMail(…, true)`), ist
  **nicht exportiert**: Ein exportierter Weg in einer `"use server"`-Datei
  wäre aus jedem Browser aufrufbar und könnte einem Gast das Postfach
  zuschütten. Nur über die Aktionen mit Rollenprüfung.

### Anmeldelink über den eigenen Versand (seit 01.10.2026)

`sendeAnmeldelink` (Konto, „Meine Tickets“, auch fürs Team) lässt Supabase
den Link nur noch **ausstellen** (`auth.admin.generateLink`) und schickt ihn
selbst über Brevo (`sendeZugangslink`), im Lunar-Look und auf die
Zwischenseite `/anmelden`. Vorher verschickte Supabase die Mail mit der
Dashboard-Vorlage und über den eigenen Versand, der nur wenige Mails pro
Stunde schafft (ohne eigenes SMTP sogar nur an Team-Adressen). **Neue
Adressen** bekommen dabei ein Konto und den Typ `signup` statt
`magiclink`; `/auth/bestaetigen` nimmt beide an. Klemmt Brevo, fällt die
Aktion auf `signInWithOtp` zurück: lieber eine Mail im alten Look als keine.

### Cosmos in Mails und auf der Ticketkarte

Alle Mails teilen `huelle()` und `kopfBalken()`: Sternenstaub hinter der
Mail, rosa Planet mit Funkeln im Kopf, Sternschnuppe und Ringplanet
(`trenner.png`) über dem Fuß. Die Widgets liegen als **PNG** in
`public/mail` (`node scripts/mail_bilder.mjs` erzeugt sie aus
`public/cosmos`), weil Gmail und Outlook keine SVGs zeigen, und sind
**echte Bilder statt Hintergründe**, weil viele Mailprogramme
Hintergrundbilder verwerfen; nur der Sternenstaub ist Hintergrund, ohne
ihn bleibt die Nachtfarbe. Mails mit Tickets (Tickets, Erinnerung, VIP,
Gästeliste) zeigen die **Ticketkarte** der Seite als Tabelle
(`ticketKarte()`): violetter Kopf mit Mondmarke und rosa Etikett, Eckdaten
in zwei Spalten, Abrisskante, Knopf, rosa Schattenkante. Auf der echten
`TicketKarte` sitzt ein Funkeln auf der Abrisskante und ein Ringplanet
angeschnitten in der Ecke; **nichts liegt über Text oder dem QR-Code**,
die Kamera am Einlass soll nur den Code sehen. Prüfen ohne Versand: Mail
nach CommonJS übersetzen, `fetch` abfangen, HTML in einen 390 px breiten
iframe legen und mit Chrome ohne Fenster aufnehmen (Chrome rechnet sonst
unter etwa 500 px kein Handy-Layout).

### Newsletter verschicken (Migration 0039)

Backoffice-Reiter **„Newsletter“**: Kennzahlen (bestätigt, wartet,
abgemeldet), Mail schreiben (Betreff, Text, optional ein Event mit Poster
aus seinem `opengraph-image` und Knopf „Zu den Tickets“), **erst „Testmail an
mich“**, dann „An alle senden“. Eine **Ausgabe** (`newsletter_ausgaben`)
ist eine geschriebene Mail; je Empfänger hält `newsletter_zustellungen`
fest, dass sie rausging. `sendeAusgabe` schickt je Aufruf höchstens 50, die
Oberfläche ruft nach, bis nichts mehr offen ist. Bricht es ab (Brevo:
300 Mails am Tag im kostenlosen Tarif), steht die Ausgabe auf
„unterbrochen“ und geht mit „Fortsetzen“ weiter, ohne Doppelte. Die
Zustellungen hängen per Fremdschlüssel an der Adresse: „Entfernen“ in der
Adressliste löscht beides.

**Bestätigen geht mit einem Klick** (seit 01.10.): Die Seite
`/newsletter/bestaetigen/<token>` löst die Bestätigung beim Öffnen im
Browser aus. Vorher stand dort ein zweiter Knopf, gegen Mailprogramme, die
Links für ihre Vorschau abrufen; dafür schlossen Gäste die Seite nach dem
Mail-Klick und standen nie auf der Liste. Vorschau-Abrufer führen in aller
Regel kein JavaScript aus. **Abmelden bleibt ein Knopf**, dazu die
**Ein-Klick-Abmeldung** für Mailprogramme: `List-Unsubscribe` +
`List-Unsubscribe-Post` (RFC 8058) zeigen auf `/api/newsletter/abmelden?t=…`.
Dort meldet nur ein **POST** ab (so schicken es Gmail und Apple Mail); ein
GET leitet auf die Seite mit dem Knopf weiter, damit ein Vorschau-Abruf
niemanden abmeldet.

## Umgebungsvariablen

**Beide Namen für den öffentlichen Supabase-Schlüssel werden akzeptiert**
(`PUBLISHABLE_KEY` und der ältere `ANON_KEY`) — siehe
`src/lib/supabase/umgebung.ts`. Das ist kein Schlendrian, sondern die
Lehre aus einem echten Ausfall.

**`NEXT_PUBLIC_`-Werte werden beim Bauen eingesetzt, nicht beim
Ausführen.** Wer sie in Vercel nachträgt, muss neu ausliefern.

## Was noch nicht existiert — und wo das sichtbar wird

Zwei Dinge werden dem Gast auf der Bestätigungsseite **nicht** versprochen,
solange sie nicht eingerichtet sind, weil das sonst eine Lüge wäre:

- **Mailversand** (`RESEND_API_KEY`). Ohne ihn steht dort ausdrücklich,
  dass diese Seite gerade die einzige Stelle mit den Tickets ist.
- **Wallet-Pässe** (`APPLE_WALLET_TEAM_ID` / `GOOGLE_WALLET_ISSUER_ID`).
  Ohne sie verschwindet der Wallet-Hinweis.

Genauso der **Testkauf**: `schliesseTestkaufAb()` schließt eine Bestellung
ohne Zahlung ab (Zahlungsart `frei`) und **verweigert den Dienst**, sobald
`STRIPE_SECRET_KEY` oder `PAYPAL_CLIENT_SECRET` gesetzt sind. Der Weg
verschwindet also von selbst, wenn echtes Geld fließen kann — er muss
nicht zurückgebaut werden.

Dieses Muster bitte beibehalten: Wer eine Zusage macht, prüft vorher, ob
sie eingelöst werden kann.

## Stand

Fertig und geprüft:

- Design-Tokens, Logo-Varianten, i18n-Gerüst
- Startseite, Eventliste mit Filter, Eventdetail mit Ticketauswahl
- Checkout in vier Schritten mit **Stripe** (Testschlüssel), Bestätigung
  mit digitalen Tickets (QR serverseitig als SVG)
- Konto und „Meine Tickets" per Anmeldelink; Gastkäufe werden über die
  bestätigte E-Mail zugeordnet (Trigger in 0004)
- VIP-Anfrageformular mit Honigfalle statt Captcha
- Einlass-Scanner, offline-fähig
- Backoffice: Kennzahlen, Event-Editor mit Bild-Upload, Bestellungen,
  VIP-Anfragen
- About, Kontakt, FAQ, AGB, Datenschutz, Impressum, eigene 404- und
  Fehlerseite
- Sitemap, robots, Vorschaubilder für geteilte Links
- Abgelaufene Reservierungen werden alle fünf Minuten freigegeben (pg_cron)
- Rabattcodes: Kasse (Link und Eingabe), Backoffice mit Einlösungen
- Promoter: Zuordnung über Link oder Code, geheime Statistikseite, Backoffice
- Presale: Verkaufsstart je Event, Zugang über Codes und Einladungen, Abmelden
- Warteliste: Bestätigungslink, Angebote mit Frist, Kasse, Freigeben, Backoffice
- Gästeliste: Backoffice-Reiter, Tickets je Person, Mail/Link, Namensliste im Scanner (offline)
- Rollen (admin, kasse, einlass, bar, security, runner, toiletten), zweiter Faktor für admin und kasse, Anmelde-Mail
- Schichtplan: einteilen, Plan per Mail, „Mein Plan“, Ein- und Auschecken, Stunden
- Abendkasse: eigene Türphase, bar oder QR am Gasthandy, sofort einlassen, Kassenstand
- Garderobe: in der Kasse und auf der Ticketseite, Marken mit QR, Tresen mit Bügelnummer (offline), Rolle garderobe
- VIP-Tickets auf Namen: Ausstellen im Backoffice, ein Link für alle und einer je Gast, Namensliste mit Tisch
- Namen je Ticket (0046): Pflicht in der Kasse, ändern bis Beginn, Scanner mit Namen auch offline, Nachfrage für den Bestand
- Partnerlink je Event (0047): Käufername und Ticketanzahl ohne Anmeldung, im Backoffice erzeugen, erneuern, abschalten
- Einlass gehärtet (0048): direkt zur Datenbank mit Zeitgrenze, Offline ohne verlorene Scans, anderes Event abgewiesen, Nur prüfen, Lasttest 1000 Tickets

Roadmap (Stand 19.09.2026, mit dem Kunden abgestimmt; Stripe ist live.
Mail über Brevo **lief bis 01.10. nicht** — siehe „Mailversand“):

**A. Vor dem Teilen des Links**
1. ~~Stripe-Webhook im Live-Modus, Testkauf mit Erstattung~~: erledigt
   19.09., Ticket stand danach auf „Storniert“.
2. About-Text: Die Geschichte wird mit dem Kunden erarbeitet; bis dahin
   steht auf About noch der Warnkasten. AGB, Datenschutz, Kontakt und
   Impressum sind seit 19.09. ohne Platzhalter, überall
   `kontakt@lunar-events.de`. Die Fristen (Rückgabe bei Verschiebung 14
   Tage, VIP-Anfragen 6 Monate) sind Vorschläge, noch nicht anwaltlich
   geprüft.

**B. Sicherheit und Geld**
3. ~~Personal-Lücke~~: erledigt 19.09. (0031, siehe „Einlass“), die
   Garderobenmarken gleich mit.
4. ~~Automatische Erstattung bei Absage~~: erledigt 20.09. (0034). Absagen
   setzt nur den Status; ein eigener, bestätigter Knopf „Allen erstatten“
   (`erstatteEvent`) löst die Rückzahlungen aus. `storniere_fuer_absage`
   entwertet Tickets und Marken, schließt Freibestellungen, markiert
   Vorkasse/Bar zum manuellen Erstatten (Spalte `erstattung_faellig`, in der
   Bestellliste sichtbar) und gibt Stripe/PayPal zum API-Erstatten zurück.
   Bestätigt werden die Rückzahlungen wie jede Erstattung über die Webhooks
   (Status → `erstattet`); `erstattet_am` hält einen zweiten Aufruf ab. Jeder
   Gast bekommt eine Absage-Mail (`sendeAbsage`, `absage_mail_am`).
5. Zwei-Faktor-Pflicht auf „an“, sobald beide Admins TOTP haben.

**C. Verkauf und Kommunikation**
6. ~~Erinnerungsmail einen Tag vorher~~: erledigt 20.09. (0035). Der Takt
   (`lunar_takt`, alle 5 Min) stößt über `stosse_erinnerung_an` die Route
   `api/erinnerung/versand` an (pg_net, Schlüssel wie beim Warteliste-Versand),
   sobald ein veröffentlichtes Event in den nächsten 24 Stunden beginnt und
   bezahlte Bestellungen ohne Erinnerung hat. Je Bestellung eine Mail
   (`sendeErinnerung`: Ticketlink, Einlasszeit, Anfahrt mit Karten-Link,
   Dresscode, Wallet-Hinweis), einmalig über `bestellungen.erinnerung_am`.
   Gästeliste und VIP-Tickets bekommen noch keine — später ergänzbar.
7. ~~Newsletter mit Double-Opt-in~~: erledigt 20.09. (0037). Bestätigungs-
   und Abmeldelink, `bestaetige_newsletter`/`melde_newsletter_ab`,
   `sendeNewsletterBestaetigung`. Auf der Liste steht erst, wer klickt.
   **Verschicken** kam erst am 01.10. dazu (0039, Backoffice „Newsletter“),
   siehe „Mailversand“.
8. ~~Klarna ab 50 €~~: erledigt 20.09. Schalter `STRIPE_KLARNA=an` (erst nach
   dem Freischalten in Stripe setzen); dann wählt der Checkout die Zahlarten
   explizit, Klarna nur ab 50 € (`klarnaFuer`, `KLARNA_AB_CENT`). Ohne den
   Schalter wie bisher automatisch. Wichtig: automatische Wahl zeigt Klarna
   sonst bei jedem Betrag.
9. ~~Line-up-Feld je Event~~: erledigt 20.09. (0036, `events.lineup text[]`).
10. ~~Englisch vollständig~~: erledigt 20.09. — die **Kundenflächen** sind in
    en übersetzt (Checkout, Ticketseite, Konto, Anmeldung, VIP-Anfrage,
    Newsletter, Fehlerseiten, Überweisung). de/en-Schlüssel paritätisch
    (412/412). **Bewusst deutsch geblieben:** Rechts- und Inhaltsseiten
    (Impressum, AGB, Datenschutz, About, Kontakt — deutsche Rechtsdokumente)
    und alle internen Werkzeuge (Backoffice, Scanner, „Mein Plan", Kasse).
11. Cookie-Banner und Pixel: **Banner und GA4 erledigt 03.10.** (siehe
    „Tracking mit Einwilligung“). Meta-Pixel ist vorbereitet und wartet auf
    die Pixel-ID (`NEXT_PUBLIC_META_PIXEL_ID`); TikTok käme genauso dazu.

**D. Aufräumen**
12. `zahlung-testen` auf ein eigenes Test-Event umstellen (`einlass-testen`
    ist seit 19.09. umgestellt), alte Test-Kundenzeilen löschen.

**E. Nach dem ersten Event**
13. Rechtstexte anwaltlich prüfen; Datenschutz um Presale, Warteliste,
    Gästeliste, Schichtplan, Garderobe und VIP ergänzen. Namen je Ticket
    stehen seit 14.10. in AGB (5.) und Datenschutz (4., 15.); offen ist, ob
    ein falscher Name ausdrücklich ein Grund für verweigerten Einlass ist.
14. Neu bewerten: Tap to Pay/Kartenterminal, Getränkemarken, Galerie.

**Beim Kunden:** Eventfotos, Social-Kanäle, Vorkasse-Konto in Vercel,
Personal anlegen (auch `garderobe`), Brevo-Tarif, Supabase Pro vor dem
ersten großen Event, AV-Verträge (Supabase, Vercel, Stripe, Brevo), PayPal
und Wallet-Zugänge.

Alle Seiten rendern **dynamisch**, weil sie Restkontingente anzeigen.
Für Startseite und Eventliste wäre ein kurzes `revalidate` denkbar; das
Eventdetail sollte dynamisch bleiben, sonst zeigt es veraltete
Restmengen.
