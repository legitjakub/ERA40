"use client";

import { useEffect, useRef, useState } from "react";
import { chapters } from "@/content/chapters";
import { fields } from "@/content/fields";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./HomeStage.module.css";

/** One colour per chapter; the full-screen scenes start and end on it. */
const colour: Record<string, string> = {
  hero: fields.mint, "pribehy-intro": fields.mint, historie: fields.sky, pribehy: "#0b1b33",
  mapa: fields.sky, "tehdy-ted": fields.coral, cisla: fields.mint, budoucnost: fields.sky,
};

/*
 * Spec 023: the homepage is one place. Behind every chapter lies one fixed
 * field; the next chapter's colour rises from below as it arrives. In the
 * left margin the Trasa runs the whole way, with a station for each chapter
 * and the yellow "you are here".
 */
export function HomeStage() {
  const field = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [here, setHere] = useState(0);
  const [stops, setStops] = useState<number[]>([]);

  useEffect(() => {
    const host = field.current, rail = line.current;
    if (!host || !rail) return;
    let shown = "", frame = 0, tops: number[] = [], start = 0, end = 1, foot = Infinity;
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
      // The next colour rises as soon as its chapter comes up from below.
      const y = scrollY + innerHeight * 0.8;
      const at = Math.max(0, tops.findLastIndex((top) => top <= y));
      setHere(at);
      rail.style.setProperty("--progress", String(Math.min(1, Math.max(0, (scrollY - start) / (end - start)))));
      rail.toggleAttribute("data-shown", scrollY > start - innerHeight * 0.6 && scrollY + innerHeight < foot + innerHeight * 0.1);
      rail.toggleAttribute("data-dark", chapters[at].id === "pribehy");
      const next = colour[chapters[at].id];
      if (next === shown) return;
      const first = !shown;
      shown = next;
      const sheet = document.createElement("div");
      sheet.style.cssText = `position:absolute;inset:0;background:${next}`;
      host.append(sheet);
      const clear = () => { while (sheet.previousElementSibling) sheet.previousElementSibling.remove(); };
      if (first || reduced) return clear();
      sheet.animate([{ transform: "translateY(100%)" }, { transform: "none" }], { duration: 750, easing: "cubic-bezier(.65,0,.35,1)" }).finished.then(clear, () => {});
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
      <div ref={field} className={s.field} aria-hidden="true" />
      <nav ref={line} className={s.line} aria-label="Kapitoly úvodu">
        <span className={s.track} />
        <ol>
          {chapters.slice(1).map(({ id, label }, i) => (
            <li key={id} style={{ top: `${(stops[i] ?? i / 6) * 100}%` }}>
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
