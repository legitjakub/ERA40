"use client";

import { useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { loopPath } from "@/lib/line";
import s from "./LoopLine.module.css";

/*
 * Spec 032 · the line with one loop, drawn by the scroll. It fills its
 * parent. On a story ("story") it leaves the circle of the photo
 * ([data-source]) and runs on past the edge, to the next story. In the footer
 * ("footer") it comes in from the left and ends at the parent's link.
 * Without motion it stands drawn.
 */
export function LoopLine({ kind }: { kind: "story" | "footer" }) {
  const svg = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();

  useScene(
    () => {
      const drawing = svg.current, host = drawing?.parentElement;
      if (!drawing || !host) return;
      const path = drawing.querySelector("path")!, head = drawing.querySelector("circle")!;
      let L = 0, progress = reduced ? 1 : 0;
      const draw = () => {
        // Chrome throws on a point of an empty path: nothing is drawn before the first measure.
        if (!L) return;
        path.style.strokeDasharray = `${L.toFixed(1)} ${L.toFixed(1)}`;
        path.style.strokeDashoffset = `${(L * (1 - progress)).toFixed(1)}`;
        const at = path.getPointAtLength(L * progress);
        head.setAttribute("cx", at.x.toFixed(1));
        head.setAttribute("cy", at.y.toFixed(1));
        head.style.opacity = reduced || progress < 0.01 || progress > 0.995 ? "0" : "1";
        drawing.dataset.drawn = progress.toFixed(3);
      };
      const measure = () => {
        const base = host.getBoundingClientRect(), W = host.clientWidth, H = host.clientHeight;
        drawing.setAttribute("viewBox", `0 0 ${W} ${H}`);
        let d = "";
        if (kind === "story") {
          const c = host.querySelector("[data-source]")?.getBoundingClientRect();
          if (!c) return;
          const ax = c.left - base.left + c.width / 2, ay = c.bottom - base.top + 6;
          d = loopPath(ax, ay, Math.min(W - 8, ax + W * 0.18), H + 12, 56, [1, 0]);
        } else {
          const g = host.querySelector("a")?.getBoundingClientRect();
          if (!g) return;
          d = loopPath(-8, H * 0.5, g.left - base.left - 14, g.top - base.top + g.height / 2, H * 0.2, [0, 1]);
        }
        path.setAttribute("d", d);
        L = path.getTotalLength();
        draw();
      };
      const trigger = reduced ? null : ScrollTrigger.create({
        trigger: host,
        start: kind === "story" ? "top 60%" : "top 95%",
        end: kind === "story" ? "bottom bottom" : "bottom 80%",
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
        head.removeAttribute("style");
      };
    },
    { dependencies: [reduced, kind] },
  );

  return (
    <svg ref={svg} className={`${s.line} ${s[kind]}`} aria-hidden="true" data-loop-line={kind}>
      <path />
      <circle r="7" cx="-20" cy="-20" />
    </svg>
  );
}
