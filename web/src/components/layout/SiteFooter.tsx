import Link from "next/link";
import { stories } from "@/content/stories";
import s from "./SiteFooter.module.css";

/* One wording for the footer and the page title. */
export const siteName = "Erasmus+ navždy";

const journeys = stories.map(({ from, to }) => `${from} → ${to}`);

/*
 * Spec 024: the end of every page. A dark room like the menu: one call to
 * share, the journeys of the stories running past, the name, the pages.
 * Publisher and co-funding lines follow docs/DESIGN.md §6; the official logo
 * files and the funding statement wait for confirmation (docs/PLACEHOLDERS.md).
 */
export function SiteFooter() {
  return (
    <footer className={s.footer}>
      <div className={s.call}>
        <p className={s.ask}>Co z&nbsp;tvé cesty pokračuje?</p>
        <div className={s.actions}>
          <Link className="pill pill--yellow" href="/zapojte-se">Sdílet příběh</Link>
          <Link className="pill pill--ghost" href="/tvoje-era">Jaký jsi Erasmák?</Link>
        </div>
      </div>
      <div className={s.journeys} aria-hidden="true">
        <p>
          {[0, 1].map((copy) => (
            <span key={copy}>{journeys.map((journey) => <b key={journey}>{journey}</b>)}</span>
          ))}
        </p>
      </div>
      <div className={s.inner}>
        <p className={s.brand}>
          Erasmus<span className={s.plus}>+</span> navždy
          <span className={s.forty}><b>40</b> let · 1987–2027</span>
        </p>
        <nav className={s.pages} aria-label="Závěrečná navigace">
          <Link href="/pribehy">Příběhy</Link>
          <Link href="/40-let">40 let v&nbsp;pohybu</Link>
          <Link href="/tvoje-era">Jaký jsi Erasmák?</Link>
          <Link href="/zapojte-se">Sdílet příběh</Link>
          <Link href="/o-projektu">O&nbsp;výročí</Link>
        </nav>
        <nav className={s.info} aria-label="Informace">
          <Link href="/ochrana-osobnich-udaju">Ochrana osobních údajů</Link>
          <Link href="/placeholders">O příbězích a fotografiích</Link>
          <Link href="/credits">Zdroje a obrazové kredity</Link>
          <a href="https://www.dzs.cz/">Dům zahraniční spolupráce</a>
          <a href="https://erasmus-plus.ec.europa.eu/">Erasmus+</a>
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
            <span className={s.plate}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={s.flag} src="/brand/eu.svg" alt="Vlajka Evropské unie" width={66} height={45} />
            </span>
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
