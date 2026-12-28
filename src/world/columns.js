/* global THREE */
// The basalt columns (Session 3631; backlog 1.14, "a land worth leaving the road for"): on the open floor of the dale south of
// the crypt hill, west of the lake and of the quarry's cart track, the widest stretch of low ground left in the vale where nothing to find or fight stood
// within 150 m. The rock broke out of the turf here as a stand of six-sided columns, packed side by side like a honeycomb:
// a low pavement of their tops round the edge, and inside it a mound that winds up on itself, two turns of a stair of
// columns each a little higher than the last, to a flat crown ten metres over the grass with the chest on it among a ring
// of taller ones. Where the stair goes round, the turn below lies nearly five metres down; twice a few columns have broken off
// low and the way is a jump. Fallen columns lie in the grass about it, in drums. Everything stands ON the land as it is: no
// height of the vale changes. Every size, colour and place is a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, drain } from '../core/util.js';

/* In world coordinates. `x`, `z` the stand's middle; `yaw` turns where the stair begins (+u of its own frame, the side a
   walker comes from); `step` the distance between two columns' middles (flat side to flat side); `r` a column's drawn
   half-width to a corner, a little under the step's so a crack shows between them; `rim` the radius inside which the
   stair winds, `edge` the pavement's outer reach; `pitch` how far in the stair moves in one turn, `rise` how much it climbs
   in one turn (the turn above stands that much over this one: far out of a jump's or a climb's reach, 1.4 m); `turns` how
   many it makes to the crown; `gaps` the stretches of the stair (as fractions of the whole way,
   0 at its foot) where the columns broke off low; `from` where the jump-in stands, in the stand's frame */
export const COLUMNS = {
  id: 'columns', reach: 2,
  x: 252, z: 690, yaw: 2.62,   /* the stair begins on the stand's uphill side, west-north-west, so that the turn it climbs in rises as the grass falls away under it, to the east */
  step: 1.3, r: 0.70, rim: 10.4, edge: 13.6,
  pitch: 3.0, rise: 4.75, foot: 0.7, turns: 2,
  gaps: [[0.355, 0.375], [0.73, 0.755]],
  from: { u: 19, v: 4 },
};
const P0 = COLUMNS;
/* a point of the stand's frame in the world */
export const columnsAt = (u, v, P = P0) => [P.x + Math.cos(P.yaw) * u + Math.sin(P.yaw) * v, P.z - Math.sin(P.yaw) * u + Math.cos(P.yaw) * v];

/* Every column, worked out from the stand's numbers alone (no land is asked): its place in the frame, and `h`, its top
   over the stand's own foot for the stair and the crown, or `pave`, its top over the grass at its own foot for the low
   pavement round them. `s` is how far along the stair (0 to 1) a column of the stair stands */
export function columnsList(P = P0) {
  const R = rng('columns:lay'), out = [], N = Math.ceil(P.edge / P.step) + 2;
  const a = [Math.cos(Math.PI / 6) * P.step, Math.sin(Math.PI / 6) * P.step], b = [0, P.step];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const u = i * a[0] + j * b[0], v = i * a[1] + j * b[1], d = Math.hypot(u, v);
    const jit = R(), tw = R(), k = R();
    if (d > P.edge + 1.2) continue;
    if (d > P.rim) {   /* the pavement: low, ragged at its edge, highest where it meets the mound */
      if (d > P.edge - 1.2 + Math.sin(Math.atan2(v, u) * 5 + 1.3) * 0.9 + jit * 0.8) continue;
      out.push({ u, v, pave: 0.12 + 0.55 * Math.max(0, 1 - (d - P.rim) / (P.edge - P.rim)) + jit * 0.22, tw, k });
      continue;
    }
    /* the stair: `w` how far round from where it begins (0 to 1 a turn), `s` how far along the whole climb */
    let w = Math.atan2(v, u) / (Math.PI * 2); if (w < 0) w += 1;
    /* which turn of the stair a column is on: the stair's middle line comes in by `pitch` a turn, so the turn whose line
       passes nearest; across its width a turn is level, along it it climbs */
    const n = Math.round((P.rim - d) / P.pitch - w), s = (w + n) / P.turns;
    if (s < 0) { out.push({ u, v, pave: 0.25 + jit * 0.4, tw, k }); continue; }   /* outside the stair where it has not yet come round: pavement */
    if (s >= 1) { out.push({ u, v, h: P.foot + P.turns * P.rise + (jit - 0.5) * 0.24, s: 1, tw, k, crown: true }); continue; }
    let h = P.foot + s * P.turns * P.rise + (jit - 0.5) * 0.3;
    if (P.gaps.some(([g0, g1]) => s >= g0 && s < g1)) h = Math.max(0.6, h * (0.22 + k * 0.12));   /* broken off low */
    else {   /* across a turn, `o` from its outer edge (−0.5) to its inner (0.5): some of the outermost columns stand lower
                and some of the innermost higher, so the face each turn shows the one below is a ragged run of uprights,
                never a wall with a level top; the middle of the turn, where one walks, is left as it was (Session 3660) */
      const o = (P.rim - d) / P.pitch - w - n;
      if (o < -0.22 && tw > 0.35) h -= 0.25 + k * 0.7;
      else if (o > 0.25 && k > 0.5 && s > 0.04 && n < P.turns - 1) h += 0.3 + tw * 0.9;   /* not on the last turn, whose inner edge is the crown's */
    }
    out.push({ u, v, h, s, tw, k });
  }
  /* the crown: about the chest, which stands on the middle column, a ring of taller columns, open on the side its front
     faces (+u), so there is floor before it to stand on */
  for (const c of out) if (c.crown) { const d = Math.hypot(c.u, c.v); if (d > 1.0 && d < 2.8 && c.k < 0.55 && !(c.u > 0 && Math.abs(Math.atan2(c.v, c.u)) < 1.25)) c.h += 1.3 + c.tw * 2.2; }
  return out;
}

