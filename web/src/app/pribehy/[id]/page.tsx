import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import { notFound } from "next/navigation";
import { RouteMap } from "@/components/archive/RouteMap";
import { StoryFilm } from "@/components/archive/StoryFilm";
import { StoryLabel } from "@/components/archive/StoryLabel";
import { StoryImpact } from "@/components/archive/StoryImpact";
import { NextStory } from "@/components/archive/NextStory";
import { LoopLine } from "@/components/line/LoopLine";
import { ShareButton } from "@/components/ui/ShareButton";
import { StoryDetailScene } from "@/components/archive/StoryDetailScene";
import { StorySwipe } from "@/components/archive/StorySwipe";
import { storyDetails } from "@/content/story-details";
import {
  getStory,
  stories,
  storyPhoto,
} from "@/content/stories";
import { field } from "@/content/fields";
import s from "./story.module.css";

export function generateStaticParams() {
  return stories.map((story) => ({ id: story.id }));
}

export async function generateMetadata({
  params,
}: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const story = getStory(id);
  if (!story) return {};
  return {
    title: `${story.name}: ${story.from} – ${story.to}`,
    description: `„${story.quote}“ Modelový příběh k 40 letům Erasmu.`,
  };
}

// URL data stays behind Suspense so the shared App Shell can be prefetched;
// the eight stories are still fully prerendered via generateStaticParams.
export default function StoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main id="main" className={s.page}>
      <Suspense
        fallback={
          <div className={s.hero} aria-hidden="true">
          </div>
        }
      >
        <StoryContent params={params} />
      </Suspense>
    </main>
  );
}

async function StoryContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const story = getStory(id);
  if (!story) notFound();
  const index = stories.indexOf(story);
  const next = stories[(index + 1) % stories.length];
  const prev = stories[(index - 1 + stories.length) % stories.length];
  const photo = storyPhoto(story);
  const body = storyDetails[story.id] ?? [];

  return (
    <>
      <article style={{ "--field": field } as CSSProperties}>
        <div className={s.inside} data-story-inside>
        <StoryFilm id={story.id} alt={photo.alt} />
        <div className={s.flow}>
        <header className={s.hero} data-story-hero>
          <div className={s.heroText} data-story-words>
            <p className={s.back}>
              <Link href="/pribehy">Všechny příběhy</Link>
              <span className={s.pager}>
                <Link
                  href={`/pribehy/${prev.id}`}
                  className={s.pagerLink}
                  aria-label={`Předchozí příběh: ${prev.name}`}
                >
                  <span aria-hidden="true">←</span>
                </Link>
                <span>
                  {String(index + 1).padStart(2, "0")} /{" "}
                  {String(stories.length).padStart(2, "0")}
                </span>
                <Link
                  href={`/pribehy/${next.id}`}
                  className={s.pagerLink}
                  aria-label={`Další příběh: ${next.name}`}
                >
                  <span aria-hidden="true">→</span>
                </Link>
              </span>
            </p>
            {/* R10: the title is the route and the name. */}
            <h1 className={s.title}>
              <span className={s.route}>
                {story.from} <span aria-hidden="true">⟶</span>
                <span className="visually-hidden"> – </span> {story.to}
              </span>
              <span className="visually-hidden">, </span>
              <span className={s.name}>{story.name}</span>
            </h1>
            {story.status !== "model-story" && (
              <p className={s.label}>
                <StoryLabel story={story} />
              </p>
            )}
          </div>
        </header>

        <div className={s.text} data-story-text>
          <blockquote className={s.quote}>„{story.quote}“</blockquote>
          <p className={s.lead}>{story.excerpt}</p>
          {body.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
          <p className={s.disclaimer}>
            Postava, jméno i&nbsp;citace jsou modelové. Záběry jsou ilustrační a&nbsp;neukazují skutečného účastníka.
          </p>
        </div>
        </div>
        </div>

        <section className={s.journey} aria-labelledby="journey-title">
          <div className={s.journeyText}>
            <h2 id="journey-title">{story.to}, {story.toCountry}</h2>
            <p>{story.mobility}. Obor:&nbsp;{story.field.toLocaleLowerCase("cs")}. Rok&nbsp;{story.year}.</p>
          </div>
          <RouteMap story={story} />
        </section>

        <section className={s.after}>
          <LoopLine kind="story" />
          <div className={s.source} data-source>
            <Image src={`/media/stories/${story.id}.jpg`} alt="" fill sizes="(max-width: 1023px) 40vw, 20vw" />
          </div>
          <div className={s.words} data-clear>
            <StoryImpact story={story} large />
            <p className={s.invite}>
              <Link className="pill" href="/zapojte-se#pribeh">Přidat svůj příběh</Link>
              <ShareButton className={`pill pill--ghost ${s.share}`} title={`${story.name}, ${story.from} – ${story.to}`} label="Sdílet příběh" />
            </p>
          </div>
        </section>
      </article>

      <NextStory
        key={next.id}
        id={next.id}
        name={next.name}
        from={next.from}
        to={next.to}
      />
      <StoryDetailScene />
      <StorySwipe prev={`/pribehy/${prev.id}`} next={`/pribehy/${next.id}`} />
    </>
  );
}
