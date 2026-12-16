"use client";

import { useEffect, useRef, useState } from "react";
import { Knopf } from "./Knopf";
import css from "./Gletscherspalte.module.css";

/**
 * Black Ice, Scroll-Effekt (Wunsch 16.12.2026, trotz Briefing erlaubt):
 * Beim Runterscrollen reißt das Eis, die Wände gehen auseinander, man fällt
 * in die Gletscherspalte, Nebel steigt, und auf den Wänden tauchen
 * nacheinander Datum, Line-up, Dresscode und Tickets auf.
 *
 * Bewegt werden nur `transform` und `opacity`, gerechnet einmal je Bild und
 * nur, solange die Spalte zu sehen ist. Drei Fassungen:
 * - `voll`: alles.
 * - `einfach`: ruckelt es beim Scrollen, fallen Nebel und die fallenden
 *   Wände weg; Riss, Öffnen und Karten bleiben (das Layout bleibt gleich).
 * - `statisch`: „Bewegung reduzieren“ (auch ohne JavaScript, per CSS),
 *   Datensparmodus oder sehr wenig Speicher. Ein ruhiger Abschnitt mit den
 *   vier Karten, ohne langes Scrollen.
 */
export type SpaltenKarte = {
  art: "datum" | "lineup" | "dresscode" | "tickets";
  label: string;
  zeilen: string[];
  knopf?: { href: string; text: string };
};

type Modus = "voll" | "einfach" | "statisch";

const zwischen = (x: number) => Math.min(1, Math.max(0, x));
const weich = (x: number) => x * x * (3 - 2 * x);

/** Ab hier kommen die Karten, davor reißt das Eis und geht auf. */
const KARTEN_AB = 0.2;

/**
 * Die Bruchkante, an der beide Wände geschlossen lückenlos aneinanderliegen
 * und der Riss entlangläuft: x in Prozent der Bühnenbreite, y in Prozent
 * der Wandhöhe (die Wände ragen oben und unten 6 % über die Bühne).
 */
const KANTE: Array<[number, number]> = [
  [51, 0], [47, 7], [54, 15], [46, 24], [55, 34], [47, 45],
  [53, 55], [45, 66], [52, 76], [47, 86], [54, 94], [50, 100],
];
const WAND = 58;
const pkt = (x: number) => `${((x / WAND) * 100).toFixed(2)}%`;
const FORM_LINKS = `polygon(0 0, ${KANTE.map(([x, y]) => `${pkt(x)} ${y}%`).join(", ")}, 0 100%)`;
const FORM_RECHTS = `polygon(100% 0, 100% 100%, ${[...KANTE]
  .reverse()
  .map(([x, y]) => `${pkt(x - (100 - WAND))} ${y}%`)
  .join(", ")})`;
/** Dieselbe Kante im Raum der jeweiligen Wand, für das Licht am Bruch */
const KANTE_LINKS = KANTE.map(([x, y]) => `${((x / WAND) * 100).toFixed(2)},${y}`).join(" ");
const KANTE_RECHTS = KANTE.map(([x, y]) => `${(((x - (100 - WAND)) / WAND) * 100).toFixed(2)},${y}`).join(" ");
const RISS = KANTE.map(([x, y], i) => `${i ? "L" : "M"}${x} ${(-6 + y * 1.12).toFixed(1)}`).join(" ");

