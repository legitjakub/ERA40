import { gsap } from "@/lib/gsap/setup";
import { clamp } from "./math";

/**
 * How far a scene has come: 0 with its top at the bottom of the screen, 1 with
 * its top at the top (spec 036). Read from the screen itself, not from a
 * ScrollTrigger: the scenes above grow when their own scripts start, and a
 * position measured before that would be wrong.
 */
export function arrive(host: HTMLElement, draw: (p: number) => void) {
  let last = -1;
  const tick = () => {
    const p = clamp(1 - host.getBoundingClientRect().top / innerHeight);
    if (p !== last) draw((last = p));
  };
  tick();
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
}
