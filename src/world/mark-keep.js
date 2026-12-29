/* global THREE */
/* The Mark, piece 5: the captains’ keep, at the head of the city's one great stair (Session 4027). What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: s 255 to 365, w -322 to -430.
   What stands here: a plinth of black stone out of the crag; the court on it, open to the water along its whole front, for the view down from the head of the stair is the reason one climbs it (`mark-top`); the great hall, end on to
   the stair (mark-keep-hall.js, whose head says what its inside must be); seven towers, one to each captain, no two alike, the tallest a light (mark-keep-towers.js); a wall with a walk on it round the other three sides; the ring of
   shields where the captains settle what they cannot agree; the river, which rises at the foot of the west tower and goes over the edge to fall beside the stair; the men's hall, a smithy, a store; and a small gate behind, with a
   stair down to the crag.
   The frame everything is written in: x to the right as one looks up at it from the water (so x = 310 - s), z out over the water (z = w + 376), y up from the court. The stair comes up at x 4, z 36 */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { KEEP as K0, CITY, YAW, on, level } from './mark-plan.js';
import { M, Pen, kitMaterial } from './mark-kit-mat.js';
import { Kit, SNOW, IRON } from './mark-kit-house.js';
import { begin } from './mark-kit.js';
import { stream, hashStr } from './ironhaven-kit-house.js';
import { fallsMaterial } from './cascade.js';
import { shelter } from './shelter.js';
import { lerp, PI, OUT, ROUND, ALL, TONE, PALE, FRAME, OAK, SEVEN, drum, basket, side } from './mark-keep-kit.js';
import { hall, buttress, HALL } from './mark-keep-hall.js';
import { tower, TOWERS } from './mark-keep-towers.js';

const F = K0.y + 0.12, X0 = -50, X1 = 50, Z0 = -44, Z1 = K0.door - K0.w, STAIR = CITY.street, SX = K0.s - STAIR, GAP = 9.25, WALL = 3.2, WALK = 5.6;
const RIV = { x: K0.s - CITY.river, half: 3.4, z0: 18.2 }, RING = { x: 38, z: 18.6, r: 6.7 }, POST = { x: -31, half: 1.5 };
/* the keep's frame, by the line and in the region's metres */
const sw = (x, z) => [K0.s - x, K0.w + z], world = (x, z) => on(...sw(x, z)), spot = (x, z, x2, z2) => { const [a, b] = world(x, z), [c, d] = world(x2, z2); return [a, b, Math.atan2(-(c - a), -(d - b))]; };

