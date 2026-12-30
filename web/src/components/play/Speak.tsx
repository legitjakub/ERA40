import { useRef } from "react";
import { Fit } from "@/components/type/Fit";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { clamp, mix } from "@/lib/motion/math";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** The word starts as a whisper and grows for as long as it is held. */
export function Speak({ on, done, help, reduced, finish, word }: Toy & { word: string }) {
  const root = useRef<HTMLButtonElement>(null), held = useRef(false), end = useRef(finish);
  useScene(
    () => {
      const words = root.current!.lastElementChild as HTMLElement;
      if (help && reduced) end.current();
      if (reduced || done || !on) return;
      let loud = 0, over = false;
      const tick = (_: number, delta: number) => {
        if (over || (!loud && !held.current && !help)) return;
        loud = clamp(loud + Math.min(0.034, delta / 1000) * (held.current || help ? 0.5 : -1.1));
        // The louder, the more the letters tremble.
        const shake = loud < 1 ? loud * loud * 7 : 0, off = () => ((Math.random() - 0.5) * shake).toFixed(1);
        words.style.transform = `translate(${off()}px, ${off()}px) scale(${mix(0.44, 1, loud * loud).toFixed(4)})`;
        if (loud === 1) { over = true; end.current(); }
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    },
    { dependencies: [on, help, reduced, done], scope: root },
  );
  const hold = () => { held.current = true; if (reduced) finish(); }, rest = () => { held.current = false; };
  return (
    <button ref={root} type="button" className={s.speak} data-toy onPointerDown={hold} onPointerUp={rest} onPointerCancel={rest} onPointerLeave={rest}
      onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") hold(); }} onKeyUp={rest} onBlur={rest} onContextMenu={(event) => event.preventDefault()}>
      <span className="visually-hidden">Podrž: {word}</span>
      <span>
        <Fit text={word} h={48} />
      </span>
    </button>
  );
}
