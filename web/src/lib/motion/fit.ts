import { gsap } from "@/lib/gsap/setup";
import table from "./advances.json";
import { covered } from "./calm";
import { chase, clamp, mix as lerp } from "./math";

/*
 * Spec 035 · type that shares one width. A line of display type is always as
 * wide as its box: every letter has its own place on the width axis, letters
 * near the pointer open and the others make room. At rest a slow swell
 * travels through the line with the scroll. The widths of the letters come
 * from a table (advances.json, Roboto Flex at 820), so the server already
 * knows how big a line will be and nothing moves when the script arrives.
 */
const AXIS = [25, 40, 58, 80, 100, 125, 151];
const TRACK = -1.6; // tracking, in the table's unit (advance at 100 px)
const WEIGHT = 820;
// In the table the 4 is a little wider than in the font: its bar would touch the next figure.
const glyphs: Record<string, number[]> = table;

function advance(char: string, width: number) {
  const g = glyphs[char] ?? glyphs.o;
  let k = 0;
  while (k < AXIS.length - 2 && width > AXIS[k + 1]) k++;
  return lerp(g[k], g[k + 1], (width - AXIS[k]) / (AXIS[k + 1] - AXIS[k])) + TRACK;
}
/** How many ems the text takes at one width of the axis. */
export const ems = (text: string, width: number) => Math.max(0.1, [...text].reduce((sum, char) => sum + advance(char, width), 0) / 100);

/** A visitor may write any letter: the ones the table does not know are measured once. */
export function learn(text: string) {
  const unknown = [...new Set(text)].filter((char) => !glyphs[char]);
  if (!unknown.length || typeof document === "undefined") return false;
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font-size:100px;font-kerning:none";
  for (const char of unknown) for (const width of AXIS) {
    const span = document.createElement("span");
    span.textContent = char;
    span.style.cssText = `display:inline-block;white-space:pre;font-variation-settings:"wdth" ${width},"wght" ${WEIGHT}`;
    probe.append(span);
  }
  document.body.append(probe);
  const widths = [...probe.children].map((span) => span.getBoundingClientRect().width);
  unknown.forEach((char, i) => { glyphs[char] = AXIS.map((_, k) => widths[i * AXIS.length + k]); });
  probe.remove();
  return true;
}

/** One pointer for every scene of the page. A finger counts only while it touches. */
export const pointer = { x: -9999, y: -9999, on: false };
const move = (event: PointerEvent) => { pointer.x = event.clientX; pointer.y = event.clientY; pointer.on = true; };
const lift = (event: PointerEvent) => { if (event.pointerType !== "mouse") pointer.on = false; };
const leave = () => { pointer.on = false; };

const lines = new Set<FitLine>();
function tick(time: number, delta: number) {
  const dt = Math.min(0.034, delta / 1000), seen: FitLine[] = [];
  // All reads first, then all writes.
  for (const line of lines) if (line.look()) seen.push(line);
  for (const line of seen) line.step(time, dt);
}
function join(line: FitLine) {
  if (!lines.size) {
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerdown", move, { passive: true });
    addEventListener("pointerup", lift);
    addEventListener("pointercancel", lift);
    document.documentElement.addEventListener("pointerleave", leave);
    gsap.ticker.add(tick);
  }
  lines.add(line);
}
function part(line: FitLine) {
  if (!lines.delete(line) || lines.size) return;
  removeEventListener("pointermove", move);
  removeEventListener("pointerdown", move);
  removeEventListener("pointerup", lift);
  removeEventListener("pointercancel", lift);
  document.documentElement.removeEventListener("pointerleave", leave);
  gsap.ticker.remove(tick);
  pointer.on = false;
}

/*
 * Every line asks for its measure and all of them are read before the first is
 * written. One by one, each line made the browser lay the whole page out again:
 * a slow phone stood still for seconds after a load.
 */
const waiting = new Set<FitLine>();
function ask(line: FitLine) {
  if (!waiting.size) queueMicrotask(settle);
  waiting.add(line);
}
/** Measures what waits right now, for whoever draws after a line in the same breath. */
export function settle() {
  const all = [...waiting];
  waiting.clear();
  for (const line of all.filter((each) => each.read())) line.write();
}
const owners = new WeakMap<Element, FitLine>();
let boxes: ResizeObserver | undefined;
/** One observer for all: its lines come in one call, so they are measured together too. */
const sizes = () => (boxes ??= new ResizeObserver((entries) => { for (const { target } of entries) { const line = owners.get(target); if (line) ask(line); } }));

export class FitLine {
  /** Where the last letter ends, in px: a short name does not reach the edge. */
  end = 0;
  width = 0;
  private font = 0;
  /** Spec 043: one headline, one cut. A word too short for its line ends sooner, its letters are not stretched. */
  private wide = 84;
  private chars: string[] = [];
  private cells: HTMLElement[] = [];
  private mid: number[] = [];
  private last: number[] = [];
  private focus = 0.2;
  private amp = 0;
  private near = 0;
  private at = 0;
  private rest = 0;
  private seen = false;
  /** The tile under the key word, and since when the line rests on the screen. */
  private tile: HTMLElement | null = null;
  private key = [0, 0];
  private margin = 0;
  private since = 0;
  private view: IntersectionObserver;
  /** The letters changed: they are placed again even when the line has kept its size. */
  private fresh = true;

