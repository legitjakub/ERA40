const $ = (id) => document.getElementById(id);
const form = $("form"), letter = $("letter"), post = $("post");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(location.search).has("reduced");
const LOOKS = {
  pribeh: ["#fdeae4", "#f8cdbf", "#f0a993"],
  vyjet: ["#eaf3fa", "#c9e1f2", "#9fcbe8"],
  organizace: ["#e6f3ee", "#bfe0d4", "#8fc9b7"],
};
const val = (n) => form.elements[n].value.trim();
let path = "pribeh", sending = false;

function write() {
  const set = (id, text, empty) => { $(id).textContent = text || empty; $(id).classList.toggle("is-empty", !text); };
  set("l-from", path === "pribeh" ? val("from") : path === "vyjet" ? "Česko" : "Česko", "Odkud");
  set("l-to", path === "pribeh" ? val("to") : path === "vyjet" ? val("destination") : "Evropa", "Kam");
  set("l-year", path === "pribeh" ? val("year") : "2027", "Rok");
  set("l-text", path === "pribeh" ? val("story") : path === "organizace" ? [val("organisation"), val("message")].filter(Boolean).join("\n") : "Chci vyjet.", path === "pribeh" ? "Co z cesty pokračuje dnes?" : "Co chystáš?");
  set("l-name", val("name"), "Jméno");
}
function choose(next, instant) {
  path = LOOKS[next] ? next : "pribeh";
  form.elements.path.value = path;
  form.querySelectorAll("[data-for]").forEach((el) => { el.hidden = el.dataset.for !== path; });
  clearErrors();
  eraRise($("layers"), LOOKS[path], instant);
  write();
  if (!instant && !calm) gsap.fromTo(letter, { rotationY: 0 }, { rotationY: 360, duration: 1.1, ease: "power3.inOut", onComplete: () => gsap.set(letter, { rotationY: 0 }) });
}

/* ---- Validation, same rules and wording as the real form ---- */
function fail(input, text) {
  const id = input.id + "-error";
  let el = $(id);
  if (!el) {
    el = document.createElement("span");
    el.id = id;
    el.className = "error";
    input.closest(".field").append(el);
  }
  el.textContent = text;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", id);
}
function pass(input) {
  $(input.id + "-error")?.remove();
  input.removeAttribute("aria-invalid");
  input.removeAttribute("aria-describedby");
}
const clearErrors = () => form.querySelectorAll("[aria-invalid]").forEach(pass);
function check() {
  clearErrors();
  for (const input of form.querySelectorAll("[data-need]")) {
    if (input.closest("[hidden]")) continue;
    const v = input.value.trim();
    const ok = input.type === "checkbox" ? input.checked : input.name === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) : input.name === "story" ? v.length >= 20 : !!v;
    if (!ok) fail(input, input.dataset.need);
  }
  const year = val("year");
  if (path === "pribeh" && year && (!/^\d{4}$/.test(year) || +year < 1987 || +year > new Date().getFullYear())) fail(form.elements.year, "Rok mezi 1987 a dneškem.");
  const first = form.querySelector("[aria-invalid]");
  first?.focus();
  return !first;
}

/* ---- Paper answers the hand ---- */
let rx = () => {}, ry = () => {};
if (!calm) {
  gsap.set(letter, { rotationX: 0, rotationY: 0, rotation: -2.5 });
  const lean = { x: 0, y: 0 };
  const apply = () => { post.style.perspectiveOrigin = `${50 + lean.y}% ${50 + lean.x}%`; };
  rx = gsap.quickTo(lean, "x", { duration: 0.8, ease: "power3", onUpdate: apply });
  ry = gsap.quickTo(lean, "y", { duration: 0.8, ease: "power3", onUpdate: apply });
  const base = { f1: 14, f3: -18 };
  gsap.set(".f1", { rotationX: -base.f1 });
  gsap.set(".f3", { rotationX: -base.f3 });
  addEventListener("pointermove", (e) => {
    if (sending) return;
    ry((e.clientX / innerWidth - 0.5) * 90);
    rx((e.clientY / innerHeight - 0.5) * 90);
  });
  // Each keystroke presses the sheet a little.
  form.addEventListener("input", () => { if (!sending) gsap.fromTo(letter, { z: -22 }, { z: 0, duration: 0.5, ease: "power3.out", overwrite: "auto" }); });
}

