"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Fit } from "@/components/type/Fit";
import { Title } from "@/components/type/Title";
import { onWall, plain } from "@/content/stories";
import { photoFile } from "@/content/story-films";
import { useByParts } from "@/hooks/useByParts";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { counted } from "@/lib/czech";
import { evenLines } from "@/lib/lines";
import { opening } from "@/lib/motion/calm";
import { clamp, mix } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import { sideways } from "@/lib/motion/sideways";
import { RISE } from "@/components/hero/plane";
import { CaseFront, CaseLid } from "./Case";
import { things } from "./things";
import s from "./Suitcase.module.css";

const packed = onWall.flatMap(({ thing, ...story }) => (thing ? [{ ...story, thing, ground: story.turns[0].ground }] : []));
/** The one the scroll lets answer. */
const FIRST = Math.max(0, packed.findIndex(({ thing }) => thing.first));
const count = counted(packed.length, "věci", "věcí");
/** The drawing without the air above the lid, and the walls and the floor things meet in it. */
const BOX = { view: "0 236 600 564", left: 50 / 600, right: 550 / 600, floor: 408 / 564 };
const G = 2600;

/*
 * Spec 045 (038) · Co se vrací spolu s lidmi? Behind the film stands an open
 * suitcase. As the film opens, the things leap out of it and fall back. A
 * hand can catch one and throw it: whatever lands outside hops home. A tap,
 * and the thing jumps to you and opens its place over the whole screen with
 * one sentence: what of it reached other people. On a wide screen the scroll
 * lets the first one answer. The physics are our own.
 */
type Body = {
  el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; size: number; was: number; on: boolean;
  /** Within the walls of the case; on its way back into it; away with its story. */
  inside: boolean; home: boolean; away: boolean;
  /** How much larger than in the case it is for now. */
  k: number;
};

