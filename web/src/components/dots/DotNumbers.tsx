"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import czechia from "@/content/czechia-outline.json";
import { firstYear, sectorBreakdown, sectorPeriod, sectorSource, stats, totalsPeriod, totalsSource, yearByYear } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { figures, fill, painted, type Box, type Spot } from "@/lib/dots";
import type { Crowd, Trail } from "@/lib/gl/crowd";
import { smooth } from "@/lib/gl/core";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import { follower } from "@/lib/motion/follow";
import s from "./DotNumbers.module.css";

/*
 * Spec 029 · Čísla. One dot is a hundred people, and it is the same crowd all
 * the way: nine dots leave in 1998, become 452 900, sort themselves by who they
 * were, line up year by year (spec 031), answer a survey, fill Czechia as the people who came here, and end as
 * the Trasa with one place left for you. Spec 030: the scroll carries the crowd
 * from scene to scene, in depth, and between two scrolls it goes on living
 * (lib/gl/crowd). Without WebGL and for reduced motion each scene is a still.
 */
const PER = 100;
const stat = (id: string) => stats.find((item) => item.id === id)!;
const outgoing = stat("outgoing-cz"), incoming = stat("incoming-cz"), satisfaction = stat("satisfaction");
const LEFT = Math.round(outgoing.value / PER), CAME = Math.round(incoming.value / PER);
const N = Math.max(LEFT, CAME);
const SCENES = 7, WHO = 2, YEARS = 3, AHEAD = 9;
/** Which way of moving each scene has (lib/gl/crowd). */
const HOW = [0, 1, 2, 6, 3, 4, 5];
const columnAt = (box: Box, x: number) => Math.floor(((x - box.x) / box.w) * yearByYear.length);
const around = (boxes: Box[]): Box => { const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y)); return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y }; };
const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n);
const groups = sectorBreakdown.map(({ value }) => Math.round(value / PER));
const groupOf = new Uint8Array(N).fill(9);
groups.reduce((from, size, g) => { groupOf.fill(g, from, from + size); return from + size; }, 0);
const BLUE = [0, 68, 148], PALE = [140, 180, 222];

