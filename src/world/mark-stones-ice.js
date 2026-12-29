/* global THREE */
/* The ship in the ice, and the crack (Session 4070; the Mark's piece 15, stone's fourth place). A cove between two horns of black rock, on the shore west of the black sands, where the sun does not come and the sea has frozen
   with a long ship in it.

   SEEN       from the road above: a ship standing upright in white ice, a lantern on her, and her crew round a fire on the ice beside her. They have been trying: lines of holes with poles in them, bored round her
   ONCE       their boat is held in the ice by the shore, with one line of poles past it. A strong blow at the end of the line, along it, opens the ice there and the boat floats
   IN EARNEST three lines round the ship, that meet at three tall poles. Each is begun at either of its ends. As each opens, the ice by it goes loose: what one stands on goes under, a little after one stands on it.
              When all three have met, the whole of it goes to pieces and she comes down on to the water. Then it is a run over the floes for her side, and she takes you with her; or she goes without you
   FOR GOOD   `mark:stones:ship`: she lies at the quay by the harbour's arches from then on, and the cove is open water. `mark:stones:boat`: the boat is afloat
   The ship and her people are mark-stones-ship.js */
import { G, say } from '../game/ctx.js';
import { S as Save, flag, setFlag } from '../game/state.js';
import { earnStone, hasMove } from '../game/earned.js';
import { lambert } from '../render/shared.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import * as Land from './land.js';
import { mapMark } from './mapmarks.js';
import { Mesher, SURF } from './kit.js';
import { bar } from './mark-mine-hall.js';
import { looseMesh } from './mark-harbour-plan.js';
import { TUCK, boat as fisher } from './mark-ships-draw.js';
import { awake } from './mark-stones-plan.js';
import { Hint, Lit } from './mark-stones-hint.js';
import { Ship } from './mark-stones-ship.js';

const V3 = THREE.Vector3, _a = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(1, 1, 1);
/* the cove's middle; everything here is in metres from it, u east and v out to sea. `ice`: how high its top stands over the water; `thick` */
export const C = { x: -285, z: 902, ice: 0.3, thick: 0.8, deep: -6.5 }, DONE = 'mark:stones:ship', BOAT = 'mark:stones:boat';
export const SHIP = { u: 3, v: 6, lift: 0.5, heel: 0.045, L: 13, W: 2.7 };
/* the lines of holes: the first is the boat's, the other three meet round her */
export const POLES = [[-16, -12], [22, -12], [3, 37]], LINES = [{ a: [-27.5, -28.5], b: [-13, -21.5], boat: true }, { a: POLES[0], b: POLES[1] }, { a: POLES[1], b: POLES[2] }, { a: POLES[2], b: POLES[0] }];
export const DINGHY = { u: -20.4, v: -22.4, yaw: 1.15 }, FIRE = [-6.6, 1.2], STONE = [-30, -38.5];
export const at = (u, v) => [C.x + u, C.z + v];
/* half the cove's breadth at a distance out: wide by the shore and narrow at its mouth */
const wide = (v) => lerp(36, 25, smooth(-6, 44, v)) + 1.6 * Math.sin(v * 0.21) + 0.9 * Math.sin(v * 0.53 + 1);
export const LAND = { box: [C.x - 74, C.x + 74, C.z - 62, C.z + 84], y(x, z, h) {
  const u = x - C.x, v = z - C.z, e = Math.abs(u) / wide(v), side = u < 0 ? 0 : 1.7, n = Math.sin(v * 0.31 + side) * Math.sin(u * 0.27 + 2 * side), top = (9.5 + 3.4 * n + 2.2 * Math.sin(v * 0.13 + side)) * smooth(-31, -4, v) * smooth(66, 47, v);
  const horn = top * smooth(1.02, 1.22, e) * smooth(2.15, 1.45, e); if (horn > 0.05) h = Math.max(h, Math.min(h, 1.4) + horn);
  const dig = smooth(1.12, 0.9, e) * smooth(-37 + 1.5 * Math.sin(u * 0.2), -27, v); if (dig > 0) h = lerp(h, Math.min(h, C.deep), dig * smooth(84, 60, v)); return h;
} };

