"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { getStory } from "@/content/stories";
import { storyFilm } from "@/content/story-films";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { wave } from "@/lib/dots";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { scrollToPosition } from "@/lib/motion/scroll";
import { follower } from "@/lib/motion/follow";
import s from "./ImpactChain.module.css";

const story = getStory("ucitelka")!;
const film = storyFilm(story.id);
// Every sentence comes from this model story (stories, story-details, story-impact).
const steps = [
  { word: "Zážitek", text: "Týden ve finské škole. Počítalo se, diskutovalo a hledala se slova pro věci venku." },
  { word: "Zkušenost", text: `„${story.quote}“` },
  { word: "Změna", text: "Doma vzala jednu třídu na hodinu ven. Další pátek to zkusila znovu." },
  { word: "Dopad", text: "Dnes učí venku každý pátek. Jedna cesta tak změnila i dny dětem, které nikam nejely." },
];
const FACE = 0.38; // how high in the film the faces are

/** The film's window in each step: centre and size as parts of the screen, or a circle. */
type Frame = { cx: number; cy: number; w: number; h: number; round: number; zoom: number; reach: number };
const FULL: Frame = { cx: 0.5, cy: 0.5, w: 1, h: 1, round: 0, zoom: 1, reach: 0 };
const frame = (W: number, H: number, wide: boolean): Frame[] => {
  // Circles are measured by the shorter side, so they stay round.
  const disc = (cx: number, cy: number, size: number, zoom: number, reach: number): Frame => {
    const d = Math.min(W, H) * size;
    return { cx, cy, w: d / W, h: d / H, round: 1, zoom, reach };
  };
  return wide
    ? [FULL, { cx: 0.25, cy: 0.545, w: 0.38, h: 0.79, round: 0, zoom: 1, reach: 0 }, disc(0.72, 0.55, 0.52, 0.72, 0.2), disc(0.72, 0.55, 0.2, 0.42, 1)]
    : [FULL, { cx: 0.5, cy: 0.355, w: 0.88, h: 0.46, round: 0, zoom: 1, reach: 0 }, disc(0.5, 0.36, 0.66, 0.66, 0.15), disc(0.5, 0.68, 0.24, 0.34, 1)];
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/*
 * Spec 022, since spec 029 with a wave: one experience in four steps, because
 * the value of a journey starts after the return. One film, one window: it
 * narrows, becomes one person, and what she brought back spreads to everyone
 * around her, the same dots that are people in the numbers.
 */
export function ImpactChain() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-chain-stage]")!;
      const box = host.querySelector<HTMLElement>("[data-chain-film]")!;
      const view = box.firstElementChild as HTMLElement;
      const canvas = host.querySelector("canvas")!, context = canvas.getContext("2d")!;
      const words = [...host.querySelectorAll<HTMLElement>("li")];
      const smooth = gsap.parseEase("power2.inOut");
      let people = { cx: 0, cy: 0, inner: 0, reach: 0 }, blocked: DOMRect | null = null, loop = 0, seen = false, size = "";
      const crowd = (time: number) => {
        wave(context, stage.clientWidth, stage.clientHeight, people.cx, people.cy, people.inner, people.reach, time / 1000, blocked ? [blocked] : []);
        loop = seen && people.reach > 0.01 ? requestAnimationFrame(crowd) : 0;
      };
      const draw = (progress: number) => {
        const W = stage.clientWidth, H = stage.clientHeight, wide = W > H;
        const ratio = Math.min(2, devicePixelRatio || 1);
        if (size !== `${W}/${H}/${ratio}`) {
          size = `${W}/${H}/${ratio}`;
          canvas.width = W * ratio; canvas.height = H * ratio;
          context.setTransform(ratio, 0, 0, ratio, 0, 0);
        }
        const frames = frame(W, H, wide), at = progress * (steps.length - 1), i = Math.min(steps.length - 2, Math.floor(at));
        // Each step rests for half of its scroll.
        const t = smooth(gsap.utils.clamp(0, 1, (at - i - 0.25) / 0.5)), now = i + t, a = frames[i], b = frames[i + 1];
        const cx = mix(a.cx, b.cx, t) * W, cy = mix(a.cy, b.cy, t) * H, w = mix(a.w, b.w, t) * W, h = mix(a.h, b.h, t) * H;
        const left = cx - w / 2, top = cy - h / 2, card = now > 0.02 ? Math.min(28, now * 60) : 0;
        const round = mix(card, Math.min(w, h) / 2, mix(a.round, b.round, t));
        box.style.clipPath = `inset(${top.toFixed(1)}px ${(W - left - w).toFixed(1)}px ${(H - top - h).toFixed(1)}px ${left.toFixed(1)}px round ${round.toFixed(1)}px)`;
        // What matters in the picture stays in the middle of the window.
        const VW = view.offsetWidth, zoom = mix(a.zoom, b.zoom, t), filmWidth = Math.max(VW, (H * 16) / 9);
        const faceX = VW / 2 + (film.focus - 0.5) * filmWidth, aimed = Math.min(1, now);
        const x = gsap.utils.clamp(left + w - VW * zoom, left, mix((W - VW) / 2, cx - faceX * zoom, aimed));
        const y = gsap.utils.clamp(top + h - H * zoom, top, mix(0, cy - FACE * H * zoom, aimed));
        view.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${zoom.toFixed(4)})`;
        box.style.setProperty("--shade", String(Math.max(0, 1 - now * 2)));
        words.forEach((word, k) => {
          // Words come only once the window has cleared their place.
          const shown = gsap.utils.clamp(0, 1, 1 - (Math.abs(now - k) - 0.02) * 14);
          word.style.opacity = shown.toFixed(3);
          word.toggleAttribute("data-on", shown > 0.5);
          // Hidden, not only transparent: Safari on the iPhone kept faded
          // words of earlier steps painted under the current one.
          word.style.visibility = shown > 0 ? "visible" : "hidden";
          if (shown > 0) word.style.transform = `translateY(${((k - now) * 60).toFixed(1)}px)`;
        });
        // The box the words will stand in, without their own small movement.
        const li = words[now > 2.5 ? 3 : 2];
        blocked = new DOMRect(li.offsetLeft, li.offsetTop, li.offsetWidth, li.offsetHeight);
        people = { cx, cy, inner: Math.min(w, h) / 2, reach: mix(a.reach, b.reach, t) };
        if (people.reach > 0.01 && seen) loop ||= requestAnimationFrame(crowd);
        else if (people.reach <= 0.01) context.clearRect(0, 0, W, H);
      };
      // The window closes under the finger and finishes by itself (lib/motion/follow).
      const way = follower(steps.length);
      let run = 0, last = 0, drawn = -1;
      const tick = (now: number) => {
        const at = way.tick(Math.min(0.3, last ? (now - last) / 1000 : 0.016), now);
        last = now;
        if (at !== drawn) draw((drawn = at) / (steps.length - 1));
        run = seen ? requestAnimationFrame(tick) : 0;
      };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => way.update(self.progress),
        onRefresh: (self) => { way.update(self.progress); draw(way.at / (steps.length - 1)); },
      });
      way.update(trigger.progress);
      draw(way.at / (steps.length - 1));
      const observer = new IntersectionObserver(([entry]) => {
        seen = entry.isIntersecting;
        if (seen && people.reach > 0.01) loop ||= requestAnimationFrame(crowd);
        if (seen) { last = 0; run ||= requestAnimationFrame(tick); }
      }, { rootMargin: "-1px 0px" });
      observer.observe(stage);
      return () => {
        cancelAnimationFrame(run);
        trigger.kill();
        observer.disconnect();
        cancelAnimationFrame(loop);
        delete host.dataset.live;
        for (const element of [stage, box, view, ...words]) element.removeAttribute("style");
        for (const word of words) word.removeAttribute("data-on");
      };
    },
    { dependencies: [reduced], scope: root },
  );

  useEffect(() => {
    const element = video.current;
    if (!element || reduced) return;
    let seen = false;
    const update = () => {
      if (seen && !document.hidden) void element.play().catch(() => {});
      else element.pause();
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      element.pause();
    };
  }, [reduced]);

  // A keyboard must never land on a link that cannot be seen.
  function reveal() {
    const host = root.current;
    if (!host?.hasAttribute("data-live") || host.querySelector("li:last-child[data-on]")) return;
    scrollToPosition(host.getBoundingClientRect().bottom + scrollY - innerHeight, reduced);
  }

  return (
    <section ref={root} className={s.chain} aria-label="Jedna zkušenost ve čtyřech krocích" data-chain>
      <div className={s.stage} data-chain-stage>
        <canvas className={s.people} aria-hidden="true" />
        <div className={s.film} data-chain-film>
          <div className={s.view}>
            <Image src={film.poster} alt="" fill sizes="100vw" />
            <video ref={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1}>
              <source src={film.small} media="(max-width: 767px)" type="video/mp4" />
              <source src={film.large} type="video/mp4" />
            </video>
          </div>
        </div>
        <ol className={s.steps}>
          {steps.map(({ word, text }, i) => (
            <li key={word}>
              <h3>{word}</h3>
              <p>{text}</p>
              {i === 0 && <p className={s.model}>{story.name}, {story.from} – {story.to}. Modelový příběh, ilustrační záběr.</p>}
              {i === 3 && <Link href={`/pribehy/${story.id}`} onFocus={reveal}>Celý příběh</Link>}
            </li>
          ))}
        </ol>
      </div>
      {steps.map((step, k) => <i key={step.word} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