/** Per person x, y, radius and tone (0 blue, 1 pale). In the last scene the place in the stream and across it. */
function place(scene: number, areas: Box[], width: number, family: string): Float32Array {
  const to = new Float32Array(N * 4), box = areas[0];
  const put = (i: number, spot: Spot, tone = 0) => to.set([spot.x, spot.y, spot.r, tone], i * 4);
  // Whoever is not in this picture waits, invisible, where someone stands.
  const rest = (spots: Spot[], from: number) => { for (let i = from; i < N; i++) put(i, { ...spots[(i * 31) % spots.length], r: 0 }); };
  if (scene === 0) {
    const first = Math.round(firstYear.value / PER), pitch = Math.min(box.w / 3, box.h / 3);
    for (let i = 0; i < N; i++) {
      const k = i % first, cx = box.x + box.w / 2 + ((k % 3) - 1) * pitch, cy = box.y + box.h / 2 + (Math.floor(k / 3) - 1) * pitch;
      put(i, { x: cx, y: cy, r: i < first ? pitch * 0.3 : 0 });
    }
  } else if (scene === 1) {
    const lines = box.w > box.h * 1.7 ? ["452 900"] : ["452", "900"];
    const spots = fill(box, LEFT, figures(box, lines, family));
    spots.forEach((spot, i) => put(i, spot));
    rest(spots, LEFT);
  } else if (scene === WHO) {
    // One pitch for all five groups, so their sizes can be compared.
    let pitch = Math.min(...areas.map((area, g) => Math.sqrt((area.w * area.h) / groups[g])));
    const fits = (p: number) => areas.every((area, g) => Math.floor(area.w / p) * Math.floor(area.h / p) >= groups[g]);
    while (pitch > 1 && !fits(pitch)) pitch *= 0.985;
    let i = 0;
    areas.forEach((area, g) => {
      const columns = Math.floor(area.w / pitch);
      for (let k = 0; k < groups[g]; k++, i++) put(i, { x: area.x + ((k % columns) + 0.5) * pitch, y: area.y + (Math.floor(k / columns) + 0.5) * pitch, r: pitch * 0.38 });
    });
    for (; i < N; i++) put(i, { x: to[(i % LEFT) * 4], y: to[(i % LEFT) * 4 + 1], r: 0 });
  } else if (scene === YEARS) {
    // One pitch above and below the line, so the two sides can be compared.
    const [up, down] = areas, wide = up.w / yearByYear.length, most = (key: "out" | "in") => Math.max(...yearByYear.map((one) => Math.round(one[key] / PER)));
    let pitch = 0, across = 1;
    for (let c = 2; c < 26; c++) {
      const p = Math.min((wide * 0.82) / c, up.h / Math.ceil(most("out") / c), down.h / Math.ceil(most("in") / c));
      if (p > pitch) { pitch = p; across = c; }
    }
    let i = 0;
    yearByYear.forEach((one, y) => {
      const left = up.x + wide * (y + 0.5) - (across * pitch) / 2;
      for (const key of ["out", "in"] as const) for (let k = 0; k < Math.round(one[key] / PER); k++, i++) {
        const row = (Math.floor(k / across) + 0.5) * pitch;
        put(i, { x: left + ((k % across) + 0.5) * pitch, y: key === "out" ? up.y + up.h - row : down.y + row, r: pitch * 0.38 }, key === "out" ? 0 : 1);
      }
    });
    for (const shown = i; i < N; i++) put(i, { x: to[(i % shown) * 4], y: to[(i % shown) * 4 + 1], r: 0 });
  } else if (scene === 4) {
    const pitch = Math.min(box.w, box.h) / 10, left = box.x + (box.w - pitch * 10) / 2, top = box.y + (box.h - pitch * 10) / 2;
    for (let i = 0; i < N; i++) {
      const cell = Math.floor((i * 100) / N), column = Math.floor(cell / 10), row = cell % 10;
      put(i, { x: left + (column + 0.5) * pitch, y: top + (row + 0.5) * pitch, r: pitch * 0.36 }, row * 10 + column >= satisfaction.value ? 1 : 0);
    }
  } else if (scene === 5) {
    const k = Math.min(box.w / czechia.width, box.h / czechia.height), w = czechia.width * k, h = czechia.height * k;
    const shape = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
    fill(shape, CAME, painted(shape, (context) => {
      context.beginPath();
      for (let i = 0; i < czechia.points.length; i += 2) context.lineTo(czechia.points[i] * k, czechia.points[i + 1] * k);
      context.fill();
    })).forEach((spot, i) => put(i, spot));
  } else {
    // The Trasa made of people: a crowd that narrows into one line, then you.
    const { end, thick } = trasa(box, width), r = Math.sqrt((2 * end * (3 + thick / 1.85)) / N) * 0.42;
    for (let i = 0; i < N - AHEAD; i++) put(i, { x: (i * 0.7548776662) % 1, y: ((i * 0.569840291) % 1) * 2 - 1, r });
    for (let k = 0; k < AHEAD; k++) put(N - AHEAD + k, { x: end + 40 + k * Math.max(24, (width - end) / 8), y: 0, r: 3 }, 2);
  }
  return to;
}
const trasa = (box: Box, width: number): Trail => ({ end: width * 0.74, middle: box.y + box.h * 0.5, bend: Math.min(box.h * 0.2, width * 0.15), thick: Math.min(box.h * 0.27, width * 0.24) });
const lineAt = (trail: Trail, x: number, width: number) => trail.middle + Math.sin((x / width) * Math.PI * 2.1 + 0.5) * trail.bend;

