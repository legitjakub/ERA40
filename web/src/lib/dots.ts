/*
 * Spec 029 · people as dots. Every layout answers one question: where does each
 * dot stand? Shapes are filled with an even honeycomb so that a crowd reads as
 * a crowd and a number can still be read.
 */
export type Box = { x: number; y: number; w: number; h: number };
export type Spot = { x: number; y: number; r: number };
type Inside = (x: number, y: number) => boolean;

function honeycomb(box: Box, pitch: number, inside: Inside) {
  const spots: [number, number][] = [], row = pitch * 0.866;
  for (let j = 0, y = box.y + pitch / 2; y < box.y + box.h; j++, y += row)
    for (let x = box.x + (j % 2 ? pitch : pitch / 2); x < box.x + box.w; x += pitch) if (inside(x, y)) spots.push([x, y]);
  return spots;
}

/** `n` dots spread evenly over a shape, ordered left to right. */
export function fill(box: Box, n: number, inside: Inside = () => true, size = 0.4): Spot[] {
  let low = 0.8, high = Math.max(4, Math.sqrt((box.w * box.h) / n) * 1.6);
  for (let i = 0; i < 16; i++) {
    const pitch = (low + high) / 2;
    if (honeycomb(box, pitch, inside).length >= n) low = pitch; else high = pitch;
  }
  const spots = honeycomb(box, low, inside), extra = spots.length - n;
  // A few too many: leave them out evenly, never a hole in one corner.
  const kept = extra > 0 ? spots.filter((_, i) => Math.floor(((i + 1) * extra) / spots.length) === Math.floor((i * extra) / spots.length)) : spots;
  while (kept.length < n) kept.push(kept[(kept.length * 7) % Math.max(1, spots.length)] ?? [box.x, box.y]);
  return kept.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([x, y]) => ({ x, y, r: low * size }));
}

/** A shape painted once off screen; a dot stands wherever the paint is. */
export function painted(box: Box, paint: (context: CanvasRenderingContext2D) => void): Inside {
  const canvas = document.createElement("canvas");
  const width = (canvas.width = Math.max(1, Math.ceil(box.w))), height = (canvas.height = Math.max(1, Math.ceil(box.h)));
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  paint(context);
  const { data } = context.getImageData(0, 0, width, height);
  return (x, y) => {
    const i = Math.floor(x - box.x), j = Math.floor(y - box.y);
    return i >= 0 && j >= 0 && i < width && j < height && data[(j * width + i) * 4 + 3] > 127;
  };
}

/** Lines of large figures, as big as the box allows. */
export function figures(box: Box, lines: string[], family: string) {
  return painted(box, (context) => {
    context.font = `820 100px ${family}`;
    const wide = Math.max(...lines.map((line) => context.measureText(line).width));
    const size = Math.min((box.w / wide) * 100, box.h / (lines.length * 0.74 + (lines.length - 1) * 0.14));
    context.font = `820 ${size}px ${family}`;
    context.textAlign = "center";
    const cap = size * 0.72, step = size * 0.88, top = (box.h - cap - step * (lines.length - 1)) / 2;
    lines.forEach((line, i) => context.fillText(line, box.w / 2, top + cap + step * i));
  });
}

/** Rings of people round one circle. Each one stands still; only the wave goes through. */
export function wave(context: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, inner: number, reach: number, time: number, words: Pick<DOMRect, "left" | "right" | "top" | "bottom">[]) {
  context.clearRect(0, 0, W, H);
  if (reach < 0.01) return;
  const pitch = Math.max(19, Math.min(W, H) * 0.031), far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), edge = inner + (far - inner) * reach;
  context.fillStyle = "#004494";
  context.beginPath();
  for (let ring = 1, d = inner + pitch * 0.95; d < edge; ring++, d += pitch) {
    const people = Math.round((Math.PI * 2 * d) / pitch), grown = Math.min(1, (edge - d) / (pitch * 3));
    const swell = 0.5 + 0.5 * Math.sin(d / (pitch * 1.9) - time * 1.7), size = pitch * (0.1 + 0.19 * swell * swell) * grown;
    for (let k = 0; k < people; k++) {
      const a = (k / people) * Math.PI * 2 + ring * 0.37, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
      let r = size;
      // Nobody stands on a word: dots shrink away as they come near.
      for (const box of words) {
        const dx = Math.max(box.left - x, 0, x - box.right), dy = Math.max(box.top - y, 0, y - box.bottom);
        r *= Math.max(0, Math.min(1, (Math.hypot(dx, dy) - 14) / 54));
      }
      if (r < 0.4) continue;
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  context.fill();
}
