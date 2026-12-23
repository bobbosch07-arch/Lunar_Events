export type Maler = (x: CanvasRenderingContext2D, r: DOMRect) => void;

export type Eis = {
  /** 0 heil bis 1 kurz vor dem Bruch */
  readonly level: number;
  readonly frozen: boolean;
  /** Malt neu, was hinter dem Würfel liegt (Lichtbrechung) */
  repaint(): void;
  /** Setzt den Würfel auf ein Element; `maler` zeichnet dessen Hintergrund */
  attach(el: Element, maler: Maler): void;
  crack(auf?: number): number;
  shatter(): void;
  freeze(): void;
  release(): void;
  /** Schleife, Listener, Beobachter und WebGL-Kontext weg */
  destroy(): void;
};

export function createIce(
  canvas: HTMLCanvasElement,
  opts: { reduced?: boolean; glyphe: [number, string]; onVerlust?: () => void },
): Eis | null;
