// Real city: now. The clock, the weather and what the street camera has just filmed. The clip is fetched from the camera's own server, looked at in this browser (camera.mjs) and forgotten: it is never
// shown and nothing is sent anywhere. What cannot be had is said to be unknown, never made up. For tests: ?at=<ISO time>, ?wx=<weather as JSON>, ?clip=<url of a clip>, ?clip=off.
import {clockIn, sunTimes} from '../town2/sun.mjs';
import {weatherUrl, readWeather, clockText, agoText} from '../town2/places.mjs';
import {sunAt} from './solar.mjs';
import {lens} from './camera.mjs';

const POLL = 75e3, STALE = 45 * 6e4, within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('it took too long')), ms))]), quiet = {credentials: 'omit', referrerPolicy: 'no-referrer'};
const GUESS = ['grey', 'black', 'silver', 'white', 'black', 'blue', 'grey', 'white'], NAMES = [['bus', 'bus', 'buses'], ['car', 'car', 'cars'], ['van', 'van', 'vans'], ['lorry', 'large vehicle', 'large vehicles'], ['cycle', 'cyclist', 'cyclists']];
export const count = seen => { const all = [...seen.movers, ...seen.still], parts = NAMES.map(([k, a, b]) => [all.filter(m => m.kind === k).length, a, b]).filter(x => x[0]).map(([n, a, b]) => n + ' ' + (n === 1 ? a : b)); return parts.length ? parts.slice(0, -1).join(', ') + (parts.length > 1 ? ' and ' : '') + parts[parts.length - 1] : ''; };
// one vehicle followed twice (a van and a car in the same spot for most of the time they share) is one vehicle: the longer track stays
export function tidy(seen) {
  const at = (m, t) => m.path.reduce((b, p) => Math.abs(p.t - t) < Math.abs(b.t - t) ? p : b), movers = []; for (const m of [...seen.movers].sort((a, b) => (b.kind === 'bus') - (a.kind === 'bus') || b.path.length - a.path.length)) { if (!movers.some(o => { const both = m.path.filter(p => p.t >= o.path[0].t - .1 && p.t <= o.path[o.path.length - 1].t + .1); return both.length > m.path.length * .3 && both.filter(p => { const q = at(o, p.t); return Math.hypot(q.x - p.x, q.z - p.z) < 3; }).length > both.length * .4; })) movers.push(m); }
  return {...seen, movers: movers.sort((a, b) => a.from - b.from)};
}
export const cast = seen => [...seen.still.map(o => ({kind: o.kind, colour: o.kind === 'bus' ? 'red' : 'black', still: true, hd: o.hd, path: [{t: 0, x: o.x, z: o.z}], seen: {t: 0, sure: o.kind === 'bus'}})), ...seen.movers.map((m, i) => ({kind: m.kind, colour: m.colour === 'unknown' ? GUESS[i % GUESS.length] : m.colour, path: m.path, seen: {t: m.from, sure: m.colour !== 'unknown', speed: m.speed}}))];

