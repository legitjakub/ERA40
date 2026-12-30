import { useEffect, useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** Cards with foreign words; each turns over into Czech. */
export function Words({ help, finish, words }: Toy & { words: [string, string][] }) {
  const [known, setKnown] = useState<number[]>([]), end = useRef(finish);
  useEffect(() => { if (known.length === words.length) end.current(); }, [known, words]);
  useEffect(() => {
    if (!help) return;
    const learn = setInterval(() => setKnown((now) => { const next = words.findIndex((_, i) => !now.includes(i)); return next < 0 ? now : [...now, next]; }), 220);
    return () => clearInterval(learn);
  }, [help, words]);
  return (
    <ul className={s.words} style={{ gridTemplateRows: `repeat(${Math.ceil(words.length / 2)}, minmax(0, 1fr))` }} data-toy>
      {words.map(([foreign, czech], i) => {
        const on = known.includes(i);
        return (
          <li key={foreign}>
            <button type="button" data-ground="coral" data-on={on || undefined} onClick={() => setKnown((now) => (on ? now : [...now, i]))}>
              <span className="visually-hidden">{on ? `${foreign}: ${czech}` : `${foreign}, přeložit`}</span>
              <Fit key={on ? czech : foreign} text={on ? czech : foreign} h={17} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
