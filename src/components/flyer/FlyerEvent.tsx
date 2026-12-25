import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { bildUrl } from "@/lib/bilder";
import { preisText } from "@/lib/format";
import { versandEingerichtet } from "@/lib/mail";
import { holeSpaltenMedien } from "@/lib/spalte-medien";
import { istDjPlatzhalter, sichtbaresBild, type Phase, type Veranstaltung, type VerkaufsStand } from "@/lib/typen";
import { Knopf } from "../Knopf";
import { Streichpreis } from "../Streichpreis";
import { TicketLeiste } from "../TicketLeiste";
import { DjName } from "./DjName";
import { Eisbuehne } from "./Eisbuehne";
import { FlyerFragen } from "./FlyerFragen";
import { FlyerMedien } from "./FlyerMedien";
import { FlyerSchrift, FlyerZeile } from "./FlyerSchrift";
import { Monogramm } from "./Monogramm";
import { TicketKnopf } from "./TicketKnopf";
import { dresscodeText, flyerVerkauf, schlussZeilen, titelAusTitel } from "./daten";
import { eisBuchstabe, kannSetzen, wuerfelMasse } from "./schrift";
import css from "./FlyerEvent.module.css";

/**
 * Der Flyer: ein Event von oben bis unten, für Start- und Eventseite gleich.
 * Die Eventseite gibt ihre Ticketauswahl als `auswahl` mit, die Startseite
 * weitere Termine als `mehr`. Alles steht auf dem Server fertig da; Würfel
 * und Kaufblatt (Eisbuehne) kommen erst im Browser dazu.
 */
