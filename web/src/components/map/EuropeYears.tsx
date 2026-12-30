"use client";

import Link from "next/link";
import { memo, useRef, useState, type CSSProperties } from "react";
import { Fit } from "@/components/type/Fit";
import { countIn, countries, hello, membership, takesPart, yearSteps, type CountryCode } from "@/content/erasmus-countries";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { covered } from "@/lib/motion/calm";
import { pointer } from "@/lib/motion/fit";
import { follower } from "@/lib/motion/follow";
import { chase, clamp, mix, smooth } from "@/lib/motion/math";
import s from "./EuropeYears.module.css";

/*
 * Spec 038 · the year stands beside Europe. The scroll stops at three years:
 * eleven countries, Czechia inside, all 35 together for the first time. A
 * sideways drag or the slider moves through every year between them. A
 * country under the pointer or a finger says hello in its own language.
 */
const FIRST = 1987, LAST = 2027, SRC = "/media/europe-countries.svg";
/** The years the scroll stops at; the slider knows the rest as well. */
const stops = [1987, 1998, 2027], count = stops.length;
/** On a phone nothing but time turns the years: when each stop begins, in seconds. */
const RUN = [0, 1, 3.4];
/** Some of them come back, so they are not called new. */
const fresh = (n: number) => `${n} ${n > 4 ? "přibylo" : n > 1 ? "přibyly" : "přibyla"}`;
const byName = [...countries].sort((a, b) => a.name.localeCompare(b.name, "cs"));
const zemi = (n: number) => (n > 4 ? "zemí" : "země");

/** The year between two stops: it waits a moment at each one. */
function yearAt(at: number) {
  const k = clamp(Math.floor(at), 0, count - 1), next = Math.min(count - 1, k + 1);
  return Math.round(mix(stops[k], stops[next], smooth(0.08, 0.92, at - k)));
}

const Land = memo(function Land({ code, state }: { code: CountryCode; state?: "in" | "new" | "hello" }) {
  return (
    <g data-country={code} data-in={state === "in" || state === "new" || undefined} data-state={state} className={s.land}>
      <use href={`${SRC}#${code}`} />
    </g>
  );
});

