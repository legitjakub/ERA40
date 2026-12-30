import { useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** Rebecca: a sign swings on one screw; touched when it is level, it stays for good. */
export function Plate({ on, done, help, reduced, finish, say }: Toy) {
  const root = useRef<HTMLButtonElement>(null), angle = useRef(12), slower = useRef(1), end = useRef(finish);
  useScene(
    () => {
      const plate = root.current!.lastElementChild as HTMLElement;
      if (help) end.current();
      if (reduced || done || help || !on) return;
      let way = 1.2;
      const tick = (_: number, delta: number) => {
        way += Math.min(0.034, delta / 1000) * 2.1 * slower.current;
        angle.current = 10 + 17 * Math.sin(way);
        plate.style.transform = `rotate(${angle.current.toFixed(2)}deg)`;
      };
      gsap.ticker.add(tick);
      return () => { gsap.ticker.remove(tick); plate.style.transform = ""; };
    },
    { dependencies: [on, help, reduced, done], scope: root },
  );
  const fix = () => {
    if (done) return;
    if (reduced || Math.abs(angle.current) < 4.5) return finish();
    // Every miss makes the plate swing a little slower.
    slower.current = Math.max(0.45, slower.current * 0.85);
    say(Math.abs(angle.current) < 9 ? "Těsně. Ještě kousek." : "Je nakřivo. Počkej, až se srovná.");
  };
  return (
    <button ref={root} type="button" className={s.wall} data-toy onPointerDown={fix} onClick={(event) => { if (!event.detail) fix(); }}>
      <span className="visually-hidden">Srovnat ceduli: </span>
      <span className={s.plate}><b>{done ? "Otevřeno" : "Zavřeno"}</b><i /><i /></span>
    </button>
  );
}