/* the stand's foot: the height of the grass at its middle, which the stair's heights are over */
export const columnsBase = (P = P0) => Land.heightAt(P.x, P.z);

/* What the stand does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock
   in its clearing and no grass through its pavement. It changes no height */
export function columnsPaint(g, { X, Z, disc, cut }, P = P0) {
  disc(P.x, P.z, P.edge + 7, '#300000', 4);
  const r = Math.abs(X(P.x + P.rim + 1) - X(P.x));
  cut(X(P.x) - r, Z(P.z) - r, X(P.x) + r, Z(P.z) + r, 8, () => { g.filter = 'blur(1px)'; g.fillStyle = '#00ff00'; g.beginPath(); g.arc(X(P.x), Z(P.z), r, 0, Math.PI * 2); g.fill(); });
}

const BASALT = [0x77726b, 0x7f7972, 0x6f6a64, 0x857e76, 0x7a746d, 0x7d7064, 0x6c6c6a], SEAM = 0x2e2b28, TOPS = [0x8a8378, 0x928a7e, 0x817a70], LICHEN = [0x8a8a5e, 0x9a9468, 0x7d8456], MOSS = [0x4f5e2c, 0x56662f, 0x485627];

export function buildColumns(scene, P) { return drain(buildColumnsSteps(scene, P)); }
export function* buildColumnsSteps(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('columns'), M = new Mesher(3631), base = columnsBase(P);
  const list = columnsList(P), yaw0 = P.yaw;   /* a column's flat sides face its neighbours: a drum's corners lie at its turn and every 60° after, and the grid's neighbours at 30° between them */
  const apo = P.step / 2 + 0.01, half = P.step / Math.sqrt(3) / 2 + 0.01;   /* a floor of three boxes that covers the step's whole hexagon, cracks and all */
  /* one side of a column: two half-faces that bow out a little to the middle, its two edges darker, so that from any side
     each column is its own upright with a dark crack down either edge, and a wall of them never reads as one flat face
     (Session 3660: from the ground, the stand read as stacked square blocks) */
  const EDGE = 0.68, BOW = 0.018;
  const prism = (y0, r0, r1, h, kf) => {
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2, am = (a0 + a1) / 2, rb = Math.cos(Math.PI / 6) + BOW;
      const A = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0], B = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0];
      const C = [Math.cos(a1) * r1, y0 + h, Math.sin(a1) * r1], D = [Math.cos(a0) * r1, y0 + h, Math.sin(a0) * r1];
      const F = [Math.cos(am) * r0 * rb, y0, Math.sin(am) * r0 * rb], T = [Math.cos(am) * r1 * rb, y0 + h, Math.sin(am) * r1 * rb];
      M.quad(F, A, D, T, kf, kf * EDGE, EDGE, 1); M.quad(B, F, T, C, kf * EDGE, kf, 1, EDGE);
    }
  };
  /* one column, its foot sunk in the turf and its top at `top`: long drums split at heights of its own (so no joint lines
     up with a neighbour's, as courses of masonry would), each a hair narrower or wider than the last with a dark seam
     where they meet, and a top that is paler, weathered, sometimes with lichen */
  const column = (x, z, foot, top, c) => {
    const tw = yaw0 + (c.tw - 0.5) * 0.12, len = top - foot, J = rng('columns:j:' + Math.round(x * 10) + ':' + Math.round(z * 10));
    const cuts = []; for (let y = foot + J.range(0.6, 2.6); y < top - 0.7; y += J.range(1.8, 3.6)) cuts.push(y);
    M.at(x, 0, z, tw); let y = foot;
    const ink = R.pick(BASALT);
    [...cuts, top].forEach((y1, i) => {
      const r = P.r * (1 - 0.03 * ((i + (c.k > 0.5 ? 1 : 0)) % 2));
      M.ink(ink, SURF.block, 0.08); prism(y, r, r, y1 - y, i === 0 ? 0.62 : 0.86);
      if (y1 < top) { M.ink(SEAM, SURF.block, 0.05); prism(y1 - 0.04, r * 0.97, r * 0.97, 0.08, 1); }
      y = y1;
    });
    if (len > 0) M.ink(c.k < 0.3 ? R.pick(LICHEN) : R.pick(TOPS), SURF.block, 0.12).drum(0, top, 0, P.r - 0.02, P.r * 0.8, 0.04, 6, true, 1);
    if (c.k > 0.82 && len > 1.4) M.ink(R.pick(MOSS), SURF.block, 0.12).at(x, 0, z, tw + 0.4).drum(0, top - 0.25, 0, P.r + 0.02, P.r + 0.02, 0.3, 6, false, 1);
  };
  let chest = null, hi = 0;
  yield; for (const c of list) { yield;
    const [x, z] = columnsAt(c.u, c.v, P), g = H(x, z), foot = g - 0.6, top = c.pave !== undefined ? g + c.pave : Math.max(base + c.h, g + 0.35 + c.tw * 0.25);   /* where the grass rises over the stair's foot, the stair begins at the grass */
    if (top < g + 0.08) continue;
    column(x, z, foot, top, c); hi = Math.max(hi, top);
    /* solid from the sides to under its top, and stood on at its top */
    if (top - g > 0.5) Z.circle(x, z, P.r * 0.88, foot, top - 0.4);
    for (let q = 0; q < 3; q++) Z.floor(x, z, apo, half, yaw0 + q * Math.PI / 3 + Math.PI / 2, top);
    if (c.crown && Math.hypot(c.u, c.v) < 0.1) chest = { id: P.id, x, z, yaw: P.yaw - Math.PI / 2, reach: P.reach };   /* its front to + u, the crown's open side */
  }
  /* ---- fallen columns in the grass about the stand: each a few drums lying end to end, fallen outward, the last
     tumbled askew; solid where they lie */
  yield; for (let f = 0; f < 7; f++) { yield;
    const ang = R.range(0, Math.PI * 2), d0 = P.edge + R.range(0.5, 4), dir = ang + R.range(-0.35, 0.35), n = R.int(2, 4), len = R.range(1.1, 1.7);
    let [px, pz] = columnsAt(Math.cos(ang) * d0, Math.sin(ang) * d0, P);
    for (let i = 0; i < n; i++) {
      const tilt = dir + (i === n - 1 ? R.range(-0.6, 0.6) : R.range(-0.08, 0.08)), cx = px + Math.cos(tilt) * len / 2, cz = pz - Math.sin(tilt) * len / 2, gy = H(cx, cz);
      M.ink(R.pick(BASALT), SURF.block, 0.1); M.m.makeRotationY(tilt).multiply(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(R.range(0, 1))).setPosition(cx - Math.cos(tilt) * len / 2, gy + P.r * 0.8, cz + Math.sin(tilt) * len / 2);
      M.drum(0, 0, 0, P.r, P.r, len - 0.05, 6, true, 0.85, true);
      Z.box(cx, cz, len / 2, P.r * 0.8, tilt, gy - 1, gy + P.r * 1.4);
      px += Math.cos(tilt) * (len + R.range(0.05, 0.35)); pz -= Math.sin(tilt) * (len + R.range(0.05, 0.35));
    }
  }
  yield; const mesh = yield* M.meshSteps('columns'); scene.add(mesh);
  return { mesh, chest, top: hi };
}