export function EuropeYears() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  const [scene, setScene] = useState(0);
  const [year, setYear] = useState(FIRST);
  const [named, setNamed] = useState<CountryCode | null>(null);
  const [way] = useState(() => follower(count));
  const hand = useRef<number | null>(null); // a year set by hand; the next scene takes it back
  const [byHand, setByHand] = useState(false);
  const chosen = useRef(false); // a country from the list stays until the pointer comes to another one
  const now = useRef({ year: FIRST, scene: 0 });

  // While the scroll turns the years only the three stops speak, so no text flickers by.
  const told = byHand ? year : stops[scene], step = yearSteps.findLastIndex((one) => one.year <= told);
  const country = countries.find(({ code }) => code === named);

  const turn = (value: number) => {
    const next = clamp(Math.round(value), FIRST, LAST);
    if (next !== now.current.year) { now.current.year = next; setYear(next); }
  };

  useScene(
    () => {
      const host = root.current;
      if (!host) return;
      host.dataset.live = "";
      const map = host.querySelector<SVGSVGElement>("[data-map]")!;
      let seen = false, lean = 0, ran = 0;
      const follow = () => {
        if (way.scene === now.current.scene) return;
        now.current.scene = way.scene;
        hand.current = null;
        setByHand(false);
        setNamed(null);
        setScene(way.scene);
      };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => { if (!parts) { way.update(self.progress); follow(); } },
        onRefresh: (self) => { if (!parts) { way.update(self.progress); follow(); } },
      });
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
      view.observe(host);
      const tick = (_: number, delta: number) => {
        if (!seen) return;
        const dt = Math.min(0.3, delta / 1000);
        // On a phone the years run by themselves once the map stands there; a finger takes them over.
        if (parts && hand.current === null) {
          if (reduced) ran = RUN[count - 1];
          else if (!covered() && Math.abs(host.getBoundingClientRect().top) < innerHeight * 0.06) ran += dt;
          const k = RUN.findLastIndex((from) => ran >= from);
          if (k >= 0) { way.update(k / (count - 1)); follow(); }
        }
        const at = reduced ? way.scene : way.tick(dt);
        if (hand.current === null) turn(yearAt(at));
        if (reduced) return;
        lean += ((pointer.on ? pointer.x / innerWidth - 0.5 : 0) - lean) * chase(5, dt);
        map.style.transform = `translate3d(${(lean * -26).toFixed(1)}px, 0, 0)`;
      };
      gsap.ticker.add(tick);

      // A sideways drag turns the years; a tap on a country says hello.
      const stage = host.querySelector<HTMLElement>("[data-stage]")!;
      let drag: { x: number; from: number; far: boolean; code?: CountryCode } | null = null;
      const under = (target: EventTarget | null) => (target as Element | null)?.closest?.<SVGElement>("[data-country]")?.dataset.country as CountryCode | undefined;
      const down = (event: PointerEvent) => {
        if (event.button || (event.target as Element).closest("a, button, input, select")) return;
        drag = { x: event.clientX, from: now.current.year, far: false, code: under(event.target) };
      };
      const move = (event: PointerEvent) => {
        if (!drag) {
          const code = under(event.target);
          if (code) chosen.current = false;
          if (event.pointerType === "mouse" && !chosen.current) setNamed(code ?? null);
          return;
        }
        const far = event.clientX - drag.x;
        if (Math.abs(far) <= 8) return;
        if (!drag.far) { drag.far = true; setNamed(null); }
        hand.current = drag.from + (far / (innerWidth * 0.7)) * (LAST - FIRST);
        setByHand(true);
        turn(hand.current);
      };
      const up = (event: PointerEvent) => {
        if (drag && !drag.far && event.pointerType !== "mouse") { const { code } = drag; setNamed((shown) => (code && code !== shown ? code : null)); }
        drag = null;
      };
      const cancel = () => { drag = null; };
      const leave = (event: PointerEvent) => { if (event.pointerType === "mouse" && !chosen.current) setNamed(null); };
      stage.addEventListener("pointerdown", down);
      stage.addEventListener("pointermove", move);
      stage.addEventListener("pointerleave", leave);
      addEventListener("pointerup", up);
      addEventListener("pointercancel", cancel);
      return () => {
        gsap.ticker.remove(tick);
        view.disconnect();
        trigger.kill();
        stage.removeEventListener("pointerdown", down);
        stage.removeEventListener("pointermove", move);
        stage.removeEventListener("pointerleave", leave);
        removeEventListener("pointerup", up);
        removeEventListener("pointercancel", cancel);
        map.style.transform = "";
        delete host.dataset.live;
      };
    },
    { dependencies: [reduced, parts], scope: root },
  );

  /** The slider and the three years under it. */
  const pick = (value: number) => { chosen.current = false; setNamed(null); setByHand(true); hand.current = value; turn(value); };
  const joined = year > FIRST ? countries.filter((one) => takesPart(one, year) && !takesPart(one, year - 1)).length : 0;

  // The word belongs to the country while one is named, then to the year.
  const word = named ? hello[named] : String(year), total = `${countIn(year)} ${zemi(countIn(year))}`;

  return (
    <section ref={root} id="historie" data-section="historie" data-chapter="04" data-ground="teal" data-head="teal" className={s.years} data-year={year} data-step={scene} aria-labelledby="years-title" style={{ "--steps": count } as CSSProperties}>
      <div className={`scene ${s.stage}`} data-stage>
        <h2 id="years-title" className="visually-hidden">40 let v&nbsp;pohybu</h2>
        <Fit text={word} h={45} digits={!named} className={s.word} />
        <Fit text={country ? country.name : total} h={24} className={s.total} />

        <svg className={s.map} viewBox="-410 -392 832 742" role="img" aria-label="Mapa Evropy: země, které se postupně zapojily do Erasmu" data-map>
          {countries.map((one) => {
            const inside = takesPart(one, year);
            const state = named === one.code ? "hello" : !inside ? undefined : (year > FIRST && !takesPart(one, year - 1)) ? "new" : "in";
            return <Land key={one.code} code={one.code} state={state} />;
          })}
        </svg>

        <div className={s.facts}>
          <div data-on={country ? "" : undefined}>
            {country && <><strong>{country.name}</strong><h3>V programu {membership(country)}</h3><p>Takhle se tam zdraví.</p></>}
          </div>
          <div data-on={country ? undefined : ""}>
            <div className={s.sum}><strong data-total>{total}</strong> <span data-ground="sun" data-fresh={joined || undefined}>{fresh(joined)}</span></div>
            <ol>
              {yearSteps.map(({ year: from, title, text }, i) => (
                <li key={from} data-moment data-here={step === i || undefined}>
                  <h3><span className="visually-hidden">{from}: </span>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className={s.more}>
            <Link href="/40-let">Milníky s&nbsp;fotografiemi</Link>
            <select aria-label="Vybrat zemi" value={named ?? ""} onChange={(event) => { chosen.current = Boolean(event.target.value); setNamed((event.target.value || null) as CountryCode | null); }}>
              <option value="">Vybrat zemi</option>
              {byName.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
            </select>
          </p>
        </div>

        <input
          className={s.time} type="range" min={FIRST} max={LAST} step={1} value={year} aria-label="Rok na mapě"
          aria-valuetext={`${year}, ${total}`}
          onChange={(event) => pick(Number(event.target.value))}
        />
        <p className={s.ticks}>
          {stops.map((one) => <button key={one} type="button" aria-pressed={year === one} style={{ "--at": (one - FIRST) / (LAST - FIRST) } as CSSProperties} onClick={() => pick(one)}>{one}</button>)}
        </p>
      </div>
      <div id="mapa" data-section="evropa" className={s.stop} style={{ "--k": count - 1 } as CSSProperties} />
      {Array.from({ length: count }, (_, k) => <i key={k} className={s.stop} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