/* black sand along the water, and no grass on the rocks */
export const paint = (T) => { const Q = []; for (let v = -48; v <= 60; v += 4) Q.push([C.x - wide(v) - 9 - 2 * Math.sin(v * 0.4), C.z + v]); for (let v = 60; v >= -48; v -= 4) Q.push([C.x + wide(v) + 9 + 2 * Math.sin(v * 0.37), C.z + v]); T.fill(Q, '#a80000', 4); };

/* ---------------- the ice: pieces of it that fit each other ---------------- */
const STEP = 4.4, U0 = -40, V0 = -40, NU = 19, NV = 20; let lits = [], cells = [], grid = [], ice = null, poles = null, cracks = [], boat = null, stone = null, fire = null, smoke = null, floor = null;
const T = { who: null, lines: [0, 0, 0, 0], said: 0, state: 'held', t: 0, seen: false };
export const Ice = { T, cells: () => cells, get stone() { return stone; } };
/* the sheet: a piece to each seed, cut where it is nearer to its neighbour's than to its own */
function sheet() {
  const R = rng('mark:stones:ice'), seeds = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) seeds.push([U0 + (i + 0.5 + R.range(-0.36, 0.36)) * STEP, V0 + (j + 0.5 + R.range(-0.36, 0.36)) * STEP]);
  cells = []; grid = new Array(NU * NV).fill(null); for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const [u, v] = seeds[j * NU + i]; if (Math.abs(u) > wide(v) + 2.5 || v > 44 + 2.5 * Math.sin(u * 0.23) || v < -38 || Land.heightAt(...at(u, v)) > 1.1) continue; const r = STEP * 1.1; let P = [[-r, -r], [r, -r], [r, r], [-r, r]];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = seeds[(j + b) * NU + i + a]; if ((!a && !b) || !q || i + a < 0 || i + a >= NU) continue; const nx = q[0] - u, nz = q[1] - v, d = (nx * nx + nz * nz) / 2, out = []; for (let k = 0; k < P.length; k++) { const p = P[k], w = P[(k + 1) % P.length], e = p[0] * nx + p[1] * nz - d, f = w[0] * nx + w[1] * nz - d; if (e <= 0) out.push(p); if (e * f < 0) { const t = e / (e - f); out.push([p[0] + (w[0] - p[0]) * t, p[1] + (w[1] - p[1]) * t]); } } P = out; }
    if (P.length < 3) continue; const c = { u, v, P, r: Math.max(...P.map((p) => Math.hypot(...p))), y: 0, tx: 0, tz: 0, du: 0, dv: 0, k: 1, loose: 0, load: 0, gone: false, f: R() * 6.28, i: cells.length, by: R(), stays: R() }; cells.push(c); grid[j * NU + i] = c;
  }
}
const noise = (u, v) => 0.5 + 0.22 * Math.sin(u * 0.31 + 0.7 * Math.sin(v * 0.19)) + 0.18 * Math.sin(v * 0.37 + u * 0.13 + 2) + 0.12 * Math.sin(u * 0.9 - v * 0.7);
function drawIce(g) {
  const pos = [], nor = [], col = [], c0 = new THREE.Color(), c1 = new THREE.Color(), ink = (u, v) => { const s = smooth(0.38, 0.66, noise(u, v)), d = smooth(9, 3, Math.hypot(u - SHIP.u, (v - SHIP.v) * 0.3)); c0.set(0x9cc3d4).lerp(c1.set(0xf0f5f9), s * (1 - 0.6 * d)); return [c0.r, c0.g, c0.b]; };
  for (const q of cells) {
    q.v0 = pos.length / 3; q.rel = []; const n = q.P.length, put = (p, y, N, k) => { q.rel.push([p[0], y, p[1]]); pos.push(0, 0, 0); nor.push(...N); col.push(...k); }, mid = ink(q.u, q.v), K = q.P.map((p) => ink(q.u + p[0], q.v + p[1])), low = [0.17, 0.42, 0.52], rim = [0.5, 0.76, 0.84];
    /* its corners run round toward the shore side or away from it: the faces look up whichever */
    const turn = q.P.reduce((s, p, i) => { const w = q.P[(i + 1) % n]; return s + p[0] * w[1] - p[1] * w[0]; }, 0) > 0;
    for (let i = 0; i < n; i++) { const a = q.P[i], b = q.P[(i + 1) % n], up = [0, 1, 0], A = K[i], B = K[(i + 1) % n]; if (turn) { put([0, 0], 0, up, mid); put(b, 0, up, B); put(a, 0, up, A); } else { put([0, 0], 0, up, mid); put(a, 0, up, A); put(b, 0, up, B); }
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = turn ? 1 : -1, N = [s * (b[1] - a[1]) / l, 0.1, -s * (b[0] - a[0]) / l], a1 = [a[0] * 0.86, a[1] * 0.86], b1 = [b[0] * 0.86, b[1] * 0.86], L = turn ? [[a, 0, rim], [b, 0, rim], [b1, -C.thick, low], [a, 0, rim], [b1, -C.thick, low], [a1, -C.thick, low]] : [[a, 0, rim], [b1, -C.thick, low], [b, 0, rim], [a, 0, rim], [a1, -C.thick, low], [b1, -C.thick, low]]; for (const [p, y, k] of L) put(p, y, N, k); }
    q.n = q.rel.length;
  }
  const G_ = new THREE.BufferGeometry(); G_.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G_.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G_.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G_.boundingSphere = new THREE.Sphere(new V3(C.x, 0, C.z), 62);
  ice = new THREE.Mesh(G_, lambert({ color: 0xffffff, vertexColors: true }, { key: 'mark:ice' })); ice.name = 'mark:stones:ice'; ice.receiveShadow = true; ice.castShadow = false; g.add(ice);
}
/* one piece laid as it is now */
function lay(q) {
  const A = ice.geometry.attributes.position, P = A.array; let i = q.v0 * 3; if (q.gone) { P.fill(-40, i, i + q.n * 3); return; } const x = C.x + q.u + q.du, z = C.z + q.v + q.dv, k = q.k;
  for (const r of q.rel) { P[i++] = x + r[0] * k; P[i++] = C.ice + q.y + r[1] + q.tx * r[0] + q.tz * r[2]; P[i++] = z + r[2] * k; }
}
const laid = () => { ice.geometry.attributes.position.needsUpdate = true; };
/* the piece that is under a place, or none */
function under(u, v) {
  const i = Math.floor((u - U0) / STEP), j = Math.floor((v - V0) / STEP); let best = null, b = 1e9; for (let n = -2; n <= 2; n++) for (let m = -2; m <= 2; m++) { if (i + m < 0 || i + m >= NU) continue; const q = grid[(j + n) * NU + i + m]; if (!q || q.gone) continue; const d = (q.u + q.du - u) ** 2 + (q.v + q.dv - v) ** 2; if (d < b) { b = d; best = q; } }
  return best && b < (best.r + 0.2) ** 2 && best.y > -0.75 ? best : null;
}
const topOf = (q, u, v) => C.ice + q.y + q.tx * (u - q.u - q.du) + q.tz * (v - q.v - q.dv);

