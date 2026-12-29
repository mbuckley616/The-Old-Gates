// Stone's places, heard (mark-stones-beacon.js plays them; Session 4099).
import { KIT } from '../core/audio.js';

const { def, hiss, tone, j } = KIT;
/* the wind off the range, building: a second and a half of a note that climbs, and then it is on you */
def('beacon_gust', 3.4, 0.6, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 210 * p * j(), to: 760 * p, q: 3.2, dur: 1.7, a: 1.45, hump: 1, vol: 0.85 }); hiss(v, t + 0.3, { buf: 'pink', f: 520 * p, to: 1500 * p, q: 7, dur: 1.5, a: 1.25, hump: 1, vol: 0.34 }); hiss(v, t + 1.45, { buf: 'brown', f: 480 * p, to: 260 * p, q: 0.7, dur: 1.7, a: 0.16, hump: 1, vol: 1.5 }); hiss(v, t + 1.5, { buf: 'pink', f: 1100 * p * j(), to: 620 * p, q: 2, dur: 1.5, a: 0.12, hump: 1, vol: 0.5 }); });
/* the basket's chain, knocking on it */
def('beacon_chain', 0.5, 0.25, (v, t, p) => { for (const [d, f] of [[0, 1900], [0.09, 2350], [0.21, 1700]]) tone(v, t + d, { type: 'triangle', f: f * p * j(), dur: 0.12, a: 0.001, vol: 0.12 }); });
