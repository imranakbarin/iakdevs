// Real city: from the picture to the road. Pure (no THREE, no DOM). The street camera's place, direction and lens are known, and so are the roads it looks at. So instead of guessing what a moving
// smudge is, real-size vehicles are stood on the real road, every metre of it, and the ones that best explain what has changed in the picture are taken. That gives a place in metres, a size and a
// speed. It knows "a bus-sized red thing went that way at 7 m/s" and nothing else: nobody is recognised, no number plate can be read at this size, and nothing is kept.
import {soften, bgLum} from '../town2/eye.mjs';
import {network, point, heading} from './traffic.mjs';

const SIZE = {car: [4.4, 1.8, 1.5], van: [5.8, 2.05, 2.4], bus: [11, 2.55, 4.35], cycle: [1.8, .6, 1.65]}, KIND = Object.keys(SIZE);
export function lens(eye, w, h) {
  const n = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], f = n(eye.t.map((v, i) => v - eye.p[i])), r0 = n(X(f, [0, 1, 0])), u0 = X(r0, f), c = Math.cos(eye.roll), s = Math.sin(eye.roll), r = r0.map((v, i) => v * c + u0[i] * s), u = u0.map((v, i) => v * c - r0[i] * s), ty = Math.tan(eye.fov * Math.PI / 360), tx = ty * eye.aspect;
  const rise = x => eye.rise ? (eye.rise[0] - Math.max(eye.rise[1], Math.min(eye.rise[0], x))) * eye.rise[2] : 0; return {p: eye.p, rise, focal: h / 2 / ty,
    see(x, y, z) { const d = [x - eye.p[0], y - eye.p[1], z - eye.p[2]], k = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; if (k < 1) return null; return [((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / k / tx + 1) / 2 * w, (1 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / k / ty) / 2 * h, k]; },
    ground(px, py) { const a = (px / w * 2 - 1) * tx, b = (1 - py / h * 2) * ty, d = f.map((v, i) => v + r[i] * a + u[i] * b); if (d[1] > -1e-3) return null; let k = -eye.p[1] / d[1]; for (let i = 0; i < 6; i++) k = (rise(eye.p[0] + d[0] * k) - eye.p[1]) / d[1]; return {x: eye.p[0] + d[0] * k, z: eye.p[2] + d[2] * k}; }};
}
// Every place on the roads in view where a vehicle could stand, with the outline each kind would have in the picture there (as one run of pixels per row).
export function stands(meta, eye, w, h, skip, {night = false, reach = 148} = {}) {
  const L = lens(eye, w, h), out = [], sum = new Int32Array((w + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) sum[y * (w + 1) + x + 1] = sum[y * (w + 1) + x] + (skip[y * w + x] ? 0 : 1);
  for (const e of network(meta)) for (let s = .5; s < e.len;) {
    const c = point(e, s, 0), D = Math.hypot(c[0] - eye.p[0], c[1] - eye.p[2]); if (D > reach + 30) { s += 20; continue; } const da = Math.max(.8, D * D / L.focal / eye.p[1] * 1.1), dl = Math.max(.75, D / L.focal * 2), half = (e.road.one ? e.road.w + 1 : e.road.w / 2) + .5, n = Math.max(1, Math.floor((half - 1.2) / dl) + 1), hd = heading(e, s);
    if (D <= reach) for (let i = 0; i < n; i++) {
      const off = e.road.w / 2 - .6 - (n === 1 ? half / 2 - 1.1 : i * (half - 1.6) / (n - 1)), [x, z] = point(e, s, off), g = {x, z, D: Math.hypot(x - eye.p[0], z - eye.p[2]), hd, hulls: []};
      const facing = Math.cos(hd) * (eye.p[0] - x) + Math.sin(hd) * (eye.p[2] - z) > 0 ? 1 : 0;   // (by night: its headlamps or its tail lamps, a bar at the height of the bumper)
      (night ? ['lamps', 'body'] : KIND).forEach((k, ki) => { const m = facing ? 2.05 : -2.05, o = k === 'lamps' ? outline(L, x + Math.cos(hd) * m, z + Math.sin(hd) * m, hd, [.3, 1.75, facing ? .95 : 1.15], w, h, facing ? .4 : .6) : outline(L, x, z, hd, k === 'body' ? SIZE.bus : SIZE[k], w, h); if (!o) return; o.facing = facing; let n = 0; for (let j = 0; j < o.x0.length; j++) { const r = (o.y + j) * (w + 1); n += sum[r + o.x1[j]] - sum[r + o.x0[j]]; } if (n >= Math.max(night ? 2 : 5, o.full * .4)) g.hulls.push({ki, ...o, n}); }); if (g.hulls.length) out.push(g);
    }
    s += da;
  }
  return {L, list: out, w, h, night};
}
function outline(L, x, z, a, [l, b, t], w, h, low0 = .12) {
  const c = Math.cos(a), s = Math.sin(a), up = L.rise(x), P = []; for (const i of [-.5, .5]) for (const j of [-.5, .5]) for (const y of [low0, t]) { const q = L.see(x + c * l * i - s * b * j, y + up, z + s * l * i + c * b * j); if (!q) return null; P.push(q); }
  P.sort((p, q) => p[0] - q[0] || p[1] - q[1]); const turn = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), H = []; for (const pts of [P, [...P].reverse()]) { const from = H.length; for (const p of pts) { while (H.length >= from + 2 && turn(H[H.length - 2], H[H.length - 1], p) <= 0) H.pop(); H.push(p); } H.pop(); }
  let area = 0, top = 1e9, low = -1e9; H.forEach((p, i) => { const q = H[(i + 1) % H.length]; area += p[0] * q[1] - q[0] * p[1]; top = Math.min(top, p[1]); low = Math.max(low, p[1]); }); const y0 = Math.max(0, Math.round(top)), y1 = Math.min(h, Math.max(Math.round(low), Math.round(top) + 1)); if (y1 <= y0) return null; const x0 = new Int16Array(y1 - y0), x1 = new Int16Array(y1 - y0);
  for (let y = y0; y < y1; y++) { let a = 1e9, b = -1e9; const yc = Math.max(top + .01, Math.min(low - .01, y + .5)); H.forEach((p, i) => { const q = H[(i + 1) % H.length]; if ((p[1] <= yc) !== (q[1] <= yc)) { const X = p[0] + (yc - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); a = Math.min(a, X); b = Math.max(b, X); } }); x0[y - y0] = Math.max(0, Math.min(w, Math.round(a))); x1[y - y0] = Math.max(x0[y - y0], Math.min(w, Math.round(b))); }
  return {y: y0, x0, x1, full: Math.abs(area / 2)};
}

