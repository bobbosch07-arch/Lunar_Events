import { useTranslations } from "next-intl";
import { Knopf } from "../Knopf";
import { FlyerSchrift } from "./FlyerSchrift";
import css from "./FlyerEvent.module.css";

/** Die häufigsten Fragen, gekürzt. Vollständig stehen sie unter /faq. */
export function FlyerFragen() {
  const t = useTranslations("flyer");
  const fragen = t.raw("fragen") as Array<{ f: string; a: string }>;
  return (
    <section className={css.abschnitt}>
      <FlyerSchrift zeilen={t("fragenTitel").split("|")} />
      <div className={css.fragen}>
        {fragen.map(({ f, a }) => (
          <details key={f} name="fragen">
            <summary>{f}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <Knopf href="/faq" stil="linie">
        {t("alleFragen")}
      </Knopf>
    </section>
  );
}
