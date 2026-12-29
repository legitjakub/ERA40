"use client";

import { useRef } from "react";
import { Fit } from "@/components/type/Fit";
import type { Story } from "@/content/types";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { project, routeArc } from "@/lib/geo/europe";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./StoryWay.module.css";

/** Spec 037 · two towns from edge to edge, Europe between them and the line of the journey. No stops, no dots. */
export function StoryWay({ story, ground }: { story: Pick<Story, "from" | "to" | "toCountry" | "coords" | "mobility" | "field" | "year">; ground: string }) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const a = project(story.coords.from), b = project(story.coords.to);
  const size = Math.max(Math.abs(a[0] - b[0]) * 1.16, Math.abs(a[1] - b[1]) * 1.3, 130);
  const box = [(a[0] + b[0] - size) / 2, (a[1] + b[1] - size) / 2, size, size].map((n) => n.toFixed(1)).join(" ");

  // The town that lies further north stands above the map.
  const north = b[1] < a[1], [above, below] = north ? [story.to, story.from] : [story.from, story.to];

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const line = gsap.fromTo(host.querySelectorAll("path"), { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", scrollTrigger: { trigger: host, start: "top 55%", end: "bottom 80%", scrub: 0.4 } });
      return () => { line.scrollTrigger?.kill(); line.revert(); };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <section ref={root} className={`scene ${s.way}`} data-story-way data-ground={ground} data-head={ground} aria-labelledby="way-title">
      <h2 id="way-title" className="visually-hidden">{story.from} – {story.to}, {story.toCountry}</h2>
      <svg className={s.map} viewBox={box} role="img" aria-label={`Trasa ${story.from} – ${story.to}`}>
        <image href="/media/europe-land-home.svg" x={-140} y={-165} width={1240} height={1490} />
        <path className={s.edge} d={routeArc(a, b)} pathLength={1} /><path d={routeArc(a, b)} pathLength={1} />
      </svg>
      <div className={s.from}><Fit text={above} h={26} cap /></div>
      <div className={s.foot}>
        <div className={s.facts}>
          <p>{story.mobility}. Obor:&nbsp;{story.field.toLocaleLowerCase("cs")}. Rok&nbsp;{story.year}.</p>
          <p className={s.credit}>Mapový podklad Natural Earth</p>
        </div>
        <div className={s.to}><Fit text={below} h={26} cap /></div>
      </div>
    </section>
  );
}
