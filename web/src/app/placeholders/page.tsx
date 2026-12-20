import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/pages/PageIntro";
import media from "@/content/media.json";
import { stats } from "@/content/stats";
import { stories } from "@/content/stories";
import s from "@/components/pages/Prose.module.css";
import p from "./placeholders.module.css";

export const metadata: Metadata = {
  title: "O modelovém obsahu",
  description: "Které příběhy, fotografie a údaje na webu jsou modelové a odkud jsou ty ověřené.",
};

/*
 * Jakub 20. 12. 2026: the page was four paragraphs. Now it shows what it talks
 * about: the eight model characters, the illustrative photographs, the dates
 * the figures belong to (spec 027).
 */
const models = stories.filter((story) => story.status === "model-story");
const photos = ["ph-train-window-woman", "ph-library", "ph-friends-evening", "ph-lisbon-walk", "ph-study-group"].map((id) => {
  const photo = media.find((m) => m.id === id)!;
  return { src: photo.file, alt: photo.alt };
});
const outgoing = stats.find((stat) => stat.id === "outgoing-cz")!;
const budget = stats.find((stat) => stat.id === "budget-2026")!;
const format = new Intl.NumberFormat("cs-CZ");

export default function Placeholders() {
  return (
    <main id="main" className={`${s.page} ${p.page}`}>
      <PageIntro
        title="Co je na webu modelové"
        lead="Historie a čísla jsou ověřené. Příběhy a fotografie zatím ukazují, jak by mohly vypadat ty skutečné."
        prints={models.map((story) => ({
          src: `/media/stories/${story.id}.jpg`,
          // The scene, not the character: a stock photo is no one's portrait.
          alt: media.find((m) => m.id === `st-${story.id}`)?.alt ?? "",
        }))}
      />

      <section className={p.block} aria-labelledby="models-title">
        <div className={p.head}>
          <h2 id="models-title">Osm modelových postav</h2>
          <p>
            Jejich jména, cesty i&nbsp;citace jsou smyšlené. Skládají zkušenosti, které lidé
            po Erasmu popisují nejčastěji. Původ vysvětluje i&nbsp;text v&nbsp;detailu příběhu.
          </p>
        </div>
        <ul className={p.stories}>
          {models.map((story) => (
            <li key={story.id}>
              <Link href={`/pribehy/${story.id}`}>
                <span className={p.poster}>
                  <Image src={`/media/stories/${story.id}.jpg`} alt="" fill sizes="(max-width: 767px) 50vw, 24vw" />
                </span>
                <strong>{story.name}</strong>
                <span className={p.route}>
                  {story.from} <span aria-hidden="true" className={p.line} /> <span className="visually-hidden">do</span> {story.to}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className={p.block} aria-labelledby="photos-title">
        <div className={p.head}>
          <h2 id="photos-title">Fotografie jsou ilustrační</h2>
          <p>
            Snímky a&nbsp;filmové záběry jsou z&nbsp;Pexels a&nbsp;Mixkit. Ukazují prostředí
            cestování a&nbsp;studia, ne konkrétní účastníky Erasmu ani modelové postavy.
          </p>
        </div>
        {/* On phones the strip scrolls sideways, so the keyboard can reach it too. */}
        <ul className={p.strip} tabIndex={0} aria-label="Ilustrační fotografie">
          {photos.map((photo) => (
            <li key={photo.src}>
              <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 767px) 70vw, 20vw" />
            </li>
          ))}
        </ul>
        <Link className="pill" href="/credits">Všechny zdroje a kredity</Link>
      </section>

      <section className={p.block} aria-labelledby="dates-title">
        <div className={p.head}>
          <h2 id="dates-title">Každé číslo má své datum</h2>
          <p>Před zveřejněním webu čísla ještě jednou ověříme podle nejnovějších podkladů DZS.</p>
        </div>
        <ul className={p.dates}>
          <li>
            <strong>{format.format(outgoing.value)}</strong>
            <span>lidí vyjelo z&nbsp;Česka</span>
            <small>{outgoing.period}</small>
          </li>
          <li>
            <strong>
              {budget.value}
              {budget.suffix}
            </strong>
            <span>{budget.prefix?.toLowerCase()} tolik má Česko na Erasmus+</span>
            <small>{budget.period}</small>
          </li>
        </ul>
      </section>

      <section className={p.share} aria-labelledby="share-title">
        <div className={p.sharePhoto}>
          <Image src="/media/placeholders/ph-diary.jpg" alt="Deník, fotografie, mapa a fotoaparát na stole" fill sizes="(max-width: 767px) 100vw, 45vw" />
        </div>
        <div>
          <h2 id="share-title">Tvůj příběh by byl skutečný</h2>
          <p>
            Formulář Sdílet příběh zatím zprávy jen ukládá. Zveřejníme je až s&nbsp;tvým
            výslovným souhlasem.
          </p>
          <Link className="pill" href="/zapojte-se">Sdílet svůj příběh</Link>
        </div>
      </section>
    </main>
  );
}
