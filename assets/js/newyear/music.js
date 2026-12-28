// One song, made live in the browser: no audio files and nothing licensed, so a
// visitor's recording can go on social media without a copyright claim.
//
// 120 beats a minute, pinned to the clock: every second of the countdown is
// exactly two beats, and the first beat of the chorus is midnight itself.
// Warm chords while waiting, drums and bass join in the last minute, one hit per
// word in the last ten seconds, then the whole band. Each place changes the
// scale, the instrument that plays the tune and the hand drums.
const STEP = 0.125, BAR = 16; // seconds per sixteenth, sixteenths per bar (two seconds)

// Notes in semitones from the root. Tunes are steps of the five-note scale, "." rests.
const MODES = {
  major: { scale: [0, 2, 4, 7, 9], chords: [[0, 7, 14, 16], [-5, 2, 11, 14], [-3, 4, 12, 16], [5, 9, 12, 16]], bass: [0, -5, -3, 5],
    a: ["7..7.7.8..7.6.5.", "6..6.6.8..6.4.3.", "5..5.5.7..6.5.4.", "4..5.6.5........"], b: ["a..9.8.7..8.....", "8..8.9.8..6.....", "7..7.8.7..5.....", "6..7.6.5..4....."] },
  hijaz: { scale: [0, 1, 4, 5, 7], chords: [[0, 7, 12, 16], [1, 8, 13, 17], [-2, 5, 10, 13], [0, 7, 12, 16]], bass: [0, 1, -2, 0],
    a: ["7..7.7.8..7.6.5.", "8..8.8.9..8.7.6.", "8..8.8.6..8.6.4.", "7..6.5.5........"], b: ["a..9.8.7..9.....", "8..9.8.6..8.....", "6..8.6.4..6.....", "7..6.5.5........"] },
};
// low and high: the hand drums, loud "x", soft "o".
const STYLES = {
  india: { mode: "major", root: 50, voice: "santoor", drum: "dhol", low: "x..x..x...x..x..", high: "..x..x..xx..x.xx" },
  south: { mode: "major", root: 52, voice: "santoor", drum: "dhol", low: "x.x...x.x.x...x.", high: "...xx..x...xx.xx" },
  japan: { mode: "major", root: 50, voice: "koto", drum: "taiko", low: "x.....x.x.......", high: "............x.xx" },
  china: { mode: "major", root: 55, voice: "koto", drum: "taiko", low: "x...x.x.x.......", high: "..........x.x.xx" },
  korea: { mode: "major", root: 52, voice: "koto", drum: "taiko", low: "x.....x..x......", high: "...x.x......x.x." },
  latin: { mode: "major", root: 53, voice: "marimba", drum: "conga", low: "x.....x...x...x.", high: "..xx.o..xx..xo.." },
  spain: { mode: "hijaz", root: 52, voice: "guitar", drum: "conga", low: "x..x..x...x.x...", high: ".xx.xx.xx.x.x.xx" },
  brazil: { mode: "major", root: 55, voice: "marimba", drum: "conga", low: "x..xx..xx..xx..x", high: "x.x..x.x.xx.x.x." },
  arabia: { mode: "hijaz", root: 50, voice: "guitar", drum: "conga", low: "x.......x.......", high: "..x...x.....x.oo" },
  africa: { mode: "major", root: 53, voice: "kalimba", drum: "conga", low: "x..x..x.x..x..x.", high: ".xx.xx.x.xx.xx.x" },
  gamelan: { mode: "major", root: 49, voice: "kalimba", drum: "taiko", low: "x.......x.......", high: "....x.....x.x..." },
  west: { mode: "major", root: 53, voice: "piano", drum: null },
};
const DRUMS = { dhol: [165, 74, 0.26, 420], taiko: [115, 52, 0.5, 240], conga: [230, 165, 0.2, 340] };
const hz = (n) => 440 * 2 ** ((n - 69) / 12), rnd = (a = 1, b = 0) => b + Math.random() * (a - b);

