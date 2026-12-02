"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { fields } from "@/content/fields";
import s from "./RouteTransition.module.css";

const route = (path: string) => path.replace(/\/+$/, "") || "/";
const pageField = (path: string) =>
  ({ "/40-let": "#ffffff", "/tvoje-era": fields.sun, "/zapojte-se": fields.coral, "/o-projektu": fields.mint, "/pribehy": "#0b1b33" })[path] ?? "#ffffff";
/** Spec 024: the destination's own name arrives with its colour. */
const pageName = (path: string) =>
  ({ "/": "Erasmus+ navždy", "/40-let": "40 let v pohybu", "/tvoje-era": "Jaký jsi Erasmák?", "/zapojte-se": "Sdílet příběh", "/o-projektu": "O výročí", "/pribehy": "Příběhy", "/credits": "Zdroje", "/placeholders": "O příbězích", "/ochrana-osobnich-udaju": "Ochrana údajů" })[path] ?? "Erasmus+ navždy";
const storyRoute = (path: string) => /^\/pribehy(?:\/[^/]+)?$/.test(path);
const milliseconds = (value: string) =>
  parseFloat(value) * (value.trim().endsWith("ms") ? 1 : 1000);
type Intent = { from: string; to: string };
type Run = (from: string, to: string, committed: boolean) => void;

/** Spec 014. A visual handoff, never a router or a loading gate.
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
    const panel = root.querySelector<HTMLElement>("[data-route-panel]")!;
    const under = root.querySelector<HTMLElement>("[data-route-under]")!;
    const type = root.querySelector<HTMLElement>("[data-route-type]")!;
    const styles = getComputedStyle(root);
    const duration = milliseconds(styles.getPropertyValue("--dur-route"));
    const fade = milliseconds(styles.getPropertyValue("--dur-route-fade"));
    const easing = styles.getPropertyValue("--ease-out").trim();
    let animations: Animation[] = [];
    let deadline: ReturnType<typeof setTimeout> | undefined;
    let generation = 0;
    let viewportWidth = innerWidth;

    const clear = () => {
      generation++;
      clearTimeout(deadline);
      animations.forEach((animation) => animation.cancel());
      animations = [];
      root.removeAttribute("data-active");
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
      deadline = setTimeout(() => {
        if (current === generation) clear();
      }, duration + 200);
    };
    const quiet = () => {
      const main = [...document.querySelectorAll("main")].find(
        (element) => element.getClientRects().length > 0,
      );
      if (!main?.animate) return;
      root.dataset.state = "fade";
      track([main.animate([{ opacity: 0.72 }, { opacity: 1 }], { duration: fade, easing })]);
    };
    const full = (to: string) => {
      const colour = pageField(to);
      under.style.backgroundColor = colour;
      type.textContent = pageName(to);
      root.toggleAttribute("data-dark", colour === "#0b1b33");
      if (!panel.animate) return;
      root.dataset.state = "full";
      root.setAttribute("data-active", "");
      document.documentElement.classList.add(s.routing);
      track([
        // One sheet in the destination's colour; its edge is curved while it
        // moves and straight while it covers the screen.
        under.animate([
          { transform: "translateY(102%)", borderRadius: "50% 50% 0 0 / 14vh 14vh 0 0", offset: 0, easing },
          { transform: "translateY(0)", borderRadius: "0 0 0 0 / 0 0 0 0", offset: 0.2 },
          { transform: "translateY(0)", borderRadius: "0 0 0 0 / 0 0 0 0", offset: 0.62, easing },
          { transform: "translateY(-102%)", borderRadius: "0 0 50% 50% / 0 0 14vh 14vh", offset: 1 },
        ], { duration, fill: "both" }),
        panel.animate([{ opacity: 1 }, { opacity: 1 }], { duration, fill: "both" }),
        type.animate([
          { transform: "translateY(110%)", offset: 0 },
          { transform: "translateY(110%)", offset: 0.1, easing },
          { transform: "translateY(0)", offset: 0.34 },
          { transform: "translateY(0)", offset: 0.6, easing },
          { transform: "translateY(-110%)", offset: 0.8 },
          { transform: "translateY(-110%)", offset: 1 },
        ], { duration, fill: "both" }),
      ]);
    };
    const transition: Run = (from, to, committed) => {
      if (from === to) return;
      const armed = intent.current?.from === from && intent.current.to === to;
      const shared = storyRoute(from) && storyRoute(to);
      const sharedPhoto = shared && (from === "/pribehy" || to === "/pribehy");
      if (!committed) intent.current = { from, to };
      else intent.current = null;
      if (document.hidden) { clear(); return; }
      if (reduced || shared) {
        clear();
        // A real shared photo stays exclusively under React's control.
        if (committed && (reduced || !document.startViewTransition || !sharedPhoto)) quiet();
      } else if (!committed || !armed) {
        clear();
        full(to);
      }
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
      transition(from, to, false);
    };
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
    <div ref={overlay} className={s.overlay} aria-hidden="true" data-route-transition data-state="idle">
      <div className={s.under} data-route-under />
      <div className={s.panel} data-route-panel>
        <p className={s.mask}>
          <span className={s.type} data-route-type />
        </p>
      </div>
    </div>
  );
}
