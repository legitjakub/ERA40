/*
 * Spec 030 · the little that our WebGL scenes share. No library: two programs
 * and four matrices do not need one. Every scene keeps its words in the page
 * and has a drawing to fall back on when there is no WebGL2.
 */
export type Mat4 = Float32Array;
export type Vec3 = [number, number, number];

export function open(canvas: HTMLCanvasElement, depth: boolean) {
  return canvas.getContext("webgl2", { alpha: true, antialias: true, depth, premultipliedAlpha: true, powerPreference: "low-power" });
}

/** Throws on a driver that refuses the shader; the caller falls back. */
export function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const made = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getAttachedShaders(made)!.map((shader) => gl.getShaderInfoLog(shader)).join("\n") || gl.getProgramInfoLog(made)!);
  // Asking the driver stops the page until it answers, so each place is asked for once.
  const names = new Map<string, WebGLUniformLocation | null>(), fields = new Map<string, number>();
  return {
    use: () => gl.useProgram(made),
    at: (name: string) => {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(made, name));
      return names.get(name)!;
    },
    field: (name: string) => {
      if (!fields.has(name)) fields.set(name, gl.getAttribLocation(made, name));
      return fields.get(name)!;
    },
  };
}

/** Fits the drawing buffer to the element; true when the size changed. */
export function resize(canvas: HTMLCanvasElement, most = 2) {
  const ratio = Math.min(most, devicePixelRatio || 1), width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio);
  if (canvas.width === width && canvas.height === height) return false;
  canvas.width = width; canvas.height = height;
  return true;
}

/**
 * How sharp the drawing may be. A phone that stays under 25 frames a second
 * gets fewer pixels instead of a slower story. (30 is the iPhone's own limit
 * in low power mode, not a sign of trouble.)
 */
export function sharpness(most = 2) {
  let ratio = most, usual = 0.016, seen = 0;
  return (dt: number) => {
    usual += (dt - usual) * 0.05;
    if (++seen > 50 && usual > 0.04 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); usual = 0.016; seen = 0; }
    return ratio;
  };
}

export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
export function perspective(fov: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan(fov / 2);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec3): Vec3 => { const d = Math.hypot(...a) || 1; return [a[0] / d, a[1] / d, a[2] / d]; };
export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const z = unit(minus(eye, target)), x = unit(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
/** Moves the middle of the picture to a point of the canvas, given in −1…1. */
export function shift(m: Mat4, x: number, y: number) {
  for (let c = 0; c < 4; c++) { m[c * 4] += x * m[c * 4 + 3]; m[c * 4 + 1] += y * m[c * 4 + 3]; }
  return m;
}
/** Where a point of the scene lies on the canvas, in CSS pixels. */
export function project(m: Mat4, [x, y, z]: Vec3, width: number, height: number): [number, number] {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * width, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * height];
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The share of the way that one frame covers, the same at 60 and 120 Hz. */
export const ease = (pace: number, dt: number) => 1 - Math.exp(-pace * dt);
