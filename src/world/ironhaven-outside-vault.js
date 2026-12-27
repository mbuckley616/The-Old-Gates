/* Ironhaven, piece 9 (Session 3544): the Vault of the Tide's rock, its great door and the way out to it
   (docs/regions/ironhaven.md, place 5; the canon's name; water's great gate, of which only the outside is here).
   A rock in the Tidewater 100 m off the north shore, stepped back from a sheer north face; in that face a block of
   dark dressed stone with the door in it, four arches one inside the next and two leaves of green bronze, shut.
   Behind it is the dungeon (`ironhaven-rooms-vault.js`, Session 3619). The way out is old paving on a bank across the lake's bed, its top at `VAULT.way` (214.4 m):
   the lake stands between 213.8 and 216.2 (`tideAt`), so the way is DRY from four to eight, morning and evening, WADED
   either side of that, and SWUM (more than 1.25 m over it) from about ten to two, noon and midnight. A pair of
   marker stones stands every dozen metres along it, their heads 0.7 m over the highest water, so the way can be
   followed when it cannot be seen. The apron at the rock's foot is at the way's height and drowns with it; the door's
   sill is five steps up, over the highest water by 0.4 m */
import { rng } from '../core/util.js';
import { heightAt } from './land.js';
import { Mesher, SURF } from './kit.js';
import { TIDE } from './ironhaven.js';
import { ring, mass, floorIn, portal, nearFar, grow, face } from './ironhaven-outside-kit.js';

const HIGH = TIDE.mean + TIDE.half;
export const VAULT = {
  x: 470, z: 92, way: 214.4, sill: 216.6, top: 244, face: 76, near: 230,
  /* the way's line, shore to rock: three straights, a little out of true */
  line: [[452, -14], [457, 14], [465, 40], [470, 68.5]], half: 2.6,
  /* when it is dry (the hours either side of low water, at six and eighteen) and when it is swum */
  dry: [4, 8], swum: [10.1, 13.9],
};
const ROCK = [0x6a5b53, 0x5f524c, 0x74645b, 0x594d47], CAP = 0x8b7d72, ASHLAR = [0x3c444e, 0x434b55, 0x39414a], BRONZE = 0x3f7a69, BAND = 0x16201f, PAVE = 0x5d6468;

