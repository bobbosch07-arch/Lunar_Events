import type { ReactNode } from "react";
import { istBlackIce } from "@/lib/look";
import { Monogramm } from "./Monogramm";
import css from "./TicketFlaeche.module.css";

/** In Black Ice liegen Tickets auf Schwarz mit Monogramm, sonst nichts Eigenes. */
export function TicketFlaeche({ children }: { children: ReactNode }) {
  if (!istBlackIce) return children;
  return (
    <div className={`mit-monogramm ${css.flaeche}`} data-grund="dunkel">
      <Monogramm />
      <div className={css.inhalt}>{children}</div>
    </div>
  );
}
