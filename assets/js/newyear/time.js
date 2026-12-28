// The exact moment of the visitor's next New Year, and a clock that can be trusted.
// Midnight is the device's own time zone. A device clock that is wrong would
// make the countdown wrong, so it is compared once with this site's server.
let offset = 0;

export const now = () => Date.now() + offset;

export async function syncClock() {
  try {
    const sent = Date.now();
    const res = await fetch("/robots.txt?t=" + sent, { method: "HEAD", cache: "no-store" });
    const got = Date.now();
    // The header only has whole seconds, so on average it is half a second old.
    const server = Date.parse(res.headers.get("date")) + 500;
    const diff = server - (sent + got) / 2;
    // Phones and computers set by the network are better than this estimate;
    // only step in when the device is clearly off.
    if (Math.abs(diff) > 2000 + (got - sent)) offset = diff;
  } catch (e) {}
  return offset;
}

// Through Jan 1 the answer is the midnight that just passed, so the party stays on.
export function newYear(t = now()) {
  const d = new Date(t);
  const party = d.getMonth() === 0 && d.getDate() === 1;
  const year = d.getFullYear() + (party ? 0 : 1);
  return { year, at: new Date(year, 0, 1).getTime() };
}

export function split(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { total: s, days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}
