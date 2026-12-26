// Real city: going about on foot. The ground you can stand on and the walls that stop you are read from the shapes that are drawn, so that what looks solid is solid. Pure but for the pointer and key handling at the end.
const CELL = .5;
// tris: arrays of [x, y, z] corners in metres, three by three (Float32Array); ground: surfaces to stand on; walls: everything that may be in the way; lines: [[x, z], ...] railings; posts: [x, z, r]
export function walkMap(area, land, {ground, walls, lines = [], posts = []}) {
  const [x0, z0, x1, z1] = area, W = Math.ceil((x1 - x0) / CELL), H = Math.ceil((z1 - z0) / CELL), g = new Uint8Array(W * H);   // 1 = ground, 2 = something in the way
  for (const P of ground) for (let i = 0; i < P.length; i += 9) {
    const ax = (P[i] - x0) / CELL, az = (P[i + 2] - z0) / CELL, bx = (P[i + 3] - x0) / CELL, bz = (P[i + 5] - z0) / CELL, cx = (P[i + 6] - x0) / CELL, cz = (P[i + 8] - z0) / CELL, area2 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); if (Math.abs(area2) < 1e-6) continue;
    const j0 = Math.max(0, Math.ceil(Math.min(az, bz, cz) - .5)), j1 = Math.min(H - 1, Math.floor(Math.max(az, bz, cz) - .5));
    for (let j = j0; j <= j1; j++) { const z = j + .5; let l = 1e9, r = -1e9; for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]]) if (pz <= z !== qz <= z) { const x = px + (z - pz) / (qz - pz) * (qx - px); if (x < l) l = x; if (x > r) r = x; } if (r < l) continue; const a = Math.max(0, Math.ceil(l - .5)), b = Math.min(W - 1, Math.floor(r - .5)); for (let k = j * W + a, e = j * W + b; k <= e; k++) g[k] |= 1; }
  }
  const mark = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); if (i >= 0 && j >= 0 && i < W && j < H) g[j * W + i] |= 2; }, line = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * .45)) || 1; for (let i = 0; i <= n; i++) mark(ax + (bx - ax) * i / n, az + (bz - az) * i / n); };
  for (const P of walls) for (let i = 0; i < P.length; i += 9) {   // cut each triangle at the height of the knee, the hip and the shoulder
    const lo = Math.min(P[i + 1], P[i + 4], P[i + 7]), hi = Math.max(P[i + 1], P[i + 4], P[i + 7]); if (hi - lo < .02) continue; const mx = (P[i] + P[i + 3] + P[i + 6]) / 3, mz = (P[i + 2] + P[i + 5] + P[i + 8]) / 3; if (mx < x0 - 60 || mx > x1 + 60 || mz < z0 - 60 || mz > z1 + 60) continue; const y0 = land.h(mx, mz); if (hi < y0 + .5 || lo > y0 + 1.7) continue;
    for (const y of [y0 + .55, y0 + 1.05, y0 + 1.65]) { if (y < lo || y > hi) continue; const q = []; for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) { const ya = P[i + a + 1], yb = P[i + b + 1]; if (ya < y !== yb < y) { const k = (y - ya) / (yb - ya); q.push(P[i + a] + (P[i + b] - P[i + a]) * k, P[i + a + 2] + (P[i + b + 2] - P[i + a + 2]) * k); } } if (q.length === 4) line(...q); }
  }
  for (const l of lines) for (let i = 1; i < l.length; i++) line(l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]); for (const [x, z] of posts) mark(x, z);
  const cell = (x, z) => { const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i < 0 || j < 0 || i >= W || j >= H ? 0 : g[j * W + i]; }, R = .28, free = (x, z) => cell(x, z) === 1 && cell(x + R, z) === 1 && cell(x - R, z) === 1 && cell(x, z + R) === 1 && cell(x, z - R) === 1;
  const flat = (a, b, c, d) => Math.abs(land.h(a, b) - land.h(c, d)) < .16 + .75 * Math.hypot(c - a, d - b);   // (no stepping off a quay or into the moat)
  // one step; along the wall when the way straight on is shut. bar(x, z): shut for another reason
  function move(p, dx, dz, bar = () => false) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .2)); let done = 0; dx /= n; dz /= n;
    for (let i = 0; i < n; i++) { let ok = false; for (const a of [0, .5, -.5, 1, -1, 1.4, -1.4]) { const c = Math.cos(a), s = Math.sin(a), x = p.x + (dx * c - dz * s) * c, z = p.z + (dx * s + dz * c) * c; if (!free(x, z) || !flat(p.x, p.z, x, z) || (bar(x, z) && !bar(p.x, p.z))) continue; done += Math.hypot(x - p.x, z - p.z); p.x = x; p.z = z; ok = true; break; } if (!ok) break; } return done;
  }
  function near(x, z, bar = () => false) { for (let r = 0; r < 60; r += .5) for (let k = 0, n = Math.max(1, Math.ceil(r * 6)); k < n; k++) { const a = k / n * 6.2832, q = {x: x + Math.cos(a) * r, z: z + Math.sin(a) * r}; if (free(q.x, q.z) && !bar(q.x, q.z)) return q; } return null; }
  return {free, move, near, cell, size: [W, H]};
}
// Where a walk begins: on the footway nearest to the eye, away from the middle of the road
export function footway(meta, x, z) { let best = null, d0 = 1e9; for (const w of meta.walks) if (!w.x) for (let i = 1; i < w.p.length; i++) { const a = w.p[i - 1], b = w.p[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), px = a[0] + dx * k, pz = a[1] + dz * k, d = Math.hypot(px - x, pz - z); if (d < d0) { d0 = d; best = {x: px, z: pz}; } } return best; }

