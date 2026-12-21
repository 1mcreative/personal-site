// /life/ as a storyboard. guide.js loads this when the page has [data-chapter] parts: each
// pins to the screen for a short scroll and its cards run as a carousel (on their own, or by
// drag, swipe, trackpad or the arrow keys). While one is up Kiddo turns into a comet: it rests
// by the line, shows how the cards move (presses the front card and drags it one place along),
// then circles the card. Without JS or with reduced motion the chapters stay plain grids and
// Kiddo stays Kiddo.

const HOLD = 0.35;    // screens of scroll a chapter stays pinned
const EVERY = 3600;   // ms before the carousel moves on by itself
const SLOT_MS = 2500; // how long the comet rests by the line before it shows the cards
const REACH = 700, PRESS = 300, DRAG = 900; // ms: the comet flies to the card, presses it, drags it along
const TRAIL_MS = 800;

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mod = (i, n) => ((i % n) + n) % n;

export default function story(kiddo) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const scroller = document.body; // personal.css makes body the scroll box
  const footer = document.querySelector(".site-footer");
  const narrow = matchMedia("(max-width: 799px) and (min-height: 521px)");
  const chapters = [...document.querySelectorAll("[data-chapter]")].map((el) => ({
    el,
    reel: el.querySelector("[data-reel]"),
    slot: el.querySelector("[data-star-slot]"),
    words: split(el.querySelector("[data-says]")),
    cards: [],
    front: null,
    f: 0,           // the card in front (fractional while the carousel moves)
    to: 0,          // where it is heading
    moved: performance.now(),
    taken: false,   // the visitor moved a card by hand, so it stops running itself
    shown: false,   // the star has shown how the cards move
    hover: false,
    focus: false,
    drag: null,
  }));
  if (!chapters.length) return;
  console.assert(chapters.every((c) => c.reel && c.slot && c.words.length),
    "story: every chapter needs a [data-reel], a [data-star-slot] and a [data-says] line");

  document.body.classList.add("is-story");
  window.flyPicture = flyPicture; // video-modal.js and photo-modal.js close through it
  let queued = 0, looping = 0, last = 0, active = null;
  let taught = false; // someone has moved a card by hand: the star stops showing how
  const schedule = () => { if (!queued) queued = requestAnimationFrame(update); };
  const comet = makeComet(kiddo, {
    ready: (c) => !taught && !c.shown && c.cards.length > 1 && !c.focus && !c.drag
      && !document.hidden && document.body.style.overflow !== "hidden" /* a popup is open */,
    scrub: (c, f) => { c.f = c.to = f; c.moved = performance.now(); deck(c); }, // the star drags the cards
    settle: (c) => { c.to = Math.round(c.f); c.moved = performance.now(); kick(); },
  });

  function measure() {
    const vh = scroller.clientHeight;
    chapters.forEach((c) => {
      c.cards = [...c.reel.children];
      c.el.style.height = vh * (1 + HOLD) + "px";
      deck(c);
    });
    schedule();
  }

  // Scroll decides which chapter is up, its fade and its words.
  function update() {
    queued = 0;
    const vh = scroller.clientHeight;
    let next = null;
    // Once the footer shows, Kiddo is Kiddo again. The last chapter has no next one to hand over
    // to and a short footer never lets its bottom pass the middle of the screen, so without this
    // the star would circle it all the way to the end of the page.
    const atFooter = !!footer && footer.getBoundingClientRect().top < vh - 48;
    chapters.forEach((c, k) => {
      const r = c.el.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= vh) return;
      // Fades in as it arrives and out as the next one takes over.
      const out = k === chapters.length - 1 ? 1 : clamp(r.bottom / (vh * 0.45) - 1);
      c.el.style.setProperty("--show", Math.min(clamp((vh * 0.7 - r.top) / (vh * 0.7)), out).toFixed(3));
      const lit = clamp((vh - r.top) / (vh * 0.85)) * c.words.length;
      c.words.forEach((word, i) => word.classList.toggle("lit", i < lit));
      if (!atFooter && r.top <= vh / 2 && r.bottom > vh / 2) next = c;
    });
    if (next && next !== active) next.moved = performance.now(); // its first move comes EVERY ms after it arrives
    active = next;
    comet.follow(active);
  }

  // The carousel: card c.f is in front, the ones after it wait behind, the ones before it
  // have flown off. Distances wrap, so the last card is followed by the first.
  function deck(c) {
    const n = c.cards.length;
    if (!n) { c.front = null; return; }
    const [dx, dy] = narrow.matches ? [6, -2] : [9, -4];
    const at = mod(Math.round(c.f), n);
    // The size of the front card, blended while one takes over from the next.
    const k = Math.floor(c.f), mix = c.f - k;
    const a = c.cards[mod(k, n)], b = c.cards[mod(k + 1, n)];
    const w = a.offsetWidth + (b.offsetWidth - a.offsetWidth) * mix;
    const h = a.offsetHeight + (b.offsetHeight - a.offsetHeight) * mix;
    c.cards.forEach((card, i) => {
      let d = (i - c.f) % n;
      if (d < -n / 2) d += n;
      else if (d > n / 2) d -= n;
      const back = clamp(d, 0, 3);
      const gone = Math.max(-d, 0);
      // Waiting cards are never taller than the front one (tall Shorts behind a wide video),
      // and keep their right edge peeking out.
      const near = clamp(d);
      const fit = 1 - (1 - Math.min(1, h / card.offsetHeight)) * near;
      const shift = (w - card.offsetWidth * fit) / 2 * near;
      card.style.transform = gone
        ? `translate(${-70 * gone}%, ${-8 * gone}%) rotate(${-9 * gone}deg)`
        : `translate(${shift + back * dx * w / 100}px, ${back * dy * h / 100}px) scale(${(1 - back * 0.07) * fit})`;
      // The far end of a short deck fades instead of popping in at the back.
      card.style.opacity = gone >= 1 || d > 3.5 ? 0 : (1 - gone) * (1 - back * 0.24) * clamp(n / 2 - d);
      card.style.zIndex = 100 - Math.round(d * 10);
      card.classList.toggle("is-front", i === at);
      if (Math.abs(d) < 2.5) sharpen(card);
    });
    const front = c.cards[at];
    if (front !== c.front) {
      if (c.front) c.front.dispatchEvent(new MouseEvent("mouseleave")); // stops a hover preview
      c.front = front;
    }
  }

  // Eases every moving carousel toward its target; stops when all have arrived.
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    let busy = false;
    chapters.forEach((c) => {
      if (c.drag) busy = true;
      else if (Math.abs(c.to - c.f) > 0.002) { c.f += (c.to - c.f) * (1 - Math.exp(-dt * 7)); busy = true; }
      else if (c.f !== c.to) c.f = c.to;
      else return;
      deck(c);
    });
    looping = busy ? requestAnimationFrame(loop) : 0;
  }
  const kick = () => { if (!looping) { last = performance.now(); looping = requestAnimationFrame(loop); } };

  function go(c, steps, byHand) {
    if (byHand) takeOver(c);
    c.to = Math.round(c.to) + steps;
    c.moved = performance.now();
    kick();
  }

  // A visitor moves a card themselves: the star stops showing how, and the slideshow stops running itself.
  function takeOver(c) {
    taught = c.taken = true;
    comet.stopSwipe(c);
  }

  // On its own: the chapter on screen moves to its next card, unless someone is using it.
  setInterval(() => {
    const c = active;
    if (!c || c.cards.length < 2 || c.taken || c.hover || c.focus || c.drag || document.hidden
      || document.body.style.overflow === "hidden" /* a popup is open */) return;
    if (performance.now() - c.moved > EVERY) go(c, 1);
  }, 400);

  // The mouse over it, or the keyboard in it, holds the carousel still.
  function hold(c, el) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { c.hover = true; comet.stopSwipe(c); } });
    el.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { c.hover = false; c.moved = performance.now(); } });
    el.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) c.focus = true; });
    el.addEventListener("focusout", () => { c.focus = false; });
  }

  chapters.forEach((c) => {
    hold(c, c.reel);
    c.reel.setAttribute("role", "group");
    c.reel.setAttribute("aria-roledescription", "carousel");
    c.reel.setAttribute("aria-label", "Cards. Press the left or right arrow key to browse.");
    c.reel.addEventListener("dragstart", (e) => e.preventDefault());

    // Drag or swipe sideways; a vertical swipe still scrolls the page (touch-action: pan-y).
    c.reel.addEventListener("pointerdown", (e) => {
      if (e.button || c.cards.length < 2) return;
      comet.stopSwipe(c); // a hand on the card takes over from the star
      c.drag = { x: e.clientX, f: c.f, id: e.pointerId, moved: false };
    });
    c.reel.addEventListener("pointermove", (e) => {
      const d = c.drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) < 6) return;
      if (!d.moved) {
        d.moved = true;
        takeOver(c);
        c.reel.setPointerCapture(e.pointerId); // only now, so a plain tap still reaches its card
        c.reel.classList.add("is-dragging");
        kick();
      }
      c.f = c.to = d.f - dx / Math.max(120, (c.front ? c.front.offsetWidth : 300) * 0.55);
      c.moved = performance.now();
    });
    const release = (e) => {
      const d = c.drag;
      if (!d) return;
      c.drag = null;
      c.reel.classList.remove("is-dragging");
      if (!d.moved) return;
      c.dragged = true; // the click that follows the release must not open the card
      setTimeout(() => (c.dragged = false), 60);
      const dx = e.clientX - d.x, start = Math.round(d.f);
      c.to = Math.round(c.f) === start && Math.abs(dx) > 40 ? start + (dx < 0 ? 1 : -1) : Math.round(c.f);
      c.moved = performance.now();
      kick();
    };
    c.reel.addEventListener("pointerup", release);
    c.reel.addEventListener("pointercancel", release);
    c.reel.addEventListener("click", (e) => { if (c.dragged) { e.preventDefault(); e.stopPropagation(); } }, true);

    // A sideways trackpad swipe moves it a card at a time.
    let sum = 0, rest = 0;
    c.reel.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || c.cards.length < 2) return;
      e.preventDefault();
      sum += e.deltaX;
      if (Math.abs(sum) < 50 || e.timeStamp < rest) return;
      go(c, sum > 0 ? 1 : -1, true);
      sum = 0;
      rest = e.timeStamp + 380;
    }, { passive: false });

    c.el.addEventListener("keydown", (e) => {
      if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || !e.target.closest("[data-reel]")) return;
      e.preventDefault();
      go(c, e.key === "ArrowRight" ? 1 : -1, true);
    });

    // Tabbing to a card that is behind brings it to the front.
    c.reel.addEventListener("focusin", (e) => {
      const i = c.cards.indexOf(e.target.closest("[data-reel] > *"));
      if (i < 0 || !e.target.matches(":focus-visible")) return;
      const n = c.cards.length;
      let steps = mod(i - Math.round(c.to), n);
      if (steps > n / 2) steps -= n;
      if (steps) go(c, steps, true);
    });
  });

  const watch = new MutationObserver(measure); // the Instagram rows fill after the feed loads
  chapters.forEach((c) => watch.observe(c.reel, { childList: true }));
  document.addEventListener("scroll", schedule, { capture: true, passive: true });
  addEventListener("resize", measure);
  measure();

  // A link straight to #youtube landed before the chapters grew; go there again.
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView({ behavior: "instant" });
}

