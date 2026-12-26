// Real city: how high the river stands. The Environment Agency reads its gauges in the Thames every quarter of an hour and publishes the reading a while later; the change since then is taken from the tide before,
// half a lunar day earlier. Pure but for askTide(). Levels are metres above ordnance datum (about mean sea level).
const TIDE = 12.4206 * 36e5, HOUR = 36e5;
export function readTide(items) {   // the gauge's answer as [time, level], oldest first
  return (items || []).map(q => [Date.parse(q.dateTime), q.value]).filter(([t, v]) => t > 0 && typeof v === 'number' && Math.abs(v) < 9).sort((a, b) => a[0] - b[0]);
}
// now: the moment asked about; real: the moment it is (the gauge must have answered lately). It reaches back as far as the readings and two tides ahead.
export function tideAt(list, now, real = now) {
  if (list.length < 2) return null; const [at, read] = list[list.length - 1]; if (real - at > 4 * HOUR || at - real > HOUR) return null;
  const old = t => { if (t < list[0][0] || t > at) return null; let i = 1; while (i < list.length - 1 && list[i][0] < t) i++; const [a, u] = list[i - 1], [b, v] = list[i]; return b - a > 2 * HOUR ? null : u + (v - u) * (t - a) / (b - a); };
  const level = t => { if (t <= at) return old(t); const n = Math.ceil((t - at) / TIDE), a = old(at - n * TIDE), b = old(t - n * TIDE); return a === null || b === null ? null : read + b - a; }, here = level(now) ?? (now === real ? read : null), soon = level(now + HOUR / 4), was = level(now - HOUR / 4), rising = soon !== null ? soon > here : was !== null ? here > was : null;
  if (here === null) return null; let turn = null; if (soon !== null) for (let t = now + HOUR / 6; t < now + 8 * HOUR; t += HOUR / 12) { const y = level(t), near = [-90, -45, 45, 90].map(m => level(t + m * 6e4)); if (y === null || near.some(v => v === null)) break; const high = near.every(v => v <= y), low = near.every(v => v >= y); if (high !== low && high === rising) { turn = {at: t, high}; let top = y; for (let u = t; u < t + 1.5 * HOUR; u += HOUR / 12) { const w = level(u); if (w !== null && (high ? w > top : w < top)) { top = w; turn.at = u; } } break; } }
  return {level: here, read, at, rising, turn};
}
export const drawn = (spec, level) => Math.max(spec.low, Math.min(spec.top, spec.zero + spec.k * level));
export function askTide(spec, {now, on, tell, every = 600}) {
  let list = [], bad = 0; async function one() { if (!on()) return 5; try { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000), r = await fetch('https://environment.data.gov.uk/flood-monitoring/id/measures/' + spec.gauge + '-level-tidal_level-i-15_min-mAOD/readings?_sorted&_limit=108', {signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer'}); if (!r.ok) throw new Error('HTTP ' + r.status); const got = readTide((await r.json()).items); clearTimeout(t); if (got.length < 2) throw new Error('no readings'); list = got; bad = 0; } catch (e) { bad++; console.info('Real city: no tide (' + e.message + ')'); } tell(); return bad ? Math.min(every, 30 * 2 ** bad) : every; }
  (async function go() { const wait = await one(); setTimeout(go, wait * 1000); })(); return {at: t => tideAt(list, +t, +now()), get now() { return tideAt(list, +now()); }};
}
