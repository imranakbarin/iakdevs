// Real city: a bridge that opens. Pure (no THREE, no DOM). Lights and barriers stop the road, everybody on the leaves walks or drives off, the leaves go up, the ship that has been waiting in the river passes, and all of it goes back.
// s runs along the bridge from the first tower to the second, t across it. When it opens here is made up; the page says so.
export const UP = 78 * Math.PI / 180, RAISE = 32;   // how far the leaves go up, and the seconds they take
export function frame(spec) {
  const [ax, az] = spec.a, [bx, bz] = spec.b, len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
  return {len, ux, uz, at: (s, t) => [ax + ux * s - uz * t, az + uz * s + ux * t], of: (x, z) => [(x - ax) * ux + (z - az) * uz, (z - az) * ux - (x - ax) * uz]};
}
const ease = k => k * k * (3 - 2 * k);
export function createLift(spec, traffic, people) {
  const F = frame(spec), {hinge, bar, wide, wait, half} = spec, lo = hinge - 1, hi = F.len - hinge + 1, blocks = [], ship = {t: -wait, dir: 1, v: 0, yaw: 0, swing: 0};
  const onLeaf = (x, z, m = 0) => { const [s, t] = F.of(x, z); return Math.abs(t) < wide + 2 && s > lo - m && s < hi + m; }, between = (x, z) => { const [s, t] = F.of(x, z); return Math.abs(t) < wide && s > bar && s < F.len - bar; };
  // the stop lines: on every lane that runs onto the bridge
  for (const e of traffic.edges) for (let i = 0; i < e.p.length - 1; i++) { const a = F.of(...e.p[i]), b = F.of(...e.p[i + 1]); for (const [line, d] of [[bar, 1], [F.len - bar, -1]]) if ((b[0] - a[0]) * d > 0 && (a[0] - line) * (b[0] - line) <= 0 && a[0] !== b[0]) { const k = (line - a[0]) / (b[0] - a[0]); if (Math.abs(a[1] + (b[1] - a[1]) * k) > wide) continue; const q = {s: e.cum[i] + k * (e.cum[i + 1] - e.cum[i]), n: 0}; e.blocks.push(q); blocks.push(q); } }
  people.gate = {shut: false, in: onLeaf};
  let state = 'rest', t = 0, up = 0, arm = 0, guest = null, blocked = false; const go = s => { state = s; t = 0; };
  const hold = on => { for (const b of blocks) b.n = on ? 1 : 0; people.gate.shut = on; traffic.patient = on; };
  function sail(dt) {   // the ship keeps clear until the way is open, then goes through under engine, and swings round to wait on the other side
    const d = ship.dir, p = ship.t * d; if (state === 'rest' || state === 'free') { if (p > wait - 1 && ship.v < .05) { ship.dir = -d; ship.swing = 1; } }
    if (ship.swing > 0) { ship.swing = Math.max(0, ship.swing - dt / 45); ship.v = 0; return; }
    const open = state === 'pass' || state === 'close' || p > 0, end = open ? wait : -half - 32, left = end - p, sailing = state !== 'rest' || p > -wait + 1, want = sailing ? Math.min(4.8, Math.sqrt(Math.max(0, left) * .22)) : 0; ship.v += Math.max(-.6, Math.min(.16, want - ship.v)) * Math.min(1, dt * 3); if (ship.v < .02 && left < 1.2) ship.v = 0; ship.v = Math.max(0, ship.v); ship.t += ship.v * dt * d;
  }
  function step(dt) {
    t += dt; blocked = false; const p = ship.t * ship.dir;
    if (state === 'stop') {
      const cars = traffic.list.filter(v => !v.gone && between(v.x, v.z)), folk = people.list.filter(q => onLeaf(q.x, q.z)); if (t > 70) { for (const v of cars) v.gone = true; for (const q of folk) people.move(q); }   // (whoever still has not got off by now is simply taken off)
      arm = !cars.length || t > 12 ? Math.min(1, arm + dt / 4) : arm; blocked = !!guest && onLeaf(...guest, .5); if (t > 7 && arm >= 1 && !cars.length && !folk.length && !blocked) go('open');
    } else if (state === 'open') { up = Math.min(1, t / RAISE); if (up >= 1) go('pass'); }
    else if (state === 'pass') { if (p > half + 30) go('close'); }
    else if (state === 'close') { up = Math.max(0, 1 - t / RAISE); if (up <= 0) go('free'); }
    else if (state === 'free') { arm = Math.max(0, arm - dt / 4); if (arm <= 0) { hold(false); go('rest'); } }
    sail(dt); ship.yaw = Math.PI * ease(ship.swing);
  }
  const ready = () => state === 'rest' && ship.swing <= 0 && ship.t * ship.dir < 2 - wait;   // (the ship lies waiting, her bow towards the bridge)
  const text = () => state === 'stop' ? blocked ? 'The bridge is about to open: please step off the leaves.' : 'The road is being cleared for a ship.' : state === 'open' ? 'The bridge is opening.' : state === 'pass' ? 'The bridge is open for the ship.' : state === 'close' ? 'The bridge is closing.' : state === 'free' ? 'The road is free again.' : '';
  return {frame: F, spec, ship, step, onLeaf, text, ask() { if (!ready()) return false; hold(true); go('stop'); return true; }, set guest(g) { guest = g; }, get ready() { return ready(); }, get state() { return state; }, get angle() { return UP * ease(up); }, get arm() { return ease(arm); }, get lamp() { return state === 'rest' ? 2 : state === 'stop' && t < 3 ? 1 : 0; }, get shut() { return state !== 'rest'; }};
}
// A triangle (corners as arrays of numbers, x y z first) cut by the planes s = at[i]; f(x, z) gives s. Returns [slab, corner, corner, corner] pieces.
export function slice(tri, f, at) {
  const out = [], pieces = [], cut = (poly, v) => { const a = [], b = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], sp = f(p[0], p[2]) - v, sq = f(q[0], q[2]) - v; (sp < 0 ? a : b).push(p); if (sp < 0 !== sq < 0) { const k = sp / (sp - sq), m = p.map((x, j) => x + (q[j] - x) * k); a.push(m); b.push(m); } } return [a, b]; };
  let poly = tri; at.forEach((v, i) => { if (poly.length < 3) return; const [a, b] = cut(poly, v); if (a.length > 2) out.push([i, a]); poly = b; }); if (poly.length > 2) out.push([at.length, poly]); for (const [i, p] of out) for (let k = 1; k < p.length - 1; k++) pieces.push([i, p[0], p[k], p[k + 1]]); return pieces;
}
