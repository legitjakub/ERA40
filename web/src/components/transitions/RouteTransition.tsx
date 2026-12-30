"use client";

import { Suspense, use, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { drawings, type Drawing } from "@/components/passage/drawings";
import { mix } from "@/lib/motion/math";
import s from "./RouteTransition.module.css";

const route = (path: string) => path.replace(/\/+$/, "") || "/";
/** Spec 036: every page has its colour and one thing from the way. */
const looks: Record<string, { ground: string; thing: Drawing }> = {
  "/": { ground: "sun", thing: "trolley" },
  "/pribehy": { ground: "ink", thing: "swallow" },
  "/40-let": { ground: "teal", thing: "globe" },
  "/tvoje-era": { ground: "coral", thing: "backpack" },
  "/zapojte-se": { ground: "violet", thing: "pencil" },
  "/o-projektu": { ground: "orange", thing: "globe" },
};
const lookOf = (path: string) => looks[path] ?? { ground: "teal", thing: "swallow" };
/** Spec 024: the destination's own name arrives with its colour. */
const pageName = (path: string) =>
  ({ "/": "Erasmus+ forever", "/40-let": "40 let v pohybu", "/tvoje-era": "Jaký jsi Erasmák?", "/zapojte-se": "Sdílet příběh", "/o-projektu": "O výročí", "/pribehy": "Příběhy", "/ochrana-osobnich-udaju": "Ochrana údajů" })[path] ?? "Erasmus+ forever";
const storyRoute = (path: string) => /^\/pribehy(?:\/[^/]+)?$/.test(path);
const milliseconds = (value: string) =>
  parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000);
type Intent = { from: string; to: string };
type Run = (from: string, to: string, committed: boolean) => void;
/** Spec 045: a place chosen in the menu. Its colour already covers the screen, `lag` ms from now at the latest. */
type Covered = { lag: number; ground: string; name: string; art: string };

/* The pages change under the closed road, not before it (spec 036). The page
   loads from the click on; React keeps the old one on the screen for as long
   as something in the new one waits, and here that is the road. */
let gate: { to: string; closed: Promise<void>; open: () => void } | null = null;
const shut = (to: string) => {
  let open = () => {};
  const closed = new Promise<void>((resolve) => { open = resolve; });
  gate = { to, closed, open };
};
const release = () => { const last = gate; gate = null; last?.open(); };
function Gate() {
  const to = route(usePathname());
  if (gate?.to === to) use(gate.closed);
  return null;
}
/** The road stands closed and the name can be read; how long it may wait there for a slow page. */
const CLOSED = 0.4, STILL = 0.16, PATIENCE = 4000;

/** Spec 014, choreography of spec 036. A visual handoff, never a router.
 * React keeps ownership of native ViewTransitions (including SharedPhoto).
 * No preventDefault, delayed push, focus/scroll lock, or second native owner.
 */
