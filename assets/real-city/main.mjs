// Real city: puts it together. A real place built from open map data, lit by the sun that stands over it now, in the weather it has now. The street camera's clip is only looked at, never shown:
// the vehicles in it are put where they were on the real road (camera.mjs), and the rest of the traffic and the people are simulated on the real streets.
import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {loadCity, createAir} from './world.mjs';
import {createSky} from './sky.mjs';
import {buildCity, buildRiver} from './city.mjs';
import {buildTrees} from './trees.mjs';
import {buildStreet, triple} from './street.mjs';
import {buildVehicles} from './vehicles.mjs';
import {buildCrowd} from './crowd.mjs';
import {createTraffic} from './traffic.mjs';
import {createWalkers} from './walkers.mjs';
import {sunAt, lightOf} from './solar.mjs';
import {CITIES} from './cities.mjs';
import {startLive} from './live.mjs';
import {createLift} from './lift.mjs';
import {buildLift} from './leaves.mjs';
import {createSound} from './sound.mjs';
import {createStroll} from './stroll.mjs';
import {createBuses, askBuses} from './buses.mjs';
import {askTide, drawn as heightOf} from './tide.mjs';
import {createFireworks} from './fireworks.mjs';
import {createScreen} from './screens.mjs';
import {createJets} from './jets.mjs';
import {clockIn} from '../town2/sun.mjs';
import {clockText} from '../town2/places.mjs';

