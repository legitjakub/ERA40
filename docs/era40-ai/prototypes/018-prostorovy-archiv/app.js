import { stories as source, kinds } from "./data.js";
import { createWorld, hex } from "./world.js";

const { gsap } = window;
const $ = (id) => document.getElementById(id);
const html = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const options = new URLSearchParams(location.search);

/* Per-story look: light ground, stronger paper, crop. Colours come from each
   photograph; text and route stay in Erasmus+ blue and ink. */
const look = {
  valencie: { sky: "#fff0d8", land: "#f3bd78", accent: "#e0703f", focal: [0.3, 0.5] },
  lipsko: { sky: "#f9e4df", land: "#e79a94", accent: "#2f8f88", focal: [0.62, 0.4], portrait: false },
  "praha-in": { sky: "#e4f0fa", land: "#efc75a", accent: "#efc75a", focal: [0.5, 0.62] },
  "porto-sos": { sky: "#e3ecf8", land: "#8fb0dc", accent: "#e0703f", focal: [0.42, 0.5] },
  ucitelka: { sky: "#e0f2ef", land: "#6fc0b8", accent: "#e2a93b", focal: [0.5, 0.6] },
  vymena: { sky: "#f8e7d3", land: "#d98f62", accent: "#8c2f39", focal: [0.6, 0.35] },
  kariera: { sky: "#e6ede3", land: "#94b08a", accent: "#e0b04a", focal: [0.5, 0.5] },
  pratelstvi: { sky: "#fde3d2", land: "#ee9a78", accent: "#5aa9a6", focal: [0.5, 0.78] },
};
const portraits = new Set(["praha-in", "vymena", "kariera", "pratelstvi"]);
const items = source.map((s) => ({
  ...s, ...look[s.id], portrait: portraits.has(s.id), photo: "/assets" + s.photo,
}));
const colours = items.map((s) => ({ sky: hex(s.sky), land: hex(s.land) }));
const opener = { sky: hex("#eaf3fa"), land: hex("#8fc3e6") };

const media = matchMedia("(prefers-reduced-motion: reduce)");
const touch = matchMedia("(pointer: coarse)");
let reduced = media.matches || options.has("reduced");

const state = {
  station: 0, count: items.length, spread: 0, fan: 0, time: 0, ambient: 1,
  lean: [0, 0], speed: 0, sky: opener.sky, land: opener.land, skyB: opener.sky, landB: opener.land, fog: opener.sky, front: 0,
  open: null, dim: 0, hover: -1, hoverMix: 0,
  slots: items.map((_, i) => ({ slot: i, side: i % 2 ? -1 : 1, show: 1, twist: 0 })),
};
const scroll = { target: 0, value: 0 };
const pointer = { x: 0, y: 0, down: null, velocity: 0 };
let order = items.map((_, i) => i); // visible stories in station order
let mode = "list";
let kind = "all";
let current = -2; // -1 = opening, otherwise index into `order`
let busy = false;
let openIndex = -1;
let opener_el = null;
let paused = false;
let world = null;
let frame = 0;
let last = 0;

const stage = $("stage");
const step = () => stage.clientHeight * (touch.matches ? 0.95 : 1.1);

/* Rest at every station, fly in between. */
function dwell(v) {
  const i = Math.floor(v), f = clamp((v - i - 0.2) / 0.6);
  return i + f * f * f * (f * (f * 6 - 15) + 10);
}
const maxScroll = () => order.length;
function layout() {
  $("journey").style.height = `${Math.round(stage.clientHeight + maxScroll() * step())}px`;
}
const scrollFor = (n) => Math.round($("journey").offsetTop + n * step());
function go(n, duration = 1.1) {
  const from = { y: scrollY };
  gsap.killTweensOf(scroller);
  scroller.y = from.y;
  return gsap.to(scroller, {
    y: scrollFor(clamp(n, 0, maxScroll())),
    duration: reduced ? 0 : duration,
    ease: "power2.inOut",
    onUpdate: () => scrollTo(0, scroller.y),
  });
}
const scroller = { y: 0 };
for (const type of ["wheel", "touchstart"])
  addEventListener(type, () => gsap.killTweensOf(scroller), { passive: true });

