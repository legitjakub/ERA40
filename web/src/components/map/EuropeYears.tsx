"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cityAt, countIn, countries, destinations, membership, nameAt, takesPart, yearSteps, type CountryCode } from "@/content/erasmus-countries";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { clamp, ease, mix, smooth } from "@/lib/gl/core";
import type { Mesh, Relief } from "@/lib/gl/relief";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { follower } from "@/lib/motion/follow";
import { scrollToPosition } from "@/lib/motion/scroll";
import s from "./EuropeYears.module.css";

/*
 * Spec 029 · Historie and Mapa on one map. Spec 030: the map is a relief the
 * camera flies over. The scroll owns the flight and the year at every pixel; a
 * country rises in the year it joined and its height is the time it has taken
 * part. After 2027 the same map answers the second question: where people from
 * Czechia go. The year can be dragged, the map turned, any country tapped.
 * The flat drawing below stands in without WebGL and for reduced motion.
 */
const FIRST = 1987, LAST = 2027, SRC = "/media/europe-countries.svg";
const YEARS = yearSteps.length, count = YEARS + destinations.length;
const zemi = (n: number) => (n > 4 ? "zemí" : "země");
const home = cityAt.praha;
const names = [...new Map(destinations.flatMap(({ trips }) => trips).map((trip) => [trip.code, trip])).values()];

/** The year between two steps: it waits a moment at each one. */
function yearAt(at: number) {
  const k = clamp(Math.floor(at), 0, YEARS - 1), next = Math.min(YEARS - 1, k + 1);
  return mix(yearSteps[k].year, yearSteps[next].year, smooth(0.08, 0.92, at - k));
}
/** There: one arc on the map, for the flat drawing. */
function journey([bx, by]: [number, number]) {
  const [ax, ay] = home, dx = bx - ax, dy = by - ay;
  return `M${ax} ${ay}Q${(ax + bx) / 2 + dy * 0.2} ${(ay + by) / 2 - dx * 0.2} ${bx} ${by}`;
}