export const KEEP = {
  id: 'keep', order: 5, replaces: ['keep'],
  *build(g, zone) {
    const D = begin(g, zone, { id: 'keep' }), b = new Pen(false, 1 << 16), t = new Pen(false, 1 << 14), K = new Kit(b, t), r = stream(hashStr('mark:keep')), [hx, hz] = world(0, 0), [ax, az] = world(0, 1), h = { x: hx, z: hz, F, a: Math.atan2(ax - hx, az - hz), seed: hashStr('mark:keep') }; K.home(h);
    plinth(K, r); yield; const court = paving(K); yield; hall(K, r); yield; for (const T of TOWERS) { tower(K, T, stream(hashStr('mark:keep:' + T.id))); yield; }
    curtain(K, r); yield; const water = river(K, r); ring(K, r); postern(K, r); yield;
    /* the fires of the court: two either side of the stair's head, two by the steps of the hall */
    for (const x of [SX - 12.2, SX + 12.2]) basket(K, x, 0, 32.2, 1.25); for (const x of [H_(-7.6), H_(7.6)]) basket(K, x, 0, 24.5, 1);
    for (const [x, z, i] of [[SX - 15, 33.6, 0], [SX + 15, 33.6, 1]]) flagpole(K, x, z, i);
    /* what is lived in: houses of the city's own make */
    const put = (o, x, z) => { const [s, w] = sw(x, z); return { ...o, s, w, y: K0.y + 0.12 }; };
    D.house(put({ kind: 'hall', id: 'men', face: 'water', width: 8.6, depth: 16, front: 'gable', porch: true, crest: 0, wood: 0, smoke: true, lit: 1 }, 36.4, -6)); D.house(put({ kind: 'hall', id: 'guests', face: 'out', width: 17, depth: 9, front: 'side', wood: 1, crest: 0, smoke: true, lit: 1 }, -37.4, -8)); D.house(put({ kind: 'smithy', id: 'smithy', face: 'out', width: 10, depth: 6.6 }, -39.6, 13)); D.house(put({ kind: 'store', id: 'store', face: 'water' }, -36.5, -28));
    D.thing('logs', put({ face: 'out' }, -45.6, 3)); D.thing('logs', put({ face: 'in' }, 46.2, 7)); D.thing('fire', put({ face: 'water' }, 27, 2)); D.thing('sledge', put({ face: 'out' }, -31, 3)); D.thing('hides', put({ face: 'water' }, 38, -38.6)); D.thing('barrel', put({ face: 'in' }, 31.4, -3)); D.thing('heap', put({ face: 'water' }, 22, 24)); D.thing('heap', put({ face: 'in' }, 45.6, 12)); D.thing('heap', put({ face: 'out' }, -45.8, 22)); D.thing('bench', put({ face: 'water' }, 34, 27.4));
    /* up on to the walls, one at each side */
    for (const x of [-44, 44]) D.stair({ s: K0.s - x, w0: K0.w + WS.z0, y0: K0.y, w1: K0.w + WS.z1, y1: K0.y + WALK, half: 1.5 });
    const out = yield* D.done(), mat = kitMaterial(), add = (P, name, into = g) => { const m = new THREE.Mesh(P.geometry(), mat); m.name = 'mark:keep:' + name; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; into.add(m); return m; };
    for (const s of K.S) zone.box(...s); yield; for (const c of K.rounds) zone.circle(...c); for (const f of K.tops) zone.floor(...f); yield; add(b, 'stone'); yield; add(court, 'court').castShadow = false; g.add(water); yield;
    const near = new THREE.Group(), trim = add(t, 'trim', near), eye = new THREE.Vector3(); near.matrixAutoUpdate = false; g.add(near); near.updateMatrixWorld = () => { if (G.region !== 'mark' || !G.camera) return; trim.visible = eye.setFromMatrixPosition(G.camera.matrixWorld).distanceTo(trim.geometry.boundingSphere.center) < 190; };
    { const [x, z] = world(HALL.x, HALL.z1 + HALL.porch.out / 2); shelter({ id: 'mark:keep:porch', zone: 'mark', kind: 'wood', x, z, yaw: h.a, hx: HALL.porch.half, hz: HALL.porch.out / 2, top: F + 6.2, rise: 5.6, ridge: 'z', open: true }); }
    out.fires.push(...K.fires); out.smokes.push(...K.smokes); out.lamps.push(...K.lamps); for (const p of K.lamps) out.lit.push([p.x, p.y, p.z, 1, 0.62, 0.28, p.size ? 8 + p.size * 2.4 : 10]);
    /* where the room of the great hall begins (piece 16): one stands here, the back to its door */
    { const [x, z] = world(HALL.x, HALL.z1 + 1.6); out.door = { x, z, y: F + HALL.floor + 0.02, yaw: h.a + PI }; } return out;
  },
  views: [{ jump: 'mark-keep', name: 'The Mark: the captains’ keep' }],
  jumps(kit) {
    const get = () => { kit.glider(200); };
    return {
      'mark-keep': { name: 'The Mark: the captains’ keep', what: 'in the court of the keep at the top of the snowy city, before its great hall. Seven captains rule the Mark, and each built a tower here. The hall’s door is barred yet; stairs at both sides go up on to the walls. The leap and the glide are yours', hour: 9.8, zone: 'mark', say: 'Walk round the court, then go up on the walls.', at: spot(12.5, 31, 5, 4), y: F + 0.02, pitch: -0.3, setup: get },
      'mark-keep-night': { name: 'The Mark: the captains’ keep by night', what: 'on the great stair below the same keep after dark, with its hall lit from inside. From the court you can see the fire at the top of the tallest tower', hour: 21.6, zone: 'mark', say: 'Go up to the court.', at: spot(4, 62, 4, 0), y: K0.y - 17.2, pitch: -0.34, setup: get },
      'mark-keep-walls': { name: 'The Mark: on the walls of the keep', what: 'on the wall at the sea end of the same keep: the open sea one way, the court under you the other', hour: 15.4, zone: 'mark', say: 'Follow the wall round. Glide from anywhere.', at: spot(48.4, 14, 48.4, -30), y: F + WALK + 0.02, pitch: 0.02, setup: get },
    };
  },
};
const H_ = (d) => HALL.x + d, WS = { z0: -14, z1: -25 };

