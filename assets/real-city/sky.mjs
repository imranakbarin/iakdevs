// Real city: the sky (scattered sunlight in the air, a layer of cloud, the glow of the town at night), drawn into a cube once in a while; everything else takes its light, its reflections and its haze from that cube.
import * as THREE from 'three';
import {scatter} from './solar.mjs';
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
// Sunlight scattered in the air changes slowly over the sky, so it is worked out once for a small chart (across: the angle from the sun's bearing, up: the height above the horizon, finer near it) and read from there.
const AIR = `varying vec2 vU; uniform vec3 uSun;
vec2 hit(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,q=b*b-c;if(q<0.)return vec2(1.,-1.);q=sqrt(q);return vec2(-b-q,-b+q);}
vec3 air(vec3 d,vec3 s,out vec3 T){const float R=6371e3,A=6451e3;vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);float bM=9e-6;vec3 o=vec3(0.,R+40.,0.);float L=hit(o,d,A).y;float st=L/20.;float oR=0.,oM=0.;vec3 sR=vec3(0.),sM=vec3(0.);
 for(int i=0;i<20;i++){vec3 p=o+d*(float(i)+.5)*st;float h=length(p)-R;float dR=exp(-h/8000.)*st,dM=exp(-h/1300.)*st;oR+=dR;oM+=dM;float lL=hit(p,s,A).y,ls=lL/7.,lR=0.,lM=0.;bool lit=true;for(int j=0;j<7;j++){vec3 q=p+s*(float(j)+.5)*ls;float hq=length(q)-R;if(hq<0.){lit=false;break;}lR+=exp(-hq/8000.)*ls;lM+=exp(-hq/1300.)*ls;}if(lit){vec3 t=exp(-(bR*(oR+lR)+bM*1.1*(oM+lM)));sR+=dR*t;sM+=dM*t;}}
 float mu=dot(d,s),g=.76;T=exp(-(bR*oR+bM*1.1*oM));return 20.*(sR*bR*(.0597*(1.+mu*mu))+sM*bM*.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5)));}
void main(){float a=vU.x*3.14159265,y=max(vU.y*vU.y,.0001),l=sqrt(max(0.,1.-y*y));vec3 T;gl_FragColor=vec4(air(vec3(cos(a)*l,y,sin(a)*l),vec3(length(uSun.xz),uSun.y,0.),T),1.);}`;
const SKY = `varying vec3 vD; uniform vec3 uSun; uniform vec3 uZen,uGlow; uniform sampler2D uAir; uniform float uCloud,uNight,uRain; ${NOISE}
float fb(vec2 p){float a=.5,o=0.;for(int i=0;i<7;i++){o+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return o;}
float dens(vec2 p,float cov){float n=fb(p*.55+fb(p*.8)*.5);return smoothstep(1.-cov*.95,1.32-cov*.55,n+.24);}
void main(){vec3 v=normalize(vD);vec3 d=normalize(vec3(v.x,max(v.y,.004),v.z));float bear=dot(d.xz,uSun.xz)/max(length(d.xz)*length(uSun.xz),1e-5);vec3 c=texture2D(uAir,vec2(acos(clamp(bear,-1.,1.))/3.14159265,sqrt(d.y))).rgb;float sunUp=smoothstep(-.12,.1,uSun.y);
 vec3 zen=uZen,sT=uGlow;float mu=dot(d,uSun);
 float over=smoothstep(.62,.97,uCloud);c+=sT*smoothstep(.99990,.99996,mu)*60.*step(0.,uSun.y)*(1.-over);
 vec2 p=d.xz/(d.y+.09)*1.15;float fade=smoothstep(.0,.10,d.y),k=0.,k2=0.;if(over<1.&&fade>.004){k=dens(p,uCloud);if(sunUp>0.&&uSun.y>-.05)k2=dens(p+normalize(uSun.xz+1e-4)*.22,uCloud);}
 c=c*vec3(.94,.97,1.04)+sunUp*(zen*.7+dot(zen,vec3(.33))*.5+vec3(.005,.006,.007))*exp(-d.y*3.2);
 float grey=dot(zen,vec3(.3,.5,.2))+.012*sunUp; vec3 lit=sT*(.42*exp(-k2*2.2)+.35*pow(max(mu,0.),6.)*exp(-k*2.))*1.5*sunUp*smoothstep(-.05,.12,uSun.y);
 vec3 cl=lit*(1.-over)+mix(zen*1.6+grey*.8,vec3(grey)*vec3(.94,.99,1.07)*2.1,over)*(1.-.42*k*(.35+.65*over));
 cl=mix(cl,c,.35*(1.-over)); c=mix(c,cl,k*fade*mix(.86,1.,over));
 if(over>0.){float t=.5,t2=.5;if(v.y>0.){t=fb(p*.5+fb(p*.9)*.8);t2=fb(p*1.7+7.);}vec3 o=vec3(grey)*vec3(.95,.99,1.06)*(1.15+.9*max(d.y,0.))*(.42+.98*smoothstep(.22,.78,t*.75+t2*.25)+.30*(t2-.5))*(1.+.35*pow(max(mu,0.),4.));o=mix(o,vec3(grey)*vec3(1.02,1.02,1.03)*1.22,exp(-d.y*11.));c=mix(c,o*(1.-.35*uRain),over);}
 c+=uNight*(vec3(.0015,.0022,.0044)+vec3(.0105,.0074,.0052)*exp(-max(d.y,0.)*4.5)*(1.+1.4*uCloud)+vec3(.0030,.0025,.0024)*uCloud*(.5+fb(p*.6)));
 if(v.y<0.){float g=smoothstep(0.,-.12,v.y);c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.20,.195,.18),g);}
 gl_FragColor=vec4(min(c,vec3(90.)),1.);}`;
