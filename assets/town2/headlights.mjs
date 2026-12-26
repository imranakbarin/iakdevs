// New Toy Town: the vehicles' lights at night.
import * as THREE from 'three';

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
