"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Fit } from "@/components/type/Fit";
import { stories } from "@/content/stories";
import { storyGrounds } from "@/content/story-grounds";
import { storyImpact } from "@/content/story-impact";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { gsap } from "@/lib/gsap/setup";
import { evenLines } from "@/lib/lines";
import { clamp } from "@/lib/motion/math";
import { scrollToPosition } from "@/lib/motion/scroll";
import { things } from "./things";
import s from "./Suitcase.module.css";

const packed = stories.filter(({ id }) => things[id]);
/** The hammer answers first: Jana's own scene comes later and must not be told ahead. */
const FIRST = Math.max(0, packed.findIndex(({ id }) => id === "porto-sos"));
/** What the thing opens: a picture of the place where the experience is used now. */
const views: Record<string, { photo: string; alt: string; aim: string }> = {
  valencie: { photo: "/media/placeholders/ph-studio.jpg", alt: "Malířský ateliér, dva lidé u\u00a0plátna", aim: "42% 40%" },
  lipsko: { photo: "/media/placeholders/ph-team-table.jpg", alt: "Kolegové se sklánějí nad společnou prací", aim: "50% 30%" },
  "praha-in": { photo: "/media/placeholders/ph-campus-group.jpg", alt: "Studenti s\u00a0batohy se zdraví v\u00a0parku", aim: "62% 40%" },
  "porto-sos": { photo: "/media/placeholders/ph-workshop.jpg", alt: "Dva mladí muži u\u00a0stroje v\u00a0dílně", aim: "38% 30%" },
  ucitelka: { photo: "/media/stories/ucitelka.jpg", alt: "Učitelka s\u00a0dětmi kreslí venku na trávě", aim: "62% 40%" },
  vymena: { photo: "/media/placeholders/ph-group.jpg", alt: "Parta mladých lidí se směje na schodech", aim: "52% 40%" },
  kariera: { photo: "/media/placeholders/ph-study-group.jpg", alt: "Lidé v\u00a0hovoru u\u00a0dlouhého stolu", aim: "40% 60%" },
  pratelstvi: { photo: "/media/placeholders/ph-hills.jpg", alt: "Dvě kamarádky jdou po kopcích nad mořem", aim: "46% 70%" },
};

/*
 * Spec 038 · Co se vrací spolu s lidmi? The film opens like a suitcase and
 * eight things fly out of it; each belongs to one model story. Tap one and
 * its place opens behind it over the whole screen with one sentence: what of
 * it reached other people. The first one opens by itself with the scroll.
 * After Decathlon Yestalgia (spec 035): things of the subject fly across the
 * headline and come to rest under it. The physics are our own.
 */
type Body = { el: HTMLElement; x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; size: number; was: number; on: boolean };

