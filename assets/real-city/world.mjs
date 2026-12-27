// Real city: the ground everybody stands on. Loads the baked city, and gives every material the same air: how much sky each spot sees, the pools of light under the lamps, and haze the colour of the sky behind it.
import * as THREE from 'three';
import {NOISE} from './sky.mjs';
import {createGround} from './ground.mjs';
export async function loadCity(base, onPart = () => {}) {
  const v = document.querySelector('script[data-stamp]'), tail = v ? '?v=' + v.dataset.stamp : '';
  const get = async (f, as) => { const r = await fetch(base + f + tail); if (!r.ok) throw new Error(f + ' ' + r.status); onPart(); return as === 'json' ? r.json() : r; }, pic = async f => { const im = new Image(); im.src = base + f + tail; await im.decode(); onPart(); return im; };
  const [meta, bin, facades, relief, sky] = await Promise.all([get('city.json', 'json'), get('city.bin.gz').then(async r => { const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }), pic('facades.webp'), pic('relief.webp'), pic('sky.webp')]);
  return {meta, bin, facades, relief, sky, ground: createGround(meta)};
}
// the file keeps the bytes of all corners side by side (they compress better so); this puts them back in order
function unpack(city, name) {
  const g = city.meta.groups[name], src = new Uint8Array(city.bin, g.off, g.n * g.stride), v = new Uint8Array(g.n * g.stride); for (let s = 0; s < g.stride; s++) for (let i = 0, o = s, k = s * g.n; i < g.n; i++, o += g.stride, k++) v[o] = src[k];
  const z = new Uint8Array(city.bin, g.ioff, g.ni * 4), ix = new Uint32Array(g.ni), n = g.ni; let p = 0; for (let i = 0; i < n; i++) { const d = (z[i] | z[n + i] << 8 | z[2 * n + i] << 16 | z[3 * n + i] << 24) >>> 0; p += (d >>> 1) ^ -(d & 1); ix[i] = p; } return {g, buf: v.buffer, ix};
}
export function geometry(city, name) {
  const {g, buf, ix} = unpack(city, name), G = new THREE.BufferGeometry(), s = city.meta.scale, solid = g.stride > 8, i16 = new THREE.InterleavedBuffer(new Int16Array(buf), g.stride / 2), u8 = new THREE.InterleavedBuffer(new Uint8Array(buf), g.stride);
  G.setIndex(new THREE.BufferAttribute(ix, 1)); G.setAttribute('position', new THREE.InterleavedBufferAttribute(i16, 3, 0)); if (solid) { G.setAttribute('tile', new THREE.InterleavedBufferAttribute(u8, 2, 6)); G.setAttribute('tuv', new THREE.InterleavedBufferAttribute(i16, 2, 4)); G.setAttribute('tint', new THREE.InterleavedBufferAttribute(u8, 3, 12, true)); } else G.setAttribute('kind', new THREE.InterleavedBufferAttribute(i16, 1, 3));
  G.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2400 * s); G.boundingBox = new THREE.Box3(new THREE.Vector3(-32e3, -200, -32e3), new THREE.Vector3(32e3, 4000, 32e3)); return G;
}
export function sheet(img, size, srgb, aniso) {   // sixteen tiles as one stacked texture
  const c = document.createElement('canvas'); c.width = c.height = size * 4; const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, size * 4, size * 4); const d = new Uint8Array(size * size * 4 * 16); for (let i = 0; i < 16; i++) { const t = g.getImageData(i % 4 * size, (i >> 2) * size, size, size).data; for (let y = 0; y < size; y++) d.set(t.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), i * size * size * 4 + y * size * 4); }
  const t = new THREE.DataArrayTexture(d, size, size, 16); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
