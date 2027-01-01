"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { uncovered } from "@/lib/motion/calm";
import s from "./Key.module.css";

/**
 * Spec 040 · the key word of a title set in ordinary text. The same tile as in
 * `Fit`: once the word rests on the screen, it opens behind it from the left.
 */
export function Key({ children }: { children: ReactNode }) {
  const word = useRef<HTMLSpanElement>(null), letters = typeof children === "string" ? children : "";
  useEffect(() => {
    const element = word.current!;
    let wait: ReturnType<typeof setTimeout> | undefined, off: (() => void) | undefined;
    const view = new IntersectionObserver(([entry]) => {
      clearTimeout(wait);
      off?.();
      if (entry.intersectionRatio >= 0.9) off = uncovered(() => { wait = setTimeout(() => element.toggleAttribute("data-on", true), 320); });
      else if (!entry.isIntersecting) element.removeAttribute("data-on");
    }, { threshold: [0, 0.9] });
    view.observe(element);
    return () => { clearTimeout(wait); off?.(); view.disconnect(); };
  }, []);
  return <span ref={word} className={`${s.key} ${/[gjpqy]/.test(letters) ? s.deep : ""} ${/[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(letters) ? s.tall : /[A-Z]/.test(letters) ? s.capital : ""}`} data-key-word>{children}</span>;
}

/** A title with its key word between asterisks (`mark` in lib/lines). */
export const Keyed = ({ text }: { text: string }) => text.split("*").map((part, i) => (i % 2 ? <Key key={i}>{part}</Key> : part));
