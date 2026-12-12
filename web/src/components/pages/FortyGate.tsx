"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./FortyGate.module.css";

const PORTRAIT = "(max-aspect-ratio: 1/1)";
const isPortrait = () => matchMedia(PORTRAIT).matches;
const subscribePortrait = (change: () => void) => {
  const query = matchMedia(PORTRAIT);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

/*
 * Spec 024 · O výročí: forty is a number, the journeys go on. A field with
 * a giant "40" cut out of it; the film plays through the figures. The scroll
 * flies through the zero until the film fills the screen, and the title of
 * the page stands on it. Native scroll, the stage is sticky.
 */
export function FortyGate({ title, lead }: { title: string; lead: string }) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const film = useRef<HTMLVideoElement>(null);
  // On a portrait screen "slice" cut both figures at the edges: there the
  // square of the "40" is fitted to the width instead, and the field still
  // covers the screen (its rectangle reaches far past the view box).
  const portrait = useSyncExternalStore(subscribePortrait, isPortrait, () => false);
  useEffect(() => {
    const video = film.current;
    if (!video) return;
    if (reduced) video.pause();
    else void video.play().catch(() => {});
  }, [reduced]);

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const veil = host.querySelector<SVGSVGElement>("[data-veil]")!;
      const zero = host.querySelector<SVGTextElement>("[data-zero]")!;
      const words = host.querySelector<HTMLElement>("[data-words]")!;
      const hint = host.querySelector<HTMLElement>("[data-hint]")!;
      const aim = () => {
        // Fly into the zero's left stroke, where the film shows through. The hole is
        // part of the mint field: flying into it left a blank mint screen mid-flight.
        // 0.22 / 0.49 = centre of the stroke within the zero's box, measured from
        // pixels at 393, 768 and 1440 px (the same glyph and axes everywhere).
        const box = zero.getBoundingClientRect(), frame = veil.getBoundingClientRect();
        veil.style.transformOrigin = `${box.left + box.width * 0.22 - frame.left}px ${box.top + box.height * 0.49 - frame.top}px`;
      };
      aim();
      const flight = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: host, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true, onRefresh: aim },
      });
      flight
        .fromTo(veil, { scale: 1 }, { scale: 42, ease: "power2.in", duration: 0.62 })
        .fromTo(hint, { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0)
        .fromTo(veil, { opacity: 1 }, { opacity: 0, duration: 0.08 }, 0.56)
        .fromTo(words, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.2, ease: "power2.out" }, 0.62);
      return () => {
        flight.scrollTrigger?.kill();
        flight.kill();
        delete host.dataset.live;
        gsap.set([veil, words, hint], { clearProps: "all" });
      };
    },
    { dependencies: [reduced, portrait], scope: root },
  );

  return (
    <section ref={root} className={s.gate} aria-labelledby="gate-title">
      <div className={s.stage}>
        <video ref={film} className={s.film} muted loop playsInline preload="metadata" poster="/media/hero/hero-desktop.avif" aria-hidden="true" tabIndex={-1}>
          <source src="/media/hero/hero-mobile.mp4" media="(max-width: 767px)" type="video/mp4" />
          <source src="/media/hero/hero-desktop.mp4" type="video/mp4" />
        </video>
        <svg className={s.veil} data-veil viewBox="0 0 1000 1000" preserveAspectRatio={portrait ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
          <defs>
            <mask id="forty-hole" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5000" height="5000">
              <rect x="-2000" y="-2000" width="5000" height="5000" fill="white" />
              <text className={s.figure} x="500" y="640" textAnchor="end" fill="black">4</text>
              <text className={s.figure} x="500" y="640" textAnchor="start" fill="black">0</text>
            </mask>
          </defs>
          <rect x="-2000" y="-2000" width="5000" height="5000" fill="var(--f-mint)" mask="url(#forty-hole)" />
          {/* Mask content has no box of its own; this invisible copy is measured. */}
          <text className={s.figure} data-zero x="500" y="640" textAnchor="start" opacity="0">0</text>
        </svg>
        <p className={s.hint} data-hint aria-hidden="true">let Erasmu+ · 1987–2027</p>
        <div className={s.words} data-words>
          <h1 id="gate-title">{title}</h1>
          <p>{lead}</p>
        </div>
      </div>
    </section>
  );
}
