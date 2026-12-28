/* global THREE */
// Who has to do with your ship (Session 3931; docs/story/the-ship.md): Renaud, the harbour master, asleep in his office; Gervase, who was her carpenter, on the
// bench outside it and then beside her; Thibault, the whole garrison, on the top of the old fort's tower under her mainsail; and those who come down to the
// sand on the evening she goes in. What each says is game/ship-words.js's and what it means game/one-tag.js's: here they are bodies, and what is theirs to hold,
// to sit on or to sleep under. None of them is anybody the town had before: the clerk who sat in the office and the old man who kept the fort's hall are these.
import { G, say } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { Talk } from '../game/quests.js';
import { addSpot } from '../game/play.js';
import { Mesher, SURF } from './kit.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { afloat, loose, named, rename, tagged, whole } from '../game/one-tag.js';
import { BERTHS } from './gangway.js';
import { smooth } from '../core/util.js';

const E = -Math.PI / 2, W = Math.PI / 2, OLD = 0xb9b6ac, WHITE = 0xd6d3ca;
Object.assign(LOOKS, {
  renaud: { fair: 0.35, faceSeed: 11, skin: 0xb98a66, hair: OLD, hairStyle: 'short', beard: OLD, tunic: 0x3d4c5e, sleeve: 0xb8ae98, trousers: 0x4a4438, boots: 0x3a2a1c, leather: 0x3a2a1c, trim: 0x9a7c3a, bulk: 1.3, shoulders: 1.0, skirt: 'tunic' },
  gervase: { fair: 0.3, faceSeed: 23, skin: 0xa97850, hair: WHITE, hairStyle: 'short', beard: WHITE, tunic: 0x6d6a55, sleeve: 0xa89c80, trousers: 0x54493a, boots: 0x33261b, leather: 0x4a3524, apron: 0x7a5c3c, trim: 0x54503f, bulk: 0.94, shoulders: 1.04, skirt: 'tunic' },
  thibault: { fair: 0.45, faceSeed: 31, skin: 0xc09672, hair: 0x9a9284, hairStyle: 'long', beard: 0x9a9284, tunic: 0x7c3730, sleeve: 0x8f8672, trousers: 0x57503f, boots: 0x2f241a, leather: 0x2f241a, trim: 0x8a7440, hood: 0x6b2f29, bulk: 0.92, shoulders: 0.96, skirt: 'tunic' },
  nadira: { fair: 0.4, faceSeed: 7, woman: true, skin: 0x8a5d3c, hair: 0x18120e, hairStyle: 'bun', tunic: 0x2f5560, dress: 0x2f5560, sleeve: 0xcdbf9c, trousers: 0x2a2a26, boots: 0x3a2618, leather: 0x3a2618, trim: 0xb08a3c, skirt: 'long', bulk: 0.92, shoulders: 0.92 },
});
SCALE.gervase = 0.96; SCALE.thibault = 0.98;
/* the town, on the sand: old, most of them, and one child */
const LINEN = 0xc4b99e, man = (o) => ({ fair: 0.35, hairStyle: 'short', trousers: 0x5c5342, boots: 0x33261b, leather: 0x33261b, skirt: 'tunic', ...o }), wife = (o) => ({ fair: 0.35, woman: true, hairStyle: 'bun', trousers: 0x2a2a26, boots: 0x33261b, leather: 0x33261b, skirt: 'long', bulk: 0.96, shoulders: 0.9, ...o, dress: o.tunic });
const TOWN = [
  man({ skin: 0xa97850, hair: OLD, beard: OLD, tunic: 0x59707a, sleeve: LINEN, faceSeed: 41 }), wife({ skin: 0xc08a62, hair: OLD, tunic: 0x7d5a50, sleeve: LINEN, apron: LINEN, faceSeed: 42, bulk: 1.08 }), man({ skin: 0xc99a74, hair: 0x6b4a2a, tunic: 0x8a7a4c, sleeve: LINEN, faceSeed: 43 }),
  wife({ skin: 0x9a6a46, hair: 0x2a1d14, tunic: 0x4f6a5c, sleeve: LINEN, hairStyle: 'tail', faceSeed: 44 }), man({ skin: 0xb98a66, hair: WHITE, beard: WHITE, tunic: 0x6f6a5c, sleeve: 0x8f8672, bulk: 1.12, faceSeed: 45 }), wife({ skin: 0xc99a74, hair: WHITE, tunic: 0x5f6474, sleeve: 0x9a917c, faceSeed: 46 }),
  { fair: 0.55, skin: 0xc99a74, hair: 0x8a5a2a, hairStyle: 'short', tunic: 0x9a5a3c, sleeve: LINEN, trousers: 0x5c5342, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x44606c, headScale: 1.34, child: 9, kid: 1, bulk: 0.9, skirt: 'tunic' },
];

