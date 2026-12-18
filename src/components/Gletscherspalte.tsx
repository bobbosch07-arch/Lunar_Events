"use client";

import Image from "next/image";
import { useEffect, useRef, type ReactNode } from "react";
import { Knopf } from "./Knopf";
import type { SpaltenMedium } from "@/lib/spalte-medien";
import css from "./Gletscherspalte.module.css";

/**
 * Black Ice, „INTO THE ICE.“ auf der Startseite. Am 16.12.2026 als
 * Scroll-Effekt mit zerspringender Eisdecke gebaut, am 17.12. auf Wunsch
 * Bobbo vereinfacht, weil es auf dem Handy stark ruckelte: Jetzt blenden
 * Eisblöcke beim Scrollen ein, einmal je Block, von unten. Nichts splittert.
 *
 * In den Blöcken: Plakat des Events, Datum, die DJs (ohne Namen mit „?“),
 * Fotos und Clips der Partys (bei mehr Medien als Rahmen wechseln sie im
 * Rahmen), Dresscode, am Ende Tickets.
 *
 * Bewegt werden nur `opacity` und `transform`, und nur beim Einblenden.
 * Es läuft höchstens ein Clip. Bei „Bewegung reduzieren“ steht alles still
 * da, im Datensparmodus laufen keine Clips.
 */
export type SpaltenKarte = {
  art: "datum" | "dresscode" | "tickets";
  label: string;
  zeilen: string[];
  knopf?: { href: string; text: string };
};

export type SpaltenDj = {
  /** Ohne Namen steht ein „?“ im Eis */
  name: string | null;
  label: string;
  unten?: string;
  medium?: SpaltenMedium;
};

type Stueck =
  | { art: "karte"; karte: SpaltenKarte }
  | { art: "poster" }
  | { art: "dj"; dj: SpaltenDj }
  | { art: "medien"; liste: SpaltenMedium[] };

/** Höchstens so viele Rahmen mit Fotos und Clips; mehr Medien wechseln darin */
const MAX_RAHMEN = 6;
const WECHSEL_MS = 4200;

/** Reihenfolge: Plakat, Datum, dann DJs und Medien im Wechsel, Dresscode dazwischen, Tickets zuletzt */
function baueFolge(karten: SpaltenKarte[], djs: SpaltenDj[], medien: SpaltenMedium[], mitPoster: boolean): Stueck[] {
  const rahmen = Math.min(medien.length, MAX_RAHMEN);
  const gruppen = Array.from({ length: rahmen }, (_, i) => medien.filter((_, j) => j % rahmen === i));
  const eis: Stueck[] = mitPoster ? [{ art: "poster" }] : [];
  let m = 0;
  djs.forEach((dj, i) => {
    eis.push({ art: "dj", dj });
    const nimm = Math.ceil((gruppen.length - m) / (djs.length - i));
    for (let k = 0; k < nimm && m < gruppen.length; k++) eis.push({ art: "medien", liste: gruppen[m++] });
  });
  while (m < gruppen.length) eis.push({ art: "medien", liste: gruppen[m++] });
  const infos = karten.filter((k) => k.art !== "tickets");
  const tickets = karten.find((k) => k.art === "tickets");

  const folge: Stueck[] = [];
  const [erstes, ...rest] = eis;
  if (erstes) folge.push(erstes);
  if (infos[0]) folge.push({ art: "karte", karte: infos[0] });
  const weitere = infos.slice(1);
  const nach = weitere.map((_, w) => Math.round(((w + 1) * rest.length) / (weitere.length + 1)) - 1);
  rest.forEach((s, i) => {
    folge.push(s);
    weitere.forEach((k, w) => {
      if (nach[w] === i) folge.push({ art: "karte", karte: k });
    });
  });
  weitere.forEach((k, w) => {
    if (nach[w] < 0 || nach[w] >= rest.length) folge.push({ art: "karte", karte: k });
  });
  if (tickets) folge.push({ art: "karte", karte: tickets });
  return folge;
}

const GROESSEN = "(max-width: 599px) 50vw, (max-width: 899px) 33vw, 280px";

/** Ein Foto oder ein Clip. Beim Clip steht das Standbild als normales Bild
 *  da; das Video kommt erst mit seinem ersten Bild dazu (siehe CSS). */
