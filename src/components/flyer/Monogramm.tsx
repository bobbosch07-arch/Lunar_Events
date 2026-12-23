import css from "./Monogramm.module.css";

/**
 * Das Logo als Webmuster, 14 Grad gedreht wie der Eiswürfel. Liegt auf jeder
 * großen schwarzen Fläche, ein Lichtstreif zieht darüber. Das Elternelement
 * braucht `position: relative`, die Klasse `mit-monogramm` legt den Inhalt
 * darüber (globals.css). Nie im Titel, in Knöpfen oder auf Off-White.
 */
export function Monogramm() {
  return (
    <div className={css.mono} data-monogramm="" aria-hidden="true">
      <i />
    </div>
  );
}
