"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Fit } from "@/components/type/Fit";
import { Field } from "@/components/ui/Field";
import { sectorBreakdown } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { CALM } from "@/lib/motion/calm";
import { clamp, format } from "@/lib/motion/math";
import { sideways } from "@/lib/motion/sideways";
import s from "./People.module.css";

/** Five people everybody meets, one for each part of the programme. `side` is where the person stands in the answer, `at` where their colour opens. */
const people = [
  { id: "ucitel", sector: "school", tag: "Učitel", title: "Učitele!", note: "lidí ze škol už vyjelo. Třeba i\u00a0ten, kdo učí tvoje děti.", ground: "teal", side: "left", at: 14, w: 790, h: 1059 },
  { id: "dilna", sector: "vet", tag: "Učeň s\u00a0mistrem", title: "Učně!", note: "lidí z\u00a0odborných škol už vyjelo. Třeba i\u00a0ten, kdo ti spravil auto.", ground: "orange", side: "left", at: 34, w: 1543, h: 1451 },
  { id: "studentka", sector: "he", tag: "Studentka", title: "Studentku!", note: "lidí z\u00a0vysokých škol už vyjelo. Třeba i\u00a0ten, s\u00a0kým dnes pracuješ.", ground: "sun", side: "right", at: 57, w: 390, h: 981 },
  { id: "u-reky", sector: "youth", tag: "Parta z\u00a0klubu", title: "Partu!", note: "mladých lidí a\u00a0jejich vedoucích už vyjelo. Vysokou školu k\u00a0tomu nepotřebovali.", ground: "green", side: "right", at: 76, w: 1225, h: 1071 },
  { id: "deda", sector: "adult", tag: "Děda", title: "Dědu!", note: "lidí, kteří učí dospělé, už vyjelo. Třeba i\u00a0ten, kdo dědu naučil s\u00a0tabletem.", ground: "coral", side: "right", at: 88, w: 562, h: 748 },
];
const countOf = (sector: string) => format(sectorBreakdown.find((one) => one.id === sector)!.value);

/*
 * Spec 045 · „Koho z nich znáš?“ Five people from around us stand side by
 * side. A tap: the person comes forward, the others go down, their colour
 * opens from the place where they stood and the number of their world lands
 * beside them. It speaks to those who never went as well: they know somebody
 * who did. After Maxima Therapy: one gesture, one colour, one figure.
 */
export function People() {
  const [who, setWho] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null);
  const turn = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reduced = usePrefersReducedMotion();
  const figures = () => [...root.current!.querySelectorAll<HTMLElement>("[data-person]")];

  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const stands = figures().map((one) => one.firstElementChild as HTMLElement), tags = stands.map((one) => one.nextElementSibling!.firstElementChild as HTMLElement), ease = gsap.parseEase("back.out(1.2)");
      const settle = arrive(host, (p) => stands.forEach((one, k) => {
        const left = 1 - ease(clamp((p - 0.34 - k * 0.055) / 0.42));
        one.style.translate = p < 1 ? `0 ${(left * 108).toFixed(2)}%` : "";
        // The name comes when its person stands there.
        tags[k].style.scale = p < 1 ? `${ease(clamp((p - 0.6 - k * 0.055) / 0.18)).toFixed(3)}` : "";
      }), CALM.come);
      return () => {
        settle();
        for (const one of [...stands, ...tags]) one.style.translate = one.style.scale = "";
      };
    },
    { dependencies: [reduced], scope: root },
  );
  useEffect(() => {
    const host = root.current!;
    return () => { clearTimeout(turn.current); gsap.killTweensOf(host.querySelectorAll("[data-person]")); };
  }, []);

  const choose = (to: number | null) => {
    const all = figures(), from = all.map((one) => one.getBoundingClientRect());
    gsap.killTweensOf(all);
    flushSync(() => setWho(to));
    if (to !== null) next.current?.focus({ preventScroll: true });
    if (reduced) return;
    // The header takes the new colour once it is wide enough up there.
    clearTimeout(turn.current);
    turn.current = setTimeout(() => { root.current!.dataset.head = to === null ? "azure" : people[to].ground; }, 520);
    gsap.set(all, { clearProps: "transform" });
    // Everybody already stands in the new place; each one walks there from the old one.
    const at = all.map((one) => one.getBoundingClientRect());
    all.forEach((one, k) => {
      const on = k === to;
      gsap.fromTo(one,
        { x: from[k].left - at[k].left, y: from[k].top - at[k].top, scale: from[k].width / at[k].width, transformOrigin: "0 0" },
        { x: 0, y: 0, scale: 1, duration: on ? 0.8 : 0.5, delay: on ? 0.08 : to === null ? 0.1 + k * 0.05 : k * 0.03, ease: on || to === null ? "back.out(1.15)" : "power2.in", clearProps: "transform" });
    });
  };

  // Whoever has met one person goes on to the next with a finger (spec 052).
  const step = useRef<(by: number) => void>(() => {});
  useEffect(() => { step.current = (by) => { if (who !== null) choose((who + by + people.length) % people.length); }; });
  useEffect(() => sideways(root.current!, (by) => step.current(by)), []);

  const one = who === null ? null : people[who], ground = one?.ground ?? "azure";
  return (
    <div ref={root} className={`scene ${s.people}`} data-scene="people" data-part data-ground="azure" data-head="azure" data-who={one?.id} data-side={one?.side}>
      <Field ground={ground} at={one?.at} />
      <h3 className="visually-hidden">Koho z&nbsp;nich znáš?</h3>
      {!one && (
        <div className={s.ask} data-ground="azure">
          <Fit text="Koho z nich *znáš?*" h={19} className={s.wide} />
          <Fit text="Koho" h={18} className={s.tall} />
          <Fit text="z nich *znáš?*" h={17} className={s.tall} />
          <p>Vyber člověka. Uvidíš, kolik lidí z&nbsp;jeho světa vyjelo z&nbsp;Česka v&nbsp;letech 1998 až 2024.</p>
        </div>
      )}
      <ul className={s.row} inert={who !== null}>
        {people.map(({ id, tag, w, h }, k) => (
          <li key={id} className={s.person} data-person={id} data-on={who === k || undefined} style={{ "--ratio": w / h } as CSSProperties}>
            <span className={s.stand}><Image src={`/media/cut/${id}.webp`} alt="" width={w} height={h} sizes="(max-aspect-ratio: 5/6) 100vw, 55vw" draggable={false} /></span>
            <button type="button" onClick={() => choose(k)} data-say="Znám!"><span>{tag}</span></button>
          </li>
        ))}
      </ul>
      <i className="floor" aria-hidden="true" />
      <div className={s.answer} data-ground={ground} aria-live="polite">
        {one && (
          <div key={one.id} className={s.words}>
            <span className="visually-hidden">{one.title} {countOf(one.sector)}</span>
            <Fit text={`*${one.title}*`} h={19} />
            <Fit text={countOf(one.sector)} h={23} digits />
            <p>{one.note}</p>
          </div>
        )}
      </div>
      <div className={s.go} data-ground={ground} hidden={!one}>
        <button ref={next} type="button" className="pill pill--ink" onClick={() => choose(((who ?? 0) + 1) % people.length)}>Další člověk</button>
        <button type="button" className="pill pill--ground" onClick={() => choose(null)}>Všichni</button>
      </div>
    </div>
  );
}
