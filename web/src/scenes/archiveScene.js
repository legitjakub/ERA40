import { gsap } from "@/lib/gsap/setup";
import { playSound } from "@/lib/sound";
import { createWorld, hex } from "./archiveWorld";

/*
 * Drives the spatial archive. React owns every word and control; this module
 * owns the camera, the pointer and the canvas, and reports where it is.
 * Native scroll is the only timeline, so going back replays the journey.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const OPENING = { sky: hex("#eaf1f7"), land: hex("#a9c5dd") };

/** The story page opens with the photo in this exact place (story.module.css). */
export function storyPhotoRect() {
  const w = document.documentElement.clientWidth, h = innerHeight;
  return w >= 1024
    ? { x: w / 2.05, y: 0, w: (w * 1.05) / 2.05, h }
    : { x: 0, y: 0, w, h: h * 0.56 };
}

/**
 * @param {{ stage: HTMLElement, journey: HTMLElement,
 *   items: any[], onView: (index: number, readable: boolean) => void,
 *   onPick: (item: number) => void, onLost: () => void, from?: number }} options
 */
export function mountArchive({ stage, journey, items, onView, onPick, onLost, from = -1 }) {
  let alive = true;
  // A fresh canvas per mount: a released WebGL context cannot be reused.
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  stage.prepend(canvas);
  let world = null;
  try {
    world = createWorld(canvas, items, () => alive && onLost());
  } catch (error) {
    console.warn("WebGL scéna se nespustila, zůstává seznam.", error);
  }
  if (!world) {
    canvas.remove();
    return null;
  }
  const events = new AbortController();
  const on = (target, type, fn, options) => target.addEventListener(type, fn, { signal: events.signal, ...options });
  const coarse = matchMedia("(pointer: coarse)").matches;
  const colours = items.map((s) => ({ sky: hex(s.sky), land: hex(s.land) }));
  const state = {
    station: 0, count: items.length, spread: 0, fan: 0, time: 0, ambient: 1,
    lean: [0, 0], speed: 0, sky: OPENING.sky, land: OPENING.land, skyB: OPENING.sky, landB: OPENING.land,
    fog: OPENING.sky, front: 0, airA: 0, airB: 0, open: null, dim: 0, hover: -1, hoverMix: 0,
    slots: items.map((_, i) => ({ slot: i, side: i % 2 ? -1 : 1, show: 1, twist: 0 })),
  };
  const scroll = { target: 0, value: 0 };
  const scroller = { y: 0 };
  const pointer = { x: 0, y: 0, down: null, velocity: 0 };
  let order = items.map((_, i) => i);
  let current = -2, readable = null, paused = false, busy = false, frame = 0, last = 0, hoverOn = false;

  const step = () => stage.clientHeight * (coarse ? 0.95 : 1.1);
  const scrollFor = (n) => Math.round(journey.offsetTop + n * step());
  const load = (i) => void world.load(i, coarse ? 1200 : 1800);
  // Rest at every station, fly in between.
  const dwell = (v) => {
    const i = Math.floor(v), f = clamp((v - i - 0.2) / 0.6);
    return i + f * f * f * (f * (f * 6 - 15) + 10);
  };
  const layout = () => {
    journey.style.height = `${Math.round(stage.clientHeight + order.length * step())}px`;
  };
  function go(n, duration = 1.1) {
    gsap.killTweensOf(scroller);
    scroller.y = scrollY;
    return gsap.to(scroller, {
      y: scrollFor(clamp(n, 0, order.length)), duration, ease: "power2.inOut",
      onUpdate: () => scrollTo(0, scroller.y),
    });
  }
  function jump(n) {
    scrollTo({ top: scrollFor(n), behavior: "instant" });
    scroll.target = scroll.value = n;
    state.spread = clamp(n);
  }
  for (const type of ["wheel", "touchstart"]) on(window, type, () => gsap.killTweensOf(scroller), { passive: true });

  /* ---- Pointer: a tap opens, a mouse drag travels, a finger turns the print ---- */
  function hover(i) {
    if (i < 0) {
      if (!hoverOn) return;
      hoverOn = false;
      stage.removeAttribute("data-over");
      gsap.to(state, { hoverMix: 0, duration: 0.35, ease: "power2.out", overwrite: "auto", onComplete: () => { if (!hoverOn) state.hover = -1; } });
    } else if (!hoverOn || state.hover !== i) {
      if (state.hover !== i) state.hoverMix = 0;
      state.hover = i;
      hoverOn = true;
      stage.setAttribute("data-over", "");
      playSound("tick");
      gsap.to(state, { hoverMix: 1, duration: 0.5, ease: "power3.out", overwrite: "auto" });
    }
  }
  on(stage, "pointermove", (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    const d = pointer.down;
    if (!d) {
      if (e.pointerType === "mouse") hover(e.target.closest("button, a") ? -1 : world.hit(e.clientX, e.clientY));
      return;
    }
    if (e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.hypot(dx, e.clientY - d.y) > 6) {
      d.moved = true;
      stage.setAttribute("data-dragging", "");
      hover(-1);
    }
    if (!d.moved) return;
    if (d.type === "mouse") {
      const delta = (d.lastX - e.clientX) * 2.1;
      d.lastX = e.clientX;
      d.time = e.timeStamp;
      pointer.velocity = delta;
      scrollBy(0, delta);
    } else if (d.card >= 0)
      gsap.to(state.slots[d.card], { twist: clamp(dx / innerWidth, -1, 1) * 1.5, duration: 0.15, ease: "power2.out", overwrite: "auto" });
  });
  on(stage, "pointerdown", (e) => {
    if (e.button || busy || e.target.closest("button, a")) return;
    gsap.killTweensOf(scroller);
    pointer.velocity = 0;
    pointer.down = { id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false, card: world.hit(e.clientX, e.clientY), time: e.timeStamp };
    if (e.pointerType === "mouse") stage.setPointerCapture(e.pointerId);
  });
  function release(e, cancelled) {
    const d = pointer.down;
    if (!d || e.pointerId !== d.id) return;
    pointer.down = null;
    stage.removeAttribute("data-dragging");
    if (d.card >= 0) gsap.to(state.slots[d.card], { twist: 0, duration: 1.1, ease: "power3.out", overwrite: "auto" });
    if (d.type !== "mouse" || e.timeStamp - d.time > 90) pointer.velocity = 0;
    if (cancelled || d.moved || d.card < 0) return;
    const n = order.indexOf(d.card);
    if (n === current && state.spread > 0.98) onPick(d.card);
    else go(n + 1);
  }
  on(stage, "pointerup", (e) => release(e, false));
  on(stage, "pointercancel", (e) => release(e, true));
  on(stage, "pointerleave", () => { pointer.x = pointer.y = 0; hover(-1); });
  on(window, "keydown", (e) => {
    if (busy || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.("select, input, textarea, dialog")) return;
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    go(Math.round(scroll.target) + (e.key === "ArrowRight" ? 1 : -1), 1);
  });

  /* ---- Frame ---- */
  function draw(now) {
    // Next hides a left page before it unmounts; without a size there is no place.
    if (!stage.clientHeight) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.05);
    last = now;
    if (pointer.velocity && !pointer.down) {
      scrollBy(0, pointer.velocity);
      pointer.velocity *= Math.exp(-dt * 3.6);
      if (Math.abs(pointer.velocity) < 0.4) pointer.velocity = 0;
    }
    if (!state.open) scroll.target = clamp((scrollY - journey.offsetTop) / step(), 0, order.length);
    const before = scroll.value;
    scroll.value += (scroll.target - scroll.value) * (1 - Math.exp(-dt * 7.5));
    if (Math.abs(scroll.target - scroll.value) < 0.0004) scroll.value = scroll.target;
    state.speed += (clamp(((scroll.value - before) / dt) * 0.42, -1, 1) - state.speed) * (1 - Math.exp(-dt * 8));
    if (Math.abs(state.speed) < 0.0005) state.speed = 0;

    const v = dwell(scroll.value);
    state.spread = clamp(v);
    state.station = Math.max(0, v - 1);
    state.ambient += ((paused ? 0 : 1) - state.ambient) * (1 - Math.exp(-dt * 4));
    state.time += dt * state.ambient;
    const lean = coarse || paused ? [0, 0] : [pointer.x, pointer.y];
    state.lean = state.lean.map((p, i) => p + (lean[i] - p) * (1 - Math.exp(-dt * 4)));

    const a = Math.floor(v), f = v - a;
    const at = (n) => order[clamp(n - 1, 0, order.length - 1)];
    const tone = (n) => (n <= 0 ? OPENING : colours[at(n)]);
    let left = tone(a), right = tone(a + 1);
    state.airA = at(a);
    state.airB = at(a + 1);
    if (state.open) {
      left = right = colours[state.open.index];
      state.airA = state.airB = state.open.index;
    }
    Object.assign(state, {
      sky: left.sky, land: left.land, skyB: right.sky, landB: right.land, front: f,
      fog: left.sky.map((c, i) => c + (right.sky[i] - c) * f),
    });

    // A filter can shorten the route while the camera is still further along.
    const nearest = Math.min(Math.round(scroll.value), order.length);
    const settled = !state.open && Math.abs(v - nearest) < 0.07;
    if (nearest - 1 !== current || settled !== readable) {
      if (nearest - 1 !== current) {
        if (current > -2) playSound("flip");
        for (const k of [nearest - 2, nearest - 1, nearest, nearest + 1]) if (order[k] !== undefined) load(order[k]);
      }
      current = nearest - 1;
      readable = settled;
      onView(current, settled);
    }
    world.render(state);
  }
  function tick(now) {
    frame = 0;
    if (!alive) return;
    draw(now);
    wake();
  }
  function wake() {
    if (frame || !alive || document.hidden) return;
    if (!last) last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  on(document, "visibilitychange", () => { last = 0; wake(); });

  function resize() {
    if (!stage.clientHeight) return;
    const keep = scroll.target;
    world.resize(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, 2));
    layout();
    if (!state.open) scrollTo({ top: scrollFor(keep), behavior: "instant" });
    if (state.open) state.open.rect = storyPhotoRect();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  world.resize(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, 2));
  layout();

  order.slice(0, 4).forEach(load);
  const rest = setTimeout(() => items.forEach((_, i) => load(i)), 700);
  if (from >= 0) {
    // Back from a story: the photo returns to its own station.
    state.fan = 1;
    jump(from + 1);
    busy = true;
    state.open = { index: from, mix: 1, rect: storyPhotoRect() };
    state.dim = 1;
    const settle = () => alive && gsap.timeline({ onComplete: () => { state.open = null; busy = false; } })
      .to(state.open, { mix: 0, duration: 0.95, ease: "power2.inOut" }, 0)
      .to(state, { dim: 0, duration: 0.75, ease: "power2.inOut" }, 0.2);
    void Promise.race([world.load(from, coarse ? 1200 : 1800), new Promise((r) => setTimeout(r, 900))]).then(settle);
    // The router restores its own scroll position right after mounting.
    requestAnimationFrame(() => alive && jump(from + 1));
  } else {
    const n = clamp((scrollY - journey.offsetTop) / step(), 0, order.length);
    scroll.target = scroll.value = n;
    gsap.to(state, { fan: 1, duration: 1.5, ease: "power3.out", delay: 0.1 });
  }
  wake();

  return {
    go,
    pause: (value) => { paused = value; },
    /** Deals the chosen stories to new stations. */
    show(next) {
      order = next;
      order.forEach(load);
      state.slots.forEach((s, i) => {
        const n = order.indexOf(i);
        gsap.to(s, {
          ...(n < 0 ? { show: 0 } : { show: 1, slot: n, side: n % 2 ? -1 : 1 }),
          duration: 1.1, delay: n < 0 ? 0 : 0.12 + n * 0.05, ease: n < 0 ? "power2.in" : "power3.inOut", overwrite: "auto",
        });
      });
      gsap.to(state, { count: order.length, duration: 1.1, ease: "power2.inOut", overwrite: "auto" });
      playSound("deal");
      current = -2;
      layout();
      go(scroll.target < 0.5 ? 0 : 1, 0.9);
    },
    /** Flies one photo into the place it has on its story page. */
    async open(item) {
      if (busy) return false;
      busy = true;
      hover(-1);
      pointer.velocity = 0;
      gsap.killTweensOf(scroller);
      load(item);
      playSound("whoosh");
      state.open = { index: item, mix: 0, rect: storyPhotoRect() };
      await gsap.timeline()
        .to(state, { dim: 1, duration: 0.7, ease: "power2.out" }, 0)
        .to(state.open, { mix: 1, duration: 1.1, ease: "power2.inOut" }, 0);
      return alive;
    },
    debug: { state, scroll, jump, world, order: () => order, status: () => ({ current, readable, busy }) },
    destroy() {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      observer.disconnect();
      events.abort();
      gsap.killTweensOf([state, scroller, ...state.slots]);
      if (state.open) gsap.killTweensOf(state.open);
      world.destroy();
      canvas.remove();
    },
  };
}
