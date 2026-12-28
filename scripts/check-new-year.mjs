// Checks the New Year countdown's clock. Run: node scripts/check-new-year.mjs
import assert from "node:assert/strict";
import { newYear, split } from "../assets/js/newyear/time.js";
import { midnightIn, cultureFor } from "../assets/js/newyear/culture.js";

const at = (...d) => new Date(...d).getTime();
for (const zone of ["Asia/Kolkata", "America/New_York", "Pacific/Kiritimati", "Australia/Sydney", "Asia/Kathmandu"]) {
  process.env.TZ = zone; new Date().getTimezoneOffset();
  assert.deepEqual(newYear(at(2026, 11, 26)), { year: 2027, at: at(2027, 0, 1) }, zone);
  assert.equal(newYear(at(2026, 11, 31, 23, 59, 59)).at - at(2026, 11, 31, 23, 59, 59), 1000, zone);
  assert.equal(newYear(at(2027, 0, 1, 23, 59)).year, 2027, zone + ": the party lasts all of Jan 1");
  assert.equal(newYear(at(2027, 0, 2)).year, 2028, zone + ": then it counts to the next one");
  assert.equal(newYear(at(2026, 11, 31)).at, midnightIn(zone, 2027), zone + ": the city list agrees with the device clock");
}
assert.deepEqual(split(90061000), { total: 90061, days: 1, hours: 1, minutes: 1, seconds: 1 });
assert.equal(split(1).total, 1); assert.equal(split(-5).total, 0);
for (const [country, state, tag] of [["IN", "GJ", "gu"], ["IN", "", "hi"], ["IN", "TN", "ta"], ["JP", "", "ja"], ["GB", "", "en"], ["", "", "en"], [undefined, undefined, "en"]]) assert.equal(cultureFor(country, state).tag, tag);
console.log("New Year clock: all good");
