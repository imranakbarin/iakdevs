// Real city: the traffic. Pure (no THREE, no DOM). Vehicles keep left on the real carriageways, keep their distance, stop at the signals that really stand there and give way where roads meet.
// Vehicles a street camera has filmed are put where they were on the road at that moment (replay) and then drive on like the others.
export const KINDS = {car: {len: 4.3, v: 1}, suv: {len: 4.7, v: 1}, taxi: {len: 4.9, v: 1}, van: {len: 5.9, v: .95}, bus: {len: 11.2, v: .82}, lorry: {len: 8.6, v: .85}, cycle: {len: 1.8, v: .52}};
export const PAINT = {black: '#14161a', grey: '#5b6066', silver: '#a9aeb1', white: '#dcdeda', blue: '#1f3a63', red: '#8d1a1c', green: '#25493a', yellow: '#c79a2a', brown: '#4d3c30'};
const MIX = [['black', 25], ['grey', 26], ['silver', 9], ['white', 17], ['blue', 13], ['red', 7], ['green', 2], ['brown', 1]], KMIX = [['car', 38], ['suv', 17], ['taxi', 17], ['van', 12], ['bus', 11], ['lorry', 3], ['cycle', 9]];
export const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (list, r) => { let n = r() * list.reduce((s, x) => s + x[1], 0); for (const [k, w] of list) if ((n -= w) < 0) return k; return list[0][0]; };
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
export function network(meta) {   // directed edges with lanes
  const edges = [], out = new Map(), into = new Map();
  for (const r of meta.roads) for (const back of r.one ? [0] : [0, 1]) {
    const p = back ? [...r.p].reverse() : r.p, cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const half = r.one ? r.w : r.w / 2, n = Math.max(1, Math.round(half / 3.4)), lw = half / n;
    const e = {id: edges.length, p, cum, len: cum[cum.length - 1], from: back ? r.b : r.a, to: back ? r.a : r.b, n, off: [...Array(n)].map((_, i) => r.w / 2 - lw * (i + .5)), c: r.c, name: r.n, stops: (back ? r.dn : r.up).filter(s => s > .5).map(s => ({s: Math.min(s, cum[cum.length - 1] - .3), g: -1})), road: r, twin: null}; if (e.len < .5) continue; edges.push(e);
    (out.get(e.from) || out.set(e.from, []).get(e.from)).push(e); (into.get(e.to) || into.set(e.to, []).get(e.to)).push(e);
  }
  for (const e of edges) { e.next = (out.get(e.to) || []).filter(x => x.road !== e.road).map(x => ({e: x, turn: wrapA(heading(x, .5) - heading(e, e.len - .5))})).filter(x => Math.abs(x.turn) < 1.95); e.fresh = !(into.get(e.from) || []).some(x => x.road !== e.road); e.meet = (into.get(e.to) || []).filter(x => x.road !== e.road).length > 0; }
  return edges;
}
export function heading(e, s) { const i = seg(e, s), a = e.p[i], b = e.p[i + 1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }   // (in the ground plane: 0 = east, clockwise seen from above)
function seg(e, s) { let i = 0; while (i < e.cum.length - 2 && e.cum[i + 1] < s) i++; return i; }
export function point(e, s, off) { const i = seg(e, s), a = e.p[i], b = e.p[i + 1], l = e.cum[i + 1] - e.cum[i] || 1, t = (s - e.cum[i]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + (b[0] - a[0]) * t + dz * off, a[1] + (b[1] - a[1]) * t - dx * off]; }

export function createTraffic(meta, {seed = 5, rnd = mulberry(seed)} = {}) {
  const edges = network(meta), list = [], groups = signalGroups(edges), entries = edges.filter(e => e.fresh && e.len > 3); let id = 0, clock = 0, target = 40, wait = 0, script = null;
  const lane = (e, l) => e.off[Math.min(l, e.n - 1)];
  // a position on a vehicle's route, however far ahead or behind, with the corners rounded off
  function raw(v, d) {
    let i = v.i, s = v.s + d; while (s > v.route[i].len && i < v.route.length - 1) { s -= v.route[i].len; i++; } while (s < 0 && i > 0) { i--; s += v.route[i].len; } const e = v.route[i], p = point(e, s, lane(e, v.lane) + v.drift);
    const o = s > e.len / 2 ? v.route[i + 1] : v.route[i - 1]; if (!o) return p; const R = Math.min(5, e.len / 2, o.len / 2), near = s > e.len / 2 ? e.len - s : s; if (near >= R || R < .05) return p;
    const q = point(o, s > e.len / 2 ? s - e.len : o.len + s, lane(o, v.lane) + v.drift), t = near / R, k = .5 - .25 * t * (3 - t * t); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }   // (each half runs a little past its end, straight on, and the two are blended)
  const REACH = [-3, -1.5, 0, 1.5, 3];
  function pose(v) { let x = 0, z = 0; for (const d of REACH) { const p = raw(v, d); x += p[0]; z += p[1]; } const h = Math.min(4.5, v.len * .42), a = raw(v, h), a1 = raw(v, h * .6), b = raw(v, -h), b1 = raw(v, -h * .6); v.x = x / 5; v.z = z / 5; v.yaw = Math.atan2(-(a[1] + a1[1] - b[1] - b1[1]), a[0] + a1[0] - b[0] - b1[0]); return v; }
  function extend(v) { while (v.route.length - v.i < 5) { const e = v.route[v.route.length - 1], big = v.kind === 'bus' || v.kind === 'lorry', opt = e.next.map(n => [n, (n.e.c === e.c ? 3 : n.e.c === 'p' ? 2 : big ? .02 : .5) * (Math.abs(n.turn) < .5 ? 3 : 1) * (Math.min(n.e.len, 30) / 30 + .3)]); if (v.live) { const way = opt.map(o => o[0]).filter(n => !v.been.has(n.e.road) && Math.cos(heading(n.e, n.e.len) - v.out) > -.3).sort((a, b) => Math.abs(a.turn) + (a.e.c === 'p' ? 0 : .8) - Math.abs(b.turn) - (b.e.c === 'p' ? 0 : .8)); if (!way.length) break; v.been.add(way[0].e.road); v.route.push(way[0].e); continue; }   // (a real bus goes on the way it was going, and out)
      if (!opt.length) break; v.route.push(pick(opt, rnd).e); } if (v.i > 3) { v.route.splice(0, v.i - 3); v.i = 3; } }
  function add(kind, colour, e, s, extra = {}) { const n = e.n, v = {id: ++id, kind, colour, len: KINDS[kind].len, route: [e], i: 0, s, lane: extra.lane ?? (kind === 'bus' || kind === 'cycle' ? 0 : Math.floor(rnd() * n)), v: 6, want: 8.6 * KINDS[kind].v * (.88 + rnd() * .22), drift: kind === 'cycle' ? 1.1 : (rnd() - .5) * .3, fade: 0, gone: false, brake: 0, stuck: 0, seen: null, seed: rnd(), ...extra}; extend(v); pose(v); list.push(v); return v; }
  const clear = (e, s, l, gap) => !list.some(o => !o.gone && o.route[o.i] === e && Math.min(o.lane, e.n - 1) === Math.min(l, e.n - 1) && Math.abs(o.s - s) < gap + o.len);
  const newKind = e => { const k = pick(KMIX, rnd); return k === 'bus' && (e.c !== 'p' || api.realBuses) ? 'car' : k; }, colourFor = k => k === 'bus' ? 'red' : k === 'taxi' ? (rnd() < .86 ? 'black' : pick(MIX, rnd)) : k === 'van' ? (rnd() < .6 ? 'white' : pick(MIX, rnd)) : k === 'lorry' ? (rnd() < .5 ? 'white' : pick(MIX, rnd)) : pick(MIX, rnd);
  function fill(n) { let tries = 0; const long = edges.filter(e => e.len > 9), w = long.map(e => [e, e.len * e.n * (e.c === 'p' ? 1.4 : .6)]); while (list.length < n && tries++ < n * 12) { const e = pick(w, rnd), s = 3 + rnd() * (e.len - 6), k = newKind(e), l = k === 'bus' || k === 'cycle' ? 0 : Math.floor(rnd() * e.n); if (clear(e, s, l, 9)) { const v = add(k, colourFor(k), e, s, {lane: l}); v.fade = 1; } } }

  function signal(st) { return st.g < 0 ? 'green' : groups[st.g].state(clock)[st.phase]; }
  function ahead(v) {   // the nearest thing to stop for: a vehicle in front, a red light, a junction somebody else is using, people on a crossing
    let gap = 60, dv = 0, base = -v.s; const reach = 12 + v.v * 4;
    for (let k = v.i; k < v.route.length && base < reach; k++) {
      const e = v.route[k], ln = Math.min(v.lane, e.n - 1);
      for (const o of e.on) if (o !== v && !(o.kind === 'cycle' && v.kind !== 'cycle' && e.n > 0 && Math.abs((lane(o.route[o.i], o.lane) + o.drift) - (lane(e, ln) + v.drift)) > 1.25) && !(v.kind === 'cycle' && o.kind !== 'cycle' && Math.abs((lane(e, o.lane) + o.drift) - (lane(e, ln) + v.drift)) > 1.25)) { if (Math.min(o.lane, e.n - 1) !== ln) continue; const d = base + o.s; if (d > .01 || (Math.abs(d) <= .01 && o.id < v.id)) { const g = d - (o.len + v.len) / 2; if (g < gap) { gap = g; dv = v.v - o.v; } } }
      if (v.calls && v.calls.length && v.calls[0].e === e) { const d = base + v.calls[0].s - 1; if (d < gap) { gap = Math.max(.05, d + 1.9); dv = v.v; } }   // (a real bus and its next stop)
      for (const st of e.stops) { const d = base + st.s - v.len / 2; if (d > -1.2 && d < gap) { const c = signal(st); if (c === 'red' || (c === 'amber' && d > v.v * v.v / 6)) { gap = Math.max(.05, d - .4); dv = v.v; } } }
      for (const b of e.blocks) { const d = base + b.s - v.len / 2 - 2.2; if (b.n > 0 && d > -.5 && d < gap && d > v.v * v.v / 9 - 1) { gap = Math.max(.05, d); dv = v.v; } }
      const end = base + e.len; if (e.meet && k < v.route.length - 1 && end > -1 && end < reach) { const node = claims.get(e.to); if (node && node.v !== v && node.e !== e && node.v.route[node.v.i + (node.v.route[node.v.i] === node.e ? 1 : 0)] !== undefined && !(node.v.stood > 4)) { const d = end - v.len / 2 - 3.5; if (d > -1.5 && d < gap) { gap = Math.max(.05, d); dv = v.v; } } else if (!node && end < 11 + v.v) claims.set(e.to, {v, e, i: k}); }
      base += e.len;
    }
    // where two streams join, the other vehicle is on another stretch: look at what is really in front
    const cx = Math.cos(v.yaw), cz = -Math.sin(v.yaw), here = v.route[v.i]; for (const o of list) { if (o === v || o.gone || (o.route[o.i] === here && Math.min(o.lane, here.n - 1) === Math.min(v.lane, here.n - 1)) || o.kind === 'cycle' || v.kind === 'cycle' || (v.v < .3 && o.v < .3 && v.stood > 5 && !(o.stood > v.stood))) continue; const dx = o.x - v.x, dz = o.z - v.z; if (Math.abs(dx) > 16 || Math.abs(dz) > 16) continue; const f = dx * cx + dz * cz; if (f <= .1 || Math.abs(dx * cz - dz * cx) > 2.3 || Math.cos(o.yaw - v.yaw) < .4) continue; const back = -dx * Math.cos(o.yaw) + dz * Math.sin(o.yaw); if (back > f || (back === f && o.id > v.id)) continue;   // (each has the other in front: the one further back waits)
      const g = f - (o.len + v.len) / 2; if (g < gap) { gap = g; dv = v.v - o.v; } }
    if (api.guest) { const dx = api.guest.x - v.x, dz = api.guest.z - v.z, f = dx * cx + dz * cz, g = f - v.len / 2 - 1.6; if (f > v.len / 2 && f < 26 && Math.abs(dx * cz - dz * cx) < 1.5 && g < gap) { gap = Math.max(.05, g); dv = v.v; } }   // (somebody on foot in the road)
    return [gap, dv];
  }
  const claims = new Map();
  function step(dt) {
    clock += dt; for (const v of list) if (v.stood > (api.patient ? 400 : v.live ? 200 : 75) && !v.seen) v.gone = true;   // (a knot that will not come undone: longer than any red light)
    for (const e of edges) { e.on = []; } for (const v of list) if (!v.gone) v.route[v.i].on.push(v);
    for (const [n, c] of claims) { const v = c.v, k = v.route.indexOf(c.e); if (v.gone || !list.includes(v) || (k >= 0 && k < v.i && v.s > v.len / 2 + 2.5) || (k < 0) || v.stood > 6 || (k >= v.i && dist(v, k) > 24)) claims.delete(n); }
    for (const v of list) {
      if (v.gone) { v.fade -= dt * 1.4; continue; } v.fade = Math.min(1, v.fade + dt * 1.4);
      if (v.path) { follow(v, dt); continue; }
      if (v.hold > 0) { v.hold -= dt; v.v = 0; v.brake = 1; continue; }   // (filmed standing still)
      if (v.calls && v.calls.length) { const c = v.calls[0], k = v.route.indexOf(c.e, Math.max(0, v.i - 1)); if (k < 0 || k < v.i || (k === v.i && v.s > c.s + 3)) v.calls.shift(); else if (k === v.i && Math.abs(v.s - c.s) < 3.5 && v.v < .4) { v.dwell = (v.dwell || 0) + dt; v.v = 0; v.brake = 1; v.stood = 0; if (v.dwell > (c.wait ??= 9 + v.seed * 7)) { v.calls.shift(); v.dwell = 0; } continue; } }
      const [gap, dv] = ahead(v), bend = Math.abs(wrapA(headAt(v, 7) - headAt(v, -1))), want = Math.min(v.want, bend > .35 ? 4.6 : bend > .15 ? 6.8 : 99), s0 = 1.9, need = s0 + Math.max(0, v.v * 1.15 + v.v * dv / (2 * Math.sqrt(1.5 * 2.4))); let a = 1.5 * (1 - Math.pow(v.v / want, 4) - Math.pow(need / Math.max(.15, gap), 2)); a = Math.max(-6.5, a); v.brake += ((a < -.5 || v.v < .2 ? 1 : 0) - v.brake) * Math.min(1, dt * 7); v.v = Math.max(0, v.v + a * dt); v.stood = v.v < .15 ? (v.stood || 0) + dt : 0; v.stuck = v.v < .15 && gap > 3 ? v.stuck + dt : v.v < .15 ? v.stuck + dt * .25 : 0;
      go(v, v.v * dt);
    }
    for (let i = list.length - 1; i >= 0; i--) if (list[i].gone && list[i].fade <= 0) list.splice(i, 1); for (const v of list) { const y = v.yaw; pose(v); const d = wrapA(v.yaw - y), m = dt * (.5 + v.v * .35); v.yaw = y + Math.max(-m, Math.min(m, d)); }   // (nothing turns on the spot)
    wait -= dt; if (wait <= 0 && list.filter(v => !v.gone).length < target && entries.length) { wait = .25 + rnd() * .7; const e = pick(entries.map(e => [e, e.c === 'p' ? 4 : 1]), rnd), k = newKind(e), l = k === 'bus' || k === 'cycle' ? 0 : Math.floor(rnd() * e.n); if (clear(e, 1, l, 8)) add(k, colourFor(k), e, 1, {lane: l}); }
    if (script) { script.t += dt; while (script.q.length && script.q[0].at <= script.t) { const x = script.q.shift(); play(x); } if (!script.q.length && script.t > script.len) script = null; }
  }
  const dist = (v, k) => { let d = -v.s; for (let i = v.i; i <= k; i++) d += v.route[i].len; return d; };
  const headAt = (v, d) => { let i = v.i, s = v.s + d; while (s > v.route[i].len && i < v.route.length - 1) { s -= v.route[i].len; i++; } while (s < 0 && i > 0) { i--; s += v.route[i].len; } return heading(v.route[i], Math.max(0, Math.min(v.route[i].len, s))); };
  function go(v, d) { v.s += d; v.odo = (v.odo || 0) + d; while (v.s > v.route[v.i].len) { if (v.i >= v.route.length - 1) { v.s = v.route[v.i].len; v.gone = true; return; } v.s -= v.route[v.i].len; v.i++; extend(v); } }
  // ---- what the camera filmed. path: [{t, x, z}] on the ground; the vehicle is held to it as far as it goes
  function locate(x, z, dir) { let best = null; for (const e of edges) for (let i = 0; i < e.p.length - 1; i++) { const a = e.p[i], b = e.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), l = Math.sqrt(l2), side = ((x - a[0]) * dz - (z - a[1]) * dx) / l, d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z), turn = dir === undefined ? 0 : Math.abs(wrapA(Math.atan2(dz, dx) - dir)), half = e.road.w / 2 + .8, wrong = !e.road.one && side < -.4 ? 1.5 : 0, cost = d * (d > half ? 1 : .35) + turn * 5 + wrong; if (!best || cost < best.cost) best = {cost, e, s: e.cum[i] + t * l, side, d, turn}; } return best; }
  function track(path) {   // the filmed points as distance along a route
    const a = path[0], z = path[path.length - 1], dir = Math.atan2(z.z - a.z, z.x - a.x), at = locate(a.x, a.z, dir); if (!at || at.turn > 1 || at.d > at.e.road.w / 2 + 3) return null; const route = [at.e], out = [{t: a.t, d: at.s}]; let base = 0, last = at.s;
    for (const p of path.slice(1)) { let e = route[route.length - 1], best = null, b = base; const tryOn = (e, b, r) => { const q = on(e, p.x, p.z); if (!best || q.d < best.d - .3) best = {...q, r, b}; }; tryOn(e, b, null); for (const n of e.next) { tryOn(n.e, b + e.len, [n.e]); for (const m of n.e.next) tryOn(m.e, b + e.len + n.e.len, [n.e, m.e]); } if (best.r) { for (const r of best.r) { base += route[route.length - 1].len; route.push(r); } } const d = Math.max(last, best.b + best.s); out.push({t: p.t, d}); last = d; }
    const side = path.map(p => { const q = locate(p.x, p.z, dir); return q.side; }).sort((a, b) => a - b)[path.length >> 1]; let l = 0; at.e.off.forEach((o, i) => { if (Math.abs(o - side) < Math.abs(at.e.off[l] - side)) l = i; }); return {route, d: smoothD(out), lane: l, len: last - at.s};
  }
  const on = (e, x, z) => { let best = {d: 1e9, s: 0}; for (let i = 0; i < e.p.length - 1; i++) { const a = e.p[i], b = e.p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < best.d) best = {d, s: e.cum[i] + t * Math.sqrt(l2)}; } return best; };
  function smoothD(q) { return q.map((p, i) => { let n = 0, s = 0; for (let k = -4; k <= 4; k++) { const o = q[Math.max(0, Math.min(q.length - 1, i + k))]; if (Math.abs(k) <= Math.min(i, q.length - 1 - i)) { s += o.d; n++; } } return {t: p.t, d: s / n}; }).reduce((l, p) => { p.d = Math.max(p.d, l.length ? l[l.length - 1].d : 0); l.push(p); return l; }, []); }
  function play(x) {
    const tr = x.tr, e = tr.route[0]; let s = tr.d[0].d; if (list.some(o => o.live && !o.gone && Math.hypot(o.x - x.from.x, o.z - x.from.z) < 12)) return; for (const o of list) if (!o.gone && !o.seen && Math.hypot(o.x - x.from.x, o.z - x.from.z) < 9) o.gone = true;
    const v = add(x.kind, x.colour, e, Math.min(s, e.len - .01), {lane: tr.lane, seen: x.seen}); v.route = [...tr.route]; v.i = 0; extend(v); v.path = tr.d; v.pt = 0; v.fade = .3; v.drift = 0; pose(v);
  }
  function follow(v, dt) { v.pt += dt; const t = v.path[0].t + v.pt, q = v.path; let i = 0; while (i < q.length - 2 && q[i + 1].t < t) i++; const a = q[i], b = q[i + 1], k = Math.max(0, Math.min(1, (t - a.t) / Math.max(.01, b.t - a.t))), d = a.d + (b.d - a.d) * k; let have = v.s; for (let j = 0; j < v.i; j++) have += v.route[j].len; if (v.done === undefined) v.done = have; const m = Math.max(0, d - v.done); v.done += m; v.v += (m / Math.max(dt, .001) - v.v) * Math.min(1, dt * 3); go(v, m); if (t >= q[q.length - 1].t) { v.path = null; v.v = Math.max(1, Math.min(11, v.v)); v.want = Math.max(5, Math.min(10, v.v)); } }
  // stretch: {has(x, z)}: the part of the road the camera sees; ordinary traffic leaves it for the filmed one
  function replay(filmed, stretch) { for (const v of list) if (v.seen || !v.live && stretch(v.x, v.z)) v.gone = true; for (const f of filmed) if (f.still) { const a = locate(f.path[0].x, f.path[0].z, f.hd); if (!a || a.d > a.e.road.w / 2 + 3) continue; let l = 0; a.e.off.forEach((o, i) => { if (Math.abs(o - a.side) < Math.abs(a.e.off[l] - a.side)) l = i; }); const v = add(f.kind, f.colour, a.e, Math.min(a.s, a.e.len - .01), {lane: l, seen: f.seen}); v.v = 0; v.hold = 9; v.fade = .3; } const q = filmed.filter(f => !f.still).map(f => ({...f, tr: track(f.path), from: f.path[0], at: f.path[0].t})).filter(f => f.tr && f.tr.len > 3).sort((a, b) => a.at - b.at); script = {t: 0, q, len: q.length ? Math.max(...q.map(f => f.path[f.path.length - 1].t)) : 0}; const n = q.length + list.filter(v => v.hold > 0).length; while (script.q.length && script.q[0].at <= .15) play(script.q.shift()); return n; }
  for (const e of edges) { e.on = []; e.blocks = []; }
  const api = {realBuses: false, guest: null, patient: false, edges, list, groups, step, fill, replay, track, locate, signal, pose, add, get clock() { return clock; }, set target(n) { target = n; while (list.filter(v => !v.gone).length > n * 1.25) { const o = list.find(v => !v.gone && !v.seen && !v.live); if (!o) break; o.gone = true; } }, get target() { return target; }};
  return api;
}
// Signals that stand close together work together: roads that run the same way have green at the same time.
function signalGroups(edges) {
  const all = []; for (const e of edges) for (const st of e.stops) { const [x, z] = point(e, st.s, 0); all.push({st, x, z, h: heading(e, st.s), g: -1}); } const groups = [];
  for (const a of all) { if (a.g >= 0) continue; const g = groups.length, q = [a]; a.g = g; const m = []; while (q.length) { const c = q.pop(); m.push(c); for (const b of all) if (b.g < 0 && Math.hypot(b.x - c.x, b.z - c.z) < 26) { b.g = g; q.push(b); } } let two = false; for (const c of m) { c.st.g = g; c.st.phase = Math.abs(Math.cos(c.h - m[0].h)) > .72 ? 0 : 1; if (c.st.phase) two = true; }
    const shift = g * 17.3, cyc = two ? 56 : 62, green = [two ? 26 : 44, 18]; groups.push({x: m.reduce((s, c) => s + c.x, 0) / m.length, z: m.reduce((s, c) => s + c.z, 0) / m.length, two, state(t) { const u = (t + shift) % cyc; const one = (a, d) => u >= a && u < a + d ? 'green' : u >= a + d && u < a + d + 3 ? 'amber' : 'red'; return [one(0, green[0]), two ? one(green[0] + 5, cyc - green[0] - 10) : 'red']; }}); }
  return groups;
}
