/* The basins, every measured number (Session 3722; the Gilded Coast's piece 7). Metres in the region's own x and z, north -z,
   the sea at 0. Only `coast-basins*.js` reads this.
   A block of the quarter lies between two canals: a quay, a row of houses facing the water, a row behind it facing the street,
   the street of `STREETS`, and the same again. The canals of coast-plan.js are cut square here, and the bluff under the old
   town is built up in two terraces with a stair: `y` below is that ground */
import { smooth, lerp } from '../core/util.js';
import { cityS } from './coast-plan.js';

export const Q = 3, TOP = 3.06, BED = -3.4;                  // the quays' land, their stone's top, the canals' bed
/* the water, each edge even: the land is a grid of 2 m */
export const WATER = { c1: [504, 720, 54, 70], c2: [504, 720, 128, 144], c3: [504, 720, 202, 218], cross: [504, 520, 54, 218], pool: [586, 618, 144, 166], vault: [576, 584, 190, 202] };
export const MID = { c1: 62, c2: 136, c3: 210, cross: 512 };
/* the quay's edge toward the river and the sea, from the west round to the south */
export const SHORE = [[482, -11], [510, -9], [540, -3], [570, 4], [600, 11], [630, 18], [643, 22], [651, 36], [656, 54], [659, 70], [662, 92], [663, 128], [663, 144], [664, 202], [664, 218], [665, 250], [665, 286]];
export const WALK = 7.6;                                      // the sea walk's stone, inland of that edge
/* the terraces under the old town: the wall's face, the ground it holds, x where its level ends */
export const TERRACE = { low: { x: 493, y: 12, x0: 488 }, high: { x: 487, y: 22, x0: 482 }, top: { x: 482.1, y: 32.6 }, z0: -2, z1: 286, bastion: 26, ramp: [238, 256] };
export const RAMP = { z: 246.5, half: 8, x0: 480, x1: 524 };

/* metres outside a box, under 0 inside it */
const boxD = (x, z, b) => Math.max(b[0] - x, x - b[1], b[2] - z, z - b[3]);
/* metres from the quay's edge: over 0 on the land's side */
export function shoreD(x, z) {
  let b = 1e9, side = 1;
  for (let i = 1; i < SHORE.length; i++) { const p = SHORE[i - 1], q = SHORE[i], dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz); if (d < b - 1e-9) { b = d; side = dx * (z - p[1]) - dz * (x - p[0]) >= 0 ? 1 : -1; } }
  return b * side;
}
export const rampY = (x) => cityS(x, RAMP.z);
export const BOX = [480, 700, -14, 290];
/* the ground: `h` is what piece 0 left there */
/* A wall's land leans two metres behind its face, and a body on a floor is held by land that climbs steeply within 0.6 m of
   its feet (actors/actor.js). So behind every face the land comes up to `DIP` short of the floor first, under the flags, and
   makes up the rest gently: `FLAG` is how far back the flags must reach */
export const DIP = 0.62, FLAG = 4.1;
export function ground(x, z, h) {
  if (x <= 480.01 || z <= -13.9 || z >= 289.9) return h;
  let y = Q; const T = TERRACE, r = Math.abs(z - RAMP.z);
  if (r <= RAMP.half) { const u = rampY(x); y = Math.max(Q, u); if (r > 6 && u > Q + 0.7 && x > 487) y -= DIP; }
  else if (x < 491 && z > T.z0 && z < T.z1 - 1) { const e = z < T.z0 + 3 || z > T.z1 - 3; y = z > T.bastion && x < 485 ? T.high.y - (x > 483 || z < T.bastion + 3 || e ? DIP : 0) : T.low.y - (x > 489 || e ? DIP : 0); }
  let w = 9; for (const k in WATER) { const d = boxD(x, z, WATER[k]); if (d < w) w = d; }
  if (w < 2) y = lerp(BED, y - DIP, smooth(0, 1.9, w)); else if (w < 3 && y <= Q) y = Q - DIP;
  const s = x > 634 || z < 40 ? shoreD(x, z) : 9; if (s < 2.9) y = Math.min(h, w <= 0 ? BED : -5); else if (s < 4.6 && y <= Q) y = Math.min(y, Q - DIP);
  /* south of the quarter the wall ends and the strand's own sand comes up to it */
  const k = Math.max(smooth(276, 289, z) * smooth(655, 662, x), x < 496 ? smooth(284, 289, z) : 0);
  return k > 0 ? lerp(y, h, k) : y;
}

/* the ways over: [x, z, which way it runs, kind]; `along` 'z' over a canal, 'x' over the cross one */
export const BRIDGES = [
  [540, 62, 'z', 'lift'], [580, 62, 'z', 'arch'], [624, 62, 'z', 'arch'], [540, 136, 'z', 'arch'], [580, 136, 'z', 'arch'], [624, 136, 'z', 'lift'],
  [540, 210, 'z', 'arch'], [580, 210, 'z', 'plank'], [624, 210, 'z', 'arch'], [512, 99, 'x', 'plank'], [512, 173, 'x', 'arch'],
];
/* the vault under the quay (the secret): its mouth is in the canal's wall, under a bridge */
export const VAULT = { x0: 576.4, x1: 583.6, z0: 190.4, z1: 202, mx: 580, half: 1.25, high: 1.35, spring: 0.7, crown: 2.5, ledge: 0.45, lz: 195.2 };
/* where houses may not stand: the lanes to the bridges, the pool, the lane over the vault */
export const LANE = 3.3;
