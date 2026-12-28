/* global THREE */
// The swallow hole (Session 3559; backlog 1.14, "a land worth leaving the road for"): in the open upland meadow at the
// vale's south edge, between the wooded ridges, where nothing to find or fight stood within 200 m. The ground has fallen
// in: a round shaft in the grey stone under the turf, 20 m across and 13 to 15 m deep, its walls the rock's own beds
// stepped one over another, ferns and moss in their joints and the wet dark down them. One way down is the beds
// themselves: a broken stair of shelves where the softer courses weathered out, each about two metres under the last,
// curling a third of the way round the wall, so one can drop from shelf to shelf and climb back the same way. On the
// floor lie the blocks that came down with the roof, a heap of them against the far wall, and an ash has grown up out of
// the shade toward the light. Someone's chest is down there in the roots. On the rim a few old stakes are what is left of
// a fence that kept the sheep out, a cairn marks the place from across the meadow, and a rowan leans over the drop.
// Unlike the places before it, the land is cut here, as at the quarry (`cut`, called from `valeRaw` in world/land.js): a
// floor and a steep ring of land behind the drawn rock, the rim sagging into it. Every size, colour and place is a first
// guess. Three wolves have fallen in (world/valefour.js; Session 3565).
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { rng, smooth, lerp, drain } from '../core/util.js';
import { crownGeo } from '../render/flora.js';
import { G } from '../game/ctx.js';

/* `x`, `z`: the shaft's middle. `F`: its floor's height. `rF`: the floor's radius, where the drawn rock stands; the land
   is at the floor's height out to `rR`, three metres behind the face, and climbs to the meadow at `rW`. The land is a
   2 m grid, which cannot fall sheer: a triangle with a corner on the climb leans as far as its other corners, nearly
   three metres. Nearer the face, the leaning land stood out of the walls' foot as grey points, and a body on the lowest
   shelf stood on it and slid off it as off a cliff. Behind the climb it sinks in a trench under the rim: so none of the
   land is drawn there under the rim's height (`swallowHoles`, render/terrain.js), and the floor and the rim's stone,
   a limestone pavement, are drawn here instead. The meadow may sag
   toward the rim out to `rS` by up to `sag`. The shelves: how many, the angle (radians, from + x toward + z) the first begins at, the
   arc each spans, and how far each stands out of the wall; their tops are evenly spaced from the rim to the floor. Each thing by its place */
export const SWALLOW = {
  id: 'sinkhole', reach: 2,
  x: -470, z: 872, F: 16.6, rF: 10, rR: 12.9, rW: 13.5, rS: 19, sag: 0,
  shelf: { n: 6, a0: -2.2, arc: 0.43, out: 2.1 },
  ash: { a: 0.75, r: 4.2 },
  heap: { a: 2.3, r: 7.4 },
  chest: { a: 0.62, r: 8.3 },
  cairn: { a: -2.05, r: 18.6 },
  rowan: { a: 2.45, r: 17.6 },
  /* where its jump-ins stand: on the rim by the cairn, looking in; and on the floor by the ash, looking at the shelves */
  from: { a: -1.75, r: 22.5 },
  low: { a: 2.6, r: 3 },
};
const P0 = SWALLOW;
/* a point at angle a and radius r about the middle */
export const swallowAt = (a, r, P = P0) => [P.x + Math.cos(a) * r, P.z + Math.sin(a) * r];

/* the vale's land, cut: called last in `valeRaw` (world/land.js) */
export function cut(h, x, z, P = P0) {
  const dx = x - P.x, dz = z - P.z; if (Math.abs(dx) > P.rS + 1 || Math.abs(dz) > P.rS + 1) return h;
  const r = Math.hypot(dx, dz); if (r >= P.rS) return h;
  const hs = h - P.sag * smooth(P.rS, P.rW, r);   /* the rim, slumping in */
  if (r <= P.rR) return P.F;
  if (r <= P.rW) return lerp(P.F, hs, (r - P.rR) / (P.rW - P.rR));
  return hs;
}
/* where its land is not drawn (world/land.js, `HOLES`; render/terrain.js): within the leaning triangles' reach of the
   climb, under a plane laid through the meadow round the rim, a little below it */
