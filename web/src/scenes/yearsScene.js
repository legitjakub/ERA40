import { gsap } from "@/lib/gsap/setup";
import { playSound } from "@/lib/sound";
import { looks, makeSheet, sized } from "./landscape";

/*
 * Spec 019: forty sheets form "40" and then become the years. Every pose is a
 * function of the scroll position, so going back replays it exactly.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const io = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const random = (n, s) => {
  const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5;
  return v - Math.floor(v);
};
const KEYS = ["x", "y", "z", "rx", "ry", "rz", "k"];
const blend = (a, b, t) => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], t)]));
const PAPER = [["#d9663f"], ["#e8bd4d"], ["#004494", "#fff"], ["#8db7d6"], ["#ffed00"], ["#8fb9a9"], ["#e6a796"]];

/* 16 + 24 cells = 40 sheets, in the order a pen would write 4 and 0. */
function digits() {
  const cells = [];
  for (let y = 0; y <= 4; y++) cells.push([0, y]);
  for (let x = 1; x <= 3; x++) cells.push([x, 5]);
  for (let y = 0; y <= 7; y++) cells.push([4, y]);
  for (let x = 6; x <= 11; x++) cells.push([x, 0]);
  for (let y = 1; y <= 7; y++) cells.push([11, y]);
  for (let x = 10; x >= 6; x--) cells.push([x, 7]);
  for (let y = 6; y >= 1; y--) cells.push([6, y]);
  return cells.map(([x, y]) => {
    if (x < 6 || (y !== 0 && y !== 7)) return [x, y];
    const drop = { 6: 0.62, 7: 0.12, 10: 0.12, 11: 0.62 }[x] ?? 0;
    return [x + ({ 6: 0.4, 11: -0.4 }[x] ?? 0), y + (y ? -drop : drop)];
  });
}

/**
 * @param {{ time: HTMLElement, stage: HTMLElement, host: HTMLElement, air: HTMLElement,
 *   opening: HTMLElement, foot: HTMLElement, start: number,
 *   milestones: { year: number, photo: string }[], people: string[],
 *   onView: (index: number, readable: boolean) => void }} options
 */
