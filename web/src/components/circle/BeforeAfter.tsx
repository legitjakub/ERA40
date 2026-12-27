"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { getStory } from "@/content/stories";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./BeforeAfter.module.css";

const story = getStory("ucitelka")!;
// Every line comes from this model story (stories, story-details, story-impact).
const steps = [
  { kicker: "Předtím", title: `${story.from}. Hodina ve třídě.`, note: `${story.name} učí na základní škole.`, photo: "/media/placeholders/ph-classroom.jpg", alt: "Učitelka a žák u glóbu ve třídě" },
  { kicker: `Týden v ${story.to}`, title: "„Proč děti u\u00a0nás tolik sedí?“", note: `Job shadowing ve finské škole, ${story.year}.`, photo: "/media/placeholders/ph-pottery.jpg", alt: "Výuka venku, učitelka se směje" },
  { kicker: "Teď", title: "Učí venku. Každý pátek.", note: "Modelový příběh. Fotografie jsou ilustrační.", photo: `/media/stories/${story.id}.jpg`, alt: "Učitelka s dětmi při výuce venku na trávě" },
];
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/*
 * Spec 032 · Kruh, in place of the chain Zážitek → Dopad. The Erasmus+
 * manual (p. 4) sets the moment as a circle into the photo of life before.
 * Reference GSAP Circle Mask: the circle grows linearly with the scroll from
 * a small one to the whole screen. Here it grows twice: the week in Tampere,
 * then now. The circle follows the pointer or the finger like a lens.
 */