/** One scene as a still picture, for reduced motion and browsers without WebGL2. */
function still(canvas: HTMLCanvasElement, layout: Float32Array, scene: number, trail: Trail, pick: number | null, box: Box) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ratio = Math.min(2, devicePixelRatio || 1), width = canvas.clientWidth;
  canvas.width = Math.round(width * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
  context.scale(ratio, ratio);
  for (const tone of [1, 0]) {
    context.beginPath();
    for (let i = 0; i < N; i++) {
      let [x, y] = [layout[i * 4], layout[i * 4 + 1]];
      const r = layout[i * 4 + 2], own = scene === WHO && pick !== null ? Number(groupOf[i] !== pick) : layout[i * 4 + 3] === 1 ? 1 : 0;
      if (r < 0.15 || own !== tone || (scene === YEARS && pick !== null && columnAt(box, x) !== pick)) continue;
      if (scene === SCENES - 1) {
        if (i >= N - AHEAD) y = lineAt(trail, x, width);
        else { const way = 1 - (1 - x) ** (1 / 1.85), across = y * (3 + trail.thick * (1 - way) ** 0.85); x = -30 + way * (trail.end - 4); y = lineAt(trail, x, width) + across; }
      }
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    }
    context.fillStyle = `rgb(${(tone ? PALE : BLUE).join(" ")})`;
    context.fill();
  }
  if (scene !== SCENES - 1) return;
  const r = Math.max(13, Math.min(width, canvas.clientHeight) * 0.024);
  context.beginPath();
  context.arc(trail.end, lineAt(trail, trail.end, width), r, 0, Math.PI * 2);
  context.fillStyle = "#ffed00"; context.strokeStyle = "#004494"; context.lineWidth = r * 0.2;
  context.fill(); context.stroke();
}

