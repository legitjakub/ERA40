"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { yearField } from "@/content/fields";
import media from "@/content/media-images.json";
import { milestones } from "@/content/milestones";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { playSound } from "@/lib/sound";
import s from "./YearsWheel.module.css";

const START = 1987;
const SPAN = 40;
const STEP = 4.4; // degrees between two years on the rim
const stops = milestones.map(({ year }) => year - START);
const photos = milestones.map(({ mediaId }) => media.find(({ id }) => id === mediaId)!);
const label = (i: number) => (milestones[i].endYear ? `${milestones[i].year}–${milestones[i].endYear}` : String(milestones[i].year));
const clamp = (value: number) => Math.min(SPAN, Math.max(0, value));

/*
 * Spec 020: forty years as one wheel. You turn it by hand, year by year, and
 * each year clicks like a slide projector. The picture changes with the same
 * turn. The page keeps its own scroll; the wheel never takes it.
 * As a homepage chapter it also turns with the scroll, from one milestone
 * to the next, and stays silent (spec 022).
 */
export function YearsWheel({ chapter = false }: { chapter?: boolean }) {
  const Title = chapter ? "h2" : "h1";
  const Moment = chapter ? "h3" : "h2";
  const reduced = usePrefersReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLDivElement>(null);
  const turn = useRef({ value: 0 });
  const clicked = useRef(0);
  const [year, setYear] = useState(0);
  const at = stops.findLastIndex((stop) => stop <= year);
  const exact = stops[at] === year;

  const render = useCallback(() => {
    const element = stage.current;
    if (!element) return;
    const value = turn.current.value;
    element.style.setProperty("--turn", `${(-value * STEP).toFixed(3)}deg`);
    // A picture sweeps in across the whole gap between two milestones.
    element.querySelectorAll<HTMLElement>("[data-wedge]").forEach((wedge, i) => {
      const from = stops[i - 1] ?? 0;
      const t = i === 0 ? 1 : Math.min(1, Math.max(0, (value - from) / (stops[i] - from)));
      wedge.style.setProperty("--sweep", `${((1 - t) * 78 - t * 78).toFixed(2)}deg`);
      wedge.style.visibility = t > 0 && (i === stops.length - 1 || value < stops[i + 1]) ? "visible" : "hidden";
    });
    const now = Math.round(value);
    if (now === clicked.current) return;
    clicked.current = now;
    setYear(now);
    if (chapter) return;
    void playSound(stops.includes(now) ? "dia-dlouhe" : "dia");
    if (now === SPAN) void playSound("potlesk");
  }, [chapter]);

  const go = useCallback(
    (target: number, duration = 0.5) => {
      gsap.killTweensOf(turn.current);
      const value = clamp(target);
      if (reduced) {
        turn.current.value = value;
        render();
      } else gsap.to(turn.current, { value, duration, ease: "power3.out", onUpdate: render });
    },
    [reduced, render],
  );
  // Longer journeys take longer, so every year can still be heard.
  const travel = useCallback(
    (target: number) => go(target, Math.min(2.4, 0.5 + Math.abs(target - turn.current.value) * 0.11)),
    [go],
  );

  useEffect(() => {
    const position = turn.current;
    if (reduced || chapter) render();
    else gsap.fromTo(position, { value: 9 }, { value: 0, duration: 1.8, ease: "power3.out", onUpdate: render });
    if (process.env.NEXT_PUBLIC_ERA_QA === "1" || process.env.NODE_ENV === "development")
      Object.assign(window, { __wheel: { go: (value: number) => go(value, 0.2), value: () => position.value, stops } });
    return () => {
      gsap.killTweensOf(position);
    };
  }, [chapter, go, reduced, render]);

  useScene(
    () => {
      const track = stage.current?.closest<HTMLElement>("[data-wheel-track]");
      if (!chapter || reduced || !track) return;
      track.dataset.live = "";
      let last = 0;
      const trigger = ScrollTrigger.create({
        trigger: track, start: "top top", end: "bottom bottom",
        onUpdate: (self) => {
          const at = Math.round(self.progress * (stops.length - 1));
          if (at === last) return;
          last = at;
          go(stops[at], 0.9);
        },
      });
      return () => {
        trigger.kill();
        delete track.dataset.live;
      };
    },
    { dependencies: [chapter, go, reduced] },
  );

  // The hand moves the rim: the angle is measured from the wheel's centre.
  useEffect(() => {
    const element = wheel.current;
    if (!element) return;
    let drag: { id: number; angle: number; speed: number; time: number; moved: number } | null = null;
    const angle = (event: PointerEvent) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return (Math.atan2(event.clientX - left - width / 2, top + height / 2 - event.clientY) * 180) / Math.PI;
    };
    const down = (event: PointerEvent) => {
      if (event.button) return;
      gsap.killTweensOf(turn.current);
      drag = { id: event.pointerId, angle: angle(event), speed: 0, time: event.timeStamp, moved: 0 };
      element.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const now = angle(event);
      const delta = (drag.angle - now) / STEP;
      const elapsed = Math.max(1, event.timeStamp - drag.time);
      drag.speed = drag.speed * 0.6 + (delta / elapsed) * 0.4;
      drag.moved += Math.abs(delta);
      drag.angle = now;
      drag.time = event.timeStamp;
      turn.current.value = clamp(turn.current.value + delta);
      render();
    };
    const up = (event: PointerEvent) => {
      if (!drag || drag.id !== event.pointerId) return;
      const { speed, time, moved } = drag;
      drag = null;
      if (moved < 0.08) {
        // A tap on the rim brings that year up.
        if (event.type === "pointerup") travel(Math.round(turn.current.value + angle(event) / STEP));
        return;
      }
      const throwBy = event.timeStamp - time < 80 ? speed * 260 : 0;
      go(Math.round(clamp(turn.current.value + throwBy)), 0.5 + Math.min(1.2, Math.abs(throwBy) * 0.12));
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);
    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, [go, render, travel]);

  const previous = stops.findLast((stop) => stop < year);
  const next = stops.find((stop) => stop > year);
  function onKey(event: KeyboardEvent) {
    const target = {
      ArrowRight: year + 1, ArrowUp: year + 1, ArrowLeft: year - 1, ArrowDown: year - 1,
      PageUp: next ?? SPAN, PageDown: previous ?? 0, Home: 0, End: SPAN,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (Math.abs(target - year) > 1) travel(target);
    else go(target, 0.3);
  }

  const { title, text, source } = milestones[at];
  return (
    <section ref={stage} className={s.stage} style={{ "--field": yearField(at), "--step": `${STEP}deg` } as CSSProperties} aria-labelledby="years-title">
      <div className={s.words}>
        <Title id="years-title" className={s.title}>40 let <br />v&nbsp;pohybu</Title>
        <p className={s.year} aria-hidden="true">{START + year}</p>
        <div className={s.moment}>
          {exact ? (
            <>
              {milestones[at].endYear && <p className={s.range}>{label(at)}</p>}
              <Moment className={s.heading}>{title}</Moment>
              <p>{text}</p>
              <p className={s.note}>
                Zdroj: <a href={source.url}>{source.label}</a>. Fotografie je současná a&nbsp;ilustrační.
              </p>
            </>
          ) : (
            <p className={s.between}>Rok {year} ze {SPAN}</p>
          )}
        </div>
        <div className={s.buttons}>
          <button type="button" disabled={previous === undefined} onClick={() => previous !== undefined && travel(previous)} aria-label="Předchozí milník">
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" disabled={next === undefined} onClick={() => next !== undefined && travel(next)} aria-label="Další milník">
            <span aria-hidden="true">→</span>
          </button>
          {chapter ? <Link className={s.all} href="/40-let">Všech 40 let</Link> : <p aria-hidden="true">Otoč kolem</p>}
        </div>
      </div>

      <div
        ref={wheel}
        className={s.wheel}
        role="slider"
        tabIndex={0}
        aria-label="Rok"
        aria-valuemin={START}
        aria-valuemax={START + SPAN}
        aria-valuenow={START + year}
        aria-valuetext={exact ? `${label(at)}, ${title}. ${text}` : `${START + year}, rok ${year} ze ${SPAN}`}
        onKeyDown={onKey}
      >
        <div className={s.disc}>
          {photos.map((photo, i) => (
            <span key={photo.id} data-wedge className={s.wedge} style={{ visibility: i ? "hidden" : "visible" }}>
              <span className={s.picture}>
                <Image src={photo.file} alt="" fill priority={i === 0 && !chapter} sizes="100vw" />
              </span>
            </span>
          ))}
        </div>
        <svg className={s.rim} viewBox="-100 -100 200 200" aria-hidden="true">
          <path d="M0-100A100 100 0 0 0-100 0" className={s.past} />
          <path d="M0-100A100 100 0 0 1 100 0" className={s.future} />
        </svg>
        <div className={s.years} aria-hidden="true">
          {Array.from({ length: SPAN + 1 }, (_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties} data-stop={stops.includes(i) || undefined} data-now={i === year || undefined}>
              {stops.includes(i) && <b>{START + i}</b>}
            </i>
          ))}
        </div>
        <span className={s.now} aria-hidden="true" />
      </div>
    </section>
  );
}