function plural(n) {
  return n === 1 ? "1 příběh" : n < 5 ? `${n} příběhy` : `${n} příběhů`;
}

/* ---------- Text beside the photo ---------- */
const storyEl = $("story"), openingEl = $("opening");
let shownText = -2;
function setText(n, visible) {
  const target = visible ? n : -3;
  if (target === shownText) return;
  shownText = target;
  const el = n < 0 ? openingEl : storyEl;
  for (const other of [openingEl, storyEl]) {
    const on = visible && other === el;
    // A focused control stays readable until focus leaves it.
    other.inert = !on && !other.contains(document.activeElement);
    other.classList.toggle("is-on", on || (!on && other.contains(document.activeElement)));
  }
  if (!visible || n < 0) return;
  const s = items[order[n]];
  storyEl.dataset.side = n % 2 ? "right" : "left";
  $("story-route").textContent = `${s.from} → ${s.to}, ${s.year}`;
  $("story-name").textContent = s.name;
  $("story-quote").textContent = `„${s.quote}“`;
  $("story-open").setAttribute("aria-label", `Otevřít příběh: ${s.name}`);
}
for (const el of [openingEl, storyEl])
  el.addEventListener("focusout", () => setTimeout(() => { shownText = -9; }, 0));

function setCurrent(n) {
  if (n === current) return;
  current = n;
  document.querySelectorAll("#stations button").forEach((b, i) => {
    if (i === n) b.setAttribute("aria-current", "step");
    else b.removeAttribute("aria-current");
  });
  for (const k of [n - 1, n, n + 1, n + 2]) if (order[k] !== undefined) loadPhoto(order[k]);
  $("hint").classList.toggle("is-off", n >= 0);
}
function loadPhoto(i) {
  world?.load(i, touch.matches ? 1200 : 1800);
}

