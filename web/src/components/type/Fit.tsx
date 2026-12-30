"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { keyed } from "@/lib/lines";
import { ems, FitLine, learn } from "@/lib/motion/fit";
import s from "./Fit.module.css";

/** Accents rise above the letters: the line leaves them room (ems over the row, Roboto Flex at 820). */
const rise = (text: string) => (/[ÁČĆĎÉĚÍŇÓŘŠŚŤÚŮÝŽ]/.test(text) ? 0.23 : /[áéíóúýěščřžůňćśżġ]/.test(text) ? 0.055 : 0);

/**
 * One line of display type from edge to edge (spec 035). It is a picture of
 * the words: the words themselves stand in a heading beside it.
 * `h` is the height of the line in hundredths of the scene under the header.
 * `cap` keeps that height even when a short word does not reach the edge.
 * Letters between asterisks are the key word (spec 040): once the line rests
 * on the screen a tile opens behind them like a door and they change colour.
 */
export function Fit({ text: marked, h, digits = false, cap = false, className = "", lineRef, onChange }: {
  text: string; h: number; digits?: boolean; cap?: boolean; className?: string;
  lineRef?: RefObject<FitLine | null>; onChange?: () => void;
}) {
  const { plain: text, from, to } = keyed(marked);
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
      style.setProperty("--wide", ems(text, digits ? 104 : 66).toFixed(3));
    }
    own.current?.load();
  }, [text, digits, from, to]);

  return (
    <span
      ref={box}
      className={`${s.fit} ${className}`}
      style={{ "--h": h, "--narrow": ems(text, 30).toFixed(3), "--wide": ems(text, digits ? 104 : 66).toFixed(3), "--accent": `${rise(text)}em` } as CSSProperties}
      aria-hidden="true"
      data-fit={text}
    >
      <span className={`${s.row} ${digits ? s.digits : ""} ${cap ? s.cap : ""}`} data-digits={digits || undefined}>
        {to > from && <b className={/[gjpqy]/.test(text.slice(from, to)) ? s.deep : ""} data-tile={`${from} ${to}`}><u /></b>}
        {[...text].map((char, i) => i >= from && i < to
          // The tile slows down as it opens; a letter turns when the edge passes it.
          ? <i key={i} data-key style={{ "--d": (1 - Math.cbrt(1 - (i - from + 0.5) / (to - from))).toFixed(3) } as CSSProperties}>{char}</i>
          : <i key={i}>{char}</i>)}
      </span>
    </span>
  );
}
