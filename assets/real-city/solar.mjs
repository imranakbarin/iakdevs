// Real city: where the sun stands and what kind of light that is. Pure (no THREE, no DOM).
const RAD = Math.PI / 180;
// The sun over a place at a moment: altitude and azimuth in radians (azimuth clockwise from north), and a unit vector (x east, y up, z south).
export function sunAt(lat, lon, date) {
  const n = date.getTime() / 864e5 + 2440587.5 - 2451545, g = (357.528 + .9856003 * n) * RAD, L = 280.46 + .9856474 * n, l = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = (23.439 - 4e-7 * n) * RAD;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), gmst = (18.697374558 + 24.06570982441908 * n) * 15 * RAD, H = gmst + lon * RAD - ra, f = lat * RAD;
  const alt = Math.asin(Math.sin(f) * Math.sin(dec) + Math.cos(f) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(f) - Math.sin(f) * Math.cos(H));
  return {alt, az: (az + Math.PI * 2) % (Math.PI * 2), dir: [Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt)]};
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// How the place is lit: day (0..1), night (lamps on: 0..1), how much of the sun gets through the cloud, how far one can see (metres), and how wet the ground is.
export function lightOf(sun, weather) {
  const w = weather || {cloud: .5, rain: 0, fog: 0, snow: false}, a = sun.alt / RAD, day = smooth(-7, 4, a), cloud = Math.max(w.cloud || 0, w.rain ? .9 : 0);
  return {day, night: 1 - smooth(-5, 1.5, a), sun: smooth(-.8, 3, a) * (1 - smooth(.45, .92, cloud)), cloud, view: w.fog ? 260 : w.rain ? 5200 - 3000 * w.rain : 17000 - 9500 * cloud, wet: w.rain ? Math.min(1, .45 + w.rain * .6) : 0, rain: w.rain || 0, snow: !!w.snow, lying: !!w.lying};
}
