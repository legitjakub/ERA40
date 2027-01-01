"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Title } from "@/components/type/Title";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { CALM } from "@/lib/motion/calm";
import { clamp } from "@/lib/motion/math";
import s from "./Who.module.css";

const makers = [
  { role: "Web vydává", name: ["Dům zahraniční", "spolupráce"], href: "https://www.dzs.cz/", logo: "/brand/dzs.svg", w: 220, h: 220 },
  { role: "Program financuje", name: ["Evropská", "unie"], href: "https://erasmus-plus.ec.europa.eu/cs", logo: "/brand/eu.svg", w: 330, h: 220 },
];

/** Spec 045 · who stands behind the site: two names, two marks and people who come up from below. */
export function Who() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const people = host.querySelector<HTMLElement>("[data-people]")!, marks = [...host.querySelectorAll<HTMLElement>("[data-mark]")], ease = gsap.parseEase("back.out(1.4)");
      const settle = arrive(host, (p) => {
        people.style.translate = p < 1 ? `0 ${((1 - ease(clamp((p - 0.5) / 0.45))) * 104).toFixed(2)}%` : "";
        marks.forEach((mark, i) => { mark.style.scale = p < 1 ? ease(clamp((p - 0.5 - i * 0.12) / 0.34)).toFixed(3) : ""; });
      }, CALM.come);
      return () => { settle(); people.style.translate = ""; for (const mark of marks) mark.style.scale = ""; };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <section ref={root} data-part className={`scene ${s.who}`} data-ground="teal" data-head="teal" aria-labelledby="who-title">
      <Title id="who-title" wide={["Kdo za\u00a0tím *stojí?*"]} tall={["Kdo za\u00a0tím", "*stojí?*"]} />
      <ul className={s.makers}>
        {makers.map(({ role, name, href, logo, w, h }) => (
          <li key={role}>
            <a href={href}>
              <span className={s.role}>{role} </span>
              <span className={s.name}>{name[0]}<br />{name[1]}</span>
              <span className={s.mark} data-mark><Image src={logo} alt="" width={w} height={h} /></span>
            </a>
          </li>
        ))}
      </ul>
      <Link className={`pill pill--ink ${s.go}`} href="/zapojte-se#organizace">Chystáš oslavu? Napiš nám</Link>
      <div className={s.people} data-people><Image src="/media/cut/kasna.webp" alt="Čtyři kamarádky si povídají na kašně" width={1378} height={865} sizes="(max-aspect-ratio: 5/6) 112vw, 50vw" /></div>
      <i className="floor" aria-hidden="true" />
    </section>
  );
}