export function Suitcase() {
  const root = useRef<HTMLDivElement>(null), close = useRef<() => void>(undefined);
  const reduced = usePrefersReducedMotion();
  const parts = useByParts();
  /** The film before it is out of the way: the header takes the colour of the scene. */
  const [opened, setOpened] = useState(false);
  /** The thing that answers and the one that answered before it. */
  const [look, setLook] = useState<{ on: number; was: number }>({ on: -1, was: -1 });

  useEffect(() => {
    const behind = root.current!, host = behind.querySelector<HTMLElement>("[data-suitcase]")!, box = host.querySelector<HTMLElement>("[data-case]")!;
    const bodies: Body[] = [...host.querySelectorAll<HTMLElement>("[data-thing]")].map((el, i) => (
      { el, x: 0, y: 0, vx: 0, vy: 0, a: ((i % 3) - 1) * 0.3, va: 0, r: 60, size: things[packed[i].thing.is].r, was: 0, on: false, inside: true, home: false, away: false, k: 1 }
    ));
    let W = 0, H = 0, left = 0, right = 0, rim = 0, floor = 0; // the scene and the case in it
    let live = false, mine = false, shown = -1, asleep = true, waited = 0, age = 0, seen = false, calm = 0, hops = 0;
    let before: number[] = []; // where the things were half a second ago
    let held: { b: Body; dx: number; dy: number; x: number; y: number; far: number; px: number; py: number } | null = null;

    const wake = () => { asleep = false; waited = age = 0; before = []; };
    /** Over the rim and back into the case, along the path of a thrown thing. */
    const home = (b: Body) => {
      const to = (left + right) / 2 + (Math.random() - 0.5) * (right - left) * 0.4, top = Math.min(b.y, rim) - H * 0.12;
      const up = Math.sqrt(2 * G * Math.max(1, b.y - top)), time = up / G + Math.sqrt((2 * (rim + b.r - top)) / G);
      b.vx = (to - b.x) / time; b.vy = -up; b.va = b.vx > 0 ? 7 : -7;
      b.home = true; b.inside = false;
      b.el.dataset.out = "";
      wake();
    };
    /** The thing jumps to you and its place opens from where it lay; closed, it hops home. */
    const answer = (i: number, hand = false) => {
      if (i === shown) return;
      const b = bodies[i < 0 ? shown : i], was = shown;
      const at = (x: number, y: number) => { host.style.setProperty("--x", `${x.toFixed(0)}px`); host.style.setProperty("--y", `${y.toFixed(0)}px`); };
      const big = host.querySelector<HTMLElement>(`[data-view="${packed[bodies.indexOf(b)].id}"] [data-big]`)!, frame = host.getBoundingClientRect();
      const middle = () => { const r = big.getBoundingClientRect(); return { x: r.left - frame.left + r.width / 2, y: r.top - frame.top + r.height / 2 }; };
      if (i < 0) {
        const from = middle();
        gsap.killTweensOf(big);
        big.style.visibility = "hidden";
        b.away = false;
        b.el.style.visibility = "";
        if (!reduced) {
          b.k = big.offsetWidth / (b.r * 2.1); b.x = from.x; b.y = from.y; b.a = Number(gsap.getProperty(big, "rotation")) * (Math.PI / 180);
          home(b);
        }
        at((left + right) / 2, (rim + floor) / 2);
      } else {
        // From one story straight to another: the thing of the first one is back in the case behind it.
        if (was >= 0) Object.assign(bodies[was], { away: false, inside: true, home: false, x: (left + right) / 2, y: rim, vx: 0, vy: 0, k: 1 }).el.style.visibility = "";
        at(b.x, b.y);
        b.away = true;
        b.inside = true; b.home = false;
        // Nothing lies over an open story, not even a thing still on its way home.
        for (const one of bodies) delete one.el.dataset.out;
      }
      shown = i;
      calm = 0;
      flushSync(() => setLook({ on: i, was }));
      if (i >= 0) {
        b.el.style.visibility = "hidden";
        big.style.visibility = "";
        if (!reduced) {
          gsap.set(big, { clearProps: "transform" });
          const to = middle(), scale = (b.r * 2.1) / big.offsetWidth;
          gsap.fromTo(big, { x: b.x - to.x }, { x: 0, duration: 0.7, ease: "power1.inOut" });
          gsap.fromTo(big, { y: b.y - to.y }, { y: 0, duration: 0.7, ease: "back.out(1.9)" });
          gsap.fromTo(big, { scale, rotation: b.a * (180 / Math.PI) }, { scale: 1, rotation: 360 * Math.round((b.a * (180 / Math.PI)) / 360) - 8, duration: 0.8, ease: "back.out(1.4)" });
          wake();
        }
      }
      if (hand) (i < 0 ? b.el : host.querySelector<HTMLElement>("[data-view][data-on] [data-back]"))?.focus({ preventScroll: true });
    };
    close.current = () => { mine = true; answer(-1, true); };

    const physics = (h: number) => {
      const there = bodies.filter((b) => !b.away);
      for (const b of there) {
        if (held?.b === b) { b.vx = (held.x - b.x) * 16; b.vy = (held.y - b.y) * 16; b.va *= 0.96; } else b.vy += G * h;
        b.on = false; b.was = b.x;
        b.x += b.vx * h; b.y += b.vy * h; b.a += b.va * h;
        b.k += (1 - b.k) * Math.min(1, 5 * h);
      }
      for (let i = 0; i < there.length; i++) for (let j = i + 1; j < there.length; j++) {
        const a = there[i], b = there[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d;
        if (over <= 0 || a.home || b.home) continue;
        const nx = dx / d, ny = dy / d, ma = held?.b === a ? 0 : 1, mb = held?.b === b ? 0 : 1, m = ma + mb || 1;
        // Pushed apart a part at a time: a full push in every step keeps the pile shaking.
        const apart = Math.max(0, over - 0.5) * 0.4;
        a.on = b.on = true;
        a.x -= (nx * apart * ma) / m; a.y -= (ny * apart * ma) / m; b.x += (nx * apart * mb) / m; b.y += (ny * apart * mb) / m;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (v >= 0) continue;
        const p = (-(v > -120 ? 1 : 1.28) * v) / m;
        a.vx -= p * nx * ma; a.vy -= p * ny * ma; b.vx += p * nx * mb; b.vy += p * ny * mb;
        const slide = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
        if (Math.abs(slide) > 60) { a.va += slide * 0.0012; b.va += slide * 0.0012; }
      }
      for (const b of there) {
        const mid = held?.b === b;
        if (b.home) {
          // Down between the walls: it lies in the case again.
          if (b.vy > 0 && b.y > rim) { b.home = false; b.inside = true; b.vx *= 0.3; delete b.el.dataset.out; }
          continue;
        }
        if (mid) continue;
        const over = b.y < rim - b.r;
        if (b.inside && over && (b.x < left || b.x > right)) { b.inside = false; b.el.dataset.out = ""; }
        const low = (b.inside ? floor : H) - b.r, from = b.inside && !over ? left + b.r : b.r, to = b.inside && !over ? right - b.r : W - b.r;
        const ground = b.y > low;
        if (ground) {
          b.y = low;
          b.on = true;
          // What falls beside the case bounces off the floor and hops back into it.
          if (!b.inside) { home(b); continue; }
          if (b.vy > 0) b.vy *= -0.28;
          if (Math.abs(b.vy) < 40) b.vy = 0;
        }
        if (b.x < from) { b.x = from; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > to) { b.x = to; b.vx = -Math.abs(b.vx) * 0.5; }
        if (!b.on) continue;
        // What lies on something rubs, and it rolls by as much as it really moved.
        const real = (b.x - b.was) / Math.max(h, 1 / 600);
        b.vx = (b.vx + (real - b.vx) * 0.5) * 0.98;
        if (ground) b.va += (real / b.r - b.va) * 0.06;
        b.va *= 0.975;
      }
    };
    const paint = () => {
      for (const b of bodies) b.el.style.transform = `translate3d(${(b.x - b.r * 1.05).toFixed(1)}px, ${(b.y - b.r * 1.05).toFixed(1)}px, 0) rotate(${b.a.toFixed(3)}rad)${Math.abs(b.k - 1) > 0.01 ? ` scale(${b.k.toFixed(3)})` : ""}`;
    };
    const size = () => {
      if (!host.clientWidth) return;
      W = host.clientWidth;
      H = host.clientHeight;
      const w = box.offsetWidth, h = box.offsetHeight, x = box.offsetLeft, y = box.offsetTop;
      left = x + w * BOX.left; right = x + w * BOX.right; rim = y; floor = y + h * BOX.floor;
      // Packed anew: three rows fall into the case before anybody looks.
      bodies.forEach((b, i) => {
        b.r = w * 0.122 * b.size;
        b.el.style.width = b.el.style.height = `${(b.r * 2.1).toFixed(1)}px`;
        b.x = left + (right - left) * [0.2, 0.52, 0.82, 0.3, 0.7, 0.16, 0.5, 0.84][i]; b.y = floor - w * (0.13 + 0.25 * [0, 0, 0, 1, 1, 2, 2, 2][i]);
        b.vx = b.vy = b.va = 0; b.k = 1; b.a = [-0.22, 0.14, -0.12, 0.2, -0.26, 0.3, -0.16, 0.24][i];
        b.inside = true; b.home = false;
        delete b.el.dataset.out;
      });
      held = null;
      for (let k = 0; k < 420; k++) physics(1 / 120);
      for (const b of bodies) b.vx = b.vy = b.va = 0;
      asleep = true;
      paint();
    };
    /** How far the film has opened and how far the scene behind it has gone, in screens. */
    const gone = () => {
      const film = behind.previousElementSibling as HTMLElement | null, top = behind.getBoundingClientRect().top;
      if (!film?.hasAttribute("data-live")) return 1 - top / innerHeight;
      const way = film.offsetHeight - film.querySelector<HTMLElement>("[data-stage]")!.offsetHeight, p = -top < way ? -top / way : 1 - (top + way) / innerHeight;
      return parts ? (opening.at < 1 ? opening.at : Math.max(1, p)) : p;
    };
    const tick = (_: number, delta: number) => {
      if (!seen) return;
      const p = gone();
      setOpened(!!behind.previousElementSibling?.hasAttribute("data-parted")); // the yellow shows round the sheet: the header stands on it
      if (!live && p > RISE[1] + 0.02) {
        live = true;
        delete host.dataset.packed;
        // They come up from behind the front of the case, grow as they fly, each its own way, and fall back into it.
        bodies.forEach((b, i) => { b.x = mix(left + b.r, right - b.r, (i * 0.37 + 0.1) % 1); b.y = floor - b.r * 0.4; b.k = 0.12; });
        bodies.forEach((b, i) => { b.vx = (i % 2 ? 1 : -1) * (right - left) * (0.1 + (i % 3) * 0.12); b.vy = -Math.sqrt(2 * G * H * (0.2 + (i % 4) * 0.09)); b.va = [2.2, -3, 4, -2, 1.4, -1.6, 2.6, -3.4][i]; });
        wake();
      }
      // Behind the film nothing is open: the case has sunk with everything in it and waits again.
      if (p < RISE[0] && !("packed" in host.dataset)) host.dataset.packed = "";
      if (p < RISE[0]) { live = false; hops = 0; if (!host.contains(document.activeElement)) { mine = false; answer(-1); } }
      // The scroll lets the first thing answer; a hand takes over until the film closes again.
      if (!mine && live && !parts) {
        if (p > 1.36 && shown < 0) answer(FIRST);
        else if (p < 1.2 && shown >= 0) answer(-1);
      }
      if (!live) return;
      const dt = Math.min(0.034, delta / 1000);
      // Nobody has touched the case yet: now and then a thing hops in it.
      if (asleep && shown < 0 && !mine && hops < 6 && p > 0.9 && p < 1.3 && (calm += dt) > 1.3) {
        const top = [...bodies].sort((a, b) => a.y - b.y)[hops++ % 3];
        top.vy = -Math.sqrt(2 * G * H * 0.13); top.va = hops % 2 ? 3 : -3; calm = 0;
        wake();
      }
      if (asleep) return;
      // Time slows down for a pile nobody has touched for a while, so that it always comes to rest.
      age = held ? 0 : age + dt;
      const pace = 1 - clamp((age - 3.5) / 1.5);
      if (!pace) { for (const b of bodies) b.vx = b.vy = b.va = 0; asleep = true; return; }
      for (let k = 0; k < 4; k++) physics((dt / 4) * pace);
      paint();
      // One that moved less than a pixel in half a second sleeps until a hand comes.
      waited += dt;
      if (waited < 0.5) return;
      waited = 0;
      const now = bodies.flatMap((b) => [b.x, b.y, b.a * b.r]);
      asleep = !held && before.length > 0 && now.every((v, i) => Math.abs(v - before[i]) < 0.8);
      before = now;
    };
    const of = (target: EventTarget | null) => bodies.findIndex((b) => b.el === (target as Element | null)?.closest?.("[data-thing]"));
    const down = (event: PointerEvent) => {
      const i = of(event.target);
      if (i < 0 || reduced || event.button) return;
      const r = host.getBoundingClientRect(), b = bodies[i];
      held = { b, dx: event.clientX - r.left - b.x, dy: event.clientY - r.top - b.y, x: b.x, y: b.y, far: 0, px: event.clientX, py: event.clientY };
      mine = true;
      b.home = false;
      b.el.setPointerCapture(event.pointerId);
      wake();
    };
    const drag = (event: PointerEvent) => {
      if (!held || of(event.target) !== bodies.indexOf(held.b)) return;
      const r = host.getBoundingClientRect(), b = held.b;
      held.x = clamp(event.clientX - r.left - held.dx, b.r, W - b.r);
      held.y = clamp(event.clientY - r.top - held.dy, b.r, H - b.r);
      held.far = Math.max(held.far, Math.hypot(event.clientX - held.px, event.clientY - held.py));
      if (held.far > 8) b.el.dataset.out = "";
    };
    let threw = 0;
    const drop = () => {
      if (!held) return;
      const { b, far } = held;
      threw = far;
      held = null;
      if (far <= 8) return;
      // Let go over the case it falls in, beside it it flies on and then comes home.
      b.inside = b.x > left && b.x < right && b.y < floor;
      if (b.inside) delete b.el.dataset.out;
      wake();
    };
    const tap = (event: MouseEvent) => {
      const i = of(event.target), far = threw;
      threw = 0;
      if (i < 0 || (event.detail && far > 8)) return;
      mine = true;
      answer(i, true);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && shown >= 0) close.current!(); };
    const focus = (event: FocusEvent) => {
      if (of(event.target) < 0 || !(event.target as Element).matches(":focus-visible")) return;
      mine = true;
      // A key that reaches the things behind the film opens the film.
      const film = behind.previousElementSibling as HTMLElement | null;
      if (film?.hasAttribute("data-live") && gone() < 0.98) scrollToPosition(behind.querySelector("#pribehy-intro")!.getBoundingClientRect().top + scrollY, false);
    };

    // A finger goes on to the next story, which comes from the side it is pulled from (spec 052).
    const aside = sideways(host, (step) => {
      if (shown < 0) return;
      const i = (shown + step + bodies.length) % bodies.length, b = bodies[i];
      mine = true;
      b.x = step > 0 ? W + b.r : -b.r;
      b.y = H * 0.72;
      answer(i);
    });

    host.dataset.live = behind.dataset.live = "";
    const measure = new ResizeObserver(size), view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
    measure.observe(host);
    view.observe(behind);
    const off = new AbortController(), { signal } = off;
    host.addEventListener("pointerdown", down, { signal });
    host.addEventListener("pointermove", drag, { signal });
    host.addEventListener("pointerup", drop, { signal });
    host.addEventListener("pointercancel", drop, { signal });
    host.addEventListener("click", tap, { signal });
    host.addEventListener("keydown", key, { signal });
    host.addEventListener("focusin", focus, { signal });
    if (!reduced) gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      measure.disconnect();
      view.disconnect();
      off.abort();
      aside();
      delete host.dataset.live;
      delete host.dataset.packed;
      delete behind.dataset.live;
      host.removeAttribute("style");
      setLook({ on: -1, was: -1 });
      for (const one of host.querySelectorAll("[data-big]")) { gsap.killTweensOf(one); one.removeAttribute("style"); }
      for (const b of bodies) { b.el.removeAttribute("style"); delete b.el.dataset.out; }
    };
  }, [reduced, parts]);

  const story = packed[look.on], ground = story ? story.ground : "sun";
  return (
    <div ref={root} className={s.behind} data-behind data-ground={ground}>
      <div id="pribehy-intro" data-section="prolog" data-snap className={s.open} />
      <i data-snap aria-hidden="true" className={s.answered} />
      <section
        data-suitcase
        data-chapter="02"
        data-ground="sun"
        data-head={opened || reduced ? ground : "photo"}
        data-answer={story?.id}
        className={`scene ${s.suitcase}`}
        aria-labelledby="people-intro-title"
      >
        <div className={s.words} data-words inert={!!story}>
          <Title id="people-intro-title" wide={["Co se", "*vrací*", "spolu", "s\u00a0lidmi?"]} tall={["Co se *vrací*", "spolu", "s\u00a0lidmi?"]} />
          <p className={s.hint} data-hint>Vyber si věc z&nbsp;kufru. Za každou je jeden příběh.</p>
        </div>
        <div className={s.case} data-case><CaseLid viewBox={BOX.view} /></div>
        <div className={s.things} data-things role="group" aria-label={`${count.number} ${count.noun} z kufru`} inert={!!story}>
          {packed.map((one) => (
            <button key={one.id} type="button" className={s.thing} data-thing={one.id} data-say={things[one.thing.is].name} aria-label={`${things[one.thing.is].name}: ${one.name}, ${one.where}`}>
              <svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: things[one.thing.is].art }} />
            </button>
          ))}
        </div>
        <div className={`${s.case} ${s.front}`} data-front><CaseFront viewBox={BOX.view} /></div>
        {packed.map((one, i) => {
          const { is, line, photo: [photo, alt, aim] } = one.thing, on = i === look.on;
          return (
            <div
              key={one.id} className={s.view} data-view={one.id} data-ground={one.ground} inert={!on}
              data-on={on || undefined} data-was={i === look.was || undefined} data-out={(look.on < 0 && i === look.was) || undefined}
            >
              <div className={s.place}>
                <div className={s.photo}><Image src={photoFile(photo)} alt={on ? alt : ""} fill sizes="(max-aspect-ratio: 5/6) 100vw, 56vw" style={{ objectPosition: aim } as CSSProperties} /></div>
                <span className={s.big} data-big aria-hidden="true"><svg viewBox="0 0 200 200" dangerouslySetInnerHTML={{ __html: things[is].art }} /></span>
              </div>
              <div className={s.answer}>
                {evenLines(line, 4).map((text) => <Fit key={text} text={text} h={16} className={s.wide} />)}
                {evenLines(line, 5).map((text) => <Fit key={text} text={text} h={11} className={s.tall} />)}
                <p className={s.who}><strong>{things[is].name}.</strong> {one.name}, {one.where}.</p>
                <div className={s.go}>
                  <Link className="pill pill--ink" href={`/pribehy/${one.id}`}>Celý příběh</Link>
                  <button type="button" className="pill pill--ground" data-back onClick={() => close.current?.()}>Zpátky do kufru</button>
                </div>
              </div>
            </div>
          );
        })}
        <p className="visually-hidden" aria-live="polite">{story && plain(story.thing.line)}</p>
      </section>
    </div>
  );
}
