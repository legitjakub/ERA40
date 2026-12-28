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
  { kicker: "Po návratu", title: "Učí venku. Každý pátek.", note: "Začala jednou třídou a\u00a0jednou hodinou.", photo: `/media/stories/${story.id}.jpg`, alt: "Učitelka s dětmi při výuce venku na trávě" },
  { kicker: "Dál", title: "Ven teď chodí i\u00a0další třídy.", note: "Hodiny venku plánuje s\u00a0kolegy. Modelový příběh, fotografie jsou ilustrační.", photo: "/media/placeholders/ph-team-table.jpg", alt: "Kolegové spolu plánují hodinu nad papíry" },
];
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));

/*
 * Spec 032 · Kruh, in place of the chain Zážitek → Dopad. The Erasmus+
 * manual (p. 4) sets the moment as a circle into the photo of life before.
 * Spec 033 · after Reva Prasetya's before/after ring reveal: hold, open
 * (power2.inOut), hold; a soft 36 px edge; three echoes while it opens; the
 * Trasa underneath shows where the story is. The lens follows the pointer;
 * on touch a sideways drag moves it (pan-y keeps the page scrolling).
 * Spec 034 · four steps: before, the week abroad, after the return, and what
 * reached others. The circle opens three times with the same rhythm; past the
 * last stop the Trasa goes on, dotted.
 */
