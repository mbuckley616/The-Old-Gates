/* global THREE */
// The lesser gate's ruin, in the Greenmeadow (backlog 4.6, "the gate's rings outside at 26 m"; Session 3437). The
// map's place 3 (docs/regions/deepwood-road.md): a clearing north of where Hearthwick will stand and east of the road,
// "directly above a dungeon network". What shows of the gate is what OG-037 draws (docs/art/): rings of stone coming
// out of the ground one inside the other, a narrow dark slit for a door, the script lit amber and nothing else, and
// all of it too big for a person. His answer of 24 Nov 2026 set the size: rings 26 m across. This one is the board's
// third variation, the broken circle: the front ring has lost a piece of its crown, which lies before it.
//
// It is built on the land as it lies and reshapes none of it: a footing of slabs laid level over the meadow, a little
// over its highest ground, with a sloped skirt to walk up from any side. Everything a body can touch is solid as drawn.
// A worn path leaves the road east of where Hearthwick will stand and comes to its door, three pairs of marked stones
// along it. The Deepwood's definition is told of all this by one call (`lesserGate`, at the foot of world/deepwood.js):
// what is built, the path painted on the ground, the meadow kept clear before the door, the name over the place, and
// the enemies of the rooms within (world/gate2.js builds those, and is the dungeon).
import { G } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { spline, smooth, distToPath, rng } from '../core/util.js';
import { GATE2, OUTSIDE, FOES, buildGate2, gargoyleHere } from './gate2.js';
import { flag, setFlag } from '../game/state.js';

/* `x`, `z`: the middle of the front ring's foot, which faces south. `R`: the front ring's radius. `rings`: each ring's
   inner radius, front to back; `step`: how far each stands behind the last; `len`: how far back the whole goes into
   its mound. `slit`: the door's half-width and height. `apron`: the footing's half-width, how far it comes out before
   the rings, and the width of its skirt */
export const RUIN = { x: 458, z: 170, R: 13, rings: [10.4, 8.0, 5.9], step: 3, len: 26, slit: [1.2, 5.2], apron: [14.2, 9, 3.2], clear: 46 };
const PATH = [[402, 392], [412, 356], [427, 318], [440, 280], [449, 246], [455, 214], [458, 190]];
export const WAY = spline(PATH, 3);
/* where things stand outside: before the door on coming out, behind the mound on climbing out of the vault, and where
   the jump-in looks at it all from, on the path */
export const RUIN_AT = { door: [RUIN.x, RUIN.z + 4.5, Math.PI], back: [RUIN.x + 3, RUIN.z - RUIN.len - 6, 0], path: [456.4, 205, 0] };

/* nothing grows before the door or on the path: the meadow is open already (world/deepwood.js, `forest`), and this
   keeps it so whatever is planted round it later, by the rule the camps use (world/woodcamps.js, `campClear`) */
export function gateClear(x, z) {
  const d = Math.hypot(x - RUIN.x, z - (RUIN.z - 2)); if (d > 320) return 1;
  let k = smooth(RUIN.clear - 12, RUIN.clear, d);
  if (k > 0 && z > RUIN.z && z < 400) k *= smooth(3, 7, distToPath(WAY, x, z)[0]);
  return k;
}

const FOOT = 10;   /* how far the footing goes back under the rings from the front one's foot: as far as they do, and a little */
let base = 0;
function footing() {
  let hi = -1e9; const A = RUIN.apron;
  for (let x = -A[0]; x <= A[0]; x += 1.5) for (let z = -FOOT; z <= A[1]; z += 1.5) hi = Math.max(hi, heightAt(RUIN.x + x, RUIN.z + z));
  return +(hi + 0.25).toFixed(2);
}
/* the footing's top at a place in its own measure (x east, z south of the front ring's foot): level, and down its skirt */
const SKIRT = 0.42;
function footY(lx, lz) {
  const A = RUIN.apron, out = Math.max(Math.abs(lx) - A[0], lz - A[1], -FOOT - lz);
  return base - Math.max(0, out) * SKIRT;
}

