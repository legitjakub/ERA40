"use client";

import Image from "next/image";
import { useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { Film, play } from "@/components/film/Film";
import { Fit } from "@/components/type/Fit";
import { firstYear, stats } from "@/content/stats";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { clamp, format } from "@/lib/motion/math";
import { People } from "./People";
import s from "./Numbers.module.css";

const stat = (id: string) => stats.find((item) => item.id === id)!;
const outgoing = stat("outgoing-cz"), incoming = stat("incoming-cz"), satisfaction = stat("satisfaction");

type Line = { text: string; h: number; digits?: boolean; only?: "wide" | "tall" };
/** `count`: the number runs up and its people come from both sides while the sheet above flies away. */
type Figure = { id: string; ground: string; title: string; lines: Line[]; note: string; film?: { id: string; alt: string; aim: string }; count?: number };

const figures: Figure[] = [
  {
    id: "first", ground: "orange", title: `${format(firstYear.value)} prvních studentů`,
    lines: [
      { text: `*${format(firstYear.value)}* prvních studentů`, h: 21, only: "wide" },
      { text: format(firstYear.value), h: 34, digits: true, only: "tall" }, { text: "prvních studentů", h: 17, only: "tall" },
    ],
    note: "Vyjeli z\u00a0Česka v\u00a0akademickém roce 1998/1999. Do vstupu do Evropské unie zbývalo šest let.",
    film: { id: "studenti", alt: "Studenti s\u00a0batohy se smějí před školou", aim: "50% 30%" },
  },
  {
    id: "outgoing", ground: "coral", title: `${format(outgoing.value)} lidí už vyjelo`, count: outgoing.value,
    lines: [{ text: format(outgoing.value), h: 25, digits: true }, { text: "lidí už *vyjelo*", h: 17 }],
    note: `Od roku 1998 z\u00a0Česka vyrazili studenti, učni, učitelé i\u00a0lidé, kteří pracují s\u00a0mládeží. A\u00a0${format(incoming.value)} lidí přijelo k\u00a0nám. Údaje jsou z\u00a0března 2026.`,
  },
  {
    id: "share", ground: "violet", title: `${satisfaction.value} lidí ze 100 říká, že jim výjezd prospěl`,
    lines: [{ text: `${satisfaction.value} ze 100`, h: 25, digits: true }, { text: "říká: *prospělo mi to*", h: 17 }],
    note: "Tolik účastníků v\u00a0roce 2022 řeklo, že výjezd přispěl k\u00a0jejich spokojenosti se životem.",
    film: { id: "pratele", alt: "Čtyři přátelé v\u00a0bundách se spolu smějí", aim: "50% 34%" },
  },
];
const last = figures.length - 1;

/** The number of people runs up with the sheet that uncovers it. It keeps its six figures, so the line keeps its size. */
function Counter({ value, h, ref }: { value: number; h: number; ref: Ref<(part: number) => void> }) {
  const [shown, setShown] = useState(value);
  useImperativeHandle(ref, () => (part) => setShown(Math.round((100000 + (value - 100000) * part) / 100) * 100), [value]);
  return <Fit text={format(shown)} h={h} digits />;
}

/*
 * Spec 035 · every figure is one colour from edge to edge, its number and its
 * sentence fill the width and the photograph takes the rest. The scroll throws
 * the sheet on top away and the next colour lies under it (spec 036). After AI in Design Report 2026.
 * On a phone the pile takes one screen: a finger or a button throws the sheet aside (spec 044).
 * Who travelled is People (spec 045).
 */
export function Numbers() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  /** Phones: brings a figure to the top of the pile. */
  const show = useRef<(k: number) => void>(() => {});
  const count = useRef<(part: number) => void>(() => {});

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const stack = host.querySelector<HTMLElement>("[data-stack]")!, sheets = [...stack.querySelectorAll<HTMLElement>("[data-scene]")];
      const films = sheets.map((sheet) => sheet.querySelector("video"));
      const crowd = stack.querySelector<HTMLElement>("[data-crowd]")!, met = sheets.indexOf(crowd.closest("[data-scene]")!) - 1;
      const seen = new Set<Element>();
      stack.dataset.live = "";
      const rise = gsap.parseEase("power2.inOut");
      let at = 0, fly: gsap.core.Tween | undefined; // phones: which figure lies on top, between two while one flies
      const draw = ({ progress }: { progress: number }) => {
        let top = 0, under = 0, moving = false;
        sheets.forEach((sheet, i) => {
          const q = i === last ? 0 : parts ? clamp(at - i) : rise(clamp((progress * last - i - 0.3) / 0.6));
          if (q === 1) under = i + 1;
          else if (q > 0) moving = true;
          // The header lies over the sheet until the sheet has left it.
          if (q > 0.72) top = i + 1;
          if (i === met) { crowd.style.setProperty("--away", (1 - q).toFixed(3)); count.current(q); }
          const turn = q * (i % 2 ? 17 : -17), w = sheet.offsetWidth, h = sheet.offsetHeight, a = (Math.abs(turn) * Math.PI) / 180;
          const far = (h + h * Math.cos(a) + w * Math.sin(a)) / 2 + 4, side = (w + w * Math.cos(a) + h * Math.sin(a)) / 2 + 4;
          sheet.style.transform = q <= 0 ? "" : parts
            ? `translate3d(${(-side * q).toFixed(1)}px, 0, 0) rotate(${(-Math.abs(turn)).toFixed(2)}deg)`
            : `translate3d(0, ${(-far * q).toFixed(1)}px, 0) rotate(${turn.toFixed(2)}deg)`;
        });
        // Only the sheet on top and the one under it are drawn.
        sheets.forEach((sheet, i) => { sheet.style.visibility = i === under || i === under + 1 ? "visible" : "hidden"; sheet.inert = parts && i !== under; });
        films.forEach((film, i) => play(film, seen.has(film!) && (i === under || (moving && i === under + 1))));
        if (stack.dataset.head !== figures[top].ground) stack.dataset.head = figures[top].ground;
      };
      const pile = ScrollTrigger.create({ trigger: stack, start: "top top", end: "bottom bottom", onUpdate: draw, onRefresh: draw });
      // A film that only touches the edge of the screen counts as intersecting, but nobody sees it.
      const view = new IntersectionObserver((entries) => {
        for (const { target, intersectionRatio } of entries) if (intersectionRatio > 0) seen.add(target); else seen.delete(target);
        draw(pile);
      }, { threshold: [0, 0.001] });
      for (const film of films) if (film) view.observe(film);
      // Phones: the sheet goes with the finger sideways and flies off when it is let go.
      const go = (to: number) => {
        const way = { at }, held = stack.contains(document.activeElement);
        fly?.kill();
        fly = gsap.to(way, {
          at: to, duration: 0.55, ease: "power3.out", onUpdate: () => { at = way.at; draw(pile); },
          // The button left with its sheet: the focus goes on to the next one.
          onComplete: () => { if (held) sheets[to].querySelector("button")?.focus({ preventScroll: true }); },
        });
      };
      let hold: { x: number; from: number; id: number; last: number; time: number; speed: number; far: boolean } | null = null;
      const down = (event: PointerEvent) => {
        if (event.button) return;
        hold = { x: event.clientX, from: Math.round(at), id: event.pointerId, last: event.clientX, time: event.timeStamp, speed: 0, far: false };
      };
      const move = (event: PointerEvent) => {
        if (hold?.id !== event.pointerId) return;
        const dx = event.clientX - hold.x;
        if (!hold.far && Math.abs(dx) < 8) return;
        if (!hold.far) { hold.far = true; fly?.kill(); stack.setPointerCapture(event.pointerId); }
        hold.speed = (event.clientX - hold.last) / Math.max(1, event.timeStamp - hold.time);
        hold.last = event.clientX;
        hold.time = event.timeStamp;
        at = clamp(hold.from - dx / (stack.offsetWidth * 0.85), Math.max(0, hold.from - 1), Math.min(last, hold.from + 1));
        draw(pile);
      };
      const up = (event: PointerEvent) => {
        if (hold?.id !== event.pointerId) return;
        const { far, from, speed } = hold, gone = at - from;
        hold = null;
        if (far) go(clamp(from + (gone > 0.22 || speed < -0.45 ? 1 : gone < -0.22 || speed > 0.45 ? -1 : 0), 0, last));
      };
      if (parts) {
        show.current = go;
        stack.dataset.aside = "";
        stack.addEventListener("pointerdown", down);
        stack.addEventListener("pointermove", move);
        stack.addEventListener("pointerup", up);
        stack.addEventListener("pointercancel", up);
      }
      return () => {
        view.disconnect();
        pile.kill();
        fly?.kill();
        stack.removeEventListener("pointerdown", down);
        stack.removeEventListener("pointermove", move);
        stack.removeEventListener("pointerup", up);
        stack.removeEventListener("pointercancel", up);
        delete stack.dataset.aside;
        delete stack.dataset.live;
        stack.dataset.head = figures[0].ground;
        for (const sheet of sheets) { sheet.style.transform = ""; sheet.style.visibility = ""; sheet.inert = false; }
        crowd.style.removeProperty("--away");
        count.current(1);
      };
    },
    { dependencies: [reduced, parts], scope: root },
  );

  return (
    <section ref={root} id="cisla" data-section="cisla" data-chapter="06" className={s.numbers} aria-labelledby="cisla-title">
      <h2 id="cisla-title" className="visually-hidden">Erasmus v&nbsp;číslech</h2>

      <div className={s.stack} data-stack data-head={figures[0].ground} style={{ "--sheets": figures.length } as CSSProperties}>
        <div className={s.pile}>
          {figures.map((one, i) => (
            <div key={one.id} className={`scene ${s.figure}`} data-scene={one.id} data-part={reduced || undefined} data-ground={one.ground} data-crowded={one.count ? "" : undefined} data-head={reduced ? one.ground : ""} style={{ "--z": figures.length - i } as CSSProperties}>
              <h3 className="visually-hidden">{one.title}</h3>
              {one.lines.map(({ only, ...line }) => one.count && line.digits ? <Counter key={one.id} ref={count} value={one.count} h={line.h} /> : <Fit key={line.text} {...line} className={only ? s[only] : ""} />)}
              <p>{one.note}</p>
              {one.film ? (
                <div className={s.photo} data-film={one.film.id}>
                  <Film {...one.film} still={reduced} />
                </div>
              ) : (
                <div className={s.crowd} data-crowd>
                  <Image src="/media/cut/oslava.webp" alt="" width={1573} height={1700} sizes="(max-aspect-ratio: 5/6) 90vw, 34vw" />
                  <Image src="/media/cut/most.webp" alt="" width={1443} height={1553} sizes="(max-aspect-ratio: 5/6) 80vw, 32vw" />
                </div>
              )}
              {parts && !reduced && (
                <div className={s.turn}>
                  <span>{i + 1} ze {figures.length}</span>
                  <button type="button" className="pill pill--ink" onClick={() => show.current(i === last ? 0 : i + 1)}>{i === last ? "Od začátku" : "Další číslo"}</button>
                </div>
              )}
            </div>
          ))}
        </div>
        {figures.map((one, k) => <i key={one.id} className={s.stop} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
      </div>

      <People />
    </section>
  );
}
