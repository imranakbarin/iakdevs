// Real city: the river boats that are really on their way. Pure. TfL says when each is due at each pier; here it sails so as to be there then, lies alongside, and goes on.
// Where it is between two piers is worked out from those times, not reported.
export const V = 5.6, A = .16, LEN = 38;   // cruising speed (m/s), how gently it gathers way and loses it, how long it is
const T0 = V / A, D0 = V * T0 / 2, LOST = 60e3;
export const togo = t => t <= 0 ? 0 : t < T0 ? A * t * t / 2 : D0 + V * (t - T0);   // how far off it is, so many seconds before it is due
// spec.up / spec.down: the way through this part of the river, as [x, z], [x, z, pier] (only for a boat that calls there) or [x, z, pier, 1] (where it lies)
export function course(points, calls) {
  const P = points.filter(p => !p[2] || calls.has(p[2])), out = [], berth = new Map(), n = P.length, at = i => P[Math.max(0, Math.min(n - 1, i))]; let s = 0, last = null;
  const put = (x, z) => { if (last) s += Math.hypot(x - last[0], z - last[1]); last = [x, z, s]; out.push(last); };
  for (let i = 0; i < n - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(2, Math.ceil(l / 3)), t1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || l, t3 = Math.hypot(d[0] - c[0], d[1] - c[1]) || l; if (b[3]) berth.set(b[2], s + (last ? Math.hypot(b[0] - last[0], b[1] - last[1]) : 0));
    const tan = (p, q, r, f, g) => [0, 1].map(k => (f ? (q[k] - p[k]) / f : 0) * g / (f + g) + (r[k] - q[k]) / g * f / (f + g)), u = tan(a, b, c, t1, l), v = tan(b, c, d, l, t3).map((_, k) => (c[k] - b[k]) / l * t3 / (l + t3) + (d[k] - c[k]) / t3 * l / (l + t3)); for (let j = 0; j < m; j++) { const k = j / m, k2 = k * k, k3 = k2 * k; put(...[0, 1].map(q => (2 * k3 - 3 * k2 + 1) * b[q] + (k3 - 2 * k2 + k) * l * u[q] + (3 * k2 - 2 * k3) * c[q] + (k3 - k2) * l * v[q])); } }
  put(at(n)[0], at(n)[1]); if (at(n)[3]) berth.set(at(n)[2], s);
  const pos = q => { q = Math.max(0, Math.min(s, q)); let i = 0, j = out.length - 1; while (j - i > 1) { const m = i + j >> 1; out[m][2] <= q ? i = m : j = m; } const a = out[i], b = out[j], k = (q - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  return {len: s, berth, pos, yaw(q) { const a = pos(q - 9), b = pos(q + 9); return Math.atan2(a[1] - b[1], b[0] - a[0]); }};
}
export function createBoats(spec) {
  const names = Object.fromEntries(spec.piers.map(p => [p.id, p])), order = {}, runs = new Map(), done = new Map(); for (const d of ['up', 'down']) order[d] = spec[d].filter(p => p[3]).map(p => p[2]);
  function feed(items, now) {   // the whole answer: what is no longer in it, and not about to happen, is no longer due
    const seen = new Set(); for (const p of items) { const t = Date.parse(p.expectedArrival), way = p.direction === 'inbound' ? 'up' : p.direction === 'outbound' ? 'down' : ''; if (!way || !order[way].includes(p.naptanId) || !(t > now - 90e3) || !p.vehicleId) continue; const key = p.vehicleId + '|' + p.lineId + '|' + way; if (now - (done.get(key) ?? -1e18) < 15 * 60e3) continue;
      const r = runs.get(key) || runs.set(key, {key, way, line: String(p.lineName).slice(0, 5), to: '', due: new Map(), been: new Set(), path: null, s: 0, v: 0, fade: 0, lie: 0, held: 0}).get(key); r.to = String(p.destinationName || p.towards || '').replace(/ Pier.*$/, '').slice(0, 26); if (r.been.has(p.naptanId)) continue; r.due.set(p.naptanId, t); seen.add(key + p.naptanId); }
    for (const r of runs.values()) for (const [id, t] of r.due) if (!seen.has(r.key + id) && t > now + LOST) r.due.delete(id); for (const [k, r] of runs) if (!r.due.size && !r.path) runs.delete(k); for (const [k, t] of done) if (now - t > 15 * 60e3) done.delete(k);
  }
  const nextOf = r => { let a = null; for (const id of order[r.way]) if (r.due.has(id) && !r.been.has(id) && (!r.path || r.path.berth.has(id))) { a = {id, t: r.due.get(id)}; break; } return a; };
  function set(r, now) {   // is it on this stretch of the river yet? Then where?
    const n = nextOf(r); if (!n) { runs.delete(r.key); return; } const ids = order[r.way], i = ids.indexOf(n.id), before = i > 0 ? ids[i - 1] : null, calls = new Set([...r.due.keys(), ...before ? [before] : []]), path = course(spec[r.way], calls), left = (n.t - now) / 1000, S = path.berth.get(n.id), from = before ? path.berth.get(before) : -1, at = S - togo(left); if (at < 1 && from < 0) return; if (at < from - V * 150) return;   // (it cannot have lain at the pier before for longer than that)
    r.path = path; r.s = Math.max(at, from, 0); r.v = r.s > from + 1 && left > 0 ? Math.min(V, A * left) : 0; if (before) { r.been.add(before); if (r.s <= from + 1) { r.pier = before; r.lie = 0; } } pose(r);
  }
  function pose(r) { [r.x, r.z] = r.path.pos(r.s); r.yaw = r.path.yaw(r.s); }
  // who gives way: looks along both courses; where they come close, the one that has farther to go to that place waits short of it. Returns how far off it has to stop
  function way(r, o) {
    if (Math.hypot(o.x - r.x, o.z - r.z) > 230) return 1e9; let a = 1e9, b = 1e9; const n = 11, q = [...Array(o.pier ? 1 : n)].map((_, j) => o.path.pos(o.s + j * 10)); for (let i = 0; i < n; i++) { const [x, z] = r.path.pos(r.s + i * 10); for (let j = 0; j < q.length; j++) if (Math.hypot(q[j][0] - x, q[j][1] - z) < 11.5) { a = Math.min(a, i); b = Math.min(b, j); } }
    return a > n || (o.pier ? a === 0 : a < b || a === b && r.key < o.key) ? 1e9 : a * 10 - 34;
  }
  function step(now, dt, keep = []) {
    const room = r => { let d = 1e9; for (const o of runs.values()) if (o !== r && o.path) d = Math.min(d, way(r, o)); return d; };
    for (const r of [...runs.values()]) {
      if (!r.path) { set(r, now); if (!r.path) continue; } const n = nextOf(r), end = r.path.len, S = n ? r.path.berth.get(n.id) : end; let want;
      if (r.pier) { r.lie += dt; const go = n ? r.lie > 30 && S - togo((n.t - now) / 1000 + 8) > r.s : r.lie > 45; const busy = r.held < 60 && room(r) < 1e9; if (go && busy) r.held += dt; else if (go) r.pier = null; }
      if (r.pier) want = 0; else if (n) { const goal = S - togo((n.t - now) / 1000); want = Math.max(0, Math.min(7.6, V + (goal - r.s) * .06)); if (S - r.s < D0 + 40) want = Math.min(want, Math.sqrt(2 * A * Math.max(0, S - r.s)) + .12); } else want = V;
      if (!r.pier) { const c = Math.cos(r.yaw), z = -Math.sin(r.yaw), left = keep.some(([x, y, m]) => Math.hypot(x - r.x - c * 26, y - r.z - z * 26) < m) ? 0 : room(r); if (left < 1e9 && r.held < 60) { want = Math.min(want, Math.sqrt(.7 * Math.max(0, left))); if (r.v < 1) r.held += dt; } else if (left === 1e9) r.held = Math.max(0, r.held - dt * .3); }
      r.v += Math.max(-.5 * dt, Math.min(.22 * dt, want - r.v)); r.v = Math.max(0, r.v); r.s = Math.min(n ? S : end, r.s + r.v * dt); if (n && S - r.s < .4) { r.s = S; r.v = 0; if (now > n.t - 45e3) { r.been.add(n.id); r.due.delete(n.id); r.pier = n.id; r.lie = 0; } }
      pose(r); const out = !n && !r.pier ? (end - r.s) / 60 : 1; r.fade = Math.min(1, r.fade + dt / 2.5, Math.max(0, out)); if (!n && end - r.s < 2) { runs.delete(r.key); done.set(r.key, now); }
    }
  }
  function next(now) { let best = null; for (const r of runs.values()) for (const [id, t] of r.due) if (names[id].here && t > now - 20e3 && !r.been.has(id) && (!best || t < best.t)) best = {t, line: r.line, to: r.to, name: names[id].name}; return best; }
  return {feed, step, next, runs, names, get list() { return [...runs.values()].filter(r => r.path); }, clear() { runs.clear(); done.clear(); }};
}
