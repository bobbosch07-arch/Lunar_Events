"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { istBlackIce } from "@/lib/look";
import css from "./Lamellen.module.css";

/** Startseite, Terminliste und Eventseiten. In der Kasse stört es. */
const FLYER = /^(?:\/en)?(?:\/events(?:\/[^/]+)?)?\/?$/;
const ANZAHL = 7;
const ZU_MS = 360;

/**
 * Wartet, bis keine Lamellen mehr liegen. Der Eiswürfel braucht beim Anlaufen
 * einen Moment den ganzen Rechner; täte er das dahinter, blieben sie zu.
 */
export function lamellenOffen(): Promise<void> {
  if (!("wechsel" in document.documentElement.dataset)) return Promise.resolve();
  return new Promise((los) => window.addEventListener("lamellen-offen", () => los(), { once: true }));
}

/**
 * Schwarze Lamellen zwischen Start- und Eventseite. Sie warten auf nichts:
 * Der Link arbeitet wie immer, die Lamellen liegen nur darüber und lassen
 * Klicks durch. Sie öffnen, sobald die neue Seite da ist, spätestens nach
 * zwei Sekunden.
 */
export function Lamellen() {
  const pfad = usePathname() ?? "/";
  const [stand, setStand] = useState<"weg" | "zu" | "auf">("weg");
  const von = useRef<{ pfad: string; seit: number } | null>(null);

  useEffect(() => {
    if (!istBlackIce) return;
    const klick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      // Der Ticket-Knopf öffnet das Kaufblatt, da wechselt keine Seite
      if (!a || a.target || a.hasAttribute("download") || a.closest("[data-kaufen]")) return;
      const ziel = new URL(a.href, location.href);
      if (ziel.origin !== location.origin || ziel.pathname === location.pathname) return;
      if (!FLYER.test(location.pathname) || !FLYER.test(ziel.pathname)) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      von.current = { pfad: location.pathname, seit: performance.now() };
      document.documentElement.dataset.wechsel = "";
      setStand("zu");
    };
    // Aus dem Zwischenspeicher zurück: nie mit geschlossenen Lamellen
    const zurueck = () => setStand("weg");
    document.addEventListener("click", klick, { capture: true });
    window.addEventListener("pageshow", zurueck);
    return () => {
      document.removeEventListener("click", klick, { capture: true });
      window.removeEventListener("pageshow", zurueck);
    };
  }, []);

  useEffect(() => {
    if (stand === "weg") {
      delete document.documentElement.dataset.wechsel;
      window.dispatchEvent(new Event("lamellen-offen"));
      return;
    }
    if (stand === "auf") {
      const uhr = window.setTimeout(() => setStand("weg"), 460);
      return () => window.clearTimeout(uhr);
    }
    const da = von.current?.pfad !== pfad;
    const vergangen = performance.now() - (von.current?.seit ?? 0);
    const uhr = window.setTimeout(() => setStand("auf"), Math.max(0, (da ? ZU_MS + 60 : 2000) - vergangen));
    return () => window.clearTimeout(uhr);
  }, [stand, pfad]);

  if (stand === "weg") return null;
  return (
    <div className={css.lamellen} data-stand={stand} aria-hidden="true">
      {Array.from({ length: ANZAHL }, (_, i) => (
        <i key={i} style={{ animationDelay: `${i * 22}ms` }} />
      ))}
    </div>
  );
}
