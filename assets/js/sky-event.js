// Sky news, told by Kiddo (assets/js/guide.js): the next thing worth looking
// up for, per direct request: "we are going to have [a] meteor shower on 13th
// Dec night in India, it will be cool if someone opens my site and they find
// this interesting live future event news in [a] very simple way. Can we use
// any open source API...?"
//
// Where it shows: on Kiddo, the site guide. It first shipped as a pill above
// the heading, which read as a label for the name, then was tried as a P.S.
// under the intro ("does not look that amazing"). Kiddo now wears a small
// night-sky badge while there is news, says it once per session after its
// hello, and keeps a card at the top of its open panel that links to the
// source, so the news can always be found again. The styles are .sky-* in
// home.css.
//
// Data: Space Calendar (github.com/lkorth/space-calendar, MIT), a free JSON
// feed with no key and open CORS, regenerated every month from JPL, NASA and
// American Meteor Society data. Checked 2026-12-10 against the alternatives:
// Launch Library 2 (the space API in the public-apis list) only has
// spacecraft events (flybys, dockings), and the sky-event APIs that exist
// need a key, which a static site would publish in its own source.
//
// Only things anyone can see with bare eyes, wherever they are: meteor
// showers (the feed leaves out the ones that can't be seen from the
// visitor's latitude), supermoons and blue moons, and Mars, Jupiter and
// Saturn at opposition (closest and brightest).
// shortcut: eclipses are left out because the feed doesn't say where a solar
// eclipse can be seen; add them once there is a per-visitor visibility check.
//
// Fails silent: no news unless the fetch works and something qualifies.
(function () {
  if (!window.fetch) return;

  var FEED = "https://space-calendar.lukekorth.com/feed.json?c=meteor-showers,moon-phases,oppositions";
  var DAY = 864e5;
  // An English weekday next to "night"; other languages would read "Sonntag night".
  var LOCALE = /^en\b/i.test(navigator.language || "") ? navigator.language : "en";
  // One viewing tip per kind of event, for the card.
  var TIPS = {
    meteors: "Get away from city lights and give your eyes half an hour.",
    moon: "Watch it rise in the east around sunset.",
    planet: "It rises around sunset and stays up all night.",
  };

  function day(y, m, d) {
    return new Date(y, m, d);
  }
  function midnight(t) {
    return day(t.getFullYear(), t.getMonth(), t.getDate());
  }

  // Each event as its icon, the start of a sentence, the evening it is
  // watched on (in the visitor's own time) and its source page.
  function toEvent(e) {
    if (!e || typeof e.start !== "string") return null;
    var title = String(e.title || "").replace(/^[^A-Za-z]+/, "");
    var ymd = e.start.split("-").map(Number);
    // AMS for showers, NASA for the Moon and planets; only a plain https link.
    var url = /^https:\/\//.test(String(e.url || "")) ? e.url : "";

    if (e.category === "meteor-showers") {
      var m = /^(.+?)s? Meteor Shower/.exec(title);
      if (!m) return null;
      // The feed dates a shower by the morning its peak falls on (the AMS
      // convention: Geminids "Dec 14"), so the night to watch starts the
      // evening before (the night of Dec 13).
      return { kind: "meteors", line: "The " + m[1] + " meteor shower peaks", eve: day(ymd[0], ymd[1] - 1, ymd[2] - 1), url: url };
    }
    if (e.category === "oppositions") {
      var planet = title.split(" ")[0];
      // Uranus and Neptune need a telescope.
      if (!/^(Mars|Jupiter|Saturn)$/.test(planet)) return null;
      return { kind: planet.toLowerCase(), line: planet + " is at its brightest", eve: day(ymd[0], ymd[1] - 1, ymd[2]), url: url };
    }
    if (e.category === "moon-phases" && /^Full Moon/.test(title)) {
      var sup = /Supermoon/.test(title);
      var blue = /Blue Moon/.test(title);
      if (!sup && !blue) return null;
      // A timed moment: the night it falls in (noon to noon) is the night to look.
      var at = new Date(e.start);
      if (isNaN(at)) return null;
      return { kind: "moon", line: "There's a " + (blue ? (sup ? "blue supermoon" : "blue moon") : "supermoon"), eve: midnight(new Date(at - DAY / 2)), url: url };
    }
    return null;
  }

  // The first event whose night isn't over yet. It stays until 6 am the
  // morning after, so a visitor at 2 am (a meteor shower's best hour) still
  // sees it.
  function next(events, now) {
    var list = events.map(toEvent).filter(Boolean).sort(function (a, b) {
      return a.eve - b.eve;
    });
    for (var i = 0; i < list.length; i++) {
      var e = list[i].eve;
      if (now < new Date(e.getFullYear(), e.getMonth(), e.getDate() + 1, 6)) return list[i];
    }
    return null;
  }

  // The end of the sentence: "tonight" (also after midnight, until 6 am),
  // "tomorrow night", "Sunday night", then "on Dec 21".
  function when(eve, now) {
    var days = Math.round((eve - midnight(now)) / DAY);
    if (days <= 0) return "tonight";
    if (days === 1) return "tomorrow night";
    if (days < 7) return new Intl.DateTimeFormat(LOCALE, { weekday: "long" }).format(eve) + " night";
    return "on " + new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric" }).format(eve);
  }

  // A small night sky: stars, plus a meteor streak, the Moon or the planet.
  // Moving parts are transform and opacity only (.sky-* in home.css).
  var BODY = {
    meteors:
      '<g class="sky-streak"><path d="M21 3L11.5 12.5" stroke="url(#sky-orb-tail)" stroke-width="1.3" stroke-linecap="round"/><circle cx="11.5" cy="12.5" r="1.1" fill="#fff"/></g>' +
      '<g class="sky-streak sky-streak-2"><path d="M23 9L16 16" stroke="url(#sky-orb-tail)" stroke-width="1" stroke-linecap="round"/><circle cx="16" cy="16" r=".8" fill="#fff"/></g>',
    moon:
      '<circle class="sky-glow" cx="12" cy="12" r="8.6" fill="#fff4d6" opacity=".28"/>' +
      '<circle cx="12" cy="12" r="6.2" fill="#fff3cf"/><circle cx="10" cy="10.5" r="1.3" fill="#eadcb2"/><circle cx="14.2" cy="14" r=".9" fill="#eadcb2"/>',
    mars: '<circle class="sky-glow" cx="12" cy="12" r="6" fill="#ff8a5c" opacity=".3"/><circle cx="12" cy="12" r="3.4" fill="#e2683c"/>',
    jupiter:
      '<circle class="sky-glow" cx="12" cy="12" r="6.6" fill="#f3d9b1" opacity=".25"/><circle cx="12" cy="12" r="4.4" fill="#e8c9a0"/>' +
      '<path d="M7.9 11h8.2M8.3 13.6h7.4" stroke="#c29a6b" stroke-width=".9"/>',
    saturn:
      '<circle class="sky-glow" cx="12" cy="12" r="6" fill="#f2dc9b" opacity=".25"/><circle cx="12" cy="12" r="3.3" fill="#e9cf8b"/>' +
      '<ellipse cx="12" cy="12" rx="6.6" ry="1.9" fill="none" stroke="#d6bd84" stroke-width=".9" transform="rotate(-18 12 12)"/>',
  };
  // id keeps each copy's gradients apart (the badge and the card are on the page together).
  function orb(kind, id) {
    return (
      '<svg class="sky-orb" viewBox="0 0 24 24" aria-hidden="true"><defs>' +
      '<radialGradient id="sky-orb-bg" cx="35%" cy="28%" r="85%"><stop offset="0" stop-color="#3a4390"/><stop offset="1" stop-color="#0b1034"/></radialGradient>' +
      '<linearGradient id="sky-orb-tail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
      '<clipPath id="sky-orb-clip"><circle cx="12" cy="12" r="12"/></clipPath></defs>' +
      '<g clip-path="url(#sky-orb-clip)"><rect width="24" height="24" fill="url(#sky-orb-bg)"/>' +
      '<circle class="sky-twinkle" cx="5.5" cy="7" r=".7" fill="#fff"/><circle cx="17" cy="5" r=".5" fill="#fff" opacity=".8"/>' +
      '<circle class="sky-twinkle sky-twinkle-2" cx="19" cy="17.5" r=".6" fill="#fff"/><circle cx="6.5" cy="17" r=".45" fill="#fff" opacity=".7"/>' +
      BODY[kind] +
      "</g></svg>"
    ).replace(/sky-orb-/g, id + "-");
  }

  // Hands Kiddo the news: what to say, a label for screen readers, the card
  // for its panel and the badge for itself.
  function tell(ev, now) {
    var w = when(ev.eve, now);
    var sentence = ev.line + " " + w + ".";

    var badge = document.createElement("span");
    badge.className = "sky-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = orb(ev.kind, "sky-b");

    var card = document.createElement(ev.url ? "a" : "div");
    card.className = "sky-card" + (/^(tonight|tomorrow)/.test(w) ? " is-soon" : "");
    if (ev.url) {
      card.href = ev.url;
      card.target = "_blank";
      card.rel = "noopener";
    }
    // The markup is this file's own; feed-derived text goes in through textContent.
    card.innerHTML =
      orb(ev.kind, "sky-c") +
      '<span class="sky-card-text"><span class="sky-card-news"><span class="sky-card-line"></span> <b class="sky-card-when"></b>.</span>' +
      '<span class="sky-card-tip"></span></span>';
    card.querySelector(".sky-card-line").textContent = ev.line;
    card.querySelector(".sky-card-when").textContent = w;
    card.querySelector(".sky-card-tip").textContent = TIPS[ev.kind] || TIPS.planet;

    // guide.js may run before or after this, so the news waits on window and
    // the event wakes Kiddo up if it is already listening.
    function hand() {
      window.kiddoNews = { text: "Psst. " + sentence + " Look up!", label: "Sky news: " + sentence, card: card, badge: badge };
      document.dispatchEvent(new CustomEvent("kiddo:news"));
    }
    // 2s after the intro hands over, once the subhead has settled, so the
    // badge's pop is seen and nothing talks over the intro.
    function soon() {
      setTimeout(hand, 2000);
    }
    if (window.heroIntroDone) soon();
    else document.addEventListener("hero:intro-done", soon, { once: true });
  }

  // lat: whole degrees, or null when unknown (the feed then assumes north).
  function load(lat) {
    fetch(FEED + "&hemi=" + (lat < 0 ? "south" : "north") + (lat == null ? "" : "&lat=" + lat))
      .then(function (res) {
        return res.ok ? res.json() : Promise.reject(res.status);
      })
      .then(function (json) {
        var now = new Date();
        var ev = json && Array.isArray(json.events) ? next(json.events, now) : null;
        if (ev) tell(ev, now);
      })
      .catch(function () {
        // No news (see the top comment).
      });
  }

  // The feed needs the latitude to drop showers whose radiant never clears
  // the horizon (hemisphere alone kept the Quadrantids for Sydney). Only
  // whole degrees are sent (about 110 km), never the coordinates; the
  // location is the one geo-locate.js already resolves for the dock.
  if (typeof window.resolveVisitorLocation === "function") {
    window.resolveVisitorLocation(function (loc) {
      load(loc && typeof loc.lat === "number" ? Math.round(loc.lat) : null);
    });
  } else {
    load(null);
  }
})();
