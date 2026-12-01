"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { playSound } from "@/lib/sound";
import s from "./PrintStack.module.css";

export type Print = { src: string; alt: string };

/** A pile of prints in real depth: it leans with the pointer, a tap deals the next one. */
export function PrintStack({ prints }: { prints: Print[] }) {
  const pile = useRef<HTMLButtonElement>(null);
  const reduced = usePrefersReducedMotion();
  const [front, setFront] = useState(0);

  useEffect(() => {
    const target = pile.current;
    if (reduced || !target) return;
    const x = gsap.quickTo(target, "rotationX", { duration: 0.8, ease: "power3" });
    const y = gsap.quickTo(target, "rotationY", { duration: 0.8, ease: "power3" });
    const lean = (event: PointerEvent) => {
      y((event.clientX / innerWidth - 0.5) * 26);
      x((0.5 - event.clientY / innerHeight) * 18);
    };
    addEventListener("pointermove", lean);
    return () => {
      removeEventListener("pointermove", lean);
      gsap.killTweensOf(target);
      gsap.set(target, { clearProps: "transform" });
    };
  }, [reduced]);

  return (
    <div className={s.stage}>
      <button
        ref={pile}
        type="button"
        className={s.pile}
        aria-label={`Další fotografie. Teď: ${prints[front].alt}`}
        onClick={() => {
          playSound("flip");
          setFront((front + 1) % prints.length);
        }}
      >
        {prints.map(({ src }, i) => (
          <span key={src} className={s.print} style={{ "--o": (i - front + prints.length) % prints.length } as CSSProperties}>
            <Image src={src} alt="" fill priority={i === 0} sizes="(min-width: 1024px) 34vw, 70vw" />
          </span>
        ))}
      </button>
    </div>
  );
}
