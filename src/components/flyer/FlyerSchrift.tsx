import { flyerText, kannSetzen, setzeZeile } from "./schrift";
import css from "./FlyerSchrift.module.css";

/** Eine Zeile als SVG, auf ihre Fläche gezogen. Rein optisch (aria-hidden). */
export function FlyerZeile({
  text,
  className,
  eisIndex,
}: {
  text: string;
  className?: string;
  /** Dieser Buchstabe steckt im Würfel und verschwindet, sobald der steht */
  eisIndex?: number;
}) {
  if (!kannSetzen(text)) {
    return (
      <span className={`${css.ersatz} ${className ?? ""}`} aria-hidden="true">
        {flyerText(text)}
      </span>
    );
  }
  const { b, oben, teile } = setzeZeile(text);
  return (
    <svg viewBox={`0 ${-oben} ${b} ${1000 + oben}`} preserveAspectRatio="none" aria-hidden="true" className={className} data-zeile="">
      {teile.map((t, i) => (
        <path key={i} d={t.d} transform={`translate(${t.x} 0)`} data-eis={i === eisIndex ? "" : undefined} />
      ))}
    </svg>
  );
}

/**
 * Die großen Titel wie auf dem Flyer. `zeilen` ist, was man sieht, `text`,
 * was vorgelesen wird. Kommt ohne JavaScript aus und steht sofort da.
 */
export function FlyerSchrift({
  zeilen,
  text,
  als: Element = "h2",
  className,
  id,
}: {
  zeilen: string[];
  text?: string;
  als?: "h1" | "h2" | "p";
  className?: string;
  id?: string;
}) {
  return (
    <Element id={id} className={`${css.satz} ${className ?? ""}`}>
      <span className="nur-sr">{text ?? zeilen.join(" ")}</span>
      {zeilen.map((z, i) => (
        <FlyerZeile key={i} text={z} />
      ))}
    </Element>
  );
}
