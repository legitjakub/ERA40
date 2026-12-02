import type { Metadata } from "next";
import Link from "next/link";
import { YearsStack } from "@/components/years/YearsStack";
import { NumbersWrapped } from "@/components/wrapped/HomeWrapped";
import s from "./years.module.css";

export const metadata: Metadata = {
  title: "40 let v pohybu",
  description:
    "Od vzniku Erasmu v roce 1987 přes zapojení Česka v roce 1998 až k výročí v roce 2027. Milníky s dobovými fotografiemi a čísla s uvedenými zdroji.",
};

export default function YearsPage() {
  return (
    <main id="main" className={s.page}>
      <YearsStack />
      <NumbersWrapped id="kolem-nas" chapter="1998–2023" label="Kolem nás" title="Erasmus z Česka v číslech" />
      <section className={s.party} id="oslavte" aria-labelledby="party-title">
        <p className="chapter-kicker">2027</p>
        <h2 id="party-title">Oslavte to s&nbsp;námi</h2>
        <p className={s.lead}>Program oslav zatím není zveřejněný. U&nbsp;každé potvrzené akce tu bude datum, místo, krátký popis a&nbsp;odkaz.</p>
        <Link className="pill pill--ink" href="/zapojte-se#organizace">Chystáme vlastní akci</Link>
      </section>
    </main>
  );
}