function build(g, zone) {
  const K = RUIN, M = new Mesher(34370), R = rng('gate2:ruin'), cx = K.x, zf = K.z, out = { fires: [], spots: [], chests: [] };
  base = footing();
  const N = 28, ang = (i) => i / N * Math.PI, P = (r, i, z) => [cx + Math.cos(ang(i)) * r, base + Math.sin(ang(i)) * r, z];
  const STONE = 0x74766c, DARKER = 0x5d5f57, TURF = 0x4f6a34;
  M.at(0, 0, 0);
  /* which of the front ring's stones are gone: a piece of its crown, west of the top */
  const gone = (i) => i >= 16 && i <= 19;

  // ---- the footing: slabs, level, and the skirt down to the meadow all round
  {
    const A = K.apron, x0 = -A[0], x1 = A[0], z0 = -FOOT, z1 = A[1], w = A[2];
    const V = (lx, lz) => [cx + lx, footY(lx, lz), zf + lz];
    M.ink(0x5c5e56, SURF.carved, 0.1).quad(V(x0, z1), V(x1, z1), V(x1, z0), V(x0, z0));
    /* the skirt is a bank of turf, the meadow's own come up to the stone; a kerb of stone where the two meet */
    const TURF_A = [0.024, 0.062, 0.012], TURF_B = [0.03, 0.072, 0.014], bank = (a, b, c, d) => M.quadRGB(a, b, c, d, TURF_B, TURF_B, TURF_A, TURF_A);
    M.ink(TURF, SURF.plain, 0.1);
    bank(V(x0 - w, z1 + w), V(x1 + w, z1 + w), V(x1, z1), V(x0, z1)); bank(V(x1 + w, z0 - w), V(x0 - w, z0 - w), V(x0, z0), V(x1, z0));
    bank(V(x0 - w, z0 - w), V(x0 - w, z1 + w), V(x0, z1), V(x0, z0)); bank(V(x1 + w, z1 + w), V(x1 + w, z0 - w), V(x1, z0), V(x1, z1));
    M.ink(0x6b6d64, SURF.carved, 0.1).box(cx, base - 0.02, zf + z1 - 0.2, A[0], 0.06, 0.22, 0, 0.9);
    zone.floor(cx, zf + (z0 + z1) / 2, A[0] + w, (z1 - z0) / 2 + w, 0, (lx, lz) => footY(lx, lz + (z0 + z1) / 2));
    /* the line of script down the middle of it, from the first slab to the door */
    const U = (lx, lz) => [cx + lx, base + 0.02, zf + lz]; M.ink(0x2e2924, SURF.etched, 0).quad(U(-0.36, z1 - 1), U(0.36, z1 - 1), U(0.36, -K.step * 3 + 0.2), U(-0.36, -K.step * 3 + 0.2));
  }
  const lift = 0.02;

  // ---- the rings. Each is an arch a half-circle high: its face, and the soffit that goes back from it to the next
  const inner = [...K.rings], outer = [K.R, ...K.rings];
  for (let k = 0; k < inner.length; k++) {
    const zk = zf - k * K.step, zn = zk - K.step, ro = outer[k], ri = inner[k];
    for (let i = 0; i < N; i++) {
      if (k === 0 && gone(i)) continue;
      const hi = Math.sin(ang(i + 0.5));   /* higher stones are greener: lichen, and the turf coming down over the crown */
      M.ink(k % 2 ? DARKER : STONE, SURF.carved, 0.1);
      M.quad(P(ri, i, zk), P(ro, i, zk), P(ro, i + 1, zk), P(ri, i + 1, zk), 0.95, 0.95, 0.95, 0.95);                     // the face
      M.ink(DARKER, SURF.carved, 0.1); M.quad(P(ri, i + 1, zk), P(ri, i + 1, zn), P(ri, i, zn), P(ri, i, zk), 0.6 + 0.2 * hi, 0.4, 0.4, 0.6 + 0.2 * hi);   // the soffit
    }
    /* a line of script round each arch's face, lit amber: what the art asks for, and no more light than that */
    for (let i = 1; i < N - 1; i++) { if (k === 0 && (gone(i) || gone(i - 1) || gone(i + 1))) continue; const m = (ro + ri) / 2; M.ink(0x6a6258, SURF.etched, 0); M.quad(P(m - 0.32, i, zk + lift), P(m + 0.32, i, zk + lift), P(m + 0.32, i + 1, zk + lift), P(m - 0.32, i + 1, zk + lift)); }
    /* solid: the ring's two feet, as far up as anyone reaches */
    for (const sx of [-1, 1]) zone.box(cx + sx * (ri + ro + (k === 0 ? 0.6 : 0)) / 2, (zk + zn) / 2, (ro - ri + (k === 0 ? 0.6 : 0)) / 2, K.step / 2, 0, base - 2, base + 9);
  }
  /* where the crown broke away: the two raw ends, and the face of the ring behind laid open */
  {
    const z0 = zf, z1 = zf - K.step, ro = K.R, ri = inner[0];
    M.ink(0x55564f, SURF.ruin, 0.14);
    for (const i of [16, 20]) { const a = P(ri, i, z0), b = P(ro, i, z0), c = P(ro, i, z1), d = P(ri, i, z1); if (i === 16) M.quad(a, d, c, b, 0.7, 0.5, 0.5, 0.7); else M.quad(a, b, c, d, 0.7, 0.7, 0.5, 0.5); }
    for (let i = 16; i < 20; i++) M.quad(P(ri, i, z1), P(ro, i, z1), P(ro, i + 1, z1), P(ri, i + 1, z1), 0.6, 0.6, 0.6, 0.6);
  }
  // ---- the mound the rings stand out of: a long barrow of turf, highest at the front ring and going down into the
  // meadow behind it, with a collar of the ring's own stone at its mouth
  {
    const zb = zf - K.len, J = 13, rAt = (t) => K.R * Math.sqrt(Math.max(0, 1 - t * t)), zAt = (t) => zf + (zb - zf) * t, T = (j) => (j / J) ** 1.25;
    const PT = (t, i) => { const r = rAt(t); return [cx + Math.cos(ang(i)) * r, base + Math.sin(ang(i)) * r, zAt(t)]; };
    const tint = (t, i) => { const up = Math.sin(ang(i)), n = 0.5 + 0.5 * Math.sin(i * 2.3 + t * 17), c = new THREE.Color(0x2a401b).lerp(new THREE.Color(0x3d5a26), 0.25 + 0.45 * up + 0.3 * n); return [c.r, c.g, c.b]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < J; j++) {
      const t0 = T(j), t1 = T(j + 1);
      if (j === 0) { if (gone(i)) continue; M.ink(STONE, SURF.carved, 0.1).quad(PT(t0, i), PT(t1, i), PT(t1, i + 1), PT(t0, i + 1)); continue; }   /* the collar */
      M.ink(TURF, SURF.plain, 0.1).quadRGB(PT(t0, i), PT(t1, i), PT(t1, i + 1), PT(t0, i + 1), tint(t0, i), tint(t1, i), tint(t1, i + 1), tint(t0, i + 1));
    }
    /* and down into the ground at its feet, where the meadow falls away behind */
    const down = (p) => [p[0], p[1] - 7, p[2]];
    for (let j = 1; j < J; j++) { const t0 = T(j), t1 = T(j + 1), c = tint(0.5, 0);
      M.quadRGB(down(PT(t0, 0)), down(PT(t1, 0)), PT(t1, 0), PT(t0, 0), c, c, c, c); M.quadRGB(PT(t0, N), PT(t1, N), down(PT(t1, N)), down(PT(t0, N)), c, c, c, c); }
    /* solid: the barrow behind the rings, in slices as wide as it is drawn; and its top, for whatever comes down on it */
    const d = inner.length * K.step, t0 = d / K.len, n = 9;
    /* (Session 3489: both read the turf as it is drawn, straight from one of its thirteen rings to the next, and a
       slice is a stack of five boxes that narrows as the turf does. The floor followed the true curve, which stands
       up to 1.3 m over the drawn turf toward the tail, and a slice was one box as tall as it was wide, with corners
       of nothing nearly four metres out from the turf's shoulder) */
    const rDrawn = (t) => { const u = Math.min(1, Math.max(0, t)); let j = 0; while (j < J - 1 && T(j + 1) < u) j++; const a = T(j), c = T(j + 1); return rAt(a) + (rAt(c) - rAt(a)) * (u - a) / (c - a); };
    const LV = [0, 0.3, 0.55, 0.75, 0.9, 1];
    for (let k = 0; k < n; k++) { const ta = t0 + (1 - t0) * k / n, tc = t0 + (1 - t0) * (k + 1) / n, r = rDrawn((ta + tc) / 2);
      for (let q = 0; q < 5; q++) { const hm = (LV[q] + LV[q + 1]) / 2; zone.box(cx, (zAt(ta) + zAt(tc)) / 2, r * Math.sqrt(1 - hm * hm), Math.abs(zAt(tc) - zAt(ta)) / 2 + 0.05, 0, base + (q ? r * LV[q] : -2), base + r * LV[q + 1]); } }
    /* and the turf over the rings' shoulders, outside each ring's own feet: the way in under them is left open */
    for (let k = 0; k < inner.length; k++) { const r = rDrawn((k + 0.5) * K.step / K.len), ro = outer[k] + (k === 0 ? 0.6 : 0);
      for (let q = 0; q < 5; q++) { const hm = (LV[q] + LV[q + 1]) / 2, hw = r * Math.sqrt(1 - hm * hm); if (hw > ro + 0.15) for (const sx of [-1, 1]) zone.box(cx + sx * (ro + hw) / 2, zf - (k + 0.5) * K.step, (hw - ro) / 2, K.step / 2 + 0.05, 0, base + (q ? r * LV[q] : -2), base + r * LV[q + 1]); } }
    zone.floor(cx, (zf + zb) / 2, K.R, K.len / 2, 0, (lx, lz) => { const r = rDrawn((K.len / 2 - lz) / K.len); return Math.abs(lx) < r ? base + Math.sqrt(r * r - lx * lx) : base - 5; }, true);
  }
  // ---- the back of the last ring: the wall, the slit that is the door, and the script either side of it
  {
    const zw = zf - inner.length * K.step, r = inner[inner.length - 1], [sw, sh] = K.slit;
    for (let i = 0; i < N; i++) M.ink(STONE, SURF.carved, 0.1).tri(P(0, 0, zw), P(r, i, zw), P(r, i + 1, zw), 0.8, 0.9, 0.9);
    M.ink(0x000000, 0, 0).quad([cx - sw, base, zw + 0.03], [cx + sw, base, zw + 0.03], [cx + sw, base + sh, zw + 0.03], [cx - sw, base + sh, zw + 0.03]);
    for (const sx of [-1, 1]) {
      const e = (u) => cx + sx * u, q = (u0, u1, y0, y1, surf, hex) => { const a = Math.min(e(u0), e(u1)), b = Math.max(e(u0), e(u1)); M.ink(hex, surf, 0).quad([a, y0, zw + 0.05], [b, y0, zw + 0.05], [b, y1, zw + 0.05], [a, y1, zw + 0.05]); };
      q(sw + 0.25, sw + 0.35, base + 0.4, base + sh - 0.2, SURF.gilt, 0xffc060); q(sw + 0.6, sw + 1.5, base + 0.4, base + 4.3, SURF.etched, 0x6a6258);
    }
    /* amber light in the mouth of it: one of the game's lamps, so that the door is found at dusk */
    out.fires.push({ x: cx, y: base + 2.2, z: zw + 1.2, r: 0.9, ring: true, amber: true });
    out.spots.push({ id: 'gate2-door', x: cx, z: zw + 1.4, r: 2.6, label: 'Enter the lesser gate', door: true,
      act: (s, play) => play.enterZone('gate2', { x: GATE2.wake[0], z: GATE2.wake[1], yaw: GATE2.wake[2], name: GATE2.name, gate: true,
        then: () => { if (!flag(GATE2.flags.been)) { setFlag(GATE2.flags.been); play.after(1.2, () => G.emit('banner', GATE2.name, GATE2.inside)); } } }) });
  }
  // ---- what fell from the crown: four great stones before the west foot, and smaller ones
  {
    const S4 = [[-9.6, 6.4, 1.5, 1.0, 1.1, 0.5], [-6.8, 8.6, 1.3, 0.8, 1.0, -0.4], [-11.4, 9.8, 1.1, 0.7, 0.9, 1.1], [-8.2, 11.6, 0.9, 0.55, 0.8, 0.2]];
    for (const [lx, lz, hx, hy, hz, yaw] of S4) { M.ink(0x666860, SURF.ruin, 0.14).box(cx + lx, base + hy - 0.12, zf + lz, hx, hy, hz, yaw, 0.7); zone.box(cx + lx, zf + lz, hx, hz, yaw, base - 1, base + hy * 2 - 0.12); }
    for (let i = 0; i < 9; i++) { const lx = -12 + R() * 8, lz = 4.5 + R() * 8; M.ink(0x5e6058, SURF.ruin, 0.16).box(cx + lx, base + 0.14, zf + lz, 0.2 + R() * 0.25, 0.16, 0.2 + R() * 0.22, R() * 3, 0.7); }
  }
  // ---- where the vault's stair comes up: a kerb of stone round a dark hatch, behind the mound
  {
    const [bx, bz] = RUIN_AT.back, hz = bz + 2.6, y = heightAt(bx, hz);
    M.ink(STONE, SURF.carved, 0.1).box(bx, y + 0.12, hz, 1.25, 0.2, 1.05, 0, 0.8); M.ink(0x050505, 0, 0).box(bx, y + 0.325, hz, 0.8, 0.005, 0.6, 0, 1);
    zone.box(bx, hz, 1.25, 1.05, 0, y - 1, y + 0.32); zone.floor(bx, hz, 1.25, 1.05, 0, y + 0.32);
  }
  // ---- the marked stones along the path: three pairs, leaning, a column of script on the face that looks down the path
  for (const t of [0.08, 0.42, 0.78]) {   /* the first pair 17 m up the path: clear of the road, and of the pack that walks it */
    const i = Math.round(t * (WAY.length - 2)), p = WAY[i], q = WAY[i + 1], dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, yaw = Math.atan2(-dz, dx) + Math.PI / 2;
    for (const s of [-1, 1]) {
      const x = p.x + nx * s * 3.1, z = p.z + nz * s * 3.1, y = heightAt(x, z) - 0.2, h = 1.25 + R() * 0.25;
      M.at(x, y, z, yaw + (R() - 0.5) * 0.3); M.m.multiply(new THREE.Matrix4().makeRotationZ((R() - 0.5) * 0.16));
      M.ink(0x7a7b71, SURF.carved, 0.1).box(0, h, 0, 0.34, h, 0.2, 0, 0.75); M.ink(0x6a6258, SURF.etched, 0).box(0, h + 0.1, 0.205, 0.13, h * 0.62, 0.004, 0, 1);
      M.at(0, 0, 0); zone.circle(x, z, 0.36, y - 1, y + h * 2);
    }
  }
  const mesh = M.mesh('deepwood:lesser-gate'); g.add(mesh);
  OUTSIDE.door = { x: RUIN_AT.door[0], z: RUIN_AT.door[1], yaw: RUIN_AT.door[2], name: GATE2.name };
  OUTSIDE.back = { x: RUIN_AT.back[0], z: RUIN_AT.back[1], yaw: RUIN_AT.back[2], name: 'The Greenmeadow' };
  return out;
}