export async function FlyerEvent({
  event,
  phasen,
  verkauf,
  ziel,
  seite,
  auswahl,
  mehr,
}: {
  event: Veranstaltung;
  /** Muss schon durch `verbergeSpaetePreise` gelaufen sein */
  phasen: Phase[];
  verkauf?: VerkaufsStand;
  /** Ticketauswahl der Eventseite, samt Promoter-Kürzel */
  ziel: string;
  seite: "start" | "event";
  auswahl?: ReactNode;
  mehr?: ReactNode;
}) {
  const locale = await getLocale();
  const [t, tv, te, f, medien] = await Promise.all([
    getTranslations("flyer"),
    getTranslations("vip"),
    getTranslations("event"),
    getFormatter(),
    holeSpaltenMedien(),
  ]);
  const v = flyerVerkauf({ event, phasen, verkauf, warteliste: versandEingerichtet(), locale, t, f });
  const { zeilen, setzbar } = titelAusTitel(event.titel);
  const eis = setzbar ? eisBuchstabe(zeilen) : null;
  const masse = setzbar ? wuerfelMasse(zeilen) : null;
  const zumEis = v.frei ? { "data-kaufen": "" } : {};
  const messen = seite === "start" ? "start_tickets_sichern" : "event_tickets_kaufen";
  const dresscode = dresscodeText(event.dresscode);
  const bild = sichtbaresBild(event);
  const schluss = v.vergangen ? t("bisBald").split("|") : schlussZeilen(event.beginn, t);

  const wo = (hinweis: boolean) => (
    <p className={css.wo}>
      <span>{event.ort.name}</span> <span>{event.ort.stadt}</span>
      {hinweis ? <span className={css.halten} aria-hidden="true">{t("eisHalten")}</span> : null}
    </p>
  );
  const wann = (
    <p className={css.wann} data-lang={v.zeiten.ab.length > 9 ? "" : undefined}>
      <span>{v.zeiten.tag}</span> <span>{v.zeiten.ab}</span>
    </p>
  );

  const fakten: Array<{ name: string; wert: string; zusatz?: string }> = [
    {
      name: t("wann"),
      wert: v.zeiten.tag,
      zusatz: v.zeiten.einlass
        ? v.zeiten.einlass === v.zeiten.beginn
          ? t("einlassBeginn", { zeit: v.zeiten.beginn })
          : t("einlassUndBeginn", { einlass: v.zeiten.einlass, beginn: v.zeiten.beginn })
        : t("beginnUm", { zeit: v.zeiten.beginn }),
    },
    {
      name: t("wo"),
      wert: event.ort.name,
      zusatz: [event.ort.strasse, `${event.ort.plz ?? ""} ${event.ort.stadt}`.trim()].filter(Boolean).join(", "),
    },
  ];
  if (event.mindestalter) {
    fakten.push({ name: t("einlass"), wert: t("ab", { jahre: event.mindestalter }), zusatz: t("einlassText") });
  }
  if (dresscode) fakten.push({ name: t("dresscode"), wert: dresscode });
  fakten.push({ name: t("veranstalter"), wert: event.veranstalter });

  return (
    <>
      <section className={css.hero} aria-labelledby="titel" data-flyer-hero="" data-zeilen={zeilen.length}>
        <h1
          id="titel"
          className={css.titel}
          style={{ "--zeilen": zeilen.length } as CSSProperties}
          data-flyer-titel=""
          data-zeilen={zeilen.length}
        >
          <span className="nur-sr">{event.titel}</span>
          {zeilen.map((z, i) => (
            <FlyerZeile key={i} text={z} eisIndex={i === zeilen.length - 1 ? eis?.index : undefined} />
          ))}
          {masse ? (
            <span
              className={css.wuerfel}
              data-flyer-wuerfel=""
              aria-hidden="true"
              style={{ left: masse.links, top: masse.oben, width: masse.breite }}
            />
          ) : null}
        </h1>
        <div className={css.eisplatz} data-eisplatz="" aria-hidden="true" />
        <div className={css.angebot}>
          {wo(v.frei && masse !== null)}
          {wann}
          {v.knopf ? <TicketKnopf text={v.knopf} href={ziel} className={css.pass} data-messen={messen} data-kaufknopf="" {...zumEis} /> : null}
          <p className={css.danach}>
            {v.vergangen ? (
              t("vorbei")
            ) : v.aktuell ? (
              <>
                {[v.danach, v.tuerText].filter(Boolean).join(", ") || (event.untertitel ?? "")}
                {v.streichCent !== null ? (
                  <>
                    {" "}
                    <Streichpreis cent={v.streichCent} />
                  </>
                ) : null}
              </>
            ) : (
              t("onlineWeg")
            )}
          </p>
        </div>
      </section>

      {!v.vergangen && v.zeilen.length > 0 ? (
        <section className={`mit-monogramm ${css.abschnitt} ${css.preise}`} data-grund="dunkel">
          <Monogramm />
          <FlyerSchrift
            zeilen={t(v.aktuell ? (v.wirdTeurer ? "preiseTeurer" : "preiseSchlicht") : "preiseWeg").split("|")}
          />
          <ol className={css.phasen}>
            {v.zeilen.map((p) => (
              <li
                key={p.id}
                className={`${css.phase} ${p.jetzt ? `papier ${css.jetzt}` : "freigestellt"}`}
                data-grund={p.jetzt ? "papier" : undefined}
                data-weg={p.weg ? "" : undefined}
              >
                <div>
                  <h3>{p.name}</h3>
                  <small>{p.hinweis}</small>
                  {p.wenige ? <b className={css.wenige}>{te("wenigeVerfuegbar")}</b> : null}
                  {p.prozent !== null ? (
                    <span className={css.stand}>
                      <i aria-hidden="true">
                        <i style={{ transform: `scaleX(${p.prozent / 100})` }} />
                      </i>
                      <small>{te("fomoVerkauft", { prozent: p.prozent })}</small>
                    </span>
                  ) : null}
                </div>
                <span className={css.preis} style={{ "--p": p.hoehe } as React.CSSProperties}>
                  <span className="nur-sr">{p.preis ?? te("preisVerborgenVorlesen")}</span>
                  <FlyerZeile text={p.preis ?? "???"} />
                </span>
                {p.jetzt && v.knopf ? (
                  <TicketKnopf
                    text={v.frei ? { ...v.knopf, abriss: { oben: v.zeiten.ab, gross: v.zeiten.datum } } : v.knopf}
                    href={ziel}
                    className={css.pass}
                    data-messen={messen}
                    data-kaufknopf=""
                    {...zumEis}
                  />
                ) : null}
              </li>
            ))}
          </ol>
          {!v.aktuell && v.knopf ? (
            <TicketKnopf text={v.knopf} href={ziel} className={css.wegKnopf} data-messen={messen} data-kaufknopf="" />
          ) : null}
        </section>
      ) : null}

      {auswahl ? (
        <section className={css.abschnitt} id="tickets" aria-labelledby="auswahl-titel">
          <FlyerSchrift id="auswahl-titel" zeilen={t("auswahlTitel").split("|")} />
          <div className={css.auswahl}>{auswahl}</div>
        </section>
      ) : null}

      <section className={css.abschnitt} data-nach-papier={auswahl ? "" : undefined}>
        <FlyerSchrift zeilen={t("nachtTitel").split("|")} />
        <p className={css.gross}>{event.teaser ?? t("nachtText")}</p>
        {event.beschreibung ? (
          <div className={css.beschreibung}>
            {event.beschreibung.split("\n\n").map((absatz, i) => (
              <p key={i}>{absatz}</p>
            ))}
          </div>
        ) : null}

        {event.lineup.length > 0 ? (
          <div className={css.lineup}>
            <h3>{t("lineup")}</h3>
            <ul style={{ "--djs": Math.min(event.lineup.length, 4) } as React.CSSProperties}>
              {event.lineup.map((name, i) => {
                const offen = istDjPlatzhalter(name);
                const medium = medien.djs[i + 1];
                return (
                  <li key={i}>
                    {medium && medium.art === "bild" ? (
                      <span className={css.djBild}>
                        <Image src={medium.src} alt="" fill sizes="(max-width: 959px) 33vw, 30vw" />
                      </span>
                    ) : null}
                    <span className="nur-sr">{offen ? t("djFolgt") : name}</span>
                    {offen || (kannSetzen(name) && name.length <= 12) ? (
                      <DjName text={offen ? "???" : name} offen={offen} nr={i} />
                    ) : (
                      <b className={css.djText} aria-hidden="true">{name}</b>
                    )}
                    <small aria-hidden="true">{offen ? t("djFolgt") : t("djNr", { nr: i + 1 })}</small>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <dl className={css.fakten}>
          {fakten.map((x) => (
            <div key={x.name}>
              <dt>{x.name}</dt>
              <dd>
                <b>{x.wert}</b>
                {x.zusatz ? <span>{x.zusatz}</span> : null}
              </dd>
            </div>
          ))}
        </dl>

        {bild ? (
          <div className={css.foto}>
            <Image
              src={bildUrl(bild.pfad)}
              alt={bild.alt ?? event.titel}
              fill
              sizes="(max-width: 959px) 100vw, 60vw"
              style={{ objectPosition: bild.fokus ?? "center" }}
            />
          </div>
        ) : null}
        {medien.allgemein.length > 0 ? (
          <FlyerMedien
            medien={medien.allgemein}
            label={t("medien")}
            farbeLabel={t("medienFarbe")}
            farbeHinweis={t("medienHinweis")}
          />
        ) : null}
      </section>

      {mehr}

      {event.vip_verfuegbar && !v.vergangen ? (
        <section className={`mit-monogramm ${css.abschnitt}`} data-grund="dunkel">
          <Monogramm />
          <FlyerSchrift zeilen={t("vipTitel").split("|")} />
          <div className={css.vip}>
            <p className={`freigestellt ${css.gross}`}>{t("vipText")}</p>
            <Knopf
              href={seite === "event" ? `/vip?event=${event.slug}` : "/vip"}
              stil="linie"
              groesse="gross"
              data-messen="vip_anfragen"
            >
              {tv("cta")}
            </Knopf>
          </div>
        </section>
      ) : null}

      <FlyerFragen />

      {!v.vergangen ? (
        <section className={`mit-monogramm ${css.abschnitt}`} data-grund="dunkel">
          <Monogramm />
          <FlyerSchrift zeilen={schluss} />
          <div className={`${css.angebot} ${css.schluss}`}>
            {wo(false)}
            {wann}
            {v.knopf ? <TicketKnopf text={v.knopf} href={ziel} className={css.pass} data-messen={messen} data-kaufknopf="" {...zumEis} /> : null}
          </div>
        </section>
      ) : null}

      {v.knopf ? (
        <TicketLeiste
          titel={event.titel}
          wann={`${v.zeiten.tag}, ${v.zeiten.einlass ?? v.zeiten.beginn}`}
          text={v.knopf}
          ziel={ziel}
          messen={seite === "start" ? "start_leiste" : "event_leiste"}
          kaufblatt={v.frei}
        />
      ) : null}

      <Eisbuehne
        zeilen={eis ? zeilen : null}
        ticket={{
          tag: v.zeiten.tag,
          ab: v.zeiten.ab,
          ort: event.ort.name,
          stadt: event.ort.stadt,
          zusatz: event.untertitel ?? "",
          name: t("deinName"),
        }}
        zeilenTicket={zeilen}
        angebot={
          v.frei && v.aktuell
            ? {
                eventId: event.id,
                eventSlug: event.slug,
                eventTitel: event.titel,
                phaseId: v.aktuell.id,
                phaseName: v.aktuell.name,
                preisCent: v.aktuell.preis_cent + v.aktuell.gebuehr_cent,
                gebuehrText: v.aktuell.gebuehr_cent > 0 ? preisText(v.aktuell.gebuehr_cent, locale) : null,
                rest: v.maxMenge,
              }
            : null
        }
      />
    </>
  );
}
