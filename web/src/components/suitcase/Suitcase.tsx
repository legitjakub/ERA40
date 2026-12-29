"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Fit } from "@/components/type/Fit";
import { stories } from "@/content/stories";
import { storyImpact } from "@/content/story-impact";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { clamp } from "@/lib/motion/math";
import { things } from "./things";
import s from "./Suitcase.module.css";

const packed = stories.filter(({ id }) => things[id]);
const FIRST = Math.max(0, packed.findIndex(({ id }) => id === "ucitelka"));

/*
 * Spec 035 · Co se vrací spolu s lidmi? Eight things out of a suitcase fall
 * over the question; each belongs to one model story and says what of it
 * reached other people. Lift one and throw it; on a phone tap it. After
 * Decathlon Yestalgia: things of the subject fly across the headline and the
 * composition holds. The physics are our own: round bodies, no library.
 */
type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; size: number; was: number; on: boolean };

export function Suitcase() {
  const root = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(FIRST);

  useEffect(() => {
    const host = root.current!, bar = host.querySelector<HTMLElement>("[data-bar]")!, words = host.querySelector<HTMLElement>("[data-words]")!;
    const upright = matchMedia("(max-width: 559px), (max-aspect-ratio: 5/6)");
    const spin = [2.2, -3, 4, -2, 1.4, -1.6, 2.6, -3.4], push = [120, -90, 160, -200, 60, -140, 90, 180];
    const bodies: Body[] = [...host.querySelectorAll<HTMLElement>("[data-thing]")].map((el, i) => {
      return { el, x: 0, y: 0, vx: push[i % 8], vy: 0, a: ((i % 3) - 1) * 0.5, va: spin[i % 8], r: 60, size: things[packed[i].id].r, was: 0, on: false };
    });
    let W = 0, floor = 0, live = false, asleep = false, waited = 0, age = 0, seen = false;
    let left: number[] = []; // where the things were half a second ago
    let held: { b: Body; dx: number; dy: number; x: number; y: number; far: number; px: number; py: number } | null = null;

    const physics = (h: number) => {
      for (const b of bodies) {
        if (held?.b === b) { b.vx = (held.x - b.x) * 16; b.vy = (held.y - b.y) * 16; b.va *= 0.96; } else b.vy += 2600 * h;
        b.on = false; b.was = b.x;
        b.x += b.vx * h; b.y += b.vy * h; b.a += b.va * h;
      }
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, over = a.r + b.r - d;
        if (over <= 0) continue;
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
      for (const b of bodies) {
        const ground = b.y > floor - b.r;
        if (ground) {
          b.y = floor - b.r;
          b.on = true;
          if (b.vy > 0) b.vy *= -0.28;
          if (Math.abs(b.vy) < 40) b.vy = 0;
        }
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.5; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
        if (b.y < b.r && held?.b === b) b.y = b.r;
        if (!b.on || held?.b === b) continue;
        // What lies on something rubs, and it rolls by as much as it really moved.
        const real = (b.x - b.was) / Math.max(h, 1 / 600);
        b.vx = (b.vx + (real - b.vx) * 0.5) * 0.98;
        if (ground) b.va += (real / b.r - b.va) * 0.06;
        b.va *= 0.975;
      }
    };
    const paint = () => {
      for (const b of bodies) b.el.style.transform = `translate3d(${(b.x - b.r * 1.05).toFixed(1)}px, ${(b.y - b.r * 1.05).toFixed(1)}px, 0) rotate(${b.a.toFixed(3)}rad)`;
    };
    const wake = () => { asleep = false; waited = age = 0; left = []; };
    const size = () => {
      const H = host.clientHeight, tall = upright.matches;
      if (!host.clientWidth) return;
      W = host.clientWidth;
      floor = H - bar.offsetHeight;
      // On a low screen the things lie in one row, so the question can be read.
      const room = floor - words.offsetTop - words.offsetHeight, big = Math.min(W * 0.074, H * 0.135);
      const r = tall ? clamp(Math.min(W * 0.155, H * 0.074), 32, 110) : clamp(room < big * 2.5 ? Math.min(big, W * 0.058, room * 0.5) : big, 34, 150);
      bodies.forEach((b, i) => {
        b.r = r * b.size;
        b.el.style.width = b.el.style.height = `${(b.r * 2.1).toFixed(1)}px`;
        if (!live) { b.x = W * things[packed[i].id].at; b.y = -b.r * (1.4 + i * 1.25); }
        b.x = clamp(b.x, b.r, W - b.r);
        b.y = Math.min(b.y, floor - b.r);
      });
      wake();
      // Without motion the things already lie where they fell.
      if (reduced) for (let k = 0; k < 900; k++) physics(1 / 120);
      paint();
    };
    const tick = (_: number, delta: number) => {
      if (!seen) return;
      if (!live) { if (host.getBoundingClientRect().top < innerHeight * 0.55) live = true; else return; }
      if (asleep) return;
      const dt = Math.min(0.034, delta / 1000);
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
      asleep = !held && left.length > 0 && now.every((v, i) => Math.abs(v - left[i]) < 0.8);
      left = now;
    };
    const of = (target: EventTarget | null) => bodies.findIndex((b) => b.el === (target as Element | null)?.closest?.("[data-thing]"));
    const down = (event: PointerEvent) => {
      const i = of(event.target);
      if (i < 0 || reduced || event.button) return;
      const r = host.getBoundingClientRect(), b = bodies[i];
      held = { b, dx: event.clientX - r.left - b.x, dy: event.clientY - r.top - b.y, x: b.x, y: b.y, far: 0, px: event.clientX, py: event.clientY };
      b.el.setPointerCapture(event.pointerId);
      wake();
      setShown(i);
    };
    const drag = (event: PointerEvent) => {
      if (!held || of(event.target) !== bodies.indexOf(held.b)) return;
      const r = host.getBoundingClientRect();
      held.x = event.clientX - r.left - held.dx;
      held.y = event.clientY - r.top - held.dy;
      held.far = Math.max(held.far, Math.hypot(event.clientX - held.px, event.clientY - held.py));
    };
    let threw = 0;
    const drop = () => { threw = held?.far ?? 0; held = null; };
    // A tap or a key kicks the thing up, and its neighbours with it.
    const kick = (event: MouseEvent) => {
      const i = of(event.target);
      if (i < 0) return;
      setShown(i);
      const far = threw;
      threw = 0;
      if (reduced || (event.detail && far > 8)) return;
      const b = bodies[i];
      for (const o of bodies) {
        const near = Math.exp(-(((o.x - b.x) ** 2 + (o.y - b.y) ** 2) / (2.4 * b.r) ** 2));
        o.vy -= 1250 * near; o.vx += (o.x - b.x) * 3 * near; o.va += (o.x < b.x ? -4 : 4) * near;
      }
      wake();
    };
    const focus = (event: FocusEvent) => { const i = of(event.target); if (i >= 0) setShown(i); };

    host.dataset.live = "";
    const measure = new ResizeObserver(size), view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
    measure.observe(host);
    view.observe(host);
    host.addEventListener("pointerdown", down);
    host.addEventListener("pointermove", drag);
    host.addEventListener("pointerup", drop);
    host.addEventListener("pointercancel", drop);
    host.addEventListener("click", kick);
    host.addEventListener("focusin", focus);
    if (!reduced) gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      measure.disconnect();
      view.disconnect();
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", drag);
      host.removeEventListener("pointerup", drop);
      host.removeEventListener("pointercancel", drop);
      host.removeEventListener("click", kick);
      host.removeEventListener("focusin", focus);
      delete host.dataset.live;
      for (const b of bodies) b.el.removeAttribute("style");
    };
  }, [reduced]);

  const story = packed[shown];
  return (
    <section
      ref={root}
      id="pribehy-intro"
      data-section="prolog"
      data-chapter="02"
      data-ground="sun"
      data-head="sun"
      className={`scene ${s.suitcase}`}
      aria-labelledby="people-intro-title"
    >
      <h2 id="people-intro-title" className="visually-hidden">Co se vrací spolu s&nbsp;lidmi?</h2>
      <div className={s.words} data-words>
        <Fit text="Co se vrací" h={26} />
        <Fit text="spolu s lidmi?" h={23} className={s.wide} />
        <Fit text="spolu s" h={26} className={s.tall} />
        <Fit text="lidmi?" h={26} className={s.tall} />
      </div>
      <div className={s.things} role="group" aria-label="Osm věcí z kufru">
        {packed.map((one, i) => (
          <button key={one.id} type="button" className={s.thing} data-thing={one.id} aria-pressed={i === shown} aria-label={`${things[one.id].name}: ${one.name}, ${one.from} → ${one.to}`}>
            <svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: things[one.id].art }} />
          </button>
        ))}
      </div>
      <div className={s.bar} data-bar>
        <p className={s.what} aria-live="polite">
          <strong>{things[story.id].name}</strong>
          <span className={s.who}>{story.name}, {story.from} → {story.to}. Modelový příběh.</span>
          <span className={s.on}>{storyImpact(story)?.onward}</span>
        </p>
        <Link href={`/pribehy/${story.id}`}>Celý příběh</Link>
      </div>
    </section>
  );
}
