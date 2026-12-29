"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Passage } from "@/components/passage/Passage";
import type { Drawing } from "@/components/passage/drawings";
import { Fit } from "@/components/type/Fit";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { clamp } from "@/lib/motion/math";
import s from "./NextPage.module.css";

type Next = { name: string; lines: string[]; ground: string; lead: string; thing: Drawing; people: string; w: number; h: number };
/** The grounds are those of the passage between pages (spec 036). */
const pages: Record<string, Next> = {
  "/40-let": { name: "40 let v\u00a0pohybu", lines: ["40 let", "v pohybu"], ground: "teal", lead: "coral", thing: "globe", people: "kampus", w: 1390, h: 1083 },
  "/pribehy": { name: "Příběhy", lines: ["Příběhy"], ground: "ink", lead: "azure", thing: "swallow", people: "zed", w: 1700, h: 911 },
  "/tvoje-era": { name: "Jaký jsi Erasmák?", lines: ["Jaký jsi", "Erasmák?"], ground: "coral", lead: "sun", thing: "backpack", people: "most", w: 1443, h: 1553 },
  "/zapojte-se": { name: "Sdílet příběh", lines: ["Sdílet", "příběh"], ground: "violet", lead: "sun", thing: "pencil", people: "naruc", w: 1055, h: 894 },
  "/o-projektu": { name: "O\u00a0výročí", lines: ["O výročí"], ground: "orange", lead: "violet", thing: "globe", people: "kasna", w: 1378, h: 865 },
};

/*
 * Spec 037 · a page does not end, it leads on: the road opens into the colour
 * of the next page, whose name fills the screen. The whole scene is the link.
 */
export function NextPage({ to }: { to: string }) {
  const { name, lines, ground, lead, thing, people, w, h } = pages[to];
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const figure = host.querySelector<HTMLElement>("[data-people]")!, ease = gsap.parseEase("back.out(1.3)");
      const settle = arrive(host, (p) => { figure.style.translate = p < 1 ? `0 ${((1 - ease(clamp((p - 0.5) / 0.45))) * 100).toFixed(2)}%` : ""; });
      return () => { settle(); figure.style.translate = ""; };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <>
      <Passage to={ground} lead={lead} thing={thing} flight={{ x: [-0.4, 1.4], y: [0.16, 0.5], turn: [-24, 30], bow: 0.2 }} />
      <nav ref={root} className={`scene ${s.next}`} data-ground={ground} data-head={ground} data-lines={lines.length} aria-label="Další stránka">
        <Link className={s.link} href={to}>
          <span className="visually-hidden">Pokračovat: {name}</span>
          {lines.map((line) => <Fit key={line} text={line} h={lines.length > 1 ? 36 : 64} />)}
          <span className={s.people} data-people><Image src={`/media/cut/${people}.webp`} alt="" width={w} height={h} sizes="(max-aspect-ratio: 5/6) 100vw, 60vw" /></span>
          <span className={`pill pill--yellow ${s.go}`} aria-hidden="true">Pokračovat</span>
        </Link>
      </nav>
    </>
  );
}
