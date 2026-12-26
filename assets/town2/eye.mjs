// New Toy Town: the eye. Pure (no THREE, no DOM): what is moving in a short clip from a fixed camera. Classic background subtraction and tracking, no model and no network:
// the still picture is the per-pixel median of the samples, whatever differs from it is a blob, and a blob that really travels is a mover. It only ever learns "something of about
// this size and colour went that way": nobody is recognised, nothing is kept. Estimates, not a census: parked and queueing traffic is part of the still picture and is not counted.

const lumOf = (r, g, b) => (r * 77 + g * 150 + b * 29) >> 8;
const med = a => { const s = Float32Array.from(a).sort(); return s.length ? s[s.length >> 1] : 0; };

// frames: [{t, data: RGBA bytes}] all w x h. ignore: boxes [x0, y0, x1, y1] in 0..1 (captions and logos burnt into the picture).
export function watch(frames, w, h, {ignore = [], minArea = 5} = {}) {
  const n = frames.length, N = w * h, empty = {movers: [], vehicles: 0, walkers: 0, light: 0, busy: 0, seconds: 0};
  if (n < 6) return empty;
  frames = frames.map(f => ({t: f.t, data: soften(f.data, w, h)}));   // (compression speckle goes, so a dark car on a dark road is still seen)
  // 1. the still picture (median of the samples, per channel). What is compared is local detail (each pixel against its neighbourhood): cars have edges, a pool of headlight on the road has none
  const nth = (read, m, hist) => { hist.fill(0); for (let k = 0; k < n; k++) hist[read(k)]++; let c = 0, v = 0; for (; v < 256; v++) { c += hist[v]; if (c > m) break; } return v; }, hist = new Uint8Array(256), half = n >> 1;
  const bg = new Uint8Array(N * 4), noise = new Uint8Array(N), skip = new Uint8Array(N); let light = 0, lit = 0;
  for (const [x0, y0, x1, y1] of ignore) for (let y = Math.floor(y0 * h); y < Math.min(h, y1 * h); y++) for (let x = Math.floor(x0 * w); x < Math.min(w, x1 * w); x++) skip[y * w + x] = 1;
  for (let i = 0; i < N; i++) { for (let c = 0; c < 3; c++) bg[i * 4 + c] = nth(k => frames[k].data[i * 4 + c], half, hist); if (!skip[i]) { light += lumOf(bg[i * 4], bg[i * 4 + 1], bg[i * 4 + 2]); lit++; } }
  light = lit ? light / lit / 255 : 0;
  const R = Math.max(3, Math.round(w / 38)), still = detail(bg, w, h, R, bgLum), warm = detail(bg, w, h, R, warmth), odd = frames.map(f => { const d = detail(f.data, w, h, R, bgLum), c = detail(f.data, w, h, R, warmth), o = new Uint8Array(N); for (let i = 0; i < N; i++) o[i] = Math.min(255, Math.max(Math.abs(d[i] - still[i]), Math.abs(c[i] - warm[i])) * 2); return o; });   // (brightness, and red against blue: a red bus on a grey road is no brighter than the road)
  for (let i = 0; i < N; i++) noise[i] = nth(k => odd[k][i], (n * .35) | 0, hist);   // (how much a pixel flickers, from the quietest third of the samples: on a busy lane the median itself is traffic)
  // 2. blobs, frame by frame
  const mask = new Uint8Array(N), tmp = new Uint8Array(N), stack = new Int32Array(N), tracks = []; let busy = 0;
  frames.forEach((f, fi) => {
    const d = f.data, o = odd[fi]; for (let i = 0; i < N; i++) tmp[i] = !skip[i] && o[i] > Math.max(15 + bgLum(bg, i) * .07, noise[i] * 3 + 8) ? 1 : 0;
    let on = 0;   // a speck without neighbours is noise; a gap with many neighbours belongs to the blob
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, c = tmp[i - w - 1] + tmp[i - w] + tmp[i - w + 1] + tmp[i - 1] + tmp[i + 1] + tmp[i + w - 1] + tmp[i + w] + tmp[i + w + 1]; mask[i] = tmp[i] ? c >= 2 : c >= 5; on += mask[i]; }
    busy += on / N; const blobs = [];
    for (let i0 = 0; i0 < N; i0++) if (mask[i0]) {
      let sp = 0, area = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, cr = 0, cg = 0, cb = 0, cw = 0; stack[sp++] = i0; mask[i0] = 0;
      while (sp) { const i = stack[--sp], x = i % w, y = (i / w) | 0; area++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], s = Math.max(r, g, b) - Math.min(r, g, b), wt = (1 + s * s * .01) * (light < .4 && Math.min(r, g, b) > 200 ? .1 : 1); cr += r * wt; cg += g * wt; cb += b * wt; cw += wt;   // (the coloured part of a blob counts for more than its shadow, its lamps, in the dark, for less)
        const ry = 2 + (y > h * .5 ? 1 : 0), rx = ry + 1; for (let yy = Math.max(0, y - ry); yy <= Math.min(h - 1, y + ry); yy++) for (let xx = Math.max(0, x - rx); xx <= Math.min(w - 1, x + rx); xx++) { const j = yy * w + xx; if (mask[j]) { mask[j] = 0; stack[sp++] = j; } } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (area >= minArea && bw * bh < N * .25) blobs.push({x: (x0 + x1) / 2, y: (y0 + y1) / 2, bw, bh, area: bw * bh, rgb: [cr / cw, cg / cw, cb / cw], t: f.t});
    }
  // 3. follow them: nearest to where the track should be by now, of a similar size
    const pairs = []; tracks.forEach((T, ti) => { const L = T.p[T.p.length - 1], dt = f.t - L.t; if (dt > .9) return; const px = L.x + T.vx * dt, py = L.y + T.vy * dt, reach = 5 + L.bw * .6 + dt * w * (T.p.length < 3 ? .3 : .12); blobs.forEach((b, bi) => { const D = Math.hypot(b.x - px, (b.y - py) * 1.6), rr = Math.max(b.area, L.area) / Math.min(b.area, L.area); if (D < reach && rr < 3.5) pairs.push([D + Math.log(rr) * 4, ti, bi]); }); });
    pairs.sort((a, b) => a[0] - b[0]); const tu = new Set(), bu = new Set();
    for (const [, ti, bi] of pairs) { if (tu.has(ti) || bu.has(bi)) continue; tu.add(ti); bu.add(bi); const T = tracks[ti], L = T.p[T.p.length - 1], b = blobs[bi], dt = Math.max(.05, b.t - L.t), k = T.p.length < 2 ? 1 : .4; T.vx += ((b.x - L.x) / dt - T.vx) * k; T.vy += ((b.y - L.y) / dt - T.vy) * k; T.p.push(b); }
    blobs.forEach((b, bi) => { if (!bu.has(bi)) tracks.push({vx: 0, vy: 0, p: [b]}); });
  });
  // 4. a mover travels: seen several times, gets somewhere, and does not just jitter about (screens, trees, reflections do)
  let movers = [];
  for (const T of tracks.flatMap(legs)) {
    if (T.p.length < 5 || T.p[T.p.length - 1].t - T.p[0].t < .55) continue; const a = T.p[0], z = T.p[T.p.length - 1], bw = med(T.p.map(p => p.bw)), bh = med(T.p.map(p => p.bh)), area = med(T.p.map(p => p.area)), net = Math.hypot(z.x - a.x, z.y - a.y);
    let path = 0; for (let i = 2; i < T.p.length; i += 2) path += Math.hypot(T.p[i].x - T.p[i - 2].x, T.p[i].y - T.p[i - 2].y);
    const steady = med(T.p.slice(1).map((p, i) => Math.max(p.area, T.p[i].area) / Math.min(p.area, T.p[i].area)));   // (a car coming nearer grows a lot, but smoothly)
    // (a person covers their own height in about a second, a car its own length sooner: anything that takes longer is a reflection, a tree or a sign)
    const upright = slim({bw, bh}, w); if (net < (upright ? Math.max(w * .035, bh * 1.4) : Math.max(w * .055, bw * 1.15)) || net < path * .55 || steady > 1.9) continue;
    movers.push({bw, bh, area, net, from: a.t, to: z.t, dir: [(z.x - a.x) / net, (z.y - a.y) / net], speed: net / Math.max(.2, z.t - a.t), y: med(T.p.map(p => p.y)), rgb: [0, 1, 2].map(c => med(T.p.map(p => p.rgb[c]))), path: T.p.map(p => ({t: p.t, x: p.x / w, y: p.y / h, w: p.bw / w, h: p.bh / h}))});
  }
  movers = stitch(oneEach(movers, w), w, h);
  // 5. what it probably is: upright and slim is somebody walking; a road vehicle is wider; one much bigger than the others at its distance (lower in the picture is nearer) is a bus or a lorry
  const wide = movers.filter(m => !slim(m, w)), sized = m => Math.sqrt(m.area) / Math.max(.12, (m.y + m.bh / 2) / h - .12), usual = wide.map(sized).sort((a, b) => a - b), typical = usual[(usual.length - 1) >> 1] || 1;
  movers = movers.map(m => { const walker = slim(m, w), c = colourOf(m.rgb, light), big = !walker && wide.length > 2 && sized(m) > typical * (c.name === 'red' ? 1.3 : 1.5) && m.bh > h * .07;   // (in London the big red ones are buses)
    return {...m, kind: walker ? 'walker' : big ? (c.name === 'red' ? 'bus' : 'lorry') : 'car', colour: c.name, hex: c.hex}; });
  movers.sort((a, b) => a.from - b.from);
  return {movers, vehicles: movers.filter(m => m.kind !== 'walker').length, walkers: movers.filter(m => m.kind === 'walker').length, light, busy: busy / n, seconds: frames[n - 1].t - frames[0].t};
}
// A track can hop from one car to the next as they pass: cut it wherever it turns back on itself or jumps, and leave out the parts where it stands still.
function legs(T) {
  const P = T.p, out = []; let cur = [];
  const end = () => { if (cur.length) out.push({p: cur}); cur = []; };
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 4)], b = P[i], c = P[Math.min(P.length - 1, i + 4)], ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y, U = Math.hypot(ux, uy), V = Math.hypot(vx, vy);
    if (cur.length && ((U > 2 && V > 2 && ux * vx + uy * vy < -.2 * U * V) || Math.hypot(b.x - P[i - 1].x, b.y - P[i - 1].y) > 6 + b.bw * .5)) end();
    if (U + V > 1.2) cur.push(b); else if (cur.length > 6) end();
  }
  end(); return out;
}
// The lamps and the body of one car can come out as two blobs: two movers side by side, going the same way at the same speed, are one (the bigger one, which grows to hold both).
function oneEach(list, w) {
  const out = [];
  for (const m of [...list].sort((a, b) => b.area * b.path.length - a.area * a.path.length)) {
    const twin = out.find(o => { let near = 0, both = 0; for (const p of m.path) { const q = o.path.find(q => Math.abs(q.t - p.t) < .05); if (!q) continue; both++; if (Math.abs(q.x - p.x) < q.w * .5 + p.w * .5 + .035 && Math.abs(q.y - p.y) < q.h * .5 + p.h * .5 + .03) near++; }
      return both >= 3 && near / both > .6 && m.dir[0] * o.dir[0] + m.dir[1] * o.dir[1] > .5; });
    if (!twin) out.push(m); else if (slim(m, w) === slim(twin, w)) twin.area = Math.max(twin.area, m.area);
  }
  return out;
}
// Somebody who goes behind something and comes out again where they should be by then is still the same one.
function stitch(list, w, h) {
  const out = [];
  for (const m of [...list].sort((a, b) => a.from - b.from)) {
    const p = m.path[0], before = out.find(o => { const gap = m.from - o.to; if (gap <= -.1 || gap > 2 || o.dir[0] * m.dir[0] + o.dir[1] * m.dir[1] < .7) return false; const z = o.path[o.path.length - 1];
      return Math.hypot((z.x - p.x) * w + o.dir[0] * o.speed * gap, (z.y - p.y) * h + o.dir[1] * o.speed * gap) < w * .07 + o.bw * .5 && Math.hypot(...o.rgb.map((v, i) => v - m.rgb[i])) < 70 && Math.max(o.area, m.area) < 4 * Math.min(o.area, m.area); });
    if (before) { before.path = before.path.concat(m.path); before.to = m.to; before.net += m.net; before.area = Math.max(before.area, m.area); before.bh = Math.max(before.bh, m.bh); before.bw = Math.max(before.bw, m.bw); } else out.push(m);
  }
  return out;
}
export function soften(d, w, h) {
  const o = new Uint8Array(d.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const xa = x ? x - 1 : 0, xb = x < w - 1 ? x + 1 : x, ya = y ? y - 1 : 0, yb = y < h - 1 ? y + 1 : y, i = (y * w + x) * 4;
    for (let c = 0; c < 3; c++) o[i + c] = (d[(ya * w + xa) * 4 + c] + d[(ya * w + x) * 4 + c] + d[(ya * w + xb) * 4 + c] + d[(y * w + xa) * 4 + c] + d[i + c] * 2 + d[(y * w + xb) * 4 + c] + d[(yb * w + xa) * 4 + c] + d[(yb * w + x) * 4 + c] + d[(yb * w + xb) * 4 + c]) / 10; }
  return o;
}
export const bgLum = (d, i) => lumOf(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
// Brightness against the average of the (2R+1) square around each pixel, by running sums; clipped, so a lamp does not drown the car it is on.
const warmth = (d, i) => 85 + (d[i * 4] - d[i * 4 + 2]) * .5;
function detail(d, w, h, R, of) {
  const S = new Float64Array((w + 1) * (h + 1)), L = new Uint8Array(w * h), o = new Int16Array(w * h);
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const l = Math.max(0, Math.min(170, of(d, y * w + x))); L[y * w + x] = l; row += l; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
  for (let y = 0; y < h; y++) { const a = Math.max(0, y - R), b = Math.min(h, y + R + 1); for (let x = 0; x < w; x++) { const p = Math.max(0, x - R), q = Math.min(w, x + R + 1); o[y * w + x] = L[y * w + x] - (S[b * (w + 1) + q] - S[a * (w + 1) + q] - S[b * (w + 1) + p] + S[a * (w + 1) + p]) / ((b - a) * (q - p)); } }
  return o;
}
const slim = (m, w) => m.bh > m.bw * 1.25 && m.bw < w * .075;

// The toy colour nearest to what the camera saw. In the dark a camera sees headlights and grey: then it says so ('unknown') instead of guessing.
const TOY = [['red', '#d65f50'], ['yellow', '#ebc363'], ['green', '#65a67d'], ['blue', '#5b91b9'], ['purple', '#a58cc3']];
export function colourOf([r, g, b], light = 1) {
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0;
  if (hi > 60 && s > (light < .25 ? .5 : .3)) { const d = hi - lo, hue = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4, k = hue < .45 || hue > 5.35 ? 0 : hue < 1.25 ? 1 : hue < 2.8 ? 2 : hue < 4.4 ? 3 : 4; return {name: TOY[k][0], hex: TOY[k][1]}; }
  if (light < .25) return {name: 'unknown', hex: null};
  const l = lumOf(r, g, b); return l > 130 ? {name: 'white', hex: '#fff9ef'} : l > 85 ? {name: 'silver', hex: '#c3c9cc'} : {name: 'black', hex: '#3b4148'};
}
// "3 cars, a bus and 2 people"
const NUM = ['no', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], say = (n, one, many) => (n === 1 ? 'a ' + one : (NUM[n] || n) + ' ' + many);
export function summary(seen) {
  const c = k => seen.movers.filter(m => m.kind === k).length, parts = [['car', 'car', 'cars'], ['bus', 'bus', 'buses'], ['lorry', 'van or lorry', 'vans or lorries'], ['walker', 'person walking', 'people walking']].map(([k, a, b]) => [c(k), a, b]).filter(x => x[0]).map(x => say(...x));
  return parts.length ? parts.slice(0, -1).join(', ') + (parts.length > 1 ? ' and ' : '') + parts[parts.length - 1] : 'nothing moving';
}

// The same file is its own worker, so a phone can look at a clip without the town stuttering.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const {id, frames, w, h, ignore} = e.data; try { self.postMessage({id, seen: watch(frames, w, h, {ignore})}); } catch (err) { self.postMessage({id, error: String(err)}); } };
