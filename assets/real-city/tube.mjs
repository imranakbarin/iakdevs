// Real city: the Underground, from TfL's arrival times. Pure. The trains are never seen; what is seen is who comes up: when a train gets in, some of its passengers are at the head of the stairs a little later.
const RISE = {circle: 55, district: 55, 'hammersmith-city': 55}, DEEP = 130;   // seconds from the platform to the street, about: the old lines lie just under the road, the others far down
export const short = s => (s || '').replace(/ (Underground|DLR|Rail) Station$/, '').replace(/ \((Circle|H&C) Line\)$/, '').replace(/ Station$/, '');
// stations: [{id, name, stairs: [[x, z, yaw], ...]}], the nearest to the place first
export function createTube(stations, {rnd = Math.random} = {}) {
  const due = new Map(), done = new Map(), out = [], api = {stations, trains: 0, last: null, each: 5, get waiting() { return out.length; }, get due() { return [...due.values()]; }};
  // one station's list. The same train is sometimes in it twice, once under a line it shares the platform with
  function feed(id, list, now) {
    const st = stations.find(s => s.id === id); if (!st) return; const rows = new Map(); for (const r of list.map(p => ({t: Date.parse(p.expectedArrival), line: p.lineId, name: p.lineName || p.lineId, to: short(p.destinationName), key: id + '|' + p.vehicleId + '|' + (p.platformName || '')})).filter(r => r.t > now - 60e3 && r.t < now + 45 * 60e3).sort((a, b) => !a.to - !b.to || a.t - b.t)) if (!rows.has(r.key)) rows.set(r.key, r);
    for (const [k, d] of due) if (d.st === st && !rows.has(k) && d.t > now + 30e3) due.delete(k);   // (one that is no longer expected; one that was about to come in is in)
    for (const r of rows.values()) if (!(done.get(r.key) > now - 6 * 60e3)) due.set(r.key, {st, t: r.t, line: r.line, name: r.name, to: r.to});
  }
  // whoever is at the foot of some stairs by now: [[station, stairs], ...]
  function step(now) {
    for (const [k, d] of due) if (d.t <= now) { due.delete(k); done.set(k, now); if (now - d.t > 90e3) continue; api.trains++; api.last = {...d, station: d.st.name}; const n = Math.max(1, Math.round(api.each * (.6 + rnd() * .8))), first = d.t + (RISE[d.line] || DEEP) * 1e3; for (let i = 0; i < n; i++) out.push({t: first + rnd() * rnd() * 60e3, st: d.st, k: Math.floor(rnd() * d.st.stairs.length)}); }
    if (done.size > 400) for (const [k, t] of done) if (t < now - 6e5) done.delete(k); const up = []; for (let i = out.length - 1; i >= 0; i--) if (out[i].t <= now) up.push(...out.splice(i, 1).map(o => [o.st, o.k])); return up;
  }
  const next = (now, id = stations[0].id) => { let best = null; for (const d of due.values()) if (d.st.id === id && d.to && d.t > now - 20e3 && (!best || d.t < best.t)) best = d; return best; };
  const text = now => { const n = next(now), m = n && Math.round((n.t - now) / 6e4); return n ? 'Next train: ' + n.name + ' line to ' + n.to + ', ' + n.st.name + (m < 1 ? ', now' : ' in ' + m + ' min') : 'No Underground train is due here just now.'; };
  return Object.assign(api, {feed, step, next, text, clear() { due.clear(); done.clear(); out.length = 0; }});
}
