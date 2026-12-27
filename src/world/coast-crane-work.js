// The river quays' three cranes at work (Session 3770): one round of it, read off the clock, for the arm that is drawn
// (coast-river-cranes.js) and for what is heard of it (coast-sounds.js), so that the pawl clicks while a load goes up and the
// post groans as it comes round. Nothing of it is saved and nobody can be hit by it. Every number a first guess.
import { smooth } from '../core/util.js';
import { U } from '../render/shared.js';

export const SHIFT = [6.6, 18.2];   /* the hours they work */
const ROUND = [44, 51, 47], WAY = [0.62, -0.7, 0.66], HIGH = 4.2;
const now = { up: 0, turn: 0, rising: false, turning: false };
/* the crane `i`: how far its load is off its lowest (metres), how far the arm has come round (radians) */
export function craneWork(i, hour) {
  if (hour < SHIFT[0] || hour > SHIFT[1]) { now.up = now.turn = 0; now.rising = now.turning = false; return now; }
  const t = (U.uTime.value + i * 17) % ROUND[i], s = (a, b) => smooth(a, b, t);
  now.up = HIGH * (s(1, 9) - s(15, 21) + s(25, 33) - s(38, 43)); now.turn = WAY[i] * (s(8.5, 15.5) - s(32.5, 39));
  now.rising = (t > 1.5 && t < 8.5) || (t > 25.5 && t < 32.5); now.turning = (t > 8.5 && t < 15.5) || (t > 32.5 && t < 39); return now;
}
