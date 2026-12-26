// New Toy Town: the World Window. With ?live=<place> the town takes a real place's clock, sun and weather, and (in London) looks at what a public street camera has just filmed: every moving
// vehicle it can make out becomes a toy one on the lanes. The clip itself is never shown. Everything happens in this browser: the clip is fetched from the camera's own server, looked at (eye.mjs) and
// forgotten; nothing is sent anywhere. Without ?live nothing in this file runs and no other server is asked for anything.
import {PLACES, placeById, weatherUrl, readWeather, lookFor, clockText, agoText, toyFor} from './places.mjs';
import {clockIn, sunTimes, lightHour} from './sun.mjs';
import {watch, summary} from './eye.mjs';

const MAX_GUESTS = 12, POLL = 75e3, STALE = 45 * 6e4, EYE = {w: 264, h: 216, fps: 12};
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('took too long')), ms))]);

async function getWeather(place) {
  const r = await within(fetch(weatherUrl(place), {credentials: 'omit', referrerPolicy: 'no-referrer'}), 6000); if (!r.ok) throw new Error('weather ' + r.status);
  const w = readWeather(await r.json()); if (!w) throw new Error('weather not understood'); return w;
}

// Before the town is built: the place, its clock and its weather (the look of the town depends on it). null when the page is not live. Weather that cannot be had is left unknown, never made up.
export async function openWindow(q, now = () => new Date()) {
  const place = placeById(q.get('live')); if (!place) return null; if (place.real) { location.replace(place.real); return new Promise(() => {}); }   // (a place that has been built for real opens there)
  let weather = null; try { weather = await getWeather(place); } catch (e) { console.info('Toy Town: no weather for ' + place.name + ' (' + e.message + ')'); }
  const start = clockIn(place.tz, now()); let sun = null, sunDay = null, cached = null, at = -1;
  const clock = () => { const t = now().getTime(); if (!cached || Math.abs(t - at) > 250) { at = t; cached = clockIn(place.tz, new Date(t)); if (cached.dayNo !== sunDay) { sunDay = cached.dayNo; sun = sunTimes(place.lat, place.lon, place.tz, new Date(t)); } } return cached; };
  return {place, weather, now, weekday: start.weekday, look: lookFor(place, start.month, weather), sun: () => { clock(); return sun; },
    clock: {hour: () => clock().hour, light: () => { const c = clock(); return lightHour(c.hour, sun); }, day: () => Math.max(0, clock().dayNo - start.dayNo)}};
}

// Looks at a clip: steps through it on a small canvas (a video element that is never put on the page), then hands the frames to the eye in a worker (or here, if there are no workers).
let worker = null, jobs = new Map(), jobN = 0;
function look(frames, w, h, ignore) {
  if (worker === null) { try { worker = new Worker(import.meta.resolve ? import.meta.resolve('./eye.mjs') : new URL('./eye.mjs', import.meta.url), {type: 'module'}); worker.onmessage = e => { const j = jobs.get(e.data.id); jobs.delete(e.data.id); if (j) e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.seen); }; worker.onerror = () => { worker = false; for (const j of jobs.values()) j.no(new Error('the worker failed')); jobs.clear(); }; } catch (e) { worker = false; } }
  if (!worker) return Promise.resolve(watch(frames, w, h, {ignore}));
  const id = ++jobN; return within(new Promise((ok, no) => { jobs.set(id, {ok, no}); worker.postMessage({id, frames, w, h, ignore}); }), 30000);
}
async function readClip(url, ignore, lite) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  const once = (ev, ms) => within(new Promise((ok, no) => { v.addEventListener(ev, ok, {once: true}); v.addEventListener('error', () => no(new Error('the clip cannot be played here')), {once: true}); }), ms);
  try {
    await once('loadeddata', 30000); const {w, h} = EYE, fps = lite ? 8 : EYE.fps, len = Math.min(v.duration || 0, 14), c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', {willReadFrequently: true}), frames = [];
    let step = 1 / fps; const began = performance.now();   // (a slow device takes fewer looks rather than minutes: after a few seeks the step is set so the whole clip takes about ten seconds, but never so coarse that a car could be lost between two looks. One look takes 20 ms on an idle machine and seconds on a weak one that is drawing the town at the same time: the limit is there for a look that never comes back, not for a slow one)
    for (let t = 0; t < len - .05; t += step) { if (frames.length === 6) step = Math.max(step, Math.min(.2, (performance.now() - began) / 6 / 1000 * len / 10)); const seeked = once('seeked', 15000); v.currentTime = t + .001; await seeked; g.drawImage(v, 0, 0, w, h); frames.push({t, data: g.getImageData(0, 0, w, h).data}); }
    return await look(frames, w, h, ignore);
  } finally { v.removeAttribute('src'); v.load(); }
}

