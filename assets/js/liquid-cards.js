// Liquid cards: any element marked data-liquid="<card selector>" paints liquid
// glass behind its cards (WebGPU). Two optional extras on the same element:
//   data-liquid-search="<input>"  the input whose filtering should flow
//   data-liquid-popup="<popup>"   the popup its cards open (a [hidden] element
//                                 with a role="dialog" panel). The page script
//                                 marks the opening card data-liquid-open, and
//                                 closes with window.liquidClose(card, hide),
//                                 which pours the popup back before calling
//                                 hide, or returns false when not running.
// Styles: the "Liquid card shapes" block in assets/css/tokens.css.
//
// The card shapes, their motion and the way they merge are ported from vgpu's
// "Liquid Layout" example (https://vgpu.sh, MIT, Copyright (c) 2025 Vercel,
// Inc.): field shader and card dynamics are the example's own, React, Motion
// and vgpu are replaced by raw WebGPU and the Web Animations API. The shading
// pass here is this site's: it paints the shapes in the cards' own colours, so
// the page looks the same and only moves like liquid.
//
// Progressive enhancement: with no WebGPU, with reduced motion, or if the
// device is lost, the cards stay exactly as they were.
(function () {
  "use strict";
  var wraps = Array.prototype.slice.call(document.querySelectorAll("[data-liquid]"));
  if (!wraps.length || !navigator.gpu) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (calm.matches) return;

  var MARGIN = 16; // how far a canvas overhangs its container, as in the CSS
  var PAD = 240; // canvas kept above and below the screen on a tall container

  var SHADERS = {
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
  dpr: f32,
  card: vec4f,
  border: vec4f,
  accent: vec4f,
}

@group(0) @binding(0) var fieldTex: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> shade: Shade;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  // r = distance to the liquid (CSS px, negative inside), a = its energy.
  let here = textureSampleLevel(fieldTex, samp, uv, 0.0);
  let d = here.r;
  let energy = clamp(here.a, 0.0, 1.0);
  let cov = clamp(0.5 - d * shade.dpr, 0.0, 1.0);
  // A soft accent rim just inside the edge, stronger while the card moves.
  let rim = pow(clamp(1.0 + d / 18.0, 0.0, 1.0), 2.0);
  var colour = mix(shade.card.rgb, shade.accent.rgb, rim * (0.06 + 0.2 * energy));
  let line = 1.0 - clamp(0.5 - (d + 1.25) * shade.dpr, 0.0, 1.0);
  // A bright line just inside the edge, where glass catches the light.
  let glint = exp(-pow((d + 2.5) / 1.2, 2.0));
  colour = mix(colour, vec3f(1.0), glint * 0.8);
  colour = mix(colour, mix(shade.border.rgb, shade.accent.rgb, energy), line);
  let solid = cov * max(shade.card.a, max(line, glint * 0.8));
  let shadow = exp(-max(d, 0.0) / 7.0) * (0.05 + 0.1 * energy) * (1.0 - cov);
  let ink = mix(vec3f(0.08, 0.1, 0.15), shade.accent.rgb, energy);
  return vec4f(colour * solid + ink * shadow, solid + shadow);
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


// Edges breathe slowly at rest, so the cards read as liquid.
const WOBBLE = 2.5;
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
      // instant: the popup starts as the card itself, with no opening circle.
      enter: settings.instant ? Infinity : 0,
      grow: settings.instant ? 1 : 0,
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
        if (blob.enter !== Infinity) blob.enter = -rank * ENTER_STAGGER;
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

  start().catch(function (error) {
    wraps.forEach(function (wrap) { wrap.classList.remove("is-liquid"); });
    console.warn("Liquid cards unavailable:", error);
  });

  // One GPU device and set of pipelines for the page; each container and each
  // popup gets its own canvas.
  async function start() {
    var adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return;
    var device = await adapter.requestDevice();
    var screenFormat = navigator.gpu.getPreferredCanvasFormat();

    var pipelines = {};
    await Promise.all(Object.keys(SHADERS).map(async function (name) {
      var module = device.createShaderModule({ label: name, code: SHADERS[name] });
      pipelines[name] = await device.createRenderPipelineAsync({
        label: name,
        layout: "auto",
        vertex: { module: module, entryPoint: "vs_main" },
        fragment: { module: module, entryPoint: "fs_main", targets: [{ format: name === "shade" ? screenFormat : FORMAT }] }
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
    function rgba(css) {
      var n = css.match(/[\d.]+/g).map(Number);
      var full = css.indexOf("color(") === 0 ? 1 : 255; // color(srgb ...) counts 0 to 1
      return [n[0] / full, n[1] / full, n[2] / full, 1];
    }
    // The card's own background, border and accent, read before they are switched off.
    function coloursOf(card) {
      var probe = document.createElement("i");
      probe.style.color = "var(--accent)";
      card.appendChild(probe);
      var accent = rgba(getComputedStyle(probe).color);
      probe.remove();
      var style = getComputedStyle(card);
      return rgba(style.backgroundColor).concat(rgba(style.borderTopColor), accent);
    }

    function bind(pipeline, entries) {
      return device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: entries.map(function (resource, i) { return { binding: i, resource: resource }; })
      });
    }

    function pass(encoder, view, pipeline, group) {
      var p = encoder.beginRenderPass({
        colorAttachments: [{ view: view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 0] }]
      });
      p.setPipeline(pipeline);
      p.setBindGroup(0, group);
      p.draw(3);
      p.end();
    }

    // A canvas with its own field texture and uniforms.
    function createSurface(className, opacity) {
      var canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.className = className;
      var context = canvas.getContext("webgpu");
      context.configure({ device: device, format: screenFormat, alphaMode: "premultiplied" });
      var field = uniform(16 + MAX_PRIMS * PRIM_FLOATS * 4);
      var shade = uniform(64);
      var size = null;
      var tex = null;
      var binds = null;
      var width = 0;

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
        if (tex) tex.destroy();
        tex = device.createTexture({
          size: css,
          format: FORMAT,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
        });
        var view = tex.createView();
        binds = {
          view: view,
          field: bind(pipelines.field, [{ buffer: field.buffer }]),
          shade: bind(pipelines.shade, [view, sampler, { buffer: shade.buffer }])
        };
      }

      return {
        canvas: canvas,
        setColours: function (colours) {
          shade.f.set(colours, 4);
          shade.f[7] = opacity; // how solid the glass is
        },
        // Frees the textures of a canvas that is off screen.
        release: function () {
          if (tex) tex.destroy();
          tex = size = null;
          canvas.width = canvas.height = 1;
        },
        // shift: how far down its container this canvas starts, beyond the usual overhang.
        draw: function (dynamics, sample, dt, shift) {
          var rect = canvas.getBoundingClientRect();
          if (rect.width < 1 || rect.height < 1) return;
          resize(rect);
          var css = size.css;
          // Only a width change is a re-layout; a height change is search filtering, which should flow.
          var teleport = rect.width !== width;
          width = rect.width;

          // Cards are measured from the container, not the canvas, so moving the
          // canvas with the scroll is not read as the cards moving.
          var origin = { left: rect.left, top: rect.top - shift };
          var liquid = dynamics.update(sample(origin), dt, [rect.width, rect.height], teleport);
          field.f.set([css[0], css[1]]);
          field.u[2] = liquid.count;
          field.f[3] = liquid.flow;
          field.f.set(liquid.data, 4);
          if (shift) for (var i = 0; i < liquid.count; i++) field.f[5 + i * PRIM_FLOATS] -= shift; // each shape's y
          field.write();
          shade.f.set([css[0], css[1], size.dpr]);
          shade.write();

          var encoder = device.createCommandEncoder();
          pass(encoder, binds.view, pipelines.field, binds.field);
          pass(encoder, context.getCurrentTexture().createView(), pipelines.shade, binds.shade);
          device.queue.submit([encoder.finish()]);
        }
      };
    }

    var stopped = false;
    var grids = [];
    var popups = new Map();

    function gridOf(element) {
      return grids.find(function (grid) { return grid.wrap.contains(element); });
    }

    // Popup: the opening card flows into the panel. The panel is animated from
    // the card's place and the liquid follows it on its own canvas.
    function createPopup(modal) {
      var panel = modal.querySelector('[role="dialog"]');
      if (!panel) return null;
      var surface = createSurface("liquid-popup-canvas", 0.86);
      var dynamics = null;
      var card = null;
      var frame = 0;
      var last = 0;
      var closing = false;

      function samplePanel(origin) {
        var r = panel.getBoundingClientRect();
        return [{
          id: card.id || "popup", layer: "grid",
          cx: r.left - origin.left + r.width / 2, cy: r.top - origin.top + r.height / 2,
          hw: r.width / 2, hh: r.height / 2,
          rotation: 0, offsetX: 0, offsetY: 0, scale: 1,
          hue: 0, present: true, hovered: false, lifted: false
        }];
      }

      function render(now) {
        frame = 0;
        if (stopped || modal.hidden) return;
        var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
        last = now;
        surface.draw(dynamics, samplePanel, dt, 0);
        frame = requestAnimationFrame(render);
      }

      function cardTransform(from) {
        var a = from.getBoundingClientRect();
        var b = panel.getBoundingClientRect();
        return "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px," +
          (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(" +
          a.width / b.width + "," + a.height / b.height + ")";
      }

      var popup = {
        open: function () {
          var opener = !modal.hidden && document.querySelector("[data-liquid-open]");
          var grid = opener && gridOf(opener);
          if (!grid || grid.popup !== popup) return;
          card = opener;
          surface.setColours(grid.colours);
          dynamics = createDynamics({ smoothness: 1, reducedMotion: false, instant: true });
          last = 0;
          var timing = { duration: 650, easing: "cubic-bezier(0.3, 1.25, 0.4, 1)" };
          panel.animate([{ transform: cardTransform(card) }, { transform: "none" }], timing);
          // The text waits for the shape, so it is not seen squashed.
          Array.prototype.forEach.call(panel.children, function (child) {
            child.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], { duration: 650 });
          });
          cancelAnimationFrame(frame);
          // Draw once now so the first painted frame already has the card's shape.
          render(performance.now());
        },
        close: function (target, done) {
          if (closing) return;
          closing = true;
          var timing = { duration: 460, easing: "cubic-bezier(0.6, 0, 0.3, 1)", fill: "forwards" };
          var animations = [panel.animate([{ transform: "none" }, { transform: cardTransform(target) }], timing)];
          Array.prototype.forEach.call(panel.children, function (child) {
            animations.push(child.animate([{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }], timing));
          });
          var backdrop = modal.querySelector(".lab-modal-backdrop");
          if (backdrop) animations.push(backdrop.animate([{ opacity: 1 }, { opacity: 0 }], timing));
          // A timer, not onfinish: the popup must still close if the tab stops painting.
          setTimeout(function () {
            done();
            animations.forEach(function (a) { a.cancel(); });
            closing = false;
          }, timing.duration);
        },
        start: function () {
          modal.insertBefore(surface.canvas, panel);
          modal.classList.add("is-liquid-popup");
          watcher.observe(modal, { attributes: true, attributeFilter: ["hidden"] });
          popup.open(); // a shared link may already have opened it
        },
        dispose: function () {
          cancelAnimationFrame(frame);
          watcher.disconnect();
          surface.canvas.remove();
          modal.classList.remove("is-liquid-popup");
        }
      };
      var watcher = new MutationObserver(function () { popup.open(); });
      return popup;
    }

    function popupFor(modal) {
      if (!popups.has(modal)) popups.set(modal, createPopup(modal));
      return popups.get(modal);
    }

    function createGrid(wrap) {
      var cards = Array.prototype.slice.call(wrap.querySelectorAll(wrap.getAttribute("data-liquid")));
      // shortcut: the field shader holds 32 shapes; split a bigger group into more containers.
      if (!cards.length || cards.length > MAX_PRIMS) return null;
      var search = wrap.getAttribute("data-liquid-search");
      var input = search && document.querySelector(search);
      var target = wrap.getAttribute("data-liquid-popup");
      var modal = target && document.querySelector(target);
      var surface = createSurface("liquid-canvas", 0.55);
      var canvas = surface.canvas;
      // Not a hovered card: its border is showing the accent just now.
      var colours = coloursOf(cards.find(function (card) { return !card.matches(":hover"); }) || cards[0]);
      surface.setColours(colours);
      var dynamics = createDynamics({ smoothness: 1, reducedMotion: false });
      var last = 0;
      var frame = 0;
      var onScreen = false;

      function sample(origin) {
        return cards.map(function (card, i) {
          if (card.hidden) return null;
          var r = card.getBoundingClientRect();
          return {
            id: card.id || "card-" + i, layer: "grid",
            cx: r.left - origin.left + r.width / 2, cy: r.top - origin.top + r.height / 2,
            hw: r.width / 2, hh: r.height / 2,
            rotation: 0, offsetX: 0, offsetY: 0, scale: 1,
            hue: Number(card.getAttribute("data-hue")) || 0,
            present: true, hovered: card.matches(":hover, :focus-within"), lifted: false
          };
        }).filter(Boolean);
      }

      // On a tall container the canvas covers only the part on screen (plus PAD),
      // so it costs what a short one does and stays under the GPU's texture size.
      // Returns how far down it starts, or 0 when it covers the whole container.
      function place() {
        var box = wrap.getBoundingClientRect();
        var height = window.innerHeight + 2 * PAD;
        if (box.height + 2 * MARGIN <= height) {
          canvas.style.top = canvas.style.height = "";
          return 0;
        }
        var top = Math.round(Math.max(-MARGIN, Math.min(box.height + MARGIN - height, -box.top - PAD)));
        canvas.style.top = top + "px";
        canvas.style.height = height + "px";
        return top + MARGIN;
      }

      function render(now) {
        frame = 0;
        if (stopped || !onScreen) return;
        var dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
        last = now;
        var shift = place();
        surface.draw(dynamics, sample, dt, shift);
        schedule();
      }

      function schedule() {
        if (!frame && !stopped && onScreen) frame = requestAnimationFrame(render);
      }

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

      return {
        wrap: wrap,
        colours: colours,
        popup: modal ? popupFor(modal) : null,
        show: function (visible) {
          onScreen = visible;
          last = 0;
          if (visible) schedule();
          else surface.release();
        },
        start: function () {
          wrap.prepend(canvas);
          cards.forEach(function (card) { card.classList.add("liquid-card"); });
          wrap.classList.add("is-liquid");
          if (input) {
            // Capture runs before the page filters, the plain listener after it.
            input.addEventListener("input", rememberPlaces, true);
            input.addEventListener("input", replayMoves);
          }
        },
        dispose: function () {
          cancelAnimationFrame(frame);
          if (input) {
            input.removeEventListener("input", rememberPlaces, true);
            input.removeEventListener("input", replayMoves);
          }
          cards.forEach(function (card) { card.classList.remove("liquid-card"); });
          wrap.classList.remove("is-liquid");
          canvas.remove();
        }
      };
    }

    wraps.forEach(function (wrap) {
      var grid = createGrid(wrap);
      if (grid) grids.push(grid);
    });

    // Only containers near the screen are drawn.
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { gridOf(entry.target).show(entry.isIntersecting); });
    }, { rootMargin: PAD + "px 0px" });

    function dispose() {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      grids.forEach(function (grid) { grid.dispose(); });
      popups.forEach(function (popup) { if (popup) popup.dispose(); });
      delete window.liquidClose;
      calm.removeEventListener("change", dispose);
      device.destroy();
    }

    device.lost.then(dispose);
    calm.addEventListener("change", dispose);
    window.addEventListener("pagehide", function (e) { if (!e.persisted) dispose(); });

    grids.forEach(function (grid) {
      grid.start();
      observer.observe(grid.wrap);
    });
    window.liquidClose = function (card, done) {
      var grid = gridOf(card);
      if (!grid || !grid.popup) return false;
      grid.popup.close(card, done);
      return true;
    };
    popups.forEach(function (popup) { if (popup) popup.start(); });
  }
})();
