// New Year on the homepage. From Dec 26 a small live countdown sits on the
// footer row; a tap opens the full-screen scene (stage.js). On Dec 31 and Jan 1
// the scene opens by itself, once a visit, with a button through to the site.
// Every other day of the year only this file and time.js load, and they do nothing.
import { now, newYear, split, syncClock } from "./time.js";

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), q = new URLSearchParams(location.search);
const ny = newYear(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
// Local preview only: ?ny=14 pretends 14 seconds are left, &place=IN-GJ pretends where the visitor is.
const shift = local && q.has("ny") ? ny.at - q.get("ny") * 1000 - Date.now() : 0;
const clock = () => now() + shift, left = () => ny.at - clock();
const DAY = 864e5, line = document.querySelector(".hero-copyright");

if (line && left() < 6 * DAY) start();

function start() {
  const two = (n) => String(n).padStart(2, "0");
  const text = document.createElement("span"); text.className = "hero-copyright-text"; text.append(...line.childNodes);
  const pill = document.createElement("button"); pill.type = "button"; pill.className = "hero-newyear"; pill.setAttribute("aria-haspopup", "dialog"); pill.setAttribute("aria-label", `Open the ${ny.year} countdown`);
  const face = document.createElement("span"); pill.append(face); line.append(text, pill); line.classList.add("has-newyear");
  const tick = () => {
    const s = split(left()), t = left() > 0 ? `${ny.year} in ${s.days ? s.days + "d " : ""}${two(s.hours)}:${two(s.minutes)}:${two(s.seconds)}` : `Happy New Year ${ny.year}`;
    if (face.textContent !== t) face.textContent = t;
  };
  tick(); setInterval(tick, 250);

  let host = null, stage = null, music = null, audio = null, shut = false;

  // Where the visitor is: the page's own quiet lookup, or else a guess from the clock and language.
  const guess = () => { let region = ""; try { region = new Intl.Locale(navigator.language).region || ""; if (/Calcutta|Kolkata/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) region = "IN"; } catch (e) {} return { lat: region === "IN" ? 21 : 25, lon: region === "IN" ? 78 : -new Date().getTimezoneOffset() / 4, country: region, state: "" }; };
  const where = () => new Promise((done) => {
    if (local && q.has("place")) { const [country, state] = q.get("place").split("-"); return done({ ...guess(), country, state }); }
    setTimeout(() => done(guess()), 2500);
    if (window.resolveVisitorLocation) window.resolveVisitorLocation((p) => done(p ? { lat: p.lat, lon: p.lon, country: p.countryCode || guess().country, state: p.state || "" } : guess()));
  });
  const sheet = (href) => new Promise((done) => { if (document.querySelector(`link[href="${href}"]`)) return done(); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.onload = l.onerror = done; document.head.append(l); });

  async function open(byItself) {
    if (host) return;
    const Audio = window.AudioContext || window.webkitAudioContext; audio = Audio ? new Audio() : null; if (audio) audio.resume().catch(() => {}); // here, while the tap on the pill still counts
    try { navigator.audioSession.type = "playback"; } catch (e) {} // iPhones: play even with the side switch on silent, like a video does
    host = document.createElement("div"); host.className = "ny"; host.tabIndex = -1; host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true"); host.setAttribute("aria-label", "New Year countdown");
    host.style.cssText = "position:fixed;inset:0;z-index:1000;background:#16130f"; // until its styles are in
    const from = pill.getBoundingClientRect(), at = `${from.left + from.width / 2}px ${from.top + from.height / 2}px`;
    document.body.append(host); document.body.classList.add("ny-open"); host.focus({ preventScroll: true });
    if (!still && !byItself) host.animate({ clipPath: [`circle(0 at ${at})`, `circle(150vmax at ${at})`] }, { duration: 700, easing: "cubic-bezier(.6, 0, .3, 1)" });
    // The page underneath moves on a wheel, a swipe or a letter key; none of that while this is open.
    ["wheel", "touchstart", "touchmove", "touchend", "click", "pointerdown"].forEach((n) => host.addEventListener(n, (e) => e.stopPropagation(), { passive: true }));
    const mine = host, [{ createStage }, { createMusic }, place] = await Promise.all([import("./stage.js"), import("./music.js"), where(), sheet("/assets/css/newyear.css"), syncClock()]);
    if (host !== mine) return; // closed while it was loading
    host.removeAttribute("style");
    stage = createStage({ host, place, now: clock, year: ny.year, target: ny.at });
    const c = stage.culture, button = (label, cls, tap) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls; b.addEventListener("click", tap); return b; };
    // Hindi numbers are close enough to its neighbours' to count along; anywhere else the party counts in English.
    const file = () => { const local1 = host.querySelector(".ny-lang button"); return local1 && local1.getAttribute("aria-pressed") === "true" && ["hi", "gu", "mr", "pa", "ne", "ur"].includes(c.tag) ? "hindi-english" : "party"; };
    const voice = () => music.voice(`/assets/audio/newyear/${file()}.m4a`).catch(() => {}); // no voice is better than no music
    // Sound comes on by itself. Browsers hold it back until the first tap or key on the page, so if
    // that has not happened yet, any tap at all brings it in, on the beat (music.js follows the clock).
    if (audio) {
      let quiet = false; try { quiet = sessionStorage.getItem("ny-mute") === "1"; } catch (e) {}
      music = createMusic(c.music, left, audio); music.mute(quiet); music.start().catch(() => {}); voice();
      const sound = button("", "ny-sound", () => { quiet = !quiet; music.mute(quiet); try { sessionStorage.setItem("ny-mute", quiet ? "1" : "0"); } catch (e) {} label(); });
      const label = () => { const held = audio.state !== "running" && !quiet; sound.classList.toggle("is-held", held); sound.textContent = held ? `${matchMedia("(hover: hover)").matches ? "Click" : "Tap"} anywhere for music` : quiet ? "Unmute" : "Mute"; };
      audio.onstatechange = label; label(); stage.tools.append(sound);
    }
    host.querySelectorAll(".ny-lang button").forEach((b) => b.addEventListener("click", () => music && voice()));
    host.append(button(byItself ? "Go to the site" : "Close", "ny-close", close));
  }
  function close() {
    if (!host || shut) return; shut = true;
    try { sessionStorage.setItem("ny-seen", "1"); } catch (e) {}
    const old = host, end = () => { if (stage) stage.stop(); old.remove(); host = stage = null; shut = false; pill.focus({ preventScroll: true }); };
    try { navigator.audioSession.type = "auto"; } catch (e) {}
    if (audio) { audio.onstatechange = null; if (music) music.stop(); else audio.close(); } music = audio = null;
    document.body.classList.remove("ny-open");
    const to = pill.getBoundingClientRect(), at = `${to.left + to.width / 2}px ${to.top + to.height / 2}px`;
    if (still) return end();
    old.animate({ clipPath: [`circle(150vmax at ${at})`, `circle(0 at ${at})`] }, { duration: 520, easing: "cubic-bezier(.5, 0, .2, 1)", fill: "forwards" }).finished.then(end, end);
  }
  // The first tap or key anywhere wakes the sound. One press sends several events, so on the
  // sound button the click that belongs to the waking press must not also mute it.
  let woke = -1e4;
  const wake = (e) => {
    const on = (s) => e.target.closest && e.target.closest(s);
    if (!audio || on(".ny-close")) return;
    if (audio.state !== "running") { audio.resume().catch(() => {}); if (e.target.textContent !== "Unmute") woke = e.timeStamp; }
    if (e.type === "click" && on(".ny-sound") && e.timeStamp - woke < 700) e.stopPropagation();
  };
  ["pointerdown", "pointerup", "touchend", "click"].forEach((n) => addEventListener(n, wake, { capture: true, passive: true }));
  document.addEventListener("visibilitychange", () => { if (audio) (document.hidden ? audio.suspend() : audio.resume()).catch(() => {}); }); // no music from a tab nobody is looking at
  pill.addEventListener("click", () => open(false));
  addEventListener("keydown", (e) => { if (!host) return; e.stopPropagation(); if (e.key === "Escape") close(); else wake(e); }, true);

  let seen = false; try { seen = sessionStorage.getItem("ny-seen"); } catch (e) {}
  if (left() < DAY && (!seen || (local && q.has("ny")))) open(true);
}
