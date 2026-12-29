import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { StoryFilm } from "@/components/archive/StoryFilm";
import { Passage } from "@/components/passage/Passage";
import { StoryOnward } from "@/components/story/StoryOnward";
import { StoryWay } from "@/components/story/StoryWay";
import { StoryWords } from "@/components/story/StoryWords";
import { storyGrounds } from "@/content/story-grounds";
import { StoryLabel } from "@/components/archive/StoryLabel";
import { NextStory } from "@/components/archive/NextStory";
import { StorySwipe } from "@/components/archive/StorySwipe";
import { storyDetails } from "@/content/story-details";
import {
  getStory,
  stories,
  storyPhoto,
} from "@/content/stories";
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

  const [ground, way] = storyGrounds(story.id);

  return (
    <>
      <article>
        <div className={s.inside} data-story-inside>
          <StoryFilm id={story.id} alt={photo.alt} />
          <header className={s.hero} data-story-hero data-head="photo">
            <div className={s.heroText} data-story-words>
              <p className={s.back}>
                <Link href="/pribehy">Všechny příběhy</Link>
                {/* The neighbours load whole and ahead: on a slow network the next story does not open empty. */}
                <span className={s.pager}>
                  <Link
                    href={`/pribehy/${prev.id}`}
                    prefetch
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
                    prefetch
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
        </div>
        <Passage to={ground} lead={way} thing="swallow" flight={{ x: [-0.4, 1.4], y: [0.2, 0.55], turn: [-20, 24], bow: 0.18 }} />
        <StoryWords id={story.id} ground={ground} quote={story.quote} lead={story.excerpt} body={storyDetails[story.id] ?? []} />
        <Passage to={way} lead="ink" thing="backpack" flight={{ x: [1.4, -0.4], y: [0.5, 0.25], turn: [24, -40], bow: 0.15 }} />
        <StoryWay story={story} ground={way} />
        <StoryOnward story={story} />
      </article>

      <NextStory
        key={next.id}
        id={next.id}
        name={next.name}
        from={next.from}
        to={next.to}
      />
      <StorySwipe prev={`/pribehy/${prev.id}`} next={`/pribehy/${next.id}`} />
    </>
  );
}
