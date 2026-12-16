"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import css from "./EisCountdown.module.css";

/**
 * Countdown bis zum Beginn eines Events in Eisblöcken (Black Ice, Wunsch
 * 16.12.2026). Das Briefing schließt Countdown-Uhren eigentlich aus; für
 * Black Ice hat Bobbo das ausdrücklich erlaubt. Er zählt nur bis zum echten
 * Beginn des Events, nie bis zu einem Verkaufsende: kein Kaufdruck.
 *
 * Der Server zeichnet den Stand beim Aufruf, der Browser übernimmt danach
 * im Sekundentakt (die Sekunden weichen beim Übernehmen ab, deshalb
 * `suppressHydrationWarning`). Nach dem Beginn verschwindet er.
 */
export function EisCountdown({ ziel, className }: { ziel: string; className?: string }) {
  const t = useTranslations("countdown");
  const zielMs = new Date(ziel).getTime();
  const [jetzt, setJetzt] = useState(() => Date.now());

  useEffect(() => {
    const takt = window.setInterval(() => setJetzt(Date.now()), 1000);
    return () => window.clearInterval(takt);
  }, []);

  const rest = Math.floor((zielMs - jetzt) / 1000);
  if (!(rest > 0)) return null;

  const tage = Math.floor(rest / 86400);
  const std = Math.floor((rest % 86400) / 3600);
  const min = Math.floor((rest % 3600) / 60);
  const sek = rest % 60;
  const felder = [
    ["tage", tage],
    ["std", std],
    ["min", min],
    ["sek", sek],
  ] as const;

  return (
    <div
      className={`${css.countdown} ${className ?? ""}`}
      role="timer"
      aria-label={t("aria", { tage, std, min })}
      suppressHydrationWarning
    >
      <span className={css.titel} aria-hidden="true">
        {t("titel")}
      </span>
      <div className={css.felder} aria-hidden="true">
        {felder.map(([name, wert]) => (
          <div key={name} className={css.feld}>
            <span className={css.zahl} suppressHydrationWarning>
              {String(wert).padStart(2, "0")}
            </span>
            <span className={css.einheit}>{t(name)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
