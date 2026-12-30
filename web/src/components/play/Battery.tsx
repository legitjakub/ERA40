import { useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { clamp } from "@/lib/motion/math";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** Baterie: it charges for as long as it is held and slowly runs down when it is not. */
export function Battery({ on, done, help, reduced, finish }: Toy) {
  const root = useRef<HTMLButtonElement>(null), held = useRef(false), charge = useRef(0.08), end = useRef(finish);
  useScene(
    () => {
      const [empty, full] = root.current!.querySelectorAll<HTMLElement>("[data-charge]");
      const show = () => {
        const text = `${Math.round(charge.current * 100)}\u00a0%`;
        if (empty.textContent !== text) empty.textContent = full.textContent = text;
        full.style.clipPath = `polygon(0 0, ${(charge.current * 104).toFixed(1)}% 0, ${(charge.current * 104 - 4).toFixed(1)}% 100%, 0 100%)`;
      };
      if (done || (help && reduced)) charge.current = 1;
      show();
      if (help && reduced) end.current();
      if (reduced || done || !on) return;
      const tick = (_: number, delta: number) => {
        const before = charge.current;
        charge.current = clamp(before + Math.min(0.034, delta / 1000) * (held.current || help ? 0.42 : -0.12), 0.08);
        if (charge.current !== before) show();
        if (charge.current === 1) end.current();
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    },
    { dependencies: [on, help, reduced, done], scope: root },
  );
  const hold = () => { held.current = true; if (reduced) finish(); }, rest = () => { held.current = false; };
  return (
    <button ref={root} type="button" className={s.battery} data-toy onPointerDown={hold} onPointerUp={rest} onPointerCancel={rest} onPointerLeave={rest}
      onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") hold(); }} onKeyUp={rest} onBlur={rest} onContextMenu={(event) => event.preventDefault()}>
      <span className="visually-hidden">Nabít baterii: </span>
      <span className={s.cell}><b data-charge>8&nbsp;%</b><b data-charge data-ground="sun" aria-hidden="true">8&nbsp;%</b></span>
    </button>
  );
}