export function Suitcase() {
  const root = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  /** The film before it is out of the way: the header takes the colour of the scene. */
  const [opened, setOpened] = useState(false);
  /** The thing that answers and the one that answered before it. */
  const [look, setLook] = useState<{ on: number; was: number }>({ on: -1, was: -1 });

  useEffect(() => {
    const behind = root.current!, host = behind.querySelector<HTMLElement>("[data-suitcase]")!;
    const upright = matchMedia("(max-width: 559px), (max-aspect-ratio: 5/6)");
    const spin = [2.2, -3, 4, -2, 1.4, -1.6, 2.6, -3.4], push = [120, -90, 160, -200, 60, -140, 90, 180];
    const bodies: Body[] = [...host.querySelectorAll<HTMLElement>("[data-thing]")].map((el, i) => {
      return { el, x: 0, y: 0, vx: push[i % 8], vy: 0, a: ((i % 3) - 1) * 0.5, va: spin[i % 8], r: 60, size: things[packed[i].id].r, was: 0, on: false };
    });
    let W = 0, H = 0, floor = 0, live = false, mine = false, shown = -1, asleep = false, waited = 0, age = 0, seen = false;
    let left: number[] = []; // where the things were half a second ago
    let held: { b: Body; dx: number; dy: number; x: number; y: number; far: number; px: number; py: number } | null = null;

    /** Opens the place of a thing from the spot where the thing lies. */
    const answer = (i: number) => {
      if (i === shown) return;
      const b = bodies[i < 0 ? shown : i];
      host.style.setProperty("--x", `${b.x.toFixed(0)}px`);
      host.style.setProperty("--y", `${b.y.toFixed(0)}px`);
      const was = shown;
      shown = i;
      setLook({ on: i, was });
    };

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
      if (!host.clientWidth) return;
      const from = W;
      W = host.clientWidth;
      H = floor = host.clientHeight;
      // One row on a wide screen, two on a phone; the words end above them (--low).
      const r = upright.matches ? Math.min(W * 0.13, H * 0.06) : Math.min(W * 0.0575, H * 0.12);
      bodies.forEach((b, i) => {
        b.r = r * b.size;
        b.el.style.width = b.el.style.height = `${(b.r * 2.1).toFixed(1)}px`;
        if (reduced) { if (!from) { b.x = W * things[packed[i].id].at; b.y = -b.r * (1.4 + i * 1.25); } }
        // Packed: two rows in the middle, behind the closed film.
        else if (!live) { b.x = W / 2 + ((i % 4) - 1.5) * r * 1.9; b.y = H * 0.52 + (i < 4 ? -1 : 1) * r; b.a = 0; return; }
        b.x = clamp(b.x, b.r, W - b.r);
        b.y = Math.min(b.y, floor - b.r);
      });
      wake();
      // Without motion the things already lie where they fell.
      if (reduced) for (let k = 0; k < 900; k++) physics(1 / 120);
      paint();
    };
    /** How far the film has opened and how far the scene behind it has gone, in screens. */
    const gone = () => {
      const film = behind.previousElementSibling as HTMLElement | null, top = behind.getBoundingClientRect().top;
      return film?.hasAttribute("data-live") ? -top / Math.max(1, film.offsetHeight / 2) : 1 - top / innerHeight;
    };
    const tick = (_: number, delta: number) => {
      if (!seen) return;
      const p = gone();
      setOpened(p > 0.36); // the yellow shows between the halves: the header stands on it
      if (!live && p > 0.42) {
        live = true;
        // The case bursts open: up and to both sides.
        bodies.forEach((b, i) => { b.vx = (things[packed[i].id].at - 0.5) * W * 1.5; b.vy = -H * (1.15 + (i % 3) * 0.28); b.va = spin[i]; });
        wake();
      }
      // Behind the closed film nothing is open: the question waits again.
      if (mine && p < 0.1 && !host.contains(document.activeElement)) { mine = false; answer(-1); }
      // The scroll lets the first thing answer; a hand takes over until the film closes again.
      if (!mine && live) {
        if (p > 1.36 && shown < 0) {
          const b = bodies[FIRST];
          b.vy -= H * 0.95; b.va += 5;
          wake();
          answer(FIRST);
        } else if (p < 1.2 && shown >= 0) answer(-1);
      }
      if (!live || asleep) return;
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
    };
    const drag = (event: PointerEvent) => {
      if (!held || of(event.target) !== bodies.indexOf(held.b)) return;
      const r = host.getBoundingClientRect();
      held.x = event.clientX - r.left - held.dx;
      held.y = event.clientY - r.top - held.dy;
      held.far = Math.max(held.far, Math.hypot(event.clientX - held.px, event.clientY - held.py));
    };
    let threw = 0;
    const drop = () => {
      threw = held?.far ?? 0;
      // A thrown thing answers too.
      if (held && threw > 8) { mine = true; answer(bodies.indexOf(held.b)); }
      held = null;
    };
    // A tap or a key kicks the thing up, and its neighbours with it.
    const kick = (event: MouseEvent) => {
      const i = of(event.target);
      if (i < 0) return;
      const far = threw;
      threw = 0;
      mine = true;
      answer(i);
      if (reduced || (event.detail && far > 8)) return;
      const b = bodies[i];
      for (const o of bodies) {
        const near = Math.exp(-(((o.x - b.x) ** 2 + (o.y - b.y) ** 2) / (2.4 * b.r) ** 2));
        o.vy -= 1250 * near; o.vx += (o.x - b.x) * 3 * near; o.va += (o.x < b.x ? -4 : 4) * near;
      }
      wake();
    };
    const focus = (event: FocusEvent) => {
      const i = of(event.target);
      if (i < 0 || !(event.target as Element).matches(":focus-visible")) return;
      mine = true;
      answer(i);
      // A key that reaches the things behind the film opens the film.
      const film = behind.previousElementSibling as HTMLElement | null;
      if (film?.hasAttribute("data-live") && gone() < 0.98) scrollToPosition(behind.getBoundingClientRect().top + scrollY + film.offsetHeight / 2, false);
    };

    host.dataset.live = behind.dataset.live = "";
    const measure = new ResizeObserver(size), view = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; });
    measure.observe(host);
    view.observe(behind);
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
      delete behind.dataset.live;
      host.removeAttribute("style");
      setLook({ on: -1, was: -1 });
      for (const b of bodies) b.el.removeAttribute("style");
    };
  }, [reduced]);

  const story = packed[look.on], ground = story ? storyGrounds(story.id)[0] : "sun";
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
        <h2 id="people-intro-title" className="visually-hidden">Co se vrací spolu s&nbsp;lidmi?</h2>
        <div className={s.words} data-words>
          <Fit text="Co se vrací" h={30} />
          <Fit text="spolu s lidmi?" h={27} className={s.wide} />
          <Fit text="spolu s" h={26} className={s.tall} />
          <Fit text="lidmi?" h={26} className={s.tall} />
          <p className={s.hint}>Ťukni na věc z&nbsp;kufru. Za každou je jeden modelový příběh.</p>
        </div>
        {packed.map((one, i) => {
          const view = views[one.id], onward = storyImpact(one)?.onward ?? one.excerpt;
          return (
            <div
              key={one.id} className={s.view} data-view={one.id} data-ground={storyGrounds(one.id)[0]}
              data-on={i === look.on || undefined} data-was={i === look.was || undefined} data-out={(look.on < 0 && i === look.was) || undefined}
              aria-hidden={i !== look.on || undefined}
            >
              <div className={s.photo}><Image src={view.photo} alt={i === look.on ? view.alt : ""} fill sizes="(max-aspect-ratio: 5/6) 100vw, 56vw" style={{ objectPosition: view.aim } as CSSProperties} /></div>
              <div className={s.answer}>
                {evenLines(onward, 4).map((line) => <Fit key={line} text={line} h={16} className={s.wide} />)}
                {evenLines(onward, 5).map((line) => <Fit key={line} text={line} h={11} className={s.tall} />)}
                <p className={s.who}>
                  <strong>{things[one.id].name}.</strong> {one.name}, {one.from} → {one.to}. Modelový příběh.{" "}
                  <Link href={`/pribehy/${one.id}`}>Celý příběh</Link>
                </p>
              </div>
            </div>
          );
        })}
        <p className="visually-hidden" aria-live="polite">{story && storyImpact(story)?.onward}</p>
        <div className={s.things} role="group" aria-label="Osm věcí z kufru">
          {packed.map((one, i) => (
            <button key={one.id} type="button" className={s.thing} data-thing={one.id} aria-pressed={i === look.on} aria-label={`${things[one.id].name}: ${one.name}, ${one.from} → ${one.to}`}>
              <svg viewBox="0 0 200 200" aria-hidden="true" dangerouslySetInnerHTML={{ __html: things[one.id].art }} />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
