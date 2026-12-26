// Real city: people on the real footways. Pure. They keep to the paths of the map, wait at the kerb for a gap or for the lights, and nobody in particular is meant by any of them.
import {mulberry, point} from './traffic.mjs';
export function createWalkers(meta, traffic, {seed = 9} = {}) {
  const rnd = mulberry(seed), at = new Map(), E = meta.walks.map((w, i) => { const cum = [0]; for (let k = 1; k < w.p.length; k++) cum.push(cum[k - 1] + Math.hypot(w.p[k][0] - w.p[k - 1][0], w.p[k][1] - w.p[k - 1][1])); const e = {i, p: w.p, cum, len: cum[cum.length - 1], a: w.a, b: w.b, x: !!w.x, n: 0}; for (const k of [w.a, w.b]) (at.get(k) || at.set(k, []).get(k)).push(e); return e; }), list = [];
  // where each crossing cuts the traffic, and which lights guard it
  for (const e of E) if (e.x) { e.cuts = []; const m = point(e, e.len / 2, 0); for (const r of traffic.edges) for (let i = 0; i < r.p.length - 1; i++) { const a = r.p[i], b = r.p[i + 1], c = e.p[0], d = e.p[e.p.length - 1], den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]); if (Math.abs(den) < 1e-6) continue; const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den, u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den; if (t < 0 || t > 1 || u < -.1 || u > 1.1) continue; const s = r.cum[i] + t * (r.cum[i + 1] - r.cum[i]), block = {s, n: 0}; r.blocks.push(block); e.cuts.push({r, s, block, st: r.stops.find(q => Math.abs(q.s - s) < 9) || null}); } e.mid = m; }
  const main = E.filter(e => !e.x && e.len > 6).map(e => ({e, w: e.len * (meta.roads.some(r => r.c === 'p' && r.p.some(q => Math.hypot(q[0] - e.p[0][0], q[1] - e.p[0][1]) < 45)) ? 2.4 : 1)})), total = main.reduce((s, m) => s + m.w, 0);
  const kept = p => api.gate && api.gate.shut && api.gate.in(p.x, p.z), spot = p => { let n = rnd() * total, e = main[0].e; for (const m of main) if ((n -= m.w) < 0) { e = m.e; break; } p.e = e; p.s = rnd() * e.len; place(p, 1); };
  function move(p) { p.next = null; do spot(p); while (kept(p)); }
  function add() { const p = {id: list.length, e: null, s: 0, d: rnd() < .5 ? 1 : -1, off: (rnd() - .5) * 2.2, v: 1.05 + rnd() * .6, now: 1.2, phase: rnd() * 6.28, seed: rnd(), wait: 0, x: 0, z: 0, yaw: 0}; list.push(p); move(p); }
  function place(p, k) { const q = point(p.e, p.s, p.off * (p.e.x ? .7 : 1)), a = point(p.e, Math.min(p.e.len, p.s + .4), 0), b = point(p.e, Math.max(0, p.s - .4), 0), yaw = Math.atan2(-(a[1] - b[1]) * p.d, (a[0] - b[0]) * p.d); p.x += (q[0] - p.x) * k; p.z += (q[1] - p.z) * k; p.yaw += Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * k; }
  function may(e) { for (const c of e.cuts) { if (c.st) { if (traffic.signal(c.st) !== 'red') return false; } for (const v of traffic.list) { if (v.gone) continue; const i = v.route.indexOf(c.r); if (i < v.i) continue; let d = -v.s + c.s; for (let k = v.i; k < i; k++) d += v.route[k].len; if (d > -v.len / 2 - 1 && d < (c.st ? 4 : 6 + v.v * 5)) return false; } } return true; }
  function step(dt) {
    for (const e of E) if (e.x) for (const c of e.cuts) c.block.n = 0;
    for (const p of list) {
      if (p.next) { p.wait += dt; if (p.wait > .3 && (may(p.next.e) || p.wait > 75)) { enter(p, p.next.e, p.next.d); p.next = null; p.wait = 0; } else { p.now *= Math.max(0, 1 - dt * 8); continue; } }
      const G = api.gate; if (G && G.shut) { const q = point(p.e, Math.max(0, Math.min(p.e.len, p.s + p.d * .6)), 0), here = G.in(p.x, p.z, 1), back = 2 + p.seed * 9; if (!here && !G.in(p.x, p.z, back) && G.in(...point(p.e, Math.max(0, Math.min(p.e.len, p.s + p.d * 1.2)), 0), back)) { p.now *= Math.max(0, 1 - dt * 6); continue; } if (!here && G.in(q[0], q[1], 1.2)) { p.now *= Math.max(0, 1 - dt * 8); continue; } if (here) p.now = Math.max(p.now, p.v * 1.75); }   // (a bridge about to open: nobody goes on, whoever is on hurries off)
      p.now += ((p.e.x ? p.v * 1.12 : p.v) - p.now) * Math.min(1, dt * 3); p.s += p.now * dt * p.d; p.phase += p.now * dt * 4.4;
      if (p.s < 0 || p.s > p.e.len) { const k = p.d > 0 ? p.e.b : p.e.a, opt = at.get(k).filter(e => e !== p.e); p.s = Math.max(0, Math.min(p.e.len, p.s)); if (!opt.length) p.d = -p.d; else { const out = opt.map(e => { const d = e.a === k ? 1 : -1, a = d > 0 ? e.p[0] : e.p[e.p.length - 1], b = d > 0 ? e.p[1] : e.p[e.p.length - 2], yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); return {e, d, w: (1.25 + Math.cos(yaw - p.yaw)) * (e.x ? .7 : 1)}; }); let n = rnd() * out.reduce((s, o) => s + o.w, 0), c = out[0]; for (const o of out) if ((n -= o.w) < 0) { c = o; break; } if (c.e.x && !p.e.x) { p.next = c; p.wait = 0; } else enter(p, c.e, c.d); } }
      if (p.e.x) for (const c of p.e.cuts) c.block.n++;
      place(p, Math.min(1, dt * 5));
    }
  }
  function enter(p, e, d) { if (d !== p.d) p.off = -p.off; p.e = e; p.d = d; p.s = d > 0 ? 0 : e.len; }
  const api = {gate: null, move, list, step, setCount(n) { while (list.length < n) add(); if (list.length > n) list.length = n; }, edges: E};
  return api;
}