  constructor(private box: HTMLElement, private row: HTMLElement, private still: boolean, private changed?: () => void) {
    row.dataset.live = "";
    this.view = new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; if (!this.seen) this.light(false); }, { rootMargin: "40px" });
    owners.set(box, this);
    sizes().observe(box);
    this.view.observe(box);
    if (!still) join(this);
  }
  /** Reads the letters React has written. */
  load() {
    this.cells = [...this.row.querySelectorAll("i")];
    this.tile = this.row.querySelector("b");
    this.key = (this.tile?.dataset.tile ?? "0 0").split(" ").map(Number);
    if (this.still) this.light(true);
    this.chars = this.cells.map((cell) => cell.textContent ?? "");
    this.mid = this.chars.map((_, i) => (i + 0.5) / this.chars.length);
    this.fresh = true;
    ask(this);
  }
  /** Only reads; tells whether there is anything to write. */
  read() {
    const width = this.box.clientWidth, font = parseFloat(getComputedStyle(this.row).fontSize);
    // A line hidden in this layout is measured once it shows.
    if (!(width > 0 && font > 0)) { this.width = 0; return false; }
    if (width === this.width && font === this.font && !this.fresh) return false;
    this.fresh = false;
    this.width = width;
    this.font = font;
    this.wide = this.row.hasAttribute("data-digits") ? 108 : 84;
    // The tile is a little wider than its word, but never touches the edge of the screen.
    const { left, right } = this.box.getBoundingClientRect();
    this.margin = Math.min(font * 0.06, Math.max(4, Math.min(left, document.documentElement.clientWidth - right) * 0.7));
    return true;
  }
  /** Only writes. */
  write() {
    this.last = [];
    this.draw();
    this.changed?.();
  }
  /** Opens the tile, or shuts it out of sight so that it opens again on the next visit. */
  private light(on: boolean) {
    if (!on) this.since = 0;
    if (this.tile || !on) this.row.toggleAttribute("data-on", on);
  }
  look() {
    if (!this.seen || !this.width || !(this.row.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true)) {
      if (this.since) this.light(false);
      return false;
    }
    const r = this.box.getBoundingClientRect(), px = (pointer.x - r.left) / r.width;
    const off = Math.max(0, r.top - pointer.y, pointer.y - r.bottom) / Math.max(60, r.height * 0.6);
    if (this.tile && !covered() && (this.since || (r.top > 0 && r.bottom < innerHeight))) {
      this.since ||= performance.now();
      if (performance.now() - this.since > 320) this.light(true);
    }
    this.near = pointer.on && px > -0.05 && px < 1.05 ? clamp(1 - off, 0, 1) : 0;
    this.at = px;
    this.rest = clamp((innerHeight - r.top) / (innerHeight + r.height), 0, 1) * 0.8 + 0.1;
    return true;
  }
  step(time: number, dt: number) {
    const k = chase(9, dt), touched = this.near > 0;
    const focus = touched ? this.at : this.rest + Math.sin(time / 2.6) * 0.16;
    this.focus = lerp(this.focus, focus, touched ? k : k * 0.35);
    this.amp = lerp(this.amp, touched ? 0.45 + this.near * 0.55 : 0.3, k);
    this.draw();
  }
  private draw() {
    if (!this.width) return;
    const target = (this.width * 100) / this.font, amp = this.still ? 0 : this.amp;
    const near = this.mid.map((m) => Math.exp(-(((m - this.focus) / 0.17) ** 2)));
    const at = (base: number, i: number) => clamp(base + 92 * amp * near[i], AXIS[0], AXIS[AXIS.length - 1]);
    // The shared base width that makes the letters fill the line exactly.
    let low = -90, high = this.wide;
    for (let k = 0; k < 18; k++) {
      const base = (low + high) / 2;
      if (this.chars.reduce((sum, char, i) => sum + advance(char, at(base, i)), 0) > target) high = base; else low = base;
    }
    // Every new width is a new font the browser has to build, so the letters
    // move in steps too small to see (about a pixel) and the fonts are used again.
    const step = this.font < 180 ? 2 : this.font < 360 ? 1 : 0.5;
    let x = 0, left = 0, right = 0;
    this.chars.forEach((char, i) => {
      if (i === this.key[0]) left = x;
      const width = at(low, i), a = advance(char, width), cell = this.cells[i];
      if (this.last[i] === undefined || Math.abs(this.last[i] - width) > step * 0.75) {
        this.last[i] = clamp(Math.round(width / step) * step, AXIS[0], AXIS[AXIS.length - 1]);
        cell.style.fontVariationSettings = `"wdth" ${this.last[i]}, "wght" ${WEIGHT}`;
      }
      // The letter stands in the middle of its place.
      cell.style.transform = `translate3d(${(((x + (a - advance(char, this.last[i])) / 2) * this.font) / 100).toFixed(1)}px, 0, 0)`;
      this.mid[i] = (x + a / 2) / target;
      x += a;
      if (i === this.key[1] - 1) right = x;
    });
    if (this.tile) {
      const pad = this.margin;
      this.tile.style.transform = `translate3d(${((left * this.font) / 100 - pad).toFixed(1)}px, 0, 0) scaleX(${(((right - left) * this.font) / 10000 + pad / 50).toFixed(4)})`;
    }
    this.end = (x * this.font) / 100;
  }
  stop() {
    part(this);
    waiting.delete(this);
    sizes().unobserve(this.box);
    this.view.disconnect();
    delete this.row.dataset.live;
    this.light(false);
    this.tile?.removeAttribute("style");
    for (const cell of this.cells) for (const name of ["transform", "font-variation-settings"]) cell.style.removeProperty(name);
  }
}
