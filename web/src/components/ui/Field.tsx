"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { openRoad } from "@/lib/motion/road";

/** The colour under a scene: a new one opens over it as a road from `at`, per cent of the width (spec 045). */
export function Field({ ground, at = 50, duration, onSettled }: { ground: string; at?: number; duration?: number; onSettled?: () => void }) {
  const host = useRef<HTMLDivElement>(null), painted = useRef(false), settled = useRef(onSettled);
  const reduced = usePrefersReducedMotion();
  useEffect(() => { settled.current = onSettled; });
  useEffect(() => {
    openRoad(host.current!, ground, reduced || !painted.current, at / 100, { duration, done: () => settled.current?.() });
    painted.current = true;
  }, [ground]); // eslint-disable-line react-hooks/exhaustive-deps -- only a new colour opens the road
  return <div ref={host} aria-hidden="true" style={{ position: "absolute", zIndex: -1, inset: 0, overflow: "clip", pointerEvents: "none" }} />;
}
