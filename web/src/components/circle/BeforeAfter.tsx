"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import { getStory } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { pointer } from "@/lib/motion/fit";
import { chase, clamp } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./BeforeAfter.module.css";

const story = getStory("ucitelka")!, film = storyFilm(story.id);
// Every line comes from this model story (stories, story-details, story-impact).
const steps = [
  { words: ["Hodina", "ve třídě."], note: `Jana učí na základní škole v\u00a0Táboře. Jako každý jiný den.` },
  { words: ["Každý", "pátek ven."], note: `Týden pozorovala výuku ve finské škole a\u00a0vrátila se s\u00a0jedinou otázkou: „Proč děti u\u00a0nás tolik sedí?“` },
  { words: ["Ven chodí", "i další třídy."], note: "Začala jednou třídou a\u00a0jednou hodinou. Dnes hodiny venku plánuje s\u00a0kolegy." },
];
const LAST = steps.length - 1;
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Where the scroll rests on each step, when the circle opens and when the last words change. */
const REST = [0, 0.56, 1], OPEN = [0.08, 0.46], TURN = 0.8;

/*
 * Spec 038 · one lesson, two places. The Erasmus+ manual (p. 4) sets the
 * moment as a circle into the photo of life before. Here a quiet classroom
 * stands beside its sentence and through the circle in it Jana's film already
 * plays; the scroll opens the circle over the whole screen. It follows the
 * pointer, and held down it opens at once.
 */
