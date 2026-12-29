"use client";

import Link from "next/link";
import { memo, useRef, useState, type CSSProperties } from "react";
import { Fit } from "@/components/type/Fit";
import { cityAt, countIn, countries, destinations, hello, membership, takesPart, yearSteps, type CountryCode } from "@/content/erasmus-countries";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { pointer } from "@/lib/motion/fit";
import { follower } from "@/lib/motion/follow";
import { chase, clamp, mix, smooth } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./EuropeYears.module.css";

/*
 * Spec 035 · the year stands over the whole screen and Europe stands in front
 * of it. The scroll turns the years through seven steps and then shows where
 * people from Czechia go; a sideways drag or the slider moves the year by
 * hand. A country under the pointer or a finger says hello in its own
 * language. After World Cup 2026, simplified: the thing before a huge word.
 */
const FIRST = 1987, LAST = 2027, SRC = "/media/europe-countries.svg";
const YEARS = yearSteps.length, count = YEARS + destinations.length;
const zemi = (n: number) => (n > 4 ? "zemí" : "země");
const home = cityAt.praha;

/** The year between two steps: it waits a moment at each one. */
function yearAt(at: number) {
  const k = clamp(Math.floor(at), 0, YEARS - 1), next = Math.min(YEARS - 1, k + 1);
  return Math.round(mix(yearSteps[k].year, yearSteps[next].year, smooth(0.08, 0.92, at - k)));
}
/** There: one arc from Prague. */
function journey([bx, by]: [number, number]) {
  const [ax, ay] = home, dx = bx - ax, dy = by - ay;
  return `M${ax} ${ay}Q${(ax + bx) / 2 + dy * 0.2} ${(ay + by) / 2 - dx * 0.2} ${bx} ${by}`;
}

const Land = memo(function Land({ code, state }: { code: CountryCode; state?: "in" | "new" | "hello" | "goal" | "home" }) {
  return (
    <g data-country={code} data-in={state === "in" || state === "new" || undefined} data-state={state} className={s.land}>
      <use href={`${SRC}#${code}`} />
    </g>
  );
});