export function EuropeYears() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(0);
  const [dragged, setDragged] = useState<number | null>(null);
  const [named, setNamed] = useState<CountryCode | null>(null);
  const [unit, setUnit] = useState(1);
  const [live, setLive] = useState(false);
  const [way] = useState(() => follower(count));
  const clock = useRef({ year: FIRST });
  const pull = useRef<number | null>(null);

  const travel = step - YEARS; // 0 and 1 are the two sets of journeys
  const goal = dragged ?? (travel >= 0 ? LAST : yearSteps[step].year);
  const words = dragged !== null ? yearSteps.findLastIndex(({ year }) => year <= dragged) : step;
  useEffect(() => { pull.current = dragged; }, [dragged]);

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
      setLive(true);
      const update = (progress: number) => {
        way.update(progress);
        setStep((shown) => {
          if (way.scene !== shown) { setDragged(null); setNamed(null); }
          return way.scene;
        });
      };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress),
      });
      update(trigger.progress);
      return () => { trigger.kill(); delete host.dataset.live; setLive(false); };
    },
    { scope: root },
  );

  // One clock turns the wheels, counts the countries and flies the camera.
  useEffect(() => {
    const host = root.current, frameBox = stage.current;
    if (!host || !frameBox) return;
    const digits = [...host.querySelectorAll<HTMLElement>("[data-digit]")];
    const lands = countries.map((country) => ({ country, element: host.querySelector<SVGElement>(`[data-country="${country.code}"]`)! }));
    const total = host.querySelector("[data-total]")!;
    let shown = 0;
    const paint = () => {
      const now = clock.current.year, year = Math.floor(now + 0.001);
      digits.forEach((digit, d) => {
        const size = 10 ** (digits.length - 1 - d), below = now % size;
        const carry = size === 1 ? below % 1 : Math.max(0, below - (size - 1));
        digit.style.transform = `translateY(${(-((Math.floor(now / size) % 10) + carry) * (100 / 11)).toFixed(3)}%)`;
      });
      if (year === shown) return;
      shown = year;
      for (const { country, element } of lands) element.toggleAttribute("data-in", takesPart(country, year));
      host.toggleAttribute("data-czech", year >= 1998);
      total.textContent = `${countIn(year)} ${zemi(countIn(year))}`;
    };
    if (reduced || !live) { clock.current.year = goal; paint(); return; }

    let map: Relief | null = null, canvas: HTMLCanvasElement | null = null, frame = 0, last = 0, seen = false, stopped = false, loading = false;
    const slotOf = host.querySelector<HTMLElement>("[data-slot]")!;
    const labels = [...host.querySelectorAll<HTMLElement>("[data-place]")];
    const slot = { x: 0, y: 0, w: 1, h: 1 }, hand = { lean: 0, tip: 0, toLean: 0, toTip: 0, yaw: 0, from: 0, held: -1, moved: 0 };
    const measure = () => {
      const a = frameBox.getBoundingClientRect(), b = slotOf.getBoundingClientRect();
      slot.x = b.left - a.left; slot.y = b.top - a.top; slot.w = b.width; slot.h = b.height;
      frameBox.style.setProperty("--slot-top", `${slot.y.toFixed(0)}px`);
      frameBox.style.setProperty("--slot-end", `${(slot.y + slot.h).toFixed(0)}px`);
    };
    const tick = (now: number) => {
      const past = Math.min(0.3, last ? (now - last) / 1000 : 0.016), dt = Math.min(0.06, past);
      last = now;
      const at = way.tick(past, now), years = pull.current ?? yearAt(at);
      const gap = years - clock.current.year;
      clock.current.year = Math.abs(gap) < 0.004 ? years : clock.current.year + gap * ease(pull.current === null ? 11 : 9, past);
      paint();
      const travelling = way.scene >= YEARS ? way.scene - YEARS : -1;
      hand.lean += (hand.toLean - hand.lean) * ease(3, dt); hand.tip += (hand.toTip - hand.tip) * ease(3, dt);
      if (hand.held < 0) hand.yaw *= 1 - ease(0.7, dt);
      if (map) {
        map.draw({ at, year: clock.current.year, travel: travelling, lean: hand.lean, tip: hand.tip, yaw: hand.yaw }, slot, dt);
        for (const label of labels) {
          const { place, city } = label.dataset as { place: CountryCode; city?: string };
          const spot = city ? map.city(city as keyof typeof cityAt, place) : map.name(place);
          // A name stands beside its city, but never leaves the screen.
          const wide = label.offsetWidth, x = clamp(spot[0] + Number(label.dataset.x) - Number(label.dataset.back) * wide, 10, frameBox.clientWidth - wide - 10);
          label.style.transform = `translate(${x.toFixed(1)}px, ${(spot[1] + Number(label.dataset.y)).toFixed(1)}px) translateY(-100%)`;
        }
        if (host.dataset.relief === undefined) host.dataset.relief = "";
      }
      frame = seen ? requestAnimationFrame(tick) : 0;
    };
    const flat = () => { delete host.dataset.relief; map = null; canvas?.remove(); canvas = null; };
    const load = async () => {
      loading = true;
      try {
        const [{ relief }, mesh] = await Promise.all([import("@/lib/gl/relief"), fetch("/media/europe-mesh.json").then((answer) => answer.json() as Promise<Mesh>)]);
        if (stopped) return;
        canvas = document.createElement("canvas");
        canvas.className = s.relief;
        canvas.setAttribute("aria-hidden", "true");
        frameBox.prepend(canvas);
        map = relief(canvas, mesh);
        if (!map) return flat();
        measure();
        canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); map?.lose(); flat(); });
        canvas.addEventListener("pointerdown", (event) => { hand.held = event.pointerId; hand.from = event.clientX - hand.yaw * 5; hand.moved = event.clientX; });
        canvas.addEventListener("pointerup", (event) => { hand.held = -1; if (Math.abs(event.clientX - hand.moved) < 8) setNamed(map?.under(event.clientX - frameBox.getBoundingClientRect().left, event.clientY - frameBox.getBoundingClientRect().top) ?? null); });
        canvas.addEventListener("pointercancel", () => { hand.held = -1; });
        canvas.addEventListener("pointerleave", (event) => { hand.held = -1; if (event.pointerType === "mouse") setNamed(null); });
        canvas.addEventListener("pointermove", (event) => {
          if (hand.held === event.pointerId) { hand.yaw = clamp((event.clientX - hand.from) / 5, -38, 38); return; }
          if (event.pointerType === "mouse") { const box = frameBox.getBoundingClientRect(); setNamed(map?.under(event.clientX - box.left, event.clientY - box.top) ?? null); }
        });
      } catch { flat(); }
    };
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !seen) return;
      hand.toLean = event.clientX / innerWidth - 0.5; hand.toTip = 0.5 - event.clientY / innerHeight;
    };
    addEventListener("pointermove", lean, { passive: true });
    const near = new IntersectionObserver(([entry]) => { if (entry.isIntersecting && !loading) void load(); }, { rootMargin: "150% 0px" });
    const view = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      last = 0;
      if (seen && !frame) frame = requestAnimationFrame(tick);
    }, { rootMargin: "-1px 0px" }); // an edge that only touches is out of sight
    const size = new ResizeObserver(measure);
    near.observe(host); view.observe(frameBox); size.observe(frameBox); size.observe(slotOf);
    if (process.env.NEXT_PUBLIC_ERA_QA) Object.assign(window, { __eraMap: (code: CountryCode) => map?.name(code) ?? null });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      near.disconnect(); view.disconnect(); size.disconnect();
      removeEventListener("pointermove", lean);
      map?.stop();
      flat();
    };
    // While the scene runs, the year comes from the scroll, not from React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, reduced, way, reduced || !live ? goal : null]);

  // The buttons move the scroll, so the scroll stays the only owner.
  const show = (scene: number) => {
    const host = root.current;
    if (!host || !live) return;
    scrollToPosition(host.getBoundingClientRect().top + scrollY + ((host.offsetHeight - innerHeight) * scene) / (count - 1) + 1, reduced);
  };
  const name = (target: EventTarget) => setNamed(((target as Element).closest<SVGElement>("[data-country]")?.dataset.country as CountryCode | undefined) ?? null);
  const country = named && countries.find(({ code }) => code === named);

  return (
    <section ref={root} id="historie" data-section="historie" data-chapter="03" className={s.years} data-step={step} data-travel={travel >= 0 || undefined} aria-labelledby="years-title" style={{ "--steps": count } as CSSProperties}>
      <div ref={stage} className={s.stage}>
        <div className={s.slot} data-slot aria-hidden="true" />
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
                const [x, y] = cityAt[trip.city];
                return (
                  <g key={trip.code} style={{ "--i": i } as CSSProperties}>
                    <path className={s.trip} d={journey(cityAt[trip.city])} />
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
        {/* Names over the relief: each frame moves them to their city. */}
        <div className={s.labels} aria-hidden="true">
          {names.map((trip) => (
            <span key={trip.code} data-place={trip.code} data-city={trip.city} data-x={trip.label[0]} data-y={trip.label[1]} data-back={trip.label[2] === "end" ? 1 : trip.label[2] === "middle" ? 0.5 : 0} data-on={(travel >= 0 && destinations[travel].trips.some(({ code }) => code === trip.code)) || undefined}>
              {trip.name}
            </span>
          ))}
          {countries.map(({ code, name: called, ...rest }) => (
            <span key={code} data-place={code} data-named data-x={0} data-y={-12} data-back={0.5} data-on={(travel < 0 && named === code) || undefined}>{called}<i>{membership({ code, name: called, ...rest })}</i></span>
          ))}
        </div>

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
          <p className={s.legend}>Čím výš, tím déle v&nbsp;programu.</p>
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
                <button key={id} type="button" aria-pressed={Math.max(0, travel) === k} onClick={() => show(YEARS + k)}>{label}</button>
              ))}
            </div>
            {destinations.map(({ id, text }, k) => <p key={id} data-on={travel === k || undefined}>{text} <a className={s.source} href="https://www.dzs.cz/sites/default/files/2024-03/Infografika_20let_finalA4.pdf">Zdroj: Infografika DZS (PDF)</a></p>)}
          </div>
        </div>

        <div className={s.time} data-on={travel < 0 || undefined}>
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
