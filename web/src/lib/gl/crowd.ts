import { clamp, ease, open, program, resize, sharpness, smooth } from "./core";

/*
 * Spec 030 · the crowd on the graphics card. The page works out where each
 * person stands in each scene (lib/dots); here they fly between the scenes
 * with the scroll and never stand quite still. Each scene moves in its own way,
 * and the way says something: 86 of 100 jump, the people who came to us keep
 * landing in Czechia, the last crowd keeps walking towards one yellow dot.
 */
export type Stand = { x: number; y: number; w: number; h: number };
export type Trail = { end: number; middle: number; bend: number; thick: number };

const VERTEX = `
in vec2 aCorner; in vec4 aFrom; in vec4 aTo; in vec4 aSeed;
uniform vec2 uScreen; uniform float uTime, uMix, uFrom, uTo, uPick, uPicking; uniform vec4 uTrail; uniform vec4 uBox[7]; uniform vec3 uHand; uniform vec2 uLean;
out vec2 vAt; out float vTone, vEdge;
const float PI = 3.14159265;

float lineAt(float x) { return uTrail.y + sin(x / uScreen.x * PI * 2.1 + 0.5) * uTrail.z; }

/* Where a person stands in a scene, now: x, y, depth towards you, radius. */
vec4 stand(float scene, vec4 s, out float tone) {
  vec3 at = vec3(s.xy, 0.0); float r = s.z; tone = s.w;
  vec4 box = uBox[int(scene)]; vec2 mid = box.xy + box.zw * 0.5, from = (s.xy - mid);
  if (scene < 0.5) {
    // Nine people before a journey: each shifts from foot to foot.
    float t = uTime * 1.25 + aSeed.x * 17.0;
    at += vec3(sin(t) * r * 0.22, -abs(sin(t * 1.3)) * r * 0.34, sin(t * 0.8) * 90.0);
  } else if (scene < 1.5) {
    // The wave a stadium makes, through the figures.
    float k = sin(from.x / box.z * 7.5 + from.y / box.z * 2.4 - uTime * 2.1);
    float up = pow(max(0.0, k), 3.0);
    at.z = up * 150.0; r *= 1.0 + up * 0.18;
    float turn = uLean.x * 0.5 + sin(uTime * 0.4) * 0.16;
    at.z += from.x * sin(turn); at.x = mid.x + from.x * cos(turn);
  } else if (scene < 2.5) {
    float k = pow(max(0.0, sin(s.x / uScreen.x * 6.0 - uTime * 1.6 + aSeed.w * 1.1)), 5.0);
    at.z = k * 12.0; r *= 1.0 + k * 0.3;
    float chosen = uPicking * (abs(aSeed.w - uPick) < 0.5 ? 1.0 : 0.0);
    r *= 1.0 + chosen * (0.12 + 0.14 * sin(uTime * 5.0 - s.x * 0.05));
    tone = mix(tone, abs(aSeed.w - uPick) < 0.5 ? 0.0 : 1.0, uPicking);
  } else if (scene < 3.5) {
    // The satisfied ones jump, the others stand.
    float t = fract(uTime * 0.55 - (s.x + s.y * 0.6) / box.w * 0.34);
    float hop = s.w < 0.5 ? max(0.0, sin(t * PI * 2.4)) * step(t, 1.0 / 2.4) : 0.0;
    at.y -= hop * r * 0.85; at.z = hop * 60.0;
  } else if (scene < 4.5) {
    // Czechia lies a little on its back; someone is always just arriving.
    float lie = 0.52 + uLean.y * 0.3 + sin(uTime * 0.33) * 0.06, turn = uLean.x * 0.4 + sin(uTime * 0.27) * 0.12;
    vec2 flat2 = vec2(from.x * cos(turn) - from.y * sin(turn), from.x * sin(turn) + from.y * cos(turn));
    at = vec3(mid.x + flat2.x, mid.y + flat2.y * cos(lie), flat2.y * sin(lie));
    float t = fract(uTime * 0.11 + aSeed.x * 7.0), coming = step(aSeed.z, 0.08) * (1.0 - smoothstep(0.0, 0.62, t));
    float side = mix(-2.1, 0.35, aSeed.y); // from above and the right, never over the words
    at += vec3(cos(side) * box.z * 0.75, sin(side) * box.z * 0.5 - box.w * 0.25, 260.0) * coming * coming;
    at.z += pow(max(0.0, sin(length(from) / box.z * 12.0 - uTime * 1.7)), 4.0) * 26.0;
    r *= (1.0 - 0.25 * coming) * smoothstep(box.y - 34.0, box.y + 24.0, at.y);
  } else if (scene > 5.5) {
    // Eleven years: those who left stand above the line, those who came below it. Someone is always leaving or coming.
    float column = floor((s.x - box.x) / box.z * 11.0), away = s.w < 0.5 ? -1.0 : 1.0;
    float k = pow(max(0.0, sin(column * 0.62 - uTime * 1.7)), 4.0);
    r *= 1.0 + k * 0.32; at.z = k * 14.0;
    float t = fract(uTime * 0.16 + aSeed.y * 9.0), going = step(aSeed.z, 0.05) * smoothstep(0.35, 1.0, t);
    at.y += away * going * box.w * 0.1; r *= 1.0 - going;
    r *= 1.0 - 0.55 * uPicking * step(0.5, abs(column - uPick));
  } else {
    // s.x: place in the stream 0–1, s.y: across it −1…1. The stream keeps its shape while it flows.
    if (s.w > 1.5) { at.xy = vec2(s.x, lineAt(s.x)); r *= 0.75 + 0.5 * pow(max(0.0, sin(uTime * 2.6 - (s.x - uTrail.x) * 0.02)), 2.0); tone = 0.0; }
    else {
      float u = fract(s.x + uTime * 0.034), way = 1.0 - pow(1.0 - u, 1.0 / 1.85), x = -30.0 + way * (uTrail.x - 4.0);
      float half_ = 3.0 + uTrail.w * pow(1.0 - way, 0.85);
      at = vec3(x, lineAt(x) + s.y * half_, sin(x * 0.011 - uTime * 1.3 + s.y * 1.4) * 46.0);
      at.y += sin(uTime * 2.2 + aSeed.x * 40.0) * 1.6;
      tone = 0.0;
    }
  }
  return vec4(at, r);
}

void main() {
  float toneA, toneB;
  vec4 a = stand(uFrom, aFrom, toneA), b = stand(uTo, aTo, toneB);
  // Everyone leaves at their own moment and takes their own bend.
  float k = clamp(uMix * 1.5 - aSeed.x * 0.5, 0.0, 1.0), e = k * k * (3.0 - 2.0 * k), arc = sin(e * PI);
  vec4 p = mix(a, b, e);
  // On the way everyone is one small dot; a big one forms only where they gather.
  float grown = mix(smoothstep(0.0, 0.4, e), smoothstep(0.74, 1.0, e), smoothstep(7.0, 12.0, b.w));
  float shrunk = mix(smoothstep(0.5, 1.0, e), smoothstep(0.0, 0.26, e), smoothstep(7.0, 12.0, a.w));
  p.w = mix(a.w, b.w, b.w > a.w ? grown : shrunk);
  vec2 way = b.xy - a.xy;
  p.xy += vec2(-way.y, way.x) * arc * (aSeed.y - 0.5) * 0.7;
  p.z += arc * (120.0 + aSeed.z * 620.0);
  p.y += arc * sin(uTime * 1.1 + aSeed.x * 20.0) * 26.0;
  // A hand or a mouse parts the crowd.
  vec2 off = p.xy - uHand.xy; float d = length(off), near = max(0.0, 1.0 - d / 120.0);
  p.xy += off / max(d, 1.0) * near * near * 46.0 * uHand.z; p.z += near * near * 90.0 * uHand.z;
  float far = 1500.0, scale = far / max(200.0, far - p.z);
  vec2 centre = uScreen * 0.5, at = centre + (p.xy - centre) * scale;
  float r = p.w * scale;
  vEdge = r; vAt = aCorner * (r + 1.0); vTone = clamp(mix(toneA, toneB, e), 0.0, 1.0);
  vec2 place = at + aCorner * (r + 1.0);
  gl_Position = r < 0.12 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(place.x / uScreen.x * 2.0 - 1.0, 1.0 - place.y / uScreen.y * 2.0, 0.0, 1.0);
}`;
const FRAGMENT = `
in vec2 vAt; in float vTone, vEdge; uniform float uRatio; uniform vec3 uInk, uPale; out vec4 oTone;
void main() {
  float a = clamp((vEdge - length(vAt)) * uRatio + 0.5, 0.0, 1.0);
  if (a <= 0.0) discard;
  oTone = vec4(mix(uInk, uPale, vTone) * a, a);
}`;
const YOU = `
in vec2 aCorner; uniform vec2 uScreen; uniform vec3 uYou; out vec2 vAt;
void main() { vAt = aCorner * (uYou.z + 1.0); vec2 p = uYou.xy + vAt; gl_Position = vec4(p.x / uScreen.x * 2.0 - 1.0, 1.0 - p.y / uScreen.y * 2.0, 0.0, 1.0); }`;
const YOU_TONE = `
in vec2 vAt; uniform vec3 uYou, uInk; uniform float uRatio; out vec4 oTone;
void main() {
  float d = length(vAt), a = clamp((uYou.z - d) * uRatio + 0.5, 0.0, 1.0), ring = clamp((d - uYou.z * 0.8) * uRatio + 0.5, 0.0, 1.0);
  if (a <= 0.0) discard;
  oTone = vec4(mix(vec3(1.0, 0.929, 0.0), uInk, ring) * a, a);
}`;

