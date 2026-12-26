// New Toy Town: the page. Renderer, camera and controls, lights, and the loop that moves the cast and vehicles.
import * as THREE from 'three';
import {PALETTE as P, ISLAND, CAST, VEHICLES, BUILDINGS, PADDOCK, POND, PIER, VENDORS, heightAt, rand} from './def.mjs';
import {along} from './graph.mjs';
import {createSim} from './sim.mjs';
import {Bag, buildTown, buildVehicle, buildClouds, buildTrain, buildBoat, buildSky, buildUmbrella, buildRain, buildFall, buildPuddles, buildCargo, buildPassengers, buildMarketGoods, buildSignals, buildTufts, buildSkyDome, buildRod, buildUmbrellas, buildFlames, buildDebris, buildSeasonDecor, buildTownEffects, U} from './build.mjs';
import {skyAt, seasonOf, SEASONS, mix} from './sky.mjs';
import {createSound} from './sound.mjs';
import {createSmoke} from './smoke.mjs';
import {PROFILE, createGovernor, startTier, isTier} from './quality.mjs';
import {wind} from './nature.mjs';
import {loadSaga, saveSaga} from './saga.mjs';
import {stageOf, dots} from './track.mjs';
import {journalLines, natureReport} from './paper.mjs';
import {load as loadSettings, save as saveSettings, stepsFor, BUSY_FACTOR} from './settings.mjs';
import {newsStory, STORIES} from './stories.mjs';
import {createWildlife} from './wildscene.mjs';
import {awayText} from './welcome.mjs';
import {nextVisit} from './welcome.mjs';
import {next as guideNext} from './guide.mjs';
import {headline as chronicleHeadline} from './chronicle.mjs';
import {newGait, stepGait} from './gait.mjs';
import {setGait} from './limbs.mjs';
import {COOP, PLOTS} from './garden.mjs';
import {PETS} from './wildlife.mjs';
import {createFestival} from './festscene.mjs';
import {buildTownCharm, CAFE_SEATS} from './charm.mjs';
import {createInteriorGallery, ROOMS, roomIds, supportsInterior} from './interiors.mjs';
import {buildDistrictLife} from './districts.mjs';
import {createActors} from './actors.mjs';
import {setDetail} from './shapes.mjs';
import {buildHorse, buildCow, buildSheep, buildDuck} from './animals.mjs';
import {newGrazer, stepGrazer, grazerWant, newDuck, stepDuck, duckWant, createBeast, poseBeast, placeBeast} from './fauna.mjs';
import {newBoat, stepBoat, sightings, MOOR} from './sail.mjs';
import {buildDrops, buildUpgrades} from './wild3d.mjs';
import {buildRain as buildRain2, buildPuddles as buildPuddles2, buildSplashes, buildFallingThings} from './weather3d.mjs';
import {UPGRADES, canBuy, balance as chestBal} from './chest.mjs';
import {newBite, markerAt, reel as angleReel, message as angleMessage} from './angling.mjs';
const PLOT_COUNT = PLOTS.length;
import {openWindow, startWindow, openPicker} from './live.mjs';
import {createAirship, buildHeadlights} from './airship.mjs';
import {describeResident, describeBuilding, describeVehicle, describeAnimal, describeTrain} from './inspect.mjs';

const canvas = document.getElementById('town'), q = new URLSearchParams(location.search);
// Lite mode: a TV or other weak browser (or ?lite=1) gets the lowest picture tier, no shadows, no antialiasing, a smaller render size, about 30 frames a second and none of the extra flowers and hedges; ?lite=0 turns it off.
const lite = q.get('lite') === '1' || (q.get('lite') !== '0' && /SMART-?TV|SmartTV|Tizen|Web0S|webOS|VIDAA|HbbTV|BRAVIA|Android ?TV|AFTM|AFTB|AFTS|CrKey|NetCast|Roku|Hisense|Viera|PHILIPSTV|Opera TV|Fire ?TV|GoogleTV/i.test(navigator.userAgent || '')), litePR = Math.min(1, 1280 / Math.max(innerWidth, 1));
setDetail(lite); Bag.segCap = lite ? 8 : 99;   // (fewer segments on every figure, and every ball, in the light version)
// Some browsers (Edge on a machine without a good GPU, for one) refuse a context with antialiasing or the high-performance hint: try plainer options before giving up.
const renderer = (() => { try { return new THREE.WebGLRenderer({canvas, antialias: !lite, powerPreference: lite ? 'default' : 'high-performance'}); } catch (e) { try { return new THREE.WebGLRenderer({canvas, antialias: false}); } catch (e2) { throw new Error('WebGL could not start (' + (e2 && e2.message || e2) + ')'); } } })();
const phone = Math.min(innerWidth, innerHeight) < 700;
renderer.setPixelRatio(lite ? litePR : Math.min(devicePixelRatio || 1, phone ? 1.5 : 2));
renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#d2e7e8'); scene.fog = new THREE.Fog('#d2e7e8', 85, 210);
const camera = new THREE.PerspectiveCamera(30, 1, .5, 400);
scene.add(new THREE.HemisphereLight('#ffffff', '#b8d8a0', 1.55));
const sun = new THREE.DirectionalLight('#fff4dc', 2.1); sun.position.set(-14, 22, 10); sun.castShadow = !lite;
sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); Object.assign(sun.shadow.camera, {left: -25, right: 25, top: 20, bottom: -20, near: 1, far: 90}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(sun, sun.target);

// the day of the week: today's, unless ?day=mon..sun (or 0..6) says otherwise
function dayFromQuery() { const d = (q.get('day') || '').toLowerCase().slice(0, 3), i = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].indexOf(d); return i >= 0 ? i : /^[0-6]$/.test(q.get('day') || '') ? +q.get('day') : (new Date().getDay() + 6) % 7; }
// The World Window (live.mjs): with ?live=<place> the town takes a real place's clock, sun and weather. A live town is a visit: it neither reads nor writes the lasting one.
const win = await openWindow(q);
const season = SEASONS.includes(q.get('season')) ? q.get('season') : win ? win.look : seasonOf(), sagaStore = win ? null : (() => { try { return localStorage; } catch (e) { return null; } })(), savedSaga = q.get('fresh') === '1' || !sagaStore ? null : loadSaga(sagaStore), sim = createSim(7, {season, live: win && win.clock, weekday: win ? win.weekday : dayFromQuery(), saga: savedSaga, wishSeed: Math.floor(Date.now() / 864e5)}), built = buildTown(sim.graph, season);
const sound = createSound();
scene.add(built.ground, built.sea, built.shallows, built.town, built.glow, built.lampGlow);
// The magic pass is additive; all original buildings, paths, residents and interactions remain intact.
const charm = buildTownCharm(built.material, season, lite); scene.add(charm);
const districtLife = buildDistrictLife(season, lite); scene.add(districtLife.group);
const gallery = createInteriorGallery();
for (const m of Object.values(built.moving)) scene.add(m.group);
const tufts = buildTufts(sim.graph); scene.add(tufts);
const clouds = buildClouds(); scene.add(clouds);
const sky = buildSky(); scene.add(sky);
const dome = buildSkyDome(); scene.add(dome);
// A path of moonlight on the sea, from the island out towards the moon (night only, clear skies): a long soft additive strip with a few glints in it.
const moonPath = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'), grad = g.createLinearGradient(0, 0, 0, 256); grad.addColorStop(0, 'rgba(190,210,255,.0)'); grad.addColorStop(.25, 'rgba(190,210,255,.55)'); grad.addColorStop(1, 'rgba(190,210,255,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (.25 + rand(i + 3) * .5).toFixed(2) + ')'; g.fillRect(20 + rand(i * 7 + 1) * 24, 10 + rand(i * 7 + 2) * 230, 2 + rand(i) * 4, 1); }
  const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(7, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})); m.renderOrder = 1; m.visible = false; return m; })(); scene.add(moonPath);
const hemi = scene.children.find(o => o.isHemisphereLight), seaMat = built.sea.material, tmp = new THREE.Color();
if (q.get('h')) sim.setHour(+q.get('h'));
const cars = new Map(), rodSeen = new Map(), rodTug = new Map();
const marketDef = BUILDINGS.find(b => b.id === 'market'), rods = new Map(), BROLLY = ['red', 'yellow', 'pink', 'blue', 'purple', 'orange', 'teal'];
const seasonDecor = buildSeasonDecor(season, sim.graph, built.material); scene.add(seasonDecor); let townFx = null, fxKey = '', upg = null, upgKey = '';
const umbrellas = buildUmbrellas(); scene.add(umbrellas); const flames = buildFlames(), debris = buildDebris(); scene.add(flames, debris); const fireSmoke = createSmoke(16, 3.2), fireSmokeMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({color: '#4a4a52', transparent: true, opacity: .75, depthWrite: false}), 16); fireSmokeMesh.frustumCulled = false; fireSmokeMesh.visible = false; scene.add(fireSmokeMesh); const fireM = new THREE.Matrix4();
for (const id of ['finn', 'salt']) rods.set(id, buildRod());
const actors = createActors({scene, sim, season, rods, marketDef, seats: () => CAFE_SEATS, lite, platform: id => platformInfo[id], farm: () => wild.farm, trainDoor: () => (sim.train.at ? trainCars[1].position : null)}), people = actors.people;
const rain = buildRain2(); scene.add(rain);
const fall = buildFallingThings(season) || buildFall(season); scene.add(fall);
const puddles = buildPuddles2(sim.graph); if (season !== 'winter') scene.add(puddles);   // (in winter the rain is snow)
const splashes = buildSplashes(puddles.userData.spots); if (season !== 'winter') scene.add(splashes);
const lampDrawn = sim.lamps.map(() => -1);
const beasts = new Map();
const toys = new Map();   // (guest vehicles come and go: one geometry per kind and colour)
function guestCar(v) { const k = v.def.kind + v.def.colour; if (!toys.has(k)) toys.set(k, buildVehicle(v.def, built.material)); const g = toys.get(k).clone(); scene.add(g); cars.set(v.id, g); g.traverse(o => { if (o.isMesh) o.castShadow = shadowsNear && !lite; }); return g; }
sim.vehicles.forEach(v => { const g = v.def.kind === 'horsecart' ? buildHorse({cart: true, z: .3, scale: 1}) : buildVehicle(v.def, built.material); if (v.def.kind === 'horsecart') beasts.set(v.id, createBeast(g, 3)); scene.add(g); cars.set(v.id, g); });

