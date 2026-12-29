"use client";

import Image from "next/image";
import { useRef } from "react";
import { things } from "@/components/suitcase/things";
import { Fit } from "@/components/type/Fit";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { storyScene } from "@/content/story-grounds";
import { evenLines } from "@/lib/lines";
import { arrive } from "@/lib/motion/arrive";
import { pointer } from "@/lib/motion/fit";
import { chase, clamp } from "@/lib/motion/math";
import s from "./StoryWords.module.css";

/*
 * Spec 037 · the story in its own colour. The quote comes as one pile of words
 * and spreads into lines as the scene arrives; under it lies the thing from
 * the suitcase. It gives way to a hand and turns over on a tap.
 */
export function StoryWords({ id, ground, quote, lead, body }: { id: string; ground: string; quote: string; lead: string; body: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const thing = things[id], [src, alt, aim] = storyScene(id);

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const scene = host.querySelector<HTMLElement>("[data-quote]")!, object = host.querySelector<HTMLElement>("[data-thing] > span");
      const rows = [...scene.querySelectorAll<HTMLElement>("[data-lines] > *")], ease = gsap.parseEase("power2.out");
      const settle = arrive(scene, (p) => {
        const left = 1 - ease(clamp((p - 0.3) / 0.68));
        for (const row of rows) row.style.translate = left > 0 ? `0 ${(-(row.offsetTop - (row.parentElement!.firstElementChild as HTMLElement).offsetTop) * 0.78 * left).toFixed(1)}px` : "";
      });
      // The photograph slides in from its edge as the text arrives.
      const photo = host.querySelector<HTMLElement>("[data-photo]")!;
      const slide = arrive(photo, (p) => { const left = 1 - ease(clamp((p - 0.05) / 0.6)); photo.style.setProperty("--in", left > 0 ? `${(-100 * left).toFixed(2)}%` : "0%"); });
      const undo = () => { settle(); slide(); photo.style.removeProperty("--in"); for (const row of rows) row.style.translate = ""; };
      if (!object) return undo;
      const at = { x: 0, y: 0, turn: 0 };
      const tick = (_: number, delta: number) => {
        const box = object.parentElement!.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) return;
        const dx = box.left + box.width / 2 - pointer.x, dy = box.top + box.height / 2 - pointer.y, far = Math.hypot(dx, dy) || 1;
        const near = pointer.on ? clamp(1 - far / (box.width * 0.72)) : 0, k = chase(near ? 8 : 4, Math.min(0.034, delta / 1000));
        const roll = ((box.top + box.height / 2) / innerHeight - 0.5) * 18;
        at.x += ((dx / far) * near * box.width * 0.34 - at.x) * k;
        at.y += ((dy / far) * near * box.width * 0.34 - at.y) * k;
        at.turn += (roll + near * (dx < 0 ? -34 : 34) - at.turn) * k;
        object.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${at.turn.toFixed(2)}deg)`;
      };
      gsap.ticker.add(tick);
      return () => { undo(); gsap.ticker.remove(tick); object.style.transform = ""; };
    },
    { dependencies: [reduced], scope: root },
  );

  return (
    <div ref={root} className={s.words} data-ground={ground} data-head={ground} data-story-text>
      <section className={s.quote} data-quote>
        <blockquote className="visually-hidden">„{quote}“</blockquote>
        <div className={s.wide} data-lines>{evenLines(quote, 3).map((line) => <Fit key={line} text={line} h={22} />)}</div>
        <div className={s.tall} data-lines>{evenLines(quote, 5).map((line) => <Fit key={line} text={line} h={12} />)}</div>
        <div className={s.rest}>
          <p className={s.lead}>{lead}</p>
          {thing && (
            <button type="button" className={s.thing} data-thing aria-label={`${thing.name}: otočit`} onClick={(event) => {
              if (!reduced) event.currentTarget.querySelector("svg")!.animate([{ transform: "none" }, { transform: "translateY(-14%) rotate(200deg)", offset: 0.5 }, { transform: "rotate(360deg)" }], { duration: 760, easing: "cubic-bezier(.4,0,.3,1)" });
            }}>
              <span><svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: thing.art }} /></span>
            </button>
          )}
        </div>
      </section>
      <section className={s.text}>
        <div className={s.photo} data-photo><Image src={`/media/placeholders/${src}.jpg`} alt={alt} fill sizes="(max-width: 767px) 100vw, 46vw" style={{ objectPosition: aim }} /></div>
        <div className={s.body}>
          {body.map((paragraph) => <p key={paragraph.slice(0, 24)}>{paragraph}</p>)}
          <p className={s.model}>Postava, jméno i&nbsp;citace jsou modelové. Záběry jsou ilustrační a&nbsp;neukazují skutečného účastníka.</p>
        </div>
      </section>
    </div>
  );
}
