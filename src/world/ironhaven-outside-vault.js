/* Ironhaven, piece 9 (Session 3544): the way out to the Vault of the Tide (docs/regions/ironhaven.md, place 5; the canon's name),
   and at its end water's great gate, whose slit is the Vault's door (`ironhaven-greatgate-lake.js`; Session 3788: until then a rock
   with a bronze door in it stood there). Behind it is the dungeon (`ironhaven-rooms-vault.js`, Session 3619).
   The way out is old paving on a bank across the lake's bed, its top at `VAULT.way` (214.4 m):
   the lake stands between 213.8 and 216.2 (`tideAt`), so the way is DRY from four to eight, morning and evening, WADED
   either side of that, and SWUM (more than 1.25 m over it) from about ten to two, noon and midnight. A pair of
   marker stones stands every dozen metres along it, their heads 0.7 m over the highest water, so the way can be
   followed when it cannot be seen. The court at the gate's foot goes on under the lowest water in steps and up to the sill,
   which is over the highest by 0.4 m */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { TIDE } from './ironhaven.js';
import { nearFar } from './ironhaven-outside-kit.js';
import { GATE } from './ironhaven-greatgate-hill.js';
import { buildGate } from './ironhaven-greatgate-lake.js';

const HIGH = TIDE.mean + TIDE.half;
export const VAULT = {
  x: GATE.x, z: GATE.z, way: 214.4, sill: GATE.sill, near: 230,
  /* where one goes in, within the slit, and where one comes out of it, looking back at the city: [x, z, yaw] */
  spot: [GATE.x - GATE.n[0] * 5.2, GATE.z - GATE.n[1] * 5.2], out: [GATE.x - GATE.n[0] * 1.6, GATE.z - GATE.n[1] * 1.6, Math.atan2(-GATE.n[0], -GATE.n[1])],
  /* the way's line, shore to rock: three straights, a little out of true */
  line: [[452, -14], [457, 14], [465, 40], [470, 68.5]], half: 2.6,
  /* when it is dry (the hours either side of low water, at six and eighteen) and when it is swum */
  dry: [4, 8], swum: [10.1, 13.9],
};
const CAP = 0x8b7d72, PAVE = 0x5d6468;

export function* buildVault(g, zone) {
  const V = VAULT, N = new Mesher(35461), F = new Mesher(35462), gate = yield* buildGate(g, zone);
  /* the way: a bank on the lake's bed with old paving on it, level at `way` */
  const W = V.line, Rw = rng('ironhaven:vault:way');
  /* a swimmer may climb out here, at any water (actors/player.js; Session 3761): on to the gate's court and whatever lies about it, and on to the way for its whole length */
  zone.landings = [{ x: GATE.x, z: GATE.z, r: 78 }, { x: 465, z: 40, r: 18 }, { x: 460, z: 24, r: 18 }, { x: 454, z: 0, r: 18 }];
  for (let s = 0; s < W.length - 1; s++) {
    const a = W[s], b = W[s + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, yaw = Math.atan2(-uz, ux), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    zone.floor(mx, mz, L / 2 + 0.4, V.half, yaw, V.way); zone.box(mx, mz, L / 2 + 0.4, V.half, yaw, -1e9, V.way - 0.45);
    const lo = Math.min(heightAt(a[0], a[1]), heightAt(b[0], b[1])) - 1.5;
    for (const X of [N, F]) X.ink(0x33383b, SURF.plaster, 0.12).box(mx, (lo + V.way - 0.2) / 2, mz, L / 2 + 0.4, (V.way - 0.2 - lo) / 2, V.half - 0.15, yaw, 0.6, 1);
    F.ink(PAVE, SURF.slab, 0.1).box(mx, V.way - 0.1, mz, L / 2 + 0.4, 0.1, V.half, yaw, 0.6, 2);
    /* the slabs: each as wide as the way, a finger between, none quite square */
    let t = -0.4; while (t < L + 0.4) {
      const l = Math.min(Rw.range(1.9, 3.4), L + 0.4 - t), c = t + l / 2, sk = Rw.range(-0.05, 0.05);
      N.ink(Rw() < 0.3 ? 0x555c60 : PAVE, SURF.plaster, 0.14).box(a[0] + ux * c, V.way - 0.11, a[1] + uz * c, l / 2 - 0.04, 0.11, V.half - Rw.range(0, 0.12), yaw + sk, 0.6, 2); t += l;
    }
    /* marker stones, a pair every dozen metres: heads over the highest water */
    const m = Math.max(1, Math.round(L / 12));
    for (let i = 0; i < m; i++) for (const sd of [-1, 1]) {
      const c = L * (i + (s ? 0.5 : 0)) / m, x = a[0] + ux * c - uz * (V.half - 0.35) * sd, z = a[1] + uz * c + ux * (V.half - 0.35) * sd, h = HIGH + 0.7 + Rw.range(-0.1, 0.15) - V.way;
      for (const X of [N, F]) { X.ink(0x4a5055, SURF.plaster, 0.14).box(x, V.way + h / 2, z, 0.27, h / 2, 0.23, yaw + Rw.range(-0.2, 0.2), 0.6, X === F ? 2 : 0); }
      N.ink(CAP, SURF.plaster, 0.08).box(x, V.way + h + 0.04, z, 0.3, 0.05, 0.26, yaw, 1, 2);
      zone.circle(x, z, 0.3, V.way - 1, V.way + h);
    }
  }
  yield; const lod = nearFar(g, 'ironhaven:vault', [460, 216, 30], N.mesh('ironhaven:vault:near'), F.mesh('ironhaven:vault:far'), V.near);
  return { lod, gate };
}