// Things that live on their own: the train, the boat at the jetty, the farm animals and the ducks on the pond.
const trainCars = buildTrain(built.material), trainGait = newGait(); for (const c of trainCars) scene.add(c);
const loop = sim.graph.loop;
// Cargo and passengers: one instanced mesh each. Crates stand on platforms, ride in the goods wagon or are carried by residents; passengers' heads show in the coaches.
const marketGoods = buildMarketGoods(BUILDINGS.find(b => b.id === 'market'), built.material); scene.add(marketGoods);
const signals = buildSignals(sim.graph); scene.add(signals);
const smokeMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({color: '#f4f4f4', transparent: true, opacity: .8, depthWrite: false}), 14), smoke = createSmoke(14), smokeM = new THREE.Matrix4(); smokeMesh.frustumCulled = false; scene.add(smokeMesh);
const cargoMesh = buildCargo(), passMesh = buildPassengers(); scene.add(cargoMesh, passMesh);
const platformInfo = {}; for (const st of sim.train.stations) { const d = sim.graph.doors['platform:' + st.id], q = along(loop, sim.graph.loopS(d.x, d.z)); platformInfo[st.id] = {x: d.x, z: d.z, tx: q.tx, tz: q.tz}; }
const v3b = new THREE.Vector3(), v3c = new THREE.Vector3();
function updateFreight() {
  let n = 0, onTrain = 0, atStation = {};
  for (const c of sim.cargo) {
    if (n >= 48) break;
    if (c.state === 'carried') { const g = people.get(c.holder), p = g && g.visible ? actors.parcelAnchor(c.holder, v3b) : null; if (!p) continue; cargoMesh.userData.set(n++, p.x, p.y, p.z, c.kind, g.rotation.y); }
    else if (c.state === 'station') { const pf = platformInfo[c.at]; if (!pf) continue; const i = atStation[c.at] = (atStation[c.at] || 0) + 1, k = i - 1, x = pf.x + pf.tx * (-1.2 + (k % 5) * .4), z = pf.z + pf.tz * (-1.2 + (k % 5) * .4); cargoMesh.userData.set(n++, x, heightAt(x, z) + .23 + Math.floor(k / 5) * .125, z, c.kind); }
    else if (c.state === 'train') { const i = onTrain++, w = trainCars[3]; w.localToWorld(v3b.set(i % 2 ? .1 : -.1, .3 + Math.floor(i / 6) * .13, -.27 + (Math.floor(i / 2) % 3) * .27)); cargoMesh.userData.set(n++, v3b.x, v3b.y, v3b.z, c.kind, w.rotation.y); }
  }
  cargoMesh.userData.show(n);
  let m = 0; sim.riders.forEach((r, i) => { if (m >= 16) return; trainCars[1 + (i % 2)].localToWorld(v3b.set(i % 4 < 2 ? -.1 : .1, .34, -.2 + Math.floor(i / 2) % 3 * .2)); passMesh.userData.set(m++, v3b.x, v3b.y, v3b.z, r.def.coat); });
  passMesh.userData.show(m);
}
const boat = buildBoat(built.material); boat.position.set(MOOR.x, -.02, MOOR.z); boat.rotation.y = MOOR.hd; scene.add(boat);
const critters = [];
const grazerStates = [], COWS = ['holstein', 'brown', 'dark'], GRAZE_LINES = {graze: 'Grazing, head down in the grass', look: 'Looking up to see who is about', walk: 'Wandering to a fresh patch of grass', lie: 'Lying down, chewing the cud'};
for (let k = 0; k < 6; k++) {
  const kind = k < 3 ? 'cow' : 'sheep', g = kind === 'cow' ? buildCow(COWS[k]) : buildSheep(k - 3); scene.add(g);
  const st = newGrazer(PADDOCK.x0 + .6 + rand(k + 5) * (PADDOCK.x1 - PADDOCK.x0 - 1.2), PADDOCK.z0 + .6 + rand(k + 9) * (PADDOCK.z1 - PADDOCK.z0 - 1.2), k + 5);
  grazerStates.push(st); critters.push({g, k, kind, st, beast: createBeast(g, k), describe: () => ({title: kind === 'cow' ? 'A cow' : 'A sheep', lines: [GRAZE_LINES[st.mode] || 'In the paddock']})});
}
for (let k = 0; k < 3; k++) {
  const g = buildDuck(k !== 1); scene.add(g); const st = newDuck(POND.x + (rand(k + 40) - .5) * 1.4, POND.z + (rand(k + 50) - .5) * .8, k + 40);
  critters.push({g, k: 10 + k, kind: 'duck', st, beast: createBeast(g, k + 10), describe: () => ({title: k === 1 ? 'A duck' : 'A drake', lines: [{swim: 'Paddling on the pond', dabble: 'Tipping up to dabble for weed', preen: 'Preening its feathers', flap: 'Flapping its wings', idle: 'Floating in the sun'}[st.mode] || 'On the pond']})});
}
const fest = createFestival({scene});
const wild = createWildlife({scene, sim, people, folk: actors, material: built.material, season, lite}); critters.push(...wild.pick.map(a => ({g: a.g, wild: true, describe: a.describe})));
critters.push({g: boat, wild: true, boat: true, describe: () => ({title: 'The harbour boat', lines: sailing ? ['You are at the helm', 'Tap the sea to steer, or use the arrow keys'] : ['Tied up just off the end of the pier', 'You can take it out to sea']})});
function moveCritters(dt) {
  for (const c of critters) {
    if (c.wild) continue; const st = c.st, bt = c.beast;
    if (c.kind === 'duck') { stepDuck(st, dt, {cx: POND.x, cz: POND.z, rx: 1.1, rz: .65, rnd: Math.random, speed: .12}); poseBeast(bt, dt, st.x, st.z, duckWant(st)); placeBeast(bt, st.x, heightAt(st.x, st.z) + .07 + Math.sin(time * 1.6 + c.k) * .008, st.z, st.hd); }
    else { stepGrazer(st, dt, {bounds: PADDOCK, hour: sim.hour, rnd: Math.random, speed: c.kind === 'cow' ? .1 : .13, creep: c.kind === 'cow' ? .045 : .05, others: grazerStates, minD: c.kind === 'cow' ? .46 : .38, attract: c.kind === 'cow' && c.k < 2 ? actors.focus().visitor : null}); poseBeast(bt, dt, st.x, st.z, grazerWant(st)); placeBeast(bt, st.x, heightAt(st.x, st.z), st.z, st.hd); }
  }
}

/* ---- camera: look down at a point on the ground from a fixed tilt; drag to pan, pinch or wheel to zoom, twist to turn ---- */
const CLOSEST = 3.2;   // how close the camera may come (close enough to see a face and a hand)
const view = {x: 0, z: .4, yaw: 0, dist: 44, tx: 0, tz: .4, tyaw: 0, tdist: 44};
const TILT = .66, clamp = (a, v, b) => Math.max(a, Math.min(b, v));
const roomBar = document.getElementById('roomBar'), roomTitle = document.getElementById('roomTitle'), roomNote = document.getElementById('roomNote'), roomVeil = document.getElementById('roomVeil');
let savedWorldView = null, roomMessageAt = -10;
const roomContext = () => ({hour:sim.hour,weekday:sim.weekday,rain:sim.weather.rain,season,
  pantry:sim.eco?.pantry,marketOpen:sim.market.open,delivered:sim.freightStats.delivered,
  trainAt:sim.train.at,residents:sim.residents.map(r => actors.isOutdoors(r.id) ? {...r, state: 'outdoors'} : r)});   // (one place at a time: somebody shown outside is not also in the room)
function doorTransition(){
  if(!roomVeil)return;roomVeil.classList.remove('play');void roomVeil.offsetWidth;roomVeil.classList.add('play');
}
const sceneForRender = () => gallery.scene || scene;
function refreshRoomLabel() {
  const id = gallery.id; if (!id || !roomBar) return;
  roomTitle.textContent = ROOMS[id].title;
  roomNote.textContent = gallery.stats().status || ROOMS[id].subtitle;
}
function enterRoom(id) {
  if (!supportsInterior(id) || sailing) return false;
  if (!gallery.id) savedWorldView = {...view};
  if (!gallery.open(id)) return false;
  gallery.update(0,roomContext()); doorTransition();
  select(null); closePaper(); follow = null;
  document.documentElement.classList.add('room-open');
  if (roomBar) roomBar.hidden = false;
  Object.assign(view, {x:0,z:0,yaw:0,dist:phone?16:12.5,tx:0,tz:0,tyaw:0,tdist:phone?16:12.5});
  refreshRoomLabel(); roomMessageAt = -10; placeCamera(); renderer.render(sceneForRender(),camera); return true;
}
function leaveRoom() {
  if (!gallery.id) return;
  doorTransition(); gallery.close(); document.documentElement.classList.remove('room-open');
  if (roomBar) roomBar.hidden = true;
  if (savedWorldView) Object.assign(view,savedWorldView);
  savedWorldView = null; follow = null; placeCamera(); renderer.render(scene,camera);
}
if (roomBar) {
  const exit = document.getElementById('roomExit'), next = document.getElementById('roomNext');
  if (exit) exit.addEventListener('click',leaveRoom);
  if (next) next.addEventListener('click',()=>{const index=roomIds.indexOf(gallery.id);enterRoom(roomIds[(index+1)%roomIds.length]);});
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&gallery.id){leaveRoom();e.preventDefault();}});

function fit() { const a = innerWidth / innerHeight; view.tdist = view.dist = clamp(34, a > 1.5 ? 43 : 43 * 1.5 / a, 92); if (win && win.place.clip) { view.tz = view.z = -3.6; view.tdist = view.dist = Math.min(96, view.dist * 1.12); } }   // (room for the picture airship over the far shore)
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
function placeCamera() {
  const c = Math.cos(TILT), s = Math.sin(TILT);
  { const rr = Math.max(sim.weather.rain || 0, win && live && live.state.weather ? live.state.weather.fog * 1.3 : 0); scene.fog.near = view.dist + 40 - rr * 26; scene.fog.far = view.dist + 190 - rr * 100; }   // (haze starts beyond the island however far the camera is: a fixed distance washed the whole town out on a tall phone screen)
  camera.position.set(view.x + Math.sin(view.yaw) * c * view.dist, s * view.dist, view.z + Math.cos(view.yaw) * c * view.dist); camera.lookAt(view.x, .6, view.z);
}
const pointers = new Map(); let gesture = null, follow = null;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); pointers.set(e.pointerId, {x: e.clientX, y: e.clientY, button: e.button, x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: 0}); if (pointers.size > 1) for (const p of pointers.values()) p.multi = true; gesture = null; });
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.moved += Math.abs(dx) + Math.abs(dy);
  if (pointers.size === 1) {
    if (p.moved > 8) { follow = null; guideStep('look'); }   // a drag lets go of whatever the camera was following
    if (p.button === 2 || e.shiftKey) { view.tyaw -= dx * .006; return; }
    const k = view.dist * .00135, cs = Math.cos(view.yaw), sn = Math.sin(view.yaw);
    view.tx = clamp(-22, view.tx - (dx * cs + dy * sn * 1.5) * k, 22); view.tz = clamp(-17, view.tz - (-dx * sn + dy * cs * 1.5) * k, 17);
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
    if (gesture) { view.tdist = clamp(CLOSEST, view.tdist * gesture.d / d, 96); let da = ang - gesture.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); view.tyaw -= da; }
    gesture = {d, ang};
  }
});
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => {
  const p = pointers.get(e.pointerId); pointers.delete(e.pointerId); gesture = null;
  if (t === 'pointerup' && p && !p.multi && p.moved < 10 && performance.now() - p.t0 < 600 && p.button !== 2) tap(e.clientX, e.clientY);
});
canvas.addEventListener('wheel', e => { e.preventDefault(); view.tdist = clamp(CLOSEST, view.tdist * Math.exp(e.deltaY * .0012), 96); }, {passive: false});
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'q') view.tyaw += .3; if (k === 'e') view.tyaw -= .3; if (k === '+' || k === '=') view.tdist = clamp(CLOSEST, view.tdist * .85, 96); if (k === '-') view.tdist = clamp(7, view.tdist / .85, 96); if (k === '0') { view.tx = 0; view.tz = .4; view.tyaw = 0; fit(); } });
addEventListener('resize', () => { resize(); });