export function mountYears({ time, stage, host, air, opening, foot, start, milestones, people, onView }) {
  const events = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: events.signal, passive: true });
  const stops = milestones.map((m) => m.year - start);
  const last = stops.length;
  const cells = digits();

  let next = 0;
  const sheets = Array.from({ length: 41 }, (_, n) => {
    const el = document.createElement("div");
    el.dataset.sheet = "";
    const milestone = milestones.find((m) => m.year === start + n);
    // Only milestones and plain years: a stock photo never carries a year.
    const photo = milestone?.photo ?? (n % 5 === 2 || n % 5 === 4 ? null : people[next++ % people.length]);
    const [paper, ink] = PAPER[(n * 3 + (n >> 2)) % PAPER.length];
    el.style.setProperty("--k", paper);
    if (ink) el.style.setProperty("--t", ink);
    if (photo) {
      el.dataset.photo = "";
      el.style.backgroundImage = `url("${sized(photo, milestone ? 1080 : 640)}")`;
    } else {
      const year = document.createElement("span");
      year.textContent = String(start + n);
      el.append(year);
    }
    host.append(el);
    return { el, n, cell: cells[n - 1] ?? [8.5, 3.5], r: [0, 1, 2, 3].map((s) => random(n, s + 1)) };
  });
  const seed = document.createElement("div");
  seed.dataset.seed = "";
  host.append(seed);

  // Each milestone brings its own light, made from its photograph.
  const order = ["sand", "sky", "clay", "sage", "sun", "dusk", "sky", "sun"];
  const layers = order.slice(0, last + 1).map((name, i) => {
    const el = makeSheet(looks[name], i ? sized(milestones[i - 1].photo, 64) : undefined);
    air.append(el);
    return el;
  });

  let W, H, wide, cw, size, focus, zero, max;
  function measure() {
    if (!stage.clientHeight) return;
    W = stage.clientWidth;
    H = stage.clientHeight;
    wide = W >= 1024 && W > H;
    const head = Math.round(Math.min(80, Math.max(64, innerHeight * 0.08)));
    const bar = foot.offsetHeight;
    const area = H - head - bar - (wide ? 0 : opening.offsetHeight + 28);
    const middle = head + area / 2 - H / 2;
    cw = Math.min(wide ? (W * 0.47) / 12 : (W - 48) / 12, (area * (wide ? 0.82 : 0.9)) / 10);
    zero = { x: wide ? W * -0.445 + cw * 6 : 0, y: middle };
    if (wide) {
      size = Math.min(W * 0.31, area * 0.64);
      focus = { x: W * -0.21, y: middle + H * 0.02 };
    } else {
      const words = Math.max(330, H * 0.4);
      size = Math.min(W * 0.48, (H - head - bar - words) * 0.62);
      focus = { x: W * -0.12, y: head + (H - head - bar - words) / 2 - H / 2 + 12 };
    }
    host.style.setProperty("--w", size.toFixed(1) + "px");
    max = Math.max(1, time.offsetHeight - H);
  }

  const state = { intro: 0, u: 0, px: 0, py: 0, mx: -9999, my: -9999, tx: 0, ty: 0 };
  // Each milestone holds still for a while, then the years turn.
  const dwell = (u) => {
    const i = Math.floor(u);
    return i + io(clamp((u - i - 0.22) / 0.56));
  };
  const raw = () => clamp((scrollY - time.offsetTop) / max) * last;

  function formation(s) {
    const x = zero.x + (s.cell[0] - 5.5) * cw, y = zero.y + (s.cell[1] - 3.5) * cw * 1.25;
    const lift = Math.exp(-((state.mx - x) ** 2 + (state.my - y) ** 2) / (cw * cw * 5));
    return {
      x: x + lift * (x - state.mx) * 0.25, y: y + lift * (y - state.my) * 0.25, z: lift * 170 + s.r[1] * 8,
      rx: lift * (state.my - y) * -0.12, ry: lift * (x - state.mx) * -0.12, rz: (s.r[0] - 0.5) * 7,
      k: s.n ? (cw * 1.06) / size : 0.001,
    };
  }
  function year(d) {
    if (d >= 0) {
      const a = Math.min(d, 1);
      return {
        x: focus.x + (wide ? d * 10 + a * size * 0.3 : d * 24 + a * size * 0.42),
        y: focus.y - d * (wide ? 54 : 36) - a * size * 0.08,
        z: -d * 230 - a * 120, rx: 0, ry: mix(-5, -16, a), rz: mix(-2.5, 5, a) + Math.sin(d * 2.1) * 3 * a, k: 1,
      };
    }
    const a = -d;
    return { x: focus.x - a * (W * 0.45 + size * 0.5), y: focus.y + a * H * 0.26, z: a * 430, rx: a * 14, ry: -5 + a * 46, rz: -2.5 - a * 14, k: 1 };
  }
  const scatter = (s) => ({
    x: (s.r[1] - 0.5) * W * 2.4, y: (s.r[2] - 0.5) * H * 2, z: s.r[3] * 2600 - 1800,
    rx: s.r[1] * 160 - 80, ry: s.r[2] * 160 - 80, rz: s.r[3] * 120 - 60, k: (cw * 0.9) / size,
  });

  let shown = -2, readable = null, leaf = 0;
  function render() {
    const s = dwell(state.u);
    const f = clamp(s);
    const i = clamp(Math.floor(s), 1, last);
    const at = s <= 1 ? 0 : mix(stops[i - 1], stops[Math.min(i, last - 1)], s - i);
    for (const sheet of sheets) {
      const d = sheet.n - at;
      let p;
      if (f < 1) {
        const t = io(clamp(f * 1.7 - ((40 - sheet.n) / 40) * 0.7));
        p = blend(formation(sheet), year(sheet.n), t);
        p.z += Math.sin(Math.PI * t) * 320;
        p.rx += Math.sin(Math.PI * t) * 50;
        if (state.intro < 1) p = blend(scatter(sheet), p, 1 - (1 - clamp(state.intro * 1.6 - (sheet.n / 40) * 0.6)) ** 4);
      } else p = year(d);
      const visible = d > -0.99 && p.z < 1250 && p.k > 0.004;
      sheet.el.style.visibility = visible ? "visible" : "hidden";
      if (visible)
        sheet.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${p.z.toFixed(1)}px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${p.k.toFixed(4)})`;
    }
    const hole = formation({ n: 0, cell: [8.5, 3.5], r: [0.5, 0] });
    seed.style.transform = `translate3d(${hole.x}px,${hole.y}px,1px) scale(${(cw / 60) * clamp(1 - f * 4) * clamp(state.intro * 3 - 2)})`;
    host.style.perspectiveOrigin = `${50 + state.px * 6}% ${50 + state.py * 6}%`;
    layers.forEach((el, n) => {
      const t = n ? clamp(s - n + 1) : 1;
      el.style.visibility = t > 0 && s < n + 1.01 ? "visible" : "hidden";
      el.style.transform = `translateY(${((1 - t) * 104).toFixed(2)}%)`;
    });

    if (f === 1 && Math.floor(at) !== leaf) playSound("flip");
    leaf = f === 1 ? Math.floor(at) : 0;
    const index = Math.round(s) - 1, rest = Math.abs(s - Math.round(s)) < 0.16;
    if (rest !== readable || (rest && index !== shown)) {
      if (rest) shown = index;
      readable = rest;
      onView(shown, rest);
    }
  }

  let dirty = true;
  function tick() {
    if (!stage.clientHeight) return;
    const du = raw() - state.u, dx = state.tx - state.px, dy = state.ty - state.py;
    if (!dirty && Math.abs(du) < 0.0004 && Math.abs(dx) + Math.abs(dy) < 0.002) return;
    state.u = Math.abs(du) < 0.0004 ? raw() : state.u + du * 0.16;
    state.px += dx * 0.08;
    state.py += dy * 0.08;
    dirty = false;
    render();
  }
  // Pointer and finger lift the sheets they pass over; scrolling stays native.
  const point = (e) => {
    const r = stage.getBoundingClientRect();
    state.mx = e.clientX - r.left - W / 2;
    state.my = e.clientY - r.top - H / 2;
    state.tx = (e.clientX / W - 0.5) * 2;
    state.ty = (e.clientY / H - 0.5) * 2;
    dirty = true;
  };
  const away = () => {
    state.mx = state.my = -9999;
    state.tx = state.ty = 0;
    dirty = true;
  };
  on(stage, "pointermove", point);
  on(stage, "pointerdown", point);
  on(stage, "pointerleave", away);
  on(stage, "pointercancel", away);

  measure();
  state.u = raw();
  let live = false;
  const seen = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === live) return;
    live = entry.isIntersecting;
    if (live) gsap.ticker.add(tick);
    else gsap.ticker.remove(tick);
  });
  seen.observe(stage);
  const resized = new ResizeObserver(() => {
    measure();
    dirty = true;
  });
  resized.observe(stage);
  resized.observe(opening);
  if (state.u > 0.2) state.intro = 1;
  else gsap.to(state, { intro: 1, duration: 2, ease: "none", delay: 0.15, onStart: () => playSound("deal"), onUpdate: () => { dirty = true; } });

  return {
    go: (n) => scrollTo({ top: time.offsetTop + (n / last) * max, behavior: "smooth" }),
    debug: { state, sheets, stops, go: (n) => scrollTo({ top: time.offsetTop + (n / last) * max, behavior: "instant" }) },
    destroy() {
      gsap.ticker.remove(tick);
      gsap.killTweensOf(state);
      seen.disconnect();
      resized.disconnect();
      events.abort();
      host.replaceChildren();
      air.replaceChildren();
    },
  };
}