// Each word in its own span, so they can light up one at a time.
function split(line) {
  if (!line) return [];
  const words = line.textContent.trim().split(/\s+/).map((text) => {
    const span = document.createElement("span");
    span.className = "w";
    span.textContent = text;
    return span;
  });
  line.replaceChildren(...words.flatMap((word, i) => (i ? [" ", word] : [word])));
  return words;
}

// Big cards: swap YouTube's 480px thumbnail for the HD one where there is one.
function sharpen(card) {
  const img = card.querySelector(".video-thumb img");
  if (!img || img.dataset.hd) return;
  img.dataset.hd = "1";
  const hd = new Image();
  hd.onload = () => { if (hd.naturalWidth > 480) img.src = hd.src; };
  hd.src = img.src.replace("hqdefault", "maxresdefault");
}

// Flies a copy of a picture from one box to another, rounding as each box does.
// Returns false (and does nothing) if either box has no size.
function flyPicture(src, from, to) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (!src || !a.width || !b.width) return false;
  const ghost = document.createElement("div");
  ghost.className = "fly-ghost";
  ghost.style.backgroundImage = `url("${src}")`;
  document.body.appendChild(ghost);
  const box = (el, r) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px",
    borderRadius: getComputedStyle(el).borderTopLeftRadius });
  ghost.animate([box(from, a), box(to, b)], { duration: 420, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" })
    .onfinish = () => ghost.remove();
  return true;
}

// A soft round light, drawn once and stamped many times.
function glow(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, `rgba(${rgb}, 1)`);
  fade.addColorStop(0.3, `rgba(${rgb}, 0.45)`);
  fade.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
  return c;
}

