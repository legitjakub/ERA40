import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NextStory } from "@/components/archive/NextStory";
import { StorySwipe } from "@/components/archive/StorySwipe";
import { Tale } from "@/components/tale/Tale";
import { firstLine, getStory, stories, wordsOf } from "@/content/stories";
import { checkStories } from "@/content/stories/check";
import { inWords } from "@/lib/czech";
import s from "./story.module.css";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  checkStories();
  return stories.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const story = getStory((await params).id);
  return story ? { title: `${story.name}: příběh ${inWords(wordsOf(story).length)}`, description: `${story.who}. ${firstLine(story)} ${story.turns[0].text}` } : {};
}

// URL data stays behind Suspense so the shared App Shell can be prefetched;
// the stories are still fully prerendered via generateStaticParams.
export default function StoryPage({ params }: Props) {
  return (
    <main id="main" className={s.page}>
      <Suspense fallback={<div className={s.wait} aria-hidden="true" />}><StoryContent params={params} /></Suspense>
    </main>
  );
}

async function StoryContent({ params }: Props) {
  const story = getStory((await params).id);
  if (!story) notFound();
  const index = stories.indexOf(story), count = stories.length, two = (n: number) => String(n).padStart(2, "0");
  const next = stories[(index + 1) % count], prev = stories[(index - 1 + count) % count];
  return (
    <>
      <article>
        <Tale
          key={story.id}
          story={story}
          pager={(
            <p className={s.back}>
              <Link href="/pribehy">Všechny příběhy</Link>
              {/* The neighbours load whole and ahead: on a slow network the next story does not open empty. */}
              <span className={s.pager}>
                <Link href={`/pribehy/${prev.id}`} prefetch className={s.pagerLink} aria-label={`Předchozí příběh: ${prev.name}`}><span aria-hidden="true">←</span></Link>
                <span>{two(index + 1)} / {two(count)}</span>
                <Link href={`/pribehy/${next.id}`} prefetch className={s.pagerLink} aria-label={`Další příběh: ${next.name}`}><span aria-hidden="true">→</span></Link>
              </span>
            </p>
          )}
        />
      </article>
      <NextStory key={next.id} id={next.id} name={next.name} where={next.where} />
      <StorySwipe prev={`/pribehy/${prev.id}`} next={`/pribehy/${next.id}`} />
    </>
  );
}
