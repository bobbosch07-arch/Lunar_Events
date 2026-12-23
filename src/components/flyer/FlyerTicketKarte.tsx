import { getTranslations } from "next-intl/server";
import { Logo } from "../Logo";
import type { TicketAnzeige } from "../TicketKarte";
import { WalletKnoepfe } from "../WalletKnoepfe";
import { FlyerZeile } from "./FlyerSchrift";
import { titelZeilen } from "./schrift";
import css from "./FlyerTicketKarte.module.css";

/**
 * Das gültige Ticket in Black Ice: Papier, Eventname in Flyer-Schrift,
 * Abrisskante, darunter Name und QR-Code. Der Code steht dunkel auf Weiß mit
 * Ruhezone, nichts liegt darüber: Die Kamera am Einlass soll nur ihn sehen.
 */
export async function FlyerTicketKarte({ ticket, svg }: { ticket: TicketAnzeige; svg: string }) {
  const t = await getTranslations("ticket");
  const tf = await getTranslations("flyer");
  const zeilen = titelZeilen(ticket.event_titel);
  const status =
    ticket.status === "entwertet"
      ? t("statusEingeloest")
      : ticket.status === "storniert"
        ? t("statusStorniert")
        : null;

  return (
    <article className={`papier ${css.ticket}`} data-grund="papier" data-weg={status ? "" : undefined}>
      <div className={css.kopf}>
        <Logo ton="zeile" hoehe={26} />
        <span className={css.marken}>
          {[ticket.phase_name, ticket.platz].filter(Boolean).map((m) => (
            <span key={m}>{m}</span>
          ))}
          {ticket.fastlane ? <b>Fast Lane</b> : null}
          {ticket.art === "vip" && !/vip/i.test(ticket.phase_name) ? <b>VIP</b> : null}
        </span>
      </div>
      <h3 className={css.titel} data-zeilen={zeilen.length}>
        <span className="nur-sr">{ticket.event_titel}</span>
        {zeilen.map((z, i) => (
          <FlyerZeile key={i} text={z} />
        ))}
      </h3>
      <dl className={css.daten}>
        <div>
          <dt>{tf("wann")}</dt>
          <dd>{ticket.event_wann}</dd>
        </div>
        <div>
          <dt>{tf("wo")}</dt>
          <dd>{ticket.event_ort}</dd>
        </div>
      </dl>
      <div className={css.abriss} aria-hidden="true" />
      <div className={css.fuss}>
        <div
          className={css.code}
          // Das SVG stammt aus der QR-Bibliothek auf dem Server, nicht aus einer Eingabe.
          dangerouslySetInnerHTML={{ __html: svg }}
          role="img"
          aria-label={t("codeVorlesen", { code: ticket.code })}
        />
        <div className={css.text}>
          {status ? <b className={css.status}>{status}</b> : null}
          {ticket.gast_name ? <p className={css.name}>{ticket.gast_name}</p> : null}
          {status ? null : <p className={css.klein}>{t("scanHinweis")}</p>}
        </div>
      </div>
      <p className={`${css.klein} ${css.nummern}`}>
        <span>{ticket.code}</span>
        {ticket.bestellnummer ? <span>{t("bestellnummer", { nummer: ticket.bestellnummer })}</span> : null}
      </p>
      {ticket.zugangstoken && ticket.wallet && !status ? (
        <WalletKnoepfe
          code={ticket.code}
          zugangstoken={ticket.zugangstoken}
          apple={ticket.wallet.apple}
          google={ticket.wallet.google}
        />
      ) : null}
    </article>
  );
}
