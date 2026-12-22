import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/pages/PageIntro";
import { LiveFilm } from "@/components/ui/LiveFilm";
import media from "@/content/media.json";
import { stories } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import s from "@/components/pages/Prose.module.css";
import p from "./placeholders.module.css";

export const metadata: Metadata = {
  title: "O modelovém obsahu",
  description: "Které příběhy, fotografie a údaje na webu jsou modelové a odkud jsou ty ověřené.",
};

/*
 * Jakub 20. 12. 2026: the page was four paragraphs. Now it shows what it talks
 * about: the eight model characters and their journeys (spec 027). The strip of
 * stock photographs and the repeated figures went with spec 029.
 */
const models = stories.filter((story) => story.status === "model-story");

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

      <section className={`band ${p.models}`} aria-labelledby="models-title">
        <div className="band-head">
          <h2 id="models-title" className="chapter-title">Osm modelových postav</h2>
          <p>
            Jejich jména, cesty i&nbsp;citace jsou smyšlené a&nbsp;fotografie ilustrační, z&nbsp;Pexels
            a&nbsp;Mixkit. <Link href="/credits">Zdroje a&nbsp;kredity</Link>
          </p>
        </div>
        <ul className={p.stories}>
          {models.map((story) => (
            <li key={story.id}>
              <Link href={`/pribehy/${story.id}`}>
                <span className={`${p.poster} opens`}>
                  <LiveFilm poster={`/media/stories/${story.id}.jpg`} src={storyFilm(story.id).small} sizes="(max-width: 767px) 50vw, 24vw" />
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

    </main>
  );
}
