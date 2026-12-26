// Real city: building blocks for small things. Each thing is one merged shape with a colour per corner and a "make" (what it is made of), drawn as many times as needed in one go.
import * as THREE from 'three';
import {mergeGeometries, toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
// make: 0 matt, 1 takes the paint of its owner, 2 glass, 3 lamp (lit at night), 4 headlight, 5 tail light, 6 metal, 7 amber sign, 8-10 signal red/amber/green, 11 beacon, 12 lit interior glass
export const M = {MATT: 0, PAINT: 1, GLASS: 2, LAMP: 3, HEAD: 4, TAIL: 5, METAL: 6, SIGN: 7, RED: 8, AMBER: 9, GREEN: 10, BEACON: 11, CABIN: 12};
export function part(g, colour, make = 0, {x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = null} = {}) {
  g = g.index ? g.toNonIndexed() : g.clone(); if (s) g.scale(...s); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); const n = g.attributes.position.count, c = new THREE.Color(colour), C = new Float32Array(n * 3), K = new Float32Array(n).fill(make); for (let i = 0; i < n; i++) c.toArray(C, i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('make', new THREE.BufferAttribute(K, 1)); g.deleteAttribute('uv'); return g;
}
export const box = (w, h, d, colour, make, at) => part(new THREE.BoxGeometry(w, h, d), colour, make, at), rod = (r0, r1, h, colour, make, at, n = 8) => part(new THREE.CylinderGeometry(r1, r0, h, n), colour, make, at), ball = (r, colour, make, at, n = 8) => part(new THREE.SphereGeometry(r, n, Math.max(4, n * .75 | 0)), colour, make, at);
export const merge = parts => { const g = mergeGeometries(parts.map(p => { for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'color', 'make'].includes(k)) p.deleteAttribute(k); return p; })); parts.forEach(p => p.dispose()); return g; };
// A skin over rings of points (all rings the same length); quads take their colour and make from pick(i, j)
export function loft(rings, pick, crease = .55, ends = pick) {
  const P = [], C = [], K = [], c = new THREE.Color(), tri = (a, b, d, i, j) => { P.push(...a, ...b, ...d); const [col, mk] = (i < 0 ? ends : pick)(Math.abs(i) - 1, j); c.set(col); for (let k = 0; k < 3; k++) { C.push(c.r, c.g, c.b); K.push(mk); } }, m = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = rings[i][j], b = rings[i][(j + 1) % m], d = rings[i + 1][(j + 1) % m], e = rings[i + 1][j]; tri(a, b, d, i + 1, j); tri(a, d, e, i + 1, j); }
  for (const [r, i, f] of [[rings[0], -1, 1], [rings[rings.length - 1], 1 - rings.length, 0]]) { const o = [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / m); for (let j = 0; j < m; j++) { const a = r[j], b = r[(j + 1) % m]; f ? tri(b, a, o, i, j) : tri(a, b, o, i, j); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('make', new THREE.Float32BufferAttribute(K, 1)); g = toCreasedNormals(g, crease); return g;
}
// One material for all of it. Per copy: paint (instanceColor) and look = [fade 0..1, brake or signal state, own seed, lights on]
export function kitMaterial(air, extra = {}) {
  return air.dress(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7, side: extra.side || THREE.FrontSide}), {key: 'kit' + (extra.key || ''), attr: 'attribute float make;attribute vec4 look;flat varying float vM;varying vec4 vL;varying vec3 vO;' + (extra.attr || ''), vert: 'vM=make;vL=look;vO=position;\n#ifdef USE_INSTANCING_COLOR\nif(make<.5||make>1.5)vColor.rgb=color;\n#endif\n' + (extra.vert || ''), vary: 'flat varying float vM;varying vec4 vL;varying vec3 vO;',
    color: `if(vL.x<.995&&h21(floor(gl_FragCoord.xy))>vL.x)discard;int mk=int(vM+.5);if(mk==2||mk==12)glass=1.;
if(mk==4)emit=vec3(1.,.93,.80)*(.35+uNight*7.)*step(.5,vL.w);if(mk==5)emit=vec3(1.,.03,.015)*(.04+vL.y*1.5+uNight*(.8+1.6*vL.y));if(mk==3)emit=vec3(1.,.72,.42)*uNight*6.;if(mk==7)emit=vec3(1.,.55,.10)*(.35+uNight*1.2);
if(mk==8)emit=vec3(1.,.05,.03)*(vL.y<.5?2.6:0.);if(mk==9)emit=vec3(1.,.48,.05)*(vL.y>.5&&vL.y<1.5?2.4:0.);if(mk==10)emit=vec3(.06,1.,.45)*(vL.y>1.5?1.7:0.);if(mk==11)emit=vec3(1.,.45,.05)*(fract(uTime*.62+vL.z)<.5?1.6:.05);if(mk==12)emit=vec3(1.,.86,.62)*uNight*.32*(.5+.5*h21(floor(vO.xy*vec2(1.1,2.))+vL.z*9.));${extra.color || ''}`,
    rough: 'if(glass>.5)roughnessFactor=.06;else if(vM==1.)roughnessFactor=.30;else if(vM==6.)roughnessFactor=.42;', emit: ''});
}
// Many copies of one shape; colours and looks are optional
export class Many {
  constructor(geometry, material, max, {cast = true, receive = true} = {}) { this.mesh = new THREE.InstancedMesh(geometry, material, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = cast; this.mesh.receiveShadow = receive; this.max = max; this.look = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); geometry.setAttribute('look', this.look); this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3); this.o = new THREE.Object3D(); this.n = 0; }
  begin() { this.n = 0; }
  put(x, y, z, yaw = 0, {scale = 1, sy = scale, colour = null, fade = 1, state = 0, seed = 0, lights = 1, tilt = 0} = {}) { if (this.n >= this.max) return; const o = this.o, i = this.n++; o.position.set(x, y, z); o.rotation.set(0, yaw, tilt, 'YXZ'); o.scale.set(scale, sy, scale); o.updateMatrix(); this.mesh.setMatrixAt(i, o.matrix); this.look.setXYZW(i, fade, state, seed, lights); if (colour) this.mesh.instanceColor.setXYZ(i, colour.r, colour.g, colour.b); }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.look.needsUpdate = this.mesh.instanceColor.needsUpdate = true; return this; }
}
