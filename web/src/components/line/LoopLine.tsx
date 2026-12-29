"use client";

import { useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { loopPath } from "@/lib/line";
import s from "./LoopLine.module.css";

/*
 * Spec 032 · the line with one loop, drawn by the scroll. It fills its
 * parent: it comes in from the left and ends at the parent's link. Since spec
 * 037 only the footer of the quiet pages has it. Without motion it stands drawn.
 */
export function LoopLine() {
  const svg = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const drawing = svg.current, host = drawing?.parentElement;
      if (!drawing || !host) return;
      const path = drawing.querySelector("path")!;
      let L = 0, progress = reduced ? 1 : 0;
      const draw = () => {
        // Chrome throws on a point of an empty path: nothing is drawn before the first measure.
        if (!L) return;
        path.style.strokeDasharray = `${L.toFixed(1)} ${L.toFixed(1)}`;
        path.style.strokeDashoffset = `${(L * (1 - progress)).toFixed(1)}`;
        drawing.dataset.drawn = progress.toFixed(3);
      };
      const measure = () => {
        const base = host.getBoundingClientRect(), W = host.clientWidth, H = host.clientHeight;
        drawing.setAttribute("viewBox", `0 0 ${W} ${H}`);
        const g = host.querySelector("a")?.getBoundingClientRect();
        if (!g) return;
        path.setAttribute("d", loopPath(-8, H * 0.5, g.left - base.left - 14, g.top - base.top + g.height / 2, H * 0.2, [0, 1]));
        L = path.getTotalLength();
        draw();
      };
      const trigger = reduced ? null : ScrollTrigger.create({
        trigger: host,
        start: "top 95%",
        end: "bottom 80%",
        onUpdate: (self) => { progress = self.progress; draw(); },
        onRefresh: (self) => { progress = self.progress; draw(); },
      });
      const resize = new ResizeObserver(measure);
      resize.observe(host);
      measure();
      return () => {
        trigger?.kill();
        resize.disconnect();
        path.removeAttribute("style");
      };
    },
    { dependencies: [reduced] },
  );

  return (
    <svg ref={svg} className={s.line} aria-hidden="true" data-loop-line="footer">
      <path />
    </svg>
  );
}
