import Image from "next/image";
import Link from "next/link";
import { Fit } from "@/components/type/Fit";
import { ShareButton } from "@/components/ui/ShareButton";
import { storyImpact } from "@/content/story-impact";
import { stories } from "@/content/stories";
import type { Story } from "@/content/types";
import s from "./StoryOnward.module.css";

/** Spec 034 in the scene of spec 037: what goes on, on a photograph from edge to edge. */
export function StoryOnward({ story }: { story: Story }) {
  const impact = storyImpact(story);
  const related = impact ? stories.filter((other) => other.id !== story.id && storyImpact(other)?.themes.some((theme) => impact.themes.includes(theme))).slice(0, 2) : [];
  return (
    <section className={`scene ${s.onward}`} data-story-onward data-ground="photo" data-head="photo" aria-labelledby="onward-title">
      <Image className={`drift ${s.photo}`} src={`/media/stories/${story.id}.jpg`} alt="" fill sizes="100vw" />
      <h2 id="onward-title" className="visually-hidden">Co pokračuje dál</h2>
      <div className={s.wide}><Fit text="Co pokračuje dál" h={26} /></div>
      <div className={s.tall}><Fit text="Co pokračuje" h={15} /><Fit text="dál" h={20} cap /></div>
      <div className={s.words}>
        {impact && (
          <div>
            <p className={s.summary}>{impact.summary}</p>
            <p className={s.next} data-onward><strong>Dál:</strong> {impact.onward}</p>
          </div>
        )}
        <div>
          <p className={s.actions}>
            <Link className="pill pill--yellow" href="/zapojte-se#pribeh">Přidat svůj příběh</Link>
            <ShareButton className="pill pill--ghost" title={`${story.name}, ${story.from} – ${story.to}`} label="Sdílet příběh" />
          </p>
          {related.length > 0 && (
            <p className={s.links} role="group" aria-label="Příběhy s podobným tématem">
              {related.map(({ id, name, to }) => <Link key={id} href={`/pribehy/${id}`}>{name}, {to}</Link>)}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
