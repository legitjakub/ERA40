"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Fit } from "@/components/type/Fit";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { arrive } from "@/lib/motion/arrive";
import { clamp } from "@/lib/motion/math";
import s from "./WhoBands.module.css";

const bands: { name: string; ground: string; text: ReactNode; link: ReactNode; logo?: { src: string; alt: string; w: number; h: number }; photo?: { src: string; alt: string } }[] = [
  { name: "Dům zahraniční spolupráce", ground: "teal", text: <>Program Erasmus+ v&nbsp;Česku zajišťuje Dům zahraniční spolupráce.</>, link: <a href="https://www.dzs.cz/">dzs.cz</a>, logo: { src: "/brand/dzs.svg", alt: "Logo Domu zahraniční spolupráce", w: 220, h: 220 } },
  { name: "Evropská unie", ground: "sun", text: <>Program Erasmus+ financuje Evropská unie.</>, link: <a href="https://erasmus-plus.ec.europa.eu/cs">erasmus-plus.ec.europa.eu</a>, logo: { src: "/brand/eu.svg", alt: "Vlajka Evropské unie", w: 330, h: 220 } },
  { name: "Ověřená čísla", ground: "azure", text: <>Data a&nbsp;historie na webu jsou ověřené z&nbsp;materiálů Domu zahraniční spolupráce.</>, link: <Link href="/40-let">40 let v&nbsp;pohybu</Link>, photo: { src: "ph-map-pins", alt: "Špendlíky na mapě Evropy" } },
  { name: "Příběhy a fotky", ground: "coral", text: <>Příběhy a&nbsp;fotografie jsou zatím modelové. Skutečné příběhy teprve sbíráme, a&nbsp;to jen se souhlasem autorů.</>, link: <Link href="/credits">Zdroje a&nbsp;kredity</Link>, photo: { src: "ph-friends-wall", alt: "Přátelé sedí na zídce" } },
  { name: "Kontakt", ground: "violet", text: <>Vydavatel tohoto webu, kontaktní adresa a&nbsp;partneři výročí čekají na potvrzení. Do té doby piš přes formulář.</>, link: <Link href="/zapojte-se#organizace">Formulář pro školy a&nbsp;organizace</Link>, photo: { src: "ph-arms-up", alt: "Dva kamarádi s rukama nahoře" } },
];

/** Spec 037 · who stands behind the site: five colours lie on each other, the one you touch opens. */
export function WhoBands() {
  const [open, setOpen] = useState(0);
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  useScene(
    () => {
      const host = root.current;
      if (!host || reduced) return;
      const rows = [...host.querySelectorAll<HTMLElement>("li")], ease = gsap.parseEase("power2.out");
      const settle = arrive(host, (p) => rows.forEach((row, k) => {
        const left = 1 - ease(clamp((p - 0.1 - k * 0.09) / 0.5));
        row.style.translate = left > 0 ? `${((k % 2 ? 104 : -104) * left).toFixed(2)}% 0` : "";
      }));
      return () => { settle(); for (const row of rows) row.style.translate = ""; };
    },
    { dependencies: [reduced], scope: root },
  );
  return (
    <section ref={root} className={`scene ${s.who}`} data-ground="teal" data-head="teal" aria-labelledby="who-title">
      <h2 id="who-title" className="visually-hidden">Kdo za webem stojí</h2>
      <ul className={s.rows}>
        {bands.map(({ name, ground, text, link, logo, photo }, i) => (
          <li key={name} className={s.row} data-ground={ground} data-on={open === i || undefined} onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(i)}>
            <h3 className={s.name}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(i)} onFocus={(event) => event.currentTarget.matches(":focus-visible") && setOpen(i)}><span className="visually-hidden">{name}</span></button>
              <Fit text={name} h={0} cap />
            </h3>
            <div className={s.more}><p>{text}</p><p>{link}</p></div>
            <div className={s.show} data-logo={logo ? "" : undefined}>
              {logo ? <Image src={logo.src} alt={logo.alt} width={logo.w} height={logo.h} /> : <Image src={`/media/placeholders/${photo!.src}.jpg`} alt={photo!.alt} fill sizes="(max-aspect-ratio: 5/6) 100vw, 46vw" />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
