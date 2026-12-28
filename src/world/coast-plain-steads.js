/* global THREE */
/* The Gilded Coast, piece 12, the plain: its five hamlets and what stands in the fields (Session 3724). The houses are the
   kit's. Each hamlet has one thing the others have not: a threshing floor, a duck pond, a well on its green, a press house
   among the vines, a dovecote. And four things to find: what is in the well's bucket, a rick that is hollow, a scarecrow
   with its satchel, a ruined chapel standing in the wheat. Places are drafts, and every size a first guess */
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { G } from '../game/ctx.js';
import { rng, smooth } from '../core/util.js';
import { flag, setFlag } from '../game/state.js';
import { fillChest } from '../game/loot.js';
import { Drops } from '../game/drops.js';
import { laySteps } from './coast-kit.js';
import { shelter } from './shelter.js';
import { cone } from './coast-plain-mills.js';
import { AT, STRIPS, CROP, kept, roadD } from './coast-plain-plan.js';

const STONE = [0xbfb296, 0xaea286, 0xc9bda3, 0xb5a98c], OAK = 0x6b4e33, OLD = 0x54402c, STRAW = 0xccb070, STRAW2 = 0xb79a58, HAY = 0xb2a56c, TILE = [0xb4502f, 0xa8462a, 0xc0603a], WHITE = 0xe9e0cc, H = (x, z) => Land.heightAt(x, z);

/* ---------------- the houses: each hamlet laid its own way ---------------- */
const STREETS = [
  { pts: [[-228, -513], [-196, -506], [-160, -500]], wide: 11, storeys: [1, 2], width: [9, 13], depth: [7, 9], gap: 0.9, set: [0, 0.4] }, { pts: [[-205, -521], [-211, -541]], wide: 8, storeys: [1, 1], width: [8, 11], depth: [7, 8], gap: 0.6 },
  { pts: [[-32, -590], [-6, -581], [20, -566]], wide: 12, storeys: [1, 2], width: [9, 12], depth: [7, 9], gap: 0.9, set: [0, 0.45] }, 
  { pts: [[76, 416], [104, 420], [150, 429]], wide: 9, sides: 'left', storeys: [1, 2], width: [9, 12], depth: [7, 9], gap: 0.8 }, { pts: [[104, 449], [152, 467]], wide: 4, sides: 'right', storeys: [1, 2], width: [9, 13], depth: [6.5, 7.6], gap: 0.8 },
  { pts: [[-210, 291], [-172, 298], [-140, 298]], wide: 9, storeys: [1, 2], width: [9, 13], depth: [7, 9], gap: 0.9, set: [0, 0.4] },
  { pts: [[154, 726], [180, 733], [206, 740]], wide: 12, storeys: [1, 2], width: [8, 12], depth: [7, 9], gap: 1, set: [0, 0.45] },
];
const KEEP = [{ x: AT.thresh.x, z: AT.thresh.z, r: 10 }, { x: AT.pond.x, z: AT.pond.z, r: 13 }, { x: AT.press.x, z: AT.press.z, r: 11 }, { x: AT.dove.x, z: AT.dove.z, r: 6 }, { x: AT.well.x, z: AT.well.z, r: 9 }];
export const houses = (g, zone) => laySteps(g, zone, { id: 'plain', look: 'farm', keep: KEEP, streets: STREETS, ok: (x, z) => roadD(x, z) > 0.9 });
/* the pond's hollow */
export const HOLLOW = { box: [AT.pond.x - 13, AT.pond.x + 13, AT.pond.z - 13, AT.pond.z + 13], y: (x, z, h) => h - 1.05 * smooth(AT.pond.r + 1.6, AT.pond.r - 4.5, Math.hypot(x - AT.pond.x, z - AT.pond.z)) };
export const POND_Y = -0.42;

/* ---------------- small things of a farm, each at a place, turned ----------------
   (M, zone, x, z, yaw): drawn standing on the land and solid as drawn */
