// Real city: the stairs down to the Underground. The pavement is cut open for them (pierce in city.mjs), so these are real steps into a real hole: railings, a lit passage at the bottom, the station's name on a board.
import * as THREE from 'three';
import {part, box, rod, ball, merge, kitMaterial, Many, M} from './kit.mjs';
import {FLIGHT} from './walkers.mjs';
export const HALF = 1.1;
const {len: L, drop: D} = FLIGHT, END = L + FLIGHT.on + .5;
// for the ground: [x, z, yaw, length, half width]
export const hole = ([x, z, yaw]) => [x, z, yaw, L, HALF];
// the railing round it, open at the head: for feet
export const rim = ([x, z, yaw]) => { const c = Math.cos(yaw), s = -Math.sin(yaw), at = (u, v) => [x + c * u - s * v, z + s * u + c * v]; return [at(0, -HALF - .1), at(L + .1, -HALF - .1), at(L + .1, HALF + .1), at(0, HALF + .1)]; };
function flight() {
  const g = [], TILE = '#d9d6cb', STONE = '#8d8a82', IRON = '#16191b', n = 17, go = L / n, rise = D / n;
  for (let i = 0; i < n; i++) g.push(box(go, .4, HALF * 2, i % 2 ? '#6d6b66' : '#74726c', 0, {x: go * (i + .5), y: -rise * (i + 1) - .2}), box(.05, .012, HALF * 2, '#c9b76a', 0, {x: go * i + .03, y: -rise * i + (i ? .004 : .002)}));
  g.push(box(END - L + .2, .2, HALF * 2, '#6d6b66', 0, {x: (L + END) / 2, y: -D - .1}), box(.1, D, HALF * 2, '#b9b6ac', 0, {x: END, y: -D / 2 - .4}), box(END - L, .1, HALF * 2, '#e8e6df', 0, {x: (L + END) / 2, y: -.72}), box(.12, .66, HALF * 2, TILE, 0, {x: L + .06, y: -.39}), box(END - L - .4, .05, .3, '#fff', M.CABIN, {x: (L + END) / 2, y: -.79}));
  for (const s of [-1, 1]) { g.push(box(END, D + .1, .1, TILE, 0, {x: END / 2, y: -D / 2 - .1, z: s * (HALF + .05)}), box(L + .3, .3, .2, STONE, 0, {x: L / 2 + .1, y: .1, z: s * (HALF + .1)})); const a = Math.atan2(-D, L), l = Math.hypot(L, D); g.push(part(new THREE.CylinderGeometry(.025, .025, l, 6), '#b8bcbe', M.METAL, {x: L / 2, y: -D / 2 + .92, z: s * (HALF - .1), rz: a - Math.PI / 2})); }
  g.push(box(.2, .3, HALF * 2 + .4, STONE, 0, {x: L + .15, y: .1})); const bar = (x, z) => g.push(box(.022, .82, .022, IRON, 0, {x, y: .64, z}));
  for (const s of [-1, 1]) { for (let x = .16; x < L; x += .16) bar(x, s * (HALF + .1)); for (const y of [.3, 1.06]) g.push(box(L + .1, .04, .045, IRON, 0, {x: L / 2, y, z: s * (HALF + .1)})); g.push(rod(.05, .05, 2.75, IRON, 0, {x: 0, y: 1.37, z: s * (HALF + .1)}, 8), ball(.17, '#f6efdc', M.LAMP, {x: 0, y: 2.88, z: s * (HALF + .1)}, 10)); }
  for (let z = -HALF; z <= HALF; z += .16) bar(L + .15, z); for (const y of [.3, 1.06]) g.push(box(.045, .04, HALF * 2 + .3, IRON, 0, {x: L + .15, y})); for (const s of [-1, 1]) g.push(rod(.035, .035, 1.95, IRON, 0, {x: L + .15, y: .97, z: s * (HALF + .1)}, 6));
  return merge(g);
}
export function buildStairs(stations, air, ground, {lite}) {
  const all = stations.flatMap((s, i) => s.stairs.map(q => [...q, i])), mat = kitMaterial(air, {key: 'stairs', color: 'if(vO.y<-.03){float k=clamp(1.+vO.y*.26,.2,1.);diffuseColor.rgb*=k*k;glass=0.;emit+=vec3(1.,.90,.74)*vColor.rgb*smoothstep(2.6,6.4,vO.x)*smoothstep(-.2,-1.4,vO.y)*mix(.30,.10,uNight);if(mk==12)emit=vec3(1.,.93,.80)*mix(1.2,.45,uNight);}'}), many = new Many(flight(), mat, all.length || 1, {cast: false}), G = new THREE.Group(), far = lite ? 160 : 320; G.add(many.mesh);
  // the boards with the station's name: over the far end, and on both sides
  const H = 64, c = document.createElement('canvas'); c.width = 512; c.height = H * stations.length; const g = c.getContext('2d'); stations.forEach((s, i) => { g.fillStyle = '#10256b'; g.fillRect(0, i * H, 512, H); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 38px "Helvetica Neue",Arial,sans-serif'; g.fillText(s.name + ' Station', 256, i * H + H / 2 + 2, 490); }); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = lite ? 4 : 8;
  const P = [], U = [];
  for (const [x, z, yaw, i] of all) { const cs = Math.cos(yaw), sn = -Math.sin(yaw), at = (u, v) => [x + cs * u - sn * v, z + sn * u + cs * v], y = ground.h(x, z) + .1; for (const s of [-1, 1]) { const [ax, az] = at(L + .15 + s * .035, 0), [bx, bz] = at(L / 2, s * (HALF + .15)); board(ax, az, [cs * s, sn * s], y + 1.68, i, 2.3, .29); board(bx, bz, [-sn * s, cs * s], y + .72, i, 2.5, .31); } }
  function board(x, z, [nx, nz], y, i, w, h) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x + nz * a * w / 2, y + b * h / 2, z - nx * a * w / 2); U.push((a + 1) / 2, 1 - (i + (1 - b) / 2) / stations.length); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const names = new THREE.Mesh(geo, new THREE.ShaderMaterial({uniforms: {...air.u, uWords: {value: tex}, uDay: {value: .5}}, vertexShader: 'varying vec3 vW;varying vec2 vC;void main(){vC=uv;vec4 q=modelMatrix*vec4(position,1.);vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}', fragmentShader: `#include <common>
${air.HEAD}
uniform sampler2D uWords;varying vec2 vC;void main(){gl_FragColor=vec4(hazed(texture2D(uWords,vC).rgb*mix(.55,.20,uNight)),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})); names.name = 'names'; geo.computeBoundingSphere(); G.add(names);
  many.begin(); for (const [x, z, yaw] of all) many.put(x, ground.h(x, z) + .1, z, yaw, {lights: 1}); many.end(); if (all.length) { many.mesh.computeBoundingSphere(); many.mesh.frustumCulled = true; }
  return {group: G, all, step(cam) { names.visible = all.some(([x, z]) => Math.hypot(x - cam.x, z - cam.z) < far); }   // (the steps are always there: without them one would look into the hole)
  };
}
