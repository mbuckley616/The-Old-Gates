/* global THREE */
// The barrow (Session 3389; backlog 1.14, "a land worth leaving the road for"): an old burial mound on the open shelf
// over the bay's south shore, where nothing stood. A round mound of turf, 30 m across and over five high, held at its
// foot by a ring of kerb stones; in its east side a forecourt cut back between two walls of upright slabs to a low
// doorway under a lintel; behind the door a passage of slabs under capstones, and at its end one chamber, taller, with
// a bier at the back and a chest before it. The Uncleared keep the chamber; by night two Wraiths hang about the mound
// outside, and are gone at dawn. The mound is walked over (a jump clears the kerb), and what is under it is roofed.
// Where it stands and its sizes are `BARROW` (world/layout.js). Its frame is a tor's: + x east, + z south, turned by
// `BARROW.yaw`, and its door looks along its own -z, as a body faces. Every number a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { BARROW, barrowAt } from './layout.js';
import { rng, fbm, drain } from '../core/util.js';
import { G } from '../game/ctx.js';
import { GLOWS } from './cavedark.js';
import { mergeGeos } from '../render/shared.js';
import { under } from './under.js';   /* what is heard inside (Session 3404), on a line of its own */

const P = BARROW, R0 = P.r, RF = P.face, T0 = P.splay;
const STONE = [0x86827a, 0x8f8a80, 0x7b776f, 0x928c7f, 0x807b72];   /* the slabs and the kerb: a grey granite, lichened */
const TURF = [0.036, 0.064, 0.02], TURF2 = [0.052, 0.076, 0.024];   /* the turf under the blades: the grass's own green at its roots (render/shared.js, `grassTint`) */
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* the forecourt: the mound is cut away beyond the doorway's face, between two rays `splay` either side of the door's line */
const inCourt = (lx, lz) => { const r = Math.hypot(lx, lz); return r > RF - 0.02 && lz < 0 && Math.abs(Math.atan2(lx, -lz)) < T0; };
/* what is hollow under it, in its frame: the passage and the chamber, as rectangles [x0, x1, z0, z1] */
const DOOR_Z = -RF * Math.cos(T0);
export const VOID = { pass: [-P.pass.hw, P.pass.hw, DOOR_Z, P.room.z0], room: [-P.room.hw, P.room.hw, P.room.z0, P.room.z1] };
const HOLE = [-(P.room.hw + 0.7), P.room.hw + 0.7, DOOR_Z - 0.3, P.room.z1 + 0.7];   /* what the two kinds of floor over it divide at */
const inBox = (b, lx, lz, e = 0) => lx > b[0] - e && lx < b[1] + e && lz > b[2] - e && lz < b[3] + e;

/* the mound's height over its floor's level at a place of its frame, or null beyond its foot: a dome flat on top and
   steepest at the kerb, a little lumpy, laid on the land at its edge (so its foot meets the grass wherever that lies)
   and on the floor's level at its middle */
function domeOf(gy) {
  return (lx, lz) => {
    const r = Math.hypot(lx, lz), t = r / R0; if (t >= 1) return null;
    const [wx, wz] = barrowAt(lx, lz), land = Land.heightAt(wx, wz), base = gy + (land - gy) * sm(0.4, 1, t);
    const lump = 0.22 * fbm(wx * 0.16, wz * 0.16, 2, 389) * (1 - Math.pow(t, 6));
    return base + (P.h + lump) * (1 - Math.pow(t, 2.4));
  };
}