/* ---- tap to inspect: a resident, vehicle, animal, the train or a building: a ring, a card, and the camera follows what moves ---- */
const cardEl = document.getElementById('card'), insideBtn = document.getElementById('insideBtn'), ring = new THREE.Mesh(new THREE.TorusGeometry(.3, .035, 8, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffd54a', transparent: true, opacity: .95, depthTest: false}));
ring.renderOrder = 4; ring.visible = false; scene.add(ring);
// The default highlight is a small bobbing pin above what you tapped (the ring on the ground is still there as an option, or none at all).
const pin = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({color: '#ffd54a'}), tip = new THREE.Mesh(new THREE.ConeGeometry(.1, .24, 12).rotateX(Math.PI), m), top = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 8), new THREE.MeshBasicMaterial({color: '#ffffff'})); tip.position.y = .12; top.position.y = .3; pin.add(tip, top); pin.visible = false; pin.traverse(o => { o.renderOrder = 4; }); scene.add(pin); }
const PIN_UP = {resident: .78, vehicle: .62, animal: .6, train: .9, building: 2.3}, TALL = {clockTower: 4.9, windmill: 3.7, school: 2.9, bandstand: 2.7, station: 2.5, market: 1.7, policeBox: 1.8, harbourHut: 1.9};
const RING = {resident: .8, vehicle: 1.3, animal: .8, train: 1.7, building: 3.4};
let sel = null, cardAt = 0, cardText = '';
const critterKind = c => c.k >= 10 ? 'duck' : c.k < 3 ? 'cow' : 'sheep';
function posOf(o) {
  if (!o) return null;
  if (o.kind === 'resident') { const r = sim.residents.find(x => x.id === o.id); if (r && r.state === 'riding') return trainCars[1].position; const g = people.get(o.id); return g && g.visible ? g.position : null; }   // (a rider is on the train)
  if (o.kind === 'vehicle') { const g = cars.get(o.id); return g && g.visible ? g.position : null; }
  if (o.kind === 'animal') return critters[o.id].g.position;
  if (o.kind === 'train') return trainCars[1].position;
  if (o.kind === 'building') { const b = BUILDINGS.find(x => x.id === o.id); return {x: b.x, y: heightAt(b.x, b.z), z: b.z}; }
  return null;
}
function describe(o) {
  if (o.kind === 'resident') { const d = describeResident(sim, sim.residents.find(r => r.id === o.id)), act = actors.activityOf(o.id); return act ? {...d, lines: [act, ...d.lines.slice(1)]} : d; }
  if (o.kind === 'vehicle') { const v = sim.vehicles.find(x => x.id === o.id); if (!v) return {title: 'Gone', lines: ['It has left the picture']}; const d = describeVehicle(sim, v), g = live && live.guestText(v); return g ? {title: d.title, lines: [...g, ...d.lines.slice(0, 1)]} : d; }
  if (o.kind === 'animal') { const c = critters[o.id]; return c.describe ? c.describe() : describeAnimal(critterKind(c)); }
  if (o.kind === 'train') return describeTrain(sim);
  return describeBuilding(sim, BUILDINGS.find(b => b.id === o.id));
}
function select(o) {
  if (o && o.kind === 'resident') { sim.note('tap', o.id); guideStep('tap'); }
  sel = o; follow = o && o.kind !== 'building' ? o : null; cardAt = 0; cardText = '';
  const h = document.getElementById('hint'); if (h && o) h.style.opacity = '0'; if (o) sound.blip();
  if (!o) { ring.visible = false; pin.visible = false; if (paperMode === 'journal') closePaper(); if (cardEl) cardEl.classList.remove('on'); if (sendBtn) sendBtn.hidden = true; if (insideBtn) insideBtn.hidden = true; return; }
  ring.scale.setScalar(RING[o.kind]); if (insideBtn) insideBtn.hidden = !(o.kind === 'building' && supportsInterior(o.id)); refreshCard(); if (sendBtn) sendBtn.hidden = !(o.kind === 'building' && BUILDINGS.find(b => b.id === o.id).door > 0); if (journalBtn) { journalBtn.hidden = o.kind !== 'resident'; if (paperMode === 'journal' && o.kind === 'resident') renderPaper(); }
}
function refreshCard() {
  if (!sel || !cardEl) return; if (fishBtn) fishBtn.hidden = !(sel.kind === 'resident' && isFishing(sel.id)); if (sailBtn) sailBtn.hidden = !(sel.kind === 'animal' && critters[sel.id] && critters[sel.id].boat && !sailing); const d = describe(sel), p = posOf(sel), gone = !p && sel.kind === 'resident';
  const lines = gone ? [describeResident(sim, sim.residents.find(r => r.id === sel.id)).lines[0]] : d.lines, text = d.title + '|' + lines.join('|');
  if (text === cardText) return; cardText = text; cardEl.querySelector('b').textContent = d.title; const box = cardEl.querySelector('div'); box.textContent = '';
  for (const l of lines) { const e = document.createElement('span'); e.textContent = l; box.append(e); }
  cardEl.classList.add('on');
}
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.5), v3 = new THREE.Vector3();
function pick(cx, cy) {
  const r = canvas.getBoundingClientRect(); camera.updateMatrixWorld(); let best = null, bd = 34;
  const test = (pos, o, reach = bd) => { if (!pos) return; v3.set(pos.x, pos.y + .3, pos.z).project(camera); if (v3.z > 1) return; const d = Math.hypot((v3.x * .5 + .5) * r.width + r.left - cx, (-v3.y * .5 + .5) * r.height + r.top - cy); if (d < bd && d < reach) { bd = d; best = o; } };
  for (const rs of sim.residents) test(posOf({kind: 'resident', id: rs.id}), {kind: 'resident', id: rs.id});
  for (const v of sim.vehicles) test(posOf({kind: 'vehicle', id: v.id}), {kind: 'vehicle', id: v.id}, 40);
  critters.forEach((c, i) => test(c.g.position, {kind: 'animal', id: i}, 26)); for (const c of trainCars) test(c.position, {kind: 'train'}, 40);
  if (best) return best;
  ray.setFromCamera({x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1}, camera);
  const hit = ray.ray.intersectPlane(plane, v3.clone()); if (!hit) return null; let near = null, nd = 1.5;
  for (const b of BUILDINGS) { const d = Math.hypot(b.x - hit.x, b.z - hit.z); if (d < nd) { nd = d; near = b; } }
  return near ? {kind: 'building', id: near.id} : null;
}
// Sending a parcel: press the button on a building's card, then tap where it should go.
const sailBtn = cardEl && cardEl.querySelector('#sailBtn'), fishBtn = cardEl && cardEl.querySelector('#fishBtn'), sendBtn = cardEl && cardEl.querySelector('#send'), toastEl = document.getElementById('toast'); let assigning = null, toastAt = 0;
function toast(text, secs = 4) { if (!toastEl) return; toastEl.textContent = text; toastEl.classList.add('on'); toastAt = secs; }
function tap(cx, cy) {
  if (gallery.id) return; // never pick invisible residents while inside a room
  if (sailing) { const r = canvas.getBoundingClientRect(); camera.updateMatrixWorld(); ray.setFromCamera({x: ((cx - r.left) / r.width) * 2 - 1, y: -((cy - r.top) / r.height) * 2 + 1}, camera); const wp = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ISLAND.sea), hit = ray.ray.intersectPlane(wp, new THREE.Vector3()); if (hit) sailing.target = {x: hit.x, z: hit.z}; return; }
  const o = pick(cx, cy);
  if (assigning) {
    const from = assigning; assigning = null;
    if (o && o.kind === 'building') { const r = sim.sendParcel(from, o.id); if (r.ok) tracked = {id: r.cargo.id, from, to: o.id, done: null, at: sim.clock}; toast(r.ok ? r.carrier + ' takes a parcel from ' + BUILDINGS.find(b => b.id === from).name + ' to ' + BUILDINGS.find(b => b.id === o.id).name + (r.cargo.direct ? ' on foot.' : ' by train, from ' + sim.train.stations.find(x => x.id === r.cargo.originStation).name + '.') : r.reason, 5); }
    else toast('No parcel sent.', 2);
    return;
  }
  select(o && sel && o.kind === sel.kind && o.id === sel.id && o.kind === 'building' ? null : o);
  if (o && o.kind === 'building' && sim.hunt.active) { const r = sim.huntTap(o.id); if (r.kind === 'next') { toast('A mark! Clue ' + (r.step + 1) + ' of ' + r.of + ': ' + r.clue.text, 7); sound.blip(); if (paperMode === 'nature') renderPaper(); } else if (r.kind === 'done') { toast('The dwarfs\' treasure! ' + r.reward + ' coins for the town chest.', 6); sound.blip(); if (paperMode === 'nature') renderPaper(); } else if (r.kind === 'wrong') toast('Not the place the riddle means.', 2); }
}
if (insideBtn) insideBtn.addEventListener('click', () => { if (sel && sel.kind === 'building') enterRoom(sel.id); });
if (sendBtn) sendBtn.addEventListener('click', () => { if (sel && sel.kind === 'building') { assigning = sel.id; toast('Now tap the building the parcel should go to (or tap anywhere else to cancel).', 8); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && assigning) { assigning = null; toast('No parcel sent.', 2); } });
// Tracking a parcel you sent: where it is now, and a note when it arrives.
const trackEl = document.getElementById('track'); let tracked = null, trackAt = -1e9;
function refreshTrack() {
  if (!trackEl || Math.abs(sim.clock - trackAt) < .5) return; trackAt = sim.clock;   // (abs: the clock can jump back when the hour is set)
  if (!tracked) { trackEl.classList.remove('on'); return; }
  const name = id => BUILDINGS.find(b => b.id === id).name, c = sim.cargo.find(x => x.id === tracked.id);
  if (c) { const st = stageOf(c); trackEl.textContent = 'Your parcel, ' + name(tracked.from) + ' to ' + name(tracked.to) + ': ' + st.label + '  ' + dots(st.step, st.steps); trackEl.classList.add('on'); return; }
  if (!tracked.done) { const l = sim.freightLog.find(x => x.id === tracked.id); tracked.done = l ? l.how : 'lost'; tracked.doneAt = sim.clock; if (tracked.done === 'delivered') toast('Your parcel arrived at ' + name(tracked.to) + '.', 5); else toast('Your parcel to ' + name(tracked.to) + ' was called off.', 5); trackEl.textContent = tracked.done === 'delivered' ? 'Your parcel arrived at ' + name(tracked.to) + '  \u25CF\u25CF\u25CF' : 'Your parcel was called off'; }
  if (sim.clock - tracked.doneAt > 20) { tracked = null; trackEl.classList.remove('on'); }
}
// Photo mode: a picture of what you are looking at, in a frame with a caption, to save or share.
let photoRaw = null, photoStyle = 'postcard', photoCaption = '';
function grabPhoto() { renderer.render(sceneForRender(), camera); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); photoRaw = c; photoCaption = (sim.story.current && sim.story.current.title) || sim.paper('today').headline; }
function composePhoto() {
  const w = photoRaw.width, h = photoRaw.height, st = photoStyle, pad = st === 'plain' ? 0 : Math.round(w * .035), bottom = st === 'polaroid' ? Math.round(w * .15) : st === 'postcard' ? Math.round(w * .08) : 0, out = document.createElement('canvas'); out.width = w + pad * 2; out.height = h + pad + Math.max(pad, bottom);
  const g = out.getContext('2d'); g.fillStyle = st === 'polaroid' ? '#ffffff' : '#fff6e2'; g.fillRect(0, 0, out.width, out.height); g.drawImage(photoRaw, pad, pad);
  if (st !== 'plain') { const size = Math.round(w * (st === 'polaroid' ? .036 : .03)), y = pad + h + (out.height - pad - h) / 2 + size * .35, when = sim.dayName.slice(0, 3) + ' ' + clockTextOf(sim.hour) + ' \u00B7 ' + season; g.fillStyle = '#3c4654'; g.font = '600 ' + size + 'px Nunito, Georgia, serif'; g.textAlign = 'center'; g.fillText(photoCaption.slice(0, 70), out.width / 2, y);
    if (st === 'postcard') { g.font = '600 ' + Math.round(size * .62) + 'px Nunito, Georgia, serif'; g.textAlign = 'right'; g.fillStyle = '#8a6a3c'; g.fillText('Toy Town \u00B7 ' + when, out.width - pad, pad * .75); g.strokeStyle = '#d9c9a8'; g.lineWidth = Math.max(2, w * .004); g.strokeRect(pad / 2, pad / 2, out.width - pad, out.height - pad); } }
  return out;
}
const clockTextOf = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
function photoUrl() { return composePhoto().toDataURL('image/jpeg', .92); }
// The town paper and the residents' journals (one panel, three views: today, yesterday, a resident's day).
const paperBtn = document.getElementById('paperBtn'), paperEl = document.getElementById('paper'), journalBtn = document.getElementById('journalBtn'); let paperMode = null, paperAt = -1e9;
function el(tag, text, cls) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
function hallTabs() {
  const tabs = el('div', undefined, 'tabs'); for (const [m, label] of [['today', 'Today'], ['wishes', 'Wishes'], ['album', 'Album'], ['yesterday', 'Yesterday'], ['hall', 'Town hall'], ['case', 'Case'], ['nature', 'Nature'], ['chest', 'Chest']]) { const b = el('button', label); if (m === paperMode) b.className = 'on'; b.disabled = m === 'yesterday' && !sim.paper('yesterday'); b.addEventListener('click', () => { paperMode = m; renderPaper(); }); tabs.append(b); } return tabs;
}
// ---- sailing: take the harbour boat out; tap the sea to steer (or the arrow keys), watch the dolphins and the whale, and land on Dwarf Rock ----
let sailing = null, sailKeys = {l: 0, r: 0, u: 0}, wakeAt = 0; const wake = buildDrops(14); scene.add(wake); const wakePts = [];
function startSailing() { sim.note('boat'); sailing = newBoat(); sea0 = sim.sea.trips; sim.sea.trips++; closeCardIfAny(); view.tdist = 15; follow = null; openPaper('sail'); toast('You are at the helm! Tap the sea to steer.', 4); }
let sea0 = 0; const closeCardIfAny = () => { if (cardEl) cardEl.classList.remove('on'); sel = null; ring.visible = false; pin.visible = false; };
function stopSailing(msg) { sailing = null; view.tx = 0; view.tz = .4; boat.position.set(MOOR.x, -.02, MOOR.z); boat.rotation.set(0, MOOR.hd, 0); wake.userData.show(0); wakePts.length = 0; closePaper(); view.tdist = clamp(34, view.tdist, 92); fit(); if (msg) toast(msg, 3); }
function sailTick(dt) {
  if (!sailing) return; const b = sailing, input = {turn: sailKeys.r - sailKeys.l, thrust: sailKeys.u, target: b.target};
  if (input.turn || input.thrust) b.target = input.target = null;
  stepBoat(b, dt, input); boat.position.set(b.x, -.02 + Math.sin(time * 1.3) * .022, b.z); boat.rotation.set(0, b.hd, Math.sin(time * 1.1) * .03 - input.turn * .08 * Math.min(1, b.v / 3));
  view.tx = b.x; view.tz = b.z;
  for (const ev of sightings(b, time, sim.day, sim.hour)) { const text = sim.sailEvent(ev); if (text) { toast(text, 4.5); sound.blip(); if (paperMode === 'sail') renderPaper(); } }
  // a trail of foam behind the boat
  if (b.v > .4 && (wakeAt -= dt) <= 0) { wakeAt = .12; wakePts.unshift({x: b.x - Math.sin(b.hd) * .6, z: b.z - Math.cos(b.hd) * .6, a: 0}); if (wakePts.length > 14) wakePts.pop(); }
  wakePts.forEach((p, i) => { p.a += dt; wake.userData.set(i, p.x, -.1, p.z, Math.max(.02, .09 * (1 - p.a / 1.8))); }); wake.userData.show(wakePts.length);
}
addEventListener('keydown', e => { const k = e.key; if (!sailing) return; if (k === 'ArrowLeft') sailKeys.l = 1; else if (k === 'ArrowRight') sailKeys.r = 1; else if (k === 'ArrowUp') sailKeys.u = 1; else if (k === 'ArrowDown') { sailing.v = 0; sailing.target = null; } else return; e.preventDefault(); });
addEventListener('keyup', e => { const k = e.key; if (k === 'ArrowLeft') sailKeys.l = 0; else if (k === 'ArrowRight') sailKeys.r = 0; else if (k === 'ArrowUp') sailKeys.u = 0; });
const nowSec = () => performance.now() / 1000; let fishMarker = null; const fishGame = {phase: 'idle', bite: null, t0: 0, msg: '', last: null};
function fishTick() {
  if (paperMode !== 'fishing') return; const g = fishGame;
  if (g.phase === 'wait' && nowSec() - g.t0 >= g.bite.wait) { g.phase = 'bite'; g.t0 = nowSec(); renderPaper(); }
  else if (g.phase === 'bite' && fishMarker) fishMarker.style.left = markerAt(g.bite, nowSec() - g.t0) * 100 + '%';
}
const isFishing = id => { const r = sim.residents.find(x => x.id === id); return !!r && r.state === 'inside' && r.at === 'pier'; };
function renderPaper() {
  if (!paperEl) return; paperEl.textContent = '';
  { const x = el('button', '×'); x.className = 'pclose'; x.setAttribute('aria-label', 'Close'); x.title = 'Close'; x.addEventListener('click', e => { e.stopPropagation(); if (paperMode === 'sail') stopSailing(); else closePaper(); }); paperEl.append(x); }   // (every panel has its own close button, big enough for a finger)
  if (paperMode === 'journal') { const o = sel && sel.kind === 'resident' && sim.residents.find(r => r.id === sel.id); if (!o) { closePaper(); return; }
    paperEl.append(el('h2', o.def.name + "'s day"), el('h3', o.def.job || '')); const lines = journalLines(o.journal, 14); if (!lines.length) paperEl.append(el('p', 'Nothing yet today.')); for (const l of lines) paperEl.append(el('p', l, 'j')); return; }
  if (paperMode === 'hall') { paperEl.append(hallTabs(), el('h2', 'The town hall')); const el_ = sim.election;
    if (el_.open) { paperEl.append(el('h3', 'Voting now: ' + el_.q.text), el('p', el_.you ? 'You voted for: ' + (el_.q.options.find(o => o.id === el_.you) || {}).label + '. The count is at 18:00.' : 'Your vote counts three. The count is at 18:00.')); if (!el_.you) { const row = el('div', undefined, 'tabs'); for (const o of el_.q.options) { const b = el('button', o.label); b.addEventListener('click', () => { sim.castVote(o.id); renderPaper(); }); row.append(b); } paperEl.append(row); } }
    else if (el_.last) paperEl.append(el('h3', 'Last vote: ' + el_.last.q.text), el('p', 'The town chose ' + (el_.last.q.options.find(o => o.id === el_.last.winner) || {}).label + ' (' + Object.values(el_.last.counts).join(' to ') + ').')); else paperEl.append(el('p', 'The first vote is on the third morning (days 3, 6, 9 ...), from 10:00 to 18:00.'));
    const chosen = Object.entries(sim.effects); if (chosen.length) paperEl.append(el('h3', 'What the town has chosen'), ...chosen.map(([k, v]) => el('p', k + ': ' + v))); return; }
  if (paperMode === 'photo') { if (!photoRaw) grabPhoto(); const url = photoUrl(), im = el('img', undefined, 'shot'); im.src = url; im.alt = 'Your photo'; const row = el('div', undefined, 'tabs');
    for (const st of ['postcard', 'polaroid', 'plain']) { const b = el('button', st[0].toUpperCase() + st.slice(1)); if (st === photoStyle) b.className = 'on'; b.addEventListener('click', () => { photoStyle = st; renderPaper(); }); row.append(b); }
    const cap = el('input'); cap.value = photoCaption; cap.maxLength = 70; cap.setAttribute('aria-label', 'Caption'); cap.addEventListener('change', () => { photoCaption = cap.value; renderPaper(); });
    const act = el('div', undefined, 'tabs'), save = el('button', 'Save'); save.addEventListener('click', () => { const a = document.createElement('a'); a.href = url; a.download = 'toy-town-' + Date.now() + '.jpg'; a.click(); });
    const again = el('button', 'Retake'); again.addEventListener('click', () => { photoRaw = null; renderPaper(); }); act.append(save, again);
    if (navigator.canShare && navigator.share) { const sh = el('button', 'Share'); sh.addEventListener('click', async () => { try { const blob = await (await fetch(url)).blob(), f = new File([blob], 'toy-town.jpg', {type: 'image/jpeg'}); if (navigator.canShare({files: [f]})) await navigator.share({files: [f], title: 'Toy Town', text: photoCaption}); } catch (e) {} }); act.append(sh); }
    paperEl.append(el('h2', 'Photo'), im, row, cap, act); return; }
  if (paperMode === 'wishes') { paperEl.append(hallTabs(), el('h2', 'Wishes'));
    paperEl.append(el('p', 'Neighbours would like your help today. Each wish granted pays coins into the chest.'));
    for (const w of sim.wishes()) { const who = (sim.residents.find(r => r.id === w.who) || {def: {name: 'A neighbour'}}).def.name; paperEl.append(el('h3', (w.done ? '\u2713 ' : '') + who + ': ' + w.text), el('p', (w.done ? 'Done' : w.have + ' of ' + w.need) + ' \u00b7 ' + w.reward + ' coins')); }
    paperEl.append(el('p', 'Wishes granted so far: ' + sim.quest.total + '. Days in a row: ' + visitInfo.visit.streak + '. New wishes every morning.')); return; }
  if (paperMode === 'album') { const st = sim.stickers(), got = st.filter(x => x.found).length; paperEl.append(hallTabs(), el('h2', 'Sticker album: ' + got + ' of ' + st.length));
    for (const s of st) paperEl.append(el('p', s.found ? '\u2605 ' + s.name : '\u2606 ??? ' + s.hint)); return; }
  if (paperMode === 'welcome') { paperEl.append(el('h2', 'Welcome back!')); paperEl.append(el('p', 'You were away for ' + awayText(visitInfo.away) + '.'));
    const last = sim.chronicle[sim.chronicle.length - 1], h = chronicleHeadline(last); if (h) paperEl.append(el('p', 'The last page of the paper said: ' + h + '.'));
    if (visitInfo.gift) paperEl.append(el('p', 'A thank-you gift for visiting: ' + visitInfo.gift + ' coins in the chest.' + (visitInfo.visit.streak > 1 ? ' (' + visitInfo.visit.streak + ' days in a row!)' : '')));
    const b = el('button', 'See today\u2019s wishes'); b.addEventListener('click', () => openPaper('wishes')); paperEl.append(b); return; }
  if (paperMode === 'chest') { paperEl.append(hallTabs(), el('h2', 'The town chest')); const st = sim.chestState();
    paperEl.append(el('p', 'Coins in the chest: ' + chestBal(st) + '. The town earns them from fish sold at the stall, golden fish, the dwarfs\' gems and gems found at Dwarf Rock.'));
    for (const u of UPGRADES) { const c = canBuy(st, u.id), row = el('div', undefined, 'tabs'), b = el('button', c.ok ? 'Buy for ' + u.cost : c.why === 'owned' ? 'Bought ✓' : 'Need ' + c.need + ' more'); b.disabled = !c.ok; b.dataset.id = u.id; b.addEventListener('click', () => { const r = sim.buy(u.id); if (r.ok) { toast('The town bought ' + u.name.toLowerCase() + '!', 4); sound.blip(); } renderPaper(); });
      paperEl.append(el('h3', u.name + ' (' + u.cost + ' coins)'), el('p', u.blurb)); row.append(b); paperEl.append(row); }
    return; }
  if (paperMode === 'sail') { paperEl.append(el('h2', 'At the helm')); paperEl.append(el('p', 'Tap the sea to steer, or use the arrow keys. Watch for dolphins and the whale, and land on Dwarf Rock (the sand in front of the cave).'));
    const sl = sim.sea; paperEl.append(el('p', 'Dolphins seen: ' + sl.dolphins + ' · Whale spouts: ' + sl.whales + ' · Landings on Dwarf Rock: ' + sl.islet)); const back = el('button', 'Back to the harbour'); back.id = 'sailBack'; back.addEventListener('click', () => stopSailing('The boat is tied up at the pier again.')); const row = el('div', undefined, 'tabs'); row.append(back); paperEl.append(row); return; }
  if (paperMode === 'fishing') { paperEl.append(el('h2', 'Fishing off the pier')); const g = fishGame;
    paperEl.append(el('p', g.phase === 'idle' ? 'Cast your line, then press Reel in when the red marker is over the green zone.' : g.phase === 'wait' ? 'Waiting for a bite...' : g.phase === 'bite' ? 'A bite! Reel in!' : g.msg));
    const bar = el('div'); bar.id = 'fishbar'; if (g.bite && g.phase !== 'idle') { const z = el('i'); z.style.left = g.bite.at * 100 + '%'; z.style.width = g.bite.zone * 100 + '%'; const m = el('b'); m.style.left = '0%'; bar.append(z, m); fishMarker = m; } else fishMarker = null; paperEl.append(bar);
    const row = el('div', undefined, 'tabs'), go = el('button', g.phase === 'bite' ? 'Reel in!' : g.phase === 'wait' ? 'Waiting...' : g.phase === 'done' ? 'Cast again' : 'Cast'); go.id = 'fishGo'; go.disabled = g.phase === 'wait';
    go.addEventListener('click', () => { if (g.phase === 'bite') { const r = angleReel(g.bite, nowSec() - g.t0); sim.angle(r.kind); g.msg = angleMessage(r.kind); g.last = r.kind; g.phase = 'done'; if (r.kind !== 'miss') toast(angleMessage(r.kind), 3); sound.blip(); renderPaper(); } else { g.bite = newBite(Math.random); g.phase = 'wait'; g.t0 = nowSec(); renderPaper(); } });
    const stats = el('p', 'You have caught ' + sim.fishing.player + (sim.fishing.golden ? ' (' + sim.fishing.golden + ' golden)' : '') + '.'); const done = el('button', 'Done'); done.id = 'fishDone'; done.addEventListener('click', closePaper); row.append(go, done); paperEl.append(row, stats); return; }
  if (paperMode === 'nature') { paperEl.append(hallTabs(), el('h2', 'Nature notes')); const plots = {}; for (const p of PLOTS) plots[p.kind] = (plots[p.kind] || 0) + 1;
    { const E = sim.eco, S_ = sim.ecoSummary(), bar = v => '█'.repeat(Math.round(v * 8)) + '░'.repeat(8 - Math.round(v * 8)); paperEl.append(el('h3', 'The land'));
      for (const [k, v] of [['Meadow', E.meadow], ['Flowers', E.flowers], ['Bees', E.bees], ['The sea', E.sea], ['Mice', E.pests]]) paperEl.append(el('p', k + '  ' + bar(v)));
      { const row = el('div'); for (const [k, label] of [['flowers', 'Plant flowers 🌼'], ['hens', 'Feed the hens 🐔'], ['rest', E.rest ? 'Let them fish again 🎣' : 'Rest the sea 🌊']]) { const b = el('button', label); b.dataset.care = k; b.addEventListener('click', () => { const r = sim.care(k); if (r.ok) guideStep('care'); toast(r.ok ? r.text : r.why, 3); renderPaper(); }); row.append(b); } paperEl.append(row); }
      paperEl.append(el('p', 'At the farm: ' + Math.floor(E.farm.eggs) + ' eggs, ' + Math.floor(E.farm.milk) + ' milk. In the pantry: ' + Math.floor(E.pantry.eggs) + ' eggs, ' + Math.floor(E.pantry.milk) + ' milk, ' + Math.floor(E.pantry.honey) + ' honey. Honey at the hive: ' + Math.floor(E.honey) + '.'), el('p', 'The meadow is ' + S_.meadow + ', ' + S_.flowers + ', ' + S_.bees + '; the sea is ' + S_.sea + '.')); }
    if (sim.wild.gemsFound >= 1 || sim.sea.dwarfs >= 1 || sim.hunt.active || sim.hunt.done) { paperEl.append(el('h3', 'Treasure map')); const hc = sim.huntClue(); if (hc) { paperEl.append(el('p', 'Clue ' + (sim.hunt.step + 1) + ' of 5: ' + hc.text), el('p', hc.at === 'islet' ? 'Take the harbour boat to the landing in front of the cave.' : 'Tap the building the riddle means.')); } else { const row = el('div', undefined, 'tabs'), b = el('button', sim.hunt.done ? 'Ask for another map' : 'Ask the dwarfs for a map'); b.id = 'huntBegin'; b.addEventListener('click', () => { sim.huntBegin(); renderPaper(); }); row.append(b); paperEl.append(row); } if (sim.hunt.done) paperEl.append(el('p', 'Maps solved: ' + sim.hunt.done + ' (' + sim.hunt.coins + ' coins).')); }
    for (const sec of natureReport({sea: sim.sea, wild: sim.wild, nameOf: id => (sim.residents.find(r => r.id === id) || {def: {name: 'Somebody'}}).def.name, pets: PETS, plots})) { paperEl.append(el('h3', sec.title)); for (const l of sec.lines) paperEl.append(el('p', l)); }
    return; }
  if (paperMode === 'case') { paperEl.append(hallTabs(), el('h2', 'The case book')); const m = sim.mystery.active;
    if (!m) { paperEl.append(el('p', sim.mystery.solved || sim.mystery.failed ? 'No open case. Solved so far: ' + sim.mystery.solved + '.' : 'No case yet. Something goes missing around midday after the first day.')); return; }
    paperEl.append(el('h3', m.c.title)); if (!m.shown.length) paperEl.append(el('p', 'The constable is looking for witnesses...')); for (const c of m.shown) paperEl.append(el('p', 'Clue: ' + c.text));
    if (m.feedback) paperEl.append(el('p', m.feedback)); if (!m.over) { const sel_ = el('select'); sel_.setAttribute('aria-label', 'Who did it?'); for (const r of sim.residents) { if (m.wrong.includes(r.id)) continue; const o = el('option', r.def.name); o.value = r.id; sel_.append(o); } const b = el('button', 'Accuse'); b.addEventListener('click', () => { sim.accuse(sel_.value); renderPaper(); }); const row = el('div', undefined, 'tabs'); row.append(sel_, b); paperEl.append(row, el('p', 'You may be wrong twice. The residents\' journals show who was where.')); }
    return; }
  const tabs = hallTabs();
  const e = sim.paper(paperMode) || sim.paper('today'); paperEl.append(tabs, el('h2', e.title), el('h3', e.date + ': ' + e.headline));
  if (e.chain && e.chain.length) {   // the chronicle: how the day came about, link by link, and what the town will do about it
    paperEl.append(el('h3', 'The Town Chronicle' + (e.chainHeadline ? ': ' + e.chainHeadline : '')));
    e.chain.forEach((t, i) => paperEl.append(el('p', (i ? '\u21b3 ' : '') + t.charAt(0).toUpperCase() + t.slice(1) + '.')));
    if (e.chainNext) paperEl.append(el('p', 'Tomorrow: ' + e.chainNext + '.'));
  }
  for (const it of e.items) paperEl.append(el('p', it));
}
function openPaper(mode) { sim.note('paper'); guideStep('paper'); if (mode === 'wishes') guideStep('wish'); paperMode = mode; paperEl.classList.add('on'); if (paperBtn) paperBtn.setAttribute('aria-expanded', 'true'); panelEl.classList.remove('on'); renderPaper(); }
function closePaper() { paperMode = null; paperEl.classList.remove('on'); if (paperBtn) paperBtn.setAttribute('aria-expanded', 'false'); }
const photoBtn = document.getElementById('photoBtn'); if (photoBtn) photoBtn.addEventListener('click', () => { if (paperMode === 'photo') closePaper(); else { photoRaw = null; openPaper('photo'); } });
if (paperBtn) paperBtn.addEventListener('click', () => { if (paperMode && paperMode !== 'journal') closePaper(); else openPaper('today'); });
if (sailBtn) sailBtn.addEventListener('click', startSailing);
if (fishBtn) fishBtn.addEventListener('click', () => { Object.assign(fishGame, {phase: 'idle', bite: null, msg: '', last: null}); openPaper('fishing'); });
if (journalBtn) journalBtn.addEventListener('click', () => { if (paperMode === 'journal') closePaper(); else openPaper('journal'); });
// The work board: what is being carried and where, and how much has been done.
const jobsEl = document.getElementById('jobs'); let jobsText = '', jobsAt = 0;
const KIND = {mail: 'Mail', milk: 'Milk', bread: 'Bread', fish: 'Fish', parcel: 'Parcel'};
const fishersNow = () => sim.residents.filter(r => r.state === 'inside' && r.at === 'pier').map(r => r.def.name.split(' ')[0]);
function refreshJobs() {
  if (!jobsEl) return; const lines = sim.cargo.slice(0, 6).map(c => {
    const stn = id => (sim.train.stations.find(x => x.id === id) || {}).name || id, who = c.holder && (sim.residents.find(r => r.id === c.holder) || {def: {}}).def.name;
    const where = c.state === 'carried' ? 'carried by ' + (who || 'somebody') : c.state === 'ready' ? 'waiting for ' + (who || 'a carrier') : c.state === 'train' ? 'on the train' : c.state === 'station' ? 'waiting at ' + stn(c.at) : '';
    return KIND[c.kind] + ': ' + BUILDINGS.find(b => b.id === c.from).name + ' to ' + BUILDINGS.find(b => b.id === c.to).name + ' (' + where + ')';
  });
  const text = 'Work board | ' + sim.dayName.slice(0, 3) + ' | delivered ' + sim.freightStats.delivered + (sim.fishing.caught ? ' | fish ' + sim.fishing.sold + ' sold, ' + sim.fishing.coins + ' coins' : '') + (fishersNow().length ? ' | fishing: ' + fishersNow().join(', ') : '') + ' | ' + sim.riders.length + ' on the train | town ' + (sim.townMood > .8 ? 'cheerful' : sim.townMood > .62 ? 'content' : 'grumpy') + '\n' + (lines.join('\n') || 'Nothing to carry just now.');
  if (text === jobsText) return; jobsText = text; jobsEl.textContent = ''; const [head, ...rest] = text.split('\n'); const h = document.createElement('b'); h.textContent = head; jobsEl.append(h); for (const l of rest) { const e = document.createElement('span'); e.textContent = l; jobsEl.append(e); }
}
if (jobsEl) jobsEl.addEventListener('click', () => jobsEl.classList.toggle('open'));
if (cardEl) cardEl.querySelector('button').addEventListener('click', () => select(null));
function trackSelection(dt) {
  if (!sel) return; const p = posOf(sel);
  if (p) { const gy = p.y || heightAt(p.x, p.z), mode = settings.highlight;
    ring.visible = mode === 'ring'; ring.position.set(p.x, gy + .06, p.z); ring.rotation.y += dt * 1.2;
    pin.visible = mode === 'pin'; if (pin.visible) { const b = sel.kind === 'building' ? BUILDINGS.find(x => x.id === sel.id) : null, up = b ? (TALL[b.type] || PIN_UP.building) : PIN_UP[sel.kind] || .7, sc = clamp(.7, view.dist / 20, 2.4); pin.scale.setScalar(sc); pin.position.set(p.x, gy + up + Math.sin(time * 3.2) * .05 * sc, p.z); pin.rotation.y += dt * 1.6; }
    if (follow) { view.tx = clamp(-22, p.x, 22); view.tz = clamp(-17, p.z, 17); } }
  else { ring.visible = false; pin.visible = false; follow = null; }
  if ((cardAt -= dt) <= 0) { cardAt = .4; refreshCard(); }
}

