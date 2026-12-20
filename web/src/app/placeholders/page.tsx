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

      {/* Spec 028: the characters on the sky, the rest on one white sheet. */}
      <section className={`band ${p.models}`} aria-labelledby="models-title">
        <div className="band-head">
          <h2 id="models-title" className="chapter-title">Osm modelových postav</h2>
          <p>
            Jejich jména, cesty i&nbsp;citace jsou smyšlené. Skutečné příběhy teprve sbíráme
            a&nbsp;zveřejníme je jen s&nbsp;výslovným souhlasem autorů.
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

      <div className="sheet">
      <section className="band" aria-labelledby="photos-title">
        <div className="band-head">
          <h2 id="photos-title" className="chapter-title">Fotografie jsou ilustrační</h2>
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

      <section className={`band ${p.last}`} aria-labelledby="dates-title">
        <div className="band-head">
          <h2 id="dates-title" className="chapter-title">Každé číslo má své datum</h2>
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

      </div>
    </main>
  );
}
