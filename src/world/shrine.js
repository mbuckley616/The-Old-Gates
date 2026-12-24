// The hilltop shrine (Session 3381; backlog 1.14, "a land worth leaving the road for"): a stepped platform of old masonry
// on the open ground at the foot of the north wall, in the vale's north-east, where nothing stood. Four tiers, each a jump
// and a pull over the last; what is left of its stair is a flight up the first tier on the south face and a stub of the
// second. On its top a ring of standing stones, one fallen and one leaning, an altar slab broken in two, and a chest
// before it. By night two Wraiths keep the foot of the stair; by day nobody does. Where it stands and its sizes are
// `SHRINE` (world/layout.js). Its frame is a tor's: + x east, + z south, turned by `SHRINE.yaw`. Every number a first guess.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { SHRINE, shrineAt } from './layout.js';
import { rng } from '../core/util.js';
import { G } from '../game/ctx.js';

const GREYS = [0x8a857a, 0x938d80, 0x7f7a70, 0x8f897b, 0x858072];   /* the masonry: the tall ruin's grey */
const GRANITE = [0x6b675e, 0x736e63, 0x625f57, 0x77726a, 0x5d5a53];  /* the standing stones: a darker stone than the wall behind them, to be seen against it */
/* the stair: `steps` treads up the first tier, `tread` deep and `hw` to each side of the platform's middle line */
export const STAIR = { steps: 5, tread: 0.5, hw: 1.6 };
/* the height of tier i's top over the ground at the stair's foot */
export const tierTop = (i) => SHRINE.rise * (i + 1);

/* a face of four corners whose front is the side away from `ref` */
function face(M, a, b, c, d, ref, lo = 1, hi = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
  if (nx * mx + ny * my + nz * mz > 0) M.quad(a, b, c, d, lo, lo, hi, hi); else M.quad(b, a, d, c, lo, lo, hi, hi);
}
/* A standing stone in the Mesher's own frame, its foot's middle at (0, 0, 0): a rough slab `w` by `d` (half sizes) and
   `h` tall, narrowing as it rises and leaning by (`lx`, `lz`) at its top, in three lengths so that its sides are not
   straight, its top cut aslant. `sink` is how far it goes into what it stands on */
function stone(M, R, w, d, h, lx = 0, lz = 0, sink = 0.5) {
  const rings = [], lev = [[-sink, 1.06], [h * R.range(0.3, 0.42), 1.0], [h * R.range(0.68, 0.8), 0.86], [h, 0.6]];
  lev.forEach(([y, k], i) => {
    const t = Math.max(0, y) / h, ox = lx * t * t + (i === 1 || i === 2 ? R.range(-0.07, 0.07) : 0), oz = lz * t * t + (i === 1 || i === 2 ? R.range(-0.05, 0.05) : 0);
    const a = i ? R.range(-0.09, 0.09) : 0, c = Math.cos(a), s = Math.sin(a), cut = i === 3 ? R.range(0.15, 0.45) : 0, kw = k * (i === 3 ? R.range(0.85, 1.1) : 1);
    rings.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], j) => { const px = sx * w * kw, pz = sz * d * k; return [ox + px * c + pz * s, y - (i === 3 && (j === 0 || j === 3) ? cut : 0), oz - px * s + pz * c]; }));
  });
  const col = R.pick(GRANITE);
  for (let i = 0; i < 3; i++) {
    const A = rings[i], B = rings[i + 1], ref = [(A[0][0] + A[2][0] + B[0][0] + B[2][0]) / 4, (A[0][1] + B[0][1]) / 2, (A[0][2] + A[2][2] + B[0][2] + B[2][2]) / 4];
    M.ink(col, SURF.plaster, 0.22);
    for (let j = 0; j < 4; j++) face(M, A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j], ref, i ? 0.95 : 0.8, i === 2 ? 1.04 : 0.97);
  }
  const T = rings[3]; M.ink(col, SURF.plaster, 0.1); face(M, T[0], T[1], T[2], T[3], [T[0][0], T[0][1] - 3, T[0][2]]);
}

