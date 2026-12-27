// Real city: the fountains of Trafalgar Square: a plume from the top bowl, the water that falls round its rim, and eight arcs from the edge of the basin. Every drop is worked out on the graphics card from the time.
import * as THREE from 'three';
import {mulberry} from './traffic.mjs';
export function createJets(spots, air, {lite, height}) {
  const per = lite ? 700 : 1700, n = per * spots.length, P = new Float32Array(n * 3), Q = new Float32Array(n * 4), r = mulberry(12); let i = 0;
  for (const [x, z, y] of spots) for (let k = 0; k < per; k++, i++) { const kind = k < per * .34 ? 0 : k < per * .62 ? 1 : 2; P.set([x, y, z], i * 3); Q.set([kind, r(), r(), r()], i * 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 4)); const u = {...air.u, uLit: {value: .4}, uPx: {value: 800}};
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute vec4 q;uniform float uTime,uPx;varying vec3 vW;varying float vA;varying float vUp;void main(){vec3 p=position;float a=q.z*6.2832,T,t,s=.05;vec3 v;
if(q.x<.5){T=2.05;t=fract(uTime/T+q.y)*T;v=vec3(cos(a)*.55*q.w,9.4+.8*q.w,sin(a)*.55*q.w);p.y+=4.7;p+=v*t;p.y-=4.905*t*t;if(p.y<position.y+4.7&&t>1.)p.y=min(p.y,position.y+4.7);s=.05+.03*t;}
else if(q.x<1.5){T=.72;t=fract(uTime/T+q.y)*T;p+=vec3(cos(a)*(3.2+t*.5),2.95-4.905*t*t-.3*t,sin(a)*(3.2+t*.5));s=.06;}
else{T=1.62;t=fract(uTime/T+q.y)*T;a=(floor(q.z*8.)+.5)*.7854+.02;vec3 o=vec3(cos(a),0.,sin(a));p+=o*(8.6-4.1*t)+vec3(0.,.25+7.9*t-4.905*t*t,0.)+vec3(q.w-.5,q.z*8.-floor(q.z*8.)-.5,q.y-.5)*.22*t;s=.045+.03*t;}
if(p.y<position.y)p.y=position.y-1.;vW=p;vUp=p.y-position.y;vec4 e=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*e;float px=uPx*s*2.4/max(1.,-e.z);gl_PointSize=clamp(px,1.5,26.);vA=min(1.,px/1.5)*.62*min(1.,t*9.)*(1.-smoothstep(T*.86,T,t)*.6);}`,
    fragmentShader: `#include <common>
${air.HEAD}
uniform float uLit;varying float vA,vUp;void main(){vec2 k=gl_PointCoord*2.-1.;float a=vA*exp(-dot(k*vec2(1.5,.8),k*vec2(1.5,.8))*2.2);if(a<.02)discard;vec3 c=mix(vec3(.80,.86,.90)*uLit,vec3(.25,.62,1.)*uLit*(.35+1.1*exp(-vUp*.32)),uNight);gl_FragColor=vec4(hazed(c),a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}), o = new THREE.Points(g, m); o.name = 'jets'; o.frustumCulled = false; o.renderOrder = 3;
  return {mesh: o, step(bright, cam) { u.uLit.value = bright; u.uPx.value = height() * .5 * cam.projectionMatrix.elements[5]; o.visible = spots.some(([x, z]) => Math.hypot(cam.position.x - x, cam.position.z - z) < 420); }};
}
