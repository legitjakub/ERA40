"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { sectorBreakdown } from "@/content/stats";
import s from "./SectorRoutes.module.css";

const numbers = new Intl.NumberFormat("cs-CZ");
const share = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const longest = Math.max(...sectorBreakdown.map(({ value }) => value));

/** Five routes from one zero. Length is the only encoding; every value is labelled. */
export function SectorRoutes({ total }: { total: number }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.wait = "";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        delete el.dataset.wait;
        seen.disconnect();
      },
      { threshold: 0.35 },
    );
    seen.observe(el);
    return () => {
      delete el.dataset.wait;
      seen.disconnect();
    };
  }, []);

  return (
    <ul ref={list} className={s.routes}>
      {sectorBreakdown.map(({ id, label, value }, i) => (
        <li key={id} style={{ "--v": value / longest, "--d": `${i * 0.09}s` } as CSSProperties}>
          <b>{label}</b>
          <div className={s.plot}>
            <i className={s.bar} aria-hidden="true" />
            <span className={s.value}>
              {numbers.format(value)} <small>{share.format((value / total) * 100)}&nbsp;%</small>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
