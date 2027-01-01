"use client";

import { useRef, type CSSProperties } from "react";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { CALM, calm, cover, rests } from "@/lib/motion/calm";
import { pointer } from "@/lib/motion/fit";
import { chase, clamp, mix } from "@/lib/motion/math";
import { drawings, type Drawing } from "./drawings";
import s from "./Passage.module.css";

type Span = [from: number, to: number];
/** x in widths of the screen, y in heights above the seam, turn in degrees; `bow` lifts the middle of the way. */
type Flight = { x: Span; y: Span; turn: Span; bow?: number; size?: number };

/*
 * Spec 036 · the way widens. Between two chapters the line of the Trasa runs
 * ahead to the horizon, the road behind it opens in the colour of the chapter
 * that comes, and one thing people carry flies over the seam. After Maxima
 * Therapy, whose scenes open from one point because their line is "See life
 * from a different angle"; ours is that the way widens. The layer has no
 * height of its own and takes no scroll. Without motion it is not there.
 *
 * Spec 047 · on a phone the browser lands a swipe in a third of a second, so
 * there the road does not hang on the seam: it opens over the whole screen in
 * its own time, first in one colour, then in the colour of the chapter that
 * comes, the thing flies by large and the chapter is uncovered from the top.
 * Spec 052 · the first colour comes up with the seam itself, so nobody sees the
 * chapter before its time; on the way back the colour of the chapter goes down
 * with the seam before the scene above it.
 */
