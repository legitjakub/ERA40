"use client";

import { useRef, type CSSProperties, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { sceneSteps } from "@/lib/motion/steps";
import s from "./Wrapped.module.css";

export type Scene = { field: string; dark?: boolean; body: ReactNode };
type Props = { id: string; chapter: string; label: string; title: string; scenes: Scene[] };

/*
 * Spec 024: a chapter told as full-screen scenes, one idea at a time, the way
 * a year-in-review story is told on a phone. The scroll is native; the stage
 * stands still while every scene gets --t from 0 (arriving) over 1 (here) to
 * 2 (leaving). The next colour rises from below as one flat plane, and thin
 * journeys drift across the background.
 */
export function Wrapped({ id, chapter, label, title, scenes }: Props) {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const host = root.current;
      if (reduced || !host) return;
      host.dataset.live = "";
      const stage = host.querySelector<HTMLElement>("[data-stage]")!;
      const items = [...host.querySelectorAll<HTMLElement>("[data-scene]")];
      const draw = (progress: number) => {
        const at = progress * (scenes.length - 1);
        host.style.setProperty("--at", at.toFixed(4));
        items.forEach((item, k) => {
          // Every scene owns one step of the scroll: it arrives, rests, leaves,
          // and only then may the next one come. No two ever overlap.
          const d = at - k;
          const t = d <= -0.5 ? 0 : d >= 0.5 ? 2 : d < -0.2 ? (d + 0.5) / 0.3 : d > 0.2 ? 1 + (d - 0.2) / 0.3 : 1;
          item.style.setProperty("--t", t.toFixed(4));
          item.toggleAttribute("data-here", t > 0 && t < 2);
        });
        // The next colour rises between two scenes: after the old words have gone
        // (0.2–0.3 of the step) and before the new ones arrive (from 0.5).
        const i = Math.max(0, Math.min(scenes.length - 2, Math.floor(at - 0.25)));
        const edge = Math.max(0, Math.min(1, (at - i - 0.25) / 0.3)) * 100;
        stage.style.background = `linear-gradient(to top, ${scenes[i + 1].field} ${edge}%, ${scenes[i].field} ${edge}%)`;
        stage.toggleAttribute("data-dark", Boolean(scenes[Math.round(at)]?.dark));
      };
      // Phones: the scroll picks the scene, the change plays in time (lib/motion/steps).
      const steps = sceneSteps(scenes.length, draw, 1.1);
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => steps.update(self.progress), onRefresh: (self) => steps.update(self.progress),
      });
      steps.update(trigger.progress);
      return () => {
        steps.kill();
        trigger.kill();
        delete host.dataset.live;
        host.style.removeProperty("--at");
        stage.removeAttribute("style");
        items.forEach((item) => { item.style.removeProperty("--t"); item.removeAttribute("data-here"); });
      };
    },
    { dependencies: [reduced], scope: root },
  );

  return (
    <section ref={root} id={id} data-section={id} data-chapter={chapter} className={s.wrapped} style={{ "--scenes": scenes.length } as CSSProperties} aria-labelledby={`${id}-title`}>
      <div className={s.stage} data-stage>
        <svg className={s.journeys} viewBox="0 0 400 800" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 640C80 560 140 700 240 600S360 420 430 460" />
          <path d="M-30 300C60 250 120 360 220 310S330 160 440 200" />
          <path d="M-10 120C90 80 200 180 280 110S380 40 420 70" />
          <path d="M-20 780C120 720 180 760 260 700S380 620 430 650" />
        </svg>
        <header className={s.head}>
          {/* One bar per scene, filling as the scroll moves through it. */}
          <ol className={s.bars} aria-hidden="true">
            {scenes.map((_, k) => <li key={k} style={{ "--k": k } as CSSProperties} />)}
          </ol>
          <p className="chapter-kicker">{chapter} · {label}</p>
          <h2 id={`${id}-title`} className={s.title}>{title}</h2>
        </header>
        {scenes.map((scene, k) => (
          <div key={k} className={s.scene} data-scene style={{ "--field": scene.field } as CSSProperties}>
            {scene.body}
          </div>
        ))}
      </div>
      {scenes.map((_, k) => <i key={k} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
