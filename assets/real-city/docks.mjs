// Real city: the hire-bike docks, with as many bikes in them as TfL counts there now. The racks were set beside the road by scripts/real-city/docks.cjs: [TfL's number, name, x, z, yaw of a bike, places drawn].
import * as THREE from 'three';
import {part, box, rod, merge, kitMaterial, Many, M} from './kit.mjs';
export const GAP = .8;
// pure: which of n places hold a bike, always the same ones for the same count, so that a bike coming in does not shuffle the rest
export function filled(n, bikes, seed) { const o = Array.from({length: n}, (_, i) => { const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453; return [s - Math.floor(s), i]; }).sort((a, b) => a[0] - b[0]), on = new Array(n).fill(0); for (let k = 0; k < Math.min(n, bikes); k++) on[o[k][1]] = 1; return on; }
// the circle round this part of the city. (x, z) are metres from the point the city was drawn from, which is not always the place's own (zero)
export function askDocks({lat, lon, zero = [lat, lon]}, [x0, z0, x1, z1]) { return 'BikePoint?lat=' + (zero[0] - (z0 + z1) / 2 / 111133).toFixed(4) + '&lon=' + (zero[1] + (x0 + x1) / 2 / 111320 / Math.cos(zero[0] * Math.PI / 180)).toFixed(4) + '&radius=' + Math.round(Math.hypot(x1 - x0, z1 - z0) / 2 + 60); }
export function readDocks(rows, places) {   // what TfL's list says about ours
  const by = new Map(places.map(p => [p.id, p])), out = new Map(); for (const r of rows) { const p = by.get('BikePoints_' + r[0]); if (!p) continue; const v = k => { const a = (p.additionalProperties || []).find(q => q.key === k); return a ? +a.value : NaN; }, all = v('NbBikes'), e = v('NbEBikes'), docks = v('NbDocks'); if (!(all >= 0) || !(docks > 0)) continue; out.set(r[0], {bikes: all, e: Math.min(all, e > 0 ? e : 0), docks}); } return out;
}
// how many of the places drawn are full: as they are, or in proportion where more places are there than fit here
export const share = (d, n) => d.docks <= n ? Math.min(n, d.bikes) : d.bikes ? Math.max(1, Math.round(d.bikes / d.docks * n)) : 0;
export function countText(got) { if (!got || !got.size) return ''; let b = 0, e = 0; for (const d of got.values()) { b += d.bikes; e += d.e; } return 'Hire bikes: ' + (b || 'none') + ' at ' + got.size + (got.size > 1 ? ' docks' : ' dock') + ' here' + (e ? ', ' + e + ' electric' : ''); }
function bike() {
  const g = [], RED = '#c3161c', tube = (x0, y0, x1, y1, r = .022, c = RED) => { const l = Math.hypot(x1 - x0, y1 - y0); return rod(r, r, l, c, M.PAINT, {x: (x0 + x1) / 2, y: (y0 + y1) / 2, rz: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2}, 5); };
  for (const x of [-.54, .54]) g.push(part(new THREE.TorusGeometry(.31, .026, 4, 16), '#0d0e0f', 0, {x, y: .335}), rod(.05, .05, .1, '#8d9294', M.METAL, {x, y: .335, rx: Math.PI / 2}, 6));
  g.push(tube(-.54, .335, -.16, .32), tube(-.16, .32, .40, .74, .034), tube(-.16, .32, -.27, .78), tube(.54, .335, .40, .98, .026), box(.44, .24, .05, '#fff', M.PAINT, {x: -.62, y: .56}), box(.34, .07, .1, '#1a1c1e', 0, {x: -.55, y: .69}), box(.26, .07, .17, '#141516', 0, {x: -.29, y: .86}), box(.05, .05, .56, '#1a1c1e', 0, {x: .36, y: 1.03}), box(.30, .2, .34, '#1a1c1e', 0, {x: .62, y: .84}), box(.04, .06, .1, '#ff2a1a', M.TAIL, {x: -.85, y: .62}));
  return merge(g);
}
const post = () => merge([box(.34, .72, .16, '#2b2f32', 0, {x: 1.02, y: .36, rz: .16}), box(.12, .1, .2, '#aeb4b6', M.METAL, {x: .9, y: .6}), box(.5, .05, .62, '#4a4f52', 0, {x: 1.0, y: .025})]);
const totem = () => merge([box(.16, 2.35, .62, '#23282b', 0, {y: 1.18}), box(.18, .34, .64, '#c3161c', 0, {y: 2.1}), box(.18, .62, .46, '#dfe6ea', M.CABIN, {y: 1.42}), box(.18, .3, .4, '#93b9cc', M.CABIN, {y: .95})]);
export function buildDocks(rows, air, ground, {lite}) {
  const mat = kitMaterial(air, {key: 'dock'}), G = new THREE.Group(), all = rows.reduce((n, r) => n + r[5], 0) || 1, posts = new Many(post(), mat, all, {cast: false}), bikes = new Many(bike(), mat, all), signs = new Many(totem(), mat, rows.length || 1, {cast: false}), RED = new THREE.Color('#c3161c'), E = new THREE.Color('#e8ebec'), far = lite ? 130 : 260; G.add(posts.mesh, bikes.mesh, signs.mesh);
  const slot = (r, i) => { const [, , x, z, yaw, n] = r, k = (i - (n - 1) / 2) * GAP; return [x + Math.sin(yaw) * k, z + Math.cos(yaw) * k]; };
  let got = null, at = null; const put = cam => { at = cam.clone(); posts.begin(); bikes.begin(); signs.begin(); rows.forEach((r, q) => { if (Math.hypot(r[2] - cam.x, r[3] - cam.z) > far) return; { const [x, z] = slot(r, r[5] + .6); signs.put(x, ground.h(x, z) + .1, z, r[4]); } const d = got && got.get(r[0]), n = d ? share(d, r[5]) : 0, on = filled(r[5], n, q + 1); let e = d && d.bikes ? Math.round(n * d.e / d.bikes) : 0; for (let i = 0; i < r[5]; i++) { const [x, z] = slot(r, i), y = ground.h(x, z) + .1; posts.put(x, y, z, r[4]); if (on[i]) bikes.put(x, y, z, r[4] + ((i * 7 % 5) - 2) * .012, {colour: e-- > 0 ? E : RED, lights: 0, tilt: 0}); } }); posts.end(); bikes.end(); signs.end(); };
  return {group: G, slot, bikes, posts, get got() { return got; }, set(g) { got = g; at = null; }, step(cam) { if (!at || at.distanceTo(cam) > 12) put(cam); }};
}