export function buildBarrow(scene) { return drain(buildBarrowSteps(scene)); }
export function* buildBarrowSteps(scene) {
  const Z = Zones.vale, H = Land.heightAt, R = rng('barrow'), W = barrowAt, yaw = P.yaw;
  /* the floor's level: over the highest land under what is hollow, so that no ground comes up through it */
  let gy = -1e9; for (let lz = DOOR_Z - 0.6; lz <= P.room.z1 + 0.8; lz += 0.5) for (let lx = -P.room.hw - 0.8; lx <= P.room.hw + 0.8; lx += 0.5) gy = Math.max(gy, H(...W(lx, lz)));
  gy += 0.08;
  /* what is heard in it (world/under.js; Session 3404): a burial chamber, from the door in. The open air is gone a few
     strides down the passage; on the turf overhead you are in the open */
  yield; { const c = Math.cos(yaw), sn = Math.sin(yaw);
    under({ id: P.id, zone: 'vale', kind: 'chamber', size: P.room.z1 - P.room.z0, box: [P.x - R0, P.x + R0, P.z - R0, P.z + R0],
      at(x, y, z) {
        const dx = x - P.x, dz = z - P.z, lx = dx * c - dz * sn, lz = dx * sn + dz * c;
        if (y > gy + P.pass.h + 0.2 || y < gy - 1 || !(inBox(VOID.pass, lx, lz, 0.3) || inBox(VOID.room, lx, lz, 0.3))) return null;
        return { k: sm(0, 3, lz - DOOR_Z) };
      } }); }
  const dome = domeOf(gy), D = (lx, lz) => { const y = dome(lx, lz); return y === null ? H(...W(lx, lz)) : y; };
  const lowest = (x0, x1, z0, z1) => { let m = 1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) m = Math.min(m, D(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)); return m; };
  /* a solid from x0..x1, z0..z1 of the frame, from y0 (over the floor's level; null, from the deep) to `top` under the turf */
  const solid = (x0, x1, z0, z1, y0 = null, y1 = null) => { const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); return Z.box(x, z, (x1 - x0) / 2, (z1 - z0) / 2, yaw, y0 === null ? -1e9 : gy + y0, y1 === null ? lowest(x0, x1, z0, z1) - 0.15 : gy + y1); };

  // ---- the turf: rings about the middle, the forecourt left out, a skirt sunk into the grass beyond the foot
  const M = new Mesher(3389), SEG = 60, RINGS = [0, 1.6, 3.2, 4.8, 6.4, 7.8, RF, 10.4, 11.6, 12.7, 13.6, 14.3, 14.75, R0, R0 + 0.7];
  const vert = (i, j) => {
    const r = RINGS[i], a = (j / SEG) * Math.PI * 2, lx = Math.sin(a) * r, lz = -Math.cos(a) * r, [x, z] = W(lx, lz);
    const y = i === RINGS.length - 1 ? H(x, z) - 0.4 : D(lx, lz), n = fbm(x * 0.21, z * 0.21, 2, 41) * 0.5 + 0.5, t = r / R0;
    /* the door's path over the kerb's line is worn, and the crown a little yellower, as thin soil over stone is */
    const k = 0.86 + 0.3 * n, c = TURF.map((v, q) => (v + (TURF2[q] - v) * sm(0.35, 0.75, n) * (1 - t * 0.5)) * k);
    return { p: [x, y, z], c };
  };
  const V = RINGS.map((_, i) => Array.from({ length: SEG + 1 }, (_, j) => vert(i, j)));
  M.surf = SURF.plaster;
  yield; for (let i = 0; i < RINGS.length - 1; i++) for (let j = 0; j < SEG; j++) { yield;
    const a = ((j + 0.5) / SEG) * Math.PI * 2, rm = (RINGS[i] + RINGS[i + 1]) / 2;
    if (i >= RINGS.indexOf(RF) && inCourt(Math.sin(a) * rm, -Math.cos(a) * rm)) continue;
    const A = V[i][j], B = V[i][j + 1], C = V[i + 1][j + 1], E = V[i + 1][j];
    if (i === 0) { M.quadRGB(A.p, C.p, E.p, E.p, A.c, C.c, E.c, E.c); continue; }
    M.quadRGB(A.p, B.p, C.p, E.p, A.c, B.c, C.c, E.c);
  }
  const turf = M.mesh('barrow-turf');
  /* turf is one skin, not facets: each corner's normal is the mean of the faces that meet there, up */
  yield; { const g = turf.geometry, pos = g.attributes.position, nor = g.attributes.normal, sum = new Map(), key = (i) => Math.round(pos.getX(i) * 50) + ',' + Math.round(pos.getY(i) * 50) + ',' + Math.round(pos.getZ(i) * 50);
    for (let i = 0; i < pos.count; i += 3) {
      const a = new THREE.Vector3().fromBufferAttribute(pos, i), b = new THREE.Vector3().fromBufferAttribute(pos, i + 1), c = new THREE.Vector3().fromBufferAttribute(pos, i + 2), n = b.sub(a).cross(c.sub(a));
      if (n.y < 0) { n.negate(); for (const at of ['position', 'color', 'aSurf']) { const q = g.attributes[at], s = q.itemSize; for (let e = 0; e < s; e++) { const t = q.array[(i + 1) * s + e]; q.array[(i + 1) * s + e] = q.array[(i + 2) * s + e]; q.array[(i + 2) * s + e] = t; } } }
      for (let e = 0; e < 3; e++) { const k = key(i + e), v = sum.get(k); if (v) v.add(n); else sum.set(k, n.clone()); }
    }
    for (let i = 0; i < pos.count; i++) { const n = sum.get(key(i)).clone().normalize(); nor.setXYZ(i, n.x, n.y, n.z); }
    nor.needsUpdate = true; }
  scene.add(turf);
  /* and blades on it, since the land's own grass is planted on the land (render/grass.js) and the mound is not the land:
     each a leaf of two sides that sways in the wind as the kit's cloth does, in the grass's colours, lit as the turf is */
  yield; { const B = new Mesher(338900), N = 9000; B.surf = SURF.plain; B.jit = 0.12;
    for (let i = 0; i < N; i++) {
      const r = R0 * Math.sqrt(R()) * 0.995, a = R.range(0, Math.PI * 2), lx = Math.sin(a) * r, lz = -Math.cos(a) * r, f = R.range(0, Math.PI), w = R.range(0.05, 0.085), h = R.range(0.3, 0.58), ln = R.range(-0.16, 0.16);
      if (inCourt(lx, lz)) continue;
      const [x, z] = W(lx, lz), y = D(lx, lz) - 0.03, n = fbm(x * 0.21, z * 0.21, 2, 41) * 0.5 + 0.5, cx = Math.cos(f) * w, cz = Math.sin(f) * w, k = 0.85 + 0.3 * R();
      B.col.setRGB((0.06 + 0.04 * n) * k, (0.106 + 0.03 * n) * k, (0.026 + 0.008 * n) * k);
      const p0 = [x - cx, y, z - cz], p1 = [x + cx, y, z + cz], tip = [x - cz * ln * 4, y + h, z + cx * ln * 4];
      B.tri(p0, p1, tip, 0.45, 0.45, 1.25); B.tri(p1, p0, tip, 0.45, 0.45, 1.25);
    }
    const blades = B.mesh('barrow-grass'), g = blades.geometry, nor = g.attributes.normal, sf = g.attributes.aSurf;
    for (let i = 0; i < nor.count; i++) { nor.setXYZ(i, 0, 1, 0); if (i % 3 === 2) sf.setY(i, 0.45); }
    blades.castShadow = false; scene.add(blades); }

  // ---- the stone, in the barrow's own frame from the floor's level: lichen and damp by how low and how far in
  const S = new Mesher(33890);
  const day = (lz) => 0.52 + 0.48 * Math.exp(-Math.max(0, lz - DOOR_Z) / 6);   /* how much of the day reaches so far in */
  const shade = (hex, k) => { const c = new THREE.Color(hex); return c.multiplyScalar(k).getHex(); };
  let damp = 0.35; S.surfAt = (v, s) => (s === SURF.block ? 15 + 0.44 * Math.min(1, damp * Math.max(0.3, 1 - (v.y - gy) / 5)) : s);   /* a loose block's damp is what it carries over 15, to 0.45 (world/kit.js) */
  S.at(P.x, gy, P.z, yaw);
  const slab = (lx, y0, lz, hx, h, hz, tw = 0, k = 1, jit = 0.14) => S.ink(shade(R.pick(STONE), k), SURF.block, jit).box(lx, y0 + h / 2, lz, hx, h / 2, hz, tw, 0.78);
  const landY = (lx, lz) => H(...W(lx, lz)) - gy;
  /* a stone as it was split and stood up, not a cut block: its top narrower than its foot by `taper`, each top corner
     its own height (to `cut` under the stone's), the whole leaning by (`ox`, `oz`) at its top */
  const rough = (lx, y0, lz, hx, h, hz, tw = 0, k = 1, taper = 0.16, cut = 0.2, ox = 0, oz = 0) => {
    const c = Math.cos(tw), sn = Math.sin(tw), Pt = (x, y, z) => [lx + x * c + z * sn, y, lz - x * sn + z * c], Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const bot = Q.map(([a, b]) => Pt(a * hx, y0, b * hz)), mid = Q.map(([a, b]) => Pt(a * hx * R.range(0.97, 1.06) + ox * 0.3, y0 + h * R.range(0.4, 0.6), b * hz * R.range(0.97, 1.08) + oz * 0.3));
    const top = Q.map(([a, b]) => Pt(a * hx * (1 - taper * R.range(0.3, 1.5)) + ox, y0 + h - cut * R.range(0, 1) * Math.min(1, h), b * hz * (1 - taper * R.range(0.2, 1)) + oz));
    const ref = [lx, y0 + h / 2, lz], face = (A, Bq, C, E, ka, kb) => {
      const ux = Bq[0] - A[0], uy = Bq[1] - A[1], uz = Bq[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * ((A[0] + C[0]) / 2 - ref[0]) + ny * ((A[1] + C[1]) / 2 - ref[1]) + nz * ((A[2] + C[2]) / 2 - ref[2]) > 0) S.quad(A, Bq, C, E, ka, ka, kb, kb); else S.quad(Bq, A, E, C, ka, ka, kb, kb);
    };
    S.ink(shade(R.pick(STONE), k), SURF.block, 0.16);
    for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; face(bot[j], bot[n], mid[n], mid[j], 0.74, 0.95); face(mid[j], mid[n], top[n], top[j], 0.95, 1.03); }
    ref[1] = y0 - 5; face(top[0], top[1], top[2], top[3], 1.05, 1.05);
  };

  // the kerb: a ring of long stones on edge at the mound's foot, a few gone, one fallen out; taller either side of the forecourt
  const KN = 42;
  yield; for (let j = 0; j < KN; j++) { yield;
    const a = ((j + 0.5) / KN) * Math.PI * 2, off = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (off < T0 + 0.02) continue;
    const gone = [7, 19, 20, 31].includes(j), fell = j === 26, r = R0 + 0.1 + R.range(-0.12, 0.12) + (fell ? 1.5 : 0), lx = Math.sin(a) * r, lz = -Math.cos(a) * r, y = landY(lx, lz);
    const hx = R.range(0.86, 1.08), h = fell ? 0.5 : R.range(0.75, 1.3), hz = fell ? R.range(0.5, 0.62) : R.range(0.24, 0.36), tw = -a + R.range(-0.07, 0.07);
    if (gone) { R(); continue; }
    damp = 0.6; rough(lx, y - 0.45, lz, hx, h + 0.45, hz, tw, R.range(0.9, 1.06), 0.14, 0.3, 0, fell ? 0 : R.range(-0.2, -0.02));
    const [x, z] = W(lx, lz); Z.box(x, z, hx, hz, yaw + tw, -1e9, gy + y + h);
  }
  // the forecourt's two walls: upright slabs along each ray from the doorway's face out to the kerb, stepping down as the
  // mound does, the last of each a tall stone that stands clear
  yield; for (const sd of [-1, 1]) { yield;
    const n = 6, a = sd * T0, ux = Math.sin(a), uz = -Math.cos(a);
    for (let i = 0; i < n; i++) {
      const r = RF - 0.2 + (R0 + 0.5 - RF) * (i + 0.5) / n, lx = ux * r + sd * 0.12, lz = uz * r, hl = (R0 + 0.6 - RF) / n / 2 + 0.05;
      const top = i === n - 1 ? 2.1 : Math.max(1.1, D(ux * (r - hl) + sd * 0.5, uz * (r - hl)) - gy + 0.3 + R.range(-0.1, 0.15)), y = Math.min(0, landY(lx, lz)) - 0.4;
      damp = 0.45; rough(lx, y, lz, 0.25 + (i === n - 1 ? 0.12 : 0), top - y, hl + 0.04, -a + R.range(-0.04, 0.04), R.range(0.92, 1.05), 0.1, 0.28, -sd * R.range(0, 0.07), 0);
      const [x, z] = W(lx, lz); Z.box(x, z, 0.26, hl, yaw - a, -1e9, gy + top);
    }
  }
  // the doorway's face: a slab either side, the two jambs, the lintel over them, and courses of flat stones up to the turf
  yield; { const fz = DOOR_Z + 0.1, hw = P.pass.hw, hi = P.pass.h, top = D(0, -RF + 0.3) - gy + 0.35, edge = RF * Math.sin(T0) + 0.35;
    damp = 0.4;
    for (const sd of [-1, 1]) {
      rough(sd * (hw + 0.3), -0.4, fz - 0.14, 0.3, hi + 0.42, 0.4, R.range(-0.04, 0.04), 1.04, 0.07, 0.0);                    /* a jamb */
      rough(sd * (hw + 0.6 + (edge - hw - 0.6) / 2), -0.4, fz + 0.02, (edge - hw - 0.6) / 2 + 0.08, hi + 0.5, 0.34, 0, 0.95, 0.06, 0.12);   /* the slab beside it */
    }
    rough(0, hi, fz - 0.18, hw + 1.05, 0.56, 0.52, 0.015, 1.06, 0.05, 0.1);                                                        /* the lintel */
    let y = hi + 0.44, row = 0;
    while (y < top) { const h = Math.min(R.range(0.24, 0.34), top - y + 0.1); let x = -edge; while (x < edge - 0.2) { const w = Math.min(R.range(0.7, 1.3), edge - x); slab(x + w / 2, y, fz - 0.05 + row * 0.05, w / 2 - 0.015, h - 0.02, 0.34, 0, R.range(0.88, 1.04)); x += w; } y += h; row++; }
    /* a sill across the threshold, and two flat stones before it: the way in is trodden */
    slab(0, -0.5, fz - 0.2, hw + 0.2, 0.53, 0.42, 0, 0.9);
    for (const [lx, lz, hx, hz, tw] of [[0.2, fz - 1.5, 0.8, 0.6, 0.2], [-0.35, fz - 3.0, 0.7, 0.55, -0.3], [0.3, fz - 4.4, 0.6, 0.5, 0.5]]) rough(lx, landY(lx, lz) - 0.62, lz, hx, 0.66, hz, tw, 0.92, 0.06, 0.03);
  }
  // inside: the floor's flags, the passage's slabs and capstones, the chamber's taller slabs, a course corbelled in
  // over them and two great capstones; all darker the deeper, since the day comes in by the door alone
  damp = 0.3;
  yield; { const p = VOID.pass, c = VOID.room, FL = [0x6f6a60, 0x77726a, 0x676259];
    /* behind the slabs and over the capstones a skin of dark earth, so that nothing shows between two stones but the dark */
    { const rh = P.room.h, e = 0.62, dk = () => S.ink(0x0b0a09, SURF.plain, 0.02);
      for (const sd of [-1, 1]) { dk().box(sd * (p[1] + e), 1.3, (p[2] + p[3]) / 2 + 0.3, 0.02, 1.7, (p[3] - p[2]) / 2, 0, 1); dk().box(sd * (c[1] + e), 1.8, (c[2] + c[3]) / 2, 0.02, 2.2, (c[3] - c[2]) / 2 + e, 0, 1); dk().box(sd * (p[1] + e + (c[1] - p[1]) / 2), 1.8, c[2] - e, (c[1] - p[1]) / 2, 2.2, 0.02, 0, 1); }
      dk().box(0, 1.8, c[3] + e, c[1] + e, 2.2, 0.02, 0, 1); dk().box(0, P.pass.h + 0.5, (p[2] + p[3]) / 2 + 0.3, p[1] + e, 0.02, (p[3] - p[2]) / 2, 0, 1); dk().box(0, rh + 0.62, (c[2] + c[3]) / 2, c[1] + e, 0.02, (c[3] - c[2]) / 2 + e, 0, 1);
      dk().box(0, (P.pass.h + 0.5 + rh + 0.62) / 2, c[2] - e, p[1] + e, (rh + 0.12 - P.pass.h) / 2, 0.02, 0, 1); }
    for (let lz = p[2] - 0.2; lz < c[3]; lz += 1.15) { const inRoom = lz + 0.5 > c[2], hw = inRoom ? c[1] : p[1], n = inRoom ? 4 : 2;
      for (let u = 0; u < n; u++) { const w = hw * 2 / n, k = day(lz + 0.5); S.ink(shade(R.pick(FL), k), SURF.slab, 0.1).box(-hw + w * (u + 0.5), -0.1, lz + 0.575, w / 2, 0.12, 0.575, 0, 1); } }
    /* the passage: slabs on edge down each side, and capstones laid across them */
    for (let lz = p[2] + 0.75; lz < p[3] + 0.01; lz += 1.08) for (const sd of [-1, 1]) slab(sd * (p[1] + 0.26), -0.2, lz, 0.27, P.pass.h + 0.25 + R.range(-0.04, 0.05), 0.565, R.range(-0.025, 0.025), day(lz) * R.range(0.92, 1.05), 0.1);
    for (let lz = p[2] + 0.95; lz < p[3] + 0.3; lz += 1.25) slab(R.range(-0.08, 0.08), P.pass.h, lz, p[1] + 0.75, 0.42, 0.645, R.range(-0.03, 0.03), day(lz) * 0.9, 0.1);
    /* the chamber: its walls, the shoulders either side of where the passage comes in, the corbel and the capstones */
    const rh = P.room.h, cor = rh - 0.75, wall = (lx, lz, hx, hz, tw) => slab(lx, -0.2, lz, hx, cor + 0.22 + R.range(-0.03, 0.05), hz, tw, day(lz) * R.range(0.92, 1.06), 0.1);
    for (let lz = c[2] + 0.6; lz < c[3]; lz += 1.16) for (const sd of [-1, 1]) wall(sd * (c[1] + 0.28), lz, 0.29, 0.605, R.range(-0.02, 0.02));
    for (let lx = c[0] + 0.68; lx < c[1]; lx += 1.35) wall(lx, c[3] + 0.28, 0.7, 0.29, R.range(-0.02, 0.02));
    for (const sd of [-1, 1]) { const w = (c[1] - p[1]) / 2; wall(sd * (p[1] + w), c[2] - 0.28, w + 0.02, 0.29, 0); }
    const kc = (lz) => day(lz) * 0.9;
    for (const sd of [-1, 1]) slab(sd * (c[1] - 0.05), cor, (c[2] + c[3]) / 2, 0.5, 0.36, (c[3] - c[2]) / 2 + 0.3, 0, kc(1), 0.1);
    slab(0, cor, c[3] - 0.05, c[1] + 0.3, 0.36, 0.5, 0, kc(c[3]), 0.1); slab(0, cor, c[2] + 0.05, c[1] + 0.3, 0.36, 0.5, 0, kc(c[2]), 0.1);
    for (const sd of [-1, 1]) slab(sd * (c[1] - 0.6), cor + 0.36, (c[2] + c[3]) / 2, 0.55, 0.39, (c[3] - c[2]) / 2 + 0.3, 0, kc(1) * 0.92, 0.1);
    slab(0, cor + 0.36, c[3] - 0.6, c[1], 0.39, 0.55, 0, kc(c[3]) * 0.92, 0.1); slab(0, cor + 0.36, c[2] + 0.6, c[1], 0.39, 0.55, 0, kc(c[2]) * 0.92, 0.1);
    const mid = (c[2] + c[3]) / 2; slab(0.05, rh, mid - 1.3, c[1] - 0.4, 0.5, 1.45, 0.03, kc(mid) * 0.85, 0.1); slab(-0.05, rh + 0.04, mid + 1.45, c[1] - 0.4, 0.5, 1.4, -0.02, kc(mid) * 0.8, 0.1);
    /* the bier: a long low stone along the back wall, and what is left on it; a few bones about the floor */
    const k = day(c[3]) * 1.25, bz = c[3] - 0.62; slab(0, 0, bz, 1.5, 0.46, 0.5, 0, k, 0.08);
    S.ink(shade(0xd6cdb6, k), 0, 0.1).box(-1.0, 0.56, bz, 0.11, 0.1, 0.13, 0.3).box(-0.6, 0.5, bz, 0.2, 0.035, 0.16, 0.1).box(-0.1, 0.49, bz + 0.05, 0.28, 0.025, 0.03, 0.2).box(-0.05, 0.49, bz - 0.1, 0.26, 0.025, 0.03, -0.15).box(0.55, 0.49, bz + 0.07, 0.3, 0.028, 0.03, 0.06).box(0.6, 0.49, bz - 0.08, 0.3, 0.028, 0.03, -0.05);
    for (let i = 0; i < 9; i++) { const lx = R.range(c[0] + 0.5, c[1] - 0.5), lz = R.range(c[2] + 0.4, c[3] - 1.4); S.ink(shade(0xd0c7b0, day(lz) * 1.2), 0, 0.1).box(lx, 0.045, lz, R.range(0.12, 0.3), 0.025, 0.028, R.range(0, 3.1)); }
  }
  /* three clay lamps, the same as the theatre's audience have: whoever kneels in here has set one at the foot of each jamb and one on
     the bier. By night a player saw neither the way in nor what stood up inside (Session 3770) */
  yield; { const flames = []; for (const [lx, y, lz, dark, r, reach] of [[-P.pass.hw - 0.3, 0.03, DOOR_Z - 0.62, 0, 0.2, 9], [P.pass.hw + 0.3, 0.03, DOOR_Z - 0.62, 0, 0.2, 9], [1.05, 0.46, VOID.room[3] - 0.7, 1, 0.3, 11]]) {
    S.ink(0x9a5f3e, SURF.plain, 0.05).drum(lx, y, lz, 0.075, 0.105, 0.06, 9, false, 0.9).drum(lx, y + 0.06, lz, 0.105, 0.04, 0.028, 9, true, 0.9).box(lx, y + 0.062, lz - 0.115, 0.03, 0.02, 0.05, 0, 1);
    const [x, z] = W(lx, lz - 0.155), g = new THREE.SphereGeometry(0.023, 6, 6); g.scale(1, 2.3, 1); g.translate(x, gy + y + 0.12, z); flames.push(g);
    GLOWS.push({ zone: 'vale', x, y: gy + y + (dark ? 0.35 : 0.1), z, glow: true, dark, r, reach, color: [1.0, 0.56, 0.22] }); }
    const m = new THREE.Mesh(mergeGeos(flames), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.0, 0.42) })); m.name = 'barrow lamps'; scene.add(m); }
  const stone = S.mesh('barrow'); scene.add(stone);

  // ---- what holds a body. Under the turf the mound is rock to the camera and to sight (`cam`), in blocks 2 m square
  // whose tops are under the turf, leaving out what is hollow and the forecourt; and to a body, the walls and the roof
  yield; for (let lz = -R0; lz < R0; lz += 2) for (let lx = -R0; lx < R0; lx += 2) { yield;
    const cx = lx + 1, cz = lz + 1; if (Math.hypot(cx, cz) > R0 - 1.2 || [[0, 0], [2, 0], [0, 2], [2, 2], [1, 1]].some(([a, b]) => inCourt(lx + a, lz + b)) || inBox(VOID.pass, cx, cz, 1.05) || inBox(VOID.room, cx, cz, 1.05)) continue;
    const top = lowest(lx, lx + 2, lz, lz + 2) - 0.15, [x, z] = W(cx, cz); if (top < H(x, z) + 0.5) continue;
    Z.box(x, z, 1, 1, yaw, -1e9, top).cam = true;
  }
  yield; { const p = VOID.pass, c = VOID.room, t = 1.3;
    for (const sd of [-1, 1]) {
      const a = sd > 0 ? p[1] : p[0] - t; solid(a, a + t, p[2] - 0.1, p[3]);                                             /* the passage's sides, out to the forecourt's walls */
      const b = sd > 0 ? c[1] : c[0] - t; solid(b, b + t, c[2] - 0.6, c[3] + t);                                         /* the chamber's sides */
      const s0 = sd > 0 ? p[1] : c[0], s1 = sd > 0 ? c[1] : p[0]; solid(s0, s1, c[2] - 0.6, c[2]);                       /* its shoulders */
    }
    solid(c[0], c[1], c[3], c[3] + t);                                                                                   /* its back */
    solid(-1.5, 1.5, c[3] - 1.12, c[3], null, 0.46);                                                                      /* the bier */
    /* the roof: over the passage from the lintel in, and over the chamber (a jump is stopped under either: actors/actor.js) */
    solid(p[0] - t, p[1] + t, p[2] - 0.66, p[3], P.pass.h, null); solid(c[0] - t, c[1] + t, c[2] - 0.6, c[3] + t, P.room.h, null);
  }
  // ---- what is stood on. The floor inside, level; the turf, which is the mound's top wherever it is not hollow beneath;
  // and over what is hollow, the turf as an upper storey (collide.js, `high`), so that whoever is set down in the chamber
  // with no height of their own (its chest, its dead, one who wakes there) is put on its floor and not on the mound.
  // An upper storey holds only a foot within a tenth of a metre under it, and a run up a slope rises more than that in a
  // step; so it is laid five deep, each a little under the last, and a foot that the top one misses is on the next
  yield; { const p = VOID.pass, c = VOID.room, z0 = p[2] - 0.5, z1 = c[3] + 0.3, [fx, fz] = W(0, (z0 + z1) / 2);
    Z.floor(fx, fz, c[1] + 0.3, (z1 - z0) / 2, yaw, gy);
    const [mx, mz] = W(0, 0);
    Z.floor(mx, mz, R0, R0, yaw, (lx, lz) => { if (inBox(HOLE, lx, lz) || inCourt(lx, lz)) return -1e9; const y = dome(lx, lz); return y === null ? -1e9 : y; });
    for (let k = 0; k < 5; k++) Z.floor(mx, mz, HOLE[1] + 0.5, R0, yaw, (lx, lz) => { if (!inBox(HOLE, lx, lz, 0.5) || inCourt(lx, lz)) return -1e9; const y = dome(lx, lz); return y === null ? -1e9 : y - 0.09 * k; }, true);
  }
  const [cx, cz] = W(P.chest[0], P.chest[1]);
  return { turf, stone, gy, top: D(0, 0), chest: { id: P.id, x: cx, z: cz, yaw, reach: P.reach } };   /* its front to the door, as the mound's is (Session 3413: it was turned to the bier, and threw what it held onto it) */
}

