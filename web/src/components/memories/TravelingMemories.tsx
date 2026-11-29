"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./TravelingMemories.module.css";

const stops = [
  { label: "Odjezd", title: "Pohled z okna.", file: "train-window-woman", alt: "Cestující u okna vlaku", copy: "Krajina za sklem se mění. Který okamžik si budeš pamatovat ještě za rok?" },
  { label: "Zápis", title: "Mezi stránkami.", file: "diary", alt: "Otevřený deník s fotografiemi a mapou", copy: "Jízdenka, fotografie, poznámka na okraji mapy. Co sis schoval, aby ses k té chvíli mohl vrátit?" },
  { label: "Návrat", title: "Z ruky do ruky.", file: "workshop", alt: "Dva lidé při práci v dílně", copy: "V dílně ti někdo ukázal nový postup. Doma ho poprvé ukážeš dalšímu člověku." },
];

export function TravelingMemories() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useScene(() => {
    if (reduced || !root.current) return;
    const media = gsap.matchMedia();
    media.add({ mobile: "(max-width: 767px)", desktop: "(min-width: 768px)" }, ctx => {
      const mobile = !!ctx.conditions?.mobile;
      root.current?.querySelectorAll("article").forEach(card => {
        const tl = gsap.timeline({defaults:{ease:"none"},scrollTrigger:{
          trigger:card,start:"top bottom",end:"bottom top",scrub:true,invalidateOnRefresh:true
        }});
        tl.fromTo(card.querySelector("figure"),
          {xPercent:mobile ? -5 : 7, yPercent:mobile ? 3 : 8,rotation:mobile ? 0 : 2},
          {xPercent:0,yPercent:-3,rotation:0,duration:1},0)
          .fromTo(card.querySelector("figure"),{clipPath:"inset(0 0 23% 0)"},{clipPath:"inset(0 0 0% 0)",duration:.4},0)
          .fromTo(card.querySelector("img"),{scale:1.15},{scale:1.01,duration:1},0)
          .fromTo(card.querySelectorAll("[data-word]"),{yPercent:110,rotation:3},{yPercent:0,rotation:0,stagger:.045,duration:.22},.04)
          .to(card.querySelectorAll("[data-word]"),{yPercent:-108,stagger:.035,duration:.16},.78);
      });
      document.querySelectorAll("[data-memory-year]").forEach(year => {
        gsap.from(year,{y:mobile?-42:-76,x:mobile?16:34,scale:1.8,transformOrigin:"left bottom",ease:"none",
          scrollTrigger:{trigger:year.parentElement,start:"top bottom",end:"top 77%",scrub:true,invalidateOnRefresh:true}});
      });
    });
    return () => media.revert();
  },{scope:root,dependencies:[reduced]});
  return <div ref={root} className={s.sequence} aria-label="Cestovní vzpomínky">
    {stops.map((stop,i)=><article key={stop.label} className={s.stop}>
      <svg className={s.route} aria-hidden="true" viewBox="0 0 1000 800" preserveAspectRatio="none"><path d="M 530 0 C 530 170 440 230 470 390 S 530 650 530 800" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke"/></svg>
      <figure><Image src={'/media/placeholders/ph-'+stop.file+'.jpg'} alt={stop.alt} fill sizes="(max-width:767px) 94vw, 48vw" /></figure>
      <div className={s.copy}><small>{stop.label}</small><h2 aria-label={stop.title}>{stop.title.split(" ").map((word,j)=><span key={j} aria-hidden="true"><i data-word>{word}</i></span>)}</h2><p>{stop.copy}</p></div>
      {i===2 && <a href="#historie">K historii Erasmu ↓</a>}
    </article>)}
  </div>;
}
