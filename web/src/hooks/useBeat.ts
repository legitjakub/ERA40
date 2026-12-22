"use client";

import { useEffect, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** Counts up while its element can be seen; still for reduced motion or when switched off. */
export function useBeat(target: RefObject<Element | null>, every: number, on = true) {
  const reduced = usePrefersReducedMotion();
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const element = target.current;
    if (!element || reduced || !on) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = window.setInterval(() => { if (!document.hidden) setBeat((n) => n + 1); }, every);
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => { observer.disconnect(); clearInterval(timer); };
  }, [target, every, reduced, on]);
  return beat;
}