/* Tell the Deepwood of it (the one call at the foot of world/deepwood.js). Each of the definition's own is kept and
   added to: what it builds (the ruin with the region's own things, and the rooms within in a group of their own), the
   path on its ground, the clear meadow, the name over the place, and the enemies of the rooms */
export function lesserGate(def) {
  const build0 = def.build, paint0 = def.paint, forest0 = def.forest;
  def.build = function* (g, zone) {
    const out = yield* build0(g, zone); yield; const ruin = build(g, zone); yield; const rooms = yield* buildGate2(G.scene);
    out.chests = [...(out.chests || []), ...rooms.chests]; out.spots = [...(out.spots || []), ...ruin.spots, ...rooms.spots]; out.fires = [...(out.fires || []), ...ruin.fires];
    return out;
  };
  def.paint = function* (g, T) {
    yield* paint0(g, T); yield;
    T.stroke(WAY, 3.4, '#600000', 1.6); T.stroke(WAY, 1.6, '#8c0000', 0.8);                                   // the path, narrower than the road
    T.disc(RUIN.x, RUIN.z - 1, 21, '#003800', 3);                                                              // no grass, bush or strewn rock under the footing
  };
  def.forest = (x, z, h) => forest0(x, z, h) * gateClear(x, z);
  def.names = [...(def.names || []), [RUIN.x, RUIN.z, 44, GATE2.name]];
  def.foes.push(...FOES, ...gargoyleHere());
  return def;
}