const box = (zone, x, z, yaw, u, w, hx, hz, lo, hi) => { const c = Math.cos(yaw), s = Math.sin(yaw), y = H(x, z); zone.box(x + u * c + w * s, z - u * s + w * c, hx, hz, yaw, y + lo, y + hi); };
export const THINGS = {
  hay(M, zone, x, z, yaw, k = 1) { const y = H(x, z); M.at(x, y - 0.1, z, yaw).ink(k === 2 ? STRAW : HAY, SURF.thatch, 0.1); M.drum(0, 0, 0, 1.15, 1.35, 0.7, 9, false, 0.7).drum(0, 0.7, 0, 1.35, 0.95, 0.75, 9, false, 0.95).drum(0, 1.45, 0, 0.95, 0.12, 0.6, 9, true, 1).ink(OAK, SURF.wood, 0.1).box(0, 2.1, 0, 0.035, 0.35, 0.035); zone.circle(x, z, 1.15, y - 1, y + 1.55); },
  stook(M, zone, x, z, yaw) { const y = H(x, z); M.at(x, y - 0.05, z, yaw).ink(STRAW, SURF.thatch, 0.14); M.drum(0, 0, 0, 0.62, 0.2, 0.75, 7, false, 0.6).ink(STRAW2, SURF.thatch, 0.1).drum(0, 0.72, 0, 0.2, 0.24, 0.1, 7, false).ink(STRAW, SURF.thatch, 0.14).drum(0, 0.8, 0, 0.2, 0.46, 0.32, 7, true, 1); zone.circle(x, z, 0.4, y - 1, y + 1); },
  cart(M, zone, x, z, yaw, load) { const y = H(x, z); M.at(x, y, z, yaw).ink(OAK, SURF.wood, 0.12).box(0, 0.86, 0, 0.72, 0.05, 1.35).box(-0.72, 1.12, 0, 0.04, 0.24, 1.35).box(0.72, 1.12, 0, 0.04, 0.24, 1.35).box(0, 1.12, -1.35, 0.72, 0.24, 0.04).box(-0.45, 0.8, 2.1, 0.045, 0.045, 1.0).box(0.45, 0.8, 2.1, 0.045, 0.045, 1.0).ink(OLD, SURF.wood, 0.1).box(0, 0.62, -0.1, 0.92, 0.06, 0.06);
    for (const s of [-1, 1]) { M.ink(OLD, SURF.wood, 0.1).log(s * 0.9, 0.62, -0.1, 0.62, 0.045, 12); M.ink(0x7a5c3c, SURF.wood, 0.1).log(s * 0.9, 0.62, -0.1, 0.12, 0.09, 8); } M.ink(OLD, SURF.wood).box(0.3, 0.4, 2.95, 0.04, 0.42, 0.04);
    if (load === 'hay') M.ink(HAY, SURF.thatch, 0.12).drum(0, 0.95, 0, 0.75, 1.1, 0.55, 8, false).drum(0, 1.5, 0, 1.1, 0.4, 0.65, 8, true); else if (load === 'casks') for (const w of [-0.8, 0, 0.8]) M.ink(OAK, SURF.wood, 0.1).log(0, 1.24, w, 0.34, 0.5, 10); else if (load === 'sacks') for (const [u, w] of [[-0.3, -0.8], [0.32, -0.5], [-0.25, 0.2], [0.3, 0.6]]) M.ink(0xcdbf9d, SURF.cloth, 0.1).box(u, 1.08, w, 0.28, 0.18, 0.38, u);
    box(zone, x, z, yaw, 0, 0, 0.95, 1.4, -0.3, load === 'hay' ? 2 : 1.35); },
  trough(M, zone, x, z, yaw) { M.at(x, H(x, z), z, yaw).ink(STONE[0], SURF.stone, 0.08).box(0, 0.22, 0, 0.95, 0.32, 0.36).ink(0x2f4a46, SURF.plain, 0).box(0, 0.5, 0, 0.8, 0.05, 0.22); box(zone, x, z, yaw, 0, 0, 0.95, 0.36, -0.4, 0.56); },
  casks(M, zone, x, z, yaw) { M.at(x, H(x, z), z, yaw).ink(OAK, SURF.wood, 0.12); for (const [u, w, r] of [[-0.45, 0, 0.36], [0.4, 0.1, 0.34], [0, 0.72, 0.3]]) { M.drum(u, -0.05, w, r * 0.85, r, 0.48, 10, false, 0.7).drum(u, 0.43, w, r, r * 0.85, 0.42, 10, true, 1); M.ink(0x3a3834, SURF.plain, 0).drum(u, 0.2, w, r + 0.01, r + 0.015, 0.06, 10, false).drum(u, 0.62, w, r + 0.012, r, 0.06, 10, false).ink(OAK, SURF.wood, 0.12); } box(zone, x, z, yaw, 0, 0.3, 0.8, 0.72, -0.4, 0.85); },
  bench(M, zone, x, z, yaw) { M.at(x, H(x, z), z, yaw).ink(STONE[2], SURF.block, 0.08).box(0, 0.4, 0, 0.95, 0.07, 0.24).box(-0.65, 0.14, 0, 0.12, 0.24, 0.2).box(0.65, 0.14, 0, 0.12, 0.24, 0.2); box(zone, x, z, yaw, 0, 0, 0.95, 0.24, -0.3, 0.47); },
  oven(M, zone, x, z, yaw) { M.at(x, H(x, z) - 0.2, z, yaw).ink(STONE[1], SURF.stone, 0.08).box(0, 0.5, 0, 1.25, 0.55, 1.15).ink(WHITE, SURF.plaster, 0.05).drum(0, 1.05, -0.1, 1.05, 0.9, 0.5, 12, false).drum(0, 1.55, -0.1, 0.9, 0.3, 0.45, 12, true).ink(0x181412, SURF.plain, 0).box(0, 1.3, 0.92, 0.34, 0.25, 0.05).ink(STONE[2], SURF.block, 0.06).box(0, 1.03, 1.1, 0.6, 0.05, 0.25).ink(TILE[0], SURF.plain, 0.06).drum(0, 1.95, -0.6, 0.2, 0.16, 0.5, 8); box(zone, x, z, yaw, 0, 0, 1.25, 1.15, -0.5, 1.75); },
};
const put = (M, zone, list) => { for (const [k, x, z, yaw = 0, more] of list) THINGS[k](M, zone, x, z, yaw, more); };

