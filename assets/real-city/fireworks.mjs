// Real city: fireworks over the river at the turn of the year. display.mjs says what goes up when; every spark is worked out on the graphics card from the time alone, and once more as its glitter on the water.
import * as THREE from 'three';
import {mulberry} from './traffic.mjs';
import {script, LONG, RISE} from './display.mjs';
export function createFireworks(spots, {lite, water, height}) {
  const list = script(spots), S = lite ? 110 : 170, LAG = lite ? 3 : 4, N = lite ? 14 : 24, n = N * (S * LAG + 8), P = new Float32Array(n * 3), Q = new Float32Array(n * 3), rnd = mulberry(3); let i = 0;
  for (let s = 0; s < N; s++) { for (let k = 0; k < S; k++) { const y = 1 - 2 * (k + .5) / S, a = k * 2.39996 + rnd() * .3, w = Math.sqrt(1 - y * y), r = rnd(); for (let l = 0; l < LAG; l++, i++) { P.set([Math.cos(a) * w, y, Math.sin(a) * w], i * 3); Q.set([s, l, r], i * 3); } } for (let l = 0; l < 8; l++, i++) { P.set([0, 0, 0], i * 3); Q.set([s, l, -1], i * 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('spark', new THREE.BufferAttribute(Q, 3)); const B = [...Array(N)].map(() => new THREE.Vector4(0, 0, 0, -1e4)), C = [...Array(N)].map(() => new THREE.Vector4()), K = new Float32Array(N), shared = {uB: {value: B}, uC: {value: C}, uK: {value: K}, uT: {value: 0}, uW: {value: 0}, uPx: {value: 1}};
  const make = mirror => new THREE.Points(g, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {...shared, uMirror: {value: mirror}}, vertexShader: `attribute vec3 spark;uniform vec4 uB[${N}],uC[${N}];uniform float uK[${N}],uT,uW,uPx,uMirror;varying vec3 vC;
void main(){int s=int(spark.x+.5);vec4 b=uB[s],c=uC[s];float k=uK[s],life=k>.5&&k<1.5?4.2:k>2.5?2.6:2.3,t=uT-b.w-spark.y*(spark.z<0.?.035:.055),f=0.,size=2.3;vec3 p=b.xyz;gl_PointSize=0.;gl_Position=vec4(2.,2.,2.,1.);
if(spark.z<0.&&spark.y>6.5&&uT>b.w){t=uT-b.w;if(t>1.6||uMirror>.5)return;vC=c.rgb*.045*exp(-2.6*t);size=c.w*2.6;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=min(600.,uPx*size/max(1.,gl_Position.w));return;}
if(spark.z<0.){if(t<-${RISE.toFixed(1)}||t>0.)return;float u=1.+t/${RISE.toFixed(1)};p=vec3(b.x,mix(uW,b.y,1.-(1.-u)*(1.-u)),b.z);f=.14*(1.-spark.y/8.);vC=vec3(1.,.72,.4)*f;size=1.3;}
else{if(t<0.||t>life)return;vec3 d=position;if(k>1.5&&k<2.5){d=normalize(vec3(d.x,d.y*.05,d.z));float q=b.x+b.y;d=vec3(d.x,d.z*sin(q)+d.y,d.z*cos(q));}
p+=d*c.w*(1.-exp(-2.4*t))*(.82+.18*spark.z);p.y-=(k>.5&&k<1.5?4.4:2.2)*t*t;f=pow(1.-t/life,1.4)*(1.-.24*spark.y);if(k>2.5&&t>1.)f*=step(.45,fract(sin(floor(uT*17.)+spark.z*91.)*437.))*1.9;vC=mix(vec3(.9,.8,.65),c.rgb*c.rgb*.75+c.rgb*.25,smoothstep(0.,.18,t))*f*.42;}
if(uMirror>.5){if(cameraPosition.y<uW+.5)return;vec3 m=vec3(p.x,2.*uW-p.y,p.z);float a=(cameraPosition.y-uW-.12)/(cameraPosition.y-m.y);vec3 q=cameraPosition+(m-cameraPosition)*a;float w=length(q-cameraPosition)*.022;q.x+=sin(uT*2.3+q.z*.7+spark.z*17.)*w;q.z+=sin(uT*1.9+q.x*.6+spark.z*31.)*w*1.6;p=q;vC*=.03;size=.008*length(q-cameraPosition)+.5;}
vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;float px=uPx*size/max(1.,-e.z);gl_PointSize=clamp(px,1.6,42.);vC*=min(1.,.35+px/1.6*.65);}`, fragmentShader: `varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float a=exp(-dot(q,q)*3.6);gl_FragColor=vec4(vC*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})), up = make(0), down = make(1), group = new THREE.Group(); up.frustumCulled = down.frustumCulled = false; up.renderOrder = 7; down.renderOrder = 4; group.add(up, down); group.visible = false; group.name = 'fireworks'; const col = new THREE.Color(); let at = 0, was = null;
  // t: seconds since midnight, or null: no fireworks. Returns how much light they throw on the city; onBurst hears each one.
  return {group, list, onBurst: null, step(t, cam) {
    if (t === null || t > LONG + 6 || t < -3) { group.visible = false; was = null; return 0; } if (was === null || t < was || t - was > 5) { at = 0; while (at < list.length && list[at].t < t) at++; for (const b of B) b.w = -1e4; } was = t; group.visible = true; let flash = 0;
    while (at < list.length && list[at].t - RISE <= t) { const q = list[at++], s = B.findIndex(b => t - b.w > 4.3 || b.w === -1e4); if (s < 0) continue; B[s].set(q.x, q.y, q.z, q.t); col.set(q.colour); C[s].set(col.r, col.g, col.b, q.r); K[s] = q.kind; B[s].rung = false; }
    for (const [s, b] of B.entries()) { const a = t - b.w; if (a < 0 || a > 3) continue; flash += Math.exp(-a * 3.2) * C[s].w / 95; if (!b.rung) { b.rung = true; if (this.onBurst) this.onBurst(b.x, b.y, b.z, K[s]); } } shared.uT.value = t; shared.uW.value = water(); shared.uPx.value = height() * .5 * cam.projectionMatrix.elements[5]; return Math.min(2.2, flash);
  }};
}
