/* The floors of Ironhaven's rooms, set to what is drawn (Session 3668). A stair in a room is a slope to walk with a tread
   drawn for each step, and nearly every one of them ran along the backs of its treads: a foot sank as much as a whole step
   into each. Here and there a level floor lay a hand off its boards. This is asked once, as a room is raised: how far
   what is drawn lies from each floor, over all of it. A slope is then carried through the middle of its treads, and a
   level floor is brought to its boards. What differs by less than 3 cm, or is not one thing all over, is left as it was.
   Then what lies low on a level floor and is wide enough to stand on (a bed, a hearthstone, a dais) is ground as it is
   drawn, and a strip of boards that lies a little under its floor is stood on where it is (Session 3675): `lows`. */
import { drain } from '../core/util.js';

const LEAST = 0.03, MOST = 0.13, STEP = 0.18, LOOK = 0.3;

/* (out of doors, where the ground is no one floor at 0: `low` false leaves the last out, `floors` are the ones to set, and
   `only` the names of the meshes that are asked: world/coast-parts.js) */
export const setTreads = (group, zone, how) => drain(treadSteps(group, zone, how));
export function* treadSteps(group, zone, { low = true, floors = zone.floors, only = null } = {}) {
  const T = [], bins = new Map(), wide = new Set() /* the same squares by eights */, key = (i, j) => (j + 512) * 1024 + i + 512;
  group.updateMatrixWorld(true);
  const drawnIn = []; group.traverse((m) => { if (!(!m.isMesh || m.isInstancedMesh || m.material.transparent || (only && !only.test(m.name)))) drawnIn.push(m); });
  for (const m of drawnIn) {
    yield;
    const A = m.geometry.attributes.position.array, I = m.geometry.index && m.geometry.index.array, n = I ? I.length : A.length / 3, e = m.matrixWorld.elements, q = new Float64Array(9);
    for (let i = 0; i < n; i += 3) {
      if (i % 9000 === 8997) yield;
      for (let k = 0; k < 3; k++) { const j = 3 * (I ? I[i + k] : i + k), x = A[j], y = A[j + 1], z = A[j + 2]; q[3 * k] = e[0] * x + e[4] * y + e[8] * z + e[12]; q[3 * k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; q[3 * k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], wx = q[6] - q[0], wy = q[7] - q[1], wz = q[8] - q[2], ny = uz * wx - ux * wz;
      if (ny < 0.004 || ny < 0.7 * Math.hypot(ny, uy * wz - uz * wy, ux * wy - uy * wx)) continue;   /* what looks up, and is no crumb: a tread, a board, a flag */
      const a = -(uy * wz - uz * wy) / ny, c = -(ux * wy - uy * wx) / ny, t = T.length / 9 | 0; T.push(q[0], q[2], q[3], q[5], q[6], q[8], a, c, q[1] - a * q[0] - c * q[2]);
      for (let j = Math.floor(Math.min(q[2], q[5], q[8])); j <= Math.floor(Math.max(q[2], q[5], q[8])); j++) for (let k = Math.floor(Math.min(q[0], q[3], q[6])); k <= Math.floor(Math.max(q[0], q[3], q[6])); k++) { const b = bins.get(key(k, j)); if (b) b.push(t); else bins.set(key(k, j), [t]); wide.add(key(k >> 3, j >> 3)); }
    }
  }
  const E = 1e-3, drawn = (x, z, y, over = LOOK) => {
    let top = -1e9; for (const t of bins.get(key(Math.floor(x), Math.floor(z))) || []) {
      const o = t * 9, h = T[o + 6] * x + T[o + 7] * z + T[o + 8]; if (h <= top || h > y + over || h < y - LOOK) continue;
      const ax = T[o], az = T[o + 1], bx = T[o + 2], bz = T[o + 3], cx = T[o + 4], cz = T[o + 5];
      if ((bz - az) * (x - ax) - (bx - ax) * (z - az) >= -E && (cz - bz) * (x - bx) - (cx - bx) * (z - bz) >= -E && (az - cz) * (x - cx) - (ax - cx) * (z - cz) >= -E) top = h;
    }
    return top - y;
  };
  drawn.flat = []; for (let t = 0; t < T.length; t += 9) { const h = (k) => T[t + 6] * T[t + k] + T[t + 7] * T[t + k + 1] + T[t + 8], X = [T[t], T[t + 2], T[t + 4]], Z = [T[t + 1], T[t + 3], T[t + 5]], Y = [h(0), h(2), h(4)]; drawn.flat.push([Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z), Math.min(...Y), Math.max(...Y)]); }
  /* is anything drawn in the squares a floor lies in? A town has ten thousand floors, and stairs under a few of them (Session 3745) */
  const near = (f) => { let any = false; for (let j = Math.floor(f.z - f.r - E) >> 3; !any && j <= Math.floor(f.z + f.r + E) >> 3; j++) for (let i = Math.floor(f.x - f.r - E) >> 3; i <= Math.floor(f.x + f.r + E) >> 3; i++) if (wide.has(key(i, j))) { any = true; break; } if (!any || f.r > 12) return any; for (let j = Math.floor(f.z - f.r - E); j <= Math.floor(f.z + f.r + E); j++) for (let i = Math.floor(f.x - f.r - E); i <= Math.floor(f.x + f.r + E); i++) if (bins.has(key(i, j))) return true; return false; };
  const done = [], box = drawn.box = [1e9, -1e9, 1e9, -1e9]; for (let t = 0; t < T.length; t += 9) for (let k = 0; k < 6; k += 2) { box[0] = Math.min(box[0], T[t + k]); box[1] = Math.max(box[1], T[t + k]); box[2] = Math.min(box[2], T[t + k + 1]); box[3] = Math.max(box[3], T[t + k + 1]); }
  yield; let done0 = performance.now(); for (const f of [...floors]) {
    if (performance.now() - done0 > 2) { yield; done0 = performance.now(); }
    const y = f.y, slope = typeof y === 'function'; if (!slope && f.hx * f.hz < 0.5) continue;   /* (the top of a stool, a chest) */
    if (!near(f)) continue;
    const nx = Math.min(48, 3 + Math.ceil(f.hx * 10)), nz = Math.min(48, 3 + Math.ceil(f.hz * 10)), D = [], Q = []; let cap = -1e9, most = 0;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const lx = f.hx * 0.998 * (2 * i / (nx - 1) - 1), lz = f.hz * 0.998 * (2 * j / (nz - 1) - 1); if (f.in && !f.in(lx, lz)) continue;
      const h = slope ? y(lx, lz) : y, x = f.x + lx * f.c + lz * f.s, z = f.z - lx * f.s + lz * f.c; cap = Math.max(cap, h);
      const d = drawn(x, z, h); if (!(d > -1)) continue;   /* (what is drawn is asked first: it is a look in a short list, and where nothing is drawn, as over most of a town's floors, the rest need not be asked at all; Session 3745) */
      Q.push(x, z, h, d); most = Math.max(most, Math.abs(d));
    }
    if (Q.length < 48 || most < LEAST) continue;   /* (a floor that agrees with all that is drawn on it stays as it is, wherever on it one can stand; Session 3759) */
    for (let i = 0; i < Q.length; i += 4) if (Math.abs(zone.groundAt(Q[i], Q[i + 1], Q[i + 2] + 0.02) - Q[i + 2]) <= 0.004 && zone.clearAt(Q[i], Q[i + 1], Q[i + 2], 1, null, 0.25)) D.push(Q[i + 3]);   /* only where one can stand on it */
    if (D.length < 12) continue; D.sort((a, b) => a - b); const mid = D[D.length >> 1]; let d = mid;
    if (slope) { const cut = D.slice(D.length * 0.05 | 0, Math.ceil(D.length * 0.95)); d = cut.reduce((a, b) => a + b, 0) / cut.length; } else if (D.filter((v) => Math.abs(v - mid) < 0.015).length < D.length * 0.65) continue;
    if (Math.abs(d) < LEAST || Math.abs(d) > (slope ? STEP : MOST)) continue;
    done.push([f, slope ? (lx, lz) => Math.min(cap, y(lx, lz) + d) : y + d, d]);
  }
  yield; for (const [f, y] of done) f.y = y;   /* all at once: each was asked against the floors as they were laid */
  if (low) yield* lows(zone, drawn);
  return done;
}

