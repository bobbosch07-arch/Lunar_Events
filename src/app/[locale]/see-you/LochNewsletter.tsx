"use client";

import { useState, useTransition } from "react";
import { trageInVerteilerEin } from "@/app/aktionen/newsletter";
import { Link } from "@/i18n/navigation";
import css from "./see-you.module.css";

/**
 * Der einzige Knopf hinter dem Loch: Bescheid bekommen, wenn es weitergeht.
 * Dieselbe Anmeldung wie in der Fußzeile — mit Bestätigungsmail (Double
 * Opt-in), deshalb danach „schau in dein Postfach“ statt „du bist drin“.
 */
export function LochNewsletter({ eis = false }: { eis?: boolean }) {
  const [email, setEmail] = useState("");
  const [fertig, setFertig] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starte] = useTransition();

  if (fertig) {
    return (
      <p className={css.danke} role="status">
        Schau in dein Postfach und bestätige — dann hörst du als Erstes von uns.
      </p>
    );
  }

  return (
    <form
      className={eis ? `${css.formular} ${css.eisFormular}` : css.formular}
      onSubmit={(e) => {
        e.preventDefault();
        setFehler(null);
        starte(async () => {
          const antwort = await trageInVerteilerEin(email);
          if (antwort.ok) setFertig(true);
          else setFehler(antwort.fehler === "email" ? "Das sieht nicht nach einer Mailadresse aus." : "Hat gerade nicht geklappt. Versuch es gleich noch mal.");
        });
      }}
    >
      <div className={eis ? css.eisZeile : css.zeile}>
        <input
          className={eis ? css.eisFeld : css.feld}
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="Deine Mail"
          aria-label="Deine Mailadresse"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className={eis ? css.eisKnopf : css.knopf} disabled={laeuft}>
          {laeuft ? "…" : eis ? "Datum zuerst für Insider" : "Bescheid geben"}
        </button>
      </div>
      {fehler ? (
        <p className={css.fehler} role="alert">
          {fehler}
        </p>
      ) : (
        <p className={css.klein}>
          Das ist nur der Newsletter — keine Tickets, keine Anmeldung. Wir melden uns, sobald es weitergeht,
          jederzeit abbestellbar. <Link href="/datenschutz">Datenschutz</Link>
        </p>
      )}
    </form>
  );
}
