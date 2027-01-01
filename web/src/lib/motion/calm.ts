/*
 * Spec 047 · on a phone one swipe is one finished screen and the browser lands
 * it in a third of a second, so a change tied to the scroll was over before
 * anybody saw it (Jakub, 30. 12. 2026). The scroll stays the browser's own;
 * only the picture takes its time.
 */

/** An upright phone or tablet (spec 044). The same words stand in the stylesheets; keep them alike. */
export const byParts = "(max-aspect-ratio: 5/6) and (min-height: 560px)";

/** Does the page of this element come to rest on whole screens on a phone? */
export const rests = (element: Element) => !!element.closest("[data-parts], [data-rests]");

/** Seconds a whole change takes at least on a phone. */
export const CALM = { film: 2.4, open: 1.15, window: 1.3, gate: 1.3, word: 1.25, come: 0.85, road: 1.45, fly: 1.2, ride: 1.7, sheet: 1.05 };

/** `next`, where a scene wants to be now, but no faster than one step in `time` seconds; a reader who swipes on makes it hurry. */
export function calm(at: number, next: number, goal: number, dt: number, time: number) {
  const most = (dt / time) * Math.max(1, Math.abs(goal - at) * 1.5);
  return Math.abs(next - at) <= most ? next : at + Math.sign(next - at) * most;
}

const covers = new Set<object>();
/** A passage lies over the whole screen: what starts by itself waits until the reader sees it. */
export const covered = () => covers.size > 0;
export const cover = (by: object, on: boolean) => { if (on) covers.add(by); else covers.delete(by); };
/** Runs once nothing covers the screen; returns how to call it off. */
export function uncovered(run: () => void) {
  let wait: ReturnType<typeof setTimeout> | undefined;
  const look = () => { if (covered()) wait = setTimeout(look, 60); else run(); };
  look();
  return () => clearTimeout(wait);
}

/** How far the film of the opening has flown, 0 … 1: the scene behind it goes by the picture, not by the scroll. */
export const opening = { at: 0 };
