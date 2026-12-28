// Venom button: the "The Chaos" link in the résumé nav, a glossy black pill
// that behaves like a symbiote. As the mouse comes near, black strands ooze out
// and feel for it, latch on, and creep over a cartoon glove that stands in for
// the pointer; pull away and they stretch, snap and slump back into the pill.
//
// Ported from Originkit's "Venom Button" (React/TypeScript): the shader, the
// rope physics and the tuning are the reference's own. Changed for this site:
//   - It is a plain link in the nav, so the reference's 1200x800 stage becomes
//     two small canvases around the pill (never clickable, clipped to the
//     screen), and everything is drawn in the reference's units and scaled by K.
//   - The glove replaces the system pointer only while the goo can sense it.
//     On touch there is no glove; the strands go for the finger.
//   - No endless autoplay. It reaches out once after the page loads, so the
//     pill hints at what it does, then nothing runs until a pointer is near.
//   - Left out: the arrow pointer, droplets, film grain, vignette and the
//     control panel.
//
// Progressive enhancement: without WebGL, or with reduced motion, the link is
// the still CSS pill in professional.css.
(function () {
  "use strict";
  var btn = document.querySelector(".venom-button");
  if (!btn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var label = btn.querySelector(".venom-label");
  var header = btn.closest(".site-header");

  var K = 0.5; // CSS px per unit: the reference's pill is about 100 units tall, this one is 44px
  var MARGIN = 190; // CSS px of canvas around the pill, enough for SENSE plus the glove
  var TOP = 40; // less above, where the screen ends anyway

  // Tuning, in the reference's units (distances) and names.
  var SENSE = 290, REACH = 140, RELEASE = 215;
  var GLOVE = 1.55, PRESS = 0.96, PULSE = 0.24, THIN = 0.5, GRAVITY = 260, SWAY = 14, DART = 0.28;
  var LUNGE_MS = 300, COIL = 13, COIL_RAD = 468 * Math.PI / 180, RECOIL = 90;
  var SKIN_IN = 0.5, SKIN_OUT = 1 / 0.7, LINGER_MS = 1700, HINT_MS = 2600;
  var GOO = [0.008, 0.008, 0.012], SHINE = [0.93, 0.94, 0.97];

  var MS = 7; // thick strands, drawn by the shader
  var NP = 12; // points per strand
  var MSPK = 8;

  // The glove, in a 32x36 box with the fingertip at (11.5, 1).
  var HOT = [11.5, 1], MID = [16, 18], CREEP = [17, 20];
  // Where the goo grabs it: index tip, three knuckles, thumb, index joint, palm, cuff.
  var GRIPS = [[11.5, 3.6], [16.2, 13.2], [20.6, 14], [24.9, 15.8], [5.6, 18], [11.5, 10], [18.5, 22], [18.7, 31.6]];
  // With no glove (touch) the strands gather round the point itself.
  var BARE_GRIPS = [[0, 0], [5, 7], [-4, 6], [8, 13], [-2, 12], [3, 3], [6, 18], [0, 16]];

  var VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  // One signed distance field: pill, mound, strands and spikes joined with a
  // smooth minimum, so every join melts into the next. It also carries a
  // thickness, which gives each part its own round profile for the lacquer.
  var FRAG = `precision highp float;
uniform vec2 uRes;      // canvas px
uniform float uDpr;     // canvas px per unit
uniform vec4 uPill;     // x, y, w, h in units
uniform vec4 uPts[${MS * NP}]; // x, y, radius, unused
uniform vec4 uBox[${MS}];      // each strand's bounds, radius included: min x, min y, max x, max y
uniform float uCount;   // strands in use
uniform vec4 uSpk[${MSPK}];    // base x, y, tip x, y
uniform vec4 uSpkR[${MSPK}];   // base radius, alive
uniform vec4 uMound;    // from x, y to x, y
uniform vec2 uMoundR;   // radius at base, radius at tip
uniform float uLean;
uniform vec3 uBase;     // the lacquer itself
uniform vec3 uShine;    // the studio it reflects
uniform float uShadow;  // contact shadow strength

vec2 smin(vec2 a, vec2 b, float k){
  // smooth union of (distance, thickness) pairs
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  return vec2(mix(b.x, a.x, h) - k * h * (1.0 - h), mix(b.y, a.y, h));
}
// exact distance to a tapered capsule (a circle of radius ra at a, rb at b, joined by tangents)
float cone(vec2 p, vec2 a, vec2 b, float ra, float rb, out float r){
  vec2 pb = b - a;
  p -= a;
  float h = dot(pb, pb);
  float t = clamp(dot(p, pb) / (h + 1e-4), 0.0, 1.0);
  r = mix(ra, rb, t);
  float bb = ra - rb;
  if (h <= bb * bb + 1e-3) {
    // too short to taper: the larger circle swallows the smaller one
    return ra > rb ? length(p) - ra : length(p - pb) - rb;
  }
  vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;
  q.x = abs(q.x);
  vec2 c = vec2(sqrt(h - bb * bb), bb);
  float k = c.x * q.y - c.y * q.x;
  float m = dot(c, q);
  float n = dot(q, q);
  if (k < 0.0) return sqrt(h * n) - ra;
  if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;
  return m - ra;
}
vec2 field(vec2 p){
  // the pill itself (a stadium) with a soft bevel thickness
  float rr = uPill.w * 0.5;
  vec2 c = vec2(uPill.x + uPill.z * 0.5, uPill.y + rr);
  float a = max(0.0, uPill.z * 0.5 - rr);
  vec2 q = p - c;
  vec2 body = vec2(length(q - vec2(clamp(q.x, -a, a), 0.0)) - rr, rr);
  float r;
  if (uMoundR.x > 0.01) {
    float dm = cone(p, uMound.xy, uMound.zw, uMoundR.x, uMoundR.y, r);
    body = smin(body, vec2(dm, rr), 14.0);
  }
  // strands, melted into each other a little and into the body a lot
  vec2 st = vec2(1e5, 2.0);
  for (int s = 0; s < ${MS}; s++) {
    if (float(s) >= uCount) break;
    // A strand more than 20 px away cannot change anything drawn: the widest melt is 11 px and the
    // shadow reaches 16 px past its 9 px offset only where nothing nearer already decides it. Most
    // pixels are far from most strands, so this skips most of the work.
    vec4 bx = uBox[s];
    vec2 ob = max(max(bx.xy - p, p - bx.zw), 0.0);
    if (dot(ob, ob) > 400.0) continue;
    // one strand is a hard union of its pieces (no beads at the joints)...
    vec2 one = vec2(1e5, 2.0);
    for (int i = 0; i < ${NP - 1}; i++) {
      vec4 A = uPts[s * ${NP} + i];
      vec4 B = uPts[s * ${NP} + i + 1];
      // a piece whose bounding circle is farther than the nearest piece so far cannot be nearer
      if (length(p - (A.xy + B.xy) * 0.5) - 0.5 * length(B.xy - A.xy) - max(A.z, B.z) > one.x) continue;
      float d = cone(p, A.xy, B.xy, A.z, B.z, r);
      if (d < one.x) one = vec2(d, r + 0.3);
    }
    // ...and neighbouring strands melt together where they touch
    st = smin(st, one, 3.5);
  }
  for (int k = 0; k < ${MSPK}; k++) {
    if (uSpkR[k].y < 0.5) continue;
    float d = cone(p, uSpk[k].xy, uSpk[k].zw, uSpkR[k].x, 0.35, r);
    st = smin(st, vec2(d, r + 1.0), 3.0);
  }
  vec2 res = smin(body, st, 11.0);
  // deep inside the body, keep the body's round profile even where a strand root overlaps it
  res.y = max(res.y, body.y * clamp(-body.x / 6.0, 0.0, 1.0));
  return res;
}
float dist(vec2 p){ return field(p).x; }

float env(vec3 R){
  R.x += uLean * 0.18;
  float up = -R.y;
  float e = 0.015;
  e += smoothstep(0.3, 0.5, up) * smoothstep(0.75, 0.55, up) * smoothstep(0.8, 0.5, abs(R.x)) * 2.6; // softbox above
  e += smoothstep(0.8, 0.95, up) * 0.6;                                                                 // ceiling
  e += smoothstep(-0.5, -0.7, R.x) * smoothstep(0.5, 0.25, abs(R.y))
       * 1.1;                                                                                            // window, left
  e += smoothstep(0.6, 0.85, R.x) * smoothstep(0.6, 0.2, abs(R.y)) * 0.5;                              // fill, right
  e += smoothstep(0.25, 0.7, R.y) * 1.25;                                                               // pale floor
  return e;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 f = field(p);
  float d = f.x;
  float aa = clamp(0.5 - d * uDpr, 0.0, 1.0);

  // soft contact shadow, cast down and a little right
  // (it reaches 16 px past a 9 px offset, so a pixel 30 px out has none; and with uShadow at 0,
  // on a dark background where it would not show, the extra lookup is skipped altogether)
  float sh = 0.0;
  if (aa < 1.0 && uShadow > 0.0 && d < 30.0) {
    float ds = dist(p - vec2(2.0, 9.0));
    sh = (1.0 - smoothstep(-4.0, 16.0, ds)) * uShadow;
  }

  vec3 col = vec3(0.0);
  if (aa > 0.0) {
    // round profile: a circle of radius = local thickness. The slope comes from the profile
    // analytically, the direction from the distance field, so the surface stays smooth.
    float B = max(f.y, 0.8);
    float s = clamp(-d, 0.0, B);
    float z = sqrt(max(1e-3, s * (2.0 * B - s)));
    float slope = min((B - s) / z, 6.0);
    float e = 0.5;
    vec2 g = vec2(dist(p + vec2(e, 0.0)) - d, dist(p + vec2(0.0, e)) - d);
    g = length(g) > 1e-6 ? normalize(g) : vec2(0.0);
    vec3 n = normalize(vec3(g * slope, 1.0));
    vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
    float fres = 0.05 + 0.95 * pow(1.0 - max(n.z, 0.0), 3.0);
    col = uBase + min(env(R) * fres, 1.0) * uShine;
    col += pow(max(dot(R, normalize(vec3(-0.35, -0.75, 0.56))), 0.0), 70.0) * 1.2;
    col += pow(max(dot(R, normalize(vec3(0.55, -0.35, 0.76))), 0.0), 140.0) * 0.55;
  }
  float alpha = aa + (1.0 - aa) * sh;
  gl_FragColor = vec4(col * aa, alpha);
}`;

  function start() {
    var glc = document.createElement("canvas"), hc = document.createElement("canvas");
    glc.className = "venom-goo";
    hc.className = "venom-hand";
    glc.setAttribute("aria-hidden", "true");
    hc.setAttribute("aria-hidden", "true");
    var gl = glc.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    var hx = hc.getContext("2d");
    if (!gl || !hx) return;

    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (part) {
      var s = gl.createShader(part[0]);
      gl.shaderSource(s, part[1]);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    var U = {};
    ["uRes", "uDpr", "uPill", "uPts", "uBox", "uCount", "uSpk", "uSpkR", "uMound", "uMoundR", "uLean", "uBase", "uShine", "uShadow"]
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.enableVertexAttribArray(gl.getAttribLocation(prog, "a"));
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);

    var quad = new Float32Array(8), pts = new Float32Array(MS * NP * 4), box = new Float32Array(MS * 4);
    var spk = new Float32Array(MSPK * 4), spkR = new Float32Array(MSPK * 4);

    var gloveP = new Path2D("M9 14V3.6a2.5 2.5 0 0 1 5 0V12.2a2.2 2.2 0 0 1 4.4 0.4a2.2 2.2 0 0 1 4.4 0.8a2.2 2.2 0 0 1 4.2 1.6V22c0 4-2.6 7-6 7H14.6c-3 0-5.4-1.8-6.6-4.4L4.1 18.6a2.3 2.3 0 0 1 3.6-2.8L9 17.4Z");
    var gloveL = new Path2D("M18.4 12.6V17.2M22.8 13.4V17.6M14 12.2V16.6");
    var cuffP = new Path2D("M12.6 28.6h12.2a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6H12.6a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z");
    var cuffL = new Path2D("M15.4 29.2v5.4M18.7 29.2v5.4M22 29.2v5.4");
    var handClip = new Path2D();
    handClip.addPath(gloveP);
    handClip.addPath(cuffP);

    var w = 0, h = 0, left = 0; // the stage: size in units, and the CSS px it starts left of the pill
    var dpr = 1;
    // The goo's resolution as a share of the screen's. It steps down when frames
    // run slow while the goo moves, since the shader is the cost.
    var glScale = 1, slow = 16, slowN = 0;

    var pressed = false, press = 1, pressV = 0;
    var pill = { x: 0, y: 0, w: 0, h: 0, r: 0, ls: 0, P: 1 };
    function measure() {
      var bw = btn.offsetWidth / K, bh = btn.offsetHeight / K;
      pill.w = bw * press;
      pill.h = bh * press;
      pill.x = left / K + (bw - pill.w) / 2;
      pill.y = TOP / K + (bh - pill.h) / 2;
      pill.r = pill.h / 2;
      pill.ls = Math.max(0, pill.w - pill.h);
      pill.P = 2 * pill.ls + 2 * Math.PI * pill.r || 1;
    }
    // The point (and outward normal) a distance s along the pill's outline.
    function at(s) {
      var x = pill.x, y = pill.y, W = pill.w, r = pill.r, ls = pill.ls, a;
      s = ((s % pill.P) + pill.P) % pill.P;
      if (s < ls) return { x: x + r + s, y: y, nx: 0, ny: -1 };
      s -= ls;
      if (s < Math.PI * r) {
        a = -Math.PI / 2 + s / r;
        return { x: x + W - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
      }
      s -= Math.PI * r;
      if (s < ls) return { x: x + W - r - s, y: y + pill.h, nx: 0, ny: 1 };
      a = Math.PI / 2 + (s - ls) / r;
      return { x: x + r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
    }
    // The reverse: where on the outline a point is nearest to, and how far off.
    function nearest(qx, qy) {
      var x = pill.x, W = pill.w, r = pill.r, ls = pill.ls, cy = pill.y + r, s, a;
      var cx = Math.max(x + r, Math.min(x + W - r, qx));
      if (qx > x + W - r) s = ls + (Math.atan2(qy - cy, qx - cx) + Math.PI / 2) * r;
      else if (qx < x + r) {
        a = Math.atan2(qy - cy, qx - cx);
        if (a < -Math.PI / 2) a += Math.PI * 2;
        s = 2 * ls + Math.PI * r + (a - Math.PI / 2) * r;
      } else s = qy < cy ? qx - (x + r) : ls + Math.PI * r + (x + W - r - qx);
      return { s: s, dist: Math.hypot(qx - cx, qy - cy) - r };
    }
    function loopDiff(a, b) {
      var d = (b - a) % pill.P;
      if (d > pill.P / 2) d -= pill.P;
      if (d < -pill.P / 2) d += pill.P;
      return d;
    }

    // Sizes the canvases. They are cut off at the screen's edges: a canvas past
    // the right edge would widen the page on phones.
    function fit() {
      var r = btn.getBoundingClientRect(), page = document.documentElement.clientWidth;
      if (!r.width) return;
      left = Math.max(0, Math.min(MARGIN, r.left));
      var cw = left + r.width + Math.max(0, Math.min(MARGIN, page - r.right));
      var ch = TOP + btn.offsetHeight + MARGIN;
      w = cw / K;
      h = ch / K;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      [glc, hc].forEach(function (c) {
        var q = c === glc ? dpr * glScale : dpr;
        c.style.left = -left + "px";
        c.style.top = -TOP + "px";
        c.style.width = cw + "px";
        c.style.height = ch + "px";
        c.width = Math.round(cw * q);
        c.height = Math.round(ch * q);
      });
      gl.viewport(0, 0, glc.width, glc.height);
      measure();
      wake();
    }

    // ---- the pointer: screen coordinates, turned into units every frame ----
    var ptr = { x: 0, y: 0, inside: false, touch: false, down: false, upAt: 0 };
    var hintAt = 0; // when the one-off reach after load started
    function place(e) {
      ptr.x = e.clientX;
      ptr.y = e.clientY;
      // a popup covers the nav, so a pointer over one is not near the pill
      ptr.inside = !(e.target.closest && e.target.closest('[class*="-modal"]'));
      if (!ptr.inside) return;
      hintAt = 0;
      if (!raf) {
        var c = hc.getBoundingClientRect();
        if (e.clientX >= c.left && e.clientX <= c.right && e.clientY >= c.top && e.clientY <= c.bottom) wake();
      }
    }
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch" && !ptr.down) return;
      ptr.touch = e.pointerType === "touch";
      place(e);
    }, { passive: true });
    document.addEventListener("pointerdown", function (e) {
      if (btn.contains(e.target)) { pressed = true; wake(); }
      if (e.pointerType !== "touch" || !e.isPrimary) return;
      ptr.touch = ptr.down = true;
      place(e);
    }, { passive: true });
    function up(e) {
      pressed = false;
      if (!ptr.down) return;
      ptr.down = false;
      ptr.upAt = performance.now();
      if (e.type === "pointercancel") ptr.inside = false; // the page is scrolling: let go
    }
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    function gone() { ptr.inside = pressed = false; }
    document.documentElement.addEventListener("pointerleave", gone);
    window.addEventListener("blur", gone);
    window.addEventListener("pagehide", gone);
    btn.addEventListener("dragstart", gone); // dragging the link sends no more moves
    btn.addEventListener("keydown", function (e) { if (e.key === "Enter") { pressed = true; wake(); } });
    btn.addEventListener("keyup", function () { pressed = false; });

    // ---- the goo ----
    // idle -> seek (feelers) -> grow (they lunge) -> hold -> snap
    var mode = "idle", violent = false, grow = 0, seekF = 0;
    var list = [], webs = [], spikes = [];
    var near = { s: 0, dist: 999 }, hand = { x: 0, y: 0 }, anchor = { x: 0, y: 0 };
    var mound = 0, moundV = 0, moundS = 0, moundDir = { x: 0, y: 1 }; // a damped spring, so it wobbles
    var lean = 0, stretch = 0, gloved = false;
    var coat = new Float32Array(GRIPS.length); // how far the goo has crept over each part of the glove

    // Where a strand grabs: each thick one claims a finger, each hair a spot
    // between two. Looked up every time, as a mouse can take over from the hint.
    function gripAt(st) {
      var G = gloved ? GRIPS : BARE_GRIPS, a = G[st.gi], b = st.hair ? G[st.gi + 1] : a;
      var x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
      return gloved
        ? { x: hand.x + (x - HOT[0]) * GLOVE, y: hand.y + (y - HOT[1]) * GLOVE }
        : { x: hand.x + x, y: hand.y + y };
    }

    function spawn() {
      var total = MS * 2 - 1, root = at(near.s), k, n, c, i, j;
      list = [];
      for (k = 0; k < total; k++) {
        var hair = k % 2 === 1;
        list.push({
          x: new Float32Array(NP).fill(root.x), y: new Float32Array(NP).fill(root.y),
          px: new Float32Array(NP).fill(root.x), py: new Float32Array(NP).fill(root.y),
          spread: (k / (total - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.15,
          s: near.s,
          slack: 1.02 + Math.random() * (hair ? 0.2 : 0.12),
          width: hair ? 0.5 : 0.8 + Math.random() * 0.45,
          gi: k >> 1,
          reachK: hair ? 0.35 : 0.55 + Math.random() * 0.4,
          ex: root.x, ey: root.y,
          follow: 9 + Math.random() * 8,
          seg: 0, phase: Math.random() * 10, hair: hair
        });
      }
      webs = [];
      for (k = 0; k < total - 1; k++) {
        n = 1 + Math.floor(Math.random() * 2);
        for (c = 0; c < n; c++) {
          i = 3 + Math.floor(Math.random() * (NP - 5));
          j = Math.max(2, Math.min(NP - 2, i + Math.round((Math.random() - 0.5) * 3)));
          webs.push([k, k + 1, i, j, (Math.random() - 0.5) * 5]);
        }
      }
      grow = 0;
      mode = "seek";
    }

    function snap(hard) {
      mode = "snap";
      violent = hard;
      if (!hard) return;
      moundV -= RECOIL; // the body recoils
      var seen = {};
      list.forEach(function (st) {
        var key = Math.round(st.s / 8);
        if (st.hair || seen[key] || spikes.length >= MSPK) return;
        seen[key] = true;
        spikes.push({ s: st.s, tilt: (Math.random() - 0.5) * 0.8, len: 10 + Math.random() * 16, age: 0, life: 1.1 + Math.random() * 0.6 });
      });
    }

    var raf = 0, prev = -1, time = 0;
    function wake() {
      if (raf) return;
      prev = -1;
      raf = requestAnimationFrame(frame);
    }

    function frame(now) {
      raf = 0;
      if (!w) return;
      var ms = prev < 0 ? 16 : now - prev;
      // capped at 1/30s, the step the ropes were tuned for
      var dt = prev < 0 ? 0 : Math.min(0.033, ms / 1000);
      var i, k, st, a;
      prev = now;
      time += dt;

      // the press: a stiff spring, in small steps so a long frame stays stable
      for (i = 0; i < 4; i++) {
        pressV += (420 * ((pressed ? PRESS : 1) - press) - 18 * pressV) * dt / 4;
        press += pressV * dt / 4;
      }
      if (!pressed && Math.abs(press - 1) < 1e-4 && Math.abs(pressV) < 1e-3) { press = 1; pressV = 0; }
      label.style.transform = press === 1 ? "" : "scale(" + press + ")";
      measure();

      // a lifted finger keeps hold for a moment, then lets go
      if (ptr.touch && !ptr.down && now - ptr.upAt > LINGER_MS) ptr.inside = false;
      // while the header is scrolled away there is nothing to reach out from
      var shown = !header.classList.contains("is-nav-hidden");
      var hint = hintAt && now - hintAt < HINT_MS && !ptr.inside;
      if (!hint && hintAt) hintAt = 0;
      var present = shown && (ptr.inside || !!hint);
      if (hint) {
        // a spot below the pill that it can feel but not catch
        hand.x = pill.x + pill.w * (0.35 + 0.3 * Math.sin((now - hintAt) / 520));
        hand.y = pill.y + pill.h + REACH + 24;
      } else if (ptr.inside) {
        var c = hc.getBoundingClientRect();
        hand.x = (ptr.x - c.left) / K;
        hand.y = (ptr.y - c.top) / K;
      }
      // a glove is only a stand-in for a mouse pointer
      gloved = !ptr.touch && !hint;
      anchor.x = hand.x + (gloved ? (MID[0] - HOT[0]) * GLOVE : 0);
      anchor.y = hand.y + (gloved ? (MID[1] - HOT[1]) * GLOVE : 0);
      near = nearest(anchor.x, anchor.y);
      var D = Math.max(0, near.dist);
      var lost = !present || D > SENSE + 25;
      var gloveOn = gloved && !lost;
      document.documentElement.classList.toggle("venom-gloved", gloveOn);
      lean += ((lost ? 0 : Math.max(-1, Math.min(1, (hand.x - pill.x - pill.w / 2) / (pill.w * 1.5)))) - lean) * Math.min(1, dt * 4);

      if (mode === "idle" && present && D < SENSE) spawn();
      else if (mode === "snap" && !violent && present && D < SENSE) mode = "seek"; // changed its mind
      else if (mode === "seek" && lost) snap(false);
      else if (mode === "seek" && D < REACH) { mode = "grow"; grow = 0; }
      else if ((mode === "grow" || mode === "hold") && (!present || D > RELEASE)) snap(true);
      if (mode === "grow") {
        grow = Math.min(1, grow + dt * 1000 / LUNGE_MS);
        if (grow >= 1) mode = "hold";
      }
      var holding = mode === "hold" || mode === "grow", seeking = mode === "seek";
      // how hard it is reaching: nothing at the edge of its senses, everything at grabbing range
      var want = seeking ? Math.max(0, Math.min(1, (SENSE - D) / (SENSE - REACH))) : holding ? 1 : 0;
      seekF += (want - seekF) * Math.min(1, dt * 5);
      stretch = holding ? Math.min(1, D / RELEASE) : 0;

      var spread = Math.max(14, Math.min(pill.w * 0.3, D * 0.4 + 14)) * (seeking ? 0.65 : 1);
      var alive = simulate(dt, holding, seeking, spread);
      if (mode === "snap" && !alive) { mode = "idle"; list = []; webs = []; }

      // the mound: the body swelling toward the hand
      var bulge = holding ? 5 + 16 * stretch : seeking ? 3 + 9 * seekF : 0;
      moundV += ((bulge - mound) * 150 - moundV * 9) * dt;
      mound += moundV * dt;
      if (holding || seeking) {
        moundS += loopDiff(moundS, near.s) * Math.min(1, dt * 6);
        var e = at(moundS), tx = anchor.x - e.x, ty = anchor.y - e.y, tl = Math.hypot(tx, ty) || 1;
        moundDir = { x: e.nx * 0.55 + (tx / tl) * 0.45, y: e.ny * 0.55 + (ty / tl) * 0.45 };
      } else if (Math.abs(mound) < 0.05 && Math.abs(moundV) < 0.5) mound = moundV = 0;
      spikes = spikes.filter(function (sp) { return (sp.age += dt) < sp.life; });

      // the goo creeping over the glove: slowly on, quickly off. Not over the
      // pill itself, where a black glove on black would lose the pointer.
      var coated = false, skin = holding && near.dist > 0;
      for (k = 0; k < coat.length; k++) {
        a = false;
        if (skin) for (i = 0; i < list.length; i++) {
          st = list[i];
          if (!st.hair && st.gi === k && Math.hypot(st.ex - gripAt(st).x, st.ey - gripAt(st).y) < 6) a = true;
        }
        coat[k] = a ? Math.min(1, coat[k] + dt * SKIN_IN) : Math.max(0, coat[k] - dt * SKIN_OUT);
        if (coat[k]) coated = true;
      }

      drawGoo(holding, seeking, spread);
      drawHand(holding, gloveOn);

      // the governor: only frames where the goo moves say what the shader costs
      if (list.length && ms < 250) {
        slow += (ms - slow) * 0.08;
        if (++slowN > 45 && slow > 38 && dpr * glScale > 1) {
          glScale *= 0.75;
          slow = 16;
          slowN = 0;
          fit();
        }
      }
      // at rest nothing is left to move, so the loop ends until something wakes it
      if (mode !== "idle" || gloveOn || hint || spikes.length || mound || coated || pressed || press !== 1 || Math.abs(lean) > 0.002) {
        if (!raf) raf = requestAnimationFrame(frame);
      }
    }

    // Verlet ropes with heavy damping, so they move like something viscous.
    // Returns how many strands are still out while they slump back.
    function simulate(dt, holding, seeking, spread) {
      var alive = 0, damp = mode === "snap" ? 0.86 : 0.92;
      list.forEach(function (st) {
        st.s += loopDiff(st.s, near.s + st.spread * spread) * Math.min(1, dt * (mode === "snap" ? 1.5 : 6));
        var root = at(st.s), rx = root.x - root.nx * 3, ry = root.y - root.ny * 3;
        var pinned = seeking || holding, gp = gripAt(st), i, k, it, vx, vy, dx, dy, d, a, b, len;
        if (seeking) {
          // part of the way to its finger, feeling about: it hesitates, darts, draws back
          vx = gp.x - rx;
          vy = gp.y - ry;
          d = Math.hypot(vx, vy) || 1;
          var ease = seekF * seekF * (3 - 2 * seekF);
          var dart = Math.pow(Math.max(0, Math.sin(time * 1.9 + st.phase * 3.1)), 10) * DART;
          len = Math.max(3, d * st.reachK * 0.85 * ease * (1 + dart));
          var sway = Math.sin(time * 2.7 + st.phase) * (3 + 9 * ease) + Math.sin(time * 5.3 + st.phase * 2) * 2 * ease;
          k = 1 - Math.exp(-dt * 6);
          st.ex += (rx + (vx / d) * len - (vy / d) * sway - st.ex) * k;
          st.ey += (ry + (vy / d) * len + (vx / d) * sway - st.ey) * k;
          st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * (st.slack + 0.06)) / (NP - 1);
        } else if (holding) {
          // lunge and coil in around it, then hold on and trail it like syrup
          if (mode === "grow") {
            var coil = Math.pow(1 - grow, 1.6) * COIL * (st.hair ? 0.54 : 1);
            a = st.phase + grow * COIL_RAD;
            gp.x += Math.cos(a) * coil;
            gp.y += Math.sin(a) * coil * 0.8;
          }
          k = 1 - Math.exp(-dt * (mode === "grow" ? 20 + st.follow : st.follow * 1.4));
          st.ex += (gp.x - st.ex) * k;
          st.ey += (gp.y - st.ey) * k;
          st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * st.slack) / (NP - 1);
        } else {
          st.seg *= Math.exp(-dt * 5.5); // reel back in, slowly, like something heavy
          if (st.seg * (NP - 1) > 1.5) alive++;
        }
        for (i = 1; i < NP; i++) {
          vx = (st.x[i] - st.px[i]) * damp;
          vy = (st.y[i] - st.py[i]) * damp;
          st.px[i] = st.x[i];
          st.py[i] = st.y[i];
          var mid = Math.sin((i / (NP - 1)) * Math.PI) * SWAY;
          st.x[i] += vx + Math.sin(time * 1.6 + st.phase + i * 0.55) * mid * dt * dt;
          st.y[i] += vy + (GRAVITY + Math.cos(time * 1.3 + st.phase * 1.3 + i * 0.45) * mid) * dt * dt;
        }
        st.x[0] = st.px[0] = rx;
        st.y[0] = st.py[0] = ry;
        if (pinned) { st.x[NP - 1] = st.ex; st.y[NP - 1] = st.ey; }
        len = Math.max(0.01, st.seg);
        for (it = 0; it < 14; it++) {
          for (i = 0; i < NP - 1; i++) {
            dx = st.x[i + 1] - st.x[i];
            dy = st.y[i + 1] - st.y[i];
            d = Math.hypot(dx, dy) || 0.0001;
            a = i === 0 ? 0 : 0.5;
            b = pinned && i === NP - 2 ? 0 : i === 0 ? 1 : 0.5;
            k = (d - len) / d / (a + b || 1);
            st.x[i] += dx * k * a;
            st.y[i] += dy * k * a;
            st.x[i + 1] -= dx * k * b;
            st.y[i + 1] -= dy * k * b;
          }
        }
        // a little stiffness, so a strand curves instead of folding into kinks
        for (it = 0; it < 2; it++) {
          for (i = 1; i < NP - 1; i++) {
            st.x[i] += ((st.x[i - 1] + st.x[i + 1]) / 2 - st.x[i]) * 0.22;
            st.y[i] += ((st.y[i - 1] + st.y[i + 1]) / 2 - st.y[i]) * 0.22;
          }
        }
        if (!isFinite(st.x[NP - 1])) { st.x.fill(rx); st.y.fill(ry); st.px.fill(rx); st.py.fill(ry); }
      });
      return alive;
    }

    function drawGoo(holding, seeking, spread) {
      var x0 = pill.x, y0 = pill.y, x1 = pill.x + pill.w, y1 = pill.y + pill.h; // what needs shading
      function reach(ax, ay, bx, by) {
        x0 = Math.min(x0, ax);
        y0 = Math.min(y0, ay);
        x1 = Math.max(x1, bx);
        y1 = Math.max(y1, by);
      }
      var fat = (1 - THIN * stretch) * (seeking ? 0.55 + 0.45 * seekF : 1), n = 0;
      list.forEach(function (st) {
        if (st.hair) return;
        var b = [Infinity, Infinity, -Infinity, -Infinity];
        for (var i = 0; i < NP; i++) {
          var f = i / (NP - 1), o = (n * NP + i) * 4;
          // thick where it leaves the body, a fine thread at the hand
          var r = st.width * (3 - 1.9 * f) * fat;
          // a slow pulse travels toward the hand, as if it is feeding
          if (holding) r *= 1 + PULSE * Math.sin(f * 9 - time * 6 + st.phase) * Math.sin(f * Math.PI);
          if (mode === "snap") r *= 1.15; // gathering up as it slumps back
          r = Math.max(0.55, r);
          pts[o] = st.x[i];
          pts[o + 1] = st.y[i];
          pts[o + 2] = r;
          b = [Math.min(b[0], st.x[i] - r), Math.min(b[1], st.y[i] - r), Math.max(b[2], st.x[i] + r), Math.max(b[3], st.y[i] + r)];
        }
        box.set(b, n * 4);
        reach(b[0], b[1], b[2], b[3]);
        n++;
      });
      spkR.fill(0);
      spikes.forEach(function (sp, k) {
        var p = sp.age / sp.life, b = at(sp.s);
        var up = p < 0.15 ? 1 - Math.pow(1 - p / 0.15, 3) : p > 0.45 ? Math.max(0, 1 - (p - 0.45) / 0.55) : 1;
        var len = sp.len * (p > 0.45 ? up * up * (3 - 2 * up) : up);
        var a = Math.atan2(b.ny, b.nx) + sp.tilt + Math.sin(sp.age * 14) * Math.exp(-sp.age * 3) * 0.35;
        var tx = b.x + Math.cos(a) * len, ty = b.y + Math.sin(a) * len;
        spk.set([b.x - b.nx * 2, b.y - b.ny * 2, tx, ty], k * 4);
        spkR.set([2.6 * Math.min(1, up + 0.2), len > 0.6 ? 1 : 0], k * 4);
        reach(tx, ty, tx, ty);
      });
      var me = at(moundS), ml = Math.max(0, mound), mr = ml > 0.3 ? (9 + spread * 0.32) * Math.min(1, ml / 6) : 0;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(U.uRes, glc.width, glc.height);
      gl.uniform1f(U.uDpr, glc.width / w);
      gl.uniform4f(U.uPill, pill.x, pill.y, pill.w, pill.h);
      gl.uniform4fv(U.uPts, pts);
      gl.uniform4fv(U.uBox, box);
      gl.uniform1f(U.uCount, n);
      gl.uniform4fv(U.uSpk, spk);
      gl.uniform4fv(U.uSpkR, spkR);
      gl.uniform4f(U.uMound, me.x - me.nx * 6, me.y - me.ny * 6, me.x + moundDir.x * ml, me.y + moundDir.y * ml);
      gl.uniform2f(U.uMoundR, mr, mr * 0.45);
      gl.uniform1f(U.uLean, lean);
      gl.uniform3fv(U.uBase, GOO);
      gl.uniform3fv(U.uShine, SHINE);
      gl.uniform1f(U.uShadow, 0.2);
      // only shade the box around the goo, plus room for its shadow
      function X(v) { return Math.max(0, Math.min(w, v)) / w * 2 - 1; }
      function Y(v) { return 1 - Math.max(0, Math.min(h, v)) / h * 2; }
      quad.set([X(x0 - 34), Y(y0 - 34), X(x1 + 34), Y(y0 - 34), X(x0 - 34), Y(y1 + 44), X(x1 + 34), Y(y1 + 44)]);
      gl.bufferData(gl.ARRAY_BUFFER, quad, gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // The overlay: fine hairs and web threads, the glove, then the goo on it.
    function drawHand(holding, gloveOn) {
      var thin = 1 - THIN * stretch;
      hx.setTransform(hc.width / w, 0, 0, hc.width / w, 0, 0);
      hx.clearRect(0, 0, w, h);
      hx.lineCap = hx.lineJoin = "round";
      if (holding || mode === "snap") {
        hx.strokeStyle = "rgba(4,4,6,.9)";
        hx.lineWidth = 0.7 * thin;
        list.forEach(function (st) {
          if (!st.hair) return;
          hx.beginPath();
          hx.moveTo(st.x[0], st.y[0]);
          for (var i = 1; i < NP - 1; i++) hx.quadraticCurveTo(st.x[i], st.y[i], (st.x[i] + st.x[i + 1]) / 2, (st.y[i] + st.y[i + 1]) / 2);
          hx.lineTo(st.x[NP - 1], st.y[NP - 1]);
          hx.stroke();
        });
      }
      if (mode === "hold") {
        hx.strokeStyle = "rgba(9,9,11,.6)";
        hx.lineWidth = 0.5;
        webs.forEach(function (web) {
          var A = list[web[0]], B = list[web[1]], i = web[2], j = web[3];
          hx.beginPath();
          hx.moveTo(A.x[i], A.y[i]);
          hx.lineTo((A.x[i] + B.x[j]) / 2 + web[4], (A.y[i] + B.y[j]) / 2 - Math.abs(web[4]) * 0.4);
          hx.lineTo(B.x[j], B.y[j]);
          hx.stroke();
        });
      }
      if (gloveOn) drawGlove();
      if (!holding) return;
      // the last stretch of each strand runs over the glove, as one smooth taper
      hx.strokeStyle = "#030304";
      list.forEach(function (st) {
        var gp = gripAt(st), on = 1 - Math.hypot(st.ex - gp.x, st.ey - gp.y) / 14, from = NP - 4;
        if (on <= 0) return;
        hx.globalAlpha = Math.min(1, on);
        for (var i = from; i < NP - 1; i++) {
          var last = i === NP - 2;
          hx.lineWidth = Math.max(0.6, st.width * (3 - 1.9 * i / (NP - 1)) * thin * 2) * (st.hair ? 0.45 : 1);
          hx.beginPath();
          hx.moveTo(i === from ? st.x[i] : (st.x[i - 1] + st.x[i]) / 2, i === from ? st.y[i] : (st.y[i - 1] + st.y[i]) / 2);
          hx.quadraticCurveTo(st.x[i], st.y[i], last ? st.x[NP - 1] : (st.x[i] + st.x[i + 1]) / 2, last ? st.y[NP - 1] : (st.y[i] + st.y[i + 1]) / 2);
          hx.stroke();
        }
      });
      hx.globalAlpha = 1;
    }

    function drawGlove() {
      hx.save();
      hx.translate(hand.x - HOT[0] * GLOVE, hand.y - HOT[1] * GLOVE);
      hx.scale(GLOVE, GLOVE);
      hx.save();
      hx.translate(2.5, 4.5);
      hx.fillStyle = "rgba(0,0,0,.15)";
      hx.fill(gloveP);
      hx.fill(cuffP);
      hx.restore();
      hx.fillStyle = "#fff";
      hx.fill(cuffP);
      hx.fill(gloveP);
      // living black skin spreading from each part it holds toward the middle
      hx.save();
      hx.clip(handClip);
      coat.forEach(function (c, g) {
        if (c < 0.01) return;
        var e = c * c * (3 - 2 * c), R = 2.4 + e * 7.5;
        var cx = GRIPS[g][0] + (CREEP[0] - GRIPS[g][0]) * e * 0.35, cy = GRIPS[g][1] + (CREEP[1] - GRIPS[g][1]) * e * 0.35;
        hx.beginPath();
        for (var k = 0; k < 28; k++) {
          var a = (k / 28) * Math.PI * 2;
          var r = R * (1 + 0.17 * Math.sin(4 * a + g * 1.7 + time * 2.2) + 0.08 * Math.sin(7 * a - time * 3.1 + g));
          hx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        }
        hx.closePath();
        var grad = hx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, 0, cx, cy, R * 1.15);
        grad.addColorStop(0, "rgb(80,81,84)");
        grad.addColorStop(0.28, "rgb(16,16,18)");
        grad.addColorStop(1, "rgb(2,2,3)");
        hx.fillStyle = grad;
        hx.fill();
      });
      hx.restore();
      hx.strokeStyle = "#0b0b0b";
      hx.lineWidth = 1.9;
      hx.stroke(cuffP);
      hx.stroke(gloveP);
      hx.lineWidth = 1.1;
      hx.stroke(cuffL);
      hx.stroke(gloveL);
      hx.restore();
    }

    btn.insertBefore(glc, label);
    btn.appendChild(hc);
    btn.classList.add("is-live");
    glc.addEventListener("webglcontextlost", function () {
      // back to the CSS pill, and to the real pointer
      w = 0;
      btn.classList.remove("is-live");
      document.documentElement.classList.remove("venom-gloved");
    });
    var ro = new ResizeObserver(fit);
    ro.observe(document.documentElement);
    ro.observe(btn);
    fit();
    // the outline's two maps must agree, or strands root in the wrong place
    console.assert([[-60, 20], [90, -50], [150, 200], [400, 60]].every(function (q) {
      var n = nearest(pill.x + q[0], pill.y + q[1]), p = at(n.s);
      return Math.abs(Math.hypot(pill.x + q[0] - p.x, pill.y + q[1] - p.y) - n.dist) < 0.01;
    }), "venom: nearest() and at() disagree");
    setTimeout(function () {
      if (ptr.inside && !ptr.touch) return;
      hintAt = performance.now();
      wake();
    }, 1200);
  }

  // The shader takes a moment to build, so it waits until the page is up.
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
