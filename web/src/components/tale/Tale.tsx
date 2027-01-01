"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { StoryFilm } from "@/components/archive/StoryFilm";
import { play } from "@/components/film/Film";
import { TaleToy } from "@/components/play/TaleToy";
import { ShareButton } from "@/components/ui/ShareButton";
import { key, wordsOf } from "@/content/stories";
import { photoFile } from "@/content/story-films";
import type { Story, Turn } from "@/content/types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { inWords } from "@/lib/czech";
import { useScene } from "@/lib/gsap/useScene";
import { openWords } from "./open";
import { TaleMap } from "./TaleMap";
import s from "./Tale.module.css";

/** The tile reaches over the tail of a j and over the accent of a capital. */
const deep = (text: string) => `${/[gjpqy]/.test(text) ? s.deep : ""} ${/[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(text) ? s.tall : ""}`;

/** A sentence of the story: its key word lies on a tile in the colour of the part it opens. A quote says whose it is. */
function Line({ line, by, next }: { line: string; by?: string; next: string }) {
  const [before, word, rest] = line.split("*"), [dot] = rest.match(/^[.,!?]*/)!, after = rest.slice(dot.length);
  const tile = <span className={s.whole}><span className={`${s.word} ${deep(word)}`} data-word data-ground={next}>{word}</span>{dot}</span>;
  if (!by) return <h2 className={s.line} data-in="bottom">{before}{tile}{after}</h2>;
  return <h2 className={s.line} data-in="bottom">„{before}{tile}{after}“<span className={s.by}><span className="visually-hidden">: </span>{by}</span></h2>;
}

function Part({ at, ground, opens, className, head, children }: { at: number; ground: string; opens: string; className: string; head?: string; children: ReactNode }) {
  return (
    <section id={`slovo-${at}`} className={`${s.part} ${className}`} data-part={at} data-ground={ground} data-head={head ?? ground}>
      <span className={s.giant} data-giant aria-hidden="true">{opens}</span>
      {children}
    </section>
  );
}

/** The film of a sentence plays only while its part is open. One with a `voice` runs silent like the others until the visitor asks to hear it: then from its beginning, once, with captions. */
function Wide({ film: [src, aim], voice, on, reduced, says, tells }: { film: [string, string]; voice?: true; on: boolean; reduced: boolean; says: ReactNode; tells: ReactNode }) {
  const video = useRef<HTMLVideoElement>(null), style = { objectPosition: aim }, [aloud, setAloud] = useState(false);
  useEffect(() => play(video.current, on && (aloud || !reduced)), [on, reduced, aloud]);
  const hear = () => {
    if (!aloud && video.current) video.current.currentTime = 0;
    setAloud(!aloud);
  };
  return (
    <>
    <div className={s.film} data-in="top">
      <Image src={`/media/${src}.jpg`} alt="" fill sizes="(max-aspect-ratio: 1/1) 200vw, 100vw" style={style} />
      {(voice || !reduced) && (
        <video ref={video} muted={!aloud} loop={!aloud} onPause={() => setAloud(false)} playsInline preload="none" aria-hidden={!aloud} tabIndex={-1} style={style}>
          <source src={`/media/${src}-s.mp4`} media="(max-width: 767px)" type="video/mp4" /><source src={`/media/${src}.mp4`} type="video/mp4" />
          {aloud && <track kind="captions" src={`/media/${src}.vtt`} srcLang="cs" default />}
        </video>
      )}
    </div>
    <div className={s.band}>{says}<div>{tells}{voice && <p className={s.hear} data-in="bottom"><button type="button" className="pill pill--ghost" onClick={hear}>{aloud ? "Ztlumit" : "Pustit se zvukem"}</button></p>}</div></div>
    </>
  );
}