/* ---------------- each hamlet's own thing ---------------- */
/* the round of beaten earth and flags where corn is trodden out, a stone roller on it and sheaves about its edge */
function threshing(M, P, zone) {
  const { x, z, r } = AT.thresh, y = H(x, z); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, p = (q, w) => { const X = x + Math.cos(q) * w, Z = z + Math.sin(q) * w; return [X, H(X, Z) + 0.045, Z]; }; for (let k = 0; k < 3; k++) { P.at(0, 0, 0).ink([0xc2b28c, 0xb7a67e, 0xcab98f][(i + k) % 3], SURF.block, 0.08); P.quad(p(b, k * r / 3 + 0.001), p(b, (k + 1) * r / 3), p(a, (k + 1) * r / 3), p(a, k * r / 3 + 0.001)); } }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832; if (Math.abs(Math.sin(a / 2 - 1.2)) < 0.2) continue; const X = x + Math.cos(a) * (r + 0.2), Z = z + Math.sin(a) * (r + 0.2); M.at(X, H(X, Z), Z, -a).ink(STONE[i % 4], SURF.block, 0.1).box(0, 0.08, 0, 0.16, 0.2, r * 0.135); zone.box(X, Z, 0.16, r * 0.135, -a, y - 1, H(X, Z) + 0.28); }
  M.at(x - 2.2, y + 0.05, z + 1.2, 0.7).ink(STONE[1], SURF.stone, 0.06).log(0, 0.42, 0, 0.42, 0.8, 12).ink(OAK, SURF.wood).box(-0.92, 0.42, 0.7, 0.05, 0.05, 0.85).box(0.92, 0.42, 0.7, 0.05, 0.05, 0.85).box(0, 0.42, 1.5, 0.95, 0.05, 0.05); box(zone, x - 2.2, z + 1.2, 0.7, 0, 0.3, 0.95, 0.7, -0.4, 0.86);
  M.at(x, y, z).ink(STRAW, SURF.thatch, 0.12).drum(2, 0, -1.4, 1.5, 0.7, 0.4, 9, true, 0.8).drum(2.6, 0.02, -0.2, 1.1, 0.5, 0.25, 8, true, 0.8);
  for (let i = 0; i < 7; i++) { const a = 2.6 + i * 0.24; THINGS.stook(M, zone, x + Math.cos(a) * (r - 1.1), z + Math.sin(a) * (r - 1.1), i); }
  for (const s of [-1, 1]) M.at(x + 3.6 + s * 0.3, y, z + 2.6, 0.4 + s).ink(OAK, SURF.wood).box(0, 0.09, 0, 0.03, 0.03, 0.95).box(0.16, 0.09, -0.9, 0.2, 0.025, 0.025);
}
/* the pond: a round of still water, a plank out over it, reeds; its ducks are in `ducks` */
function pond(M, zone, g) {
  const { x, z, r } = AT.pond, y = H(x, z) + 1.05 + POND_Y, n = 28, pos = [0, 0, 0], idx = [], nor = [0, 1, 0]; for (let i = 0; i < n; i++) { const a = i / n * 6.2832; pos.push(Math.cos(a) * (r + 1), 0, Math.sin(a) * (r + 1)); nor.push(0, 1, 0); idx.push(0, (i + 1) % n + 1, i + 1); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setIndex(idx); const w = new THREE.Mesh(q, wet()); w.name = 'coast:plain:pond'; w.position.set(x, y, z); w.updateMatrix(); w.matrixAutoUpdate = false; w.receiveShadow = true; g.add(w);
  const a0 = -0.9, px = x + Math.cos(a0) * (r - 1.2), pz = z + Math.sin(a0) * (r - 1.2), yaw = Math.PI / 2 - a0, py = y + 0.32; M.at(px, py, pz, yaw).ink(OAK, SURF.wood, 0.12); for (let i = 0; i < 9; i++) M.box(0, 0, -2 + i * 0.5, 0.62, 0.045, 0.235); M.ink(OLD, SURF.wood); for (const [u, v] of [[-0.5, -1.8], [0.5, -1.8], [-0.5, 0.2], [0.5, 0.2]]) M.box(u, -0.5, v, 0.06, 0.7, 0.06); zone.floor(px, pz, 0.62, 2.25, yaw, py + 0.045);
  const R = rng('coast:plain:reeds'); for (let i = 0; i < 46; i++) { const a = 0.6 + R() * 3.1, d = r + R.range(-1.3, 0.7), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; M.at(X, H(X, Z) - 0.1, Z, R() * 6).ink(R() < 0.3 ? 0x8a8a44 : 0x5f7a38, SURF.plain, 0.2).drum(0, 0, 0, 0.05, 0, R.range(0.8, 1.5), 3, false, 0.6).drum(0.09, 0, 0.06, 0.05, 0, R.range(0.6, 1.2), 3, false, 0.6); }
}
let WET = null; const wet = () => WET || (WET = new THREE.MeshLambertMaterial({ color: 0x35594f, emissive: 0x0a1416, transparent: true, opacity: 0.86, side: THREE.DoubleSide, forceSinglePass: true }));
/* the press house: an open-sided barn with the great screw press in it, vats and casks */
function press(M, zone) {
  const { x, z, yaw } = AT.press, y = Math.max(...[[-5, -3.4], [5, -3.4], [5, 3.4], [-5, 3.4]].map(([a, b]) => H(x + a, z + b))), S = (u, w, hx, hz, lo, hi) => { const c = Math.cos(yaw), s = Math.sin(yaw); zone.box(x + u * c + w * s, z - u * s + w * c, hx, hz, yaw, y + lo, y + hi); };
  M.at(x, y, z, yaw).ink(STONE[1], SURF.stone, 0.06).box(0, -0.6, 0, 5.6, 0.68, 3.9, 0, 0.7); zone.floor(x, z, 5.6, 3.9, yaw, y + 0.08); S(0, 0, 5.6, 3.9, -2, 0.04);
  for (const u of [-5.2, 0, 5.2]) for (const w of [-3.5, 3.5]) { if (w < 0 || u) { M.ink(STONE[0], SURF.stone, 0.08).box(u, 1.6, w, 0.36, 1.55, 0.36); S(u, w, 0.36, 0.36, 0, 3.15); } }
  M.ink(WHITE, SURF.plaster, 0.05).box(0, 1.6, -3.5, 5, 1.55, 0.2); S(0, -3.5, 5, 0.2, 0, 3.15); M.ink(OAK, SURF.wood, 0.1); for (const w of [-3.5, 3.5]) M.box(0, 3.25, w, 5.7, 0.14, 0.18); for (const u of [-5.2, -1.8, 1.8, 5.2]) M.box(u, 3.25, 0, 0.14, 0.14, 3.6);
  M.ink(TILE[0], SURF.plain, 0.1).roof(0, 3.4, 0, 6.1, 4.4, 2.2, 0, WHITE, 0.16); { const c = Math.cos(yaw), s = Math.sin(yaw); for (const f of [-1, 1]) zone.floor(x + f * 2.2 * s, z + f * 2.2 * c, 6.1, 2.2, yaw, (u, w) => y + 5.6 - 2.2 * Math.min(1, Math.abs(w + f * 2.2) / 4.4)); }
  /* the press: two uprights, a beam, the screw, the stone bed and its spout, the bar */
  M.ink(STONE[2], SURF.block, 0.05).box(-1.2, 0.4, -0.9, 1.35, 0.32, 1.2).ink(0x4a1a2a, SURF.plain, 0).box(-1.2, 0.73, -0.9, 1.15, 0.01, 1.0).ink(OAK, SURF.wood, 0.08).drum(-1.2, 0.72, -0.9, 0.85, 0.85, 0.75, 14, true).box(-2.7, 1.5, -0.9, 0.2, 1.45, 0.24).box(0.3, 1.5, -0.9, 0.2, 1.45, 0.24).box(-1.2, 2.6, -0.9, 1.75, 0.24, 0.28).box(-1.2, 1.62, -0.9, 0.7, 0.12, 0.7).ink(OLD, SURF.wood, 0.06).drum(-1.2, 1.7, -0.9, 0.15, 0.15, 1.2, 8).box(-1.2, 1.95, -0.2, 0.05, 0.05, 1.15); S(-1.2, -0.9, 1.75, 1.2, 0, 2.8);
  for (const u of [2.6, 4.1]) { M.ink(OAK, SURF.wood, 0.1).drum(u, 0.05, -2.3, 0.72, 0.62, 1.35, 12, false).ink(0x3a1424, SURF.plain, 0).drum(u, 1.2, -2.3, 0.6, 0.6, 0.02, 12, true); S(u, -2.3, 0.62, 0.62, 0, 1.4); }
  shelter({ id: 'coast:plain:press', zone: 'coast', kind: 'slate', x, z, yaw, hx: 6, hz: 4.3, top: y + 3.3, rise: 2.2, open: true });
}
/* the dovecote: a round white tower, its holes in rows, a lantern on its tiles */
function dovecote(M, zone) {
  const { x, z } = AT.dove, y = H(x, z); M.at(x, y, z).ink(STONE[0], SURF.stone, 0.06).drum(0, -1, 0, 2.7, 2.65, 1.7, 14, true, 0.7).ink(WHITE, SURF.plaster, 0.05).drum(0, 0.7, 0, 2.5, 2.4, 5.3, 14, false).ink(STONE[2], SURF.block, 0.05).drum(0, 3.6, 0, 2.6, 2.62, 0.16, 14, true).drum(0, 5.9, 0, 2.55, 2.65, 0.18, 14, true);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 14; i++) { const a = (i + (j % 2) * 0.5) / 14 * 6.2832, r = 2.36, u = Math.cos(a) * r, w = Math.sin(a) * r; M.ink(0x241e18, SURF.plain, 0).box(u, 4.05 + j * 0.44, w, 0.12, 0.13, 0.1, Math.PI / 2 - a).ink(STONE[1], SURF.block, 0.05).box(u * 1.06, 3.9 + j * 0.44, w * 1.06, 0.2, 0.025, 0.14, Math.PI / 2 - a); }
  M.ink(TILE[1], SURF.plain, 0.08).drum(0, 6.05, 0, 3.0, 0.75, 1.7, 14, true, 0.85).ink(WHITE, SURF.plaster, 0.04).drum(0, 7.7, 0, 0.6, 0.6, 0.7, 8, false).ink(TILE[0], SURF.plain, 0.08).drum(0, 8.35, 0, 0.95, 0, 0.9, 8, false).ink(OAK, SURF.wood, 0.05).box(0, 1.6, 2.42, 0.48, 0.92, 0.1); zone.circle(x, z, 2.62, y - 1, y + 6.05); cone(zone, x, z, y + 6.05, 3.0, 0.75, 1.7); zone.circle(x, z, 0.62, y + 7, y + 8.4);
}
/* the well on the green, under a little tiled roof: wide, stone-lipped, its bucket on a drum. What is in the bucket is spilt once */
function well(M, zone) {
  const { x, z, yaw } = AT.well, y = H(x, z), n = 14; M.at(x, y, z, yaw);
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; M.ink(STONE[i % 4], SURF.stone, 0.1).box(Math.sin(a) * 1.35, 0.3, Math.cos(a) * 1.35, 0.33, 0.62, 0.2, a).ink(STONE[(i + 2) % 4], SURF.block, 0.08).box(Math.sin(a) * 1.35, 0.96, Math.cos(a) * 1.35, 0.35, 0.07, 0.27, a); }
  M.ink(0x0c1412, SURF.plain, 0).drum(0, 0.4, 0, 1.2, 1.2, 0.01, 14, true); zone.circle(x, z, 1.6, y - 1, y + 1.02); for (const u of [-1.5, 1.5]) box(zone, x, z, yaw, u, 0, 0.1, 0.1, 0, 3.05); box(zone, x, z, yaw, 0, 0, 1.95, 1.2, 2.96, 3.5); box(zone, x, z, yaw, 0, 0, 1.95, 0.5, 3.4, 3.85);
  M.ink(OAK, SURF.wood, 0.1).box(-1.5, 1.6, 0, 0.09, 1.5, 0.09).box(1.5, 1.6, 0, 0.09, 1.5, 0.09).log(0, 1.95, 0, 0.13, 1.42, 9).box(1.72, 1.95, 0.14, 0.03, 0.03, 0.2).ink(TILE[1], SURF.plain, 0.1).roof(0, 3.05, 0, 1.95, 1.2, 0.8, 0, OAK, 0.08).ink(0xb59a68, SURF.cloth, 0.05).box(0, 1.55, 0.1, 0.018, 0.35, 0.018).ink(OAK, SURF.wood, 0.1).drum(0, 0.95, 0.1, 0.17, 0.22, 0.3, 9, false, 0.8, true);
}
const wellAct = () => { const { x, z } = AT.well; if (flag('coast:plain:well')) { G.emit('note', 'The bucket comes up with water in it.'); return; } setFlag('coast:plain:well'); const f = fillChest({ id: 'coast:plain:well', tier: 3, reach: 1 }, false), yaw = AT.well.yaw; Drops.spill('coast:plain:well', x + Math.sin(yaw) * 1.7, H(x, z), z + Math.cos(yaw) * 1.7, 'coast', { loot: f.loot, gold: f.gold, yaw, up: 1, wait: 0.3 }); G.emit('note', 'The bucket comes up heavy.'); G.emit('save'); };

