// World news, told by Kiddo (assets/js/guide.js): the next thing worth knowing
// about where the visitor is. It began as sky news ("we are going to have [a]
// meteor shower on 13th Dec night in India, it will be cool if someone opens
// my site and they find this interesting live future event news in [a] very
// simple way") and grew on request: "it should be all world meaningful events
// based on user location".
//
// Where it shows: on Kiddo, homepage only. Kiddo wears a small badge while
// there is news, says it once per session after its hello, and keeps a card
// at the top of its open panel. The styles are .sky-* in home.css.
//
// What it knows, and how the place decides:
// - Holidays and festivals: the visitor's country, from files a daily workflow
//   makes (scripts/fetch-holidays.js).
// - New Year and clock changes: the visitor's time zone, no data needed.
// - Solar eclipses: worked out for the visitor's own coordinates, on the page.
// - Meteor showers, supermoons and blue moons, Mars, Jupiter and Saturn at
//   their brightest, solstices and equinoxes: Space Calendar
//   (github.com/lkorth/space-calendar, MIT), a free JSON feed with no key,
//   regenerated monthly from JPL, NASA and American Meteor Society data.
// Left out on purpose: disasters, politics and breaking news.
//
// Each source fails silent and on its own.
(function () {
  if (!window.fetch) return;

  var FEED = "https://space-calendar.lukekorth.com/feed.json?c=meteor-showers,moon-phases,oppositions,solstices-equinoxes";
  // The workflow's own branch first (see holidays.yml), then the copy bundled with the site.
  var HOLIDAYS = ["https://raw.githubusercontent.com/1mcreative/personal-site/holidays-data/", "/assets/data/holidays/"];
  // Same list as CALENDARS in scripts/fetch-holidays.js.
  var COUNTRIES = "AE AR AT AU BD BE BH BR CA CH CL CN CO CZ DE DK EG ES FI FR GB GH GR HK HU ID IE IL IN IT JP KE KR KW LK MX MY NG NL NO NZ OM PE PH PL PT QA RO RU SA SE SG TH TR TW US VN ZA".split(" ");
  var DAY = 864e5;
  // How much each kind matters: one point is worth being one day sooner.
  var WEIGHT = { eclipse: 4, newyear: 3, holiday: 2, clocks: 2, festival: 1, sky: 1, season: 0 };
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
  function fmt(opts, t) {
    return new Intl.DateTimeFormat(LOCALE, opts).format(t);
  }
  function clock(t) {
    return fmt({ hour: "numeric", minute: "2-digit" }, t);
  }

  // Something you watch at night: it stays until 6 am the morning after, so a
  // visitor at 2 am (a meteor shower's best hour) still sees it.
  function night(kind, line, eve, url) {
    return { kind: kind, line: line, day: eve, end: new Date(eve.getFullYear(), eve.getMonth(), eve.getDate() + 1, 6), night: true, weight: WEIGHT.sky, tip: TIPS[kind] || TIPS.planet, url: url };
  }
  // Something that is a whole day.
  function daytime(kind, line, date, weight, tip, url) {
    return { kind: kind, line: line, day: date, end: day(date.getFullYear(), date.getMonth(), date.getDate() + 1), weight: weight, tip: tip, url: url };
  }

  // One feed entry as an event on the visitor's own calendar.
  function fromFeed(e, lat) {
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
      return night("meteors", "The " + m[1] + " meteor shower peaks", day(ymd[0], ymd[1] - 1, ymd[2] - 1), url);
    }
    if (e.category === "oppositions") {
      var planet = title.split(" ")[0];
      // Uranus and Neptune need a telescope.
      if (!/^(Mars|Jupiter|Saturn)$/.test(planet)) return null;
      return night(planet.toLowerCase(), planet + " is at its brightest", day(ymd[0], ymd[1] - 1, ymd[2]), url);
    }
    if (e.category === "moon-phases" && /^Full Moon/.test(title)) {
      var sup = /Supermoon/.test(title);
      var blue = /Blue Moon/.test(title);
      if (!sup && !blue) return null;
      // A timed moment: the night it falls in (noon to noon) is the night to look.
      var at = new Date(e.start);
      if (isNaN(at)) return null;
      return night("moon", "There's a " + (blue ? (sup ? "blue supermoon" : "blue moon") : "supermoon"), midnight(new Date(at - DAY / 2)), url);
    }
    // Which day is the longest depends on the hemisphere, so an unknown place gets neither.
    if (e.category === "solstices-equinoxes" && lat != null) {
      var t = new Date(e.start);
      var s = /^(March|June|September|December)/.exec(title);
      if (!s || isNaN(t)) return null;
      var south = lat < 0;
      var i = ["March", "June", "September", "December"].indexOf(s[1]);
      var line = i % 2 ? "The " + ((i === 1) !== south ? "longest" : "shortest") + " day of the year is" : "Day and night are almost equal";
      // Four seasons only make sense outside the tropics.
      var tip = Math.abs(lat) < 23.5 ? "" : ["Spring", "Summer", "Autumn", "Winter"][(i + (south ? 2 : 0)) % 4] + " begins. ";
      tip += "The Sun is right above the " + ["equator", "Tropic of Cancer", "equator", "Tropic of Capricorn"][i] + ".";
      return daytime("sun", line, midnight(t), WEIGHT.season, tip, url);
    }
    return null;
  }

  function newYear(now) {
    var y = now.getFullYear();
    // Kiribati's Line Islands are 14 hours ahead of UTC, the first to get there.
    var first = "Kiribati gets to " + (y + 1) + " first, at " + clock(new Date(Date.UTC(y, 11, 31, 10))) + " your time.";
    return [
      daytime("newyear", "New Year's Day is", day(y, 0, 1), WEIGHT.newyear, "Midnight takes 26 hours to get around the whole world."),
      daytime("newyear", "New Year's Eve is", day(y, 11, 31), WEIGHT.newyear, first),
    ];
  }

  // The next day in the visitor's time zone that isn't 24 hours long.
  function clocks(now) {
    for (var i = 0; i < 60; i++) {
      var d = day(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var diff = d.getTimezoneOffset() - day(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTimezoneOffset();
      if (diff) return [daytime("clocks", "Clocks go " + (diff > 0 ? "forward" : "back"), d, WEIGHT.clocks, "Phones change by themselves. Wall clocks need your help.")];
    }
    return [];
  }

  function holidays(list, country) {
    var where = country;
    try {
      where = new Intl.DisplayNames("en", { type: "region", style: "short" }).of(country);
    } catch (err) {}
    if (/^(US|UK|United|Netherlands|Philippines)/.test(where)) where = "the " + where;
    return list.map(function (h) {
      var ymd = String(h.d).split("-").map(Number);
      // Moon-sighted dates are a forecast until the night before.
      var tip = h.t ? "It depends on the Moon, so the date can move by a day." : (h.o ? "Celebrated in " : "A public holiday in ") + where + ".";
      return daytime("holiday", h.n + (h.t ? " is expected" : " is"), day(ymd[0], ymd[1] - 1, ymd[2]), h.o ? WEIGHT.festival : WEIGHT.holiday, tip);
    });
  }

  // Solar eclipses, from NASA's Besselian elements (eclipse.gsfc.nasa.gov, Fred
  // Espenak): the reference time, then x and y of the Moon's shadow as cubics
  // in hours, the Sun's declination, its Greenwich hour angle (with delta T
  // already taken out) and the two shadow radii.
  // shortcut: ends in 2030, add the next rows from the same site before then.
  var ECLIPSES = [
    ["2027-02-06T15:58:48Z", .11174, .46648, -.00003, 0, -.27328, .20318, .0001, 0, -15.54794, .01238, 56.19391, .57193, .02566],
    ["2027-08-02T09:58:48Z", -.01964, .54471, -.00004, -.00001, .16006, -.21116, -.00012, 0, 17.76247, -.01018, 328.12292, .5306, -.01546],
    ["2028-01-26T14:58:48Z", -.20523, .47427, -.00004, -.00001, .34028, .17386, .0001, 0, -18.72825, .01007, 41.59079, .57412, .02784],
    ["2028-07-22T02:58:48Z", -.1543, .54499, -.00002, -.00001, -.58638, -.17461, -.0001, 0, 20.18231, -.00797, 223.07742, .53524, -.01085],
    ["2029-01-14T16:58:48Z", -.40735, .50816, -.00004, -.00001, .98105, .14553, .00009, 0, -21.16301, .00724, 72.39123, .56266, .01645],
    ["2029-06-12T03:58:48Z", -.01073, .52476, .00001, -.00001, 1.29541, -.01764, -.00021, 0, 23.15931, .00259, 239.73346, .55666, .01047],
    ["2029-07-11T15:58:48Z", -.13721, .52526, -.00001, -.00001, -1.42712, -.12804, -.00008, 0, 22.00245, -.00542, 58.30008, .54875, .0026],
    ["2029-12-05T14:58:48Z", -.06375, .57663, 0, -.00001, -1.05971, -.01402, .00023, 0, -22.44545, -.00505, 47.00695, .54064, -.00547],
    ["2030-06-01T05:58:43Z", -.26935, .50564, .00002, -.00001, .55198, .02101, -.00016, 0, 22.0613, .00558, 270.21862, .56615, .01991],
    ["2030-11-25T06:58:43Z", .0442, .57877, .00002, -.00001, -.39273, -.05519, .00017, 0, -20.761, -.00799, 287.9516, .53821, -.00789],
  ];
  var RAD = Math.PI / 180;

  // How much of the Sun is covered at one place and time, 0 to 1.
  function covered(e, hours, lat, lon) {
    function cubic(i) {
      return e[i] + hours * (e[i + 1] + hours * (e[i + 2] + hours * e[i + 3]));
    }
    var u = Math.atan(0.99664719 * Math.tan(lat * RAD)); // the Earth is a little flat
    var sin = 0.99664719 * Math.sin(u), cos = Math.cos(u);
    var d = (e[9] + e[10] * hours) * RAD;
    var h = (e[11] + 15.002 * hours + lon) * RAD;
    var up = sin * Math.sin(d) + cos * Math.cos(d) * Math.cos(h);
    if (up <= 0) return 0; // the Sun is below the horizon
    var off = Math.hypot(cubic(1) - cos * Math.sin(h), cubic(5) - (sin * Math.cos(d) - cos * Math.sin(d) * Math.cos(h)));
    var pen = e[12] - up * 0.0047, umb = e[13] - up * 0.0047;
    // Two overlapping circles: the Sun has radius 1, the Moon r, s apart.
    var r = (pen - umb) / (pen + umb), s = (2 * off) / (pen + umb);
    if (s >= 1 + r) return 0;
    if (s <= Math.abs(1 - r)) return Math.min(1, r * r);
    var a = Math.acos((s * s + 1 - r * r) / (2 * s)), b = Math.acos((s * s + r * r - 1) / (2 * s * r));
    return (a - Math.sin(2 * a) / 2 + r * r * (b - Math.sin(2 * b) / 2)) / Math.PI;
  }

  function eclipses(loc) {
    return ECLIPSES.map(function (e) {
      var t0 = Date.parse(e[0]), best = 0, at, last;
      for (var m = -210; m <= 210; m += 2) {
        var c = covered(e, m / 60, loc.lat, loc.lon);
        if (c) last = t0 + m * 6e4;
        if (c > best) { best = c; at = new Date(last); }
      }
      if (best < 0.03) return null; // nobody would notice
      var amount = best > 0.975 ? "Nearly all" : "About " + Math.round(best * 20) * 5 + "%";
      var ev = daytime("eclipse", "A solar eclipse crosses your sky", midnight(at), WEIGHT.eclipse,
        amount + " of the Sun gets covered, most around " + clock(at) + ". Never look without eclipse glasses.",
        "https://science.nasa.gov/eclipses/safety/");
      ev.end = new Date(last);
      return ev;
    }).filter(Boolean);
  }

  // The one to tell: soonest first, but a bigger event may jump a few days.
  function pick(list, now) {
    var today = midnight(now), best = null, top = -Infinity;
    list.forEach(function (e) {
      if (now >= e.end) return;
      var score = e.weight - Math.max(0, Math.round((e.day - today) / DAY));
      if (score > top) { top = score; best = e; }
    });
    return best;
  }

  // The end of the sentence: "tonight" (also after midnight, until 6 am),
  // "tomorrow night", "Sunday night", then "on Dec 21". Whole days read
  // "today", "tomorrow", "on Sunday".
  function when(e, now) {
    var days = Math.round((e.day - midnight(now)) / DAY);
    if (days <= 0) return e.night ? "tonight" : "today";
    if (days === 1) return e.night ? "tomorrow night" : "tomorrow";
    var weekday = fmt({ weekday: "long" }, e.day);
    // Not "Good Friday is on Friday".
    if (days < 7 && e.line.indexOf(weekday) < 0) return e.night ? weekday + " night" : "on " + weekday;
    return "on " + fmt({ month: "short", day: "numeric" }, e.day);
  }

  // A small night sky: stars, plus the event itself.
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
    eclipse:
      '<circle class="sky-glow" cx="12" cy="12" r="7.6" fill="#ffd98a" opacity=".35"/><circle cx="12" cy="12" r="5.6" fill="#ffc861"/><circle cx="13.6" cy="11" r="5.2" fill="#0b1034"/>',
    sun:
      '<circle class="sky-glow" cx="12" cy="14" r="7" fill="#ffc861" opacity=".3"/><circle cx="12" cy="14" r="4.4" fill="#ffc861"/><path d="M0 15h24v9H0z" fill="#1b2468"/>',
    newyear:
      '<g class="sky-glow" stroke-width="1.3" stroke-linecap="round"><path d="M12 8.6V5M12 15.4V19M8.6 12H5M15.4 12H19" stroke="#ffc861"/><path d="M9.6 9.6L7 7M14.4 9.6L17 7M9.6 14.4L7 17M14.4 14.4L17 17" stroke="#9fd0ff"/></g><circle cx="12" cy="12" r="1.2" fill="#fff"/>',
    holiday:
      '<rect x="6.2" y="7" width="11.6" height="11" rx="2" fill="#fff"/><path d="M6.2 10.4V9a2 2 0 0 1 2-2h7.6a2 2 0 0 1 2 2v1.4z" fill="#ffc861"/><path d="M9.3 5.6v2.6M14.7 5.6v2.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><circle class="sky-glow" cx="12" cy="14.1" r="1.7" fill="#2b3a9e"/>',
    clocks:
      '<circle cx="12" cy="12" r="6.4" fill="#fff"/><path d="M12 8v4l2.8 1.8" fill="none" stroke="#1b2468" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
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
    var w = when(ev, now);
    var sentence = ev.line + " " + w + ".";

    var badge = document.createElement("span");
    badge.className = "sky-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = orb(ev.kind, "sky-b");

    var card = document.createElement(ev.url ? "a" : "div");
    card.className = "sky-card" + (/^(today|tonight|tomorrow)/.test(w) ? " is-soon" : "");
    if (ev.url) {
      card.href = ev.url;
      card.target = "_blank";
      card.rel = "noopener";
    }
    // The markup is this file's own; text from the data goes in through textContent.
    card.innerHTML =
      orb(ev.kind, "sky-c") +
      '<span class="sky-card-text"><span class="sky-card-news"><span class="sky-card-line"></span> <b class="sky-card-when"></b>.</span>' +
      '<span class="sky-card-tip"></span></span>';
    card.querySelector(".sky-card-line").textContent = ev.line;
    card.querySelector(".sky-card-when").textContent = w;
    card.querySelector(".sky-card-tip").textContent = ev.tip;

    // guide.js may run before or after this, so the news waits on window and
    // the event wakes Kiddo up if it is already listening.
    function hand() {
      window.kiddoNews = { text: "Psst. " + sentence + (ev.night ? " Look up!" : ""), label: "News: " + sentence, card: card, badge: badge };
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

  function json(url) {
    return fetch(url).then(function (res) {
      return res.ok ? res.json() : Promise.reject(res.status);
    });
  }

  // The visitor's country. Exact coordinates come without one, so then the
  // time zone decides (Asia/Kolkata is only India's).
  function countryOf(loc) {
    if (loc && loc.countryCode) return loc.countryCode;
    try {
      var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return COUNTRIES.find(function (c) {
        var l = new Intl.Locale("und-" + c);
        return (l.getTimeZones ? l.getTimeZones() : l.timeZones).indexOf(zone) >= 0;
      });
    } catch (err) {}
  }

  function load(loc) {
    // The feed needs the latitude to drop showers whose radiant never clears
    // the horizon (hemisphere alone kept the Quadrantids for Sydney). Only
    // whole degrees are sent (about 110 km), never the coordinates; when
    // unknown the feed assumes north.
    var known = loc && typeof loc.lat === "number";
    var lat = known ? Math.round(loc.lat) : null;
    var feed = json(FEED + "&hemi=" + (lat < 0 ? "south" : "north") + (known ? "&lat=" + lat : ""))
      .then(function (data) {
        return data.events.map(function (e) { return fromFeed(e, lat); }).filter(Boolean);
      })
      .catch(function () { return []; });

    var country = countryOf(loc);
    var days = COUNTRIES.indexOf(country) < 0 ? [] : json(HOLIDAYS[0] + country + ".json")
      .catch(function () { return json(HOLIDAYS[1] + country + ".json"); })
      .then(function (list) { return holidays(list, country); })
      .catch(function () { return []; });

    Promise.all([feed, days]).then(function (got) {
      var now = new Date();
      var ev = pick((known ? eclipses(loc) : []).concat(newYear(now), clocks(now), got[1], got[0]), now);
      if (ev) tell(ev, now);
    });
  }

  // The location geo-locate.js already resolves for the dock (it never asks).
  if (typeof window.resolveVisitorLocation === "function") window.resolveVisitorLocation(load);
  else load(null);
})();