function buildStations() {
  const ol = $("stations");
  ol.replaceChildren(...order.map((i, n) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span class="sr">${n + 1}. </span><span class="label">${items[i].to}</span>`;
    b.addEventListener("click", () => go(n + 1));
    li.append(b);
    return li;
  }));
  current = -2;
}

/* ---------- List (also the reduced-motion and no-WebGL version) ---------- */
function buildList() {
  $("list").replaceChildren(...items.map((s, i) => {
    const li = document.createElement("li");
    li.dataset.kind = s.kind;
    li.hidden = kind !== "all" && s.kind !== kind;
    li.innerHTML = `<button type="button"><span class="thumb"><img loading="lazy" decoding="async" width="800" height="600" alt=""></span><span class="where"></span><strong></strong></button>`;
    const img = li.querySelector("img");
    img.src = s.photo;
    img.style.objectPosition = `${s.focal[0] * 100}% ${s.focal[1] * 100}%`;
    li.querySelector(".where").textContent = `${s.from} → ${s.to}, ${s.year}`;
    li.querySelector("strong").textContent = s.name;
    li.querySelector("button").addEventListener("click", (e) => open(i, e.currentTarget));
    return li;
  }));
}

/* ---------- Filters: photos are re-dealt to new stations ---------- */
function buildFilters() {
  const all = [{ id: "all", label: "Vše" }, ...kinds];
  $("filters").replaceChildren(...all.map(({ id, label }) => new Option(id === "all" ? "Všechny cesty" : label, id)));
  $("filters").addEventListener("change", (e) => {
    applyFilter(e.target.value);
    e.target.value = kind;
  });
}
function applyFilter(id) {
  if (id === kind || busy) return;
  kind = id;
  $("filters").value = kind;
  order = items.map((_, i) => i).filter((i) => kind === "all" || items[i].kind === kind);
  [...$("list").children].forEach((li) => { li.hidden = kind !== "all" && li.dataset.kind !== kind; });
  $("status").textContent = `Zobrazeno: ${plural(order.length)}.`;
  $("opening-count").textContent = plural(order.length);
  buildStations();
  order.forEach(loadPhoto);
  const instant = mode === "list" || reduced;
  state.slots.forEach((s, i) => {
    const n = order.indexOf(i);
    const to = n < 0 ? { show: 0 } : { show: 1, slot: n, side: n % 2 ? -1 : 1 };
    gsap.to(s, { ...to, duration: instant ? 0 : 1.1, delay: instant || n < 0 ? 0 : 0.12 + n * 0.05, ease: n < 0 ? "power2.in" : "power3.inOut", overwrite: "auto" });
  });
  gsap.to(state, { count: order.length, duration: instant ? 0 : 1.1, ease: "power2.inOut", overwrite: "auto" });
  layout();
  if (mode === "space") go(scroll.target < 0.5 ? 0 : 1, 0.9);
}

/* ---------- Detail ---------- */
const detail = $("detail"), photo = $("detail-photo"), img = $("detail-img"), page = $("page");
function fillDetail(i) {
  const s = items[i];
  detail.style.setProperty("--sky", s.sky);
  detail.style.setProperty("--paper", s.accent);
  img.src = s.photo;
  img.alt = `Ilustrační snímek: ${s.alt}`;
  img.style.objectPosition = `${s.focal[0] * 100}% ${s.focal[1] * 100}%`;
  $("detail-route").textContent = `${s.from} → ${s.to}`;
  $("detail-name").textContent = s.name;
  $("detail-quote").textContent = `„${s.quote}“`;
  $("detail-excerpt").textContent = s.excerpt;
  $("detail-facts").replaceChildren(...[["Cesta", s.mobility], ["Obor", s.field], ["Rok", s.year], ["Místo", `${s.to}, ${s.toCountry}`]].flatMap(([k, v]) => {
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v;
    return [dt, dd];
  }));
  $("detail-body").replaceChildren(...s.body.map((text) => Object.assign(document.createElement("p"), { textContent: text })));
  const n = order.indexOf(i);
  const next = items[order[(n + 1) % order.length]];
  $("detail-next").hidden = order.length < 2;
  $("next-name").textContent = next.name;
  $("detail-close").lastChild.textContent = mode === "space" ? " Zpět na cestu" : " Zpět na seznam";
  detail.scrollTop = 0;
  $("detail-text").scrollTop = 0;
}
const rectOf = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
const bits = () => detail.querySelectorAll("[data-in], .back");

function textIn(at = 0) {
  return gsap.timeline()
    .fromTo("#detail-name", { clipPath: "inset(0 0 110% 0)", yPercent: 55 }, { clipPath: "inset(-10% -10% -20% -10%)", yPercent: 0, duration: 0.9, ease: "power3.out" }, at)
    .fromTo(bits(), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.055, ease: "power3.out", clearProps: "transform" }, at + 0.08)
    .fromTo(".detail-line path", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: "power2.inOut" }, at + 0.15)
    .fromTo(".detail-line circle", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.3, ease: "power3.out" }, at + 1.05);
}
function reveal(el) {
  // Text can be skipped, the photo cannot: show everything at once.
  gsap.set(["#detail-name", ...bits(), ".detail-line path", ".detail-line circle"], { clearProps: "all" });
  el?.kill?.();
}

async function open(i, from, { push = true } = {}) {
  if (busy || openIndex >= 0) return;
  busy = true;
  opener_el = from ?? null;
  openIndex = i;
  fillDetail(i);
  if (push) history.pushState({ story: items[i].id }, "", `#pribeh/${items[i].id}`);
  detail.hidden = false;
  html.classList.add("has-detail", "hide-ui");
  page.inert = true;
  $("shell").inert = true;
  const decoded = img.decode().catch(() => {});

  if (mode === "space" && world && !reduced) {
    photo.style.visibility = "hidden";
    loadPhoto(i);
    detail.classList.add("is-clear");
    reveal();
    gsap.set(["#detail-name", ...bits()], { opacity: 0 });
    state.hover = -1;
    state.open = { index: i, mix: 0, rect: rectOf(photo) };
    wake();
    await gsap.timeline()
      .to(state, { dim: 1, duration: 0.7, ease: "power2.out" }, 0)
      .to(state.open, { mix: 1, duration: 1.15, ease: "power2.inOut" }, 0)
      .set("#detail-name", { opacity: 1 }, 0.72)
      .add(textIn(), 0.72)
      ;
    await decoded;
    // Same picture, same place: a short dissolve hides the change of sharpness.
    photo.style.visibility = "";
    await gsap.fromTo(photo, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none", clearProps: "opacity" });
    detail.classList.remove("is-clear");
  } else if (!reduced && from?.querySelector?.("img")) {
    photo.style.visibility = "hidden";
    const thumb = from.querySelector("img");
    gsap.set(["#detail-name", ...bits()], { opacity: 0 });
    gsap.fromTo(detail, { backgroundColor: "rgba(255,255,255,0)" }, { backgroundColor: items[i].sky, duration: 0.5, clearProps: "backgroundColor" });
    await fly(thumb, rectOf(thumb), rectOf(photo), i);
    await decoded;
    photo.style.visibility = "";
    $("flyer").hidden = true;
    gsap.set("#detail-name", { opacity: 1 });
    textIn();
  } else {
    photo.style.visibility = "";
    reveal();
    if (!reduced) await gsap.fromTo(detail, { opacity: 0 }, { opacity: 1, duration: 0.25 });
  }
  busy = false;
  $("detail-name").focus({ preventScroll: true });
}

function fly(sourceImg, from, to, i) {
  const f = $("flyer");
  f.src = sourceImg.src;
  f.style.objectPosition = `${items[i].focal[0] * 100}% ${items[i].focal[1] * 100}%`;
  f.hidden = false;
  return gsap.fromTo(f,
    { left: from.x, top: from.y, width: from.w, height: from.h },
    { left: to.x, top: to.y, width: to.w, height: to.h, duration: 0.85, ease: "power3.inOut" });
}

async function close({ refocus = true } = {}) {
  if (openIndex < 0 || busy) return;
  busy = true;
  const i = openIndex;
  setTimeout(() => html.classList.remove("hide-ui"), reduced ? 0 : 650);
  const top = Math.max(detail.scrollTop, $("detail-text").scrollTop);
  if (top > 4 && !reduced) await gsap.to([detail, $("detail-text")], { scrollTop: 0, duration: Math.min(0.5, 0.15 + top / 3000), ease: "power2.inOut" });

  if (mode === "space" && world && !reduced) {
    if (!state.open) state.open = { index: i, mix: 1, rect: null };
    state.open.rect = rectOf(photo);
    state.open.mix = 1;
    state.dim = 1;
    const n = order.indexOf(i);
    if (n >= 0 && Math.round(scroll.target) !== n + 1) {
      scrollTo(0, scrollFor(n + 1));
      scroll.target = scroll.value = n + 1;
    }
    tick(performance.now(), true);
    detail.classList.add("is-clear");
    photo.style.visibility = "hidden";
    await gsap.timeline()
      .to(["#detail-name", ...bits(), ".detail-line"], { opacity: 0, duration: 0.25, ease: "power2.out" }, 0)
      .to(state.open, { mix: 0, duration: 0.95, ease: "power2.inOut" }, 0.08)
      .to(state, { dim: 0, duration: 0.75, ease: "power2.inOut" }, 0.28);
    state.open = null;
  } else if (!reduced) {
    const thumb = $("list").children[i]?.querySelector("img");
    const visible = thumb && !thumb.closest("li").hidden;
    if (visible) {
      thumb.scrollIntoView({ block: "nearest", behavior: "instant" });
      const start = rectOf(photo);
      photo.style.visibility = "hidden";
      gsap.to(["#detail-name", ...bits(), ".detail-line"], { opacity: 0, duration: 0.2 });
      detail.classList.add("is-clear");
      await fly(thumb, start, rectOf(thumb), i);
      $("flyer").hidden = true;
    } else await gsap.to(detail, { opacity: 0, duration: 0.2 });
  }
  gsap.set(detail, { clearProps: "opacity,backgroundColor" });
  detail.classList.remove("is-clear");
  detail.hidden = true;
  photo.style.visibility = "";
  reveal();
  gsap.set(".detail-line", { clearProps: "all" });
  page.inert = false;
  $("shell").inert = false;
  html.classList.remove("has-detail");
  openIndex = -1;
  busy = false;
  shownText = -9;
  wake();
  if (refocus) {
    if (mode === "space") tick(performance.now(), true);
    const back = opener_el?.isConnected ? opener_el : mode === "space" ? $("story-open") : $("list").children[i]?.querySelector("button");
    (back === stage ? $("story-open") : back)?.focus({ preventScroll: true });
  }
}

async function next() {
  if (busy || openIndex < 0) return;
  const n = (order.indexOf(openIndex) + 1) % order.length;
  const target = order[n];
  await close({ refocus: false });
  if (mode === "space") await go(n + 1, n === 0 ? 1.6 : 1.25);
  if (mode === "space") { scroll.value = scroll.target = n + 1; tick(performance.now(), true); }
  history.replaceState({ story: items[target].id }, "", `#pribeh/${items[target].id}`);
  await open(target, mode === "list" ? $("list").children[target].querySelector("button") : $("story-open"), { push: false });
}
const requestClose = () => {
  if (busy || openIndex < 0) return;
  if (history.state?.story) history.back();
  else {
    history.replaceState(null, "", location.pathname + location.search);
    void close();
  }
};
const idFromHash = () => items.findIndex((s) => location.hash === `#pribeh/${s.id}`);
async function syncHistory() {
  while (busy) await new Promise((r) => setTimeout(r, 60));
  const wanted = idFromHash();
  if (wanted === openIndex) return;
  if (openIndex >= 0) await close({ refocus: wanted < 0 });
  if (wanted >= 0) {
    if (!order.includes(wanted)) applyFilter("all");
    if (mode === "space") jump(order.indexOf(wanted) + 1);
    await open(wanted, null, { push: false });
  }
}
addEventListener("popstate", syncHistory);

$("detail-close").addEventListener("click", requestClose);
$("detail-next").addEventListener("click", next);
$("story-open").addEventListener("click", (e) => current >= 0 && open(order[current], e.currentTarget));
$("begin").addEventListener("click", async () => {
  await go(1, 1.5);
  setTimeout(() => $("story-open").focus({ preventScroll: true }), 350);
});
addEventListener("keydown", (e) => {
  if (openIndex >= 0) {
    if (e.key === "Escape") { e.preventDefault(); requestClose(); }
    if (e.key === "Tab") {
      const f = [...detail.querySelectorAll("button:not([hidden])")];
      const first = f[0], end = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !f.includes(document.activeElement))) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
    }
    return;
  }
  if (e.target.closest?.("select, dialog") || mode !== "space" || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    go(Math.round(scroll.target) + (e.key === "ArrowRight" ? 1 : -1), 1);
  }
});

/* ---------- Pointer: tap opens, mouse drag travels, touch drag turns ---------- */
stage.addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = (e.clientY / innerHeight) * 2 - 1;
  const d = pointer.down;
  if (!d) {
    if (e.pointerType === "mouse") {
      const over = e.target.closest("button") ? -1 : world?.hit(e.clientX, e.clientY) ?? -1;
      setHover(over);
    }
    return;
  }
  if (e.pointerId !== d.id) return;
  const dx = e.clientX - d.x;
  if (!d.moved && Math.hypot(dx, e.clientY - d.y) > 6) {
    d.moved = true;
    stage.classList.add("is-dragging");
    setHover(-1);
  }
  if (!d.moved) return;
  if (d.type === "mouse") {
    const delta = (d.lastX - e.clientX) * 2.1;
    d.lastX = e.clientX;
    pointer.velocity = delta;
    d.time = e.timeStamp;
    scrollBy(0, delta);
  } else if (d.card >= 0) {
    const twist = clamp(dx / innerWidth, -1, 1) * 1.5;
    gsap.to(state.slots[d.card], { twist, duration: 0.15, ease: "power2.out", overwrite: "auto" });
  }
});
function setHover(i) {
  if (i === state.hover && state.hoverTarget === 1) return;
  if (i < 0) {
    state.hoverTarget = 0;
    stage.classList.remove("is-over");
    gsap.to(state, { hoverMix: 0, duration: 0.35, ease: "power2.out", overwrite: "auto", onComplete: () => { if (!state.hoverTarget) state.hover = -1; } });
  } else {
    if (state.hover !== i) state.hoverMix = 0;
    state.hover = i;
    state.hoverTarget = 1;
    stage.classList.add("is-over");
    gsap.to(state, { hoverMix: 1, duration: 0.5, ease: "power3.out", overwrite: "auto" });
  }
}
stage.addEventListener("pointerdown", (e) => {
  if (e.button || e.target.closest("button, a") || busy) return;
  gsap.killTweensOf(scroller);
  pointer.velocity = 0;
  pointer.down = { id: e.pointerId, type: e.pointerType, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false, card: world?.hit(e.clientX, e.clientY) ?? -1, time: e.timeStamp };
  if (e.pointerType === "mouse") stage.setPointerCapture(e.pointerId);
});
function release(e, cancelled) {
  const d = pointer.down;
  if (!d || e.pointerId !== d.id) return;
  pointer.down = null;
  stage.classList.remove("is-dragging");
  if (d.card >= 0) gsap.to(state.slots[d.card], { twist: 0, duration: 1.1, ease: "power3.out", overwrite: "auto" });
  if (d.type !== "mouse" || e.timeStamp - d.time > 90) pointer.velocity = 0;
  if (cancelled || d.moved || d.card < 0) return;
  const n = order.indexOf(d.card);
  if (n === current && state.spread > 0.98) open(d.card, $("story-open"));
  else go(n + 1);
}
stage.addEventListener("pointerup", (e) => release(e, false));
stage.addEventListener("pointercancel", (e) => release(e, true));
stage.addEventListener("pointerleave", () => { pointer.x = pointer.y = 0; setHover(-1); });

