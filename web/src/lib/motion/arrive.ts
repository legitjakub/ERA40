import { gsap } from "@/lib/gsap/setup";
import { byParts, calm, covered, rests } from "./calm";
import { clamp } from "./math";

/**
 * How far a scene has come: 0 with its top at the bottom of the screen, 1 with
 * its top at the top (spec 036). Read from the screen itself, not from a
 * ScrollTrigger: the scenes above grow when their own scripts start, and a
 * position measured before that would be wrong. With `time` a phone takes at
 * least so many seconds and starts once nothing covers the scene (spec 047).
 */
export function arrive(host: HTMLElement, draw: (p: number) => void, time = 0) {
  const slow = time && rests(host) ? matchMedia(byParts) : undefined;
  let last = -1;
  const follow = (delta: number) => {
    const goal = clamp(1 - host.getBoundingClientRect().top / innerHeight);
    const p = !slow?.matches || last < 0 ? goal : covered() && goal > last ? last : calm(last, goal, goal, Math.min(0.05, delta / 1000), time);
    if (p !== last) draw((last = p));
  };
  const tick = (_: number, delta: number) => follow(delta);
  follow(0);
  gsap.ticker.add(tick);
  return () => gsap.ticker.remove(tick);
}
