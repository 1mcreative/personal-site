// Globe — a rotating dot-sphere WebGL background, replacing Beyond Horizon
// per explicit request. Hand-rolled plain WebGL, not the React/Three.js
// component the user supplied: this site has been zero-dependency the whole
// way through (glitter.js, text-fall.js, dissolve.js, beyond-horizon.js are
// all hand-rolled canvas/shader code, no framework, no build step — the
// console easter egg literally brags about this), and loading Three.js was
// the tradeoff the user chose against when asked directly. The dots DO trace
// real continent shapes, though — a first pass skipped that too (a uniform
// dot sphere, no map at all) and was correctly called out for missing the
// actual point of the reference. Fixed by baking real land-mask data in at
// build time instead of fetching it live: same Natural Earth land dataset
// the reference uses, rasterized once into a packed bitmask (see
// LAND_MASK_HEX below) with a plain Python ray-casting script, not shipped
// as a runtime dependency for site visitors. Drag-to-rotate added per
// explicit follow-up request — see the pointer handlers further down.
(function () {
  var COLOR = [0x1d / 0xff, 0x4e / 0xff, 0xd8 / 0xff]; // site's blue accent, #1d4ed8
  var SPEED = 0.22; // radians/sec — auto-rotate resumes once drag momentum settles. Was 0.15 (a full turn every ~42s, read as barely moving); ~28.5s/turn still reads as calm/ambient, not frantic.
  var TILT = (23 * Math.PI) / 180; // initial tilt; draggable afterward

  var host = document.querySelector(".hero-globe");
  var canvas = document.querySelector(".hero-globe-canvas");
  if (!host || !canvas) return;

  // antialias was true. This canvas redraws every frame for as long as the
  // page stays open (auto-rotate never stops), and a Lighthouse run flagged
  // 11.6s of Total Blocking Time attributed entirely to this file's draw
  // calls. MSAA is one of the more expensive things to keep paying for on
  // every single frame of a background element, especially under
  // software-rendered WebGL (common in headless/CI Chrome, which lacks real
  // GPU acceleration) — dropping it is a clear, visible-downside-free cut to
  // that recurring per-frame cost. Left unaddressed here, since it trades
  // off visible smoothness/density rather than being a free win: the
  // auto-rotate frame rate and the point count both also contribute to the
  // same per-frame cost.
  var gl =
    canvas.getContext("webgl", { antialias: false, alpha: true }) ||
    canvas.getContext("experimental-webgl");
  if (!gl) return;

  var VERT = [
    "attribute vec3 aPos;",
    // aQuadOffset/uFillScale exist only for the "fill the frame" draw
    // added below (see draw()'s third call) — (0,0) and 0.0 respectively
    // for every other draw, at which point `center + aQuadOffset*uFillScale`
    // reduces to exactly `center`, i.e. unchanged from before this existed.
    "attribute vec2 aQuadOffset;",
    "uniform float uAngleY;",
    "uniform float uTiltX;",
    "uniform float uPointScale;",
    "uniform float uCamDist;",
    "uniform float uFillScale;",
    "varying float vDepth;",
    // Carries aQuadOffset through unchanged so the fragment shader can mask
    // the quad into a circle (see FRAG's uQuadMode branch) — (0,0) for every
    // non-quad draw, same as aQuadOffset itself, so nothing else reads this.
    "varying vec2 vQuadOffset;",
    "void main() {",
    "  float ct = cos(uTiltX), st = sin(uTiltX);",
    "  vec3 p = vec3(aPos.x, aPos.y * ct - aPos.z * st, aPos.y * st + aPos.z * ct);",
    "  float cy = cos(uAngleY), sy = sin(uAngleY);",
    "  vec3 r = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);",
    "  float focal = 2.4;",
    "  float z = r.z + uCamDist;",
    "  float persp = focal / z;",
    "  vec2 center = vec2(r.x * persp, r.y * persp);",
    "  gl_Position = vec4(center + aQuadOffset * uFillScale, 0.0, 1.0);",
    "  vQuadOffset = aQuadOffset;",
    "  vDepth = clamp((r.z + 1.0) / 2.0, 0.0, 1.0);",
    "  gl_PointSize = max(1.0, uPointScale * persp);",
    "}",
  ].join("\n");

  var FRAG = [
    "precision mediump float;",
    "varying float vDepth;",
    "varying vec2 vQuadOffset;",
    "uniform vec3 uColor;",
    // The soft-edge falloff (0.5 down to this) is a *fraction* of the
    // point's own radius, not a fixed pixel width — fine at the small
    // sizes every dot on the sphere normally renders at, but the same
    // fraction of a hugely zoomed-in marker is a huge number of actual
    // screen pixels, which is what reads as "blurry" rather than a
    // crisp expanding circle. A uniform lets draw() tighten this per
    // draw call instead of it being baked in as a constant.
    "uniform float uEdgeInner;",
    // Set to 1.0 only for the "fill the frame" quad draw (see draw()'s
    // third call). gl_PointCoord is only meaningful for gl.POINTS
    // primitives — reading it while rendering the quad's gl.TRIANGLES is
    // undefined per spec, and empirically (confirmed via direct
    // gl.readPixels right after the draw call, not a screenshot) read
    // back as a value whose distance from center exceeded 0.5 every time,
    // discarding 100% of the quad's fragments. vQuadOffset (plain clip-
    // space geometry, not a point-sprite coordinate) sidesteps that gap
    // instead of trying to make gl_PointCoord behave for a primitive it
    // was never meant for.
    "uniform float uQuadMode;",
    "void main() {",
    "  if (uQuadMode > 0.5) {",
    // vQuadOffset is the unit square's own corner offsets (±1,±1),
    // untouched by uFillScale — so its inscribed unit circle grows in
    // lockstep with the quad itself, reported "becomes a rectangle" fixed
    // by discarding outside it: the visible shape is a true circle at
    // every point during the zoom, not just once it's already so large
    // its corners are off-screen. Reaches the same screen-space extent
    // the old square did along each axis (see the VERT comment on
    // uFillScale's ±4 ceiling), so full coverage still lands before the
    // zoom sequence ends — a hard edge, not a smoothstep, since a
    // falloff fraction that reads fine on a small quad becomes a huge,
    // scale-dependent blur once this is blown up to cover the viewport
    // (the exact trap uEdgeInner/markerEdgeInner above already exists to
    // avoid for the point-sprite marker).
    "    if (length(vQuadOffset) > 1.0) discard;",
    "    gl_FragColor = vec4(uColor, 1.0);",
    "    return;",
    "  }",
    "  vec2 c = gl_PointCoord - vec2(0.5);",
    "  float d = length(c);",
    "  if (d > 0.5) discard;",
    "  float edge = smoothstep(0.5, uEdgeInner, d);",
    // Widened from 0.4-1.0 to 0.22-1.0 (2026-09-12, "still looks ok, want
    // it to look great"): the old range kept the far side fairly close in
    // brightness to the near side, so the sphere read as a flat,
    // evenly-lit disc rather than a lit-and-shadowed 3D object. A lower
    // floor pushes the far hemisphere further into the background,
    // giving the near dots (still full alpha) more relative pop and the
    // whole thing a genuine sense of roundness.
    "  float alpha = 0.22 + vDepth * 0.78;",
    "  gl_FragColor = vec4(uColor, edge * alpha);",
    "}",
  ].join("\n");

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("globe shader:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  var vs = compile(gl.VERTEX_SHADER, VERT);
  var fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error("globe link:", gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  // Real land shape, baked at build time — not a runtime fetch. The
  // reference rasterizes a live GeoJSON land dataset into a lat/lng lookup;
  // same idea, but resolved once (via curl + a small ray-casting script)
  // into a packed bitmask embedded right here, so there's no third-party
  // network dependency for site visitors. Upgraded from the 110m dataset at
  // 3° resolution to the 50m dataset (the reference's own source) at 1.5° —
  // the coarser version blurred India's coastline into an undifferentiated
  // blob merging with the rest of Asia; more dots on the *same* blocky
  // shape wasn't going to fix that, only finer underlying data could.
  // Verified by rendering the India region back out as ASCII art before
  // trusting it — the peninsula's actual triangular taper is visible in the
  // raw mask, not just hoped-for from extra dots. Grid: 1.5° steps,
  // -90..90 lat (121 rows) x -180..178.5 lng (240 cols), row-major, each
  // row hex-packed 4 bits at a time.
  var MASK_LAT_STEP = 1.5, MASK_LNG_STEP = 1.5, MASK_COLS = 240;
  var LAND_MASK_HEX =
    "000000000000000000000000000000000000000000000000000000000000,ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff,ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff,ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff,001ffffffffffffffffffffffffffffffffffffffffffffffffffffffffc,00003ffffffffffffffe1ffffffffffffffffffffffffffffffffffffe00,00000fffffffffffffe00002fffffffffffffffffffffffffffffffff000,000c0ffffffffffffc4001f00fffffffffffffffffffffffffffffffe000,0001ffffffffffffe60000e07ffffffffffffffffffffffffffffffffc00,000001ffffffffffffc0000007fffffffffffffffffffffffffffffff800,00000003fffc03fffffc0000000ffffffffffffffffffffffffffffff800,00000000080003ff32ff00000003fffffffffffffffffffffffffffffd00,0000000000000f00006e000000007ffffffffffff9ffffffffffffffffc0,0000000000000000007e000000000a26708ffffffefffffffffffffff000,000000000000000000cc00000000000000021ffffe0fffffffffffff0000,000000000000000000380000000000000000017f8000ffffffffff800000,00000000000000000006000000000000000000180000000c100000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000f00001000000000000000000000000000000000000,000000000000000001c00000000000000000000000000000000000000000,000000000000000001c00000000000000000000000000000000000000000,000000000000000003e00000000000000000000002000000000000000000,000000000000000003f80000000000000000000000000000000000000000,000000000000000003f00000000000000000000000000000000000000040,000000000000000000f000000000000000000000000000000000000000e0,000000000000000000f80000000000000000000000000000000000000030,000000000000000000f80000000000000000000000000000000000600018,000000000000000001fe0000000000000000000000000000000000000004,000000000000000000fe0000000000000000000000000000000000000006,000000000000000001ffc000000000000000000000000000000003f00004,000000000000000000ffc000000000000000000000000000000007f80008,000000000000000000fff800000000000400000000000000030007f80000,0000000000000000007ff800000000000fe000000000000003e03ffc0000,0000000000000000007ffc000000000007f000000000000003fffffc0000,0000000000000000007ffe00000000000ff800000000000007fffffe0000,0000000000000000007fff00000000001ffc00000000000007fffffe0000,0000000000000000007fff00000000001ffc0000000000000ffffffe0000,0000000000000000007fff00000000003ffc0000000000000ffffffe0000,0000000000000000007fffc0000000003fff0300000000000ffffff80000,0000000000000000003ffff8000000003fff0700000000000ffffff80000,0000000000000000003ffff8000000003fff03840000000003fffff00200,0000000000000000003ffffc000000007fff038000000000007fffe00000,0000000000000000007ffffc00000000ffff838000000000003fffc00001,000000000000000000fffffc00000000ffffe3c000000000001ff5800000,000000000000000003fffffc000000007ffff0c000000000000fe1800000,040000000000000003fffffc000000007ffff040000000000001e1000000,000000000000000007fffffe000000003ffff00000000000000051000000,000000000000000007ffffff000000003fffe00000000000000000080800,00000000000000000fffffff800000007fffe00000000000020803300000,00000000000000001fffffff800000007fffe00000000000f00007e00000,00000000000000003fffffff800000007fffc00000000000000007e80000,00000000000000003ffffffe00000000ffffe0000000000600a01f820000,00000000000000001ffffffc00000001ffffe0000000000fbcc25e040000,00000000000000001ffffbc000000001fffff0000000002c3cc4c0000000,00000000000000101ffffd0000000001fffff8000000001c7e8000000000,00000000000000000ffffe0000000001fffffc00000000345e0000000000,000000000000000007fffe0000000001ffffff00000000681e0000000000,000000000000000007fffc000000100bffffff00000000c80f0000000000,000000000000000007ffc00000003f8fffffff8000000018020000000000,00000000000000000fff80000000ffffffffffc000020000001800000000,00000000000000005bff00000000ffffffffffc000080022000800000000,000000000000000183f200000001fffffffffde0001c0023002000000000,0000000000000001808000000003fffffffff800001c0227800000000000,0000000000000007800000000007ffffffffff00003c022f800000000000,000000000000001f800000000007ffffffffe7c0003c003f804000000000,00000000000001fc000000000003ffffffffe7f0007e01bf004000000000,0000000000000ffc040800000003ffffffffcffc007f01fe004000000000,0000000000003f0c00c000000003ffffffff8ffe007f81fe400000000000,0000000000003f0e0d0000000007ffffffff9fff017fc3ff000000000000,0000000000003e00b00000000003ffffffff9fff01fffffff00000000000,0000000000007e00000000000003ffffffff3ffe07fffffffe4000000000,000000000000ff00200000000001ffffffff7fe0ffffffffff0000000000,00000000000dfe00200000000000fffffffeffcfffffffffff8000000000,00000000000bff006000000000007ffffffdff9fffffffffffc000000000,000000000017fff94000000000003fffffffff3fffffffffffc000000000,000000000017ffffc000000000003fffe3c1ffffffffffffff8100000000,00000000003fffffe000000000001fff0000ffffffffffffff8100000000,0000000000fffffff800000000000ffe0000ffffffffffffff00d0000000,0000000001fffffff80000000000007f0000ffffffffffffff861c000000,0000000001fffffffc00000000001f00611fff8fffffffffff4606000000,0000000003fffffff800000000003f40113fff8ffffffffffe4c02000000,0000000003fffffffe00000000001f823f0fffcfffffffffffbe02000000,0000000003ffffffff80000000001fe2e7e00f9ffffffffffffe00000000,0000000003ffffffffc00000000019f9cff01f1fffffffffffffe1800000,0000000003fffffffff60000000000ffbff17f1ffffffffffffff1000000,0000000003fffffffff80000000001fffffb3f8ffffffffffffff8000000,0000000007fffffffff47800000007fffffffffffffffffffffffd000000,000000000bfffffffff220000000017ffffffffffffffffffffffd800000,000000000fffffffffffa000000003bffffffffffffffffffffffd000000,000000003fffffffcfffe000000033cfffffffffffffffffffffff004000,00000000ffffffffcfffc00000003103fffffffffffffffffffff400e000,000800017ffffffe07ff000000000603c1ffffffffffffffffffe000f000,00010003fffffff807ff00000000160061fffffffffffffffffff8007800,0002c005ffffffc00fe400000000040cf1fffffffffffffffffffe001800,005ffc2fffffff80078400100000000ff807ffffffffffffffffffff0f00,003fffffffffffc0078000f00000000ff1ffffffffffffffffffffff9bf0,001ffffffffffff0006001f800000007f9ffffffffffffffffffffffffff,0c27fffffffffffdcef803fc003e0000fe7f7ffffffffffffffffffffffe,fe7ffffffffffffe81f607ff000e00007fff0fffffffffffffffffffffff,f01fffffffffff7dc4fc07ffc00000003ffff0ffffbfffffffffffffffff,001ffffbffc7bfb4c7e003fffe0000000fff80407b8fffffffffffffffbf,0003e0000003f0e7ffe00ffff80000000038000007bfffffffffffffe000,00000000077f6307fe000fffff8000000000001803b5fffffffc03f00000,0000000003f0667258001fffff600000000000060013ffff3f1c03000000,00000000000380dfe0003fffffe000000000000380001ffff0000f180000,00000000008114fb703fffffffc00000000000000c00002ff00000000000,0000000000020480fcffffffffc000003900000000000000000000000000,000000000000007fff07fffffff00000b3c00000000001e0000000000000,0000000000000060fff7ffffffbe00000000000510000180000000000000,00000000000000003ffc005fffc000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000,000000000000000000000000000000000000000000000000000000000000";
  var landRows = LAND_MASK_HEX.split(",").map(function (hexRow) {
    var bits = "";
    for (var i = 0; i < hexRow.length; i++) {
      bits += parseInt(hexRow[i], 16).toString(2).padStart(4, "0");
    }
    return bits;
  });
  function isOnLand(lat, lng) {
    var latIdx = Math.round((lat + 90) / MASK_LAT_STEP);
    var lngNorm = ((lng + 180) % 360 + 360) % 360;
    var lngIdx = Math.round(lngNorm / MASK_LNG_STEP);
    latIdx = Math.max(0, Math.min(landRows.length - 1, latIdx));
    lngIdx = Math.max(0, Math.min(MASK_COLS - 1, lngIdx));
    return landRows[latIdx][lngIdx] === "1";
  }

  // Dot grid: latitude bands with a longitude step scaled by 1/cos(lat) so
  // points don't crowd together near the poles, kept only where isOnLand —
  // a finer base grid than a uniform sphere would need, since ~2/3 of
  // candidates fall on ocean and get dropped.
  var positions = [];
  var LAT_STEP = 1.5; // matches the land mask's own resolution — denser, so
                       // smaller landmasses (India's peninsula, for one) hold
                       // enough dots to actually read as a shape
  for (var lat = -88; lat <= 88; lat += LAT_STEP) {
    var latRad = (lat * Math.PI) / 180;
    var cosLat = Math.cos(latRad);
    var lngStep = LAT_STEP / Math.max(0.35, cosLat);
    for (var lng = -180; lng < 180; lng += lngStep) {
      if (!isOnLand(lat, lng)) continue;
      var lngRad = (lng * Math.PI) / 180;
      positions.push(
        cosLat * Math.sin(lngRad),
        Math.sin(latRad),
        cosLat * Math.cos(lngRad)
      );
    }
  }
  var pointCount = positions.length / 3;

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);

  // One marker dot, Bangalore — where this site's owner actually is —
  // in an accent color (amber, reused from glitter.js's own palette rather
  // than inventing a new one) so it stands out from the plain land dots.
  // Same buffer/attribute setup as the main cloud, just one point and its
  // own draw call with a different color/size.
  function toXYZ(lat, lng) {
    var latRad = (lat * Math.PI) / 180;
    var lngRad = (lng * Math.PI) / 180;
    var cosLat = Math.cos(latRad);
    return [cosLat * Math.sin(lngRad), Math.sin(latRad), cosLat * Math.cos(lngRad)];
  }
  var MARKER_COLOR = [0xf5 / 0xff, 0x9e / 0xff, 0x0b / 0xff]; // #f59e0b
  var markerPos = toXYZ(12.9716, 77.5946); // Bengaluru
  var markerBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(markerPos), gl.STATIC_DRAW);

  // The "fill the frame" quad for the resume-exit zoom (see draw()'s third
  // call and globeFocusMarker below) — a plain two-triangle square, unit
  // size before uFillScale multiplies it. Reaches ±4 in clip space at full
  // scale: comfortably past the ±1 visible range from any on-screen marker
  // position, including a tilted one, so the canvas's own drawing buffer
  // ends up fully covered regardless of where exactly the marker sits.
  var quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]),
    gl.STATIC_DRAW
  );
  // aPos needs the marker's *same* position at all 6 quad corners. The
  // first attempt disabled aPos's array and set it as a plain
  // vertexAttrib3f constant instead (skip a buffer for 3 repeated
  // floats) — aPos turned out to be attribute location 0 (confirmed via
  // gl.getAttribLocation), and disabling the array for location 0
  // specifically is a known WebGL/OpenGL ES compatibility gap on some
  // implementations. That wasn't actually the bug this time (a separate
  // gl_PointCoord issue, see the FRAG shader's uQuadMode comment, was
  // fully masking the result either way) but a real buffer sidesteps a
  // known risk regardless of which one turns out to matter on a given
  // visitor's browser/GPU, at a cost of 6 repeated floats instead of 3 —
  // negligible, kept as the safer default rather than reverted.
  var markerQuadPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, markerQuadPosBuf);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([].concat(markerPos, markerPos, markerPos, markerPos, markerPos, markerPos)),
    gl.STATIC_DRAW
  );

  var uAngleY = gl.getUniformLocation(prog, "uAngleY");
  var uTiltX = gl.getUniformLocation(prog, "uTiltX");
  var uPointScale = gl.getUniformLocation(prog, "uPointScale");
  var uColor = gl.getUniformLocation(prog, "uColor");
  var uCamDist = gl.getUniformLocation(prog, "uCamDist");
  var uEdgeInner = gl.getUniformLocation(prog, "uEdgeInner");
  var aQuadOffset = gl.getAttribLocation(prog, "aQuadOffset");
  var uFillScale = gl.getUniformLocation(prog, "uFillScale");
  var uQuadMode = gl.getUniformLocation(prog, "uQuadMode");
  // Constant (0,0)/0/0 by default — see the VERT/FRAG shader comments on
  // why this makes every existing draw call behave exactly as it did
  // before this attribute/uniform trio existed, unless a draw explicitly
  // opts in.
  gl.vertexAttrib2f(aQuadOffset, 0, 0);
  gl.uniform1f(uFillScale, 0);
  gl.uniform1f(uQuadMode, 0);
  var fillScale = 0;

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.uniform1f(uTiltX, TILT);

  // Zoom-to-marker exit transition (window.globeFocusMarker below): camDist
  // and the marker's own point-size multiplier are both mutable so the
  // "zoom" phase can shrink the camera distance toward the sphere while
  // blowing the marker dot up until it fills the frame — see the "focus"
  // block inside loop() further down.
  var CAM_DIST_BASE = 3.0;
  var camDist = CAM_DIST_BASE;
  var markerScaleMult = 1;
  // Soft (matches every other dot on the sphere) until the "zoom" phase
  // ramps it toward a near-hard edge, so the marker stays a normal
  // glowing dot at rest and only tightens up as it grows large enough
  // for the soft falloff to otherwise read as blur.
  var markerEdgeInner = 0.35;
  gl.uniform1f(uCamDist, camDist);

  // Entrance grow-in (window.globeRevealDots below): "globe is in position
  // but dots are very small at first, then it comes to regular size."
  // Defaults to 1 (normal) so a caller that never triggers this — reduced
  // motion, or this script running with no intro splash at all — just
  // shows the globe at its regular size immediately, same as before this
  // existed. intro-sequence.js calls the trigger at the exact moment the
  // splash reveals the globe, so the shrink-then-grow is timed to when a
  // visitor can actually see it, not to whenever this script happened to
  // finish loading underneath the (still opaque) splash.
  var revealScaleMult = 1;
  var revealing = false;
  var revealStart = 0;
  var REVEAL_START_SCALE = 0.05;
  var REVEAL_MS = 900;

  window.globeRevealDots = function () {
    revealing = true;
    revealScaleMult = REVEAL_START_SCALE;
    revealStart = 0;
  };

  // Bumped by globeFocusMarker() below: the canvas's own drawing buffer
  // is sized for its normal on-screen footprint, but --globe-zoom then
  // stretches that already-small raster up by a CSS transform (up to
  // 9x) to cover the viewport — a browser has to bilinear-interpolate
  // that kind of upscale, softening edges no matter how sharp the
  // shader itself draws them. Rendering at higher native resolution
  // *before* the CSS scale happens gives it real pixel detail to
  // stretch instead of guessing between existing pixels.
  var resScale = 1;
  var w = 0, h = 0;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2) * resScale;
    var cssW = Math.max(1, host.clientWidth);
    var cssH = Math.max(1, host.clientHeight);
    var nw = Math.round(cssW * dpr);
    var nh = Math.round(cssH * dpr);
    if (nw === w && nh === h) return false;
    w = nw;
    h = nh;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    return true;
  }

  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uCamDist, camDist);

    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.uniform3f(uColor, COLOR[0], COLOR[1], COLOR[2]);
    gl.uniform1f(uPointScale, Math.max(2, w / 105) * revealScaleMult);
    gl.uniform1f(uEdgeInner, 0.35);
    gl.drawArrays(gl.POINTS, 0, pointCount);

    gl.bindBuffer(gl.ARRAY_BUFFER, markerBuf);
    gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.uniform3f(uColor, MARKER_COLOR[0], MARKER_COLOR[1], MARKER_COLOR[2]);
    gl.uniform1f(uPointScale, Math.max(6, w / 26) * markerScaleMult * revealScaleMult);
    gl.uniform1f(uEdgeInner, markerEdgeInner);
    gl.drawArrays(gl.POINTS, 0, 1);

    // "Fill the frame" — only ever nonzero during/after globeFocusMarker's
    // zoom phase (see loop() below). Draws the same marker color as a
    // growing gl.TRIANGLES quad instead of a gl.POINTS sprite, since
    // gl_PointSize is hardware-capped (as low as 511px on one real
    // renderer tested — see the uFillScale comment on the VERT shader)
    // and the point-based marker above silently stops growing once it
    // hits that ceiling, however large uPointScale asks for. The quad has
    // no such cap, so it's what actually guarantees full coverage.
    if (fillScale > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, markerQuadPosBuf);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      gl.enableVertexAttribArray(aQuadOffset);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.vertexAttribPointer(aQuadOffset, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(uFillScale, fillScale);
      gl.uniform1f(uQuadMode, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      // Reset both back to their constant-zero/off state so the next
      // frame's main-cloud/marker-point draws above (which never touch
      // this attribute or set this uniform themselves) aren't reading
      // stale quad state.
      gl.disableVertexAttribArray(aQuadOffset);
      gl.vertexAttrib2f(aQuadOffset, 0, 0);
      gl.uniform1f(uQuadMode, 0);
    }
  }

  var angleY = 0;
  var tiltX = TILT;
  gl.uniform1f(uAngleY, angleY);
  resize();
  draw(); // paint before the first rAF frame so the canvas is never blank

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var onResize = function () {
    if (resize()) draw();
  };
  var ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(host);
  window.addEventListener("resize", onResize);

  // Drag-to-rotate, matching the reference's own mechanics: horizontal drag
  // spins it, vertical drag tilts it (clamped so it can't flip past the
  // poles), release keeps a decaying velocity going before auto-rotate
  // resumes — same shape as the reference's drag/velocity/lerp system, just
  // without a separate smoothing lerp on top (nothing here needs it at this
  // scale). Pointer Events cover touch too, not just mouse, at no extra
  // cost.
  var DRAG_SENS = 0.008;
  var VEL_DECAY = 0.92;
  var VEL_THRESHOLD = 0.0002;
  var isDragging = false;
  var lastX = 0, lastY = 0;
  var velY = 0, velX = 0;

  function onPointerDown(e) {
    // Touch specifically (not mouse/pen) is excluded: on mobile a touch
    // starting on the globe used to get claimed as a drag, silently
    // swallowing the swipe-to-navigate gesture underneath it (reported as
    // "while scrolling down sometimes user interacts with globe"). Mobile
    // now just auto-rotates — see the SPEED*dt branch below, untouched by
    // this — while desktop keeps real drag-to-rotate via mouse/trackpad.
    if (e.pointerType === "touch") return;
    isDragging = true;
    velY = 0;
    velX = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    if (canvas.setPointerCapture) {
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
  }
  function onPointerMove(e) {
    if (!isDragging) return;
    var dx = e.clientX - lastX;
    var dy = e.clientY - lastY;
    angleY += dx * DRAG_SENS;
    tiltX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, tiltX + dy * DRAG_SENS));
    velY = dx * DRAG_SENS * 0.3;
    velX = dy * DRAG_SENS * 0.3;
    lastX = e.clientX;
    lastY = e.clientY;
  }
  function onPointerUp() {
    isDragging = false;
  }
  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  // Zoom-to-marker exit transition: "zoom to happen to yellow dot, if it's
  // on the back side the globe should spin and bring it to the front, then
  // fill the screen with that color before the next page." Two phases —
  // "spin" rotates uAngleY (tiltX left alone) until the marker sits at
  // screen-center facing the camera, "zoom" then shrinks camDist while
  // blowing markerScaleMult up until the marker's own point sprite is
  // bigger than the viewport, reading as the screen filling with amber.
  // Runs entirely inside the existing loop() below rather than a second
  // rAF chain, so it shares draw() and never fights the auto-rotate/drag
  // state (both are simply skipped for as long as focusPhase is set).
  var focusPhase = null; // null | "spin" | "zoom"
  var focusStart = 0;
  var focusFromAngle = 0;
  var focusTargetAngle = 0;
  var focusCallback = null;
  var SPIN_MS = 700;
  var ZOOM_MS = 700;

  // Undo the vertex shader's tilt+spin for the marker's fixed sphere
  // position to find the uAngleY that puts it at screen-center (x=0,
  // z maximized): tilt only mixes y/z, so p.x stays markerPos[0], and the
  // remaining (p.x, p.z) is a 2D vector that uAngleY then rotates — solving
  // r.x=0 for that rotation gives targetAngle = -atan2(p.x, p.z).
  function angleToFrontMarker() {
    var ct = Math.cos(tiltX), st = Math.sin(tiltX);
    var px = markerPos[0];
    var pz = markerPos[1] * st + markerPos[2] * ct;
    var theta = Math.atan2(px, pz);
    var base = -theta;
    var twoPi = Math.PI * 2;
    // Nearest equivalent angle to the current one, so the spin takes the
    // short way round instead of potentially unwinding almost a full turn.
    return base + Math.round((angleY - base) / twoPi) * twoPi;
  }

  window.globeFocusMarker = function (callback) {
    isDragging = false;
    velY = 0;
    velX = 0;
    focusFromAngle = angleY;
    focusTargetAngle = angleToFrontMarker();
    focusCallback = callback || null;
    focusPhase = "spin";
    focusStart = 0;
    fillScale = 0;
    // Re-render the canvas at higher native resolution before the zoom
    // starts growing it — see resScale's own comment above resize().
    // Done once, up front, rather than ramped alongside the zoom itself,
    // so there's no visible resolution "pop" partway through.
    resScale = 4;
    resize();
  };

  var raf = 0, lastT = 0;
  function loop(t) {
    if (document.body.classList.contains("ny-open")) { lastT = t; raf = requestAnimationFrame(loop); return; } // covered by the New Year countdown
    var dt = lastT ? (t - lastT) / 1000 : 0;
    lastT = t;
    if (focusPhase) {
      if (!focusStart) focusStart = t;
      if (focusPhase === "spin") {
        var st = Math.min(1, (t - focusStart) / SPIN_MS);
        var se = 1 - Math.pow(1 - st, 3);
        angleY = focusFromAngle + (focusTargetAngle - focusFromAngle) * se;
        if (st >= 1) {
          focusPhase = "zoom";
          focusStart = t;
        }
      } else if (focusPhase === "zoom") {
        var zt = Math.min(1, (t - focusStart) / ZOOM_MS);
        var ze = zt * zt;
        camDist = CAM_DIST_BASE * (1 - ze) + 0.05 * ze;
        markerScaleMult = 1 + ze * 60;
        // Tighten the marker's soft edge in step with how large it's
        // getting, so the falloff that's invisible on a small dot never
        // gets the chance to become a big visible blur at full size.
        markerEdgeInner = 0.35 + ze * 0.14;
        // Grows in lockstep with markerScaleMult above — same color, same
        // center, indistinguishable from the point-based dot while both
        // are small — but keeps going past whatever point the point
        // sprite hits its hardware ceiling (see draw()'s comment on
        // uFillScale), since this is what actually guarantees the canvas
        // ends up fully covered by the end of the zoom.
        fillScale = ze * ze * 4.0;
        if (zt >= 1) {
          // "held": camDist is now razor-thin, so even the tiny angleY
          // nudge from resuming auto-rotate would sweep the marker's
          // front-facing sliver away within a frame or two and the huge
          // amber fill would vanish just as fast as it appeared (caught
          // by instrumenting angleY/camDist/markerScaleMult directly —
          // a screenshot a moment later showed plain small dots again,
          // even though camDist/markerScaleMult were still at their
          // zoomed values, because angleY had quietly moved on). Freeze
          // everything here instead — navigation is only a beat away by
          // this point anyway (hero.js), so there's nothing to resume for.
          focusPhase = "held";
        }
      }
      gl.uniform1f(uAngleY, angleY);
      gl.uniform1f(uTiltX, tiltX);
      draw();
      if (focusPhase === "held" && focusCallback) {
        // Reported as "works in Safari/mobile but Chrome doesn't wait for
        // the transition" — root cause was calling the callback (which
        // sets location.href) in the same tick as the draw() call above,
        // before the browser had actually composited that final frame.
        // Chrome apparently pre-empts the pending paint for the incoming
        // navigation more eagerly than Safari does, so the fully-zoomed
        // frame this whole sequence built up to was sometimes never shown
        // at all. A double rAF guarantees at least one full paint of the
        // held frame has happened before anything navigates.
        //
        // What used to happen here — fading just this canvas to transparent
        // — was a real bug, not the fix it looked like: it only removes the
        // canvas, so everything else in .hero (headline, subhead, glitter,
        // the life pull-tab, the copyright mark) was still sitting there
        // fully visible underneath, right in the middle of the screen —
        // reported as "the landing page again for half a second" before
        // the actual navigation. hero.js now owns the white handoff with a
        // proper full-viewport overlay (.resume-wipe) that covers all of
        // that, not just the canvas — this function's only job is to
        // guarantee the held frame painted before handing back.
        var cb = focusCallback;
        focusCallback = null;
        requestAnimationFrame(function () {
          requestAnimationFrame(cb);
        });
      }
      raf = requestAnimationFrame(loop);
      return;
    }
    if (!isDragging) {
      var hasVelocity = Math.abs(velY) > VEL_THRESHOLD || Math.abs(velX) > VEL_THRESHOLD;
      if (hasVelocity) {
        angleY += velY;
        tiltX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, tiltX + velX));
        velY *= VEL_DECAY;
        velX *= VEL_DECAY;
      } else {
        velY = 0;
        velX = 0;
        angleY += SPEED * dt;
      }
    }
    if (revealing) {
      if (!revealStart) revealStart = t;
      var rt = Math.min(1, (t - revealStart) / REVEAL_MS);
      var re = 1 - Math.pow(1 - rt, 3);
      revealScaleMult = REVEAL_START_SCALE + (1 - REVEAL_START_SCALE) * re;
      if (rt >= 1) {
        revealing = false;
        revealScaleMult = 1;
      }
    }
    gl.uniform1f(uAngleY, angleY);
    gl.uniform1f(uTiltX, tiltX);
    draw();
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
})();
