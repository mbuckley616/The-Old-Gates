// The broad water (Session 3386; backlog 1.14, his ask of 21 Dec 2026: rivers "substantially wider" that "clearly
// bisect a region so that swimming becomes more common, but is comparatively a lot slower").
/* An Dearg, west of where the road comes down to it, below its last rapid: for 270 m it lies broad in its valley, ninety
   metres from bank to bank and over a swimmer's head for seventy of them, and the upland west of the road is cut in two
   by it. The way round is the rapid at its head, a wade, or the road's crossing at its foot. In it a stack of rock stands
   `rock.top` metres out of the water with a chest on its crown: nothing swims up it, and the great jump or a glide off
   the north bank's hill lands there. On the far bank, a shelf over the water with an outlaws' camp on it, and their
   chest. The land of it (the channel, the stack, the shelf) is cut in world/deepwood.js from the numbers here; what
   stands on it is made here. Every number is a first guess, and the name is a plain draft */
import { smooth, fbm, rng } from '../core/util.js';
import { heightAt } from './land.js';
import { SURF } from './kit.js';
import { reachAt } from './droichead.js';

export const MERE = {
  /* along the river, by x: where it begins to widen, is full, begins to close and is the river again */
  from: -405, full: -345, ebb: -195, to: -135,
  half: 45, deep: 3.4, wander: 0.16,          // half its width, its depth in the middle, how far its shore wanders
  berm: 26,                                   // the bank is held over the water this far back from it
  rock: { x: -266, z: -175, r: 4.6, top: 7 }, // the stack: its crown's radius and height over the water
  /* the shelf on the north bank: its middle along the river, half its length, where it begins and ends back from the water */
  shelf: { x: -285, half: 34, ramp: 26, s0: 8, s1: 36 },
  camp: { x: -285, z: -243 },
  name: 'The Broad Water',
};
/* 0..1, how much of the broad water there is at x; and half the water's width where it is full, its shore wandering */
/* and east of it, the reach the bridge of Droichead spans: as broad, as deep, to be swum (world/droichead.js; Session 3425) */
export const mereAt = (x) => Math.max(smooth(MERE.from, MERE.full, x) * smooth(MERE.to, MERE.ebb, x), reachAt(x));
export const mereHalf = (x, z) => MERE.half * (1 + fbm(x * 0.011, z * 0.011, 2, 253) * MERE.wander);
/* how much of the north bank's shelf there is at x */
export const shelfAt = (x) => smooth(MERE.shelf.half + MERE.shelf.ramp, MERE.shelf.half, Math.abs(x - MERE.shelf.x));
/* the stack's height at a place, given the water's level there; under the ground everywhere else */
export function stackAt(x, z, level) {
  const R = MERE.rock, r = Math.hypot(x - R.x, z - R.z); if (r > R.r + 6) return -1e9;
  const out = Math.max(0, r * (1 + fbm(x * 0.21, z * 0.21, 2, 277) * 0.18) - R.r);
  return level + R.top + fbm(x * 0.5, z * 0.5, 2, 279) * 0.12 - out * 5.5 - out * out * 0.5;
}

export const CHESTS = [
  // on the stack's crown
  { id: 'dw-mere-rock', x: MERE.rock.x + 0.6, z: MERE.rock.z - 1.2, yaw: 0, reach: 3 },
  // the outlaws', at the back of their camp
  { id: 'dw-mere-camp', x: MERE.camp.x + 3.4, z: MERE.camp.z - 4.6, yaw: 0.3, reach: 2 },
];
/* three outlaws about their fire, the one with the bow at the back */
export const FOES = [
  { id: 'dw-mere:0', kind: 'bandit', x: MERE.camp.x - 2.6, z: MERE.camp.z + 1.4, yaw: Math.PI },
  { id: 'dw-mere:1', kind: 'bandit', x: MERE.camp.x + 2.8, z: MERE.camp.z + 0.6, yaw: Math.PI, shield: true, weapon: 'sword' },
  { id: 'dw-mere:2', kind: 'archer', x: MERE.camp.x - 0.4, z: MERE.camp.z - 3.4, yaw: Math.PI },
];