/* ---------------- what it stands on ---------------- walls that lean in as they climb out of the crag, with buttresses, ice where water came through; open where the stair comes up to the court */
function plinth(K, r) {
  const { b } = K, lo = [-36, -19, -20, -19], cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
  for (let f = 0; f < 4; f++) { const half = f & 1 ? (Z1 - Z0) / 2 : (X1 - X0) / 2, off = f & 1 ? (X1 - X0) / 2 : (Z1 - Z0) / 2, L = lo[f], lean = 0.055; side(K, cx, cz, f, off); const m = Math.round(half * 2 / 8.4), rx = (x) => (f ? 99 : Math.abs(x + cx - RIV.x)), sx = (x) => (f ? 99 : Math.abs(x + cx - SX));
    for (let i = 0; i < m; i++) { const u0 = lerp(-half, half, i / m), u1 = lerp(-half, half, (i + 1) / m), n = 3; b.ink(TONE[Math.floor(r() * 4)], M.block, 0.02); for (let k = 0; k < n; k++) { const y0 = lerp(L, -0.9, k / n), y1 = lerp(L, -0.9, (k + 1) / n); const e0 = i ? 0 : lean, e1 = i < m - 1 ? 0 : lean; /* (the two walls of a corner lean out to one edge) */ b.quad(u0 + y0 * e0, y0, -y0 * lean, u1 - y0 * e1, y0, -y0 * lean, u1 - y1 * e1, y1, -y1 * lean, u0 + y1 * e0, y1, -y1 * lean, 0.7 + k * 0.1, 0.8 + k * 0.1); }
      const back = (x) => f === 2 && Math.abs(x + POST.x + 13) < 19.5; /* (where the stair behind goes down) */ const yb = lerp(L, 0, f ? 0.6 : 0.45); if (sx(u0) > GAP + 1.6 && rx(u0) > 6.4 && i && !back(u0)) buttress(K, u0, 1.2, [[L, yb, 3.4], [yb, -4.2, 1.9]], TONE[i & 3]);
      const u = (u0 + u1) / 2; if (r() < 0.4 && !back(u) && sx(u) > GAP + 3 && rx(u) > 6) { for (let q = 0; q < 8; q++) { const X = u + lerp(-1.5, 1.5, r()), l = lerp(3, 10, r()) * (1 - Math.abs(X - u) / 2.4), R = lerp(0.12, 0.36, r()); b.ink(q & 1 ? 0xd4e6f2 : 0xa9cbe0, M.ice, 0.05); for (let v = 0; v < 5; v++) { const A = v / 5 * PI, B = (v + 1) / 5 * PI; b.tri(X + Math.cos(B) * R, -2, 0.1 + Math.sin(B) * R, X, -2 - l, 0.3 + l * lean, X + Math.cos(A) * R, -2, 0.1 + Math.sin(A) * R); } } } }
    b.ink(PALE, M.plain, 0.03); for (const [a, c] of f ? [[-half - 0.2, half + 0.2]] : [[-half - 0.2, RIV.x - 4.4 - cx], [RIV.x + 4.4 - cx, SX - GAP - cx], [SX + GAP - cx, half + 0.2]]) b.box(a, c, -0.95, -0.35, -0.3, 0.3, OUT, 0.8);
    if (f) K.hard(-half, half, L - 1, -0.4, -4, 0.2); }
  /* solid: whole under the court, but a metre lower behind the stair's head, where a wall would catch the feet; and in the river's bed lower too */
  K.at(0, 0, 0); K.hard(X0, RIV.x - 4.4, -40, -0.35, Z1 - 5, Z1 + 0.2); K.hard(RIV.x - 4.4, RIV.x + 4.4, -40, -1.1, Z1 - 5, Z1); K.hard(RIV.x + 4.4, SX - GAP, -40, -0.35, Z1 - 5, Z1 + 0.2); K.hard(SX - GAP, SX + GAP, -40, -1.4, Z1 - 5, Z1); K.hard(SX + GAP, X1, -40, -0.35, Z1 - 5, Z1 + 0.2);
  /* the corners a round tower stands on: the court's floor shows past it, with stone under its edge and snow along it */
  for (const [x0, x1, z0, z1] of [[X0, X0 + 5, Z0, -35], [X0, X0 + 5, 26.8, Z1], [X1 - 5, X1, 26.8, Z1]]) { b.ink(TONE[1], M.block, 0.02).box(x0 - 0.04, x1, -0.9, 0, z0 - 0.04, z1 + 0.04, 15, 0.85); b.ink(SNOW, M.snow, 0).box(x0 - 0.1, x1, 0, 0.14, z0 - 0.1, z1 + 0.1, 31, 0.95); }
  /* the low wall along the front, a metre high with snow on it: one sees over it */
  for (const [a, c] of [[X0 + 5, RIV.x - 4.2], [RIV.x + 4.2, SX - GAP - 0.2], [SX + GAP + 0.2, X1 - 5]]) low(K, a, c, Z1 - 0.8, Z1);
  /* and either side of the stair's head a squat pier */
  for (const s of [-1, 1]) { const x = SX + s * (GAP + 1.05); K.at(x, Z1 - 0.6, 0); b.ink(PALE, M.block, 0.03); drum(b, 4, 1.05, 0.95, -0.4, 2.0); b.ink(SNOW, M.snow, 0); drum(b, 4, 1.08, 0.2, 2.0, 2.4, 0.94, 1, true); K.hard(-1.05, 1.05, -0.5, 2.1, -1.05, 1.05); }
}
function low(K, x0, x1, z0, z1, y = 0) { const { b } = K; K.at(0, 0, 0); b.ink(0x6c7078, M.block, 0.03).box(x0, x1, y - 0.4, y + 0.98, z0, z1, ALL, 0.86); K.hard(x0, x1, y - 0.4, y + 1.08, z0, z1); K.hold(x0, x1, z0, z1, y + 1.14); b.ink(SNOW, M.snow, 0.015).box(x0 - 0.03, x1 + 0.03, y + 0.98, y + 1.14, z0 - 0.03, z1 + 0.03, 31, 0.93); }

