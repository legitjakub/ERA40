"use client";

import { useRef, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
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

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      host.dataset.live = "";
      const sky = host.querySelector<HTMLElement>("[data-sky]")!, object = host.querySelector<HTMLElement>("[data-flying]")!, air = object.parentElement!, bar = document.querySelector("header[data-film]");
      const [ahead, road, trace] = ["lead", "road", "trace"].map((name) => host.querySelector<HTMLElement>(`[data-${name}]`));
      const out = gsap.parseEase("power2.out"), both = gsap.parseEase("power2.inOut"), wide = gsap.parseEase("power1.inOut");
      const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
      const push = { x: 0, y: 0, turn: 0 };
      let seen = false, size = 0, W = 0, H = 0, head = 0;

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
      const draw = (dt: number) => {
        // A scene that stands shows nothing of the next one.
        const p = part(clamp(1 - host.getBoundingClientRect().top / H), 0.02, 1);
        if (road && ahead && trace) {
          open(ahead, clamp(p * 1.12), p >= 1);
          const reach = open(road, clamp((p - 0.04) / 0.96), p >= 1);
          // The line runs first, then its foot leaves after it.
          const tip = reachOf(p), foot = (writes ? tip : 1.12) * both(part(p, 0.4, 0.9)), c = W / 2, thick = Math.max(3.5, W * 0.006);
          const at = (y: number) => `${(H * (1 - y)).toFixed(1)}px`;
          trace.style.clipPath = `polygon(${c - thick * 0.35}px ${at(tip)}, ${c + thick * 0.35}px ${at(tip)}, ${c + thick}px ${at(foot)}, ${c - thick}px ${at(foot)})`;
          trace.style.visibility = tip > foot ? "visible" : "hidden";
          // The header changes colour when the road is under the middle of its words:
          // first of the links, which stand nearer the axis, then of the name.
          const head = reach > W / 2 - Math.min(170, W * 0.17) && p < 1 ? to! : "";
          if (sky.dataset.head !== head) sky.dataset.head = head;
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
          // The name of the page stands one header (8 svh, 64 to 80 px) under the seam.
          y = rides ? size / 2 - Math.min(80, Math.max(64, H * 0.08)) : H * (mix(...way.y, p) + (way.bow ?? 0) * Math.sin(p * Math.PI));
          turn = mix(...way.turn, p);
        }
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
      const measure = () => {
        W = host.clientWidth;
        H = innerHeight;
        size = object.offsetWidth;
        head = bar?.getBoundingClientRect().bottom ?? 0;
        draw(1);
      };
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; draw(1); }), room = new ResizeObserver(measure);
      measure();
      view.observe(sky);
      room.observe(sky);
      const tick = (_: number, delta: number) => { if (seen) draw(Math.min(0.034, delta / 1000)); };
      gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        view.disconnect();
        room.disconnect();
        delete host.dataset.live;
        air.removeAttribute("style");
        sky.dataset.head = "";
        sky.removeAttribute("data-right");
      };
    },
    { dependencies: [reduced], scope: root },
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
