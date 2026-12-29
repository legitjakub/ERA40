"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as Pointer } from "react";
import { Fit } from "@/components/type/Fit";
import { milestones } from "@/content/milestones";
import { stats, totalsPeriod, totalsSource } from "@/content/stats";
import { getStory } from "@/content/stories";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./FactThrow.module.css";

type Kind = "fakt" | "model";
type Card = { text: string; kind: Kind; photo: string; alt: string; note: string; link: { href: string; label: string } };

const count = new Intl.NumberFormat("cs-CZ").format(stats.find((stat) => stat.id === "outgoing-cz")?.value ?? 0);
const join = milestones.find((m) => m.year === 1998)!;
const tereza = getStory("valencie"), jana = getStory("ucitelka");
const cards: Card[] = [
  { text: "V\u00a0roce 2027 bude v\u00a0Erasmu poprvé všech 35 zemí najednou.", kind: "fakt", photo: "/media/placeholders/ph-eu-flag.jpg", alt: "Vlajka Evropské unie", note: "Vracejí se Británie i\u00a0Švýcarsko. Dřív vždycky aspoň jedna země chyběla.", link: { href: "/#historie", label: "Podívat se na mapu" } },
  { text: `${tereza?.name} vyjela do Valencie a\u00a0poprvé tam řekla nahlas, co si myslí, v\u00a0cizím jazyce.`, kind: "model", photo: "/media/stories/valencie.jpg", alt: "Přátelé u společné večeře", note: `${tereza?.name} je modelová postava. Její příběh skládá zkušenosti, které lidé po Erasmu popisují často.`, link: { href: "/pribehy/valencie", label: "Přečíst příběh" } },
  { text: `Z\u00a0Česka vyjelo s\u00a0Erasmem ${count} lidí.`, kind: "fakt", photo: "/media/placeholders/ph-map-pins.jpg", alt: "Špendlíky na mapě Evropy", note: totalsPeriod, link: { href: totalsSource.url, label: totalsSource.label } },
  { text: "Na fotografiích jsou skuteční účastníci Erasmu.", kind: "model", photo: "/media/placeholders/ph-group.jpg", alt: "Studenti na schodech před univerzitou", note: "Fotografie a\u00a0záběry jsou ilustrační, z\u00a0Pexels a\u00a0Mixkit. Konkrétní účastníky nezobrazují.", link: { href: "/credits", label: "Zdroje a\u00a0kredity" } },
  { text: "Česko se do evropských vzdělávacích programů zapojilo v\u00a0roce 1998.", kind: "fakt", photo: "/media/placeholders/ph-charles-bridge.jpg", alt: "Karlův most v Praze nad Vltavou", note: "První čeští studenti vyjeli v\u00a0akademickém roce 1998/1999.", link: { href: join.source.url, label: join.source.label } },
  { text: `${jana?.name} od návratu z\u00a0Tampere učí venku každý pátek.`, kind: "model", photo: "/media/stories/ucitelka.jpg", alt: "Učitelka s dětmi při výuce venku", note: "Modelová postava. Skutečné příběhy teprve sbíráme, a\u00a0to jen se souhlasem autorů.", link: { href: "/zapojte-se", label: "Sdílet svůj příběh" } },
];
const label: Record<Kind, string> = { fakt: "Ověřený fakt", model: "Modelové" };
const sides: { kind: Kind; name: string; ground: string }[] = [{ kind: "fakt", name: "Fakt", ground: "azure" }, { kind: "model", name: "Model", ground: "coral" }];

/*
 * Spec 037 · the screen has two sides. A statement stands between them on its
 * photograph; you throw it to one side, or tap the side. The right one then
 * fills the screen and says why.
 */
