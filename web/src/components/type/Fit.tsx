"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { ems, FitLine, learn } from "@/lib/motion/fit";
import s from "./Fit.module.css";

/** Accents rise above the letters: the line leaves them room (ems over the row, Roboto Flex at 820). */
const rise = (text: string) => (/[ÁČĆĎÉĚÍŇÓŘŠŚŤÚŮÝŽ]/.test(text) ? 0.23 : /[áéíóúýěščřžůňćśżġ]/.test(text) ? 0.055 : 0);

/**
 * One line of display type from edge to edge (spec 035). It is a picture of
 * the words: the words themselves stand in a heading beside it.
 * `h` is the height of the line in hundredths of the scene under the header.
 * `cap` keeps that height even when a short word does not reach the edge.
 */
export function Fit({ text, h, digits = false, cap = false, className = "", lineRef, onChange }: {
  text: string; h: number; digits?: boolean; cap?: boolean; className?: string;
  lineRef?: RefObject<FitLine | null>; onChange?: () => void;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const own = useRef<FitLine | null>(null);
  const change = useRef(onChange);
  const reduced = usePrefersReducedMotion();
  useEffect(() => { change.current = onChange; });

  useLayoutEffect(() => {
    const element = box.current!, made = new FitLine(element, element.firstElementChild as HTMLElement, reduced, () => change.current?.());
    own.current = made;
    if (lineRef) lineRef.current = made;
    made.load();
    return () => {
      made.stop();
      own.current = null;
      if (lineRef) lineRef.current = null;
    };
  }, [reduced, lineRef]);

  useLayoutEffect(() => {
    // A letter the table did not know changes how big the line may be.
    if (learn(text)) {
      const style = box.current!.style;
      style.setProperty("--narrow", ems(text, 30).toFixed(3));
      style.setProperty("--wide", ems(text, digits ? 142 : 134).toFixed(3));
    }
    own.current?.load();
  }, [text, digits]);

  return (
    <span
      ref={box}
      className={`${s.fit} ${className}`}
      style={{ "--h": h, "--narrow": ems(text, 30).toFixed(3), "--wide": ems(text, digits ? 142 : 134).toFixed(3), "--accent": `${rise(text)}em` } as CSSProperties}
      aria-hidden="true"
      data-fit={text}
    >
      <span className={`${s.row} ${digits ? s.digits : ""} ${cap ? s.cap : ""}`}>
        {[...text].map((char, i) => <i key={i}>{char}</i>)}
      </span>
    </span>
  );
}