/* the court's floor: snow, trodden to the stone where people go */
function paving(K) {
  const P = new Pen(false, 1 << 13); P.home(K.h); P.frame(0, 0, 0); P.ink(SNOW, M.trod, 0); const E = RIV.x - RIV.half, W = RIV.x + RIV.half, cut = (a, b, n, more) => { const L = [...more]; for (let i = 0; i <= n; i++) { const v = lerp(a, b, i / n); if (more.every((q) => Math.abs(q - v) > 0.9)) L.push(v); } return L.sort((p, q) => p - q); }, XS = cut(X0, X1, 40, [X0, X1, E, W]), ZS = cut(Z0, Z1, 32, [Z0, Z1, RIV.z0]);
  const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };
  const WAYS = [[SX, 37, SX, 24, 7], [SX, 30, 36, 26, 3.2], [SX, 30, -22, 29, 3], [-22, 29, -31, 12, 3], [-31, 12, -29.4, 0, 2.6], [-29.4, 0, -29.4, -40, 2.4], [32, 26, 31.4, 5, 2.6], [31.4, 5, 26.5, 1, 2.6], [26.5, 1, 24, -20, 2.4], [26, 6, 44, 5, 3], [44, 5, 44, -14, 2], [-44, 2, -44, -14, 2], [-30, -40, 22, -40, 2.4], [22, -40, 22, -20, 2]];
  const tread = (x, z) => { let v = 0; for (const [a, b, c, d, w] of WAYS) v = Math.max(v, 1 - Math.max(0, seg(x, z, a, b, c, d) - w * 0.4) / w); const q = Math.hypot(x - RING.x, z - RING.z); v = Math.max(v, 1.15 - Math.max(0, q - RING.r) / 1.5); return Math.round(250 * Math.min(1, Math.max(0, v))) || 1; };
  for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < ZS.length - 1; j++) { const x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1]; if (x0 >= E - 0.01 && x1 <= W + 0.01 && z0 >= RIV.z0 - 0.01) continue; const f = [tread(x0, z1), tread(x1, z1), tread(x1, z0), tread(x0, z0)], e = P.n; P.T(x0, x1, z0, z1, 0); for (let q = 0; q < 4; q++) P.e[(e + q) * 2 + 1] = f[q]; }
  K.at(0, 0, 0); K.hold(X0, E, Z0, Z1, 0); K.hold(W, X1, Z0, Z1, 0); K.hold(E, W, Z0, RIV.z0, 0); return P;
}

