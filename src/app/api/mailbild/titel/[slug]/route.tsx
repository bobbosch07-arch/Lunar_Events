import { ImageResponse } from "next/og";
import { schriftBild } from "@/components/flyer/bildSchrift";
import { titelZeilen } from "@/components/flyer/schrift";
import { holeEvent } from "@/lib/events";

const BREITE = 1048;
/** Höhe je Zeile wie auf der Ticketkarte: eine Zeile hoch, drei flach */
/** Das C ragt etwas über die Zeile hinaus */
const RAND = 10;
const HOEHEN = [300, 380, 390];

/** Der Eventname in Flyer-Schrift auf Papier, für die Ticketmail. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const event = await holeEvent((await params).slug);
  const zeilen = event ? titelZeilen(event.titel) : [];
  const hoehe = HOEHEN[zeilen.length - 1] ?? 390;
  const bild = schriftBild(zeilen, BREITE, hoehe, "#050505", RAND);
  if (!bild) return new Response(null, { status: 404 });
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#e8e8e8" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bild} width={BREITE} height={hoehe + 2 * RAND} alt="" />
      </div>
    ),
    { width: BREITE, height: hoehe + 2 * RAND, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
