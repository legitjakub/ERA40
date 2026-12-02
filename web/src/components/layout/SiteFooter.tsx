import Link from "next/link";
import s from "./SiteFooter.module.css";

/* One wording for the footer and the page title. */
export const siteName = "Erasmus+ navždy";

/*
 * Publisher and co-funding lines follow docs/DESIGN.md §6 (08 Budoucnost).
 * Before public launch, confirm the publisher, the funding statement and the
 * official logo files (see docs/PLACEHOLDERS.md).
 */
export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div>
          <p className={s.brand}>
            Erasmus<span className={s.plus}>+</span> navždy
          </p>
        </div>
        <nav aria-label="Závěrečná navigace">
          <div className={s.pages}>
            <Link href="/pribehy">Příběhy</Link>
            <Link href="/40-let">40 let v&nbsp;pohybu</Link>
            <Link href="/tvoje-era">Jaký jsi Erasmák?</Link>
            <Link href="/zapojte-se">Sdílet příběh</Link>
            <Link href="/o-projektu">O&nbsp;výročí</Link>
          </div>
          <div>
          <Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link>
          <Link href="/placeholders">O příbězích a fotografiích</Link>
          <Link href="/credits">Zdroje a obrazové kredity</Link>
          <a href="https://www.dzs.cz/">Dům zahraniční spolupráce</a>
          <a href="https://erasmus-plus.ec.europa.eu/">Erasmus+</a>
          </div>
        </nav>
        <div className={s.partners}>
          <p className={s.partner}>
            <span className={s.plate}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dzs.svg" alt="" width={36} height={36} />
            </span>
            <span>
              Vydává
              <br />
              <strong>Dům zahraniční spolupráce</strong>
            </span>
          </p>
          <p className={s.partner}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={s.flag}
              src="/brand/eu.svg"
              alt="Vlajka Evropské unie"
              width={66}
              height={45}
            />
            <strong>Spolufinancováno Evropskou unií</strong>
          </p>
        </div>
        <div className={s.bottom}>
          <p>Evropa od roku 1987. Česko od roku 1998.</p>
          <Link href="/placeholders">O modelovém obsahu</Link>
        </div>
      </div>
    </footer>
  );
}