/* ---------------- the wall ---------------- round three sides, a walk on it 5.6 m up, its teeth outward */
function curtain(K, r) {
  const { b } = K, y = WALK, runs = [[1, 50, -4, Z1 - (Z1 - 27) , 0]], S = [[1, X1, Z0, 27], [3, X0, -35.2, 27], [2, Z0, X0 + 4.6, X1]];
  for (const [f, o, a, c] of S) { const mid = (a + c) / 2, half = (c - a) / 2; if (f === 2) side(K, mid, 0, 2, -o); else side(K, 0, mid, f, Math.abs(o)); const gate = f === 2 ? POST.x - mid : 1e9 /* (a face that looks north has its x turned about) */, gx = f === 2 ? -gate : 1e9, spans = f === 2 ? [[-half, gx - POST.half], [gx + POST.half, half]] : [[-half, half]];
    for (const [p, q] of spans) { const m = Math.max(1, Math.round((q - p) / 9)); for (let i = 0; i < m; i++) { const u0 = lerp(p, q, i / m), u1 = lerp(p, q, (i + 1) / m); b.ink(TONE[Math.floor(r() * 4)], M.block, 0.02).F(u0, u1, -0.6, y - 0.3, 0, 0.85, 1).K(u0, u1, -0.3, y - 0.3, -WALL, 0.75, 0.95); } K.hard(p, q, -1, y - 0.1, -WALL, 0); }
    if (f === 2) { const w = POST.half, H = 3.4; b.ink(TONE[1], M.block, 0.03).box(gx - w, gx + w, H, y - 0.3, -WALL, 0, 1 | 2 | 32, 0.8).R(-WALL, 0, -0.3, H, gx - w, 0.6, 0.7).L(-WALL, 0, -0.3, H, gx + w, 0.6, 0.7); K.hard(gx - w, gx + w, H, y - 0.1, -WALL, 0); for (const z of [0, -WALL]) { const q = z ? -1 : 1; b.ink(PALE, M.plain, 0.03).box(gx - w - 0.4, gx - w, -0.3, H + 0.1, Math.min(z, z + q * 0.2), Math.max(z, z + q * 0.2), 15).box(gx + w, gx + w + 0.4, -0.3, H + 0.1, Math.min(z, z + q * 0.2), Math.max(z, z + q * 0.2), 15).box(gx - w - 0.5, gx + w + 0.5, H, H + 0.5, Math.min(z, z + q * 0.28), Math.max(z, z + q * 0.28), ALL); } K.hold(gx - w, gx + w, -WALL, 0.2, 0); }
    /* the walk, swept down its middle; the teeth, each with its cap of snow; a course under them */
    const e = b.n; b.ink(SNOW, M.trod, 0); { const m = Math.round(half * 2 / 4); for (let i = 0; i < m; i++) for (const [z0, z1, f0, f1] of [[-WALL, -1.7, 40, 230], [-1.7, -0.6, 230, 30]]) { const n = b.n; b.T(lerp(-half, half, i / m), lerp(-half, half, (i + 1) / m), z0, z1, y); b.e[n * 2 + 1] = b.e[n * 2 + 3] = f1; b.e[n * 2 + 5] = b.e[n * 2 + 7] = f0; } } K.hold(-half, half, -WALL, 0, y);
    b.ink(PALE, M.plain, 0.03).box(-half, half, y - 0.3, y + 0.02, -WALL - 0.12, -WALL + 0.1, ALL).box(-half, half, y - 0.4, y - 0.1, 0, 0.35, OUT); b.ink(TONE[1], M.block, 0.03).box(-half, half, y - 0.1, y + 0.95, -0.6, 0.35, OUT | 2, 0.85); K.hard(-half, half, y - 0.4, y + 1.0, -0.6, 0.35);
    const n = Math.round(half * 2 / 2.6); for (let i = 0; i < n; i++) { const u = lerp(-half, half, (i + 0.5) / n), w = 0.72; b.ink(TONE[(i * 5) & 3], M.block, 0.04).box(u - w, u + w, y + 0.95, y + 2.05, -0.6, 0.35, 63, 0.92); b.ink(SNOW, M.snow, 0).box(u - w - 0.04, u + w + 0.04, y + 2.05, y + 2.25, -0.64, 0.39, 31, 0.94).box(u + w, u + half * 2 / n - w, y + 0.95, y + 1.05, -0.58, 0.33, 29, 0.95); K.hard(u - w, u + w, y + 0.9, y + 2.2, -0.6, 0.35); } K.hold(-half, half, -0.6, 0.35, y + 1.05); }
  /* the landings the two stairs come up to, out from the wall */
  for (const s of [-1, 1]) { K.at(0, 0, 0); const x0 = s < 0 ? -46.8 : 41.6, x1 = s < 0 ? -41.6 : 46.8; b.ink(TONE[1], M.block, 0.03).box(x0, x1, -0.3, y - 0.02, WS.z1 - 3.4, WS.z1, 15, 0.8); b.ink(SNOW, M.trod, 0); b.flag = 190; b.T(x0, x1, WS.z1 - 3.4, WS.z1, y); b.flag = 0; K.hard(x0, x1, -0.5, y - 1.2, WS.z1 - 3.4, WS.z1); K.hard(x0, x1, y - 1.3, y - 0.1, WS.z1 - 3.4, WS.z1 - 0.5); K.hold(x0, x1, WS.z1 - 3.4, WS.z1 + 0.02, y); low(K, x0, x1, WS.z1 - 3.9, WS.z1 - 3.4, y); const e = s < 0 ? x1 : x0; low(K, Math.min(e, e - s * 0.5), Math.max(e, e - s * 0.5), WS.z1 - 3.9, WS.z1 + 0.0, y); }
}

