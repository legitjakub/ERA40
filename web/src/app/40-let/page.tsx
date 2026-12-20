import type { Metadata } from "next";
import Link from "next/link";
import { YearsStack } from "@/components/years/YearsStack";
import s from "./years.module.css";

export const metadata: Metadata = {
  title: "40 let v pohybu",
  description:
    "Od vzniku Erasmu v roce 1987 přes zapojení Česka v roce 1998 až k výročí v roce 2027. Milníky s dobovými fotografiemi a uvedenými zdroji.",
};

/*
 * Spec 028 (Jakub 20. 12. 2026: sections "piled up"): the page is the seven
 * covers and the invitation that follows 2027. The numbers were a second copy
 * of the homepage chapter; they live there once (/#cisla).
 */
export default function YearsPage() {
  return (
    <main id="main" className={s.page}>
      <YearsStack />
      <section className={`band ${s.party}`} id="oslavte" aria-labelledby="party-title">
        <div className="band-head">
          <h2 id="party-title" className="chapter-title">Oslavte to s&nbsp;námi</h2>
          <p>Program oslav 2027 zatím není zveřejněný. Jakmile bude, najdeš ho tady.</p>
        </div>
        <div className={s.actions}>
          <Link className="pill" href="/zapojte-se#organizace">Chystáme vlastní akci</Link>
          <Link className={s.more} href="/#cisla">Erasmus v&nbsp;číslech</Link>
        </div>
      </section>
    </main>
  );
}
