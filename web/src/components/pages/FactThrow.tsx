"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as Pointer } from "react";
import { Fit } from "@/components/type/Fit";
import { stats } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import s from "./FactThrow.module.css";

type Kind = "fakt" | "omyl";
type Card = { text: string; kind: Kind; photo: string; alt: string; note: string; link: { href: string; label: string } };

const count = new Intl.NumberFormat("cs-CZ").format(stats.find((stat) => stat.id === "outgoing-cz")?.value ?? 0);
const cards: Card[] = [
  { text: "V\u00a0roce 2027 bude v\u00a0Erasmu poprvé všech 35 zemí najednou.", kind: "fakt", photo: "/media/placeholders/ph-eu-flag.jpg", alt: "Vlajka Evropské unie", note: "Vracejí se Británie i\u00a0Švýcarsko. Dřív vždycky aspoň jedna země chyběla.", link: { href: "/#historie", label: "Podívat se na mapu" } },
  { text: "Žáci z\u00a0Bruselu si zahráli na Evropský parlament. Bez tlumočníků.", kind: "fakt", photo: "/media/story-films/anne.jpg", alt: "Studenti u\u00a0skleněné tabule", note: "Hledali kompromis anglicky, i\u00a0když se zpočátku báli mluvit. Jejich učitelka je Anne.", link: { href: "/pribehy/anne", label: "Přečíst příběh" } },
  { text: `Z\u00a0Česka vyjelo s\u00a0Erasmem ${count} lidí.`, kind: "fakt", photo: "/media/placeholders/ph-map-pins.jpg", alt: "Špendlíky na mapě Evropy", note: "Od roku 1998. A\u00a0ještě víc lidí přijelo k\u00a0nám.", link: { href: "/#cisla", label: "Podívat se na čísla" } },
  { text: "Erasmus je jen pro vysokoškoláky.", kind: "omyl", photo: "/media/placeholders/ph-arms-up.jpg", alt: "Dva kamarádi se nechávají fotit na náměstí, ruce nahoře", note: "Vyjíždí i\u00a0mládež, odborné školy, žáci a\u00a0učitelé ze škol nebo lidé ze vzdělávání dospělých.", link: { href: "/#cisla", label: "Podívat se, kdo jel" } },
  { text: "86 lidí ze 100 říká, že výjezd přispěl k\u00a0jejich spokojenosti se životem.", kind: "fakt", photo: "/media/placeholders/ph-friends-wall.jpg", alt: "Přátelé sedí na zídce", note: "Odpovídali účastníci z\u00a0Česka v\u00a0roce 2022.", link: { href: "/#cisla", label: "Podívat se na čísla" } },
  { text: "Čeští studenti mohli na Erasmus až po vstupu do Evropské unie.", kind: "omyl", photo: "/media/placeholders/ph-charles-bridge.jpg", alt: "Karlův most v Praze nad Vltavou", note: "První vyjeli už v\u00a0akademickém roce 1998/1999. Do vstupu do unie zbývalo šest let.", link: { href: "/40-let", label: "Projít čtyřicet let" } },
];
/** The button that was pressed is gone: the keyboard goes on from the next one, the screen stays where it is. */
const onward = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true });
const label: Record<Kind, string> = { fakt: "Fakt", omyl: "Omyl" };
const sides: { kind: Kind; name: string; ground: string }[] = [{ kind: "fakt", name: "Fakt", ground: "azure" }, { kind: "omyl", name: "Omyl", ground: "coral" }];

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
    el.parentElement!.dataset.lean = dx < -24 ? "fakt" : dx > 24 ? "omyl" : "";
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
    if (event.type === "pointerup" && (Math.abs(h.far) > innerWidth * 0.12 || (Math.abs(h.vx) > 0.5 && Math.abs(h.far) > 24))) return void choose(h.far < 0 ? "fakt" : "omyl");
    card.current!.animate([{ transform: card.current!.style.transform || "none" }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" });
    lean(0);
  };

  if (done)
    return (
      <section data-part className={`scene ${s.game} ${s.score}`} data-ground="sun" data-head="sun" aria-labelledby="fact-title">
        <h2 id="fact-title" className="visually-hidden" ref={title} tabIndex={-1}>Fakt, nebo omyl? Výsledek {right} z {cards.length}</h2>
        <Fit text={`${right} ze ${cards.length}`} h={64} digits />
        <Image className={s.people} src="/media/cut/schody.webp" alt="" width={1700} height={1289} sizes="60vw" />
        <div className={s.end}>
          <p>{right === cards.length ? "Všechno sedí. O\u00a0Erasmu víš své." : "Nevadí. Teď už víš, jak to je."}</p>
          <div className={s.actions}>
            <button type="button" className="pill" onClick={() => { setAnswers([]); go(0); }}>Zkusit znovu</button>
            <Link href="/pribehy">Projít příběhy</Link>
          </div>
        </div>
      </section>
    );
  return (
    <section data-part className={`scene ${s.game}`} data-ground="azure" data-head={chosen ? (now.kind === "fakt" ? "azure" : "coral") : "ink"} aria-labelledby="fact-title">
      <h2 id="fact-title" className="visually-hidden" ref={title} tabIndex={-1}>Fakt, nebo omyl?</h2>
      <p className="visually-hidden">Šest vět o&nbsp;Erasmu. Poznáš, co je fakt a&nbsp;co omyl?</p>
      {!chosen && <p className={s.bar}><strong>Fakt, nebo omyl?</strong> <span>Hoď tvrzení na jednu stranu.</span> <b>{at + 1} ze {cards.length}</b></p>}
      <div className={s.sides}>
        {sides.map(({ kind, name, ground }) => (
          <button key={kind} type="button" className={s.side} data-side={kind} data-ground={ground} onClick={() => void choose(kind)} disabled={!!chosen}>
            <span className="visually-hidden">{label[kind]}</span>
            <Fit text={name} h={34} />
          </button>
        ))}
        {!chosen && (
          <div key={at} ref={card} className={s.card} data-say="Hoď" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <div className={s.photo}><Image src={now.photo} alt={now.alt} fill sizes="(max-aspect-ratio: 5/6) 84vw, 40vw" draggable={false} /></div>
            <p className={s.statement}>{now.text}</p>
          </div>
        )}
      </div>
      {chosen && (
        <div className={s.answer} data-ground={now.kind === "fakt" ? "azure" : "coral"} data-from={now.kind} aria-live="polite">
          <Fit text={chosen === now.kind ? "Ano, " + (now.kind === "fakt" ? "fakt" : "omyl") : "Ne, " + (now.kind === "fakt" ? "fakt" : "omyl")} h={42} />
          <div className={s.why}>
            <div>
              <p className={s.statement}>{now.text}</p>
              <p className="visually-hidden">{chosen === now.kind ? "Ano." : "Ne."} {label[now.kind]}.</p>
              <p>{now.note}</p>
              <div className={s.actions}>
                <button type="button" className="pill pill--yellow" ref={onward} onClick={() => go(at + 1)}>{at + 1 < cards.length ? "Další" : "Výsledek"}</button>
                <Link href={now.link.href}>{now.link.label}</Link>
              </div>
            </div>
            <div className={s.proof}><Image src={now.photo} alt="" fill sizes="(max-aspect-ratio: 5/6) 100vw, 52vw" /></div>
          </div>
        </div>
      )}
    </section>
  );
}
