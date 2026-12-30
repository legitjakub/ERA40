import { useEffect, useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

const words = [["lezione", "přednáška"], ["biblioteca", "knihovna"], ["esame", "zkouška"], ["amici", "přátelé"], ["domani", "zítra"], ["andiamo", "jdeme"]];

/** Sergio: six cards with Italian words; each turns over into Czech. */
export function Words({ help, finish }: Toy) {
  const [known, setKnown] = useState<number[]>([]), end = useRef(finish);
  useEffect(() => { if (known.length === words.length) end.current(); }, [known]);
  useEffect(() => {
    if (!help) return;
    const learn = setInterval(() => setKnown((now) => { const next = words.findIndex((_, i) => !now.includes(i)); return next < 0 ? now : [...now, next]; }), 220);
    return () => clearInterval(learn);
  }, [help]);
  return (
    <ul className={s.words} data-toy>
      {words.map(([italian, czech], i) => {
        const on = known.includes(i);
        return (
          <li key={italian}>
            <button type="button" data-ground="coral" data-on={on || undefined} onClick={() => setKnown((now) => (on ? now : [...now, i]))}>
              <span className="visually-hidden">{on ? `${italian}: ${czech}` : `${italian}, přeložit`}</span>
              <Fit key={on ? czech : italian} text={on ? czech : italian} h={17} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
