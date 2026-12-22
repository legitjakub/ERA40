import { cityAt, countries, destinations, nameAt, takesPart, type City, type CountryCode } from "@/content/erasmus-countries";
import { clamp, ease, lookAt, mix, multiply, open, perspective, program, project, resize, sharpness, shift, smooth, type Mat4, type Vec3 } from "./core";

/*
 * Spec 030 · Europe as a relief. A country rises when it joins Erasmus and
 * keeps growing: its height is the number of years it has taken part. The
 * camera flies with the scroll; people travel over the borders all the time.
 */
type Shape = { rings: number[][]; tris: number[] };
export type Mesh = { rest: Shape; lands: Record<CountryCode, Shape> };
export type Scene = { at: number; year: number; travel: number; lean: number; tip: number; yaw: number };
type Tone = Vec3;

const FOV = 0.5, YEAR = 1.18, BASE = 5;
const BLUE: Tone = [0, 0.267, 0.58], WHITE: Tone = [1, 1, 1], YELLOW: Tone = [1, 0.929, 0], GOAL: Tone = [0.42, 0.62, 0.86], SKY: Tone = [0.812, 0.898, 0.961];
const home = cityAt.praha, HOME = countries.findIndex(({ code }) => code === "cz");

/** Target x and y on the map, units across the slot, pitch and turn in degrees. */
const wide: [number, number, number, number, number][] = [
  [-150, 80, 660, 46, -18],
  [-30, -70, 800, 49, 15],
  [-4, 36, 560, 38, -16],
  [70, 10, 780, 45, 18],
  [34, 108, 680, 40, -16],
  [-130, -6, 680, 42, 19],
  [0, -4, 880, 54, -4],
  [-120, 74, 620, 42, -15],
  [-112, 104, 684, 44, 13],
];
const deg = Math.PI / 180;

const LAND = `
in vec2 aAt; in vec2 aOut; in vec2 aKind; in float aLand;
uniform mat4 uView; uniform vec4 uLand[36]; uniform float uEdge;
out vec4 vTone;
void main() {
  vec4 land = uLand[int(aLand)];
  vec2 at = aAt * 0.1;
  float kind = aKind.x, up = aKind.y;
  vec3 tone = land.rgb;
  float z = land.a * up;
  if (kind == 1.0) tone *= mix(vec3(0.66, 0.70, 0.80), vec3(0.86, 0.88, 0.93), 0.5 + 0.5 * dot(aOut, normalize(vec2(-0.5, 0.85))));
  if (kind >= 2.0) { at -= aOut * uEdge * (kind - 2.0); z += 0.12; tone = mix(tone, vec3(0.812, 0.898, 0.961), 0.62); }
  float alpha = 1.0;
  if (aLand < 0.5) {
    // The rest of the continent fades out before the drawing ends.
    tone = mix(vec3(0.812, 0.898, 0.961), vec3(1.0), 0.46);
    alpha = (1.0 - smoothstep(360.0, 500.0, abs(at.x))) * smoothstep(-490.0, -330.0, at.y) * (1.0 - smoothstep(280.0, 420.0, at.y));
  }
  vTone = vec4(tone * alpha, alpha);
  gl_Position = uView * vec4(at.x, -at.y, z, 1.0);
}`;
const FLAT = `in vec4 vTone; out vec4 oTone; void main() { oTone = vTone; }`;

const LINE = `
in vec4 aAt; in vec4 aNext;
uniform mat4 uView; uniform vec2 uScreen; uniform float uWide;
out float vWay;
void main() {
  vec4 a = uView * vec4(aAt.xyz, 1.0), b = uView * vec4(aNext.xyz, 1.0);
  vec2 way = (b.xy / b.w - a.xy / a.w) * uScreen;
  vec2 side = length(way) > 0.0001 ? normalize(vec2(-way.y, way.x)) : vec2(0.0);
  a.xy += side * aNext.w * uWide / uScreen * a.w;
  vWay = aAt.w;
  gl_Position = a;
}`;
const LINE_TONE = `in float vWay; uniform float uDrawn; uniform vec4 uTone; out vec4 oTone;
void main() { if (vWay > uDrawn) discard; oTone = vec4(uTone.rgb * uTone.a, uTone.a); }`;

