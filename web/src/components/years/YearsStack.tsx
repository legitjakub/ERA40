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
import { clamp } from "@/lib/motion/math";
import { follower } from "@/lib/motion/follow";
import s from "./YearsStack.module.css";

const label = (i: number) => (milestones[i].endYear ? `${milestones[i].year}–${milestones[i].endYear}` : String(milestones[i].year));
const photo = (id: string) => media.find((item) => item.id === id)!;

/*
 * Spec 024: forty years as a stack of covers, like the editions of a
 * magazine (reference: Shopify Editions). The cover in front is the year you
 * are in; the next ones wait above it, only their spines with the year in
 * sight. The scroll lets the front cover fall away towards you and the next
 * one slides into its place. Native scroll, the stage is sticky. Spec 030: the
 * cover falls under the finger, the pile turns slowly in the room and the
 * camera drifts over the photograph in front.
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
      const pile = covers[0].parentElement!, way = follower(covers.length), lean = { x: 0, to: 0 };
      let frame = 0, last = 0, time = 0, turn = 0, seen = false;
      const draw = (at: number) => {
        covers.forEach((cover, i) => {
          // Waiting covers (d < 0) stack upwards; the leaving one (0..1) falls forward.
          const d = at - i, wait = clamp(-d, 0, 5), gone = clamp(d), seen = 1 - clamp(wait - 3.4) - clamp(clamp(d - 0.85) * 6);
          cover.style.transform = `translateY(${(gone * 120 - wait * 7.4).toFixed(3)}%) scale(${(1 - wait * 0.06).toFixed(4)}) rotateY(${turn.toFixed(3)}deg) rotateX(${(gone * -38).toFixed(3)}deg)`;
          cover.style.opacity = seen.toFixed(3);
          cover.style.visibility = seen > 0 ? "visible" : "hidden";
          // The cover in front shows its year large; its spine would say it twice.
          cover.toggleAttribute("data-front", Math.abs(at - i) < 0.5);
        });
        const text = `${String(Math.round(at) + 1).padStart(2, "0")} / ${String(covers.length).padStart(2, "0")}`;
        if (counter.textContent !== text) counter.textContent = text;
      };
      const tick = (now: number) => {
        const dt = Math.min(0.3, last ? (now - last) / 1000 : 0.016);
        last = now; time += dt;
        lean.x += (lean.to - lean.x) * Math.min(1, dt * 3);
        turn = Math.sin(time * 0.55) * 5 + lean.x * 12;
        draw(way.tick(dt, now));
        frame = seen ? requestAnimationFrame(tick) : 0;
      };
      const view = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        if (seen && !frame) { last = 0; frame = requestAnimationFrame(tick); }
      }, { rootMargin: "-1px 0px" });
      view.observe(pile);
      const move = (event: PointerEvent) => { if (event.pointerType === "mouse") lean.to = event.clientX / innerWidth - 0.5; };
      addEventListener("pointermove", move, { passive: true });
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => way.update(self.progress), onRefresh: (self) => way.update(self.progress),
      });
      way.update(trigger.progress);
      draw(way.at);
      return () => {
        cancelAnimationFrame(frame);
        view.disconnect();
        removeEventListener("pointermove", move);
        trigger.kill();
        delete host.dataset.live;
        covers.forEach((cover) => {
          cover.removeAttribute("style");
          cover.style.setProperty("--i", String(covers.indexOf(cover)));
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
                    <Image className="drift" src={picture.file} alt={picture.alt} fill sizes="(max-width: 1023px) 92vw, 46vw" />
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