export function buildShrine(scene) {
  const P = SHRINE, Z = Zones.vale, H = Land.heightAt, R = rng('shrine'), M = new Mesher(3381), W = shrineAt, yaw = P.yaw, rise = P.rise;
  const [fx, fz] = W(0, P.tiers[0][1] + STAIR.steps * STAIR.tread + 0.6), gy = H(fx, fz);   /* every height is over the ground at the stair's foot */
  let low = gy; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) low = Math.min(low, H(...W(a * (P.tiers[0][0] + 1.5), b * (P.tiers[0][1] + 1.5))));
  const deep = low - gy - 1.2, top = tierTop(P.tiers.length - 1);
  /* damp and moss at the foot, drying upward (the shader's own: world/kit.js, as the tall ruin's is) */
  const wet = (y) => Math.pow(Math.max(0, Math.min(1, 1 - (y - gy + 0.4) / 7)), 1.4);
  M.surfAt = (v, s) => (s === SURF.ruin ? 14 + 0.85 * wet(v.y) : s === SURF.block ? 15 + 0.45 * wet(v.y) : s);
  const here = () => M.at(P.x, gy, P.z, yaw);
  const solid = (lx, lz, hx, hz, y0, y1, tw = 0) => { const [x, z] = W(lx, lz); Z.box(x, z, hx, hz, yaw + tw, gy + y0, gy + y1); };
  const floor = (lx, lz, hx, hz, y) => { const [x, z] = W(lx, lz); Z.floor(x, z, hx, hz, yaw, gy + y); };

  // ---- the tiers: a core, and round its edge a kerb of long stones, here and there one sunk, split or gone
  P.tiers.forEach(([hx, hz], i) => {
    const y1 = tierTop(i), y0 = i ? tierTop(i - 1) - 0.4 : deep, K = 0.34; here();
    M.ink(R.pick(GREYS), SURF.ruin, 0.12).box(0, (y0 + y1) / 2 - 0.02, 0, hx - K, (y1 - y0) / 2 - 0.02, hz - K, 0, 0.9);
    const s0 = i ? y0 : deep - 2;
    for (let side = 0; side < 4; side++) {
      const along = side % 2 === 0 ? hx : hz, out = side % 2 === 0 ? hz : hx, sg = side < 2 ? 1 : -1;
      /* the kerb is stood on stone by stone (Session 3455): a run of stones that stand is one floor and one solid, and
         where one has gone the gap is open, as it is drawn. A floor over the whole tier stood a body 1.75 m over the
         tier below wherever a kerb stone was missing (Session 3427's probe: 35 drops at rest on air) */
      let run = null;
      const shut = () => { if (!run) return; const m = (run[0] + run[1]) / 2, hl = (run[1] - run[0]) / 2, o = sg * (out - K / 2);
        if (side % 2 === 0) { floor(m, o, hl, K / 2, y1); solid(m, o, hl, K / 2, s0, y1); } else { floor(o, m, K / 2, hl, y1); solid(o, m, K / 2, hl, s0, y1); }
        run = null; };
      for (let t = -along; t < along - 0.01;) {
        const l = Math.min(along - t, R.range(1.3, 2.6)), last = t + l > along - 0.6 ? along - t : l, m = t + last / 2, gone = R.chance(i ? 0.1 : 0.05), sunk = gone ? 0 : R.chance(0.22) ? R.range(0.05, 0.22) : 0, proud = R.range(-0.03, 0.05);
        const atStair = side === 0 && i < 2 && Math.abs(m) < STAIR.hw + 1.2;   /* the stair's own stones stand whole */
        if (gone && !atStair) shut(); else if (run) run[1] = t + last; else run = [t, t + last];
        if (!gone || atStair) {
          const s = atStair ? 0 : sunk, o = out - K / 2 + (atStair ? 0 : proud), hl = last / 2 - 0.015, hy = (y1 - s - y0) / 2;
          M.ink(R.pick(GREYS), i === 0 ? SURF.block : SURF.ruin, 0.14);
          if (side % 2 === 0) M.box(m, y0 + hy, sg * o, hl, hy, K / 2 + 0.01, R.range(-0.012, 0.012), 0.9);
          else M.box(sg * o, y0 + hy, m, K / 2 + 0.01, hy, hl, R.range(-0.012, 0.012), 0.9);
        }
        t += last;
      }
      shut();
    }
    floor(0, 0, hx - K, hz - K, y1); solid(0, 0, hx - K, hz - K, s0, y1);
  });

  // ---- the stair's first flight, whole: five treads up the south face of the first tier, between two cheeks
  { const z0 = P.tiers[0][1], n = STAIR.steps, r = rise / (n + 1), tr = STAIR.tread; here();
    for (let k = 0; k < n; k++) {
      const y = r * (k + 1), lz = z0 + (n - k - 0.5) * tr;
      M.ink(R.pick(GREYS), SURF.block, 0.14).box(R.range(-0.03, 0.03), (deep + y) / 2, lz, STAIR.hw, (y - deep) / 2, tr / 2 + 0.01, 0, 0.9);
      floor(0, lz, STAIR.hw, tr / 2, y);
      if (y - 0.36 > 0.4) solid(0, lz, STAIR.hw, tr / 2, deep, y - 0.36);
    }
    for (const sx of [-1, 1]) {
      /* a cheek each side, stepped down in two blocks; the west one's outer block has gone */
      const x = sx * (STAIR.hw + 0.36);
      M.ink(R.pick(GREYS), SURF.block, 0.14).box(x, (deep + rise + 0.35) / 2, z0 + 0.62, 0.36, (rise + 0.35 - deep) / 2, 0.64, 0, 0.9); solid(x, z0 + 0.62, 0.36, 0.64, deep, rise + 0.35);
      if (sx > 0) { M.ink(R.pick(GREYS), SURF.block, 0.14).box(x, (deep + 1.0) / 2, z0 + 1.88, 0.36, (1.0 - deep) / 2, 0.62, 0.03, 0.9); solid(x, z0 + 1.88, 0.36, 0.62, deep, 1.0); }
      else { M.ink(R.pick(GREYS), SURF.block, 0.14).box(x - 0.25, 0.16, z0 + 2.3, 0.6, 0.3, 0.36, 0.5, 0.9); }
    }
  }
  // ---- the second flight's stub: its two top treads still stand against the second tier, a hop up from the first
  { const z1 = P.tiers[1][1], y = rise + 0.95; here();
    M.ink(R.pick(GREYS), SURF.block, 0.14).box(0.25, rise + (y - rise) / 2 - 0.1, z1 + 0.5, 1.35, (y - rise) / 2 + 0.1, 0.5, 0, 0.9);
    floor(0.25, z1 + 0.5, 1.35, 0.5, y); solid(0.25, z1 + 0.5, 1.35, 0.5, rise - 0.2, y);
    /* and what fell of it, on the ledge to either side */
    for (const [lx, s] of [[-2.6, 0.3], [2.9, 0.24], [3.6, 0.18]]) M.ink(R.pick(GREYS), SURF.block, 0.14).box(lx, rise + s * 0.8, z1 + 0.7 + R.range(-0.1, 0.4), s * R.range(1.2, 1.7), s * 0.8, s, R.range(-0.7, 0.7), 0.9);
  }

  // ---- on the top: the ring, the altar and the chest
  const [rx, rz, n] = P.ring, fallen = 6, leaning = 2;
  for (let i = 0; i < n; i++) {
    /* from the south round by the west: none stands on the stair's line, so the way up comes in between two */
    const a = Math.PI / 2 + (i + 0.5) * 2 * Math.PI / n, lx = Math.cos(a) * rx, lz = Math.sin(a) * rz, [x, z] = W(lx, lz), turn = yaw - a + Math.PI / 2 + R.range(-0.25, 0.25);
    const w = R.range(0.5, 0.72), d = R.range(0.26, 0.36), h = i === fallen ? R.range(0.7, 0.95) : R.range(4.2, 5.8);
    M.at(x, gy + top, z, turn);
    if (i === leaning) stone(M, R, w, d, h, 0, -0.95, 0.4); else stone(M, R, w, d, h, R.range(-0.12, 0.12), R.range(-0.1, 0.1), 0.4);
    Z.circle(x, z, Math.max(w, d) + 0.08, gy + top - 0.2, gy + top + h);
    if (i === fallen) {
      /* the rest of it lies where it fell, inward across the flags, in two pieces */
      const ia = a + Math.PI, c = Math.cos(ia), s = Math.sin(ia), ly = yaw - ia;
      for (const [o, l, tw] of [[1.55, 0.95, 0.06], [3.15, 0.55, -0.12]]) {
        const px = lx + c * o, pz = lz + s * o, [qx, qz] = W(px, pz);
        M.at(qx, gy + top, qz, ly + tw).ink(R.pick(GRANITE), SURF.plaster, 0.16).box(0, 0.27, 0, l, 0.27, w * 0.9, 0, 0.85);
        Z.box(qx, qz, l, w * 0.9, ly + tw, gy + top - 0.2, gy + top + 0.54);
      }
    }
  }
  here();
  /* the altar: two blocks and a slab across them, broken in two, one half slipped */
  { const az = -1.0;
    for (const sx of [-1, 1]) M.ink(R.pick(GREYS), SURF.block, 0.12).box(sx * 0.75, top + 0.36, az, 0.3, 0.36, 0.45, R.range(-0.05, 0.05), 0.88);
    M.ink(0x9c978a, SURF.ruin, 0.1).box(-0.52, top + 0.82, az, 0.62, 0.1, 0.56, 0.02, 0.95);
    M.ink(0x97928a, SURF.ruin, 0.1).box(0.66, top + 0.76, az + 0.05, 0.58, 0.1, 0.55, -0.07, 0.95);
    solid(0, az, 1.25, 0.6, top - 0.2, top + 0.92); }
  /* flags worn hollow before it, a shade darker, where the chest stands */
  M.ink(0x6f6b62, SURF.ruin, 0.08).box(0, top + 0.008, 0.9, 1.5, 0.01, 0.9, 0, 1);

  // ---- what has come away: blocks at the foot, some on the ledges, and a stone of the ring that went over the edge
  for (let i = 0; i < 16; i++) {
    const a = R.range(0, 6.283), e = R.range(1.5, 5.5), lx = Math.cos(a) * (P.tiers[0][0] + e) * 1.1, lz = Math.sin(a) * (P.tiers[0][1] + e) * 1.1;
    if (Math.abs(lx) < STAIR.hw + 2.2 && lz > 0) continue;                       /* the way to the stair is kept clear */
    const [x, z] = W(lx, lz), s = R.range(0.25, 0.62), y = H(x, z), tw = R.range(0, 3.1);
    M.at(x, y, z, tw).ink(R.pick(GREYS), SURF.ruin, 0.16).box(0, s * 0.35, 0, s * R.range(1.1, 1.7), s * 0.75, s, 0, 0.85);
    if (s > 0.45) Z.circle(x, z, s * 1.1, y - 1, y + s * 1.1);
  }
  here();
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
    const [hx, hz] = P.tiers[i], side = R.int(0, 3), t = R.range(-0.8, 0.8), s = R.range(0.16, 0.3), o = 0.9;
    const lx = side % 2 ? (side === 1 ? 1 : -1) * (hx - o) : t * hx, lz = side % 2 ? t * hz : (side === 0 ? 1 : -1) * (hz - o);
    if (side === 0 && Math.abs(lx) < STAIR.hw + 2.4) continue;
    M.ink(R.pick(GREYS), SURF.block, 0.16).box(lx, tierTop(i) + s * 0.7, lz, s * R.range(1.1, 1.6), s * 0.7, s, R.range(0, 3.1), 0.88);
  }
  { const [x, z] = W(P.tiers[0][0] + 3.4, -3.5), y = H(x, z), tw = yaw + 1.25;
    M.at(x, y, z, tw).ink(GRANITE[2], SURF.plaster, 0.16).box(0, 0.16, 0, 2.1, 0.36, 0.6, 0, 0.82); Z.box(x, z, 2.1, 0.6, tw, y - 1, y + 0.52); }

  const mesh = M.mesh('shrine'); scene.add(mesh);
  const [cx, cz] = W(0, 0.9);
  return { mesh, gy, top: gy + top, chest: { id: P.id, x: cx, z: cz, yaw: yaw + Math.PI, reach: P.reach } };
}