const DOT = `
in vec4 aSpot;
uniform mat4 uView; uniform float uRatio;
out float vSize;
void main() {
  gl_Position = uView * vec4(aSpot.xyz, 1.0);
  gl_Position.z -= 0.002 * gl_Position.w;
  vSize = aSpot.w * uRatio;
  gl_PointSize = vSize;
}`;
const DOT_TONE = `in float vSize; uniform vec3 uFill; uniform vec3 uRing; uniform float uLine; out vec4 oTone;
void main() {
  float d = length(gl_PointCoord - 0.5) * vSize, r = vSize * 0.5 - 0.6;
  float inside = 1.0 - smoothstep(r - 0.7, r + 0.7, d);
  if (inside <= 0.0) discard;
  oTone = vec4(mix(uFill, uRing, smoothstep(r - uLine - 0.7, r - uLine + 0.7, d)) * inside, inside);
}`;

function build(mesh: Mesh) {
  const shapes = [mesh.rest, ...countries.map(({ code }) => mesh.lands[code])];
  // Malta and Liechtenstein are smaller than a pixel: they stand as round pillars.
  for (const code of ["mt", "li"] as const) {
    const [x, y] = nameAt[code], n = 14;
    shapes[countries.findIndex((country) => country.code === code) + 1] = {
      rings: [Array.from({ length: n }, (_, k) => [Math.round((x + Math.cos((k / n) * 6.2832) * 4) * 10), Math.round((y - Math.sin((k / n) * 6.2832) * 4) * 10)]).flat()],
      tris: Array.from({ length: n - 2 }, (_, k) => [0, k + 1, k + 2]).flat(),
    };
  }
  const bytes: number[] = [], index: number[] = [];
  let count = 0;
  const put = (x: number, y: number, nx: number, ny: number, kind: number, up: number, land: number) => { bytes.push(x, y, Math.round(nx * 127), Math.round(ny * 127), kind, up, land); return count++; };
  shapes.forEach(({ rings, tris }, land) => {
    const from = count;
    for (const ring of rings) for (let i = 0; i < ring.length; i += 2) put(ring[i], ring[i + 1], 0, 0, 0, 1, land);
    for (const i of tris) index.push(from + i);
    if (!land) return;
    for (const ring of rings) {
      const n = ring.length / 2, at = (i: number) => [ring[((i + n) % n) * 2], ring[((i + n) % n) * 2 + 1]];
      const out = (i: number) => { const [ax, ay] = at(i), [bx, by] = at(i + 1), d = Math.hypot(bx - ax, by - ay) || 1; return [(ay - by) / d, (bx - ax) / d]; };
      const rim: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const [ax, ay] = at(i), [bx, by] = at(i + 1), [nx, ny] = out(i), [px, py] = out(i - 1);
        const a = put(ax, ay, nx, ny, 1, 0, land), b = put(bx, by, nx, ny, 1, 0, land), c = put(bx, by, nx, ny, 1, 1, land), d = put(ax, ay, nx, ny, 1, 1, land);
        index.push(a, b, c, a, c, d);
        const mx = nx + px, my = ny + py, m = Math.hypot(mx, my) || 1;
        rim.push([put(ax, ay, mx / m, my / m, 2, 1, land), put(ax, ay, mx / m, my / m, 3, 1, land)]);
      }
      rim.forEach(([a, b], i) => { const [c, d] = rim[(i + 1) % n]; index.push(a, c, d, a, d, b); });
    }
  });
  const data = new ArrayBuffer(count * 12), view = new DataView(data);
  for (let i = 0; i < count; i++) {
    const k = i * 7;
    view.setInt16(i * 12, bytes[k], true); view.setInt16(i * 12 + 2, bytes[k + 1], true);
    view.setInt8(i * 12 + 4, bytes[k + 2]); view.setInt8(i * 12 + 5, bytes[k + 3]);
    view.setUint8(i * 12 + 6, bytes[k + 4]); view.setUint8(i * 12 + 7, bytes[k + 5]);
    view.setUint8(i * 12 + 8, bytes[k + 6]);
  }
  // For the pointer: triangles of every country, in map units.
  const pick = shapes.slice(1).map(({ rings, tris }) => { const flat = rings.flat(); return Float32Array.from(tris.flatMap((i) => [flat[i * 2] / 10, flat[i * 2 + 1] / 10])); });
  return { data, index: new Uint32Array(index), pick };
}

