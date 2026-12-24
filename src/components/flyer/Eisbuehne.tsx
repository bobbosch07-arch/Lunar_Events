"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { checkoutZiel, MAX_JE_PHASE } from "@/lib/checkout-ziel";
import { preisText } from "@/lib/format";
import { zaehle } from "../Zaehler";
import { Knopf } from "../Knopf";
import type { Eis } from "./eis/wuerfel";
import { lamellenOffen } from "./Lamellen";
import { Monogramm } from "./Monogramm";
import { eisBuchstabe } from "./schrift";
import {
  glyphe,
  ladeStoffe,
  maleZeile,
  wuerfelAufTicket,
  zeichneTicket,
  type TicketInhalt,
  type TicketStoffe,
} from "./ticketBild";
import css from "./Kaufblatt.module.css";

export type Angebot = {
  eventId: string;
  eventSlug: string;
  eventTitel: string;
  phaseId: string;
  phaseName: string;
  /** Preis samt Gebühr */
  preisCent: number;
  gebuehrText: string | null;
  rest: number | null;
};

const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Alles, was der Flyer erst im Browser kann: der Eiswürfel im Titel und das
 * Kaufblatt. Der Titel steht ohne sie schon fertig da; fällt WebGL aus,
 * bleibt er einfach ganz.
 *
 * Das Kaufblatt fängt Klicks auf `[data-kaufen]` ab. Die Knöpfe bleiben
 * echte Links auf die Ticketauswahl, und nur, wenn gerade frei verkauft
 * wird, gibt es ein `angebot` und damit ein Blatt.
 *
 * Es lebt immer nur ein Würfel: Er wandert zwischen Titel und Kaufblatt.
 */
