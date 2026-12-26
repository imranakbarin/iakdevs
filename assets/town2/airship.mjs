// New Toy Town: the picture airship. It hangs over the far side of the island with the street camera's clip on its flank, and swings round so the picture always faces whoever is looking.
import * as THREE from 'three';
import {Bag} from './build.mjs';

export const SCREEN = {w: 5.4, h: 4.42};
export function createAirship(material, lite) {
  const g = new THREE.Group(), body = new THREE.Group(), b = new Bag(), L = 6.4, W = SCREEN.w, H = SCREEN.h; g.add(body); g.scale.setScalar(.84);
  // the balloon: a fat cigar in cream and red gores, a blue nose, tail fins; under it the gondola; the screen hangs below in a toy picture frame
  b.sph(1, 'cream', {y: H / 2 + 1.75, sx: L * .62, sy: 1.25, sz: 1.2, seg: lite ? 12 : 26});
  for (const [x, r] of [[-1.7, 1.13], [0, 1.262], [1.7, 1.13]]) b.cyl(r, r, .34, 'red', {x, y: H / 2 + 1.75, rz: Math.PI / 2, centre: true, seg: lite ? 14 : 30});
  b.sph(.34, 'gold', {x: L * .6, y: H / 2 + 1.75, seg: 10});
  for (const [y, z, rx] of [[.8, 0, 0], [-.55, .7, 1.1], [-.55, -.7, -1.1]]) b.box(1.05, 1.0, .12, 'blue', {x: -L * .52, y: H / 2 + 1.45 + y * .8, z: z * .9, rx, r: .05});
  b.box(1.5, .42, .6, 'wood', {y: H / 2 + .28, r: .12});
  for (const x of [-W / 2 + .2, W / 2 - .2]) b.cyl(.035, .035, .8, 'wood', {x, y: H / 2 + .1, seg: 6});
  b.box(W + .5, H + .5, .22, 'wood', {y: -H / 2 - .25, z: -.16, r: .14}); b.box(W + .22, H + .22, .1, 'gold', {y: -H / 2 - .11, z: -.06, r: .05});
  const hull = b.mesh(material); hull.castShadow = !lite; hull.position.y = H * .22; body.add(hull);
  const blank = (() => { const c = document.createElement('canvas'); c.width = 176; c.height = 144; const x = c.getContext('2d'); x.fillStyle = '#26323c'; x.fillRect(0, 0, 176, 144); x.fillStyle = '#8fa3ad'; x.font = '600 14px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText('Tuning in\u2026', 88, 76); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const mat = new THREE.MeshBasicMaterial({map: blank, toneMapped: false, fog: false}), screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat); screen.position.set(0, H * .22, .02); body.add(screen);
  let yaw = null;
  return {group: g, screen,
    show(tex) { mat.map = tex || blank; mat.needsUpdate = true; },
    // `view` is the camera's: the ship keeps to the far side of the town from it, leaning back so the picture is square on
    update(dt, time, view, calm) {
      const want = view.yaw; if (yaw === null) yaw = want; yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * 1.4);
      const R = 14.6, sway = calm ? 0 : Math.sin(time * .11) * 2.6; g.position.set(-Math.sin(yaw) * R + Math.cos(yaw) * sway, 3.5 + (calm ? 0 : Math.sin(time * .5) * .16), -Math.cos(yaw) * R - Math.sin(yaw) * sway);
      g.rotation.y = yaw + (calm ? 0 : Math.sin(time * .23) * .04); body.rotation.x = -.42; body.rotation.z = calm ? 0 : Math.sin(time * .37) * .018;
    }
  };
}

// After dark every vehicle carries its lights: a soft pool on the road ahead and a red glow behind, all in one instanced mesh (one draw call).
export function buildHeadlights(max = 26) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), blob = (cx, cy, r, sy, colour) => { x.save(); x.translate(cx, cy); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, colour); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-r, -r, r * 2, r * 2); x.restore(); };
  x.globalCompositeOperation = 'lighter'; blob(22, 78, 20, 2.1, 'rgba(255,226,160,.9)'); blob(42, 78, 20, 2.1, 'rgba(255,226,160,.9)'); blob(32, 18, 16, .8, 'rgba(255,60,40,.75)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(.95, 1.9).rotateX(-Math.PI / 2).translate(0, 0, .42), m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30}), max), M = new THREE.Matrix4();
  m.frustumCulled = false; m.renderOrder = 2; m.count = 0; m.visible = false;
  m.userData.update = (vehicles, night, cars) => { let n = 0; if (night > .25) for (const v of vehicles) { const g = cars.get(v.id); if (n >= max || !g || !g.visible || v.def.kind === 'horsecart') continue; M.copy(g.matrix.compose(g.position, g.quaternion, g.scale)); M.elements[13] += .05; m.setMatrixAt(n++, M); } m.count = n; m.visible = n > 0; m.material.opacity = Math.min(1, (night - .25) * 1.6); if (n) m.instanceMatrix.needsUpdate = true; };
  return m;
}