// Kiddo as a comet: a white core with a blue halo, two long rays, a tail along the way it
// came and warm dust shaken loose. Drawn on a canvas; Kiddo's button rides inside it.
function makeComet({ wrap, btn, walkTo, baseLeft, baseTop, tour, isOpen, close }, { ready, scrub, settle }) {
  const canvas = document.createElement("canvas");
  canvas.className = "comet";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const white = glow("255, 255, 255"), blue = glow("140, 195, 255"), amber = glow("255, 196, 130");

  let chapter = null;
  let mode = "off"; // "off": Kiddo as usual; "star"; "home": flying back to its corner
  let x = 0, y = 0, vx = 0, vy = 0, last = 0, raf = 0, since = 0, flash = null, trail = [], dust = [];
  let swipe = null, tap = null; // the star showing how a card is dragged, and the ring under its "finger"
  const word = matchMedia("(pointer: coarse)").matches ? "Swipe" : "Drag";
  const font = getComputedStyle(canvas).fontFamily;

  const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const home = () => [baseLeft() + btn.offsetWidth / 2, baseTop() + btn.offsetHeight / 2];

  // Beside the line at first, then showing the cards, then round the front card; back to Kiddo's corner to land.
  function target(now) {
    if (isOpen()) return center(btn);
    if (mode === "home") return home();
    if (swipe) { // the right side of the card it is dragging, wherever that card has got to
      const r = swipe.card.getBoundingClientRect();
      return [r.left + r.width * 0.75, r.top + r.height * 0.5];
    }
    const card = chapter.front;
    if (!card || now - since < SLOT_MS) {
      const [sx, sy] = center(chapter.slot);
      return [sx, sy + Math.sin(now / 700) * 4];
    }
    const r = card.getBoundingClientRect();
    const a = (chapter.f / 4) * 2 * Math.PI + now / 2600 - 2.4;
    return [r.left + r.width / 2 + Math.cos(a) * r.width * 0.6, r.top + r.height / 2 + Math.sin(a) * (r.height / 2 + 20)];
  }

  // Dust shaken loose: it keeps a little of the comet's motion backwards and spreads.
  function grain(now, speed) {
    const a = Math.random() * 2 * Math.PI, v = Math.random() * speed;
    return { x: x + Math.random() * 10 - 5, y: y + Math.random() * 10 - 5,
      vx: Math.cos(a) * v - vx * 0.08, vy: Math.sin(a) * v - vy * 0.08 + 12,
      t: now, life: 600 + Math.random() * 700, r: 2 + Math.random() * 6, warm: Math.random() < 0.65 };
  }

  // It shows how the cards move: flies to the front card, presses it and drags it one place along.
  function startSwipe(now) {
    swipe = { c: chapter, card: chapter.front, t0: now, from: Math.round(chapter.f) };
    tap = { t: now + REACH, up: 0, x: 0, y: 0 };
    chapter.shown = true;
    chapter.moved = now;
  }

  function stepSwipe(now) {
    const { c, card, t0, from } = swipe, t = now - t0;
    if (!card.isConnected || isOpen() || chapter !== c) return stopSwipe(now);
    c.moved = now; // the slideshow waits while the star shows how
    if (t < REACH + PRESS) return;
    const u = clamp((t - REACH - PRESS) / DRAG);
    scrub(c, from + (u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2));
    if (u === 1) stopSwipe(now);
  }

  // Ends the demo wherever it is: the card settles on the nearest place and the ring lifts.
  function stopSwipe(now = performance.now()) {
    if (!swipe) return;
    const { c } = swipe;
    swipe = null;
    tap = now > tap.t ? { t: tap.t, up: now, x, y } : null;
    settle(c);
  }

  function follow(next) {
    if (next === chapter && (mode === "star" || !next)) return;
    stopSwipe(); // the demo belongs to the chapter it started in
    if (!next) {
      if (mode === "star") mode = "home";
      return;
    }
    if (isOpen()) close(); // its panel belongs to where it was
    if (mode === "off") { // Kiddo turns into the comet where it stands
      tour(true);
      [x, y] = center(btn);
      vx = 160;
      vy = -340;
      const now = performance.now();
      flash = { x, y, t: now };
      for (let i = 0; i < 28; i++) dust.push(grain(now, 130));
      wrap.classList.add("is-star");
    } else if (next !== chapter) { // a sideways kick, so the flight to the next part curves
      const [sx, sy] = center(next.slot);
      vx += (sy - y) * 2;
      vy -= (sx - x) * 2;
    }
    if (next !== chapter) since = performance.now();
    chapter = next;
    mode = "star";
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function land(now) {
    mode = "off";
    chapter = null;
    flash = { x, y, t: now };
    wrap.classList.remove("is-star", "is-orbiting");
    walkTo(0, 0, 0);
    tour(false);
  }

  function frame(now) {
    const dt = clamp((now - last) / 1000, 0.001, 0.033);
    last = now;
    if (mode !== "off") {
      if (mode === "star" && !swipe && now - since >= SLOT_MS && !isOpen() && ready(chapter)) startSwipe(now);
      if (swipe) stepSwipe(now);
      const [tx, ty] = target(now);
      if (swipe && now - swipe.t0 >= REACH) { // pressed: it moves with the card, not on a spring
        const k = 1 - Math.exp(-dt * 30);
        vx = ((tx - x) * k) / dt;
        vy = ((ty - y) * k) / dt;
      } else {
        vx += ((tx - x) * 55 - vx * 11) * dt;
        vy += ((ty - y) * 55 - vy * 11) * dt;
      }
      x += vx * dt;
      y += vy * dt;
      trail.push({ x, y, t: now });
      const speed = Math.hypot(vx, vy);
      for (let n = speed > 300 ? 2 : speed > 60 || Math.random() < 0.15 ? 1 : 0; n; n--) dust.push(grain(now, 36));
      if (!isOpen()) {
        const [hx, hy] = home();
        walkTo(x - hx, y - hy, 0);
      }
      const card = mode === "star" && now - since >= SLOT_MS ? chapter.front : null;
      wrap.classList.toggle("is-orbiting", !!card);
      if (card) { // the comet lights the edge of the card it circles
        const r = card.getBoundingClientRect();
        card.style.setProperty("--gx", x - r.left + "px");
        card.style.setProperty("--gy", y - r.top + "px");
      }
      if (mode === "home" && Math.hypot(tx - x, ty - y) < 6) land(now);
    }
    while (trail.length && now - trail[0].t > TRAIL_MS) trail.shift();
    dust = dust.filter((d) => now - d.t < d.life);
    draw(now);
    raf = mode !== "off" || trail.length || dust.length || flash || tap ? requestAnimationFrame(frame) : 0;
  }

  function dot(img, px, py, size, alpha) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, px - size / 2, py - size / 2, size, size);
  }

  function ray(len, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const light = ctx.createLinearGradient(-len, 0, len, 0);
    light.addColorStop(0, "rgba(255, 255, 255, 0)");
    light.addColorStop(0.5, "rgba(255, 255, 255, 0.9)");
    light.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = light;
    ctx.fillRect(-len, -0.6, len * 2, 1.2);
    ctx.restore();
  }

  function draw(now) {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = "lighter";
    // The tail: soft lights strung along the path, wider and brighter near the head.
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      const k = clamp(1 - (now - b.t) / TRAIL_MS);
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 3);
      for (let s = 0; s < n; s++) {
        const u = s / n, px = a.x + (b.x - a.x) * u, py = a.y + (b.y - a.y) * u;
        dot(blue, px, py, 4 + 18 * k, 0.18 * k * k);
        if (s % 3 === 0) dot(blue, px, py, 20 + 30 * (1 - k), 0.035 * k); // the soft spread around it
      }
    }
    dust.forEach((d) => {
      const age = (now - d.t) / d.life, s = (now - d.t) / 1000;
      dot(d.warm ? amber : white, d.x + d.vx * s, d.y + d.vy * s, d.r * (1 - age * 0.6), 0.85 * (1 - age));
    });
    if (mode !== "off") {
      const twinkle = 1 + 0.1 * Math.sin(now / 130) + 0.07 * Math.sin(now / 47);
      dot(blue, x, y, 100 * twinkle, 0.5);
      dot(amber, x, y, 46 * twinkle, 0.25);
      dot(white, x, y, 28 * twinkle, 1);
      ray(40 * twinkle, 0);
      ray(30 * twinkle, Math.PI / 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (flash) { // the moment it changes: a ring opening out of a burst of light
      const k = (now - flash.t) / 550;
      if (k >= 1) flash = null;
      else {
        ctx.globalAlpha = (1 - k) * 0.8;
        ctx.strokeStyle = "#cfe6ff";
        ctx.lineWidth = 2 * (1 - k) + 0.5;
        ctx.beginPath();
        ctx.arc(flash.x, flash.y, 8 + 62 * (1 - (1 - k) ** 3), 0, 2 * Math.PI);
        ctx.stroke();
        dot(white, flash.x, flash.y, 16 + 110 * (1 - k), 1 - k);
      }
    }
    if (tap) { // a finger on the card: a ring that closes as it presses, rides the drag and opens as it lifts
      const lift = tap.up ? (now - tap.up) / 350 : 0, press = clamp((now - tap.t) / 250);
      if (lift >= 1) tap = null;
      else if (press > 0) {
        const px = tap.up ? tap.x : x, py = tap.up ? tap.y : y;
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = tap.up ? 1 - lift : press;
        ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
        ctx.shadowBlur = 8;
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, tap.up ? 16 + 30 * lift : 34 - 18 * press, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.font = "600 12px " + font; // the word sits on a dark chip so it reads over any picture
        const w = ctx.measureText(word).width + 22;
        ctx.fillStyle = "rgba(8, 10, 16, 0.7)";
        ctx.beginPath();
        (ctx.roundRect || ctx.rect).call(ctx, px - w / 2, py - 56, w, 24, 12);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(word, px, py - 44);
      }
    }
    ctx.globalAlpha = 1;
  }

  return { follow, stopSwipe: (c) => { if (swipe && swipe.c === c) stopSwipe(); } };
}
