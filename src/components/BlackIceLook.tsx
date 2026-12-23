"use client";

import { usePathname } from "next/navigation";
import { istBlackIce } from "@/lib/look";

/** Personal-Werkzeuge und Crew-App behalten ihren eigenen Look. Unter
    /kasse/zahlen zahlt der Gast an der Tür am eigenen Handy: Gästeseite. */
const PERSONAL = /^\/(?:en\/)?(?:backoffice|kasse(?!\/zahlen)|einlass|crew|garderobe|plan|partner|styleguide)(?:\/|$)/;

/**
 * Schaltet Black Ice ein (src/lib/look.ts): das versteckte Merkmal, an dem
 * tokens.css den Look festmacht. Mehr nicht, die Seite kommt ohne Ebenen
 * hinter dem Inhalt aus.
 */
export function BlackIceLook() {
  const pfad = usePathname() ?? "/";
  if (!istBlackIce || PERSONAL.test(pfad)) return null;
  return <span data-thema="blackice" hidden />;
}