/* ---- the day's news: each light headline stages one of the small stories, one after another ---- */
// pace and balance: how fast the day goes, how much work the train gets, whether the news stages stories (remembered between visits)
let store = null; try { store = localStorage; } catch (e) {}
const settings = store ? loadSettings(store) : loadSettings({getItem: () => null}), setBtn = document.getElementById('set'), panelEl = document.getElementById('panel');
function applySettings(save = true) {
  sim.setBusy(BUSY_FACTOR[settings.busy]); sim.setEvents(settings.events && !win);
  if (panelEl) for (const seg of panelEl.querySelectorAll('.seg')) for (const b of seg.children) b.classList.toggle('on', String(settings[seg.dataset.key]) === b.dataset.v);
  if (save && store) saveSettings(store, settings);
}
if (panelEl) for (const seg of panelEl.querySelectorAll('.seg')) seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v, k = seg.dataset.key; settings[k] = k === 'speed' ? +v : k === 'news' ? v === 'true' : v; if (k === 'quality') setQuality(v); applySettings(); });
if (setBtn) setBtn.addEventListener('click', () => { if (paperMode) closePaper(); const on = panelEl.classList.toggle('on'); setBtn.setAttribute('aria-expanded', String(on)); });
applySettings(false);
const storyEl = document.getElementById('story'); let headlines = [], newsAt = 40, newsIdx = 0, shown = '';
// Tapping the story banner takes you to it: the camera goes to the first person in the story who is out and about (or to the place they are going to) and you see who they are.
if (storyEl) storyEl.addEventListener('click', () => {
  const c = sim.story.current; if (!c) return;
  const inc = sim.incident; if (c.id === 'incident' && inc) { const t = inc.type === 'lostchild' ? sim.residents.find(r => r.id === inc.child) : null; if (t && t.state === 'walking') { closePaper(); select({kind: 'resident', id: t.id}); return; } const b = BUILDINGS.find(x => x.id === inc.target); if (b) { closePaper(); Object.assign(view, {tx: b.x, tz: b.z, tdist: Math.min(view.tdist, 12)}); select({kind: 'building', id: b.id}); } return; }
  const def = STORIES.find(x => x.id === c.id); if (!def || !def.go) return;
  for (const [who] of def.go) { const r = sim.residents.find(x => x.id === who); if (r && (r.state === 'walking' || r.onPlatform)) { closePaper(); view.tdist = Math.min(view.tdist, 13); select({kind: 'resident', id: r.id}); return; } }
  const first = def.go.flatMap(([, trips]) => trips.map(t => t[0])).find(id => BUILDINGS.some(b => b.id === id)), b = first && BUILDINGS.find(x => x.id === first);
  if (b) { closePaper(); Object.assign(view, {tx: b.x, tz: b.z, tdist: Math.min(view.tdist, 12)}); select({kind: 'building', id: b.id}); toast('Everyone is on their way to ' + b.name, 3); }
});
if (!win && q.get('news') !== '0') fetch(new URL('../toy-town-news.json', import.meta.url)).then(r => r.ok ? r.json() : null).then(d => { headlines = ((d && d.stories) || []).filter(s => s.tone === 'light' && s.title).slice(0, 12); }).catch(() => {});
function news() {
  if (win || !settings.news) return;
  if (sim.story.current || sim.story.pending || sim.clock < newsAt || !headlines.length) return;
  const h = headlines[newsIdx++ % headlines.length], m = newsStory(h.title, h.category || '');
  if (m.weather) sim.weather.force(m.weather, 70);
  sim.stage(m.story, h.title); newsAt = sim.clock + 90;
}
function caption() {
  const c = sim.story.current, text = c ? (c.headline || '') + '|' + c.title : '';
  if (text === shown) return; shown = text; if (!storyEl) return;
  if (!c) { storyEl.classList.remove('on'); return; }
  storyEl.textContent = ''; storyEl.append(c.title);
  if (c.headline) { const sm = document.createElement('small'); sm.textContent = 'In the news: ' + c.headline; storyEl.append(sm); }
  storyEl.classList.add('on');
}

