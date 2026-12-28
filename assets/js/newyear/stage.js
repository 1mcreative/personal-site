// Directs the New Year scene (scene.js): one room, one Earth, one word at a time.
// Waiting: the time, and midnight travelling round the Earth to the visitor.
// Last minute: the lights go down and the camera moves in. Last ten seconds:
// the numbers as words. Midnight: HAPPY NEW YEAR and fireworks.
import { createScene, distances, EDGE } from "./scene.js";
import { CITIES, midnightIn, cultureFor } from "./culture.js";
import { split } from "./time.js";

const TEN = ["Ten", "Nine", "Eight", "Seven", "Six", "Five", "Four", "Three", "Two", "One"];
const LATIN = /^[\u0000-\u00ff\u0152\u0153\u2019]*$/; // what the display font covers
const INDIC = ["Devanagari", "Tamil", "Telugu", "Kannada", "Malayalam", "Bangla", "Gurmukhi", "Odia"].map((k) => `"Anek ${k}"`).join(); // one family drawn for the other Indian scripts
const FONT = 'px ' + INDIC + ', Inter, "Noto Sans", "Kohinoor Devanagari", "Hiragino Sans", "PingFang SC", "Geeza Pro", sans-serif';
const INK = "#16130F", PAPER = "#FFF8EA";
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
const out = (p) => 1 - (1 - clamp(p)) ** 4;
const spring = (p) => 1 - Math.exp(-7 * p) * Math.cos(9 * p); // lands a little past, then settles
const hash = (n, k = 0) => { const x = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const light = (hex) => rgb(hex).map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const vivid = (hex) => { const c = rgb(hex), m = Math.max(...c); return c.map((v) => (v / m) ** 1.5); };

// opts: host, place {lat, lon, country, state}, now(), year, target
export function createStage(o) {
  const c = cultureFor(o.place.country, o.place.state), host = o.host;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Colours: a room, an Earth that is ink where it is still the old year, and letters that stand out from both */
  // Gold glitter would vanish on a yellow wall.
  const room = c.colors.find((k) => contrast(k, "#E0A83A") > 2) || c.colors[0], inky = contrast(room, INK) > 7; // a bright room gets dark small print until the lights go down
  const rest = c.colors.filter((k) => k !== room), worst = (k) => Math.min(contrast(k, room), contrast(k, INK));
  const face = [...rest, PAPER].sort((a, b) => worst(b) - worst(a))[0];
  const fresh = rest.filter((k) => k !== face && contrast(k, INK) > 2.4 && light(k) < 0.7).sort((a, b) => contrast(room, b) - contrast(room, a))[0] || rest[0];
  const faces = c.colors.filter((k) => contrast(k, INK) > 3.4), pinCol = c.colors.filter((k) => k !== fresh && light(k) < 0.6 && contrast(k, INK) > 2.4)[0] || room;

  // The countdown and greeting are in one language at a time, and the visitor picks.
  const two = c.tag !== "en" && c.words.length === 10;
  let mine = two; try { if (localStorage.getItem("ny-lang") === "en") mine = false; } catch (e) {}
  // Two more colours to go with whichever one is on show. The letters run into a neighbour on the
  // colour wheel: opposite colours turn grey on the way.
  const bright = c.colors.filter((k) => light(k) > 0.09 && light(k) < 0.8);
  const mates = (color) => { const away = (k) => rgb(k).reduce((sum, v, i) => sum + Math.abs(v - color[i]), 0), far = bright.filter((k) => away(k) > 0.35).sort((a, b) => away(b) - away(a))[0]; return { two: turn(loud(color), -62), three: loud(rgb(far || "#FF3D7F")), lamp: loud(color) }; };
  const loud = (k) => { const hi = Math.max(...k), lo = Math.min(...k); return hi - lo < 0.12 ? [1, 0.24, 0.5] : k.map((v) => 0.04 + 0.96 * ((v - lo) / (hi - lo)) ** 0.9); }; // full strength; paper white becomes pink
  function turn(k, by) { const d = document.createElement("canvas").getContext("2d"), [r, g, b] = k, hi = Math.max(r, g, b), lo = Math.min(r, g, b), n = hi - lo || 1; const at = hi === r ? ((g - b) / n) % 6 : hi === g ? (b - r) / n + 2 : (r - g) / n + 4; d.fillStyle = `hsl(${at * 60 + by} 100% 55%)`; return rgb(d.fillStyle); }
  const names = () => { try { const n = new Intl.DisplayNames([c.tag], { type: "language" }).of(c.tag.split("-")[0]); return n[0].toLocaleUpperCase(c.tag) + n.slice(1); } catch (e) { return c.tag; } };
  host.innerHTML = '<canvas class="ny-art" aria-hidden="true"></canvas><p class="ny-say" role="status"></p><div class="ny-foot"><div class="ny-print"><p class="ny-line"></p><p class="ny-sign">bhaveshnakum.com</p></div><div class="ny-tools">' +
    (two ? `<div class="ny-lang" role="group" aria-label="Countdown language"><button type="button" lang="${c.tag}">${names()}</button><button type="button">English</button></div>` : "") + "</div></div>";
  const $ = (q) => host.querySelector(q), canvas = $(".ny-art"), scene = createScene(canvas);
  host.classList.toggle("is-plain", !scene); // no WebGL2: the words as plain text
  const set = (n, text) => { if (n.textContent !== text) n.textContent = text; };
  let W = 1, H = 1, tall = true, ratio = 1, full = 1, was = 0, capped = false, running = true;

  /* Words become distance fields once and are kept while they are needed */
  const pad2d = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const own = (text) => LATIN.test(text) || /[\u0a80-\u0aff]/.test(text); // Shrikhand is drawn for Gujarati too
  const face_ = (text, px) => (own(text) ? `400 ${px}px Shrikhand, Inter, sans-serif` : "800 " + px + FONT);
  // Every row is as wide as the box, so a short word comes out bigger. A digit always gets the same room, so a running clock stands still.
  function stack(x, rows, w, h) {
    x.font = face_("", 100); const wide0 = Math.max(...[..."0123456789"].map((k) => x.measureText(k).width));
    const cells = (r) => (/\d/.test(r) ? [...r].map((k) => (/\d/.test(k) ? wide0 : k === " " ? 22 : x.measureText(k).width)) : [x.measureText(r).width]);
    const m = x.measureText("H8"), tallest = m.actualBoundingBoxAscent + 2, set = rows.map((r) => { const c0 = cells(r), sum = c0.reduce((a, b) => a + b, 0); return { r, c0, k: w / sum, sum, tail: /[gjpqy]/.test(r) ? x.measureText("p").actualBoundingBoxDescent : 0 }; });
    const gap = h * 0.05, all = set.reduce((s, r) => s + r.k * (tallest + r.tail), 0), fit = Math.min(1, (h - gap * (rows.length - 1)) / all); let y = (h - all * fit - gap * (rows.length - 1)) / 2;
    set.forEach(({ r, c0, k, sum, tail }) => {
      const s = k * fit; y += s * tallest; x.font = face_("", 100 * s); x.textAlign = "center"; x.textBaseline = "alphabetic"; let at = (w - sum * s) / 2;
      (c0.length > 1 ? [...r] : [r]).forEach((t, i) => { x.fillText(t, at + (c0[i] * s) / 2, y - s); at += c0[i] * s; }); y += gap + s * tail;
    });
  }
  // Other languages: in the number of lines that comes out largest.
  function lines(x, text, w, h) {
    const words = text.split(" "); let top = null; x.font = face_(text, 100);
    for (let limit = 1; limit <= text.length; limit++) {
      const ls = [];
      words.forEach((k) => { const l = ls.length - 1; if (l >= 0 && (ls[l] + " " + k).length <= limit) ls[l] += " " + k; else ls.push(k); });
      const m = ls.map((l) => x.measureText(l)), wide = Math.max(...m.map((k) => k.width)), up = Math.max(...m.map((k) => k.actualBoundingBoxAscent)), down = Math.max(...m.map((k) => k.actualBoundingBoxDescent)), step = (up + down) * 1.12;
      const px = 100 * Math.min(w / wide, h / (step * ls.length));
      if (!top || px > top.px * 0.98) top = { px, ls, up: up / 100, step: step / 100 };
    }
    return top;
  }
  const kept = new Map();
  // t: { rows: [text] } for the page's own words, or { text } in the visitor's language; w and h in CSS pixels
  function field(t, w, h) {
    const key = JSON.stringify(t) + Math.round(w) + "x" + Math.round(h);
    if (kept.has(key)) { const f = kept.get(key); kept.delete(key); kept.set(key, f); return f; }
    const k = Math.min(1, 560 / Math.max(w, h)), tw = Math.round(w * k), th = Math.round(h * k), x = pad2d;
    x.canvas.width = tw + EDGE * 2; x.canvas.height = th + EDGE * 2; x.save(); x.translate(EDGE, EDGE); let heavy = 0;
    if (t.rows) {
      stack(x, t.rows, tw, th);
    } else {
      const text = t.text, f = lines(x, text, tw, th), lh = f.px * f.step; heavy = f.px * 0.012; // device fonts are rarely this bold
      x.font = face_(text, f.px); x.fillStyle = "#000"; x.textAlign = "center"; x.textBaseline = "alphabetic"; x.direction = c.rtl ? "rtl" : "ltr";
      f.ls.forEach((l, i) => x.fillText(l, tw / 2, (th - lh * f.ls.length) / 2 + lh * i + (f.up + f.step * 0.05) * f.px));
    }
    x.restore();
    const f = scene.upload(distances(x.canvas, t.text && !own(t.text) ? heavy : 0)); kept.set(key, f);
    if (kept.size > 24) { const [old, g] = kept.entries().next().value; scene.drop(g); kept.delete(old); }
    return f;
  }

  /* What is on show, and where: { t, w, h, x, y } */
  const two2 = (n) => String(n).padStart(2, "0");
  function clockSign(s) {
    if (s.total <= 60) return { t: { rows: [String(s.total)] }, w: (s.total > 9 ? 1 : 0.55) * (tall ? W * 0.72 : H * 0.62), h: H * (tall ? 0.25 : 0.4), x: W / 2, y: H * (tall ? 0.215 : 0.62) };
    const time = [s.hours, s.minutes, s.seconds].map(two2).join(":");
    return { t: { rows: s.days ? [s.days + (s.days > 1 ? " days" : " day"), time] : [time] }, w: tall ? W * 0.86 : Math.min(W * 0.62, H * 1.15), h: H * (tall ? (s.days ? 0.23 : 0.16) : s.days ? 0.36 : 0.25), x: W / 2, y: H * (tall ? 0.175 : 0.66) };
  }
  const wordSign = (n) => ({ t: mine ? { text: c.words[10 - n] } : { rows: [TEN[10 - n]] }, w: tall ? W * 0.88 : Math.min(W * 0.7, H * 1.2), h: H * (tall ? 0.34 : 0.46), x: W / 2, y: H * (tall ? 0.29 : 0.58) });
  const wishes = () => {
    const hello = { t: { rows: tall ? ["Happy", "New", "Year"] : ["Happy", "New Year"] }, w: tall ? W * 0.84 : Math.min(W * 0.7, H * 1.25), h: H * (tall ? 0.46 : 0.58), x: W / 2, y: H * (tall ? 0.37 : 0.42) };
    const year = { ...hello, t: { rows: [String(o.year)] }, h: H * (tall ? 0.34 : 0.48) };
    return mine ? [hello, { ...hello, t: { text: c.greeting } }, hello, year] : [hello, year];
  };
  const show = (sign, more) => { const f = field(sign.t, sign.w, sign.h), k = f.w / (f.w - EDGE * 2); return { field: f, x: sign.x, y: sign.y, w: sign.w * k, h: (sign.w * k * f.h) / f.w, thick: clamp(Math.min(sign.w, sign.h) * 0.075, 9, 30), z: 0, rx: 0, ry: 0, glow: 0.16, ...more, ...mates(more.color) }; };
  // Work for the next second is done half way through this one, never on the beat.
  let ready = "";
  function prepare(left) {
    const s = split(left - 1000), id = Math.floor((left + 500) / 1000) + "" + mine; if (id === ready) return; ready = id;
    const g = left <= 0 ? null : s.total > 10 ? clockSign(s) : s.total > 0 ? wordSign(s.total) : wishes()[0]; if (g) field(g.t, g.w, g.h);
    if (left < 9000) wishes().forEach((k, i) => { if (Math.floor(left / 1000) === 8 - i) field(k.t, k.w, k.h); });
  }

  /* Fireworks burst on the beat (two a second), worked out from the clock alone */
  const size = () => Math.min(W * 1.25, H) * 0.56, gold = [1, 0.62, 0.2];
  const spark = (n, age, at, big = 1, power = 1, kind = null) => { const k = kind == null ? (hash(n, 1) < 0.6 ? 0 : hash(n, 2) < 0.4 ? 1 : 2) : kind; return { at, age, kind: k, seed: hash(n, 3), size: size() * big, power, a: k === 2 ? gold : vivid(c.colors[Math.floor(hash(n, 4) * 5)]), b: k === 2 ? [1, 0.4, 0.1] : vivid(c.colors[Math.floor(hash(n, 5) * 5)]) }; };
  function sky(at) {
    if (still) return [];
    const list = [], last = Math.floor(at * 2);
    for (let b = Math.max(0, last - 5); b <= last; b++) {
      const volley = b % 32 < 12; if (!volley && b % 2) continue; // a volley first, then every other beat, and a volley every sixteen seconds
      const age = at - b / 2, near = hash(b, 6) > 0.82;
      list.push(spark(b, age, [W * lerp(-0.05, 1.05, hash(b, 7)), H * lerp(0.02, tall ? 0.62 : 0.5, hash(b, 8)), near ? H * 0.12 : -H * lerp(0.15, 0.9, hash(b, 9))], near ? 0.4 : lerp(0.9, 1.5, hash(b, 10))));
      if (volley) list.push(spark(b + 0.31, age - 0.12, [W * lerp(0, 1, hash(b, 11)), H * lerp(0.05, tall ? 0.7 : 0.45, hash(b, 12)), -H * lerp(0.4, 1.1, hash(b, 13))], 1.2, 0.5));
      if (b % 32 === 0) [0.2, 0.8].forEach((x, i) => list.push(spark(b + 0.5 + i, age, [W * x, H * 0.24, -H * 0.3], 1.4, 1, 2)));
    }
    return list;
  }
  let taps = [];

  /* The small print */
  const cities = CITIES.map(([name, zone]) => ({ name, at: midnightIn(zone, o.year) })), first = cities[0].at;
  function line(left, now) {
    if (left <= 0) {
      const next = cities.find((k) => k.at > now), turn = Math.floor(-left / 8000) % 3;
      return turn === 1 && c.custom ? c.custom : turn === 2 && next ? `Next to reach ${o.year}: ${next.name}.` : `It is ${o.year}.${still || !scene ? "" : " Tap for more fireworks."}`;
    }
    if (left <= 6e4 && left > 5e4) return "One minute left. Start recording now.";
    if (left > 864e5) return "Counting to midnight in your time zone.";
    const there = cities.filter((k) => now >= k.at).map((k) => k.name).reverse();
    if (left > 6e4 && there.length && Math.floor(now / 8000) % 2) return `Already ${o.year} in ${there.slice(0, 2).join(", ")}${there.length > 2 ? ` and ${there.length - 2} more` : ""}.`;
    // Midnight moves with the Earth's turn: 1,670 km/h at the equator, slower further north or south.
    const kmh = 1669.8 * Math.cos((o.place.lat * Math.PI) / 180), f = (n) => new Intl.NumberFormat("en").format(Math.round(n)), km = (left / 36e5) * kmh;
    return left <= 6e4 ? `Midnight is ${km >= 1 ? km.toFixed(1) + " km" : f(km * 1000) + " m"} from you.` : `Midnight is ${f(km)} km away, moving at ${f(kmh)} km/h.`;
  }

  /* The Earth: far, then close on the visitor, then a horizon */
  function world(left, t, now) {
    // One hour is 15 degrees. In the last hour the line would be too close to
    // see move, so it is drawn further off; the distance in words stays exact.
    const hours = left / 36e5, ang = hours > 1 ? hours * 15 : hours > 0 ? 15 * Math.cbrt(hours) : hours * 15, pin = o.place, r = Math.PI / 180;
    const z = left > 0 ? ease(clamp(1 - left / 6e4)) : 1, end = left > 0 ? 0 : still ? 1 : ease(clamp(-left / 2600));
    const far = ang > 150, sway = still ? 0 : Math.sin(t * 0.3) * 7 * (1 - z * 0.8);
    const lon = pin.lon + (far ? (still ? 0 : t * 6) : clamp(ang * 0.42, 0, 46) + sway) + (still ? 0 : Math.max(0, -left / 1000 - 1) * 5), lat = clamp(pin.lat * 0.7, -40, 40) * (1 - end) + (still ? 0 : Math.sin(t * 0.23) * 3);
    const r0 = tall ? Math.min(W * 0.47, H * 0.29) : H * 0.41, r1 = r0 * (tall ? 1.75 : 1.65), r2 = tall ? W * 1.05 : W * 0.6, R = lerp(lerp(r0, r1, z), r2, end);
    // As it comes closer, the visitor's place moves to where the camera looks.
    const dx = Math.cos(pin.lat * r) * Math.sin((pin.lon - lon) * r), dy = Math.sin((pin.lat - lat) * r), look = H * (tall ? 0.68 : 0.27);
    const x1 = W / 2 - dx * r1, y1 = look + dy * r1, x = lerp(W / 2, x1, z), y = lerp(H * (tall ? 0.575 : 0.45), y1, z);
    return { x: lerp(x, W / 2, end), y: lerp(y, H * (tall ? 0.72 : 0.76) + r2, end), r: R, lon, lat, front: pin.lon + ang, done: now < first ? 0 : Math.min(360, ((now - first) / 36e5) * 15 + 1), beat: still ? 0.3 : t % 1, time: still ? 0 : t, pin, room: rgb(room), fresh: rgb(fresh), pinCol: rgb(pinCol) };
  }

  /* One frame */
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  function frame(left, t, now) {
    const s = split(left), e = world(left, t, now), sway = still ? 0 : 1;
    let night = left > 0 ? ease(clamp((6e4 - left) / 4.2e4)) : 1, letters, fires = [];
    const idle = { rx: sway * Math.sin(t * 0.7) * 0.09 - lean.y * 0.22, ry: sway * Math.sin(t * 0.53) * 0.2 + lean.x * 0.32 };
    if (left > 10000) {
      const p = (1000 - (left % 1000)) / 1000, kick = still ? 0 : Math.exp(-p * 6) * Math.cos(p * 14);
      letters = show(clockSign(s), { rx: idle.rx - kick * (s.total <= 60 ? 0.3 : 0.12), ry: idle.ry, z: kick * H * (s.total <= 60 ? 0.05 : 0.015), color: rgb(face) });
    } else if (left > 0) {
      const n = s.total, p = 1 - (left / 1000 - (n - 1)), side = n % 2 ? 1 : -1, k = 10 - n;
      // Each word swings in from deep in the room, hangs there, and leaves past the camera.
      const come = still ? 1 : spring(p * 1.5), go = still ? 0 : clamp((p - 0.88) / 0.12) ** 2;
      letters = show(wordSign(n), { z: (come - 1) * H * 1.5 + p * H * 0.05 + go * H * 1.15, rx: (1 - come) * -1.15 + lean.y * -0.2, ry: side * (0.34 - 0.5 * p) * sway + lean.x * 0.3, fade: Math.min(1, still ? 1 : p * 14) * (1 - go * go), color: rgb(faces[k % faces.length]) });
      if (!still) fires.push(spark(n * 7, p, [W / 2, letters.y, -H * 0.25], 1.25, 0.8, 1));
    } else {
      const at = -left / 1000, list = wishes(), turn = Math.floor(at / 8), p = at % 8, beat = still ? 0 : Math.exp(-((at * 2) % 1) * 4);
      const come = still ? 1 : turn ? out(p / 0.5) : spring(p * 1.3), go = still ? 0 : clamp((p - 7.72) / 0.28) ** 2;
      letters = show(list[turn % list.length], { z: (come - 1) * H * (turn ? 0.4 : 1.6) + beat * H * 0.035, rx: idle.rx * 1.2 + (turn ? 0 : (come - 1) * 1), ry: idle.ry * 1.3 - (turn ? (1 - come) * 1.5 : 0) + go * 1.5, color: rgb(faces[turn % faces.length]) });
      fires = sky(at);
    }
    taps = taps.filter((f) => t - f.t < 2.8); taps.forEach((f) => fires.push({ ...f, age: t - f.t }));
    host.classList.toggle("is-inky", inky && night < 0.25);
    scene.draw(e, fires, letters, night, inky ? 0.93 * ease(clamp(night * 5 - 0.75)) : lerp(0.35, 0.93, night));
  }

  function layout() {
    W = host.clientWidth; H = host.clientHeight; tall = H > W * 1.05; host.classList.toggle("is-tall", tall);
    ratio = full = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))); was = 0;
    if (scene) { kept.forEach((f) => scene.drop(f)); kept.clear(); ready = ""; scene.resize(W, H, ratio); }
  }

  const born = performance.now() / 1000;
  let fps = 60, before = performance.now(), slow = 0, spoken = "";
  function tick(ms) {
    if (!running) return;
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (ms - before) / 1000), t = ms / 1000; before = ms;
    if (dt) fps += (1 / dt - fps) * 0.05;
    const now = o.now(), left = o.target - now, s = split(left);
    lean.x += (lean.tx - lean.x) * Math.min(1, dt * 4); lean.y += (lean.ty - lean.y) * Math.min(1, dt * 4);
    if (scene) {
      frame(left, t, now); if (left > 0 && left % 1000 < 500) prepare(left);
      // A slower phone gets fewer pixels, not fewer frames.
      slow = fps < 42 && t - born > 4 ? slow + dt : 0; if (slow > 2 && ratio > 0.8 && !capped) {
        // If the last cut did not help, the device is holding the speed down itself: give the pixels back.
        if (was && fps < was + 4) { capped = true; ratio = full; } else { was = fps; ratio *= 0.78; }
        slow = 0; scene.resize(W, H, ratio);
      }
    }
    set($(".ny-line"), line(left, now));
    // Screen readers: every second is too much, so only the end is read out.
    const say = left <= 0 ? `Happy New Year ${o.year}! ${mine ? c.greeting : ""}` : left <= 10000 ? (mine ? c.words : TEN)[10 - s.total] : scene ? "" : `${s.days ? s.days + "d " : ""}${[s.hours, s.minutes, s.seconds].map(two2).join(":")}`;
    if (say !== spoken) { spoken = say; set($(".ny-say"), say); }
  }

  host.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || still) return; lean.tx = (e.clientX / W) * 2 - 1; lean.ty = (e.clientY / H) * 2 - 1; });
  host.addEventListener("pointerdown", (e) => { if (still || e.target.closest("button, a") || o.target > o.now()) return; const b = host.getBoundingClientRect(), n = performance.now() / 1000; taps.push({ ...spark(n, 0, [e.clientX - b.left, e.clientY - b.top, 1], 0.7), t: n }); taps = taps.slice(-6); });
  const picks = [...host.querySelectorAll(".ny-lang button")], pick = () => picks.forEach((b, i) => b.setAttribute("aria-pressed", mine === !i));
  picks.forEach((b, i) => b.addEventListener("click", () => { mine = !i; try { localStorage.setItem("ny-lang", mine ? "local" : "en"); } catch (e) {} pick(); }));
  pick();
  const watch = new ResizeObserver(() => host.clientWidth && (host.clientWidth !== W || host.clientHeight !== H) && layout());
  Promise.all(["", c.greeting, c.words.join("")].map((k) => document.fonts.load(face_(k, 40), k || "Happy 2027"))).then(() => running && layout(), () => {});
  layout(); watch.observe(host); requestAnimationFrame(tick);
  return {
    culture: c, tools: $(".ny-tools"),
    stop() { running = false; watch.disconnect(); if (scene) scene.lose(); host.innerHTML = ""; },
    state: () => ({ left: Math.round(o.target - o.now()), fps: Math.round(fps), ratio: +ratio.toFixed(2), line: $(".ny-line").textContent, say: spoken }), // for checks
  };
}
