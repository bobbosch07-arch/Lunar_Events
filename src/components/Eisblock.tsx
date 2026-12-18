import Image from "next/image";

/**
 * Der Eisblock mit der eingefrorenen Sichel: das eine große Motiv von Black
 * Ice (18.12.2026). Bild von Bobbo, freigestellt mit scripts/eisblock.py.
 * Steht nur im Hero der Startseite und auf Eventseiten ohne Foto.
 */
export function Eisblock({ className, sizes }: { className?: string; sizes: string }) {
  return (
    <Image src="/blackice/eisblock.webp" alt="" width={860} height={940} priority sizes={sizes} className={className} />
  );
}
