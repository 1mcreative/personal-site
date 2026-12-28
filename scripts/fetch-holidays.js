// Writes assets/data/holidays/<country>.json, the next year or so of public
// holidays and big festivals, for Kiddo's news on the homepage
// (assets/js/sky-event.js). Source: Google's public holiday calendars, which
// are free, need no key and date lunar festivals (Holi, Diwali, Eid), but send
// no CORS header, so a browser can't read them. The workflow holidays.yml runs
// this daily; tentative dates move when the Moon is sighted.
//
// Each entry: d date, n name, t 1 if the date is tentative, o 1 if it is
// widely celebrated but not a day off.
const fs = require("fs");
const path = require("path");

const OUT = path.join(__dirname, "..", "assets", "data", "holidays");
const DAYS_AHEAD = 400;

// Country code -> Google's calendar name. No Ukraine: its public holidays are suspended.
const CALENDARS = {
  AE: "ae", AR: "ar", AT: "austrian", AU: "australian", BD: "bd", BE: "be", BH: "bh", BR: "brazilian",
  CA: "canadian", CH: "ch", CL: "cl", CN: "china", CO: "co", CZ: "czech", DE: "german", DK: "danish",
  EG: "eg", ES: "spain", FI: "finnish", FR: "french", GB: "uk", GH: "gh", GR: "greek", HK: "hong_kong",
  HU: "hungarian", ID: "indonesian", IE: "irish", IL: "jewish", IN: "indian", IT: "italian", JP: "japanese",
  KE: "ke", KR: "south_korea", KW: "kw", LK: "lk", MX: "mexican", MY: "malaysia", NG: "ng", NL: "dutch",
  NO: "norwegian", NZ: "new_zealand", OM: "om", PE: "pe", PH: "philippines", PL: "polish", PT: "portuguese",
  QA: "qa", RO: "romanian", RU: "russian", SA: "saudiarabian", SE: "swedish", SG: "singapore", TH: "th",
  TR: "turkish", TW: "taiwan", US: "usa", VN: "vietnamese", ZA: "sa",
};

// Not a day of its own: extra days off, stand-ins and half days.
const SKIP = /substitute|observed|suspended|half-day|joint|day off|day after|weekday after|\bday [2-9]|(second|third|fourth|2nd) .*(day|holiday|new year)|\((until|from) /i;
// Not a day off, but too big to leave out.
const ALSO = /^(Pongal|Makar Sankranti|Raksha Bandhan|Ganesh Chaturthi|Onam|Lunar New Year|Chinese New Year|Halloween|Diwali)\b/i;
// New Year is the same everywhere, so sky-event.js has it built in.
const NEW_YEAR = /^(International )?New Year('s (Day|Eve))?$/;
const RENAME = { "Ramzan Id": "Eid al-Fitr", Civic: "Civic Holiday" };

function parse(ics, from, to) {
  const events = ics.replace(/\r/g, "").replace(/\n[ \t]/g, "").split("BEGIN:VEVENT").slice(1);
  return events
    .map((e) => {
      const get = (key) => (e.match(new RegExp("\\n" + key + "[^:\\n]*:(.*)")) || [])[1] || "";
      const raw = get("SUMMARY").replace(/\\(.)/g, "$1").replace(/’/g, "'").trim();
      const about = get("DESCRIPTION").replace(/\\n/g, "\n").replace(/\\(.)/g, "$1").split("\n")[0];
      const ymd = get("DTSTART").match(/^(\d{4})(\d\d)(\d\d)$/);
      if (!raw || !ymd || SKIP.test(raw)) return null;
      const d = ymd.slice(1).join("-");
      if (d < from || d > to) return null;
      // "Public holiday in X, Y, ...": only when most of the country has it.
      const off = about === "Public holiday" || (/^Public holiday in /.test(about) && about.split(",").length >= 8);
      let n = raw.replace(/\s*\([^)]*\)/g, "").split(/\s*\/\s*/)[0].trim();
      if (/holiday$/i.test(n) && !/bank holiday$/i.test(n)) return null;
      if (!off && !ALSO.test(n)) return null;
      if (NEW_YEAR.test(n)) return null;
      n = RENAME[n] || n;
      return { d, n, ...(/tentative/i.test(raw) && { t: 1 }), ...(!off && { o: 1 }) };
    })
    .filter(Boolean)
    // Same day: a day off first, then a certain date.
    .sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : (a.o || 0) - (b.o || 0) || (a.t || 0) - (b.t || 0)))
    // The same name again within a week is an extra day off for it.
    .filter((h, i, all) => !all.slice(0, i).some((p) => p.n === h.n && Date.parse(h.d) - Date.parse(p.d) < 7 * 864e5));
}

async function main() {
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const from = iso(Date.now() - 864e5);
  const to = iso(Date.now() + DAYS_AHEAD * 864e5);
  fs.mkdirSync(OUT, { recursive: true });

  const codes = Object.keys(CALENDARS);
  const failed = [];
  await Promise.all(codes.map(async (code) => {
    try {
      const id = encodeURIComponent("en." + CALENDARS[code] + "#holiday@group.v.calendar.google.com");
      const res = await fetch("https://calendar.google.com/calendar/ical/" + id + "/public/basic.ics", { signal: AbortSignal.timeout(30000) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const list = parse(await res.text(), from, to);
      if (!list.length) throw new Error("no holidays found");
      fs.writeFileSync(path.join(OUT, code + ".json"), "[\n" + list.map((h) => JSON.stringify(h)).join(",\n") + "\n]\n");
    } catch (err) {
      failed.push(code); // the copy committed with the site stays
      console.warn(`::warning::${code}: ${err.message}`);
    }
  }));
  console.log(`${codes.length - failed.length} of ${codes.length} countries updated`);
  if (failed.length > codes.length / 2) process.exit(1);
}

if (require.main === module) main();
module.exports = { parse };
