"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import { Title } from "@/components/type/Title";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { keyed } from "@/lib/lines";
import { arrive } from "@/lib/motion/arrive";
import { CALM, calm } from "@/lib/motion/calm";
import { clamp, mix } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./BeforeAfter.module.css";

// Jana is a model: the scene shows one lesson, not a person of the archive.
const steps = [
  { words: ["Každý", "pátek *ven.*"], note: "Začala jednou třídou a\u00a0jednou hodinou." },
  { words: ["Ven chodí", "i další\u00a0třídy."], note: "Hodiny venku dnes Jana plánuje s\u00a0kolegy." },
];
const LAST = steps.length;
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
/** Where the scroll rests on each step, when the meadow opens and when the last words change. */
const wide = { rest: [0, 0.56, 1], open: [0.08, 0.46], turn: 0.8 };
/** A phone goes there with one swipe; the last words come after a tap. */
const phone = { rest: [0, 1, 1], open: [0.06, 0.88], turn: 2 };
/** Which part of the photograph an upright screen keeps: the teacher and the boy. */
const FOCUS = 0.27;

/*
 * Spec 045 (038) · one lesson, two places. The children sit on a flat colour
 * under the question Jana brought from Finland. "Pustit je ven": they come
 * nearer, a road opens behind the very same children and they are on a
 * meadow; then the photograph starts to move. The cut-out and the photograph
 * lie on each other to the pixel.
 */