/* ---- where each is */
/* the bench is against the front of the office, under its window; the shed and her stern are the yard's (world/coast-portclare-yard.js) */
const BENCH = { x: 442.95, z: 780.6 }, POST = { x: 576.7, z: 839.9 }, SHIP = { x: 572, z: 833 };
const TOP = 36.3, ROOF = { x: 309.3, z: 648.6, hx: 2.3, hz: 2.0 };
const at = {
  bench: { x: BENCH.x, z: BENCH.z, yaw: E, seat: 0.47, does: 'lap', there: true }, shed: { x: 549.4, z: 826.05, yaw: 0, does: 'wipe', tall: 0.92, there: true },
  stern: { x: 587.9, z: 835.4, yaw: W + 0.25, does: 'paint', there: true }, post: { x: 573.9, z: 843.2, yaw: 0.35, there: true, does: 'stand' }, sand: { x: 566.5, z: 843.8, yaw: E + 0.3, does: 'back', there: true },
  chair: { x: 3.35, y: 0, z: 1.6, yaw: W, seat: 0.5, rest: 'deep', does: 'doze' }, awake: { x: 3.35, y: 0, z: 1.6, yaw: W, seat: 0.5, rest: 'deep', does: 'lap' },
  door: { x: 442.35, z: 777.4, yaw: 0 },   /* the office's, where he goes in for his hat once he has said he will come: and is next seen aboard (Session 3953; world/crew-aboard.js) */
  stool: { x: ROOF.x - 0.4, y: TOP, z: ROOF.z - 0.3, yaw: E - 0.35, seat: 0.46, does: 'warm' },
};
const P0 = () => G.player.pos, off = (q) => Math.hypot(P0().x - q.x, P0().z - q.z);
/* a brush held up to a board as high as one can reach */
const paint = (P, t) => { P.rw = 1; P.rh.set(0.16 + 0.1 * Math.sin(t * 0.7), 1.72 + 0.03 * Math.sin(t * 2.3), -0.5); P.rd.set(0, 0.5, -1); P.lw = 1; P.lh.set(-0.16, 1.02, -0.26); P.head = 0.22; P.lean = -0.04; };
at.stern.does = paint;
const cheer = (P, t, c) => { const n = c.no || 0, k = smooth(-0.2, 0.5, Math.sin(t * (0.9 + n * 0.07) + n * 1.9)); if (n % 3 === 1) { const w = 0.04 + 0.12 * Math.abs(Math.sin(t * 5.6 + n)); P.rw = P.lw = 1; P.rh.set(w, 1.36, -0.36); P.lh.set(-w, 1.34, -0.36); P.rd.set(0, 0.8, -0.5); return; } P.rw = 1; P.rh.set(0.26, 1.2 + 0.72 * k, -0.24 + 0.1 * k); P.rd.set(0, 1, -0.1); P.head = 0.08 * k; if (n % 3 === 2) { P.lw = k; P.lh.set(-0.26, 1.86, -0.18); } };

