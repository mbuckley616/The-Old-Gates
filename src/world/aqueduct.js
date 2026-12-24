// The broken aqueduct in the vale's north-west (Session 3384; backlog 1.14, "a ruin", and its "Something for the powers
// to do": "a chasm or a broken bridge").
/* What is left of a water channel on arches that came off the western hill and ran east over the valley floor. Its top is
   level; the land falls away under it, so the first pier is a man's height and the last ones over twenty metres. Seven
   piers stood at one pitch; six stand, and the sixth lies in a heap where it fell. Of the arches two are whole and the
   rest are broken, their stubs still hanging off the piers, so what is left to walk is four lengths of channel with three
   gaps between them:
     1. a hole knocked through the first arch, which a plain running jump clears;
     2. the third arch gone but for a stub, which wants a jump at the magic sprint's speed (the long length before it is
        the run to gather the wind on, and the long one after it the room to stop in);
     3. the fallen pier's two arches, 20 m, which want the great jump or a glide. A glide sinks, and from a level top
        carries no further than the sprint's jump does; so at the brink stands what is left of an upper tier, three
        blocks each a jump and a pull over the last, and from the top of those a glide comes down onto the far side.
   A few steps at the hill end go up onto the first length with no power at all, and the chest stands at the far end of
   the last. `u` is metres along it from the hill end, east; `v` across it, south. Each length of channel is a floor and
   is solid under its top; each pier is solid to the ground. Where it stands, its pitch, the gaps and what the chest
   holds are first guesses, measured only against what a jump carries today (docs/devlog/3384.md) */
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';

export const AQUEDUCT = {
  id: 'aqueduct', x: -738, z: -310, up: 2.4, hw: 2.5, pitch: 15, pier: 4, spring: 4.2, crown: 1.3,
  piers: [0, 1, 2, 3, 4, 6], fallen: 5, whole: [1, 3],
  /* the lengths of channel left, [from, to] along it; the gaps are what lies between */
  decks: [[0, 7.7], [11.3, 36.5], [45, 66], [86.5, 96.5]],
  /* what is left of the upper tier, at the brink of the last gap: [from, to, how high over the channel] */
  tier: [[60.6, 62.4, 1.7], [62.4, 64.2, 3.4], [64.2, 66, 5.1]],
  chest: { u: 94.6, reach: 3 },   /* past the gap only the great jump or a glide crosses: filled by the rule (game/loot.js) */
  /* two boars rooting by the fallen pier, beside the channel and never under it (a body set down with no height of its
     own is put on the highest floor over the spot): [u, v, yaw] */
  boars: [[82, 10, 0.9], [77, 3.5, -2.2]],   /* the second stood 23 m from the first; they root together now (Session 3529) */
};
/* a point of its own frame in the world */
export const aqueductAt = (u, v = 0) => [AQUEDUCT.x + u, AQUEDUCT.z + v];
/* its top, once the land is there to ask */
export const aqueductTop = () => Land.heightAt(AQUEDUCT.x, AQUEDUCT.z) + AQUEDUCT.up;

const GREYS = [0x8d887c, 0x857f73, 0x979184, 0x7f7a6f, 0x8a8478];

