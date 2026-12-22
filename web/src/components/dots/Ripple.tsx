"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { wave } from "@/lib/dots";
import s from "./Ripple.module.css";

/*
 * Spec 029: what one person brought home spreads to the people around. Fills
 * its parent; the wave starts at the parent's [data-source] and keeps clear of
 * every [data-clear]. It opens once when it comes into view, and only moves
 * while it can be seen. Without motion it stands still, already open.
 */
export function Ripple() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const element = canvas.current, host = element?.parentElement, context = element?.getContext("2d");
    if (!element || !host || !context) return;
    let frame = 0, seen = false, opened = 0, W = 0, H = 0, cx = 0, cy = 0, inner = 0, clear: { left: number; right: number; top: number; bottom: number }[] = [];
    const measure = () => {
      const base = host.getBoundingClientRect(), ratio = Math.min(2, devicePixelRatio || 1);
      W = host.clientWidth; H = host.clientHeight;
      element.width = W * ratio; element.height = H * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const local = (r: DOMRect) => ({ left: r.left - base.left, right: r.right - base.left, top: r.top - base.top, bottom: r.bottom - base.top });
      const source = local(host.querySelector("[data-source]")!.getBoundingClientRect());
      cx = (source.left + source.right) / 2; cy = (source.top + source.bottom) / 2; inner = (source.right - source.left) / 2;
      clear = [...host.querySelectorAll("[data-clear]")].map((e) => local(e.getBoundingClientRect()));
    };
    const paint = (time: number) => {
      if (reduced) return wave(context, W, H, cx, cy, inner, 1, 0, clear);
      opened ||= time;
      const t = Math.min(1, Math.max(0, time - opened) / 2200);
      wave(context, W, H, cx, cy, inner, 1 - (1 - t) ** 3, time / 1000, clear);
      frame = seen ? requestAnimationFrame(paint) : 0;
    };
    const resize = new ResizeObserver(() => { measure(); if (reduced) paint(0); });
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame && !reduced) frame = requestAnimationFrame(paint);
    }, { threshold: 0.25 });
    resize.observe(host);
    view.observe(host);
    return () => { resize.disconnect(); view.disconnect(); cancelAnimationFrame(frame); };
  }, [reduced]);
  return <canvas ref={canvas} className={s.ripple} aria-hidden="true" />;
}