export function buildVault(g, zone) {
  const V = VAULT, N = new Mesher(35461), F = new Mesher(35462), R = rng('ironhaven:vault:rock'), bed = 203.5, wet = HIGH + 0.15;
  /* the rock: an apron the tide covers, then four steps back from the north face, each to an outline of its own */
  const tiers = [
    { c: [470, 91], r: [25, 23.5], n: 14, y: V.way, apron: true },
    { c: [470, 100], r: [21.5, 18], n: 18, y: 223 },
    { c: [471.5, 97.2], r: [17, 14.5], n: 16, y: 231 },
    { c: [469, 96], r: [12, 10.5], n: 13, y: 238 },
    { c: [471, 95], r: [7, 6], n: 10, y: V.top },
  ];
  let below = bed;
  tiers.forEach((t, i) => {
    const pts = ring(R, t.c[0], t.c[1], t.r[0], t.r[1], t.n, t.apron ? 0.04 : 0.09), foot = t.apron ? 0.3 : 0.7;
    for (const X of [N, F]) { X.ink(ROCK[i % ROCK.length], SURF.plaster, 0.2); mass(X, R, X === N ? pts : pts.filter((_, k) => k % 2 === 0), below - (i ? 1.5 : 0), t.y, { bands: X === N ? (t.apron ? 2 : 4) : 1, wet, foot, rough: t.apron ? 0.1 : 0.32, cap: t.apron ? PAVE : CAP, capSurf: t.apron ? SURF.slab : SURF.plaster }); }
    zone.prism(grow(pts, foot / 2), -1e9, t.y - 0.45); floorIn(zone, pts, t.y); below = t.y;
  });
  /* fallen rock on the apron and the ledges: lumps, each solid to its own outline */
  const Rl = rng('ironhaven:vault:lumps');
  for (const [x, z, r, y0, h] of [[456.2, 81, 5.2, V.way, 5.4], [457, 82, 4.1, 219.8, 4.6], [457.6, 83, 3.0, 224.4, 3.4], [483.8, 81.5, 5.4, V.way, 6.6], [483.2, 82.5, 4.3, 221, 5.2], [482.8, 83.6, 3.1, 226.2, 4.2], [450.5, 76.5, 2.3, V.way, 2.2], [490.5, 76, 2.6, V.way, 2.7], [449, 97, 2.2, V.way, 2.2], [492, 100, 2.4, V.way, 1.9], [470, 111.5, 2.6, V.way, 2.3], [455.5, 88, 2.1, 223, 2.0], [486, 90, 1.8, 223, 1.7], [479, 106, 2.0, 223, 2.2], [461, 100, 1.7, 231, 1.6]]) {
    const pts = ring(Rl, x, z, r, r * Rl.range(0.78, 0.98), 9, 0.13);
    for (const X of [N, F]) { X.ink(ROCK[Math.floor(Rl() * 4)], SURF.plaster, 0.2); mass(X, Rl, pts, y0 - 0.6, y0 + h, { bands: X === N ? 2 : 1, wet, foot: 0.5, rough: 0.28, cap: CAP }); }
    zone.prism(grow(pts, 0.25), -1e9, y0 + h - 0.45); floorIn(zone, pts, y0 + h);
  }
  /* the block the door is cut in: dressed stone from the apron to its own level top, a band under its head */
  const half = 9.5, zf = V.face, deep = 17, topY = 234.5, a0 = 5.4, spring = 6.6, sill = V.sill, n = 4, da = 0.65, dd = 0.6;
  for (const X of [N, F]) {
    X.ink(ASHLAR[0], SURF.slab, 0.1);
    /* its sides, back and top; its face is left open where the arches are */
    X.box(470, (bed + topY) / 2, zf + n * dd + (deep - n * dd) / 2, half, (topY - bed) / 2, (deep - n * dd) / 2, 0, 0.7);
    for (const sx of [-1, 1]) X.box(470 + sx * (half + a0) / 2, (bed + topY) / 2, zf + n * dd / 2, (half - a0) / 2, (topY - bed) / 2, n * dd / 2, 0, 0.7);
    X.box(470, (sill + spring + a0 * 0.99 + topY) / 2, zf + n * dd / 2, a0, (topY - sill - spring - a0 * 0.99) / 2, n * dd / 2, 0, 1);
    X.ink(ASHLAR[1], SURF.slab, 0.08).box(470, topY - 1.6, zf - 0.25, half + 0.3, 0.5, 0.3, 0, 1).box(470, topY + 0.25, zf + deep / 2 - 0.1, half + 0.35, 0.25, deep / 2 + 0.3, 0, 1);
  }
  /* the stone between the outermost arch and the block's square opening over it */
  for (const X of [N, F]) { X.ink(ASHLAR[0], SURF.slab, 0.1); const S = X === N ? 10 : 5; for (let i = 0; i < S; i++) { const t0 = Math.PI * i / S, t1 = Math.PI * (i + 1) / S, e = (t) => [470 + Math.cos(t) * a0, sill + spring + Math.sin(t) * a0, zf], u = (t) => [470 + Math.cos(t) * a0, sill + spring + a0, zf]; face(X, u(t1), u(t0), e(t0), e(t1)); } }
  zone.floor(470, zf + deep / 2, half + 0.3, deep / 2 + 0.3, 0, topY + 0.5);
  zone.box(470, zf + deep / 2 + n * dd / 2, half, deep / 2 - n * dd / 2, 0, -1e9, topY + 0.05);
  const o = { at: [470, sill, zf], yaw: 0, a0, spring, n, da, dd, half, top: topY + 0.05, stone: ASHLAR, surf: SURF.slab, leaf: BRONZE, leafSurf: SURF.plain, band: BAND, bands: [0.12, 0.42, 0.72, 1.0], bandH: 0.28, ringY: 3.2, ringR: 0.55 };
  portal(N, zone, o); portal(F, null, { ...o, seg: 6 });
  /* the steps down from the sill into the water: five, the lowest at the apron */
  for (let i = 0; i < 5; i++) {
    const y = V.way + (sill - V.way) * (i + 1) / 5, z0 = zf - 4.5 + i * 0.9, hx = 7.2 - i * 0.15;
    for (const X of [N, F]) X.ink(ASHLAR[(i + 1) % 3], SURF.slab, 0.1).box(470, (V.way + y) / 2, (z0 + zf) / 2, hx, (y - V.way) / 2, (zf - z0) / 2, 0, y < wet ? 0.6 : 0.85, 2);
    zone.floor(470, (z0 + zf) / 2 + 0.01, hx, (zf - z0) / 2 + 0.01, 0, y); zone.box(470, (z0 + zf) / 2, hx, (zf - z0) / 2, 0, -1e9, y - 0.45);
  }
  /* and the sill inside the arches, to the door's foot */
  for (const X of [N, F]) X.ink(ASHLAR[2], SURF.slab, 0.1).box(470, sill - 0.2, zf + n * dd / 2, a0, 0.2, n * dd / 2, 0, 0.9, 2);
  zone.floor(470, zf + n * dd / 2, a0, n * dd / 2 + 0.3, 0, sill);
  /* the way: a bank on the lake's bed with old paving on it, level at `way` */
  const W = V.line, Rw = rng('ironhaven:vault:way');
  /* a swimmer may climb out here, at any water (actors/player.js; Session 3761): on to the apron, and on to the way for its whole length */
  zone.landings = [{ x: 470, z: 88, r: 32 }, { x: 465, z: 40, r: 18 }, { x: 460, z: 24, r: 18 }, { x: 454, z: 0, r: 18 }];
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
  const lod = nearFar(g, 'ironhaven:vault', [V.x, 222, 80], N.mesh('ironhaven:vault:near'), F.mesh('ironhaven:vault:far'), V.near);
  return { lod };
}
