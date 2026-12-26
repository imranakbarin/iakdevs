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
// Sunlight scattered in the air, summed up for one direction (sky.mjs does the same for the whole sky): for what is the same all over the sky: the colour straight up, and what is left of the sunlight itself.
export function scatter(d, s) {
  const R = 6371e3, A = 6451e3, bR = [5.8e-6, 13.5e-6, 33.1e-6], bM = 9e-6, o = [0, R + 40, 0], end = (o, d, r) => { const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2], q = b * b - (o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - r * r); return q < 0 ? -1 : -b + Math.sqrt(q); }, st = end(o, d, A) / 20; let oR = 0, oM = 0; const sR = [0, 0, 0], sM = [0, 0, 0];
  for (let i = 0; i < 20; i++) { const p = o.map((v, k) => v + d[k] * (i + .5) * st), h = Math.hypot(...p) - R, dR = Math.exp(-h / 8000) * st, dM = Math.exp(-h / 1300) * st; oR += dR; oM += dM; const ls = end(p, s, A) / 7; let lR = 0, lM = 0, lit = true; for (let j = 0; j < 7; j++) { const hq = Math.hypot(...p.map((v, k) => v + s[k] * (j + .5) * ls)) - R; if (hq < 0) { lit = false; break; } lR += Math.exp(-hq / 8000) * ls; lM += Math.exp(-hq / 1300) * ls; } if (lit) for (let k = 0; k < 3; k++) { const t = Math.exp(-(bR[k] * (oR + lR) + bM * 1.1 * (oM + lM))); sR[k] += dR * t; sM[k] += dM * t; } }
  const mu = d[0] * s[0] + d[1] * s[1] + d[2] * s[2], g = .76; return {light: bR.map((b, k) => 20 * (sR[k] * b * .0597 * (1 + mu * mu) + sM[k] * bM * .1194 * ((1 - g * g) * (1 + mu * mu)) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5)))), left: bR.map(b => Math.exp(-(b * oR + bM * 1.1 * oM)))};
}