/* what stands there: the camp (a fire in a ring of stones, two lean-tos of hide on poles with their backs to the wood,
   a few crates) and boulders about the stack's foot and along the near shore. `boulder` is the Deepwood's own */
export function buildMere(M, zone, boulder, level, fires) {
  const C = MERE.camp, R = rng('dw-mere');
  { const x = C.x, z = C.z, y = heightAt(x, z);
    M.at(x, y, z); M.ink(0x5a564e, SURF.stone);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.14, 0.12, 0.11, a); }
    M.ink(0x2a1a10, SURF.wood).log(0, 0.16, 0, 0.07, 0.45, 6, 0.5).log(0, 0.2, 0, 0.07, 0.45, 6, 2.1).log(0, 0.24, 0, 0.06, 0.4, 6, 3.6);
    M.ink(0xff8030, SURF.ember, 0).box(0, 0.1, 0, 0.3, 0.06, 0.3, 0.4, 1);
    fires.push({ x, y: y + 0.25, z, r: 1 }); zone.circle(x, z, 0.6, y - 1, y + 0.5); }
  for (const [dx, dz, yaw] of [[-4.6, -3.2, 0.5], [4.8, -1.6, -0.75]]) {
    const x = C.x + dx, z = C.z + dz, y = heightAt(x, z) - 0.05, c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c];   // across, up, and forward (toward the fire)
    M.at(0, 0, 0, 0); M.ink(0x4a3524, SURF.wood, 0.1);
    for (const u of [-1.5, 1.5]) { const p = P(u, 0.95, 1.0); M.box(p[0], p[1], p[2], 0.05, 0.95, 0.05, yaw); }
    { const p = P(0, 1.9, 1.0); M.log(p[0], p[1], p[2], 0.05, 1.7, 6, yaw + Math.PI / 2); }
    M.ink(0x7a6a4c, SURF.cloth, 0.08).cloth(P(-1.6, 1.92, 1.05), P(1.6, 1.92, 1.05), P(1.7, 0.02, -1.3), P(-1.7, 0.02, -1.3), 0.4);
    M.ink(0x5d4a33, SURF.cloth, 0.08); { const p = P(0, 0.07, 0); M.box(p[0], p[1], p[2], 0.9, 0.06, 0.45, yaw); }   // a bedroll under it
  }
  M.at(0, 0, 0, 0);
  for (const [dx, dz, s, yaw] of [[5.6, -4.8, 0.42, 0.2], [6.5, -4.3, 0.34, 0.9], [-1.8, -5.4, 0.38, 0.4]]) {
    const x = C.x + dx, z = C.z + dz, y = heightAt(x, z);
    M.ink(0x6b4f33, SURF.wood, 0.1).box(x, y + s - 0.04, z, s, s, s, yaw); zone.circle(x, z, s * 1.1, y - 1, y + s * 2);
  }
  // rock fallen from the stack about its foot, half in the water
  const K = MERE.rock;
  for (let i = 0; i < 9; i++) {
    const a = (i + R.range(-0.3, 0.3)) / 9 * 6.283, r = K.r + R.range(1.6, 4.2), x = K.x + Math.sin(a) * r, z = K.z + Math.cos(a) * r, s = R.range(0.7, 1.7);
    boulder(M, R, x, Math.max(heightAt(x, z), level - s * 0.5) + s * 0.1, z, s);
  }
  // and on the crown's rim and down its sides, so that it does not end as a drawn line or stand as a cut block
  for (let i = 0; i < 11; i++) {
    const a = 1.75 + i * 0.5 + R.range(-0.15, 0.15), x = K.x + Math.sin(a) * (K.r - 0.2), z = K.z + Math.cos(a) * (K.r - 0.2), s = R.range(0.45, 0.95);
    boulder(M, R, x, heightAt(x, z) - s * 0.2, z, s);
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + R.range(-0.2, 0.2), r = K.r + R.range(0.3, 1.2), x = K.x + Math.sin(a) * r, z = K.z + Math.cos(a) * r, s = R.range(0.8, 1.4);
    boulder(M, R, x, Math.max(heightAt(x, z) - s * 0.55, level - 0.3), z, s);   // sunk in the face where it stands, never hung off it
  }
}
