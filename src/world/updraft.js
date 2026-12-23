// Where the rising air stands, and what it takes you to (Session 3395; backlog 1.14, "owed, places: where columns stand,
// a reward only one reaches"). The rule is game/lifts.js's and the look fx/updraft.js's; this is the places.
/* In the vale, the sea stack: a pillar of rock standing out of the sea off the low spit south of the bay's mouth,
   `STACK.top` metres over the water and 110 from the nearest sand, with a chest on its crown. The wind off the sea
   comes ashore over the spit and is turned up, and the column stands in the shallows where it does. Nothing but the
   column reaches the crown: the great jump's 80 m from the nearest ground, with a glide after it, comes in some six
   metres under its rim; so does one from the hill south-west of it, 320 m off; and the tall ruin's roof is over 400 m
   away, which a glide from it does not cover with that much height left.
   In the Deepwood, a short route up the scarp east of the brook's fall, where the wood climbs a slope too long to glide
   up: the column at the scarp's foot (the stand-in of Session 3360, moved here from the fall's gorge and cut to the
   height this wants), a spur of rock standing out of the trees part way up to land on, a second column that begins at
   the spur's top, where the air comes up over it, and is entered by stepping off, and a crag on the scarp's brow with a
   chest on it. Nobody glides down to the crag from the upland behind it: it stands over the brow, and the upland rises
   north more slowly than a glide sinks. One with the great jump who has walked the road round to the upland does leap
   onto it from there; the route is the way up from below.
   Each rock is one mesh of courses, as the vale's tors are blocks: an uneven ring to a course, each a little proud of
   or tucked under the last, darker toward its foot, with what grows on rock on its ledges and its crown. A course is a
   solid circle and the crown is floors. Where each stands, every height and what the chests hold are first guesses */
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';

/* The sea stack. `foot`, `waist`, `head`, `crown`: its radius at the water, at its narrowest, where it swells under
   the top, and at the top; `sea`: how far under the water its courses begin */
export const STACK = { id: 'stack', zone: 'vale', x: 824, z: 548, top: 81, foot: 15, waist: 9.6, head: 10.4, crown: 10.2, sea: 9, sides: 11, long: 1.28, seed: 3395,
  shoulders: [{ id: 'stack:a', x: -9.5, z: 9, top: 34, foot: 9, waist: 6.2, head: 5, crown: 3.4 }, { id: 'stack:b', x: 11, z: -6.5, top: 19, foot: 7.5, waist: 5, head: 4, crown: 2.8 }],
  reach: 3 };   /* only rising air and a glide reach its top: filled by the rule (game/loot.js), which reads this chest alone since Session 3396's follow-up */
/* the beach to see it from and to run at the column from (the jump-in `updraft-vale`) */
export const BEACH = { x: 672, z: 548 };
/* The Deepwood's two rocks: the spur on the scarp's slope and the crag on its brow. `top` is a height in the region's own
   measure, as its land's are; `foot` and `crown` the radius at the ground on its downhill side and at the top */
export const SPUR = { id: 'dw-spur', zone: 'deepwood', x: 500, z: 22, top: 84, foot: 11.5, waist: 8.2, head: 8.8, crown: 8.8, sides: 8, long: 1.15, seed: 3396 };
export const CRAG = { id: 'dw-crag', zone: 'deepwood', x: 498, z: -34, top: 126, foot: 11, waist: 8, head: 8.8, crown: 8.8, sides: 8, seed: 3397,
  reach: 3 };
/* the farmland to begin from (the jump-ins `updraft-wood` and `lift`), south of the first column */
export const FIELD = { x: 500, z: 88 };
/* The columns (`LIFTS`, game/lifts.js, takes these after its own). `floor`: the column begins at this height where the
   ground under it is lower: over the sea, at the water; beside the spur, at its top, so that it is entered from the
   spur and not from the slope under it. `tall` is from where it begins. Each is taller than its flight wants by the
   fifteen metres over which a column dies away, so that the height needed is reached at the column's full pace */
