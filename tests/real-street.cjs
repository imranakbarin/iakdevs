// A made-up clip of the street by the real city's camera, drawn with that camera's own geometry: for the tests, instead of real footage. `node tests/real-street.cjs <place> [out.mp4|out.webm]` writes it as a video (needs ffmpeg).
'use strict';
const W = 352, H = 288, FPS = 12, SECS = 9;
// the point s metres along a line of [x, z]; on: still on it
const along = (way, s) => { let k = s; for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1], way[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (k <= d || i === way.length - 1) return {x: a[0] + (b[0] - a[0]) * k / d, z: a[1] + (b[1] - a[1]) * k / d, on: s >= 0 && k <= d}; k -= d; } };
// East Smithfield, as the camera at Tower Bridge sees it: one lane comes towards it, one goes away
const IN = [[92, 51], [76, 42.5], [44, 25.5], [26, 13], [14, .5], [9, -5]], OUT = [[17, -11], [23.6, -1.6], [31.4, 7.4], [42.5, 16], [62.5, 27], [84, 38], [130, 63]];
// Piccadilly Circus: a bus from Shaftesbury Avenue comes round the fountain, cars from Piccadilly go up towards it. Trafalgar Square: up and down Whitehall
const ROUND = [[24.1, -52.4], [12.7, -43.6], [10, -40.1], [7.8, -37.1], [6.6, -34.3], [5.8, -30.6], [5.6, -26.7], [5.4, -20.1], [4.7, -14.5], [2, -10], [-5, -5]], PAST = [[-7, -11], [-3.5, -15.1], [-2.2, -18.8], [-1.8, -26.6], [-1.7, -31.8], [-1.4, -35.9], [0, -39.7], [1.7, -42.9], [5, -47.2], [8.8, -50.8], [14, -54.8], [24.1, -52.4]];
const UP = [[519.5, 329.2], [515.1, 313], [512.4, 297.1], [506.8, 288.3], [504.3, 284.2], [501, 278.5], [497.8, 275.4], [492.1, 270.8]], DOWN = [[514.6, 260.7], [513.1, 265.7], [512.8, 270.3], [512.8, 274.3], [515.2, 295], [518, 305], [520, 311.6], [524.5, 327.6], [529.7, 345.6], [538, 369]];
const SKY = {tower: .13, piccadilly: .3, trafalgar: .2};   // (how far down each picture the road ends)
const three = (come, go) => [{name: 'bus:red', size: [11.2, 2.5, 4.4], rgb: [150, 26, 34], speed: 7, way: come, from: 0}, {name: 'car:white', size: [4.6, 1.85, 1.5], rgb: [222, 222, 218], speed: 8, way: go, from: 4}, {name: 'car:black', size: [4.6, 1.85, 1.5], rgb: [24, 24, 28], speed: 8, way: go, from: 1}];
const STREETS = {tower: [
  {name: 'bus:red', size: [11.2, 2.5, 4.4], rgb: [150, 26, 34], speed: 7, way: IN, from: -2},
  {name: 'car:white', size: [4.6, 1.85, 1.5], rgb: [222, 222, 218], speed: 9, way: OUT, from: 4},
  {name: 'car:black', size: [4.6, 1.85, 1.5], rgb: [24, 24, 28], speed: 9, way: OUT, from: 1}
], piccadilly: three(ROUND, PAST), trafalgar: three(UP, DOWN)};
function clip(C, place, w = W, h = H) {
  const L = C.lens(place.eye, w, h), hull = pts => { const p = pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = q => { const o = []; for (const c of q) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (c[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (c[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(c); } o.pop(); return o; }; return [...half(p), ...half([...p].reverse())]; };
  // westbound on the centre line of that half of the road (its two lanes lie 1.6 m either side), eastbound likewise
  const line = {w: x => 19.39 + (x + 28.07) * (19.39 - 17.77) / (61.54 - 28.07), e: x => 9.5 + (x + 58.86) * (11.31 - 9.5) / (58.86 - 23.94)};
  const vehicles = STREETS[place.id] || [
    {name: 'bus:red', size: [11.2, 2.5, 4.4], rgb: [150, 26, 34], speed: 8, x0: -26, dir: -1, z: x => line.w(x) + 1.5, from: 0},
    {name: 'car:black', size: [4.6, 1.85, 1.5], rgb: [24, 24, 28], speed: 11, x0: -24, dir: -1, z: x => line.w(x) - 1.6, from: 3.5},
    {name: 'car:white', size: [4.6, 1.85, 1.5], rgb: [222, 222, 218], speed: 9, x0: -112, dir: 1, z: x => (x < -58.86 ? 9.2 : line.e(x)), from: 1}
  ];
  for (const v of vehicles) v.at = v.way ? t => along(v.way, v.speed * (t - v.from)) : t => { const x = v.x0 + v.dir * v.speed * (t - v.from); return {x, z: v.z(x)}; };
  const noise = i => ((i * 7919) % 101) / 101, back = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const y = (i / w | 0) / h, g = y < (SKY[place.id] || .34) ? 190 : 92 + 6 * noise(i); back.set([g, g, g + 3, 255], i * 4); }
  const fill = (d, poly, c) => { const ys = poly.map(p => p[1]); for (let y = Math.max(0, Math.floor(Math.min(...ys))); y < Math.min(h, Math.max(...ys)); y++) { const xs = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if ((a[1] <= y + .5) !== (b[1] <= y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(w, xs[k + 1]); x++) { const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } } };
  const far = p => Math.hypot(p.x - place.eye.p[0], p.z - place.eye.p[2]);
  const box = (d, v, p, dx, dz) => { const [l, b, hh] = v.size, q = [], base = L.rise(p.x, p.z); for (const a of [-.5, .5]) for (const c of [-.5, .5]) for (const y of [.1, hh]) { const s = L.see(p.x + dx * l * a - dz * b * c, base + y, p.z + dz * l * a + dx * b * c); if (!s) return; q.push([s[0], s[1]]); } fill(d, hull(q), v.rgb); };
  const paint = (k, cars) => { const t = k / FPS, d = back.slice(); for (let i = k % 7; i < w * h; i += 7) for (let c = 0; c < 3; c++) d[i * 4 + c] += (i * 31 + k * 17) % 7 - 3; fill(d, [[.24 * w, .40 * h], [.255 * w, .40 * h], [.255 * w, .42 * h], [.24 * w, .42 * h]], k % 8 < 4 ? [250, 220, 90] : [60, 60, 60]); if (cars) for (const v of [...vehicles].sort((a, b) => a.way ? far(b.at(t)) - far(a.at(t)) : a.at(t).x - b.at(t).x)) { if (t < v.from) continue; const p = v.at(t), q = v.at(t + .1), n = Math.hypot(q.x - p.x, q.z - p.z); if (v.way ? !p.on : p.x > -20 || p.x < -150) continue; box(d, v, p, (q.x - p.x) / n, (q.z - p.z) / n); } return d; };
  return {w, h, vehicles, frames: Array.from({length: FPS * SECS}, (_, k) => ({t: k / FPS, data: paint(k, true)})), empty: k => paint(k, false)};
}
module.exports = {clip, FPS};
if (require.main === module) (async () => {
  const path = require('node:path'), fs = require('node:fs'), {spawnSync} = require('node:child_process'), C = await import('../assets/real-city/camera.mjs'), {CITIES} = await import('../assets/real-city/cities.mjs'), id = process.argv[2] || 'westminster', c = clip(C, CITIES[id]), out = process.argv[3] || path.join(__dirname, 'fixtures', id === 'westminster' ? 'real-street.mp4' : `real-street-${id}.mp4`), kind = /mp4$/.test(out) ? ['-c:v', 'libx264', '-profile:v', 'high', '-crf', '20', '-bf', '0', '-g', '9999', '-sc_threshold', '0', '-movflags', '+faststart'] : ['-c:v', 'libvpx', '-b:v', '700k', '-g', '12'];   // (mp4: H.264 with one key frame, as the cameras send it)
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', c.w + 'x' + c.h, '-r', String(FPS), '-i', '-', ...kind, '-pix_fmt', 'yuv420p', out], {input: Buffer.concat(c.frames.map(f => Buffer.from(f.data.buffer))), maxBuffer: 1e9}); if (r.status) throw new Error(String(r.stderr)); console.log(out, fs.statSync(out).size, 'bytes');
})();
