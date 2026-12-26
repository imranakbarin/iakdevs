// Real city: the standing things. Buildings (facades from the tile sheet, fitted to each wall when the city was baked), the ground, the paint on the road, the river.
import * as THREE from 'three';
import {geometry, sheet} from './world.mjs';
import {NOISE} from './sky.mjs';
export function buildCity(city, air, {lite, aniso}) {
  const G = new THREE.Group(), S = 1 / city.meta.scale, tiles = {uTiles: {value: sheet(city.facades, lite ? 256 : 512, true, aniso)}, uRelief: {value: sheet(city.relief, lite ? 256 : 512, false, aniso)}};
  const wall = () => air.dress(new THREE.MeshStandardMaterial({roughness: .88, flatShading: true}), {key: 'wall', uniforms: tiles, attr: 'attribute vec2 tile;attribute vec2 tuv;attribute vec3 tint;varying vec2 vUv2;varying vec3 vTint;flat varying vec2 vTile;', vert: 'vUv2=tuv/256.;vTint=tint;vTile=tile;', vary: 'uniform mediump sampler2DArray uTiles,uRelief;varying vec2 vUv2;varying vec3 vTint;flat varying vec2 vTile;',
    color: `vec3 tn=vec3(vTint*vTint*(vTint*.305306+.682171)+vTint*.0125229),rl=vec3(.5,.5,0.);float seed=vTile.y,lay=vTile.x;vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));float up=fn.y;
if(lay<15.5){vec4 tx=texture(uTiles,vec3(vUv2,lay));rl=texture(uRelief,vec3(vUv2,lay)).rgb;glass=smoothstep(.25,.75,rl.b);diffuseColor.rgb=mix(tn*tx.rgb*2.18,tx.rgb,max(rl.b,lay==4.?.9:0.));}else diffuseColor.rgb=tn;
float dist=length(vW-cameraPosition);vec2 wp=up>.6?vW.xz:vec2(dot(vW.xz,normalize(vec2(-fn.z,fn.x)+1e-5)),vW.y);diffuseColor.rgb*=mix(1.,.82+.36*fbm(wp*vec2(.11,.16)+seed),1.-glass);if(up<.5)diffuseColor.rgb*=mix(1.,.88+.24*fbm(wp*vec2(1.3,.09)+seed*3.),(1.-glass)*.8);
if(glass>.01){vec2 id=floor(vUv2);float r=h21(id*1.37+seed*.731),r2=h21(id*2.11+seed*1.93);vec2 f=fract(vUv2);vec3 room=mix(vec3(.012,.014,.016),vec3(.05,.045,.038),r2);float blind=step(.70,r)*step(1.-(r-.70)*2.6,f.y);room=mix(room,vec3(.34,.32,.28)*(.8+.2*r2),blind);diffuseColor.rgb=mix(diffuseColor.rgb,room,glass);
float h=fract(uTime*0.)+r;float on=lay==7.?step(.25,r2):lay==3.||lay==15.||lay==10.?step(.72,h):lay==4.||lay==11.||lay==5.?step(.52,h):step(.66,h);vec3 w=mix(vec3(1.,.62,.30),vec3(1.,.86,.66),lay==4.||lay==11.||lay==5.||lay==7.?.85*r2+.15:.35*r2);emit+=w*glass*on*(.35+.9*r2)*(.55+.6*f.y)*mix(1.,.45,blind)*uNight*.16;}
if(uNight>.01&&seed<4.5){float g=exp(-(vW.y-landAt(mapAt(vW.xz)))*.022);emit+=vec3(1.,.70,.36)*diffuseColor.rgb*uNight*(.10+.20*g)*(1.-glass)*(up>.7?.2:1.)*uGlow;}
if(uSnow>0.&&up>.35)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.85,.9),uSnow*smoothstep(.35,.7,up)*(.6+.4*fbm(vW.xz)));`,
    rough: 'roughnessFactor=mix(roughnessFactor,.07,glass);if(uWet>0.&&up>.5)roughnessFactor=mix(roughnessFactor,.25,uWet*.8);',
    normal: `{vec3 N=fn,T=abs(N.y)>.95?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),N)),Bt=cross(N,T);vec2 d=(rl.rg-.5019)*2.;float nk=1.-smoothstep(90.,420.,dist);vec3 n2=normalize(N*sqrt(max(.05,1.-dot(d,d)))+(T*d.x+Bt*d.y)*nk);if(glass>.5){vec2 id=floor(vUv2*vec2(2.,2.));n2=normalize(n2+(T*(h21(id+seed)-.5)+Bt*(h21(id.yx+seed*2.)-.5))*.035);}normal=normalize((viewMatrix*vec4(n2,0.)).xyz);}`});
  const add = (name, mat, cast) => { const m = new THREE.Mesh(geometry(city, name), mat); m.name = name; m.scale.setScalar(S); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.updateMatrixWorld(); G.add(m); return m; };
  const near = add('city', wall(), true); const far = add('far', near.material, false);
  // 0 road, 1 pavement, 2 grass, 3 kerb, 4 park path, 6 far road, 7 far ground
  // (on a part that moves the pattern of the surface has to move with it: vR is where the spot lies when the part is at rest)
  const dressed = (make, o) => { const own = {...o, attr: o.attr + 'varying vec3 vR;', vert: o.vert + 'vR=position*' + S.toFixed(6) + ';', vary: o.vary + 'varying vec3 vR;', color: o.color.replaceAll('vW.xz', 'vR.xz'), normal: o.normal.replaceAll('vW.xz', 'vR.xz')}; return [air.dress(make(), o), () => air.dress(make(), own)]; };
  const [paving, pavingMoving] = dressed(() => new THREE.MeshStandardMaterial({roughness: .94, flatShading: true}), {key: 'ground', attr: 'attribute float kind;flat varying float vK;', vert: 'vK=kind;', vary: 'flat varying float vK;',
    color: `float ds=length(vW-cameraPosition),nr=1.-smoothstep(25.,110.,ds),big=fbm(vW.xz*.045),mid=fbm(vW.xz*.6),fine=vn(vW.xz*31.);vec3 c;float puddle=0.;
if(vK<.5||vK==6.){c=vec3(.088,.088,.087)*(.74+.40*big+.26*mid)+vec3(.018)*(fine-.5)*nr;float patch_=smoothstep(.66,.68,vn(vW.xz*vec2(.07,.11)+4.));c*=1.-.16*patch_;puddle=smoothstep(.52,.68,fbm(vW.xz*.09+9.));}
else if(vK<1.5){vec2 q=vW.xz/vec2(.9,.6);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=fract(q),e=min(f,1.-f)*vec2(.9,.6);float j=1.-smoothstep(.004,.016,min(e.x,e.y));c=vec3(.235,.222,.198)*(.72+.34*big+.22*mid)*(1.+.20*(h21(floor(q))-.5)*mix(.25,1.,nr))*(1.-.42*j*nr);puddle=smoothstep(.62,.74,fbm(vW.xz*.13+2.));}
else if(vK<2.5){float g=vn(vW.xz*7.)*.5+vn(vW.xz*23.)*.5;c=mix(vec3(.052,.070,.022),vec3(.085,.095,.034),big)*(.72+.6*mix(.5,g,nr));c=mix(c,vec3(.09,.075,.05),smoothstep(.62,.8,mid*.6+big*.5)*.6);}
else if(vK<3.5){float s=step(.985,fract((vW.x+vW.z*.7)*.55));c=vec3(.30,.29,.27)*(.75+.4*mid)*(1.-.4*s*nr);}
else if(vK<4.5)c=vec3(.20,.18,.15)*(.75+.5*mid);else c=vec3(.13,.128,.118)*(.7+.6*big);
if(uWet>0.)c*=1.-.42*uWet;float snowy=0.;if(uSnow>0.){snowy=uSnow*(vK<.5?.25:.9)*smoothstep(.2,.6,mid+.25);c=mix(c,vec3(.78,.81,.86),snowy);}diffuseColor.rgb=c;puddle*=uWet;if(uWet>0.&&uNight>0.&&vK<4.){vec3 v=normalize(vW-cameraPosition);float g=pow(1.-abs(v.y),3.)*uWet;emit+=(lampAt(vec3(vW.x+v.x*5.,vW.y,vW.z+v.z*5.))+lampAt(vec3(vW.x+v.x*11.,vW.y,vW.z+v.z*11.)))*g*(.10+.35*puddle)*(.6+.8*vn(vW.xz*vec2(3.)));}`,
    rough: 'if(uWet>0.)roughnessFactor=mix(mix(roughnessFactor,.42,uWet),.05,puddle);', normal: '{vec3 n2=vec3(0.,1.,0.);if(vK<2.5&&ds<40.){nr*=1.-smoothstep(12.,40.,ds);float a=vn(vW.xz*26.),b=vn(vW.xz*26.+vec2(.6,0.)),e=vn(vW.xz*26.+vec2(0.,.6));n2=normalize(vec3((a-b)*.22,1.,(a-e)*.22)*vec3(nr*(1.-puddle),1.,nr*(1.-puddle)));}vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));if(abs(fn.y)>.7)normal=normalize((viewMatrix*vec4(n2,0.)).xyz);}'}), ground = add('ground', paving, false);
  const [paint, paintMoving] = dressed(() => new THREE.MeshStandardMaterial({roughness: .8, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6}), {key: 'marks', attr: 'attribute float kind;flat varying float vK;', vert: 'vK=kind;', vary: 'flat varying float vK;',
    color: 'diffuseColor.rgb=vK==1.?vec3(.20,.035,.028):vK==2.?vec3(.55,.55,.53):vec3(.52,.52,.49);diffuseColor.a=smoothstep(.10,.42,fbm(vW.xz*5.)*.75+fbm(vW.xz*.5)*.45)*(vK==1.?.75:.88)*(1.-.75*uSnow);', normal: 'vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));normal=normalize((viewMatrix*vec4(fn.y<0.?-fn:fn,0.)).xyz);'}), marks = add('marks', paint, false); marks.renderOrder = 1; near.receiveShadow = true;
  // and the land goes on beyond the last house, into the haze
  const rim = new THREE.Mesh(new THREE.RingGeometry(1240, 9000, 48, 1), air.dress(new THREE.MeshStandardMaterial({color: '#6f6d62', roughness: 1}), {key: 'rim', color: 'diffuseColor.rgb*=.6+.7*fbm(vW.xz*.004);'})); rim.rotation.x = -Math.PI / 2; rim.position.y = city.ground.water - .2; rim.updateMatrixWorld(); G.add(rim);
  return {group: G, near, far, ground, marks, moving: () => ({near: near.material, ground: pavingMoving(), marks: paintMoving()})};
}
// The river: brown-green, choppy, and it shows the skyline (a picture of the surroundings taken from the middle of the stream).
export function buildRiver(city, air, renderer, scene, lite) {
  const W = city.ground.water, B = city.meta.bridge, mid = new THREE.Vector3((B.a[0] + B.b[0]) / 2, W + .5, (B.a[1] + B.b[1]) / 2), along = new THREE.Vector2(B.b[1] - B.a[1], -(B.b[0] - B.a[0])).normalize(), spot = mid.clone().add(new THREE.Vector3(along.x * -90, 0, along.y * -90)); if (spot.z < mid.z) spot.set(mid.x + along.x * 90, W + .5, mid.z + along.y * 90);
  const rt = new THREE.WebGLCubeRenderTarget(lite ? 256 : 512, {type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter}), cam = new THREE.CubeCamera(.5, 4000, rt); cam.position.copy(spot); scene.add(cam);
  const m = new THREE.ShaderMaterial({uniforms: {...air.u, uAround: {value: rt.texture}, uSpot: {value: spot}, uSunDir: {value: new THREE.Vector3(0, 1, 0)}, uSunCol: {value: new THREE.Color()}, uBody: {value: new THREE.Color()}}, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `#include <common>
${air.HEAD}
uniform samplerCube uAround;uniform vec3 uSpot,uSunDir,uSunCol,uBody;
float wav(vec2 p,float t){float o=0.,a=.5;mat2 r=mat2(.80,.60,-.60,.80);for(int i=0;i<4;i++){float n=vn(p+vec2(t*(.6+.2*float(i)),t*.35));o+=a*(1.-abs(n*2.-1.));p=r*p*2.03;a*=.52;t*=1.25;}return o;}
void main(){vec3 E=cameraPosition-vW;float d=length(E);vec3 V=E/d;vec2 p=vW.xz*vec2(.16,.16);float t=uTime*.55,e=.03+d*.00022;float a=wav(p,t),b=wav(p+vec2(e,0.),t),c=wav(p+vec2(0.,e),t);float amp=.055*(.55+.9*fbm(vW.xz*.012+uTime*.01))/(1.+d*.0009);vec3 n=normalize(vec3((a-b)/e*amp,1.,(a-c)/e*amp));
 vec3 R=reflect(-V,n);R.y=abs(R.y)+.015;R=normalize(R);vec3 o=vW-uSpot;float qb=dot(o.xz,R.xz),qa=max(dot(R.xz,R.xz),1e-4),qc=dot(o.xz,o.xz)-165.*165.;float hit=(-qb+sqrt(max(qb*qb-qa*min(qc,-1.),0.)))/qa;vec3 rd=mix(normalize(o+R*hit),R,smoothstep(.55,1.,length(o.xz)/165.));rd.y=max(rd.y,.012);float lod=1.6+min(2.2,d*.004);
 vec3 ref=textureLod(uAround,normalize(rd),lod).rgb;float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);F=min(F,.72);
 vec3 up=textureLod(uSky,vec3(0.,1.,0.),6.).rgb;vec3 col=mix(uBody*(up*1.6+uSunCol*.05*max(uSunDir.y,0.)),ref,F);vec3 H=normalize(uSunDir+V);col+=uSunCol*pow(max(dot(n,H),0.),420.)*2.2*step(.0,uSunDir.y);
 col+=lampAt(vec3(vW.x,vW.y+4.4,vW.z))*.03;gl_FragColor=vec4(hazed(col),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
  m.uniforms.uBody.value.setRGB(.105, .095, .062); const w = new THREE.Mesh(new THREE.PlaneGeometry(2584, 2584), m); w.rotation.x = -Math.PI / 2; w.position.y = W; w.updateMatrixWorld(); w.frustumCulled = false; w.name = 'river';
  for (const {p, y} of city.meta.pools || []) { const g = new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))), o = new THREE.Mesh(g, m); o.position.z = y - W; o.updateMatrix(); w.add(o); } w.updateMatrixWorld(true);   // (docks behind their locks stand at a level of their own)
  return {mesh: w, uniforms: m.uniforms, look(hide = []) { const was = hide.map(h => h.visible); hide.forEach(h => { h.visible = false; }); w.visible = false; const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; cam.update(renderer, scene); renderer.toneMapping = tm; w.visible = true; hide.forEach((h, i) => { h.visible = was[i]; }); }};
}
