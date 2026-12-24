import QRCode from "qrcode";

/**
 * QR-Code als PNG für die Ticketmail (`src/lib/mail-eis.ts`). Zeichnet nur,
 * was in der Adresse steht, und fragt keine Datenbank: Ob das Ticket gilt,
 * verrät diese Adresse deshalb nicht, das entscheidet allein der Einlass.
 * Es gehen nur Zeichen aus unserem Ticketalphabet (0002) durch, sonst ließe
 * sich hier jeder beliebige QR-Code unter unserem Namen erzeugen.
 */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-HJKMNP-Z2-9]{12,32}$/.test(code)) return new Response(null, { status: 404 });
  const png = await QRCode.toBuffer(code, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 3,
    width: 480,
    color: { dark: "#050505ff", light: "#ffffffff" },
  });
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Robots-Tag": "noindex",
    },
  });
}
