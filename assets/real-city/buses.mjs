// Real city: the buses that are really on their way. TfL says when each one is due at each stop; here it is set on the road in time to be there then, goes the way its route goes, stops, and drives on. Pure but for ask().
// Where it is between two stops, and what holds it up on the way, is worked out by the traffic model, not reported.
import {heading, point} from './traffic.mjs';
const SPEED = 4.6, AHEAD = 300, OLD = 15 * 60e3;
export function createBuses(traffic, stops) {
  const into = new Map(), runs = new Map(), done = new Map(); for (const e of traffic.edges) (into.get(e.to) || into.set(e.to, []).get(e.to)).push(e);
  const at = Object.fromEntries(stops.map(s => { const q = traffic.locate(s.x, s.z), o = q && q.side < 0 && !q.e.road.one ? traffic.edges.find(e => e.road === q.e.road && e !== q.e) : null; return [s.id, q && {...s, e: o || q.e, s: o ? o.len - q.s : q.s}]; }).filter(([, v]) => v));   // (a stop is on the left)
  const turn = (a, b) => { const d = heading(b, .5) - heading(a, a.len - .5); return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); };
  function between(a, b) {   // the shortest way along the roads from one stop to the next: the stretches after a.e, up to and including b.e
    if (a.e === b.e && b.s > a.s + 5) return []; const best = new Map(), todo = [{e: a.e, d: 0, by: null}]; while (todo.length) { let k = 0; for (let i = 1; i < todo.length; i++) if (todo[i].d < todo[k].d) k = i; const c = todo.splice(k, 1)[0]; if (c.by && c.e === b.e) { const way = []; for (let q = c; q.by; q = q.by) way.unshift(q.e); return way; } if (c.d > 1800) return null; for (const n of c.e.next) { const d = c.d + n.e.len + Math.abs(n.turn) * 12 + (n.e.c === 'p' ? 0 : n.e.len * .4); if (!(best.get(n.e) <= d)) { best.set(n.e, d); todo.push({e: n.e, d, by: c}); } } } return null;
  }
  function before(e, want) { const way = []; let len = 0, c = e; const seen = new Set([e]); while (len < want) { const opt = (into.get(c.from) || []).filter(x => x.road !== c.road && !seen.has(x) && turn(x, c) < 1.9).sort((a, b) => turn(a, c) - turn(b, c) + (a.c === 'p' ? 0 : 1) - (b.c === 'p' ? 0 : 1)); if (!opt.length) break; c = opt[0]; seen.add(c); way.unshift(c); len += c.len; } return {way, len}; }
  function feed(id, list, now) {   // one stop's answer, whole: what is no longer in it is no longer due there
    for (const r of runs.values()) r.due.delete(id); if (!at[id]) return; for (const p of list) { const t = Date.parse(p.expectedArrival); if (!(t > now - 20e3) || p.modeName && p.modeName !== 'bus') continue; const key = p.vehicleId + '|' + p.lineName + '|' + (p.destinationName || p.towards); if (now - (done.get(key) || -1e18) < OLD) continue; const r = runs.get(key) || runs.set(key, {key, line: String(p.lineName).slice(0, 5), to: String(p.destinationName || p.towards || '').replace(/, .*/, '').slice(0, 26), due: new Map()}).get(key); r.due.set(id, t); }
    for (const [k, r] of runs) if (!r.due.size) runs.delete(k); for (const [k, t] of done) if (now - t > OLD) done.delete(k);
  }
  function plan(r) {   // the whole way through this part of the city, with the stops on it
    const call = [...r.due].map(([id, t]) => ({...at[id], t})).sort((a, b) => a.t - b.t), first = call[0], lead = before(first.e, AHEAD), route = [...lead.way, first.e], calls = [{e: first.e, s: first.s, t: first.t, name: first.name}]; let last = first; for (const c of call.slice(1)) { const way = between(last, c); if (!way) continue; route.push(...way); calls.push({e: c.e, s: c.s, t: c.t, name: c.name}); last = c; } return {route, calls, run: lead.len + first.s};
  }
  function step(now) {
    for (const v of traffic.list) if (v.live && v.dwell > 0 && v.calls.length) v.calls[0].wait = Math.min(50, Math.max(9 + v.seed * 6, (v.calls[0].t - now) / 1000 + 5 + v.dwell));   // (early at a stop: it waits there)
    for (const r of [...runs.values()]) { const t = Math.min(...r.due.values()), left = (t - now) / 1000; if (left > AHEAD / SPEED + 25) continue; if (left < -15) { runs.delete(r.key); continue; } r.way ||= plan(r); const need = r.way.run / SPEED + 4; if (left > need) continue;
      let i = 0, s = Math.max(0, r.way.run - Math.max(0, left - 4) * SPEED); while (i < r.way.route.length - 1 && s > r.way.route[i].len) s -= r.way.route[i++].len; const e = r.way.route[i], [x, z] = point(e, Math.min(s, e.len), 0); if (traffic.list.some(v => v.live && !v.gone && Math.hypot(v.x - x, v.z - z) < 14)) continue;   // (another real one is just there: a moment later, then)
      for (const v of traffic.list) if (!v.gone && !v.seen && !v.live && Math.hypot(v.x - x, v.z - z) < 11) v.gone = true; const end = r.way.route[r.way.route.length - 1], v = traffic.add('bus', 'red', e, Math.min(s, e.len - .01), {lane: 0, live: {line: r.line, to: r.to}, calls: r.way.calls, been: new Set(r.way.route.map(q => q.road)), out: heading(end, end.len)}); v.route = r.way.route.slice(i); v.i = 0; v.fade = .05; if (left < 3) v.v = 1; traffic.pose(v); runs.delete(r.key); done.set(r.key, now); }
  }
  // what is due next, for the words on the page
  function next(now) { let best = null; for (const r of runs.values()) for (const [id, t] of r.due) if (t > now && (!best || t < best.t)) best = {t, line: r.line, to: r.to, name: at[id].name}; for (const v of traffic.list) if (v.live && !v.gone) for (const c of v.calls) if (c.t > now && (!best || c.t < best.t)) best = {t: c.t, ...v.live, name: c.name}; return best; }
  // the first of each line, soonest first
  function board(now, most = 4) { const at1 = new Map(), put = (t, l) => { if (t > now && !(at1.get(l.line)?.t <= t)) at1.set(l.line, {t, line: l.line, to: l.to}); }; for (const r of runs.values()) for (const t of r.due.values()) put(t, r); for (const v of traffic.list) if (v.live && !v.gone) for (const c of v.calls) put(c.t, v.live); return [...at1.values()].sort((a, b) => a.t - b.t).slice(0, most); }
  return {feed, step, next, board, at, runs, clear() { runs.clear(); }, get out() { return traffic.list.filter(v => v.live && !v.gone); }};
}
// asks for one stop after the other, each about once a minute
export function askBuses(buses, stops, {now, on, tell, every = 60}) {
  let i = 0, bad = 0; const state = {ok: false, down: false}; async function one() { if (!on()) return 2; const s = stops[i++ % stops.length]; try { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), r = await fetch('https://api.tfl.gov.uk/StopPoint/' + s.id + '/Arrivals', {signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer'}); if (!r.ok) throw new Error('HTTP ' + r.status); const l = await r.json(); clearTimeout(t); if (!Array.isArray(l)) throw new Error('no list'); buses.feed(s.id, l, +now()); bad = 0; state.down = false; if (i >= stops.length) state.ok = true;   // (every stop has been asked once)
    } catch (e) { if (++bad >= 3) { state.ok = false; state.down = true; } if (bad === 3) console.info('Real city: no bus times (' + e.message + ')'); } tell(state); return i < stops.length ? .4 : Math.min(300, every / stops.length * (bad ? 2 ** Math.min(5, bad) : 1)); }
  (async function go() { const wait = await one(); setTimeout(go, wait * 1000); })(); return state;
}
