// Spiral Galaxy, the closing section of /life/: 4,600 stars converge out of a
// scattered sky into five spiral arms, flow inward along them, bloom and flare,
// turn when dragged and scatter under the mouse.
//
// Ported from vgpu's "spiral-galaxy" example (MIT, (c) Vercel Inc.,
// github.com/vercel-labs/vgpu, apps/docs/examples/spiral-galaxy, commit
// 3f4da57). Same treatment as black-hole-lite.js: this site has no build step,
// so the TypeScript and the vgpu wrapper are rewritten against raw WebGPU, the
// WGSL is inlined with the few @vgpu/wgsl-std helpers it imports, and the
// lil-gui panel is dropped. The simulation and post-processing shaders are the
// example's own.
//
// Not ported: the example draws the "6" from OpenAI's GPT-6 launch page (its
// outline and palette, per the example's field.ts). These arms are original
// log spirals in this site's blue and amber.
//
// The section ships hidden and only appears when WebGPU is there to draw it.
// While it fills the screen the black hole behind it is faded out and paused,
// so the page never runs both at once.
(function () {
  "use strict";

  var section = document.querySelector("[data-galaxy]");
  var canvas = section && section.querySelector("canvas");
  if (!canvas || !navigator.gpu || typeof IntersectionObserver === "undefined") return;
  var navLink = document.querySelector('.section-nav-link[data-section="galaxy"]');

  var PATH_SAMPLES = 512, STAR_FLOATS = 24, LAYER_FLOATS = 8, PROJECTED_BYTES = 48;
  var MAX_FLARES = 8, MAX_DPR = 1.6, SETTLE_SECONDS = 6, HDR = "rgba16float";
  var DIRT_SIZE = [256, 192];
  var TILT = 0.85; // a gentle inclination, so it reads as a disc and not a target
  var FIT_WIDTH = 10.4; // world units that must stay on screen: the outer arms plus their spread
  var REPEL_RADIUS = 176; // CSS px around the mouse

  var PALETTE = ["#6ec1ff", "#bfe3ff", "#f59e0b", "#fcc66b", "#f5f6fb"];
  var HERO_SEEDS = [0.08, 0.58, 0.22, 0.68, 0.44]; // a different tint per arm's flare
  var AMBIENT = "#1e3a5c";

  // Each arm winds from radius r0 at angle `from` (in turns) in to r1 over
  // `turns` turns. Listed inner to outer: later arms trail a drag a bit more.
  var ARMS = [
    { r0: 2.4, r1: 0.3, from: 0.55, turns: 1.1, depth: 0.3, speed: 0.03, strong: true },
    { r0: 4.5, r1: 0.45, from: 0.0, turns: 1.3, depth: 0.55, speed: 0.025, strong: true },
    { r0: 4.5, r1: 0.45, from: 0.5, turns: 1.3, depth: -0.55, speed: 0.021, strong: true },
    { r0: 4.9, r1: 1.7, from: 0.24, turns: 0.7, depth: -0.7, speed: 0.018, strong: false },
    { r0: 4.9, r1: 1.7, from: 0.74, turns: 0.7, depth: 0.7, speed: 0.016, strong: false }
  ];

  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var smoothstep = function (x, e0, e1) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  var positiveModulo = function (v, m) { return ((v % m) + m) % m; };

  // ----------------------------------------------------------------- field ---
  // Deterministic: seeded randomness, so every visit draws the same galaxy.

  function mulberry32(seed) {
    var state = seed >>> 0;
    return function () {
      var t = (state += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
    };
  }

  function srgb(hex) {
    var v = parseInt(hex.slice(1), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }

  function linear(hex) {
    return srgb(hex).map(function (c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  }

  // Resamples an arm by arc length into PATH_SAMPLES xyz points, with a depth
  // wave that gives the disc parallax when turned.
  function buildPath(arm, layer) {
    var fine = 2048;
    var xs = new Float64Array(fine + 1), ys = new Float64Array(fine + 1), len = new Float64Array(fine + 1);
    for (var i = 0; i <= fine; i++) {
      var t = i / fine;
      var r = arm.r0 * Math.pow(arm.r1 / arm.r0, t);
      var a = 2 * Math.PI * (arm.from + arm.turns * t);
      xs[i] = r * Math.cos(a);
      ys[i] = r * Math.sin(a) * TILT;
      if (i) len[i] = len[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
    }
    var out = new Float32Array(PATH_SAMPLES * 4), seg = 0;
    for (var k = 0; k < PATH_SAMPLES; k++) {
      var u = k / (PATH_SAMPLES - 1), target = u * len[fine];
      while (seg < fine - 1 && len[seg + 1] < target) seg++;
      var blend = clamp((target - len[seg]) / Math.max(len[seg + 1] - len[seg], 1e-9), 0, 1);
      out[4 * k] = lerp(xs[seg], xs[seg + 1], blend);
      out[4 * k + 1] = lerp(ys[seg], ys[seg + 1], blend);
      out[4 * k + 2] = Math.sin(u * Math.PI * 1.35 + 0.82 * layer) * arm.depth * 1.4 * Math.sin(u * Math.PI);
      out[4 * k + 3] = 1;
    }
    return out;
  }

  function samplePath(paths, base, t) {
    var scaled = clamp(t, 0, 1) * (PATH_SAMPLES - 1);
    var lower = Math.floor(scaled), upper = Math.min(lower + 1, PATH_SAMPLES - 1), blend = scaled - lower;
    var a = 4 * (base + lower), b = 4 * (base + upper);
    return [lerp(paths[a], paths[b], blend), lerp(paths[a + 1], paths[b + 1], blend), lerp(paths[a + 2], paths[b + 2], blend)];
  }

  function generateField() {
    var density = 4, starSize = 2.05, scatter = 0.4, falloff = 0.22;
    var counts = ARMS.map(function (arm) { return Math.round((arm.strong ? 220 : 170) * density); });
    var backgrounds = counts.map(function (c) { return Math.ceil((0.12 * c) / 0.88); });
    var clusterCount = Math.round(24 * density);
    var total = clusterCount;
    counts.forEach(function (c, i) { total += c + backgrounds[i]; });

    var stars = new Float32Array(total * STAR_FLOATS), written = 0;
    var paths = new Float32Array(ARMS.length * PATH_SAMPLES * 4);
    var colors = PALETTE.map(linear);
    var layers = [];

    function colorFor(seed) {
      return colors[seed < 0.36 ? 0 : seed < 0.52 ? 1 : seed < 0.64 ? 2 : seed < 0.74 ? 3 : 4];
    }
    function repelMass(size) { return lerp(0.65, 2.4, smoothstep(size, 1, 14)); }
    function hash(a, b, x, y) {
      var v = 43758.5453 * Math.sin(a * x + b * y);
      return v - Math.floor(v);
    }
    // Field order matches `struct Star` in the simulate shader.
    function write(pos, layer, progress, across, depth, brightness, scale, opacity, phase, rate, color, background) {
      stars.set([
        pos[0], pos[1], pos[2], layer, progress, across, depth, brightness, scale, opacity, phase, rate,
        color[0], color[1], color[2], 0, background, repelMass(0.35 + 3.8 * scale),
        hash(progress, phase, 127.1, 311.7), hash(phase, scale, 269.5, 183.3),
        hash(progress, brightness, 419.2, 371.9), hash(opacity, rate, 157.3, 283.9)
      ], written * STAR_FLOATS);
      return written++;
    }

    ARMS.forEach(function (arm, layer) {
      var base = layer * PATH_SAMPLES;
      paths.set(buildPath(arm, layer), base * 4);
      var rand = mulberry32(0x243f6a88 ^ ((layer + 1) * 0x9e3779b9));
      var colorRand = mulberry32(0xa4093822 ^ ((layer + 1) * 0x299f31d0));
      var starCount = counts[layer], count = starCount + backgrounds[layer];
      var heroIndex = written, bestScale = -Infinity, step = 1 / (PATH_SAMPLES - 1);

      for (var i = 0; i < count; i++) {
        var seed = rand();
        // Bunch stars toward the middle of the arm.
        var progress = positiveModulo(seed, 1) + (falloff * Math.sin(positiveModulo(seed, 1) * 2 * Math.PI)) / (2 * Math.PI);
        var mid = Math.sin(clamp(progress, 0, 1) * Math.PI);
        var point = samplePath(paths, base, progress);
        var before = samplePath(paths, base, Math.max(progress - step, 0));
        var after = samplePath(paths, base, Math.min(progress + step, 1));
        var tx = after[0] - before[0], ty = after[1] - before[1], tl = Math.hypot(tx, ty) || 1;
        var acrossX = -ty / tl, acrossY = tx / tl;
        var spread = scatter * lerp(0.3, 1, mid) * (0.22 + 0.78 * rand());
        var across = (rand() + rand() - 1) * spread;
        var depth = (rand() + rand() - 1) * spread * 0.65;
        var brightBase = arm.strong ? 0.085 : 0.055;
        var bright = rand() < lerp(brightBase * 0.22, brightBase, mid);
        var scale = (bright ? 0.85 + 1.25 * rand() : 0.12 + Math.pow(rand(), 2.4) * 0.68) * starSize;
        var brightness = (bright ? 2 + 1.5 * rand() : 0.56 + 0.78 * rand()) * (arm.strong ? 1 : 0.82);
        var opacity = 0.82 + 0.16 * rand();
        var phase = rand() * Math.PI * 2;
        var rate = 0.65 + 0.7 * rand();
        var index = write(
          [point[0] + acrossX * across, point[1] + acrossY * across, point[2] + depth],
          layer, seed, across, depth, brightness, scale, opacity, phase, rate,
          colorFor(colorRand()), i < starCount ? 0 : 1
        );
        if (i < starCount && scale > bestScale) {
          bestScale = scale;
          heroIndex = index;
        }
      }

      // The brightest star of each arm drives a lens flare.
      var h = heroIndex * STAR_FLOATS;
      stars[h + 8] = Math.max(stars[h + 8], (arm.strong ? 2.2 : 2.05) * starSize);
      stars[h + 7] = Math.max(stars[h + 7], arm.strong ? 3.35 : 2.85);
      stars[h + 15] = 1;
      stars[h + 17] = repelMass(0.35 + 3.8 * stars[h + 8]);
      stars.set(colorFor(HERO_SEEDS[layer]), h + 12);
      // Paths run outer to inner, so a positive speed flows toward the core.
      layers.push({ isCore: false, speed: arm.speed, lag: 0.18 + 0.17 * layer, sampleBase: base });
    });

    // The bright core.
    var coreLayer = layers.length;
    var rand = mulberry32(0xb7e15162), colorRand = mulberry32(0xc0ac29b7);
    var coreHero = written, best = -Infinity;
    for (var j = 0; j < clusterCount; j++) {
      var radius = Math.pow(rand(), 2.4) * 0.42;
      var angle = rand() * Math.PI * 2;
      var z = (rand() - 0.5) * 0.16;
      var centrality = 1 - radius / 0.42;
      var b = 1.2 + 2.8 * centrality + 0.6 * rand();
      var colorSeed = centrality > 0.74 ? 0.99 : colorRand();
      var s = (0.28 + 1.45 * centrality + 0.45 * rand()) * starSize * 0.8;
      var o = 0.62 + 0.38 * centrality;
      var ph = rand() * Math.PI * 2;
      var ra = 0.55 + 0.45 * rand();
      var at = write([Math.cos(angle) * radius, Math.sin(angle) * radius * 0.72, z], coreLayer, 0, 0, 0, b, s, o, ph, ra, colorFor(colorSeed), 0);
      if (b * s > best) {
        best = b * s;
        coreHero = at;
      }
    }
    stars[coreHero * STAR_FLOATS + 15] = 1;
    layers.push({ isCore: true, speed: 0, lag: 0, sampleBase: 0 });

    return { count: total, stars: stars, paths: paths, layers: layers, coreLayer: coreLayer };
  }

  // ------------------------------------------------------------- animation ---
  // The converging intro, drag rotation with per-arm lag, flow along the arms
  // and the mouse-repel input the compute pass reads.

  function createAnimation(field, reduced) {
    var duration = 5.5, flowSpeed = reduced ? 0 : 0.8, twinkleSpeed = reduced ? 0 : 0.62;
    var intensity = 1.35, rotationLag = 0.68;
    var layerData = new Float32Array(field.layers.length * LAYER_FLOATS);
    var layerSpin = field.layers.map(function () { return { x: 0, y: 0 }; });
    var pathOffset = field.layers.map(function () { return 0; });
    var rotation = { x: 0, y: 0 }, spin = { x: 0, y: 0 };
    var pointer = { active: false, pressed: false, x: 0, y: 0 };
    var lastPointer = { x: 0, y: 0 }, previous = { x: 0, y: 0 };
    var wasActive = false, elapsed = 0, introElapsed = reduced ? duration : 0, returning = false;
    var coreTarget = 0, coreRotation = 0, motionAge = SETTLE_SECONDS, remaining = 0;

    var animation = {
      layerData: layerData,
      spin: spin,
      motionDirty: false,
      update: update,
      rotate: function (x, y) {
        rotation.x = clamp(rotation.x + x, -4 * Math.PI, 4 * Math.PI);
        rotation.y = clamp(rotation.y + y, -4 * Math.PI, 4 * Math.PI);
        returning = false;
      },
      // Letting go springs back to face the viewer.
      release: function () {
        rotation.x = 0;
        rotation.y = 0;
        returning = true;
      },
      setPointer: function (x, y, pressed) {
        pointer.active = true;
        pointer.pressed = pressed;
        pointer.x = clamp(x, -1, 1);
        pointer.y = clamp(y, -1, 1);
      },
      clearPointer: function () {
        pointer.active = false;
        pointer.pressed = false;
      },
      // Repel offsets are in screen space, so a resize invalidates them.
      resetMotion: function () {
        motionAge = SETTLE_SECONDS;
        remaining = 0;
        wasActive = false;
        animation.motionDirty = true;
      }
    };

    function update(dt) {
      if (!reduced) {
        elapsed += dt;
        introElapsed = Math.min(introElapsed + dt, duration);
      }
      var intro = reduced ? 1 : clamp(introElapsed / duration, 0, 1);
      var visibility = smoothstep(intro, 0.55, 1);

      var spring = returning ? 5.5 : 14;
      var k = 1 - Math.exp(-spring * dt);
      spin.x = lerp(spin.x, rotation.x, k);
      spin.y = lerp(spin.y, rotation.y, k);

      coreTarget += dt * 0.36 * flowSpeed;
      var delta = Math.atan2(Math.sin(coreTarget - coreRotation), Math.cos(coreTarget - coreRotation));
      coreRotation += delta * (1 - Math.exp(-14 * dt));

      field.layers.forEach(function (layer, i) {
        var o = i * LAYER_FLOATS;
        if (layer.isCore) {
          layerData[o] = spin.x * visibility + 0.08 * Math.sin(0.22 * elapsed) * visibility;
          layerData[o + 1] = spin.y * visibility + 0.14 * Math.cos(0.28 * elapsed) * visibility;
          layerData[o + 2] = coreRotation * visibility;
          layerData[o + 6] = 1.22;
          return;
        }
        var s = layerSpin[i];
        var kl = 1 - Math.exp(-(spring / (1 + layer.lag * rotationLag * 2.5)) * dt);
        s.x = lerp(s.x, rotation.x, kl);
        s.y = lerp(s.y, rotation.y, kl);
        pathOffset[i] = positiveModulo(pathOffset[i] + dt * layer.speed * flowSpeed * visibility, 1);
        layerData[o] = s.x * visibility;
        layerData[o + 1] = s.y * visibility;
        layerData[o + 3] = pathOffset[i];
        layerData[o + 4] = layer.sampleBase;
        layerData[o + 5] = 1;
        layerData[o + 6] = 1;
      });

      // Hover (not drag) pushes stars along the mouse's path. The age advances
      // before it is read, so a frame with an impulse still coasts one step.
      motionAge = Math.min(SETTLE_SECONDS, motionAge + dt);
      var age = motionAge, impulseX = 0, impulseY = 0, hasImpulse = false;
      var active = !reduced && pointer.active && !pointer.pressed;
      if (active) {
        previous.x = lastPointer.x;
        previous.y = lastPointer.y;
        lastPointer.x = pointer.x;
        lastPointer.y = pointer.y;
        if (wasActive) {
          impulseX = lastPointer.x - previous.x;
          impulseY = lastPointer.y - previous.y;
          if (impulseX * impulseX + impulseY * impulseY > 1e-8) {
            hasImpulse = true;
            remaining = SETTLE_SECONDS;
          }
        } else {
          previous.x = lastPointer.x;
          previous.y = lastPointer.y;
        }
      }
      wasActive = active;
      remaining = Math.max(0, remaining - dt);
      if (hasImpulse) motionAge = 0;

      return {
        time: elapsed,
        intro: intro,
        twinkleSpeed: twinkleSpeed * visibility,
        intensity: intensity,
        repelEnabled: !reduced && (remaining > 0 || hasImpulse) ? 1 : 0,
        repelImpulse: hasImpulse ? 1 : 0,
        repelAge: age,
        pointer: [lastPointer.x, lastPointer.y],
        previous: [previous.x, previous.y],
        impulse: [impulseX, impulseY]
      };
    }

    return animation;
  }

  // ----------------------------------------------------------------- input ---
  // Mouse only, unlike the example (it set touch-action: none): this canvas
  // fills the screen, and a touch drag has to keep scrolling the page.

  function installInput(animation, signal) {
    var drag = null;
    function ndc(e) {
      var r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
    }
    function on(type, fn) { canvas.addEventListener(type, fn, { signal: signal }); }
    function finish(e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null;
      animation.release();
      var p = ndc(e);
      if (Math.abs(p[0]) <= 1 && Math.abs(p[1]) <= 1) animation.setPointer(p[0], p[1], false);
      else animation.clearPointer();
    }
    on("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0 || drag) return;
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      var p = ndc(e);
      animation.setPointer(p[0], p[1], true);
    });
    on("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      var p = ndc(e);
      if (drag) {
        if (e.pointerId !== drag.id) return;
        animation.rotate((e.clientY - drag.y) * 0.005, (e.clientX - drag.x) * 0.005);
        drag.x = e.clientX;
        drag.y = e.clientY;
        animation.setPointer(p[0], p[1], true);
      } else if (e.buttons === 0) {
        animation.setPointer(p[0], p[1], false);
      }
    });
    on("pointerup", finish);
    on("pointercancel", finish);
    on("pointerleave", function () { if (!drag) animation.clearPointer(); });
    on("keydown", function (e) {
      var step = { ArrowDown: [0.08, 0], ArrowUp: [-0.08, 0], ArrowRight: [0, 0.08], ArrowLeft: [0, -0.08] }[e.key];
      if (!step) return;
      e.preventDefault(); // arrows turn the galaxy instead of scrolling the page
      animation.rotate(step[0], step[1]);
    });
    on("keyup", function (e) { if (e.key.indexOf("Arrow") === 0) animation.release(); });
    on("blur", function () {
      drag = null;
      animation.clearPointer();
      animation.release();
    });
  }

  // ---------------------------------------------------------------- shaders ---

  // One thread per star: flow along its arm, the converging intro, drag
  // rotation and mouse repel; writes the screen-space record the draw expands.
  var SIMULATE_WGSL = `
struct Star {
  position: vec3f, layer: f32, progress: f32, across: f32, depth: f32, brightness: f32,
  scale: f32, opacity: f32, twinklePhase: f32, twinkleRate: f32, color: vec3f, hero: f32,
  background: f32, mass: f32, scatterX: f32, scatterY: f32, scatterZ: f32, clearance: f32,
  pad0: f32, pad1: f32,
}
struct Layer { rotation: vec3f, pathOffset: f32, sampleBase: f32, pathMotion: f32, intensity: f32, pad: f32 }
struct Projected {
  ndc: vec2f, diameter: f32, brightness: f32, color: vec3f, opacity: f32, rays: f32,
  pad0: f32, pad1: f32, pad2: f32,
}
struct Params {
  viewport: vec2f, world: vec2f, scatter: vec2f, pointer: vec2f, previous: vec2f, impulse: vec2f,
  cameraY: f32, pixelRatio: f32, time: f32, intro: f32, densityFalloff: f32, sizeFalloff: f32,
  twinkleSpeed: f32, intensity: f32, backgroundEnabled: f32, repelEnabled: f32, repelImpulse: f32,
  repelAge: f32, repelRadius: f32, count: u32, coreLayer: u32, pad: f32,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> stars: array<Star>;
@group(0) @binding(2) var<storage, read> paths: array<vec4f>;
@group(0) @binding(3) var<storage, read> layers: array<Layer>;
@group(0) @binding(4) var<storage, read_write> motion: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> projected: array<Projected>;
@group(0) @binding(6) var<storage, read_write> flares: array<vec4f>;

const PI = 3.14159265359;
const PATH_SAMPLES = 512.0;
const SETTLE_SECONDS = 6.0;
const REVEAL_END = 0.2;

fn samplePath(base: u32, progress: f32) -> vec3f {
  let scaled = clamp(progress, 0.0, 1.0) * (PATH_SAMPLES - 1.0);
  let lower = floor(scaled);
  let upper = min(lower + 1.0, PATH_SAMPLES - 1.0);
  return mix(paths[base + u32(lower)].xyz, paths[base + u32(upper)].xyz, scaled - lower);
}

// Analytic coast: a repelled star drifts on its velocity while a spring pulls it home.
fn coast(state: vec4f, mass: f32, age: f32) -> vec4f {
  let drag = 2.3 / sqrt(mass);
  let velocityDecay = exp(-drag * age);
  let returnDecay = exp(-age);
  return vec4f(
    state.xy * returnDecay + state.zw * (returnDecay - velocityDecay) / (drag - 1.0),
    state.zw * velocityDecay,
  );
}

// Each star orbits its scattered sky position while being pulled onto its arm.
fn introMotion(position: vec3f, scattered: vec3f, progress: f32, seed: f32, travelSeed: f32) -> vec3f {
  if (progress >= 1.0) {
    return position;
  }
  let start = 0.14 + seed * 0.18;
  let duration = 0.58 + travelSeed * 0.1;
  let local = clamp((progress - start) / duration, 0.0, 1.0);
  let smoothPull = local * local * local * (local * (local * 6.0 - 15.0) + 10.0);
  let pull = mix(smoothPull, sin(smoothPull * PI * 0.5), 0.5);
  let angle = sin(pull * PI) * (0.44 + seed * 0.22);
  let c = cos(angle);
  let s = sin(angle);
  let orbiting = vec3f(scattered.x * c - scattered.y * s, scattered.x * s + scattered.y * c, scattered.z);
  return mix(orbiting, position, pull);
}

fn revealProgress(progress: f32, seed: f32) -> f32 {
  let delay = seed * 0.015;
  return smoothstep(delay, 0.14 + delay, progress) * mix(0.2, 1.0, smoothstep(0.2, 1.0, progress));
}

// Euler XYZ: apply Z, then Y, then X.
fn rotateEuler(v: vec3f, r: vec3f) -> vec3f {
  let cz = cos(r.z);
  let sz = sin(r.z);
  var p = vec3f(v.x * cz - v.y * sz, v.x * sz + v.y * cz, v.z);
  let cy = cos(r.y);
  let sy = sin(r.y);
  p = vec3f(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  let cx = cos(r.x);
  let sx = sin(r.x);
  return vec3f(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
}

fn edgeVisibility(ndc: vec2f) -> f32 {
  return 1.0 - smoothstep(0.88, 1.08, max(abs(ndc.x), abs(ndc.y)));
}

@compute @workgroup_size(64)
fn cs_main(@builtin(global_invocation_id) gid: vec3u) {
  let index = gid.x;
  if (index >= params.count) {
    return;
  }
  let star = stars[index];
  let layerIndex = u32(star.layer);
  let layer = layers[layerIndex];

  // Flow along the arm; densityFalloff bunches stars toward its middle.
  let pathPhase = fract(star.progress + layer.pathOffset);
  let progress = pathPhase + params.densityFalloff * sin(pathPhase * 2.0 * PI) / (2.0 * PI);
  let middle = sin(clamp(progress, 0.0, 1.0) * PI);
  var sizeEnvelope = mix(1.0, 0.14 + 0.86 * pow(max(middle, 0.0), 0.68), params.sizeFalloff);
  var endpoint = smoothstep(0.0, 0.055, progress) * (1.0 - smoothstep(0.945, 1.0, progress));
  var animated = star.position;
  if (layer.pathMotion > 0.5) {
    let base = u32(layer.sampleBase);
    let step = 1.0 / (PATH_SAMPLES - 1.0);
    let onPath = samplePath(base, progress);
    let before = samplePath(base, max(progress - step, 0.0));
    let after = samplePath(base, min(progress + step, 1.0));
    let tangent = normalize(after - before);
    let across = normalize(vec3f(-tangent.y, tangent.x, 0.0));
    animated = onPath + across * star.across + vec3f(0.0, 0.0, star.depth);
  } else {
    sizeEnvelope = 1.0;
    endpoint = 1.0;
  }

  // Before the intro every star fills the sky; background stars stay there.
  let sx = star.scatterX;
  let sy = star.scatterY;
  let sz = star.scatterZ;
  let scattered = vec3f((sx - 0.5) * params.scatter.x, (fract(sy) - 0.5) * params.scatter.y, (sz - 0.5) * 0.5);
  let background = star.background * params.backgroundEnabled;
  animated = mix(animated, scattered, background);
  animated = introMotion(animated, scattered, mix(params.intro, 1.0, background), sz, sy);

  let twinkle = 0.86 + 0.14 * sin(star.twinklePhase + params.time * params.twinkleSpeed * star.twinkleRate);
  let brightness = params.intensity * layer.intensity * star.brightness * twinkle;
  var opacity = star.opacity * endpoint * (0.92 + twinkle * 0.08);
  let rays = smoothstep(1.45, 2.8, star.brightness);
  var reveal = revealProgress(params.intro, sz);
  reveal = mix(reveal, min(reveal, 0.2), background);
  opacity *= mix(1.0, params.backgroundEnabled, star.background);
  opacity *= smoothstep(0.0, REVEAL_END, reveal);
  let diameter = params.pixelRatio
    * (0.35 + star.scale * sizeEnvelope * endpoint * 3.8)
    * (0.97 + twinkle * 0.03)
    * sqrt(reveal);

  // Dragging turns the galaxy; background stars ride the sky instead.
  let world = mix(rotateEuler(animated, layer.rotation), animated, background);
  var ndc = vec2f(world.x / (params.world.x * 0.5), (world.y - params.cameraY) / (params.world.y * 0.5));

  // Mouse repel: an impulse along its last segment kicks nearby stars;
  // between impulses the stored state coasts analytically.
  if (params.repelEnabled > 0.5 && (params.repelAge < SETTLE_SECONDS || params.repelImpulse > 0.5)) {
    var state = coast(motion[index], star.mass, min(params.repelAge, SETTLE_SECONDS));
    if (params.repelImpulse > 0.5) {
      let aspect = max(params.viewport.x / max(params.viewport.y, 1.0), 0.0001);
      let scale = vec2f(aspect, 1.0);
      let current = (ndc + state.xy) * scale;
      let start = params.previous * scale;
      let segment = (params.pointer - params.previous) * scale;
      let t = clamp(dot(current - start, segment) / max(dot(segment, segment), 0.000001), 0.0, 1.0);
      let radius = max(params.repelRadius * 0.5, 0.025);
      let weight = pow(1.0 - smoothstep(0.0, radius, length(current - start - segment * t)), 2.0);
      var impulse = params.impulse * scale;
      impulse *= min(1.0, 0.18 / max(length(impulse), 0.00001));
      var velocity = state.zw + impulse / scale * weight * 5.4 / star.mass;
      let speed = length(velocity * scale);
      velocity *= min(1.0, 0.5 / max(speed, 0.00001));
      state = vec4f(state.xy, velocity);
      motion[index] = state;
    }
    ndc += state.xy;
  }

  projected[index] = Projected(ndc, diameter, brightness, star.color, opacity, rays, 0.0, 0.0, 0.0);

  if (star.hero > 0.5) {
    let visibility = endpoint * sizeEnvelope * sqrt(reveal) * smoothstep(0.0, REVEAL_END, reveal) * edgeVisibility(ndc);
    flares[layerIndex] = vec4f(0.5 + 0.5 * ndc.x, 0.5 - 0.5 * ndc.y, clamp(visibility, 0.0, 1.0), 0.0);
  }
}
`;

  // Each projected star as a screen-aligned quad: a filtered point when tiny,
  // a soft disc with cross rays when bright. Blended additively.
  var STARS_WGSL = `
struct Projected {
  ndc: vec2f, diameter: f32, brightness: f32, color: vec3f, opacity: f32, rays: f32,
  pad0: f32, pad1: f32, pad2: f32,
}
struct View { resolution: vec2f }
@group(0) @binding(0) var<storage, read> projected: array<Projected>;
@group(0) @binding(1) var<uniform> view: View;

struct VertexOut {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) diameter: f32,
  @location(2) brightness: f32,
  @location(3) color: vec3f,
  @location(4) opacity: f32,
  @location(5) rays: f32,
}

@vertex fn vs_main(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> VertexOut {
  var quad = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0),
    vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
  );
  let corner = quad[vertex];
  let star = projected[instance];
  var out: VertexOut;
  out.local = corner;
  out.diameter = star.diameter;
  out.brightness = star.brightness;
  out.color = star.color;
  out.opacity = star.opacity;
  out.rays = star.rays;
  if (star.opacity <= 0.0 || star.diameter <= 0.0) {
    out.position = vec4f(2.0, 2.0, 0.0, 1.0); // off screen: nothing to rasterize
    return out;
  }
  let size = max(star.diameter, 4.0);
  out.position = vec4f(star.ndc + corner * size / view.resolution, 0.0, 1.0);
  return out;
}

fn cubicCoverage(coordinate: f32) -> f32 {
  let x = abs(coordinate);
  if (x < 1.0) {
    return (4.0 - 6.0 * x * x + 3.0 * x * x * x) / 6.0;
  }
  let tail = max(2.0 - x, 0.0);
  return tail * tail * tail / 6.0;
}

fn filteredCore(pixel: vec2f, area: f32, diameter: f32) -> f32 {
  return cubicCoverage(pixel.x) * cubicCoverage(pixel.y) * area * diameter * diameter;
}

@fragment fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let diameter = in.diameter;
  let pixel = in.local * 0.5 * max(diameter, 4.0);
  let point = pixel * 2.0 / max(diameter, 0.0001);
  let distanceToCenter = length(point);
  let disc = 1.0 - smoothstep(0.08, 1.0, distanceToCenter);
  let core = pow(disc, 2.2);
  let horizontalRay = exp(-abs(point.y) * 28.0) * (1.0 - smoothstep(0.18, 1.0, abs(point.x)));
  let verticalRay = exp(-abs(point.x) * 28.0) * (1.0 - smoothstep(0.18, 1.0, abs(point.y)));
  let rays = max(horizontalRay, verticalRay) * 0.28 * in.rays;
  let resolved = smoothstep(2.0, 4.0, diameter);
  let alpha = mix(filteredCore(pixel, 0.150904, diameter), max(core, rays), resolved) * in.opacity;
  if (alpha <= 0.0) {
    discard;
  }
  let whiteCore = mix(0.59228, core, resolved) * smoothstep(0.9, 2.8, in.brightness) * 0.82;
  let colorEnergy = 1.0 - min(in.color.r, min(in.color.g, in.color.b));
  let emission = mix(in.color, vec3f(1.0), whiteCore) * in.brightness * (1.0 + colorEnergy * 0.42);
  return vec4f(emission, alpha);
}
`;

  // Full-screen triangle for every post pass (vgpu's effect() supplied this).
  var FULLSCREEN_WGSL = `
struct FsqOut { @builtin(position) position: vec4f, @location(0) uv: vec2f }
@vertex fn vs_main(@builtin(vertex_index) i: u32) -> FsqOut {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  var out: FsqOut;
  out.position = vec4f(p, 0.0, 1.0);
  out.uv = vec2f(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  return out;
}
`;

  // Bloom bright pass, also the first downsample.
  var BRIGHT_WGSL = `
struct Bright { threshold: f32, smoothing: f32 }
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> bright: Bright;

fn luminance(value: vec3f) -> f32 {
  return dot(value, vec3f(0.2126, 0.7152, 0.0722));
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let color = textureSampleLevel(src, samp, uv, 0.0).rgb;
  let weight = smoothstep(bright.threshold, bright.threshold + bright.smoothing, luminance(color));
  return vec4f(color * weight, 1.0);
}
`;

  // Separable 9-tap Gaussian, twice at half and twice at quarter resolution.
  var BLUR_WGSL = `
struct Blur { texelSize: vec2f, direction: vec2f, radius: f32 }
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
`;

  // Procedural lens dirt, baked once: dust clouds, cloth wipes, specks, sparkles.
  var DIRT_WGSL = `
struct Dirt { size: vec2f }
@group(0) @binding(0) var<uniform> dirt: Dirt;

fn unitFloat(hash: u32) -> f32 {
  return f32(hash >> 8u) * (1.0 / 16777216.0);
}
fn pcg2d(value: vec2u) -> vec2u {
  var hashed = value * 1664525u + 1013904223u;
  hashed.x = hashed.x + hashed.y * 1664525u;
  hashed.y = hashed.y + hashed.x * 1664525u;
  hashed = hashed ^ (hashed >> vec2u(16u));
  hashed.x = hashed.x + hashed.y * 1664525u;
  hashed.y = hashed.y + hashed.x * 1664525u;
  hashed = hashed ^ (hashed >> vec2u(16u));
  return hashed;
}
fn hash2(seed: vec2f) -> vec2f {
  let hashed = pcg2d(bitcast<vec2u>(seed));
  return vec2f(unitFloat(hashed.x), unitFloat(hashed.y));
}

fn smooth01(t: f32) -> f32 {
  return t * t * (3.0 - 2.0 * t);
}
fn cellHash(cell: vec2f, seed: f32) -> vec2f {
  return hash2(cell + vec2f(seed * 17.13, seed * 3.71));
}
fn valueNoise(uv: vec2f, cells: vec2f, seed: f32) -> f32 {
  let p = uv * cells;
  let i = floor(p);
  let f = p - i;
  let s = vec2f(smooth01(f.x), smooth01(f.y));
  let a = cellHash(i, seed).x;
  let b = cellHash(i + vec2f(1.0, 0.0), seed).x;
  let c = cellHash(i + vec2f(0.0, 1.0), seed).x;
  let d = cellHash(i + vec2f(1.0, 1.0), seed).x;
  return mix(mix(a, b, s.x), mix(c, d, s.x), s.y);
}
fn specks(pixel: vec2f, cellSize: f32, seed: f32) -> f32 {
  let cell = floor(pixel / cellSize);
  var value = 0.0;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let neighbour = cell + vec2f(f32(x), f32(y));
      let h = cellHash(neighbour, seed);
      let g = cellHash(neighbour + vec2f(7.0, 11.0), seed);
      if (h.x > 0.62) {
        continue;
      }
      let center = (neighbour + vec2f(0.15) + 0.7 * vec2f(h.y, g.x)) * cellSize;
      let radius = 0.52 + 1.15 * pow(g.y, 3.0);
      let d = length(pixel - center) / max(radius, 0.5);
      if (d >= 1.0) {
        continue;
      }
      let grainSeed = hash2(pixel + vec2f(seed)).x;
      if (d > 0.42 && grainSeed < 0.3 + 0.24 * d) {
        continue;
      }
      let strength = 0.24 + 0.7 * pow(h.y, 1.8);
      value = max(value, strength * (1.0 - smoothstep(0.48, 1.0, d)) * (0.52 + 0.48 * grainSeed));
    }
  }
  return value;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let pixel = uv * dirt.size;
  let coarse = valueNoise(uv, vec2f(13.0, 10.0), 1.0);
  let fine = valueNoise(uv, vec2f(47.0, 35.0), 2.0);
  let noise = hash2(pixel + vec2f(0.5)).x;
  let clouds = smoothstep(0.43, 0.74, 0.68 * coarse + 0.32 * fine);
  var value = 0.018 + 0.032 * coarse + 0.022 * fine + 0.012 * noise + clouds * (0.038 + 0.032 * noise);

  for (var i = 0; i < 7; i++) {
    let seed = f32(i) + 3.0;
    let a = cellHash(vec2f(seed, 1.0), 5.0);
    let b = cellHash(vec2f(seed, 2.0), 5.0);
    let c = cellHash(vec2f(seed, 3.0), 5.0);
    let d = cellHash(vec2f(seed, 4.0), 5.0);
    let angle = a.x * 3.14159265;
    let center = vec2f(0.08 + 0.84 * a.y, 0.08 + 0.84 * b.x);
    let radii = vec2f(0.08 + 0.18 * b.y, 0.035 + 0.09 * c.x);
    let frequency = 8.0 + 18.0 * c.y;
    let phase = d.x * 6.28318;
    let strength = 0.035 + 0.075 * d.y;
    let delta = uv - center;
    let cs = cos(angle);
    let sn = sin(angle);
    let along = (delta.x * cs + delta.y * sn) / radii.x;
    let acrossWipe = (-delta.x * sn + delta.y * cs) / radii.y;
    let d2 = along * along + acrossWipe * acrossWipe;
    if (d2 >= 1.0) {
      continue;
    }
    let falloff = 1.0 - smoothstep(0.18, 1.0, sqrt(d2));
    let streak = pow(0.5 + 0.5 * sin((0.72 * along + acrossWipe) * frequency + phase), 8.0);
    value += strength * falloff * (0.18 + 0.82 * streak) * (0.5 + 0.5 * noise);
  }

  let spark = hash2(pixel + vec2f(101.0, 37.0)).y;
  if (spark > 0.965) {
    value += 0.5 * pow((spark - 0.965) / 0.035, 1.8);
  }
  value = max(value, specks(pixel, 7.0, 9.0));
  value = max(value, specks(pixel, 23.0, 13.0) * 0.8);

  let v = pow(clamp(value, 0.0, 1.0), 0.94);
  return vec4f(v, v, v, 1.0);
}
`;

  // Scene + bloom, lens flare on the hero stars, dirty-glass warp and grain,
  // ACES, then the ambient glow and vignette in display space.
  var COMPOSITE_WGSL = `
struct Params {
  aspect: f32, bloomIntensity: f32, exposure: f32, flareEnabled: f32, intensity: f32, halo: f32,
  streaks: f32, streakLength: f32, verticalStreaks: f32, ghosts: f32, secondary: f32, dirtEnabled: f32,
  distortion: f32, grain: f32, procedural: f32, textureDirt: f32, dirtAspect: f32, dirtRotation: f32,
  secondaryCount: u32, coreLayer: u32, dirtOffset: vec2f, pad: vec2f, ambientColor: vec3f,
  ambientOpacity: f32, ambientStart: f32, pad2: f32, pad3: f32, pad4: f32,
}
@group(0) @binding(0) var scene: texture_2d<f32>;
@group(0) @binding(1) var bloomNear: texture_2d<f32>;
@group(0) @binding(2) var bloomFar: texture_2d<f32>;
@group(0) @binding(3) var dirt: texture_2d<f32>;
@group(0) @binding(4) var samp: sampler;
@group(0) @binding(5) var<storage, read> flares: array<vec4f>;
@group(0) @binding(6) var<uniform> params: Params;

const FLARE_TINT = vec3f(0.956, 0.956, 0.956);

fn luminance(value: vec3f) -> f32 {
  return dot(value, vec3f(0.2126, 0.7152, 0.0722));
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
  return clamp((value * (2.51 * value + 0.03)) / (value * (2.43 * value + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}

fn ambientBackdrop(uv: vec2f) -> vec3f {
  let p = (uv - 0.5) * 2.0;
  let radius = length(p) * 0.70710678;
  let span = max(1.0 - params.ambientStart, 0.0001);
  let amount = clamp((radius - params.ambientStart) / span, 0.0, 1.0);
  return params.ambientColor * amount * params.ambientOpacity;
}

fn vignetteAlpha(uv: vec2f) -> f32 {
  var q = uv - 0.5;
  q.x *= params.aspect;
  let radius = length(q) / max(length(vec2f(0.5 * params.aspect, 0.5)), 0.0001);
  if (radius <= 0.47) {
    return 0.0;
  }
  if (radius <= 0.72) {
    return 0.18 * (radius - 0.47) / 0.25;
  }
  return 0.18 + 0.6 * clamp((radius - 0.72) / 0.28, 0.0, 1.0);
}

fn sceneColor(uv: vec2f) -> vec3f {
  let at = clamp(uv, vec2f(0.001), vec2f(0.999));
  let base = textureSampleLevel(scene, samp, at, 0.0).rgb;
  let bloom = 0.4 * textureSampleLevel(bloomNear, samp, at, 0.0).rgb
    + 0.6 * textureSampleLevel(bloomFar, samp, at, 0.0).rgb;
  return base + bloom * params.bloomIntensity;
}

fn hash(point: vec2f) -> f32 {
  return fract(sin(dot(point, vec2f(127.1, 311.7))) * 43758.5453123);
}
fn softDisc(point: vec2f, radius: f32, softness: f32) -> f32 {
  return 1.0 - smoothstep(radius - softness, radius + softness, length(point));
}
fn softRing(point: vec2f, radius: f32, width: f32) -> f32 {
  let d = abs(length(point) - radius);
  return 1.0 - smoothstep(width, width * 2.0, d);
}
fn aspectCorrect(point: vec2f) -> vec2f {
  return vec2f(point.x * params.aspect, point.y);
}
fn coverTextureUv(uv: vec2f, viewportAspect: f32, textureAspect: f32) -> vec2f {
  var centered = uv - 0.5;
  if (viewportAspect > textureAspect) {
    centered.y *= textureAspect / viewportAspect;
  } else {
    centered.x *= viewportAspect / textureAspect;
  }
  return centered + 0.5;
}
fn streakWindow(distance: f32) -> f32 {
  let window = 1.0 - smoothstep(params.streakLength * 0.72, params.streakLength, distance);
  return mix(window, 1.0, step(0.99, params.streakLength));
}
fn secondaryFlare(center: vec2f, uv: vec2f) -> f32 {
  let point = aspectCorrect(uv - center);
  let distanceToSource = length(point);
  let nearHalo = exp(-distanceToSource * distanceToSource * 520.0) * 0.1;
  let halo = exp(-distanceToSource * 17.0) * 0.055;
  let horizontalStreak = exp(-abs(point.y) * 360.0) * exp(-abs(point.x) * 10.0) * streakWindow(abs(point.x)) * 0.24;
  let verticalStreak = exp(-abs(point.x) * 360.0) * exp(-abs(point.y) * 10.0) * streakWindow(abs(point.y)) * 0.24 * params.verticalStreaks;
  return nearHalo + halo + horizontalStreak + verticalStreak;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let base = sceneColor(uv);
  let primary = flares[params.coreLayer];
  let center = primary.xy;
  let visibility = primary.z;
  let source = aspectCorrect(uv - center);
  let sourceDistance = length(source);

  let core = exp(-sourceDistance * sourceDistance * 480.0) * 0.18;
  var halo = exp(-sourceDistance * 11.5) * params.halo;
  halo += softRing(source, 0.105, 0.006) * 0.05 * params.halo;

  let horizontalWindow = streakWindow(abs(source.x));
  let verticalWindow = streakWindow(abs(source.y));
  let horizontalStreak = exp(-abs(source.y) * 310.0) * exp(-abs(source.x) * 7.5) * horizontalWindow;
  let softHorizontalStreak = exp(-abs(source.y) * 78.0) * exp(-abs(source.x) * 5.2) * horizontalWindow * 0.16;
  let verticalStreak = exp(-abs(source.x) * 310.0) * exp(-abs(source.y) * 7.5) * verticalWindow;
  let softVerticalStreak = exp(-abs(source.x) * 78.0) * exp(-abs(source.y) * 5.2) * verticalWindow * 0.16;
  let streak = (horizontalStreak + softHorizontalStreak + (verticalStreak + softVerticalStreak) * params.verticalStreaks) * params.streaks;

  let opticalAxis = vec2f(0.5) - center;
  let ghostA = aspectCorrect(uv - (center + opticalAxis * 0.82));
  let ghostB = aspectCorrect(uv - (center + opticalAxis * 1.38));
  let ghostC = aspectCorrect(uv - (center + opticalAxis * 1.82));
  var ghosts = softDisc(ghostA, 0.016, 0.014) * 0.18;
  ghosts += softRing(ghostB, 0.046, 0.006) * 0.11;
  ghosts += softDisc(ghostC, 0.025, 0.02) * 0.08;
  ghosts *= params.ghosts;

  let flare = (core + halo + streak + ghosts) * params.intensity;
  var secondary = 0.0;
  var secondaryDirtHalo = 0.0;
  for (var i = 0u; i < params.secondaryCount; i++) {
    let source2 = flares[i];
    secondary += secondaryFlare(source2.xy, uv) * source2.z;
    secondaryDirtHalo += exp(-length(aspectCorrect(uv - source2.xy)) * 10.0) * source2.z;
  }
  secondary *= params.intensity * params.secondary;
  let flareColor = FLARE_TINT * (flare * visibility + secondary) * params.flareEnabled;

  var optical = base + flareColor;
  let baseLuminance = luminance(base);
  let reveal = smoothstep(0.025, 0.72, baseLuminance);

  var driftingUv = uv - 0.5;
  let rc = cos(params.dirtRotation);
  let rs = sin(params.dirtRotation);
  driftingUv = mat2x2f(rc, -rs, rs, rc) * driftingUv + params.dirtOffset;
  let dirtUv = clamp(coverTextureUv(driftingUv + 0.5, params.aspect, params.dirtAspect), vec2f(0.001), vec2f(0.999));
  let dirtLuminance = textureSampleLevel(dirt, samp, dirtUv, 0.0).r;
  let photographicDirt = smoothstep(0.1, 0.72, dirtLuminance);
  let proceduralDirt = smoothstep(0.025, 0.32, dirtLuminance);
  let textureAmount = params.textureDirt * params.dirtEnabled;
  let proceduralAmount = params.procedural * params.dirtEnabled;
  let dirtMask = clamp(photographicDirt * textureAmount + proceduralDirt * proceduralAmount, 0.0, 1.0);
  let dirtVariation = clamp((photographicDirt - 0.4) * textureAmount + (proceduralDirt - 0.4) * proceduralAmount, -0.7, 0.9);
  let dirtReveal = smoothstep(0.008, 0.2, baseLuminance) * (1.0 - smoothstep(0.9, 3.0, baseLuminance) * 0.68);
  let primaryDirtHalo = exp(-sourceDistance * 6.5) * visibility;
  let dirtHalo = (primaryDirtHalo + secondaryDirtHalo * params.secondary) * params.intensity * params.flareEnabled;

  let warpUvX = dirtUv * vec2f(0.72, 0.78) + vec2f(0.17, 0.08);
  let warpUvY = vec2f(1.0 - dirtUv.y, dirtUv.x) * vec2f(0.74, 0.7) + vec2f(0.12, 0.16);
  let warpSampleX = textureSampleLevel(dirt, samp, warpUvX, 0.0).r;
  let warpSampleY = textureSampleLevel(dirt, samp, warpUvY, 0.0).r;
  let warpField = clamp((vec2f(warpSampleX, warpSampleY) - dirtLuminance) * 6.0, vec2f(-0.5), vec2f(0.5));
  let warp = warpField * vec2f(1.0 / max(params.aspect, 0.001), 1.0) * params.distortion * 0.004;
  let warpedBase = sceneColor(uv + warp);
  optical += (warpedBase - base) * reveal * params.dirtEnabled * 0.55;
  optical *= 1.0 + dirtVariation * dirtReveal * 0.82;
  optical += vec3f(max(dirtVariation, 0.0)) * dirtReveal * (0.022 + min(baseLuminance, 0.8) * 0.055);
  optical += FLARE_TINT * dirtHalo * dirtMask * 0.14;

  let grain = hash(floor(uv * vec2f(1536.0, 1024.0)));
  optical += vec3f((grain - 0.5) * params.grain) * (0.18 + reveal * 0.82) * params.dirtEnabled;

  let mapped = tonemapAces(max(optical, vec3f(0.0)) * params.exposure);
  let display = linearToSrgb3(mapped) + ambientBackdrop(uv);
  return vec4f(display * (1.0 - vignetteAlpha(uv)), 1.0);
}
`;

  // ------------------------------------------------------------------- GPU ---

  var scrollRoot = /auto|scroll/.test(getComputedStyle(document.body).overflowY) ? document.body : null;
  var device = null, context = null;
  var ready = false, onScreen = false, covering = false, rafHandle = 0, lastAt = 0;
  var listeners = new AbortController();
  var observers = [];
  var draw = null; // set by init(): renders one frame

  function observe(callback, options) {
    var observer = new IntersectionObserver(function (entries) { callback(entries[entries.length - 1], observer); }, options);
    observer.observe(section);
    observers.push(observer);
  }

  // Fade out and pause the black hole while the galaxy has the screen.
  function updateCover() {
    var covers = ready && covering;
    document.body.classList.toggle("galaxy-covers", covers);
    if (window.blackHoleCover) window.blackHoleCover(covers);
  }

  function reconcile() {
    var run = ready && onScreen && !document.hidden;
    if (run && !rafHandle) {
      lastAt = 0;
      rafHandle = requestAnimationFrame(tick);
    } else if (!run && rafHandle) {
      cancelAnimationFrame(rafHandle);
      rafHandle = 0;
    }
  }

  function tick(now) {
    rafHandle = requestAnimationFrame(tick);
    var dt = lastAt ? clamp((now - lastAt) / 1000, 0, 0.05) : 1 / 60;
    lastAt = now;
    try {
      draw(dt);
    } catch (error) {
      fail(error);
    }
  }

  function dispose() {
    ready = false;
    reconcile();
    listeners.abort();
    observers.forEach(function (observer) { observer.disconnect(); });
    if (device) device.destroy(); // frees every buffer and texture with it
    device = null;
  }

  function fail(error) {
    if (error) console.error("spiral-galaxy:", error);
    dispose();
    updateCover();
    section.hidden = true;
    if (navLink) navLink.hidden = true;
  }

  async function init() {
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error("no WebGPU adapter");
    // The star draw reads the simulation output from a vertex-stage storage
    // buffer; compatibility-mode devices grant none unless asked.
    var limits = {};
    if (adapter.limits.maxStorageBuffersInVertexStage !== undefined) limits.maxStorageBuffersInVertexStage = 1;
    device = await adapter.requestDevice({ requiredLimits: limits });
    device.addEventListener("uncapturederror", function (event) {
      console.error("spiral-galaxy device error:", event.error.message);
    });
    device.lost.then(function (info) { if (info.reason !== "destroyed") fail(new Error(info.message)); });

    context = canvas.getContext("webgpu");
    if (!context) throw new Error("no WebGPU canvas context");
    var format = navigator.gpu.getPreferredCanvasFormat();
    context.configure({ device: device, format: format, alphaMode: "opaque" });

    var field = generateField();
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var animation = createAnimation(field, reduced);

    var STORAGE = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST;
    var UNIFORM = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
    function buffer(size, usage, data) {
      var created = device.createBuffer({ size: size, usage: usage });
      if (data) device.queue.writeBuffer(created, 0, data);
      return created;
    }
    var starsBuf = buffer(field.stars.byteLength, STORAGE, field.stars);
    var pathsBuf = buffer(field.paths.byteLength, STORAGE, field.paths);
    var layersBuf = buffer(animation.layerData.byteLength, STORAGE);
    var motionBuf = buffer(field.count * 16, STORAGE);
    var projectedBuf = buffer(field.count * PROJECTED_BYTES, GPUBufferUsage.STORAGE);
    var flaresBuf = buffer(MAX_FLARES * 16, STORAGE);
    var simUniform = buffer(112, UNIFORM);
    var viewUniform = buffer(16, UNIFORM);
    var brightUniform = buffer(16, UNIFORM, new Float32Array([0.08, 0.18]));
    var blurUniforms = [buffer(32, UNIFORM), buffer(32, UNIFORM), buffer(32, UNIFORM), buffer(32, UNIFORM)];
    var dirtUniform = buffer(16, UNIFORM, new Float32Array(DIRT_SIZE));
    var compositeUniform = buffer(128, UNIFORM);
    var sampler = device.createSampler({ minFilter: "linear", magFilter: "linear" });

    function texture(width, height, textureFormat) {
      return device.createTexture({
        size: [Math.max(1, Math.round(width)), Math.max(1, Math.round(height))],
        format: textureFormat,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
      });
    }
    var dirtView = texture(DIRT_SIZE[0], DIRT_SIZE[1], "rgba8unorm").createView();

    function renderPipeline(code, targetFormat, blend) {
      var module = device.createShaderModule({ code: code });
      return device.createRenderPipelineAsync({
        layout: "auto",
        vertex: { module: module, entryPoint: "vs_main" },
        fragment: { module: module, entryPoint: "fs_main", targets: [{ format: targetFormat, blend: blend }] }
      });
    }
    var additive = {
      color: { srcFactor: "src-alpha", dstFactor: "one" },
      alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" }
    };
    var pipes = await Promise.all([
      device.createComputePipelineAsync({
        layout: "auto",
        compute: { module: device.createShaderModule({ code: SIMULATE_WGSL }), entryPoint: "cs_main" }
      }),
      renderPipeline(STARS_WGSL, HDR, additive),
      renderPipeline(FULLSCREEN_WGSL + BRIGHT_WGSL, HDR),
      renderPipeline(FULLSCREEN_WGSL + BLUR_WGSL, HDR),
      renderPipeline(FULLSCREEN_WGSL + DIRT_WGSL, "rgba8unorm"),
      renderPipeline(FULLSCREEN_WGSL + COMPOSITE_WGSL, format)
    ]);
    if (!device) return; // failed while compiling
    var simulate = pipes[0], starDraw = pipes[1], bright = pipes[2], blur = pipes[3], dirtBake = pipes[4], composite = pipes[5];

    // Resources in binding order: binding N is the Nth entry.
    function group(pipeline, resources) {
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: resources.map(function (resource, i) {
          return { binding: i, resource: resource instanceof GPUBuffer ? { buffer: resource } : resource };
        })
      });
    }
    var simulateGroup = group(simulate, [simUniform, starsBuf, pathsBuf, layersBuf, motionBuf, projectedBuf, flaresBuf]);
    var starGroup = group(starDraw, [projectedBuf, viewUniform]);

    function pass(encoder, view, pipeline, bindGroup, vertices, instances) {
      var p = encoder.beginRenderPass({
        colorAttachments: [{ view: view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }]
      });
      p.setPipeline(pipeline);
      p.setBindGroup(0, bindGroup);
      p.draw(vertices || 3, instances || 1);
      p.end();
    }
    var bakeEncoder = device.createCommandEncoder();
    pass(bakeEncoder, dirtView, dirtBake, group(dirtBake, [dirtUniform]));
    device.queue.submit([bakeEncoder.finish()]);

    var targets = null, pixelRatio = 1;
    var sim = new Float32Array(28), simInts = new Uint32Array(sim.buffer);
    var comp = new Float32Array(32), compInts = new Uint32Array(comp.buffer);
    sim.set([0.22, 0.45], 16); // densityFalloff, sizeFalloff
    sim[20] = 1; // background stars
    simInts[25] = field.count;
    simInts[26] = field.coreLayer;
    // bloom, exposure, flare on/intensity/halo/streaks/length/vertical/ghosts/secondary, dirt on/distortion/grain/procedural/texture, dirt aspect
    comp.set([0.7, 1, 1, 0.28, 0.12, 0.18, 0.03485, 1, 0.1, 0.55, 1, 0.68, 0.031, 0.35, 0, DIRT_SIZE[0] / DIRT_SIZE[1]], 1);
    compInts[18] = Math.min(ARMS.length, MAX_FLARES);
    compInts[19] = field.coreLayer;
    comp.set(srgb(AMBIENT), 24);
    comp[27] = 0.62; // ambient opacity
    comp[28] = 0.2; // ambient start

    function resize() {
      var dpr = clamp(window.devicePixelRatio || 1, 1, MAX_DPR);
      var width = Math.round(canvas.clientWidth * dpr), height = Math.round(canvas.clientHeight * dpr);
      if (!device || width < 1 || height < 1) return;
      if (targets && targets.width === width && targets.height === height && pixelRatio === dpr) return;
      pixelRatio = dpr;
      canvas.width = width;
      canvas.height = height;

      var half = [Math.max(1, Math.round(width / 2)), Math.max(1, Math.round(height / 2))];
      var quarter = [Math.max(1, Math.round(width / 4)), Math.max(1, Math.round(height / 4))];
      var next = {
        width: width,
        height: height,
        textures: [
          texture(width, height, HDR),
          texture(half[0], half[1], HDR),
          texture(half[0], half[1], HDR),
          texture(quarter[0], quarter[1], HDR),
          texture(quarter[0], quarter[1], HDR)
        ]
      };
      var views = next.textures.map(function (t) { return t.createView(); });
      next.scene = views[0];
      next.nearA = views[1];
      next.nearB = views[2];
      next.farA = views[3];
      next.farB = views[4];
      // Source size, direction, radius for each of the four blur passes.
      [[half, 1, 0, 1.4], [half, 0, 1, 1.4], [half, 1, 0, 2.2], [quarter, 0, 1, 2.2]].forEach(function (b, i) {
        device.queue.writeBuffer(blurUniforms[i], 0, new Float32Array([1 / b[0][0], 1 / b[0][1], b[1], b[2], b[3], 0]));
      });
      next.bright = group(bright, [next.scene, sampler, brightUniform]);
      next.blurs = [next.nearA, next.nearB, next.nearA, next.farA].map(function (source, i) {
        return group(blur, [source, sampler, blurUniforms[i]]);
      });
      next.composite = group(composite, [next.scene, next.nearA, next.farB, dirtView, sampler, flaresBuf, compositeUniform]);
      if (targets) targets.textures.forEach(function (t) { t.destroy(); });
      targets = next;

      var aspect = width / height;
      var worldHeight = Math.max(aspect < 0.72 ? 12.7 : 10.9, FIT_WIDTH / aspect); // never crop the arms
      sim.set([width, height, worldHeight * aspect, worldHeight, worldHeight * aspect * 1.12, worldHeight * 1.12], 0);
      // Star size is in pixels, so shrink it with the galaxy or its arms blur
      // into one blob on a phone (about 9 world units across the main arms).
      var galaxyPx = (9 / worldHeight) * canvas.clientHeight;
      sim[13] = pixelRatio * clamp(galaxyPx / 700, 0.6, 1);
      sim[24] = (2 * REPEL_RADIUS * pixelRatio) / height;
      device.queue.writeBuffer(viewUniform, 0, new Float32Array([width, height]));
      comp[0] = aspect;
      animation.resetMotion();
    }

    draw = function (dt) {
      if (!targets) return;
      var v = animation.update(dt);
      var encoder = device.createCommandEncoder();
      if (animation.motionDirty) {
        encoder.clearBuffer(motionBuf);
        animation.motionDirty = false;
      }
      sim.set([v.pointer[0], v.pointer[1], v.previous[0], v.previous[1], v.impulse[0], v.impulse[1]], 6);
      sim[14] = v.time;
      sim[15] = v.intro;
      sim[18] = v.twinkleSpeed;
      sim[19] = v.intensity;
      sim[21] = v.repelEnabled;
      sim[22] = v.repelImpulse;
      sim[23] = v.repelAge;
      // The dirt drifts a little with the turn, like a real front element.
      comp[17] = -0.055 * Math.sin(0.5 * animation.spin.y) * 0.28;
      comp[20] = -0.032 * Math.sin(animation.spin.y) * 0.28;
      comp[21] = 0.032 * Math.sin(animation.spin.x) * 0.28;
      device.queue.writeBuffer(layersBuf, 0, animation.layerData);
      device.queue.writeBuffer(simUniform, 0, sim);
      device.queue.writeBuffer(compositeUniform, 0, comp);

      var computePass = encoder.beginComputePass();
      computePass.setPipeline(simulate);
      computePass.setBindGroup(0, simulateGroup);
      computePass.dispatchWorkgroups(Math.ceil(field.count / 64));
      computePass.end();
      pass(encoder, targets.scene, starDraw, starGroup, 6, field.count);
      pass(encoder, targets.nearA, bright, targets.bright);
      pass(encoder, targets.nearB, blur, targets.blurs[0]);
      pass(encoder, targets.nearA, blur, targets.blurs[1]);
      pass(encoder, targets.farA, blur, targets.blurs[2]);
      pass(encoder, targets.farB, blur, targets.blurs[3]);
      pass(encoder, context.getCurrentTexture().createView(), composite, targets.composite);
      device.queue.submit([encoder.finish()]);
    };

    installInput(animation, listeners.signal);
    var resizeFrame = 0;
    function scheduleResize() {
      if (!resizeFrame) resizeFrame = requestAnimationFrame(function () {
        resizeFrame = 0;
        resize();
      });
    }
    var sizeObserver = new ResizeObserver(scheduleResize);
    sizeObserver.observe(canvas);
    observers.push(sizeObserver);
    window.addEventListener("resize", scheduleResize, { signal: listeners.signal }); // DPR changes

    resize();
    ready = true;
    canvas.classList.add("is-ready");
    updateCover();
    reconcile();
  }

  navigator.gpu.requestAdapter().then(function (adapter) {
    if (!adapter) return;
    section.hidden = false;
    if (navLink) navLink.hidden = false;
    // Compile and allocate only once the visitor is within a screen of it.
    observe(function (entry, observer) {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      init().catch(fail);
    }, { root: scrollRoot, rootMargin: "100% 0px" });
    observe(function (entry) {
      onScreen = entry.isIntersecting;
      reconcile();
    }, { root: scrollRoot, threshold: 0 });
    // "Has the screen": its top is in the upper 40%. Measuring how much of it
    // shows instead let the black hole back in under the tall footer.
    observe(function (entry) {
      covering = entry.isIntersecting;
      updateCover();
    }, { root: scrollRoot, rootMargin: "0px 0px -60% 0px" });
    document.addEventListener("visibilitychange", reconcile, { signal: listeners.signal });
  });
})();
