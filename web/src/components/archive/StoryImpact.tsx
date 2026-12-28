import Link from "next/link";
import type { Story } from "@/content/types";
import { storyImpact } from "@/content/story-impact";
import { stories } from "@/content/stories";
import s from "./StoryImpact.module.css";

export function StoryImpact({ story, large = false }: { story: Story; large?: boolean }) {
  const impact = storyImpact(story);
  if (!impact) return null;
  const related = stories
    .filter((other) => other.id !== story.id && storyImpact(other)?.themes.some((theme) => impact.themes.includes(theme)))
    .slice(0, 2);
  return (
    <aside className={s.impact} data-large={large || undefined} aria-label="Pokračování příběhu">
      <p className={s.label}>Co pokračuje dál</p>
      <p className={s.summary}>{impact.summary}</p>
      <p className={s.onward} data-onward><strong>Dál:</strong> {impact.onward}</p>
      {related.length > 0 && (
        <div className={s.links} role="group" aria-label="Příběhy s podobným tématem">
          {related.map(({ id, name, to }) => (
            <Link key={id} href={`/pribehy/${id}`}>{name}, {to}</Link>
          ))}
        </div>
      )}
    </aside>
  );
}
