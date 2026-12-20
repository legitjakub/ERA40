"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { milestones } from "@/content/milestones";
import { stats } from "@/content/stats";
import { getStory } from "@/content/stories";
import s from "./FactOrModel.module.css";

/*
 * Jakub 20. 12. 2026: "na některých podstránkách je to jen text". The card
 * that explained what is verified and what is modelled becomes a short game:
 * one statement at a time, with its picture, and you decide. Every answer
 * shows where the statement comes from.
 */

type Kind = "fakt" | "model";
type Card = { text: string; kind: Kind; photo: string; alt: string; note: string; link: { href: string; label: string } };

const count = new Intl.NumberFormat("cs-CZ").format(stats.find((stat) => stat.id === "outgoing-cz")?.value ?? 0);
const start = milestones.find((m) => m.year === 1987)!;
const join = milestones.find((m) => m.year === 1998)!;
const tereza = getStory("valencie");
const jana = getStory("ucitelka");

const cards: Card[] = [
  {
    text: "Program Erasmus začal v\u00a0roce 1987.",
    kind: "fakt",
    photo: "/media/archive/ar-1987-rada.jpg",
    alt: "Brusel, 30. června 1987: zasedání Evropské rady",
    note: "Tak to bylo. Ten rok se zapojilo jedenáct evropských zemí.",
    link: { href: start.source.url, label: start.source.label },
  },
  {
    text: `${tereza?.name} vyjela do Valencie a\u00a0poprvé tam řekla nahlas, co si myslí, v\u00a0cizím jazyce.`,
    kind: "model",
    photo: "/media/stories/valencie.jpg",
    alt: "Přátelé u společné večeře",
    note: `${tereza?.name} je modelová postava. Její příběh skládá zkušenosti, které lidé po Erasmu popisují často.`,
    link: { href: "/pribehy/valencie", label: "Přečíst příběh" },
  },
  {
    text: `Z\u00a0Česka vyjelo s\u00a0Erasmem ${count} lidí.`,
    kind: "fakt",
    photo: "/media/placeholders/ph-map-pins.jpg",
    alt: "Špendlíky na mapě Evropy",
    note: "Výzvy 1998–2023, evidence k\u00a031.\u00a012.\u00a02023.",
    link: { href: join.source.url, label: join.source.label },
  },
  {
    text: "Na fotografiích jsou skuteční účastníci Erasmu.",
    kind: "model",
    photo: "/media/placeholders/ph-group.jpg",
    alt: "Studenti na schodech před univerzitou",
    note: "Fotografie a\u00a0záběry jsou ilustrační, z\u00a0Pexels a\u00a0Mixkit. Konkrétní účastníky nezobrazují.",
    link: { href: "/credits", label: "Zdroje a\u00a0kredity" },
  },
  {
    text: "Česko se do evropských vzdělávacích programů zapojilo v\u00a0roce 1998.",
    kind: "fakt",
    photo: "/media/placeholders/ph-charles-bridge.jpg",
    alt: "Karlův most v Praze nad Vltavou",
    note: "První čeští studenti vyjeli v\u00a0akademickém roce 1998/1999.",
    link: { href: join.source.url, label: join.source.label },
  },
  {
    text: `${jana?.name} od návratu z\u00a0Tampere učí venku každý pátek.`,
    kind: "model",
    photo: "/media/stories/ucitelka.jpg",
    alt: "Učitelka s dětmi při výuce venku",
    note: "Modelová postava. Skutečné příběhy teprve sbíráme, a\u00a0to jen se souhlasem autorů.",
    link: { href: "/zapojte-se", label: "Sdílet svůj příběh" },
  },
];

const label: Record<Kind, string> = { fakt: "Ověřený fakt", model: "Modelové" };

export function FactOrModel() {
  const [at, setAt] = useState(0);
  const [answers, setAnswers] = useState<Kind[]>([]);
  const done = at >= cards.length;
  const card = cards[Math.min(at, cards.length - 1)];
  const chosen = answers[at];
  const right = answers.filter((answer, i) => answer === cards[i].kind).length;

  const choose = (kind: Kind) => {
    if (chosen) return;
    setAnswers((list) => [...list.slice(0, at), kind]);
  };
  const again = () => {
    setAnswers([]);
    setAt(0);
  };

  return (
    <section className={`band ${s.game}`} aria-labelledby="fact-title">
      <div className="band-head">
        <h2 id="fact-title" className="chapter-title">Fakt, nebo model?</h2>
        <p>
          Data a&nbsp;historie na webu jsou ověřené z&nbsp;materiálů Domu zahraniční spolupráce.
          Příběhy a&nbsp;fotografie jsou zatím modelové. Poznáš, co je co?
        </p>
      </div>

      {/* The route of the game: travelled solid, the yellow station is now, dotted ahead. */}
      <ol className={s.route} aria-label={`Otázka ${Math.min(at + 1, cards.length)} z ${cards.length}`}>
        {cards.map((item, i) => (
          <li key={item.text} data-state={i < at || (i === at && chosen) ? "past" : i === at && !done ? "now" : "next"} data-right={answers[i] ? answers[i] === item.kind : undefined} />
        ))}
      </ol>

      {done ? (
        <div className={s.card} data-end>
          <div className={s.end}>
            <p className={s.score}>{right} z&nbsp;{cards.length}</p>
            <p>
              {right === cards.length
                ? "Všechno sedí. Fakta i modelové příběhy rozeznáš."
                : "Rozdíl mezi fakty a modelovými příběhy najdeš u každého čísla i příběhu."}
            </p>
            <div className={s.actions}>
              <button type="button" className="pill" onClick={again}>Zkusit znovu</button>
              <Link className={s.text} href="/placeholders">Co všechno je modelové</Link>
            </div>
          </div>
        </div>
      ) : (
        <div className={s.card} key={at}>
          <div className={s.photo}>
            <Image src={card.photo} alt={card.alt} fill sizes="(max-width: 767px) 100vw, 40vw" />
          </div>
          <div className={s.body}>
            <p className={s.statement}>{card.text}</p>
            <div className={s.choices} role="group" aria-label="Tvoje odpověď">
              {(["fakt", "model"] as Kind[]).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={s.choice}
                  onClick={() => choose(kind)}
                  aria-pressed={chosen === kind}
                  disabled={!!chosen && chosen !== kind}
                  data-correct={chosen ? kind === card.kind : undefined}
                >
                  {label[kind]}
                </button>
              ))}
            </div>
            <div className={s.answer} aria-live="polite">
              {chosen && (
                <>
                  <p className={s.verdict} style={{ "--tone": chosen === card.kind ? "var(--c-heading)" : "var(--c-ink)" } as CSSProperties}>
                    {chosen === card.kind ? "Ano." : "Ne."} {label[card.kind]}.
                  </p>
                  <p>{card.note}</p>
                  <div className={s.actions}>
                    <button type="button" className="pill" onClick={() => setAt(at + 1)} autoFocus>
                      {at + 1 < cards.length ? "Další" : "Výsledek"}
                    </button>
                    {card.link.href.startsWith("/") ? (
                      <Link className={s.text} href={card.link.href}>{card.link.label}</Link>
                    ) : (
                      <a className={s.text} href={card.link.href}>{card.link.label}</a>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
