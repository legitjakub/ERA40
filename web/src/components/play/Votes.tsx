import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** Three rows of a parliament, 3 + 5 + 7 seats: how far round and how far out each one stands. */
const seats = [3, 5, 7].flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ turn: -78 + (156 / (n - 1)) * i, row })));
const most = Math.floor(seats.length / 2) + 1;

/** Anne: every seat a hand passes over says yes; eight of fifteen carry the motion. */
export function Votes({ done, help, finish }: Toy) {
  const [yes, setYes] = useState<number[]>([]), end = useRef(finish);
  const vote = (i: number) => setYes((now) => (done || now.includes(i) ? now : [...now, i]));
  useEffect(() => { if (yes.length >= most) end.current(); }, [yes]);
  useEffect(() => {
    if (!help) return;
    const round = setInterval(() => setYes((now) => { const next = seats.findIndex((_, i) => !now.includes(i)); return next < 0 || now.length >= most ? now : [...now, next]; }), 130);
    return () => clearInterval(round);
  }, [help]);
  // A finger keeps its first target, so the seat under it is looked up.
  const pass = (event: PointerEvent) => {
    const seat = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-seat]");
    if (seat) vote(Number(seat.dataset.seat));
  };
  return (
    <div className={s.votes} data-toy onPointerMove={pass}>
      {seats.map(({ turn, row }, i) => {
        const on = yes.includes(i);
        return (
          <button key={i} type="button" data-seat={i} data-on={on || undefined} aria-pressed={on} onClick={() => vote(i)}
            style={{ left: `${50 + Math.sin((turn * Math.PI) / 180) * (17 + row * 14.5)}%`, bottom: `${3 + Math.cos((turn * Math.PI) / 180) * (39 + row * 21.5)}%`, rotate: `${turn * 0.32}deg` }}>
            <span className="visually-hidden">Křeslo {i + 1}: </span>{on ? "pro" : "?"}
          </button>
        );
      })}
      <b aria-hidden="true">{yes.length}<small> z {seats.length}</small></b>
    </div>
  );
}
