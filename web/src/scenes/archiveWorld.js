/*
 * Spatial archive: raw WebGL2 world, no library (specs 018 and 019).
 * The DOM stays the content; this canvas only draws photos, paper, the
 * Trasa ribbon and the landscape. Every value is a pure function of the
 * state passed in, so scrolling back replays the journey exactly.
 */
const FOV = (42 * Math.PI) / 180;
export const FOCUS = 6.2; // camera distance from the active station
export const DEPTH = 8.4; // distance between stations
const SEG = 28;
const ROUTE_STEPS = 720;
const ROUTE_PER_STATION = 60;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const CAMERA = `
uniform vec3 uCam; uniform vec2 uLook; uniform vec2 uProj;
vec3 toView(vec3 w){
  w -= uCam;
  float cy=cos(uLook.x), sy=sin(uLook.x), cx=cos(uLook.y), sx=sin(uLook.y);
  w = vec3(cy*w.x + sy*w.z, w.y, -sy*w.x + cy*w.z);
  return vec3(w.x, cx*w.y - sx*w.z, sx*w.y + cx*w.z);
}
vec4 toClip(vec3 v){ return vec4(v.x*uProj.x, v.y*uProj.y, -1.0032*v.z - .16, -v.z); }`;

const CARD_VS = `#version 300 es
precision highp float;
in vec2 aPos; out vec2 vUv; out float vDist; out float vShade; out float vMix;
uniform vec2 uSize; uniform vec3 uPos; uniform vec3 uRot; uniform vec2 uBend;
uniform vec4 uRect; uniform float uMix;
${CAMERA}
void main(){
  vUv = vec2(aPos.x + .5, .5 - aPos.y);
  vec3 p = vec3(aPos * uSize, 0.);
  // Paper: one cylinder from scroll speed, one lifted corner from the pointer.
  float curl = smoothstep(.0, 1.1, aPos.x + .5 - aPos.y - .1);
  p.z += uBend.x * (.25 - aPos.y*aPos.y) * 2.4 + uBend.y * curl * curl;
  vShade = uBend.x * aPos.y * -.55 + uBend.y * curl * .12;
  float cz=cos(uRot.z), sz=sin(uRot.z); p = vec3(cz*p.x - sz*p.y, sz*p.x + cz*p.y, p.z);
  float cx=cos(uRot.x), sx=sin(uRot.x); p = vec3(p.x, cx*p.y - sx*p.z, sx*p.y + cx*p.z);
  float cy=cos(uRot.y), sy=sin(uRot.y); p = vec3(cy*p.x + sy*p.z, p.y, -sy*p.x + cy*p.z);
  vec3 v = toView(p + uPos);
  vDist = -v.z;
  vec4 clip = toClip(v);
  if (uMix > 0.) {
    // The lower edge leads and the sheet settles exactly on the DOM rect.
    float lag = (.5 + aPos.y) * .14;
    float m = clamp(uMix * 1.14 - lag, 0., 1.);
    m = m*m*(3. - 2.*m);
    vMix = m;
    vec2 ndc = clip.xy / max(clip.w, .001);
    vec2 target = uRect.xy + aPos * uRect.zw;
    gl_Position = vec4(mix(ndc, target, m), -.5, 1.);
  } else { vMix = 0.; gl_Position = clip; }
}`;