export type CrowdLook = { ink: [number, number, number]; pale: [number, number, number] };
export type CrowdFrame = { at: number; pick: number | null; you: { x: number; y: number; r: number } };

/** `seeds`: per person — when they leave, their bend, a free number, their group. */
export function crowd(canvas: HTMLCanvasElement, seeds: Float32Array, look: CrowdLook) {
  const context = open(canvas, false);
  if (!context) return null;
  const gl = context, people = seeds.length / 4;
  const all = program(gl, VERTEX, FRAGMENT), one = program(gl, YOU, YOU_TONE);
  const buffer = (content: Float32Array) => { const made = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, made); gl.bufferData(gl.ARRAY_BUFFER, content, gl.STATIC_DRAW); return made; };
  const corners = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), seedBuffer = buffer(seeds);
  const boxes = new Float32Array(28);
  let scenes: WebGLBuffer[] = [], kinds: number[] = [], trail: Trail = { end: 0, middle: 0, bend: 0, thick: 0 };
  const sharp = sharpness();
  let time = 0, picking = 0, picked = 0, lost = false;
  const hand = { x: 0, y: 0, push: 0, to: 0, leanX: 0, leanY: 0, toX: 0, toY: 0 };
  const attribute = (made: ReturnType<typeof program>, name: string, from: WebGLBuffer, size: number, step: number) => {
    made.use();
    const at = made.field(name);
    if (at < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, from);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(at, step);
  };
  return {
    /** New places after a resize: one vec4 per person and scene. `how`: which way of moving each scene has. */
    place(layouts: Float32Array[], areas: Stand[], line: Trail, how = layouts.map((_, k) => k)) {
      scenes.forEach((old) => gl.deleteBuffer(old));
      scenes = layouts.map(buffer);
      kinds = how;
      areas.forEach(({ x, y, w, h }, k) => boxes.set([x, y, w, h], how[k] * 4));
      trail = line;
    },
    hand(x: number, y: number, push: number) { hand.x = x; hand.y = y; hand.to = push; },
    lean(x: number, y: number) { hand.toX = x; hand.toY = y; },
    draw({ at, pick, you }: CrowdFrame, dt: number) {
      if (lost || gl.isContextLost() || !scenes.length) return;
      time += dt;
      resize(canvas, sharp(dt));
      const W = canvas.clientWidth, H = canvas.clientHeight, ratio = canvas.width / Math.max(1, W);
      hand.push += (hand.to - hand.push) * ease(6, dt);
      hand.leanX += (hand.toX - hand.leanX) * ease(3, dt); hand.leanY += (hand.toY - hand.leanY) * ease(3, dt);
      if (pick !== null) picked = pick;
      picking += ((pick === null ? 0 : 1) - picking) * ease(7, dt);
      const k = clamp(Math.floor(at), 0, scenes.length - 2);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      attribute(all, "aCorner", corners, 2, 0); attribute(all, "aFrom", scenes[k], 4, 1); attribute(all, "aTo", scenes[k + 1], 4, 1); attribute(all, "aSeed", seedBuffer, 4, 1);
      gl.uniform2f(all.at("uScreen"), W, H); gl.uniform1f(all.at("uTime"), time); gl.uniform1f(all.at("uMix"), smooth(0.06, 0.94, at - k));
      gl.uniform1f(all.at("uFrom"), kinds[k]); gl.uniform1f(all.at("uTo"), kinds[k + 1]); gl.uniform1f(all.at("uPick"), picked); gl.uniform1f(all.at("uPicking"), picking);
      gl.uniform4f(all.at("uTrail"), trail.end, trail.middle, trail.bend, trail.thick); gl.uniform4fv(all.at("uBox"), boxes);
      gl.uniform3f(all.at("uHand"), hand.x, hand.y, hand.push); gl.uniform2f(all.at("uLean"), hand.leanX, hand.leanY);
      gl.uniform1f(all.at("uRatio"), ratio); gl.uniform3f(all.at("uInk"), ...look.ink); gl.uniform3f(all.at("uPale"), ...look.pale);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, people);
      if (you.r > 0.3) {
        for (const name of ["aFrom", "aTo", "aSeed"]) { const slot = all.field(name); if (slot >= 0) gl.disableVertexAttribArray(slot); }
        attribute(one, "aCorner", corners, 2, 0);
        gl.uniform2f(one.at("uScreen"), W, H); gl.uniform3f(one.at("uYou"), you.x, you.y, you.r * (1 + 0.09 * Math.sin(time * 3))); gl.uniform3f(one.at("uInk"), ...look.ink); gl.uniform1f(one.at("uRatio"), ratio);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    },
    lose() { lost = true; },
    stop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
export type Crowd = NonNullable<ReturnType<typeof crowd>>;