export function createSky(renderer, lite) {
  const rt = new THREE.WebGLCubeRenderTarget(lite ? 512 : 1024, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}), cube = new THREE.CubeCamera(1, 100, rt), small = new THREE.WebGLCubeRenderTarget(256, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}), eye = new THREE.CubeCamera(1, 100, small), scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);   // (the light on things comes from a small copy: filtering the large one cost as much as forty pictures of the city)
  const mat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: {uSun: {value: new THREE.Vector3(0, 1, 0)}, uZen: {value: new THREE.Vector3()}, uGlow: {value: new THREE.Vector3()}, uAir: {value: null}, uCloud: {value: .5}, uNight: {value: 0}, uRain: {value: 0}}, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY});
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat)); let env = null;
  const chart = new THREE.WebGLRenderTarget(256, 128, {type: THREE.HalfFloatType, depthBuffer: false}), flat = new THREE.Scene(), one = new THREE.Camera(); mat.uniforms.uAir.value = chart.texture; const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({depthTest: false, depthWrite: false, toneMapped: false, uniforms: {uSun: mat.uniforms.uSun}, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: AIR})); sheet.frustumCulled = false; flat.add(sheet);
  return {texture: rt.texture, update(dir, light) { const u = mat.uniforms; u.uSun.value.fromArray(dir); u.uCloud.value = light.cloud; u.uNight.value = light.night; u.uRain.value = light.rain; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const h = Math.hypot(dir[0], Math.max(dir[1], .01), dir[2]); u.uZen.value.fromArray(scatter([0, 1, 0], dir).light); u.uGlow.value.fromArray(scatter([dir[0] / h, Math.max(dir[1], .01) / h, dir[2] / h], dir).left); const was = renderer.getRenderTarget(); renderer.setRenderTarget(chart); renderer.render(flat, one); renderer.setRenderTarget(was); cube.update(renderer, scene); eye.update(renderer, scene); renderer.toneMapping = tm; const old = env; env = pm.fromCubemap(small.texture); if (old) old.dispose(); return env.texture; }};
}
export {NOISE};