const CARD_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vDist; in float vShade; in float vMix; out vec4 o;
uniform sampler2D uTex; uniform float uReady; uniform vec3 uPaper; uniform vec3 uFog;
uniform vec2 uFogRange; uniform float uAlpha; uniform float uAspect; uniform float uImage;
uniform vec2 uFocal; uniform float uFade;
void main(){
  // Same maths as CSS object-fit: cover + object-position.
  vec2 s = uAspect > uImage ? vec2(1., uImage / uAspect) : vec2(uAspect / uImage, 1.);
  vec2 uv = vUv * s + (1. - s) * uFocal;
  vec3 c = mix(uPaper, texture(uTex, uv).rgb, uReady);
  // A white print border, gone by the time the photo fills its place.
  vec2 rim = min(vUv, 1. - vUv) * vec2(uAspect, 1.);
  float border = .026 * (1. - smoothstep(0., .6, vMix)) * step(.5, uReady);
  c = mix(vec3(.985), c, border > 0. ? smoothstep(border - .0015, border + .0015, min(rim.x, rim.y)) : 1.);
  c *= 1. + vShade * (1. - vMix);
  float fog = smoothstep(uFogRange.x, uFogRange.y, vDist) * (1. - vMix);
  c = mix(c, uFog, max(fog, uFade));
  float near = mix(smoothstep(.9, 3.1, vDist), 1., vMix);
  float a = uAlpha * near;
  o = vec4(c * a, a);
}`;

const ROUTE_VS = `#version 300 es
precision highp float;
in vec3 aPoint; in vec3 aTangent; in vec2 aSide; out float vS; out float vV; out float vDist;
uniform float uWidth;
${CAMERA}
void main(){
  vec3 v = toView(aPoint);
  vec3 tv = toView(aPoint + aTangent) - v;
  vec3 n = normalize(cross(tv, v) + vec3(0., 1e-5, 0.));
  v += n * aSide.x * uWidth;
  vS = aSide.y; vV = aSide.x; vDist = -v.z;
  gl_Position = toClip(v);
}`;

const ROUTE_FS = `#version 300 es
precision highp float;
in float vS; in float vV; in float vDist; out vec4 o;
uniform float uNow; uniform float uEnd; uniform float uAlpha; uniform vec3 uInk; uniform vec3 uFog; uniform vec2 uFogRange;
void main(){
  float edge = fwidth(vV) * 1.2;
  // Travelled = solid. Still to come = dots.
  float solid = (1. - smoothstep(.5 - edge, .5 + edge, abs(vV))) * step(vS, uNow);
  float cell = .34;
  vec2 q = vec2((fract(vS / cell) - .5) * cell / .05, vV);
  float r = length(q);
  float dots = (1. - smoothstep(.95 - fwidth(r) * 1.5, .95, r)) * step(uNow, vS);
  // Only the next stretch is known, so the dots also stay clear of the words.
  dots *= 1. - smoothstep(1.7, 3.5, vS - uNow);
  float a = max(solid, dots) * uAlpha * smoothstep(.4, 2.4, vDist) * (1. - smoothstep(uEnd - 1.5, uEnd, vS));
  a *= 1. - smoothstep(uFogRange.x + 4., uFogRange.y + 4., vDist);
  if (a < .01) discard;
  o = vec4(uInk * a, a);
}`;

const DOT_VS = `#version 300 es
precision highp float;
in vec2 aPos; out vec2 vP; uniform vec3 uPos; uniform float uR;
${CAMERA}
void main(){ vP = aPos * 2.; vec3 v = toView(uPos); v.xy += vP * uR; v.z += .08; gl_Position = toClip(v); }`;

const DOT_FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform vec3 uInk; uniform float uAlpha;
void main(){
  float r = length(vP), e = fwidth(r);
  float a = (1. - smoothstep(1. - e, 1., r)) * uAlpha;
  vec3 c = mix(vec3(1., .929, 0.), uInk, smoothstep(.7 - e, .7, r));
  o = vec4(c * a, a);
}`;