/** One point of a journey: bent to one side on the map and lifted over it. */
function along(a: Vec3, b: Vec3, bend: number, u: number): Vec3 {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy), k = 2 * u * (1 - u);
  return [a[0] + dx * u + dy * bend * k, a[1] + dy * u - dx * bend * k, mix(a[2], b[2], u) + far * 0.62 * k];
}
const BEND = 0.34, PARTS = 40;

export function relief(canvas: HTMLCanvasElement, mesh: Mesh) {
  const context = open(canvas, true);
  if (!context) return null;
  const gl = context;
  const land = program(gl, LAND, FLAT), line = program(gl, LINE, LINE_TONE), dot = program(gl, DOT, DOT_TONE);
  const { data, index, pick } = build(mesh);
  const array = () => { const made = gl.createVertexArray(); gl.bindVertexArray(made); return made; };
  const buffer = (target: number, content: AllowSharedBufferSource | number, use: number) => { const made = gl.createBuffer(); gl.bindBuffer(target, made); gl.bufferData(target, content as AllowSharedBufferSource, use); return made; };
  const link = (name: ReturnType<typeof program>, fields: [string, number, number, number, number][]) => {
    name.use();
    for (const [field, size, type, stride, offset] of fields) {
      const at = name.field(field);
      if (at < 0) continue;
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, type, field === "aOut", stride, offset);
    }
  };
  const lands = array();
  buffer(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  buffer(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  link(land, [["aAt", 2, gl.SHORT, 12, 0], ["aOut", 2, gl.BYTE, 12, 4], ["aKind", 2, gl.UNSIGNED_BYTE, 12, 6], ["aLand", 1, gl.UNSIGNED_BYTE, 12, 8]]);
  const lines = array(), strip = new Float32Array(10 * PARTS * 6 * 8), stripBuffer = buffer(gl.ARRAY_BUFFER, strip.byteLength, gl.DYNAMIC_DRAW);
  link(line, [["aAt", 4, gl.FLOAT, 32, 0], ["aNext", 4, gl.FLOAT, 32, 16]]);
  const dots = array(), MOST = 160, spots = new Float32Array(MOST * 4), dotBuffer = buffer(gl.ARRAY_BUFFER, spots.byteLength, gl.DYNAMIC_DRAW);
  link(dot, [["aSpot", 4, gl.FLOAT, 16, 0]]);
  gl.bindVertexArray(null);

  // Every country has a height with a little spring in it, and a colour.
  const state = countries.map((country) => ({ country, height: 0, speed: 0, inside: false, joined: -9, tone: [...WHITE] as Tone, far: Math.hypot(nameAt[country.code][0] + 120, nameAt[country.code][1] - 20) }));
  const uniform = new Float32Array(36 * 4), sharp = sharpness();
  const small = canvas.clientWidth < 720;
  const walkers = Array.from({ length: small ? 56 : 96 }, (_, i) => ({ from: 0, to: 0, u: 1, pace: 0.2, bend: i % 2 ? BEND : -BEND, wait: (i * 0.37) % 3 }));
  let view: Mat4 = new Float32Array(16), eye: Vec3 = [0, 0, 1], time = 0, started = false, set = -1, drawn = 0, lost = false;

  const top = (i: number): number => state[i].height;
  const placeOf = (city: City, code: CountryCode): Vec3 => [cityAt[city][0], -cityAt[city][1], top(countries.findIndex((country) => country.code === code))];

  function camera(scene: Scene, slot: { x: number; y: number; w: number; h: number }, W: number, H: number) {
    const k = clamp(Math.floor(scene.at), 0, wide.length - 2), f = scene.at - k, t = smooth(0.04, 0.96, f), a = wide[k], b = wide[k + 1];
    const [x, y, span, pitch, yaw] = a.map((v, i) => mix(v, b[i], t));
    const lift = 1 + 0.16 * Math.sin(Math.PI * clamp(f));
    const p = (pitch + 1.6 * Math.sin(time * 0.31) + scene.tip * 5) * deg, w = (yaw + 4.2 * Math.sin(time * 0.23) + scene.lean * 9 + scene.yaw) * deg;
    // The span fits the slot across; a low slot is filled by its height.
    const perPixel = Math.max((span * lift * (slot.h > slot.w * 0.8 ? (scene.at > 6.5 ? 1.08 : 0.9) : 1)) / slot.w, (span * lift * 0.86 * Math.sin(p)) / slot.h);
    const far = (perPixel * H) / (2 * Math.tan(FOV / 2));
    const target: Vec3 = [x, -y, 8];
    eye = [target[0] + far * Math.sin(w) * Math.cos(p), target[1] - far * Math.cos(w) * Math.cos(p), target[2] + far * Math.sin(p)];
    const lens = shift(perspective(FOV, W / H, far * 0.2, far * 4), ((slot.x + slot.w / 2) / W) * 2 - 1, 1 - ((slot.y + slot.h / 2) / H) * 2);
    view = multiply(lens, lookAt(eye, target, [0, 0, 1]));
    return perPixel;
  }

  function grow(scene: Scene, dt: number) {
    const year = Math.floor(scene.year + 0.001), goals = scene.travel >= 0 ? destinations[scene.travel].trips.map(({ code }) => code) : null;
    state.forEach((one, i) => {
      const { country } = one, inside = takesPart(country, year), isGoal = goals?.includes(country.code), isHome = i === HOME;
      if (inside && !one.inside && started && !goals) one.joined = time;
      one.inside = inside;
      let years = 0;
      for (let y = country.since; y <= year; y++) if (takesPart(country, y)) years++;
      const swell = 1.5 * Math.sin(time * 1.5 - one.far * 0.02);
      const target = goals ? (isGoal ? 17 + swell : isHome ? 22 + swell : 1.5) : inside ? BASE + years * YEAR + swell : 0.4;
      if (!started) one.height = target;
      // A spring: the country jumps up a little higher and settles.
      const steps = Math.max(1, Math.ceil(dt / 0.012)), h = dt / steps;
      for (let s = 0; s < steps; s++) { one.speed += ((target - one.height) * 62 - one.speed * 8.4) * h; one.height += one.speed * h; }
      one.height = Math.max(0.2, one.height);
      const since = time - one.joined, belongs = goals ? (isGoal ? GOAL : isHome ? BLUE : WHITE) : inside ? BLUE : WHITE;
      // Yellow is "now"; it turns blue through white, never through green.
      const flash = !goals && inside && since < 1.25 ? (since < 0.72 ? YELLOW : WHITE) : belongs, pace = ease(since < 1.25 ? 12 : 6, dt);
      for (let c = 0; c < 3; c++) { one.tone[c] = started ? mix(one.tone[c], flash[c], pace) : flash[c]; uniform[(i + 1) * 4 + c] = one.tone[c]; }
      uniform[(i + 1) * 4 + 3] = one.height;
    });
    uniform.set([...SKY, 0], 0);
  }

  function people(scene: Scene, dt: number) {
    let n = 0;
    const put = ([x, y, z]: Vec3, size: number) => { if (n < MOST) { spots.set([x, y, z, size], n * 4); n++; } };
    if (scene.travel >= 0) {
      const trips = destinations[scene.travel].trips, from = placeOf("praha", "cz");
      if (drawn > 0.4) for (const { city, code } of trips) {
        const to = placeOf(city, code), far = Math.hypot(to[0] - from[0], to[1] - from[1]), pace = 1 / (3 + far / 90);
        for (let i = 0; i < 9; i++) {
          const u = (time * pace + i / 9) % 1, back = u > 0.5, k = back ? (u - 0.5) * 2 : u * 2;
          put(back ? along(to, from, BEND, k) : along(from, to, BEND, k), small ? 9 : 11);
        }
      }
      return n;
    }
    const inside = state.flatMap((one, i) => (one.inside && time - one.joined > 0.5 ? [i] : []));
    if (inside.length < 2) return 0;
    // More countries, more people on the way: two for every one of them.
    walkers.slice(0, Math.min(walkers.length, inside.length * 3)).forEach((one, i) => {
      if (one.wait > 0) { one.wait -= dt; return; }
      one.u += dt * one.pace;
      if (one.u >= 1) {
        const last = state[one.to]?.inside ? one.to : inside[(i * 7) % inside.length];
        let next = inside[Math.floor(Math.random() * inside.length)];
        if (next === last) next = inside[(inside.indexOf(next) + 1) % inside.length];
        one.from = last; one.to = next; one.u = 0; one.wait = Math.random() * 0.5;
        const [ax, ay] = nameAt[state[last].country.code], [bx, by] = nameAt[state[next].country.code];
        one.pace = 1 / (1.4 + Math.hypot(ax - bx, ay - by) / 105);
        return;
      }
      const spot = (k: number): Vec3 => [nameAt[state[k].country.code][0], -nameAt[state[k].country.code][1], top(k)];
      const u = one.u * one.u * (3 - 2 * one.u);
      put(along(spot(one.from), spot(one.to), one.bend, u), (small ? 10 : 12) * Math.min(1, Math.min(one.u, 1 - one.u) * 9));
    });
    return n;
  }

  function journeys(scene: Scene) {
    const trips = destinations[scene.travel].trips, from = placeOf("praha", "cz");
    let k = 0;
    const put = (at: Vec3, next: Vec3, way: number, side: number) => { strip.set([...at, way, ...next, side], k); k += 8; };
    for (const back of [true, false]) for (const { city, code } of trips) {
      const to = placeOf(city, code), a = back ? to : from, b = back ? from : to;
      for (let i = 0; i < PARTS; i++) {
        const u = i / PARTS, v = (i + 1) / PARTS, p = along(a, b, BEND, u), q = along(a, b, BEND, v), r = along(a, b, BEND, v + 1 / PARTS);
        put(p, q, u, 1); put(p, q, u, -1); put(q, r, v, 1); put(q, r, v, 1); put(p, q, u, -1); put(q, r, v, -1);
      }
    }
    return trips.length * PARTS * 6;
  }

  return {
    /** Draws one frame. `slot`: the part of the canvas that belongs to the map, in CSS pixels. */
    draw(scene: Scene, slot: { x: number; y: number; w: number; h: number }, dt: number) {
      if (lost || gl.isContextLost()) return;
      time += dt;
      resize(canvas, sharp(dt));
      const W = canvas.clientWidth, H = canvas.clientHeight, ratio = canvas.width / Math.max(1, W);
      if (!W || !H) return;
      grow(scene, dt);
      if (scene.travel !== set) { if (scene.travel < 0 || set < 0) drawn = 0; else drawn = Math.min(drawn, 0.12); set = scene.travel; }
      if (set >= 0) drawn = Math.min(1.02, drawn + dt * 0.95);
      const perPixel = camera(scene, slot, W, H);
      started = true;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(lands);
      land.use();
      gl.uniformMatrix4fv(land.at("uView"), false, view);
      gl.uniform4fv(land.at("uLand"), uniform);
      gl.uniform1f(land.at("uEdge"), perPixel * 1.15);
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_INT, 0);
      if (set >= 0) {
        const count = journeys(scene);
        gl.bindVertexArray(lines);
        gl.bindBuffer(gl.ARRAY_BUFFER, stripBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, strip);
        line.use();
        gl.uniformMatrix4fv(line.at("uView"), false, view);
        gl.uniform2f(line.at("uScreen"), canvas.width, canvas.height);
        gl.uniform1f(line.at("uWide"), 1.4 * ratio); gl.uniform1f(line.at("uDrawn"), clamp((drawn - 0.55) / 0.45)); gl.uniform4f(line.at("uTone"), ...BLUE, 0.4);
        gl.drawArrays(gl.TRIANGLES, 0, count);
        gl.uniform1f(line.at("uWide"), 3 * ratio); gl.uniform1f(line.at("uDrawn"), clamp(drawn / 0.6)); gl.uniform4f(line.at("uTone"), ...BLUE, 1);
        gl.drawArrays(gl.TRIANGLES, count, count);
      }
      gl.bindVertexArray(dots);
      dot.use();
      gl.bindBuffer(gl.ARRAY_BUFFER, dotBuffer);
      gl.uniformMatrix4fv(dot.at("uView"), false, view);
      gl.uniform1f(dot.at("uRatio"), ratio);
      const n = people(scene, dt);
      if (n) {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, spots.subarray(0, n * 4));
        gl.uniform3f(dot.at("uFill"), ...(set >= 0 ? BLUE : WHITE)); gl.uniform3f(dot.at("uRing"), ...(set >= 0 ? WHITE : BLUE)); gl.uniform1f(dot.at("uLine"), 1.7 * ratio);
        gl.drawArrays(gl.POINTS, 0, n);
      }
      // Prague: white while it waits, yellow once Czechia is in. Stops of the journeys are white.
      const marks: [Vec3, number, Tone][] = [[placeOf("praha", "cz"), 15 + 1.6 * Math.sin(time * 2.4), scene.year >= 1998 ? YELLOW : WHITE]];
      if (set >= 0) destinations[set].trips.forEach(({ city, code }) => marks.push([placeOf(city, code), 13, WHITE]));
      for (const [at, size, fill] of marks.reverse()) {
        spots.set([...at, size], 0);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, spots.subarray(0, 4));
        gl.uniform3f(dot.at("uFill"), ...fill); gl.uniform3f(dot.at("uRing"), ...BLUE); gl.uniform1f(dot.at("uLine"), 2.6 * ratio);
        gl.drawArrays(gl.POINTS, 0, 1);
      }
      gl.bindVertexArray(null);
    },
    /** Where a city or a country's name stands now, in CSS pixels. */
    city: (city: City, code: CountryCode) => project(view, placeOf(city, code), canvas.clientWidth, canvas.clientHeight),
    name: (code: CountryCode) => project(view, [nameAt[code][0], -nameAt[code][1], top(countries.findIndex((country) => country.code === code))], canvas.clientWidth, canvas.clientHeight),
    /** Which country lies under the pointer: the highest top that the ray meets first. */
    under(px: number, py: number): CountryCode | null {
      const W = canvas.clientWidth, H = canvas.clientHeight, sx = (px / W) * 2 - 1, sy = 1 - (py / H) * 2;
      let best = Infinity, found: CountryCode | null = null;
      state.forEach(({ country, height }, i) => {
        // Solve the projection for the point of the plane z = height behind this pixel.
        const row = (r: number, s: number) => [view[r] - s * view[3], view[4 + r] - s * view[7], (view[8 + r] - s * view[11]) * height + view[12 + r] - s * view[15]];
        const [a, b, c] = row(0, sx), [d, e, f] = row(1, sy), det = a * e - b * d;
        if (Math.abs(det) < 1e-9) return;
        const x = (b * f - c * e) / det, y = (c * d - a * f) / det, far = Math.hypot(x - eye[0], y - eye[1], height - eye[2]);
        if (far >= best) return;
        const tris = pick[i], my = -y;
        for (let k = 0; k < tris.length; k += 6) {
          const side = (p: number, q: number) => (tris[q] - tris[p]) * (my - tris[p + 1]) - (tris[q + 1] - tris[p + 1]) * (x - tris[p]);
          const s1 = side(k, k + 2), s2 = side(k + 2, k + 4), s3 = side(k + 4, k);
          if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) { best = far; found = country.code; return; }
        }
      });
      return found;
    },
    lose() { lost = true; },
    stop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
export type Relief = NonNullable<ReturnType<typeof relief>>;
