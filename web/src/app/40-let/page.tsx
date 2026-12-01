import type { Metadata } from "next";
import Link from "next/link";
import { SectorRoutes } from "@/components/years/SectorRoutes";
import { YearsJourney } from "@/components/years/YearsJourney";
import { participationPeriod, participationSource, stats } from "@/content/stats";
import s from "./years.module.css";

export const metadata: Metadata = {
  title: "40 let v pohybu",
  description:
    "Od vzniku Erasmu v roce 1987 přes zapojení Česka v roce 1998 až k výročí v roce 2027. Milníky a čísla s uvedenými zdroji.",
};

const total = stats.find(({ id }) => id === "outgoing-cz")!.value;

export default function YearsPage() {
  return (
    <main id="main" className={s.page}>
      <YearsJourney />
      <section className={s.around} id="kolem-nas" aria-labelledby="around-title">
        <div className={s.head}>
          <h2 id="around-title">{new Intl.NumberFormat("cs-CZ").format(total)} účastníků vyjelo z&nbsp;Česka</h2>
          <p className={s.lead}>
            Erasmus+ dnes otevírá cestu i&nbsp;žákům, učňům, učitelům a&nbsp;lidem, kteří pracují s&nbsp;mládeží.
          </p>
        </div>
        <SectorRoutes total={total} />
        <p className={s.note}>
          Počet a&nbsp;podíl účastníků podle oblasti. {participationPeriod} Zdroj:{" "}
          <a href={participationSource.url}>{participationSource.label}</a>.
        </p>
      </section>
      <section className={s.party} id="oslavte" aria-labelledby="party-title">
        <h2 id="party-title">Oslavte to s&nbsp;námi</h2>
        <div>
          <p className={s.lead}>Program oslav zatím není zveřejněný.</p>
          <p>U&nbsp;každé potvrzené akce tu bude datum, místo, krátký popis a&nbsp;odkaz.</p>
          <Link href="/zapojte-se#organizace">Chystáme vlastní akci</Link>
        </div>
      </section>
    </main>
  );
}
