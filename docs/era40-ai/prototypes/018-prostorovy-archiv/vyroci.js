import { milestones, sectors, stats, period, source, photos } from "./facts.js";

const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const io = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const pf = new Intl.NumberFormat("cs-CZ", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf = new Intl.NumberFormat("cs-CZ");
const asset = (p) => "/assets" + p;
const START = 1987;
// ph-lisbon-tram is left out: rail photographs stay out of this prototype.
const photoOf = (m) => (m.photo.includes("tram") ? "/media/placeholders/ph-youth.jpg" : m.photo);
const stops = milestones.map((m) => m.year - START);
const last = stops.length;
const label = (m) => (m.endYear ? `${m.year}–${m.endYear}` : String(m.year));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("reduced");

/* ---- Everyday text ---- */
const total = stats.find((s) => s.id === "outgoing-cz").value;
$("total").textContent = nf.format(total);
Object.assign($("around-source"), { href: source.url, textContent: source.label });
const top = Math.max(...sectors.map((s) => s.value));
$("routes").replaceChildren(...sectors.map((s, i) => {
  const li = document.createElement("li");
  li.style.cssText = `--v:${s.value / top};--d:${i * 0.09}s`;
  li.innerHTML = `<b></b><div class="plot"><i class="bar" aria-hidden="true"></i><span class="value">${nf.format(s.value)}<small>${pf.format((s.value / total) * 100)} %</small></span></div>`;
  li.querySelector("b").textContent = s.label;
  return li;
}));

if (calm) {
  document.documentElement.classList.add("calm");
  const list = document.createElement("ol");
  list.className = "years-list";
  list.replaceChildren(...milestones.map((m) => {
    const li = document.createElement("li");
    li.innerHTML = `<img alt="" loading="lazy" src="${asset(photoOf(m))}"><div><p class="year">${label(m)}</p><h2></h2><p></p><p class="note">Zdroj: <a href="${m.source.url}">${m.source.label}</a>. Fotografie je současná a ilustrační.</p></div>`;
    li.querySelector("h2").textContent = m.title;
    li.querySelectorAll("p")[1].textContent = m.text;
    return li;
  }));
  $("stage").append(list);
} else {
  $("routes").classList.add("wait");
  new IntersectionObserver((e, o) => {
    if (!e.some((x) => x.isIntersecting)) return;
    $("routes").classList.remove("wait");
    o.disconnect();
  }, { threshold: 0.35 }).observe($("routes"));
  scene();
}

function scene() {
  const time = $("time"), stage = $("stage"), host = $("sheets");
  /* 16 + 24 cells = 40 sheets. Order follows the pen: 4, then 0. */
  const cells = [];
  for (let y = 0; y <= 4; y++) cells.push([0, y]);
  for (let x = 1; x <= 3; x++) cells.push([x, 5]);
  for (let y = 0; y <= 7; y++) cells.push([4, y]);
  for (let x = 6; x <= 11; x++) cells.push([x, 0]);
  for (let y = 1; y <= 7; y++) cells.push([11, y]);
  for (let x = 10; x >= 6; x--) cells.push([x, 7]);
  for (let y = 6; y >= 1; y--) cells.push([6, y]);
  console.assert(cells.length === 40, "forty sheets", cells.length);

  const colours = [["#e0703f"], ["#efc75a"], ["#004494", "#fff"], ["#5aa9d6"], ["#ffed00"], ["#79bfae"], ["#f4a7a0"]];
  const people = photos.filter((p) => !/train|station|platform|tram|map-pins/.test(p));
  const rnd = (n, s) => { const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v); };
  let pick = 0;
  const sheets = Array.from({ length: 41 }, (_, n) => {
    const el = document.createElement("div");
    el.className = "sheet";
    const m = milestones.find((x) => x.year === START + n);
    const photo = m ? photoOf(m) : n % 3 === 1 ? people[(pick++ * 3) % people.length] : null;
    const [k, t] = colours[(n * 3 + (n >> 2)) % colours.length];
    el.style.setProperty("--k", k);
    if (t) el.style.setProperty("--t", t);
    if (photo) {
      el.classList.add("photo");
      el.style.backgroundImage = `url("${asset(photo)}")`;
    } else {
      el.innerHTML = `<span>${START + n}</span>`;
    }
    host.append(el);
    return { el, n, cell: cells[n - 1], r: [rnd(n, 1), rnd(n, 2), rnd(n, 3), rnd(n, 4)] };
  });
  const seed = document.createElement("div");
  seed.className = "seed";
  host.append(seed);

  /* Opening colour plus one landscape per milestone; each rises with scroll. */
  const looks = [
    ["#fff0d8", "#f9dcae", "#f3bd78"], ["#eaf3fa", "#c9e1f2", "#9fcbe8"], ["#fdeae4", "#f8cdbf", "#f0a993"], ["#e6f3ee", "#bfe0d4", "#8fc9b7"],
    ["#fff6d2", "#fde695", "#f8d24f"], ["#ebeefa", "#cbd5f1", "#a3b5e4"], ["#fdeae4", "#f8cdbf", "#f0a993"], ["#fff6d2", "#ffe873", "#ffd83a"],
  ];
  const layers = looks.map(([a, b, c], i) => {
    const el = document.createElement("div");
    el.className = "layer";
    el.style.cssText = `--a:${a};--b:${b};--c:${c};--cx:${35 + (i % 3) * 15}%`;
    $("layers").append(el);
    return el;
  });

  let W, H, wide, cw, size, focus, zero, max;
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    wide = W >= 1024 && W > H;
    const head = document.getElementById("shell").offsetHeight;
    const foot = document.querySelector(".stops").offsetHeight;
    const copy = wide ? 0 : $("opening").offsetHeight + 28;
    const areaH = H - head - foot - copy;
    cw = Math.min(wide ? (W * 0.47) / 12 : (W - 48) / 12, (areaH * (wide ? 0.82 : 0.9)) / 10);
    size = wide ? Math.min(W * 0.3, areaH * 0.62) : Math.min(W * 0.5, areaH * 0.62);
    const midY = head + areaH / 2 - H / 2;
    zero = { x: wide ? -W * 0.5 + W * 0.055 + cw * 6 : 0, y: midY };
    const textH = wide ? 0 : Math.max(330, H * 0.4);
    focus = { x: wide ? -W * 0.21 : -W * 0.12, y: wide ? midY + H * 0.03 : head + (H - head - foot - textH) / 2 - H / 2 + 12 };
    if (!wide) size = Math.min(W * 0.46, (H - head - foot - textH) * 0.62);
    host.style.setProperty("--w", size.toFixed(1) + "px");
    max = time.offsetHeight - H;
  }

  const state = { intro: 0, u: 0, px: 0, py: 0, mx: -9, my: -9 };
  // Each milestone holds still for a while, then the years turn.
  const dwell = (u) => { const i = Math.floor(u); return i + io(clamp((u - i - 0.22) / 0.56)); };
  const raw = () => clamp(scrollY / max) * last;

  function formation(s) {
    let [cx, cy] = s.cell ?? [8.5, 3.5];
    // Round off the zero.
    if (cx >= 6 && (cy === 0 || cy === 7)) cy += (cy ? -1 : 1) * ({ 6: 0.62, 7: 0.12, 10: 0.12, 11: 0.62 }[cx] ?? 0);
    if ((cx === 6 || cx === 11) && s.cell && (s.cell[1] === 0 || s.cell[1] === 7)) cx += cx === 6 ? 0.4 : -0.4;
    const x = zero.x + (cx - 5.5) * cw, y = zero.y + (cy - 3.5) * cw * 1.25;
    const lift = Math.exp(-((state.mx - x) ** 2 + (state.my - y) ** 2) / (cw * cw * 5));
    return { x: x + lift * (x - state.mx) * 0.25, y: y + lift * (y - state.my) * 0.25, z: lift * 170, rx: lift * (state.my - y) * -0.12, ry: lift * (x - state.mx) * -0.12, rz: (s.r[0] - 0.5) * 7, k: s.n ? (cw * 1.06) / size : 0.001 };
  }
  function year(d) {
    if (d >= 0) {
      const a = Math.min(d, 1);
      return { x: focus.x + (wide ? d * 10 + a * size * 0.3 : d * 24 + a * size * 0.42), y: focus.y - d * (wide ? 54 : 36) - a * size * 0.08, z: -d * 230 - a * 120, rx: 0, ry: mix(-3, -16, a), rz: mix(-2.5, 5, a) + Math.sin(d * 2.1) * 3 * a, k: 1 };
    }
    const a = -d;
    return { x: focus.x - a * (W * 0.45 + size * 0.5), y: focus.y + a * H * 0.26, z: a * 430, rx: a * 14, ry: -3 + a * 46, rz: -2.5 - a * 14, k: 1 };
  }
  function scatter(s) {
    return { x: (s.r[1] - 0.5) * W * 2.4, y: (s.r[2] - 0.5) * H * 2, z: -1800 + s.r[3] * 2600, rx: s.r[1] * 160 - 80, ry: s.r[2] * 160 - 80, rz: s.r[3] * 120 - 60, k: (cw * 0.9) / size };
  }
  const KEYS = ["x", "y", "z", "rx", "ry", "rz", "k"];
  const blend = (a, b, t) => Object.fromEntries(KEYS.map((k) => [k, mix(a[k], b[k], t)]));

  let shown = -2;
  function text(s) {
    const i = Math.round(s) - 1;
    const rest = Math.abs(s - Math.round(s)) < 0.16;
    if (rest && i !== shown) {
      shown = i;
      if (i >= 0) {
        const m = milestones[i];
        $("m-year").textContent = label(m);
        $("m-year").classList.toggle("long", !!m.endYear);
        $("m-title").textContent = m.title;
        $("m-text").textContent = m.text;
        Object.assign($("m-source"), { href: m.source.url, textContent: m.source.label });
      }
      [...$("stops").children].forEach((li, n) => {
        li.classList.toggle("is-past", n < i);
        const b = li.firstChild;
        n === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current");
      });
    }
    $("opening").classList.toggle("is-on", s < 0.16);
    $("opening").inert = s >= 0.16;
    const on = rest && i >= 0;
    $("moment").classList.toggle("is-on", on);
    $("moment").inert = !on;
  }

  function render() {
    const s = dwell(state.u);
    const f = clamp(s);
    const i = clamp(Math.floor(s), 1, last);
    const Y = s <= 1 ? 0 : mix(stops[i - 1], stops[Math.min(i, last - 1)], s - i);
    for (const sheet of sheets) {
      const d = sheet.n - Y;
      let p;
      if (f < 1) {
        const home = formation(sheet);
        const t = io(clamp(f * 1.7 - ((40 - sheet.n) / 40) * 0.7));
        p = blend(home, year(sheet.n), t);
        p.z += Math.sin(Math.PI * t) * 320;
        p.rx += Math.sin(Math.PI * t) * 50;
        if (state.intro < 1) {
          const q = clamp(state.intro * 1.6 - (sheet.n / 40) * 0.6);
          p = blend(scatter(sheet), p, 1 - (1 - q) ** 4);
        }
      } else p = year(d);
      const visible = d > -0.99 && p.z < 1250 && p.k > 0.004;
      sheet.el.style.visibility = visible ? "visible" : "hidden";
      if (visible) sheet.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,${p.z.toFixed(1)}px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${p.k.toFixed(4)})`;
    }
    const hole = formation({ n: 0, r: [0.5] });
    seed.style.transform = `translate3d(${hole.x}px,${hole.y}px,1px) scale(${(cw / 60) * clamp(1 - f * 4) * clamp(state.intro * 3 - 2)})`;
    host.style.perspectiveOrigin = `${50 + state.px * 5}% ${50 + state.py * 5}%`;
    layers.forEach((el, n) => {
      const t = n ? clamp(s - n + 1) : 1;
      el.style.visibility = t > 0 && s < n + 1.01 ? "visible" : "hidden";
      el.style.transform = `translateY(${((1 - t) * 104).toFixed(2)}%)`;
    });
    text(s);
  }

  let target = 0, tx = 0, ty = 0, dirty = true;
  function tick() {
    target = raw();
    const du = target - state.u, dx = tx - state.px, dy = ty - state.py;
    if (Math.abs(du) > 0.0004 || Math.abs(dx) + Math.abs(dy) > 0.002 || dirty) {
      state.u = Math.abs(du) > 0.0004 ? state.u + du * 0.16 : target;
      state.px += dx * 0.08; state.py += dy * 0.08;
      dirty = false;
      render();
    }
  }
  const go = (n) => scrollTo({ top: (n / last) * max, behavior: "smooth" });
  $("stops").replaceChildren(...milestones.map((m, n) => {
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button";
    b.textContent = m.year;
    b.setAttribute("aria-label", `${label(m)}, ${m.title}`);
    b.addEventListener("click", () => { go(n + 1); $("status").textContent = `${label(m)}. ${m.title}. ${m.text}`; });
    li.append(b);
    return li;
  }));
  $("begin").addEventListener("click", () => go(1));

  // Pointer and finger lift the sheets they pass over; vertical pan stays native.
  const point = (e) => {
    const r = stage.getBoundingClientRect();
    state.mx = e.clientX - r.left - W / 2; state.my = e.clientY - r.top - H / 2;
    tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2;
    dirty = true;
  };
  stage.addEventListener("pointermove", point);
  stage.addEventListener("pointerdown", point);
  for (const t of ["pointerleave", "pointercancel"]) stage.addEventListener(t, () => { state.mx = state.my = -9999; tx = ty = 0; dirty = true; });
  state.mx = state.my = -9999;

  new ResizeObserver(() => { measure(); dirty = true; }).observe(stage);
  document.fonts.ready.then(() => { measure(); dirty = true; });
  measure();
  state.u = raw();
  let live = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === live) return;
    live = e.isIntersecting;
    live ? gsap.ticker.add(tick) : gsap.ticker.remove(tick);
  }).observe(stage);
  gsap.to(state, { intro: 1, duration: 2, ease: "none", onUpdate: () => { dirty = true; } });
  if (state.u > 0.2) state.intro = 1;
  window.__time = { state, go: (n) => { scrollTo(0, (n / last) * max); }, sheets };
}
