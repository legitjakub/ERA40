"use client";

import { gsap } from "@/lib/gsap/setup";

const PHONE = "(max-width: 1023px), (max-aspect-ratio: 1/1)";

/*
 * Jakub 17. 12. 2026: on a phone a scroll story must never stop halfway
 * between two scenes (a half-rolled number, an empty colour, words leaving).
 * The scroll still decides which scene you are in; the change from one to
 * the next then plays by itself, in time, from start to end. Wider screens
 * keep the scrub, where the scroll is the playhead.
 *
 * `draw` is the scene's own function of progress (0–1 over `count` scenes),
 * so the choreography stays exactly as written; only its clock changes.
 */
export function sceneSteps(count: number, draw: (progress: number) => void, duration = 1) {
  const phone = matchMedia(PHONE);
  const last = Math.max(1, count - 1);
  const shown = { at: Number.NaN };
  let goal = Number.NaN;
  let tween: gsap.core.Tween | undefined;
  const paint = () => draw(shown.at / last);

  return {
    update(progress: number) {
      const at = progress * last;
      if (!phone.matches) {
        tween?.kill();
        goal = shown.at = at;
        return draw(progress);
      }
      const target = Math.max(0, Math.min(last, Math.round(at)));
      // The first paint, and a return from a wide screen, start in place.
      if (Number.isNaN(shown.at) || !Number.isInteger(goal)) {
        tween?.kill();
        goal = shown.at = target;
        return paint();
      }
      if (target === goal) return;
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
