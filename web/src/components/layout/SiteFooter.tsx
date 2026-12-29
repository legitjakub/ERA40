import Link from "next/link";
import { Fit } from "@/components/type/Fit";
import { FooterCall } from "./FooterCall";
import { MotionSwitch } from "./MotionSwitch";
import s from "./SiteFooter.module.css";

/* One wording for the footer and the page title. */
export const siteName = "Erasmus+ navždy";

/*
 * Spec 035: the name closes every page from edge to edge.
 * Spec 024: the end of every page. Jakub 17. 12.: less text. One call to
 * share, the name, the fine print; the menu already lists the pages, so the
 * footer does not list them again, and the running journeys are gone.
 * Publisher and co-funding lines follow docs/DESIGN.md §6; the official logo
 * files and the funding statement wait for confirmation (docs/PLACEHOLDERS.md).
 */
export function SiteFooter() {
  return (
    <footer className={s.footer} data-head="ink">
      <FooterCall />
      <p className="visually-hidden">{siteName}</p>
      <div className={s.name}>
        <Fit text="Erasmus+" h={34} />
        <Fit text="navždy" h={34} />
      </div>
      <div className={s.inner}>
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
          <MotionSwitch />
        </div>
      </div>
    </footer>
  );
}