const LAND_VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos + .5; gl_Position = vec4(aPos * 2., .999, 1.); }`;

/* The light comes from the photograph in front: its blurred colours fill the
   air. Frosted ridges add depth, each with its own soft shadow and grain. */
const LAND_FS = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uAirA; uniform sampler2D uAirB; uniform vec2 uReady;
uniform vec3 uSky; uniform vec3 uLand; uniform vec3 uSkyB; uniform vec3 uLandB; uniform float uF; uniform float uT; uniform float uAspect; uniform vec2 uLean; uniform float uLow;
float ridge(float x, float k){ return sin(x*1.1 + k)*.5 + sin(x*2.3 + k*2.7)*.24 + sin(x*.47 - k)*.6; }
float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5; }
vec3 blur(sampler2D t, vec2 uv){
  vec3 c = vec3(0.);
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) c += textureLod(t, uv + vec2(x, y) * .075, 5.).rgb;
  return c / 25.;
}
vec3 air(sampler2D t, float ready, vec3 sky, vec2 uv){
  vec3 photo = blur(t, uv);
  // Keep the photo's hue, lift its light so ink text always stays readable.
  float l = dot(photo, vec3(.299, .587, .114));
  vec3 tint = clamp(.8 + (photo - l) * 2.4, 0., 1.);
  return mix(sky, mix(tint, sky, .26), ready);
}
void main(){
  float x = vUv.x * uAspect * 1.5;
  float front = mix(-.3, 1.3, uF) + ridge(x * .8 + uT * .9, 4.2) * .1;
  float fe = fwidth(vUv.y - front);
  float n = 1. - smoothstep(-fe, fe, vUv.y - front);
  vec2 uv = vec2(.5) + (vec2(vUv.x, 1. - vUv.y) - .5) * .72 + uLean * vec2(.012, -.012);
  vec3 c = n > 0. && uF > 0. ? air(uAirB, uReady.y, uSkyB, uv) : air(uAirA, uReady.x, uSky, uv);
  vec3 ground = mix(uLand, uLandB, n);
  c *= 1. - .12 * exp(-max(0., vUv.y - front) * 26.) * (1. - n) * step(.001, uF);
  c += vec3(.05) * smoothstep(.2, 1., vUv.y) * (1. - abs(vUv.x - .62));
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float h = uLow * (.44 - k*.13) + ridge(x + uT*(.55 + k*.62) + uLean.x*(.06 + k*.09), 1.7 + k*2.1) * (.05 + k*.012) + uLean.y*(.006 + k*.01);
    float d = vUv.y - h, e = fwidth(d);
    float inside = 1. - smoothstep(-e, e, d);
    c *= 1. - .13 * exp(-max(0., d) * 20.) * (1. - inside) * uLow;
    vec3 body = mix(c, mix(c, ground, .5), .5 + k * .12) + .055 * exp(d * 16.);
    c = mix(c, body, inside);
  }
  o = vec4(c + grain(gl_FragCoord.xy) * .022, 1.);
}`;

const SHADOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vDist; in float vMix; out vec4 o;
uniform float uAlpha; uniform float uSoft;
void main(){
  vec2 d = min(vUv, 1. - vUv);
  float a = smoothstep(0., uSoft, d.x) * smoothstep(0., uSoft, d.y);
  a *= a * uAlpha * smoothstep(.9, 3.1, vDist);
  o = vec4(vec3(.03, .07, .15) * a, a);
}`;

/** The Trasa as a 3D curve. Station i sits at z = -i * DEPTH. */
function controlPoints(count, stacked, short) {
  const pts = [];
  for (let i = -2; i < count + 2; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const z = -i * DEPTH;
    const x = stacked ? 0.55 : 0.7;
    pts.push([side * x, stacked ? (short ? 0.4 : -0.11) : -1.6, z]);
    pts.push([-side * (stacked ? 1.3 : 2.5), stacked ? (short ? 0.8 : 0.5) : -0.82, z - DEPTH * 0.5]);
  }
  return pts;
}

function catmull(p0, p1, p2, p3, t) {
  return [0, 1, 2].map((k) => {
    const a = p0[k], b = p1[k], c = p2[k], d = p3[k];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  });
}

export function createWorld(canvas, items, onLost) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;

  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "aPos");
    gl.bindAttribLocation(p, 1, "aPoint");
    gl.bindAttribLocation(p, 2, "aTangent");
    gl.bindAttribLocation(p, 3, "aSide");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const name = gl.getActiveUniform(p, i).name;
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const card = program(CARD_VS, CARD_FS);
  const route = program(ROUTE_VS, ROUTE_FS);
  const dot = program(DOT_VS, DOT_FS);
  const shadow = program(CARD_VS, SHADOW_FS);
  const land = program(LAND_VS, LAND_FS);

  const grid = (n) => {
    const v = [], idx = [];
    for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) v.push(x / n - 0.5, y / n - 0.5);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const a = y * (n + 1) + x;
        idx.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: idx.length };
  };
  const sheet = grid(SEG);
  const quad = grid(1);

  const routeVao = gl.createVertexArray();
  const routeBuffer = gl.createBuffer();
  let samples = [], lengths = [], stationStart = 0;

  function buildRoute(stacked, short) {
    const pts = controlPoints(items.length, stacked, short);
    samples = [];
    const per = ROUTE_PER_STATION / 2;
    for (let i = 1; i < pts.length - 2; i++)
      for (let k = 0; k < per; k++) samples.push(catmull(pts[i - 1], pts[i], pts[i + 1], pts[i + 2], k / per));
    samples.length = Math.min(samples.length, ROUTE_STEPS);
    lengths = [0];
    for (let i = 1; i < samples.length; i++)
      lengths.push(lengths[i - 1] + Math.hypot(...samples[i].map((v, k) => v - samples[i - 1][k])));
    // pts[4] is station 0; sampling starts at pts[1].
    stationStart = 3 * per;
    const data = [];
    samples.forEach((p, i) => {
      const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
      for (const side of [-1, 1])
        data.push(...p, (b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len, side, lengths[i]);
    });
    gl.bindVertexArray(routeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, routeBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.disableVertexAttribArray(0);
    [[1, 3, 0], [2, 3, 12], [3, 2, 24]].forEach(([loc, size, offset]) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, offset);
    });
    gl.bindVertexArray(null);
  }
  function routeAt(station) {
    const f = clamp(stationStart + station * ROUTE_PER_STATION, 0, samples.length - 1.001);
    const i = Math.floor(f), t = f - i;
    return { p: samples[i].map((v, k) => mix(v, samples[i + 1][k], t)), s: mix(lengths[i], lengths[i + 1], t) };
  }

  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  const cards = items.map((item) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    return { item, texture, ready: 0, loaded: false, image: 1.5, paper: hex(item.accent), quadPx: null };
  });

  async function load(index, width) {
    const c = cards[index];
    if (c.loaded) return;
    c.loaded = true;
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = c.item.photo;
      await img.decode();
      const scale = Math.min(1, width / Math.max(img.naturalWidth, img.naturalHeight));
      const bitmap = await createImageBitmap(img, {
        resizeWidth: Math.round(img.naturalWidth * scale),
        resizeHeight: Math.round(img.naturalHeight * scale),
        resizeQuality: "high",
      });
      if (gone || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, c.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      c.image = img.naturalWidth / img.naturalHeight;
      bitmap.close();
      c.fadeFrom = performance.now();
    } catch (error) {
      c.loaded = false;
      console.warn("Fotografii se nepodařilo načíst:", c.item.photo, error);
    }
  }

  let gone = false;
  const lost = (event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  const size = { w: 1, h: 1, aspect: 1, stacked: false, short: false, halfW: 1, halfH: 1 };
  function resize(w, h, dpr) {
    const stacked = w / h < 1.05;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const short = stacked && h < 640; // the words need more of a small phone
    if (stacked !== size.stacked || short !== size.short || !samples.length) buildRoute(stacked, short);
    const halfH = Math.tan(FOV / 2) * FOCUS;
    Object.assign(size, { w, h, aspect: w / h, stacked, short, halfH, halfW: (halfH * w) / h });
  }

  /** World pose of a card; `slot` is its (possibly animating) station. */
  function pose(c, slot, side, state) {
    const { halfW, halfH, stacked } = size;
    const portrait = c.item.portrait;
    let w, h, x, y;
    if (stacked) {
      // Fit between the header and the words, with room for the tilt.
      const top = halfH * (1 - (2 * 84) / size.h), bottom = halfH * (size.short ? 0.17 : -0.06);
      h = Math.min(halfW * 1.56 * 1.2, (top - bottom) * 0.9);
      w = h / 1.2;
      x = halfW * 0.06;
      y = (top + bottom) / 2 - h * 0.015;
    } else {
      h = halfH * (portrait ? 1.46 : 1.16);
      w = h * (portrait ? 0.78 : 1.38);
      const max = halfW * 0.98;
      if (w > max) { h *= max / w; w = max; }
      x = halfW * 0.43;
      y = halfH * 0.03;
      // Stay below the menu (two rows on narrower desktops), tilt included.
      const top = halfH * (1 - (2 * 84) / size.h);
      const fit = ((top - y) * 2) / 1.1;
      if (h > fit) { w *= fit / h; h = fit; }
    }
    const d = slot - state.station;
    const ahead = clamp(d, 0, 4), past = clamp(-d, 0, 1);
    // Waiting photos stand above and behind the active one, never behind the
    // words; they come down to their own side only during the flight.
    const come = smooth(0, 1, ahead), queue = Math.max(0, ahead - 1);
    x = side * mix(x, -halfW * (stacked ? 0.3 : 0.2), come);
    x += side * (queue * halfW * 0.5 + past * past * halfW * (stacked ? 1.5 : 1.35));
    y += halfH * ((stacked ? 0.95 : 1.36) * come + queue * (stacked ? 0.5 : 0.75));
    const drift = state.ambient;
    const time = state.time * 0.6 + slot * 1.9;
    let pos = [x, y + Math.sin(time) * 0.032 * drift, -slot * DEPTH];
    let rot = [
      Math.sin(time * 0.8) * 0.012 * drift,
      -side * (0.1 + ahead * 0.22 + past * 0.5),
      side * (0.012 + past * 0.1) + Math.cos(time * 0.7) * 0.006 * drift,
    ];

    // Opening: every photo fanned like prints in one hand.
    if (state.spread < 1) {
      const n = state.count;
      const u = slot - (n - 1) / 2;
      const order = n > 1 ? slot / (n - 1) : 0;
      const s = smooth(order * 0.35, 0.65 + order * 0.35, state.spread);
      const fan = state.fan;
      const k = stacked ? 0.56 : 0.5;
      const step = (stacked ? 0.06 : 0.076) * fan;
      const angle = -u * step;
      const radius = stacked ? halfH * 1.5 : halfH * 2.1;
      const cx = stacked ? 0 : halfW * (size.aspect < 1.5 ? 0.68 : 0.6);
      const cy = stacked ? halfH * 0.34 : halfH * 0.06;
      const deck = [cx - Math.sin(angle) * radius, cy - radius + Math.cos(angle) * radius - 0.05, 0.02 * slot - 0.3];
      pos = pos.map((v, i) => mix(deck[i], v, s));
      const arc = Math.sin(Math.PI * s);
      pos[1] += arc * 0.5 * (slot % 2 < 1 ? 1 : -0.7);
      pos[0] += arc * 0.5 * side;
      rot = [rot[0] * s, mix(-0.16, rot[1], s), mix(angle, rot[2], s)];
      w = mix(portrait || stacked ? w * k : w * k * 0.78, w, s);
      h = mix(h * k, h, s);
    }
    return { pos, rot, w, h, d, side };
  }

  const look = (state) => {
    const st = state.station;
    const { stacked } = size;
    return {
      cam: [Math.sin(st * Math.PI) * (stacked ? 0.12 : 0.34), Math.sin(st * Math.PI * 0.5) * 0.05, FOCUS - st * DEPTH],
      look: [state.lean[0] * 0.05, state.lean[1] * -0.035],
    };
  };

  function project(p, view) {
    let [x, y, z] = p.map((v, i) => v - view.cam[i]);
    const cy = Math.cos(view.look[0]), sy = Math.sin(view.look[0]);
    const cx = Math.cos(view.look[1]), sx = Math.sin(view.look[1]);
    [x, z] = [cy * x + sy * z, -sy * x + cy * z];
    [y, z] = [cx * y - sx * z, sx * y + cx * z];
    if (z > -0.1) return null;
    const f = 1 / Math.tan(FOV / 2);
    return [((x * f) / size.aspect / -z * 0.5 + 0.5) * size.w, (0.5 - ((y * f) / -z) * 0.5) * size.h];
  }
  function corners(q, view) {
    const out = [];
    for (const [ax, ay] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      let x = ax * q.w, y = ay * q.h, z = 0;
      const [rx, ry, rz] = q.rot;
      [x, y] = [Math.cos(rz) * x - Math.sin(rz) * y, Math.sin(rz) * x + Math.cos(rz) * y];
      [y, z] = [Math.cos(rx) * y - Math.sin(rx) * z, Math.sin(rx) * y + Math.cos(rx) * z];
      [x, z] = [Math.cos(ry) * x + Math.sin(ry) * z, -Math.sin(ry) * x + Math.cos(ry) * z];
      const point = project([x + q.pos[0], y + q.pos[1], z + q.pos[2]], view);
      if (!point) return null;
      out.push(point);
    }
    return out;
  }

  const setCamera = (u, view) => {
    const f = 1 / Math.tan(FOV / 2);
    gl.uniform3fv(u.uCam, view.cam);
    gl.uniform2fv(u.uLook, view.look);
    gl.uniform2f(u.uProj, f / size.aspect, f);
  };

  /**
   * state: station, count, spread, fan, time, ambient, lean, speed, sky, land,
   *        open {index, mix, rect}, dim, hover, slots[i] {slot, side, show, twist}
   */
  function render(state) {
    const view = look(state);
    for (const c of cards) if (c.fadeFrom) c.ready = clamp((performance.now() - c.fadeFrom) / 450);
    const fogRange = [FOCUS + 2.2, FOCUS + DEPTH * 2.7];
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.useProgram(land.p);
    [state.airA, state.airB].forEach((i, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, cards[i].texture);
      gl.uniform1i(unit ? land.u.uAirB : land.u.uAirA, unit);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(land.u.uReady, cards[state.airA].ready, cards[state.airB].ready);
    gl.uniform3fv(land.u.uSky, state.sky);
    gl.uniform3fv(land.u.uLand, state.land);
    gl.uniform3fv(land.u.uSkyB, state.skyB);
    gl.uniform3fv(land.u.uLandB, state.landB);
    gl.uniform1f(land.u.uF, state.front);
    gl.uniform1f(land.u.uT, state.station + state.spread * 0.8);
    gl.uniform1f(land.u.uAspect, size.aspect);
    gl.uniform2fv(land.u.uLean, state.lean);
    gl.uniform1f(land.u.uLow, mix(size.stacked ? 0.74 : 1, 0.0, state.dim));
    gl.bindVertexArray(quad.vao);
    gl.drawElements(gl.TRIANGLES, quad.count, gl.UNSIGNED_SHORT, 0);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    const list = cards
      .map((c, i) => {
        const s = state.slots[i];
        const q = pose(c, s.slot, s.side, state);
        q.pos[1] -= (1 - s.show) * size.halfH * 2.4;
        q.rot[2] += (1 - s.show) * 0.5 * s.side;
        q.rot[1] += s.twist;
        c.quadPx = s.show > 0.9 ? corners(q, view) : null;
        c.depth = view.cam[2] - q.pos[2];
        return { c, i, q, s };
      })
      .filter(({ c, s }) => s.show > 0.01 && c.depth > 0.3 && c.depth < FOCUS + DEPTH * 3.6)
      .sort((a, b) => b.c.depth - a.c.depth);

    gl.useProgram(card.p);
    setCamera(card.u, view);
    gl.uniform3fv(card.u.uFog, state.fog);
    gl.uniform2fv(card.u.uFogRange, fogRange);
    gl.uniform1i(card.u.uTex, 0);
    gl.bindVertexArray(sheet.vao);

    const draw = ({ c, i, q }, opened) => {
      const u = card.u;
      const m = opened ? state.open.mix : 0;
      const hover = state.hover === i ? state.hoverMix : 0;
      const scale = 1 + hover * 0.025;
      const cardDim = opened ? 0 : state.dim;
      gl.uniform1f(u.uFade, cardDim);
      gl.uniform2f(u.uBend, clamp(state.speed, -1, 1) * 0.5 * state.spread, hover * 0.34);
      gl.uniform3fv(u.uPaper, c.paper);
      gl.uniform1f(u.uAlpha, 1 - cardDim);

      // Soft shadow on the air behind, then coloured paper under the print.
      const lift = (1 - smooth(0, 0.4, m)) * (1 - cardDim);
      if (lift > 0.01) {
        gl.useProgram(shadow.p);
        setCamera(shadow.u, view);
        gl.depthMask(false);
        gl.uniform1f(shadow.u.uMix, 0);
        gl.uniform1f(shadow.u.uSoft, 0.2);
        gl.uniform1f(shadow.u.uAlpha, 0.42 * lift * (1 - smooth(FOCUS + 1, FOCUS + DEPTH * 1.6, c.depth)));
        gl.uniform2f(shadow.u.uBend, clamp(state.speed, -1, 1) * 0.5 * state.spread, hover * 0.34);
        gl.uniform2f(shadow.u.uSize, q.w * 1.2, q.h * 1.22);
        gl.uniform3f(shadow.u.uPos, q.pos[0] + 0.05, q.pos[1] - q.h * (0.055 + hover * 0.03), q.pos[2] - 0.24);
        gl.uniform3f(shadow.u.uRot, q.rot[0], q.rot[1], q.rot[2]);
        gl.drawElements(gl.TRIANGLES, sheet.count, gl.UNSIGNED_SHORT, 0);
        gl.useProgram(card.p);
      }
      const under = (1 - smooth(0, 0.35, m)) * (1 - cardDim);
      if (under > 0.01) {
        gl.depthMask(false);
        gl.uniform1f(u.uMix, 0);
        gl.uniform1f(u.uReady, 0);
        gl.uniform1f(u.uAlpha, under);
        gl.uniform2f(u.uSize, q.w * scale, q.h * scale);
        const o = 0.045 * q.h;
        gl.uniform3f(u.uPos, q.pos[0] + q.side * o, q.pos[1] - o, q.pos[2] - 0.12 - hover * 0.1);
        gl.uniform3f(u.uRot, q.rot[0], q.rot[1], q.rot[2] + q.side * 0.03);
        gl.drawElements(gl.TRIANGLES, sheet.count, gl.UNSIGNED_SHORT, 0);
        gl.uniform1f(u.uAlpha, 1 - cardDim);
      }
      gl.depthMask(c.depth > 3.2 && cardDim < 0.02);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, c.texture);
      gl.uniform1f(u.uReady, c.ready);
      gl.uniform2f(u.uSize, q.w * scale, q.h * scale);
      gl.uniform3fv(u.uPos, q.pos);
      gl.uniform3fv(u.uRot, q.rot);
      gl.uniform1f(u.uImage, c.image);
      gl.uniform2fv(u.uFocal, c.item.focal);
      gl.uniform1f(u.uMix, m);
      const r = opened ? state.open.rect : null;
      if (r) {
        gl.uniform4f(u.uRect, ((r.x + r.w / 2) / size.w) * 2 - 1, 1 - ((r.y + r.h / 2) / size.h) * 2, (r.w / size.w) * 2, (r.h / size.h) * 2);
        gl.uniform1f(u.uAspect, mix(q.w / q.h, r.w / r.h, smooth(0.1, 1, m)));
      } else gl.uniform1f(u.uAspect, q.w / q.h);
      gl.drawElements(gl.TRIANGLES, sheet.count, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);
    };

    const opened = list.find(({ i }) => state.open && state.open.index === i && state.open.mix > 0);
    for (const entry of list) if (entry !== opened) draw(entry, false);

    const alpha = smooth(0.15, 0.8, state.spread) * (1 - state.dim);
    if (alpha > 0.01) {
      const now = routeAt(state.station);
      const end = routeAt(state.count - 0.45).s;
      gl.depthMask(false);
      gl.useProgram(route.p);
      setCamera(route.u, view);
      gl.uniform1f(route.u.uWidth, size.stacked ? 0.036 : 0.05);
      gl.uniform1f(route.u.uNow, now.s);
      gl.uniform1f(route.u.uEnd, end);
      gl.uniform1f(route.u.uAlpha, alpha);
      gl.uniform3f(route.u.uInk, 0, 0.267, 0.58);
      gl.uniform2fv(route.u.uFogRange, fogRange);
      gl.bindVertexArray(routeVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, samples.length * 2);

      gl.useProgram(dot.p);
      setCamera(dot.u, view);
      gl.uniform3fv(dot.u.uPos, now.p);
      gl.uniform1f(dot.u.uR, size.stacked ? 0.085 : 0.115);
      gl.uniform3f(dot.u.uInk, 0, 0.267, 0.58);
      gl.uniform1f(dot.u.uAlpha, alpha);
      gl.bindVertexArray(quad.vao);
      gl.drawElements(gl.TRIANGLES, quad.count, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);
    }

    if (opened) {
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(card.p);
      gl.bindVertexArray(sheet.vao);
      draw(opened, true);
    }
    gl.bindVertexArray(null);
  }

  function hit(x, y) {
    let best = -1;
    cards.forEach((c, i) => {
      const q = c.quadPx;
      if (!q || c.depth < 2.4 || c.ready < 0.2) return;
      let inside = false;
      for (let a = 0, b = 3; a < 4; b = a++)
        if (q[a][1] > y !== q[b][1] > y && x < ((q[b][0] - q[a][0]) * (y - q[a][1])) / (q[b][1] - q[a][1]) + q[a][0]) inside = !inside;
      if (inside && (best < 0 || c.depth < cards[best].depth)) best = i;
    });
    return best;
  }

  return {
    size, resize, render, load, hit,
    quad: (i) => cards[i].quadPx,
    point: (state) => project(routeAt(state.station).p, look(state)),
    destroy() {
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
    ready: (i) => cards[i].ready,
  };
}
