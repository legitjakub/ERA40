import { useEffect, useRef, useState } from "react";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

const grounds = ["sun", "coral", "violet", "orange", "teal", "green"];
/** The place of every tile when `n` of them share the room in rows as even as they can be. */
const share = (n: number) => {
  const rows = Math.round(Math.sqrt(n / 1.3)) || 1, start = (row: number) => Math.floor((row * n) / rows);
  return Array.from({ length: rows }, (_, row) => {
    const many = start(row + 1) - start(row);
    return Array.from({ length: many }, (_, i) => ({ left: `${(100 / many) * i}%`, top: `${(100 / rows) * row}%`, width: `${100 / many}%`, height: `${100 / rows}%`, fontSize: `min(${62 / rows}cqh, ${46 / many}cqw)` }));
  }).flat();
};

/** One becomes many: a tap adds one more, a held finger goes on adding, and everybody makes room. */
export function Grow({ to, done, help, finish, say }: Toy & { to: number }) {
  const [n, setN] = useState(1), [held, setHeld] = useState(false), tell = useRef({ finish, say });
  const more = () => setN((now) => Math.min(to, now + 1)), rest = () => setHeld(false);
  useEffect(() => {
    if (n > 1) tell.current.say(`${n} z ${to}`);
    if (n === to) tell.current.finish();
  }, [n, to]);
  useEffect(() => {
    if ((!help && !held) || done) return;
    const round = setInterval(() => setN((now) => Math.min(to, now + 1)), 170);
    return () => clearInterval(round);
  }, [help, held, done, to]);
  return (
    <button type="button" className={s.grow} data-toy onClick={more} onPointerDown={() => setHeld(true)} onPointerUp={rest} onPointerCancel={rest} onPointerLeave={rest} onContextMenu={(event) => event.preventDefault()}>
      <span className="visually-hidden">Přidat další. Teď: </span>
      {share(n).map((place, i) => <b key={i} data-ground={grounds[i % grounds.length]} aria-hidden={i < n - 1 || undefined} style={place}><span>{i + 1}</span></b>)}
    </button>
  );
}