/* ---------------- in the fields ---------------- */
/* a chapel nobody has roofed again, wheat to its walls: the nave, a round east end, its west gable with the window left in it */
function chapel(M, zone) {
  const { x, z, yaw } = AT.chapel, y = H(x, z), R = rng('coast:plain:chapel'), c = Math.cos(yaw), s = Math.sin(yaw), W = (u, w) => [x + u * c + w * s, z - u * s + w * c], S = (u, w, hx, hz, hi, tw = 0) => { const [a, b] = W(u, w); zone.box(a, b, hx, hz, yaw + tw, y - 1, y + hi); };
  /* `surfAt`: damp at the foot */
  const old = (v, sf) => (sf === SURF.ruin ? sf + 0.85 * smooth(2.4, 0, v.y - y) : sf); M.surfAt = old; M.at(x, y, z, yaw);
  const wall = (u, w, hx, h, tw = 0) => { M.ink(R.pick([0xb9ac90, 0xa89c80, 0xc3b698]), SURF.ruin, 0.08).box(u, (h - 0.8) / 2, w, hx, (h + 0.8) / 2, 0.42, tw, 0.85); S(u, w, hx, 0.42, h, tw); };
  /* the two long sides, stepped down where they fell */
  for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const h = sd < 0 ? [4.6, 4.7, 4.4, 3.3, 2.2, 1.2, 0.9, 2.0, 3.4][i] : [4.7, 4.5, 4.6, 4.5, 4.2, 4.4, 3.8, 3.0, 3.6][i], w = 5.6 - i * 1.3; if (i === 2 || i === 5) { if (h > 3.4) { wall(sd * 3.6, w, 0.66, 1.5, Math.PI / 2); M.ink(0xb9ac90, SURF.ruin, 0.08).box(sd * 3.6, (3.5 + h) / 2, w, 0.66, (h - 3.5) / 2, 0.42, Math.PI / 2, 0.9); { const [a, b] = W(sd * 3.6, w); zone.box(a, b, 0.66, 0.42, yaw + Math.PI / 2, y + 3.5, y + h); } continue; } } wall(sd * 3.6, w, 0.66, h, Math.PI / 2); }
  /* the west front: its door, and the round window over it */
  for (const sd of [-1, 1]) { wall(sd * 2.45, 6.1, 1.5, 5.2); wall(sd * 1.8, 6.1, 0.85, 6.6); } M.ink(0xb9ac90, SURF.ruin, 0.08).box(0, 3.1, 6.1, 1.0, 0.45, 0.42).box(0, 6.2, 6.1, 1.0, 0.45, 0.42).box(0, 7.0, 6.1, 1.4, 0.45, 0.42).box(-0.2, 7.75, 6.1, 0.7, 0.35, 0.42); { const [a, b] = W(0, 6.1); zone.box(a, b, 1, 0.42, yaw, y + 2.65, y + 3.55); zone.box(a, b, 1.4, 0.42, yaw, y + 5.75, y + 8.1); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; M.ink(0xc3b698, SURF.block, 0.06).box(Math.cos(a) * 0.93, 4.65 + Math.sin(a) * 1.02, 6.1, 0.2, 0.2, 0.5); }
  /* the round end */
  for (let i = 0; i < 8; i++) { const q = Math.PI + (i + 0.5) / 8 * Math.PI, h = [3.8, 4.6, 5.2, 5.4, 5.4, 4.9, 3.0, 2.2][i]; wall(Math.cos(q) * 3.6, -5.4 + Math.sin(q) * 3.2, 0.72, h, Math.PI / 2 - q); }
  /* flags, an altar, a fallen roof-beam, stones where they came down, ivy */
  for (let i = -3; i <= 3; i++) for (let j = -8; j <= 5; j++) if (R() < 0.72 && Math.hypot(i, Math.min(0, j + 5)) < 3.3) M.ink(R.pick([0xa79c84, 0x9b9079, 0xb1a68c]), SURF.block, 0.1).box(i * 0.95, 0.0, j * 0.98 + 0.4, 0.45, 0.05, 0.46, R.range(-0.02, 0.02));
  M.ink(0xc9bda3, SURF.block, 0.05).box(0, 0.42, -6.2, 1.05, 0.5, 0.5).box(0, 0.98, -6.2, 1.2, 0.09, 0.6); S(0, -6.2, 1.2, 0.6, 1.07);
  M.ink(OLD, SURF.wood, 0.1); M.m.multiply(new THREE.Matrix4().makeRotationZ(0.42)).multiply(new THREE.Matrix4().makeRotationY(0.5)); M.box(0.4, 0.75, 1.4, 2.9, 0.13, 0.15); M.at(x, y, z, yaw);
  for (let i = 0; i < 22; i++) { const sd = R() < 0.6 ? -1 : 1, u = sd * R.range(2.2, 5.6), w = R.range(-5, 6), k = R.range(0.16, 0.4); M.ink(R.pick([0xb9ac90, 0xa89c80]), 15, 0.1).box(u, k * 0.5, w, k * 1.3, k * 0.65, k, R() * 3); if (k > 0.3) S(u, w, k, k, k * 1.1); }
  for (let i = 0; i < 26; i++) { const w = R.range(-4, 5.4), k = R.range(0.3, 0.75); M.ink(R() < 0.5 ? 0x3f5a26 : 0x4d6a2c, SURF.plain, 0.2).box(4.04, R.range(0.2, 3.4), w, 0.07, k, k * 0.8, R.range(-0.1, 0.1)); }
  M.surfAt = null;
}
/* a rick as big as a cottage, and hollow: its hole is on the side away from the track */
function rick(M, zone) {
  const { x, z, yaw } = AT.rick, y = H(x, z), n = 12; M.at(x, y, z, yaw);
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, gap = i === 0, cx = Math.sin(a) * 2.75, cz = Math.cos(a) * 2.75, w = 2.75 * Math.tan(Math.PI / n) + 0.16; M.ink([STRAW2, STRAW, 0xc29c46][i % 3], SURF.thatch, 0.08); if (gap) M.box(cx, 2.55, cz, w, 0.45, 0.62, a); else { M.box(cx, 1.3, cz, w, 1.7, 0.62, a, 0.7); const c = Math.cos(yaw), s = Math.sin(yaw); zone.box(x + cx * c + cz * s, z - cx * s + cz * c, w - 0.05, 0.62, yaw + a, y - 1, y + 3); } }
  /* its skin: a rick swells to its eaves and is topped off round, in one skin, but for the hole */
  const SKIN = [[3.4, -0.3], [3.62, 1.1], [3.8, 2.2], [3.92, 2.8], [3.7, 3.25], [3.0, 4.05], [1.9, 4.85], [0.75, 5.35], [0.02, 5.5]], N = 24, at = (i, [r, h]) => { const a = i / N * 6.28319, rag = 1 + 0.018 * Math.sin(i % N * 2.6 + h * 3); return [Math.cos(a) * r * rag, h, Math.sin(a) * r * rag]; };
  for (let k = 0; k < SKIN.length - 1; k++) { M.ink(k < 3 ? [STRAW2, STRAW, 0xc29c46][k] : STRAW, SURF.thatch, 0.06); for (let i = 0; i < N; i++) if (k > 1 || (i !== 5 && i !== 6)) M.quad(at(i + 1, SKIN[k]), at(i, SKIN[k]), at(i, SKIN[k + 1]), at(i + 1, SKIN[k + 1]), k === 0 ? 0.62 : 0.94, k === 0 ? 0.62 : 0.94, k === 2 ? 0.86 : 1, k === 2 ? 0.86 : 1); }
  M.ink(0x5a4320, SURF.thatch, 0.05).drum(0, 2.9, 0, 3.4, 3.4, 0.02, 14, false, 0.6, true); M.ink(OAK, SURF.wood).box(0, 5.7, 0, 0.05, 0.5, 0.05);
  cone(zone, x, z, y + 2.95, 3.95, 3.05, 1.1); cone(zone, x, z, y + 4.05, 3.05, 0.3, 1.4); shelter({ id: 'coast:plain:rick', zone: 'coast', kind: 'thatch', x, z, yaw, hx: 2.4, hz: 2.4, top: y + 2.9 });
  M.ink(STRAW2, SURF.thatch, 0.12).drum(0.9, 0, -1.2, 1.0, 0.3, 0.3, 8, true); 
}
function scarecrow(M, zone) { const { x, z, yaw } = AT.crow, y = H(x, z); M.at(x, y, z, yaw).ink(OLD, SURF.wood, 0.08).box(0, 1.1, 0, 0.05, 1.3, 0.05).box(0, 1.62, 0, 0.92, 0.04, 0.04).ink(0x7a3a2c, SURF.cloth, 0.08).drum(0, 0.75, 0, 0.36, 0.2, 0.95, 8, false, 0.7).box(-0.55, 1.58, 0, 0.36, 0.13, 0.09).box(0.55, 1.58, 0, 0.36, 0.13, 0.09).ink(STRAW, SURF.thatch, 0.1).box(-0.98, 1.58, 0, 0.1, 0.07, 0.06).box(0.98, 1.58, 0, 0.1, 0.07, 0.06).ink(0xcfc09a, SURF.cloth, 0.04).drum(0, 1.75, 0, 0.13, 0.18, 0.2, 8, false).drum(0, 1.95, 0, 0.18, 0.1, 0.16, 8, true).ink(0x4a3a26, SURF.cloth, 0.06).drum(0, 2.06, 0, 0.4, 0.36, 0.03, 10, true, 0.8, true).drum(0, 2.08, 0, 0.19, 0.12, 0.24, 9, true).ink(0x1a1410, SURF.plain, 0).box(-0.06, 1.93, 0.165, 0.02, 0.03, 0.01).box(0.06, 1.93, 0.165, 0.02, 0.03, 0.01); zone.circle(x, z, 0.24, y - 1, y + 2.2); }

