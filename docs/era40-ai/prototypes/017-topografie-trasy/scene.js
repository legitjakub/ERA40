/* Prototyp 017 · ovládání ukázky. Měří jen při resize, ve snímku nic. */
{
  const stage = document.getElementById("stage");
  const track = document.getElementById("track");
  const canvas = document.getElementById("topo");
  const ahead = document.getElementById("routeAhead");
  const done = document.getElementById("routeDone");
  const dot = document.getElementById("dot");
  const range = document.getElementById("progress");
  const play = document.getElementById("play");
  const reduceBtn = document.getElementById("reduce");
  const addBtn = document.getElementById("addSource");
  const modeBtns = [...document.querySelectorAll("[data-mode]")].filter((b) => b.tagName === "BUTTON");
  const mq = matchMedia("(prefers-reduced-motion: reduce)");

  let mode = "route";
  let reduced = mq.matches;
  let progress = 0;
  let pts = [];
  let playing = 0;
  let seeded = false;
  let inView = false;
  new IntersectionObserver((e) => {
    inView = e[0].intersectionRatio > 0.6;
    if (inView && mode === "impact" && !seeded) { seeded = true; seedSources(); }
  }, { threshold: [0, 0.6, 1] }).observe(stage);

  const mobile = () => innerWidth < 768;
  const field = new TopoField(canvas, { mode, cell: mobile() ? 18 : 14, levels: mobile() ? 10 : 14 });

  // Samostatná geometrie pro desktop a telefon. Trasa se vyhýbá bloku textu.
  function anchors(W, H) {
    if (mobile()) {
      return [[W * 0.12, -24], [W * 0.78, H * 0.16], [W * 0.24, H * 0.34], [W * 0.72, H * 0.48], [W + 24, H * 0.56]];
    }
    return [[-24, H * 0.22], [W * 0.34, H * 0.27], [W * 0.54, H * 0.56], [W * 0.79, H * 0.4], [W + 24, H * 0.66]];
  }
  function catmull(a, n = 22) {
    const out = [];
    for (let i = 0; i < a.length - 1; i++) {
      const p0 = a[i - 1] || a[i], p1 = a[i], p2 = a[i + 1], p3 = a[i + 2] || a[i + 1];
      for (let s = 0; s < n; s++) {
        const t = s / n, t2 = t * t, t3 = t2 * t;
        const f = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        out.push({ x: f(0), y: f(1) });
      }
    }
    const last = a[a.length - 1];
    out.push({ x: last[0], y: last[1] });
    return out;
  }

  function measure() {
    const W = stage.clientWidth, H = stage.clientHeight;
    field.o.cell = mobile() ? 18 : 14;
    field.o.levels = mobile() ? 10 : 14;
    field.o.valleyWidth = mobile() ? 46 : 70;
    pts = catmull(anchors(W, H));
    const d = "M" + pts.map((p) => p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" L");
    ahead.setAttribute("d", d);
    done.setAttribute("d", d);
    field.resize();
    field.setRoute(pts);
    apply();
  }

  function apply() {
    const p = reduced ? 1 : progress;
    done.style.strokeDasharray = `${p} 1`;
    const L = ahead.getTotalLength();
    const q = ahead.getPointAtLength(L * p);
    dot.setAttribute("transform", `translate(${q.x} ${q.y})`);
    field.setProgress(p);
    range.value = Math.round(p * 1000);
  }

  function fromScroll() {
    if (playing) return;
    const r = track.getBoundingClientRect();
    const span = track.offsetHeight - innerHeight;
    progress = Math.max(0, Math.min(1, -r.top / (span || 1)));
    apply();
  }

  function scrollToProgress(p) {
    const top = track.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + p * (track.offsetHeight - innerHeight), behavior: "instant" });
  }

  function setMode(m) {
    mode = m;
    stage.dataset.mode = m;
    field.o.mode = m;
    field.o.line = "rgba(255,255,255,0.11)";
    modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    stage.querySelector(".copy-route").hidden = m !== "route";
    stage.querySelector(".copy-impact").hidden = m !== "impact";
    field.sources = [];
    seeded = false;
    if (m === "impact" && inView) { seeded = true; seedSources(); }
    field.draw();
  }

  // Tři místa návratu na konci Trasy: škola, firma, rodina.
  function seedSources() {
    [0.62, 0.78, 0.93].forEach((s, i) => {
      const q = pts[Math.round(s * (pts.length - 1))];
      setTimeout(() => field.addSource(q.x, q.y), reduced ? 0 : i * 700);
    });
  }

  function setReduced(r) {
    reduced = r;
    reduceBtn.setAttribute("aria-pressed", String(r));
    field.setReduced(r);
    play.disabled = r;
    range.disabled = r;
    apply();
  }

  // Přehrát tam a zpět (REVERSE je přesná inverze).
  play.addEventListener("click", () => {
    if (playing) return;
    const from = progress, to = progress > 0.5 ? 0 : 1, dur = 3200, t0 = performance.now();
    playing = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2; // power2.inOut
      progress = from + (to - from) * e;
      apply();
      if (t < 1) playing = requestAnimationFrame(tick);
      else { playing = 0; scrollToProgress(progress); }
    });
  });
  range.addEventListener("input", () => { progress = range.value / 1000; scrollToProgress(progress); apply(); });

  const local = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener("pointermove", (e) => {
    if (e.target.closest("button, input")) return;
    const [x, y] = local(e);
    field.pointer(x, y, e.pointerType === "mouse" || e.buttons > 0);
  });
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button, input")) return;
    const [x, y] = local(e);
    field.pointer(x, y, true);
    if (mode === "impact") field.addSource(x, y);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => stage.addEventListener(t, (e) => {
    if (t !== "pointerleave" && e.pointerType === "mouse") return;
    field.pointer(-9999, -9999, false);
  }));
  addBtn.addEventListener("click", () => {
    const q = pts[Math.round((0.55 + Math.random() * 0.4) * (pts.length - 1))];
    field.addSource(q.x, q.y);
  });

  modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  reduceBtn.addEventListener("click", () => setReduced(!reduced));
  mq.addEventListener("change", (e) => setReduced(e.matches));

  let rz = 0;
  addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(measure); });
  addEventListener("scroll", fromScroll, { passive: true });

  measure();
  setReduced(reduced);
  fromScroll();
}
