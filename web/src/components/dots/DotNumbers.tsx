"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import czechia from "@/content/czechia-outline.json";
import { firstYear, participationPeriod, participationSource, sectorBreakdown, stats } from "@/content/stats";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { figures, fill, painted, type Box, type Spot } from "@/lib/dots";
import { ScrollTrigger } from "@/lib/gsap/setup";
import { useScene } from "@/lib/gsap/useScene";
import s from "./DotNumbers.module.css";

/*
 * Spec 029 · Čísla. One dot is a hundred people, and it is the same crowd all
 * the way: nine dots leave in 1998, become 411 400, sort themselves by who they
 * were, answer a survey, fill Czechia as the people who came here, and end as
 * the Trasa with one place left for you. The scroll picks the scene, the crowd
 * then moves by itself. The canvas only draws while something moves.
 */
const PER = 100;
const stat = (id: string) => stats.find((item) => item.id === id)!;
const outgoing = stat("outgoing-cz"), incoming = stat("incoming-cz"), satisfaction = stat("satisfaction");
const LEFT = Math.round(outgoing.value / PER), CAME = Math.round(incoming.value / PER);
const N = Math.max(LEFT, CAME);
const SCENES = 6, WHO = 2;
const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n);
const groups = sectorBreakdown.map(({ value }) => Math.round(value / PER));
const groupOf = new Uint8Array(N).fill(255);
groups.reduce((from, size, g) => { groupOf.fill(g, from, from + size); return from + size; }, 0);

type Layout = { x: Float32Array; y: Float32Array; r: Float32Array; c: Float32Array };
const blank = (): Layout => ({ x: new Float32Array(N), y: new Float32Array(N), r: new Float32Array(N), c: new Float32Array(N) });
const BLUE = [0, 68, 148], PALE = [140, 180, 222], TONES = 6;
const tones = Array.from({ length: TONES }, (_, i) => `rgb(${BLUE.map((b, k) => Math.round(b + ((PALE[k] - b) * i) / (TONES - 1))).join(" ")})`);

function place(scene: number, areas: Box[], width: number, family: string): Layout {
  const to = blank(), box = areas[0];
  const put = (i: number, spot: Spot, tone = 0) => { to.x[i] = spot.x; to.y[i] = spot.y; to.r[i] = spot.r; to.c[i] = tone; };
  // Whoever is not in this picture waits, invisible, where someone stands.
  const rest = (spots: Spot[], from: number) => { for (let i = from; i < N; i++) put(i, { ...spots[(i * 31) % spots.length], r: 0 }); };
  if (scene === 0) {
    const first = Math.round(firstYear.value / PER), pitch = Math.min(box.w / 3, box.h / 3);
    for (let i = 0; i < N; i++) {
      const k = i % first, cx = box.x + box.w / 2 + ((k % 3) - 1) * pitch, cy = box.y + box.h / 2 + (Math.floor(k / 3) - 1) * pitch;
      put(i, { x: cx, y: cy, r: i < first ? pitch * 0.3 : 0 });
    }
  } else if (scene === 1) {
    const lines = box.w > box.h * 1.7 ? ["411 400"] : ["411", "400"];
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
    for (; i < N; i++) put(i, { x: to.x[i % LEFT], y: to.y[i % LEFT], r: 0 });
  } else if (scene === 3) {
    const pitch = Math.min(box.w, box.h) / 10, left = box.x + (box.w - pitch * 10) / 2, top = box.y + (box.h - pitch * 10) / 2;
    for (let i = 0; i < N; i++) {
      const cell = Math.floor((i * 100) / N), column = Math.floor(cell / 10), row = cell % 10;
      put(i, { x: left + (column + 0.5) * pitch, y: top + (row + 0.5) * pitch, r: pitch * 0.36 }, row * 10 + column >= satisfaction.value ? 1 : 0);
    }
  } else if (scene === 4) {
    const k = Math.min(box.w / czechia.width, box.h / czechia.height), w = czechia.width * k, h = czechia.height * k;
    const shape = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
    fill(shape, CAME, painted(shape, (context) => {
      context.beginPath();
      for (let i = 0; i < czechia.points.length; i += 2) context.lineTo(czechia.points[i] * k, czechia.points[i + 1] * k);
      context.fill();
    })).forEach((spot, i) => put(i, spot));
  } else {
    // The Trasa made of people: a crowd that narrows into one line, then you.
    const { end, line } = trasa(box, width), start = -20, ahead = 9;
    const shape = { x: start, y: box.y, w: end - start, h: box.h };
    const tip = end - 30, thick = Math.min(box.h * 0.27, width * 0.24);
    const half = (x: number) => 2.5 + thick * Math.max(0, 1 - (x - start) / (tip - start)) ** 0.85;
    fill(shape, N - ahead, (x, y) => Math.abs(y - line(x)) < half(x) && x < tip).forEach((spot, i) => put(i, spot));
    for (let k = 0; k < ahead; k++) { const x = end + 40 + k * Math.max(24, (width - end) / 8); put(N - ahead + k, { x, y: line(x), r: 3 }); }
  }
  return to;
}
function trasa(box: Box, width: number) {
  const end = width * 0.74, middle = box.y + box.h * 0.5;
  return { end, line: (x: number) => middle + Math.sin((x / width) * Math.PI * 2.1 + 0.5) * Math.min(box.h * 0.2, width * 0.15) };
}

