import { useRef } from "react";
import { Fit } from "@/components/type/Fit";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { chase, clamp } from "@/lib/motion/math";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

const loud = ["Zítra", "bez", "internetu!"], small = ["Jen v\u00a0jedné", "ulici. Na", "deset minut."];

/** Zprávy: under the glass a loud headline says what really happened; once all of it was read, the truth stays. */
export function Loupe({ on, done, help, reduced, finish }: Toy) {
  const root = useRef<HTMLDivElement>(null), end = useRef(finish);
  useScene(
    () => {
      const host = root.current!, truth = host.lastElementChild as HTMLElement;
      if (help && reduced) end.current();
      if (reduced || !on) return;
      const read = new Set<number>();
      let W = host.clientWidth, H = host.clientHeight, time = 0;
      const lens = { x: W * 0.7, y: H * 0.3, r: 0 }, hand = { x: lens.x, y: lens.y, on: false };
      const place = (event: PointerEvent) => { const box = host.getBoundingClientRect(); hand.x = event.clientX - box.left; hand.y = event.clientY - box.top; hand.on = true; };
      const tick = (_: number, delta: number) => {
        const dt = Math.min(0.034, delta / 1000);
        time += dt;
        if (help && !done) { hand.on = true; hand.y = H * (((time * 0.55) % 1) * 0.9 + 0.05); hand.x = W * (0.5 + 0.42 * Math.sin(time * 9)); }
        // Until somebody takes it, the glass wanders over the first line.
        else if (!hand.on) { hand.x = W * (0.5 + 0.32 * Math.sin(time * 0.9)); hand.y = H * 0.28; }
        const near = chase(hand.on ? 16 : 5, dt), full = Math.hypot(W, H), size = done ? full : Math.min(W * 0.24, H * 0.27);
        lens.x += (hand.x - lens.x) * near;
        lens.y += (hand.y - lens.y) * near;
        lens.r += (size - lens.r) * chase(done ? 5 : 9, dt);
        truth.style.clipPath = `circle(${lens.r.toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
        if (done || !hand.on) return;
        read.add(clamp(Math.floor((lens.y / H) * 3), 0, 2) * 3 + clamp(Math.floor((lens.x / W) * 3), 0, 2));
        if (read.size >= 7) end.current();
      };
      const room = new ResizeObserver(() => { W = host.clientWidth; H = host.clientHeight; });
      room.observe(host);
      host.addEventListener("pointermove", place);
      host.addEventListener("pointerdown", place);
      gsap.ticker.add(tick);
      return () => { gsap.ticker.remove(tick); room.disconnect(); host.removeEventListener("pointermove", place); host.removeEventListener("pointerdown", place); };
    },
    { dependencies: [on, help, reduced, done], scope: root },
  );
  return (
    <div ref={root} className={s.loupe} data-toy>
      <span className="visually-hidden">{loud.join(" ")} {small.join(" ")}</span>
      <p>{loud.map((line) => <Fit key={line} text={line} h={33} />)}</p>
      <p data-ground="sun">{small.map((line) => <Fit key={line} text={line} h={33} />)}</p>
    </div>
  );
}