export function RouteTransition() {
  const pathname = usePathname();
  const reduced = usePrefersReducedMotion();
  const overlay = useRef<HTMLDivElement>(null);
  const previous = useRef(route(pathname));
  const intent = useRef<Intent | null>(null);
  const run = useRef<Run | null>(null);

  useEffect(() => {
    const root = overlay.current;
    if (!root) return;
    const lead = root.querySelector<HTMLElement>("[data-route-lead]")!;
    const [left, right] = root.querySelectorAll<HTMLElement>("[data-route-half]");
    const object = root.querySelector<SVGSVGElement>("[data-route-thing]")!;
    const under = root.querySelector<HTMLElement>("[data-route-under]")!;
    const type = root.querySelector<HTMLElement>("[data-route-type]")!;
    const styles = getComputedStyle(root);
    const duration = milliseconds(styles.getPropertyValue("--dur-route"));
    const fade = milliseconds(styles.getPropertyValue("--dur-route-fade"));
    const easing = styles.getPropertyValue("--ease-out").trim();
    let animations: Animation[] = [];
    let rock: Animation | undefined;
    let deadline: ReturnType<typeof setTimeout> | undefined, turn: typeof deadline;
    let generation = 0;
    let lag = 0;
    let since = 0, here = false; // since when the closed road waits; whether the new page has come
    let viewportWidth = innerWidth;

    const clear = () => {
      generation++;
      since = 0;
      clearTimeout(deadline);
      clearTimeout(turn);
      release();
      rock?.cancel();
      animations.forEach((animation) => animation.cancel());
      animations = [];
      root.removeAttribute("data-active");
      root.removeAttribute("data-wait");
      root.dataset.state = "idle";
      document.documentElement.classList.remove(s.routing);
    };
    const track = (next: Animation[]) => {
      animations = next;
      const current = generation;
      next.forEach((animation) => void animation.finished.catch(() => {}));
      void next[0].finished.then(() => {
        if (current === generation) clear();
      }).catch(() => {});
      // A network request or cancelled animation must never leave a veil.
      deadline = setTimeout(clear, lag + duration + 200);
    };
    /** The road opens again, no sooner than the name can be read. */
    const go = () => {
      if (!since) return;
      const at = lag + duration * CLOSED + Math.min(duration * STILL, performance.now() - since);
      since = 0;
      root.removeAttribute("data-wait");
      clearTimeout(turn);
      clearTimeout(deadline);
      for (const animation of animations) { animation.currentTime = at; animation.play(); }
      deadline = setTimeout(clear, lag + duration - at + 200);
    };
    /** Time stands while the pages change, however long the new one takes to build. */
    const change = () => {
      if (!here) {
        since = performance.now();
        clearTimeout(deadline);
        for (const animation of animations) { animation.pause(); animation.currentTime = lag + duration * CLOSED; }
        turn = setTimeout(go, PATIENCE);
        // A page that is still on its way: the thing rocks on the closed road, and
        // a finger does not reach the old page under it. It keeps rocking as it leaves.
        root.setAttribute("data-wait", "");
        rock = object.animate(
          [0, 7, 0, -7, 0].map((angle) => ({ transform: `rotate(${angle}deg)`, easing: "ease-in-out" })),
          { duration: 1600, delay: duration * STILL, iterations: Infinity, composite: "add" },
        );
      }
      release();
    };
    const arrived = () => {
      const current = generation;
      here = true;
      requestAnimationFrame(() => requestAnimationFrame(() => { if (current === generation) go(); }));
    };
    const quiet = () => {
      const main = [...document.querySelectorAll("main")].find(
        (element) => element.getClientRects().length > 0,
      );
      if (!main?.animate) return;
      root.dataset.state = "fade";
      track([main.animate([{ opacity: 0.72 }, { opacity: 1 }], { duration: fade, easing })]);
    };
    const full = (to: string, held: boolean, covered?: Covered) => {
      const look = lookOf(to), ground = covered?.ground ?? look.ground;
      lag = covered?.lag ?? 0;
      root.dataset.ground = ground;
      lead.dataset.ground = ground === "sun" ? "coral" : "sun";
      type.textContent = covered?.name ?? pageName(to);
      object.innerHTML = covered?.art ?? drawings[look.thing];
      if (!under.animate) return;
      root.dataset.state = "full";
      root.setAttribute("data-active", "");
      document.documentElement.classList.add(s.routing);
      // The way widens twice: a road opens in the colour of the page and
      // covers the old one, then it opens again and the new page is behind it.
      const road = (from: number, over: number): Keyframe[] => covered ? [] : [
        { clipPath: "polygon(50% 100%, 50% 100%, 58% 100%, 42% 100%)", offset: 0 },
        { clipPath: "polygon(50% 100%, 50% 100%, 58% 100%, 42% 100%)", offset: from, easing: "cubic-bezier(.3,0,.5,1)" },
        { clipPath: "polygon(48.5% 0%, 51.5% 0%, 92% 100%, 8% 100%)", offset: mix(from, over, 0.52), easing: "cubic-bezier(.4,0,.4,1)" },
        { clipPath: "polygon(0% 0%, 100% 0%, 140% 100%, -40% 100%)", offset: over },
        { clipPath: "polygon(0% 0%, 100% 0%, 140% 100%, -40% 100%)", offset: 1 },
      ];
      // The halves hang 20 vh over the screen; at this angle they have left its corners.
      const wide = Math.atan(innerWidth / 2 / (innerHeight * 0.2)) * (180 / Math.PI) + 3;
      const swing = (side: 1 | -1): Keyframe[] => [
        { transform: "rotate(0deg)", offset: 0 },
        // The thing and the name go first: the new title must not show in slices behind them.
        { transform: "rotate(0deg)", offset: CLOSED + STILL + 0.08, easing: "cubic-bezier(.5,0,.3,1)" },
        { transform: `rotate(${(side * wide).toFixed(1)}deg)`, offset: 1 },
      ];
      const whole = { duration, delay: lag, fill: "both" } as const;
      track([
        under.animate(road(0.05, 0.31), whole),
        lead.animate(road(0, 0.24), whole),
        lead.animate(covered ? [{ opacity: 0 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0, offset: 0.41 }, { opacity: 0 }], whole),
        left.animate(swing(1), whole),
        right.animate(swing(-1), whole),
        object.animate([
          { transform: "translateY(110vh) rotate(-50deg)", offset: 0 },
          { transform: "translateY(110vh) rotate(-50deg)", offset: 0.08, easing: "cubic-bezier(.2,.8,.3,1)" },
          { transform: "translateY(0) rotate(6deg)", offset: CLOSED },
          { transform: "translateY(0) rotate(6deg)", offset: CLOSED + STILL, easing: "cubic-bezier(.5,0,.8,.6)" },
          { transform: "translateY(-120vh) rotate(40deg)", offset: 0.78 },
          { transform: "translateY(-120vh) rotate(40deg)", offset: 1 },
        ], whole),
        type.animate([
          { transform: "translateY(140%)", offset: 0 },
          // The name rises once the road covers the screen; sooner its tops lay as dashes over the old page.
          { transform: "translateY(140%)", offset: 0.25, easing },
          { transform: "translateY(0)", offset: CLOSED },
          { transform: "translateY(0)", offset: CLOSED + STILL, easing: "cubic-bezier(.6,0,.7,.4)" },
          { transform: "translateY(-140%)", offset: 0.7 },
          { transform: "translateY(-140%)", offset: 1 },
        ], whole),
      ]);
      here = !held;
      if (!held) return;
      shut(to);
      turn = setTimeout(change, lag + duration * CLOSED);
    };
    const transition = (from: string, to: string, committed: boolean, held = false, covered?: Covered) => {
      if (from === to) return;
      const armed = intent.current?.from === from && intent.current.to === to;
      const shared = storyRoute(from) && storyRoute(to);
      const sharedPhoto = shared && (from === "/pribehy" || to === "/pribehy");
      // A second click on the same link changes nothing.
      if (!committed && armed && root.dataset.state === "full") return;
      if (!committed) intent.current = { from, to };
      else intent.current = null;
      if (document.hidden) { clear(); return; }
      if (reduced || shared) {
        clear();
        // A real shared photo stays exclusively under React's control.
        if (committed && (reduced || !document.startViewTransition || !sharedPhoto)) quiet();
      } else if (!committed || !armed) {
        // Another link before the pages have changed: the first page is not shown on the way.
        if (held) gate = null;
        clear();
        full(to, held, covered);
      } else if (root.dataset.state === "full") arrived();
      else quiet(); // the road has already opened again: the late page does not just jump in
    };
    run.current = transition;

    const click = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element
        ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      const from = route(location.pathname), to = route(url.pathname);
      if (from === to) { intent.current = null; clear(); return; }
      if (/\.[a-z0-9]+$/i.test(to)) return;
      const menu = link.closest<HTMLElement>("dialog[data-lag]");
      transition(from, to, false, true, menu ? {
        lag: Number(menu.dataset.lag), ground: link.dataset.ground!, name: link.dataset.name!, art: link.querySelector("svg")?.innerHTML ?? drawings[lookOf(to).thing],
      } : undefined);
    };
    // Back and forward change the page at once: the browser has already moved the scroll.
    const pop = () => transition(previous.current, route(location.pathname), false);
    const visibility = () => { if (document.hidden) clear(); };
    const resize = () => {
      if (innerWidth !== viewportWidth) { viewportWidth = innerWidth; clear(); }
    };
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", pop);
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", clear);
    window.addEventListener("resize", resize);
    return () => {
      clear();
      intent.current = null;
      run.current = null;
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", pop);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  useEffect(() => {
    const to = route(pathname), from = previous.current;
    previous.current = to;
    if (from !== to) run.current?.(from, to, true);
  }, [pathname]);

  return (
    <>
      <Suspense fallback={null}><Gate /></Suspense>
      <div ref={overlay} className={s.overlay} aria-hidden="true" data-route-transition data-state="idle">
        <i className={s.lead} data-route-lead />
        <div className={s.under} data-route-under>
          <i data-route-half />
          <i data-route-half />
        </div>
        <svg className={s.thing} viewBox="0 0 200 200" data-route-thing />
        <div className={s.panel}>
          <p className={s.mask}>
            <span className={s.type} data-route-type />
          </p>
        </div>
      </div>
    </>
  );
}
