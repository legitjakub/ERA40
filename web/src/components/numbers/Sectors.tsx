"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import { sectorBreakdown, sectorPeriod, sectorSource } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { clamp, format } from "@/lib/motion/math";
import s from "./Sectors.module.css";

/** Topic colours from the Erasmus+ manual (p. 7), only suggestions there, so none belongs to a sector. */
const look: Record<string, { name: string; ground: string; photo: string; alt: string }> = {
  he: { name: "Vysoké školy", ground: "azure", photo: "ph-study-group", alt: "Studenti pracují společně v knihovně" },
  youth: { name: "Mládež", ground: "orange", photo: "ph-youth", alt: "Skupina mladých lidí při diskusi" },
  vet: { name: "Odborné školy", ground: "green", photo: "ph-workshop", alt: "Mistr ukazuje učni postup v dílně" },
  school: { name: "Školní vzdělávání", ground: "teal", photo: "ph-classroom", alt: "Učitelka a žák u glóbu ve třídě" },
  adult: { name: "Vzdělávání dospělých", ground: "coral", photo: "ph-painting-class", alt: "Lidé malují na společném kurzu" },
};

/*
 * Spec 035 · who travelled: five colours lie on each other like strata. The
 * one under the pointer, finger or focus opens with its photograph, the
 * others make room. After AI in Design Report 2026: chapters as bands.
 */
export function Sectors() {
  const [open, setOpen] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  // Spec 036: the bands slide in from both sides and lie down on each other.
  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const rows = [...host.querySelectorAll<HTMLElement>("li")], ease = gsap.parseEase("power2.out");
      const settle = arrive(host, (p) => rows.forEach((row, k) => {
        const left = 1 - ease(clamp((p - 0.1 - k * 0.09) / 0.5));
        row.style.translate = left > 0 ? `${((k % 2 ? 104 : -104) * left).toFixed(2)}% 0` : "";
      }));
      return () => {
        settle();
        for (const row of rows) row.style.translate = "";
      };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <div ref={root} className={`scene ${s.sectors}`} data-scene="sectors" data-ground="azure" data-head="azure">
      <ul className={s.rows}>
        {sectorBreakdown.map((sector, i) => {
          const { name, ground, photo, alt } = look[sector.id];
          return (
            <li key={sector.id} className={s.row} data-ground={ground} data-on={open === i || undefined} onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(i)}>
              <h3 className={s.name}>
                <button type="button" data-sector aria-expanded={open === i} onClick={() => setOpen(i)} onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOpen(i)}>
                  <span className="visually-hidden">{name}: {format(sector.value)}</span>
                </button>
                <Fit text={name} h={0} cap />
              </h3>
              <span className={s.sum} aria-hidden="true">{format(sector.value)}</span>
              <div className={s.photo}><Image src={`/media/placeholders/${photo}.jpg`} alt={alt} fill sizes="(max-width: 767px) 100vw, 52vw" /></div>
              <p className={s.more}><strong>{format(sector.value)}</strong>{sector.detail}</p>
            </li>
          );
        })}
      </ul>
      <p className={s.bar}><strong>Kdo všechno jel?</strong> <span>{sectorPeriod} Zdroj: <a href={sectorSource.url}>{sectorSource.label}</a>.</span></p>
    </div>
  );
}