/* By night the shrine's foot is kept (a first guess, and the builder's own: wraiths by night and nothing by day). Whether
   it is night is read off the hour, so nothing of it is saved and everyone who asks gets the same answer */
export const haunted = (hour) => { const [from, to] = SHRINE.night; return from > to ? hour >= from || hour < to : hour >= from && hour < to; };
/* the rows its Wraiths are made from (actors/foes.js, `table`): none by day */
export function shrineFoes(hour) {
  if (!haunted(hour)) return [];
  return SHRINE.haunt.map(([lx, lz], i) => { const [x, z] = shrineAt(lx, lz); return { id: 'shrine:' + i, kind: 'wraith', x, z, yaw: SHRINE.yaw + Math.PI + (i ? -0.35 : 0.3) }; });
}
/* dusk lets them in and dawn takes them, whole or not: `spawn` is `spawnFoes` (actors/foes.js), handed in by the frame */
export const Haunt = {
  on: null,
  update(hour, spawn) {
    if (!G.started || G.region !== 'vale') { this.on = null; return; }
    const h = haunted(hour); if (h === this.on) return;
    const first = this.on === null; this.on = h;
    if (h) { if (!first) spawn(true); return; }
    for (let i = G.foes.length - 1; i >= 0; i--) {
      const f = G.foes[i]; if (!String(f.id).startsWith('shrine:')) continue;
      if (G.player && G.player.target === f) G.player.target = null;
      if (G.boss === f) G.boss = null;
      f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
    }
  },
};