/* ---- the loop ---- */
let live = null, nightNow = 0, sagaSaved = 0, sagaSavedAt = 0, flood = 0, shadowsNear = true, last = 0, frozen = false, time = 0, windNow = wind(0);
// The light follows the hour: sky, fog, sea, sun or moon, lit windows and lanterns, stars.
function weatherLight() {
  const L = skyAt(win ? win.clock.light() : sim.hour, sim.weather.rain, season);
  scene.background.set(L.sky); scene.fog.color.set(L.sky); nightNow = L.night;
  if (dome.visible) { const u = dome.userData.u, r = clamp(0, sim.weather.rain, 1); u.uBottom.value.set(L.sky); u.uTop.value.set(mix(mix(L.sky, '#4f9fe2', (1 - L.night) * (1 - r) * .55), '#060c22', L.night * .55)); u.uSun.value.set(L.sunPos[0], Math.max(.02, L.sunPos[1]), L.sunPos[2]); u.uGlow.value = Math.max(0, Math.min(1, (1.8 - L.sunI) / 1.0)) * (1 - L.night) * (1 - r); u.uGlowColor.value.set(L.sunColor); } scene.fog.color.set(L.fog); seaMat.color.set(L.sea); if (gradeEl) { const warm = Math.max(0, Math.min(1, (1.6 - L.sunI) / .9)) * (1 - L.night), cool = L.night; gradeEl.style.setProperty('--tint', cool > .3 ? 'rgba(40,60,140,' + (cool * .12).toFixed(3) + ')' : 'rgba(255,150,70,' + (warm * .1).toFixed(3) + ')'); }
  { const k = (.05 + clamp(0, (1.55 - L.hemiI) / .55, 1) * .28) * (1 - .4 * L.night);   // water holds its colour when the light is low
    seaMat.emissive.set(L.sea).multiplyScalar(k); built.shallows.material.color.set(mix(L.sea, '#d8fff6', .5)); built.shallows.material.emissive.set(L.sea).multiplyScalar(k * 1.3); }
  hemi.color.set(L.hemiSky); hemi.groundColor.set(L.hemiGround); hemi.intensity = L.hemiI;
  sun.color.set(L.sunColor); sun.intensity = L.sunI; sun.position.set(...L.sunPos);
  const gm = built.glow.material; gm.opacity = L.glow; built.glow.visible = L.glow > .02;
  { const o = L.night > .5 && !lite ? (L.night - .5) * 2 * (1 - clamp(0, sim.weather.rain * 1.4, 1)) * .6 : 0; moonPath.visible = o > .02; if (o > .02) { const dx = L.sunPos[0], dz = L.sunPos[2], d = Math.hypot(dx, dz) || 1; moonPath.material.opacity = o * (.85 + .15 * Math.sin(time * 1.3)); moonPath.rotation.y = Math.atan2(dx, dz) + Math.PI; moonPath.position.set(dx / d * 40, ISLAND.sea + .03, dz / d * 40); } }
  sky.visible = L.stars > .02; sky.userData.stars.material.opacity = L.stars; sky.userData.moon.material.opacity = L.stars * .95;
  { const r = sim.weather.rain; { let n = 0; if (r > .25) sim.residents.forEach((q, i) => { if (n < 40 && actors.umbrellaUp(q.id)) { const h = actors.handWorld(q.id, 'R', v3c), ry = people.get(q.id).rotation.y; if (h) umbrellas.userData.set(n++, h.x + Math.sin(ry) * .03, h.y - .09, h.z + Math.cos(ry) * .03, ry, BROLLY[i % BROLLY.length]); } }); umbrellas.userData.show(n); } rain.position.set(view.x, 0, view.z); rain.userData.update(time, season === 'winter' || r < .02 ? 0 : r, windNow); splashes.userData.update(time, season === 'winter' || r < .02 ? 0 : r, view.x, view.z, lastDt);
    const day = 1 - L.night, amount = season === 'winter' ? Math.max(.23, r) : season === 'summer' ? (L.night > .5 ? .45 * (1 - r) : 0) : (season === 'autumn' ? .2 : .16) * day * (1 - r * .7);
    const near = season === 'winter' || season === 'summer' ? 1 : 1 - clamp(0, (view.dist - 16) / 14, 1);   // leaves and petals are for looking closely: none at the overview, where they read as confetti
    fall.position.set(view.x, 0, view.z); fall.userData.update(time, amount * near, windNow);
    sound.update({wild: {...wild.soundState(), bang: fest.bang()}, dark: L.night, rain: r, season, hour: sim.hour, trainMoving: Math.abs(sim.train.v) > .1, trainAt: sim.train.at, zoom: 1 - clamp(0, (view.dist - 7) / 50, 1)}, 0.0001 + lastDt); }
  // the street lamps, one by one as the lamplighter reaches them (faint in daylight, bright after dark), and the puddles
  built.lampGlow.material.opacity = .4 + .55 * L.night;
  sim.lamps.forEach((l, i) => { const v = Math.round(l.lit * 20) / 20; if (v !== lampDrawn[i]) { lampDrawn[i] = v; built.lampGlow.userData.set(i, v); } });
  puddles.userData.set(sim.weather.wet); puddles.userData.tint(L.sky, sim.weather.wet);
  sky.position.copy(camera.position); dome.position.copy(camera.position); document.body.style.background = L.sky; return L;
}
let lastDt = 0;
function sync(dt) {
  time += dt; lastDt = dt; marketGoods.visible = sim.market.open; U.time.value = time; windNow = wind(time); { const breeze = sim.weather.rain > .55 ? .85 : .55; U.wind.value.set(windNow.x*breeze, windNow.z*breeze); }
  sim.train.stations.forEach((st, i) => signals.userData.set(i, sim.signalFor(st.id) === 'red'));
  actors.update(dt, time, {rain: sim.weather.rain, season, hour: sim.hour});
  for (const [id, rod] of rods) { const r = sim.residents.find(x => x.id === id); if (!rod.visible) continue;   // the float bobs, a catch makes it duck and the ripples spread
    const U_ = rod.userData, ca = (r.caught || 0) !== (rodSeen.get(r.id) ?? (r.caught || 0)); if (ca) rodTug.set(r.id, time); rodSeen.set(r.id, r.caught || 0); const k = time - (rodTug.get(r.id) ?? -9), tug = k < 1.2 ? Math.sin(k * 14) * (1 - k / 1.2) : 0;
    U_.bob.position.y = U_.bobAt[1] + Math.sin(time * 2.3 + r.speed * 9) * .012 - Math.max(0, tug) * .08; U_.ring.scale.setScalar(1 + (k < 1.2 ? k * 2.2 : 0) + .15 * Math.sin(time * 2.3)); U_.ring.material.opacity = k < 1.2 ? .9 * (1 - k / 1.2) + .15 : .3; }
  { const near = view.dist < 27; if (near !== shadowsNear) { shadowsNear = near; actors.setShadows(near); for (const g of cars.values()) g.traverse(o => { if (o.isMesh) o.castShadow = near; }); } }   // (far away the little shadows are not worth a draw each)
  if (win) for (const [id, g] of cars) if (id.startsWith('guest') && !sim.vehicles.some(v => v.id === id)) { scene.remove(g); cars.delete(id); if (sel && sel.id === id) select(null); }
  for (const v of sim.vehicles) {
    const g = cars.get(v.id) || guestCar(v); if (v.def.guest) g.scale.setScalar(Math.max(.01, v.grow * (2 - v.grow) * (1 + .18 * Math.sin(Math.min(1, v.grow) * Math.PI)))); g.visible = v.state !== 'parked'; if (!g.visible) continue;
    const y = heightAt(v.x, v.z), ahead = heightAt(v.x + v.tx * .3, v.z + v.tz * .3);
    const bt = beasts.get(v.id);
    if (bt) {   // the cart horse: its gait follows the real speed (a walk, a trot on the way home), its head and tail move, the wheels turn with the ground
      const waiting = v.v < .05, long = waiting && v.wait > 2, want = waiting ? (Math.floor(time / 7 + v.s) % 3 === 0 ? {paw: long ? 1 : 0, look: 1} : {look: Math.floor(time / 5) % 2}) : {};
      poseBeast(bt, dt, v.x, v.z, want, {v0: .04}); g.position.set(v.x, y + .02 + bt.pose.bob * g.userData.scale, v.z); g.rotation.set(-Math.atan2(ahead - y, .3) + bt.pose.pitch, Math.atan2(v.tx, v.tz), bt.pose.roll, 'YXZ'); continue;
    }
    g.position.set(v.x, y + .035 + (v.v > .05 ? Math.abs(Math.sin(time * 14 + v.s)) * .008 : 0), v.z); g.rotation.set(-Math.atan2(ahead - y, .3), Math.atan2(v.tx, v.tz), 0, 'YXZ');
  }
  trainCars.forEach((c, k) => { const q = along(loop, sim.train.s - k * sim.train.gap), y = heightAt(q.x, q.z) + .06; c.position.set(q.x, y, q.z); c.rotation.y = Math.atan2(q.tx, q.tz); c.updateMatrixWorld(true); });   // the cars follow the head round the loop
  { stepGait(trainGait, dt, trainCars[0].position.x, trainCars[0].position.z, {k: 10.5, vref: .8, v0: .03}); for (const c of trainCars) setGait(c.userData.limbMesh, trainGait); }   // (the wheels and rods turn with the distance the train covers)
  { const inc = sim.incident, fire = inc && inc.type === 'fire', d = fire && BUILDINGS.find(b => b.id === inc.target);
    flames.visible = !!fire; fireSmokeMesh.visible = !!fire; if (fire) { flames.userData.set(d, heightAt(d.x, d.z) + 1.25, time); fireSmoke.update(dt, {x: d.x, y: heightAt(d.x, d.z) + 1.9, z: d.z, vx: windNow.x * .2, vz: windNow.z * .2}, 6); fireSmoke.puffs.forEach((p, i) => { const z = fireSmoke.size(p) * 2.4; fireM.makeScale(z, z, z).setPosition(p.x, p.y, p.z); fireSmokeMesh.setMatrixAt(i, fireM); }); fireSmokeMesh.instanceMatrix.needsUpdate = true; }
    const debrisSpots = inc && inc.type === 'storm' && inc.debris ? inc.debris.map(id => sim.graph.doors[id]).filter(Boolean) : []; if (debris.userData.last !== debrisSpots.length) { debris.userData.last = debrisSpots.length; debris.userData.show(debrisSpots); }
    flood += ((inc && inc.type === 'storm' ? 1 : 0) - flood) * Math.min(1, dt * .8); built.sea.position.y = -.12 + flood * .2; built.shallows.position.y = -.10 + flood * .2; }
  { const k = sim.chest.bought.join(','); if (k !== upgKey) { upgKey = k; if (upg) scene.remove(upg.group); upg = buildUpgrades(sim.chest.bought, built.material); scene.add(upg.group); }
    if (upg) { if (upg.boat2) { upg.boat2.position.y = -.02 + Math.sin(time * 1.2 + 1) * .022; upg.boat2.rotation.z = Math.sin(time * 1.05 + 1) * .03; } if (upg.glow) { upg.glow.material.opacity = Math.max(0, Math.min(1, nightNow * 1.2)); upg.glow.visible = nightNow > .05; } if (upg.beam) { upg.beam.visible = nightNow > .3; upg.beam.rotation.y = time * .8; upg.lampMat.opacity = .2 * Math.min(1, (nightNow - .3) * 2); } } }
  { const k = JSON.stringify(sim.effects); if (k !== fxKey) { fxKey = k; if (townFx) scene.remove(townFx); townFx = buildTownEffects(sim.effects, sim.graph, built.material); scene.add(townFx); } }
  if (sagaStore && (sim.sagaLog.length !== sagaSaved || Math.abs(sim.clock - sagaSavedAt) > 30)) { sagaSaved = sim.sagaLog.length; sagaSavedAt = sim.clock; saveSaga(sagaStore, {...sim.sagaState(), visit: visitInfo.visit, guide: guideDone}); }   // (and every half minute, so coins earned are kept)
  updateFreight(); refreshTrack(); if (paperMode && paperMode !== 'photo' && paperMode !== 'fishing' && paperMode !== 'sail' && paperMode !== 'chest' && Math.abs(sim.clock - paperAt) > 1) { paperAt = sim.clock; renderPaper(); }
  { trainCars[0].localToWorld(v3b.set(0, .68, .48)); const moving = Math.abs(sim.train.v) > .1;   // the engine's smoke: more when it is working
    smoke.update(dt, {x: v3b.x, y: v3b.y, z: v3b.z, vx: windNow.x * .14, vz: windNow.z * .14}, moving ? 5 : 1.2);
    smoke.puffs.forEach((p, i) => { const z = smoke.size(p); smokeM.makeScale(z, z, z).setPosition(p.x, p.y, p.z); smokeMesh.setMatrixAt(i, smokeM); }); smokeMesh.instanceMatrix.needsUpdate = true; }
  fest.update(dt, time, {weekday: sim.weekday, hour: sim.hour}); wild.update(dt, time, {feeder: actors.focus().feeder, visitor: actors.focus().visitor, hour: sim.hour, day: sim.day, rain: sim.weather.rain, night: nightNow, dist: view.dist, festival: !!sim.festival, eco: sim.eco}); moveCritters(dt); if (!sailing) { boat.position.y = -.02 + Math.sin(time * 1.3) * .022; boat.rotation.z = Math.sin(time * 1.1) * .03; }
  built.moving.top.inner.rotation.y = time * 2.2; built.moving.sails.inner.rotation.z = -time * .55;
  if (time - goalAt > 1) { goalAt = time; renderGoal(); }
  built.moving.minute.inner.rotation.z = -(sim.hour % 1) * Math.PI * 2; built.moving.hour.inner.rotation.z = -(sim.hour % 12) / 12 * Math.PI * 2; if (built.moving.stMinute) { built.moving.stMinute.inner.rotation.z = built.moving.minute.inner.rotation.z; built.moving.stHour.inner.rotation.z = built.moving.hour.inner.rotation.z; }   // (the tower clock tells the town's own time, the same hour the timetable and the paper use)
  clouds.rotation.y = time * .005;   // a slow-moving sky, not another constantly rotating object
  const k = Math.min(1, dt * 6); view.x += (view.tx - view.x) * k; view.z += (view.tz - view.z) * k; view.yaw += (view.tyaw - view.yaw) * k; view.dist += (view.tdist - view.dist) * k;
  if (toastAt > 0 && (toastAt -= dt) <= 0 && toastEl) toastEl.classList.remove('on');
  if ((jobsAt -= dt) <= 0) { jobsAt = .5; refreshJobs(); }
  fishTick(); sailTick(dt); trackSelection(dt); placeCamera(); weatherLight();
  districtLife.update({flowers: sim.eco.flowers, delivered: sim.freightStats.delivered, marketOpen: sim.market.open, dist: view.dist});
  if (gallery.id) gallery.update(dt,roomContext());
  if (gallery.id && time-roomMessageAt > 2) {roomMessageAt=time;refreshRoomLabel();}
  if (live) { live.step(dt); if (ship) ship.update(dt, time, view, reduceMotion); lights.userData.update(sim.vehicles, nightNow, cars); }
  news(); caption();
}
// A phone pass: if frames run slow (under ~24 fps for two seconds) the render resolution steps down, and creeps back up when there is room.
const maxPR = lite ? litePR : Math.min(devicePixelRatio || 1, phone ? 1.5 : 2); let slow = 0, fast = 0, spent = 0, frames = 0;
// Picture quality: a tier (see quality.mjs) switches the costly effects. The governor drops a tier after a slow spell and tries one up again after a long smooth one; resolution only goes down once at the lowest tier.
const gradeEl = document.getElementById('grade');
const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let tier = 'high';
function applyTier(t) {
  tier = t; const p = PROFILE[t]; U.waves.value = p.waves; U.foam.value = p.foam; U.sway.value = p.sway * (reduceMotion ? .3 : 1); tufts.userData.show(p.tufts); wild.setQuality(p);
  if (gradeEl) gradeEl.style.opacity = p.grade ? '1' : '0'; dome.visible = !!p.glow;
}
const forcedQ = isTier(q.get('quality')) ? q.get('quality') : lite ? 'low' : isTier(settings.quality) ? settings.quality : null;
const gov = createGovernor(startTier({forced: forcedQ, phone}), {locked: !!forcedQ || q.get('tune') === '0'});
applyTier(gov.tier);
function setQuality(choice) { if (isTier(choice)) { gov.locked = true; gov.tier = choice; applyTier(choice); } else { gov.locked = false; gov.cap = 'high'; } }
function tune(dt) {
  if (q.get('tune') === '0') return; spent += dt; frames++; if (spent < 2) return;
  const avg = spent / frames; spent = 0; frames = 0;
  const pr = renderer.getPixelRatio(), act = gov.step(avg, pr >= maxPR);
  if (act) { applyTier(gov.tier); if (act === 'down') return; }
  if (avg > .042 && gov.tier === 'low' && pr > .75) { renderer.setPixelRatio(Math.max(.75, pr - .25)); renderer.setSize(innerWidth, innerHeight, false); slow++; fast = 0; if (pr <= 1 && sun.castShadow) { sun.castShadow = false; } }
  else if (avg < .022 && pr < maxPR && ++fast >= 3) { renderer.setPixelRatio(Math.min(maxPR, pr + .25)); renderer.setSize(innerWidth, innerHeight, false); fast = 0; }
}
// ?debug=1: a small readout of what the picture costs (frames a second, draw calls, triangles, resolution, tier)
if (q.get('debug') === '1') {
  const el = document.createElement('div'); el.id = 'dbg'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); let acc = 0, n = 0, at = performance.now();
  window.__dbg = dt => { acc += dt; n++; if (performance.now() - at < 500) return; const i = renderer.info.render; el.textContent = (n / acc).toFixed(0) + ' fps · ' + (acc / n * 1000).toFixed(1) + ' ms · ' + i.calls + ' calls · ' + (i.triangles / 1000).toFixed(0) + 'k tris · ratio ' + renderer.getPixelRatio() + ' · ' + tier + (gov.locked ? ' (fixed)' : ' (auto)'); acc = 0; n = 0; at = performance.now(); };
}
function frame(t) {
  requestAnimationFrame(frame);
  if (lite && last && t - last < 30) return;   // (about 30 frames a second)
  const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
  if (frozen || document.hidden) return;
  const pace = win ? 1 : settings.speed, n = stepsFor(dt, pace); for (let i = 0; i < n; i++) sim.update(dt * pace / n);   // (a real place's time goes at its own pace)
  sync(dt); renderer.render(sceneForRender(), camera); tune(dt); if (window.__dbg) window.__dbg(dt);
}
const lights = win ? buildHeadlights() : null; if (lights) scene.add(lights);
const ship = win && win.place.clip ? createAirship(built.material, lite) : null; if (ship) { scene.add(ship.group); ship.update(0, 0, view, reduceMotion); critters.push({g: ship.group, wild: true, describe: () => ({title: 'The picture airship', lines: ['Showing ' + win.place.name + ', ' + win.place.city, live.state.seen ? live.state.cast + ' of its vehicles are driving round the town' : 'Waiting for the camera']})}); }
if (win) { document.documentElement.classList.add('is-live'); live = startWindow({win, sim, ship, q, lite, reduceMotion}); }
{ const b = document.getElementById('worldBtn'); if (b) b.addEventListener('click', () => openPicker(win && win.place.id)); }
resize(); fit(); placeCamera(); requestAnimationFrame(frame);
const hint = document.getElementById('hint'); if (hint) setTimeout(() => { hint.style.opacity = '0'; }, 6000);

