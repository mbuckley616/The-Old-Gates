// What keeps the Deepwood off its road (Session 3402; backlog 1.14, whose aim is something to fight within about 150 m
// of anywhere off the road. Session 3394's twelve packs reached a quarter of that ground).
/* Thirty-five more packs, bands and standing things, placed by the land: wolves in the close wood and the wooded hills,
   boars on the open farmland and by water, deer on the open ground between, outlaws where the road is near. Three of
   them keep a place that is built here, from pieces the game has, and do not roam:
     the lookout   on the upland east of the road, between the scarp and An Dearg: a rock with an archer on it, two
                   blades at its foot, their fire and a lean-to;
     the wallow    by the brook below the scarp falls: churned mud, a fallen trunk, three boars;
     the den       in the close wood of the north-west (it was first put where Session 3403's hunters' lookout came to stand): a bank of rock with a black mouth under it, bones before
                   it, two wolves and a big dark one.
   A pack whose `route` is one point keeps that place (world/layout.js, `roamAt`: a round of one point stands still), is
   whole again when you are 120 m off as every pack is, and its first carries what the tier gives. The rest walk rounds
   of two, three or four points, a leg of 40 to 170 m, so no two are in step. Every point and leg was found by a script
   (thrown away) on ground that is dry, level and clear of trunks, 55 m from the road, 190 m from the pass and the road's
   first stretch in from it, 150 m from where a traveller arrives and from the camp on the broad water, 130 m from the
   scarp falls, 110 m from every jump-in, 100 m from where the map's places will stand, and 185 m from every other
   pack's round. The `jumps` suite checks the ground under all of them at four hours. Every number is a first guess */
import { rng, smooth } from '../core/util.js';
import { heightAt } from './land.js';
import { SURF } from './kit.js';
import { denAt, woodBare, WOODDEN } from './woodden.js';   /* the den's inside, and where its three are by the hour (Session 3522) */

export const CAMPS = {
  /* `bare`: where the ground is trodden to earth and no grass grows, [east, south, radius] from its middle */
  lookout: { x: 159, z: -146, clear: 9, rock: 1.75, top: 2.0, bare: [[0, 0, 3.2], [1.2, 5.2, 2.6], [5.2, 3.6, 2.4]] },
  wallow: { x: 308, z: 210, clear: 8, bare: [[0, 0, 5.6]] },
  den: { x: -703, z: -735, clear: 9, bare: [] /* its trodden ground is earth, painted beside the others' (world/deepwood.js; Session 3522): it was [[0, -2.4, 4.4]], bare stone */ },
  /* the mound behind the den's bank and the cave under it (world/woodden.js; Session 3522): no tree through either, and the cave's floor bare */
  denback: { x: -706.5, z: -749.5, clear: 11.5, bare: woodBare(-706.5, -749.5) },
  /* the ground before the troll's lair (world/lair.js; Session 3436), which stands west of it: the forecourt, the cave's own floor, and the trampled way east */
  lair: { x: -817, z: -600, clear: 11, bare: [[0, 0, 9.5], [-13, 0, 5.5], [-19, 0, 5.5], [-27, 0, 10], [-36, 0, 15], [-45, 0, 10], [12, 0.6, 3.8], [17, 1.6, 3.6], [22, 2.2, 3.5], [27, 1.8, 3.6], [32, 0.6, 3.5], [37, -0.6, 3.4], [42, -1.2, 3.3], [47, -1.4, 3.1], [52, -0.8, 2.9]] },
};
/* how much of the wood is left standing at a place: none on a camp, all of it a few metres out (world/deepwood.js, `forest`) */
export function campClear(x, z) {
  let f = 1;
  for (const k in CAMPS) { const c = CAMPS[k], dx = x - c.x, dz = z - c.z; if (Math.abs(dx) < 20 && Math.abs(dz) < 20) f *= smooth(c.clear, c.clear + 7, Math.hypot(dx, dz)); }
  return f;
}