/* ---------------- the river ---------------- it comes up out of the rock, in at the foot of the west tower by the mouth of a stone beast, crosses the court in a channel and goes over the edge */
function river(K, r) {
  const { b, t } = K, { x, half: w, z0 } = RIV, z1 = Z1 + 0.4, y = -0.5; K.at(x, 0, 0);
  for (const s of [-1, 1]) { const a = s < 0 ? -w - 0.5 : w - 0.1, c = s < 0 ? -w + 0.1 : w + 0.5; b.ink(PALE, M.block, 0.04).box(a, c, -1.3, 0.28, z0, Z1, 63, 0.7); b.ink(SNOW, M.snow, 0).box(a - 0.02, c + 0.02, 0.28, 0.4, z0, Z1 + 0.02, 31, 0.94); K.hard(a, c, -1.3, 0.3, z0, Z1); K.hold(a, c, z0, Z1, 0.36); }
  b.ink(0x2c3238, M.rubble, 0.05).T(-w, w, z0 - 0.4, Z1, -1.0); K.hold(-w, w, z0 - 0.4, Z1 + 0.1, -0.85); b.ink(0x4a5158, M.block).F(-w - 0.5, w + 0.5, -3, -1.0, Z1 + 0.05, 0.7, 0.8);
  /* the arch it comes out of, and the beast over it */
  b.ink(PALE, M.block, 0.04).box(-w - 0.6, -w + 0.3, -1.2, 3.0, z0 - 0.4, z0 + 0.9, 63).box(w - 0.3, w + 0.6, -1.2, 3.0, z0 - 0.4, z0 + 0.9, 63).box(-w - 0.8, w + 0.8, 2.6, 3.6, z0 - 0.4, z0 + 1.1, 63); K.hard(-w - 0.6, w + 0.6, -1.2, 3.6, z0 - 0.4, z0 + 0.5); b.ink(SNOW, M.snow, 0).box(-w - 0.84, w + 0.84, 3.6, 3.85, z0 - 0.4, z0 + 1.14, 29, 0.95); b.ink(0x07090b, M.plain, 0).F(-w + 0.3, w - 0.3, -1, 2.6, z0 + 0.12);
  for (let i = 0; i < 9; i++) { const X = lerp(-w + 0.5, w - 0.5, (i + r()) / 9), l = lerp(0.5, 1.7, r()); b.ink(i & 1 ? 0xd4e6f2 : 0xa9cbe0, M.ice, 0.05).tri(X - 0.13, 2.62, z0 + 0.95, X, 2.6 - l, z0 + 0.95, X + 0.13, 2.62, z0 + 0.95).tri(X + 0.13, 2.62, z0 + 0.9, X, 2.6 - l, z0 + 0.9, X - 0.13, 2.62, z0 + 0.9); }
  /* two slabs laid over it */
  for (const z of [29]) { b.ink(TONE[1], M.block, 0.04).box(-w - 1.3, w + 1.3, 0.02, 0.33, z - 1.9, z + 1.9, 63, 0.85); b.ink(SNOW, M.trod, 0); b.flag = 200; b.T(-w - 1.3, w + 1.3, z - 1.9, z + 1.9, 0.335); b.flag = 0; K.hold(-w - 1.3, w + 1.3, z - 1.9, z + 1.9, 0.33); }
  /* ice along its edges */
  for (let i = 0; i < 16; i++) { const z = lerp(z0 + 1, Z1 - 0.6, i / 16), s = i & 1 ? 1 : -1, d = lerp(0.4, 1.2, r()), l = lerp(0.9, 2, r()); b.ink(0xcfe3ef, M.ice, 0.05).tri(s * w, y + 0.06, z - s * l, s * (w - d), y + 0.06, z, s * w, y + 0.06, z + s * l); }
  /* the water */
  const V = [], N = [], T = [], Q = [], J = [], I = [], n = 14, m = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const z = lerp(z0 - 0.2, z1, i / n), u = j / m, p = K.world(lerp(-w, w, u), y - (i === n ? 0.12 : 0) + 0.03 * Math.sin(i * 1.7 + j), z); V.push(p.x, p.y, p.z); N.push(0, 1, 0); T.push(lerp(0.12, 0.88, u), i / n * 18); Q.push(0.25); J.push(i < 2 ? 0.7 : 0.12); if (i < n && j < m) { const a = i * (m + 1) + j, c = a + m + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } }
  const g = new THREE.BufferGeometry(); for (const [k, A, s] of [['position', V, 3], ['normal', N, 3], ['uv', T, 2], ['aSteep', Q, 1], ['aKick', J, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(A, s)); g.setIndex(I); const q = new THREE.Mesh(g, fallsMaterial()); q.name = 'mark:keep:water'; q.renderOrder = 2; q.matrixAutoUpdate = false; return q;
}

/* ---------------- the ring ---------------- seven stones round a floor swept bare, a captain's shield on each. What the League cannot settle in the hall is settled here */
function ring(K, r) {
  const { b, t } = K, { x, z, r: R } = RING; K.at(x, z, 0); b.ink(PALE, M.plain, 0.05); const n = 28; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = (i + 1) / n * PI * 2 - 0.02, p = (q, d) => [Math.sin(q) * d, 0.035, Math.cos(q) * d]; b.quad(...p(a, R), ...p(c, R), ...p(c, R - 0.55), ...p(a, R - 0.55)); }
  for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI * 2 + 0.2, X = Math.sin(a) * (R + 0.7), Z = Math.cos(a) * (R + 0.7), { c, q } = SEVEN[i], N = [-Math.sin(a), -Math.cos(a)], U = [Math.cos(a), -Math.sin(a)], P = (u, y, d) => [X + U[0] * u + N[0] * d, y, Z + U[1] * u + N[1] * d];
    b.ink(TONE[i & 3], M.rubble, 0.04).beam(X, -0.3, Z, X - N[0] * 0.12, 2.15 + (i % 3) * 0.2, Z - N[1] * 0.12, 0.42, 0.26); b.ink(SNOW, M.snow, 0).box(X - N[0] * 0.12 - 0.36, X - N[0] * 0.12 + 0.36, 2.14 + (i % 3) * 0.2, 2.28 + (i % 3) * 0.2, Z - N[1] * 0.12 - 0.32, Z - N[1] * 0.12 + 0.32, 31, 0.95); K.round(X, Z, 0.45, -0.3, 2.3);
    const m = 16, rr = 0.62, y = 1.35, f = (k, d, e) => { const p = k / m * PI * 2; return P(Math.cos(p) * d, y + Math.sin(p) * d, e); }; for (let k = 0; k < m; k++) { b.ink((i & 1 ? k >> 2 : k >> 1) & 1 ? c : q, M.grain, 0.03).tri(...f(k, rr, 0.36), ...f(k + 1, rr, 0.36), ...P(0, y, 0.44)).tri(...f(k + 1, rr, 0.36), ...f(k, rr, 0.36), ...P(0, y, 0.44)); b.ink(IRON, M.iron).beam(...f(k, rr, 0.36), ...f(k + 1, rr, 0.36), 0.045); } b.ink(0x8a8d92, M.iron).beam(...P(0, y, 0.4), ...P(0, y, 0.52), 0.13); }
}
/* a tall pole at the stair's head with a long pennon on it */
function flagpole(K, x, z, i) { const { b } = K, { c, q } = SEVEN[i]; K.at(x, z, 0); b.ink(PALE, M.block).box(-0.6, 0.6, -0.1, 0.7, -0.6, 0.6, OUT | 2); b.ink(OAK, M.carved, 0.03).beam(0, 0.6, 0, 0, 12.5, 0, 0.15); b.ink(IRON, M.iron).beam(0, 12.4, 0, 0, 13.3, 0, 0.06); K.hard(-0.6, 0.6, -0.2, 0.7, -0.6, 0.6); K.round(0, 0, 0.22, 0.6, 12); b.flag = 1; const n = 7; for (let k = 0; k < n; k++) { const a = k / n, e = (k + 1) / n, h = (v) => 0.95 * (1 - v * 0.8); for (const [z0, col, j] of [[0, c, 1], [0.03, q, 0.28]]) { const A = [0.16 + a * 5.2, 11.3 - a * 0.5], B = [0.16 + e * 5.2, 11.3 - e * 0.5]; b.ink(col, M.cloth, 0.03).two(A[0], A[1] - h(a) * j, z0, B[0], B[1] - h(e) * j, z0, B[0], B[1] + h(e) * j, z0, A[0], A[1] + h(a) * j, z0); } } b.flag = 0; }