export function FactThrow() {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Kind[]>([]);
  const card = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  const held = useRef<{ id: number; x: number; far: number; vx: number; lx: number; lt: number } | null>(null);
  const reduced = usePrefersReducedMotion();
  const done = at >= cards.length, now = cards[Math.min(at, cards.length - 1)], chosen = answers[at];
  const right = answers.filter((answer, i) => answer === cards[i].kind).length;

  // The button that was pressed is gone: the keyboard goes on from the new statement.
  useEffect(() => { if (moved.current) title.current?.focus({ preventScroll: true }); }, [at]);
  const go = (next: number) => { moved.current = true; setAt(next); };

  const choose = async (kind: Kind) => {
    if (chosen) return;
    const el = card.current;
    if (el && !reduced) {
      const from = el.style.transform || "none", way = kind === "fakt" ? -1 : 1;
      await el.animate([{ transform: from }, { transform: `translate(${way * innerWidth * 0.8}px, 12svh) rotate(${way * 24}deg)` }], { duration: 340, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }).finished.catch(() => {});
    }
    setAnswers((list) => [...list.slice(0, at), kind]);
  };
  const lean = (dx: number) => {
    const el = card.current!;
    el.style.transform = dx ? `translate(${dx}px, ${Math.abs(dx) * 0.06}px) rotate(${dx * 0.04}deg)` : "";
    el.parentElement!.dataset.lean = dx < -24 ? "fakt" : dx > 24 ? "model" : "";
  };
  const down = (event: Pointer<HTMLDivElement>) => {
    if (reduced || event.button) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { id: event.pointerId, x: event.clientX, far: 0, vx: 0, lx: event.clientX, lt: event.timeStamp };
  };
  const move = (event: Pointer<HTMLDivElement>) => {
    const h = held.current;
    if (!h || h.id !== event.pointerId) return;
    h.far = event.clientX - h.x;
    h.vx = (event.clientX - h.lx) / Math.max(1, event.timeStamp - h.lt);
    h.lx = event.clientX;
    h.lt = event.timeStamp;
    lean(h.far);
  };
  const up = (event: Pointer<HTMLDivElement>) => {
    const h = held.current;
    if (!h || h.id !== event.pointerId) return;
    held.current = null;
    if (event.type === "pointerup" && (Math.abs(h.far) > innerWidth * 0.12 || (Math.abs(h.vx) > 0.5 && Math.abs(h.far) > 24))) return void choose(h.far < 0 ? "fakt" : "model");
    card.current!.animate([{ transform: card.current!.style.transform || "none" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" });
    lean(0);
  };

  if (done)
    return (
      <section className={`scene ${s.game} ${s.score}`} data-ground="sun" data-head="sun" aria-labelledby="fact-title">
        <h2 id="fact-title" className="visually-hidden" ref={title} tabIndex={-1}>Fakt, nebo model? Výsledek {right} z {cards.length}</h2>
        <Fit text={`${right} ze ${cards.length}`} h={64} digits />
        <Image className={s.people} src="/media/cut/schody.webp" alt="" width={1700} height={1289} sizes="60vw" />
        <div className={s.end}>
          <p>{right === cards.length ? "Všechno sedí. Fakta i\u00a0modelové příběhy rozeznáš." : "Rozdíl mezi fakty a\u00a0modelovými příběhy najdeš u\u00a0každého čísla i\u00a0příběhu."}</p>
          <div className={s.actions}>
            <button type="button" className="pill" onClick={() => { setAnswers([]); go(0); }}>Zkusit znovu</button>
            <Link href="/placeholders">Co všechno je modelové</Link>
          </div>
        </div>
      </section>
    );
  return (
    <section className={`scene ${s.game}`} data-ground="azure" data-head={chosen ? (now.kind === "fakt" ? "azure" : "coral") : "ink"} aria-labelledby="fact-title">
      <h2 id="fact-title" className="visually-hidden" ref={title} tabIndex={-1}>Fakt, nebo model?</h2>
      <p className="visually-hidden">Data a&nbsp;historie na webu jsou ověřené z&nbsp;materiálů Domu zahraniční spolupráce. Příběhy a&nbsp;fotografie jsou zatím modelové. Poznáš, co je co?</p>
      {!chosen && <p className={s.bar}><strong>Poznáš, co je co?</strong> <span>Hoď tvrzení na jednu stranu.</span> <b>{at + 1} ze {cards.length}</b></p>}
      <div className={s.sides}>
        {sides.map(({ kind, name, ground }) => (
          <button key={kind} type="button" className={s.side} data-side={kind} data-ground={ground} onClick={() => void choose(kind)} disabled={!!chosen}>
            <span className="visually-hidden">{label[kind]}</span>
            <Fit text={name} h={34} />
          </button>
        ))}
        {!chosen && (
          <div key={at} ref={card} className={s.card} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <div className={s.photo}><Image src={now.photo} alt={now.alt} fill sizes="(max-aspect-ratio: 5/6) 84vw, 40vw" draggable={false} /></div>
            <p className={s.statement}>{now.text}</p>
          </div>
        )}
      </div>
      {chosen && (
        <div className={s.answer} data-ground={now.kind === "fakt" ? "azure" : "coral"} data-from={now.kind} aria-live="polite">
          <Fit text={chosen === now.kind ? "Ano, " + (now.kind === "fakt" ? "fakt" : "model") : "Ne, " + (now.kind === "fakt" ? "fakt" : "model")} h={42} />
          <div className={s.why}>
            <div>
              <p className={s.statement}>{now.text}</p>
              <p className="visually-hidden">{chosen === now.kind ? "Ano." : "Ne."} {label[now.kind]}.</p>
              <p>{now.note}</p>
              <div className={s.actions}>
                <button type="button" className="pill pill--yellow" autoFocus onClick={() => go(at + 1)}>{at + 1 < cards.length ? "Další" : "Výsledek"}</button>
                {now.link.href.startsWith("/") ? <Link href={now.link.href}>{now.link.label}</Link> : <a href={now.link.href}>{now.link.label}</a>}
              </div>
            </div>
            <div className={s.proof}><Image src={now.photo} alt="" fill sizes="(max-aspect-ratio: 5/6) 100vw, 52vw" /></div>
          </div>
        </div>
      )}
    </section>
  );
}