export function Gletscherspalte({
  label,
  titel,
  hinweis,
  karten,
}: {
  label: string;
  titel: string;
  hinweis: string;
  karten: SpaltenKarte[];
}) {
  const spalteRef = useRef<HTMLElement>(null);
  const [modus, setModus] = useState<Modus>("voll");

  useEffect(() => {
    const spalte = spalteRef.current;
    if (!spalte) return;

    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const schwach = Boolean(nav.connection?.saveData) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
    if (ruhig || schwach) {
      // Einmaliger Wechsel beim Laden: Die Spalte liegt unter dem Hero,
      // zu sehen ist sie da noch nicht.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModus("statisch");
      return;
    }

    const teil = (name: string) => spalte.querySelector<HTMLElement>(`[data-teil="${name}"]`);
    const titelEl = teil("titel");
    const rissEl = teil("riss");
    const links = teil("links");
    const rechts = teil("rechts");
    const texturen = [...spalte.querySelectorAll<HTMLElement>("[data-teil=textur]")];
    const nebel = [...spalte.querySelectorAll<HTMLElement>("[data-teil=nebel]")];
    const licht = teil("licht");
    const kanten = [...spalte.querySelectorAll<SVGElement>("[data-teil=kante]")];
    const kartenEls = [...spalte.querySelectorAll<HTMLElement>("[data-teil=karte]")];

    let einfach = false;
    let letztes = -1;
    let breite = window.innerWidth;
    let hoehe = window.innerHeight;
    let bild = 0;
    let zuletzt = 0;
    let langsam = 0;
    let gemessen = 0;

    const zeichne = (p: number) => {
      const riss = zwischen(p / 0.06);
      const auf = weich(zwischen((p - 0.06) / 0.15));

      if (titelEl) {
        titelEl.style.opacity = String(1 - zwischen(p / 0.06));
        titelEl.style.transform = `translate3d(0, ${-p * 0.6 * hoehe}px, 0)`;
      }
      if (rissEl) {
        // Der Riss läuft von oben nach unten durch
        rissEl.style.clipPath = `inset(0 0 ${((1 - riss) * 100).toFixed(2)}% 0)`;
        rissEl.style.opacity = String(1 - zwischen((p - 0.06) / 0.03));
      }

      // Wie weit die Wände zurückgehen, in Anteilen ihrer eigenen Breite.
      // Auf dem Handy weiter, dort stehen die Karten in der Mitte.
      const offen = breite < 760 ? 0.62 : 0.44;
      const naeher = 1 + p * 0.08;
      for (const k of kanten) k.style.opacity = auf.toFixed(3);
      if (links) links.style.transform = `translate3d(${-auf * offen * 100}%, 0, 0) scale(${naeher})`;
      if (rechts) rechts.style.transform = `translate3d(${auf * offen * 100}%, 0, 0) scale(${naeher})`;

      if (!einfach) {
        // Fallen: die Wandtextur zieht nach oben weg
        for (const t of texturen) t.style.transform = `translate3d(0, ${-p * 40}%, 0)`;
        nebel.forEach((n, i) => {
          const steigt = (1 - p) * (30 + i * 15) - p * 25;
          n.style.transform = `translate3d(0, ${steigt}%, 0)`;
          n.style.opacity = String(0.2 + 0.7 * auf);
        });
      }
      if (licht) licht.style.opacity = String(zwischen((p - 0.45) / 0.5));

      // Karten ziehen an den Wänden vorbei: von unten in die Mitte, kurz
      // stehen, nach oben weg. Die letzte (Tickets) bleibt stehen.
      const anzahl = kartenEls.length;
      const laenge = (1 - KARTEN_AB) / Math.max(1, anzahl);
      kartenEls.forEach((k, i) => {
        const t = (p - KARTEN_AB - i * laenge) / laenge;
        const letzte = i === anzahl - 1;
        let y: number;
        let o: number;
        if (t < 0.35) {
          const e = weich(zwischen(t / 0.35));
          y = 1 - e;
          o = zwischen(t / 0.25);
        } else if (t < 0.7 || letzte) {
          y = 0;
          o = 1;
        } else {
          const e = weich(zwischen((t - 0.7) / 0.3));
          y = -e;
          o = 1 - zwischen((t - 0.78) / 0.22);
        }
        k.style.setProperty("--y", `${(y * 0.55 * hoehe).toFixed(1)}px`);
        k.style.setProperty("--s", (0.9 + 0.1 * (1 - Math.abs(y))).toFixed(3));
        k.style.opacity = o.toFixed(3);
        k.style.visibility = o < 0.01 ? "hidden" : "visible";
      });
    };

    const schritt = (jetzt: number) => {
      bild = requestAnimationFrame(schritt);
      const r = spalte.getBoundingClientRect();
      const weg = r.height - hoehe;
      const p = weg > 0 ? zwischen(-r.top / weg) : 0;
      if (Math.abs(p - letztes) < 0.0002) {
        zuletzt = jetzt;
        return;
      }

      // Ruckelt es beim Scrollen? Dann die teuren Teile weglassen.
      if (!einfach && zuletzt && document.visibilityState === "visible") {
        const dt = jetzt - zuletzt;
        gemessen++;
        if (dt > 45) langsam++;
        if (gemessen >= 40) {
          if (langsam > gemessen * 0.4) {
            einfach = true;
            setModus("einfach");
          }
          gemessen = 0;
          langsam = 0;
        }
      }
      zuletzt = jetzt;
      letztes = p;
      zeichne(p);
    };

    const groesse = () => {
      breite = window.innerWidth;
      hoehe = window.innerHeight;
      letztes = -1;
    };
    window.addEventListener("resize", groesse);

    // Nur rechnen, solange die Spalte (fast) zu sehen ist
    const beobachter = new IntersectionObserver(
      ([eintrag]) => {
        cancelAnimationFrame(bild);
        if (eintrag.isIntersecting) {
          zuletzt = 0;
          bild = requestAnimationFrame(schritt);
        }
      },
      { rootMargin: "200px 0px" },
    );
    beobachter.observe(spalte);
    zeichne(0);

    return () => {
      beobachter.disconnect();
      cancelAnimationFrame(bild);
      window.removeEventListener("resize", groesse);
    };
  }, []);

  return (
    <section ref={spalteRef} className={css.spalte} data-modus={modus} aria-label={label}>
      <div className={css.buehne}>
        <div className={css.hintergrund} aria-hidden="true">
          <div className={css.tiefe} />
          <div className={css.licht} data-teil="licht" />
          <div className={`${css.nebel} ${css.nebelHinten}`} data-teil="nebel" />
          <div className={`${css.wand} ${css.links}`} data-teil="links" style={{ clipPath: FORM_LINKS }}>
            <div className={css.textur} data-teil="textur" />
            <svg className={css.kante} data-teil="kante" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={KANTE_LINKS} />
            </svg>
          </div>
          <div className={`${css.wand} ${css.rechts}`} data-teil="rechts" style={{ clipPath: FORM_RECHTS }}>
            <div className={css.textur} data-teil="textur" />
            <svg className={css.kante} data-teil="kante" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polyline points={KANTE_RECHTS} />
            </svg>
          </div>
          <svg className={css.riss} data-teil="riss" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d={RISS} />
          </svg>
          <div className={`${css.nebel} ${css.nebelVorn}`} data-teil="nebel" />
        </div>

        <div className={css.kopf} data-teil="titel">
          <h2 className={css.titel}>{titel}</h2>
          <p className={css.hinweis}>
            {hinweis}
            <span aria-hidden="true"> ↓</span>
          </p>
        </div>

        <div className={css.karten}>
          {karten.map((k, i) => (
            <div
              key={k.art}
              className={css.karte}
              data-teil="karte"
              data-art={k.art}
              data-seite={i % 2 === 0 ? "links" : "rechts"}
            >
              <span className={css.label}>{k.label}</span>
              {k.zeilen.map((z, j) => (
                <p key={j} className={j === 0 || k.art === "lineup" ? css.wert : css.zusatz}>
                  {z}
                </p>
              ))}
              {k.knopf ? (
                <div className={css.knopf}>
                  <Knopf href={k.knopf.href} groesse="gross" data-messen="spalte_tickets" data-eisbruch>
                    {k.knopf.text}
                  </Knopf>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