export function DotNumbers() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const [who, setWho] = useState<number | null>(null);
  const [when, setWhen] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [way] = useState(() => follower(SCENES));
  const now = useRef<{ pick: number | null; at: number }>({ pick: null, at: 0 });
  const repaint = useRef<(() => void) | null>(null);

  useScene(
    () => {
      const host = root.current;
      if (!host) return;
      // The height must stand before the trigger measures it.
      host.dataset.live = "";
      setLive(true);
      const update = (progress: number) => { way.update(progress); setAt(way.scene); };
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress),
      });
      update(trigger.progress);
      return () => { trigger.kill(); delete host.dataset.live; setLive(false); };
    },
    { scope: root },
  );
  useEffect(() => { now.current = { pick: at === WHO ? who : at === YEARS ? when : null, at }; repaint.current?.(); }, [who, when, at]);

  useEffect(() => {
    const host = root.current, stage = host?.firstElementChild as HTMLElement | null;
    if (!live || !host || !stage) return;
    let canvas: HTMLCanvasElement, people: Crowd | null = null, layouts: Float32Array[] = [], trail: Trail = { end: 0, middle: 0, bend: 0, thick: 0 };
    let years: Box = { x: 0, y: 0, w: 1, h: 1 }, width = 0, height = 0, frame = 0, last = 0, seen = false, stopped = false;
    const fresh = () => {
      canvas?.remove();
      canvas = document.createElement("canvas");
      canvas.className = s.canvas;
      canvas.setAttribute("aria-hidden", "true");
      stage.prepend(canvas);
    };
    const measure = () => {
      const frameBox = stage.getBoundingClientRect(), family = getComputedStyle(stage).fontFamily;
      width = stage.clientWidth; height = stage.clientHeight;
      const areas = Array.from({ length: SCENES }, (_, k) => [...host.querySelectorAll<HTMLElement>(`[data-area="${k}"]`)].map((area) => {
        const r = area.getBoundingClientRect();
        return { x: r.left - frameBox.left, y: r.top - frameBox.top, w: r.width, h: r.height };
      }));
      trail = trasa(areas[SCENES - 1][0], width);
      layouts = areas.map((boxes, k) => place(k, boxes, width, family));
      years = around(areas[YEARS]);
      people?.place(layouts, areas.map(around), trail, HOW);
    };
    const paint = () => { if (!people && layouts.length) still(canvas, layouts[now.current.at], now.current.at, trail, now.current.pick, years); };
    const loop = (time: number) => {
      const past = Math.min(0.3, last ? (time - last) / 1000 : 0.016), dt = Math.min(0.06, past);
      last = time;
      const here = way.tick(past, time), size = Math.max(13, Math.min(width, height) * 0.024);
      people?.draw({ at: here, pick: now.current.pick, you: { x: trail.end, y: lineAt(trail, trail.end, width), r: size * smooth(SCENES - 1.45, SCENES - 1.05, here) } }, dt);
      // Words wait until the crowd has nearly landed; nobody flies through a sentence.
      host.toggleAttribute("data-flying", Boolean(people) && Math.abs(here - Math.round(here)) > 0.2);
      frame = seen && people ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => { if (!frame && seen && people) { last = 0; frame = requestAnimationFrame(loop); } };
    const start = async () => {
      // The figures are drawn in the site's own face, so wait for it.
      const [made] = await Promise.all([reduced ? null : import("@/lib/gl/crowd"), document.fonts.load("820 100px 'Roboto Flex Variable'").catch(() => {})]);
      if (stopped) return;
      fresh();
      if (made) {
        const seeds = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) seeds.set([((i * 7919) % 1000) / 1000, ((i * 104729) % 1000) / 1000, ((i * 6101) % 997) / 997, groupOf[i]], i * 4);
        try { people = made.crowd(canvas, seeds, { ink: [0, 0.267, 0.58], pale: [0.55, 0.706, 0.87] }); } catch { people = null; }
        if (!people) fresh(); // a canvas asked for WebGL cannot draw in 2D any more
        canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); people?.lose(); people = null; fresh(); paint(); });
      }
      measure();
      repaint.current = paint;
      paint();
      resize.observe(stage);
      view.observe(stage);
    };
    const resize = new ResizeObserver(() => { if (stage.clientWidth !== width || stage.clientHeight !== height) { measure(); paint(); } });
    const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }, { rootMargin: "-1px 0px" }); // an edge that only touches is out of sight
    const move = (event: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      people?.hand(event.clientX - r.left, event.clientY - r.top, 1);
      if (event.pointerType === "mouse") people?.lean(event.clientX / innerWidth - 0.5, event.clientY / innerHeight - 0.5);
    };
    const leave = () => people?.hand(-999, -999, 0);
    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerdown", move, { passive: true });
    for (const name of ["pointerleave", "pointercancel"] as const) stage.addEventListener(name, leave);
    void start();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect(); view.disconnect();
      stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerdown", move);
      for (const name of ["pointerleave", "pointercancel"] as const) stage.removeEventListener(name, leave);
      people?.stop();
      canvas?.remove();
      delete host.dataset.flying;
      repaint.current = null;
    };
  }, [live, reduced, way]);

  const source = (period: string, from: { url: string; label: string }) => <p className={s.source}>{period} Zdroj: <a href={from.url}>{from.label}</a>.</p>;
  const year = when === null ? null : yearByYear[when];
  const scene = (k: number) => ({ className: `${s.scene} ${s[`scene${k}`] ?? ""}`, "data-scene": k, "data-here": at === k || undefined });
  const group = who === null ? null : sectorBreakdown[who];

  return (
    <section ref={root} id="cisla" data-section="cisla" data-chapter="06" data-at={at} className={s.numbers} style={{ "--scenes": SCENES } as CSSProperties} aria-labelledby="cisla-title">
      <div className={s.stage}>
        <header className={s.head}>
          <h2 id="cisla-title">Erasmus v&nbsp;číslech</h2>
          <p className={s.key}><i aria-hidden="true" />{at === 4 ? "1 tečka = 1 ze 100" : `1 tečka = ${PER} lidí`}</p>
        </header>

        <div {...scene(0)}>
          <div className={s.area} data-area="0" />
          <div className={s.say}>
            <p className={s.big}>{firstYear.value}</p>
            <p>prvních českých studentů vyjelo v&nbsp;akademickém roce 1998/1999.</p>
            <p className={s.source}>Zdroj: <a href={firstYear.source.url}>{firstYear.source.label}</a>.</p>
          </div>
        </div>
        <div {...scene(1)}>
          <div className={s.area} data-area="1" />
          <div className={s.say}>
            <p><span className="visually-hidden">{format(outgoing.value)} </span>lidí z&nbsp;Česka už s&nbsp;Erasmem vyjelo.</p>
            {source(totalsPeriod, totalsSource)}
          </div>
        </div>
        <div {...scene(WHO)}>
          <h3 className={s.ask}>Kdo všechno jel?</h3>
          <ul className={s.who}>
            {sectorBreakdown.map((sector, g) => (
              <li key={sector.id} style={{ "--v": sector.value } as CSSProperties}>
                <button type="button" aria-pressed={who === g} onClick={() => setWho(who === g ? null : g)}>
                  <span>{sector.label}</span> <b>{format(sector.value)}</b>
                </button>
                <div className={s.area} data-area={WHO} />
              </li>
            ))}
          </ul>
          <p className={s.detail} aria-live="polite">{group ? group.detail : "Klepni na skupinu a\u00a0uvidíš, kdo do ní patří."}</p>
          {source(sectorPeriod, sectorSource)}
        </div>
        <div {...scene(YEARS)}>
          <h3 className={s.ask}>Pandemie je zastavila. Ne&nbsp;nadlouho.</h3>
          <div className={s.chart}>
            <div className={s.area} data-area={YEARS} />
            <ol className={s.years}>
              {yearByYear.map((one, y) => (
                <li key={one.year}>
                  <button type="button" aria-pressed={when === y} aria-label={`${one.year}: vyjelo ${format(one.out)}, přijelo ${format(one.in)}`} onClick={() => setWhen(when === y ? null : y)}><span>20</span>{String(one.year).slice(2)}</button>
                </li>
              ))}
            </ol>
            <div className={s.area} data-area={YEARS} />
          </div>
          <p className={s.detail} aria-live="polite">
            {year ? <><b>{year.year}:</b> vyjelo {format(year.out)}, přijelo {format(year.in)} lidí z&nbsp;vysokých škol.</> : <>Nahoře ti, kdo z&nbsp;vysokých škol vyjeli, dole ti, kdo přijeli k&nbsp;nám. Klepni na rok.</>}
          </p>
          {source("Studenti i\u00a0zaměstnanci, 2014–\u20602024.", totalsSource)}
        </div>
        <div {...scene(4)}>
          <div className={s.area} data-area="4" />
          <div className={s.say}>
            <p className={s.big}>{satisfaction.value} ze 100</p>
            <p>účastníků říká, že jim výjezd přidal ke spokojenosti se životem.</p>
            <p className={s.source}>Šetření DZS a&nbsp;STEM/MARK, 2022. Zdroj: <a href={satisfaction.sources[0].url}>{satisfaction.sources[0].label}</a>.</p>
          </div>
        </div>
        <div {...scene(5)}>
          <div className={s.area} data-area="5" />
          <div className={s.say}>
            <p className={s.big}>{format(incoming.value)}</p>
            <p>lidí si za tu dobu vybralo Česko.</p>
            {source(totalsPeriod, totalsSource)}
          </div>
        </div>
        <div {...scene(6)}>
          <h3 className={s.last}>Další tečka je&nbsp;tvoje.</h3>
          <div className={s.area} data-area="6" />
        </div>
      </div>
      {Array.from({ length: SCENES }, (_, k) => <i key={k} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