export function buildAqueduct(scene, out) {
  const A = AQUEDUCT, Z = Zones.vale, H = (u, v) => Land.heightAt(A.x + u, A.z + v), Y = aqueductTop(), R = rng('aqueduct'), M = new Mesher(3384);
  const w = A.hw, span = A.pitch - A.pier, slab = 0.5, home = () => M.at(A.x, Y, A.z);
  /* an arch's underside over the opening that begins at `a`: a segment of a circle from the springing to the crown */
  const rise = A.spring - A.crown, rad = (span * span / 4 + rise * rise) / (2 * rise);
  const under = (a, u) => { const d = u - (a + span / 2); return -A.crown - rad + Math.sqrt(Math.max(0, rad * rad - d * d)); };
  const stone = (surf = SURF.ruin, jit = 0.12) => M.ink(R.pick(GREYS), surf, jit);
  home();
  /* the masonry over an opening from u0 to u1 (all of it, or a stub left hanging off a pier): its two faces, its
     underside, a ring of arch stones a little proud of each face, and a broken end where it stops short */
  const arch = (a, u0, u1) => {
    const n = Math.max(2, Math.round((u1 - u0) / 0.55)), f = w - 0.12;
    for (let i = 0; i < n; i++) {
      const ua = u0 + (u1 - u0) * i / n, ub = u0 + (u1 - u0) * (i + 1) / n, ya = under(a, ua), yb = under(a, ub), ra = Math.min(-slab, ya + 0.55), rb = Math.min(-slab, yb + 0.55);
      stone();
      M.quad([ua, ya, f], [ub, yb, f], [ub, -slab, f], [ua, -slab, f]).quad([ub, yb, -f], [ua, ya, -f], [ua, -slab, -f], [ub, -slab, -f]);
      M.ink(0x6f6a60, SURF.ruin, 0.1).quad([ua, ya, -f], [ub, yb, -f], [ub, yb, f], [ua, ya, f], 0.72, 0.72, 0.72, 0.72);
      M.ink(R.pick([0x9a9487, 0x8f897d, 0xa19b8d]), SURF.block, 0.16);
      M.quad([ua, ya, f + 0.06], [ub, yb, f + 0.06], [ub, rb, f + 0.06], [ua, ra, f + 0.06]).quad([ub, yb, -f - 0.06], [ua, ya, -f - 0.06], [ua, ra, -f - 0.06], [ub, rb, -f - 0.06]);
    }
    for (const [u, s] of [[u0, -1], [u1, 1]]) {
      if (Math.abs(u - a) < 0.01 || Math.abs(u - a - span) < 0.01) continue;   /* it ends on a pier */
      const y = under(a, u); stone(SURF.ruin, 0.2);
      if (s > 0) M.quad([u, y, f], [u, y, -f], [u, -slab, -f], [u, -slab, f], 0.8, 0.8, 0.9, 0.9); else M.quad([u, y, -f], [u, y, f], [u, -slab, f], [u, -slab, -f], 0.8, 0.8, 0.9, 0.9);
      /* stones left jutting from the break */
      for (let k = 0; k < 5; k++) { const h = R.range(0.14, 0.3), d = R.range(0.1, 0.34); stone(SURF.block, 0.18).box(u + s * (d - 0.04), R.range(y + h, -slab - h), R.range(-f + 0.4, f - 0.4), d, h, R.range(0.25, 0.6), 0, 0.9); }
    }
  };
  /* a pier, from a metre under the lowest ground at its foot to the channel's bed: a plinth on the ground, a band where
     the arches spring, the shaft a little narrower than the channel it carries */
  const corners = (u0, u1, hv) => [H(u0, -hv), H(u1, -hv), H(u0, hv), H(u1, hv)].map((h) => h - Y);
  const pier = (k) => {
    const u0 = k * A.pitch, uc = u0 + A.pier / 2, hu = A.pier / 2, g = corners(u0, u0 + A.pier, w), lo = Math.min(...g) - 1, hi = Math.max(...g);
    stone().box(uc, (lo - slab) / 2, 0, hu, (-slab - lo) / 2, w - 0.12, 0, 0.8, 3);
    if (hi + 0.9 < -slab - 0.6) stone().box(uc, (lo + hi + 0.9) / 2, 0, hu + 0.28, (hi + 0.9 - lo) / 2, w + 0.16, 0, 0.78, 2);
    if (-A.spring > hi + 1.6) M.ink(0x9a9487, SURF.ruin, 0.1).box(uc, -A.spring, 0, hu + 0.13, 0.15, w + 0.02);
    Z.box(A.x + uc, A.z, hu, w - 0.12, 0, Y + lo, Y - 0.05);
  };
  for (const k of A.piers) pier(k);
  /* the arches: whole where two piers still hold one, and elsewhere as much as each length of channel reaches over */
  const opening = (k) => A.pier + k * A.pitch;
  for (let k = 0; k < 7; k++) {
    const a = opening(k);
    if (A.whole.includes(k)) { arch(a, a, a + span); continue; }
    for (const [d0, d1] of A.decks) { const u0 = Math.max(a, d0), u1 = Math.min(a + span, d1); if (u1 - u0 > 0.3) arch(a, u0, u1); }
  }
  /* the channel: its bed, a course proud of the faces under it, and what is left of its two low walls */
  for (const [d0, d1] of A.decks) {
    const uc = (d0 + d1) / 2, hu = (d1 - d0) / 2;
    M.ink(0x8f897d, SURF.ruin, 0.1).box(uc, -slab / 2, 0, hu, slab / 2, w + 0.1, 0, 0.9);
    for (const s of [-1, 1]) for (let u = d0 + 0.2; u < d1 - 0.6;) {
      const l = Math.min(R.range(1.2, 3.4), d1 - 0.2 - u);
      if (R() < 0.72) stone(SURF.ruin, 0.14).box(u + l / 2, R.range(0.1, 0.17), s * (w - 0.1), l / 2, R.range(0.1, 0.17), 0.2, 0, 0.92, 2);
      u += l + R.range(0.05, 0.5);
    }
    Z.floor(A.x + uc, A.z, hu, w + 0.1, 0, Y); Z.box(A.x + uc, A.z, hu, w + 0.1, 0, Y - 1.2, Y);
  }
  /* the upper tier's stub: each block a course of the next pier up, the full width less a hand, solid, its top a floor */
  for (const [u0, u1, h] of A.tier) {
    const uc = (u0 + u1) / 2, hu = (u1 - u0) / 2, hv = w - 0.3;
    stone().box(uc, h / 2, 0, hu - 0.02, h / 2, hv, 0, 0.88, 2);
    M.ink(0x9a9487, SURF.ruin, 0.1).box(uc, h - 0.1, 0, hu + 0.05, 0.1, hv + 0.06);
    Z.floor(A.x + uc, A.z, hu, hv, 0, Y + h); Z.box(A.x + uc, A.z, hu, hv, 0, Y - 0.2, Y + h);
  }
  /* the steps at the hill end, down west until the hill has come up to meet them */
  for (let k = 1; k <= 12; k++) {
    const top = -0.3 * k, uc = -0.42 * (k - 0.5), g = Math.max(H(uc - 0.21, -w), H(uc - 0.21, w), H(uc - 0.21, 0)) - Y;
    if (top < g + 0.04) break;
    const lo = Math.min(H(uc, -w), H(uc, w)) - Y - 0.6;
    stone().box(uc, (top + lo) / 2, 0, 0.21, (top - lo) / 2, w - 0.12, 0, 0.9, 2);
    Z.floor(A.x + uc, A.z, 0.21, w - 0.12, 0, Y + top);
  }
  /* one stone, any way up, lying on the ground at (u, v); a big one stops a body */
  const lie = (u, v, s, sink = 0.3) => {
    const gy = H(u, v) - Y, e = new THREE.Euler(R.range(-0.5, 0.5), R.range(0, 6.28), R.range(-0.5, 0.5));
    M.m.makeRotationFromEuler(e).setPosition(A.x + u, Y + gy + s * (0.75 - sink), A.z + v);
    stone(SURF.block, 0.18).box(0, 0, 0, s * R.range(1, 1.7), s * 0.75, s * R.range(0.8, 1.2), 0, 0.82);
    if (s > 0.6) Z.circle(A.x + u, A.z + v, s * 0.95, Y + gy - 1, Y + gy + s * 1.1);
  };
  /* the fallen pier: its stump, broken off a little over a man's height, and the rest of it and its two arches in a heap
     that trails off down the fall of the land */
  {
    const u0 = A.fallen * A.pitch, uc = u0 + A.pier / 2, g = corners(u0, u0 + A.pier, w), lo = Math.min(...g) - 1, top = Math.max(...g) + 2.3;
    home(); stone().box(uc, (lo + top) / 2, 0, A.pier / 2, (top - lo) / 2, w - 0.12, 0, 0.8, 2);
    stone().box(uc, (lo + Math.max(...g) + 0.9) / 2, 0, A.pier / 2 + 0.28, (Math.max(...g) + 0.9 - lo) / 2, w + 0.16, 0, 0.78, 2);
    for (let i = 0; i < 7; i++) { const s = R.range(0.25, 0.5); stone(SURF.block, 0.18).box(uc + R.range(-1.4, 1.4), top + s * 0.6, R.range(-w + 0.7, w - 0.7), s * R.range(1, 1.6), s * 0.7, s, R.range(0, 3), 0.85); }
    Z.box(A.x + uc, A.z, A.pier / 2, w - 0.12, 0, Y + lo, Y + top); Z.floor(A.x + uc, A.z, A.pier / 2, w - 0.12, 0, Y + top);
    for (let i = 0; i < 16; i++) { const a = R.range(0, 6.28), r = R.range(3.2, 9.5); lie(uc + Math.cos(a) * r * 1.2 + 1.5, Math.sin(a) * r, R.range(0.35, 1.15)); }
  }
  /* and what came down out of the other two gaps, under them */
  for (const [u0, u1, n] of [[7.7, 11.3, 4], [36.5, 45, 8]]) for (let i = 0; i < n; i++) lie(R.range(u0 - 1, u1 + 1), R.range(-w - 3.5, w + 3.5), R.range(0.3, 0.9));
  const mesh = M.mesh('aqueduct'); scene.add(mesh);
  const [cx, cz] = aqueductAt(A.chest.u, 0);
  out.chests.push({ id: A.id, x: cx, z: cz, yaw: Math.PI / 2, reach: A.chest.reach });
  return mesh;
}