/* C: how fine it is asked, m. A thing counts where a disc of `WIDE` cells lies all on it (so no bench, form or stool: from
   the top of one the table beside it is a step), and where it is `AREA` cells or more together */
const C = 0.1, WIDE = 2.5, AREA = 60, UP = [0.045, 0.5], DOWN = [-0.12, -0.03];
function* lows(zone, drawn) {
  const disc = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j <= WIDE * WIDE) disc.push([i, j]);
  const add = [];
  /* the room's own ground, which no floor of it is */
  const [x0, x1, z0, z1] = drawn.box, base = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, c: 1, s: 0, y: 0, base: true };
  for (const f of [base, ...zone.floors]) {
    const y = f.y; if (typeof y === 'function' || f.hx * f.hz < 0.5) continue;
    const nx = Math.ceil(2 * f.hx / C), nz = Math.ceil(2 * f.hz / C), D = new Float32Array(nx * nz); let any = 0;
    /* only where something lies at such a height at all: most of a floor is bare */
    const M = new Uint8Array(nx * nz); for (const [a0, a1, b0, b1, lo, hi] of drawn.flat) {
      if (!(lo < y + UP[1] && hi > y + UP[0] || lo < y + DOWN[1] && hi > y + DOWN[0])) continue; let i0 = 1e9, i1 = -1e9, j0 = 1e9, j1 = -1e9;
      for (const px of [a0, a1]) for (const pz of [b0, b1]) { const dx = px - f.x, dz = pz - f.z, i = (dx * f.c - dz * f.s + f.hx) / C, j = (dx * f.s + dz * f.c + f.hz) / C; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
      i0 = Math.max(0, Math.floor(i0)); i1 = Math.min(nx - 1, Math.floor(i1)); for (let j = Math.max(0, Math.floor(j0)); j <= Math.min(nz - 1, Math.floor(j1)); j++) if (i1 >= i0) M.fill(1, j * nx + i0, j * nx + i1 + 1);
    }
    yield;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      if (!M[j * nx + i]) continue; if (++k % 400 === 0) yield;
      const lx = (i + 0.5) * C - f.hx, lz = (j + 0.5) * C - f.hz; if (f.in && !f.in(lx, lz)) continue;
      const x = f.x + lx * f.c + lz * f.s, z = f.z - lx * f.s + lz * f.c, d = drawn(x, z, y, 1);   /* (what has more over it, a bed’s frame under its covers, is not the top of anything) */
      if (d > DOWN[0] && d < DOWN[1] || d > UP[0] && d < UP[1]) { if (Math.abs(zone.groundAt(x, z, y + UP[1] - 0.6) - y) < 0.02) { D[j * nx + i] = d; any++; } }
    }
    if (any < AREA) continue;
    for (const up of [true, false]) {
      yield;
      const round = up ? disc : disc.filter(([a, b]) => a * a + b * b <= 2);   /* (a strip of boards is narrower than a bed, and wider than a joint) */
      const is = (i, j) => i >= 0 && j >= 0 && i < nx && j < nz && (up ? D[j * nx + i] > 0 : D[j * nx + i] < 0), K = new Uint8Array(nx * nz);
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (is(i, j) && round.every(([a, b]) => is(i + a, j + b))) for (const [a, b] of round) K[(j + b) * nx + i + a] = 1;
      let kept = 0; for (let k = 0; k < K.length; k++) if (K[k] === 1) { const run = [k]; K[k] = 2; for (let q = 0; q < run.length; q++) for (const o of [run[q] % nx ? run[q] - 1 : -1, (run[q] + 1) % nx ? run[q] + 1 : -1, run[q] - nx, run[q] + nx]) if (K[o] === 1) { K[o] = 2; run.push(o); } if (run.length < AREA) for (const q of run) K[q] = 0; else kept += run.length; }
      if (!kept) continue;
      if (f.base && !up) continue;   /* (nothing is lower than the ground) */
      const at = (lx, lz) => { const i = Math.floor((lx + f.hx) / C), j = Math.floor((lz + f.hz) / C), k = j * nx + i; return i >= 0 && j >= 0 && i < nx && j < nz && K[k] ? D[k] : 0; };
      if (up) add.push([f, (lx, lz) => y + at(lx, lz), (lx, lz) => at(lx, lz) > 0]); else f.y = (lx, lz) => y + at(lx, lz);
    }
  }
  for (const [f, y, on] of add) { const n = zone.floor(f.x, f.z, f.hx, f.hz, Math.atan2(f.s, f.c), y); n.in = on; n.low = true; }
}
/* a room's fires, solid (Session 3675): one could walk into most of them. A little higher than the coals, so that it
   holds a body off and not the camera. A flame under 0.3 is a candle's */
export function setFires(fires, zone) {
  for (const f of fires || []) {
    if (!(f.r >= 0.3)) continue; const r = Math.max(0.35, Math.min(0.8, f.r * 0.6)), y = f.y;
    zone.circle(f.x, f.z, r, y - 1.2, y + 0.7);   /* (a grate or a hearthstone under it is up to half a metre high) */
  }
}