/* Gervase is where he is wanted, and is never seen to go: he changes only while neither place is before your eyes */
let post = null, of = null, opened = 0;
const unseen = (q) => { const d = off(q), c = G.cam; if (G.zone !== 'coast' || d > 95) return true; if (d < 9) return false; const a = Math.atan2(-(q.x - P0().x), -(q.z - P0().z)) - c.yaw; return Math.cos(a) < 0.25; };
function wanted() {
  if (afloat()) return G.launch && G.launch.evening() ? 'sand' : 'bench'; if (whole() && tagged()) return named() ? 'post' : 'stern';
  if (tagged() && (S.c.quests.one_tag || {}).s >= 20) return 'shed'; return off(SHIP) < off(BENCH) + 12 ? 'shed' : 'bench';
}
const aboard = () => !!G.crew && (G.crew.hers('gervase') || !!G.crew.round());
function place() {
  if (aboard()) { post = 'bench'; return at.door; }
  const w = wanted(); if (of !== S.w) { of = S.w; opened = 0; } if (opened < 20) { if (G.control && !G.opening) opened++; post = w; }   /* a world just taken up, or a link still being set: he is where he is wanted at once */ if (w === post || Talk.id === 'gervase') return at[post];
  if (unseen(at[post]) && unseen(at[w]) || post === 'stern' && w === 'post') post = w; return at[post];
}

