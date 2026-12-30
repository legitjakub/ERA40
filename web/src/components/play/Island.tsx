import { useEffect, useRef, useState } from "react";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** Five companies of the island and how much each weighs; both shores carry eight when it lies level. */
const firms: [name: string, weight: number, ground: string][] = [["Výroba", 5, "coral"], ["Stavba", 4, "sun"], ["Doprava", 3, "violet"], ["Turismus", 2, "teal"], ["Bistro", 2, "azure"]];
const level = [1, 0, 1, 0, 0];

/** Ostrov: a tap sends a company to the other shore; the island leans to the heavier one. */
export function Island({ done, help, finish, say }: Toy) {
  const [shore, setShore] = useState([1, 1, 1, 1, 1]), end = useRef(finish);
  const lean = firms.reduce((sum, [, weight], i) => sum + weight * (shore[i] ? 1 : -1), 0);
  const move = (i: number) => {
    if (done) return;
    const next = shore.map((side, k) => (k === i ? 1 - side : side)), left = Math.abs(firms.reduce((sum, [, weight], k) => sum + weight * (next[k] ? 1 : -1), 0));
    setShore(next);
    say(left > 7 ? "Pořád se převrací. Přesuň další." : left ? "Už jen kousek." : "");
  };
  useEffect(() => { if (!lean) end.current(); }, [lean]);
  useEffect(() => {
    if (!help) return;
    const step = setInterval(() => setShore((now) => { const k = now.findIndex((side, i) => side !== level[i]); return k < 0 ? now : now.map((side, i) => (i === k ? level[i] : side)); }), 420);
    return () => clearInterval(step);
  }, [help]);
  const floor = (i: number) => shore.slice(0, i).filter((side) => side === shore[i]).length;
  return (
    <div className={s.island} data-toy>
      <div className={s.land} style={{ rotate: `${lean * 0.95}deg` }}>
        <svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60C160-6 840-6 1000 60 940 190 720 260 500 260S60 190 0 60z" /><path d="M0 60C160-6 840-6 1000 60 830 128 170 128 0 60z" /></svg>
        {firms.map(([name, weight, ground], i) => (
          <button key={name} type="button" data-ground={ground} aria-label={`${name}, ${shore[i] ? "pravý" : "levý"} břeh`} onClick={() => move(i)}
            style={{ left: shore[i] ? "72%" : "28%", bottom: `calc(76% + ${floor(i) * 13.4}cqh)`, width: `${17 + weight * 5}%` }}>{name}</button>
        ))}
      </div>
      <svg className={s.sea} viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C90 0 160 0 250 30S410 60 500 30 660 0 750 30 910 60 1000 30V240H0z" /></svg>
    </div>
  );
}