/* ---------- Frame ---------- */
function jump(n) {
  scrollTo(0, scrollFor(n));
  scroll.target = scroll.value = n;
  state.spread = clamp(n);
}
function tick(now, once = false) {
  if (!once) frame = 0;
  const dt = clamp((now - last) / 1000, 0.001, 0.05);
  last = now;
  if (pointer.velocity && !pointer.down) {
    scrollBy(0, pointer.velocity);
    pointer.velocity *= Math.exp(-dt * 3.6);
    if (Math.abs(pointer.velocity) < 0.4) pointer.velocity = 0;
  }
  if (openIndex < 0 || !state.open) scroll.target = clamp((scrollY - $("journey").offsetTop) / step(), 0, maxScroll());
  const before = scroll.value;
  scroll.value += (scroll.target - scroll.value) * (1 - Math.exp(-dt * 7.5));
  if (Math.abs(scroll.target - scroll.value) < 0.0004) scroll.value = scroll.target;
  const velocity = (scroll.value - before) / dt;
  state.speed += (clamp(velocity * 0.42, -1, 1) - state.speed) * (1 - Math.exp(-dt * 8));
  if (Math.abs(state.speed) < 0.0005) state.speed = 0;

  const v = dwell(scroll.value);
  state.spread = clamp(v);
  state.station = Math.max(0, v - 1);
  const quiet = paused || document.hidden ? 0 : 1;
  state.ambient += (quiet - state.ambient) * (1 - Math.exp(-dt * 4));
  state.time += dt * state.ambient;
  const ease = 1 - Math.exp(-dt * 4);
  const lean = touch.matches || paused ? [0, 0] : [pointer.x, pointer.y];
  state.lean = state.lean.map((p, i) => p + (lean[i] - p) * ease);

  const a = Math.floor(v), f = v - a;
  const tone = (n) => (n <= 0 ? opener : colours[order[Math.min(n - 1, order.length - 1)]]);
  let from = tone(a), to = tone(a + 1);
  if (state.open) from = to = colours[state.open.index];
  Object.assign(state, {
    sky: from.sky, land: from.land, skyB: to.sky, landB: to.land, front: f,
    fog: from.sky.map((c, i) => c + (to.sky[i] - c) * f),
  });

  // A filter can shorten the route while the camera is still further along.
  const nearest = Math.min(Math.round(scroll.value), order.length);
  const settled = Math.abs(v - nearest) < 0.07;
  setCurrent(nearest - 1);
  setText(nearest - 1, settled && openIndex < 0);
  world.render(state);
  if (!once && mode === "space" && !document.hidden) frame = requestAnimationFrame(tick);
}
function wake() {
  if (frame || mode !== "space" || !world || document.hidden) return;
  last = performance.now();
  frame = requestAnimationFrame(tick);
}
function sleep() {
  cancelAnimationFrame(frame);
  frame = 0;
}
document.addEventListener("visibilitychange", () => (document.hidden ? sleep() : wake()));