/* ---------------- the gate behind ---------------- a landing outside it, and a stair along the foot of the wall down to the crag */
function postern(K, r) {
  const { b } = K, x = POST.x, w = POST.half, z1 = Z0, z0 = Z0 - 3; K.at(0, 0, 0); b.ink(PALE, M.block, 0.03).box(x - w - 0.6, x + w + 0.6, -12, 0, z0, z1, 63, 0.7); K.hard(x - w - 0.6, x + w + 0.6, -12, -0.35, z0, z1); K.hold(x - w - 0.6, x + w + 0.6, z0, z1 + 0.1, 0.0); b.ink(SNOW, M.trod, 0); b.flag = 200; b.T(x - w - 0.6, x + w + 0.6, z0, z1, 0.01); b.flag = 0; low(K, x - w - 0.6, x + w + 0.6, z0, z0 + 0.5); low(K, x - w - 0.6, x - w - 0.1, z0, z1);
  /* down to wherever the ground is */
  const X = x + w + 0.6, go = 0.36, up = 0.21; for (let i = 0; i < 90; i++) { const y = -up * (i + 1), a = X + go * i, p = world(a + go / 2, (z0 + z1) / 2), l = Land.heightAt(p[0], p[1]) - F; if (y < l - 0.02) break; b.ink(TONE[1], M.block, 0).box(a, a + go, Math.min(l - 1, y - 0.6), y - 0.03, z0, z1, 2 | 4 | 8, 0.8); b.ink(i & 1 ? 0x767a81 : 0x6c7077, M.plain, 0.05).R(z0, z1, y - up - 0.05, y, a + go, 0.6, 0.8).T(a, a + go, z0, z1, y); K.hold(a, a + go, z0, z1, y); K.hard(a, a + go, l - 1, y - 0.3, z0, z1); b.ink(SNOW, M.snow, 0).box(a, a + go, y, y + 0.05, z1 - 0.7, z1, 17); if (i % 4 === 0) { low(K, a, a + go * 4, z0, z0 + 0.5, y - up * 1.5); } }
}