export const PACKS = [
  // the three that keep a place. `stay`: the first stays where it is put (the archer, on the rock)
  { id: 'den', who: ['alpha', 'wolf', 'wolf'], route: [[CAMPS.den.x, CAMPS.den.z], WOODDEN.out[0], WOODDEN.out[2]], at: denAt /* in the den or out of it by the hour, and not on a round (world/woodden.js; Session 3522): the round is where they go, for the trees to keep off */ },
  { id: 'lookout', who: ['archer', 'bandit', 'bandit'], route: [[CAMPS.lookout.x, CAMPS.lookout.z]], stay: true },
  { id: 'wallow', kind: 'boar', n: 3, route: [[CAMPS.wallow.x, CAMPS.wallow.z]] },
  // the close wood north of An Dearg, tier 3
  { id: 'northedge', kind: 'wolf', n: 3, route: [[-62, -877], [-37, -845], [-74, -824], [-146, -871]] },
  { id: 'westwood', kind: 'wolf', n: 3, route: [[-844, -465], [-764, -481], [-760, -415], [-819, -392]] },
  { id: 'ridgewood', who: ['alpha', 'wolf'], route: [[739, -578], [745, -636]] },
  { id: 'poachers', who: ['bandit', 'archer', 'bandit'], route: [[-325, -586], [-319, -544], [-276, -595]] },
  { id: 'northroad', who: ['bandit', 'archer'], route: [[182, -894], [219, -827], [136, -841], [182, -823]] },
  { id: 'grisewood', kind: 'wolf', n: 3, route: [[765, -854], [777, -912], [801, -882]] },
  { id: 'stonewood', who: ['alpha', 'wolf', 'wolf'], route: [[-614, -919], [-629, -874]] },
  { id: 'cornerwood', kind: 'wolf', n: 2, route: [[-894, -775], [-879, -853], [-909, -813], [-859, -754]] },
  // the upland and the wooded hills, tier 2
  { id: 'scarpwood', kind: 'wolf', n: 2, route: [[-146, 11], [-177, 76], [-132, 122]] },
  { id: 'westhill', kind: 'wolf', n: 2, route: [[-874, -75], [-863, -24], [-895, -111]] },
  { id: 'westslope', kind: 'wolf', n: 3, route: [[-873, 374], [-845, 329], [-833, 410]] },
  { id: 'easthill', kind: 'wolf', n: 2, route: [[922, -293], [906, -257]] },
  { id: 'southwood', kind: 'wolf', n: 2, route: [[-126, 876], [-109, 911], [-22, 919]] },
  { id: 'eastmeadow', kind: 'deer', n: 3, route: [[761, 22], [785, -37]] },
  // by water: An Dearg above the broad water and below the wood, the brook south of where Hearthwick will stand
  { id: 'headwater', kind: 'boar', n: 2, route: [[-775, -274]] },
  { id: 'eastwater', kind: 'boar', n: 2, route: [[497, -437], [393, -396]] },
  { id: 'brookwood', kind: 'boar', n: 2, route: [[261, 591]] },
  { id: 'southbrook', kind: 'boar', n: 2, route: [[210, 863], [224, 794], [167, 777]] },
  // the open farmland
  { id: 'farwest', kind: 'boar', n: 2, route: [[-607, 428], [-631, 350]] },
  { id: 'scarpfoot', kind: 'boar', n: 3, route: [[600, 140], [667, 109], [618, 94]] },   // east of the scarp's rising air and its crag (Session 3395), which came to stand where this round was first laid
  { id: 'oldboar', kind: 'boar', n: 1, route: [[-731, 161], [-747, 224]] },
  { id: 'midfields', kind: 'boar', n: 3, route: [[-412, 92], [-420, 42], [-367, 100], [-381, 169]] },
  { id: 'lowfields', kind: 'boar', n: 2, route: [[-246, 538]] },
  { id: 'easthedge', kind: 'boar', n: 2, route: [[762, 540], [663, 550]] },
  { id: 'westhedge', kind: 'boar', n: 2, route: [[-846, 638], [-795, 672], [-780, 727], [-764, 649]] },
  { id: 'southedge', kind: 'boar', n: 3, route: [[445, 927], [397, 880], [455, 881]] },
  { id: 'southeast', kind: 'deer', n: 3, route: [[544, 735], [536, 666], [558, 699]] },
  { id: 'southwest', kind: 'deer', n: 2, route: [[-754, 803], [-659, 781]] },
  { id: 'farsouth', kind: 'deer', n: 3, route: [[786, 834], [679, 816]] },
  { id: 'roadfields', kind: 'deer', n: 2, route: [[23, 334], [56, 365], [7, 432]] },
  { id: 'farcorner', kind: 'deer', n: 2, route: [[-414, 933], [-454, 912], [-434, 823]] },
  { id: 'passfields', kind: 'deer', n: 2, route: [[688, 280], [644, 298]] },
];