function Ebene({ m, aktiv }: { m: SpaltenMedium; aktiv: boolean }) {
  return m.art === "video" ? (
    <span className={css.ebene} data-ebene="" data-aktiv={aktiv || undefined}>
      {m.poster ? <Image className={css.standbild} src={m.poster} alt="" fill sizes={GROESSEN} /> : null}
      <video className={css.clip} src={m.src} muted loop playsInline preload="none" />
    </span>
  ) : (
    <Image
      className={css.ebene}
      data-ebene=""
      data-aktiv={aktiv || undefined}
      src={m.src}
      alt=""
      fill
      sizes={GROESSEN}
    />
  );
}

export function Gletscherspalte({
  label,
  titel,
  karten,
  djs = [],
  medien = [],
  poster,
  vorlesen,
}: {
  label: string;
  titel: string;
  karten: SpaltenKarte[];
  djs?: SpaltenDj[];
  medien?: SpaltenMedium[];
  /** Plakat oder Bild des Events, eingefroren im Eis */
  poster?: ReactNode;
  /** Für Screenreader, was die Bilder zeigen (z. B. das Line-up) */
  vorlesen?: string;
}) {
  const spalteRef = useRef<HTMLElement>(null);
  const folge = baueFolge(karten, djs, medien, Boolean(poster));

  useEffect(() => {
    const spalte = spalteRef.current;
    if (!spalte) return;
    const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sparen = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const bloecke = [...spalte.querySelectorAll<HTMLElement>("[data-block]")];
    const uhren: number[] = [];

    // Fotos und Clips. Es läuft immer nur ein Clip, der am meisten zu sehen
    // ist, erst, wenn sein Block fertig eingeblendet ist, und er startet nur,
    // wenn das Scrollen kurz ruht: Das Anlaufen eines Clips kostet ein
    // langes Bild, mitten im Scrollen ruckelte es (gemessen 17.12.2026).
    let scrollt = false;
    let ruheUhr = 0;
    type Rahmen = { el: HTMLElement; ebenen: HTMLElement[]; aktiv: number; anteil: number; frei: boolean };
    const rahmen: Rahmen[] = bloecke
      .map((el) => ({ el, ebenen: [...el.querySelectorAll<HTMLElement>("[data-ebene]")], aktiv: 0, anteil: 0, frei: ruhig }))
      .filter((r) => r.ebenen.length > 0);
    const clip = (e: HTMLElement) => e.querySelector("video");
    const waehle = () => {
      let bester: Rahmen | null = null;
      if (!ruhig && !sparen) {
        for (const r of rahmen) {
          const geht = clip(r.ebenen[r.aktiv]) && r.frei && r.anteil >= 0.3;
          if (geht && (!bester || r.anteil > bester.anteil)) bester = r;
        }
      }
      for (const r of rahmen) {
        r.ebenen.forEach((e, i) => {
          const v = clip(e);
          if (!v) return;
          if (r === bester && i === r.aktiv) {
            if (!v.paused || scrollt) return;
            v.muted = true;
            v.play().catch(() => {});
          } else if (!v.paused) {
            v.pause();
          }
        });
      }
    };
    // Gezeigt wird ein Clip erst mit dem ersten echten Bild
    const zeigeClip = (ev: Event) => {
      (ev.target as HTMLElement).dataset.laeuft = "";
    };
    for (const r of rahmen) for (const e of r.ebenen) clip(e)?.addEventListener("playing", zeigeClip);
    const sicht = new IntersectionObserver(
      (eintraege) => {
        for (const e of eintraege) {
          const r = rahmen.find((x) => x.el === e.target);
          if (r) r.anteil = e.isIntersecting ? e.intersectionRatio : 0;
        }
        waehle();
      },
      { threshold: [0, 0.3, 0.6, 0.9] },
    );
    for (const r of rahmen) sicht.observe(r.el);
    const beimScrollen = () => {
      scrollt = true;
      window.clearTimeout(ruheUhr);
      ruheUhr = window.setTimeout(() => {
        scrollt = false;
        waehle();
      }, 280);
    };
    if (rahmen.length > 0) window.addEventListener("scroll", beimScrollen, { passive: true });

    // Einblenden, einmal je Block. Was gleichzeitig auftaucht, kommt leicht
    // nacheinander, von oben links nach unten rechts.
    let einblenden: IntersectionObserver | null = null;
    if (!ruhig && "IntersectionObserver" in window) {
      spalte.dataset.bereit = "";
      einblenden = new IntersectionObserver(
        (eintraege) => {
          const neu = eintraege
            .filter((e) => e.isIntersecting)
            .map((e) => ({ el: e.target as HTMLElement, r: e.boundingClientRect }))
            .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
          neu.forEach(({ el }, i) => {
            const verzug = Math.min(i, 4) * 90;
            el.style.transitionDelay = `${verzug}ms`;
            el.dataset.sichtbar = "";
            einblenden?.unobserve(el);
            const r = rahmen.find((x) => x.el === el);
            if (r) {
              uhren.push(
                window.setTimeout(() => {
                  r.frei = true;
                  waehle();
                }, verzug + 1000),
              );
            }
          });
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      for (const b of bloecke) einblenden.observe(b);
    } else {
      for (const r of rahmen) r.frei = true;
    }

    // Mehrere Medien in einem Rahmen wechseln, solange er zu sehen ist.
    const wechsel = ruhig
      ? 0
      : window.setInterval(() => {
          if (document.hidden) return;
          let geaendert = false;
          for (const r of rahmen) {
            if (r.anteil === 0 || r.ebenen.length < 2) continue;
            delete r.ebenen[r.aktiv].dataset.aktiv;
            r.aktiv = (r.aktiv + 1) % r.ebenen.length;
            r.ebenen[r.aktiv].dataset.aktiv = "";
            geaendert = true;
          }
          if (geaendert) waehle();
        }, WECHSEL_MS);

    return () => {
      einblenden?.disconnect();
      sicht.disconnect();
      window.clearInterval(wechsel);
      for (const u of uhren) window.clearTimeout(u);
      window.clearTimeout(ruheUhr);
      window.removeEventListener("scroll", beimScrollen);
      for (const r of rahmen) {
        for (const e of r.ebenen) {
          const v = clip(e);
          v?.removeEventListener("playing", zeigeClip);
          v?.pause();
        }
      }
    };
  }, []);

  return (
    <section ref={spalteRef} className={css.spalte} aria-label={label}>
      <div className={css.kopf}>
        <h2 className={css.titel} data-block="">
          {titel}
        </h2>
        {vorlesen ? <p className="nur-sr">{vorlesen}</p> : null}
      </div>

      <div className={css.raster}>
        {folge.map((st, j) => {
          if (st.art === "karte") {
            const k = st.karte;
            return (
              <div key={`karte-${k.art}`} className={`${css.block} ${css.karte}`} data-block="" data-art={k.art}>
                <span className={css.label}>{k.label}</span>
                {k.zeilen.map((zeile, i) => (
                  <p key={i} className={i === 0 ? css.wert : css.zusatz}>
                    {zeile}
                  </p>
                ))}
                {k.knopf ? (
                  <div className={css.knopf}>
                    <Knopf href={k.knopf.href} groesse="gross" ticket data-messen="spalte_tickets" data-eisbruch>
                      {k.knopf.text}
                    </Knopf>
                  </div>
                ) : null}
              </div>
            );
          }

          return (
            <div key={`eis-${j}`} className={css.block} data-block="" data-art={st.art} aria-hidden="true">
              <div className={css.rahmen}>
                {st.art === "poster" ? <div className={css.inhalt}>{poster}</div> : null}
                {st.art === "medien" ? st.liste.map((m, i) => <Ebene key={m.src} m={m} aktiv={i === 0} />) : null}
                {st.art === "dj" ? (
                  <>
                    {st.dj.medium ? <Ebene m={st.dj.medium} aktiv /> : null}
                    <div className={css.dj} data-mit-bild={st.dj.medium ? "" : undefined}>
                      <span className={css.djLabel}>{st.dj.label}</span>
                      {st.dj.name ? (
                        <span className={css.djName}>{st.dj.name}</span>
                      ) : (
                        <span className={css.djFrage}>?</span>
                      )}
                      {st.dj.unten ? <span className={css.djLabel}>{st.dj.unten}</span> : null}
                    </div>
                  </>
                ) : null}
                <span className={css.frost} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
