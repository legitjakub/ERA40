"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cityAt, countIn, countries, destinations, membership, nameAt, takesPart, yearSteps, type CountryCode } from "@/content/erasmus-countries";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./EuropeYears.module.css";

/*
 * Spec 029 · Historie and Mapa on one map. The scroll picks a step; the years
 * then run by themselves and every country lights up in the year it joined.
 * After 2027 the same map answers the second question: where people from
 * Czechia go. The year can also be dragged, and any country tapped.
 */
const FIRST = 1987, LAST = 2027, SRC = "/media/europe-countries.svg";
const count = yearSteps.length + destinations.length;
const zemi = (n: number) => (n > 4 ? "zemí" : "země");
const home = cityAt.praha;

/** There and back: two arcs bent to opposite sides, one closed journey. */
function journey([bx, by]: [number, number]) {
  const [ax, ay] = home, dx = bx - ax, dy = by - ay, mx = (ax + bx) / 2, my = (ay + by) / 2, bend = 0.2;
  const there = `M${ax} ${ay}Q${mx + dy * bend} ${my - dx * bend} ${bx} ${by}`;
  return { there, loop: `${there}Q${mx - dy * bend} ${my + dx * bend} ${ax} ${ay}` };
}

export function EuropeYears() {
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);
  const [named, setNamed] = useState<CountryCode | null>(null);
  const [unit, setUnit] = useState(1);
  const clock = useRef({ year: FIRST });

  const travel = step - yearSteps.length; // 0 and 1 are the two sets of journeys
  const travelling = travel >= 0;
  const goal = dragged ?? (travel >= 0 ? LAST : yearSteps[step].year);
  const words = dragged !== null ? yearSteps.findLastIndex(({ year }) => year <= dragged) : step;

  // User units per CSS pixel keep the names one size at every width.
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const scale = element.getScreenCTM()?.a;
      if (scale) setUnit(Math.round(100 / scale) / 100);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useScene(
    () => {
      const host = root.current;
      if (!host) return;
      host.dataset.live = "";
      const update = (progress: number) => {
        setStep((shown) => {
          const next = Math.round(progress * (count - 1));
          if (next !== shown) { setDragged(null); setNamed(null); }
          return next;
        });
      };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress),
      });
      update(trigger.progress);
      return () => { trigger.kill(); delete host.dataset.live; };
    },
    { scope: root },
  );

  // The years run; wheels, countries and their number follow the same clock.
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const digits = [...host.querySelectorAll<HTMLElement>("[data-digit]")];
    const lands = countries.map((country) => ({ country, element: host.querySelector<SVGElement>(`[data-country="${country.code}"]`)! }));
    const total = host.querySelector("[data-total]")!;
    const paint = () => {
      const now = clock.current.year, year = Math.floor(now + 0.001);
      digits.forEach((digit, d) => {
        const size = 10 ** (digits.length - 1 - d), below = now % size;
        const carry = size === 1 ? below % 1 : Math.max(0, below - (size - 1));
        digit.style.transform = `translateY(${(-((Math.floor(now / size) % 10) + carry) * (100 / 11)).toFixed(3)}%)`;
      });
      for (const { country, element } of lands) {
        const inside = takesPart(country, year);
        if (inside === element.hasAttribute("data-in")) continue;
        element.toggleAttribute("data-in", inside);
        // Yellow is "now": a country flashes as it joins, then belongs.
        if (inside && !reduced && !travelling && host.dataset.live !== undefined)
          element.animate([{ fill: "#ffed00" }, { fill: "#ffed00", offset: 0.45 }, { fill: "#ffffff", offset: 0.62 }, { fill: "#004494" }], { duration: 1400, id: "joined" }); // through white: yellow and blue meet in a dirty green
      }
      host.toggleAttribute("data-czech", year >= 1998);
      total.textContent = `${countIn(year)} ${zemi(countIn(year))}`;
    };
    // The journeys have their own colours: the years are already over by then.
    if (reduced || travelling) {
      clock.current.year = goal;
      paint();
      for (const { element } of lands) element.getAnimations().forEach((flash) => flash.id === "joined" && flash.cancel());
      return;
    }
    const span = Math.abs(goal - clock.current.year);
    const tween = gsap.to(clock.current, { year: goal, duration: dragged !== null ? 0.35 : Math.min(2, 0.5 + span * 0.12), ease: "power1.inOut", onUpdate: paint });
    paint();
    return () => { tween.kill(); };
  }, [goal, reduced, dragged, travelling]);

  // People on the way there and back, only while the journeys can be seen.
  useEffect(() => {
    const host = root.current;
    if (!host || reduced || travel < 0) return;
    const loops = [...host.querySelectorAll<SVGPathElement>(`[data-set="${travel}"] [data-loop]`)].map((path) => {
      const length = path.getTotalLength();
      return { points: Array.from({ length: 121 }, (_, i) => path.getPointAtLength((length * i) / 120)), dots: [...path.parentElement!.querySelectorAll<SVGCircleElement>("[data-person]")], pace: 1 / (3.2 + length / 130) };
    });
    let frame = 0, seen = false;
    const start = performance.now();
    const move = (now: number) => {
      const t = Math.max(0, now - start) / 1000;
      for (const { points, dots, pace } of loops) dots.forEach((dot, i) => {
        const at = ((t * pace + i / dots.length) % 1) * 120, k = Math.floor(at), a = points[k], b = points[Math.min(120, k + 1)];
        dot.setAttribute("transform", `translate(${(a.x + (b.x - a.x) * (at - k)).toFixed(1)} ${(a.y + (b.y - a.y) * (at - k)).toFixed(1)})`);
      });
      frame = seen ? requestAnimationFrame(move) : 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame) frame = requestAnimationFrame(move);
    });
    observer.observe(svg.current!);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [travel, reduced]);

  const name = (target: EventTarget) => setNamed(((target as Element).closest<SVGElement>("[data-country]")?.dataset.country as CountryCode | undefined) ?? null);
  const country = named && countries.find(({ code }) => code === named);

  return (
    <section ref={root} id="historie" data-section="historie" data-chapter="03" className={s.years} data-step={step} data-travel={travel >= 0 || undefined} aria-labelledby="years-title" style={{ "--steps": count } as CSSProperties}>
      <div className={s.stage}>
        <svg ref={svg} className={s.map} viewBox="-410 -392 832 742" role="img" aria-label="Mapa Evropy: země, které se postupně zapojily do Erasmu" style={{ "--u": unit } as CSSProperties} onPointerMove={(event) => event.pointerType === "mouse" && name(event.target)} onPointerLeave={(event) => event.pointerType === "mouse" && setNamed(null)} onClick={(event) => name(event.target)}>
          {/* The rest of the continent fades out before the drawing ends. */}
          <defs>
            <linearGradient id="years-fade" x1="0" y1="-500" x2="0" y2="440" gradientUnits="userSpaceOnUse">
              <stop offset="0.02" stopColor="black" /><stop offset="0.2" stopColor="white" /><stop offset="0.84" stopColor="white" /><stop offset="0.99" stopColor="black" />
            </linearGradient>
            <linearGradient id="years-side" x1="400" y1="0" x2="520" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="black" stopOpacity="0" /><stop offset="1" stopColor="black" />
            </linearGradient>
            <mask id="years-edge" maskUnits="userSpaceOnUse" x="-520" y="-500" width="1080" height="940"><rect x="-520" y="-500" width="1080" height="940" fill="url(#years-fade)" /><rect x="400" y="-500" width="160" height="940" fill="url(#years-side)" /></mask>
          </defs>
          <g mask="url(#years-edge)"><use href={`${SRC}#rest`} className={s.rest} /></g>
          {countries.map((country) => (
            <g key={country.code} data-country={country.code} className={s.land} data-in={takesPart(country, FIRST) || undefined}>
              <use href={`${SRC}#${country.code}`} />
              {/* Malta and Liechtenstein are smaller than a pixel here. */}
              {(country.code === "mt" || country.code === "li") && <circle cx={nameAt[country.code][0]} cy={nameAt[country.code][1]} r={3} />}
            </g>
          ))}
          {destinations.map(({ id, trips }, k) => (
            <g key={id} data-set={k} className={s.trips} data-on={travel === k || undefined} aria-hidden="true">
              {trips.map((trip) => <use key={trip.code} href={`${SRC}#${trip.code}`} className={s.goal} />)}
              {trips.map((trip, i) => {
                const { there, loop } = journey(cityAt[trip.city]), [x, y] = cityAt[trip.city];
                return (
                  <g key={trip.code} style={{ "--i": i } as CSSProperties}>
                    <path className={s.trip} d={there} pathLength={1} />
                    <path data-loop className={s.back} d={loop} />
                    {!reduced && Array.from({ length: 7 }, (_, n) => <circle key={n} data-person className={s.person} r={2.6 * unit} transform={`translate(${home[0]} ${home[1]})`} />)}
                    <circle className={s.stop} cx={x} cy={y} r={5 * unit} />
                    <text className={s.place} x={x + trip.label[0] * unit} y={y + trip.label[1] * unit} textAnchor={trip.label[2]}>{trip.name}</text>
                  </g>
                );
              })}
            </g>
          ))}
          <g className={s.home} aria-hidden="true">
            <circle cx={home[0]} cy={home[1]} r={7 * unit} />
          </g>
          {country && travel < 0 && (
            <g className={s.name} aria-hidden="true">
              <text x={nameAt[country.code][0]} y={nameAt[country.code][1]} textAnchor="middle">
                <tspan>{country.name}</tspan>
                <tspan x={nameAt[country.code][0]} dy="1.25em">{membership(country)}</tspan>
              </text>
            </g>
          )}
        </svg>

        <div className={s.head}>
          <h2 id="years-title" className={`chapter-title ${s.title}`} data-on={travel < 0 || undefined}>40 let v&nbsp;pohybu</h2>
          <h2 className={`chapter-title ${s.title}`} data-on={travel >= 0 || undefined}>Kam Češi jezdí</h2>
        </div>

        <div className={s.now} data-on={travel < 0 || undefined}>
          <p className={s.counter} aria-hidden="true">
            {[1, 9, 8, 7].map((digit, d) => (
              <span key={d} className={s.wheel}><span data-digit style={{ transform: `translateY(${(-digit * 100) / 11}%)` }}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n, k) => <span key={k}>{n}</span>)}</span></span>
            ))}
          </p>
          <p className={s.total} data-total aria-hidden="true">{countIn(FIRST)} zemí</p>
        </div>

        <div className={s.words}>
          <ol>
            {yearSteps.map(({ year, title, text, source }, i) => (
              <li key={year} data-moment data-here={(travel < 0 && words === i) || undefined}>
                <h3><span className={s.year}>{year}: </span>{title}</h3>
                <p>{text} <a className={s.source} href={source.url}>Zdroj: {source.label}</a></p>
              </li>
            ))}
          </ol>
          <div className={s.where} data-here={travel >= 0 || undefined}>
            <div className={s.switch} role="group" aria-label="Období">
              {destinations.map(({ id, label }, k) => (
                <button key={id} type="button" aria-pressed={Math.max(0, travel) === k} onClick={() => setStep(yearSteps.length + k)}>{label}</button>
              ))}
            </div>
            {destinations.map(({ id, text }, k) => <p key={id} data-on={travel === k || undefined}>{text} <a className={s.source} href="https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf">Zdroj: Infografika DZS (PDF)</a></p>)}
          </div>
        </div>

        <div className={s.time} data-on={travel < 0 || undefined} style={{ "--at": (goal - FIRST) / (LAST - FIRST) } as CSSProperties}>
          <span className={s.ticks} aria-hidden="true">{Array.from({ length: LAST - FIRST + 1 }, (_, i) => <i key={i} data-stop={yearSteps.some(({ year }) => year === FIRST + i) || undefined} data-past={FIRST + i <= goal || undefined} />)}</span>
          <input type="range" min={FIRST} max={LAST} step={1} value={goal} aria-label="Rok na mapě" aria-valuetext={`${goal}, ${countIn(goal)} ${zemi(countIn(goal))}`} tabIndex={travel < 0 ? 0 : -1} onChange={(event) => { setNamed(null); setDragged(Number(event.target.value)); }} />
        </div>
        <Link className={s.all} href="/40-let" tabIndex={travel < 0 ? 0 : -1} data-on={travel < 0 || undefined}>Milníky s&nbsp;fotografiemi</Link>
      </div>
      <div id="mapa" data-section="evropa" className={s.anchor} style={{ "--k": yearSteps.length } as CSSProperties} />
      {Array.from({ length: count }, (_, k) => <i key={k} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