// frames: [{t, data: RGBA}] of one clip. night: whether the sun is down (then only local detail counts, not the pools of headlight on the road).
export function film(frames, S, skip) {
  const {w, h, L, night} = S, N = w * h, n = frames.length; if (n < 8) return {movers: [], still: [], frames: n, road: 0, seconds: 0}; const raw = frames, soft = frames.map(f => soften(f.data, w, h)), hist = new Uint8Array(256), nth = (read, m) => { hist.fill(0); for (let k = 0; k < n; k++) hist[read(k)]++; let c = 0, v = 0; for (; v < 256; v++) { c += hist[v]; if (c > m) break; } return v; };
  const near = new Uint8Array(N); for (const g of S.list) for (const o of g.hulls) for (let j = 0; j < o.x0.length; j++) near.fill(1, (o.y + j) * w + o.x0[j], (o.y + j) * w + o.x1[j]);   // (only the part of the picture where a vehicle can be is looked at)
  const bg = new Uint8Array(N * 4); for (let i = 0; i < N; i++) if (near[i] || night) for (let c = 0; c < 3; c++) bg[i * 4 + c] = nth(k => soft[k][i * 4 + c], n >> 1);
  let light = 0, lit = 0; for (const g of S.list) { const q = L.see(g.x, 0, g.z), i = (q[1] | 0) * w + (q[0] | 0); if (q[0] >= 0 && q[0] < w && q[1] >= 0 && q[1] < h && !skip[i]) { light += bgLum(bg, i); lit++; } } const road = lit ? light / lit : 80;   // (how bright the road itself is: what black and white mean in this light)
  const odd = night ? [] : soft.map(d => { const o = new Uint8Array(N); for (let i = 0; i < N; i++) if (near[i]) { const j = i * 4, r = d[j] - bg[j], g = d[j + 1] - bg[j + 1], b = d[j + 2] - bg[j + 2]; o[i] = Math.min(255, Math.max(Math.abs(r), Math.abs(g), Math.abs(b), Math.abs(r - (g + b) / 2) * 1.6)); } return o; });
  const need = new Uint8Array(N); if (!night) for (let i = 0; i < N; i++) need[i] = near[i] && !skip[i] ? Math.min(255, Math.max(11, road * .16, Math.min(road * .3 + 4, nth(k => odd[k][i], (n * .35) | 0) * 2.4 + 6))) : 255;
  const sum = new Int32Array((w + 1) * h), mask = new Uint8Array(N), tmp = new Uint8Array(N), tracks = [];
  const count = o => { let c = 0; for (let j = 0; j < o.x0.length; j++) { const r = (o.y + j) * (w + 1); c += sum[r + o.x1[j]] - sum[r + o.x0[j]]; } return c; }, row = y => { let c = 0; const r = y * (w + 1), m = y * w; for (let x = 0; x < w; x++) { c += mask[m + x]; sum[r + x + 1] = c; } };
  for (let k = 0; k < n; k++) {
    const found = []; if (night) lamps(S, soft[k], bg, skip, raw[k].t, found); else {
    const o = odd[k]; for (let i = 0; i < N; i++) tmp[i] = o[i] > need[i] && need[i] < 255 ? 1 : 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!near[i]) continue; const c = tmp[i - w - 1] + tmp[i - w] + tmp[i - w + 1] + tmp[i - 1] + tmp[i + 1] + tmp[i + w - 1] + tmp[i + w] + tmp[i + w + 1]; mask[i] = tmp[i] ? c >= 2 : c >= 5; } for (let y = 0; y < h; y++) row(y);
    // the vehicle that explains most of what has changed, then the one that explains most of what is left, and so on
    let pool = []; for (const g of S.list) for (const u of g.hulls) { const c = count(u); if (c > u.n * .5) pool.push([g, u]); }
    for (let round = 0; round < 24 && pool.length; round++) { let best = null; pool = pool.filter(([g, u]) => { const c = count(u), v = (c - (u.n - c) * (u.ki === 3 ? 1.6 : .95)) * (u.ki === 3 ? .8 : 1); if (c < u.n * .5) return false; if (!best || v > best.v) best = {v, c, g, u}; return true; }); if (!best || best.v < 4) break; const {g} = best; let {u} = best; if (u.ki === 3) { const o = g.hulls.find(o => o.ki === 0), c = o ? count(o) : 0; if (o && c - best.c > (o.n - u.n) * .22 && c > o.n * .34) { u = o; best.c = c; } }   // (a dark car in a crowd shows only in part)
     
      const px = [[], [], []], d = raw[k].data; let red = 0; for (let j = 0; j < u.x0.length; j++) for (let x = u.x0[j]; x < u.x1[j]; x++) { const i = (u.y + j) * w + x; if (mask[i]) { const r = d[i * 4], a = d[i * 4 + 1], b = d[i * 4 + 2]; for (let c = 0; c < 3; c++) px[c].push(d[i * 4 + c]); if (r > (a + b) / 2 * 1.45 && r - (a + b) / 2 > road * .28) red++; } }
      found.push({t: raw[k].t, x: g.x, z: g.z, D: g.D, hd: g.hd, ki: u.ki, v: best.v, fill: best.c / u.n, red: red / Math.max(1, px[0].length), rgb: px.map(mid)}); const grow = Math.max(1, Math.round(u.x0.length * .12)); for (let y = Math.max(0, u.y - grow); y < Math.min(h, u.y + u.x0.length + grow); y++) { const j = Math.max(0, Math.min(u.x0.length - 1, y - u.y)); mask.fill(0, y * w + Math.max(0, u.x0[j] - grow - 1), y * w + Math.min(w, u.x1[j] + grow + 1)); row(y); } } }
    // follow them over the ground: along the line of sight a place is much less certain than across it
    const pairs = []; tracks.forEach((T, a) => { const l = T.p[T.p.length - 1], dt = raw[k].t - l.t; if (dt > 1.3) return; const ex = T.x + T.vx * dt, ez = T.z + T.vz * dt; found.forEach((b, i) => { const c = off(L, b, ex, ez, T.p.length < 4 ? 14 * dt : 2.5 * dt); if (c < 3) pairs.push([c + (b.ki === l.ki ? 0 : .7) + Math.abs(b.red - l.red), a, i]); }); }); pairs.sort((a, b) => a[0] - b[0]); const ta = new Set(), fb = new Set();
    for (const [, a, i] of pairs) { if (ta.has(a) || fb.has(i)) continue; ta.add(a); fb.add(i); const T = tracks[a], b = found[i], l = T.p[T.p.length - 1], dt = Math.max(.03, b.t - l.t), ex = T.x + T.vx * dt, ez = T.z + T.vz * dt, m = T.p.length, A = Math.max(.32, 1 / m), B = Math.max(.07, m < 6 ? .5 / m : 0); T.x = ex + (b.x - ex) * A; T.z = ez + (b.z - ez) * A; T.vx += (b.x - ex) * B / dt; T.vz += (b.z - ez) * B / dt; T.p.push(b); } found.forEach((b, i) => { if (!fb.has(i)) tracks.push({x: b.x, z: b.z, vx: 0, vz: 0, p: [b]}); });
  }
  let list = tracks.filter(T => T.p.length >= 4).map(T => ({p: T.p, q: even(T.p)})).sort((a, b) => a.p[0].t - b.p[0].t); list = join(list, L);
  const movers = []; for (const {p, q} of list) {
    const a = q[0], b = q[q.length - 1], secs = b.t - a.t, net = Math.hypot(b.x - a.x, b.z - a.z), D = mid(p.map(o => o.D)); let path = 0; for (let i = 3; i < q.length; i += 3) path += Math.hypot(q[i].x - q[i - 3].x, q[i].z - q[i - 3].z);
    if (secs < .6 || p.length < 6 || net < Math.max(4, D * D / L.focal / 9 * 5) || net < path * .6 || net / secs < 1.2 || net / secs > 24 || (secs < 1.7 && a.t > .5 && b.t < raw[n - 1].t - .5)) continue;   // (a vehicle gets somewhere, and does not come and go in the middle of the road; light, trees and reflections do not)
    const w8 = KIND.map((_, k) => p.reduce((s, o) => s + (o.ki === k ? 1 : 0), 0)), ki = w8.indexOf(Math.max(...w8)), red = mid(p.map(o => o.red)), rgb = [0, 1, 2].map(c => mid(p.map(o => o.rgb[c]))); let kind = night ? (mid(p.map(o => o.bus)) > .3 ? 'bus' : 'car') : KIND[ki]; if (kind === 'bus' && red < .12 && !night) kind = 'lorry'; if (kind === 'cycle' && net / secs > 8) kind = 'car'; if (kind === 'cycle' && (net / secs < 3 || secs < 1.2 || red > .3 || Math.abs(Math.cos(Math.atan2(b.z - a.z, b.x - a.x) - mid(p.map(o => o.hd)))) < .85)) continue;   // (nor somebody walking across, nor the coloured corner of a bus)
      // (a silver car on a grey road shows only in part)
    movers.push({kind, colour: kind === 'bus' ? 'red' : paint(rgb, road, night, red), from: a.t, to: b.t, speed: net / secs, n: p.length, D, rgb, red, path: q.map(o => ({t: o.t, x: o.x, z: o.z}))});
  }
  const parked = night ? [] : standing(S, bg, skip, road), still = parked.filter(o => !movers.some(m => m.path.some(q => Math.hypot(q.x - o.x, q.z - o.z) < 4)) && !(o.kind === 'car' && [...parked.filter(b => b.kind === 'bus'), ...movers.filter(m => m.kind === 'bus').flatMap(m => m.path)].some(b => Math.hypot(b.x - o.x, b.z - o.z) < 9)));
  return {movers, still, road, frames: n, seconds: raw[n - 1].t - raw[0].t};
}
const mid = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
function off(L, b, x, z, slack) { const ux = (b.x - L.p[0]) / b.D, uz = (b.z - L.p[2]) / b.D, dx = b.x - x, dz = b.z - z, a = Math.abs(dx * ux + dz * uz), c = Math.abs(dz * ux - dx * uz); return Math.hypot(a / (1 + slack + b.D * b.D / L.focal / 9 * 2), c / (.9 + slack * .5 + b.D / L.focal * 3)); }
// The line through what was seen around each moment: single looks jump by a pixel, and far away a pixel is metres.
function even(p) { return p.map(o => { const r = Math.min(1.1, .35 + o.D * .006); let s = 0, st = 0, stt = 0, X = 0, Z = 0, Xt = 0, Zt = 0; for (const q of p) { const d = q.t - o.t, k = 1 - Math.abs(d) / r; if (k <= 0) continue; s += k; st += k * d; stt += k * d * d; X += k * q.x; Z += k * q.z; Xt += k * d * q.x; Zt += k * d * q.z; } const D = s * stt - st * st; return {t: o.t, x: D > 1e-4 ? (stt * X - st * Xt) / D : X / s, z: D > 1e-4 ? (stt * Z - st * Zt) / D : Z / s}; }); }
// One that goes behind something (a lamp post, a bus, the signals) and comes out where it should be by then is the same one.
function join(list, L) {
  for (let again = true; again;) { again = false; for (let i = 0; i < list.length && !again; i++) for (let j = 0; j < list.length && !again; j++) { const A = list[i], B = list[j]; if (i === j) continue; const a = A.q[A.q.length - 1], b = B.q[0], gap = b.t - a.t; if (gap <= 0 || gap > 1.8) continue; const a0 = A.q[Math.max(0, A.q.length - 7)], dt = a.t - a0.t; if (dt < .15) continue; const vx = (a.x - a0.x) / dt, vz = (a.z - a0.z) / dt; if (off(L, {...B.p[0], x: b.x, z: b.z}, a.x + vx * gap, a.z + vz * gap, gap * 2) > 1.6) continue; const ra = mid(A.p.map(o => o.red)), rb = mid(B.p.map(o => o.red)); if (Math.abs(ra - rb) > .35) continue; A.p = A.p.concat(B.p); A.q = even(A.p); list.splice(j, 1); again = true; } }
  for (let again = true; again;) { again = false; for (let i = 0; i < list.length && !again; i++) for (let j = i + 1; j < list.length && !again; j++) { const A = list[i], B = list[j]; let both = 0, near = 0; for (const b of B.q) { const a = A.q.find(a => Math.abs(a.t - b.t) < .02); if (a) { both++; if (off(L, {...B.p[0], x: b.x, z: b.z, D: Math.hypot(b.x - L.p[0], b.z - L.p[2])}, a.x, a.z, big(A) && big(B) ? 3 : .6) < 1.5) near++; } } if (both < 3 || near < both * .6) continue;
    const has = new Set(A.p.map(o => o.t)), C = A.p.length >= B.p.length ? [A, B] : [B, A], held = new Set(C[0].p.map(o => o.t)); A.p = C[0].p.concat(C[1].p.filter(o => !held.has(o.t))).sort((a, b) => a.t - b.t); A.q = even(A.p); list.splice(j, 1); again = true; } }   // (one vehicle seen as two)
  const huge = list.filter(big); list = list.filter(T => { if (big(T)) return true; let on = 0; for (const q of T.p) for (const B of huge) { const o = B.q.find(o => Math.abs(o.t - q.t) < .02); if (!o || B.p.length < T.p.length * .5) continue; const a = L.see(o.x, 0, o.z), b = L.see(o.x, 4.3, o.z), c = L.see(q.x, .75, q.z); if (a && b && c && Math.abs(c[0] - a[0]) < (a[1] - b[1]) * .75 && c[1] < a[1] + (a[1] - b[1]) * .02 && c[1] > b[1] - (a[1] - b[1]) * .15) { on++; break; } } return on < T.p.length * .45; });
  return list;
}
// After dark: pairs of white lamps coming, pairs of red ones going. A lamp is far brighter than the light it throws on the road, and its height is known, so it too gives a place in metres.
function lamps(S, d, bg, skip, t, found) {
  const {w, h, list} = S, N = w * h, on = [new Uint8Array(N), new Uint8Array(N)], sum = [new Int32Array((w + 1) * h), new Int32Array((w + 1) * h)]; for (let i = 0; i < N; i++) { if (skip[i]) continue; const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = bgLum(d, i), m = bgLum(bg, i); on[1][i] = l > 178 && l > m + 34 ? 1 : 0; on[0][i] = r > 88 && r - (g + b) / 2 > 34 && r - bg[i * 4] > 16 ? 1 : 0; }
  const row = (k, y) => { let c = 0; const r = y * (w + 1), m = y * w; for (let x = 0; x < w; x++) { c += on[k][m + x]; sum[k][r + x + 1] = c; } }, count = u => { const s = sum[u.facing]; let c = 0; for (let j = 0; j < u.x0.length; j++) { const r = (u.y + j) * (w + 1); c += s[r + u.x1[j]] - s[r + u.x0[j]]; } return c; }; for (let y = 0; y < h; y++) { row(0, y); row(1, y); }
  let pool = []; for (const g of list) { const u = g.hulls.find(u => u.ki === 0); if (u && count(u) > u.n * .3) pool.push([g, u]); }
  for (let round = 0; round < 24 && pool.length; round++) { let best = null; pool = pool.filter(([g, u]) => { const c = count(u), v = c - (u.n - c) * .5; if (c < u.n * .3) return false; if (!best || v > best.v) best = {v, c, g, u}; return true; }); if (!best) break; const {g, u} = best, B = g.hulls.find(o => o.ki === 1); let red = 0, all = 1;
    if (B) for (let j = 0; j < B.x0.length; j++) for (let x = B.x0[j]; x < B.x1[j]; x++) { const i = ((B.y + j) * w + x) * 4, o = (d[i + 1] + d[i + 2]) / 2; all++; if (d[i] > o * 1.4 && d[i] - o > 14) red++; }
    found.push({t, x: g.x, z: g.z, D: g.D, hd: g.hd, ki: 0, v: best.v, fill: best.c / u.n, red: 0, bus: red / all, face: u.facing, rgb: [0, 0, 0]}); const e = Math.max(2, Math.round((u.x1[0] - u.x0[0]) * .35)), low = Math.round(u.x0.length * 2.5) + 2; for (let y = Math.max(0, u.y - e); y < Math.min(h, u.y + u.x0.length + (u.facing ? low : e)); y++) { const j = Math.max(0, Math.min(u.x0.length - 1, y - u.y)); for (const k of [0, 1]) { on[k].fill(0, y * w + Math.max(0, u.x0[j] - e), y * w + Math.min(w, u.x1[j] + e)); row(k, y); } } }
  // the light on the road just in front of a pair of headlamps is not another car
  const pool2 = found.filter(a => !(a.face && found.some(b => b !== a && b.face && b.D > a.D + 1 && b.D < a.D + 8 + a.D * .11 && Math.abs((a.x - b.x) * -Math.sin(b.hd) + (a.z - b.z) * Math.cos(b.hd)) < 1.9))); found.length = 0; found.push(...pool2);
}
const big = T => T.p.filter(o => o.ki === 2).length > T.p.length / 2;
// What stands still for the whole clip belongs to the still picture: red buses are looked for there by their colour, cars by being darker or brighter than the road they stand on.
function standing(S, bg, skip, road) {
  const {w, h} = S, N = w * h, out = [], sum = new Int32Array((w + 1) * h);
  for (const [ki, part, cost, is] of [[2, .33, .42, (r, o) => r > o * 1.42 && r - o > road * .2], [0, .62, 1.3, (r, o, l) => l < road * .7]]) {
    const on = new Uint8Array(N); for (let i = 0; i < N; i++) { const o = (bg[i * 4 + 1] + bg[i * 4 + 2]) / 2; on[i] = !skip[i] && is(bg[i * 4], o, bgLum(bg, i)) ? 1 : 0; } const row = y => { let c = 0; for (let x = 0; x < w; x++) { c += on[y * w + x]; sum[y * (w + 1) + x + 1] = c; } }, run = (y, a, b) => y < 0 || y >= h ? 0 : sum[y * (w + 1) + Math.min(w, b)] - sum[y * (w + 1) + Math.max(0, a)]; for (let y = 0; y < h; y++) row(y);
    for (let k = 0; k < 6; k++) { let best = null; for (const g of S.list) { if (ki === 0 && g.D > 62) continue; for (const u of g.hulls) if (u.ki === ki && u.n > 60 && u.n > u.full * .5) { let c = 0, m = 0, r = 0; const e = Math.max(3, Math.round(u.x0.length * .3)); for (let j = 0; j < u.x0.length; j++) { c += run(u.y + j, u.x0[j], u.x1[j]); m += run(u.y + j, u.x0[j] - e, u.x0[j]) + run(u.y + j, u.x1[j], u.x1[j] + e); r += 2 * e; } if (c < u.n * part || (ki === 0 && m > r * .45)) continue; const v = c - (u.n - c) * cost; if (!best || v > best.v) best = {v, g, u, c}; } } if (!best) break; const {g, u} = best; if (!out.some(q => Math.hypot(q.x - g.x, q.z - g.z) < (ki ? 9 : 4))) out.push({kind: KIND[ki], x: g.x, z: g.z, hd: g.hd, D: g.D, fill: best.c / u.n}); for (let y = Math.max(0, u.y - 3); y < Math.min(h, u.y + u.x0.length + 3); y++) { const j = Math.max(0, Math.min(u.x0.length - 1, y - u.y)); on.fill(0, y * w + Math.max(0, u.x0[j] - 4), y * w + Math.min(w, u.x1[j] + 4)); row(y); } }
  }
  return out;
}
export function paint([r, g, b], road, night, red = 0) {
  if (night) return 'unknown'; const hi = Math.max(r, g, b), lo = Math.min(r, g, b), s = hi ? (hi - lo) / hi : 0, l = (r * 77 + g * 150 + b * 29) / 256 / road; if (red > .3) return 'red';
  if (s > .26 && hi > road * .5) { const d = hi - lo, u = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; return u < .5 || u > 5.3 ? 'red' : u < 1.3 ? 'yellow' : u < 2.9 ? 'green' : u < 4.5 ? 'blue' : 'red'; }
  return l < .62 ? 'black' : l < 1.15 ? 'grey' : l < 1.7 ? 'silver' : 'white';
}
export const blank = (ignore, w, h) => { const o = new Uint8Array(w * h); for (const [x0, y0, x1, y1] of ignore) for (let y = Math.floor(y0 * h); y < Math.min(h, y1 * h); y++) o.fill(1, y * w + Math.floor(x0 * w), y * w + Math.min(w, Math.ceil(x1 * w))); return o; };

// The same file is its own worker, so that the city does not stutter while a clip is looked at.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const {id, frames, roads, eye, ignore, w, h, night} = e.data; try { const skip = blank(ignore, w, h); self.postMessage({id, seen: film(frames, stands({roads}, eye, w, h, skip, {night}), skip)}); } catch (err) { self.postMessage({id, error: String(err)}); } };
