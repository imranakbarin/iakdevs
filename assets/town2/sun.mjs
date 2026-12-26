// New Toy Town: the real sun and the real clock of a place on Earth. Pure (no THREE, no DOM).
const RAD = Math.PI / 180, wrap = (v, m) => ((v % m) + m) % m;

// What the wall clock says in a time zone: hour (with minutes as a fraction), weekday (Monday is 0) and the calendar date.
export function clockIn(tz, date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'}).formatToParts(date).map(x => [x.type, +x.value]));
  const utc = Date.UTC(p.year, p.month - 1, p.day);
  return {hour: p.hour + p.minute / 60 + p.second / 3600, weekday: (new Date(utc).getUTCDay() + 6) % 7, month: p.month - 1, dayNo: Math.round(utc / 864e5), offset: Math.round((utc + (p.hour * 3600 + p.minute * 60 + p.second) * 1000 - Math.floor(date.getTime() / 1000) * 1000) / 6e4) / 60};
}

// Sunrise and sunset by the local clock (NOAA's short formula, good to a couple of minutes). In polar summer or winter there is neither: `polar` is then 'day' or 'night'.
export function sunTimes(lat, lon, tz, date = new Date()) {
  const c = clockIn(tz, date), g = 2 * Math.PI / 365.2422 * (c.dayNo - Date.UTC(new Date(c.dayNo * 864e5).getUTCFullYear(), 0, 1) / 864e5 + .5 - lon / 360);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const noon = 12 - lon / 15 - eq / 60 + c.offset, x = (Math.cos(90.833 * RAD) - Math.sin(lat * RAD) * Math.sin(dec)) / (Math.cos(lat * RAD) * Math.cos(dec));
  if (x > 1) return {polar: 'night', noon}; if (x < -1) return {polar: 'day', noon};
  const half = Math.acos(x) / RAD / 15; return {rise: wrap(noon - half, 24), set: wrap(noon + half, 24), noon, half};
}

// The town's sky (sky.mjs) knows one day: dawn at 5.2, dusk at 19.2. This bends the real day onto it, so a London winter afternoon is dusk at four and a Reykjavik June night never gets dark.
export const DAWN = 5.2, DUSK = 19.2;
export function lightHour(hour, sun) {
  if (sun.polar) { const off = wrap(hour - sun.noon + 12, 24) - 12; return sun.polar === 'day' ? 12.2 + off / 12 * 5.6 : Math.abs(off) < 1.5 ? 19.6 : 23; }   // (polar night: a blue twilight around noon)
  const since = wrap(hour - sun.rise, 24), day = sun.half * 2;
  if (since <= day) return DAWN + since / day * (DUSK - DAWN);
  const into = since - day, night = 24 - day, dusk = Math.min(2.4, night / 2); if (into < dusk) return DUSK + into / dusk * (22 - DUSK);   // dusk and dawn last about as long as they do outside
  if (night - into < 1.2) return DAWN - (night - into) * .6; return wrap(22 + (into - dusk) / Math.max(.1, night - dusk - 1.2) * (24 - 22 + DAWN - .72), 24);
}