export function startLive(place, {lite, q = new URLSearchParams(location.search)}) {
  const at = q.get('at') ? new Date(q.get('at')) : null, set = q.get('wx') ? JSON.parse(q.get('wx')) : null, began = Date.now(), now = () => at ? new Date(at.getTime() + Date.now() - began) : new Date(), clip = q.get('clip') || place.clip, off = q.get('clip') === 'off' || !clip, W = lite ? 264 : 352, H = lite ? 216 : 288;
  const state = {weather: set, seen: null, filmed: null, clips: 0, problem: off ? 'off' : 'wait', stale: false, placed: 0}, watchers = []; let traffic = null, roads = null, busy = false, stamp = '', worker = null, job = null, cached = null, cachedAt = -1;
  const clock = () => { const t = now().getTime(); if (!cached || Math.abs(t - cachedAt) > 400) { cached = clockIn(place.tz, new Date(t)); cachedAt = t; } return cached; }, tell = () => { for (const f of watchers) f(state); };
  let asked = 0, again = 0;   // (while the city is being built an answer can lie waiting for long; and one that did not come is asked for again soon, not after a quarter of an hour)
  async function weatherAgain() { if (set) return; clearTimeout(again); try { const r = await within(fetch(weatherUrl(place), quiet), 25000); if (!r.ok) throw new Error('weather ' + r.status); const w = readWeather(await r.json()); if (!w) throw new Error('weather not understood'); state.weather = w; asked = 0; } catch (e) { console.info('Real city: no weather (' + e.message + ')'); if (asked < 6) again = setTimeout(weatherAgain, 2e4 * 2 ** asked++); } tell(); }
  const L = lens(place.eye, 1, 1), inView = (x, z) => { const s = L.see(x, .5, z); return !!s && s[0] > -.05 && s[0] < 1.05 && s[1] > .3 && s[1] < 1.15 && s[2] < 145; };

  // steps through the clip on a small canvas. A slow device takes fewer looks rather than minutes
  async function read(url) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url; const once = (ev, ms) => within(new Promise((ok, no) => { v.addEventListener(ev, ok, {once: true}); v.addEventListener('error', () => no(new Error('the clip cannot be played here')), {once: true}); }), ms);
    try { await once('loadeddata', 30000); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', {willReadFrequently: true}), len = Math.min(v.duration || 0, 14), frames = [], t0 = performance.now(); let step = 1 / (lite ? 8 : 12);
      for (let t = 0; t < len - .05; t += step) { if (frames.length === 6) step = Math.max(step, Math.min(.2, (performance.now() - t0) / 6000 * len / 10)); const there = once('seeked', 15000); v.currentTime = t + .001; await there; g.drawImage(v, 0, 0, W, H); frames.push({t, data: g.getImageData(0, 0, W, H).data}); if (frames.length % 6 === 0) await new Promise(r => setTimeout(r, 0)); }
      return frames; } finally { v.removeAttribute('src'); v.load(); }
  }
  async function look(frames) {
    const night = sunAt(place.lat, place.lon, state.filmed || now()).alt < -.07, msg = {frames, roads, eye: place.eye, ignore: place.ignore, w: W, h: H, night}, url = import.meta.resolve ? import.meta.resolve('./camera.mjs') : new URL('./camera.mjs', import.meta.url);
    if (worker === null) try { worker = new Worker(url, {type: 'module'}); worker.onmessage = e => { const j = job; job = null; if (j) e.data.error ? j.no(new Error(e.data.error)) : j.ok(e.data.seen); }; worker.onerror = () => { worker = false; const j = job; job = null; if (j) j.no(new Error('no worker')); }; } catch (e) { worker = false; }
    const here = async () => { const {film, stands, blank} = await import('./camera.mjs'), skip = blank(place.ignore, W, H); return film(frames, stands({roads}, place.eye, W, H, skip, {night}), skip); };
    if (!worker) return here(); try { return await within(new Promise((ok, no) => { job = {ok, no}; worker.postMessage(msg); }), 40000); } catch (e) { if (worker === false) return here(); throw e; }
  }
  async function clipAgain() {
    if (off || busy || !traffic || document.hidden) return; busy = true;
    try {
      const r = await within(fetch(clip, {cache: 'no-cache', ...quiet}), 25000); if (!r.ok) throw new Error('the camera answered ' + r.status); const lm = r.headers.get('last-modified') || ''; if (lm && lm === stamp) return; const blob = await r.blob(); if (blob.size < 2000) throw new Error('the camera sent an empty clip');
      if (!state.clips) { state.problem = 'look'; tell(); } const url = URL.createObjectURL(blob); state.filmed = lm ? new Date(lm) : null; let frames; try { frames = await read(url); } finally { URL.revokeObjectURL(url); } const seen = tidy(await look(frames));
      stamp = lm; state.seen = seen; state.clips++; state.problem = ''; fresh(); if (!state.stale) replay();
    } catch (e) { if (!state.clips) state.problem = e.message || 'unknown'; console.info('Real city: no clip (' + e.message + ')'); } finally { busy = false; tell(); }
  }
  function fresh() { state.stale = !!state.filmed && now() - state.filmed > STALE; }
  function replay() { if (!traffic || !state.seen || state.stale) return; state.placed = traffic.replay(cast(state.seen), inView); }
  // how many vehicles the camera sees against how many it sees on an ordinary day
  const share = () => !state.seen || state.stale ? 1 : Math.max(.45, Math.min(1.25, .45 + (state.seen.movers.length + state.seen.still.length) * .09));
  return {ready: set ? Promise.resolve() : within(weatherAgain(), 6500).catch(() => {}), state, now, month: () => clock().month, hour: () => clock().hour, weather: () => state.weather || {cloud: .5, rain: 0, fog: 0}, busy: share, replay, refresh: clipAgain, inView, watch(f) { watchers.push(f); f(state); },
    bind(o) { traffic = o.traffic; roads = o.meta.roads.filter(r => r.p.some(p => Math.hypot(p[0] - place.eye.p[0], p[1] - place.eye.p[2]) < 260)); },
    show() { clipAgain(); setInterval(() => { fresh(); clipAgain(); tell(); }, POLL); setInterval(tell, 10e3); setInterval(weatherAgain, 15 * 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) { clipAgain(); tell(); } }); },
    text() {
      const w = state.weather, s = sunTimes(place.lat, place.lon, place.tz, now()), c = state.seen && count(state.seen), t = state.filmed && clockText(clockIn(place.tz, state.filmed).hour); return {time: clockText(clock().hour), weather: w ? (w.temp === undefined ? '' : w.temp + '\u00b0C, ') + (w.text || '') : 'Weather unknown just now', sun: s.polar ? '' : 'Sunrise ' + clockText(s.rise) + ', sunset ' + clockText(s.set),
        camera: state.problem === 'off' ? 'The traffic is simulated.' : state.problem === 'wait' ? 'Asking the street camera\u2026' : state.problem === 'look' ? 'Looking at the latest clip\u2026' : state.problem ? 'The street camera cannot be read just now (' + state.problem + '), so all traffic is simulated.' : state.stale ? 'The street camera has sent nothing new since ' + t + ', so all traffic is simulated.' : (t ? 'Filmed at ' + t + ', ' + agoText(now() - state.filmed) + ': ' : 'In the latest clip: ') + (c ? c + ' as far as we can tell, placed where they were on the road.' : 'an empty road.')}; }};
}