/* what stands at the three: all of it into the Deepwood's one mesh. `boulder` is the Deepwood's own */
/* a boulder of the Deepwood's (world/deepwood.js, `boulder`: a ball `s` across its half, squashed to two thirds of that
   in height, about a middle at `cy`) as what is solid: as wide as it is drawn and as tall, and its crown stood on.
   (Session 3427: the den's stones were solid four fifths as wide as drawn and half as tall again, with nothing to
   stand on, and the stones round the archer's rock were not solid at all; the probe of tools/solid.mjs dropped a body
   onto the den's bank and found it inside the rock at 246 places of 449.) */
function solidStone(zone, x, cy, z, s, y0 = cy - s) { zone.circle(x, z, s * 0.95, y0, cy + s * 0.66); zone.floor(x, z, s * 0.45, s * 0.45, 0, cy + s * 0.66); }
/* a heap of the Deepwood's boulders made solid as it is drawn (Session 3469), from the corners `boulder` drew, three to a
   face: the heap's top over each quarter metre of its plan is the highest face over it, and that is stood on; and it is
   solid in rows half a metre deep, each run of rock up to its own lowest top and cut where the top steps by more than a
   body steps, as the boars' crag is (world/hollow.js, Session 3455). Until this each stone was a circle and a small
   square floor, and the stones' own squash and turn left the drawn rock as much as a metre outside its circle and over
   its floor: of 449 bodies dropped onto the den's bank by tools/solid.mjs, 94 came to rest inside the rock and 147 were
   thrown off a top they could not stand on. Rock is where the top stands 0.12 m over the land */
