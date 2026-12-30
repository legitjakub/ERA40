import { useEffect, useRef } from "react";
import type { Toy } from "./TaleToy";
import s from "./TaleToy.module.css";

/** A sign hangs on one screw; one touch sets it straight and turns it over (spec 048: no waiting for the right moment). */
export function Plate({ on, done, help, finish, sign: [before, after] }: Toy & { sign: [string, string] }) {
  const end = useRef(finish);
  useEffect(() => { if (help) end.current(); }, [help]);
  return (
    <button type="button" className={s.wall} data-toy onClick={finish}>
      <span className="visually-hidden">Otočit ceduli: </span>
      <span className={s.plate} data-swings={(on && !done) || undefined}><b key={String(done)}>{done ? after : before}</b><i /><i /></span>
    </button>
  );
}
