import { calm } from "./calm";

/*
 * Spec 030. The scroll now owns the picture at every pixel, not only when it
 * crosses into the next scene. Jakub's rule of 17. 12. 2026 still holds: a
 * story never stops halfway. So the scene follows the finger while it moves,
 * and when the finger rests it travels on to the nearest whole scene.
 * `time`: the seconds one scene takes at least (spec 047), 0 for no limit.
 */
const REST = 130; // ms without scroll before the scene finishes by itself

export function follower(count: number, time?: () => number) {
  const last = count - 1;
  let goal = 0, touched = -Infinity, at = Number.NaN;
  return {
    /** Where the picture is now, 0 … count − 1. */
    get at() { return Number.isNaN(at) ? 0 : at; },
    /** The scene whose words are shown. */
    get scene() { return Math.round(goal); },
    update(progress: number, now = performance.now()) {
      const next = Math.min(last, Math.max(0, progress * last));
      if (Math.abs(next - goal) < 1e-4) return;
      goal = next;
      touched = now;
      if (Number.isNaN(at)) at = Math.round(goal);
    },
    /** `dt` in seconds, as long as it really was: a slow phone lands in the same time. */
    tick(dt: number, now = performance.now()) {
      if (Number.isNaN(at)) at = Math.round(goal);
      const rest = now - touched > REST, target = rest ? Math.round(goal) : goal;
      // A jump from a menu or a link does not fly through everything between.
      if (Math.abs(target - at) > 1.6) at = target - Math.sign(target - at) * 1.6;
      const gap = target - at;
      const next = Math.abs(gap) < 0.0008 ? target : at + gap * (1 - Math.exp(-(rest ? 4.2 : 9) * dt)), least = time?.();
      at = least ? calm(at, next, target, dt, least) : next;
      return at;
    },
  };
}