/** One sentence and what stands beside it: a photograph, something to do, a film or a map. */
function Sentence({ turn: { ground, line, by, text, beside }, at, id, next, opens, now, reduced }: { turn: Turn; at: number; id: string; next: string; opens: string; now: number; reduced: boolean }) {
  const says = <Line line={line} by={by} next={next} />, tells = <p className={s.text} data-in="bottom">{text}</p>, part = { at, ground, opens };
  if ("photo" in beside) {
    const [src, alt, aim] = beside.photo;
    return (
      <Part {...part} className={s.begin}>
        <div className={s.photo} data-in="left"><Image src={photoFile(src)} alt={alt} fill sizes="(max-aspect-ratio: 1/1) 100vw, 46vw" style={{ objectPosition: aim }} /></div>
        <div className={s.words}>{says}{tells}</div>
      </Part>
    );
  }
  if ("play" in beside) return <Part {...part} className={s.hard}>{says}<TaleToy id={id} play={beside.play} on={now === at || reduced}>{tells}</TaleToy></Part>;
  if ("film" in beside) return <Part {...part} className={s.turn} head="photo"><Wide {...beside} on={now === at} reduced={reduced} says={says} tells={tells} /></Part>;
  return (
    <Part {...part} className={s.led}>
      <div className={s.map} data-in="right"><TaleMap codes={beside.map} on={now >= at || reduced} /></div>
      <div className={s.words}>{says}{tells}</div>
    </Part>
  );
}

/*
 * Spec 044 · a story in a few words. The name and the key word of every
 * sentence open, one after another, into the next part of the story (open.ts);
 * at the end the words stand under each other and lead back. Spec 048: how
 * many sentences there are and what stands beside each is up to the story.
 */
export function Tale({ story, pager }: { story: Story; pager: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const { turns } = story, last = turns.length + 1, grounds = [...turns.map(({ ground }) => ground), story.end];
  const words = [story.name, ...turns.map(({ line }) => key(line))], alone = wordsOf(story), notes = [story.note, ...turns.map(({ note }) => note)];

  useScene(() => { if (!reduced && root.current) return openWords(root.current, setAt); }, { dependencies: [reduced], scope: root });

  return (
    <div ref={root} className={s.tale} data-tale={story.id} style={{ "--parts": last } as CSSProperties}>
      {/* Where one swipe on a phone comes to rest. */}
      {Array.from({ length: last + 1 }, (_, i) => <i key={i} className={s.stop} style={{ "--i": i } as CSSProperties} aria-hidden="true" />)}
      <div className={s.stage} data-stage data-head="photo">
        <section className={`${s.part} ${s.name}`} data-part={0} data-ground="photo" data-head="photo" data-story-inside>
          <StoryFilm id={story.id} alt="" sound={story.sound} covered={at > 0} />
          <header className={s.opening} data-story-hero>
            {pager}
            <h1><span className={`${s.word} ${s.big} ${deep(story.name)}`} data-word data-ground={grounds[0]}>{story.name}</span><span className={s.who}><span className="visually-hidden">: </span>{story.who}</span><span className={s.where}><span className="visually-hidden">, </span>{[story.where, story.when].filter(Boolean).join(", ")}</span></h1>
          </header>
        </section>

        {turns.map((turn, i) => <Sentence key={turn.line} turn={turn} at={i + 1} id={story.id} next={grounds[i + 1]} opens={words[i]} now={at} reduced={reduced} />)}

        <Part at={last} ground={story.end} opens={words[last - 1]} className={s.five} head={grounds[0]}>
          <h2 className="visually-hidden">Celý příběh {inWords(last)}</h2>
          <ol className={s.list}>
            {alone.map((word, i) => (
              <li key={i} data-ground={grounds[i]} data-in={i % 2 ? "right" : "left"}>
                <a href={i ? `#slovo-${i}` : "#main"} data-to={i}><b className={deep(word)}>{word}</b><span>{notes[i]}</span></a>
              </li>
            ))}
          </ol>
          <div className={s.end} data-ground="ink" data-in="bottom">
            <p className={s.back}>Každé slovo tě vrátí ke své části příběhu.</p>
            <p className={s.actions}><Link className="pill pill--yellow" href="/zapojte-se#pribeh">Přidat svůj příběh</Link><ShareButton className="pill pill--ghost" title={`${story.name}: příběh ${inWords(last)}`} label="Sdílet odkaz" /></p>
          </div>
        </Part>
      </div>
    </div>
  );
}
