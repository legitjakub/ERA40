import { gsap } from "@/lib/gsap/setup";
import { CALM, calm } from "@/lib/motion/calm";
import { chase, clamp, mix, smooth } from "@/lib/motion/math";

/** The layout of Tale.module.css where the picture stands above the words. */
const upright = "(max-width: 767px), (max-aspect-ratio: 1/1)";
/** In heights of the stage: how long a word opens and how long the part then stands. On a phone one swipe is one part. The heights of `.tale` add up to the same. */
const paces = { desk: { lead: 0.05, open: 0.95, rest: 0.6 }, hand: { lead: 0, open: 1, rest: 0 } };

type Box = { x0: number; y0: number; x1: number; y1: number; small: number };
const out = (k: number) => 1 - (1 - k) ** 3;

/**
 * Spec 044 · a word opens. The key word of a part stands on a tile in the
 * colour of the next part; with the scroll the tile grows into the whole
 * screen, the word grows with it across the screen and leaves upwards, and
 * the picture and the sentence of the next part come in.
 */
export function openWords(host: HTMLElement, change: (part: number) => void) {
  const stage = host.querySelector<HTMLElement>("[data-stage]")!, parts = [...stage.querySelectorAll<HTMLElement>("[data-part]")];
  const words = parts.map((part) => part.querySelector<HTMLElement>("[data-word]")), giants = parts.map((part) => part.querySelector<HTMLElement>("[data-giant]"));
  const movers = parts.map((part) => [...part.querySelectorAll<HTMLElement>("[data-in]")]);
  const layout = matchMedia(upright);
  let pace = paces.desk, step = 0;
  let W = 0, H = 0, boxes: (Box | null)[] = [], downs: number[][] = [], at = -1, p = 0, drawn = NaN;
  // The parts lie on top of each other, so the stage alone tells the header its colour.
  const heads = parts.map((part) => part.dataset.head!);
  parts.forEach((part) => part.removeAttribute("data-head"));
  host.dataset.live = "";

  const opened = (i: number) => (i ? clamp((p - pace.lead - (i - 1) * step) / pace.open) : 1);
  const rest = (i: number) => (i ? pace.lead + (i - 1) * step + pace.open + pace.rest * 0.35 : 0);
  /** `down` is how far a line waits under the edge of the screen. */
  const from: Record<string, (left: number, down: number) => string> = {
    left: (left) => `${-104 * left}% 0`, right: (left) => `${104 * left}% 0`,
    top: (left) => `0 ${-104 * left}%`, bottom: (left, down) => `0 ${(down * left).toFixed(1)}px`,
  };

  const measure = () => {
    pace = layout.matches ? paces.hand : paces.desk;
    step = pace.open + pace.rest;
    W = stage.clientWidth;
    H = stage.clientHeight;
    for (const mover of movers.flat()) mover.style.translate = "";
    const base = stage.getBoundingClientRect();
    downs = movers.map((group) => group.map((mover) => H - mover.getBoundingClientRect().top + base.top + 12));
    boxes = parts.map((_, i) => {
      const word = words[i - 1], giant = giants[i];
      if (!word || !giant) return null;
      const r = word.getBoundingClientRect(), size = parseFloat(getComputedStyle(word).fontSize);
      giant.style.fontSize = "100px";
      const big = Math.min((88 * W) / giant.offsetWidth, H * 0.56);
      giant.style.fontSize = `${big.toFixed(1)}px`;
      return { x0: r.left - base.left, y0: r.top - base.top, x1: r.right - base.left, y1: r.bottom - base.top, small: size / big };
    });
    drawn = NaN;
  };

  const draw = () => {
    if (p === drawn) return;
    drawn = p;
    let now = 0;
    for (let i = 1; i < parts.length; i++) {
      const o = opened(i), box = boxes[i], part = parts[i], giant = giants[i];
      if (o > 0.43) now = i;
      part.style.setProperty("--tile", smooth(0.86, 1, o).toFixed(3));
      if (!box || !giant) continue;
      if (o <= 0) { part.style.clipPath = "inset(50%)"; giant.style.visibility = "hidden"; continue; }
      if (o >= 1) part.style.clipPath = "";
      else {
        // The corners leave one after another, so the edges lean as the window grows.
        const tilt = (box.y1 - box.y0) * 0.035, k = [0, 0.07, 0.12, 0.03].map((late) => smooth(late, late + 0.42, o));
        const corners = [[box.x0, box.y0 + tilt, 0, 0], [box.x1, box.y0, W, 0], [box.x1, box.y1, W, H], [box.x0, box.y1 - tilt, 0, H]];
        part.style.clipPath = `polygon(${corners.map(([x, y, X, Y], c) => `${mix(x, X, k[c]).toFixed(1)}px ${mix(y, Y, k[c]).toFixed(1)}px`).join(", ")})`;
      }
      const g = smooth(0, 0.5, o), u = clamp((o - 0.52) / 0.27) ** 2;
      const x = mix((box.x0 + box.x1) / 2, W / 2, g), y = mix((box.y0 + box.y1) / 2, H / 2, g) - u * H * 1.1;
      giant.style.visibility = u >= 1 ? "hidden" : "visible";
      giant.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${(box.small ** (1 - g)).toFixed(4)})`;
      movers[i].forEach((mover, n) => {
        const left = 1 - out(clamp((o - 0.66 - n * 0.03) / (0.34 - n * 0.03)));
        mover.style.translate = left > 0 ? from[mover.dataset.in!](left, downs[i][n]) : "";
      });
    }
    if (now !== at) {
      at = now;
      stage.dataset.head = heads[now];
      parts.forEach((part, i) => part.toggleAttribute("data-now", i === now));
      change(now);
    }
  };

  const goal = () => clamp(-host.getBoundingClientRect().top / H, 0, host.offsetHeight / H - 1);
  const tick = (_: number, delta: number) => {
    const to = goal();
    const dt = Math.min(0.05, delta / 1000), next = Math.abs(to - p) < 0.0004 ? to : mix(p, to, chase(11, dt));
    p = Math.abs(to - p) > 2.5 ? to : layout.matches ? calm(p, next, to, dt, CALM.word) : next;
    draw();
  };
  const go = (i: number, behavior: ScrollBehavior) => scrollTo({ top: scrollY + host.getBoundingClientRect().top + rest(i) * H, behavior });
  // The keyboard reaches a part that has not opened yet: the scroll goes there first.
  const focus = (event: FocusEvent) => {
    const i = parts.findIndex((part) => part.contains(event.target as Node));
    if (i >= 0 && opened(i) < 1 || opened(i + 1) > 0 && i < parts.length - 1) go(i, "instant");
  };
  const click = (event: MouseEvent) => {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-to]");
    if (!link || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    go(Number(link.dataset.to), "smooth");
  };
  measure();
  p = goal();
  draw();
  const room = new ResizeObserver(measure);
  room.observe(stage);
  document.fonts.addEventListener("loadingdone", measure);
  host.addEventListener("focusin", focus);
  host.addEventListener("click", click);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    room.disconnect();
    document.fonts.removeEventListener("loadingdone", measure);
    host.removeEventListener("focusin", focus);
    host.removeEventListener("click", click);
    delete host.dataset.live;
    parts.forEach((part, i) => { part.dataset.head = heads[i]; });
    for (const element of [...parts, ...giants, ...movers.flat()]) element?.removeAttribute("style");
  };
}
