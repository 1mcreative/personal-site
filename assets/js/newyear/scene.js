// The 3D scene, in one WebGL2 canvas and three passes:
// 1. the room and the Earth, 2. fireworks, 3. thick letters in front.
// Everything is measured in CSS pixels: x right, y down, z towards the viewer.
import { landMask } from "./land.js";

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr, uCam, uNight;
uniform vec3 uBurstAt[3], uBurstCol[3];
out vec4 o;
vec2 px(){ return vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr; }
vec3 toLight(vec3 c){ return pow(c, vec3(2.2)); }
vec3 toScreen(vec3 c){ c = c / (1. + max(c - .8, 0.) * .7); return pow(max(c, 0.), vec3(1. / 2.2)); }
// One key light from the upper left, a softbox above, and every firework that is going off.
vec3 lit(vec3 base, vec3 n, vec3 at, vec3 eye, float gloss){
  vec3 L = normalize(vec3(-.55, -.75, .8)), V = normalize(eye - at), R = reflect(-V, n);
  float key = mix(1.1, 1., uNight);
  vec3 c = base * (mix(.3, .24, uNight) + key * max(dot(n, L), 0.)) + gloss * (pow(max(dot(R, L), 0.), 60.) * .9 + smoothstep(.5, .85, -R.y) * .1);
  for (int i = 0; i < 3; i++) { vec3 l = uBurstAt[i] - at; float d = length(l) / (uRes.y * .55); c += uBurstCol[i] * (base + gloss * .15) * max(dot(n, l / max(length(l), 1.)), 0.) / (.35 + d * d); }
  return c;
}`;

const EARTH = COMMON + `
uniform vec3 uGlobe; // x, y, radius
uniform vec4 uTurn; // cos lon, sin lon, cos lat, sin lat
uniform float uFoot, uFront, uDone, uBeat, uTime;
uniform vec2 uPin;
uniform vec3 uRoom, uNew, uPinCol;
uniform highp sampler2D uMask;
uniform sampler2D uType; uniform vec3 uSlab; uniform vec2 uHalf; uniform float uPer, uShade, uGlow; uniform vec3 uGlowCol;
const float D = 57.29578;
float shade(vec2 p, float drop, float blur){ // the letters' shadow
  vec2 q = (p - uSlab.xy - vec2(.55, .75) * drop) , out_ = max(abs(q) - uHalf, 0.);
  float d = texture(uType, clamp(q / uHalf * .5 + .5, 0., 1.)).r * uPer + length(out_);
  return 1. - uShade * (1. - smoothstep(-blur, blur, d));
}
float aura(vec2 p){ vec2 q = p - uSlab.xy, over = max(abs(q) - uHalf, 0.); float d = max(texture(uType, clamp(q / uHalf * .5 + .5, 0., 1.)).r * uPer, 0.) + length(over); return .55 * exp(-d / 16.) + .28 * exp(-d / 70.); }
void main(){
  vec2 p = px(), g = (p - uGlobe.xy) / uGlobe.z; float r = length(g), one = 1. / uGlobe.z / uDpr;
  vec2 u = p / uRes;
  // The room: a coloured wall under one lamp. The lamp goes down as midnight comes.
  float lamp = 1.12 - .85 * smoothstep(0., 1.15, length((u - vec2(.34, .26)) * vec2(min(1., uRes.x / uRes.y) + .35, 1.)));
  vec3 sky = mix(vec3(.002, .003, .02), vec3(.02, .008, .06), smoothstep(.05, .7, u.y)) + vec3(.2, .03, .1) * .42 * exp(-pow((u.y - .8) * 3.6, 2.));
  vec3 c = mix(toLight(uRoom) * lamp, sky, uNight);
  c *= 1. - (1. - uNight) * .55 * (1. - smoothstep(.55, 1.45, length((p - uGlobe.xy - uGlobe.z * vec2(.2, .3)) / uGlobe.z)));
  for (int i = 0; i < 3; i++) c += uBurstCol[i] * .012 / (.2 + pow(length(uBurstAt[i].xy - p) / uRes.y * 2.2, 2.));
  c *= shade(p, 34., 40.); vec3 halo = uGlowCol * uGlow * aura(p);
  c += halo;
  if (r < 1. + one) {
    vec3 n = vec3(g, sqrt(max(0., 1. - r * r)));
    vec3 a = vec3(n.x, -n.y, n.z); // y up
    a = vec3(a.x, a.y * uTurn.z + a.z * uTurn.w, a.z * uTurn.z - a.y * uTurn.w);
    float la = asin(clamp(a.y, -1., 1.)) * D, lo = atan(a.x * uTurn.x + a.z * uTurn.y, a.z * uTurn.x - a.x * uTurn.y) * D;
    float east = mod(lo - uFront, 360.), fresh = step(east, uDone), fw = one * D / max(n.z, .12);
    fresh = uDone >= 360. ? 1. : fresh;
    vec3 sea = mix(vec3(.018, .016, .013), toLight(uNew), fresh), land = mix(vec3(.5, .46, .38), vec3(1., .93, .78), fresh);
    // Land is beads on rows two degrees apart.
    const float S = 2.; float row = floor(la / S + .5) * S, cnt = max(1., floor(360. / S * cos(row / D) + .5)), st = 360. / cnt;
    float col = (floor(lo / st) + .5) * st; vec2 q = vec2((lo - col) * cos(la / D), la - row);
    float isLand = texelFetch(uMask, ivec2(int(clamp((col + 180.) / 1.5 + .5, 0., 239.)), int(clamp((row + 90.) / 1.5 + .5, 0., 120.))), 0).r;
    float bead = isLand * step(-57., row) * (1. - smoothstep(.8 - fw, .8 + fw, length(q)));
    vec2 k = q / .8 * bead * .75; vec3 m = n;
    vec3 ex = normalize(vec3(n.z, 0., -n.x) + 1e-5), ey = cross(n, ex);
    m = normalize(n + ex * k.x + (ey.y < 0. ? ey : -ey) * k.y);
    vec3 at = vec3(p, n.z * uGlobe.z), eye = vec3(uRes * .5, uCam);
    vec3 e = lit(mix(sea, land, bead), m, at, eye, mix(.5, .3, bead));
    // At night the new year is awake: its lights are on.
    float wink = .75 + .25 * sin(uTime * 3. + col * 7.3 + row * 3.1);
    e += fresh * uNight * mix(toLight(uNew) * .16, vec3(1., .7, .32) * .75 * wink, bead);
    // Midnight itself: a thin bright edge that spills a little light ahead of it.
    float ahead = 360. - east, near = min(east, ahead) * cos(la / D);
    if (uDone > 0. && uDone < 360.) { e += vec3(1., .86, .6) * (1. - smoothstep(.35, .35 + fw + .25, near)) * 1.4; e += vec3(1., .7, .35) * exp(-ahead * .22) * .22; }
    // The visitor: a dot, and rings going out from it.
    vec2 w = vec2(mod(lo - uPin.x + 180., 360.) - 180., la - uPin.y) * vec2(cos(uPin.y / D), 1.); float dist = length(w), u2 = clamp(uGlobe.z / 200., 1., 2.2);
    float R1 = (4. + uBeat * 9.) / u2; e = mix(e, toLight(uPinCol) * 1.3, (1. - uBeat) * (1. - smoothstep(.7 / u2, .7 / u2 + fw, abs(dist - R1))));
    e = mix(e, vec3(1.), 1. - smoothstep(3.4 / u2, 3.4 / u2 + fw, dist)); e = mix(e, toLight(uPinCol), 1. - smoothstep(2.3 / u2, 2.3 / u2 + fw, dist));
    e += toLight(mix(uRoom, vec3(.6, .75, 1.), .35 * uNight)) * pow(1. - n.z, 3.5) * mix(.35, .22, uNight);
    e *= shade(p, 14., 12.); e += halo * .6;
    c = mix(c, e, 1. - smoothstep(1. - one, 1. + one, r));
  }
  c *= 1. - uFoot * smoothstep(.74, .9, u.y); // so the small print reads
  c = toScreen(c); c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 128.;
  o = vec4(c, 1.);
}`;

// The letters. uType holds two things for every point: how far it is from an edge, and how
// far it would bulge if the letter were blown up like a balloon. They are covered in glitter.
const TYPE = COMMON + `
uniform sampler2D uType; uniform vec3 uSlab; uniform vec2 uHalf; uniform float uPer, uThick, uFade, uTime;
uniform mat3 uTilt; uniform vec3 uFace, uTwo, uThree;
vec2 both(vec2 q){ return texture(uType, clamp(q / uHalf * .5 + .5, 0., 1.)).rg; }
float field(vec2 q){ return both(q).r * uPer + length(max(abs(q) - uHalf, 0.)); }
vec2 grad(vec2 q){ float e = uPer * 1.5; vec2 g = vec2(field(q + vec2(e, 0.)) - field(q - vec2(e, 0.)), field(q + vec2(0., e)) - field(q - vec2(0., e))); return g / max(length(g), 1e-4); }
vec2 swell(vec2 q){ float e = uPer * 1.25; return vec2(both(q + vec2(e, 0.)).g - both(q - vec2(e, 0.)).g, both(q + vec2(0., e)).g - both(q - vec2(0., e)).g) * uPer / (2. * e); }
float rnd(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// What the glitter reflects: night, two long softboxes, a warm horizon, party lights and the fireworks.
vec3 env(vec3 r){
  float up = -r.y, a = atan(r.x, r.z + .35);
  vec3 c = mix(vec3(.015, .012, .05), vec3(.16, .13, .34), smoothstep(-.7, .9, up));
  c += vec3(1., .96, .9) * 2.3 * smoothstep(.42, .5, up) * (1. - smoothstep(.72, .8, up)) * smoothstep(1.5, .9, abs(a + .25));
  c += vec3(.75, .85, 1.) * 1.1 * smoothstep(.1, .0, abs(a - 1.05) - .1) * smoothstep(-.5, -.2, up) * (1. - smoothstep(.2, .4, up));
  c += vec3(1., .42, .2) * .9 * exp(-pow((up + .16) * 6.5, 2.));
  c += toLight(uTwo) * .9 * exp(-pow((a + 1.1) * 2.4, 2.)) * smoothstep(.5, -.2, up) + toLight(uThree) * .8 * exp(-pow((a - .7) * 2.6, 2.)) * smoothstep(.2, -.5, up);
  vec2 g = vec2(a * 9., up * 11.); float dot_ = smoothstep(.34, .2, length(fract(g) - .5)) * step(.72, rnd(floor(g)));
  c += mix(vec3(1., .75, .4), toLight(uTwo), rnd(floor(g) + 7.)) * dot_ * 1.2 * smoothstep(.35, -.1, abs(up));
  for (int i = 0; i < 3; i++) { vec3 l = normalize(uBurstAt[i] - vec3(uRes * .5, 0.) + vec3(0., 0., uRes.y * .6)); c += uBurstCol[i] * pow(max(dot(r, l), 0.), 9.) * 1.6; }
  return c;
}
void main(){
  vec3 eye = vec3(uRes * .5, uCam), ray = normalize(vec3(px(), 0.) - eye), ro = (eye - uSlab) * uTilt, rd = ray * uTilt;
  if (rd.z > -.02) discard;
  float t = (uThick - ro.z) / rd.z; if (t < 0.) discard;
  vec3 q = ro + rd * t; vec2 way = rd.xy / -rd.z; float len = length(way), deep = uThick * 2., s = 0., one = t / uCam / uDpr, near = 1e5;
  if (any(greaterThan(abs(q.xy) - uHalf - len * deep, vec2(2.)))) discard;
  float d0 = field(q.xy), d = d0; bool hit = false; vec2 at = q.xy;
  for (int i = 0; i < 28; i++) { near = min(near, d); if (d <= 0.) { hit = true; break; } s += max(d, one * .7) / max(len, 1e-3); if (s > deep) break; at = q.xy + way * s; d = field(at); }
  float cover = clamp(.5 - d0 / one, 0., 1.), edge = hit ? 1. : clamp(1. - near / one, 0., 1.);
  float a = max(cover, edge); if (a < .004) discard;
  float down = clamp(q.y / uHalf.y * .5 + .5, 0., 1.);
  vec3 f1 = toLight(uFace), f2 = toLight(uTwo), gold = vec3(1., .62, .18), c = vec3(0.);
  if (cover < 1.) { // the side of a letter
    c = lit(gold * .4, uTilt * vec3(grad(at), 0.), uSlab + uTilt * vec3(at, uThick - s), eye, .3) * mix(1., .4, clamp(s / deep, 0., 1.));
  }
  if (cover > 0.) { // the front
    vec3 at3 = uSlab + uTilt * q, V = normalize(at3 - eye); vec2 sw = swell(q.xy);
    vec3 puff = normalize(vec3(-sw * 1.15, 1.));
    // Every flake faces its own way and flashes as the letters turn.
    vec3 sum = vec3(0.); for (int i = 0; i < 3; i++) { float g = mix(1.3, 2.7, float(i) * .5) * max(1., uThick / 18.); vec2 cell = mat2(.87, .5, -.5, .87) * q.xy / g + float(i) * 17.3, id = floor(cell); vec2 r2 = vec2(rnd(id), rnd(id + 41.7));
      vec3 n = uTilt * normalize(puff + vec3(r2 - .5, 0.) * 1.5); vec3 R = reflect(V, n); float flash = pow(max(dot(R, normalize(vec3(-.4 + .5 * sin(uTime * .9), -.6, .75))), 0.), 38.) * 7.; sum += env(R) * .5 + flash * smoothstep(.6, .3, length(fract(cell) - .5)); }
    vec3 k = mix(mix(f1, gold, .45), mix(f2, gold, .25), smoothstep(.25, .95, down)); vec3 col = sum / 3. * k * 1.7 + lit(k * .5, uTilt * puff, at3, eye, .1);
    float sweep = q.x / uHalf.x * .5 + q.y / uHalf.x * .35 - mod(uTime, 5.) * .9 + 1.4; col += .22 * exp(-sweep * sweep * 40.);
    c = mix(c, col, cover);
  }
  o = vec4(toScreen(c), 1.) * a * uFade;
}`;

// A firework is worked out from its age alone, so nothing is stored: each spark
// is drawn at several moments of its past, which makes the trail.
const FIRE_V = `#version 300 es
uniform vec2 uRes; uniform float uDpr, uCam, uAge, uKind, uSeed, uSize; uniform vec3 uAt, uColA, uColB; uniform int uTrail;
out vec4 vCol; flat out float vR;
float h(float n){ return fract(sin(n * 91.345 + uSeed * 17.17) * 47453.5453); }
void main(){
  float i = float(gl_VertexID / uTrail), j = float(gl_VertexID % uTrail) / float(uTrail);
  bool willow = uKind > 1.5, ring = uKind > .5 && !willow;
  float len = willow ? .95 : .42, life = (willow ? 2.7 : 1.5) * mix(.65, 1., h(i + .3)), age = uAge - j * len * min(1., uAge * 1.6);
  float a = h(i) * 6.2832, z = h(i + .7) * 2. - 1.; if (ring) { a = i * .0873; z = .12 * (h(i) - .5); }
  vec3 v = vec3(cos(a) * sqrt(1. - z * z), sin(a) * sqrt(1. - z * z), z);
  if (ring) { float q = .9 + uSeed * 3.; v = vec3(v.x, v.y * cos(q) - v.z * sin(q), v.y * sin(q) + v.z * cos(q)); float w = uSeed * 9.; v.xy = mat2(cos(w), sin(w), -sin(w), cos(w)) * v.xy; }
  float drag = willow ? 1.7 : 2.6, go = (1. - exp(-drag * max(age, 0.))) * mix(.82, 1., h(i + .11));
  vec3 P = uAt + v * uSize * go; P.y += (willow ? .34 : .2) * uSize * max(age, 0.) * max(age, 0.) * .8;
  float s = uCam / max(uCam - P.z, 1.); vec2 at = (P.xy - uRes * .5) * s + uRes * .5;
  float fade = clamp((life - uAge) / (life * .55), 0., 1.) * step(0., age) * pow(1. - j, 1.6);
  float twinkle = willow ? .55 + .45 * sin(uAge * 40. + i * 5.) : 1.;
  vec3 c = mix(mix(uColB, uColA, smoothstep(.0, .35, h(i + .9))), vec3(1., .93, .8), (1. - smoothstep(.0, .3, uAge)) * .8);
  vCol = vec4(c, 1.) * fade * twinkle * 1.7 * (P.z > uCam * .85 ? 0. : 1.); vR = (j < .001 ? 4.4 : 3.1) * max(s, .72) * uDpr * clamp(uRes.y / 760., .8, 1.35) * mix(1., .5, j);
  gl_PointSize = vR + 1.5; gl_Position = vec4(at / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`;
const FIRE_F = `#version 300 es
precision mediump float; in vec4 vCol; flat in float vR; out vec4 o;
void main(){ float d = length(gl_PointCoord - .5) * (vR + 1.5); o = vec4(vCol.rgb * vCol.a, 0.) * (1. - smoothstep(vR * .5 - .6, vR * .5 + .6, d)); }`;

/* Letters are kept as a distance field: how far each point is from an edge.
   That is what lets the shader give any script real thickness and round edges. */
export const EDGE = 26; // empty margin around the word, in texels
function row(f, g, v, z, from, n, by) {
  v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 0; q < n; q++) f[q] = g[from + q * by];
  for (let q = 1, k = 0; q < n; q++) { let s; do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; }
  for (let q = 0, k = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; g[from + q * by] = f[r] + (q - r) * (q - r); }
}
export function distances(canvas, bolder = 0) {
  const { width: w, height: h } = canvas, a = canvas.getContext("2d").getImageData(0, 0, w, h).data, n = Math.max(w, h);
  const outer = new Float64Array(w * h), inner = new Float64Array(w * h), f = new Float64Array(n), z = new Float64Array(n + 1), v = new Uint16Array(n), out = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const k = a[i * 4 + 3] / 255; outer[i] = k === 1 ? 0 : k === 0 ? 1e20 : Math.max(0, 0.5 - k) ** 2; inner[i] = k === 1 ? 1e20 : k === 0 ? 0 : Math.max(0, k - 0.5) ** 2; }
  [outer, inner].forEach((g) => { for (let x = 0; x < w; x++) row(f, g, v, z, x, h, w); for (let y = 0; y < h; y++) row(f, g, v, z, y * w, w, 1); });
  for (let i = 0; i < w * h; i++) out[i] = Math.sqrt(outer[i]) - Math.sqrt(inner[i]) - bolder;
  const two = new Float32Array(w * h * 2), up = inflate(out, w, h); for (let i = 0; i < w * h; i++) { two[i * 2] = out[i]; two[i * 2 + 1] = Math.sqrt(Math.max(0, 2 * up[i])); }
  return { w, h, data: two };
}
// Solved small first, then refined, so a whole word takes a few milliseconds.
function inflate(d, w, h) {
  let prev = null, pw = 0, ph = 0;
  for (const k of [8, 4, 2, 1]) {
    const cw = Math.ceil(w / k), ch = Math.ceil(h / k), u = new Float32Array(cw * ch), inside = new Uint8Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; inside[i] = d[Math.min(h - 1, y * k) * w + Math.min(w - 1, x * k)] < 0 ? 1 : 0; if (inside[i] && prev) u[i] = prev[Math.min(ph - 1, y >> 1) * pw + Math.min(pw - 1, x >> 1)]; }
    for (let n = 0; n < (k === 1 ? 14 : 30); n++) for (let odd = 0; odd < 2; odd++) for (let y = 1; y < ch - 1; y++) for (let x = 1 + ((y + odd) & 1), i = y * cw + x; x < cw - 1; x += 2, i += 2) if (inside[i]) u[i] = (u[i - 1] + u[i + 1] + u[i - cw] + u[i + cw] + k * k) / 4;
    prev = u; pw = cw; ph = ch;
  }
  return prev;
}

export function createScene(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  function program(vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {}; return { p, u: (n) => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) };
  }
  const earth = program(VERT, EARTH), type = program(VERT, TYPE), fire = program(FIRE_V, FIRE_F);
  const quad = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  function texture(w, h, inside, format, kind, data, filter) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, kind, data); [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; }
  const mask = texture(240, 121, gl.R8, gl.RED, gl.UNSIGNED_BYTE, landMask(), gl.NEAREST);
  let W = 1, H = 1, dpr = 1;
  const V = { 1: "uniform1f", 2: "uniform2f", 3: "uniform3f", 4: "uniform4f" };
  const put = (p, all) => { gl.useProgram(p.p); Object.entries(all).forEach(([k, v]) => { const n = [].concat(v); gl[V[n.length]](p.u(k), ...n); }); };
  const cam = () => H * 1.7;
  const slab = (s) => ({ uSlab: [s.x, s.y, s.z || 0], uHalf: [s.w / 2, s.h / 2], uPer: s.w / s.field.w });

  return {
    resize(w, h, ratio) { W = w; H = h; dpr = ratio; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); },
    upload(f) { return Object.assign(f, { tex: texture(f.w, f.h, gl.RG16F, gl.RG, gl.FLOAT, f.data, gl.LINEAR), data: null }); },
    drop(f) { gl.deleteTexture(f.tex); },
    // e: the Earth and room, fires: [{at, age, kind, seed, size, a, b}], s: the letters
    draw(e, fires, s, night, foot) {
      const share = { uRes: [W, H], uDpr: dpr, uCam: cam(), uNight: night };
      // The three newest fireworks light the scene.
      const lamps = fires.filter((f) => f.age >= 0 && f.age < 1.4).sort((a, b) => a.age - b.age).slice(0, 3), at = new Float32Array(9), col = new Float32Array(9);
      lamps.forEach((f, i) => { const k = Math.min(1, f.age * 14) * Math.exp(-f.age * 3.2) * 2.2 * f.power; at.set(f.at, i * 3); col.set(f.a.map((c) => c ** 1.6 * k), i * 3); });
      const lights = (p) => { gl.uniform3fv(p.u("uBurstAt"), at); gl.uniform3fv(p.u("uBurstCol"), col); };
      gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(quad);
      const r = Math.PI / 180;
      put(earth, { ...share, ...slab(s), uShade: (s.shade == null ? 0.5 : s.shade) * (s.fade == null ? 1 : s.fade), uGlobe: [e.x, e.y, e.r], uTurn: [Math.cos(e.lon * r), Math.sin(e.lon * r), Math.cos(e.lat * r), Math.sin(e.lat * r)], uFoot: foot, uFront: e.front, uDone: e.done, uBeat: e.beat, uTime: e.time, uPin: [e.pin.lon, e.pin.lat], uRoom: e.room, uNew: e.fresh, uPinCol: e.pinCol, uGlow: s.glow * (s.fade == null ? 1 : s.fade), uGlowCol: s.lamp.map((v) => v ** 2.2) });
      lights(earth); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mask); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.field.tex); gl.uniform1i(earth.u("uMask"), 1); gl.uniform1i(earth.u("uType"), 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      const burst = (list) => { if (!list.length) return; gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none); list.forEach((f) => { put(fire, { uRes: [W, H], uDpr: dpr, uCam: cam(), uAge: f.age, uKind: f.kind, uSeed: f.seed, uSize: f.size, uAt: f.at, uColA: f.a, uColB: f.b }); const trail = f.kind === 2 ? 34 : 22; gl.uniform1i(fire.u("uTrail"), trail); gl.drawArrays(gl.POINTS, 0, trail * (f.kind === 1 ? 72 : f.kind === 2 ? 150 : 230)); }); };
      const live = fires.filter((f) => f.age > 0 && f.age < 2.8);
      burst(live.filter((f) => f.at[2] <= 0));
      gl.bindVertexArray(quad); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const [cx, sx, cy, sy, cz, sz] = [Math.cos(s.rx || 0), Math.sin(s.rx || 0), Math.cos(s.ry || 0), Math.sin(s.ry || 0), Math.cos(s.rz || 0), Math.sin(s.rz || 0)];
      put(type, { ...share, ...slab(s), uThick: s.thick, uFade: s.fade == null ? 1 : s.fade, uFace: s.color, uTwo: s.two, uThree: s.three, uTime: e.time }); lights(type); gl.uniform1i(type.u("uType"), 0);
      // turn about y, then x, then z
      const m = [cy * cz, cy * sz, -sy, sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy, cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy];
      gl.uniformMatrix3fv(type.u("uTilt"), false, m); gl.drawArrays(gl.TRIANGLES, 0, 3);
      burst(live.filter((f) => f.at[2] > 0));
    },
    lose() { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); },
  };
}