// left() is the time to midnight in milliseconds, negative once it has passed.
export function createMusic(name, left, ctx = new (window.AudioContext || window.webkitAudioContext)()) {
  const st = STYLES[name] || STYLES.west, mode = MODES[st.mode], root = st.root;

  /* Desk: instruments -> band (dips on each kick) -> soft limiter */
  const node = (make, props) => { const n = ctx["create" + make](); Object.entries(props || {}).forEach(([k, v]) => { if (n[k] instanceof AudioParam) n[k].value = v; else n[k] = v; }); return n; };
  const chain = (...n) => { n.reduce((a, b) => (a.connect(b), b)); return n[0]; };
  const master = node("Gain", { gain: 0.8 }), squash = node("DynamicsCompressor", { threshold: -16, ratio: 3, attack: 0.012, release: 0.18, knee: 12 });
  const soft = node("WaveShaper", { curve: Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.3) * 0.86), oversample: "2x" });
  const air = node("BiquadFilter", { type: "highshelf", frequency: 2800, gain: 0 }); // opens up at midnight
  const dip = node("Gain", { gain: 0.8 }); const out = node("Gain"), squeeze = node("Gain", { gain: 1 }); chain(master, air, squash, dip, squeeze, soft, out, ctx.destination);
  const room = node("Convolver"), ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
  [0, 1].forEach((k) => { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < d.length; i++) { const p = i / d.length; l += (0.75 - 0.6 * p) * (rnd(1, -1) - l); d[i] = l * (1 - p) ** 3; } });
  room.buffer = ir; chain(room, node("BiquadFilter", { type: "highpass", frequency: 250 }), node("Gain", { gain: 0.5 }), master);
  const band = node("Gain"), dry = node("Gain", { gain: 0.9 }); band.connect(master); chain(band, node("Gain", { gain: 0.34 }), room); dry.connect(master);
  // An echo three sixteenths behind, for the tune only.
  const echo = node("Delay", { delayTime: STEP * 3 }), again = node("Gain", { gain: 0.34 }), tune = node("Gain"); tune.connect(band);
  chain(tune, node("Gain", { gain: 0.26 }), echo, node("BiquadFilter", { type: "lowpass", frequency: 2600 }), again, echo); again.connect(band);
  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(1, -1); }

  function env(t, peak, attack, decay, to) {
    const g = node("Gain"); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay); g.connect(to); return g;
  }
  function osc(type, f, t, dur, to, cents = 0) { const s = node("Oscillator", { type, detune: cents }); s.frequency.setValueAtTime(f, t); s.connect(to); s.start(t); s.stop(t + dur); return s; }
  function noise(t, dur, type, f, q, to) { const s = node("BufferSource", { buffer: hiss, loop: true }), b = node("BiquadFilter", { type, Q: q }); b.frequency.setValueAtTime(f, t); s.connect(b); b.connect(to); s.start(t, rnd(1.5)); s.stop(t + dur); return b; }

  /* Instruments */
  // Electric piano: one sine bending another, brighter the harder it is hit.
  function keys(f, t, v, dur, to = band) {
    const g = env(t, v, 0.006, dur, to), body = osc("sine", f, t, dur + 0.1, g), bend = node("Gain");
    bend.gain.setValueAtTime(f * (0.6 + v * 5), t); bend.gain.exponentialRampToValueAtTime(f * 0.05, t + dur * 0.6);
    osc("sine", f, t, dur + 0.1, bend); bend.connect(body.frequency); osc("sine", f * 2, t, 0.5, env(t, v * 0.16, 0.003, 0.4, to));
  }
  // Plucked string, worked out once per note: [how long it rings, how bright]
  const STRINGS = { santoor: [0.9975, 0.55], koto: [0.9955, 0.42], guitar: [0.994, 0.3] }, kept = {};
  function string(f, t, v, kind, to) {
    const [ring, bright] = STRINGS[kind], id = kind + f.toFixed(1), sr = ctx.sampleRate;
    if (!kept[id]) {
      const n = Math.round(sr / f), l = new Float32Array(n), buf = ctx.createBuffer(1, sr * 2, sr), d = buf.getChannelData(0); let low = 0, sum = 0;
      for (let i = 0; i < n; i++) { low += bright * (rnd(1, -1) - low); l[i] = low; sum += low; }
      for (let i = 0; i < n; i++) l[i] -= sum / n;
      let top = 0; for (let i = 0, p = 0; i < d.length; i++) { const q = (p + 1) % n; d[i] = l[p]; top = Math.max(top, Math.abs(d[i])); l[p] = ring * (0.5 * l[p] + 0.5 * l[q]); p = q; }
      for (let i = 0; i < d.length; i++) d[i] /= top;
      kept[id] = buf;
    }
    const s = node("BufferSource", { buffer: kept[id] }), g = node("Gain"); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.setTargetAtTime(0, t + 0.7, 0.3);
    s.connect(g); g.connect(to); s.start(t); s.stop(t + 1.9);
  }
  const BARS = { marimba: [[1, 0.55, 1], [3.93, 0.1, 0.22]], kalimba: [[1, 0.9, 1], [2, 0.3, 0.2], [5.6, 0.08, 0.12]] };
  function play(f, t, v, to = tune) {
    if (STRINGS[st.voice]) string(f, t, v, st.voice, to);
    else if (BARS[st.voice]) BARS[st.voice].forEach(([m, d, a]) => osc("sine", f * m, t, d + 0.1, env(t, v * a * 0.9, 0.003, d, to)));
    else keys(f, t, v * 0.75, 0.9, to);
  }
  // Wide soft chord for the chorus.
  function wall(notes, t, dur, v) {
    const f = node("BiquadFilter", { type: "lowpass", Q: 0.4 }), g = node("Gain"); f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(3600, t + dur * 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + dur - 0.08); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.05); f.connect(g); g.connect(band);
    notes.forEach((n) => [-9, 0, 8].forEach((c) => osc("sawtooth", hz(root + n), t, dur + 0.1, f, c)));
  }
  function bass(f, t, v, dur) { const g = env(t, v, 0.008, dur, band), l = node("BiquadFilter", { type: "lowpass", frequency: 420 }); l.connect(g); osc("sine", f, t, dur + 0.1, g); osc("triangle", f * 2, t, dur + 0.1, l); }
  function kick(t, v = 0.85) {
    osc("sine", 150, t, 0.4, env(t, v, 0.002, 0.3, dry)).frequency.exponentialRampToValueAtTime(47, t + 0.08);
    noise(t, 0.02, "highpass", 2500, 0.5, env(t, v * 0.12, 0.001, 0.012, dry));
    band.gain.setValueAtTime(0.42, t); band.gain.linearRampToValueAtTime(1, t + 0.28);
  }
  const clap = (t, v = 0.3) => { [0, 0.012, 0.024].forEach((d) => noise(t + d, 0.05, "bandpass", 1500, 0.8, env(t + d, v * 0.6, 0.001, 0.02, dry))); const g = env(t + 0.03, v, 0.001, 0.16, dry); noise(t + 0.03, 0.25, "bandpass", 1300, 0.7, g); g.connect(room); };
  const hat = (t, v) => noise(t, 0.08, "highpass", 8000, 0.6, env(t, v, 0.001, 0.045, dry));
  function hand(t, v, high) {
    const [a, b, d, up] = DRUMS[st.drum], f = high ? up : a;
    osc("sine", f * 1.15, t, d + 0.1, env(t, v * (high ? 0.24 : 0.5), 0.002, high ? d * 0.5 : d, dry)).frequency.exponentialRampToValueAtTime(high ? up : b, t + 0.05);
    noise(t, 0.05, "bandpass", high ? 1900 : 600, 0.8, env(t, v * 0.16, 0.001, high ? 0.035 : 0.02, dry));
  }
  function crash(t, v) { const g = env(t, v, 0.002, 2.6, dry); noise(t, 3, "highpass", 4200, 0.4, g); g.connect(room); }
  const bell = (f, t, v) => { osc("sine", f, t, 1.4, env(t, v, 0.002, 1.2, tune)); osc("sine", f * 2.76, t, 0.5, env(t, v * 0.28, 0.002, 0.35, tune)); };

  /* The voice is one file: ten words, one a second, then the greeting. It stands in
     front of the band, so the band's dip does not touch it. */
  let voice = null, playing = null; const front = node("Gain", { gain: 1.25 }); front.connect(squeeze);
  function talk(t, from) { playing = node("BufferSource", { buffer: voice }); playing.connect(front); playing.start(t, from); }
  function party(t, v, len = 5) {
    noise(t, len + 1, "bandpass", 1700, 0.5, env(t, v * 0.1, 0.7, len, dry));
    for (let k = 0; k < len * 16; k++) { const at = t + 0.3 + rnd(len * 0.8); noise(at, 0.04, "bandpass", rnd(3200, 1100), 1, env(at, v * rnd(0.25, 0.06), 0.001, 0.02, dry)); } // applause
  }
  // A firework: the bang, its echo off the buildings, then the crackle.
  function rocket(t, v, crackle) {
    const g = env(t, v, 0.003, 0.55, dry); noise(t, 0.7, "bandpass", 1100, 0.5, g).frequency.exponentialRampToValueAtTime(380, t + 0.3); // a pop, not a blast
    g.connect(room);
    if (crackle) for (let k = 0; k < 16; k++) { const at = t + 0.3 + rnd(0.8); noise(at, 0.03, "highpass", rnd(6500, 3000), 0.7, env(at, v * rnd(0.3, 0.08), 0.001, 0.014, dry)); }
  }
  function brass(f, t, v, dur) { const l = node("BiquadFilter", { type: "lowpass", Q: 1.2 }), g = env(t, v, 0.018, dur, band); l.frequency.setValueAtTime(f * 1.5, t); l.frequency.linearRampToValueAtTime(Math.min(7000, f * 7), t + 0.05); l.frequency.exponentialRampToValueAtTime(f * 2, t + dur); l.connect(g); [-8, 7].forEach((c) => osc("sawtooth", f, t, dur + 0.05, l, c)); }

  /* The song. i counts sixteenths from midnight: negative before, zero at the chorus */
  const note = (d) => root + 12 * Math.floor(d / 5) + mode.scale[d % 5];
  let lively = false;
  function step(i, t) {
    const s = ((i % BAR) + BAR) % BAR, bar = Math.floor(i / BAR), n = ((bar % 4) + 4) % 4, secs = i * STEP;
    const chord = mode.chords[n], on = (p) => p && p[s] !== "." && (p[s] === "o" ? 0.5 : 1) * rnd(1.05, 0.9);
    const tuneAt = (lines, v) => { const k = lines[n][s]; if (k !== ".") play(hz(note(parseInt(k, 16))), t, v); };

    if (secs >= -10 && secs < 0) { // one word a second
      const k = Math.round(secs + 10); // 0 for TEN, 9 for ONE
      if (s % 8 === 0) {
        // Bells walking up a major scale: it should feel like opening a present, not like a bomb.
        const up = root + 12 + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][k];
        bell(hz(up + 12), t, 0.16); bell(hz(up + 16), t + 0.02, 0.06); [0, 4, 7].forEach((x) => keys(hz(root + (k % 2 ? 5 : 0) + 12 + x), t, 0.07, 0.7, dry));
        kick(t, 0.32); if (st.drum) hand(t, 0.35, true);
      }
      if (s % 8 === 4) { clap(t, 0.1); bell(hz(root + 31), t, 0.04); }
      if (secs >= -3 && s % 2 === 0) hat(t, 0.05);
      return;
    }
    if (secs < 0) {
      const near = secs >= -60, close = secs >= -30, lift = close ? 1 : near ? 0.85 : 0.7;
      // Chords, rolled gently from the bottom up.
      if (s === 0) chord.forEach((x, k) => keys(hz(root + x), t + k * 0.03, 0.1 * lift, 2.6));
      if (s === 10) chord.slice(1).forEach((x) => keys(hz(root + x), t, 0.05 * lift, 1));
      if (!near) { if (s % 8 === 0) kick(t, 0.16); if (Math.floor(bar / 4) % 2 && s % 4 === 0) tuneAt(mode.a, 0.16); return; }
      if (s % 8 === 0) kick(t, 0.6); if (on("x..x..x...x.....")) bass(hz(root - 12 + mode.bass[n]), t, 0.3, 0.3);
      if (st.drum) { if (on(st.low)) hand(t, 0.5); if (close && on(st.high)) hand(t, 0.45, true); }
      if (s % 4 === 2) hat(t, 0.05); if (close && s % 8 === 4) clap(t, 0.16);
      tuneAt(mode.a, close ? 0.3 : 0.2);
      return;
    }
    // Chorus: eight bars of the tune, eight of the answer. The drums rest for two bars in every sixteen.
    const part = bar % 16, rest = part === 14 || part === 15, second = part >= 8;
    // The band steps back for the greeting, which is said two or three times (from 0 to 6 seconds) each time the words come up.
    const round = i % 128; if (round === 0) { if (i && voice) talk(t, 10); [[0, 0.9], [0.1, 0.36], [3.8, 0.4], [4.2, 0.5], [6.1, 0.5], [6.5, 0.95]].forEach(([d, v]) => dip.gain.linearRampToValueAtTime(v, t + d)); }
    if (i === 0 || !lively) { lively = true; air.gain.setValueAtTime(6, t); }
    if (i === 0) { crash(t, 0.3); for (let k = 0; k < 12; k++) bell(hz(root + 24 + [0, 4, 7, 12][k % 4] + 12 * Math.floor(k / 8)), t + k * 0.06, 0.09); party(t + 1.5, 0.9, 6); } // the shout first, then everybody
    else if (s === 0 && part % 8 === 0) { crash(t, 0.22); party(t + 1.5, 0.5, 4); }
    const beat = Math.floor(i / 4); // the same beats the fireworks burst on (stage.js)
    if (s % 4 === 0 && (beat % 32 < 12 || beat % 4 === 0)) rocket(t + 0.02, beat % 32 < 12 ? 0.2 : 0.14, beat % 2 === 0);
    if (s === 0) wall([...chord, chord[0] + 12], t, BAR * STEP, 0.04);
    if (on("x..x..x...x.x...")) chord.slice(1).forEach((x) => keys(hz(root + 12 + x), t, 0.06, 0.35));
    if (on("x.xx.xx.x.xx.xx.")) bass(hz(root - 12 + mode.bass[n]), t, 0.34, 0.2);
    const lead = (second ? mode.b : mode.a)[n][s]; tuneAt(second ? mode.b : mode.a, 0.42);
    if (lead !== ".") brass(hz(note(parseInt(lead, 16))), t, second ? 0.085 : 0.065, 0.32);
    if (s === 0 || s === 6 || s === 12) chord.slice(1).forEach((x) => brass(hz(root + 12 + x), t, 0.032, 0.2));
    if (rest) { if (part === 15 && s >= 8) clap(t, 0.05 + (s - 8) * 0.02); return; }
    if (s % 4 === 0) kick(t); if (s % 8 === 4) clap(t); if (s % 4 === 2) { hat(t, 0.16); noise(t, 0.2, "highpass", 7000, 0.5, env(t, 0.08, 0.002, 0.14, dry)); } else if (s % 2) hat(t, 0.03);
    if (st.drum) { const l = on(st.low), h = on(st.high); if (l) hand(t, 0.55 * l); if (h) hand(t, 0.5 * h, true); }
  }

  let timer, zero = null, at = null;
  function pump() {
    if (ctx.state !== "running") return;
    const here = ctx.currentTime, mid = here + left() / 1000 - (ctx.outputLatency || 0);
    if (zero === null || Math.abs(mid - zero) > 0.06) { if (playing) { playing.stop(); playing = null; } zero = mid; at = Math.ceil((here + 0.05 - zero) / STEP); } // first run, sleep, or a moved clock
    if (voice && !playing && here > zero - 10.5 && here < zero + 5) { const t = Math.max(here + 0.04, zero - 10); talk(t, t - zero + 10); } // also when sound comes on half way
    while (zero + at * STEP < here + 0.3) { if (zero + at * STEP > here) step(at, zero + at * STEP); at++; }
  }
  return {
    ctx, step,
    async start() { await ctx.resume(); if (!timer) timer = setInterval(pump, 50); }, // must run inside a tap
    async voice(url) { voice = await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer()); },
    mute(off) { out.gain.setTargetAtTime(off ? 0 : 1, ctx.currentTime, 0.05); },
    stop() { clearInterval(timer); ctx.close(); },
  };
}
