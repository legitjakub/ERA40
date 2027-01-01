"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { chase } from "@/lib/motion/math";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./CursorRoad.module.css";

/** How many links the road has, how fast each follows the one before it, and where it leaves the plane, hidden under it. */
const LINKS = 9, FOLLOW = 38, TAIL = { x: 10, y: 12 };

/**
 * Spec 050 · the cursor is the paper plane of the chapters and it draws its
 * road behind it, the same line as between two towns in „Další příběh je
 * tvůj“. The quicker the hand, the longer the road; when the hand rests, the
 * road runs into the plane and nothing is drawn or counted any more.
 */
export function CursorRoad() {
  const root = useRef<SVGSVGElement>(null), reduced = usePrefersReducedMotion();
  useEffect(() => {
    const road = root.current, line = road?.firstElementChild;
    if (!road || !line || reduced) return;
    const at = Array.from({ length: LINKS }, () => ({ x: 0, y: 0 })), hand = { x: 0, y: 0 };
    let runs = false, known = false;
    const tick = (_: number, delta: number) => {
      const k = chase(FOLLOW, Math.min(0.034, delta / 1000));
      at[0].x = hand.x;
      at[0].y = hand.y;
      for (let i = 1; i < LINKS; i++) { at[i].x += (at[i - 1].x - at[i].x) * k; at[i].y += (at[i - 1].y - at[i].y) * k; }
      const end = at[LINKS - 1], long = Math.hypot(end.x - hand.x, end.y - hand.y);
      if (long < 1) return stop();
      let d = `M${hand.x} ${hand.y}`;
      for (let i = 1; i < LINKS - 1; i++) d += `Q${at[i].x.toFixed(1)} ${at[i].y.toFixed(1)} ${((at[i].x + at[i + 1].x) / 2).toFixed(1)} ${((at[i].y + at[i + 1].y) / 2).toFixed(1)}`;
      line.setAttribute("d", `${d}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
      // A short road is a thin one, so it never ends in a dot under the plane.
      road.style.strokeWidth = Math.min(5, long / 14).toFixed(2);
    };
    const stop = () => { runs = false; gsap.ticker.remove(tick); line.removeAttribute("d"); };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const x = event.clientX + TAIL.x, y = event.clientY + TAIL.y;
      // The road starts where the hand was, or there would be nothing to draw in the first frame.
      if (!runs && known) {
        runs = true;
        for (const link of at) { link.x = hand.x; link.y = hand.y; }
        gsap.ticker.add(tick);
      }
      known = true;
      hand.x = x;
      hand.y = y;
    };
    const leave = () => { known = false; stop(); };
    /** The colour of a key word on the ground under the plane. */
    const over = (event: PointerEvent) => {
      const ground = event.target instanceof Element && event.target.closest<HTMLElement>("[data-ground]")?.dataset.ground;
      if (ground) road.dataset.ground = ground; else delete road.dataset.ground;
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      document.documentElement.removeEventListener("pointerleave", leave);
      stop();
    };
  }, [reduced]);
  return <svg ref={root} className={s.road} data-cursor-road aria-hidden="true"><path /></svg>;
}
