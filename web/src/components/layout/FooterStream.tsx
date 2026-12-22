"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import type { Crowd, Trail } from "@/lib/gl/crowd";
import { ease, smooth } from "@/lib/gl/core";
import s from "./SiteFooter.module.css";

/*
 * Spec 030 · the end of the pages. The crowd of the numbers walks on through
 * the footer, and it walks to the yellow button: the next story is yours.
 */
export function FooterStream({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const host = root.current, goal = host?.querySelector("a");
    if (!host || !goal || reduced) return;
    let people: Crowd | null = null, canvas: HTMLCanvasElement | null = null, frame = 0, last = 0, at = 0, seen = false, stopped = false, loading = false;
    const n = innerWidth < 720 ? 520 : 1000;
    const measure = () => {
      const width = host.clientWidth, height = host.clientHeight, end = goal.getBoundingClientRect().left - host.getBoundingClientRect().left - 6;
      const trail: Trail = { end, middle: height * 0.5, bend: height * 0.22, thick: height * 0.24 };
      host.style.setProperty("--goal", `${(trail.middle + Math.sin((end / width) * Math.PI * 2.1 + 0.5) * trail.bend).toFixed(1)}px`);
      const r = Math.sqrt((2 * end * (3 + trail.thick / 1.85)) / n) * 0.36, stream = new Float32Array(n * 4), before = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const u = (i * 0.7548776662) % 1, v = ((i * 0.569840291) % 1) * 2 - 1;
        stream.set([u, v, r, 0], i * 4);
        before.set([u, v * 3, 0, 0], i * 4);
      }
      const box = { x: 0, y: 0, w: width, h: height };
      people?.place([before, stream], [box, box], trail, [5, 5]);
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      at += (1 - at) * ease(1.6, dt);
      people?.draw({ at: smooth(0, 0.98, at), pick: null, you: { x: 0, y: 0, r: 0 } }, dt);
      frame = seen && people ? requestAnimationFrame(loop) : 0;
    };
    const load = async () => {
      loading = true;
      const { crowd } = await import("@/lib/gl/crowd");
      if (stopped) return;
      canvas = document.createElement("canvas");
      canvas.className = s.people;
      canvas.setAttribute("aria-hidden", "true");
      host.prepend(canvas);
      const seeds = Float32Array.from({ length: n * 4 }, (_, i) => ((i * 7919) % 1000) / 1000);
      try { people = crowd(canvas, seeds, { ink: [0.55, 0.706, 0.87], pale: [1, 1, 1] }); } catch { people = null; }
      if (!people) { canvas.remove(); return; }
      canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); people?.lose(); people = null; canvas?.remove(); });
      measure();
      size.observe(host);
      if (seen && !frame) frame = requestAnimationFrame(loop);
    };
    const size = new ResizeObserver(measure);
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !loading) void load();
      if (seen && people && !frame) { last = 0; frame = requestAnimationFrame(loop); }
    }, { rootMargin: "-1px 0px" });
    view.observe(host);
    const move = (event: PointerEvent) => { const r = host.getBoundingClientRect(); people?.hand(event.clientX - r.left, event.clientY - r.top, 1); };
    const leave = () => people?.hand(-999, -999, 0);
    host.addEventListener("pointermove", move, { passive: true });
    host.addEventListener("pointerleave", leave);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      view.disconnect(); size.disconnect();
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave);
      people?.stop();
      canvas?.remove();
    };
  }, [reduced]);
  return <div ref={root} className={s.stream}>{children}</div>;
}
