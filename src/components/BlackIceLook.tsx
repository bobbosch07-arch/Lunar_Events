"use client";

import { usePathname } from "next/navigation";
import { istBlackIce } from "@/lib/look";
import { EisBruch } from "./EisBruch";

/** Personal-Werkzeuge und Crew-App behalten ihren eigenen Look. */
const PERSONAL = /^\/(?:en\/)?(?:backoffice|kasse|einlass|crew|garderobe|plan|partner|styleguide)(?:\/|$)/;

/**
 * Schaltet Black Ice ein (src/lib/look.ts): das versteckte Merkmal, an dem
 * tokens.css den Look festmacht, und das schwache Licht hinter der Seite.
 * Rein dekorativ, liegt hinter allem und fängt keine Klicks.
 */
export function BlackIceLook() {
  const pfad = usePathname() ?? "/";
  if (!istBlackIce || PERSONAL.test(pfad)) return null;
  return (
    <>
      <span data-thema="blackice" hidden />
      <EisBruch />
      <div className="eis-himmel" aria-hidden="true" />
    </>
  );
}