/* Who keeps it (the builder's own first guess, of enemies there already were): two of the Uncleared in the chamber, at
   any hour; and by night two Wraiths over the grass outside, gone at dawn, whole or not. Whether it is night is read
   off the hour, so nothing of it is saved and everyone who asks gets the same answer */
export const barrowNight = (hour) => { const [from, to] = P.night; return from > to ? hour >= from || hour < to : hour >= from && hour < to; };
/* the rows they are made from (actors/foes.js, `table`) */
export function barrowFoes(hour) {
  const T = P.dead.map(([lx, lz, tw], i) => { const [x, z] = barrowAt(lx, lz); return { id: 'barrow:' + i, kind: 'dead', x, z, yaw: P.yaw + tw }; });
  if (barrowNight(hour)) P.wraiths.forEach(([lx, lz, tw], i) => { const [x, z] = barrowAt(lx, lz); T.push({ id: 'barrow-night:' + i, kind: 'wraith', x, z, yaw: P.yaw + tw }); });
  return T;
}
/* dusk lets the Wraiths in and dawn takes them: `spawn` is `spawnFoes` (actors/foes.js), handed in by the frame */
export const BarrowNight = {
  on: null,
  update(hour, spawn) {
    if (!G.started || G.region !== 'vale') { this.on = null; return; }
    const h = barrowNight(hour); if (h === this.on) return;
    const first = this.on === null; this.on = h;
    if (h) { if (!first) spawn(true); return; }
    for (let i = G.foes.length - 1; i >= 0; i--) {
      const f = G.foes[i]; if (!String(f.id).startsWith('barrow-night:')) continue;
      if (G.player && G.player.target === f) G.player.target = null;
      if (G.boss === f) G.boss = null;
      f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
    }
  },
};