/* ---------------- the lines ---------------- */
const along = (L, k) => [lerp(L.a[0], L.b[0], k), lerp(L.a[1], L.b[1], k)], len = (L) => Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
const off = (L, u, v) => { const dx = L.b[0] - L.a[0], dz = L.b[1] - L.a[1], k = clamp(((u - L.a[0]) * dx + (v - L.a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(u - L.a[0] - dx * k, v - L.a[1] - dz * k); };
function drawLines(g) {
  const R = rng('mark:stones:holes'), P = []; for (const [n, L] of LINES.entries()) {
    const M = new Mesher(4201 + n * 10);
    const l = len(L), N = Math.round(l / 1.7); for (let i = 0; i <= N; i++) { const [u, v] = along(L, i / N), [x, z] = at(u, v); M.at(x, C.ice + 0.012, z).ink(0x14303c, SURF.plain, 0).drum(0, -0.02, 0, 0.16, 0.16, 0.03, 9).ink(0xe8eff4, SURF.plain, 0.03); for (let k = 0; k < 3; k++) M.box(R.range(-0.4, 0.4), 0, R.range(-0.4, 0.4), 0.09, 0.05, 0.09, R() * 3); if (i % 3 === 0 && i && i < N) P.push({ u, v, h: R.range(1.5, 2.1), a: R.range(-0.12, 0.12), b: R.range(-0.12, 0.12) }); }
    /* the crack: a ragged ribbon, let out along its length */
    const V = [], W = 0.17, n2 = Math.round(l / 0.55), dx = (L.b[0] - L.a[0]) / l, dz = (L.b[1] - L.a[1]) / l, pt = (i) => { const [u, v] = along(L, i / n2), s = i && i < n2 ? (Math.sin(i * 2.4 + n) + 0.6 * Math.sin(i * 5.1)) * 0.17 : 0; return [C.x + u - dz * s, C.z + v + dx * s]; };
    for (let i = 0; i < n2; i++) { const a = pt(i), b = pt(i + 1), w = (k) => W * (0.65 + 0.45 * Math.abs(Math.sin(k * 1.7 + n))), y = C.ice + 0.03, A = w(i), B = w(i + 1), c = [[a[0] + dz * A, y, a[1] - dx * A], [b[0] + dz * B, y, b[1] - dx * B], [b[0] - dz * B, y, b[1] + dx * B], [a[0] - dz * A, y, a[1] + dx * A]]; for (const k of [0, 2, 1, 0, 3, 2]) V.push(...c[k]); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(V.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); const m = new THREE.Mesh(q, lambert({ color: 0x0e2a36 }, { key: 'mark:crack' })); m.name = 'mark:stones:crack'; m.visible = false; m.receiveShadow = true; g.add(m); const holes = M.mesh('mark:stones:holes'); holes.receiveShadow = true; g.add(holes); cracks.push({ m, holes, n: n2, l });
  }
  /* the poles: ash, some of them, and tall ones with a red rag where the lines meet and end */
  for (const [u, v] of [...POLES, LINES[0].a, LINES[0].b]) P.push({ u, v, h: 3.3, a: 0.03, b: -0.04, tall: true });
  const b = new Mesher(4202); bar(b, [0, -0.6, 0], [0, 1, 0], 0.04, 0x8a7452); const r = new Mesher(4203); r.ink(0xa02a20, SURF.cloth, 0.06); for (let i = 0; i < 4; i++) r.quad([0.04 + i * 0.22, 0.98 - i * 0.03, 0.03 * Math.sin(i)], [0.26 + i * 0.22, 0.95 - i * 0.03, 0.03 * Math.sin(i + 1)], [0.26 + i * 0.22, 0.83 - i * 0.01, 0.05 * Math.sin(i + 1)], [0.04 + i * 0.22, 0.86 - i * 0.01, 0.05 * Math.sin(i)]);
  const inst = (M_, n, name) => { const k = new THREE.InstancedMesh(M_.mesh('p').geometry, lambert({ color: 0xffffff, vertexColors: true }, { key: 'mark:pole' }), n); k.name = name; k.castShadow = true; k.frustumCulled = false; g.add(k); return k; }, tall = P.filter((p) => p.tall);
  poles = { P, stick: inst(b, P.length, 'mark:stones:poles'), rag: inst(r, tall.length, 'mark:stones:rags') }; let t = 0; for (const p of P) { p.t = p.tall ? t++ : -1; p.q = null; }
  stick();
}
/* each pole stands in the piece it was put in, and goes where that goes */
function stick() {
  for (const [i, p] of poles.P.entries()) { const q = p.q || (p.q = under(p.u, p.v)), g = !q || q.gone; _e.set(p.a + (g ? 0 : q.tz * 1.6), 0, p.b - (g ? 0 : q.tx * 1.6)); _q.setFromEuler(_e); const y = g ? -9 : C.ice + q.y, x = C.x + p.u + (q ? q.du : 0), z = C.z + p.v + (q ? q.dv : 0); poles.stick.setMatrixAt(i, _m.compose(_a.set(x, y, z), _q, _s.set(1, p.h, 1))); if (p.t >= 0) poles.rag.setMatrixAt(p.t, _m.compose(_a, _q, _s)); }
  _s.set(1, 1, 1); poles.stick.instanceMatrix.needsUpdate = poles.rag.instanceMatrix.needsUpdate = true;
}

/* ---------------- built ---------------- */
export function* build(g, zone) {
  cracks = []; sheet(); yield; drawIce(g); for (const q of cells) lay(q); laid(); yield;
  floor = zone.floor(C.x, C.z + 3, 44, 46, 0, (x, z) => { const q = under(x, z + 3); return q ? topOf(q, x, z + 3) : -20; }); floor.in = (x, z) => !!under(x, z + 3);
  /* one who is in the water there can climb out on to it */
  (zone.landings || (zone.landings = [])).push({ x: C.x, z: C.z, r: 60 });
  drawLines(g); yield;
  /* and beside each line of holes a line of writing in the ice, lit while that line is wanted, with a ring where one is to stand at either end (Session 4098) */
  lits = LINES.map((L) => { const l = new Lit(2.2, 9), n = len(L), y = () => C.ice + 0.035, A = [C.x + L.a[0], 0, C.z + L.a[1]], Z = [C.x + L.b[0], 0, C.z + L.b[1]], k = 1.7 / n, P = (q) => [lerp(A[0], Z[0], q), 0, lerp(A[2], Z[2], q)]; l.line(P(k), P(1 - k), 0.36, 0.72, { y }); for (const e of [A, Z]) l.ring(e[0], e[2], y, 1.35, 0.07); l.mesh('mark:stones:lit', g);
    /* it is cut deep: pale writing is not seen on pale ice, but it is on the dark of a groove */
    const M = new Mesher(4206), w = 0.5, dx = (Z[0] - A[0]) / n * w, dz = (Z[2] - A[2]) / n * w, Y0 = C.ice + 0.022, a = P(k * 0.8), z = P(1 - k * 0.8); M.ink(0x123644, SURF.plain, 0).quad([a[0] - dz, Y0, a[2] + dx], [z[0] - dz, Y0, z[2] + dx], [z[0] + dz, Y0, z[2] - dx], [a[0] + dz, Y0, a[2] - dx]); for (const e of [A, Z]) for (let i = 0; i < 36; i++) { const q = (j, r) => [e[0] + Math.cos(j / 36 * 6.2832) * r, Y0, e[2] + Math.sin(j / 36 * 6.2832) * r]; M.quad(q(i, 1.2), q(i + 1, 1.2), q(i + 1, 1.5), q(i, 1.5)); } l.bed = M.mesh('mark:stones:groove'); l.bed.receiveShadow = true; g.add(l.bed); return l; }); yield;
  { const B = fisher(), m = looseMesh(g, B.hull, 'dinghy'); m.name = 'mark:stones:dinghy'; m.scale.setScalar(TUCK); m.rotation.order = 'YXZ'; const [x, z] = at(DINGHY.u, DINGHY.v); m.position.set(x, 0, z); boat = { m, x, z, box: zone.box(x, z, 0.85, 4.1, DINGHY.yaw, -1, 0.72), k: 0 }; }
  const M = new Mesher(4204), R = rng('mark:stones:cove'); shoreThings(M, R, zone); { const m = M.mesh('mark:stones:cove'); m.castShadow = m.receiveShadow = true; g.add(m); } yield;
  yield* Ship.build(g, zone);
  { const [x, z] = at(...STONE); stone = earnStone({ id: 'mark:stones:blow', zone: 'mark', x, z, y: Land.heightAt(x, z) - 0.05, yaw: Math.PI, move: 'cloch:blow', form: 'small', grown: 0.35, r: 3.2, when: awake, then: () => {} }); }
  if (!T.wired) { T.wired = true; G.on('ridge', struck); } put(); return { fires: [], smokes: [] };
}
/* on the beach: their gear carried ashore, and snow in the lee of the rocks */
function shoreThings(M, R, zone) {
  const S0 = (u, v) => { const [x, z] = at(u, v); return [x, Land.heightAt(x, z), z]; };
  for (const [u, v, s, k] of [[-11, -38.5, 0.42, 0.2], [-10.1, -37.6, 0.34, 0.9], [-12.2, -37.8, 0.3, 1.4]]) { const [x, y, z] = S0(u, v); M.at(x, y, z, k).ink(0x5a4632, SURF.wood, 0.12).box(0, s, 0, s, s, s).ink(0x3a2c1e, SURF.wood, 0.1).box(0, s * 0.35, 0, s + 0.02, 0.05, s + 0.02).box(0, s * 1.65, 0, s + 0.02, 0.05, s + 0.02); zone.box(x, z, s, s, k, y - 1, y + s * 2); }
  for (const [u, v] of [[-8.6, -38.2], [-7.7, -37.9]]) { const [x, y, z] = S0(u, v); M.at(x, y, z).ink(0x4a3a2a, SURF.wood, 0.1).drum(0, 0, 0, 0.27, 0.34, 0.42, 9, false).drum(0, 0.42, 0, 0.34, 0.27, 0.42, 9).ink(0x2b2826, SURF.plain, 0.05).drum(0, 0.16, 0, 0.335, 0.34, 0.06, 9, false).drum(0, 0.64, 0, 0.345, 0.335, 0.06, 9, false); zone.circle(x, z, 0.35, y - 1, y + 0.86); }
  M.at(0, 0, 0);
}

/* ---------------- struck ---------------- a ridge of stone has gone out from the player: does it lie along a line, from one of its ends? */
function struck(q) {
  if (q.zone !== 'mark' || !cells.length || Ship.state !== 'held') return; const u = q.x - C.x, v = q.z - C.z; if (Math.abs(u) > 46 || v < -46 || v > 50) return;
  let near = 9; for (const [i, L] of LINES.entries()) { if (T.lines[i] || (L.boat && flag(BOAT))) continue; for (const e of [0, 1]) { const [a, b] = e ? [L.b, L.a] : [L.a, L.b], l = len(L), d = Math.hypot(u - a[0], v - a[1]), c = ((b[0] - a[0]) * q.dx + (b[1] - a[1]) * q.dz) / l; near = Math.min(near, d); if (d < 3.4 && c > 0.93) { q.far = 1.2; run(i, e); return; } } }
  if (under(u, v) || near < 6) { G.sound?.play('ice_crack', { vol: 0.5, pitch: 0.7, at: _a.set(q.x, C.ice, q.z) }); if (G.t - (T.told || -99) > 6) { T.told = G.t; G.emit('note', near < 6 ? 'It must go along the lit line' : 'The ice holds. It must begin at a tall pole'); } }
}
function run(i, from) { T.lines[i] = 1e-3; cracks[i].from = from; cracks[i].at = 0; G.sound?.play('ice_crack', { vol: 1, pitch: 0.55, at: _a.set(...((e) => [C.x + e[0], C.ice, C.z + e[1]])(from ? LINES[i].b : LINES[i].a)) }); G.cam?.shake(0.35); }
/* a line has run its length */
function met(i) {
  T.lines[i] = 2; cracks[i].m.visible = cracks[i].holes.visible = false; /* what was a line is water between two edges now */ const L = LINES[i]; for (const q of cells) if (L.boat ? Math.hypot(q.u - DINGHY.u, q.v - DINGHY.v) < 6.2 : off(L, q.u, q.v) < 3.4) q.loose = 1; say('spell_hit', _a.set(C.x + L.b[0], 0, C.z + L.b[1]), 0.5);
  if (L.boat) { setFlag(BOAT); G.emit('note', 'Their boat floats. Now the ship: three lines, and they must meet'); G.emit('save'); return; }
  const n = T.lines.slice(1).filter((k) => k === 2).length; if (n === 1) { Ship.rouse(); G.emit('note', 'The ice is loose along the line. Do not stand still on it'); } else if (n === 2) { for (const q of cells) q.loose = Math.max(q.loose, 0.45); G.emit('note', 'One more, and they meet'); }
  if (n === 3) { setFlag(DONE); T.state = 'broken'; T.t = 0; for (const q of cells) { q.loose = 1; q.load = Math.min(q.load, 0); } G.cam?.shake(0.7); G.sound?.play('ice_crack', { vol: 1, pitch: 0.4, at: _a.set(C.x + SHIP.u, 0, C.z + SHIP.v) }); say('spell_hit', _a, 1); Ship.free(); G.emit('note', 'She is loose. Run for her side'); G.emit('save'); }
}

/* as the save has it: whole; or gone, and what is left of it lying in under the rocks */
function put() {
  T.who = Save.w; T.lines = [flag(BOAT) ? 2 : 0, 0, 0, 0]; T.state = flag(DONE) ? 'open' : 'held'; T.t = 0; const open = T.state === 'open'; for (const [i, c] of cracks.entries()) { c.m.visible = false; c.holes.visible = !open && !(i === 0 && flag(BOAT)); }
  for (const q of cells) { Object.assign(q, { y: 0, tx: 0, tz: 0, du: 0, dv: 0, k: 1, loose: 0, load: 0, gone: false }); if (open) { const rim = wide(q.v) - Math.abs(q.u); q.gone = !(q.stays < (rim < 5 ? 0.5 : rim < 9 ? 0.16 : 0.03)) || q.v > 30 || (Math.abs(q.u - SHIP.u) < 7 && q.v > -10); q.k = 0.8; q.loose = 1; } else if (flag(BOAT) && Math.hypot(q.u - DINGHY.u, q.v - DINGHY.v) < 6.2) q.loose = 1; lay(q); } laid();
  for (const p of poles.P) p.q = null; stick(); Ship.put(open); burn(!open); boat.k = flag(BOAT) ? 1 : 0; ride(0);
}
function burn(on) {
  const [x, z] = at(...FIRE); if (on && !fire && G.fx) { fire = { x, y: C.ice + 0.42, z, r: 0.75, zone: 'mark' }; G.fx.fires.push(fire); smoke = { x, y: C.ice + 1.3, z, k: 1.1, zone: 'mark' }; G.fx.smokes.push(smoke); }
  if (!on && fire) { for (const [L, o] of [[G.fx.fires, fire], [G.fx.smokes, smoke]]) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } fire = smoke = null; } Ship.pan(on);
}
/* the boat: held a little up and over in the ice, or afloat */
function ride(t) { const k = boat.k; boat.m.position.y = lerp(0.34, 0.03 + 0.03 * Math.sin(t * 1.3), k); boat.m.rotation.set(lerp(0.05, 0.012 * Math.sin(t * 0.9), k), DINGHY.yaw, lerp(0.16, 0.03 * Math.sin(t * 1.1 + 1), k)); }
const splash = (q, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = q.r * (0.6 + 0.4 * Math.random()); G.fx?.soft.emit(C.x + q.u + q.du + Math.cos(a) * r, 0.15, C.z + q.v + q.dv + Math.sin(a) * r, Math.cos(a) * 0.8, 1.2 + Math.random() * 1.8, Math.sin(a) * 0.8, 0.5 + Math.random() * 0.4, 0.16, 0.85, 0.93, 0.97, 0.5, 6, 0.5, 0.6); } };

/* what is asked, and where: which lines are wanted are lit, and one who stands at an end of one is told the key, and which way */
function guide(dt, p, u, v, d) {
  const can = awake() && hasMove('cloch', 'blow') && T.state === 'held', want = (i) => can && !T.lines[i] && (i ? !!flag(BOAT) : !flag(BOAT)); let best = 1e9, who = -1, end = 0; LINES.forEach((L, i) => { if (want(i)) [L.a, L.b].forEach((e, n) => { const k = Math.hypot(u - e[0], v - e[1]); if (k < best) { best = k; who = i; end = n; } }); });
  /* where two lines end at one pole, the one that is looked along */
  if (who > 0 && best < 3) { let c = -2; LINES.forEach((L, i) => { if (!want(i) || !i) return; [[L.a, L.b], [L.b, L.a]].forEach(([a, b], n) => { if (Math.hypot(u - a[0], v - a[1]) > 3) return; const q = ((b[0] - a[0]) * p.fx + (b[1] - a[1]) * p.fz) / len(L); if (q > c) { c = q; who = i; end = n; } }); }); }
  const sum = T.lines.filter((k) => k === 2).length; T.wait = can && sum === T.sum && d < 60 ? (T.wait || 0) + dt : 0; T.sum = sum; lits.forEach((l, i) => { l.bed.visible = !T.lines[i] && T.state === 'held'; }); lits.forEach((l, i) => l.call(want(i), who === i ? best : 20, dt, T.wait));
  if (T.state === 'broken' && Ship.state === 'free' && !Ship.holds(p) && d < 55) return Hint.ask(...(Ship.near ? ['Space', 'A', 'Jump at her side'] : ['', '', 'She is loose. Run for the ship'])); if (!can || who < 0 || d > 62) return;
  const L = LINES[who], [a, b] = end ? [L.b, L.a] : [L.a, L.b], turned = ((b[0] - a[0]) * p.fx + (b[1] - a[1]) * p.fz) / len(L) > 0.93; if (best > 2.6) { if (!who || !T.lines.slice(1).some((k) => k)) Hint.ask('', '', who ? 'Three lit lines go round the ship. Stand at an end of one' : 'Stand in the ring at the end of the lit line'); return; }
  if (!turned) Hint.ask('Mouse', 'RS', 'Look along the lit line'); else Hint.ask('Hold left click', 'Hold RB', 'Then let go: the ice opens along the line');
}
export function tick(dt, p) {
  if (!ice || G.zone !== 'mark') return; if (T.who !== Save.w) put(); const u = p.pos.x - C.x, v = p.pos.z - C.z, d = Math.hypot(u, v); Ship.tick(dt, p); if (d > 260) { if (T.state === 'broken' && Ship.state !== 'free') { T.state = 'open'; put(); } return; }
  guide(dt, p, u, v, d);
  /* the cracks that are running */
  for (const [i, c] of cracks.entries()) if (T.lines[i] > 0 && T.lines[i] < 2) { c.at = Math.min(c.l, c.at + dt * 19); const n = Math.round(c.at / c.l * c.n) * 6, all = c.n * 6; c.m.visible = n > 0; c.m.geometry.setDrawRange(c.from ? all - n : 0, n); const k = c.from ? 1 - c.at / c.l : c.at / c.l, [a, b] = along(LINES[i], k); for (let m = 0; m < 5; m++) G.fx?.soft.emit(C.x + a, C.ice + 0.1, C.z + b, (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 2, 0.7, 0.14, 0.92, 0.96, 1, 0.7, 6, 0.4, 0.8); c.tick = (c.tick || 0) - dt; if (c.tick < 0) { c.tick = 0.22; G.sound?.play('ice_crack', { vol: 0.7, pitch: 0.7 + Math.random() * 0.3, at: _a.set(C.x + a, C.ice, C.z + b) }); } if (c.at >= c.l) met(i); }
  const t = G.t, on = p.grounded && !p.deck && !p.dead && p.pos.y < 1.2 ? under(u, v) : null; let moved = false; T.t += dt; const broken = T.state === 'broken', h = Ship.among();
  for (const q of cells) {
    if (q.gone || (!q.loose && !broken)) continue; const L = q.loose; q.on = Math.min(1, (q.on || 0) + dt * 0.8);
    /* what is stood on goes under a little after, and comes up again when it is left */
    if (T.state !== 'open') { if (q === on && L > 0.4) { if (q.load <= 0.02) { G.sound?.play('ice_crack', { vol: 0.35, pitch: 1.3, at: p.pos }); splash(q, 5); } q.load += dt * (L > 0.9 ? 1 : 0.6); } else q.load = Math.max(0, q.load - dt * 0.55); }
    const f = t * 1.1 + q.f, sink = 1.25 * smooth(1.15, 2.3, q.load); q.y = 0.05 * L * q.on * Math.sin(f) - sink - 0.04 * L * q.on; if (q === on) { q.tx = lerp(q.tx, clamp((u - q.u - q.du) * -0.045 * L, -0.09, 0.09), Math.min(1, dt * 4)); q.tz = lerp(q.tz, clamp((v - q.v - q.dv) * -0.045 * L, -0.09, 0.09), Math.min(1, dt * 4)); } else { const k = Math.min(1, dt * 2); q.tx = lerp(q.tx, 0.02 * L * Math.sin(f * 0.8 + 1), k); q.tz = lerp(q.tz, 0.02 * L * Math.cos(f * 0.7), k); }
    q.k = lerp(q.k, L > 0.9 ? (T.state === 'held' ? 0.93 : 0.84) : 0.975, Math.min(1, dt * 1.2));
    if (broken) { /* they part, and are pushed off by her */ const a = Math.atan2(q.v - SHIP.v, q.u - SHIP.u), s = 0.16 * smooth(0, 3, T.t) * (T.t < 40 ? 1 : 0); q.du += Math.cos(a) * s * dt * (0.5 + q.by); q.dv += (Math.sin(a) * s + 0.1) * dt * (0.5 + q.by); if (h) { const dx = q.u + q.du - h.u, dz = q.v + q.dv - h.v, c = Math.cos(h.yaw), n = Math.sin(h.yaw), lx = dx * c - dz * n, lz = dx * n + dz * c, w = SHIP.W + q.r * 0.75; if (Math.abs(lz) < SHIP.L + 1 && Math.abs(lx) < w && h.v > SHIP.v + 0.5) { const e = (lx < 0 ? -1 : 1) * (w - Math.abs(lx)) * Math.min(1, dt * 3); q.du += c * e; q.dv += -n * e; } } }
    lay(q); moved = true;
  }
  if (moved) { laid(); stick(); }
  if (broken && fire && T.t > 2.5) burn(false);
  boat.k = Math.min(1, boat.k + (T.lines[0] === 2 || T.state !== 'held' ? dt * 0.6 : 0)); if (d < 160) ride(t);
}
mapMark('mark', 'The Frozen Cove', C.x, C.z, 'water', { side: 'w', small: true, at: 'by the frozen cove', near: 60 });