export function swallowHoles(P = P0) {
  return [{ x: P.x, z: P.z, r: P.rW + 2.9, plane() {
    let n = 0, sy = 0, sxx = 0, szz = 0, sxy = 0, szy = 0;
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, dx = Math.cos(a) * (P.rW + 3.2), dz = Math.sin(a) * (P.rW + 3.2), y = Land.heightAt(P.x + dx, P.z + dz); n++; sy += y; sxx += dx * dx; szz += dz * dz; sxy += dx * y; szy += dz * y; }
    return [sy / n - 0.3, sxy / sxx, szy / szz];
  } }];
}
/* no tree in it or on its rim (world/land.js, `valeForest`) */
export function bare(x, z, P = P0) { return smooth(P.rS + 8, P.rS + 2, Math.hypot(x - P.x, z - P.z)); }
/* What it does to the vale's paint (world/land.js, `valePaint`, which hands in its brushes): no tree or strewn rock in it
   or round its rim, and a sheep's path worn round the rim outside the stakes */
export function swallowPaint(g, { stroke, disc }, P = P0) {
  disc(P.x, P.z, P.rW + 3.5, '#180000', 2);
  const ring = []; for (let i = 0; i <= 40; i++) { const a = -2.9 + i / 40 * 3.6; const [x, z] = swallowAt(a, P.rS + 2.2 + Math.sin(i * 0.7) * 0.6, P); ring.push({ x, z }); }
  stroke(ring, 1.3, '#400000', 1.2);
}

const LIME = [0x9a968b, 0x8f8b80, 0xa39f93, 0x87837a, 0x95918a], DARK = [0x6f6c65, 0x67645d, 0x77736b];
const MOSS = [0x5a6a38, 0x4f6034, 0x667340, 0x55653a], FERN = [0x4d6b2e, 0x5a7834, 0x46622a], WET = 0x6c6962, CAP = 0x938f85, CLINT = [0x7e7a71, 0x77736b, 0x858178, 0x716e66, 0x7b7870], FLOORC = 0x4f5a33, EARTH = [0x544a36, 0x4a4431, 0x56603a], TUFT = [0x5b6638, 0x606a3c, 0x55603a];
const BARK = 0x6e6a60, ROWANB = 0x5a4c3e, STAKE = 0x5b4d3d, BERRY = [0xb0281a, 0xc23a1e, 0x9e2016];