export function DotNumbers() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [at, setAt] = useState(0);
  const [who, setWho] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const chosen = useRef<number | null>(null);
  const crowd = useRef<{ go: (scene: number) => void; wake: () => void } | null>(null);

  useScene(
    () => {
      const host = root.current;
      if (!host) return;
      // The height must stand before the trigger measures it.
      host.dataset.live = "";
      setLive(true);
      const update = (progress: number) => setAt(Math.round(progress * (SCENES - 1)));
      const trigger = ScrollTrigger.create({
        trigger: host, start: "top top", end: "bottom bottom",
        onUpdate: (self) => update(self.progress), onRefresh: (self) => update(self.progress),
      });
      update(trigger.progress);
      return () => { trigger.kill(); delete host.dataset.live; setLive(false); };
    },
    { scope: root },
  );

  useEffect(() => {
    const host = root.current, element = canvas.current, context = element?.getContext("2d");
    if (!live || !host || !element || !context) return;
    const stage = element.parentElement!;
    const now = blank(), from = blank(), wait = new Float32Array(N), bend = new Float32Array(N);
    for (let i = 0; i < N; i++) { wait[i] = ((i * 7919) % 1000) / 1000; bend[i] = (((i * 104729) % 1000) / 500 - 1) * 0.22; }
    let layouts: Layout[] = [], width = 0, height = 0, scene = -1, began = 0, frame = 0, seen = false, stopped = false;
    const you = { x: 0, y: 0, r: 0, from: 0, to: 0 };
    const pointer = { x: 0, y: 0, push: 0, until: 0 };
    const LONG = 1500;

    const measure = () => {
      const frameBox = stage.getBoundingClientRect(), ratio = Math.min(2, devicePixelRatio || 1);
      width = stage.clientWidth; height = stage.clientHeight;
      element.width = Math.round(width * ratio); element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const family = getComputedStyle(stage).fontFamily;
      layouts = Array.from({ length: SCENES }, (_, k) => place(k, [...host.querySelectorAll<HTMLElement>(`[data-area="${k}"]`)].map((area) => {
        const r = area.getBoundingClientRect();
        return { x: r.left - frameBox.left, y: r.top - frameBox.top, w: r.width, h: r.height };
      }), width, family));
      const last = host.querySelector<HTMLElement>(`[data-area="${SCENES - 1}"]`)!.getBoundingClientRect();
      const { end, line } = trasa({ x: 0, y: last.top - frameBox.top, w: width, h: last.height }, width);
      you.x = end; you.y = line(end);
    };
    const paint = (time: number) => {
      const to = layouts[scene], t = began ? Math.min(1, (time - began) / LONG) : 1;
      let settling = t < 1;
      const pick = scene === WHO ? chosen.current : null;
      for (let i = 0; i < N; i++) {
        const k = Math.min(1, Math.max(0, t * 1.45 - wait[i] * 0.45)), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
        const dx = to.x[i] - from.x[i], dy = to.y[i] - from.y[i], arc = Math.sin(e * Math.PI) * bend[i];
        now.x[i] = from.x[i] + dx * e - dy * arc; now.y[i] = from.y[i] + dy * e + dx * arc;
        now.r[i] = from.r[i] + (to.r[i] - from.r[i]) * e;
        const tone = pick === null ? to.c[i] : groupOf[i] === pick ? 0 : 1, gap = tone - now.c[i];
        if (reduced || Math.abs(gap) < 0.02) now.c[i] = tone; else { now.c[i] += gap * 0.14; settling = true; }
      }
      // A mouse parts the crowd a little; it closes again behind it.
      const pushing = time < pointer.until && !reduced;
      pointer.push += ((pushing ? 1 : 0) - pointer.push) * 0.12;
      const reach = 84, push = pointer.push > 0.02 ? pointer.push * 30 : 0;
      if (push || pushing) settling = true;
      context.clearRect(0, 0, width, height);
      for (let tone = 0; tone < TONES; tone++) {
        context.beginPath();
        for (let i = 0; i < N; i++) {
          const r = now.r[i];
          if (r < 0.15 || Math.round(now.c[i] * (TONES - 1)) !== tone) continue;
          let x = now.x[i], y = now.y[i];
          if (push) {
            const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy);
            if (d < reach && d > 0) { const f = ((1 - d / reach) ** 2 * push) / d; x += dx * f; y += dy * f; }
          }
          context.moveTo(x + r, y);
          context.arc(x, y, r, 0, Math.PI * 2);
        }
        context.fillStyle = tones[tone];
        context.fill();
      }
      const grown = Math.max(0, Math.min(1, (t - 0.55) / 0.35));
      you.r = you.from + (you.to - you.from) * (you.to ? grown : Math.min(1, t * 4));
      if (you.r > 0.2) {
        context.beginPath();
        context.arc(you.x, you.y, you.r, 0, Math.PI * 2);
        context.fillStyle = "#ffed00"; context.strokeStyle = "#004494"; context.lineWidth = Math.max(2, you.r * 0.2);
        context.fill(); context.stroke();
      }
      host.dataset.settled = settling ? "false" : "true";
      return settling;
    };
    const loop = (time: number) => { frame = paint(time) && seen ? requestAnimationFrame(loop) : 0; };
    const wake = () => { if (!frame && seen && scene >= 0 && layouts.length) frame = requestAnimationFrame(loop); };
    const go = (next: number) => {
      if (next === scene || !layouts.length) return;
      const first = scene < 0;
      scene = next;
      you.from = you.r; you.to = next === SCENES - 1 ? Math.max(13, Math.min(width, height) * 0.024) : 0;
      if (first || reduced) { began = 0; for (const key of ["x", "y", "r", "c"] as const) { from[key].set(layouts[next][key]); now[key].set(layouts[next][key]); } you.from = you.to; }
      else { for (const key of ["x", "y", "r"] as const) from[key].set(now[key]); began = performance.now(); }
      if (seen) wake(); else paint(performance.now());
    };
    const move = (event: globalThis.PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      pointer.x = event.clientX - r.left; pointer.y = event.clientY - r.top; pointer.until = performance.now() + 500;
      wake();
    };
    const resize = new ResizeObserver(() => {
      if (stage.clientWidth === width && stage.clientHeight === height) return;
      measure();
      const back = Math.max(0, scene);
      scene = -1;
      go(back);
      paint(performance.now());
    });
    const view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); });
    // The figures are drawn in the site's own face, so wait for it.
    void document.fonts.load("820 100px 'Roboto Flex Variable'").catch(() => {}).then(() => {
      if (stopped) return;
      measure();
      crowd.current = { go, wake };
      go(Number(host.dataset.at ?? 0));
      paint(performance.now());
      resize.observe(stage);
      view.observe(stage);
      stage.addEventListener("pointermove", move);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      resize.disconnect(); view.disconnect();
      stage.removeEventListener("pointermove", move);
      crowd.current = null;
    };
  }, [live, reduced]);

  useEffect(() => { crowd.current?.go(at); }, [at]);
  useEffect(() => { chosen.current = who; crowd.current?.wake(); }, [who]);

  const source = <p className={s.source}>{participationPeriod} Zdroj: <a href={participationSource.url}>{participationSource.label}</a>.</p>;
  const scene = (k: number) => ({ className: `${s.scene} ${s[`scene${k}`] ?? ""}`, "data-scene": k, "data-here": at === k || undefined });
  const group = who === null ? null : sectorBreakdown[who];

  return (
    <section ref={root} id="cisla" data-section="cisla" data-chapter="06" data-at={at} className={s.numbers} style={{ "--scenes": SCENES } as CSSProperties} aria-labelledby="cisla-title">
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <header className={s.head}>
          <h2 id="cisla-title">Erasmus v&nbsp;číslech</h2>
          <p className={s.key}><i aria-hidden="true" />{at === 3 ? "1 tečka = 1 ze 100" : `1 tečka = ${PER} lidí`}</p>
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
            <p><span className="visually-hidden">{format(outgoing.value)} </span>lidí z&nbsp;Česka vyjelo do konce roku 2023.</p>
            {source}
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
          {source}
        </div>
        <div {...scene(3)}>
          <div className={s.area} data-area="3" />
          <div className={s.say}>
            <p className={s.big}>{satisfaction.value} ze 100</p>
            <p>účastníků říká, že jim výjezd přidal ke spokojenosti se životem.</p>
            <p className={s.source}>Šetření DZS a&nbsp;STEM/MARK, 2022. Zdroj: <a href={satisfaction.sources[0].url}>{satisfaction.sources[0].label}</a>.</p>
          </div>
        </div>
        <div {...scene(4)}>
          <div className={s.area} data-area="4" />
          <div className={s.say}>
            <p className={s.big}>{format(incoming.value)}</p>
            <p>Přibližně tolik lidí za tu dobu přijelo k&nbsp;nám.</p>
            <p className={s.source}>{incoming.period} Zdroj: <a href={participationSource.url}>{participationSource.label}</a>.</p>
          </div>
        </div>
        <div {...scene(5)}>
          <h3 className={s.last}>Další tečka je&nbsp;tvoje.</h3>
          <div className={s.area} data-area="5" />
        </div>
      </div>
      {Array.from({ length: SCENES }, (_, k) => <i key={k} className={s.snap} data-snap aria-hidden="true" style={{ "--k": k } as CSSProperties} />)}
    </section>
  );
}
