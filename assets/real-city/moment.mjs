// Real city: which moment is shown. Usually now; it can be moved to another time of today, to another weather, or to the turn of the year. Time runs on from wherever it is put. Pure.
import {clockIn} from '../town2/sun.mjs';
export const SKIES = {
  clear: {cloud: .08, rain: 0, fog: 0, snow: false, lying: false, text: 'clear'}, rain: {cloud: 1, rain: .8, fog: 0, snow: false, lying: false, text: 'rain'},
  fog: {cloud: .9, rain: 0, fog: 1, snow: false, lying: false, text: 'fog'}, snow: {cloud: 1, rain: .8, fog: 0, snow: true, lying: true, text: 'snow'}
};
export const DAY = 1440, EVE = 28;   // the year turns this many seconds after one gets there (the bells begin 25 s before the hour)
// the moment at which the clock of a place shows this minute of the day that t lies in
export function atMinute(tz, t, minute) { const c = clockIn(tz, new Date(t)); let u = t + (minute / 60 - c.hour) * 36e5; const d = clockIn(tz, new Date(u)), off = (d.dayNo - c.dayNo) * 24 + d.hour - minute / 60; if (Math.abs(off) > .01) u -= off * 36e5; return u; }   // (the second look is for the two days on which the clocks change)
export function newYear(tz, t) { const y = new Date(clockIn(tz, new Date(t)).dayNo * 864e5).getUTCFullYear() + 1, u = Date.UTC(y, 0, 1); return u - clockIn(tz, new Date(u)).offset * 36e5; }
export function createMoment(tz, real) {
  let set = null, sky = '', year = 0; const now = () => set ? new Date(set.t + (+real() - set.at)) : real(), put = t => { set = {t, at: +real()}; };
  return {now, real, get away() { return !!set || !!sky; }, get moved() { return !!set; }, get sky() { return sky; }, get weather() { return sky ? SKIES[sky] : null; }, get year() { return year ? new Date(year + 432e5).getUTCFullYear() : 0; }, get since() { return year ? (now() - year) / 1000 : null; },
    minute(m) { year = 0; put(atMinute(tz, +real(), Math.max(0, Math.min(DAY - 1, m)))); }, weathers(k) { sky = SKIES[k] ? k : ''; }, eve() { year = newYear(tz, +real()); put(year - EVE * 1000); sky = 'clear'; }, clear() { set = null; sky = ''; year = 0; }};
}