export function EuropeYears() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [scene, setScene] = useState(0);
  const [year, setYear] = useState(FIRST);
  const [named, setNamed] = useState<CountryCode | null>(null);
  const [way] = useState(() => follower(count));
  const hand = useRef<number | null>(null); // a year set by hand; the next scene takes it back
  const now = useRef({ year: FIRST, scene: 0 });

  const travel = scene - YEARS; // 0 and 1 are the two sets of journeys
  const step = yearSteps.findLastIndex((one) => one.year <= year);
  const goals = travel >= 0 ? destinations[travel].trips : [];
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
      let seen = false, lean = 0;
      const follow = () => {
        if (way.scene === now.current.scene) return;
        now.current.scene = way.scene;
        hand.current = null;
        setNamed(null);
        setScene(way.scene);
      };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => { way.update(self.progress); follow(); },
        onRefresh: (self) => { way.update(self.progress); follow(); },
      });
      const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
      view.observe(host);
      const tick = (_: number, delta: number) => {
        if (!seen) return;
        const dt = Math.min(0.3, delta / 1000), at = reduced ? way.scene : way.tick(dt);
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
        if (event.button || (event.target as Element).closest("a, button, input")) return;
        drag = { x: event.clientX, from: now.current.year, far: false, code: under(event.target) };
      };
      const move = (event: PointerEvent) => {
        if (!drag) {
          if (event.pointerType === "mouse") setNamed(under(event.target) ?? null);
          return;
        }
        const far = event.clientX - drag.x;
        if (Math.abs(far) <= 8 || now.current.scene >= YEARS) return;
        if (!drag.far) { drag.far = true; setNamed(null); }
        hand.current = drag.from + (far / (innerWidth * 0.7)) * (LAST - FIRST);
        turn(hand.current);
      };
      const up = (event: PointerEvent) => {
        if (drag && !drag.far && event.pointerType !== "mouse") { const { code } = drag; setNamed((shown) => (code && code !== shown ? code : null)); }
        drag = null;
      };
      const cancel = () => { drag = null; };
      const leave = (event: PointerEvent) => { if (event.pointerType === "mouse") setNamed(null); };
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
    { dependencies: [reduced], scope: root },
  );

  // The buttons move the scroll, so the scroll stays the only owner of the scene.
  const show = (to: number) => {
    const host = root.current;
    if (!host?.hasAttribute("data-live")) return setScene(to);
    scrollToPosition(host.getBoundingClientRect().top + scrollY + ((host.offsetHeight - innerHeight) * to) / (count - 1) + 1, reduced);
  };
  // The word belongs to the country while one is named, then to the year or to the question.
  const word = named ? hello[named] : travel >= 0 ? "Kam Češi jezdí" : String(year);

  return (
    <section ref={root} id="historie" data-section="historie" data-chapter="03" data-ground="teal" data-head="teal" className={s.years} data-year={year} data-step={scene} data-travel={travel >= 0 || undefined} aria-labelledby="years-title" style={{ "--steps": count } as CSSProperties}>
      <div className={`scene ${s.stage}`} data-stage>
        <h2 id="years-title" className="visually-hidden">40 let v&nbsp;pohybu</h2>
        <Fit text={word} h={named || travel < 0 ? 45 : 30} digits={!named && travel < 0} className={s.word} />

        <svg className={s.map} viewBox="-410 -392 832 742" role="img" aria-label="Mapa Evropy: země, které se postupně zapojily do Erasmu" data-map>
          {countries.map((one) => {
            const inside = takesPart(one, year), goal = goals.some(({ code }) => code === one.code);
            const state = named === one.code ? "hello" : travel >= 0 ? (goal ? "goal" : one.code === "cz" ? "home" : "in")
              : !inside ? undefined : (year > FIRST && !takesPart(one, year - 1)) ? "new" : "in";
            return <Land key={one.code} code={one.code} state={state} />;
          })}
          {destinations.map(({ id, trips }, k) => (
            <g key={id} data-set={k} data-on={travel === k || undefined} className={s.trips} aria-hidden="true">
              {trips.map((trip, i) => (
                <g key={trip.code} style={{ "--i": i } as CSSProperties}>
                  <path d={journey(cityAt[trip.city])} pathLength={1} />
                  <text x={cityAt[trip.city][0] + trip.label[0]} y={cityAt[trip.city][1] + trip.label[1]} textAnchor={trip.label[2]}>{trip.name}</text>
                </g>
              ))}
            </g>
          ))}
        </svg>

        <div className={s.facts}>
          <div data-on={(country && travel < 0) || undefined}>
            {country && <><strong>{country.name}</strong><h3>V programu {membership(country)}</h3><p>Takhle se tam zdraví.</p></>}
          </div>
          <div data-on={(!country && travel < 0) || undefined}>
            <strong data-total>{countIn(year)} {zemi(countIn(year))}</strong>
            <ol>
              {yearSteps.map(({ year: from, title, text, source }, i) => (
                <li key={from} data-moment data-here={step === i || undefined}>
                  <h3><span className="visually-hidden">{from}: </span>{title}</h3>
                  <p>{text} <a href={source.url}>Zdroj: {source.label}</a></p>
                </li>
              ))}
            </ol>
            <Link href="/40-let">Milníky s&nbsp;fotografiemi</Link>
          </div>
          <div data-on={travel >= 0 || undefined}>
            <ul className={s.places}>
              {destinations[Math.max(0, travel)].trips.map(({ code, name }) => <li key={code} data-country={code} data-on={named === code || undefined}>{name}</li>)}
            </ul>
            <div className={s.switch} role="group" aria-label="Období">
              {destinations.map(({ id, label }, k) => (
                <button key={id} type="button" aria-pressed={Math.max(0, travel) === k} onClick={() => show(YEARS + k)}>{label}</button>
              ))}
            </div>
            <p>{destinations[Math.max(0, travel)].text} <a href="https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf">Zdroj: Infografika DZS (PDF)</a></p>
          </div>
        </div>

        <input
          className={s.time} type="range" min={FIRST} max={LAST} step={1} value={year} aria-label="Rok na mapě" data-on={travel < 0 || undefined}
          aria-valuetext={`${year}, ${countIn(year)} ${zemi(countIn(year))}`}
          onChange={(event) => { setNamed(null); hand.current = Number(event.target.value); turn(hand.current); }}
        />
      </div>
      <div id="mapa" data-section="evropa" className={s.stop} style={{ "--k": YEARS } as CSSProperties} />
      {Array.from({ length: count }, (_, k) => <i key={k} className={s.stop} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
