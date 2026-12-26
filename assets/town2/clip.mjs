// The pictures of a street camera's clip, as small bitmaps: [{t, data}]. Used by the toy town's window (eye.mjs, live.mjs) and by the real city (camera.mjs, live.mjs).
// The cameras send H.264 in MP4 with a single key frame at the start. Stepping a <video> through that makes the browser decode from the start again for every look (half a minute and more, and a phone may not load a
// hidden video at all). So the file is taken apart here and given to the browser's own decoder once, front to back. The <video> (`readClip`) is only for browsers without one, and for other kinds of file.
export const within = (p, ms) => { let id; return Promise.race([p, new Promise((_, no) => { id = setTimeout(() => no(new Error('it took too long')), ms); })]).finally(() => clearTimeout(id)); };

// The first H.264 track of an MP4: how to set the decoder up, and where each picture lies and when it is shown (seconds). null: some other file
export function unpack(buf) {
  const d = new DataView(buf), n = d.byteLength, u32 = o => d.getUint32(o), name = o => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
  const boxes = (a, b) => { const out = []; while (a + 8 <= b) { let s = u32(a), head = 8; if (s === 1 && a + 16 <= b) { s = Number(d.getBigUint64(a + 8)); head = 16; } else if (s === 0) s = b - a; if (s < head || a + s > b) break; out.push({k: name(a + 4), a: a + head, b: a + s}); a += s; } return out; };
  const at = (box, ...path) => { for (const k of path) { box = box && boxes(box.a, box.b).find(x => x.k === k); } return box; };
  if (n < 16) return null; const moov = boxes(0, n).find(x => x.k === 'moov'); if (!moov) return null;
  for (const trak of boxes(moov.a, moov.b).filter(x => x.k === 'trak')) {
    const mdhd = at(trak, 'mdia', 'mdhd'), stbl = at(trak, 'mdia', 'minf', 'stbl'), t = k => at(stbl, k), stsd = stbl && t('stsd'), avc = stsd && boxes(stsd.a + 8, stsd.b).find(x => x.k === 'avc1' || x.k === 'avc3'); if (!avc || !mdhd) continue;
    const avcC = boxes(avc.a + 78, avc.b).find(x => x.k === 'avcC'), [stts, stsc, stsz, stss, ctts] = ['stts', 'stsc', 'stsz', 'stss', 'ctts'].map(t), stco = t('stco'), co64 = t('co64'); if (!avcC || !stts || !stsc || !stsz || !(stco || co64)) return null;
    const scale = u32(mdhd.a + (d.getUint8(mdhd.a) ? 20 : 12)), same = u32(stsz.a + 4), count = u32(stsz.a + 8), key = stss && new Set(Array.from({length: u32(stss.a + 4)}, (_, i) => u32(stss.a + 8 + i * 4) - 1)), list = Array.from({length: count}, (_, i) => ({at: 0, size: same || u32(stsz.a + 12 + i * 4), t: 0, key: !key || key.has(i)}));
    const where = stco || co64, chunks = u32(where.a + 4), runs = u32(stsc.a + 4); for (let c = 0, r = 0, i = 0; c < chunks && i < count; c++) { while (r + 1 < runs && u32(stsc.a + 8 + (r + 1) * 12) <= c + 1) r++; let o = stco ? u32(stco.a + 8 + c * 4) : Number(d.getBigUint64(co64.a + 8 + c * 8)); for (let k = u32(stsc.a + 12 + r * 12); k > 0 && i < count; k--) { list[i].at = o; o += list[i++].size; } }
    for (let e = 0, i = 0, time = 0, m = u32(stts.a + 4); e < m; e++) for (let k = u32(stts.a + 8 + e * 8); k > 0 && i < count; k--) { list[i++].t = time; time += u32(stts.a + 12 + e * 8); }
    if (ctts) for (let e = 0, i = 0, m = u32(ctts.a + 4); e < m; e++) for (let k = u32(ctts.a + 8 + e * 8); k > 0 && i < count; k--) list[i++].t += d.getInt32(ctts.a + 12 + e * 8);
    if (!count || !scale || list.some(s => !s.size || s.at + s.size > n)) return null; const first = Math.min(...list.map(s => s.t)); for (const s of list) s.t = (s.t - first) / scale;
    const hex = o => d.getUint8(avcC.a + o).toString(16).padStart(2, '0');
    return {config: {codec: 'avc1.' + hex(1) + hex(2) + hex(3), codedWidth: d.getUint16(avc.a + 24), codedHeight: d.getUint16(avc.a + 26), description: new Uint8Array(buf, avcC.a, avcC.b - avcC.a)}, list};
  }
  return null;
}
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true}); return pic => { g.drawImage(pic, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; }; };
// A decoded picture as RGBA in the size asked for, from memory: by way of a canvas each look would have to queue behind the 3D drawing on the graphics card.
async function bitmap(f, w, h) {
  const {width: W, height: H} = f.visibleRect, nv = f.format === 'NV12'; if (!nv && f.format !== 'I420') return null; const b = new Uint8Array(f.allocationSize()), at = await f.copyTo(b), [Y, U, V] = at, sp = f.colorSpace || {}, hd = sp.matrix === 'bt709', full = !!sp.fullRange, ky = full ? 1 : 1.164, kc = full ? .8785 : 1, rv = (hd ? 1.793 : 1.596) * kc, gu = (hd ? .213 : .392) * kc, gv = (hd ? .533 : .813) * kc, bu = (hd ? 2.112 : 2.017) * kc, y0 = full ? 0 : 16;
  const out = new Uint8ClampedArray(w * h * 4), sx = W / w, sy = H / h; for (let j = 0, o = 0; j < h; j++) { const q = Math.max(0, Math.min(H - 1, (j + .5) * sy - .5)), a = q | 0, fy = q - a, r0 = Y.offset + a * Y.stride, r1 = Y.offset + Math.min(H - 1, a + 1) * Y.stride, rc = (q + .5 | 0) >> 1; for (let i = 0; i < w; i++, o += 4) { const p = Math.max(0, Math.min(W - 1, (i + .5) * sx - .5)), c = p | 0, fx = p - c, c1 = Math.min(W - 1, c + 1), l = ((b[r0 + c] * (1 - fx) + b[r0 + c1] * fx) * (1 - fy) + (b[r1 + c] * (1 - fx) + b[r1 + c1] * fx) * fy - y0) * ky, m = (p + .5 | 0) >> 1, u = (nv ? b[U.offset + rc * U.stride + m * 2] : b[U.offset + rc * U.stride + m]) - 128, v = (nv ? b[U.offset + rc * U.stride + m * 2 + 1] : b[V.offset + rc * V.stride + m]) - 128; out[o] = l + rv * v; out[o + 1] = l - gu * u - gv * v; out[o + 2] = l + bu * u; out[o + 3] = 255; } }
  return out;
}
// The whole clip in one pass. Runs in a worker or on the page. null: this browser or this file needs the other way
export async function decode(buf, {w, h, fps, longest = 14}) {
  if (typeof VideoDecoder === 'undefined') return null; const film = unpack(buf); if (!film) return null;
  let config = null; for (const hardwareAcceleration of ['prefer-software', 'no-preference']) { const c = {...film.config, hardwareAcceleration}; if ((await VideoDecoder.isConfigSupported(c)).supported) { config = c; break; } } if (!config) return null;
  const jobs = [], each = Math.max(...film.list.map(s => s.t)) / Math.max(1, film.list.length - 1); let next = 0, dec = null, odd = false;
  try {
    await within(new Promise((ok, no) => {
      dec = new VideoDecoder({error: no, output(f) { const t = f.timestamp / 1e6; if (t + each <= next + .001 || t >= longest || odd) { f.close(); return; } while (next < t + each - .001) next += 1 / fps;   // (the picture that shows at each look)
        jobs.push(bitmap(f, w, h).then(data => { if (!data) odd = true; return {t, data}; }).finally(() => f.close())); }});
      dec.configure(config); for (const s of film.list) dec.decode(new EncodedVideoChunk({type: s.key ? 'key' : 'delta', timestamp: Math.round(s.t * 1e6), data: new Uint8Array(buf, s.at, s.size)})); dec.flush().then(ok, no);
    }), 30000);
    const frames = await Promise.all(jobs); return odd || frames.length < 8 ? null : frames;
  } finally { if (dec && dec.state !== 'closed') dec.close(); }
}
async function step(blob, {w, h, fps, longest}) {
  const v = document.createElement('video'), url = URL.createObjectURL(blob); v.muted = true; v.playsInline = true; v.preload = 'auto'; const once = (ev, ms) => within(new Promise((ok, no) => { v.addEventListener(ev, ok, {once: true}); v.addEventListener('error', () => no(new Error('the clip cannot be played here')), {once: true}); }), ms);
  try {
    const there = once('loadeddata', 30000); v.src = url; Promise.resolve(v.play()).then(() => v.pause(), () => {}); await there; v.pause();   // (some phones load nothing until it is told to play)
    const len = Math.min(v.duration || 0, longest), look = sheet(w, h), frames = [], began = performance.now(); let gap = 1 / fps;   // (a slow device takes fewer looks rather than minutes: after a few of them the gap is set so that the whole clip takes about ten seconds, but never so wide that a car could be lost between two looks)
    for (let t = 0; t < len - .05; t += gap) { if (frames.length === 6) gap = Math.max(gap, Math.min(.2, (performance.now() - began) / 6000 * len / 10)); const seeked = once('seeked', 20000); v.currentTime = t + .001; await seeked; frames.push({t, data: look(v)}); if (frames.length % 6 === 0) await new Promise(r => setTimeout(r, 0)); }
    return frames;
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
// In a worker of its own, so that neither the page nor the drawing holds it up; where that cannot be had, by stepping a <video>
async function apart(blob, o) {
  if (typeof VideoDecoder === 'undefined' || typeof Worker === 'undefined') return null; const buf = await blob.arrayBuffer(); if (!unpack(buf)) return null; let w = null;
  try { w = new Worker(import.meta.resolve ? import.meta.resolve('./clip.mjs') : new URL('./clip.mjs', import.meta.url), {type: 'module'}); return await within(new Promise((ok, no) => { w.onmessage = e => e.data.error ? no(new Error(e.data.error)) : ok(e.data.frames); w.onerror = () => no(new Error('no worker')); w.postMessage({buf, o}, [buf]); }), 40000); } catch (e) { console.info('The clip could not be decoded in one go (' + e.message + ')'); return null; } finally { if (w) w.terminate(); }
}
export async function readClip(blob, {w, h, fps, longest = 14}) { const o = {w, h, fps, longest}, frames = await apart(blob, o); return frames ? {frames, how: 'decoder'} : {frames: await step(blob, o), how: 'steps'}; }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope && /clip\.mjs/.test(self.location.pathname)) self.onmessage = async e => { try { const frames = await decode(e.data.buf, e.data.o); self.postMessage({frames}, frames ? frames.map(f => f.data.buffer) : []); } catch (err) { self.postMessage({error: String(err && err.message || err)}); } };
