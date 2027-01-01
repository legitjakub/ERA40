import { clamp, mix } from "@/lib/motion/math";

/*
 * Spec 051 · the film folds into the paper plane that later flies between the
 * chapters, and leaves. Everything is a function of `p`, 0 (the film) to 1
 * (the scene behind it), so it goes back the way it came.
 */
type P = [number, number];
/** From here the sheet on the canvas stands for the film of the page; from here the plane shows no film any more. */
export const SHEET = 0.07, PALE = 0.72;
/** The case rises into its scene between these two. */
export const RISE = [0.66, 0.86];

const part = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const both = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
const soft = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
const along = (a: P, b: P, t: number): P => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** The plane as it is drawn everywhere (200 × 200): nose, tip of the near wing, fold, tip of the far wing, two points of the keel. */
const NOSE: P = [192, 18], NEAR: P = [8, 92], FOLD: P = [84, 122], FAR: P = [130, 182], KEEL: P = [80, 172], KEEL_BACK: P = [106, 150];
const WHITE = "#ffffff", SKY = "#cfe4f5", DEEP = "#007fc7", INK = "#0b1b33";

export function plane(section: HTMLElement, canvas: HTMLCanvasElement) {
  const behind = section.nextElementSibling as HTMLElement, ctx = canvas.getContext("2d")!;
  const one = <T extends HTMLElement>(from: HTMLElement, name: string) => from.querySelector<T>(`[data-${name}]`)!;
  const film = one(section, "film"), copy = one(section, "film-copy"), ui = one(section, "film-ui"), scrim = one(section, "scrim"), stage = one(section, "stage");
  const video = one<HTMLVideoElement>(section, "video"), poster = one<HTMLImageElement>(section, "poster");
  const hint = one(behind, "hint"), lines = [...behind.querySelectorAll<HTMLElement>("[data-title] > span > span")];
  /** The suitcase with everything in it. */
  const luggage = ["case", "things", "front"].map((name) => one(behind, name));
  let W = 0, H = 0, full = 0, below = 0, tall = false, dpr = 1;

  /** The film or its first picture, cut the way the page cuts it. */
  const print = { el: poster as HTMLVideoElement | HTMLImageElement, x: 0, y: 0, w: 0, h: 0 };
  const look = () => {
    const moving = video.readyState > 1 && video.videoWidth > 0 && getComputedStyle(video).visibility === "visible";
    const w = moving ? video.videoWidth : poster.naturalWidth, h = moving ? video.videoHeight : poster.naturalHeight, scale = Math.max(W / w, full / h);
    Object.assign(print, { el: moving ? video : poster, w: w && W / scale, h: h && full / scale, x: (w - W / scale) * 0.5, y: (h - full / scale) * 0.47 });
  };

  const trace = (points: P[]) => { ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  const paint = (points: P[], fill: string) => { trace(points); ctx.fillStyle = ctx.strokeStyle = fill; ctx.fill(); ctx.stroke(); };
  /** The film on a piece of the sheet: `from` on the flat sheet, `to` on the screen. Three points, `pick`, say how it lies. */
  const show = (from: P[], to: P[], pick = [0, 1, 2]) => {
    const [a, b, c] = pick.map((i) => from[i]), [A, B, C] = pick.map((i) => to[i]), det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1) return;
    const row = (i: 0 | 1) => {
      const x = ((B[i] - A[i]) * (c[1] - a[1]) - (C[i] - A[i]) * (b[1] - a[1])) / det, y = ((C[i] - A[i]) * (b[0] - a[0]) - (B[i] - A[i]) * (c[0] - a[0])) / det;
      return [x, y, A[i] - x * a[0] - y * a[1]];
    };
    const [xx, xy, x0] = row(0), [yx, yy, y0] = row(1);
    if (!print.w) return paint(to, INK);
    ctx.save();
    // A pixel larger than it is, so that the ground does not shine through between two pieces.
    const mx = to.reduce((sum, [x]) => sum + x, 0) / to.length, my = to.reduce((sum, [, y]) => sum + y, 0) / to.length;
    trace(to.map(([x, y]) => { const far = Math.hypot(x - mx, y - my) || 1; return [x + (x - mx) / far, y + (y - my) / far]; }));
    ctx.clip();
    ctx.transform(xx, yx, xy, yy, x0, y0);
    ctx.drawImage(print.el, print.x, print.y, print.w, print.h, -1, -1, W + 2, full + 2);
    ctx.restore();
  };
  /** Turns a point round the crease from `a` to `b`: 1 lies flat, −1 is folded over. */
  const turn = ([x, y]: P, a: P, b: P, c: number): P => {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), qx = a[0] + t * dx, qy = a[1] + t * dy;
    return [qx + (x - qx) * c, qy + (y - qy) * c];
  };

  /** The sheet: `u` runs from the tail to the nose, `v` across. It lies along the longer side of the screen. */
  const sheet = (p: number) => {
    const L = tall ? full : W, b = (tall ? W : full) / 2, tan = Math.tan(Math.PI / 8), at = (u: number, v: number): P => (tall ? [b + v, L - u] : [u, b + v]);
    const small = mix(1, tall ? 0.8 : 0.7, both(part(p, SHEET, 0.42))), lean = tall ? 0 : -0.05 * soft(part(p, 0.1, 0.5)), cos = Math.cos(lean) * small, sin = Math.sin(lean) * small;
    const cy = mix(full / 2, H * 0.515, clamp((1 - small) / 0.2));
    const place = ([x, y]: P): P => { const dx = x - W / 2, dy = y - full / 2; return [W / 2 + dx * cos - dy * sin, cy + dx * sin + dy * cos]; };
    return { L, b, tan, at, place };
  };

  /** 2 · Both corners of the nose fold in, then both wings. */
  const folding = (p: number) => {
    const { L, b, tan, at, place } = sheet(p), nose = at(L, 0), crease = (from: number, to: number) => Math.cos(Math.PI * both(part(p, from, to)));
    const wings = ([[-1, crease(0.12, 0.3), crease(0.32, 0.47), WHITE], [1, crease(0.16, 0.34), crease(0.355, 0.505), SKY]] as [number, number, number, string][]).map(([s, corner, wing, shade]) => (
      { corner, wing, shade, J: at(L - b / tan, s * b), K: at(L - b, s * b), tip: at(L, s * b), X: at(L - b, s * b * tan), C: at(L - b, 0), tail: at(0, s * b), middle: at(0, -s), inner: at(L, -s) }
    ));
    // One piece as long as it is flat, so that no seam shows in the film.
    for (const w of wings) { const flat = [w.middle, w.tail, w.corner === 1 ? w.tip : w.wing === 1 ? w.K : w.J, w.corner === 1 ? w.inner : nose]; show(flat, flat.map(place)); }
    for (const w of wings) {
      const wing = (q: P) => place(turn(q, nose, w.J, w.wing)), corner = (q: P) => wing(turn(q, nose, w.K, w.corner));
      if (w.wing > 0) {
        if (w.wing < 1) show([w.J, w.K, nose], [w.J, w.K, nose].map(wing));
        if (w.corner > -0.999) { if (w.corner < 0) paint([nose, w.K, w.tip].map(corner), w.shade); else if (w.corner < 1) show([nose, w.K, w.tip], [nose, w.K, w.tip].map(corner)); }
        else paint([nose, w.K, w.X].map(wing), w.shade);
      }
      if (w.corner <= -0.999) paint([nose, w.X, w.C].map(place), w.shade);
      if (w.wing <= 0) paint([w.J, w.K, nose].map(wing), w.shade);
    }
  };

  /** 3 · The flat dart tilts into the plane of the drawing, swings back and flies off over the shoulder of the screen. */
  const flying = (p: number) => {
    const { L, b, tan, at, place } = sheet(p), fly = part(p, 0.505, 0.985), tilt = both(part(fly, 0, 0.3)), go = part(fly, 0.24, 1), way = go * go * (1.7 - 0.7 * go);
    const scale = (Math.min(W, H) * (tall ? 1.02 : 0.86) * mix(1, 0.62, way)) / 200;
    const [a, c, e]: P[] = tall ? [[W * 0.5, H * 0.5], [W * 0.12, H * 0.86], [W * 1.45, -H * 0.12]] : [[W * 0.5, H * 0.52], [W * 0.28, H * 0.98], [W * 1.24, -H * 0.2]];
    const [x, y] = [0, 1].map((i) => (1 - way) ** 2 * a[i] + 2 * way * (1 - way) * c[i] + way * way * e[i]);
    const lean = mix(tall ? -0.5 : 0.12, -0.12, soft(part(go, 0, 0.6))) + 0.3 * Math.sin(Math.PI * part(go, 0, 0.5)), cos = Math.cos(lean) * scale, sin = Math.sin(lean) * scale;
    const drawn = ([px, py]: P): P => [x + (px - 100) * cos - (py - 100) * sin, y + (px - 100) * sin + (py - 100) * cos];
    const become = (flat: P, plan: P) => along(place(flat), drawn(plan), tilt);
    const first = (L - b / tan) / L, second = (L - b * Math.SQRT2) / L, reach = b / tan / Math.hypot(L, b), pale = part(p, 0.56, PALE);
    const nose = become(at(L, 0), NOSE), middle = become(at(0, 0), FOLD), inner = become(at(second * L, 0), along(FOLD, NOSE, second)), down = out(part(tilt, 0.35, 1));
    if (down) paint([middle, along(middle, drawn(KEEL), down), along(middle, drawn(KEEL_BACK), down)], DEEP);
    for (const [s, tip, shade] of [[1, FAR, SKY], [-1, NEAR, WHITE]] as [number, P, string][]) {
      const tail = become(at(0, s * b), tip), J = become(at(first * L, s * b), along(NOSE, tip, Math.min(1, reach + (1 - reach) * tilt))), wing = [middle, tail, J, inner];
      if (pale < 1) show([at(0, 0), at(0, s * b), at(first * L, s * b), at(second * L, 0)], wing, [0, 1, 3]);
      ctx.globalAlpha = pale;
      paint(wing, shade);
      ctx.globalAlpha = 1;
      paint([nose, J, inner], shade);
    }
  };

  return {
    measure() {
      W = section.clientWidth; H = stage.offsetHeight; full = film.offsetHeight; tall = W / H < 5 / 6;
      // Out of sight even when the bars of the browser are away.
      below = Math.max(luggage[0].offsetHeight, full - luggage[0].offsetTop) * 1.06;
      dpr = Math.min(devicePixelRatio || 1, tall ? 2 : 1.5);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(full * dpr);
      canvas.style.height = `${full}px`;
    },
    /** Draws the moment `p` and says whether the header already stands on the new scene. */
    draw(p: number) {
      const on = p > 0.001, away = part(p, 0, SHEET), flies = p >= SHEET && p < 0.985;
      // 1 · The words leave, the film stays alone.
      for (const e of [copy, ui, scrim]) e.style.opacity = on ? `${1 - away}` : "";
      copy.style.transform = on ? `translateY(${(soft(away) * 40).toFixed(1)}px)` : "";
      // Behind it the case rises and the question comes from the left, line after line.
      const low = on ? (1 - out(part(p, RISE[0], RISE[1]))) * below : 0;
      for (const e of luggage) e.style.transform = low ? `translateY(${low.toFixed(1)}px)` : "";
      luggage[1].style.zIndex = low ? "2" : ""; // moved, the things are one layer: between the lid and the front
      for (const line of lines) {
        const i = Math.min(2, [...line.parentElement!.children].indexOf(line)), left = on ? 1 - out(part(p, 0.66 + i * 0.04, 0.82 + i * 0.04)) : 0;
        line.style.transform = left ? `translateX(${(-left * (line.offsetWidth + W * 0.12)).toFixed(1)}px)` : "";
      }
      hint.style.visibility = on && p < 0.9 ? "hidden" : "";
      canvas.style.display = flies ? "block" : "";
      if (flies) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineWidth = 1;
        ctx.lineJoin = "round";
        look();
        if (p < 0.505) folding(p); else flying(p);
      }
      // The sheet has left the words of the header; on a phone its first corner does, with the logo under it.
      return tall ? p > 0.19 : p >= SHEET && sheet(p).place([W / 2, 0])[1] > 34;
    },
    clear() { for (const e of [canvas, copy, ui, scrim, hint, ...lines, ...luggage]) e.removeAttribute("style"); },
  };
}