function solidAsDrawn(zone, T, base) {
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const v of T) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[2]); z1 = Math.max(z1, v[2]); }
  const B = new Map(), cell = (x, z) => Math.floor(x - x0) + ',' + Math.floor(z - z0);   /* the faces over each metre of the plan */
  for (let i = 0; i < T.length; i += 3) { const a = T[i], b = T[i + 1], c = T[i + 2], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-6) continue;
    const f = [a, b, c, d, Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0]), Math.min(a[2], b[2], c[2]), Math.max(a[2], b[2], c[2])];
    for (let i2 = Math.floor(f[4] - x0); i2 <= Math.floor(f[5] - x0); i2++) for (let k2 = Math.floor(f[6] - z0); k2 <= Math.floor(f[7] - z0); k2++) { const key = i2 + ',' + k2; let l = B.get(key); if (!l) B.set(key, (l = [])); l.push(f); } }
  const topOf = (x, z) => { let t = null;
    for (const [a, b, c, d, fx0, fx1, fz0, fz1] of B.get(cell(x, z)) || []) { if (x < fx0 || x > fx1 || z < fz0 || z > fz1) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u < -1e-4 || w < -1e-4 || u + w > 1 + 1e-4) continue; const y = u * a[1] + w * b[1] + (1 - u - w) * c[1]; if (t === null || y > t) t = y; }
    return t !== null && t > heightAt(x, z) + 0.12 ? t : null; };
  const Q = 0.25, NX = Math.ceil((x1 - x0) / Q) + 1, NZ = Math.ceil((z1 - z0) / Q) + 1, top = new Float32Array(NX * NZ).fill(NaN);
  for (let k = 0; k < NZ; k++) for (let i = 0; i < NX; i++) { const t = topOf(x0 + i * Q, z0 + k * Q); if (t !== null) top[k * NX + i] = t; }
  /* the top over (x, z), between the four nearest corners of the quarter-metre grid; a corner off the rock is the land */
  const at = (x, z) => { const fi = (x - x0) / Q, fk = (z - z0) / Q, i = Math.floor(fi), k = Math.floor(fk);
    if (i < 0 || k < 0 || i >= NX - 1 || k >= NZ - 1 || Number.isNaN(top[Math.round(fk) * NX + Math.round(fi)])) return null;
    const u = fi - i, w = fk - k, c = (ii, kk) => { const t = top[kk * NX + ii]; return Number.isNaN(t) ? heightAt(x0 + ii * Q, z0 + kk * Q) : t; };
    return (c(i, k) * (1 - u) + c(i + 1, k) * u) * (1 - w) + (c(i, k + 1) * (1 - u) + c(i + 1, k + 1) * u) * w; };
  const D = 0.5;
  for (let z = z0 + D / 2; z < z1; z += D) {
    let a = null, ylo = 0; const put = (xe) => { zone.box((a + xe) / 2, z, (xe - a) / 2 + D / 2, D / 2, 0, base, ylo); a = null; };
    for (let x = x0 + D / 2; x < x1 + D; x += D) {
      const t = x < x1 ? at(x, z) : null;
      if (a !== null && (t === null || Math.abs(t - ylo) > 0.35)) put(x - D);
      if (t !== null) { if (a === null) { a = x; ylo = t; } else ylo = Math.min(ylo, t); }
    }
  }
  /* `high`: it holds only one who has come down onto it, never the wolves on the earth before it */
  zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, (lx, lz) => at((x0 + x1) / 2 + lx, (z0 + z1) / 2 + lz) ?? -1e9, true);
}
export function buildCamps(M, zone, boulder, fires) {
  const R = rng('dw-camps');
  M.at(0, 0, 0, 0);
  { /* the lookout: a stack of rock two metres high, flat on top, that a body stands on and nothing walks through; rock
       fallen about its foot; south of it a fire in a ring of stones, and east a lean-to of hide with a crate by it */
    const C = CAMPS.lookout, y = Math.min(heightAt(C.x, C.z), heightAt(C.x + 1.5, C.z), heightAt(C.x - 1.5, C.z), heightAt(C.x, C.z + 1.5), heightAt(C.x, C.z - 1.5)) - 0.3, top = heightAt(C.x, C.z) + C.top;
    M.ink(0x625e57, SURF.plain, 0.16).drum(C.x, y, C.z, C.rock + 0.35, C.rock - 0.05, (top - y) * 0.55, 7, false, 0.75);
    M.ink(0x6c665e, SURF.plain, 0.16).drum(C.x + 0.12, y + (top - y) * 0.5, C.z - 0.08, C.rock + 0.05, C.rock - 0.4, (top - y) * 0.5, 6, true, 0.85);
    M.ink(0x4f5d2e, SURF.plain, 0.12).drum(C.x + 0.12, top - 0.02, C.z - 0.08, C.rock - 0.6, C.rock - 0.75, 0.03, 6, true, 1);   // moss on the crown
    zone.circle(C.x, C.z, C.rock, y - 1, top - 0.05); zone.floor(C.x + 0.12, C.z - 0.08, (C.rock - 0.4) * 0.62, (C.rock - 0.4) * 0.62, 0, top);   /* the floor inside the crown that is drawn: its corners stood out over the air (Session 3427) */
    // rock fallen about its foot and leaning on it, so that it does not stand as a cut drum
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + R.range(-0.25, 0.25), big = i % 3 === 0, r = C.rock + (big ? R.range(-0.1, 0.3) : R.range(0.3, 1.0)), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r, s = big ? R.range(1.0, 1.35) : R.range(0.5, 0.95), cy = heightAt(x, z) + (big ? s * 0.3 : -s * 0.15); boulder(M, R, x, cy, z, s); if (big) solidStone(zone, x, cy, z, s); }   /* the four big ones; the lesser lie where the two outlaws keep their posts, and are stepped round as before */
    { const x = C.x + 1.2, z = C.z + 5.2, fy = heightAt(x, z);
      M.at(x, fy, z); M.ink(0x5a564e, SURF.stone);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.14, 0.12, 0.11, a); }
      M.ink(0x2a1a10, SURF.wood).log(0, 0.16, 0, 0.07, 0.45, 6, 0.5).log(0, 0.2, 0, 0.07, 0.45, 6, 2.1).log(0, 0.24, 0, 0.06, 0.4, 6, 3.6);
      M.ink(0xff8030, SURF.ember, 0).box(0, 0.1, 0, 0.3, 0.06, 0.3, 0.4, 1);
      fires.push({ x, y: fy + 0.25, z, r: 1 }); zone.circle(x, z, 0.6, fy - 1, fy + 0.5); M.at(0, 0, 0, 0); }
    { const x = C.x + 5.6, z = C.z + 3.4, ly = heightAt(x, z) - 0.05, yaw = -1.2, c = Math.cos(yaw), s = Math.sin(yaw);
      const P = (u, v, w) => [x + u * c + w * s, ly + v, z - u * s + w * c];   // across, up, and forward (toward the fire)
      M.ink(0x4a3524, SURF.wood, 0.1);
      for (const u of [-1.5, 1.5]) { const p = P(u, 0.95, 1.0); M.box(p[0], p[1], p[2], 0.05, 0.95, 0.05, yaw); }
      { const p = P(0, 1.9, 1.0); M.log(p[0], p[1], p[2], 0.05, 1.7, 6, yaw + Math.PI / 2); }
      M.ink(0x7a6a4c, SURF.cloth, 0.08).cloth(P(-1.6, 1.92, 1.05), P(1.6, 1.92, 1.05), P(1.7, 0.02, -1.3), P(-1.7, 0.02, -1.3), 0.4);
      M.ink(0x5d4a33, SURF.cloth, 0.08); { const p = P(0, 0.07, 0); M.box(p[0], p[1], p[2], 0.9, 0.06, 0.45, yaw); } }
    for (const [dx, dz, s, yaw] of [[4.4, 6.4, 0.4, 0.3], [-3.6, 4.8, 0.32, 1.1]]) { const x = C.x + dx, z = C.z + dz, cy = heightAt(x, z); M.ink(0x6b4f33, SURF.wood, 0.1).box(x, cy + s - 0.04, z, s, s, s, yaw); zone.circle(x, z, s * 1.1, cy - 1, cy + s * 2); }
  }
  { /* the wallow: pans of dark mud lying on the ground as it falls, wet in their middles; clods thrown up round them;
       rushes at the edge; a fallen trunk the boars have rubbed bare */
    const C = CAMPS.wallow;
    for (let i = 0; i < 11; i++) {
      const a = R.range(0, 6.283), r = i ? R.range(0.6, 3.6) : 0, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, s = i ? R.range(1.2, 2.3) : 2.8, y = heightAt(x, z);
      M.ink(R.pick([0x3a2c1e, 0x33271b, 0x413223]), SURF.plain, 0.12).drum(x, y - 0.3, z, s, s * 0.82, 0.36, 9, true, 0.8);
      if (i < 5) M.ink(0x1d1a16, SURF.plain, 0.04).drum(x, y - 0.3, z, s * 0.5, s * 0.42, 0.385, 8, true, 0.9);   // standing water in the deepest
    }
    for (let i = 0; i < 26; i++) { const a = R.range(0, 6.283), r = R.range(2.2, 5.6), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, s = R.range(0.1, 0.24); M.ink(0x3d2f20, SURF.plain, 0.14).box(x, heightAt(x, z) + s * 0.3, z, s * 1.4, s, s * 1.1, R.range(0, 3.1)); }
    for (let i = 0; i < 16; i++) {
      const a = R.range(0, 6.283), r = R.range(4.6, 6.6), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, y = heightAt(x, z);
      for (let k = 0; k < 5; k++) { const h = R.range(0.35, 0.8); M.ink(R.pick([0x5c6b34, 0x6b7a3c, 0x4f5d2e]), SURF.plain, 0.1).box(x + R.range(-0.25, 0.25), y + h, z + R.range(-0.25, 0.25), 0.025, h, 0.025, R.range(0, 3.1)); }
    }
    { const x = C.x - 4.9, z = C.z - 2.6, y = heightAt(x, z), yaw = 0.7; M.ink(0x6a5a44, SURF.wood, 0.1).log(x, y + 0.28, z, 0.3, 2.6, 8, yaw);
      zone.box(x, z, 2.6, 0.3, yaw, y - 1, y + 0.55); }
  }
  { /* the den: a bank of piled rock on its north side, the big stones leaning together over a black mouth; a slab across
       the top of it; old bones on the trodden earth before it */
    const C = CAMPS.den, y0 = heightAt(C.x, C.z - 5.5);
    const T = [], stone = (dx, dz, s, sink = 0.2) => { const x = C.x + dx, z = C.z + dz; const cy = heightAt(x, z) + s * (0.35 - sink); T.push(...boulder(M, R, x, cy, z, s)); };
    stone(-3.5, -5.6, 2.1); stone(3.6, -5.8, 2.3); stone(-5.6, -4.4, 1.7); stone(5.8, -4.3, 1.8); stone(-7.6, -2.4, 1.2); stone(7.9, -2.2, 1.3);
    stone(-4.9, -7.6, 2.2); stone(5.0, -7.9, 2.0); stone(-7.4, -9.4, 2.4); stone(-6.6, -12.4, 1.6); stone(7.2, -11.2, 1.5);   /* (Session 3522) the two by the mouth stand a stride further apart and the three that lay behind it lie on the mound's flanks: the mouth is gone into now (world/woodden.js) */
    boulder(M, R, C.x + 0.1, y0 + 2.95, C.z - 6.0, 1.7);   // the capstone, across the two that stand either side of the mouth: drawn, and solid only from a head's height up (below), since the way in runs under it (Session 3522)
    zone.box(C.x + 0.1, C.z - 6.0, 1.3, 1.0, 0, y0 + 1.95, y0 + 3.85); zone.floor(C.x + 0.1, C.z - 6.0, 1.3, 1.0, 0, y0 + 3.85, true);
    solidAsDrawn(zone, T, y0 - 3);
    /* the trodden earth before it is the land's own now, painted in the masks (world/deepwood.js; Session 3522): it was a flat disc laid on the grass, and read as a board */
    for (let i = 0; i < 14; i++) { const a = R.range(0, 6.283), r = R.range(0.8, 4.6), x = C.x + Math.cos(a) * r, z = C.z - 1.5 + Math.sin(a) * r * 0.7, y = heightAt(x, z); M.ink(0xcfc8b4, SURF.plain, 0.08).log(x, y + 0.07, z, R.range(0.025, 0.05), R.range(0.14, 0.36), 5, R.range(0, 3.1)); }
    { const x = C.x + 2.2, z = C.z - 2.4, y = heightAt(x, z); for (let k = 0; k < 6; k++) M.ink(0xcfc8b4, SURF.plain, 0.08).box(x + k * 0.11, y + 0.2, z + Math.sin(k) * 0.03, 0.015, 0.2 - Math.abs(k - 2.5) * 0.03, 0.12, 0.4); }   // a rib cage, picked clean
  }
}
