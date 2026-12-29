export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** How far a value follows its goal in `dt` seconds, the same at every frame rate. */
export const chase = (rate: number, dt: number) => 1 - Math.exp(-dt * rate);
/** 192400 → "192 400" */
export const format = (n: number) => new Intl.NumberFormat("cs-CZ").format(n);