function resize() {
  if (!world || mode !== "space") return;
  const keep = scroll.target;
  // Phones change height when the browser bar moves; only width or a real
  // height change may move the reader.
  world.resize(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, 2));
  layout();
  if (openIndex < 0) scrollTo(0, scrollFor(keep));
  if (state.open) state.open.rect = rectOf(photo);
  wake();
}
new ResizeObserver(resize).observe(stage);

function setMode(wanted, { focus = false } = {}) {
  const value = wanted === "space" && world && !reduced ? "space" : "list";
  mode = value;
  html.dataset.mode = value;
  document.querySelectorAll("[data-mode]").forEach((b) => {
    if (b === html) return;
    b.setAttribute("aria-pressed", String(b.dataset.mode === value));
    if (b.dataset.mode === "space") b.hidden = !world || reduced;
  });
  if (value === "space") {
    resize();
    order.slice(0, 4).forEach(loadPhoto);
    setTimeout(() => items.forEach((_, i) => loadPhoto(i)), 700);
    wake();
  } else sleep();
  if (focus) scrollTo(0, 0);
}
document.querySelectorAll("button[data-mode]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.mode === mode) return;
  setMode(b.dataset.mode, { focus: true });
}));
$("pause").addEventListener("click", () => {
  paused = !paused;
  $("pause").setAttribute("aria-pressed", String(paused));
  $("pause").textContent = paused ? "Pustit vznášení" : "Zastavit vznášení";
});
media.addEventListener("change", async () => {
  reduced = media.matches || options.has("reduced");
  gsap.globalTimeline.getChildren(true, true, true).forEach((t) => t.progress(1));
  if (openIndex >= 0 && reduced) {
    state.open = null;
    state.dim = 0;
    photo.style.visibility = "";
    detail.classList.remove("is-clear");
    reveal();
  }
  setMode(reduced ? "list" : "space");
});

/* ---------- Start ---------- */
buildStations();
buildFilters();
buildList();
$("hint").textContent = touch.matches ? "Posouvej. Tahem do strany fotku natočíš." : "Posouvej nebo táhni myší.";
if (!options.has("nogl")) {
  try {
    world = createWorld($("world"), items, () => {
      world = null;
      sleep();
      state.open = null;
      photo.style.visibility = "";
      detail.classList.remove("is-clear");
      if (openIndex >= 0) reveal();
      setMode("list");
    });
  } catch (error) {
    console.warn("WebGL scéna se nespustila, zůstává seznam.", error);
  }
}
history.scrollRestoration = "manual";
setMode("space");
if (mode === "space") {
  gsap.to(state, { fan: 1, duration: 1.5, ease: "power3.out", delay: 0.1 });
  gsap.from("#opening .line > span", { yPercent: 110, duration: 0.95, stagger: 0.09, ease: "power3.out" });
}
if (idFromHash() >= 0) void syncHistory();

window.__archive = { state, scroll, jump, go, world: () => world, order: () => order, status: () => ({ mode, busy, openIndex, current, reduced }) };
