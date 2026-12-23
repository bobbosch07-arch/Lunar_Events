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
 */
export function FlyerMedien({ medien, label }: { medien: SpaltenMedium[]; label: string }) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const clips = [...(ref.current?.querySelectorAll("video") ?? [])];
    const sparen = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (clips.length === 0 || sparen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anteil = new Map<HTMLVideoElement, number>();
    let uhr = 0;
    const waehle = () => {
      const [bester] = clips.filter((c) => (anteil.get(c) ?? 0) >= 0.4).sort((a, b) => anteil.get(b)! - anteil.get(a)!);
      for (const c of clips) {
        if (c === bester) c.play().catch(() => {});
        else if (!c.paused) c.pause();
      }
    };
    const spaeter = () => {
      window.clearTimeout(uhr);
      uhr = window.setTimeout(waehle, 280);
    };
    const laeuft = (e: Event) => ((e.target as HTMLElement).dataset.laeuft = "");
    const sicht = new IntersectionObserver(
      (es) => {
        for (const e of es) anteil.set(e.target.querySelector("video")!, e.isIntersecting ? e.intersectionRatio : 0);
        spaeter();
      },
      { threshold: [0, 0.4, 0.8] },
    );
    for (const c of clips) {
      c.addEventListener("playing", laeuft);
      sicht.observe(c.parentElement!);
    }
    window.addEventListener("scroll", spaeter, { passive: true });
    return () => {
      window.clearTimeout(uhr);
      sicht.disconnect();
      window.removeEventListener("scroll", spaeter);
      for (const c of clips) {
        c.removeEventListener("playing", laeuft);
        c.pause();
      }
    };
  }, []);

  return (
    <ul ref={ref} className={css.raster} aria-label={label}>
      {medien.slice(0, 6).map((m) => (
        <li key={m.src}>
          {m.art === "bild" || m.poster ? (
            <Image src={m.art === "bild" ? m.src : m.poster!} alt="" fill sizes="(max-width: 959px) 50vw, 33vw" />
          ) : null}
          {m.art === "video" ? <video src={m.src} muted loop playsInline preload="none" /> : null}
        </li>
      ))}
    </ul>
  );
}
