// Self-check for Kiddo's news: runs the real assets/js/sky-event.js with a
// pinned clock, time zone and place, and compares what Kiddo would say.
// Run: node scripts/check-kiddo-news.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const assert = require("assert");

const root = path.join(__dirname, "..");
const code = fs.readFileSync(path.join(root, "assets/js/sky-event.js"), "utf8");
// A fixed feed and holiday list, so the check doesn't need the network or go stale.
const FEED = [
  { category: "meteor-showers", title: "Quadrantids Meteor Shower", start: "2027-01-04" },
  { category: "solstices-equinoxes", title: "March Equinox", start: "2027-03-20T20:25:00Z" },
  { category: "solstices-equinoxes", title: "June Solstice", start: "2027-06-21T14:11:00Z" },
];
const DAYS = {
  IN: [{ d: "2027-01-26", n: "Republic Day" }, { d: "2027-03-10", n: "Eid al-Fitr", t: 1 }, { d: "2027-03-26", n: "Good Friday" }],
  US: [{ d: "2027-07-04", n: "Independence Day" }],
};

function news(now, zone, loc, broken) {
  process.env.TZ = zone;
  return new Promise((resolve) => {
    const el = () => {
      const kids = {};
      return { setAttribute() {}, querySelector: (q) => (kids[q] = kids[q] || {}), kids };
    };
    const at = Date.parse(now);
    class Clock extends Date {
      constructor(...a) { a.length ? super(...a) : super(at); }
    }
    const window = { heroIntroDone: true, resolveVisitorLocation: (cb) => cb(loc) };
    const fetch = async (url) => {
      if (broken) throw new Error("offline");
      if (/feed\.json/.test(url)) return { ok: true, json: async () => ({ events: FEED }) };
      if (/githubusercontent/.test(url)) return { ok: false, status: 404 };
      return { ok: true, json: async () => DAYS[url.slice(-7, -5)] };
    };
    window.fetch = fetch;
    vm.runInNewContext(code, {
      window, fetch, Date: Clock, Intl, Promise, Math, navigator: { language: "en-US" }, setTimeout: (f) => f(),
      CustomEvent: class {},
      document: { createElement: el, addEventListener() {}, dispatchEvent() { resolve(window.kiddoNews.text + " | " + window.kiddoNews.card.kids[".sky-card-tip"].textContent); } },
    });
  });
}

const MUMBAI = { lat: 19.08, lon: 72.88, countryCode: "IN" };
const NYC = { lat: 40.71, lon: -74.01, countryCode: "US" };
const cases = [
  ["2026-12-28T06:00Z", "Asia/Kolkata", MUMBAI, /^Psst\. New Year's Eve is on Thursday\. \| Kiribati gets to 2027 first, at 3:30\sPM/],
  ["2027-01-01T06:00Z", "Asia/Kolkata", MUMBAI, /New Year's Day is today/],
  ["2027-01-03T20:30Z", "Asia/Kolkata", MUMBAI, /Quadrantid meteor shower peaks tonight\. Look up!/], // 2 am on the 4th
  ["2027-01-25T06:00Z", "Asia/Kolkata", MUMBAI, /Republic Day is tomorrow\. \| A public holiday in India\./],
  ["2027-01-25T06:00Z", "Asia/Kolkata", { lat: 19, lon: 73, countryCode: null }, /Republic Day is tomorrow/], // country from the time zone
  ["2027-03-08T06:00Z", "Asia/Kolkata", MUMBAI, /Eid al-Fitr is expected on Wednesday\. \| It depends on the Moon/],
  ["2027-03-24T06:00Z", "Asia/Kolkata", MUMBAI, /Good Friday is on Mar 26/],
  ["2027-03-13T17:00Z", "America/New_York", NYC, /Clocks go forward tomorrow/],
  ["2027-11-07T17:00Z", "America/New_York", NYC, /Clocks go back today/],
  ["2027-06-21T17:00Z", "America/New_York", NYC, /The longest day of the year is today\. \| Summer begins\./],
  ["2027-06-21T17:00Z", "Australia/Sydney", { lat: -33.87, lon: 151.21, countryCode: "ZZ" }, /The shortest day of the year is today\. \| Winter begins\./],
  ["2027-08-02T06:00Z", "Asia/Kolkata", MUMBAI, /A solar eclipse crosses your sky today\. \| About 30% of the Sun gets covered, most around 4:4\d\sPM/], // timeanddate.com: 4:41 PM, magnitude 0.432 (32% of the disc)
  ["2027-08-02T06:00Z", "Africa/Cairo", { lat: 25.69, lon: 32.64, countryCode: "ZZ" }, /Nearly all of the Sun/], // Luxor, total
  ["2027-08-02T06:00Z", "America/New_York", NYC, /^(?!.*eclipse)/], // not visible there
  ["2027-06-21T01:00Z", "Australia/Sydney", null, /^(?!.*longest)/], // place unknown: don't guess the hemisphere
  ["2026-12-31T06:00Z", "UTC", null, /New Year's Eve is today/, true], // offline, no location
];

(async () => {
  for (const [now, zone, loc, want, broken] of cases) {
    const got = await news(now, zone, loc, broken);
    console.log(now, zone, "->", got);
    assert.match(got, want);
  }
  const { parse } = require("./fetch-holidays.js");
  const ics = (rows) => rows.map(([d, n, about]) => `BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:${d}\r\nSUMMARY:${n}\r\nDESCRIPTION:${about}\r\nEND:VEVENT\r\n`).join("");
  assert.deepEqual(parse(ics([
    ["20270310", "Ramzan Id (tentative)", "Public holiday\\nDate is tentative and may change."],
    ["20270101", "New Year's Day", "Public holiday"],
    ["20270904", "Ganesh Chaturthi", "Observance"],
    ["20270905", "Some Observance", "Observance"],
    ["20270705", "Independence Day (substitute)", "Public holiday"],
  ]), "2027-01-01", "2027-12-31"), [{ d: "2027-03-10", n: "Eid al-Fitr", t: 1 }, { d: "2027-09-04", n: "Ganesh Chaturthi", o: 1 }]);
  // The page and the script must know the same countries.
  const list = code.match(/COUNTRIES = "([^"]+)"/)[1];
  const files = fs.readdirSync(path.join(root, "assets/data/holidays")).map((f) => f.slice(0, 2)).sort().join(" ");
  assert.equal(list, files);
  console.log("ok");
})();