// The running side: weather every quarter of an hour, a new clip whenever the camera has one, the toys in step with it, and the card in the corner.
export function startWindow({win, sim, lite}) {
  const {place, now} = win, cam = !!place.clip, el = card(place, cam);
  const state = {place, weather: win.weather, seen: null, filmed: null, problem: cam ? 'Tuning in\u2026' : '', clips: 0, cast: 0};
  let queue = [], busy = false, stamp = '', textAt = -1, stopped = false;

  const holdWeather = first => { const w = state.weather; sim.weather.hold(w || {kind: 'clear', rain: 0, cloud: .2}, first); };
  holdWeather(true); sim.setEvents(false); sim.setFleet(!cam);
  async function weatherAgain() { try { state.weather = await getWeather(place); holdWeather(false); } catch (e) { /* the last known weather stays */ } render(); }

  // everybody the last clip put on the lanes leaves; the new clip's traffic arrives in the order it was filmed
  function cast() {
    for (const v of sim.guests()) v.leaving = true;
    const seen = state.seen, list = seen ? seen.movers.filter(m => m.kind !== 'walker') : []; if (list.length > MAX_GUESTS) list.sort((a, b) => b.area * b.net - a.area * a.net).length = MAX_GUESTS;
    queue = list.map((m, i) => ({at: m.from, toy: toyFor(m, i), m})).sort((a, b) => a.at - b.at); state.cast = queue.length; state.waited = 0; sim.setOwls(seen ? Math.min(14, seen.walkers * 2) : 0);
  }
  const NAMES = {bus: 'A London bus', lorry: 'A van or lorry', car: 'A car'};
  function step(dt) {
    if (!queue.length) return; state.waited += dt;
    while (queue.length && (queue[0].at <= state.waited || state.waited > 14)) { const {toy, m} = queue.shift(), v = sim.addGuest({...toy, name: NAMES[toy.kind], speed: toy.kind === 'car' ? 1.05 : .85}); if (v) v.seen = {t: m.from, colour: toy.guessed ? null : m.colour}; if (state.waited <= 14) break; }
  }

  async function clipAgain() {
    if (!cam || busy || stopped || document.hidden) return; busy = true;
    try {
      const r = await within(fetch(place.clip, {cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer'}), 25000); if (!r.ok) throw new Error('the camera answered ' + r.status);
      const lm = r.headers.get('last-modified') || ''; if (lm && lm === stamp) return;
      const blob = await r.blob(); if (blob.size < 2000) throw new Error('the camera sent an empty clip');
      const next = URL.createObjectURL(blob); let seen = null; if (!state.clips) { state.problem = 'Looking at the clip\u2026'; render(); }
      try { seen = await readClip(next, place.ignore, lite); } catch (e) { e.clip = true; throw e; } finally { URL.revokeObjectURL(next); }
      stamp = lm; state.filmed = lm ? new Date(lm) : null; state.clips++; state.seen = seen; state.problem = '';
      setFresh(); cast();
    } catch (e) { state.problem = state.clips ? '' : (e.clip ? 'The clip could not be read just now (' : 'The camera is not answering just now (') + e.message + '). The town keeps its own traffic.'; if (!state.clips) sim.setFleet(true); }
    finally { busy = false; render(); }
  }
  // a camera that has sent nothing new for a long while is asleep: the town goes back to its own traffic
  function setFresh() { const old = state.filmed && now() - state.filmed > STALE; state.stale = !!old; sim.setFleet(!!old || !state.clips); if (old) { queue = []; state.seen = null; } }
  function render() {
    const w = state.weather, c = win.clock.hour(), s = win.sun(); el.time.textContent = clockText(c) + (w ? ' \u00b7 ' + w.temp + '\u00b0C, ' + w.text : ' \u00b7 weather unknown');
    el.sun.textContent = s.polar ? (s.polar === 'day' ? 'The sun does not set today' : 'The sun does not rise today') : 'Sunrise ' + clockText(s.rise) + ', sunset ' + clockText(s.set);
    let text = state.problem; if (!text && cam) text = state.stale ? 'The camera has sent nothing new since ' + clockText(clockIn(place.tz, state.filmed).hour) + ', so the town has its own traffic.' : state.seen ? 'On the road there, as far as we can tell: ' + summary(state.seen) + '. The same traffic is driving here.' : '';
    if (!cam) text = 'No open camera here, so the traffic is the town\u2019s own. The clock, sun and weather are real.'; el.seen.textContent = text;
    el.when.textContent = state.filmed && state.clips ? 'Filmed ' + agoText(now() - state.filmed) : '';
  }
  el.fold.addEventListener('click', () => { const s = el.root.classList.toggle('small'); el.fold.textContent = s ? '\u25b4' : '\u25be'; el.fold.setAttribute('aria-expanded', String(!s)); });
  if (innerWidth < 560) el.fold.click();
  const timers = [setInterval(render, 10e3), setInterval(weatherAgain, 15 * 6e4), setInterval(() => { setFresh0(); clipAgain(); }, POLL)];
  function setFresh0() { if (state.clips) { const was = state.stale; setFresh(); if (state.stale && !was) { for (const v of sim.guests()) v.leaving = true; sim.setOwls(0); } } if (state.seen) sim.setOwls(Math.min(14, state.seen.walkers * 2)); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) clipAgain(); });
  render(); clipAgain();
  return {state, step, refresh: clipAgain, stop() { stopped = true; timers.forEach(clearInterval); }, guestText(v) { return v.seen && ['Seen by the camera at ' + place.name + ', ' + v.seen.t.toFixed(0) + ' seconds into the clip', v.seen.colour ? 'Painted the colour the camera saw' : 'Too dark to tell its colour, so the paint is a guess']; }};
}

const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function card(place, cam) {
  const root = make('section', cam ? '' : 'nocam'); root.id = 'live'; root.setAttribute('aria-label', 'World Window: ' + place.name);
  const head = make('div', 'lhead'), title = make('b', '', place.icon + ' ' + place.name), fold = make('button', 'lfold', '\u25be'); fold.setAttribute('aria-label', 'Fold or unfold this card'); fold.setAttribute('aria-expanded', 'true'); const time = make('span', 'ltime'); head.append(title, time, fold);
  const body = make('div', 'lbody'), seen = make('p', 'lseen'), when = make('span', 'lwhen'), sun = make('span', 'lsun'), by = make('p', 'lby'); seen.setAttribute('aria-live', 'polite');
  const link = (t, u) => { const a = make('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }; if (cam) by.append(link(place.by, place.byUrl), ' \u00b7 '); by.append('Weather: ', link('Open-Meteo', 'https://open-meteo.com/'));
  const acts = make('div', 'lacts'), other = make('button', 'lother', 'Another place'), home = make('button', 'lhome', 'Back to our town'); acts.append(other, home); const meta = make('p', 'lmeta'); meta.append(when, sun);
  body.append(seen, meta, acts, by); root.append(head, body); document.body.append(root);
  home.addEventListener('click', () => go(null)); other.addEventListener('click', () => openPicker(place.id)); return {root, seen, when, sun, time, fold};
}
// Choosing a place reloads the page: the look of the town (snow, leaves, blossom) is built once, at the start. The lasting town is left as it was: a live town is never saved over it.
export function go(id) { const p = placeById(id); if (p && p.real) { location.href = p.real; return; } const u = new URL(location.href); for (const k of ['live', 'h', 'season', 'day']) u.searchParams.delete(k); if (id) u.searchParams.set('live', id); location.href = u.href; }
let picker = null;
export function openPicker(current) {
  if (picker) { closePicker(); return; } const back = document.activeElement; picker = make('div'); picker.id = 'places'; picker.setAttribute('role', 'dialog'); picker.setAttribute('aria-modal', 'true'); picker.setAttribute('aria-label', 'Choose a real place'); picker.back = back;
  const box = make('div', 'pbox'), x = make('button', 'px', '\u00d7'); x.setAttribute('aria-label', 'Close'); x.addEventListener('click', closePicker);
  box.append(x, make('h2', '', 'Where shall we go?'), make('h3', '', 'The real city, in 3D')); const real = make('div', 'preal'); box.append(real, make('h3', '', 'Our toy town, living by a real place'), make('p', '', 'The town takes on its time, sun and weather. Where there is an open street camera, the traffic it films drives through the town. The clip is looked at here in your browser, only for moving shapes, and is not kept.'));
  const list = (title, places, into) => { const g = make('div', 'pgrid'); for (const p of places) { const b = make('button', p.id === current ? 'on' : ''), t = make('span'); if (p.still) { const im = make('img'); im.loading = 'lazy'; im.alt = ''; im.referrerPolicy = 'no-referrer'; im.src = p.still; im.onerror = () => im.remove(); b.append(im); } t.append(p.icon + ' ' + p.name, make('small', '', clockText(clockIn(p.tz).hour) + (p.real ? ' \u00b7 Big Ben, the bridge and the river as they are now' : p.still ? '' : ' \u00b7 ' + p.city))); b.append(t); b.addEventListener('click', () => go(p.id)); g.append(b); } if (into) into.append(g); else box.append(make('h4', '', title), g); };
  list('', PLACES.filter(p => p.real), real); list('With a street camera, London', PLACES.filter(p => p.clip)); list('Clock, sun and weather only', PLACES.filter(p => !p.clip && !p.real)); const by = make('p', 'lby', 'Powered by TfL Open Data \u00b7 Weather by Open-Meteo'); box.append(by);
  picker.append(box); picker.addEventListener('click', e => { if (e.target === picker) closePicker(); }); picker.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); closePicker(); } if (e.key === 'Tab') { const f = [...picker.querySelectorAll('button')], i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } }); document.body.append(picker); x.focus();
}
function closePicker() { if (!picker) return; const b = picker.back; picker.remove(); picker = null; if (b && b.focus) b.focus(); }
