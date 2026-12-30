"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Fit } from "@/components/type/Fit";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { keyed } from "@/lib/lines";
import { useScene } from "@/lib/gsap/useScene";
import { CALM, calm } from "@/lib/motion/calm";
import { clamp } from "@/lib/motion/math";
import s from "./FortyRoad.module.css";

const UPRIGHT = "(max-aspect-ratio: 1/1)";
const upright = () => matchMedia(UPRIGHT).matches;
const subscribe = (change: () => void) => {
  const query = matchMedia(UPRIGHT);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

/*
 * Spec 024, in the colours of spec 037: a field with "40" cut out of it from
 * edge to edge, on an upright screen 4 over 0. The scroll flies through the
 * zero until the film fills the screen and the name of the page stands on it.
 */
export function FortyRoad({ title, lines, lead }: { title: string; lines: string[]; lead: string }) {
  const root = useRef<HTMLElement>(null), film = useRef<HTMLVideoElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  const tall = useSyncExternalStore(subscribe, upright, () => false);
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
      const one = <T extends Element>(name: string) => host.querySelector<T>(`[data-${name}]`)!;
      const stage = one<HTMLElement>("stage"), veil = one<SVGSVGElement>("veil"), zero = one<SVGTextElement>("zero"), words = one<HTMLElement>("words"), hint = one<HTMLElement>("hint");
      const aim = () => {
        // Into the left stroke of the zero, where the film already shows.
        const box = zero.getBoundingClientRect(), frame = veil.getBoundingClientRect();
        veil.style.transformOrigin = `${box.left + box.width * (tall ? 0.16 : 0.18) - frame.left}px ${box.top + box.height * 0.5 - frame.top}px`;
      };
      aim();
      // On a phone the flight keeps its own pace: the swipe is over sooner than the eye is through the zero (spec 047).
      const flight = gsap.timeline({
        paused: parts,
        defaults: { ease: "none" },
        scrollTrigger: parts ? undefined : { trigger: host, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true, onRefresh: aim },
        onUpdate: () => { const head = flight.progress() > 0.42 ? "photo" : "orange"; if (stage.dataset.head !== head) stage.dataset.head = head; },
      });
      flight
        .fromTo(veil, { scale: 1 }, { scale: 42, ease: "power2.in", duration: 0.62 })
        .fromTo(hint, { opacity: 1 }, { opacity: 0, duration: 0.12 }, 0)
        .fromTo(veil, { opacity: 1 }, { opacity: 0, duration: 0.08 }, 0.56)
        .fromTo(words, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.24, ease: "power2.out" }, 0.58);
      let at = -1;
      const follow = (_: number, delta: number) => {
        const { top, height } = host.getBoundingClientRect(), to = clamp(-top / Math.max(1, height - stage.offsetHeight));
        if (to === at) return;
        at = at < 0 ? to : calm(at, to, to, Math.min(0.05, delta / 1000), CALM.window);
        flight.progress(at);
      };
      if (parts) gsap.ticker.add(follow);
      const room = new ResizeObserver(() => { if (parts && at <= 0) aim(); });
      room.observe(stage);
      return () => {
        gsap.ticker.remove(follow);
        room.disconnect();
        flight.scrollTrigger?.kill();
        flight.kill();
        delete host.dataset.live;
        stage.dataset.head = "photo";
        gsap.set([veil, words, hint], { clearProps: "all" });
      };
    },
    { dependencies: [reduced, tall, parts], scope: root },
  );

  const digit = tall
    ? [{ char: "4", x: 500, y: 455, anchor: "middle" as const }, { char: "0", x: 500, y: 1365, anchor: "middle" as const }]
    : [{ char: "4", x: 500, y: 742, anchor: "end" as const }, { char: "0", x: 500, y: 742, anchor: "start" as const }];
  return (
    <section ref={root} className={s.gate} data-ground="orange" aria-labelledby="gate-title">
      <i data-snap data-part aria-hidden="true" />
      <i data-snap aria-hidden="true" className={s.through} />
      <div className={s.stage} data-stage data-head="orange">
        <video ref={film} className={s.film} muted loop playsInline preload="metadata" poster="/media/hero/hero-desktop.avif" aria-hidden="true" tabIndex={-1}>
          <source src="/media/hero/hero-mobile.mp4" media="(max-width: 767px)" type="video/mp4" />
          <source src="/media/hero/hero-desktop.mp4" type="video/mp4" />
        </video>
        <svg className={s.veil} data-veil viewBox={tall ? "0 -580 1000 2150" : "0 0 1000 1000"} preserveAspectRatio={tall ? "xMidYMid meet" : "xMidYMid slice"} aria-hidden="true">
          <defs>
            <mask id="forty-road" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5000" height="5000">
              <rect x="-2000" y="-2000" width="5000" height="5000" fill="white" />
              {digit.map(({ char, x, y, anchor }) => <text key={char} className={s.figure} x={x} y={y} textAnchor={anchor} fill="black">{char}</text>)}
            </mask>
          </defs>
          <rect x="-2000" y="-2000" width="5000" height="5000" fill="var(--g)" mask="url(#forty-road)" />
          {/* Mask content has no box of its own; this invisible copy is measured. */}
          <text className={s.figure} data-zero x={digit[1].x} y={digit[1].y} textAnchor={digit[1].anchor} opacity="0">0</text>
        </svg>
        <p className={s.hint} data-hint aria-hidden="true">let Erasmu, 1987–2027</p>
        <div className={s.words} data-words>
          <h1 id="gate-title" className="visually-hidden">{keyed(title).plain}</h1>
          <div className={s.wide}><Fit text={title} h={26} /></div>
          <div className={s.tall}>{lines.map((line) => <Fit key={line} text={line} h={22} />)}</div>
          <p>{lead}</p>
        </div>
      </div>
    </section>
  );
}
