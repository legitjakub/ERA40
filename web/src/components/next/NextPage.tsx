"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { Passage } from "@/components/passage/Passage";
import type { Drawing } from "@/components/passage/drawings";
import { Title } from "@/components/type/Title";
import { stories } from "@/content/stories";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { counted } from "@/lib/czech";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { CALM } from "@/lib/motion/calm";
import { clamp } from "@/lib/motion/math";
import s from "./NextPage.module.css";

const QuizFigure = dynamic(() => import("./QuizFigure"));

/** `under`: a wide group stands under a title of one line; otherwise the figure stands beside a title of two.
    `room`: how much of the width the longest line needs, or leaves to the figure (vw). */
type Next = { room: number; lines: [string, string]; go: string; ground: string; lead: string; thing: Drawing; under?: boolean; /** The photograph ends at the waist. */ cut?: boolean; people?: string; w: number; h: number };
const tales = counted(stories.length, "příběhy", "příběhů");
/** The grounds are those of the passage between pages (spec 036). */
const pages: Record<string, Next> = {
  "/40-let": { lines: ["40 let", "v\u00a0*pohybu*"], go: "Projít roky", room: 35, ground: "teal", lead: "coral", thing: "backpack", people: "kufr", w: 612, h: 1700 },
  "/pribehy": { lines: [tales.number, `*${tales.noun}*`], go: "Vybrat si", room: 15.4, ground: "ink", lead: "azure", thing: "swallow", under: true, people: "obrubnik", w: 1700, h: 945 },
  "/tvoje-era": { lines: ["Jaký jsi", "*Erasmák?*"], go: "Zjistit to", room: 35, ground: "coral", lead: "sun", thing: "backpack", w: 3, h: 4 },
  "/zapojte-se": { lines: ["Sdílej", "*příběh*"], go: "Napsat ho", room: 54, ground: "violet", lead: "sun", thing: "pencil", people: "pise", w: 915, h: 1051 },
  "/o-projektu": { lines: ["Čtyřicet", "let *cest*"], go: "O\u00a0výročí", room: 12.2, ground: "orange", lead: "violet", thing: "globe", under: true, cut: true, people: "tym", w: 1700, h: 1071 },
};

/*
 * Spec 045 (037) · a page does not end, it leads on: the road opens into the
 * colour of the next page and its figure comes up as large as the screen
 * lets it. The whole scene is the link.
 */
export function NextPage({ to }: { to: string }) {
  const { lines, go, room, ground, lead, thing, under, cut, people, w, h } = pages[to];
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [near, setNear] = useState(false);
  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const figure = host.querySelector<HTMLElement>("[data-people]")!, ease = gsap.parseEase("back.out(1.3)");
      const settle = arrive(host, (p) => { figure.style.translate = p < 1 ? `0 ${((1 - ease(clamp((p - 0.45) / 0.5))) * 104).toFixed(2)}%` : ""; }, CALM.come);
      return () => { settle(); figure.style.translate = ""; };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <>
      <Passage to={ground} lead={lead} thing={thing} flight={{ x: [-0.4, 1.4], y: [0.16, 0.5], turn: [-24, 30], bow: 0.2 }} />
      <nav ref={root} data-part className={`scene ${s.next}`} data-ground={ground} data-head={ground} data-under={under || undefined} data-cut={cut || undefined} style={{ "--ratio": w / h, "--room": `${room}vw` } as CSSProperties} aria-label="Další stránka">
        <Link className={s.link} href={to} onPointerEnter={(event) => event.pointerType === "mouse" && setNear(true)} onPointerLeave={() => setNear(false)}>
          <Title wide={under ? [lines.join(" ")] : lines} tall={lines} />
          <span className={s.people} data-people><span>{people ? <Image src={`/media/cut/${people}.webp`} alt="" width={w} height={h} sizes="(max-aspect-ratio: 5/6) 120vw, 64vw" /> : <QuizFigure lively={near} />}</span></span>
          {cut && <i className="floor" aria-hidden="true" />}
          <span className={`pill pill--yellow ${s.go}`}>{go}</span>
        </Link>
      </nav>
    </>
  );
}
