// Real city: what goes up over the river when the year turns, and when. Pure; fireworks.mjs draws it.
import {mulberry} from './traffic.mjs';
export const LONG = 480, RISE = 1.4;
const SETS = [['#ffd38a', '#fff1d6'], ['#ff3b4e', '#ffffff', '#3f7bff'], ['#46ff9a', '#ffe36b'], ['#c86bff', '#5fd0ff'], ['#ff8a2b', '#ffd38a'], ['#ff5fa8', '#ffffff']];
// spots: [x, z, height]; returns [{t, x, y, z, r, kind, colour}], t in seconds after midnight, in order. kind: 0 ball, 1 willow, 2 ring, 3 crackle
export function script(spots, seed = 7) {
  const rnd = mulberry(seed), out = []; let t = 0; while (t < LONG) {
    const act = Math.floor(t / 24), set = SETS[act % SETS.length], end = t > LONG - 45, big = t < 14 || end, kind = big ? (rnd() < .4 ? 1 : rnd() < .5 ? 3 : 0) : [0, 1, 2, 3, 0][Math.floor(rnd() * 5)], colour = kind === 1 ? '#ffcf7a' : set[Math.floor(rnd() * set.length)], all = big ? rnd() < .5 : rnd() < .3, high = .75 + rnd() * .5, r = (kind === 1 ? 74 : 56) * (.7 + rnd() * .6);
    for (const [x, z, h] of all ? spots : [spots[Math.floor(rnd() * spots.length)]]) out.push({t: t + (all ? rnd() * .12 : 0), x: x + (rnd() - .5) * 26, y: h * high, z: z + (rnd() - .5) * 26, r, kind, colour});
    t += big ? .25 + rnd() * .45 : .3 + rnd() * .9 + (rnd() < .05 ? 2 : 0);
  } return out.sort((a, b) => a.t - b.t);
}