const STOPS = [0, 0.3, 0.6, 0.88];
// Each opening in scroll progress: the small circle appears (a), then opens (o).
const OPEN: { a: [number, number]; o: [number, number] }[] = [
  { a: [0.02, 0.08], o: [0.12, 0.31] },
  { a: [0.38, 0.43], o: [0.46, 0.64] },
  { a: [0.7, 0.75], o: [0.78, 0.94] },
];
// Captions change halfway through each opening.
const MIDS = OPEN.map(({ o }) => (o[0] + o[1]) / 2);
export function BeforeAfter() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-circle-stage]")!;
      const layers = [...stage.querySelectorAll<HTMLElement>("[data-layer]")].slice(1);
      const pictures = [...stage.querySelectorAll<HTMLElement>("[data-layer] img")];
      const ring = stage.querySelector<HTMLElement>("[data-ring]")!;
      const captions = [...stage.querySelectorAll<HTMLElement>("[data-caption]")];
      const echoes = [...stage.querySelectorAll<HTMLElement>("[data-echo]")];
      const trasa = stage.querySelector<HTMLElement>("[data-trasa]")!;
      const past = trasa.querySelector<HTMLElement>("[data-past]")!, here = trasa.querySelector<HTMLElement>("[data-here]")!;
      const stops = [...trasa.querySelectorAll<HTMLElement>("[data-stop]")], labels = [...trasa.querySelectorAll<HTMLElement>("li")];
      const grow = gsap.parseEase("power3.out"), open = gsap.parseEase("power2.inOut");
      const bell = (t: number) => Math.sin(Math.PI * clamp01(t));
      const lens = { x: 0, y: 0 };
      const toX = gsap.quickTo(lens, "x", { duration: 0.6, ease: "expo.out" }), toY = gsap.quickTo(lens, "y", { duration: 0.6, ease: "expo.out" });
      const centre = (W: number) => (W < 768 ? [0.5, 0.4] : [0.66, 0.46]);
      let shown = -1, trigger: ScrollTrigger | undefined;
      const place = (ring: HTMLElement, r: number, cx: number, cy: number, fade: number) => {
        ring.style.width = ring.style.height = `${(r * 2).toFixed(1)}px`;
        ring.style.transform = `translate(${(cx - r).toFixed(1)}px, ${(cy - r).toFixed(1)}px)`;
        ring.style.opacity = fade.toFixed(3);
      };
      const mask = (layer: HTMLElement, r: number, edge: number, cx: number, cy: number) => {
        const value = r <= 0 ? "radial-gradient(circle, #000 0, transparent 0)" : `radial-gradient(circle at ${cx.toFixed(1)}px ${cy.toFixed(1)}px, #000 ${Math.max(0, r - edge).toFixed(1)}px, transparent ${r.toFixed(1)}px)`;
        layer.style.maskImage = value;
        layer.style.setProperty("-webkit-mask-image", value);
      };
      const draw = () => {
        const W = stage.clientWidth, H = stage.clientHeight, p = trigger?.progress ?? 0, [fx, fy] = centre(W), phone = W < 768;
        const F = phone ? 14 : 36; // the soft edge, smaller on the phone as in the reference
        const r0 = Math.min(W, H) * (phone ? 0.27 : 0.17), cx = W * fx + lens.x, cy = H * fy + lens.y;
        const R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + F + 4;
        const size = (appear: number, opened: number) => (opened > 0 ? r0 + (R - r0) * open(opened) : r0 * grow(appear));
        const opened = OPEN.map(({ o }) => seg(p, ...o));
        const radii = OPEN.map(({ a }, k) => size(seg(p, ...a), opened[k]));
        layers.forEach((layer, k) => mask(layer, radii[k], Math.min(F, radii[k] * 0.3), cx, cy));
        // The circle in play: the last one that has begun to appear.
        let k = 0;
        OPEN.forEach(({ a }, i) => { if (p >= a[0]) k = i; });
        // The white edge belongs to a small circle; it fades as the circle opens.
        const active = radii[k], fade = active <= 0 ? 0 : 1 - clamp01((active - r0 * 1.15) / (r0 * 0.9));
        place(ring, Math.max(0, active - F / 2), cx, cy, fade * 0.9);
        // Echoes: three faint rings outside the circle, only while it opens (a bell, weights 1, 2/3, 1/3).
        const echo = bell(opened[k]);
        echoes.forEach((e, i) => place(e, active + (i + 1) * (phone ? 22 : 46), cx, cy, echo * 0.42 * (1 - i / 3)));
        // Trasa: solid up to now, the yellow dot where the story is.
        const along = STOPS[k] + (STOPS[k + 1] - STOPS[k]) * open(opened[k]);
        past.style.width = here.style.left = `${(along * 100).toFixed(2)}%`;
        stops.forEach((stop, k) => stop.toggleAttribute("data-done", along >= STOPS[k] - 0.001));
        host.dataset.along = along.toFixed(3);
        // Depth: what is inside the circle moves against the lens, the photo before with it.
        pictures[0].style.transform = `translate(${(lens.x * 0.03).toFixed(1)}px, ${(lens.y * 0.03).toFixed(1)}px)`;
        for (const picture of pictures.slice(1)) picture.style.transform = `translate(${(-lens.x * 0.06).toFixed(1)}px, ${(-lens.y * 0.06).toFixed(1)}px)`;
        const step = MIDS.filter((mid) => p >= mid).length;
        if (step !== shown) {
          shown = step;
          captions.forEach((caption, k) => caption.toggleAttribute("data-on", k === step));
          labels.forEach((label, k) => label.toggleAttribute("data-on", k === step));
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
        const mouse = event.pointerType === "mouse";
        toX(((event.clientX - r.left) / r.width - fx) * r.width * (mouse ? 0.5 : 0.7));
        if (mouse) toY(((event.clientY - r.top) / r.height - fy) * r.height * 0.4);
      };
      const rest = () => { toX(0); toY(0); };
      const lift = (event: PointerEvent) => { if (event.pointerType !== "mouse") rest(); };
      stage.addEventListener("pointermove", move, { passive: true });
      stage.addEventListener("pointerleave", rest);
      stage.addEventListener("pointerup", lift);
      stage.addEventListener("pointercancel", rest);
      draw();
      return () => {
        gsap.ticker.remove(tick);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", rest);
        stage.removeEventListener("pointerup", lift);
        stage.removeEventListener("pointercancel", rest);
        delete host.dataset.live;
        delete host.dataset.step;
        delete host.dataset.along;
        for (const element of [...layers, ring, past, here, ...echoes]) element.removeAttribute("style");
        for (const stop of stops) stop.removeAttribute("data-done");
        for (const label of labels) label.removeAttribute("data-on");
        // next/image keeps its own inline styles on the pictures; only the lens is ours.
        for (const picture of pictures) picture.style.transform = "";
        for (const caption of captions) caption.removeAttribute("data-on");
      };
    },
    { dependencies: [reduced], scope: root },
  );

  return (
    <section ref={root} className={s.circle} aria-label="Jedna zkušenost: předtím, týden v Tampere, po návratu, dál" data-circle>
      <div className={s.stage} data-circle-stage>
        {steps.map((step, k) => (
          <div key={step.kicker} className={`${s.layer} ${s[`layer${k}`]}`} data-layer>
            <Image src={step.photo} alt={step.alt} fill sizes="100vw" />
          </div>
        ))}
        {[0, 1, 2].map((k) => <i key={k} className={s.echo} data-echo aria-hidden="true" />)}
        <i className={s.ring} data-ring aria-hidden="true" />
        <div className={s.trasa} data-trasa aria-hidden="true">
          <i className={s.ahead} />
          <i className={s.past} data-past />
          {STOPS.map((at) => <i key={at} className={s.stop} data-stop style={{ left: `${at * 100}%` }} />)}
          <i className={s.here} data-here />
          <ol>
            {steps.map((step, k) => <li key={step.kicker} style={{ left: `${STOPS[k] * 100}%` }}>{step.kicker}</li>)}
          </ol>
        </div>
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
      {/* The same four steps as text: read aloud, and the whole scene without motion.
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
