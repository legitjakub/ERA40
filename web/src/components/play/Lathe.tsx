import { useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { clamp } from "@/lib/motion/math";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

const N = 96, RAW = 176;
/** The drawing: [how far along the piece, its radius there]. */
const plan = [[0, 150], [0.1, 150], [0.12, 84], [0.18, 84], [0.4, 158], [0.64, 52], [0.72, 52], [0.87, 118], [1, 30]];
const goal = Array.from({ length: N }, (_, i) => {
  const u = i / (N - 1), k = Math.max(1, plan.findIndex(([at]) => at >= u)), [a, from] = plan[k - 1], [b, to] = plan[k];
  return from + (to - from) * (0.5 - Math.cos(clamp((u - a) / (b - a)) * Math.PI) / 2);
});
const outline = (radius: number[], width: number, left: number) => {
  const x = (i: number) => (left + (i / (N - 1)) * width).toFixed(1);
  return `M${radius.map((r, i) => `${x(i)} ${(200 - r).toFixed(1)}`).join("L")}L${radius.map((_, i) => `${x(N - 1 - i)} ${(200 + radius[N - 1 - i]).toFixed(1)}`).join("L")}Z`;
};

/** Inženýři: a piece turns on the lathe, the knife follows the hand and never cuts below the drawing. */
export function Lathe({ on, done, help, reduced, finish }: Toy) {
  const root = useRef<HTMLDivElement>(null), end = useRef(finish), left = useRef<number[]>([]);
  useScene(
    () => {
      const host = root.current!, svg = host.querySelector("svg")!;
      const [piece, plan, knife] = ["piece", "plan", "knife"].map((name) => svg.querySelector<SVGElement>(`[data-${name}]`)!), shine = [...svg.querySelectorAll<SVGPathElement>("[data-shine] path")];
      if (!left.current.length) left.current = goal.map(() => RAW);
      const radius = left.current, from = 74;
      let width = 0, turn = 0, seen = true;
      const hand = { x: 0, y: 0, on: false };
      const show = () => {
        piece.setAttribute("d", outline(radius, width, from));
        // Stripes run over the round surface, so the piece turns.
        shine.forEach((line, k) => {
          const a = (turn + k / shine.length) % 1, y = -Math.cos(a * Math.PI);
          line.setAttribute("d", `M${radius.map((r, i) => `${(from + (i / (N - 1)) * width).toFixed(1)} ${(200 + r * y * 0.97).toFixed(1)}`).join("L")}`);
          line.style.opacity = (Math.sin(a * Math.PI) * 0.5).toFixed(2);
        });
      };
      const measure = () => {
        const box = svg.getBoundingClientRect(), total = clamp((box.width / box.height) * 400, 420, 1500);
        width = total - from - 40;
        svg.setAttribute("viewBox", `0 0 ${total.toFixed(0)} 400`);
        plan.setAttribute("d", outline(goal, width, from));
        show();
      };
      const finishNow = () => { goal.forEach((r, i) => { radius[i] = r; }); show(); end.current(); };
      const room = new ResizeObserver(measure);
      measure();
      room.observe(svg);
      if (help && reduced) finishNow();
      const place = (event: PointerEvent) => {
        const m = svg.getScreenCTM()!;
        hand.x = (event.clientX - m.e) / m.a;
        hand.y = (event.clientY - m.f) / m.d;
      };
      const down = (event: PointerEvent) => { place(event); hand.on = true; if (reduced) finishNow(); };
      const up = () => { hand.on = false; };
      let run = 0;
      const tick = (_: number, delta: number) => {
        if (!seen) return;
        const dt = Math.min(0.034, delta / 1000);
        turn = (turn + dt * 0.9) % 1;
        if (help) { run += dt * 0.75; hand.x = from + (run % 1) * width; hand.on = true; }
        const at = ((hand.x - from) / width) * (N - 1), near = hand.on && at > -4 && at < N + 3;
        let rest = 0;
        for (let i = 0; i < N; i++) {
          const bite = near ? Math.max(0, 1 - Math.abs(i - at) / (help ? 16 : 7)) : 0;
          // The knife goes as deep as the hand holds it, a layer at a time.
          const deep = help ? goal[i] : Math.max(goal[i], Math.abs(hand.y - 200) - 24);
          if (bite) radius[i] = Math.max(Math.min(radius[i], deep), radius[i] - bite * dt * (help ? 1500 : 420));
          rest = Math.max(rest, radius[i] - goal[i]);
        }
        const under = hand.y > 200, i = clamp(Math.round(at), 0, N - 1), y = under ? 200 + radius[i] : 200 - radius[i];
        knife.style.visibility = near && !done ? "visible" : "hidden";
        knife.setAttribute("transform", `translate(${hand.x.toFixed(1)} ${y.toFixed(1)}) scale(1 ${under ? 1 : -1})`);
        show();
        if (rest < 5 && !done) finishNow();
      };
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
      view.observe(host);
      host.addEventListener("pointerdown", down);
      host.addEventListener("pointermove", place);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", up);
      if (!reduced && on) gsap.ticker.add(tick);
      return () => {
        gsap.ticker.remove(tick);
        room.disconnect();
        view.disconnect();
        host.removeEventListener("pointerdown", down);
        host.removeEventListener("pointermove", place);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", up);
      };
    },
    { dependencies: [on, help, reduced, done], scope: root },
  );
  return (
    <div ref={root} className={s.lathe} data-toy>
      <svg viewBox="0 0 1000 400" role="img" aria-label="Kus na soustruhu a jeho nákres">
        <path className={s.chuck} d="M0 60h44l30 40v200l-30 40H0z" />
        <path data-piece /><g data-shine><path /><path /><path /></g><path data-plan />
        <path data-knife className={s.knife} d="M0 0l18 34v90h-36V34z" />
      </svg>
    </div>
  );
}
