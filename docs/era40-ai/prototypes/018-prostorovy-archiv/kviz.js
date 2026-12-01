import { LAYERS, blank, questions, result, types } from "./quiz-data.js";

const $ = (id) => document.getElementById(id);
const root = document.querySelector(".quiz");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("reduced");
const svg = (inner, box = "0 0 600 640") => `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
const DEPTH = [-120, -30, 0, 38, 26, 90];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- Piece bounds, measured once ---- */
const probe = document.createElement("div");
probe.style.cssText = "position:absolute;left:-9999px;width:600px;height:640px;visibility:hidden";
probe.setAttribute("aria-hidden", "true");
document.body.append(probe);
const bounds = new Map();
function box(type, layer) {
  const key = type + layer;
  if (!bounds.has(key)) {
    probe.innerHTML = svg(`<g>${types[type][layer]}</g>`);
    const b = probe.querySelector("g").getBBox();
    bounds.set(key, { x: b.x - 8, y: b.y - 8, w: b.width + 16, h: b.height + 16 });
  }
  return bounds.get(key);
}
const viewBox = (b) => `${b.x} ${b.y} ${b.w} ${b.h}`;

/* ---- Paper figure ---- */
const inner = $("figure-in");
function put(layer, type, animate) {
  const i = LAYERS.indexOf(layer);
  const old = inner.querySelector(`[data-layer="${layer}"]`);
  const holder = document.createElement("div");
  holder.innerHTML = svg(types[type]?.[layer] ?? "");
  const el = holder.firstChild;
  el.dataset.layer = layer;
  el.style.transform = `translateZ(${DEPTH[i]}px) scale(${1 - DEPTH[i] / 1100})`;
  old ? old.replaceWith(el) : inner.append(el);
  if (animate && !calm) el.animate([{ rotate: "y 92deg" }, { rotate: "y 0deg" }], { duration: 620, delay: i * 70, easing: "cubic-bezier(.25,1,.5,1)", fill: "backwards" });
}
function clear() {
  inner.innerHTML = "";
  const holder = document.createElement("div");
  holder.innerHTML = svg(blank);
  holder.firstChild.style.transform = "translateZ(-60px) scale(1.054)";
  holder.firstChild.dataset.layer = "blank";
  inner.append(holder.firstChild);
}
function full(type, animate) {
  clear();
  inner.querySelector('[data-layer="blank"]').remove();
  LAYERS.forEach((l) => put(l, type, animate));
}

/* ---- Depth follows the pointer, or the finger turning the cards ---- */
const tilt = { x: 0, y: 0 };
const apply = () => { inner.style.transform = `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`; };
let toX = () => {}, toY = () => {};
if (!calm) {
  toX = gsap.quickTo(tilt, "x", { duration: 0.7, ease: "power3", onUpdate: apply });
  toY = gsap.quickTo(tilt, "y", { duration: 0.7, ease: "power3", onUpdate: apply });
  const lean = (e) => { toY((e.clientX / innerWidth - 0.5) * 34); toX((0.5 - e.clientY / innerHeight) * 16); };
  addEventListener("pointermove", lean);
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => { if (e.pointerType !== "mouse") { toX(0); toY(0); } });
  document.documentElement.addEventListener("pointerleave", () => { toX(0); toY(0); });
}

/* ---- Fan of cards ---- */
const fan = $("fan");
const turn = { v: 0 };
let step = 0, active = 0, picks = [], busy = false, cards = [];
const CARD = ["#f4a7a0", "#5aa9d6", "#79bfae", "#efc75a"];
function lay() {
  const n = cards.length, w = cards[0]?.offsetWidth ?? 0;
  cards.forEach((c, i) => {
    let d = (((i - turn.v) % n) + n) % n;
    if (d > n / 2) d -= n;
    const a = Math.abs(d), near = Math.min(a, 1);
    c.style.transform = `translate3d(${(Math.sin((d / n) * Math.PI * 2) * w * 0.66).toFixed(1)}px,${(near * w * 0.07).toFixed(1)}px,${(-near * 130 - Math.max(0, a - 1) * 200).toFixed(1)}px) rotateY(${(-d * 16).toFixed(2)}deg) rotateZ(${(Math.sin((d / n) * Math.PI * 2) * 9).toFixed(2)}deg)`;
    c.style.zIndex = String(10 - Math.round(a * 4));
  });
}
function select(i, focus) {
  const n = cards.length;
  active = ((i % n) + n) % n;
  const radio = cards[active].querySelector("input");
  radio.checked = true;
  if (focus) radio.focus({ preventScroll: true });
  // Turn the short way round.
  let d = (((active - turn.v) % n) + n) % n;
  if (d > n / 2) d -= n;
  gsap.killTweensOf(turn);
  if (calm) { turn.v += d; lay(); } else gsap.to(turn, { v: turn.v + d, duration: 0.65, ease: "power3.out", onUpdate: lay });
}
function showQuestion(focus = true) {
  root.dataset.step = "ask";
  const { q, a } = questions[step];
  $("count").textContent = `${step + 1} ze ${questions.length}`;
  $("question").textContent = q;
  $("prev").textContent = step ? "Zpět" : "Na úvod";
  fan.replaceChildren(...a.map((answer, i) => {
    const label = document.createElement("label");
    label.className = "card";
    label.style.setProperty("--k", CARD[(i + step) % 4]);
    const b = box(answer.main, LAYERS[step]);
    label.innerHTML = `<input type="radio" name="answer" value="${i}"><span class="art" aria-hidden="true">${svg(types[answer.main][LAYERS[step]], viewBox(b))}</span><span class="say"></span>`;
    label.querySelector(".say").textContent = answer.text;
    label.querySelector("input").addEventListener("change", () => select(i));
    return label;
  }));
  cards = [...fan.children];
  turn.v = picks[step] ?? 0;
  select(picks[step] ?? 0);
  lay();
  if (!calm) gsap.from(cards, { yPercent: 0, opacity: 0, duration: 0.4, stagger: 0.06, ease: "power2.out", clearProps: "opacity" });
  eraProgress(step / questions.length);
  if (focus) $("question").focus({ preventScroll: true });
}
function pane(id) { for (const k of ["intro", "ask", "result"]) $(k).hidden = k !== id; }

/* Drag turns the fan; a tap on a side card brings it forward. */
let drag = null;
fan.addEventListener("pointerdown", (e) => { if (!busy) { gsap.killTweensOf(turn); drag = { x: e.clientX, v: turn.v, moved: false, id: e.pointerId }; } });
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) drag.moved = true;
  if (!drag.moved) return;
  turn.v = drag.v - dx / (cards[0].offsetWidth * 0.9);
  lay();
});
const drop = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { moved, v } = drag;
  drag = null;
  if (!moved) { select(active); return; }
  const delta = turn.v - v;
  const goal = Math.abs(delta) > 0.18 ? Math.round(v) + Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta))) : Math.round(v);
  select(goal);
  fan.addEventListener("click", (c) => { c.preventDefault(); c.stopPropagation(); }, { capture: true, once: true });
  setTimeout(() => fan.dispatchEvent(new Event("click", { cancelable: true })), 0);
};
addEventListener("pointerup", drop);
addEventListener("pointercancel", drop);

/* The chosen piece leaves its card and lands on the figure. */
async function fly(type, layer) {
  const from = cards[active].querySelector(".art svg");
  const b = box(type, layer), f = $("figure").getBoundingClientRect(), k = f.width / 600;
  const r = from.getBoundingClientRect();
  const s0 = Math.min(r.width / b.w, r.height / b.h);
  const holder = document.createElement("div");
  holder.innerHTML = svg(types[type][layer], viewBox(b));
  const piece = holder.firstChild;
  piece.classList.add("flying");
  piece.setAttribute("aria-hidden", "true");
  piece.style.cssText = `left:0;top:0;width:${b.w}px;height:${b.h}px`;
  document.body.append(piece);
  from.style.visibility = "hidden";
  const a = { x: r.left + (r.width - b.w * s0) / 2, y: r.top + (r.height - b.h * s0) / 2 };
  const z = { x: f.left + b.x * k, y: f.top + b.y * k };
  const at = (p, s, rot) => `translate(${p.x}px,${p.y}px) scale(${s}) rotate(${rot}deg)`;
  const mid = { x: (a.x + z.x) / 2, y: Math.min(a.y, z.y) - 60 };
  await piece.animate([{ transform: at(a, s0, 0) }, { transform: at(mid, Math.min(Math.max(s0, k), 1.1), -10), offset: 0.5 }, { transform: at(z, k, 0) }], { duration: 820, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }).finished.catch(() => {});
  put(layer, type);
  piece.remove();
}

$("start").addEventListener("click", () => {
  step = 0; picks = [];
  clear();
  pane("ask");
  eraRise($("layers"), LOOKS[0]);
  showQuestion();
});
const LOOKS = [["#eaf3fa", "#c9e1f2", "#9fcbe8"], ["#fdeae4", "#f8cdbf", "#f0a993"], ["#e6f3ee", "#bfe0d4", "#8fc9b7"], ["#ebeefa", "#cbd5f1", "#a3b5e4"], ["#fff0d8", "#f9dcae", "#f3bd78"], ["#eaf3fa", "#c9e1f2", "#9fcbe8"]];
const INTRO = ["#fff6d2", "#ffe873", "#ffd83a"];

$("ask").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  picks[step] = active;
  picks.length = step + 1;
  const type = questions[step].a[active].main;
  calm ? put(LAYERS[step], type) : await fly(type, LAYERS[step]);
  step++;
  busy = false;
  if (step < questions.length) {
    eraRise($("layers"), LOOKS[step]);
    showQuestion();
  } else finish(result(picks));
});
$("prev").addEventListener("click", () => {
  if (busy) return;
  if (!step) return home();
  step--;
  inner.querySelector(`[data-layer="${LAYERS[step]}"]`)?.remove();
  eraRise($("layers"), LOOKS[step]);
  showQuestion();
});
function home() {
  root.dataset.step = "intro";
  pane("intro");
  full("spojovatel", true);
  eraRise($("layers"), INTRO, true);
  eraProgress(0);
  $("start").focus({ preventScroll: true });
}

let winner = null, file = null;
function finish(type) {
  winner = type;
  const t = types[type];
  root.dataset.step = "result";
  pane("result");
  eraRise($("layers"), t.look);
  eraProgress(1);
  full(type, true);
  $("name").textContent = t.name;
  $("tag").textContent = t.tag;
  $("text").textContent = t.text;
  $("saved").textContent = "PNG s průhledným pozadím. Obrázek vzniká jen ve tvém prohlížeči.";
  $("name").focus({ preventScroll: true });
  if (!calm) gsap.fromTo("#name", { fontVariationSettings: '"wght" 840, "wdth" 25' }, { fontVariationSettings: '"wght" 840, "wdth" 56', duration: 1, ease: "power3.out", clearProps: "fontVariationSettings" });
  file = null;
  $("share").hidden = true;
  sticker(type).then((blob) => {
    if (winner !== type) return;
    file = new File([blob], `erasmak-${type}.png`, { type: "image/png" });
    $("share").hidden = !navigator.canShare?.({ files: [file] });
  }).catch(() => { $("saved").textContent = "Samolepku se nepovedlo připravit. Zkus kvíz projít znovu."; });
}
$("again").addEventListener("click", () => $("start").click());

/* ---- Transparent sticker ---- */
async function sticker(type) {
  const W = 1080, H = 1350, t = types[type];
  const art = document.createElement("canvas");
  art.width = W; art.height = H;
  const c = art.getContext("2d");
  const markup = svg(LAYERS.map((l) => t[l]).join("")).replace("<svg ", '<svg width="960" height="1024" ');
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    c.drawImage(img, 60, 34, 960, 1024);
  } finally { URL.revokeObjectURL(url); }
  await document.fonts.load('840 100px "Roboto Flex"', t.name + t.tag);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.translate(W / 2, 1098);
  c.rotate(-0.045);
  let size = 132;
  const font = (w, s, stretch) => { c.font = `${w} ${s}px "Roboto Flex"`; if ("fontStretch" in c) c.fontStretch = stretch; };
  do { font(840, size, "condensed"); size -= 4; } while (c.measureText(t.name).width > 840);
  const w = c.measureText(t.name).width + 110;
  c.fillStyle = "#004494";
  c.fillRect(-w / 2, -82, w, 164);
  c.fillStyle = "#fff";
  c.fillText(t.name, 0, 6);
  let small = 40;
  do { font(600, small, "normal"); small -= 1; } while (c.measureText(t.tag).width > 880);
  const tw = c.measureText(t.tag).width + 64;
  c.fillStyle = "#ffed00";
  c.fillRect(-tw / 2, 74, tw, 84);
  c.fillStyle = "#0b1b33";
  c.fillText(t.tag, 0, 118);

  const cut = document.createElement("canvas");
  cut.width = W; cut.height = H;
  const s = cut.getContext("2d");
  s.drawImage(art, 0, 0);
  s.globalCompositeOperation = "source-in";
  s.fillStyle = "#fff";
  s.fillRect(0, 0, W, H);
  const out = document.createElement("canvas");
  out.width = W; out.height = H;
  const o = out.getContext("2d");
  for (let i = 0; i < 48; i++) o.drawImage(cut, Math.cos((i / 48) * Math.PI * 2) * 18, Math.sin((i / 48) * Math.PI * 2) * 18);
  o.drawImage(art, 0, 0);
  return new Promise((ok, no) => out.toBlob((b) => (b ? ok(b) : no(new Error("png"))), "image/png"));
}
$("save").addEventListener("click", async () => {
  const blob = file ?? (await sticker(winner).catch(() => null));
  if (!blob) { $("saved").textContent = "Samolepku se nepovedlo připravit. Zkus to prosím znovu."; return; }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `erasmak-${winner}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  $("saved").textContent = "Samolepka se stahuje.";
});
$("share").addEventListener("click", async () => {
  try { await navigator.share({ files: [file], title: types[winner].name, text: `Jsem ${types[winner].name}. Jaký jsi Erasmák?` }); } catch (e) {
    if (e.name !== "AbortError") $("saved").textContent = "Sdílení se nepovedlo. Samolepku si můžeš stáhnout.";
  }
});

new ResizeObserver(() => cards.length && lay()).observe(fan);
eraRise($("layers"), INTRO, true);
full("spojovatel", true);
eraProgress(0);
window.__quiz = { finish, sticker, select };
