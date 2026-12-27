import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FactOrModel } from "@/components/pages/FactOrModel";
import { FortyGate } from "@/components/pages/FortyGate";
import a from "./about.module.css";
import s from "@/components/pages/Prose.module.css";

export const metadata: Metadata = {
  title: "O projektu",
  description:
    "Digitální výstava ke 40 letům evropského programu Erasmus+. Zahraj si, co je na webu ověřený fakt a co modelový příběh.",
};

export default function AboutPage() {
  return (
    <main id="main" className={`${s.page} ${a.page}`}>
      <FortyGate
        title="Čtyřicet let cest"
        lead="Erasmus+ navždy je digitální výstava ke 40 letům evropského programu Erasmus+ (1987–&#8288;2027). Česko je jeho součástí od roku 1998."
      />
      {/* Spec 029: the facts live in the homepage's numbers now, the reasons and the
          three stock photographs of "how we work" said nothing new. */}
      <div className={a.game}><FactOrModel /></div>

      <section className={`band sheet ${a.who}`} aria-labelledby="who-title">
        <div className="band-head">
          <h2 id="who-title" className="chapter-title">Kdo za webem stojí</h2>
        </div>
        <div className={a.logos}>
          <a href="https://www.dzs.cz/">
            <Image src="/brand/dzs.svg" alt="Dům zahraniční spolupráce" width={72} height={72} />
            <span>Program Erasmus+ v&nbsp;Česku zajišťuje Dům zahraniční spolupráce.</span>
          </a>
          <a href="https://erasmus-plus.ec.europa.eu/cs">
            <Image src="/brand/eu.svg" alt="Evropská unie" width={108} height={72} />
            <span>Program Erasmus+ financuje Evropská unie.</span>
          </a>
        </div>
        <p className={a.pending}>
          Vydavatel tohoto webu, kontaktní adresa a&nbsp;partneři výročí <span className={s.todo}>čekají na potvrzení</span>.
          Do té doby piš přes <Link href="/zapojte-se#organizace">formulář pro školy a&nbsp;organizace</Link>.
        </p>
      </section>
    </main>
  );
}
