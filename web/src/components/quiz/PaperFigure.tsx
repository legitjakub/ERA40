"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { LAYERS, blank, types, type Layer, type TypeId } from "@/content/erasmus-types";
import { gsap } from "@/lib/gsap/setup";
import s from "./ErasmusQuiz.module.css";

const DEPTH: Record<Layer, number> = { back: -120, body: -30, head: 0, hair: 38, face: 26, prop: 90 };
export type Pieces = Partial<Record<Layer, TypeId>>;
export const wholeFigure = (id: TypeId): Pieces => Object.fromEntries(LAYERS.map((layer) => [layer, id]));

/** The layers stand apart in depth and lean after the pointer or a finger. */
export const PaperFigure = forwardRef<HTMLDivElement, { pieces: Pieces; reveal: string; still: boolean; changing?: boolean }>(
  function PaperFigure({ pieces, reveal, still, changing = false }, ref) {
    const root = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    useImperativeHandle(ref, () => root.current!);

    useEffect(() => {
      if (still || !inner.current) return;
      const target = inner.current;
      const x = gsap.quickTo(target, "rotationX", { duration: 0.7, ease: "power3" });
      const y = gsap.quickTo(target, "rotationY", { duration: 0.7, ease: "power3" });
      const lean = (event: PointerEvent) => {
        y((event.clientX / innerWidth - 0.5) * 34);
        x((0.5 - event.clientY / innerHeight) * 16);
      };
      const rest = (event: PointerEvent) => {
        if (event.pointerType === "mouse") return;
        x(0);
        y(0);
      };
      addEventListener("pointermove", lean);
      addEventListener("pointerup", rest);
      addEventListener("pointercancel", rest);
      return () => {
        removeEventListener("pointermove", lean);
        removeEventListener("pointerup", rest);
        removeEventListener("pointercancel", rest);
        gsap.killTweensOf(target);
        gsap.set(target, { clearProps: "transform" });
      };
    }, [still]);

    const empty = LAYERS.some((layer) => !pieces[layer]);
    return (
      <div ref={root} className={s.figure} data-lively={!still || undefined} aria-hidden="true">
        <div ref={inner} className={s.figureIn}>
          {empty && (
            <svg viewBox="0 0 600 640" data-layer="blank" style={{ transform: "translateZ(-60px) scale(1.054)" }} dangerouslySetInnerHTML={{ __html: blank }} />
          )}
          {LAYERS.map((layer, i) => {
            const id = pieces[layer];
            return id && (
              <svg
                key={layer + reveal + (changing ? id : "")}
                viewBox="0 0 600 640"
                data-layer={layer}
                className={reveal && !still ? s.reveal : undefined}
                style={{ transform: `translateZ(${DEPTH[layer]}px) scale(${1 - DEPTH[layer] / 1100})`, animationDelay: changing ? "0ms" : `${i * 70}ms` }}
                dangerouslySetInnerHTML={{ __html: types[id][layer] }}
              />
            );
          })}
        </div>
      </div>
    );
  },
);
