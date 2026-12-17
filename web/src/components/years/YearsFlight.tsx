"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { yearField } from "@/content/fields";
import media from "@/content/media-images.json";
import { milestones } from "@/content/milestones";
import { photoNote } from "@/content/photo-note";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./YearsFlight.module.css";

const START = 1987;
const photos = milestones.map(({ mediaId }) => media.find(({ id }) => id === mediaId)!);
const label = (i: number) => (milestones[i].endYear ? `${milestones[i].year}–${milestones[i].endYear}` : String(milestones[i].year));
// Three depths: the bigger the photo, the faster it passes (FC Porto Memorial, spec 023).
const DEPTH = [1.0, 1.16, 1.08];

/*
 * Spec 023, homepage chapter 03: forty years fly past you. One year counter
 * stands still in the middle and runs from 1987 to 2027 with the scroll; the
 * milestones' photographs float past on both sides at different speeds, and
 * each milestone's words stand under the counter while its photo passes.
 */
export function YearsFlight() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const digits = [...host.querySelectorAll<HTMLElement>("[data-digit]")];
      const moments = [...host.querySelectorAll<HTMLElement>("[data-moment]")];
      const field = host.querySelector<HTMLElement>("[data-field]")!;
      const prints = [...host.querySelectorAll<HTMLElement>("[data-print]")];
      const smooth = gsap.parseEase("power2.inOut");
      const phone = matchMedia("(max-width: 1023px), (max-aspect-ratio: 1/1)");
      const counter = host.querySelector<HTMLElement>(`.${s.counter}`);
      const words = host.querySelector<HTMLElement>(`.${s.moments}`);
      let shown = -1;
      let wipe: Animation | undefined;
      let roll: gsap.core.Tween | undefined;
      const wheel = { year: milestones[0].year };
      // An odometer: a wheel turns only while every wheel to its right passes from 9 to 0.
      const turn = (year: number) => {
        digits.forEach((digit, d) => {
          const unit = 10 ** (digits.length - 1 - d);
          const below = year % unit;
          const carry = unit === 1 ? below % 1 : Math.max(0, below - (unit - 1));
          const value = (Math.floor(year / unit) % 10) + carry;
          digit.style.transform = `translateY(${(-value * (100 / 11)).toFixed(3)}%)`;
        });
      };
      // Phones: the photos pass behind the year's band and the words' band and are seen
      // only in the window between. A photo surfaces as it enters that window and sinks
      // as it leaves, so no thin strip of it is left along a band's edge.
      const surface = () => {
        if (!phone.matches || !counter || !words) {
          prints.forEach((print) => print.style.removeProperty("opacity"));
          return;
        }
        const top = counter.getBoundingClientRect().bottom, bottom = words.getBoundingClientRect().top;
        // A window this low (iPhone SE with Safari's bars) shows only strips: no photos then.
        const room = bottom - top >= innerHeight * 0.18;
        prints.forEach((print) => {
          if (!room) return void (print.style.opacity = "0");
          const r = print.getBoundingClientRect();
          const seen = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top)) / Math.max(1, Math.min(r.height, bottom - top));
          print.style.opacity = gsap.utils.clamp(0, 1, (seen - 0.35) / 0.3).toFixed(3);
        });
      };
      const draw = () => {
        surface();
        // A milestone is "here" while its photo crosses the middle of the screen.
        const mid = innerHeight / 2;
        const centres = prints.map((print) => { const r = print.getBoundingClientRect(); return r.top + r.height / 2; });
        let i = centres.findLastIndex((c) => c <= mid);
        let t = 0;
        if (i < 0) i = 0;
        else if (i < centres.length - 1) t = smooth(gsap.utils.clamp(0, 1, (mid - centres[i]) / (centres[i + 1] - centres[i]) * 1.6 - 0.3));
        const year = i < milestones.length - 1 ? milestones[i].year + (milestones[i + 1].year - milestones[i].year) * t : milestones[i].year;
        const now = t > 0.5 ? i + 1 : i;
        // Phones (Jakub 17. 12.): the counter never rests half-turned. It rolls
        // to the milestone's year by itself once the milestone is reached.
        if (!phone.matches) {
          roll?.kill();
          wheel.year = year;
          turn(year);
        }
        if (now !== shown) {
          const first = shown < 0;
          shown = now;
          moments.forEach((moment, k) => moment.toggleAttribute("data-here", k === now));
          // Phones: one colour for the whole chapter; the year is the only thing that changes.
          if (phone.matches) {
            roll?.kill();
            if (first) turn((wheel.year = milestones[now].year));
            else roll = gsap.to(wheel, { year: milestones[now].year, duration: 0.9, ease: "power2.inOut", onUpdate: () => turn(wheel.year) });
            return;
          }
          if (first) return void host.style.setProperty("--now", yearField(now));
          field.style.setProperty("--next", yearField(now));
          wipe?.cancel();
          const rise = (wipe = field.animate([{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 750, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards", pseudoElement: "::after" }));
          rise.finished.then(() => {
            host.style.setProperty("--now", yearField(now));
            rise.cancel();
          }, () => {});
        }
      };
      prints.forEach((print, k) => {
        gsap.fromTo(print, { y: 0 }, {
          y: () => -(DEPTH[k % 3] - 1) * (innerHeight + print.offsetHeight),
          ease: "none",
          scrollTrigger: { trigger: print, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true },
        });
      });
      const trigger = ScrollTrigger.create({ trigger: host, start: "top bottom", end: "bottom top", onUpdate: draw, onRefresh: draw });
      host.style.setProperty("--now", yearField(0));
      draw();
      return () => {
        trigger.kill();
        wipe?.cancel();
        roll?.kill();
        host.style.removeProperty("--now");
        delete host.dataset.live;
        moments.forEach((moment) => moment.removeAttribute("data-here"));
        digits.forEach((digit) => digit.removeAttribute("style"));
        prints.forEach((print) => print.style.removeProperty("opacity"));
      };
    },
    { dependencies: [reduced], scope: root },
  );

  return (
    <section ref={root} id="historie" data-section="historie" data-chapter="03" className={s.flight} aria-labelledby="flight-title">
      <div className={s.field} data-field aria-hidden="true" />
      <div className={s.stage}>
        <p className={`chapter-kicker ${s.kicker}`}>03 · Historie</p>
        <h2 id="flight-title" className={`chapter-title ${s.title}`}>40 let v&nbsp;pohybu</h2>
        <p className={s.counter} aria-hidden="true">
          {String(START).split("").map((_, d) => (
            <span key={d} className={s.wheel}>
              <span data-digit>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => <span key={k}>{n}</span>)}</span>
            </span>
          ))}
        </p>
        <ol className={s.moments}>
          {milestones.map((milestone, i) => (
            <li key={milestone.year} data-moment data-here={i === 0 || undefined}>
              <p className={s.year}>{label(i)}</p>
              <h3>{milestone.title}</h3>
              <p>{milestone.text}</p>
              <p className={s.note}>
                Zdroj: <a href={milestone.source.url}>{milestone.source.label}</a>. {photoNote(milestone.mediaId)}
              </p>
            </li>
          ))}
        </ol>
        <Link className={s.all} href="/40-let">Otoč všech 40 let</Link>
      </div>
      <div className={s.prints} aria-hidden="true">
        {photos.map((photo, i) => (
          <figure key={photo.id} className={s.print} data-print style={{ "--i": i } as CSSProperties}>
            <Image src={photo.file} alt="" fill sizes="(max-width: 1023px) 64vw, 32vw" />
          </figure>
        ))}
      </div>
    </section>
  );
}