function flight() {
  return new Promise((done) => {
    const r = letter.getBoundingClientRect();
    const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2;
    const W = innerWidth, H = innerHeight;
    const d = `M${x0} ${y0}C${x0 - W * 0.1} ${y0 + H * 0.34} ${x0 - W * 0.5} ${y0 + H * 0.16} ${W * 0.34} ${H * 0.52}S${W * 0.62} ${H * 0.1} ${W + 260} ${H * 0.16}`;
    const line = $("wake").firstElementChild;
    $("wake").setAttribute("viewBox", `0 0 ${W} ${H}`);
    line.setAttribute("d", d);
    const len = line.getTotalLength();
    line.style.strokeDasharray = `0 ${len}`;
    line.style.visibility = "hidden";
    post.classList.add("is-flying");
    const fly = { t: 0, gone: 0 };
    const tl = gsap.timeline({ onComplete: done, defaults: { ease: "power2.inOut" } });
    tl.to(letter, { z: 40, rotationX: 18, rotation: 0, duration: 0.45 })
      .to(".f3", { rotationX: 179, duration: 0.6 }, 0.25)
      .to(".f3", { "--shade": 0.1, duration: 0.3, yoyo: true, repeat: 1 }, 0.25)
      .to(".f1", { rotationX: -178, z: 2, duration: 0.6 }, 0.62)
      .to(".f1", { "--shade": 0.1, duration: 0.3, yoyo: true, repeat: 1 }, 0.62)
      .set(line, { visibility: "visible" }, 1.3)
      .to(letter, { scale: 0.42, duration: 0.9 }, 1.15)
      .to(fly, {
        t: 1, duration: 1.7, ease: "power2.in",
        onUpdate() {
          const p = line.getPointAtLength(len * fly.t), q = line.getPointAtLength(Math.min(len, len * fly.t + 4));
          const a = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
          gsap.set(letter, { x: p.x - x0, y: p.y - y0, rotation: Math.abs(a) > 90 ? a - Math.sign(a) * 180 : a, rotationY: Math.sin(fly.t * Math.PI * 2) * 38 });
          line.style.strokeDasharray = `${len * fly.t} ${len}`;
        },
      }, 1.3)
      .fromTo(fly, { gone: 0 }, {
        gone: 1, duration: 0.6, ease: "power1.in",
        onUpdate() { line.style.strokeDasharray = `0 ${len * fly.gone} ${len * (1 - fly.gone)} ${len}`; },
        onComplete() { line.style.visibility = "hidden"; },
      });
  });
}
function finish() {
  form.hidden = true;
  $("done").hidden = false;
  eraRise($("layers"), ["#fff6d2", "#ffe873", "#ffd83a"]);
  scrollTo(0, 0);
  $("done-title").focus({ preventScroll: true });
}
form.addEventListener("submit", async (e) => {
  e.preventDefault(); // prototype: nothing is stored or sent
  if (sending || !check()) return;
  sending = true;
  $("send").disabled = true;
  if (!calm) {
    // On a phone the letter sits above the button, possibly out of view.
    const r = letter.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight) {
      letter.scrollIntoView({ block: "center", behavior: "smooth" });
      await new Promise((ok) => setTimeout(ok, 650));
    }
    await flight();
  }
  finish();
});
$("again").addEventListener("click", () => {
  form.reset();
  form.hidden = false;
  $("done").hidden = true;
  $("send").disabled = false;
  post.classList.remove("is-flying");
  $("wake").firstElementChild.removeAttribute("d");
  sending = false;
  if (!calm) {
    gsap.killTweensOf([letter, ".fold"]);
    gsap.set(letter, { x: 0, y: 0, z: 0, scale: 1, rotationX: 0, rotationY: 0, rotation: -2.5 });
    gsap.set(".f1", { rotationX: -14, z: 0, "--shade": 0 });
    gsap.set(".f3", { rotationX: 18, "--shade": 0 });
  }
  choose("pribeh", true);
  scrollTo(0, 0);
  form.elements.path[0].focus({ preventScroll: true });
});
form.addEventListener("input", (e) => { write(); if (e.target.getAttribute("aria-invalid")) pass(e.target); });
form.addEventListener("change", (e) => {
  if (e.target.name !== "path") return;
  history.replaceState(null, "", "#" + e.target.value);
  choose(e.target.value);
});
addEventListener("hashchange", () => choose(location.hash.slice(1)));
choose(location.hash.slice(1), true);
