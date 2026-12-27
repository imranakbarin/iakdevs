// Real city: being there on foot, or on the top deck of a bus. Puts the eye where a head would be; walk.mjs says where feet can go.
import * as THREE from 'three';
import {walkMap, footway, createHands} from './walk.mjs';
const EYE = 1.68, BUS = 3.5;
export function createStroll({canvas, cam, ctl, meta, ground, built, leaves, traffic, lift, still, coarse, $, resize, onStart, boats = null, tube = null, racks = [], next = () => ''}) {
  const hands = createHands(canvas, $('stick'), {coarse}), p = {x: 0, y: 0, z: 0}, dir = new THREE.Vector3(); let map = null, on = false, bus = null, boat = false, bob = 0, busYaw = 0, note = '', noteT = 0, near0 = cam.near, api = null, moved = 0;
  // the corners of a drawn shape, in metres; and the pieces of the leaves lying down
  function corners(m) { const g = m.geometry, P = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : P.count, o = new Float32Array(n * 3), k = m.scale.x; for (let i = 0; i < n; i++) { const j = ix ? ix[i] : i; o[i * 3] = P.getX(j) * k; o[i * 3 + 1] = P.getY(j) * k; o[i * 3 + 2] = P.getZ(j) * k; } return o; }
  function chart() { const pave = [built.ground], wall = [built.near]; if (leaves) leaves.group.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { if (o.userData.part === 'ground') pave.push(o); if (o.userData.part === 'near') wall.push(o); } }); return walkMap(meta.area, ground, {ground: pave.map(corners), walls: wall.map(corners), lines: [...meta.rails, ...tube ? tube.rims : []], posts: [...racks, ...meta.trees, ...meta.statues, ...meta.statues.flatMap(([x, z]) => [[x + .5, z + .5], [x - .5, z - .5], [x + .5, z - .5], [x - .5, z + .5]])]}); }
  const shut = (x, z) => !!lift && lift.shut && lift.onLeaf(x, z), stand = () => ground.h(p.x, p.z) + .1, say = (t, s = 6) => { note = t; noteT = s; };
  function start(x, z, yaw) {
    if (on) return; map ||= chart(); const w = x === undefined ? footway(meta, cam.position.x, cam.position.z) : {x, z}, at = w && map.near(w.x, w.z, shut); if (!at) return; cam.getWorldDirection(dir); onStart(); on = true; ctl.enabled = false; Object.assign(p, at); p.y = stand(); hands.on = true; hands.yaw = yaw ?? Math.atan2(-dir.z, dir.x); hands.pitch = .06; near0 = cam.near; cam.near = .12; cam.fov = innerHeight > innerWidth ? 68 : 58; resize();
    say(coarse ? 'Left thumb walks, right thumb looks round.' : 'W A S D or the arrows walk, the mouse looks round (drag, or click first). Shift runs, Esc stops.', 9); api.changed?.();
  }
  function stop() { if (!on) return; on = false; bus = null; boat = false; hands.stop(); ctl.enabled = true; cam.near = near0; cam.fov = innerHeight > innerWidth ? 55 : 42; cam.rotation.z = 0; cam.getWorldDirection(dir); if (dir.y > -.05) dir.setY(-.05).normalize(); ctl.target.copy(cam.position).addScaledVector(dir, 26); traffic.guest = null; if (lift) lift.guest = null; moved = 0; resize(); ctl.update(); api.changed?.(); }
  // a pier: the shore end of its gangways. A boat is boarded there, and only while it lies alongside
  const atPier = () => !!boats && !bus && boats.pier.brows.some(([a]) => Math.hypot(a[0] - p.x, a[1] - p.z) < 45);
  // the head of some stairs: a train takes one to the next place (the page of it, on foot again)
  const atStairs = () => !!tube && !bus && tube.flights.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 5);
  function ride() {
    if (!on) return; if (bus) { off('You got off.'); return; } if (atStairs()) { say('Down the stairs, and up again at ' + tube.to.tube[0].name + '.', 9); api.changed?.(); setTimeout(tube.go, 900); return; } if (atPier()) { const b = boats.all.list.find(r => r.pier && boats.all.names[r.pier].here); if (!b) { say('No boat lies at the pier. ' + boats.next(), 7); return; } bus = b; boat = true; busYaw = b.yaw; hands.yaw = 0; hands.pitch = -.03; traffic.guest = null; say('On the bow of the ' + b.line + ' to ' + b.to + '.', 6); return; } let best = null, d0 = 1e9; for (const v of traffic.list) if (v.kind === 'bus' && !v.gone) { const d = Math.hypot(v.x - p.x, v.z - p.z); if (d < d0) { d0 = d; best = v; } }
    if (!best && traffic.realBuses) { say('No bus on the road here just now. ' + next(), 7); return; }
    if (!best) { const e = traffic.edges.filter(e => e.c === 'p' && e.len > 30).sort((a, b) => Math.hypot(a.p[0][0] - p.x, a.p[0][1] - p.z) - Math.hypot(b.p[0][0] - p.x, b.p[0][1] - p.z))[0]; if (!e) { say('No bus on the road just now.'); return; } best = traffic.add('bus', 'red', e, 8, {lane: 0}); } bus = best; busYaw = bus.yaw; hands.yaw = 0; hands.pitch = -.08; traffic.guest = null; say('On the top deck of the ' + (bus.live ? bus.live.line + ' to ' + bus.live.to : (d0 < 1e9 ? 'nearest' : 'next') + ' bus') + '.', 6);
  }
  function off(t) { const w = footway(meta, bus.x, bus.z), at = w && map.near(w.x, w.z, shut); hands.yaw += busYaw; bus = null; boat = false; if (at) { Object.assign(p, at); p.y = stand(); } say(t, 4); api.changed?.(); }
  function step(dt) {
    if (noteT > 0 && (noteT -= dt) <= 0) note = ''; hands.read(dt); moved = 0;
    if (boat && !boats.all.list.includes(bus)) off('The boat has left this part of the river, so you went ashore.');
    if (boat) { const c = Math.cos(bus.yaw), s = -Math.sin(bus.yaw); busYaw = bus.yaw; hands.yaw = Math.max(-2.4, Math.min(2.4, hands.yaw)); p.x = bus.x; p.z = bus.z; const x = bus.x + c * 15.4, z = bus.z + s * 15.4; cam.position.set(x, boats.eye(x, z), z); aim(busYaw + hands.yaw, 0); return; }
    if (bus && (bus.gone || !traffic.list.includes(bus))) off('The bus has left this part of the city, so you got off.');
    if (bus) { const c = Math.cos(bus.yaw), s = -Math.sin(bus.yaw), f = bus.len / 2 + .12, a = ground.h(bus.x + c * f * .7, bus.z + s * f * .7), d = Math.atan2(Math.sin(bus.yaw - busYaw), Math.cos(bus.yaw - busYaw)); busYaw += d * Math.min(1, dt * 6); hands.yaw = Math.max(-1.35, Math.min(1.35, hands.yaw)); p.x = bus.x; p.z = bus.z; cam.position.set(bus.x + c * f, a + BUS, bus.z + s * f); aim(busYaw + hands.yaw, 0); return; }
    const l = Math.hypot(hands.fwd, hands.side), v = (hands.run ? 7 : 3.1) * Math.min(1, l); if (l > .02) { const c = Math.cos(hands.yaw), s = -Math.sin(hands.yaw), k = v * dt / Math.max(1, l); moved = map.move(p, (c * hands.fwd - s * hands.side) * k, (s * hands.fwd + c * hands.side) * k, shut); }
    p.y += (stand() - p.y) * Math.min(1, dt * 9); bob += moved * 4.2; traffic.guest = p; if (lift) lift.guest = [p.x, p.z]; cam.position.set(p.x, p.y + EYE + (still ? 0 : Math.sin(bob) * .022 * Math.min(1, moved / dt / 3)), p.z); aim(hands.yaw, 0);
  }
  function aim(yaw, roll) { const c = Math.cos(hands.pitch); dir.set(Math.cos(yaw) * c, Math.sin(hands.pitch), -Math.sin(yaw) * c); ctl.target.copy(cam.position).addScaledVector(dir, 24); cam.lookAt(ctl.target); if (roll) cam.rotateZ(roll); }
  hands.onEsc = () => stop();
  return api = {start, stop, ride, step, hands, p, changed: null, get map() { return map ||= chart(); }, get on() { return on; }, get riding() { return !!bus; }, get pier() { return on && atPier(); }, get stairs() { return on && atStairs(); }, get walked() { return moved; }, text: () => on ? note : ''};
}