const q = new URLSearchParams(location.search), $ = id => document.getElementById(id), place = CITIES[q.get('place')] || CITIES.westminster, coarse = matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lite = q.get('quality') ? q.get('quality') === 'low' : coarse || (navigator.deviceMemory || 8) < 4;
// a film-like curve with some contrast to it: AgX, then a little more slope and colour
const FILM = 'vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color ); c = pow( max( c, vec3( 0. ) ), vec3( 1.32 ) ) * 1.16; float l = dot( c, vec3( .2126, .7152, .0722 ) ); return clamp( mix( vec3( l ), c, 1.10 ), 0., 1. ); }';
// the page speaks of Westminster; another place puts its own words in
function words() {
  document.title = place.title; for (const [id, t] of [['where', place.name + ', London'], ['opening', place.name], ['spot', place.name], ['stands', place.stands], ['lie', place.lie], ['lifts', place.lifts]]) if (t) $(id).textContent = t; if (place.view) $('c').setAttribute('aria-label', place.view); $('now').setAttribute('aria-label', place.name + ' now');
  for (const e of document.querySelectorAll('.tidal')) e.hidden = !place.tide; const menu = $('places'); for (const c of Object.values(CITIES)) if (c !== place) { const a = document.createElement('a'); a.className = 'b'; a.href = '?place=' + c.id; a.textContent = c.name; menu.lastElementChild.append(a); }
  addEventListener('pointerdown', e => { if (!menu.contains(e.target)) menu.open = false; }); menu.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
}
async function start() {
  words();
  let done = 0; const step = () => { $('bar').style.width = Math.min(96, ++done * 11) + '%'; }, live = startLive(place, {lite, q});
  const canvas = $('c'), renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'}); THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', FILM); renderer.toneMapping = THREE.CustomToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const maxDpr = lite ? 1.5 : 2; let dpr = Math.min(devicePixelRatio || 1, maxDpr);
  const [city] = await Promise.all([loadCity(place.data, step), live.ready]); step(); const {meta, ground} = city;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .6, 9500), sky = createSky(renderer, lite), wall = meta.screen ? createScreen(meta.screen, {lite, still}) : null, air = createAir(city, sky.texture, lite, wall), aniso = Math.min(lite ? 4 : 8, renderer.capabilities.getMaxAnisotropy()); scene.add(sky.dome);
  const built = buildCity(city, air, {lite, aniso, tide: place.tide, floats: place.floats}); scene.add(built.group); step(); const river = buildRiver(city, air, renderer, scene, lite, place.tide); scene.add(river.mesh); const trees = buildTrees(meta, air, renderer, {lite, month: live.month(), ground}); scene.add(trees.group);
  const traffic = createTraffic(meta, {seed: 11}), people = createWalkers(meta, traffic), lift = place.lift ? createLift(place.lift, traffic, people) : null, onLeaf = l => l[2] === 2 && lift && lift.onLeaf(l[0], l[1]), street = buildStreet(meta, air, traffic, {lite, ground, eye: place.eye, away: (x, z) => !!lift && lift.onLeaf(x, z)}), leaves = lift ? buildLift(lift, built, air, street.mat, {ground, scale: meta.scale, lampColour: meta.lampColour, lampYaw: meta.lampYaw ?? Math.PI / 2, triple, lamps: meta.lamps.filter(onLeaf), lite}) : null, vehicles = buildVehicles(air, ground, {max: lite ? 40 : 90, lite}), crowd = buildCrowd(air, ground, {max: lite ? 70 : 220}); scene.add(street.group, vehicles.group, crowd.group); if (leaves) scene.add(leaves.group); step();
  const jets = meta.jets ? createJets(meta.jets, air, {lite, height: () => innerHeight * dpr}) : null; if (jets) scene.add(jets.mesh); if (wall) scene.add(wall.build(air));
  const sun = new THREE.DirectionalLight('#fff', 0), SH = lite ? 1536 : 3072; sun.castShadow = true; sun.shadow.mapSize.set(SH, SH); sun.shadow.bias = -.0004; sun.shadow.normalBias = .25; scene.add(sun, sun.target); const wet = rainOf(air, lite); scene.add(wet.mesh);

  // ---- looking round
  const ctl = new MapControls(cam, canvas); Object.assign(ctl, {enableDamping: !still, dampingFactor: .07, minDistance: 6, maxDistance: 900, maxPolarAngle: 2.05, zoomToCursor: !coarse, rotateSpeed: .55, panSpeed: .9, zoomSpeed: .9}); ctl.listenToKeyEvents(canvas); ctl.keyPanSpeed = 26; let flight = null, exact = null;
  const fit = v => { const p = innerHeight > innerWidth && v.tall ? v.tall : v; return {p: new THREE.Vector3(...p.p), t: new THREE.Vector3(...p.t), fov: p.fov || (innerHeight > innerWidth ? 55 : 42)}; };
  function view(name, now = false) { stroll.stop(); const v = place.views.find(x => x.id === name) || place.views[0], f = fit(v); exact = v.exact || null; for (const b of $('views').children) { b.classList.toggle('on', b.dataset.v === v.id); b.setAttribute('aria-pressed', String(b.dataset.v === v.id)); } if (now || still) { cam.position.copy(f.p); ctl.target.copy(f.t); cam.fov = f.fov; cam.updateProjectionMatrix(); ctl.update(); flight = null; } else flight = {t: 0, a: cam.position.clone(), b: f.p, c: ctl.target.clone(), d: f.t, f0: cam.fov, f1: f.fov, lift: Math.min(90, cam.position.distanceTo(f.p) * .16)}; if (v.exact) live.replay(); resize(); }
  for (const v of place.views) { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v.id; b.textContent = v.name; b.addEventListener('click', () => view(v.id)); $('views').append(b); }
  const letGo = () => { if (stroll.on || !flight && !exact) return; flight = null; exact = null; for (const b of $('views').children) b.classList.remove('on'); cam.roll = 0; resize(); }; canvas.addEventListener('pointerdown', letGo); canvas.addEventListener('wheel', letGo, {passive: true}); canvas.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) letGo(); });
  function fly(f) { exact = null; for (const b of $('views').children) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } if (still) { cam.position.copy(f.p); ctl.target.copy(f.t); cam.fov = f.fov; cam.updateProjectionMatrix(); ctl.update(); flight = null; } else flight = {t: 0, a: cam.position.clone(), b: f.p, c: ctl.target.clone(), d: f.t, f0: cam.fov, f1: f.fov, lift: Math.min(90, cam.position.distanceTo(f.p) * .16)}; resize(); }
  function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', resize);
  const bounds = meta.area, floor = (x, z) => ground.flat ? 0 : Math.max(ground.water, ground.h(x, z)); function keepIn() { const t = ctl.target; t.x = Math.max(bounds[0] - 150, Math.min(bounds[2] + 150, t.x)); t.z = Math.max(bounds[1] - 150, Math.min(bounds[3] + 150, t.z)); t.y = Math.max(Math.min(0, ground.h(t.x, t.z)), Math.min(110, t.y)); const low = floor(cam.position.x, cam.position.z) + 1.6; if (cam.position.y < low) cam.position.y = low; }

  // ---- light
  let lit = null, litAt = -1e9, lightKey = ''; const col = new THREE.Color(), focus = new THREE.Vector3(1e9, 0, 0); let extent = 0;
  function relight(quick) {   // (quick: while the hand is still on the slider; what the river mirrors is left for when it lets go)
    const now = live.now(), s = sunAt(place.lat, place.lon, now), l = lightOf(s, live.weather()), key = [Math.round(s.alt * 160), Math.round(s.az * 60), l.cloud.toFixed(2), l.rain, l.view, l.lying].join(); if (key === lightKey) return; lightKey = key; lit = {...l, s};
    const u = air.u; u.uNight.value = l.night; u.uFar.value = l.view; u.uWet.value = l.wet; u.uSnow.value = l.lying ? 1 : 0; const env = sky.update(s.dir, l); scene.environment = env; const low = THREE.MathUtils.smoothstep(s.alt, 0, .5);
    col.setRGB(1, .52 + .42 * low, .24 + .62 * low); if (s.alt < .02) col.setRGB(1, .4, .16); sun.color.copy(col); sun.intensity = l.sun * (1.9 + 2.3 * low) * place.light.sun; sun.visible = sun.intensity > .02; sun.userData.dir = new THREE.Vector3(...s.dir); if (s.dir[1] < .05) { sun.userData.dir.y = .05; sun.userData.dir.normalize(); }
    scene.environmentIntensity = 1; const over = THREE.MathUtils.smoothstep(l.cloud, .62, .97); renderer.toneMappingExposure = THREE.MathUtils.lerp(THREE.MathUtils.lerp(place.light.clear, place.light.low, 1 - THREE.MathUtils.smoothstep(s.alt, .02, .5)), place.light.grey[0] / Math.max(place.light.grey[1], Math.max(0, Math.sin(Math.max(0, s.alt + .06)))), over) * (1 - l.night) + place.light.night * l.night;
    river.uniforms.uSunDir.value.copy(sun.userData.dir); river.uniforms.uSunCol.value.copy(col).multiplyScalar(sun.intensity * 6); focus.x = 1e9; if (sun.visible) shadows(true); trees.update(river.mesh.position); if (quick) { lightKey = 'again'; return; } const lit0 = show.group.visible; show.group.visible = false; river.look([vehicles.group, crowd.group, wet.mesh, ...jets ? [jets.mesh] : []]); show.group.visible = lit0; trees.update(cam.position);
  }
  function shadows(force) {   // the map of shadows follows the eye; it is redrawn when the view has moved on, or every other frame while there are shadows near
    if (!sun.visible) return false; const dir = sun.userData.dir, t = ctl.target, d = cam.position.distanceTo(t), look = t.clone().lerp(cam.position, .45); look.y = 0; const e = Math.min(520, Math.max(70, d * .95)); if (!force && Math.abs(e - extent) < extent * .12 && look.distanceTo(focus) < extent * .08) { return false; }
    focus.copy(look); extent = e; const px = 2 * e / SH, c = sun.shadow.camera; Object.assign(c, {left: -e, right: e, top: e, bottom: -e, near: 10, far: 2600}); c.updateProjectionMatrix(); sun.target.position.set(Math.round(look.x / px) * px, 0, Math.round(look.z / px) * px); sun.position.copy(sun.target.position).addScaledVector(dir, 1300); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); sun.shadow.normalBias = px * 1.6; renderer.shadowMap.needsUpdate = true; return true;
  }

  // ---- the river stands where the gauge says it does; it is moved by a hand's breadth at a time
  const mean = ground.water, there = () => !document.hidden, tide = q.get('tide') === 'off' || !place.tide ? null : askTide(place.tide, {now: live.real, on: there, tell: () => { flow(); live.tell(); }}); let looked = mean;
  function level(y) { ground.water = y; river.level(y); built.rim.position.y = river.mesh.position.y - .2; built.rim.updateMatrixWorld(); if (built.moored) { built.moored.position.y = y - mean; built.moored.updateMatrixWorld(); } if (Math.abs(y - looked) > .4) { looked = y; lightKey = ''; } }
  function flow() { const t = tide && tide.at(live.now()); if (!t && live.moment.moved && Math.abs(ground.water - mean) > .03) level(mean); if (t) { const y = heightOf(place.tide, t.level); if (Math.abs(y - ground.water) > .03) level(y); } }
  // ---- the buses that are really on their way
  const buses = createBuses(traffic, place.stops), times = q.get('buses') === 'off' ? null : askBuses(buses, place.stops, {now: live.real, on: there, tell: s => { if (live.moment.away) return; if (s.ok && !traffic.realBuses) for (const v of traffic.list) if (v.kind === 'bus' && !v.live && !v.seen) v.gone = true; traffic.realBuses = s.ok; live.tell(); }});
  const at = t => clockText(clockIn(place.tz, new Date(t)).hour), nextBus = () => { const now = +live.now(), n = buses.next(now), m = n && Math.round((n.t - now) / 6e4); return n ? 'Next bus: ' + n.line + ' to ' + n.to + ', ' + n.name + (m < 1 ? ', now' : ' in ' + m + ' min') : 'No bus is due here just now.'; };
  live.more = () => { const m = live.moment, t = tide && tide.at(live.now()), s = times; if (m.away) return {bus: '', tide: !t || !m.moved ? '' : 'River about ' + (Math.abs(t.level) < .05 ? 'at' : Math.abs(t.level).toFixed(1) + ' m ' + (t.level < 0 ? 'below' : 'above')) + ' sea level then' + (t.rising === null ? '' : t.rising ? ', rising' : ', falling')}; return {bus: !s ? '' : s.ok ? nextBus() : s.down ? 'No bus times from TfL just now, so the buses are simulated.' : '', tide: !t ? '' : 'River ' + Math.abs(t.read).toFixed(1) + ' m ' + (t.read < 0 ? 'below' : 'above') + ' sea level at ' + at(t.at) + (t.rising === null ? '' : t.rising ? ', rising' : ', falling') + (t.turn ? ', ' + (t.turn.high ? 'high' : 'low') + ' about ' + at(t.turn.at) : '')}; };

  // what the wall of light can say about here and now
  let saidAt = -1e9, said1 = null; function told() { const s = live.moment.since, t = performance.now(); if (!said1 || t - saidAt > 900) { saidAt = t; const x = live.text(), now = +live.now(), D = new Intl.DateTimeFormat('en-GB', {timeZone: place.tz, weekday: 'long', day: 'numeric', month: 'long'}).format(now); said1 = {time: x.time, day: D, weather: live.state.weather || live.moment.weather ? x.weather.replace(/^Weather as it is now: /, '') : place.name, bus: live.moment.away || !times || !times.ok ? [] : buses.board(now).map(n => { const m = Math.round((n.t - now) / 6e4); return [n.line, n.to, m < 1 ? 'due' : m + ' min']; })}; } said1.left = s === null ? null : -s; said1.year = live.moment.year; return said1; }
  // ---- how busy it is: by the hour and the weather, and scaled by what the camera sees
  function crowdNow() { if (live.moment.year) { traffic.target = lite ? 5 : 10; people.setCount(Math.round((lite ? 130 : 480) * (place.crowd || 1))); return; } const h = live.hour(), w = live.weather(), wd = h < 5 ? .10 : h < 7 ? .10 + (h - 5) * .2 : h < 20 ? .8 + .2 * Math.sin((h - 7) / 13 * Math.PI) : Math.max(.12, .85 - (h - 20) * .17), rain = w && w.rain > .3 ? .6 : 1; traffic.target = Math.round((lite ? 40 : 105) * Math.min(1, wd * live.busy())); people.setCount(Math.round((lite ? 130 : 480) * (place.crowd || 1) * wd * rain)); }
  live.bind({traffic, meta}); crowdNow(); traffic.fill(traffic.target); for (let i = 0; i < 90; i++) { traffic.step(1 / 15); people.step(1 / 15); }

  // ---- another moment: the hour, the weather, the turn of the year
  const show = createFireworks(place.eve.from, {lite, water: () => ground.water, height: () => innerHeight * dpr}); scene.add(show.group);
  function moved(quick) {   // everything that goes by the time or the weather, put right at once
    const m = live.moment; due = -1; if (m.away) { traffic.realBuses = false; for (const v of traffic.list) if (v.live || v.seen) v.gone = true; } else { traffic.realBuses = !!(times && times.ok); if (traffic.realBuses) for (const v of traffic.list) if (v.kind === 'bus' && !v.live) v.gone = true; }
    if (!quick) flow(); lightKey = ''; relight(quick); if (!quick) { crowdNow(); traffic.fill(traffic.target); if (!m.away) live.replay(); } live.tell();
  }
  function moments() {
    const m = live.moment, box = $('when'), range = $('hour'), read = $('hourT'), open = $('time2'), skies = [...document.querySelectorAll('#skies button')]; let last = 0, wait = 0;
    const said = v => String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'), put = () => { const v = Math.floor(live.hour() * 60 + 1e-6) % 1440; if (document.activeElement !== range || !range.matches(':active')) range.value = v; read.textContent = said(+range.value); range.setAttribute('aria-valuetext', said(+range.value)); for (const b of skies) b.setAttribute('aria-pressed', String(b.dataset.s === m.sky)); $('eve').setAttribute('aria-pressed', String(!!m.year)); $('away').hidden = !m.away; $('awayT').textContent = m.year ? 'New Year ' + m.year : 'Not the present moment'; $('back2').disabled = !m.away; };
    const toggle = on => { box.hidden = !on; document.body.classList.toggle('timing', on); open.setAttribute('aria-expanded', String(on)); if (on) { put(); range.focus({preventScroll: true}); } else open.focus({preventScroll: true}); }, drag = () => { m.minute(+range.value); const t = performance.now(); clearTimeout(wait); if (t - last > 140) { last = t; moved(true); } else wait = setTimeout(() => { last = performance.now(); moved(true); }, 140); put(); };
    range.addEventListener('input', drag); range.addEventListener('change', () => { clearTimeout(wait); m.minute(+range.value); moved(); put(); }); for (const b of skies) b.addEventListener('click', () => { m.weathers(b.dataset.s); moved(); put(); });
    $('eve').addEventListener('click', () => { m.eve(); moved(); if (!stroll.on) fly(fit(place.eve.view)); put(); if (innerWidth < 641) toggle(false); }); const back = () => { m.clear(); moved(); put(); }; $('back2').addEventListener('click', back); $('back').addEventListener('click', () => { back(); canvas.focus({preventScroll: true}); }); open.addEventListener('click', () => toggle(box.hidden)); $('done').addEventListener('click', () => toggle(false)); box.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); }); setInterval(put, 1000); put(); return {put, toggle};
  }

  // ---- running
  let last = performance.now(), frame = 0, slow = 0, frozen = false, calls = 0, tris = 0; const eyeM = new THREE.Matrix4();
  function tick(dt) {
    air.u.uTime.value += dt; traffic.step(dt); if (times && !live.moment.away) buses.step(+live.real()); people.step(dt); street.step(dt, live.hour()); if (lift) openings(dt); vehicles.update(traffic.list); crowd.update(people.list, lit ? lit.rain : 0, cam); wet.step(dt, cam, lit); scene.environmentIntensity = 1 + 1.6 * show.step(live.moment.since, cam); if (jets) jets.step(1.1 / renderer.toneMappingExposure, cam); if (wall) wall.step(dt, cam.position.distanceTo(wall.u.uScrC.value), told(), 1.7 / renderer.toneMappingExposure, lit ? lit.night : 0);
    if (stroll.on) stroll.step(dt); else if (flight) { flight.t = Math.min(1, flight.t + dt / 2.6); const k = flight.t, e = k * k * k * (k * (k * 6 - 15) + 10); cam.position.lerpVectors(flight.a, flight.b, e); cam.position.y += Math.sin(e * Math.PI) * flight.lift; ctl.target.lerpVectors(flight.c, flight.d, e); cam.fov = flight.f0 + (flight.f1 - flight.f0) * e; cam.updateProjectionMatrix(); cam.lookAt(ctl.target); if (k >= 1) flight = null; } else if (!exact) { ctl.update(); keepIn(); }
    if (exact && !flight && !stroll.on) { cam.position.fromArray(exact.p); cam.lookAt(...exact.t); cam.rotateZ(exact.roll); cam.fov = exact.fov * (innerWidth / innerHeight < 1 ? 1.35 : 1); cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(); trees.update(cam.position); sound.step(dt, cam.position, right.setFromMatrixColumn(cam.matrixWorld, 0), {walked: stroll.walked, wet: lit ? lit.wet : 0, rain: lit && !lit.snow ? lit.rain : 0, gear: lift && (lift.state === 'open' || lift.state === 'close') ? 1 : 0, at: heart});
  }
  // ---- the bridge: asked for with the button, and by itself at a quarter past and a quarter to
  const right = new THREE.Vector3(), heart = lift ? [lift.frame.at(lift.frame.len / 2, 0)[0], 0, lift.frame.at(lift.frame.len / 2, 0)[1]] : null; let was = 'rest', due = -1;
  function openings(dt) { lift.step(dt); leaves.step(); const s = lift.state, h = Math.floor(live.seconds() / 900); if (due < 0) due = h; if (h !== due) { due = h; if (h % 2) lift.ask(); } if (s !== was) { was = s; if (s === 'stop') sound.alarm(...heart); if (s === 'open' || s === 'pass') sound.horn(leaves.ship.position.x, 6, leaves.ship.position.z); } }
  function buttons() {
    const put = (b, t, on) => { if (b.textContent !== t) b.textContent = t; if (on !== undefined) b.setAttribute('aria-pressed', String(on)); }, walk = $('walk'), ride = $('ride'), snd = $('sound'), open = $('open'), say = $('say2');
    const show = () => { document.body.classList.toggle('afoot', stroll.on); put(walk, stroll.on ? innerWidth < 641 ? 'Stop' : 'Stop walking' : 'Walk here'); walk.classList.toggle('on', stroll.on); ride.hidden = !stroll.on; put(ride, stroll.riding ? 'Get off' : 'Ride a bus'); put(snd, sound.on ? 'Mute' : 'Play sound'); if (lift) { open.disabled = !lift.ready; put(open, lift.ready ? 'Open the bridge' : lift.state === 'rest' ? 'Ship is turning' : 'Bridge in use'); } const t = [lift ? lift.text() : '', stroll.text()].filter(Boolean).join(' '); if (say.textContent !== t) say.textContent = t; say.hidden = !t; };
    open.hidden = !lift; walk.addEventListener('click', () => { stroll.on ? stroll.stop() : stroll.start(); show(); canvas.focus({preventScroll: true}); }); ride.addEventListener('click', () => { stroll.ride(); show(); canvas.focus({preventScroll: true}); }); snd.addEventListener('click', () => { sound.set(!sound.on); show(); }); open.addEventListener('click', () => { if (!lift.ask()) return; if (!stroll.on) view('river'); show(); }); document.addEventListener('visibilitychange', () => sound.hush(document.hidden)); stroll.changed = show; show(); setInterval(show, 300);
  }
  function draw() { renderer.info.reset(); if (!shadows(false) && sun.visible && frame % (lite ? 4 : 2) === 0 && (extent < 260 || (lift && lift.angle > 0))) renderer.shadowMap.needsUpdate = true; frame++; renderer.render(scene, cam); calls = renderer.info.render.calls; tris = renderer.info.render.triangles; }
  function loop(t) { if (frozen) return; requestAnimationFrame(loop); if (document.hidden) { last = t; return; } const dt = Math.min(.1, (t - last) / 1000); last = t; if (t - litAt > 5000) { litAt = t; flow(); relight(); crowdNow(); } tick(dt); draw();
    if (dt > .030) slow++; else slow = Math.max(0, slow - .5); if (slow > 50 && dpr > .75) { dpr = Math.max(.75, dpr * .82); slow = 0; resize(); } }   // (a device that cannot keep up gets fewer pixels, not fewer things)
  const sound = createSound({traffic, meta, dial: meta.dial || null, water: () => ground.water, live}), stroll = createStroll({canvas, cam, ctl, meta, ground, built, leaves, traffic, lift, still, coarse, $, resize, next: () => times && times.ok ? nextBus() : '', onStart() { if (!$('when').hidden) $('done').click(); flight = exact = null; cam.roll = 0; for (const b of $('views').children) b.classList.remove('on'); }}); buttons(); moments(); show.onBurst = (x, y, z, k) => sound.boom(x, y, z, k === 3);
  resize(); view(q.get('view'), true); relight(); step(); tick(1 / 60); await renderer.compileAsync(scene, cam).catch(() => {}); draw(); await drawn(renderer.getContext()); $('bar').style.width = '100%'; $('load').classList.add('gone'); setTimeout(() => $('load').remove(), 900); live.show(); panel(live); requestAnimationFrame(t => { last = t; loop(t); });
  window.RealCity = {wall, jets, moved, show, buses, times, tide, level, flow, vehicles, built, lift, leaves, stroll, sound, renderer, sky, river, scene, cam, ctl, traffic, people, live, air, meta, lite, view, relight, place, ground, THREE, freeze() { frozen = true; }, play(secs, d = 1 / 30) { for (let i = 0; i < secs / d; i++) tick(d); draw(); }, run(till, most = 400, d = .1) { let t = 0; while (t < most && !till()) { tick(d); t += d; } draw(); return t; }, draw, light: () => lit, info: () => ({calls, tris, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, dpr}), look(p, t, fov = 42) { stroll.stop(); flight = exact = null; cam.position.set(...p); ctl.target.set(...t); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...t); cam.updateMatrixWorld(); trees.update(cam.position); shadows(true); draw(); }};
}
// waits until the graphics card has really finished the first picture, so that the loading screen does not open on a page that stands still
async function drawn(gl) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t = performance.now(); gl.flush(); while (f && performance.now() - t < 30000) { const s = gl.clientWaitSync(f, 0, 0); if (s !== gl.TIMEOUT_EXPIRED) break; await new Promise(r => setTimeout(r, 30)); } gl.deleteSync(f); }
// The words on the page: what time it is there, the weather, and what the camera saw
function panel(live) {
  const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; e.hidden = !t; }; live.watch(() => { const t = live.text(); put('time', t.time); put('wx', t.weather); put('sun', t.sun); put('cam', t.camera); const m = live.more ? live.more() : {}; put('bus', m.bus || ''); put('tide', m.tide || ''); });
  const d = $('about'); $('info').addEventListener('click', () => d.showModal()); $('shut').addEventListener('click', () => d.close()); d.addEventListener('click', e => { if (e.target === d) d.close(); });
}
// Rain and snow: streaks in a box that travels with the eye
function rainOf(air, lite) {
  const n = lite ? 1400 : 3200, P = new Float32Array(n * 6), E = new Float32Array(n * 2), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); P.set([x, y, z, x, y, z], i * 6); E.set([0, 1], i * 2); } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('end', new THREE.BufferAttribute(E, 1));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {uT: {value: 0}, uEye: {value: new THREE.Vector3()}, uA: {value: 0}, uSnow: {value: 0}, uCol: {value: new THREE.Color('#aab4bd')}}, vertexShader: 'attribute float end;uniform float uT,uSnow;uniform vec3 uEye;varying float vA;void main(){vec3 b=vec3(46.,26.,46.),v=mix(vec3(1.4,-19.,.6),vec3(1.2,-1.5,.5),uSnow),p=position*b+v*uT*(.85+.3*position.x);p=mod(p-uEye,b)-b*.5;p+=v*end*mix(.028,.03,uSnow);vA=1.-smoothstep(12.,23.,length(p.xz));gl_Position=projectionMatrix*viewMatrix*vec4(uEye+p,1.);}', fragmentShader: 'varying float vA;uniform float uA;uniform vec3 uCol;void main(){gl_FragColor=vec4(uCol,uA*vA);}'}), mesh = new THREE.LineSegments(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5;
  return {mesh, step(dt, cam, l) { mesh.visible = !!l && (l.rain > .1 || l.snow) && cam.position.y < 120; if (!mesh.visible) return; m.uniforms.uT.value += dt; m.uniforms.uEye.value.copy(cam.position); m.uniforms.uSnow.value = l.snow ? 1 : 0; m.uniforms.uA.value = (l.snow ? .7 : .10 + .16 * l.rain) * (.35 + .65 * l.day); }};
}
start().catch(e => { console.error(e); $('load').innerHTML = ''; const p = document.createElement('p'); p.textContent = 'The city could not be opened here (' + e.message + ').' + (/WebGL/i.test(e.message) ? ' It needs WebGL 2.' : ''); const a = document.createElement('a'); a.href = 'toy-town-new.html'; a.textContent = 'Go to the toy town'; $('load').append(p, a); });