export function Passage({ to, lead, line = "sun", thing, flight, writes = false, rides = false }: {
  /** The ground of the chapter that comes; without it only the thing passes. */
  to?: string; lead?: string; line?: string;
  thing: Drawing; flight?: Flight;
  /** The thing holds the end of the line. */
  writes?: boolean;
  /** The thing rolls along the top of the name that closes the page. */
  rides?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      host.dataset.live = "";
      const slow = parts && rests(host), whole = slow && !rides; // the way is the whole screen
      host.toggleAttribute("data-whole", whole);
      const sky = host.querySelector<HTMLElement>("[data-sky]")!, object = host.querySelector<HTMLElement>("[data-flying]")!, air = object.parentElement!, bar = document.querySelector("header[data-film]");
      const [ahead, road, trace] = ["lead", "road", "trace"].map((name) => host.querySelector<HTMLElement>(`[data-${name}]`));
      const out = gsap.parseEase("power2.out"), both = gsap.parseEase("power2.inOut"), wide = gsap.parseEase("power1.inOut");
      const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
      const push = { x: 0, y: 0, turn: 0 };
      let seen = false, size = 0, W = 0, H = 0, head = 0, rail = 0, at = -1, was = 0;

      /** A road from the seam to the horizon, gone once the chapter is `there`; returns half its width where the screen ends. */
      const open = (layer: HTMLElement, p: number, there: boolean) => {
        const shown = p > 0 && !there ? "visible" : "hidden";
        if (layer.style.visibility !== shown) layer.style.visibility = shown;
        const top = 1.08 * out(part(p, 0, 0.5)), far = W * (0.02 + 0.6 * wide(part(p, 0.1, 1))), foot = W * 0.51;
        const y = (H * (1 - top)).toFixed(1), c = W / 2;
        layer.style.clipPath = `polygon(${(c - far).toFixed(1)}px ${y}px, ${(c + far).toFixed(1)}px ${y}px, ${(c + foot).toFixed(1)}px 100%, ${(c - foot).toFixed(1)}px 100%)`;
        const edge = 1 - p;
        return top >= edge ? mix(foot, far, edge / top) : 0;
      };
      /** How high the line has got; a pencil stays on the screen while it draws. */
      const reachOf = (p: number) => (writes ? Math.min(1.1 * out(part(p, 0, 0.44)), (1 - p) * 0.62) : 1.1 * out(part(p, 0, 0.44)));
      /** Puts the thing at x from the left and y from the seam, or from the floor of the screen. */
      const put = (x: number, y: number, turn: number, dt: number) => {
        // A hand that comes near pushes the thing out of its way.
        const box = sky.getBoundingClientRect(), dx = x - (pointer.x - box.left), dy = H - y - (pointer.y - box.top), d = Math.hypot(dx, dy) || 1;
        air.style.clipPath = `inset(${Math.max(0, head - box.top).toFixed(1)}px 0 0)`;
        const near = pointer.on ? clamp(1 - d / (size * 0.9)) : 0, k = chase(near ? 9 : 4, dt);
        push.x += ((dx / d) * near * size * 0.55 - push.x) * k;
        push.y += ((dy / d) * near * size * 0.55 - push.y) * k;
        push.turn += (near * (dx < 0 ? -42 : 42) - push.turn) * k;
        const cx = writes ? 0.07 : 0.5, cy = writes ? 0.93 : 0.5;
        object.style.transform = `translate3d(${(x + push.x - size * cx).toFixed(1)}px, ${(H - y + push.y - size * cy).toFixed(1)}px, 0) rotate(${(turn + push.turn).toFixed(2)}deg)`;
      };
      const trail = (tip: number, foot: number) => {
        const c = W / 2, thick = Math.max(3.5, W * 0.006), at = (y: number) => `${(H * (1 - y)).toFixed(1)}px`;
        trace!.style.clipPath = `polygon(${c - thick * 0.35}px ${at(tip)}, ${c + thick * 0.35}px ${at(tip)}, ${c + thick}px ${at(foot)}, ${c - thick}px ${at(foot)})`;
        trace!.style.visibility = tip > foot ? "visible" : "hidden";
      };
      const tint = (ground: string) => { if (sky.dataset.head !== ground) sky.dataset.head = ground; };

      /** Phones: `q` is time, 0 … 1; the way itself ends at ROAD, then the chapter is uncovered. */
      const ROAD = 0.66, tell = {};
      const flood = (q: number, dt: number, seam: number, lap: number) => {
        const u = clamp(q / ROAD), off = both(part(q, ROAD, 1)), on = to ? (q > 0 || seam < H - 1) && (q < 1 || seam > 1) : q > 0 && q < 1;
        sky.style.visibility = on ? "visible" : "hidden";
        cover(tell, !!to && on && q > 0.12 && q < ROAD + 0.08);
        if (!on) {
          // Each ground has a visibility of its own, so it stays behind when only the layer hides.
          for (const layer of [ahead, road, trace]) if (layer) layer.style.visibility = "hidden";
          return tint("");
        }
        if (road && ahead) {
          const first = open(ahead, part(u, 0, 0.56), off > 0), second = open(road, part(u, 0.2, 1), false), edge = W / 2 - W * 0.17, line = head * 0.4;
          // The page moves on its own thread, a frame ahead: the colour laps over the seam by as much.
          if (off > 0) {
            const up = seam > 0 ? seam + lap : 0, left = Math.max(up, H * (off * 1.14 - 0.14)), right = Math.max(up, H * off * 1.02);
            road.style.clipPath = `polygon(0 0, 100% 0, 100% ${up.toFixed(1)}px, 0 ${up.toFixed(1)}px, 0 ${left.toFixed(1)}px, 100% ${right.toFixed(1)}px, 100% 100%, 0 100%)`;
          } else if (seam < H) {
            const peak = H * 0.34 * Math.sin(Math.PI * clamp(1 - seam / H)), foot = seam - lap, c = W / 2, top = clamp(1.08 * out(part(part(u, 0, 0.56), 0, 0.5)));
            const high = Math.min(foot - peak, H * (1 - top)), far = W * (0.02 + 0.6 * wide(part(part(u, 0, 0.56), 0.1, 1)));
            ahead.style.visibility = "visible";
            ahead.style.clipPath = `polygon(0 ${foot.toFixed(1)}px, ${(c - far).toFixed(1)}px ${high.toFixed(1)}px, ${(c + far).toFixed(1)}px ${high.toFixed(1)}px, 100% ${foot.toFixed(1)}px, 100% 100%, 0 100%)`;
          }
          if (!writes) trail(1.12 * both(part(u, 0.08, 0.62)), 1.14 * both(part(u, 0.42, 0.96)));
          tint(off > 0 ? (seam > line ? to! : "") : second > edge ? to! : first > edge || seam < line ? lead! : "");
        }
        // Quick in, slow in the middle where everybody sees it, quick out.
        const fly = clamp(part(q, 0.03, to ? 0.94 : 1)), v = fly + (Math.sin(fly * Math.PI * 2) / (Math.PI * 2)) * (to ? 0.62 : 0.3);
        if (writes) {
          const y = 1.42 * v - 0.12;
          trail(y, 1.16 * both(part(u, 0.62, 1)));
          return put(W / 2, H * y, mix(-10, 12, v) + Math.sin(fly * 26) * 6 * (1 - fly), dt);
        }
        const way = flight!, x = W * mix(...way.x, v), across = Math.abs(way.x[1] - way.x[0]) > 1;
        put(across ? x : clamp(x, size * 0.58, W - size * 0.58), H * (mix(...way.y, v) + v * (across ? 0.55 : 1) + (way.bow ?? 0) * 0.15 * Math.sin(v * Math.PI)), mix(...way.turn, v), dt);
      };
      /** Where time goes: with a finger that only drags a little way, held while the seam is on the screen, then to the end. */
      const run = (dt: number, real: number) => {
        const top = host.getBoundingClientRect().top / H, p = clamp(1 - top), far = Math.abs(top - was);
        was = top;
        const goal = p < 0.05 ? 0 : p > 0.95 ? 1 : !to ? (p > 0.4 ? 1 : p * 0.5) : p > 0.4 ? ROAD - 0.01 : p * 0.6;
        // A jump of the page, not a swipe. Measured by the real length of the frame: a phone that
        // drops a few of them moves far in one and the way must be seen all the same.
        if (at < 0 || far > 1.3 || far / real > 14) at = p > 0.4 ? 1 : 0;
        else at = calm(at, goal, goal, dt * (top < -0.06 || top > 1.06 ? 5 : to && at > ROAD && goal < at ? 2.4 : 1), to ? CALM.road : CALM.fly);
        flood(at, dt, H * clamp(top), H * (0.012 + Math.min(0.25, far * 1.3)));
      };

      const draw = (dt: number, real = dt) => {
        if (whole) return run(Math.min(real, 0.13), Math.max(real, 0.001)); // real time: a slow phone is not kept waiting
        // A scene that stands shows nothing of the next one, and what still waits for a hand
        // (the button of a form) is not covered before it has gone up out of the way (spec 052).
        const seam = host.getBoundingClientRect().top, keep = document.querySelector("[data-keep]")?.getBoundingClientRect().bottom ?? seam;
        let p = part(clamp(1 - seam / H), keep < seam ? Math.max(0.02, 0.72 - (seam - keep) / H) : 0.02, 1);
        if (slow) p = at = at < 0 ? p : calm(at, p, p, dt, CALM.ride);
        if (road && ahead && trace) {
          open(ahead, clamp(p * 1.12), p >= 1);
          const reach = open(road, clamp((p - 0.04) / 0.96), p >= 1);
          // The line runs first, then its foot leaves after it.
          const tip = reachOf(p);
          trail(tip, (writes ? tip : 1.12) * both(part(p, 0.4, 0.9)));
          // The header changes colour when the road is under the middle of its words:
          // first of the links, which stand nearer the axis, then of the name.
          const head = reach > W / 2 - Math.min(170, W * 0.17) && p < 1 ? to! : "";
          tint(head);
          sky.toggleAttribute("data-right", p < 1 && !head && reach > W * (W < 768 ? 0.4 : 0.28));
        }
        let x: number, y: number, turn: number;
        if (writes) {
          x = W / 2;
          y = H * reachOf(p) - size * 1.15 * (1 - part(p, 0, 0.16));
          turn = mix(-8, 14, p) + Math.sin(p * 30) * 7 * (1 - p);
        } else {
          const way = flight!;
          x = W * mix(...way.x, p);
          y = rides ? size / 2 - rail : H * (mix(...way.y, p) + (way.bow ?? 0) * Math.sin(p * Math.PI));
          turn = mix(...way.turn, p);
        }
        put(x, y, turn, dt);
      };
      const measure = () => {
        W = host.clientWidth;
        H = whole ? sky.offsetHeight : innerHeight;
        size = object.offsetWidth;
        // The top of the name that closes the page, under the seam.
        if (rides) rail = parseFloat(getComputedStyle(document.querySelector("[data-closing]")!).paddingTop);
        head = bar?.getBoundingClientRect().bottom ?? 0;
        draw(1);
      };
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; draw(1); }, { rootMargin: whole ? "100% 0px" : "0px" }), room = new ResizeObserver(measure);
      measure();
      view.observe(whole ? host : sky);
      room.observe(sky);
      const tick = (_: number, delta: number) => { if (seen) draw(Math.min(0.034, delta / 1000), delta / 1000); };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        view.disconnect();
        room.disconnect();
        delete host.dataset.live;
        host.removeAttribute("data-whole");
        cover(tell, false);
        sky.removeAttribute("style");
        air.removeAttribute("style");
        sky.dataset.head = "";
        sky.removeAttribute("data-right");
      };
    },
    { dependencies: [reduced, parts], scope: root },
  );

  return (
    <div ref={root} className={s.passage} data-passage={to ?? thing} data-rides={rides || undefined} aria-hidden="true">
      <div className={s.sky} data-sky data-head="" data-next={to}>
        {to && (
          <>
            <i data-lead data-ground={lead} />
            <i data-road data-ground={to} />
            <i data-trace data-ground={line} />
          </>
        )}
        {/* A drawing never crosses the menu: it comes out from under the header. */}
        <div className={s.air} data-air><span className={s.thing} data-flying={thing} style={{ "--size": flight?.size ?? 1, transformOrigin: writes ? "7% 93%" : undefined } as CSSProperties}>
          <svg viewBox="0 0 200 200" dangerouslySetInnerHTML={{ __html: drawings[thing] }} />
        </span></div>
      </div>
    </div>
  );
}