export function Eisbuehne({
  zeilen,
  zeilenTicket,
  ticket,
  angebot,
}: {
  /** null = Titel lässt sich nicht setzen, dann ohne Würfel */
  zeilen: string[] | null;
  zeilenTicket: string[];
  ticket: TicketInhalt;
  angebot: Angebot | null;
}) {
  const t = useTranslations("flyer");
  const locale = useLocale();
  const router = useRouter();
  const [menge, setMenge] = useState(1);
  const [geht, setGeht] = useState(false);

  const dialog = useRef<HTMLDialogElement>(null);
  const blatt = useRef<HTMLDivElement>(null);
  const bild = useRef<HTMLCanvasElement>(null);
  const wuerfel = useRef<HTMLSpanElement>(null);
  const platz = useRef<HTMLDivElement>(null);
  const eis = useRef<Eis | null>(null);
  const flaeche = useRef<HTMLCanvasElement | null>(null);
  const stoffe = useRef<TicketStoffe | null>(null);
  const zuvor = useRef<HTMLElement | null>(null);
  const schliesst = useRef(0);
  const gezaehlt = useRef(false);

  const schluessel = zeilen?.join("|") ?? null;
  const sitz = wuerfelAufTicket(zeilenTicket);

  const maleTicket = useCallback(() => {
    if (!bild.current || !stoffe.current) return;
    zeichneTicket(
      bild.current,
      stoffe.current,
      zeilenTicket,
      { ...ticket, fuss: angebot?.phaseName },
      Boolean(eis.current),
    );
    // Zeilen und Ticket kommen vom Server und ändern sich nur mit der Seite
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schluessel, ticket.name, angebot?.phaseName]);

  /* ---------- Würfel im Titel ---------- */
  const inDenTitel = useCallback(() => {
    const e = eis.current;
    const titel = document.querySelector<HTMLElement>("[data-flyer-titel]");
    const stelle = document.querySelector<HTMLElement>("[data-flyer-wuerfel]");
    const ebene = document.querySelector<HTMLElement>("[data-eisplatz]");
    if (!e || !titel || !stelle || !ebene || !schluessel || !flaeche.current) return;
    const texte = schluessel.split("|");
    const index = eisBuchstabe(texte)?.index ?? -1;
    ebene.append(flaeche.current);
    const stil = getComputedStyle(titel);
    const papier = stil.getPropertyValue("--papier").trim();
    e.attach(stelle, (x, r) => {
      x.fillStyle = papier;
      x.fillRect(r.left, r.top, r.width, r.height);
      x.fillStyle = stil.color;
      titel.querySelectorAll("svg").forEach((s, i) => {
        const b = s.getBoundingClientRect();
        maleZeile(x, texte[i], b.left, b.top, b.width, b.height, i === texte.length - 1 ? index : -1);
      });
    });
    titel.dataset.gefroren = "";
  }, [schluessel]);

  useEffect(() => {
    if (!schluessel) return;
    let weg = false;
    const titel = document.querySelector<HTMLElement>("[data-flyer-titel]");
    const stelle = document.querySelector<HTMLElement>("[data-flyer-wuerfel]");
    const buchstabe = eisBuchstabe(schluessel.split("|"));
    if (!titel || !stelle || !buchstabe) return;

    const neuMalen = () => eis.current?.repaint();
    const aus = () => {
      eis.current?.destroy();
      eis.current = null;
      flaeche.current = null;
      delete titel.dataset.gefroren;
    };

    void Promise.all([import("./eis/wuerfel"), lamellenOffen()]).then(([{ createIce }]) => {
      if (weg) return;
      const c = document.createElement("canvas");
      document.querySelector("[data-eisplatz]")?.append(c);
      const neu = createIce(c, {
        reduced: ruhig(),
        glyphe: glyphe(buchstabe.ch),
        onVerlust: () => {
          aus();
          maleTicket();
        },
      });
      if (!neu) {
        c.remove();
        return;
      }
      flaeche.current = c;
      eis.current = neu;
      if (dialog.current?.open) maleTicket();
      else inDenTitel();
    });
    titel.addEventListener("animationend", neuMalen);

    // Antippen: Es reißt. Halten: Es reißt weiter, bis es platzt, dann geht
    // das Kaufblatt auf (24.12.2026). Höchstens drei Blitze in der Sekunde.
    let tipp: { x: number; y: number; t: number } | null = null;
    let halten = 0;
    let danach = 0;
    const platzt = () => {
      const s = eis.current;
      if (!s) return;
      navigator.vibrate?.([30, 50, 80]);
      s.shatter();
      const knopf = document.querySelector<HTMLElement>("[data-flyer-hero] [data-kaufen]");
      danach = window.setTimeout(
        () => {
          eis.current?.freeze();
          knopf?.click();
        },
        ruhig() ? 0 : knopf ? 620 : 1300,
      );
    };
    const reissen = () => {
      const s = eis.current;
      if (!s?.frozen) return;
      tipp = null; // ab jetzt ist es Halten, kein Tippen
      if (s.level > 0.85) {
        platzt();
        return;
      }
      navigator.vibrate?.(18);
      s.crack(Math.min(1, s.level + 0.32));
      halten = window.setTimeout(reissen, 360);
    };
    const lassen = () => window.clearTimeout(halten);
    const wandert = (e: PointerEvent) => {
      if (tipp && Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) > 10) lassen();
    };
    const runter = (e: PointerEvent) => {
      if (e.button !== 0 || !e.isPrimary) return;
      tipp = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      lassen();
      halten = window.setTimeout(reissen, 260);
    };
    // Sonst öffnet Android beim langen Drücken sein Menü
    const keinMenue = (e: Event) => e.preventDefault();
    const hoch = (e: PointerEvent) => {
      lassen();
      const s = eis.current;
      if (!tipp || !s?.frozen || Math.hypot(e.clientX - tipp.x, e.clientY - tipp.y) > 10 || e.timeStamp - tipp.t > 500) return;
      if (s.level > 0.6) {
        document.querySelector<HTMLElement>("[data-flyer-hero] [data-kaufen]")?.click();
        return;
      }
      navigator.vibrate?.(18);
      s.crack(s.level + 0.32);
    };
    stelle.addEventListener("pointerdown", runter);
    stelle.addEventListener("pointerup", hoch);
    stelle.addEventListener("pointermove", wandert);
    stelle.addEventListener("pointercancel", lassen);
    stelle.addEventListener("pointerleave", lassen);
    stelle.addEventListener("contextmenu", keinMenue);
    return () => {
      weg = true;
      lassen();
      window.clearTimeout(danach);
      aus();
      titel.removeEventListener("animationend", neuMalen);
      stelle.removeEventListener("pointerdown", runter);
      stelle.removeEventListener("pointerup", hoch);
      stelle.removeEventListener("pointermove", wandert);
      stelle.removeEventListener("pointercancel", lassen);
      stelle.removeEventListener("pointerleave", lassen);
      stelle.removeEventListener("contextmenu", keinMenue);
    };
  }, [schluessel, inDenTitel, maleTicket]);

  /* ---------- Kaufblatt ---------- */
  const oeffne = useCallback(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    window.clearTimeout(schliesst.current);
    zuvor.current = document.activeElement as HTMLElement | null;
    blatt.current!.style.transform = "";
    d.classList.remove(css.geht);
    d.classList.add(css.zu);
    d.showModal();
    document.documentElement.style.overflow = "hidden";
    if (eis.current && flaeche.current && wuerfel.current) {
      platz.current!.append(flaeche.current);
      eis.current.attach(wuerfel.current, (x, r) => {
        const c = bild.current!;
        const b = c.getBoundingClientRect();
        x.fillStyle = getComputedStyle(d).backgroundColor;
        x.fillRect(r.left, r.top, r.width, r.height);
        x.drawImage(c, b.left, b.top, b.width, b.height);
      });
    }
    maleTicket();
    eis.current?.repaint();
    if (!stoffe.current) {
      void ladeStoffe().then((s) => {
        stoffe.current = s;
        maleTicket();
        eis.current?.repaint();
      });
    }
    // Erst zeichnen lassen, dann hochfahren
    blatt.current!.getBoundingClientRect();
    d.classList.remove(css.zu);
    d.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  }, [maleTicket]);

  const schliesse = useCallback(() => {
    const d = dialog.current;
    if (!d?.open || d.classList.contains(css.geht)) return;
    d.classList.add(css.geht, css.zu);
    blatt.current!.style.transform = "";
    schliesst.current = window.setTimeout(
      () => {
        d.close();
        d.classList.remove(css.geht);
        document.documentElement.style.overflow = "";
        eis.current?.freeze();
        inDenTitel();
        zuvor.current?.focus?.({ preventScroll: true });
      },
      ruhig() ? 0 : 200,
    );
  }, [inDenTitel]);

  useEffect(() => {
    if (!angebot) return;
    // Beim Fangen, damit next/link den abgefangenen Klick nicht mehr ausführt
    const klick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!(e.target as Element).closest?.("[data-kaufen]")) return;
      e.preventDefault();
      oeffne();
    };
    document.addEventListener("click", klick, { capture: true });
    return () => document.removeEventListener("click", klick, { capture: true });
  }, [angebot, oeffne]);

  useEffect(
    () => () => {
      window.clearTimeout(schliesst.current);
      document.documentElement.style.overflow = "";
    },
    [],
  );

  // Blatt am Griff nach unten wischen
  const zug = useRef<{ id: number; y: number; t: number; d: number } | null>(null);
  const lassLos = (e: React.PointerEvent) => {
    const z = zug.current;
    if (z?.id !== e.pointerId) return;
    zug.current = null;
    blatt.current!.classList.remove(css.zieht);
    if (e.type === "pointerup" && (z.d > 110 || (z.d > 24 && z.d / (performance.now() - z.t) > 0.4))) schliesse();
    else blatt.current!.style.transform = "";
  };

  if (!angebot) return null;
  const grenze = Math.max(1, Math.min(MAX_JE_PHASE, angebot.rest ?? MAX_JE_PHASE));

  function zaehleEinmal() {
    if (gezaehlt.current) return;
    gezaehlt.current = true;
    zaehle("ticket_gewaehlt", angebot!.eventId, { titel: angebot!.eventTitel });
  }

  return (
    <dialog
      ref={dialog}
      className={css.dialog}
      data-grund="dunkel"
      aria-labelledby="kaufblatt-titel"
      onCancel={(e) => {
        e.preventDefault();
        schliesse();
      }}
    >
      <Monogramm />
      <div className={css.buehne} aria-hidden="true">
        <div className={css.ticket}>
          <canvas ref={bild} />
          {sitz ? <span ref={wuerfel} className={css.wuerfel} style={sitz} /> : null}
        </div>
      </div>
      <div ref={platz} className={css.eisplatz} aria-hidden="true" />
      <button type="button" className={css.schliessen} onClick={schliesse} aria-label={t("blattSchliessen")}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.6" />
        </svg>
      </button>
      <div ref={blatt} className={`papier ${css.blatt}`} data-grund="papier">
        <div
          className={css.griff}
          aria-hidden="true"
          onPointerDown={(e) => {
            if (zug.current) return;
            zug.current = { id: e.pointerId, y: e.clientY, t: performance.now(), d: 0 };
            e.currentTarget.setPointerCapture(e.pointerId);
            blatt.current!.classList.add(css.zieht);
          }}
          onPointerMove={(e) => {
            const z = zug.current;
            if (z?.id !== e.pointerId) return;
            z.d = e.clientY - z.y;
            blatt.current!.style.transform = `translateY(${z.d > 0 ? z.d : z.d * 0.12}px)`;
          }}
          onPointerUp={lassLos}
          onPointerCancel={lassLos}
        />
        <h2 id="kaufblatt-titel" tabIndex={-1}>
          {t("blattTitel")}
        </h2>
        <div className={css.menge}>
          <p>
            <b id="kaufblatt-phase">
              {angebot.phaseName}, {preisText(angebot.preisCent, locale)}
            </b>
            {angebot.gebuehrText ? <small>{t("blattGebuehr", { gebuehr: angebot.gebuehrText })}</small> : null}
          </p>
          <div className={css.stufen} role="group" aria-labelledby="kaufblatt-phase">
            <button
              type="button"
              aria-label={t("blattWeniger")}
              disabled={menge === 1}
              onClick={() => setMenge((m) => Math.max(1, m - 1))}
            >
              −
            </button>
            <output aria-live="polite">{menge}</output>
            <button
              type="button"
              aria-label={t("blattMehr")}
              disabled={menge >= grenze}
              onClick={() => {
                zaehleEinmal();
                setMenge((m) => Math.min(grenze, m + 1));
              }}
            >
              +
            </button>
          </div>
        </div>
        <Knopf
          groesse="gross"
          voll
          disabled={geht}
          onClick={() => {
            zaehleEinmal();
            setGeht(true);
            document.documentElement.style.overflow = "";
            router.push(checkoutZiel(angebot.eventSlug, { [angebot.phaseId]: menge }, false));
          }}
        >
          {t("blattWeiter", { preis: preisText(menge * angebot.preisCent, locale) })}
        </Knopf>
        <p className={css.hinweis}>{t("blattNamen")}</p>
      </div>
    </dialog>
  );
}
