"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { StoryFilm } from "@/components/archive/StoryFilm";
import { play } from "@/components/film/Film";
import { TaleToy } from "@/components/play/TaleToy";
import { ShareButton } from "@/components/ui/ShareButton";
import type { Story } from "@/content/types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { useScene } from "@/lib/gsap/useScene";
import { openWords } from "./open";
import { TaleMap } from "./TaleMap";
import s from "./Tale.module.css";

/** The word between the asterisks of a line, and the word as it reads alone. */
const key = (line: string) => line.split("*")[1];
/** The tile reaches over the tail of a j and over the accent of a capital. */
const deep = (text: string) => `${/[gjpqy]/.test(text) ? s.deep : ""} ${/[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(text) ? s.tall : ""}`;

/** A sentence of the story: its key word lies on a tile in the colour of the part it opens. */
function Line({ line, next }: { line: string; next: string }) {
  const [before, word, after] = line.split("*");
  return <h2 className={s.line} data-in="bottom">{before}<span className={`${s.word} ${deep(word)}`} data-word data-ground={next}>{word}</span>{after}</h2>;
}

function Part({ at, ground, opens, className, head, children }: { at: number; ground: string; opens: string; className: string; head?: string; children: ReactNode }) {
  return (
    <section id={`slovo-${at}`} className={`${s.part} ${className}`} data-part={at} data-ground={ground} data-head={head ?? ground}>
      <span className={s.giant} data-giant aria-hidden="true">{opens}</span>
      {children}
    </section>
  );
}

/*
 * Spec 044 · a story in five words. The name and the key word of every
 * sentence open, one after another, into the next part of the story (open.ts);
 * at the end the five stand under each other and lead back. Every story uses
 * the same six parts, so a new one is only text, a photograph and two films.
 */
export function Tale({ story, pager }: { story: Story; pager: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), wide = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const { turns, grounds: g } = story, [src, alt, aim] = story.photo, [film, middle] = story.wide;
  const words = [story.name, ...turns.map(({ line }) => key(line))], alone = [story.name, ...turns.map(({ line, word }) => word ?? key(line))];
  const notes = [story.note, ...turns.map(({ note }) => note)];

  useScene(() => { if (!reduced && root.current) return openWords(root.current, setAt); }, { dependencies: [reduced], scope: root });
  useEffect(() => play(wide.current, at === 3 && !reduced), [at, reduced]);

  return (
    <div ref={root} className={s.tale} data-tale={story.id}>
      {/* Where one swipe on a phone comes to rest. */}
      {words.map((word, i) => <i key={word} className={s.stop} style={{ "--i": i } as CSSProperties} aria-hidden="true" />)}
      <i className={s.stop} style={{ "--i": 5 } as CSSProperties} aria-hidden="true" />
      <div className={s.stage} data-stage data-head="photo">
        <section className={`${s.part} ${s.name}`} data-part={0} data-ground="photo" data-head="photo" data-story-inside>
          <StoryFilm id={story.id} alt="" covered={at > 0} />
          <header className={s.opening} data-story-hero>
            {pager}
            <h1><span className={`${s.word} ${s.big} ${deep(story.name)}`} data-word data-ground={g[0]}>{story.name}</span><span className={s.where}><span className="visually-hidden">, </span>{story.where}</span></h1>
          </header>
        </section>

        <Part at={1} ground={g[0]} opens={words[0]} className={s.begin}>
          <div className={s.photo} data-in="left"><Image src={`/media/placeholders/${src}.jpg`} alt={alt} fill sizes="(max-aspect-ratio: 1/1) 100vw, 46vw" style={{ objectPosition: aim }} /></div>
          <div className={s.words}><Line line={turns[0].line} next={g[1]} /><p className={s.text} data-in="bottom">{turns[0].text}</p></div>
        </Part>

        <Part at={2} ground={g[1]} opens={words[1]} className={s.hard}>
          <Line line={turns[1].line} next={g[2]} />
          <TaleToy id={story.id} ask={story.play.ask} end={story.play.end} on={at === 2 || reduced}><p className={s.text} data-in="bottom">{turns[1].text}</p></TaleToy>
        </Part>

        <Part at={3} ground={g[2]} opens={words[2]} className={s.turn} head="photo">
          <div className={s.film} data-in="top">
            <Image src={`/media/${film}.jpg`} alt="" fill sizes="(max-aspect-ratio: 1/1) 200vw, 100vw" style={{ objectPosition: middle }} />
            {!reduced && <video ref={wide} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} style={{ objectPosition: middle }}><source src={`/media/${film}-s.mp4`} media="(max-width: 767px)" type="video/mp4" /><source src={`/media/${film}.mp4`} type="video/mp4" /></video>}
          </div>
          <div className={s.band}><Line line={turns[2].line} next={g[3]} /><p className={s.text} data-in="bottom">{turns[2].text}</p></div>
        </Part>

        <Part at={4} ground={g[3]} opens={words[3]} className={s.led}>
          <div className={s.map} data-in="right"><TaleMap codes={story.countries} on={at >= 4 || reduced} /></div>
          <div className={s.words}><Line line={turns[3].line} next={g[4]} /><p className={s.text} data-in="bottom">{turns[3].text}</p></div>
        </Part>

        <Part at={5} ground={g[4]} opens={words[4]} className={s.five} head={g[0]}>
          <h2 className="visually-hidden">Celý příběh v&nbsp;pěti slovech</h2>
          <ol className={s.list}>
            {alone.map((word, i) => (
              <li key={word} data-ground={g[i]} data-in={i % 2 ? "right" : "left"}>
                <a href={i ? `#slovo-${i}` : "#main"} data-to={i}><b className={deep(word)}>{word}</b><span>{notes[i]}</span></a>
              </li>
            ))}
          </ol>
          <div className={s.end} data-ground="ink" data-in="bottom">
            <p className={s.actions}><Link className="pill pill--yellow" href="/zapojte-se#pribeh">Přidat svůj příběh</Link><ShareButton className="pill pill--ghost" title={`${story.name}: příběh v\u00a0pěti slovech`} label="Sdílet příběh" /></p>
          </div>
        </Part>
      </div>
    </div>
  );
}