/* ---- what is theirs */
const F = { renaud: null, gervase: null, thibault: null, town: [], made: null, roof: null };
const lay = (m, name) => { const q = m.mesh(name); G.builtOf.coast.group ? G.builtOf.coast.group.add(q) : G.scene.add(q); return q; };
/* a strut from a to b */
const bar = (m, a, b, w) => { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); m.m.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).setPosition(a[0], a[1], a[2]); m.drum(0, 0, 0, w, w, l, 6); m.at(0, 0, 0); };
function belongings() {
  const Z = G.Zones.coast, m = new Mesher(39311), y = Z.groundAt(BENCH.x + 0.6, BENCH.z, 4);
  m.ink(0x6a5238, SURF.wood, 0.15).box(BENCH.x - 0.08, y + 0.44, BENCH.z, 0.24, 0.035, 1.15); for (const e of [-0.9, 0.9]) m.box(BENCH.x - 0.08, y + 0.2, BENCH.z + e, 0.2, 0.21, 0.05); Z.box(BENCH.x - 0.08, BENCH.z, 0.22, 1.15, 0, y - 0.3, y + 0.4).soft = true;
  /* his plane and a curl of shaving, on the end of it he does not sit on */
  m.ink(0x8a6238, SURF.wood, 0.1).box(BENCH.x - 0.06, y + 0.51, BENCH.z + 0.8, 0.05, 0.04, 0.16); m.ink(0xc99d62, SURF.wood).drum(BENCH.x + 0.05, y + 0.475, BENCH.z + 0.55, 0.035, 0.035, 0.05, 7);
  /* the garrison: a stool, a stove with its pipe, a pot on it, a box of dry sticks; and a rack with one spear */
  const T = TOP, sx = at.stool.x, sz = at.stool.z; m.ink(0x5d4a35, SURF.wood, 0.1).drum(sx, T + 0.4, sz, 0.19, 0.19, 0.05, 10); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.3; m.box(sx + Math.cos(a) * 0.12, T + 0.2, sz + Math.sin(a) * 0.12, 0.022, 0.2, 0.022); }
  const X = sx + 0.95, zz = sz - 0.75; m.ink(0x24262a, 0, 0.08).drum(X, T + 0.12, zz, 0.27, 0.27, 0.55, 12).drum(X, T + 0.67, zz, 0.3, 0.3, 0.04, 12); for (let i = 0; i < 3; i++) { const a = i * 2.09; m.box(X + Math.cos(a) * 0.2, T + 0.06, zz + Math.sin(a) * 0.2, 0.025, 0.07, 0.025); } m.drum(X + 0.16, T + 0.7, zz - 0.12, 0.05, 0.05, 1.15, 7);
  m.ink(0xffa040, SURF.window, 0).box(X - 0.27, T + 0.36, zz + 0.06, 0.012, 0.07, 0.09); m.ink(0x4a3a30, 0).drum(X - 0.06, T + 0.71, zz + 0.06, 0.12, 0.14, 0.15, 9); Z.circle(X, zz, 0.32, T - 0.2, T + 0.8);
  m.ink(0x6a563c, SURF.wood, 0.15).box(sx - 0.95, T + 0.16, sz - 0.9, 0.3, 0.16, 0.22); m.ink(0x8a7a60, SURF.wood, 0.2); for (let i = 0; i < 5; i++) m.box(sx - 1.1 + i * 0.075, T + 0.35, sz - 0.9, 0.025, 0.02, 0.2, 0.1 * (i - 2)); Z.box(sx - 0.95, sz - 0.9, 0.3, 0.22, 0, T - 0.2, T + 0.34);
  /* the cat, asleep where it is warmest */
  const cx = X - 0.62, cz = zz + 0.25; m.ink(0x3a332c, SURF.cloth, 0.12); m.box(cx, T + 0.07, cz, 0.17, 0.07, 0.11, 0.4).box(cx + 0.02, T + 0.13, cz, 0.12, 0.035, 0.08, 0.4); m.box(cx - 0.16, T + 0.09, cz + 0.1, 0.055, 0.05, 0.05, 0.4); m.tri([cx - 0.2, T + 0.13, cz + 0.12], [cx - 0.17, T + 0.13, cz + 0.12], [cx - 0.185, T + 0.18, cz + 0.115]).tri([cx - 0.15, T + 0.13, cz + 0.09], [cx - 0.12, T + 0.13, cz + 0.09], [cx - 0.135, T + 0.18, cz + 0.085]); m.box(cx + 0.02, T + 0.03, cz + 0.16, 0.14, 0.025, 0.025, -0.3);
  /* the four posts his roof is tied to, which stay when it is gone */
  m.ink(0x7d7466, SURF.wood, 0.15); for (const [a, b, h] of CORNERS) { bar(m, [a, T, b], [a, T + h, b], 0.055); Z.circle(a, b, 0.07, T - 0.2, T + h); }
  return lay(m, 'coast:shipfolk');
}
const CORNERS = [[-1, -1, 2.75], [1, -1, 2.75], [1, 1, 2.15], [-1, 1, 2.15]].map(([a, b, h]) => [ROOF.x + a * ROOF.hx, ROOF.z + b * ROOF.hz, h]);
/* her mainsail: tied at its corners, let sag between them, a hem of rope round it, and the gutter he sewed along the low side with a barrel under its end */
function sailRoof() {
  const m = new Mesher(39312), n = 10, T = TOP, y = (u, v) => T + 2.72 - 0.62 * v - 0.42 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) + 0.03 * Math.sin(u * 19) * Math.sin(v * 13), P = (u, v) => [ROOF.x + (u * 2 - 1) * (ROOF.hx + 0.25), y(u, v), ROOF.z + (v * 2 - 1) * (ROOF.hz + 0.25)];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { m.ink(i % 2 ? 0xd8caa8 : 0xcdbf9d, SURF.cloth, 0.04); const a = P(i / n, j / n), b = P((i + 1) / n, j / n), c = P((i + 1) / n, (j + 1) / n), d = P(i / n, (j + 1) / n); m.quad(d, c, b, a); m.quad(a, b, c, d, 0.7, 0.7, 0.7, 0.7); }
  m.ink(0x6b5a3e, 0, 0.1); for (const v of [0, 1]) for (let i = 0; i < n; i++) bar(m, P(i / n, v), P((i + 1) / n, v), 0.03); for (const u of [0, 1]) for (let i = 0; i < n; i++) bar(m, P(u, i / n), P(u, (i + 1) / n), 0.03);
  m.ink(0xb9aa86, SURF.cloth, 0.04); for (let i = 0; i < n; i++) { const a = P(i / n, 1), b = P((i + 1) / n, 1), q = (p, dy, dz) => [p[0], p[1] + dy, p[2] + dz]; m.quad(q(b, -0.02, 0.02), q(a, -0.02, 0.02), q(a, -0.13, 0.09), q(b, -0.13, 0.09)); m.quad(q(b, -0.13, 0.09), q(a, -0.13, 0.09), q(a, 0, 0.18), q(b, 0, 0.18)); m.quad(q(a, 0, 0.18), q(a, -0.13, 0.09), q(b, -0.13, 0.09), q(b, 0, 0.18)); }
  const bx = ROOF.x - ROOF.hx - 0.1, bz = ROOF.z + ROOF.hz + 0.32; m.ink(0x5c4630, SURF.wood, 0.12).drum(bx, T, bz, 0.24, 0.3, 0.4, 10, false).drum(bx, T + 0.4, bz, 0.3, 0.25, 0.38, 10, false); m.ink(0x20303a, 0, 0).drum(bx, T + 0.68, bz, 0.25, 0.25, 0.02, 10);
  const q = m.mesh('coast:mainsail'); q.castShadow = true; (G.builtOf.coast.group || G.scene).add(q); return q;
}