/* ---------------- what the summer's work has left: hay on the meadows, stooks on the stubble ---------------- */
function harvest(M, zone) {
  const R = rng('coast:plain:harvest'); let n = 0;
  for (const s of STRIPS) { if (s.kind !== CROP.stubble && s.kind !== CROP.meadow) continue; const stub = s.kind === CROP.stubble, step = stub ? 8 : 17, w = stub ? 7 : 16, a = Math.floor(s.long / step), b = Math.max(1, Math.round(s.wide / w)); if (!stub && s.wide > 30 && s.block !== 'c4') continue;
    for (let i = 1; i < a; i++) for (let j = 0; j < b; j++) { if (R() < (stub ? 0.12 : 0.25)) continue; const [x, z] = s.at(i / a, (j + 0.5) / b + R.range(-0.04, 0.04)); if (kept(x, z, 1.6)) continue; THINGS[stub ? 'stook' : 'hay'](M, zone, x, z, R() * 6, 1); n++; } }
  return n;
}
const YARDS = [
  ['cart', -154, -507, 0.4, 'sacks'], ['trough', -199, -511, 0.2], ['casks', -222, -506, 1], ['hay', -146, -501, 0, 2], ['hay', -142.5, -504.5, 0, 2], ['oven', -186, -514.5, 0.15],
  ['cart', -38, -563, 2.2, 'hay'], ['bench', -41.5, -583, 0.6], ['trough', 3, -582.5, -0.5], ['casks', 25, -570, 0], ['hay', -29.9, -601.9, 0, 2],
  ['cart', 126, 441, 1.4, 'sacks'], ['bench', 105, 439, 1.8], ['bench', 114.6, 441, -1.1], ['oven', 92, 431, 1.2], ['trough', 116, 430.6, 0.2], ['casks', 82, 433, 0.4],
  ['cart', -199, 283, 1.2, 'casks'], ['casks', -179.5, 270, 0.3], ['casks', -196, 275.5, 1.3], ['trough', -160, 300.4, 0.1], ['bench', -180, 288.6, 0.2],
  ['cart', 170, 751, 0.9, 'hay'], ['bench', 191, 746.6, -0.6], ['trough', 163, 731.4, 0.25], ['oven', 209, 748, -0.5], ['hay', 176, 756, 0, 2],
];
export function* steads(g, zone) {
  const M = new Mesher(37246), P = new Mesher(37247), F = new Mesher(37248), out = { chests: [], spots: [] };
  threshing(M, P, zone); pond(M, zone, g); press(M, zone); yield; dovecote(M, zone); well(M, zone); yield; chapel(M, zone); yield; rick(M, zone); scarecrow(M, zone); yield; put(M, zone, YARDS); yield; harvest(F, zone); yield;
  g.add(M.mesh('coast:plain:things')); g.add(P.mesh('coast:plain:paving')); const f = F.mesh('coast:plain:hay'); f.castShadow = false; g.add(f);
  { const { x, z, yaw } = AT.chapel, c = Math.cos(yaw), s = Math.sin(yaw), w = -4.9; out.chests.push({ id: 'coast:plain:chapel', x: x + w * s, z: z + w * c, yaw, reach: 2 }); }
  { const { x, z, yaw } = AT.rick, cx = x - Math.sin(yaw) * 1.4, cz = z - Math.cos(yaw) * 1.4; out.chests.push({ id: 'coast:plain:rick', x: cx, z: cz, yaw, reach: 1, up: H(cx, cz) - zone.groundAt(cx, cz, 1e9) /* on the floor, and not on the roof over it */ }); }
  { const { x, z, yaw } = AT.crow; out.chests.push({ id: 'coast:plain:crow', x: x + Math.sin(yaw) * 0.75, z: z + Math.cos(yaw) * 0.75, yaw, reach: 0, small: true }); }
  out.spots.push({ id: 'coast:plain:well', x: AT.well.x, z: AT.well.z, r: 2.7, label: 'Wind up the bucket', act: wellAct }); ducks(g); return out;
}

