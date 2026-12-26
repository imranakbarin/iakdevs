// Real city: how high the ground lies. Pure. The same flat triangles the city was baked on (scripts/real-city/ground.py), and the zones with a level of their own (a bridge with its ramps, a moat). Places without any lie flat at 0.
function grid(g) { const {x, z, step, n, h} = g, m = h.length / n; return (px, pz) => { let u = (px - x) / step, v = (z - pz) / step; const i = Math.min(Math.max(Math.floor(u), 0), n - 2), j = Math.min(Math.max(Math.floor(v), 0), m - 2); u = Math.min(1, Math.max(0, u - i)); v = Math.min(1, Math.max(0, v - j)); const a = h[j * n + i], b = h[j * n + i + 1], c = h[j * n + n + i + 1], d = h[j * n + n + i]; return (u >= v ? a + (b - a) * u + (c - b) * v : a + (d - a) * v + (c - d) * u) / 100; }; }
function zone({poly, axis, z}) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [a, b] of poly[0]) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); }
  return {has(x, y) { if (x < x0 || x > x1 || y < z0 || y > z1) return false; let on = false; for (const r of poly) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) on = !on; } return on; },
    h(x, y) { if (!axis) return z; let d0 = 1e18, o = 0; for (let i = 1; i < axis.length; i++) { const a = axis[i - 1], b = axis[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dz) / (dx * dx + dz * dz))), d = (a[0] + dx * t - x) ** 2 + (a[1] + dz * t - y) ** 2; if (d < d0 - 1e-9) { d0 = d; o = a[2] + (b[2] - a[2]) * t; } } return o; }};
}
export function createGround(meta) {
  const L = meta.land; if (!L) return {flat: true, h: () => 0, top: () => 0, water: meta.water ?? -4.4};
  const near = grid(L.near), far = grid(L.far), [x0, z0, x1, z1] = L.area, zones = L.zones.map(zone), h = (x, z) => { for (const q of zones) if (q.has(x, z)) return q.h(x, z); return x >= x0 && x <= x1 && z >= z0 && z <= z1 ? near(x, z) : far(x, z); };
  return {flat: false, h, water: meta.water, top: (x, z, r = .45) => Math.max(h(x - r, z), h(x + r, z), h(x, z - r), h(x, z + r))};   // top: for what stands on an edge
}