/* ---- the four, as each is needed */
const TALKS = { pay: 'offer', paper: 'read', first: 'lap', where: 'point' };
function renaud() {
  F.renaud = sitting('renaud', { x: 3.35, z: 1.6, yaw: W, zone: 'coast-harbour-office', name: 'Renaud', title: 'Harbour Master', where: () => (afloat() ? at.awake : at.chair), during: (n) => TALKS[n] || 'lap' });
  F.renaud.pos.y = 0;
}
function gervase() { F.gervase = sitting('gervase', { x: BENCH.x, z: BENCH.z, yaw: E, zone: 'coast', name: 'Gervase', title: 'Ship’s Carpenter', where: place, during: (n) => (n === 'named' ? paint : n === 'hammer' ? 'offer' : null), shown: () => G.region === 'coast' && !(aboard() && Talk.id !== 'gervase' && (unseen(at.door) && unseen(BENCH) || Math.hypot(F.gervase.pos.x - at.door.x, F.gervase.pos.z - at.door.z) < 0.4)) }); }
function thibault() { F.thibault = sitting('thibault', { x: at.stool.x, z: at.stool.z, yaw: at.stool.yaw, zone: 'coast', name: 'Thibault', title: 'Garrison of the Old Fort', where: () => at.stool, during: (n) => (n === 'sail' || n === 'roof' ? 'lap' : null), shown: () => G.region === 'coast' }); }

/* ---- the evening: a dozen on the sand, along her south side, out of her way; and at the back somebody with a ledger, writing */
const SPOTS = [[560.5, 846.2], [563.4, 848], [566.8, 846.9], [569.9, 848.8], [579.8, 847.6], [582.9, 846.1], [581.2, 849.3], [586.4, 848.4], [589.6, 846.4], [563.9, 851.2]], EYE = new THREE.Vector3();
function townsman(i) {
  const last = i === SPOTS.length - 1, look = last ? 'nadira' : i === 7 ? 'renaud' : i === 8 ? 'thibault' : 'launch:' + i, id = last ? 'nadira' : 'launch:' + i; if (!LOOKS[id]) LOOKS[id] = LOOKS[look] || TOWN[i % TOWN.length]; if (i === 6) SCALE[id] = 0.68;
  const [x, z] = SPOTS[i], q = { x, z, yaw: Math.atan2(-(SHIP.x - x), -(SHIP.z - 4 - z)), does: last ? 'tally' : i % 2 ? 'stand' : 'back', look: EYE, turns: false }, up = { ...q, does: cheer };
  const f = sitting(id, { ...q, zone: 'coast', name: '', where: () => (!last && G.launch && G.launch.cheering() ? up : q), shown: () => !!G.launch && G.launch.evening() && G.region === 'coast' });
  f.c.no = i; f.c.i = i; const was = f.sits; f.sits = (dt, d) => { was(dt, d); f.mute = true; const s = G.launch && G.launch.at(); if (s) { const y = Math.atan2(-(s.x - f.pos.x), -(s.z - f.pos.z)); if (!last) f.yaw += Math.atan2(Math.sin(y - f.yaw), Math.cos(y - f.yaw)) * Math.min(1, dt * 1.5); } };
  f.mute = true; return f;
}

