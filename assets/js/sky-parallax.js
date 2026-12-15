// The space behind /life/: stars at different distances (near ones move fast,
// far ones barely), and a spiral galaxy far off that comes into view near the
// end of the page and slowly turns there, the middle faster than the edge as
// in a real one. It draws on scroll and resize; while the galaxy is on screen
// it also loops (about 30 fps, every frame while scrolling). Out of view, in a
// hidden tab or under reduced motion nothing loops. The arm shapes follow
// vgpu's "spiral-galaxy" example (MIT, (c) Vercel Inc.).
(function () {
  "use strict";

  var main = document.getElementById("main");
  if (!main) return;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = document.createElement("canvas");
  canvas.className = "life-sky";
  canvas.setAttribute("aria-hidden", "true");
  main.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var PAD = 4; // px a star travels past an edge before wrapping round
  var TURN = Math.PI * 2;

  var seed = 7; // seeded, so every visit gets the same sky
  function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function between(range) { return range[0] + rand() * (range[1] - range[0]); }

  // Stars are points of light: sharp dots, never blurred. Most are small and
  // faint, a few are bright and bigger, and the near ones move fastest.
  // speed: px a star moves for each px the page scrolls. share is cumulative.
  var TIERS = [
    { share: 0.7, speed: [0.02, 0.08], radius: [0.4, 0.8], alpha: [0.35, 0.55] },
    { share: 0.95, speed: [0.18, 0.32], radius: [0.7, 1.2], alpha: [0.65, 0.85] },
    { share: 1, speed: [0.55, 0.8], radius: [1.3, 2.2], alpha: [1, 1] }
  ];
  var TINTS = ["#ffffff", "#bcd6ff", "#ffd9a0"];
  var groups = {}; // one path per tint and opacity, so a frame is only a few fills
  for (var i = 0; i < 900; i++) {
    var pick = rand(), tint = rand(), t = 0;
    while (pick > TIERS[t].share) t++;
    var color = TINTS[tint < 0.7 ? 0 : tint < 0.9 ? 1 : 2];
    var alpha = TIERS[t].alpha[rand() < 0.5 ? 0 : 1];
    var group = groups[color + alpha] || (groups[color + alpha] = { color: color, alpha: alpha, stars: [] });
    var size = TIERS[t].radius;
    group.stars.push({ n: i, x: rand(), y: rand(), speed: between(TIERS[t].speed), r: size[0] + rand() * rand() * (size[1] - size[0]) });
  }

  // The galaxy. Each arm: outer radius, inner radius, start angle and length in
  // turns, star count (before the extra stars a big screen gets).
  var ARMS = [[2.4, 0.3, 0.55, 1.1, 1300], [4.5, 0.45, 0, 1.3, 2200], [4.5, 0.45, 0.5, 1.3, 2200], [4.9, 1.7, 0.24, 0.7, 900], [4.9, 1.7, 0.74, 0.7, 900]];
  var PALETTE = ["#6ec1ff", "#bfe3ff", "#f59e0b", "#fcc66b", "#f5f6fb"];
  var TILT = 0.65, ANGLE = -0.35; // seen at an angle
  var COS = Math.cos(ANGLE), SIN = Math.sin(ANGLE);
  // How it turns, in radians per second: the whole galaxy at SPIN (a turn in about
  // four minutes), plus a push for the middle that starts at SHEAR and slows down as
  // 1 / (1 + t / EASE), so the arms wind up gently and never wrap tight, however
  // long the tab stays open.
  var SPIN = 0.026, SHEAR = 0.03, EASE = 40;

  // Each star is a distance and an angle round the middle, so it can be turned
  // on its own, and is filed under one of a few looks so a frame is a few dozen fills.
  function buildGalaxy(side, more) {
    var dot = Math.min(Math.max(side / 800, 0.7), 1.2), looks = {};
    function add(r, a, color, radius, opacity, bright) {
      if (r < 0) { r = -r; a += Math.PI; }
      var d = 2 * radius * dot, size = d < 1.15 ? 0 : d < 1.75 ? 1 : 2, faint = opacity < 0.8;
      var key = bright ? color : color + size + faint;
      var look = looks[key] || (looks[key] = { color: color, round: bright, alpha: bright ? 1 : faint ? 0.65 : 0.85,
        d: [0.9, 1.4, 2.1][size], r: [], a: [], shear: [], rad: [] });
      look.r.push(r);
      look.a.push(a);
      look.shear.push(1 / (1 + (r / 1.4) * (r / 1.4))); // the middle leads, the edge hardly does
      if (bright) look.rad.push(radius * dot);
    }
    seed = 11;
    ARMS.forEach(function (arm) {
      for (var i = 0, n = Math.round(arm[4] * more); i < n; i++) {
        var u = rand();
        u += 0.22 * Math.sin(TURN * u) / TURN; // bunched toward the middle of the arm
        var spread = 0.38 * (0.3 + 0.7 * Math.sin(Math.PI * u));
        var r = arm[0] * Math.pow(arm[1] / arm[0], u) + (rand() + rand() - 1) * spread;
        var a = TURN * (arm[2] + arm[3] * u) + (rand() - 0.5) * 0.16;
        var c = rand(), bright = rand() < 0.05;
        add(r, a, PALETTE[c < 0.36 ? 0 : c < 0.52 ? 1 : c < 0.64 ? 2 : c < 0.74 ? 3 : 4],
          bright ? 1.2 + rand() * 0.9 : 0.45 + rand() * rand() * 0.7, bright ? 1 : 0.6 + rand() * 0.4, bright);
      }
    });
    for (var k = 0, m = Math.round(1400 * more); k < m; k++) { // the warm, crowded core
      var d = Math.abs(rand() + rand() + rand() - 1.5), q = rand() * TURN;
      add(d, q, rand() < 0.6 ? "#ffe3b5" : "#ffffff", 0.35 + rand() * 0.55, 0.5 + rand() * 0.45, false);
    }
    return Object.keys(looks).map(function (key) {
      var look = looks[key];
      ["r", "a", "shear", "rad"].forEach(function (name) { look[name] = new Float32Array(look[name]); });
      return look;
    });
  }

  var w = 0, h = 0, dpr = 1, count = 0, side = 0, galaxy = [], queued = 0;
  var looping = false, last = 0, lastScroll = 0, age = 0; // age: seconds the galaxy has been turning

  // Unresolved starlight: the faint glow of billions too far to tell apart.
  function glow(cx, cy, radius, rgb, opacity) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ANGLE);
    ctx.scale(1, TILT);
    var fill = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    fill.addColorStop(0, "rgba(" + rgb + "," + opacity + ")");
    fill.addColorStop(1, "rgba(" + rgb + ",0)");
    ctx.fillStyle = fill;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  // shortcut: every star is drawn on the CPU each frame (1.5 ms on a laptop, 4.6 ms on a
  // phone CPU slowed 4x); move to WebGL points if it ever needs many more stars.
  function drawGalaxy(cx, cy, span) {
    var unit = span / 10.4, shrink = span / side; // dots shrink with the galaxy while it is far off
    glow(cx, cy, 1.3 * unit, "255,228,190", 0.6);
    glow(cx, cy, 4.6 * unit, "140,170,255", 0.12);
    var base = SPIN * age, lead = SHEAR * EASE * Math.log(1 + age / EASE);
    for (var g = 0; g < galaxy.length; g++) {
      var look = galaxy[g], n = look.r.length, d = look.d * shrink, half = d / 2;
      ctx.globalAlpha = look.alpha;
      ctx.fillStyle = look.color;
      if (look.round) ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var r = look.r[i], phi = look.a[i] + base + look.shear[i] * lead;
        var px = r * Math.cos(phi), py = r * Math.sin(phi) * TILT;
        var x = cx + (px * COS - py * SIN) * unit, y = cy + (px * SIN + py * COS) * unit;
        if (x < -6 || x > w + 6 || y < -6 || y > h + 6) continue; // off the screen
        if (look.round) {
          var rad = look.rad[i] * shrink;
          ctx.moveTo(x + rad, y);
          ctx.arc(x, y, rad, 0, TURN);
        } else ctx.fillRect(x - half, y - half, d, d);
      }
      if (look.round) ctx.fill();
    }
  }

  // Draws the whole sky once, and says whether the galaxy is on screen.
  function draw() {
    var page = document.body.scrollHeight > document.body.clientHeight ? document.body : document.documentElement;
    var top = page.scrollTop;
    ctx.clearRect(0, 0, w, h);

    // Very far away: it creeps into view, and grows a little as you arrive.
    var left = page.scrollHeight - page.clientHeight - top;
    var span = side * (1 - 0.3 * Math.min(left / (2 * h), 1));
    var gy = h * 0.6 + left * (still ? 1 : 0.3);
    var shown = gy - span / 2 < h;
    ctx.globalAlpha = 1;
    if (shown) drawGalaxy(w * (w > 900 ? 0.68 : 0.5), gy, span);

    var wrap = h + 2 * PAD, scrolled = still ? 0 : top;
    Object.keys(groups).forEach(function (key) {
      var group = groups[key];
      ctx.globalAlpha = group.alpha;
      ctx.fillStyle = group.color;
      ctx.beginPath();
      group.stars.forEach(function (s) {
        if (s.n >= count) return;
        var x = s.x * w;
        // Whole device pixels, so a slow star stays sharp instead of smearing.
        var y = Math.round((((s.y * wrap - scrolled * s.speed) % wrap + wrap) % wrap - PAD) * dpr) / dpr;
        ctx.moveTo(x + s.r, y);
        ctx.arc(x, y, s.r, 0, TURN);
      });
      ctx.fill();
    });
    return shown;
  }

  function frame(now) {
    queued = 0;
    // 30 fps is plenty for something this slow, but a scroll is followed frame by frame.
    if (looping && now - lastScroll > 150 && now - last < 30) return queue();
    if (looping) age += Math.min(now - last, 50) / 1000; // capped, so a tab that slept does not jump
    last = now;
    looping = draw() && !still;
    if (looping) queue();
  }
  function queue() {
    if (!queued) queued = requestAnimationFrame(frame);
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    count = Math.round(Math.min(Math.max(w * h / 1500, 300), 900));
    var want = Math.round(Math.min(Math.max(w, h) * 1.1, w * 1.7, 1300));
    if (want !== side) {
      side = want;
      galaxy = buildGalaxy(side, Math.min(Math.max(w * h / 300000, 1), 1.7)); // phones get fewer stars
      console.assert(galaxy.length && galaxy.every(function (l) { return l.r.length === l.a.length && l.a.length === l.shear.length; }), "sky: galaxy arrays out of step");
    }
    lastScroll = performance.now();
    if (queued) cancelAnimationFrame(queued); // one chain of frames only
    frame(lastScroll); // resizing cleared the canvas
  }

  document.addEventListener("scroll", function () { lastScroll = performance.now(); queue(); }, { capture: true, passive: true });
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(queue).observe(main); // the page grows as photos and feeds load
  resize();
})();
