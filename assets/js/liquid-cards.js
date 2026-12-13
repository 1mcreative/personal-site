// Liquid glass under the /skills/ cards. A plain-JS port of vgpu's
// "Liquid Layout" example (https://vgpu.sh, MIT, Copyright (c) 2025 Vercel,
// Inc.): the shaders and the card dynamics are the example's own, React,
// Motion and vgpu are replaced by raw WebGPU and the Web Animations API. The
// glass optics credit, from the original: Liquid Glass Studio
// (github.com/iyinchao/liquid-glass-studio, MIT).
//
// Progressive enhancement: with no WebGPU, with reduced motion, or if the
// device is lost, the cards stay exactly as they were.
(function () {
  "use strict";
  var wrap = document.querySelector("[data-skills-liquid]");
  if (!wrap || !navigator.gpu) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches) return;

  var cards = Array.prototype.slice.call(wrap.querySelectorAll(".skill-card"));
  var input = document.querySelector("[data-skills-search-input]");

  var SHADERS = {
backdrop: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

struct Backdrop {
  viewport: vec2f,
  time: f32,
  dim: f32,
  dpr: f32,
}

@group(0) @binding(0) var<uniform> backdrop: Backdrop;

const MINOR = 24.0;
const MAJOR_EVERY = 5.0;
const MINOR_WIDTH = 0.5;
const MAJOR_WIDTH = 1.0;
const MINOR_INK = 0.2;
const MAJOR_INK = 0.55;
const LINE_GLOW = vec3f(0.0006, 0.00065, 0.0008);
const LIT = vec3f(0.03, 0.032, 0.038);
const FAR = vec3f(0.0018, 0.002, 0.0026);
const ACCENT = vec3f(0.0016, 0.0014, 0.0048);
const ACCENT_AT = vec2f(1.1, 1.2);
const ACCENT_REACH = 1.2;
const LIGHT = vec2f(-0.08, -0.22);
const REACH = 2.1;

fn floorColour(uv: vec2f) -> vec3f {
  let aspect = backdrop.viewport.x / max(backdrop.viewport.y, 1.0);
  let d = length((uv - LIGHT) * vec2f(aspect, 1.0)) / REACH;
  let falloff = smoothstep(0.0, 1.0, d);
  let accent = 1.0 - smoothstep(0.0, 1.0, length((uv - ACCENT_AT) * vec2f(aspect, 1.0)) / ACCENT_REACH);
  return mix(LIT, FAR, pow(falloff, 1.15)) + ACCENT * accent;
}

fn lineDistance(q: vec2f, pitch: f32) -> f32 {
  let e = abs(fract(q / pitch + 0.5) - 0.5) * pitch;
  return min(e.x, e.y);
}

fn lineInk(dist: f32, width: f32) -> f32 {
  let w = max(width, 1.0);
  return min(width, 1.0) * (1.0 - smoothstep(0.5 * w - 0.5, 0.5 * w + 0.5, dist));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let dpr = max(backdrop.dpr, 1.0);
  let major = MINOR * MAJOR_EVERY;
  let origin = floor((backdrop.viewport - floor(backdrop.viewport / major) * major) * 0.5 * dpr) + 0.5;
  let q = uv * backdrop.viewport * dpr - origin;
  let minor = lineInk(lineDistance(q, MINOR * dpr), MINOR_WIDTH * dpr);
  let majorLine = lineInk(lineDistance(q, major * dpr), MAJOR_WIDTH * dpr);
  let ink = max(MINOR_INK * minor, MAJOR_INK * majorLine) * (1.0 - backdrop.dim * 0.8);
  let colour = floorColour(uv) * (1.0 + ink) + LINE_GLOW * ink;
  let fade = mix(1.0, 0.9, backdrop.dim);
  return vec4f(colour * fade, 0.0);
}
`,
field: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

const MAX_PRIMS = 32u;
const FAR = 256.0;

struct Field {
  viewport: vec2f,
  count: u32,
  time: f32,
  prims: array<vec4f, 128>,
}

@group(0) @binding(0) var<uniform> field: Field;

fn sdRoundRect(p: vec2f, half: vec2f, corner: f32) -> f32 {
  let r = min(corner, min(half.x, half.y));
  let q = abs(p) - half + r;
  return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r;
}

fn bulge(v: vec2f, t: f32, phase: f32, amp: f32) -> vec2f {
  let side = smoothstep(vec2f(-0.3), vec2f(0.3), v);
  let offsets = vec4f(0.0, 2.1, 4.2, 5.3);
  let edges = amp * (0.62
    + 0.26 * sin(t * vec4f(0.53, 0.61, 0.47, 0.71) + phase + offsets)
    + 0.12 * sin(t * vec4f(1.13, 0.97, 1.31, 1.07) + 1.7 * phase + offsets));
  let alongX = 1.0 + 0.35 * sin(0.37 * t + 1.3 * phase) * v.y + 0.4 * sin(4.4 * v.y + 0.29 * t + 2.0 * phase);
  let alongY = 1.0 + 0.35 * sin(0.41 * t + 0.7 * phase) * v.x + 0.4 * sin(4.9 * v.x + 0.23 * t + 2.6 * phase);
  let ex = mix(edges.x, edges.y, side.x) * max(0.0, 1.0 - v.y * v.y) * alongX;
  let ey = mix(edges.z, edges.w, side.y) * max(0.0, 1.0 - v.x * v.x) * alongY;
  return vec2f(ex, ey);
}

struct Accum {
  d: f32,
  k: f32,
  hue: f32,
  energy: f32,
}

fn blend(acc: Accum, d: f32, radius: f32, k: f32, hue: f32, energy: f32) -> Accum {
  let h = clamp(0.5 + 0.5 * (d - acc.d) / radius, 0.0, 1.0);
  var out: Accum;
  out.d = mix(d, acc.d, h) - radius * h * (1.0 - h);
  out.k = mix(k, acc.k, h);
  out.hue = mix(hue, acc.hue, h);
  out.energy = mix(energy, acc.energy, h);
  return out;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let p = uv * field.viewport;
  var grid = Accum(FAR, 1.0, 0.0, 0.0);
  var panel = Accum(FAR, 1.0, 0.0, 0.0);
  let count = min(field.count, MAX_PRIMS);
  for (var i = 0u; i < count; i++) {
    let p0 = field.prims[i * 4u];
    let p1 = field.prims[i * 4u + 1u];
    let p2 = field.prims[i * 4u + 2u];
    let p3 = field.prims[i * 4u + 3u];
    let kind = u32(p1.z + 0.5);
    let onPanel = (kind & 2u) != 0u;
    let accD = select(grid.d, panel.d, onPanel);
    let radius = max(max(p1.y, select(grid.k, panel.k, onPanel)), 1.0);
    let offset = p - p0.xy;
    let local = vec2f(dot(p2.xy, offset), dot(p2.zw, offset));
    var half = p0.zw;
    let seed = floor(p3.w / 16.0);
    let amp = p3.w - seed * 16.0;
    let nearest = (sdRoundRect(local, half, p1.x) - 2.5 * amp) * p3.z + p3.x;
    if (nearest >= accD + radius) {
      continue;
    }
    if (amp > 0.01) {
      half += bulge(clamp(local / half, vec2f(-1.0), vec2f(1.0)), field.time, seed * 2.39996, amp);
    }
    let d = sdRoundRect(local, half, p1.x) * p3.z + p3.x;
    if (onPanel) {
      panel = blend(panel, d, radius, p1.y, p1.w, p3.y);
    } else {
      grid = blend(grid, d, radius, p1.y, p1.w, p3.y);
    }
  }
  return vec4f(clamp(grid.d, -FAR, FAR), clamp(panel.d, -FAR, FAR), grid.hue, grid.energy);
}
`,
shade: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

struct Shade {
  viewport: vec2f,
  fieldTexel: vec2f,
  light: vec3f,
  dpr: f32,
  refraction: f32,
  dispersion: f32,
  lens: f32,
  gridDim: f32,
  panelHue: f32,
  panelEnergy: f32,
  panelLift: f32,
}

@group(0) @binding(0) var fieldTex: texture_2d<f32>;
@group(0) @binding(1) var backdropTex: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var<uniform> shade: Shade;

const FRESNEL_WIDTH = 4.0;
const ENVIRONMENT = vec3f(0.009, 0.0098, 0.0125);
const SOFT_LIGHT = vec3f(0.05, 0.052, 0.058);
const SOFT_FOCUS = 3.0;
const LINE = vec3f(0.42, 0.44, 0.48) * 0.2;
const KEY = vec2f(-0.7071, -0.7071);
const GLASS_BODY = vec3f(0.0016, 0.0017, 0.0022);
const SHEEN = vec3f(0.0075, 0.0078, 0.0088);
const KEY_LIGHT = vec2f(-0.08, -0.22);
const SHEEN_REACH = 1.7;
const VGPU_TINT = vec3f(0.35, 0.66, 1.0);
const MOTION_TINT = vec3f(0.66, 0.46, 1.0);
const SHADOW_OFFSET = vec2f(4.0, 14.0);
const SHADOW_FALLOFF = 26.0;
const SHADOW = 0.1;
const SHADOW_INNER = 18.0;
const GRID_THROUGH = 0.12;
const PANEL_SMOKE = 0.78;

fn tint(hue: f32) -> vec3f {
  return mix(VGPU_TINT, MOTION_TINT, clamp(hue, 0.0, 1.0));
}

fn fieldAt(uv: vec2f) -> vec4f {
  return textureSampleLevel(fieldTex, samp, uv, 0.0);
}

fn backdropAt(uv: vec2f) -> vec3f {
  return textureSampleLevel(backdropTex, samp, clamp(uv, vec2f(0.0), vec2f(1.0)), 0.0).rgb;
}

const GRADIENT_SPAN = 2.5;

fn gradientAt(uv: vec2f) -> vec4f {
  let step = shade.fieldTexel * GRADIENT_SPAN;
  let px = step * shade.viewport;
  let r = fieldAt(uv + vec2f(step.x, 0.0));
  let l = fieldAt(uv - vec2f(step.x, 0.0));
  let d = fieldAt(uv + vec2f(0.0, step.y));
  let u = fieldAt(uv - vec2f(0.0, step.y));
  let gx = (r.rg - l.rg) / (2.0 * px.x);
  let gy = (d.rg - u.rg) / (2.0 * px.y);
  return vec4f(gx.x, gy.x, gx.y, gy.y);
}

struct Rim {
  depth: f32,
  normal: vec2f,
  strength: f32,
}

fn rimAt(d: f32, grad: vec2f) -> Rim {
  let len = length(grad);
  let n = select(vec2f(0.0, -1.0), grad / len, len > 1e-4);
  return Rim(-d, n, smoothstep(0.0, 0.7, len));
}

fn deep(d: f32) -> bool {
  return -d > shade.lens + 2.0;
}

fn rimBand(s: f32, width: f32) -> f32 {
  return clamp(pow(max(1.2 - s / width, 0.0), 5.0), 0.0, 1.0);
}

fn shadowAt(uv: vec2f) -> f32 {
  let d = fieldAt(uv - SHADOW_OFFSET / shade.viewport).r;
  let inside = smoothstep(-SHADOW_INNER, 0.0, d);
  return select(inside, exp(-d / SHADOW_FALLOFF), d > 0.0) * SHADOW;
}

fn gridFade() -> f32 {
  return mix(1.0, 0.62, shade.gridDim);
}

fn pointerGain(n: vec2f, p: vec2f, energy: f32) -> f32 {
  let toLight = shade.light.xy - p;
  let facing = pow(max(dot(n, toLight / max(length(toLight), 1.0)), 0.0), 4.0);
  return (1.0 + 0.3 * facing) * (1.0 + 0.25 * energy);
}

fn sheenAt(uv: vec2f) -> vec3f {
  let aspect = shade.viewport.x / max(shade.viewport.y, 1.0);
  let d = length((uv - KEY_LIGHT) * vec2f(aspect, 1.0)) / SHEEN_REACH;
  return SHEEN * (1.0 - smoothstep(0.0, 1.0, d));
}

fn clearGlass(floorColour: vec3f, hue: f32, energy: f32, uv: vec2f) -> vec3f {
  let clear = mix(vec3f(0.975, 0.982, 1.0), vec3f(0.99, 0.975, 1.0), clamp(hue, 0.0, 1.0));
  return floorColour * clear + GLASS_BODY + sheenAt(uv) + tint(hue) * (0.0012 + 0.006 * energy);
}

fn bezelReach(rim: Rim, energy: f32) -> vec2f {
  let t = clamp(1.0 - rim.depth / max(shade.lens, 1.0), 0.0, 1.0);
  return -rim.normal * shade.refraction * t * t * rim.strength * (1.0 + 0.3 * energy);
}

fn refractedFloor(uv: vec2f, reach: vec2f) -> vec3f {
  let spread = shade.dispersion;
  let r = backdropAt(uv + reach * (1.0 - spread) / shade.viewport).r;
  let g = backdropAt(uv + reach / shade.viewport).g;
  let b = backdropAt(uv + reach * (1.0 + spread) / shade.viewport).b;
  return vec3f(r, g, b);
}

fn bezelLight(seen: vec3f, rim: Rim, gain: f32) -> vec3f {
  let s = rim.depth;
  let t = clamp(1.0 - s / max(shade.lens, 1.0), 0.0, 1.0);
  let toward = dot(rim.normal, KEY);
  let lit = max(toward, 0.0);
  let away = max(-toward, 0.0);
  var colour = seen * (1.0 - 0.15 * away * t * t * rim.strength);
  colour += SOFT_LIGHT * pow(lit, SOFT_FOCUS) * pow(t, 2.5) * rim.strength * gain;
  colour += ENVIRONMENT * rimBand(s, FRESNEL_WIDTH) * rim.strength;
  let w = max(0.55, 1.0 / shade.dpr);
  let u = max(s - 0.6, 0.0) / w;
  let line = exp(-u * u) * rim.strength;
  let along = 0.05 + 0.95 * pow(lit, 3.0) + 0.24 * pow(away, 4.0);
  return colour + LINE * line * along * gain;
}

fn behindPanel(floorColour: vec3f, gridColour: vec3f) -> vec3f {
  return mix(floorColour * gridFade(), gridColour, GRID_THROUGH) * PANEL_SMOKE;
}

fn coverage(d: f32) -> f32 {
  return clamp(0.5 - d * shade.dpr, 0.0, 1.0);
}

fn gridShade(uv: vec2f, centre: vec4f) -> vec3f {
  let d = centre.r;
  let fade = gridFade();
  if (deep(d)) {
    return clearGlass(backdropAt(uv) * (1.0 - shadowAt(uv)), centre.b, centre.a, uv) * fade;
  }
  let hairline = 0.1 * exp(-max(d, 0.0) / 0.7);
  let outside = backdropAt(uv) * (1.0 - shadowAt(uv)) * (1.0 - hairline);
  if (d > 2.0) {
    return outside * fade;
  }
  let p = uv * shade.viewport;
  let rim = rimAt(d, gradientAt(uv).xy);
  let gain = pointerGain(rim.normal, p, centre.a);
  let cov = coverage(d);
  var color = outside;
  if (cov > 0.0) {
    let reach = bezelReach(rim, centre.a);
    let floorColour = refractedFloor(uv, reach) * (1.0 - shadowAt(uv + reach / shade.viewport));
    color = mix(color, bezelLight(clearGlass(floorColour, centre.b, centre.a, uv), rim, gain), cov);
  }
  return color * fade;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let p = uv * shade.viewport;
  let here = fieldAt(uv);
  let grid = gridShade(uv, here);
  var color = grid;

  let dp = here.g;
  let lift = shade.panelLift;
  if (lift <= 0.0) {
    return vec4f(max(color, vec3f(0.0)), 1.0);
  }
  let panelShadow = fieldAt(uv - vec2f(6.0, 24.0) / shade.viewport).g;
  let panelFall = select(smoothstep(-24.0, 0.0, panelShadow), exp(-panelShadow / 36.0), panelShadow > 0.0);
  color *= 1.0 - panelFall * 0.2 * lift;
  if (deep(dp)) {
    let seen = clearGlass(behindPanel(backdropAt(uv), grid), shade.panelHue, shade.panelEnergy, uv);
    color = mix(color, seen, lift);
  } else if (dp < 2.0) {
    let rim = rimAt(dp, gradientAt(uv).zw);
    let cov = coverage(dp) * lift;
    if (cov > 0.0) {
      let gain = pointerGain(rim.normal, p, shade.panelEnergy);
      let reach = bezelReach(rim, shade.panelEnergy);
      let at = uv + reach / shade.viewport;
      let behind = behindPanel(refractedFloor(uv, reach), gridShade(at, fieldAt(at)));
      let seen = clearGlass(behind, shade.panelHue, shade.panelEnergy, uv);
      color = mix(color, bezelLight(seen, rim, gain), cov);
    }
  }
  return vec4f(max(color, vec3f(0.0)), 1.0);
}
`,
bright: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

fn luminance(value: vec3f) -> f32 {
  return dot(value, vec3f(0.2126, 0.7152, 0.0722));
}

struct Bright {
  texelSize: vec2f,
  threshold: f32,
  smoothing: f32,
}

@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> bright: Bright;

fn lit(uv: vec2f) -> vec3f {
  let color = textureSampleLevel(src, samp, uv, 0.0).rgb;
  return color * smoothstep(bright.threshold, bright.threshold + bright.smoothing, luminance(color));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let t = bright.texelSize;
  let sum = lit(uv + vec2f(-t.x, -t.y)) + lit(uv + vec2f(t.x, -t.y)) + lit(uv + vec2f(-t.x, t.y)) + lit(uv + t);
  return vec4f(sum * 0.25, 1.0);
}
`,
blur: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

struct Blur {
  texelSize: vec2f,
  direction: vec2f,
  radius: f32,
}

@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> blur: Blur;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let weights = array<f32, 5>(0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
  let stride = blur.texelSize * blur.direction * blur.radius;
  var result = textureSampleLevel(src, samp, uv, 0.0).rgb * weights[0];
  for (var i = 1; i < 5; i++) {
    let offset = stride * f32(i);
    result += textureSampleLevel(src, samp, uv + offset, 0.0).rgb * weights[i];
    result += textureSampleLevel(src, samp, uv - offset, 0.0).rgb * weights[i];
  }
  return vec4f(result, 1.0);
}
`,
composite: `struct VsOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> VsOut {
  let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return VsOut(vec4f(xy.x * 2.0 - 1.0, 1.0 - xy.y * 2.0, 0.0, 1.0), xy);
}

fn linearToSrgb(value: f32) -> f32 {
  if (value <= 0.0031308) {
    return value * 12.92;
  }
  return 1.055 * pow(value, 1.0 / 2.4) - 0.055;
}
fn linearToSrgb3(value: vec3f) -> vec3f {
  return vec3f(linearToSrgb(value.r), linearToSrgb(value.g), linearToSrgb(value.b));
}
fn tonemapAces(value: vec3f) -> vec3f {
  let a = 2.51;
  let b = 0.03;
  let c = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((value * (a * value + b)) / (value * (c * value + d) + e), vec3f(0.0), vec3f(1.0));
}
fn pcg2d(value: vec2u) -> vec2u {
  // 2D multi-output variant cross-mixes with the LCG multiplier instead of pcg3d's y*z pattern.
  var hashed = value * 1664525u + 1013904223u;
  hashed.x = hashed.x + hashed.y * 1664525u;
  hashed.y = hashed.y + hashed.x * 1664525u;
  hashed = hashed ^ (hashed >> vec2u(16u));
  hashed.x = hashed.x + hashed.y * 1664525u;
  hashed.y = hashed.y + hashed.x * 1664525u;
  hashed = hashed ^ (hashed >> vec2u(16u));
  return hashed;
}

struct Composite {
  aspect: f32,
  bloom: f32,
  exposure: f32,
  vignette: f32,
}

@group(0) @binding(0) var scene: texture_2d<f32>;
@group(0) @binding(1) var bloomTex: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var<uniform> composite: Composite;

@fragment fn fs_main(@location(0) uv: vec2f, @builtin(position) position: vec4f) -> @location(0) vec4f {
  let base = textureSampleLevel(scene, samp, uv, 0.0).rgb;
  let glow = textureSampleLevel(bloomTex, samp, uv, 0.0).rgb;
  let hdr = (base + glow * composite.bloom) * composite.exposure;
  var color = linearToSrgb3(tonemapAces(hdr));

  var q = uv - 0.5;
  q.x *= composite.aspect;
  let radius = length(q) / length(vec2f(0.5 * composite.aspect, 0.5));
  color *= 1.0 - composite.vignette * smoothstep(0.45, 1.05, radius);

  let noise = pcg2d(vec2u(position.xy));
  let dither = (f32(noise.x & 0xffffu) + f32(noise.y & 0xffffu)) / 65535.0 - 1.0;
  color += dither / 255.0;
  return vec4f(color, 1.0);
}
`
};

  function cornerRadius(width, height) {
  return Math.round(Math.min(22, Math.max(10, Math.min(width, height) * 0.09)));
}
// Pure per-frame liquid dynamics. The renderer measures the laid-out cards and
// hands over one sample per card; this module turns them into the primitives
// the field shader blends (one rounded rect per card). It owns everything the
// DOM does not have: speed-driven softness, a jelly strain spring, and circles
// that open out of the centre of cards that arrive and close back into it for
// cards that leave. Every card, a dragged one included, merges in the grid
// layer; only the open panel and the card flying back from it float in the
// layer above.
// No DOM, no GPU.



const MAX_PRIMS = 32;
/** Four vec4f per primitive; see field.wgsl for the layout. */
const PRIM_FLOATS = 16;

                             
                      
                        
                                                                                   
                      
                      
                      
                      
                 
                            
                                                  
                           
                           
                         
                       
                            
                            
                                                                                
                           
 

                                  
                                                                    
                     
                                                                               
                         
 

                              
                              
                         
                                                                                
                        
                                                                                    
                            
                               
                             
                                                                                          
                             
 

                                       

                
                      
                                            
                        
               
              
             
             
             
             
                   
             
             
             
             
                 
                
                                                                                                         
               
                       
     
                                                                           
                                                                     
     
               
                 
                         
                                                                                       
                
               
                       
                  
                  
                
                
 

/** A card that has left: its glass closes back into its centre, the entry in reverse. */
                
                       
                      
                      
                      
                      
                          
                            
                          
                         
              
               
                       
 

                    
                      
                      
                      
                      
                          
                     
                        
                       
                          
                             
                           
                          
                                                      
                           
                         
 

// Smooth-min radius range (CSS px). The rest radius stays well under half the
// grid gap so resting cards never touch; the moving radius bridges neighbours
// that pass within ~20 px of each other.
const K_REST = 6;
const K_MOVING = 28;
/** A dragged card fuses with every card it passes. */
const K_DRAG = 30;
// Half-size (CSS px) below which a card's moving radius and wobble scale down with it.
const REACH_SIZE = 120;

const STRETCH_MAX = 0.3;
const JELLY_OMEGA = 2 * Math.PI * 3;
const JELLY_DAMPING = 0.3;
const STRAIN_LIMIT = 0.42;
const SIZE_KICK = 0.35;
const LAG_SECONDS = 0.012;
const LAG_LIMIT = 18;

// Entry: circles open out of each card on a gentle spring (reaches the card in
// about 0.4 s, swells ~4% past it), one card after another in reading order.
// Exits run the same spring back to nothing.
const ENTER_TOTAL = 1.1;
const ENTER_STAGGER = 0.06;
const ENTER_SWELL = 0.5;
const GROW_OMEGA = 2 * Math.PI * 1.1;
const GROW_DAMPING = 0.62;

const MAX_EXITS = 9;

// A card counts as held once it is dragged this far (CSS px) from its slot.
const HOLD_START = 4;
const LIFT_TAU = 0.06;
// A held card keeps most of its shape: its copy is still on it.
const DRAG_MELT = 0.25;

// Flying cards melt: they shrink by up to MELT_SHRINK and round off, so passing
// cards neck and bridge instead of fusing into one slab.
const MELT_SHRINK = 0.08;
const MELT_OMEGA = 2 * Math.PI * 5;
const MELT_DAMPING = 0.55;


// Resting edges stay exact rounded rects, like system glass; only motion
// (strain, melt) deforms them.
const WOBBLE = 0;
const PANEL_WOBBLE = 0;
// Under reduced motion the surface still breathes, five times slower.
const CALM_FLOW = 0.2;

function createDynamics(options                 ) {
  const settings                  = { ...options };
  const blobs = new Map              ();
  const exits         = [];
  const data = new Float32Array(MAX_PRIMS * PRIM_FLOATS);
  let count = 0;
  let flow = 0;

  const push = ()         => (count < MAX_PRIMS ? count++ : -1);

  function rect(prim          ) {
    const { hw, hh, strain = [0, 0, 0], rotation = 0 } = prim;
    if (hw <= 0.5 || hh <= 0.5) return;
    const i = push();
    if (i < 0) return;
    // World → local: undo the strain (I + T), then the card rotation.
    const a = 1 + strain[0];
    const b = strain[1];
    const d = 1 + strain[2];
    const det = a * d - b * b;
    const inv00 = d / det;
    const inv01 = -b / det;
    const inv11 = a / det;
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    // Rot(-θ) · (I + T)⁻¹
    const m00 = c * inv00 + s * inv01;
    const m01 = c * inv01 + s * inv11;
    const m10 = -s * inv00 + c * inv01;
    const m11 = -s * inv01 + c * inv11;
    // The smallest singular value of (I + T) keeps the distance a lower bound.
    const mean = (a + d) / 2;
    const spread = Math.hypot((a - d) / 2, b);
    const distScale = Math.max(0.2, mean - spread);
    const o = i * PRIM_FLOATS;
    data[o] = prim.cx;
    data[o + 1] = prim.cy;
    data[o + 2] = hw;
    data[o + 3] = hh;
    data[o + 4] = Math.min(prim.corner, hw, hh);
    data[o + 5] = Math.max(1, prim.k * settings.smoothness);
    data[o + 6] = prim.layer === 'panel' ? 2 : 0;
    data[o + 7] = prim.hue;
    data[o + 8] = m00;
    data[o + 9] = m01;
    data[o + 10] = m10;
    data[o + 11] = m11;
    data[o + 12] = prim.erode ?? 0;
    data[o + 13] = prim.energy;
    data[o + 14] = distScale;
    data[o + 15] = wobbleCode(prim.seed ?? 0, prim.wobble ?? 0);
  }

  function createBlob(sample            )       {
    return {
      id: sample.id,
      seed: hashString(sample.id),
      layer: sample.layer,
      hue: sample.hue,
      cx: sample.cx,
      cy: sample.cy,
      hw: sample.hw,
      hh: sample.hh,
      rotation: sample.rotation,
      vx: 0,
      vy: 0,
      vw: 0,
      vh: 0,
      energy: 0,
      hover: 0,
      melt: 0,
      meltVelocity: 0,
      lift: sample.lifted ? 1 : 0,
      strain: [0, 0, 0],
      strainVelocity: [0, 0, 0],
      enter: 0,
      grow: 0,
      growVelocity: 0,
      offsetX: sample.offsetX,
      offsetY: sample.offsetY,
      scale: sample.scale,
      seen: true,
    };
  }

  function startExit(blob      ) {
    // A card that leaves mid-entry closes from wherever its circle had reached,
    // keeping the spring's momentum.
    const entered = blob.enter === Infinity;
    const grow = entered ? 1 : blob.grow;
    if (grow < 0.05) return;
    if (exits.length >= MAX_EXITS) exits.shift();
    exits.push({
      hue: blob.hue,
      cx: blob.cx,
      cy: blob.cy,
      hw: blob.hw,
      hh: blob.hh,
      corner: cornerRadius(2 * blob.hw, 2 * blob.hh),
      rotation: blob.rotation,
      energy: blob.energy,
      calm: settings.reducedMotion,
      age: 0,
      grow,
      growVelocity: entered ? 0 : blob.growVelocity,
    });
  }

  function stepKinematics(blob      , sample            , dt        , teleport         ) {
    const rawVx = (sample.cx - blob.cx) / dt;
    const rawVy = (sample.cy - blob.cy) / dt;
    const rawVw = (sample.hw - blob.hw) / dt;
    const rawVh = (sample.hh - blob.hh) / dt;
    const previousVw = blob.vw;
    const previousVh = blob.vh;
    if (teleport) {
      blob.vx = blob.vy = blob.vw = blob.vh = 0;
    } else {
      const follow = 1 - Math.exp(-dt / 0.035);
      blob.vx += (rawVx - blob.vx) * follow;
      blob.vy += (rawVy - blob.vy) * follow;
      blob.vw += (rawVw - blob.vw) * follow;
      blob.vh += (rawVh - blob.vh) * follow;
    }
    blob.cx = sample.cx;
    blob.cy = sample.cy;
    blob.hw = sample.hw;
    blob.hh = sample.hh;
    blob.rotation = sample.rotation;
    blob.layer = sample.layer;
    blob.hue = sample.hue;
    blob.offsetX = sample.offsetX;
    blob.offsetY = sample.offsetY;
    blob.scale = sample.scale;

    const liftTarget = sample.lifted ? 1 : 0;
    blob.lift = teleport ? liftTarget : blob.lift + (liftTarget - blob.lift) * (1 - Math.exp(-dt / LIFT_TAU));
    if (Math.abs(liftTarget - blob.lift) < 0.01) blob.lift = liftTarget;

    const speed = Math.hypot(blob.vx, blob.vy) + 0.6 * (Math.abs(blob.vw) + Math.abs(blob.vh));
    const target = 1 - Math.exp(-speed / 700);
    const tau = target > blob.energy ? 0.05 : 0.45;
    blob.energy += (target - blob.energy) * (1 - Math.exp(-dt / tau));
    blob.hover += ((sample.hovered ? 1 : 0) - blob.hover) * (1 - Math.exp(-dt / 0.12));

    const held = isHeld(blob);

    if (settings.reducedMotion) {
      blob.strain = [0, 0, 0];
      blob.strainVelocity = [0, 0, 0];
      blob.melt = 0;
      blob.meltVelocity = 0;
      return;
    }

    const meltTarget = teleport ? 0 : smoothstep(120, 1000, Math.hypot(blob.vx, blob.vy)) * (held ? DRAG_MELT : 1);
    const meltAccel =
      MELT_OMEGA * MELT_OMEGA * (meltTarget - blob.melt) - 2 * MELT_DAMPING * MELT_OMEGA * blob.meltVelocity;
    blob.meltVelocity += meltAccel * dt;
    blob.melt = clamp(blob.melt + blob.meltVelocity * dt, -0.12, 1.2);

    // Jelly: the strain chases a velocity-aligned stretch through an
    // under-damped spring, so a card that stops overshoots into a squash.
    const moveSpeed = Math.hypot(blob.vx, blob.vy);
    let target00 = 0;
    let target01 = 0;
    let target11 = 0;
    if (moveSpeed > 1) {
      const amount = STRETCH_MAX * (1 - Math.exp(-moveSpeed / 1600));
      const dx = blob.vx / moveSpeed;
      const dy = blob.vy / moveSpeed;
      const squeeze = 0.35 * amount;
      target00 = amount * dx * dx - squeeze * dy * dy;
      target01 = (amount + squeeze) * dx * dy;
      target11 = amount * dy * dy - squeeze * dx * dx;
    }
    // Size changes (the layoutId flight, the panel landing) kick the jelly too.
    const kickX = teleport ? 0 : (-(blob.vw - previousVw) / dt / Math.max(40, blob.hw)) * SIZE_KICK;
    const kickY = teleport ? 0 : (-(blob.vh - previousVh) / dt / Math.max(40, blob.hh)) * SIZE_KICK;
    const targets         = [target00, target01, target11];
    const kicks         = [kickX, 0, kickY];
    const omega2 = JELLY_OMEGA * JELLY_OMEGA;
    const damping = 2 * JELLY_DAMPING * JELLY_OMEGA;
    for (let c = 0; c < 3; c++) {
      const accel = omega2 * (targets[c]  - blob.strain[c] ) - damping * blob.strainVelocity[c]  + kicks[c] ;
      blob.strainVelocity[c] = blob.strainVelocity[c]  + accel * dt;
      blob.strain[c] = clamp(blob.strain[c]  + blob.strainVelocity[c]  * dt, -STRAIN_LIMIT, STRAIN_LIMIT);
    }
  }

  function isHeld(blob      )          {
    return blob.layer === 'grid' && blob.enter === Infinity && Math.hypot(blob.offsetX, blob.offsetY) > HOLD_START;
  }

  function wobbleOf(blob      )         {
    const size = clamp(Math.min(blob.hw, blob.hh) / REACH_SIZE, 0.5, 1.2);
    return (blob.layer === 'panel' ? PANEL_WOBBLE : WOBBLE * size) * (1 - 0.6 * clamp(blob.melt, 0, 1));
  }

  function emitBlob(blob      , dt        ) {
    const corner = cornerRadius(2 * blob.hw, 2 * blob.hh);
    const hover = blob.hover * 0.55;
    const energy = Math.max(blob.energy, hover);
    // Bridges follow the melt, not the raw speed: a card rounds off before it
    // reaches for its neighbours, and lets go as soon as it lands.
    // Small cards on small screens reach proportionally, so a phone grid bridges
    // rather than fusing into one puddle.
    const reach = clamp(blob.melt, 0, 1) * clamp(Math.min(blob.hw, blob.hh) / REACH_SIZE, 0.55, 1);
    let k = K_REST + K_MOVING * reach * reach;
    // A dragged card stays in the grid field with a wide merge radius, so it
    // fuses with each card it crosses and pinches off as it leaves.
    if (isHeld(blob)) k = Math.max(k, K_DRAG * smoothstep(HOLD_START, 40, Math.hypot(blob.offsetX, blob.offsetY)));

    if (blob.enter !== Infinity) {
      emitEntering(blob, corner, k, energy, dt);
      return;
    }

    // The body trails the card slightly, so the stretch reads as drag, not scale.
    const lagX = clamp(-blob.vx * LAG_SECONDS, -LAG_LIMIT, LAG_LIMIT);
    const lagY = clamp(-blob.vy * LAG_SECONDS, -LAG_LIMIT, LAG_LIMIT);
    // Below 0 the spring has overshot on landing: the body swells a touch, then settles.
    const melt = blob.melt;
    const size = 1 - MELT_SHRINK * melt;
    const hw = blob.hw * size;
    const hh = blob.hh * size;
    // Rounds off early in the melt, so crossing cards overlap as pebbles rather than slabs.
    const round = smoothstep(0, 0.75, melt);
    const body = (layer       ) =>
      rect({
        cx: blob.cx + (settings.reducedMotion ? 0 : lagX),
        cy: blob.cy + (settings.reducedMotion ? 0 : lagY),
        hw,
        hh,
        corner: corner + (0.6 * Math.min(hw, hh) - corner) * round,
        k,
        layer,
        hue: blob.hue,
        energy,
        rotation: blob.rotation,
        strain: blob.strain,
        wobble: wobbleOf(blob),
        seed: blob.seed,
      });
    // Between layers the body is in both: the top copy fades in (or out) over
    // the grid copy, which stays whole until the lift completes.
    if (blob.lift < 1) body('grid');
    if (blob.lift > 0) body('panel');
  }

  function emitEntering(blob      , corner        , k        , energy        , dt        ) {
    const t = blob.enter;
    if (t < 0) return;
    if (settings.reducedMotion) {
      const grow = smoothstep(0, 0.35, t);
      blob.grow = grow;
      if (t >= 0.35) blob.enter = Infinity;
      rect({
        cx: blob.cx,
        cy: blob.cy,
        hw: blob.hw,
        hh: blob.hh,
        corner,
        k,
        layer: blob.layer,
        hue: blob.hue,
        energy,
        rotation: blob.rotation,
        erode: (1 - grow) * 22,
        wobble: wobbleOf(blob) * grow,
        seed: blob.seed,
      });
      return;
    }
    // A circle opens out of the card's centre on one spring that swells the
    // card a touch past its size before it settles.
    const accel = GROW_OMEGA * GROW_OMEGA * (1 - blob.grow) - 2 * GROW_DAMPING * GROW_OMEGA * blob.growVelocity;
    blob.growVelocity += accel * dt;
    blob.grow += blob.growVelocity * dt;
    rect({
      cx: blob.cx,
      cy: blob.cy,
      ...opening(blob.hw, blob.hh, corner, blob.grow),
      k,
      layer: blob.layer,
      hue: blob.hue,
      energy: Math.max(energy, 1 - clamp(blob.grow, 0, 1)),
      rotation: blob.rotation,
      strain: blob.strain,
    });
    if (t >= ENTER_TOTAL && Math.abs(blob.grow - 1) < 0.01 && Math.abs(blob.growVelocity) < 0.05) {
      blob.enter = Infinity;
      blob.grow = 1;
    }
  }

  function emitExit(exit      , dt        )          {
    exit.age += dt;
    if (exit.calm) {
      const u = smoothstep(0, 0.45, exit.age);
      rect({
        cx: exit.cx,
        cy: exit.cy,
        hw: exit.hw,
        hh: exit.hh,
        corner: exit.corner,
        k: K_REST,
        layer: 'grid',
        hue: exit.hue,
        energy: 0,
        erode: u * Math.min(exit.hw, exit.hh) * 1.05,
      });
      return exit.age < 0.45;
    }
    // The entry in reverse, on its spring: the corners round into a pill, the
    // pill into a circle, and the circle shrinks into the card's centre.
    const accel = -GROW_OMEGA * GROW_OMEGA * exit.grow - 2 * GROW_DAMPING * GROW_OMEGA * exit.growVelocity;
    exit.growVelocity += accel * dt;
    exit.grow += exit.growVelocity * dt;
    if (exit.grow <= 0) return false;
    rect({
      cx: exit.cx,
      cy: exit.cy,
      ...opening(exit.hw, exit.hh, exit.corner, exit.grow),
      k: K_REST,
      layer: 'grid',
      hue: exit.hue,
      energy: Math.max(exit.energy, 1 - clamp(exit.grow, 0, 1)),
      rotation: exit.rotation,
    });
    return true;
  }

  return {
    setOptions(next                          ) {
      Object.assign(settings, next);
    },
    /**
     * Advances by `dt` seconds. `viewport` is the canvas size in CSS px; pass
     * `teleport` when every card moved for a reason other than animation.
     */
    update(samples                       , dt        , viewport                           , teleport = false)              {
      const step = clamp(dt, 1 / 1000, 1 / 20);
      flow += step * (settings.reducedMotion ? CALM_FLOW : 1);
      const jump = 0.5 * Math.max(viewport[0], viewport[1]);
      for (const blob of blobs.values()) blob.seen = false;
      const entering         = [];

      for (const sample of samples) {
        if (!sample.present) continue;
        let blob = blobs.get(sample.id);
        if (!blob) {
          blob = createBlob(sample);
          blobs.set(sample.id, blob);
          entering.push(blob);
          continue;
        }
        blob.seen = true;
        const moved = Math.hypot(sample.cx - blob.cx, sample.cy - blob.cy);
        stepKinematics(blob, sample, step, teleport || moved > jump);
        if (blob.enter !== Infinity) blob.enter += step;
      }

      // Cards arriving together open in reading order, one after another.
      entering.sort((a, b) => a.cy - b.cy || a.cx - b.cx);
      entering.forEach((blob, rank) => {
        blob.enter = -rank * ENTER_STAGGER;
      });

      for (const [id, blob] of blobs) {
        if (blob.seen) continue;
        blobs.delete(id);
        startExit(blob);
      }

      count = 0;
      let panelHue = 0;
      let panelEnergy = 0;
      let panelLift = 0;
      let minCorner = Number.POSITIVE_INFINITY;
      for (const blob of blobs.values()) {
        minCorner = Math.min(minCorner, cornerRadius(2 * blob.hw, 2 * blob.hh));
        emitBlob(blob, step);
        if (blob.lift > panelLift) {
          panelLift = blob.lift;
          panelHue = blob.hue;
          panelEnergy = Math.max(blob.energy, blob.hover * 0.55);
        }
      }
      for (let i = exits.length - 1; i >= 0; i--) {
        if (!emitExit(exits[i] , step)) exits.splice(i, 1);
      }
      return { data, count, flow, panelHue, panelEnergy, panelLift, minCorner };
    },
  };
}

                                                         

function clamp(value        , min        , max        )         {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(edge0        , edge1        , value        )         {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * A card's shape `grow` of the way through opening out of its centre: a circle
 * until it meets the card's nearer sides, a pill until it meets the farther
 * ones, then the corners tighten to the card's own. Past 1 the card swells.
 */
function opening(hw        , hh        , corner        , grow        ) {
  const short = Math.min(hw, hh);
  const long = Math.max(hw, hh);
  // The circle's radius runs from 0 to the short half-size, on to the long
  // one, then on by as much as the corners have left to tighten.
  const radius = Math.max(0, grow) * (long + Math.max(0, short - corner));
  const swell = 1 + ENTER_SWELL * Math.max(0, grow - 1);
  return {
    hw: Math.min(radius, hw) * swell,
    hh: Math.min(radius, hh) * swell,
    // While the circle is smaller than the card the rect clamps this to its
    // half-size, so it stays round.
    corner: clamp(Math.min(radius, short) - Math.max(0, radius - long), corner, short),
  };
}

/** FNV-1a: a stable seed per card id. */
function hashString(text        )         {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}


/** field.wgsl reads the wobble phase and amplitude from one float: phase * 16 + amplitude. */
function wobbleCode(seed        , amplitude        )         {
  return (seed % 64) * 16 + clamp(amplitude, 0, 15.9);
}


  var FORMAT = "rgba16float";
  var LIGHT_HEIGHT = 380;
  var LOOK = { refraction: 8, dispersion: 0.02, lens: 20, bloom: 0.06, exposure: 1 };

  start().catch(function (error) {
    wrap.classList.remove("is-liquid");
    console.warn("Liquid cards unavailable:", error);
  });

  async function start() {
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return;
    var device = await adapter.requestDevice();
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "skills-liquid-canvas";
    var context = canvas.getContext("webgpu");
    var screenFormat = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device: device, format: screenFormat, alphaMode: "opaque" });

    var pipelines = {};
    await Promise.all(Object.keys(SHADERS).map(async function (name) {
      var module = device.createShaderModule({ label: name, code: SHADERS[name] });
      pipelines[name] = await device.createRenderPipelineAsync({
        label: name,
        layout: "auto",
        vertex: { module: module, entryPoint: "vs_main" },
        fragment: { module: module, entryPoint: "fs_main", targets: [{ format: name === "composite" ? screenFormat : FORMAT }] }
      });
    }));

    var sampler = device.createSampler({ minFilter: "linear", magFilter: "linear" });
    function uniform(bytes) {
      var data = new ArrayBuffer(bytes);
      return {
        f: new Float32Array(data),
        u: new Uint32Array(data),
        buffer: device.createBuffer({ size: bytes, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
        write: function () { device.queue.writeBuffer(this.buffer, 0, data); }
      };
    }
    // Sizes and field order follow each WGSL struct's std140-style layout.
    var u = {
      backdrop: uniform(32), field: uniform(16 + MAX_PRIMS * PRIM_FLOATS * 4), shade: uniform(64),
      bright: uniform(16), blurX: uniform(32), blurY: uniform(32), composite: uniform(16)
    };

    var size = null;
    var tex = {};
    var binds = {};

    function bind(pipeline, entries) {
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: entries.map(function (resource, i) { return { binding: i, resource: resource }; })
      });
    }

    function resize(rect) {
      var dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      var limit = device.limits.maxTextureDimension2D;
      var w = Math.max(1, Math.min(limit, Math.round(rect.width * dpr)));
      var h = Math.max(1, Math.min(limit, Math.round(rect.height * dpr)));
      if (size && size.w === w && size.h === h) return;
      var css = [Math.max(1, Math.round(w / dpr)), Math.max(1, Math.round(h / dpr))];
      size = { w: w, h: h, dpr: dpr, css: css };
      canvas.width = w;
      canvas.height = h;
      Object.keys(tex).forEach(function (k) { tex[k].destroy(); });
      function target(width, height) {
        return device.createTexture({
          size: [Math.max(1, width), Math.max(1, height)],
          format: FORMAT,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
        });
      }
      var qw = Math.round(w / 4), qh = Math.round(h / 4);
      tex = {
        backdrop: target(w, h), field: target(css[0], css[1]), scene: target(w, h),
        bloomA: target(qw, qh), bloomB: target(qw, qh)
      };
      var view = {};
      Object.keys(tex).forEach(function (k) { view[k] = tex[k].createView(); });
      function buf(x) { return { buffer: x.buffer }; }
      binds = {
        backdrop: bind(pipelines.backdrop, [buf(u.backdrop)]),
        field: bind(pipelines.field, [buf(u.field)]),
        shade: bind(pipelines.shade, [view.field, view.backdrop, sampler, buf(u.shade)]),
        bright: bind(pipelines.bright, [view.scene, sampler, buf(u.bright)]),
        blurX: bind(pipelines.blur, [view.bloomA, sampler, buf(u.blurX)]),
        blurY: bind(pipelines.blur, [view.bloomB, sampler, buf(u.blurY)]),
        composite: bind(pipelines.composite, [view.scene, view.bloomA, sampler, buf(u.composite)])
      };
      binds.views = view;
      var texel = [1 / Math.max(1, qw), 1 / Math.max(1, qh)];
      u.bright.f.set([1 / w, 1 / h, 1.0, 0.5]);
      u.bright.write();
      u.blurX.f.set([texel[0], texel[1], 1, 0, 0.6]);
      u.blurX.write();
      u.blurY.f.set([texel[0], texel[1], 0, 1, 0.6]);
      u.blurY.write();
      u.composite.f.set([w / h, LOOK.bloom, LOOK.exposure, 0.16]);
      u.composite.write();
    }

    function pass(encoder, view, pipeline, group) {
      var p = encoder.beginRenderPass({
        colorAttachments: [{ view: view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }]
      });
      p.setPipeline(pipeline);
      p.setBindGroup(0, group);
      p.draw(3);
      p.end();
    }

    var dynamics = createDynamics({ smoothness: 1, reducedMotion: false });
    var pointer = null;
    var light = null;
    var time = 0;
    var last = 0;
    var width = 0;
    var frameId = 0;
    var onScreen = true;
    var stopped = false;

    function sample(origin) {
      return cards.filter(function (card) { return !card.hidden; }).map(function (card) {
        var r = card.getBoundingClientRect();
        return {
          id: card.id, layer: "grid",
          cx: r.left - origin.left + r.width / 2, cy: r.top - origin.top + r.height / 2,
          hw: r.width / 2, hh: r.height / 2,
          rotation: 0, offsetX: 0, offsetY: 0, scale: 1,
          hue: Number(card.getAttribute("data-hue")) || 0,
          present: true, hovered: card.matches(":hover, :focus-within"), lifted: false
        };
      });
    }

    function render(now) {
      frameId = 0;
      if (stopped || !onScreen) return;
      var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      time += dt;
      var rect = canvas.getBoundingClientRect();
      if (rect.width >= 1 && rect.height >= 1) {
        resize(rect);
        var css = size.css;
        // Only a width change is a re-layout; a height change is search filtering, which should flow.
        var teleport = rect.width !== width;
        width = rect.width;

        var orbit = time * 0.22;
        var idle = !pointer || now - pointer.at > 4000;
        var tx = idle ? rect.width * (0.5 + 0.34 * Math.cos(orbit)) : pointer.x;
        var ty = idle ? rect.height * (0.24 + 0.12 * Math.sin(orbit * 1.7)) : pointer.y;
        if (!light) light = [tx, ty];
        var follow = 1 - Math.exp(-dt / (idle ? 0.6 : 0.09));
        light[0] += (tx - light[0]) * follow;
        light[1] += (ty - light[1]) * follow;

        var liquid = dynamics.update(sample(rect), dt, [rect.width, rect.height], teleport);
        var lens = Math.max(4, Math.min(LOOK.lens, liquid.minCorner - 1));

        u.backdrop.f.set([css[0], css[1], liquid.flow, 0, size.dpr]);
        u.backdrop.write();
        u.field.f.set([css[0], css[1]]);
        u.field.u[2] = liquid.count;
        u.field.f[3] = liquid.flow;
        u.field.f.set(liquid.data, 4);
        u.field.write();
        u.shade.f.set([
          css[0], css[1], 1 / css[0], 1 / css[1], light[0], light[1], LIGHT_HEIGHT, size.dpr,
          (LOOK.refraction * lens) / LOOK.lens, LOOK.dispersion, lens, 0,
          liquid.panelHue, liquid.panelEnergy, liquid.panelLift
        ]);
        u.shade.write();

        var encoder = device.createCommandEncoder();
        var v = binds.views;
        pass(encoder, v.backdrop, pipelines.backdrop, binds.backdrop);
        pass(encoder, v.field, pipelines.field, binds.field);
        pass(encoder, v.scene, pipelines.shade, binds.shade);
        pass(encoder, v.bloomA, pipelines.bright, binds.bright);
        pass(encoder, v.bloomB, pipelines.blur, binds.blurX);
        pass(encoder, v.bloomA, pipelines.blur, binds.blurY);
        pass(encoder, context.getCurrentTexture().createView(), pipelines.composite, binds.composite);
        device.queue.submit([encoder.finish()]);
      }
      schedule();
    }

    function schedule() {
      if (!frameId && !stopped && onScreen) frameId = requestAnimationFrame(render);
    }

    function onPointerMove(e) {
      var r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() };
    }
    function onPointerLeave() { pointer = null; }

    // Search filtering reflows the grid at once. Replay each card's move from
    // where it was (FLIP), so the glass has motion to follow.
    var before = new Map();
    function rememberPlaces() {
      before.clear();
      cards.forEach(function (card) { if (!card.hidden) before.set(card, card.getBoundingClientRect()); });
    }
    function replayMoves() {
      before.forEach(function (from, card) {
        if (card.hidden) return;
        var to = card.getBoundingClientRect();
        var dx = from.left - to.left, dy = from.top - to.top;
        if (dx || dy) {
          card.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
            { duration: 520, easing: "cubic-bezier(0.3, 1.15, 0.4, 1)" });
        }
      });
    }

    var observer = new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      last = 0;
      schedule();
    });

    function dispose() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      wrap.removeEventListener("pointermove", onPointerMove);
      wrap.removeEventListener("pointerleave", onPointerLeave);
      if (input) {
        input.removeEventListener("input", rememberPlaces, true);
        input.removeEventListener("input", replayMoves);
      }
      calm.removeEventListener("change", dispose);
      wrap.classList.remove("is-liquid");
      canvas.remove();
      device.destroy();
    }

    device.lost.then(dispose);
    calm.addEventListener("change", dispose);
    window.addEventListener("pagehide", function (e) { if (!e.persisted) dispose(); });
    wrap.addEventListener("pointermove", onPointerMove);
    wrap.addEventListener("pointerleave", onPointerLeave);
    if (input) {
      // Capture runs before skills-search.js filters, the plain listener after it.
      input.addEventListener("input", rememberPlaces, true);
      input.addEventListener("input", replayMoves);
    }

    wrap.prepend(canvas);
    wrap.classList.add("is-liquid");
    observer.observe(wrap);
    schedule();
  }
})();