export function BeforeAfter() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const one = <T extends HTMLElement>(name: string) => host.querySelector<T>(`[data-${name}]`)!;
      const stage = one("circle-stage"), room = one("room"), out = one("outside"), edge = one("edge"), video = one<HTMLVideoElement>("jana");
      const open = gsap.parseEase("power2.inOut"), grow = gsap.parseEase("power3.out");
      const lens = { x: 0, y: 0, held: 0, set: false }, views = [...out.querySelectorAll<HTMLElement>("img, video")];
      let shown = -1, pressed = false, seen = false, trigger: ScrollTrigger | undefined;
      const draw = (time: number, dt: number) => {
        const box = stage.getBoundingClientRect(), W = box.width, H = box.height, p = trigger?.progress ?? 0;
        // At rest the circle lies in the picture of the classroom, away from the words.
        const cx = room.offsetLeft + room.offsetWidth / 2, cy = room.offsetTop + room.offsetHeight / 2;
        const small = Math.min(room.offsetWidth, room.offsetHeight) * 0.36;
        const free = { x: Math.max(0, room.offsetWidth / 2 - small), y: Math.max(0, room.offsetHeight / 2 - small) };
        const over = pointer.on && pointer.y > box.top && pointer.y < box.bottom && pointer.x > box.left + room.offsetLeft - 40 && pointer.y > box.top + room.offsetTop - 40;
        const x = cx + (over ? clamp(pointer.x - box.left - cx, -free.x, free.x) : Math.sin(time / 2.9) * free.x * 0.5);
        const y = cy + (over ? clamp(pointer.y - box.top - cy, -free.y, free.y) : Math.sin(time / 2.1) * free.y * 0.4);
        const k = lens.set ? chase(8, dt) : 1;
        lens.set = true;
        lens.x += (x - lens.x) * k;
        lens.y += (y - lens.y) * k;
        lens.held += ((pressed ? 1 : 0) - lens.held) * chase(pressed ? 4 : 7, dt);
        const full = Math.hypot(Math.max(lens.x, W - lens.x), Math.max(lens.y, H - lens.y)) + 4, opened = open(seg(p, OPEN[0], OPEN[1]));
        const base = small * grow(seg(1 - box.top / innerHeight, 0.55, 1)) + (full - small) * opened;
        const r = base + (full - base) * lens.held, whole = r >= full - 1;
        // Through the small circle one sees Jana, wherever the circle lies; wide open the film stands as it is.
        const scale = Math.max(W / 16, H / 9), aside = (1 - clamp(opened * 2)) * (1 - lens.held);
        const jx = (W - 16 * scale) * 0.62 + 16 * scale * 0.6, jy = (H - 9 * scale) * 0.4 + 9 * scale * 0.4;
        for (const one of views) one.style.transform = aside ? `translate(${((cx - jx) * aside).toFixed(1)}px, ${((cy - jy) * aside).toFixed(1)}px)` : "";
        out.style.clipPath = whole ? "" : `circle(${r.toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
        out.style.visibility = r > 0.5 ? "visible" : "hidden";
        edge.style.width = edge.style.height = `${(r * 2).toFixed(1)}px`;
        edge.style.transform = `translate3d(${(lens.x - r).toFixed(1)}px, ${(lens.y - r).toFixed(1)}px, 0)`;
        edge.style.visibility = r > 0.5 && !whole ? "visible" : "hidden";
        // The words of the film come once it is wide open; the small circle holds only the picture.
        host.toggleAttribute("data-wide", r > full * 0.72);
        host.toggleAttribute("data-whole", whole);
        const top = lens.held > 0.5 || opened > 0.9 ? "photo" : "orange";
        if (stage.dataset.head !== top) stage.dataset.head = top;
        const now = p >= TURN ? 2 : p >= (OPEN[0] + OPEN[1]) / 2 ? 1 : 0;
        if (now !== shown) { shown = now; setStep(now); }
      };
      trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onRefresh: (self) => { trigger = self; draw(0, 1); },
      });
      // The scene comes at a slant and lies straight when it fills the screen (spec 036).
      const settle = arrive(host, (p) => {
        const slant = 17 * (1 - gsap.parseEase("power2.in")(p));
        stage.style.clipPath = p < 1 ? `polygon(0 ${slant.toFixed(2)}%, 100% 0, 100% 100%, 0 100%)` : "";
      });
      const play = () => { if (seen && !document.hidden) void video.play().catch(() => {}); else video.pause(); };
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; play(); if (trigger) draw(gsap.ticker.time, 0.016); });
      view.observe(host);
      // The film is ready before the reader comes: opened in the middle of a scroll it would hold the page up.
      const warm = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { video.preload = "auto"; warm.disconnect(); } }, { rootMargin: "250% 0px" });
      warm.observe(host);
      document.addEventListener("visibilitychange", play);
      const tick = (time: number, delta: number) => { if (seen) draw(time, Math.min(0.034, delta / 1000)); };
      gsap.ticker.add(tick);
      // Held down, the circle opens over the whole screen; let go, it returns.
      const press = (event: PointerEvent) => { if (!event.button && !(event.target as Element).closest("a, button")) pressed = true; };
      const release = () => { pressed = false; };
      stage.addEventListener("pointerdown", press);
      addEventListener("pointerup", release);
      addEventListener("pointercancel", release);
      return () => {
        gsap.ticker.remove(tick);
        view.disconnect();
        warm.disconnect();
        document.removeEventListener("visibilitychange", play);
        video.pause();
        trigger?.kill();
        settle();
        stage.style.clipPath = "";
        stage.dataset.head = "orange";
        stage.removeEventListener("pointerdown", press);
        removeEventListener("pointerup", release);
        removeEventListener("pointercancel", release);
        delete host.dataset.live;
        host.removeAttribute("data-wide");
        host.removeAttribute("data-whole");
        for (const element of [out, edge]) element.removeAttribute("style");
        for (const element of views) element.style.transform = "";
        setStep(0);
      };
    },
    { dependencies: [reduced], scope: root },
  );

  // With motion the button moves the scroll, which stays the only owner of the scene.
  const next = () => {
    const host = root.current!, to = step === LAST ? 0 : step + 1;
    if (!host.hasAttribute("data-live")) return setStep(to);
    scrollToPosition(host.getBoundingClientRect().top + scrollY + (host.offsetHeight - innerHeight) * REST[to], reduced);
  };

  const words = (k: number) => (
    <div className={s.words} data-say={k} data-on={step === k || undefined} data-gone={step > k || undefined} aria-hidden="true">
      {k === 0 ? (
        <><Fit text={steps[0].words[0]} h={34} /><Fit text={steps[0].words[1]} h={30} /></>
      ) : (
        <><Fit text={steps[k].words.join(" ")} h={24} className={s.wide} /><Fit text={steps[k].words[0]} h={20} className={s.tall} /><Fit text={steps[k].words[1]} h={18} className={s.tall} /></>
      )}
      <p className={s.note} data-note>{steps[k].note}</p>
    </div>
  );
  return (
    <section ref={root} className={s.circle} aria-labelledby="circle-title" data-circle data-step={step}>
      <h2 id="circle-title" className="visually-hidden">Jedna hodina, dvě místa</h2>
      {/* The steps as text; the scene below is their picture. */}
      <ol className="visually-hidden">
        {steps.map((one) => <li key={one.words[0]}>{one.words.join(" ")} {one.note}</li>)}
      </ol>
      <i data-snap aria-hidden="true" className={s.rest} />
      <i data-snap aria-hidden="true" className={s.rest} />
      <i data-snap aria-hidden="true" className={s.rest} />
      <div className={s.stage} data-circle-stage data-ground="orange" data-head="orange">
        <div className={s.before}>
        {words(0)}
        <div className={s.room} data-room><Image src="/media/placeholders/ph-classroom-empty.jpg" alt="Police s knihami a květinou v prázdné třídě" fill sizes="(max-aspect-ratio: 5/6) 100vw, 42vw" /></div>
        </div>
        <div className={s.outside} data-outside data-on={step > 0 || undefined}>
          <Image src={film.poster} alt="Učitelka s dětmi kreslí venku na trávě" fill sizes="100vw" />
          {!reduced && <video data-jana src={film.large} poster={film.poster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />}
          {words(1)}
          {words(2)}
        </div>
        <i className={s.edge} data-edge aria-hidden="true" />
        <div className={s.go}>
          <button type="button" className={`pill pill--plain ${step ? "pill--yellow" : "pill--ink"}`} onClick={next}>{step === LAST ? "Od začátku" : "Co bylo dál?"}</button>
          <Link href={`/pribehy/${story.id}`}>Celý příběh Jany</Link>
          <span>Modelový příběh</span>
        </div>
      </div>
    </section>
  );
}
