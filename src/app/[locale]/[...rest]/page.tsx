import { notFound } from "next/navigation";

/**
 * Fängt jede unbekannte Adresse ab. Ohne diese Seite zeigt Next seine eigene
 * nackte 404, weil not-found.tsx nur gilt, wenn eine Seite notFound() ruft.
 */
export default function Unbekannt() {
  notFound();
}