export function BeforeAfter() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-circle-stage]")!;
      const [, moment, now] = [...stage.querySelectorAll<HTMLElement>("[data-layer]")];
      const pictures = [...stage.querySelectorAll<HTMLElement>("[data-layer] img")];
      const [ringMoment, ringNow] = [...stage.querySelectorAll<HTMLElement>("[data-ring]")];
      const captions = [...stage.querySelectorAll<HTMLElement>("[data-caption]")];
      const grow = gsap.parseEase("power3.out");
      const lens = { x: 0, y: 0 };
      const toX = gsap.quickTo(lens, "x", { duration: 0.6, ease: "expo.out" }), toY = gsap.quickTo(lens, "y", { duration: 0.6, ease: "expo.out" });
      const centre = (W: number) => (W < 768 ? [0.5, 0.4] : [0.66, 0.46]);
      let shown = -1, trigger: ScrollTrigger | undefined;
      const place = (ring: HTMLElement, r: number, cx: number, cy: number, fade: number) => {
        ring.style.width = ring.style.height = `${(r * 2).toFixed(1)}px`;
        ring.style.transform = `translate(${(cx - r).toFixed(1)}px, ${(cy - r).toFixed(1)}px)`;
        ring.style.opacity = fade.toFixed(3);
      };
      const draw = () => {
        const W = stage.clientWidth, H = stage.clientHeight, p = trigger?.progress ?? 0, [fx, fy] = centre(W);
        const r0 = Math.min(W, H) * (W < 768 ? 0.27 : 0.17), cx = W * fx + lens.x, cy = H * fy + lens.y;
        const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
        const size = (appear: number, open: number) => (open > 0 ? r0 + (R - r0) * open : r0 * grow(appear));
        const r1 = size(seg(p, 0.02, 0.12), seg(p, 0.14, 0.46)), r2 = size(seg(p, 0.52, 0.6), seg(p, 0.62, 0.9));
        moment.style.clipPath = `circle(${r1.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
        now.style.clipPath = `circle(${r2.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
        // The white edge belongs to a small circle; it fades as the circle fills the screen.
        const fade = (r: number) => (r <= 0 ? 0 : 1 - clamp01((r - r0 * 1.6) / (r0 * 1.4)));
        place(ringMoment, r1, cx, cy, p < 0.6 ? fade(r1) : 0);
        place(ringNow, r2, cx, cy, fade(r2));
        // Depth: what is inside the circle moves against the lens, the photo before with it.
        pictures[0].style.transform = `translate(${(lens.x * 0.03).toFixed(1)}px, ${(lens.y * 0.03).toFixed(1)}px)`;
        for (const picture of pictures.slice(1)) picture.style.transform = `translate(${(-lens.x * 0.06).toFixed(1)}px, ${(-lens.y * 0.06).toFixed(1)}px)`;
        const step = p < 0.2 ? 0 : p < 0.58 ? 1 : 2;
        if (step !== shown) {
          shown = step;
          captions.forEach((caption, k) => caption.toggleAttribute("data-on", k === step));
          host.dataset.step = String(step);
        }
      };
      // ScrollTrigger may refresh while it is being made, so the callbacks bring it along.
      trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onRefresh: (self) => { trigger = self; draw(); },
        // A fast jump past the scene still lands on its end state.
        onToggle: (self) => { trigger = self; gsap.delayedCall(0, draw); },
      });
      const tick = () => { if (trigger?.isActive) draw(); };
      gsap.ticker.add(tick);
      const move = (event: PointerEvent) => {
        const r = stage.getBoundingClientRect(), [fx, fy] = centre(r.width);
        toX(((event.clientX - r.left) / r.width - fx) * r.width * 0.5);
        toY(((event.clientY - r.top) / r.height - fy) * r.height * 0.4);
      };
      const rest = () => { toX(0); toY(0); };
      stage.addEventListener("pointermove", move, { passive: true });
      stage.addEventListener("pointerleave", rest);
      stage.addEventListener("pointercancel", rest);
      draw();
      return () => {
        gsap.ticker.remove(tick);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", rest);
        stage.removeEventListener("pointercancel", rest);
        delete host.dataset.live;
        delete host.dataset.step;
        for (const element of [moment, now, ringMoment, ringNow]) element.removeAttribute("style");
        // next/image keeps its own inline styles on the pictures; only the lens is ours.
        for (const picture of pictures) picture.style.transform = "";
        for (const caption of captions) caption.removeAttribute("data-on");
      };
    },
    { dependencies: [reduced], scope: root },
  );

  return (
    <section ref={root} className={s.circle} aria-label="Jedna zkušenost: předtím, týden v Tampere, teď" data-circle>
      <div className={s.stage} data-circle-stage>
        {steps.map((step, k) => (
          <div key={step.kicker} className={`${s.layer} ${s[`layer${k}`]}`} data-layer>
            <Image src={step.photo} alt={step.alt} fill sizes="100vw" />
          </div>
        ))}
        <i className={s.ring} data-ring aria-hidden="true" />
        <i className={s.ring} data-ring aria-hidden="true" />
        <div className={s.card}>
          <div className={s.captions} aria-hidden="true">
            {steps.map((step) => (
              <div key={step.kicker} className={s.caption} data-caption>
                <span className={s.kicker}>{step.kicker}</span>
                <p className={s.title}>{step.title}</p>
                <p className={s.note}>{step.note}</p>
              </div>
            ))}
          </div>
          <Link className={s.link} href={`/pribehy/${story.id}`}>Celý příběh</Link>
        </div>
        <p className={s.hint} aria-hidden="true">Pohni kruhem</p>
      </div>
      {/* The same three steps as text: read aloud, and the whole scene without motion.
          The link below them is the one shown without motion; with it, the card has its own. */}
      <ol className={s.steps}>
        {steps.map((step) => (
          <li key={step.kicker}>
            <h3>{step.kicker}</h3>
            <p>{step.title}</p>
            <p className={s.stepNote}>{step.note}</p>
          </li>
        ))}
      </ol>
      <p className={s.more}>
        <Link className="pill pill--ghost" href={`/pribehy/${story.id}`}>Celý příběh</Link>
      </p>
    </section>
  );
}