// The sound button: off until asked (browsers need a tap first anyway); remembered for next time.
const sndBtn = document.getElementById('snd');
function showSound() { if (!sndBtn) return; sndBtn.textContent = sound.enabled ? '\u{1F50A}' : '\u{1F507}'; sndBtn.setAttribute('aria-pressed', String(sound.enabled)); sndBtn.title = sound.enabled ? 'Sound on' : 'Sound off'; }
if (sndBtn) { if (!sound.supported) sndBtn.style.display = 'none'; sndBtn.addEventListener('click', () => { sound.toggle(); try { localStorage.setItem('toytown-new-sound', sound.enabled ? '1' : '0'); } catch (e) {} showSound(); }); showSound(); }
try { if (localStorage.getItem('toytown-new-sound') === '1') { const resume = e => { if (e.target === sndBtn) { removeEventListener('pointerdown', resume); return; } removeEventListener('pointerdown', resume); if (!sound.enabled) { sound.toggle(true); showSound(); } }; addEventListener('pointerdown', resume); } } catch (e) {}
// ---- the hooks that keep a visitor coming back: the goal pill, the first-minute guide and the welcome-back page ----
const visitInfo = nextVisit(savedSaga && savedSaga.visit, Date.now()); let guideDone = visitInfo.first ? [] : (savedSaga && savedSaga.guide) || [];
sim.note('season', season); if (visitInfo.gift) sim.quest.coins += visitInfo.gift;
const goalEl = document.createElement('button'), guideEl = document.createElement('div'); goalEl.id = 'goal'; guideEl.id = 'guideTip'; document.body.append(goalEl, guideEl);
goalEl.addEventListener('click', () => openPaper('wishes'));
function guideStep(id) { if (!guideDone.includes(id)) { guideDone.push(id); renderGuide(); } }
function renderGuide() { const g = win ? null : guideNext(guideDone); guideEl.textContent = g ? '\u2728 ' + g.text : ''; guideEl.classList.toggle('on', !!g); }
let goalAt = -9; function renderGoal() { const w = sim.wishes(), n = w.filter(x => x.done).length, st = sim.chestState ? sim.chestState() : null, up = st && UPGRADES.find(u => !st.bought.includes(u.id));
  goalEl.textContent = '\u{1F31F} ' + n + '/' + w.length + (up ? ' \u00b7 \u{1F381} ' + Math.min(chestBal(st), up.cost) + '/' + up.cost : ''); goalEl.title = 'Wishes ' + n + ' of ' + w.length + (up ? '. Next gift for the town: ' + up.name : ''); }
