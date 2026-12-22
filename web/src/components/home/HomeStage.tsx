"use client";

import { useEffect, useRef, useState } from "react";
import { chapters } from "@/content/chapters";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./HomeStage.module.css";

/*
 * Spec 023: the homepage is one place. Behind every chapter lies one fixed
 * field, the sky; only the films of the stories come over it as an ink sheet.
 * In the left margin the Trasa runs the whole way, with a station for each
 * chapter and the yellow "you are here".
 */
export function HomeStage() {
  const line = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [here, setHere] = useState(0);
  const [stops, setStops] = useState<number[]>([]);

  useEffect(() => {
    const rail = line.current;
    if (!rail) return;
    let frame = 0, tops: number[] = [], start = 0, end = 1, foot = Infinity;
    const measure = () => {
      tops = chapters.map(({ id }) => {
        const element = document.getElementById(id);
        return element ? element.getBoundingClientRect().top + scrollY : Infinity;
      });
      start = tops[1];
      // The Trasa ends where the footer begins; it never runs over it.
      const footer = document.querySelector("body > footer, footer");
      foot = footer ? footer.getBoundingClientRect().top + scrollY : Infinity;
      end = Math.max(start + 1, Math.min(document.documentElement.scrollHeight, foot) - innerHeight);
      setStops(tops.slice(1).map((top) => Math.min(1, Math.max(0, (top - start) / (end - start)))));
      update();
    };
    const update = () => {
      frame = 0;
      const y = scrollY + innerHeight * 0.8;
      const at = Math.max(0, tops.findLastIndex((top) => top <= y));
      setHere(at);
      rail.style.setProperty("--progress", String(Math.min(1, Math.max(0, (scrollY - start) / (end - start)))));
      rail.toggleAttribute("data-shown", scrollY > start - innerHeight * 0.6 && scrollY + innerHeight < foot + innerHeight * 0.1);
      rail.toggleAttribute("data-dark", chapters[tops.findLastIndex((top) => top <= scrollY + innerHeight / 2)]?.id === "pribehy");
    };
    const schedule = () => { frame ||= requestAnimationFrame(update); };
    measure();
    const observer = new ResizeObserver(() => requestAnimationFrame(measure));
    observer.observe(document.body);
    addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("scroll", schedule);
    };
  }, [reduced]);

  const go = (id: string) => {
    const element = document.getElementById(id);
    if (element) scrollToPosition(element.getBoundingClientRect().top + scrollY, reduced);
  };

  return (
    <>
      <div className={s.field} aria-hidden="true" />
      <nav ref={line} className={s.line} aria-label="Kapitoly úvodu">
        <span className={s.track} />
        <ol>
          {chapters.slice(1).map(({ id, label }, i) => (
            <li key={id} style={{ top: `${(stops[i] ?? i / (chapters.length - 2)) * 100}%` }}>
              <a
                href={`#${id}`}
                aria-current={here === i + 1 ? "location" : undefined}
                onClick={(event) => {
                  event.preventDefault();
                  go(id);
                }}
              >
                <span>{String(i + 2).padStart(2, "0")} · {label}</span>
              </a>
            </li>
          ))}
        </ol>
        <i className={s.now} />
      </nav>
    </>
  );
}
