import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { istBlackIce } from "@/lib/look";
import { FlyerSchrift } from "./FlyerSchrift";
import { titelZeilen } from "./schrift";
import css from "./SeitenTitel.module.css";

type Seite = "events" | "about" | "kontakt" | "faq" | "vip" | "konto" | "meineTickets" | "nichtGefunden" | "fehler";

/**
 * Die Überschrift einer Seite: in Black Ice groß in Flyer-Schrift (`seite`
 * oder ein Eventname), sonst genau die <h1>, die schon da stand.
 */
export async function SeitenTitel({
  seite,
  event,
  klasse,
  children,
}: {
  seite?: Seite;
  event?: string;
  klasse?: string;
  children: ReactNode;
}) {
  if (!istBlackIce || (!seite && !event)) return <h1 className={klasse}>{children}</h1>;
  const t = await getTranslations("flyer");
  return (
    <FlyerSchrift
      als="h1"
      className={css.titel}
      text={event}
      zeilen={event ? titelZeilen(event) : t(`seite.${seite!}`).split("|")}
    />
  );
}
