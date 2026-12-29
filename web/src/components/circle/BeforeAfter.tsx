"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import { getStory } from "@/content/stories";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { pointer } from "@/lib/motion/fit";
import { arrive } from "@/lib/motion/arrive";
import { chase, clamp } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./BeforeAfter.module.css";

const story = getStory("ucitelka")!;
// Every line comes from this model story (stories, story-details, story-impact).
const steps = [
  { kicker: "Předtím.", words: ["Hodina", "ve třídě."], note: `${story.name} učí na základní škole v\u00a0Táboře.`, photo: "/media/placeholders/ph-classroom.jpg", alt: "Učitelka a žák u glóbu ve třídě" },
  { kicker: `Týden v ${story.to}.`, words: ["Hodina", "venku."], note: `„Proč děti u\u00a0nás tolik sedí?“ Job shadowing ve finské škole, ${story.year}.`, photo: "/media/placeholders/ph-pottery.jpg", alt: "Výuka venku, učitelka se směje" },
  { kicker: "Po návratu.", words: ["Každý", "pátek ven."], note: "Začala jednou třídou a\u00a0jednou hodinou.", photo: `/media/stories/${story.id}.jpg`, alt: "Učitelka s dětmi při výuce venku na trávě" },
  { kicker: "Dál.", words: ["Ven i další", "třídy."], note: "Hodiny venku plánuje s\u00a0kolegy. Modelový příběh, fotografie jsou ilustrační.", photo: "/media/placeholders/ph-team-table.jpg", alt: "Kolegové spolu plánují hodinu nad papíry" },
];
const LAST = steps.length - 1;
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

/*
 * Spec 035 · one lesson, four places. The Erasmus+ manual (p. 4) sets the
 * moment as a circle into the photo of life before; here the circle changes
 * the words as well: in the classroom, outside, every Friday, other classes
 * too. The scroll opens it three times (specs 033 and 034: hold, open with
 * power2.inOut, hold), it follows the pointer, and held down it opens at once.
 */
const OPEN: { a: [number, number]; o: [number, number] }[] = [
  { a: [-0.1, 0], o: [0.1, 0.3] },
  { a: [0.37, 0.43], o: [0.46, 0.64] },
  { a: [0.7, 0.75], o: [0.78, 0.94] },
];
/** Where the scroll rests on each step. */
const REST = [0, 0.335, 0.67, 1];
const MIDS = OPEN.map(({ o }) => (o[0] + o[1]) / 2);

export function BeforeAfter() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-circle-stage]")!;
      const layers = [...stage.querySelectorAll<HTMLElement>("[data-layer]")], edge = stage.querySelector<HTMLElement>("[data-edge]")!;
      const upright = matchMedia("(max-width: 559px), (max-aspect-ratio: 5/6)");
      const grow = gsap.parseEase("power3.out"), open = gsap.parseEase("power2.inOut");
      const lens = { x: stage.clientWidth * 0.62, y: stage.clientHeight * 0.5, held: 0 };
      let shown = -1, pressed = false, trigger: ScrollTrigger | undefined;
      const draw = (time: number, dt: number) => {
        const box = stage.getBoundingClientRect(), W = box.width, H = box.height, p = trigger?.progress ?? 0, tall = upright.matches;
        const over = pointer.on && pointer.y > box.top && pointer.y < box.bottom;
        const x = over ? pointer.x - box.left : W * (0.58 + Math.sin(time / 2.9) * 0.2);
        const y = over ? pointer.y - box.top : H * (0.5 + Math.sin(time / 2.1) * 0.1);
        const k = chase(8, dt);
        lens.x += (x - lens.x) * k;
        lens.y += (y - lens.y) * k;
        lens.held += ((pressed ? 1 : 0) - lens.held) * chase(pressed ? 4 : 7, dt);
        const small = Math.min(W, H) * (tall ? 0.36 : 0.29);
        const full = Math.hypot(Math.max(lens.x, W - lens.x), Math.max(lens.y, H - lens.y)) + 4;
        // The circle in play: the last one that has begun to appear.
        let play = 0;
        OPEN.forEach(({ a }, i) => { if (p >= a[0]) play = i; });
        const radii = OPEN.map(({ a, o }, i) => {
          const opened = open(seg(p, ...o)), base = opened > 0 ? small + (full - small) * opened : small * grow(seg(p, ...a));
          return i === play ? base + (full - base) * lens.held : base;
        });
        // A picture under a fully open one is not drawn, and neither are its letters.
        const top = radii.findLastIndex((r) => r >= full - 1) + 1;
        layers.forEach((layer, i) => {
          const r = i ? radii[i - 1] : full;
          layer.style.visibility = i >= top && r > 0.5 ? "visible" : "hidden";
          if (i) layer.style.clipPath = `circle(${r.toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
        });
        const r = radii[play];
        edge.style.width = edge.style.height = `${(r * 2).toFixed(1)}px`;
        edge.style.transform = `translate3d(${(lens.x - r).toFixed(1)}px, ${(lens.y - r).toFixed(1)}px, 0)`;
        edge.style.visibility = r > 0.5 && r < full - 1 ? "visible" : "hidden";
        const now = MIDS.filter((mid) => p >= mid).length;
        if (now !== shown) { shown = now; host.dataset.step = String(now); setStep(now); }
      };
      trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onRefresh: (self) => { trigger = self; draw(0, 1); },
      });
      // The first photograph comes at a slant and lies straight when it fills the screen (spec 036).
      const settle = arrive(host, (p) => {
        const slant = 17 * (1 - gsap.parseEase("power2.in")(p));
        stage.style.clipPath = p < 1 ? `polygon(0 ${slant.toFixed(2)}%, 100% 0, 100% 100%, 0 100%)` : "";
      });
      let seen = false;
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (trigger) draw(gsap.ticker.time, 0.016); });
      view.observe(host);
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
        trigger?.kill();
        settle();
        stage.style.clipPath = "";
        stage.removeEventListener("pointerdown", press);
        removeEventListener("pointerup", release);
        removeEventListener("pointercancel", release);
        delete host.dataset.live;
        delete host.dataset.step;
        for (const element of [...layers, edge]) element.removeAttribute("style");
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

  return (
    <section ref={root} className={s.circle} aria-labelledby="circle-title" data-circle>
      <h2 id="circle-title" className="visually-hidden">Jedna hodina, čtyři místa</h2>
      {/* The four steps as text; the scene below is their picture. */}
      <ol className="visually-hidden">
        {steps.map((one) => <li key={one.kicker}>{one.kicker} {one.words.join(" ")} {one.note}</li>)}
      </ol>
      <div className={s.stage} data-circle-stage data-ground="photo" data-head="photo">
        {steps.map((one, k) => (
          <div key={one.kicker} className={s.layer} data-layer data-on={k <= step || undefined}>
            <Image src={one.photo} alt={one.alt} fill sizes="100vw" />
            <div className={s.words} aria-hidden="true">
              <Fit text={one.words.join(" ")} h={24} className={s.wide} />
              <Fit text={one.words[0]} h={27} className={s.tall} />
              <Fit text={one.words[1]} h={24} className={s.tall} />
              <p className={s.note} data-note><b>{one.kicker}</b> {one.note}</p>
            </div>
          </div>
        ))}
        <i className={s.edge} data-edge aria-hidden="true" />
        <div className={s.go}>
          <button type="button" className="pill pill--yellow pill--plain" onClick={next}>{step === LAST ? "Znovu od začátku" : "Otevřít kruh"}</button>
          <Link href={`/pribehy/${story.id}`}>Celý příběh</Link>
        </div>
      </div>
    </section>
  );
}