export const COLUMNS = [
  { id: 'dw-spur', zone: 'deepwood', x: 482, z: 16, r: 18, tall: 78, floor: SPUR.top - 2 },
  { id: 'vale-stack', zone: 'vale', x: 702, z: 548, r: 18, tall: 120, floor: 0.3 },
];
/* the first column of the Deepwood's route, which game/lifts.js keeps first in its list: at the scarp's foot */
export const FOOT = { id: 'dw-scarp', zone: 'deepwood', x: 500, z: 58, r: 18, tall: 76 };
/* nothing grows through a rock or in the first column's ring: 1 where the wood is as it was, 0 where it is cleared */
export function woodClear(x, z) {
  let k = 1;
  for (const [cx, cz, r0, r1] of [[SPUR.x - 7, SPUR.z - 2, 19, 27], [CRAG.x, CRAG.z, 11, 17], [FOOT.x, FOOT.z, 19, 26]]) {
    const d = Math.hypot(x - cx, z - cz); if (d < r1) k = Math.min(k, d <= r0 ? 0 : (d - r0) / (r1 - r0));
  }
  return k;
}

const GREYS = [0x9a9486, 0x9f988a, 0x959082, 0xa29b8c, 0x928d80];     /* the stack: a tor's granite, a shade darker for the sea air */
export const WOODS = [0x837e74, 0x88827a, 0x7e7970, 0x8c867c, 0x79756c];     /* the Deepwood's: greyer, as its boulders are */
const GROWTH = [0x6f7d4a, 0x7c8a52, 0x5f6e42, 0xa3a274];
/* the radius of a rock at a height, 0 at its foot and 1 at its top: wide below, narrowest at `at`, swelling to the head
   under the top and drawn in a little at the crown's rim */
function girth(P, t, at = 0.56) {
  const s = (a, b, k) => { const u = Math.max(0, Math.min(1, k)); return a + (b - a) * u * u * (3 - 2 * u); };
  if (t < at) return s(P.foot, P.waist, t / at);
  if (t < 0.9) return s(P.waist, P.head, (t - at) / (0.9 - at));
  return s(P.head, P.crown, (t - 0.9) / 0.1);
}
/* a face of four corners whose front is the side away from `ref` */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  if (nx * mx + ny * my + nz * mz > 0) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(b, a, d, c, lo, lo, hi, hi);
}
/* One rock, into M, with its solids into `zone`. `y0` is where it begins (under the ground or the sea) and `wet` the
   height under which it is dark with water. It is one skin of flat faces from ring to ring, each ring the same uneven
   outline turned a little and pushed in and out corner by corner, so that it is a pillar of broken faces and no drum;
   every few rings the rock above stands back from the rock below, or out over it, and that is a ledge, where things
   grow. Gives the crown's height and the radius of the floor on it */
