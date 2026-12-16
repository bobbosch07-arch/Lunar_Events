"use client";

import { usePathname } from "next/navigation";
import { istBlackIce } from "@/lib/look";
import { EisBruch } from "./EisBruch";

/** Personal-Werkzeuge und Crew-App behalten ihren eigenen Look. */
const PERSONAL = /^\/(?:en\/)?(?:backoffice|kasse|einlass|crew|garderobe|plan|partner|styleguide)(?:\/|$)/;

/**
 * Schaltet Black Ice ein (src/lib/look.ts): das versteckte Merkmal, an dem
 * tokens.css den Look festmacht, und der Nebel mit Schnee hinter der Seite.
 * Rein dekorativ, liegt hinter allem und fängt keine Klicks.
 */
export function BlackIceLook() {
  const pfad = usePathname() ?? "/";
  if (!istBlackIce || PERSONAL.test(pfad)) return null;
  return (
    <>
      <span data-thema="blackice" hidden />
      <EisBruch />
      <div className="eis-himmel" aria-hidden="true">
        <div className="eis-gletscher" />
        <div className="eis-nebel eis-nebel--eins" />
        <div className="eis-nebel eis-nebel--zwei" />
        <div className="eis-schnee" />
        <div className="eis-schnee eis-schnee--fern" />
        {/* eslint-disable @next/next/no-img-element -- reine Deko, fest positioniert */}
        <img src="/blackice/scherbe-1.webp" alt="" className="eis-scherbe eis-scherbe--eins" />
        <img src="/blackice/scherbe-3.webp" alt="" className="eis-scherbe eis-scherbe--zwei" />
        <img src="/blackice/scherbe-6.webp" alt="" className="eis-scherbe eis-scherbe--drei" />
        {/* eslint-enable @next/next/no-img-element */}
      </div>
    </>
  );
}