export function BeforeAfter() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  const [step, setStep] = useState(0);

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      const { open: OPEN, turn: TURN } = parts ? phone : wide;
      host.dataset.live = "";
      const one = <T extends HTMLElement>(name: string) => host.querySelector<T>(`[data-${name}]`)!;
      const stage = one("circle-stage"), out = one("outside"), kids = one("kids"), meadow = one("meadow"), words = one("question"), video = one<HTMLVideoElement>("jana");
      const nearer = gsap.parseEase("power2.inOut");
      let shown = -1, seen = false, at = -1, trigger: ScrollTrigger | undefined;
      const draw = () => {
        const W = stage.clientWidth, H = stage.clientHeight, p = parts ? Math.max(0, at) : trigger?.progress ?? 0, opened = seg(p, OPEN[0], OPEN[1]);
        // From its place under the question to a picture over the whole screen.
        const near = nearer(clamp(opened / 0.6)), w = kids.offsetWidth, h = kids.offsetHeight, k = Math.max(W / w, H / h);
        const x = clamp(W / 2 - w * k * (W < H ? FOCUS : 0.5), W - w * k, 0), y = (H - h * k) * 0.5;
        const place = `translate(${((x - kids.offsetLeft) * near).toFixed(2)}px, ${((y - kids.offsetTop) * near).toFixed(2)}px) scale(${mix(1, k, near).toFixed(4)})`;
        kids.style.transform = meadow.style.transform = place;
        words.style.transform = near ? `translateY(calc(${(-near).toFixed(3)} * (110% + var(--head))))` : "";
        // The road opens behind them, from where they sit.
        const road = clamp((opened - 0.12) / 0.88), up = clamp(road / 0.5), over = clamp((road - 0.5) / 0.5), foot = 56;
        const top = 100 - nearer(up) * 100, far = 2 + nearer(up) * 7 + nearer(over) * 100, base = 4 + nearer(up) * 58 + nearer(over) * 60;
        out.style.clipPath = road < 1 ? `polygon(${foot - far}% ${top.toFixed(2)}%, ${foot + far}% ${top.toFixed(2)}%, ${foot + base}% 100%, ${foot - base}% 100%)` : "";
        out.style.visibility = road > 0 ? "visible" : "hidden";
        host.toggleAttribute("data-whole", road >= 1);
        const head = road > 0.6 ? "photo" : "orange";
        if (stage.dataset.head !== head) stage.dataset.head = head;
        const now = p >= TURN ? 2 : road >= 0.8 ? 1 : 0;
        if (now !== shown) { shown = now; setStep(now); }
      };
      trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => { trigger = self; draw(); },
        onRefresh: (self) => { trigger = self; draw(); },
      });
      // The meadow opens at the pace of the eye, not of the swipe (spec 047).
      const follow = (_: number, delta: number) => {
        const to = trigger!.progress;
        if (at === to) return;
        at = at < 0 || !seen ? to : calm(at, to, to, Math.min(0.05, delta / 1000), CALM.open);
        draw();
      };
      if (parts) gsap.ticker.add(follow);
      // The scene comes at a slant and lies straight when it fills the screen (spec 036).
      const settle = arrive(host, (p) => {
        const slant = 17 * (1 - gsap.parseEase("power2.in")(p));
        stage.style.clipPath = p < 1 ? `polygon(0 ${slant.toFixed(2)}%, 100% 0, 100% 100%, 0 100%)` : "";
      });
      const play = () => { if (seen && !document.hidden) void video.play().catch(() => {}); else video.pause(); };
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; play(); });
      view.observe(host);
      // The film is ready before the reader comes: opened in the middle of a scroll it would hold the page up.
      const warm = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { video.preload = "auto"; warm.disconnect(); } }, { rootMargin: "250% 0px" });
      warm.observe(host);
      document.addEventListener("visibilitychange", play);
      return () => {
        view.disconnect();
        warm.disconnect();
        document.removeEventListener("visibilitychange", play);
        video.pause();
        trigger?.kill();
        gsap.ticker.remove(follow);
        settle();
        stage.style.clipPath = "";
        stage.dataset.head = "orange";
        delete host.dataset.live;
        host.removeAttribute("data-whole");
        for (const element of [out, kids, meadow, words]) element.removeAttribute("style");
        setStep(0);
      };
    },
    { dependencies: [reduced, parts], scope: root },
  );

  // With motion the button moves the scroll, which stays the only owner of the scene.
  const next = () => {
    const host = root.current!, to = step === LAST ? 0 : step + 1;
    if (!host.hasAttribute("data-live") || (parts && to === LAST)) return setStep(to);
    scrollToPosition(host.getBoundingClientRect().top + scrollY + (host.offsetHeight - innerHeight) * (parts ? phone : wide).rest[to], reduced);
  };

  return (
    <section ref={root} className={s.circle} aria-labelledby="circle-title" data-circle data-part={reduced || undefined} data-step={step}>
      <i data-snap aria-hidden="true" className={s.rest} />
      <i data-snap aria-hidden="true" className={s.rest} />
      <i data-snap aria-hidden="true" className={s.rest} />
      <div className={s.stage} data-circle-stage data-ground="orange" data-head={reduced && step ? "photo" : "orange"}>
        <div className={s.question} data-question>
          <Title id="circle-title" wide={["Proč děti u\u00a0nás", "*tolik\u00a0sedí?*"]} tall={["Proč děti", "u\u00a0nás", "*tolik\u00a0sedí?*"]} />
          <p className={s.note} data-note>S&nbsp;touhle otázkou se Jana vrátila z&nbsp;finské školy. Učí v&nbsp;Táboře.</p>
        </div>
        {/* The steps as text; the scene below is their picture. */}
        <ol className="visually-hidden">
          {steps.map((one) => <li key={one.words[0]}>{keyed(one.words.join(" ")).plain} {one.note}</li>)}
        </ol>
        <div className={s.outside} data-outside data-on={step > 0 || undefined}>
          <div className={`${s.box} ${s.meadow}`} data-meadow><Image src="/media/placeholders/ph-class-outside.jpg" alt="Učitelka s dětmi kreslí venku na trávě" fill sizes="(max-aspect-ratio: 5/6) 380vw, 110vw" /></div>
          {!reduced && <video data-jana src="/media/story-films/jana.mp4" muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />}
          {steps.map(({ words, note }, i) => (
            <div key={note} className={s.words} data-say={i + 1} data-on={step === i + 1 || undefined} data-gone={step > i + 1 || undefined} aria-hidden="true">
              <Fit text={words.join(" ")} h={24} className={s.wide} />
              <Fit text={words[0]} h={20} className={s.tall} />
              <Fit text={words[1]} h={18} className={s.tall} />
              <p className={s.note} data-note>{note}</p>
            </div>
          ))}
        </div>
        <div className={`${s.box} ${s.kids}`} data-kids><Image src="/media/cut/deti.webp" alt="" width={1500} height={1044} sizes="(max-aspect-ratio: 5/6) 300vw, 90vw" draggable={false} /></div>
        <div className={s.go}>
          <button type="button" className={`pill ${step ? "pill--yellow" : "pill--ink"}`} onClick={next}>{["Pustit je ven", "Co bylo dál?", "Od začátku"][step]}</button>
          {step > 0 && <Link href="/pribehy">Další příběhy</Link>}
        </div>
      </div>
    </section>
  );
}