export function rock(M, zone, P, y0, greys, wet = -1e9) {
  const R = rng(P.id + ':rock'), n = P.sides, top = P.top, tall = top - y0, long = P.long || 1, la = R.range(0, 3.14), lc = Math.cos(la), ls = Math.sin(la);
  const ang = [], lobe = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)], twist = R.range(-0.5, 0.5), lean = [R.range(-1, 1) * tall * 0.02, R.range(-1, 1) * tall * 0.02];
  for (let j = 0; j < n; j++) ang.push((j + R.range(-0.3, 0.3)) / n * Math.PI * 2);
  /* a ring at a height: `k` scales it (a ledge is the same ring twice, at two scales) */
  const ring = (y, k, rough) => {
    const t = (y - y0) / tall, r = girth(P, t) * k, ox = lean[0] * Math.sin(t * 3.1 + lobe[2]), oz = lean[1] * Math.cos(t * 2.3 + lobe[2]), pts = []; let inner = 1e9;
    for (let j = 0; j < n; j++) {
      const a = ang[j] + twist * t, w = (1 + 0.12 * Math.sin(2 * a + lobe[0] + t * 1.3) + 0.08 * Math.sin(3 * a + lobe[1] - t * 2.1)) * (1 + rough[j]);
      /* drawn out along one line of its own, so that it is broad from one side and narrow from another */
      const px = Math.cos(a) * r * w, pz = Math.sin(a) * r * w, u = px * lc + pz * ls, v = -px * ls + pz * lc, e = 1 + (long - 1) * (1 - 0.5 * t);
      pts.push([ox + u * e * lc - v * ls, y, oz + u * e * ls + v * lc]); inner = Math.min(inner, r * w * Math.cos(Math.PI / n));
    }
    pts.inner = inner; pts.mid = [ox, y, oz]; return pts;
  };
  const rough = () => ang.map(() => R.range(-0.1, 0.1)), dark = (y) => (y < wet ? 0.55 : y < wet + 1.4 ? 0.75 : 1);
  M.at(P.x, 0, P.z, 0);
  let y = y0, k = 1, rg = rough(), A = ring(y, k, rg), floorR = 0, since = 0, reach = 0;
  while (y < top - 0.01) {
    const left = top - y, dy = left < 5 ? left : Math.min(left - 2.2, R.range(2.4, 4.6) * (tall > 60 ? 1.25 : 1)), y1 = y + dy, last = y1 >= top - 0.01;
    rg = rg.map((q) => q * 0.45 + R.range(-0.085, 0.085)); const B = ring(y1, last && P.point ? 0.3 : k, rg), ref = [A.mid[0], (y + y1) / 2, A.mid[2]];
    for (let j = 0; j < n; j++) { const j2 = (j + 1) % n, d0 = dark(y), d1 = dark(y1); M.ink(R.pick(greys), SURF.plaster, 0.2); face(M, A[j], A[j2], B[j2], B[j], ref, 0.86 * d0, d1); }
    /* solid to its outline, half way between the ring under and the ring over (Session 3427: it was one circle, the
       widest that fits inside both, and a rock longer one way than the other and lobed was two and three metres of
       drawn stone outside it all the way round: the probe of tools/solid.mjs walked that far into the sea stack) */
    zone.prism(A.map((q, j) => [P.x + (q[0] + B[j][0]) / 2, P.z + (q[2] + B[j][2]) / 2]), y - (y === y0 ? 4 : 0), y1);
    if (y1 > y0 + tall * 0.6) for (const q of B) reach = Math.max(reach, Math.hypot(q[0], q[2]));   /* how far out its top two fifths stand: where one who flies at it is stopped */
    y = y1; A = B; since++;
    /* a ledge: the rock over it stands back, or (less often, and never near the foot) out */
    if (!last && top - y > 7 && since >= 2 && R.chance(0.5)) {
      const back = y - y0 < tall * 0.3 || R.chance(0.7), k2 = back ? k * R.range(0.88, 0.94) : k * R.range(1.05, 1.09), kk = Math.max(0.9, Math.min(1.08, k2)), C = ring(y, kk, rg), up = kk < k, grown = up && y > wet + 5;
      for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; M.ink(grown ? R.pick(GROWTH) : R.pick(greys), SURF.plaster, 0.1); face(M, A[j], A[j2], C[j2], C[j], [A.mid[0], y + (up ? -5 : 5), A.mid[2]], up ? 1.02 : 0.7, up ? 0.95 : 0.7); }
      k = kk; A = C; since = 0;
    }
    if (last) floorR = B.inner;
  }
  if (P.point) {
    /* a shoulder ends in a broken point, aslant, which nobody stands on */
    const tip = [A.mid[0] + R.range(-0.8, 0.8), top + girth(P, 1) * 0.5, A.mid[2] + R.range(-0.8, 0.8)];
    for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; M.ink(R.pick(greys), SURF.plaster, 0.2).tri(tip, A[j2], A[j], 1.04, 0.96, 0.96); }
    return { top, r: 0, x: P.x + A.mid[0], z: P.z + A.mid[2] };
  }
  /* the crown: turf of one green, and stood on: an eight-sided floor in four boxes */
  const turf = R.pick(GROWTH.slice(0, 3));
  for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; M.ink(turf, SURF.plaster, 0.05).tri([A.mid[0], top + 0.02, A.mid[2]], A[j2], A[j], 1, 0.93, 0.93); }
  /* stood on to the rim that is drawn, a hand inside it (it was an eight-sided floor inside the narrowest of it) */
  floorR *= 0.97; zone.prism(A.map((q) => [P.x + A.mid[0] + (q[0] - A.mid[0]) * 0.97, P.z + A.mid[2] + (q[2] - A.mid[2]) * 0.97]), 0, 0, top);
  /* what lies on it: a few stones at the rim, sunk in the turf, and nothing else */
  for (let i = 0; i < 7; i++) {
    const a = R.range(0, 6.28), r = floorR * R.range(0.72, 0.94), s = R.range(0.22, 0.5);
    M.at(P.x + A.mid[0] + Math.cos(a) * r, top, P.z + A.mid[2] + Math.sin(a) * r, R.range(0, 3)).ink(R.pick(greys), SURF.plaster, 0.2).box(0, s * 0.35, 0, s * R.range(1, 1.5), s * 0.5, s, 0, 0.85);
  }
  return { top, r: floorR, reach: reach + 0.5, x: P.x + A.mid[0], z: P.z + A.mid[2] };
}
/* a cairn, to say that someone was here before you: stones piled at one side of a crown */
function cairn(M, zone, x, y, z, greys, R) {
  M.at(x, y, z, R.range(0, 3));
  for (let i = 0, h = 0; i < 6; i++) { const r = 0.34 - i * 0.045, t = R.range(0.06, 0.09); M.ink(R.pick(greys), SURF.plaster, 0.18).box(R.range(-0.05, 0.05), h + t, R.range(-0.05, 0.05), r * R.range(0.85, 1.1), t, r * R.range(0.65, 0.9), R.range(0, 3)); h += t * 2 - 0.01; }
  zone.circle(x, z, 0.42, y - 0.5, y + 1.1);
}