// The pools of light under the lamps, as a map of the ground.
function lampMap(meta, lite) {
  const [x0, z0, x1, z1] = meta.area, k = lite ? .8 : 1.4, c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * k); c.height = Math.round((z1 - z0) * k); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter';
  for (const [x, z, kind, a] of meta.lamps) { const r = (kind === 0 ? 17 : 11) * k, px = (x + (kind === 0 ? Math.cos(a) * 1.6 : 0) - x0) * k, py = (z - (kind === 0 ? Math.sin(a) * 1.6 : 0) - z0) * k, q = g.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.25, 'rgba(255,255,255,.36)'); q.addColorStop(.6, 'rgba(255,255,255,.09)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(px - r, py - r, r * 2, r * 2); }
  for (const [x, z, r, s] of meta.glow || []) { const px = (x - x0) * k, py = (z - z0) * k, q = g.createRadialGradient(px, py, 0, px, py, r * k); q.addColorStop(0, `rgba(255,255,255,${s})`); q.addColorStop(.6, `rgba(255,255,255,${s * .7})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(px - r * k, py - r * k, r * k * 2, r * k * 2); }   // (a lit square is not dark between its lamps)
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
// the height of the ground as a picture, for the shaders (metres)
function landMap(city, lite) { const [x0, z0, x1, z1] = city.meta.area, k = lite ? 4 : 2, w = Math.round((x1 - x0) / k), h = Math.round((z1 - z0) / k), d = new Uint16Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d[j * w + i] = THREE.DataUtils.toHalfFloat(city.ground.h(x0 + (i + .5) * (x1 - x0) / w, z0 + (j + .5) * (z1 - z0) / h)); const t = new THREE.DataTexture(d, w, h, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
// wall: a lit screen (screens.mjs) that lights the street too
export function createAir(city, skyCube, lite, wall = null) {
  const seen = new THREE.Texture(city.sky); seen.flipY = false; seen.generateMipmaps = false; seen.minFilter = seen.magFilter = THREE.LinearFilter; seen.needsUpdate = true; const a = city.meta.area;
  const u = {uSeen: {value: seen}, uLamps: {value: lampMap(city.meta, lite)}, uArea: {value: new THREE.Vector4(a[0], a[1], 1 / (a[2] - a[0]), 1 / (a[3] - a[1]))}, uSky: {value: skyCube}, uNight: {value: 0}, uFar: {value: 9000}, uWet: {value: 0}, uSnow: {value: 0}, uTime: {value: 0}, uGlow: {value: 1}, ...(city.ground.flat ? {} : {uLand: {value: landMap(city, lite)}}), ...(wall ? wall.u : {})};
  const HEAD = `${wall ? wall.glsl : ''}uniform sampler2D uSeen,uLamps;uniform vec4 uArea;uniform samplerCube uSky;uniform float uNight,uFar,uWet,uSnow,uTime,uGlow;varying vec3 vW;${NOISE}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1)*.3+vn(p*4.7)*.2;}
vec2 mapAt(vec2 p){return (p-uArea.xy)*uArea.zw;}
${city.ground.flat ? 'float landAt(vec2 q){return 0.;}' : 'uniform sampler2D uLand;float landAt(vec2 q){return texture2D(uLand,q).r;}'}
float openTo(vec3 w,vec3 n){vec2 q=mapAt(w.xz+n.xz*1.6);if(q.x<.0||q.y<.0||q.x>1.||q.y>1.)return .86;vec4 s=texture2D(uSeen,q);float h=max(s.g*100.,.5);return mix(s.r,1.,smoothstep(0.,1.,clamp((w.y-landAt(q))/h,0.,1.)));}
vec3 lampAt(vec3 w){vec2 q=mapAt(w.xz);if(uNight<.01||q.x<.0||q.y<.0||q.x>1.||q.y>1.)return vec3(0.);float l=texture2D(uLamps,q).r;w.y-=landAt(q);return vec3(1.,.74,.44)*l*l*uNight*1.5*uGlow*(w.y>7.5?exp(-(w.y-7.5)*.35):1.);}
vec3 hazed(vec3 c){vec3 e=vW-cameraPosition;float d=length(e),f=1.-exp(-pow(d/uFar,1.15));e.y=max(e.y,0.)+d*.02;return mix(c,textureLod(uSky,normalize(e),4.5).rgb,f);}`;
  // o: color (after the albedo is known), rough, emit, normal: GLSL; attr/vary/vert: extra vertex data
  function dress(mat, o = {}) {
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u, o.uniforms || {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + (o.attr || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || '')).replace('#include <project_vertex>', `#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvW=(modelMatrix*q).xyz;}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD + (o.vary || '')).replace('#include <color_fragment>', '#include <color_fragment>\nfloat glass=0.;vec3 emit=vec3(0.);' + (o.color || '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || '')).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emit;' + (o.emit || ''))
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n{vec3 wn=inverseTransformDirection(normal,viewMatrix);float op=openTo(vW,wn);reflectedLight.indirectDiffuse*=op;reflectedLight.indirectSpecular*=mix(op,1.,.15);reflectedLight.directDiffuse+=lampAt(vW+wn*.6)*diffuseColor.rgb*(.45+.55*max(wn.y,abs(wn.y)*.3))${wall ? '+screenLight(vW,wn)*diffuseColor.rgb*op' : ''};}`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=hazed(gl_FragColor.rgb);'); if (o.after) o.after(s); };
    mat.customProgramCacheKey = () => (o.key || '') + (o.color || '') + (o.rough || '') + (o.normal || '') + (o.emit || '') + (o.vert || ''); return mat;
  }
  return {u, dress, HEAD};
}