/* ---------------- the ducks ---------------- */
let DUCKS = [];
function ducks(g) { DUCKS = []; const { x, z } = AT.pond, y = H(x, z) + 1.05 + POND_Y; for (let i = 0; i < 5; i++) { const M = new Mesher(i + 1), d = i % 2; M.ink(d ? 0x8a6f4e : 0xe8e4d8, SURF.plain, 0.06).box(0, 0.09, 0, 0.11, 0.08, 0.2).box(0, 0.13, -0.22, 0.06, 0.04, 0.07).ink(d ? 0x2c5a40 : 0xf0ecdf, SURF.plain, 0.04).box(0, 0.24, 0.17, 0.045, 0.1, 0.045).box(0, 0.35, 0.19, 0.06, 0.055, 0.075).ink(0xd08a2a, SURF.plain, 0).box(0, 0.335, 0.29, 0.03, 0.015, 0.05); const m = M.mesh('coast:plain:duck'); m.castShadow = false; m.matrixAutoUpdate = true; m.position.set(x, y, z); g.add(m); DUCKS.push(m); } }
export function paddling() { if (!DUCKS.length) return; const c = G.camera.position, { x, z, r } = AT.pond, near = Math.hypot(c.x - x, c.z - z) < 90, t = G.t || 0; DUCKS.forEach((m, i) => { m.visible = near; if (!near) return; const w = 0.055 + i * 0.011, a = t * w * (i % 2 ? 1 : -1) + i * 1.9, d = (r - 3.6) * (0.55 + 0.4 * Math.sin(t * 0.07 + i * 2.1)), a2 = a + 0.02 * (i % 2 ? 1 : -1), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; m.position.x = X; m.position.z = Z; m.rotation.y = Math.atan2(x + Math.cos(a2) * d - X, z + Math.sin(a2) * d - Z); }); }