/* the vale's: the stack in the bay, its chest facing the shore it is seen from. `land` is world/land.js, handed in */
export function buildStack(scene, zone, land) {
  const P = STACK, M = new Mesher(P.seed), R = rng('stack:top');
  const c = rock(M, zone, P, Math.max(land.heightAt(P.x, P.z) - 1, -P.sea), GREYS, 1.2);
  /* two lesser pillars stand against it, what is left of the headland it was cut from: each ends in a point */
  for (const q of P.shoulders) rock(M, zone, { ...q, x: P.x + q.x, z: P.z + q.z, sides: 7, point: true }, -P.sea, GREYS, 1.2);
  /* fallen blocks awash about its foot, on the side the weather comes from */
  for (let i = 0; i < 7; i++) {
    const a = R.range(-1.1, 1.3), r = P.foot + R.range(0.5, 5), s = R.range(1.0, 2.3), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    /* each solid as the block it is drawn, and its top stood on (Session 3427: it was a circle inside the block that
       stopped at 0.6 m, under a block drawn to two: one who came down on it went in to the waist) */
    const yaw = R.range(0, 3), col = R.pick(GREYS), cy = R.range(-0.6, 0.1), hx = s * R.range(1, 1.4);
    M.at(x, 0, z, yaw).ink(col, SURF.plaster, 0.2).box(0, cy, 0, hx, s * 0.8, s, 0, 0.6);
    zone.box(x, z, hx, s, yaw, -6, cy + s * 0.8); zone.floor(x, z, hx, s, yaw, cy + s * 0.8);
  }
  cairn(M, zone, c.x + c.r * 0.45, c.top, c.z + c.r * 0.5, GREYS, R);
  const mesh = M.mesh('stack'); scene.add(mesh);
  return { mesh, top: c.top, r: c.r, reach: c.reach, x: c.x, z: c.z, chest: { id: P.id, x: c.x - 1.2, z: c.z - 0.6, yaw: -Math.PI / 2, reach: P.reach } };
}
/* the Deepwood's: the spur and the crag. `heightAt` is the loaded land's. Gives the mesh and the crag's chest */
export function buildRocks(zone, heightAt) {
  const M = new Mesher(SPUR.seed), R = rng('dw-crag:top'), out = {};
  for (const P of [SPUR, CRAG]) {
    let low = 1e9; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; low = Math.min(low, heightAt(P.x + Math.cos(a) * (P.foot + 2), P.z + Math.sin(a) * (P.foot + 2))); }
    out[P.id] = rock(M, zone, P, low - 2, WOODS);
    /* a lesser pillar against its downhill side, ending in a point */
    rock(M, zone, { id: P.id + ':a', x: P.x + P.foot * 0.75, z: P.z + P.foot * 0.55, top: low + (P.top - low) * 0.42, foot: P.foot * 0.62, waist: P.foot * 0.42, head: P.foot * 0.34, crown: P.foot * 0.22, sides: 6, point: true }, low - 2, WOODS);
    /* what has come off it, lying down the slope */
    for (let i = 0; i < 8; i++) {
      const a = R.range(0.3, 2.9), r = P.foot + R.range(0.5, 7), s = R.range(0.6, 1.6), x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, y = heightAt(x, z);
      /* every one solid as the block it is drawn, its top stood on (Session 3427: only the big ones were, as circles) */
      const yaw = R.range(0, 3), col = R.pick(WOODS), hx = s * R.range(1, 1.4);
      M.at(x, y, z, yaw).ink(col, SURF.plaster, 0.2).box(0, s * 0.3, 0, hx, s * 0.7, s, 0, 0.7);
      zone.box(x, z, hx, s, yaw, y - 2, y + s); zone.floor(x, z, hx, s, yaw, y + s);
    }
  }
  const c = out[CRAG.id]; cairn(M, zone, c.x - c.r * 0.5, c.top, c.z - c.r * 0.4, WOODS, R);
  return { mesh: M.mesh('deepwood:updraft'), spur: out[SPUR.id], crag: c,
    chest: { id: CRAG.id, x: c.x + 0.8, z: c.z + 0.9, yaw: Math.PI, reach: CRAG.reach } };
}