// Hands: a thumb on the left half of the screen walks and one on the right looks; with a mouse, dragging looks (or the mouse itself after a click), and W A S D or the arrows walk
export function createHands(canvas, stick, {coarse}) {
  const keys = new Set(), H = {on: false, yaw: 0, pitch: 0, fwd: 0, side: 0, run: false, onEsc: null}, dot = stick.firstElementChild; let foot = null, eye = null;
  const KEY = {KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'tl', KeyD: 'r', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr'}, look = (dx, dy, k) => { H.yaw -= dx * k; H.pitch = Math.max(-1.2, Math.min(1.25, H.pitch - dy * k)); };
  canvas.addEventListener('pointerdown', e => { if (!H.on) return; if (e.pointerType !== 'mouse' && e.clientX < innerWidth / 2 && !foot) { foot = {id: e.pointerId, x: e.clientX, y: e.clientY}; stick.hidden = false; stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; dot.style.transform = ''; } else if (!eye) eye = {id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0}; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => { if (!H.on) return; if (document.pointerLockElement === canvas) { look(e.movementX, e.movementY, .0022); return; }
    if (foot && e.pointerId === foot.id) { let dx = (e.clientX - foot.x) / 52, dy = (e.clientY - foot.y) / 52; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } dot.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; foot.f = l < .12 ? 0 : -dy; foot.s = l < .12 ? 0 : dx; } else if (eye && e.pointerId === eye.id) { const dx = e.clientX - eye.x, dy = e.clientY - eye.y; eye.moved += Math.abs(dx) + Math.abs(dy); look(dx, dy, e.pointerType === 'mouse' ? .0032 : .0052); eye.x = e.clientX; eye.y = e.clientY; } });
  const off = e => { if (foot && e.pointerId === foot.id) { foot = null; stick.hidden = true; } if (eye && e.pointerId === eye.id) { if (H.on && e.type === 'pointerup' && e.pointerType === 'mouse' && eye.moved < 4 && !coarse) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} eye = null; } }; for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, off);
  addEventListener('keydown', e => { if (!H.on || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; if (e.code === 'Escape' && document.pointerLockElement !== canvas) { H.onEsc?.(); return; } if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); } H.run = e.shiftKey; }); addEventListener('keyup', e => { keys.delete(KEY[e.code]); H.run = e.shiftKey; }); addEventListener('blur', () => keys.clear());
  H.read = dt => { const k = c => keys.has(c) ? 1 : 0; H.yaw += (k('tl') - k('tr')) * dt * 1.7; H.fwd = Math.max(-1, Math.min(1, k('f') - k('b') + (foot?.f || 0))); H.side = Math.max(-1, Math.min(1, k('r') - k('l') + (foot?.s || 0))); };
  H.stop = () => { H.on = false; keys.clear(); foot = eye = null; stick.hidden = true; if (document.pointerLockElement === canvas) document.exitPointerLock(); }; return H;
}
