"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { SpaltenMedium } from "@/lib/spalte-medien";
import css from "./FlyerMedien.module.css";

/**
 * Fotos und Clips der Partys (Speicher events/spalte). Es läuft höchstens
 * ein Clip, der am meisten zu sehen ist, und er startet erst, wenn das
 * Scrollen kurz ruht: Das Anlaufen kostet ein langes Bild (gemessen
 * 17.12.2026). Bei „Bewegung reduzieren“ und im Datensparmodus keiner.
 *
 * Farbe (25.12.2026): Gibt es zum Clip eine Fassung `-farbe`, wird er beim
 * Antippen farbig, mit der Maus beim Darüberfahren. Immer nur einer, und
 * die farbige Datei lädt erst dann. Wer keine Bewegung will, bekommt das
 * farbige Standbild.
 */
export function FlyerMedien({
  medien,
  label,
  farbeLabel,
  farbeHinweis,
}: {
  medien: SpaltenMedium[];
  label: string;
  farbeLabel: string;
  farbeHinweis: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const gezeigt = medien.slice(0, 6);

  useEffect(() => {
    const felder = [...(ref.current?.children ?? [])]
      .map((li) => ({
        li: li as HTMLElement,
        grau: li.querySelector<HTMLVideoElement>("video[data-grau]"),
        farbe: li.querySelector<HTMLVideoElement>("video[data-farbe]"),
        knopf: li.querySelector("button"),
      }))
      .filter((f) => f.grau);
    if (felder.length === 0) return;
    type Feld = (typeof felder)[number];
    const sparen = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    const still = sparen || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ab = new AbortController();
    const { signal } = ab;
    const anteil = new Map<Element, number>();
    let bunt: Feld | null = null;
    let uhr = 0;

    const waehle = () => {
      const sichtbar = (f: Feld) => anteil.get(f.li) ?? 0;
      if (bunt && sichtbar(bunt) < 0.4) setzeFarbe(null);
      if (still) return;
      const [bester] = felder.filter((f) => sichtbar(f) >= 0.4).sort((a, b) => sichtbar(b) - sichtbar(a));
      const dran = bunt ?? bester;
      for (const f of felder) {
        // Ist die farbige Fassung schon zu sehen, braucht die graue nicht zu laufen
        if (f === dran && !(f === bunt && "bunt" in f.li.dataset)) f.grau!.play().catch(() => {});
        else if (!f.grau!.paused) f.grau!.pause();
      }
    };

    const setzeFarbe = (neu: Feld | null) => {
      if (neu === bunt) return;
      const alt = bunt;
      bunt = neu;
      if (alt) {
        if ("bunt" in alt.li.dataset && !still) alt.grau!.currentTime = alt.farbe!.currentTime;
        delete alt.li.dataset.bunt;
        alt.farbe!.pause();
        alt.knopf?.setAttribute("aria-pressed", "false");
      }
      if (!neu) return;
      const { farbe } = neu;
      neu.knopf?.setAttribute("aria-pressed", "true");
      if (still) {
        farbe!.poster = farbe!.dataset.poster ?? "";
        neu.li.dataset.bunt = "";
        return;
      }
      // An derselben Stelle einsteigen, an der die graue Fassung gerade ist
      const gleich = () => (farbe!.currentTime = neu.grau!.currentTime);
      if (farbe!.readyState >= 1) gleich();
      else farbe!.addEventListener("loadedmetadata", gleich, { once: true, signal });
      farbe!.play().catch(() => {});
    };

    const spaeter = () => {
      window.clearTimeout(uhr);
      uhr = window.setTimeout(waehle, 280);
    };
    const sicht = new IntersectionObserver(
      (es) => {
        for (const e of es) anteil.set(e.target, e.isIntersecting ? e.intersectionRatio : 0);
        spaeter();
      },
      { threshold: [0, 0.4, 0.8] },
    );

    for (const f of felder) {
      sicht.observe(f.li);
      f.grau!.addEventListener("playing", () => (f.li.dataset.laeuft = ""), { signal });
      if (!f.farbe || !f.knopf) continue;
      f.farbe.addEventListener(
        "timeupdate",
        () => {
          if (bunt !== f || f.farbe!.paused || f.farbe!.seeking || "bunt" in f.li.dataset) return;
          f.li.dataset.bunt = "";
          f.grau!.pause();
        },
        { signal },
      );
      const umschalten = (an: boolean) => {
        setzeFarbe(an ? f : null);
        waehle();
      };
      f.knopf.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && umschalten(true), { signal });
      f.knopf.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && bunt === f && umschalten(false), {
        signal,
      });
      f.knopf.addEventListener(
        "click",
        (e) => {
          // Mit der Maus gilt das Darüberfahren, ein Klick soll es nicht wieder ausschalten
          if ((e as PointerEvent).pointerType !== "mouse") umschalten(bunt !== f);
        },
        { signal },
      );
    }
    window.addEventListener("scroll", spaeter, { passive: true, signal });
    return () => {
      ab.abort();
      window.clearTimeout(uhr);
      sicht.disconnect();
      for (const f of felder) {
        f.grau!.pause();
        f.farbe?.pause();
      }
    };
  }, []);

  return (
    <>
      <ul ref={ref} className={css.raster} aria-label={label}>
        {gezeigt.map((m, i) => (
          <li key={m.src}>
            {m.art === "bild" || m.poster ? (
              <Image src={m.art === "bild" ? m.src : m.poster!} alt="" fill sizes="(max-width: 959px) 50vw, 33vw" />
            ) : null}
            {m.art === "video" ? <video data-grau="" src={m.src} muted loop playsInline preload="none" /> : null}
            {m.farbe ? (
              <>
                <video
                  data-farbe=""
                  data-poster={m.farbe.poster}
                  src={m.farbe.src}
                  muted
                  loop
                  playsInline
                  preload="none"
                />
                <button type="button" aria-pressed="false" aria-label={`${farbeLabel} ${i + 1}`} />
              </>
            ) : null}
          </li>
        ))}
      </ul>
      {gezeigt.some((m) => m.farbe) ? <p className={css.hinweis}>{farbeHinweis}</p> : null}
    </>
  );
}