/* torches in the sand along both sides of her road down, lit for that evening and put out after it */
const TORCH = [[571.2, 841.6], [581.6, 842.4], [593.5, 841.6], [604, 840.6], [593.5, 824.6], [604, 825.2]]; let torch = null;
function torches(on) {
  if (!on && !torch) return; if (!torch) { const m = new Mesher(39313), Z = G.Zones.coast; torch = { fires: [] }; for (const [x, z] of TORCH) { const y = Z.groundAt(x, z, 6); m.ink(0x4a3a28, SURF.wood, 0.15).drum(x, y - 0.3, z, 0.05, 0.04, 2.3, 7); m.ink(0x1c1714, 0, 0.1).drum(x, y + 1.9, z, 0.06, 0.11, 0.24, 8); torch.fires.push({ x, y: y + 2.16, z, r: 0.2, zone: 'coast' }); } torch.mesh = lay(m, 'coast:launch:torches'); torch.on = false; }
  if (on === torch.on || !G.fx) { if (torch.on !== on) torch.mesh.visible = on; return; } torch.on = on; torch.mesh.visible = on; for (const f of torch.fires) { const i = G.fx.fires.indexOf(f); if (on && i < 0) G.fx.fires.push(f); else if (!on && i >= 0) G.fx.fires.splice(i, 1); }
}

/* her sail goes over the wall */
let falls = -1;
function tick(dt) {
  if (!G.started || !S.w) return; if (!F.renaud && G.zone === 'coast-harbour-office') renaud();
  if (G.region !== 'coast' || !G.builtOf || !G.builtOf.coast) return;
  if (!F.made) { F.made = belongings(); F.roof = sailRoof(); brushes(); } if (!F.gervase) { gervase(); return; } if (!F.thibault) { thibault(); return; }
  { const q = place(), g = F.gervase.pos; if (q !== at.door && Math.hypot(q.x - g.x, q.z - g.z) > 0.5) F.gervase.settle(); }   /* (one far from you is not stepped, and would never hear that he is wanted elsewhere) */
  const there = !loose('sails') && !flag('yard:sails'); if (there) { falls = -1; F.roof.visible = true; F.roof.position.set(0, 0, 0); F.roof.rotation.set(0, 0, 0); } else if (Talk.id === 'thibault') F.roof.visible = true; else if (F.roof.visible) { if (falls < 0) { falls = 0; if (off(ROOF) < 60 && G.zone === 'coast') say('ship_furl', at.stool, 1); else falls = 9; } falls += dt; const u = Math.min(1, falls / 1.6); F.roof.position.set(-9 * u * u, 1.2 * Math.sin(Math.min(1, u * 1.6) * Math.PI) - 16 * u * u * u, 2 * u); if (falls > 1.6) F.roof.visible = false; F.roof.updateMatrixWorld(); }
  /* the dozen are made one to a frame, and only for the evening they come */
  torches(!!G.launch && G.launch.evening()); if (G.launch && G.launch.evening()) { const s = G.launch.at(); EYE.set(s.x, 6, s.z); if (F.town.length < SPOTS.length) F.town.push(townsman(F.town.length)); }
}
G.actors.push({ id: 'ship:folk', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });

/* “It can be painted again at any harbour, free”: a pot and a brush at every quay she ties up to, asked for by the plank's foot while she is there */
let once = false;
function brushes() {
  if (once) return; once = true;
  for (const id in BERTHS) { const b = BERTHS[id]; addSpot({ id: 'ship:brush:' + id, zone: b.region, x: b.foot[0], z: b.foot[2], r: 1.6, label: 'Paint her another name', when: () => afloat() && !!G.sail && G.sail.on && Math.hypot(G.sail.x - b.ship[0], G.sail.z - b.ship[1]) < 2.5, act: rename }); }
}
G.on('region', brushes);

G.tagfolk = { F, SPOTS, at, TOP, ROOF, BENCH, POST, man: () => F.gervase, gervase: () => at[post || 'bench'], settle() { post = wanted(); of = S.w; opened = 20; for (const f of [F.renaud, F.gervase, F.thibault, ...F.town]) if (f) f.settle(); } };