renderGuide(); renderGoal(); setTimeout(() => guideStep('look'), 9000);
if (!win && visitInfo.away >= 6 * 3600e3 && !visitInfo.first) setTimeout(() => { if (!paperMode) openPaper('welcome'); }, 1500);
const seasonsEl = document.getElementById('seasons');
if (seasonsEl) for (const [name, icon] of [['spring', '\u{1F338}'], ['summer', '\u2600\uFE0F'], ['autumn', '\u{1F342}'], ['winter', '\u2744\uFE0F']]) {
  const a = document.createElement('a'), u = new URL(location.href); u.searchParams.set('season', name); a.href = u.search; a.textContent = icon; a.title = name + (name === season ? ' (now)' : ''); if (name === season) a.className = 'on'; seasonsEl.append(a);
}
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));

// Hooks for tests and screenshots.
window.ToyTownNew = {
  lite, live: () => live, win, ship: () => ship, openPicker,
  sim, scene, camera, renderer, view, season, sound,
  hour: () => sim.hour, setHour(h) { sim.setHour(h); sync(0); renderer.render(sceneForRender(), camera); },
  explore: enterRoom, exitInterior: leaveRoom, interior: () => gallery.stats(), interiorRooms: roomIds, districts: () => districtLife.stats(),
  info: () => ({market: sim.market.open, marketVisits: sim.market.visits, delivered: sim.freightStats.delivered, cargoNow: sim.cargo.length, riders: sim.riders.length, trainLaps: sim.train.laps, trainStops: sim.train.stopsMade, lampsLit: sim.lamps.filter(l => l.on).length, wet: +sim.weather.wet.toFixed(2), season, pixelRatio: renderer.getPixelRatio(), story: sim.story.current && sim.story.current.id, rain: +sim.weather.rain.toFixed(2), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, residentsOut: sim.residents.filter(r => r.state === 'walking').length, clock: sim.clock}),
  look(x, z, dist, yaw = 0) { Object.assign(view, {x, z, dist, yaw, tx: x, tz: z, tdist: dist, tyaw: yaw}); placeCamera(); renderer.render(sceneForRender(), camera); },
  play(seconds, quick = true) { for (let t = 0; t < seconds - 1e-9; t += .1) { sim.update(.1); sync(.1); } if (!quick) renderer.render(sceneForRender(), camera); },   // (the town for real: the simulation and the animation in .1 s frames, for tests)
  advance(seconds, quick) { for (let t = 0; t < seconds; t += .05) sim.update(.05); sync(0); if (!quick) renderer.render(sceneForRender(), camera); },   // (quick: no picture; a test that steps in a loop should not queue hundreds of frames for the software renderer)
  trainPos: () => trainCars[0].position, selected: () => sel, tapAt: (cx, cy) => tap(cx, cy), select, sendParcel: (a, b) => sim.sendParcel(a, b), jobsText: () => jobsText, trackText: () => (trackEl ? trackEl.textContent : ''), trackState: () => ({tracked, trackAt, el: !!trackEl}),
  project(x, z, y = .4) { const r = canvas.getBoundingClientRect(); camera.updateMatrixWorld(); v3.set(x, heightAt(x, z) + y, z).project(camera); return [(v3.x * .5 + .5) * r.width + r.left, (-v3.y * .5 + .5) * r.height + r.top]; },
  setWeather(kind, seconds = 600) { sim.weather.force(kind, seconds); },
  critterList: () => critters, coop: COOP, plots: PLOT_COUNT,
  trainCars, moving: built.moving,
  gait: id => actors.gaitOf(id), actors, car: id => cars.get(id), beast: id => beasts.get(id), folk: id => ({mix: actors.modeOf(id), wear: people.has(id) ? actors.wearOf(id) : null}),
  wild: {update: wild.update, hens: wild.hens, pets: wild.pets, dwarfs: wild.dwarfs, islet: wild.islet, meadow: wild.meadow, gardens: wild.gardens, borders: wild.borders, out: () => wild.dwarfsOut({day: sim.day, hour: sim.hour}), forceDwarfs: (n, u) => wild.forceDwarfs(n, u), pick: wild.pick},
  sail: {start: () => startSailing(), stop: () => stopSailing(), boat: () => sailing, tapSea(x, z) { if (sailing) sailing.target = {x, z}; }, sim: () => sim.sea}, fest, festival: () => sim.festival, chest: {state: () => sim.chestState(), buy: id => sim.buy(id), upg: () => upg}, fishGame, angle: k => sim.angle(k), openFishing() { Object.assign(fishGame, {phase: 'idle', bite: null, msg: '', last: null}); openPaper('fishing'); },
  fxState: () => ({flames: flames.visible, debris: debris.count, flood: +flood.toFixed(2), decor: seasonDecor.children.length, townFx: townFx ? townFx.children.length : 0}), photo: o => { photoRaw = null; photoStyle = (o && o.style) || 'postcard'; grabPhoto(); if (o && o.caption) photoCaption = o.caption; const c = composePhoto(), url = c.toDataURL('image/jpeg', .92), d = c.getContext('2d').getImageData(0, Math.round(c.height * .82), c.width, Math.round(c.height * .17)).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 120) dark++; return {w: c.width, h: c.height, rawW: photoRaw.width, rawH: photoRaw.height, url: url.slice(0, 40), len: url.length, dark}; }, paperText: () => (paperEl ? paperEl.textContent : ''), openPaper, closePaper, seasonDecor: () => seasonDecor.children.length, rodsOut: () => [...rods.values()].filter(r => r.visible).length, highlight: () => ({pin: pin.visible, ring: ring.visible, mode: settings.highlight}), settings, applySettings, setQuality, tier: () => tier, gov, tufts, U, freeze(on = true) { frozen = on; }
};
