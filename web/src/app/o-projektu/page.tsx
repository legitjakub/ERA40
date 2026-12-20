import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FactOrModel } from "@/components/pages/FactOrModel";
import { FortyGate } from "@/components/pages/FortyGate";
import a from "./about.module.css";
import { stats } from "@/content/stats";

import s from "@/components/pages/Prose.module.css";

const outgoingCount = new Intl.NumberFormat("cs-CZ").format(
  stats.find((stat) => stat.id === "outgoing-cz")?.value ?? 0,
);

export const metadata: Metadata = {
  title: "O projektu",
  description:
    "Digitální výstava ke 40 letům evropského programu Erasmus+. Co je ověřené, co modelové a jak pracujeme s tvými příběhy.",
};

const steps = [
  {
    title: "Napíšeš, co z\u00a0cesty zůstalo",
    text: "Pár řádků stačí: odkud, kam a\u00a0co z\u00a0toho pokračuje dodnes.",
    photo: "/media/placeholders/ph-diary.jpg",
    alt: "Deník, fotografie, mapa a fotoaparát na stole",
  },
  {
    title: "Redakce si ho přečte",
    text: "Kdo příběhy čte a\u00a0jak je schvaluje, vydavatel teprve potvrdí.",
    photo: "/media/placeholders/ph-team-table.jpg",
    alt: "Tři lidé pracují společně u stolu v ateliéru",
  },
  {
    title: "Zveřejní se jen s\u00a0tvým souhlasem",
    text: "Bez výslovného souhlasu se nic neobjeví. Úpravu textu uvidíš předem.",
    photo: "/media/placeholders/ph-polaroids.jpg",
    alt: "Fotoaparáty a polaroidy v cestovním batohu",
  },
];

const infographic =
  "https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf";

export default function AboutPage() {
  return (
    <main id="main" className={`${s.page} ${a.page}`}>
      <FortyGate
        title="Čtyřicet let cest"
        lead="Erasmus+ navždy je digitální výstava ke 40 letům evropského programu Erasmus+ (1987–&#8288;2027). Česko je jeho součástí od roku 1998."
      />
      <ul className={a.facts}>
        <li>
          <strong>1987</strong>
          <span>Evropská komise spouští program Erasmus. Na začátku je v&nbsp;něm jedenáct zemí.</span>
        </li>
        <li>
          <strong>1998</strong>
          <span>Česko se zapojuje do evropských vzdělávacích programů.</span>
        </li>
        <li>
          <strong>{outgoingCount}</strong>
          <span>účastníků vyjelo z&nbsp;Česka do zahraničí.</span>
          <small>
            Výzvy 1998–&#8288;2023, stav k&nbsp;31.&nbsp;12.&nbsp;2023.{" "}
            <a href={infographic}>DZS (PDF)</a>
          </small>
        </li>
      </ul>

      {/* Spec 027 gave the sections pictures and a game; spec 028 gives them
          one band, one title style and one ground. */}
      <section className={`band ${a.why}`} aria-labelledby="why-title">
        <div className={a.whyPhoto}>
          <Image src="/media/placeholders/ph-group.jpg" alt="Studenti na schodech před univerzitou" fill sizes="(max-width: 767px) 100vw, 50vw" />
        </div>
        <div className={a.whyText}>
          <h2 id="why-title" className="chapter-title">Proč tento web</h2>
          <p className={a.lead}>
            O&nbsp;Erasmu se většinou mluví v&nbsp;číslech. My ho vyprávíme přes lidi: první
            přednášku v&nbsp;cizím jazyce, ranní cestu na stáž, kamarádství na desítky let.
          </p>
          <p>
            Úvodní stránka vede sedmi kapitolami od prvního zážitku po tvoje pokračování.
            Historie spojuje evropskou linku od roku 1987 s&nbsp;českou od roku 1998.
          </p>
          <Link className="pill" href="/">Projít výstavu</Link>
        </div>
      </section>

      <FactOrModel />

      <section className={`band ${a.how}`} aria-labelledby="how-title">
        <div className="band-head">
          <h2 id="how-title" className="chapter-title">Jak pracujeme s&nbsp;tvými příběhy</h2>
          <p>Kontakt použijeme jen k&nbsp;účelu, který ve formuláři vybereš. Souhlas můžeš kdykoli odvolat.</p>
        </div>
        <ol className={a.steps}>
          {steps.map((step) => (
            <li key={step.title}>
              <div className={a.stepPhoto}>
                <Image src={step.photo} alt={step.alt} fill sizes="(max-width: 767px) 100vw, 30vw" />
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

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
