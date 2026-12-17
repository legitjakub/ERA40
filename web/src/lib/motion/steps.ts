"use client";

import { gsap } from "@/lib/gsap/setup";

/*
 * Jakub 17. 12. 2026: a scroll story must never stop halfway between two
 * scenes (a half-rolled number, an empty colour, words leaving). The scroll
 * still decides which scene you are in; the change from one to the next then
 * plays by itself, in time, from start to end. First on phones; the same
 * evening on every screen, after the desktop audit found the same empty
 * frames between scenes there.
 *
 * `draw` is the scene's own function of progress (0–1 over `count` scenes),
 * so the choreography stays exactly as written; only its clock changes.
 */
export function sceneSteps(count: number, draw: (progress: number) => void, duration = 1) {
  const last = Math.max(1, count - 1);
  const shown = { at: Number.NaN };
  let goal = Number.NaN;
  let tween: gsap.core.Tween | undefined;
  const paint = () => draw(shown.at / last);

  return {
    /** `again`: repaint in place (a refresh after a resize changes the layout, not the scene). */
    update(progress: number, again = false) {
      const at = progress * last;
      const target = Math.max(0, Math.min(last, Math.round(at)));
      // The first paint starts in place.
      if (Number.isNaN(shown.at)) {
        tween?.kill();
        goal = shown.at = target;
        return paint();
      }
      if (target === goal) {
        if (again && !tween?.isActive()) paint();
        return;
      }
      tween?.kill();
      // A fast flick across several scenes plays only the last change.
      if (Math.abs(target - shown.at) > 1) shown.at = target - Math.sign(target - shown.at);
      goal = target;
      tween = gsap.to(shown, { at: target, duration, ease: "power1.inOut", onUpdate: paint });
    },
    kill() {
      tween?.kill();
    },
  };
}