export function buildSwallow(g) { return drain(buildSwallowSteps(g)); }
export function* buildSwallowSteps(scene, P = P0) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('sinkhole'), M = new Mesher(3559);
  const A = (a, r) => swallowAt(a, r, P), TAU = Math.PI * 2, F = P.F;
  /* the rim's height at angle a: the meadow just past the leaning triangles' reach (any nearer, the land's grid leans down
     toward the climb, and the rim stood a metre and more low in places) */
  const rimAt = (a) => H(...A(a, P.rW + 3.2));
  /* a block of stone turned to face the middle: its middle at angle a, inner face at radius r0, `d` deep, `len` along
     the wall, from y0 to y1. The box's own x runs along the wall (yaw −a − π/2: see world/collide.js) */
  const yawOf = (a) => -a - Math.PI / 2;
  const block = (a, r0, d, len, y0, y1, col, surf = SURF.block, foot = 0.92) => {
    const [x, z] = A(a, r0 + d / 2);
    M.ink(col, surf, 0.1).at(x, 0, z, yawOf(a)).box(0, (y0 + y1) / 2, 0, len / 2, (y1 - y0) / 2, d / 2, 0, foot);
  };

  /* ---- the walls: the rock's beds, course over course, each a ring of blocks round the shaft, its face standing out a
     little more or less than the one under it (a hard bed proud, a soft one weathered back). The land behind them climbs
     from the floor to the meadow and is never seen. Each column of the ring is solid at its innermost face, and its top
     is stood on: the rim's edge */
  const NS = 44, step = TAU / NS, beds = [];
  /* each bed: its foot, its top, how far it stands back, how much and how often it wanders in and out round the shaft,
     and its tone (a bed is one stone all round, so the beds read as the rock's strata, not as masonry) */
  yield; { let y = F - 0.6; while (y < F + 16) { const t = R.range(0.6, 1.5); beds.push({ y0: y, y1: y + t, back: R.range(0.04, 0.36), wav: R.range(0.06, 0.2), k: R.int(2, 5), ph: R.range(0, TAU), col: R() < 0.3 ? R.pick(DARK) : R.pick(LIME) }); y += t; } }
  yield; for (let i = 0; i < NS; i++) { yield;
    const a = (i + 0.5) * step, top = rimAt(a) - 0.16, len = 2 * P.rF * Math.sin(step / 2) + 0.1, d = P.rW - P.rF + 3.75;
    const wet = R() < 0.22;   /* the wet that runs down from the rim darkens a column's faces */
    let inner = 0;
    for (const B of beds) {
      const y0 = B.y0 + R.range(-0.03, 0.03), last = B.y1 >= top - 0.4;   /* the last bed under the rim is carried up to it */
      if (y0 >= top - 0.2) break;
      const b = Math.max(0, B.back + B.wav * Math.sin(a * B.k + B.ph) + R.range(-0.02, 0.02)), hi = last ? top : B.y1, r0 = P.rF - 0.45 + b;
      inner = Math.max(inner, 0.45 - b);
      block(a + R.range(-0.01, 0.01), r0, d, len, y0, hi, B.col, SURF.ruin);
      if (wet) { const [x, z] = A(a, r0 - 0.012); M.ink(WET, SURF.plain, 0.05).at(x, 0, z, yawOf(a)).box(R.range(-0.15, 0.15), (y0 + hi) / 2, 0, R.range(0.18, 0.4), (hi - y0) / 2, 0.01, 0, 1); }
      /* the bedding line under each: a dark seam */
      if (y0 > F + 0.2) { const [x, z] = A(a, r0 - 0.01); M.ink(0x5d5a53, SURF.plain, 0.06).at(x, 0, z, yawOf(a)).box(0, y0 + 0.015, 0, len / 2 - 0.02, 0.025, 0.02, 0, 1); }
      /* moss and ferns along the beds, more of them low down where it is wet */
      const damp = 1 - (y0 - F) / 14;
      if (R() < 0.12 + damp * 0.25) { const [x, z] = A(a + R.range(-step * 0.4, step * 0.4), r0 - 0.04); M.ink(R.pick(MOSS), SURF.plaster, 0.18).at(x, 0, z, yawOf(a)).box(R.range(-0.3, 0.3), hi - 0.02, 0, R.range(0.2, 0.55), R.range(0.03, 0.08), 0.06, 0, 1); }
      if (y0 > F + 1 && R() < 0.1 + damp * 0.16) fern(a + R.range(-step * 0.4, step * 0.4), r0 - 0.05, hi, R.range(0.35, 0.6));
      if (last) break;
    }
    /* the rim's top: limestone pavement from the shaft's lip out to under the meadow's turf, as the rock lies bare round
       such holes: clints, blocks a metre or two across split by grikes, the dark cracks between them, with grass and
       fern in the cracks. Under them a dark ring, which is what shows down a grike. The meadow's turf comes in over the
       outer clints where its land stands higher than they do, so the stone's edge is ragged */
    { const a0 = i * step, a1 = (i + 1) * step, t0 = rimAt(a0) - 0.12, t1 = rimAt(a1) - 0.12, ri = P.rF - 0.48, ro = P.rF - 0.45 + d + 0.2;
      const pt = (aa, rr, y) => { const [x, z] = A(aa, rr); return [x, y, z]; };
      M.ink(0x3f3d38, SURF.plain, 0.05).at(0, 0, 0, 0);
      face(pt(a1, ri, t1 - 0.3), pt(a0, ri, t0 - 0.3), pt(a0, ro, t0 - 0.3), pt(a1, ro, t1 - 0.3), (([mx, mz]) => [mx, t0 + 5, mz])(A(a, ri + 1)));
      face(pt(a0, ri, t0 - 0.45), pt(a0, ri, t0 - 0.05), pt(a1, ri, t1 - 0.05), pt(a1, ri, t1 - 0.45), [P.x, (t0 + t1) / 2, P.z]);
    }
    /* solid from under the floor to the rim at its innermost face, and stood on at the rim */
    const ri = P.rF - inner, [cx, cz] = A(a, ri + d / 2);
    Z.box(cx, cz, len / 2 + 0.02, d / 2, yawOf(a), F - 2, top - 0.05);
    Z.floor(cx, cz, len / 2 + 0.02, d / 2, yawOf(a), top + 0.04);
  }
  /* the clints themselves, ring by ring round the shaft, each of its own length so that no grike runs on from one ring
     into the next; the rings' edges wander in and out. Each is a slab of the grey stone, its top a little proud or sunk */
  yield; { const ro = P.rF - 0.45 + (P.rW - P.rF + 3.75) + 0.2, edge = (k, a) => [P.rF - 0.48, 11.9 + 0.45 * Math.sin(a * 3 + 1.3) + 0.25 * Math.sin(a * 7 + 0.4), 14.3 + 0.5 * Math.sin(a * 4 + 2.1) + 0.3 * Math.sin(a * 9), ro][k];
    for (let k = 0; k < 3; k++) {
      let a = R.range(0, 0.3); const end = a + TAU;
      while (a < end - 0.02) {
        const rm0 = (edge(k, a) + edge(k + 1, a)) / 2, da = Math.min(end - a, R.range(1.0, 2.3) / rm0), am = a + da / 2;
        const rA = edge(k, am) + (k ? 0.08 : 0), rB = edge(k + 1, am) - 0.08, rm = (rA + rB) / 2, len = 2 * rm * Math.sin(da / 2) - R.range(0.1, 0.22);
        const ty = rimAt(am) - 0.12 + R.range(-0.06, 0.04), [x, z] = A(am, rm), yaw = yawOf(am) + R.range(-0.04, 0.04);
        M.ink(R.pick(CLINT), SURF.plain, 0.12).at(x, 0, z, yaw).box(0, ty - 0.22, 0, len / 2, 0.22, (rB - rA) / 2 - R.range(0, 0.06), 0, 0.75);
        if (R() < 0.35) M.ink(R.pick(MOSS), SURF.plaster, 0.16).at(x, 0, z, yaw).box(R.range(-0.3, 0.3), ty + 0.005, R.range(-0.3, 0.3), R.range(0.12, 0.35), 0.012, R.range(0.1, 0.3), R.range(0, 3), 1);
        if (R() < 0.3) { const pit = R.range(0.08, 0.16); M.ink(0x6d6a63, SURF.plain, 0.06).at(x, 0, z, yaw).box(R.range(-0.4, 0.4), ty + 0.004, R.range(-0.4, 0.4), pit, 0.006, pit * 0.8, R.range(0, 3), 1); }
        /* grass and fern in the grike that follows it, and in the one outside it */
        if (R() < 0.45) { const [gx, gz] = A(a + da, rm); for (let f = 0; f < 4; f++) M.ink(R.pick(TUFT), SURF.plaster, 0.12).at(gx, ty - 0.12, gz, yawOf(a) + R.range(-0.6, 0.6)).box(R.range(-0.08, 0.08), 0.13, R.range(-0.25, 0.25), 0.02, 0.15, R.range(0.1, 0.22), R.range(-0.3, 0.3), 1); }
        if (k < 2 && R() < 0.35) { const [gx, gz] = A(am + R.range(-da, da) * 0.4, rB + 0.08); for (let f = 0; f < 4; f++) M.ink(R.pick(TUFT), SURF.plaster, 0.12).at(gx, ty - 0.12, gz, yaw + R.range(-0.6, 0.6)).box(R.range(-0.25, 0.25), 0.13, 0, R.range(0.1, 0.22), 0.15, 0.02, R.range(-0.3, 0.3), 1); }
        a += da;
      }
    }
  }
  /* a quad turned so that its outside faces `out` (as the quarry's faces are drawn, world/quarry.js) */
  function face(a, b, c, d, out, k = [1, 1, 1, 1]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    if (nx * (out[0] - mx) + ny * (out[1] - my) + nz * (out[2] - mz) >= 0) M.quad(a, b, c, d, ...k); else M.quad(d, c, b, a, k[3], k[2], k[1], k[0]);
  }
  /* a fern: fronds in a fan out of a joint, at angle a on the wall's face r0, height y */
  function fern(a, r0, y, s) {
    const [x, z] = A(a, r0);
    for (let k = 0; k < 5; k++) { const t = (k - 2) * 0.38; M.ink(R.pick(FERN), SURF.plaster, 0.16).at(x, y, z, yawOf(a) + t).box(0, 0.04 + s * 0.25, -s * 0.45, 0.06, 0.02, s * 0.5, 0, 1); }
  }

  /* ---- the shelves: the stair the beds left, each a slab standing out of the wall, its top `drop` under the last's,
     curling round from the first, under the rim's edge, to the last over the floor, the steps even (under two metres).
     Each slab's end meets the next's, so each is a drop down, or a jump and a pull up */
  const S = P.shelf, shelves = [], rim0 = rimAt(S.a0) - 0.12;   /* the steps even, from the rim's stone at the first down to the floor */
  yield; for (let k = 0; k < S.n; k++) { yield;
    const a = S.a0 + k * S.arc, y = rim0 - (rim0 - F) * (k + 1) / (S.n + 1);
    if (y < F + 1.2) break;
    const r0 = P.rF - 0.45 - S.out, n = 3;
    for (let j = 0; j < n; j++) {
      const aj = a + (j - (n - 1) / 2) * S.arc / n, len = 2 * (r0 + S.out / 2) * Math.sin(S.arc / n / 2) + 0.2, th = R.range(0.55, 0.75);
      block(aj, r0 + R.range(-0.06, 0.06), S.out + 0.5, len, y - th, y, R.pick(LIME));
      /* its underside, weathered back to the wall in a wedge */
      block(aj, r0 + 0.5, S.out, len * 0.92, y - th - 0.5, y - th, R.pick(DARK));
      if (R() < 0.6) { const [x, z] = A(aj + R.range(-0.08, 0.08), r0 + R.range(0.3, 1.6)); M.ink(R.pick(MOSS), SURF.plaster, 0.18).at(x, y + 0.01, z, R.range(0, 6)).box(0, 0, 0, R.range(0.2, 0.45), 0.02, R.range(0.15, 0.35), 0, 1); }
      const [cx, cz] = A(aj, r0 + (S.out + 0.5) / 2);
      /* solid down to the next shelf's top, so one walking along that shelf stops at this one's end and jumps from there,
         not under its overhang, where the jump struck its underside and the pull up was never begun */
      Z.box(cx, cz, len / 2, (S.out + 0.5) / 2, yawOf(aj), y - (rim0 - F) / (S.n + 1) - 0.05, y - 0.05);
      Z.floor(cx, cz, len / 2, (S.out + 0.5) / 2, yawOf(aj), y);
    }
    shelves.push({ a, y });
  }

  /* ---- the floor itself, the land's not being drawn here: earth and moss, darker toward the wall where it is wet */
  yield; { const NF = 48, rr = P.rF - 0.3, mid = [P.x, F + 0.012, P.z];
    for (let i = 0; i < NF; i++) { const a0 = i / NF * TAU, a1 = (i + 1) / NF * TAU, [x0, z0] = A(a0, rr), [x1, z1] = A(a1, rr), [x2, z2] = A(a0, rr * 0.55), [x3, z3] = A(a1, rr * 0.55);
      M.ink(FLOORC, SURF.plaster, 0.06).at(0, 0, 0, 0); face([x2, F + 0.012, z2], [x0, F + 0.012, z0], [x1, F + 0.012, z1], [x3, F + 0.012, z3], [x0, F + 5, z0], [1, 0.8, 0.8, 1]);
      M.ink(FLOORC, SURF.plaster, 0.06); { const b = [x3, F + 0.012, z3], c = [x2, F + 0.012, z2];   /* turned to face up: (b − a) × (c − a) has a positive y */
        if ((b[2] - mid[2]) * (c[0] - mid[0]) - (b[0] - mid[0]) * (c[2] - mid[2]) > 0) M.tri(mid, b, c); else M.tri(mid, c, b); } }
    for (let i = 0; i < 18; i++) { const a = R.range(0, TAU), r = R.range(2, P.rF - 1.5), [x, z] = A(a, r); M.ink(R.pick(EARTH), SURF.plaster, 0.1).at(x, F + 0.02, z, R.range(0, 6)).box(0, 0, 0, R.range(0.6, 1.4), 0.008, R.range(0.5, 1.1), 0, 1); }
  }

  /* ---- the floor: blocks that came down with the roof, a heap against the far wall and others lying where they fell,
     moss over the stone and ferns in the wet */
  const rock = (x, z, s, yaw, tilt = 0) => {
    const y = F, hx = s * R.range(0.8, 1.3), hy = s * R.range(0.45, 0.8), hz = s * R.range(0.7, 1.1);
    /* a fallen block, tipped as it landed, a second smaller one broken off against it, and moss on its upper side */
    const tip = (px, py, pz, ex, ey, ez, ya, pitch, roll) => { M.m.makeRotationY(ya).multiply(new THREE.Matrix4().makeRotationZ(pitch)).multiply(new THREE.Matrix4().makeRotationX(roll)).setPosition(px, py, pz); M.box(0, 0, 0, ex, ey, ez, 0, 0.8); };
    M.ink(R.pick(LIME), SURF.plain, 0.12); tip(x, y + hy - 0.2 + tilt, z, hx, hy, hz, yaw, R.range(-0.18, 0.18), R.range(-0.15, 0.15));
    M.ink(R.pick(DARK), SURF.plain, 0.12); tip(x + Math.cos(yaw) * hx * 0.9, y + hy * 0.45, z - Math.sin(yaw) * hx * 0.9, hx * 0.45, hy * 0.55, hz * 0.6, yaw + R.range(-0.6, 0.6), R.range(-0.3, 0.3), R.range(-0.3, 0.3));
    if (R() < 0.6) M.ink(R.pick(MOSS), SURF.plaster, 0.16).at(x, 0, z, yaw).box(R.range(-hx, hx) * 0.3, y + hy * 2 - 0.16 + tilt, R.range(-hz, hz) * 0.3, hx * R.range(0.3, 0.5), 0.025, hz * R.range(0.25, 0.4), R.range(0, 3), 1);
    Z.box(x, z, hx, hz, yaw, y - 1, y + hy * 2 - 0.2 + tilt);
    Z.floor(x, z, hx * 0.9, hz * 0.9, yaw, y + hy * 2 - 0.15 + tilt);
  };
  yield; { const [hx, hz] = A(P.heap.a, P.heap.r);
    rock(hx, hz, 1.25, 0.4, 0.9); rock(hx + 1.3, hz - 1.6, 0.95, 1.4, 0.3); rock(hx - 1.6, hz + 1.2, 1.0, 2.2, 0.2);
    rock(hx - 0.4, hz - 2.2, 0.7, 0.9); rock(hx + 2.2, hz + 0.6, 0.6, 2.8); }
  yield; for (const [a, r, s] of [[2.6, 5.5, 0.8], [3.5, 3.2, 0.55], [-1.2, 5.8, 0.65], [-0.5, 2.4, 0.4], [4.4, 6.5, 0.5], [1.9, 7.8, 0.6]]) { const [x, z] = A(a, r); rock(x, z, s, R.range(0, 6)); }
  yield; for (let i = 0; i < 40; i++) { yield;
    const a = R.range(0, TAU), r = Math.sqrt(R()) * (P.rF - 0.8), [x, z] = A(a, r);
    if (R() < 0.5) M.ink(R.pick(MOSS), SURF.plaster, 0.18).at(x, F + 0.02, z, R.range(0, 6)).box(0, 0, 0, R.range(0.3, 0.9), 0.025, R.range(0.25, 0.7), 0, 1);
    else { const k = R.range(0.06, 0.18); M.ink(R.pick(LIME), SURF.block, 0.1).at(x, F, z, R.range(0, 6)).box(0, k * 0.5, 0, k * 1.3, k * 0.7, k, 0, 0.8); }
  }
  yield; for (let i = 0; i < 14; i++) { const a = R.range(0, TAU), r = P.rF - R.range(0.6, 1.8), [x, z] = A(a, r), s = R.range(0.5, 0.85), at = Math.atan2(z - P.z, x - P.x);
    for (let k = 0; k < 7; k++) { const t = (k / 7) * TAU; M.ink(R.pick(FERN), SURF.plaster, 0.16).at(x, F, z, t).box(0, s * 0.3, -s * 0.4, 0.07, 0.02, s * 0.45, 0, 1); } void at; }

  /* ---- the ash, grown up out of the shade toward the light: a tall trunk leaning to the middle, bare low down, its
     crown under the rim (the crown is the wood's own leaf, below) */
  const ashAt = A(P.ash.a, P.ash.r), ashH = 10.5;
  yield; { const [x, z] = ashAt, lean = [0.18, 0, -0.12];
    const segs = [[0, 0, 0, 0.34], [lean[0] * 3, 3, lean[2] * 3, 0.28], [lean[0] * 6, 6, lean[2] * 6, 0.21], [lean[0] * 8.5, ashH - 1, lean[2] * 8.5, 0.12]];
    for (let i = 0; i < segs.length - 1; i++) {
      const a = segs[i], b = segs[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
      M.m.makeRotationY(Math.atan2(-dz, dx)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(dy, Math.hypot(dx, dz)) - Math.PI / 2)).setPosition(x + a[0], F + a[1] - (i ? 0 : 0.3), z + a[2]);
      M.ink(BARK, SURF.wood, 0.1).drum(0, 0, 0, a[3], b[3], len + (i ? 0.05 : 0.3), 8, false, 0.9);
    }
    for (const [h, yaw, pitch, L] of [[5.2, 0.6, 0.7, 2.6], [6.4, 2.8, 0.6, 2.4], [7.6, -1.4, 0.55, 2.2], [8.6, 1.7, 0.5, 1.8]]) {
      M.m.makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationZ(pitch - Math.PI / 2)).setPosition(x + lean[0] * h, F + h, z + lean[2] * h);
      M.ink(BARK, SURF.wood, 0.1).drum(0, 0, 0, 0.09, 0.035, L, 6, false, 0.9);
    }
    /* its roots over the stone */
    for (let k = 0; k < 5; k++) { const t = k / 5 * TAU + 0.3; M.m.makeRotationY(t).multiply(new THREE.Matrix4().makeRotationZ(-1.35)).setPosition(x, F + 0.2, z); M.ink(BARK, SURF.wood, 0.1).drum(0, 0, 0, 0.14, 0.04, 1.5, 5, false, 0.9); }
    Z.circle(x, z, 0.38, F - 1, F + 9);
  }

  /* ---- the chest, at the wall's foot under the last shelf, its front to the middle */
  const [chx, chz] = A(P.chest.a, P.chest.r);
  const chest = { id: P.id, x: chx, z: chz, yaw: Math.atan2(-(P.x - chx), -(P.z - chz)), reach: P.reach };

  /* ---- the rim: the stakes of the old fence, some leaning, some gone; the cairn; the rowan leaning over the drop */
  yield; for (let i = 0; i < 26; i++) { yield;
    if (R() < 0.3) continue;
    const a = i / 26 * TAU + R.range(-0.05, 0.05); if (Math.abs(Math.atan2(Math.sin(a - P.cairn.a), Math.cos(a - P.cairn.a))) < 0.12) continue;
    const [x, z] = A(a, P.rS - 1.2), y = H(x, z), h = R.range(0.7, 1.3), lean = R() < 0.3 ? R.range(-0.5, 0.5) : R.range(-0.1, 0.1);
    M.m.makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(lean)).setPosition(x, y - 0.25, z);
    M.ink(STAKE, SURF.wood, 0.14).drum(0, 0, 0, 0.06, 0.05, h + 0.25, 5, true, 0.9);
    Z.circle(x, z, 0.08, y - 1, y + h);
  }
  yield; { const [x, z] = A(P.cairn.a, P.cairn.r), y = H(x, z); let yy = y - 0.1;
    for (let k = 0; k < 7; k++) { const s = 0.75 - k * 0.09, t = s * R.range(0.42, 0.6); M.ink(R.pick(LIME), SURF.block, 0.12).at(x + R.range(-0.06, 0.06), 0, z + R.range(-0.06, 0.06), R.range(0, 6)).box(0, yy + t, 0, s, t, s * R.range(0.8, 1), 0, 0.86); yy += t * 1.85; }
    Z.circle(x, z, 0.7, y - 1, yy); }
  const rowanAt = A(P.rowan.a, P.rowan.r);
  yield; { const [x, z] = rowanAt, y = H(x, z), toward = P.rowan.a + Math.PI;   /* it leans in, over the drop */
    const lx = Math.cos(toward), lz = Math.sin(toward);
    const pts = [[0, 0, 0.19], [0.7, 1.4, 0.15], [1.8, 2.6, 0.11], [3.0, 3.4, 0.07]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = (b[0] - a[0]) * lx, dz = (b[0] - a[0]) * lz, dy = b[1] - a[1], len = Math.hypot(dx, dy, dz);
      M.m.makeRotationY(Math.atan2(-dz, dx)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(dy, Math.hypot(dx, dz)) - Math.PI / 2)).setPosition(x + a[0] * lx, y + a[1] - (i ? 0 : 0.25), z + a[0] * lz);
      M.ink(ROWANB, SURF.wood, 0.12).drum(0, 0, 0, a[2], b[2], len + (i ? 0.04 : 0.25), 7, false, 0.9);
    }
    for (let i = 0; i < 26; i++) { const cx = x + lx * R.range(1.8, 3.6) + R.range(-1.1, 1.1), cz = z + lz * R.range(1.8, 3.6) + R.range(-1.1, 1.1), cy = y + R.range(2.6, 3.7);
      for (let k = 0; k < 5; k++) M.ink(R.pick(BERRY), SURF.plain, 0.1).at(0, 0, 0, 0).box(cx + R.range(-0.12, 0.12), cy + R.range(-0.08, 0.04), cz + R.range(-0.12, 0.12), 0.035, 0.035, 0.035, 0, 1); }
    Z.circle(x, z, 0.2, y - 1, y + 1.6);
  }

  yield; const mesh = yield* M.meshSteps('sinkhole'); scene.add(mesh);
  /* the two crowns: the wood's broad leaf on puffs of their own (as the ring fort's hawthorn is made, world/rath.js) */
  const mat = G.flora && G.flora.made.leafMats.broad, V = (a, b, c) => new THREE.Vector3(a, b, c);
  if (mat) {
    const tree = (name, [x, z], y, puffs, tint) => { const m = new THREE.Mesh(crownGeo(puffs, rng(name), tint, 0.42), mat); m.name = name; m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); };
    tree('sinkhole:ash', ashAt, F, [{ c: V(1.4, ashH - 0.6, -0.9), r: V(2.4, 1.4, 2.2) }, { c: V(0.2, ashH - 1.8, 0.6), r: V(1.6, 1.0, 1.5) }, { c: V(2.4, ashH - 1.6, -2.0), r: V(1.4, 0.9, 1.3) }, { c: V(0.8, ashH - 3.2, -0.2), r: V(1.3, 0.8, 1.2) }],
      [[0.07, 0.13, 0.04], [0.06, 0.115, 0.035], [0.08, 0.14, 0.045]]);
    const [rx, rz] = rowanAt, lx = Math.cos(P.rowan.a + Math.PI), lz = Math.sin(P.rowan.a + Math.PI);
    tree('sinkhole:rowan', rowanAt, H(rx, rz), [{ c: V(lx * 2.9, 3.7, lz * 2.9), r: V(1.6, 0.85, 1.5) }, { c: V(lx * 1.8 + 0.4, 3.2, lz * 1.8 - 0.4), r: V(1.0, 0.6, 0.9) }, { c: V(lx * 3.5 - 0.4, 3.3, lz * 3.5 + 0.5), r: V(0.9, 0.55, 0.85) }],
      [[0.06, 0.1, 0.03], [0.055, 0.095, 0.03], [0.07, 0.11, 0.035]]);
  }
  return { mesh, chest, shelves };
}
