/* The hall of the gate of stone (Session 4091): where to go next, with nothing said. Of the three weights one at a time is awake: the writing round it burns and the others' is a cold cut. And a line of the same writing lies in the floor from where one
   has just come to where it hangs, with light running along it that way.
   One who has done nothing for a minute (`LOST`) is called: the writing on the thing nearest its end swells and falls, and a low note comes from it. Nothing turns their view. */
import { G } from '../game/ctx.js';
import { Runes, ownLight } from './mark-loch-stone.js';
import { ribbon, Light } from './mark-gatehall-block.js';
import { heard } from './mark-gatehall-first.js';
import { UP, MID, LOW, NORTH, WAY } from './mark-gatehall-plan.js';

export const LOST = 60;
const W = WAY.up + UP;
/* each in stretches: a stair between two of them is its own way */
export const ROUTES = [
  [[[0, W, 142.5], [0, W, 134.3]], [[0, UP, 130.2], [0, UP, 127.6], [87.2, UP, 127.6], [87.2, UP, 73.8]]],
  [[[81, MID, 68], [88, MID, 68], [88, MID, 97.5], [-88, MID, 97.5], [-88, MID, 68], [-80.3, MID, 68]]],
  [[[-80.4, LOW, 68], [-90.2, LOW, 68], [-90.2, LOW, 75.6]], [[-90.2, 0, 112.6], [-90.2, 0, 115], [-81, 0, 115], [-81, 0, -52], [-73, 0, -62], [-73, 0, -100.2], [-68.4, 0, -100.2]], [[-24.6, 24, -100.2], [-15.4, 24, -100.2]], [[30.4, NORTH, -97], [60, NORTH, -97], [60, NORTH, -84.9]]],
];
export class Guide {
  constructor(weights, g) { this.weights = weights; this.g = g; this.idle = 0; this.sum = -1; this.lines = []; }
  build() { ROUTES.forEach((route) => { const R = new Runes(), L = ownLight(0.1, 3.2, 26); let s = 0; for (const pts of route) s = ribbon(R, pts.map(([x, y, z]) => [x, y + 0.035, z]), 0.3, 0.6, s) + 4; this.g.add(R.mesh('mark:gatehall:way', L)); this.lines.push(L); }); }
  /* `n`: which is next, 0 to 2, or 3 when there is none; `done`: a number that is another whenever anything has been done; `at`: the thing to do nearest its end; `moving`: a weight is going */
  step(dt, n, done, at, moving, now) {
    if (done !== this.sum || moving) { this.sum = done; this.idle = 0; } else this.idle += dt; const lost = this.idle > LOST && at, k = now ? 1 : Math.min(1, dt * 1.6); Light.pulse += (+!!lost - Light.pulse) * Math.min(1, dt * 1.5);
    this.lines.forEach((L, i) => { L.uK.value += ((i === n && !moving ? 0.9 + 0.4 * Light.pulse : 0.1) - L.uK.value) * k; L.uGo.value.y = i === n && !moving ? 2.4 : 0; });
    this.weights.forEach((w, i) => { const u = w.light.uK; u.value += ((i === n ? 2.0 + 0.2 * Math.sin(G.t * 1.1) : i < n ? 0.75 : 0.16) - u.value) * k; });
    if (lost) { this.call = (this.call === undefined ? 0 : this.call) - dt; if (this.call <= 0) { this.call = 5.5; heard('giant_hum', at, 0.75, 1.25); } } else this.call = 0;
  }
}

