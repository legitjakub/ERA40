"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import media from "@/content/media-images.json";
import { milestones } from "@/content/milestones";
import { photoNote } from "@/content/photo-note";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { scrollToPosition } from "@/lib/motion/scroll";
import { sceneSteps } from "@/lib/motion/steps";
import s from "./YearsStack.module.css";

const label = (i: number) => (milestones[i].endYear ? `${milestones[i].year}–${milestones[i].endYear}` : String(milestones[i].year));
const photo = (id: string) => media.find((item) => item.id === id)!;

/*
 * Spec 024: forty years as a stack of covers, like the editions of a
 * magazine (reference: Shopify Editions). The cover in front is the year you
 * are in; the next ones wait above it, only their spines with the year in
 * sight. The scroll lets the front cover fall away towards you and the next
 * one slides into its place. Native scroll, the stage is sticky.
 */
export function YearsStack() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const covers = [...host.querySelectorAll<HTMLElement>("[data-cover]")];
      const counter = host.querySelector<HTMLElement>("[data-now]")!;
      const draw = (progress: number) => {
        const at = progress * (covers.length - 1);
        covers.forEach((cover, i) => {
          cover.style.setProperty("--d", (at - i).toFixed(4));
          // The cover in front shows its year large; its spine would say it twice.
          cover.toggleAttribute("data-front", Math.abs(at - i) < 0.5);
        });
        counter.textContent = `${String(Math.round(at) + 1).padStart(2, "0")} / ${String(covers.length).padStart(2, "0")}`;
      };
      // The scroll picks the cover, it then falls away in time (lib/motion/steps).
      const steps = sceneSteps(covers.length, draw, 0.8);
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => steps.update(self.progress), onRefresh: (self) => steps.update(self.progress, true),
      });
      steps.update(trigger.progress);
      return () => {
        steps.kill();
        trigger.kill();
        delete host.dataset.live;
        covers.forEach((cover) => {
          cover.style.removeProperty("--d");
          cover.removeAttribute("data-front");
        });
      };
    },
    { dependencies: [reduced], scope: root },
  );

  // The buttons move the scroll, so the scroll stays the only owner.
  const go = (step: number) => {
    const host = root.current;
    if (!host) return;
    const span = host.offsetHeight - innerHeight, count = milestones.length - 1;
    const now = Math.round(((scrollY - host.offsetTop) / span) * count);
    const next = Math.max(0, Math.min(count, now + step));
    scrollToPosition(host.offsetTop + (span * next) / count + 1, reduced);
  };

  return (
    <section ref={root} className={s.stack} aria-labelledby="stack-title" style={{ "--n": milestones.length } as CSSProperties}>
      <div className={s.stage}>
        <header className={s.head}>
          <h1 id="stack-title" className={s.title}>40 let v&nbsp;pohybu</h1>
          <p className={s.lead}>Sedm milníků jako sedm obálek. Posouvej a&nbsp;listuj časem.</p>
          <div className={s.controls}>
            <button type="button" className={s.arrow} aria-label="Předchozí milník" onClick={() => go(-1)}>↑</button>
            <button type="button" className={s.arrow} aria-label="Další milník" onClick={() => go(1)}>↓</button>
            <span className={s.now} data-now aria-hidden="true">01 / {String(milestones.length).padStart(2, "0")}</span>
          </div>
        </header>
        <ol className={s.covers}>
          {milestones.map((milestone, i) => {
            const picture = photo(milestone.mediaId);
            return (
              <li key={milestone.year} data-cover className={s.cover} style={{ "--i": i } as CSSProperties}>
                <article>
                  <p className={s.spine} aria-hidden="true">
                    <b>{label(i)}</b>
                  </p>
                  <figure className={s.picture}>
                    <Image src={picture.file} alt={picture.alt} fill sizes="(max-width: 1023px) 92vw, 46vw" />
                  </figure>
                  <div className={s.words}>
                    <p className={s.year}>{label(i)}</p>
                    <h2>{milestone.title}</h2>
                    <p>{milestone.text}</p>
                    <p className={s.note}>
                      {photoNote(milestone.mediaId)} Zdroj: <a href={milestone.source.url}>{milestone.source.label}</a>.
                    </p>
                    {milestone.action && <Link className={s.action} href={milestone.action.href}>{milestone.action.label}</Link>}
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
      {milestones.map((milestone, k) => <i key={milestone.year} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
