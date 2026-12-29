// The Mark's shore, in numbers alone (Session 4014; piece 12: world/mark-shore.js). x east, z south, y over the sea, metres. Nothing here asks for the land. First guesses, every one.
import { STACK, WHALE } from './mark-plan.js';
import { clamp, lerp, smooth } from '../core/util.js';

/* the whirl: its middle is the rock's. `r` its rim, `bed` where it stops falling, `deep` how far down that is */
export const WHIRL = { x: STACK.x, z: STACK.z, r: 58, bed: 17, deep: 12.4 };
/* the rock in it. One way winds up it, once round and sunwise: from `low`, which the sea covers everywhere but in a whirl, to its `top`. `a0`: the bearing it begins at (radians, east through south),
   `flat` and `end`: the shares of the round where it leaves the landing and where it is done; `wide`: how far out of the rock it stands, there and at the landing */
export const ROCK = { x: STACK.x, z: STACK.z, top: STACK.y, low: -11.5, a0: 2.55, flat: 0.17, end: 0.93, wide: [2.3, 4.6] };
const TAU = Math.PI * 2;
export const share = (a) => { const u = ((a - ROCK.a0) / TAU) % 1; return u < 0 ? u + 1 : u; };
export const bearing = (u) => ROCK.a0 + u * TAU;
export const STEPS = 6, HEAD = ROCK.top - 1.9;
export const wayY = (u) => lerp(ROCK.low, HEAD, clamp((u - ROCK.flat) / (ROCK.end - 0.026 - ROCK.flat), 0, 1));

/* the landing under the cliff: a shelf just over the sea, where whatever the whirl lets go of comes in; and the path from it up the cliff's face to the moor. [x, z, y] */
export const SHELF = { x: 853, z: -409, r: 11, y: 1.7 };
export const PATH = [[853, -404, 1.7], [859, -387, 8.5], [868.5, -371, 17], [875, -354, 26], [877.5, -336, 35], [880.5, -319, 43.5], [874.5, -302, 52], [875, -284, 60.5], [872, -266, 69], [871, -250, 77], [866, -238, 83.5], [856, -231, 88.5]];
export function onPath(x, z) { let b = null, d = 1e9; for (let i = 1; i < PATH.length; i++) { const A = PATH[i - 1], B = PATH[i], ex = B[0] - A[0], ez = B[1] - A[1], t = clamp(((x - A[0]) * ex + (z - A[1]) * ez) / (ex * ex + ez * ez), 0, 1), q = Math.hypot(x - A[0] - ex * t, z - A[1] - ez * t); if (q < d) { d = q; b = lerp(A[2], B[2], t); } } return { d, y: b }; }
/* the land's own pillar let down under the drawn one, the bed dug under the whirl, and the shelf and the path cut */
export const BOX = [832, 1000, -426, -224];
export function cut(x, z, h) {
  const r = Math.hypot(x - WHIRL.x, z - WHIRL.z); if (r < 24) h = Math.min(h, -29); if (h < 0) h = Math.min(h, lerp(-29, h, smooth(24, 54, r)));
  const s = Math.hypot(x - SHELF.x, z - SHELF.z), p = onPath(x, z), k = 1 - smooth(3.6, 6.4, p.d);
  if (s < SHELF.r + 7 && h < 30) h = lerp(h, SHELF.y, 1 - smooth(SHELF.r, SHELF.r + 7, s));
  return k > 0 ? lerp(h, p.y, k) : h;
}

/* the hall made of the whale: its own x along it, its head (and its door) to `yaw`. Half its length and width inside, and its floor */
export const HALL = { x: WHALE.x, z: WHALE.z, yaw: 0.08, hx: 19, hz: 5.6, y: 3.1 };
export const inHall = (lx, lz) => { const c = Math.cos(HALL.yaw), s = Math.sin(HALL.yaw); return [HALL.x + lx * c + lz * s, HALL.z - lx * s + lz * c]; };
