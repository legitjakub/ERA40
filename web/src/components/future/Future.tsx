"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./Future.module.css";
import { siteName } from "@/components/layout/SiteFooter";
import { ShareButton } from "@/components/ui/ShareButton";
import { LAYERS, types, type TypeId } from "@/content/erasmus-types";
import { stories } from "@/content/stories";

/** Counts up while its element can be seen; still for reduced motion. */
function useBeat(target: RefObject<Element | null>, every: number) {
  const reduced = usePrefersReducedMotion();
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    const element = target.current;
    if (!element || reduced) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = window.setInterval(() => { if (!document.hidden) setBeat((n) => n + 1); }, every);
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => { observer.disconnect(); clearInterval(timer); };
  }, [target, every, reduced]);
  return beat;
}

const people = Object.keys(types) as TypeId[];
const first = people.indexOf("spojovatel");
/** The quiz in one glance: piece by piece the figure turns into someone else. */
function LivingFigure() {
  const root = useRef<HTMLSpanElement>(null);
  const beat = useBeat(root, 750);
  return (
    <span ref={root} className={s.figure} aria-hidden="true">
      {LAYERS.map((layer, i) => {
        // One layer changes per beat; after six the whole figure is new.
        const id = people[(first + Math.floor((beat + LAYERS.length - 1 - i) / LAYERS.length)) % people.length];
        return <svg key={layer + id} data-changed={beat > 0 || undefined} viewBox="0 0 600 640" dangerouslySetInnerHTML={{ __html: types[id][layer] }} />;
      })}
    </span>
  );
}

/** The letter fills itself with one journey after another, then waits for yours. */
function LivingLetter() {
  const root = useRef<HTMLSpanElement>(null);
  const beat = useBeat(root, 2600), at = beat % (stories.length + 1), story = at ? stories[at - 1] : null;
  return (
    <span ref={root} className={s.letter} aria-hidden="true">
      <span key={`od${at}`}>{story ? story.from : "Odkud"}</span>
      <svg viewBox="0 0 120 20"><path key={at} data-drawn={beat > 0 || undefined} pathLength={1} d="M2 14C38 -6 72 26 118 6" /></svg>
      <span key={`kam${at}`}>{story ? story.to : "Kam"}</span>
      <b key={`b${at}`}>{story ? story.name : "Tvoje cesta"}</b>
      <i>40</i>
    </span>
  );
}

/** Spec 022: the exhibition ends with two windows, both open to the visitor. */
export function Future() {
  return (
    <section id="budoucnost" data-section="budoucnost" aria-labelledby="future-title" className={s.section}>
      <div className={s.inner}>

        <h2 id="future-title" className={`chapter-title ${s.title}`}>
          <span>Co přinesla</span><span>tvoje cesta?</span>
        </h2>
        <p className={s.lead}>Vzpomeneš si na okamžik z Erasmu, který tě provází dodnes? Zapiš ho do výroční sbírky.</p>
      </div>
      <div className={s.doors}>
        <Link className={s.door} href="/zapojte-se#pribeh">
          <LivingLetter />
          <span className={s.call}>Zapsat svůj příběh</span>
        </Link>
        <Link className={s.door} href="/tvoje-era">
          <LivingFigure />
          <span className={s.call}>Jaký jsi Erasmák?</span>
        </Link>
      </div>
      <div className={s.more}>
        <div className={s.links}>
          <a href="https://www.dzs.cz/program/erasmus">Vyrazit s&nbsp;Erasmus+</a>
          <a href="https://erasmus-plus.ec.europa.eu/">O&nbsp;programu Erasmus+</a>
          <ShareButton title={siteName} label="Sdílet" />
        </div>
      </div>
    </section>
  );
}
