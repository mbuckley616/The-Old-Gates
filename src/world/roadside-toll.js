/* global THREE */
// The toll in the field (Session 3870; made again by Session 3899 as Michael asked, 28 Dec 2026: "a character here that is impersonating a toll guard, and is essentially just a
// goofy highwayman masquerading as a crown official. You can press him on it or just give him the money"). On the Deepwood's road, in open fields with nothing on either side to
// stop anybody: a rough pole laid on two trestles, a board he has lettered himself, a box to pay into, and Perkin, in a coat his mother made, with a pot on his head.
//   - He steps out and stops whoever comes by the road, once (game/waylay.js). What he says is game/toll-talk.js, and how it ended is remembered: he meets you by it the next day.
//   - The box has no back. What is paid falls out of it into the grass with all the rest, where whoever looks behind it finds it. He does not know. It may be had once.
//   - He carries the pole's end round by hand, and it stays open to you that day. By the field, round it, is free: he shouts. With a blade drawn on him he gives up and runs.
//   - Some days after, until you have met him there, he is not here but further up the road, counting (world/roadside-count.js; Session 3958). The pole is left open then.
//   - The Crown's patrol walks this road. When it is near he takes the pole out of its way and lies in the grass until it has gone. He is there by day, and not by night.
// The old one's flags ('rs:toll:up', ':took') are read by nobody, so whoever had paid that one is stopped by this.
import { G } from '../game/ctx.js';
import { S, earn } from '../game/state.js';
import { TALK, Talk } from '../game/quests.js';
import { waylay } from '../game/waylay.js';
import { tollTalk, TOLL } from '../game/toll-talk.js';
import { Folk, LOOKS } from '../actors/folk.js';
import { SURF } from './kit.js';
import { counts } from './roadside-count.js';
import { patrolAt } from './patrol.js';
import { angDelta, clamp, damp, dampAngle, rng } from '../core/util.js';
import { near, road, stretch, toward } from './roadside.js';

const WOOD = 0x5f4c36, PALE = 0x7d684a, DARK = 0x43362a, IRON = 0x3a3c40, ROPE = 0x9a8460, GOLD = [0xc9a03a, 0xb48a2c, 0xd9b95a];
/* along the road (`u`, the way north) and across it (`r`, the right hand of one who goes north), from the pole's middle */
export const AT = { x: 161.9, z: 199.8, half: 2.75, high: 0.98, len: 5.95, box: [3.0, -1.2], post: [1.8, -2.7], sign: [3.9, -4.4], bush: [11, -5], run: [36, -9], away: [86, 6], swing: 1.32, wide: 4.5, from: 6.4, to: 20 };
LOOKS['toll:man'] = { fair: 0.5, skin: 0xc79c7a, hair: 0x9a6a34, hairStyle: 'short', tunic: 0x55281d, surcoat: 0x5c2d20, sleeve: 0x6a604e, trousers: 0x4a3f30, boots: 0x3a2a1c, leather: 0x4a3622, trim: 0x5c2d20, bracer: 0x4a3622, bulk: 0.9, shoulders: 0.88, skirt: 'tunic' };

/* ---- what he wears that nobody else does: each piece about its own bone's place at rest, so it goes where the bone goes */
export function dress(f) {
  const on = (bone, y0, M) => { const m = M.mesh('toll:' + bone); m.matrixAutoUpdate = true; m.position.set(0, -y0, 0); f.rig.bones[bone].add(m); return m; };
  /* the pot, handle to the back and a little to one side, with a dent in it */
  const P = f.K.M(21), n = 14, y = 1.672, R = 0.13, ring = (r, h) => [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2, d = i === 2 || i === 3 ? 0.93 : 1; return [Math.cos(a) * r * d, h, Math.sin(a) * r * d * 1.1 + 0.005]; }), rows = [ring(R + 0.01, y), ring(R + 0.004, y + 0.012), ring(R, y + 0.135), ring(R - 0.022, y + 0.172)];
  P.at(0, 0, 0).ink(0x3b3936, SURF.plain, 0.1); for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; P.quad(rows[k][j], rows[k][i], rows[k + 1][i], rows[k + 1][j], 0.8, 0.8, 1, 1); } for (let i = 0; i < n; i++) P.tri(rows[3][(i + 1) % n], rows[3][i], [0, y + 0.174, 0.005], 1, 1, 1);
  P.ink(0x2e2c2a, SURF.plain).box(0.1, y + 0.045, 0.2, 0.014, 0.009, 0.1, 0.5).box(0.155, y + 0.045, 0.3, 0.02, 0.008, 0.02, 0.5); on('head', 1.58, P);
  /* and the soup */
  const U = f.K.M(22); U.at(0, 0, 0).ink(0x7d9a4c, SURF.plain, 0.02).box(0.03, y - 0.022, -0.137, 0.008, 0.03, 0.004).box(0.036, y - 0.055, -0.137, 0.006, 0.01, 0.005); const soup = on('head', 1.58, U); soup.visible = false;
  /* the sash: green, from the right shoulder to the left hip, tied there in a bow */
  const Q = f.K.M(23), c = (a, w) => { const x = Math.cos(a), z = Math.sin(a), t = x * 0.5 + 0.5; return [x * (0.186 - 0.022 * (1 - t)), 1.0 + t * 0.47 + w * 0.045, z * 0.142 + 0.004]; }; Q.at(0, 0, 0).ink(0x2c5426, SURF.cloth, 0.05);
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, b = (i + 1) / 22 * Math.PI * 2; Q.quad(c(b, -1), c(a, -1), c(a, 1), c(b, 1), 0.85, 0.85, 1, 1); }
  Q.box(-0.178, 1.0, -0.05, 0.02, 0.028, 0.028).box(-0.19, 0.92, -0.072, 0.007, 0.08, 0.024, 0.2).box(-0.19, 0.9, -0.02, 0.007, 0.1, 0.024, -0.2); on('chest', 1.27, Q);
  return { soup };
}
/* the board: his own hand, and he ran out of board */
export function board(K, x, y, z, yaw, words = null) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 224; const g = cv.getContext('2d'), R = rng('rs:toll:sign'); g.fillStyle = '#a58a5e'; g.fillRect(0, 0, 320, 224);
  for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(70,50,28,${0.08 + 0.14 * R()})`; g.lineWidth = 1 + R() * 2; const h = R() * 224; g.beginPath(); g.moveTo(0, h); g.bezierCurveTo(100, h + 6 * R(), 200, h - 6 * R(), 320, h + 4 * R()); g.stroke(); } g.fillStyle = 'rgba(60,42,24,0.7)'; g.fillRect(0, 110, 320, 3);
  g.fillStyle = '#2a1a12'; const word = (s, px, py, size, step, tilt = 0.05) => { let u = px; for (const ch of s) { g.save(); g.translate(u, py + (R() - 0.5) * size * 0.1); g.rotate((R() - 0.5) * tilt * 3); g.font = `bold ${Math.round(size * (0.92 + 0.16 * R()))}px Georgia, serif`; g.fillText(ch, 0, 0); g.restore(); u += g.measureText(ch).width * size / 40 * step; } };
  g.font = 'bold 40px Georgia, serif'; if (words) for (const q of words) word(...q); else { word('TOLE', 26, 66, 66, 1.02); word('1', 228, 66, 62, 1); word('BY ORDER', 24, 146, 42, 1.0); word('OF THE CRO', 14, 198, 35, 0.9); g.font = 'bold 40px Georgia, serif'; word('WNE', 258, 190, 17, 1.0); g.fillStyle = '#c9a03a'; g.beginPath(); g.arc(284, 46, 14, 0, 7); g.fill(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.64), new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); m.name = 'toll:sign'; m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.y = yaw; m.rotation.z = -0.06; m.translateZ(0.024); m.receiveShadow = true; K.group.add(m);
}

/* ---- his hands, by what he is at (actors/anim.js; a hand's place is in the body's own space, a metre a metre) */
const both = (P, rx, ry, rz, lx, ly, lz) => { P.rw = P.lw = 1; P.rh.set(rx, ry, rz); P.lh.set(lx, ly, lz); };
export const HAND = {
  halt(P, t) { P.rw = 1; P.rh.set(0.2, 1.52, -0.52); P.rd.set(0, 1, -0.15); P.lw = 1; P.lh.set(-0.27, 1.0, -0.02); P.lean = -0.05; P.head = 0.08; },
  proud(P) { both(P, 0.27, 1.02, -0.02, -0.27, 1.02, -0.02); P.rd.set(-0.6, -0.4, -0.4); P.lean = -0.08; P.head = 0.12; },
  up(P, t) { both(P, 0.3, 1.86 + 0.02 * Math.sin(t * 9), -0.12, -0.3, 1.88 + 0.02 * Math.sin(t * 8.3), -0.1); P.rd.set(0, 1, 0); P.lean = -0.1; P.head = 0.05; },
  carry(P) { both(P, 0.2, 1.02, -0.36, -0.2, 1.02, -0.36); P.rd.set(-1, 0, 0); P.lean = 0.12; },
  wipe(P, t) { P.rw = 1; P.rh.set(0.05, 1.55 + 0.012 * Math.sin(t * 6), -0.2); P.rd.set(-0.6, 0.6, 0); P.head = -0.1; },
  peer(P, t) { both(P, 0.16, 0.8, -0.34, -0.16, 0.8, -0.34); P.rd.set(-0.4, -0.5, -0.6); P.lean = 0.55; P.head = -0.35 + 0.12 * Math.sin(t * 1.3); P.crouch += 0.12; },
  wrong(P) { P.lw = 1; P.lh.set(-0.13, 1.7, -0.13); P.rw = 0.6; P.rh.set(0.24, 0.9, 0); P.lean = -0.06; P.head = 0.08; },
  bush(P) { both(P, 0.14, 1.42, -0.2, -0.14, 1.42, -0.2); P.rd.set(0, 1, -0.2); P.head = -0.3; P.lean += 0.25; },
  offer(P) { P.rw = 1; P.rh.set(0.12, 1.14, -0.5); P.rd.set(0, 0.1, -1); P.head = -0.08; },
};
const AS = { halt: 'halt', still: 'proud', who: 'proud', pot: 'proud', soup: 'wipe', poor: 'offer', n_partner: 'offer', grass: 'peer', gone: 'peer', n_kept: 'wrong', keep: 'wrong', n_drawn: 'up', down: 'up', made: 'proud', n_thief: 'proud' };

road({ id: 'toll', region: 'deepwood', at: [AT.x, AT.z], far: 150, build(K) {
  const q = stretch('deepwood', 'main', 167.9, 223.9, 157.1, 173.7).at(25), T = AT, ry = Math.atan2(-q.rz, q.rx), M = K.M(2), at = ([r, u]) => [q.x + q.rx * r + q.ux * u, q.z + q.rz * r + q.uz * u], rel = (p) => { const x = p.x - q.x, z = p.z - q.z; return [x * q.rx + z * q.rz, x * q.ux + z * q.uz]; };
  /* two trestles, of poles lashed at the top: the one the pole turns on and the one its end is laid on */
  const [ax, az] = at([-T.half, 0]), [bx, bz] = at([T.half, 0]), ay = K.y(ax, az), by = K.y(bx, bz), top = Math.max(ay, by, K.y(q.x, q.z)) + T.high;
  const leg = (a, b, r = 0.035) => { const g = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = g.length(), s = 6, side = new THREE.Vector3(0, 0, 1).cross(g).normalize(), other = g.clone().cross(side).normalize(), c = (p, i) => { const w = i / s * Math.PI * 2; return [p[0] + (side.x * Math.cos(w) + other.x * Math.sin(w)) * r, p[1] + (side.y * Math.cos(w) + other.y * Math.sin(w)) * r, p[2] + (side.z * Math.cos(w) + other.z * Math.sin(w)) * r]; }; if (l) for (let i = 0; i < s; i++) M.quad(c(a, i), c(a, i + 1), c(b, i + 1), c(b, i), 0.85, 0.85, 1, 1); };
  for (const [x, y, z, k] of [[ax, ay, az, 1], [bx, by, bz, -1]]) { const h = top - y; M.at(x, y, z, ry).ink(WOOD, SURF.wood, 0.12); for (const s of [-1, 1]) { leg([0.16 * k * s, -0.15, -0.42], [-0.03 * k * s, h + 0.13, 0.1]); leg([-0.14 * k * s, -0.15, 0.42], [0.03 * k * s, h + 0.13, -0.1]); } leg([-0.2, 0.34, -0.27], [0.2, 0.36, -0.27], 0.025); leg([-0.2, 0.34, 0.27], [0.2, 0.32, 0.27], 0.025); M.ink(ROPE, SURF.cloth).box(0, h - 0.085, 0, 0.055, 0.045, 0.055, 0.6); K.Z.circle(x, z, 0.26, y - 1, top - 0.05); }
  /* the box, on a stump of its own: a slot in its lid, a crown on its face that somebody has cut with a knife, and at its back nothing at all */
  const [cx, cz] = at(T.box), cy = K.y(cx, cz), face = Math.atan2(-(q.rx * -0.35 - q.ux), -(q.rz * -0.35 - q.uz)) + Math.PI, bk = [Math.sin(face), Math.cos(face)];   /* `face`: its +z looks to who comes up the road */
  K.Z.box(cx, cz, 0.3, 0.24, face, cy - 1, cy + 1.2);
  M.at(cx, cy, cz, face).ink(DARK, SURF.wood).drum(0, -0.2, 0, 0.25, 0.2, 0.72, 9).ink(PALE, SURF.wood).box(0, 0.54, 0, 0.29, 0.022, 0.2).box(-0.27, 0.78, 0, 0.022, 0.24, 0.2).box(0.27, 0.78, 0, 0.022, 0.24, 0.2).box(-0.17, 1.03, 0, 0.12, 0.022, 0.22).box(0.17, 1.03, 0, 0.12, 0.022, 0.22).box(0, 1.03, 0.14, 0.055, 0.022, 0.08).box(0, 1.03, -0.14, 0.055, 0.022, 0.08);
  K.still(M);
  const front = K.M(3), nailed = K.M(4); front.at(0, 0, 0).ink(PALE, SURF.wood).box(0, 0.78, 0.19, 0.25, 0.22, 0.018).ink(0x2e2219, SURF.plain).box(0, 0.72, 0.21, 0.11, 0.012, 0.003); for (const [x, h] of [[-0.075, 0.1], [0, 0.075], [0.078, 0.115]]) front.tri([x - 0.036, 0.728, 0.212], [x + 0.036, 0.728, 0.212], [x * 1.25, 0.73 + h, 0.212]);
  nailed.at(0, 0, 0).ink(PALE, SURF.wood).box(0, 0.78, -0.19, 0.25, 0.22, 0.018).ink(IRON, SURF.plain); for (const [x, h] of [[-0.2, 0.62], [0.2, 0.62], [-0.2, 0.94], [0.2, 0.94], [0.02, 0.95], [0.05, 0.95]]) nailed.box(x, h, -0.215, 0.012, 0.012, 0.01);
  const face0 = K.live(front, cx, cy, cz, face), back0 = K.live(nailed, cx, cy, cz, face);
  { const [x, z] = at(T.sign), y = K.y(x, z), yaw = Math.atan2(-q.ux - q.rx * 0.3, -q.uz - q.rz * 0.3), W = K.M(5); W.at(x, y, z, yaw).ink(DARK, SURF.wood).box(0, 0.62, -0.02, 0.045, 0.95, 0.04, 0).ink(WOOD, SURF.wood); W.box(0, 1.27, 0.0, 0.47, 0.33, 0.016); K.still(W, 'toll:post'); K.Z.circle(x, z, 0.13, y - 1, y + 1.6); board(K, x, y + 1.27, z, yaw); }
  /* the pole: a young ash with its bark on, thicker where it is tied */
  const B = K.M(6); B.at(0, 0, 0).ink(0x75654c, SURF.wood, 0.1); { const n = 7, s = 7, c = (i, j) => { const u = i / n, w = j / s * Math.PI * 2, r = 0.062 - 0.02 * u; return [-0.45 + u * (T.len + 0.45), Math.cos(w) * r + 0.05 * Math.sin(u * 7) * u, Math.sin(w) * r + 0.04 * Math.sin(u * 5 + 1)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) B.quad(c(i, j), c(i + 1, j), c(i + 1, j + 1), c(i, j + 1)); B.ink(0xb89c6c, SURF.wood); for (let j = 0; j < s; j++) { B.tri(c(n, j), c(n, j + 1), [T.len, 0.02, 0]); B.tri(c(0, j + 1), c(0, j), [-0.45, 0, 0.03]); } }
  B.ink(ROPE, SURF.cloth); for (const x of [-0.06, 0, 0.06]) B.box(x, 0, 0, 0.022, 0.075, 0.075, 0.1); B.ink(WOOD, SURF.wood).box(3.1, 0.11, 0.02, 0.012, 0.09, 0.012, 0.3).box(4.3, 0.08, -0.03, 0.01, 0.07, 0.01, 1);
  const pole = K.live(B, ax, top, az, ry), solid = K.Z.box((ax + bx) / 2, (az + bz) / 2, T.half + 0.2, 0.09, ry, Math.min(ay, by) + 0.5, top + 0.08); let phi = 0, sg = 1, tipH = 0, fallV = 0;   /* how far round, which way, how far its end is off its height, dropping */
  const dirAt = (a, w) => [q.rx * Math.cos(a) + q.ux * Math.sin(a) * w, q.rz * Math.cos(a) + q.uz * Math.sin(a) * w], tip = (l) => { const d = dirAt(phi, sg); return [ax + d[0] * l, az + d[1] * l]; };
  const lay = () => { const d = dirAt(phi, sg); pole.rotation.y = Math.atan2(-d[1], d[0]); pole.rotation.z = Math.asin(clamp(tipH / T.len, -0.5, 0.5)); solid.dead = phi > 0.02; };
  const down = () => { const [x, z] = tip(T.len); return K.y(x, z) + 0.05 - top; };   /* where its end lies when it lies in the grass */
  /* what has been paid, behind the box, where it fell: a heap, or the few left of one */
  const heapAt = (s) => [cx - bk[0] * 0.62 * s, cz - bk[1] * 0.62 * s], [hx, hz] = heapAt(1), hy = K.y(hx, hz), H = K.M(7), R = rng('rs:toll');
  for (let i = 0; i < 90; i++) { const a = R.range(0, 6.28), r = Math.sqrt(R()) * 0.42, k = 1 - r / 0.42; H.at(Math.cos(a) * r, 0.02 + k * 0.17 * R(), Math.sin(a) * r, R.range(0, 6)).ink(GOLD[i % 3], SURF.plain).drum(0, 0, 0, 0.03, 0.03, 0.009, 7); }
  H.at(0, 0, 0).ink(0xb48a2c, SURF.plain).drum(0, -0.05, 0, 0.26, 0.05, 0.12, 9); const few = K.M(8); few.ink(0xd9b95a, SURF.plain); for (let i = 0; i < 9; i++) few.at(R.range(-0.22, 0.22), 0.015, R.range(-0.2, 0.2)).drum(0, 0, 0, 0.03, 0.03, 0.01, 7);
  const heap = [K.live(H, hx, hy, hz), K.live(few, hx, hy, hz)], C = K.M(9); C.ink(0xe2bf55, SURF.plain).drum(0, 0, 0, 0.035, 0.035, 0.01, 8); const coin = K.live(C, hx, hy, hz); coin.visible = false; let clink = -9, gave = -9;
  const mended = () => K.is('how') === 'friend' && K.is('day') !== S.w.day, show = () => { const m = mended(), c = K.is('coins'), [x, z] = heapAt(m ? -1 : 1), y = K.y(x, z); face0.visible = !m; back0.visible = m; heap[0].visible = !m && (!c || c === 'back'); heap[1].visible = !heap[0].visible && (m || c === 'half' || !!K.is('how')); for (const h of heap) h.position.set(x, y, z); };

  /* ---- him */
  const f = new Folk('toll:man', { x: ax, z: az, yaw: 0, name: 'The Toll Officer', title: 'Of the Crown, he says' }); f.K = K; f.zone = 'deepwood'; f.talkId = 'toll'; G.folk.push(f); G.actors.push(f); const worn = dress(f);
  let step = null, todo = [], armedT = 0, hands = 0, peer = 0, last = null, rounds = 0, quiet = 0, wasFor = null, later = [], greeted = null, moved = false, bushed = false, aim = null; const _h = new THREE.Vector3();
  const bark = (s, v = 0.6) => { G.emit('note', '“' + s + '”'); K.say('seaship_hail', f.pos.x, f.pos.y + 1.6, f.pos.z, v); quiet = 3.2; };
  const act = (k) => { if (k === 'clink') clink = G.t; else if (k === 'halves') { K.set('coins', 'half'); earn(TOLL.heap / 2); show(); } else if (k === 'gave') { K.set('coins', 'back'); gave = G.t; show(); } else if (k === 'look') peer = 1; else todo.push(k); };
  TALK.toll = tollTalk({ is: K.is, set: K.set, act, how: (k) => { K.set('how', k); K.set('day', S.w.day); K.set('hello', S.w.day); } });
  const today = () => K.is('day') === S.w.day, how = () => K.is('how'), ran = () => today() && (how() === 'caught' || how() === 'drawn'), opened = () => K.is('open') === S.w.day;
  const patrol = () => { if (G.patrolOff) return false; const P = patrolAt('deepwood', S.w.day, G.sky.hour); return Math.hypot(P.x - q.x, P.z - q.z) < 42; };
  const want = () => { const h = G.sky.hour; return h < T.from || h >= T.to || counts() ? 'away' : ran() ? 'run' : patrol() ? 'bush' : 'post'; }, spotOf = { away: T.away, run: T.run, bush: T.bush, post: T.post };
  const isOpen = () => phi > T.swing - 0.02, open = () => opened() || moved === S.w.day || ((w) => w === 'away' || w === 'bush')(want());
  const known = () => K.is('perkin'), name = () => { f.name = known() ? 'Perkin' : 'The Toll Officer'; f.title = known() ? 'Not of the Crown at all' : 'Of the Crown, he says'; };
  const put = (r) => { const [x, z] = at(r); f.pos.set(x, K.y(x, z), z); f.vel.set(0, 0, 0); };
  const stop = waylay({ npc: f, talk: 'toll', when: () => { if (K.is('met') || step || f.zone !== 'deepwood' || want() !== 'post') return false; const [r, u] = rel(G.player.pos); return Math.abs(r) < T.wide && Math.abs(u) < 12; }, call(from) { bark(from === 'horse' ? 'Halt! You, on the horse! Halt a little!' : 'You there! Halt!', 0.8); aim = from === 'foot'; } });
  K.spot({ id: 'heap', x: hx, z: hz, y: hy, r: 1.15, label: 'Take the coins', when: () => !K.is('coins') && !mended() && G.t - clink > 1.2, act() { K.set('coins', 'taken'); earn(TOLL.heap); show(); if (f.zone && want() === 'post') later.push([G.t + 1.3, 'Have you found something? Is it nice?']); } });
  K.spot({ id: 'pole', x: at([1.5, 0])[0], z: at([1.5, 0])[1], y: by, r: 2, label: 'Move the pole aside', when: () => ran() && phi < 0.02 && !step, act() { moved = S.w.day; sg = rel(G.player.pos)[1] > 0 ? -1 : 1; step = { self: true, to: T.swing }; K.say('timber_groan', bx, top, bz, 0.4); } });

  /* the pole's end carried round: he takes hold of it, walks it, and lets it drop */
  const poleTick = (dt) => {
    if (step) { const goal = step.to; phi += clamp(goal - phi, -dt * 0.42, dt * 0.42); tipH = damp(tipH, step.self && Math.abs(goal - phi) < 0.25 ? down() : 0.04, 6, dt); if (Math.abs(goal - phi) < 1e-3) { phi = goal; step = null; fallV = 0; if (phi < 0.02) { tipH = 0; K.say('bar_drawn', bx, top, bz, 0.7); } } }
    else if (phi > 0.02) { const d = down(); if (tipH > d) { fallV += 9 * dt; tipH = Math.max(d, tipH - fallV * dt); if (tipH === d && fallV > 1) { const [x, z] = tip(T.len); K.say('body_land', x, top + d, z, 0.5); fallV = 0; } } else tipH = d; }
    lay();
  };
  const walk = (x, z, v, dt) => { const dx = x - f.pos.x, dz = z - f.pos.z, l = Math.hypot(dx, dz); if (l < 0.18) { f.vel.x = damp(f.vel.x, 0, 14, dt); f.vel.z = damp(f.vel.z, 0, 14, dt); return true; } f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 8, dt); const k = Math.min(v, l * 4 + 0.3); f.vel.x = damp(f.vel.x, dx / l * k, 9, dt); f.vel.z = damp(f.vel.z, dz / l * k, 9, dt); return false; };
  f.sits = (dt, d) => {
    const p = G.player, talking = Talk.id === 'toll' && Talk.npc === f, w = want(), [pr, pu] = rel(p.pos), s = f.st; let g = null, sneak = false, look = d < 14 && !p.dead ? p.headPos(_h) : null, still = true, back = 0;
    if (hands > 0) { hands -= dt; g = HAND.up; f.yaw = dampAngle(f.yaw, f.yawTo(p), 8, dt); if (hands <= 0 && how() === 'drawn' && today()) bark('It is a pot! It is only a pot!', 0.8); }
    else if (talking) { const n = Talk.nid, box = n === 'grass' || n === 'gone'; f.yaw = dampAngle(f.yaw, box ? toward(f.pos.x, f.pos.z, cx, cz) : f.yawTo(p), 6, dt); g = HAND[AS[n]] || 'talk'; if (box) look = null; back = d < 1.75 ? 1.1 : 0; }
    else if (step && !step.self) { const [x, z] = tip(T.len - 1.3), v = dirAt(phi + Math.PI / 2, sg), m = step.to > phi ? 1 : -1, nx = x - v[0] * m * 0.34, nz = z - v[1] * m * 0.34; f.vel.set((nx - f.pos.x) / Math.max(dt, 1e-3), 0, (nz - f.pos.z) / Math.max(dt, 1e-3)); const l = Math.hypot(f.vel.x, f.vel.z); if (l > 3) f.vel.multiplyScalar(3 / l); f.pos.x += f.vel.x * dt; f.pos.z += f.vel.z * dt; f.pos.y = K.y(f.pos.x, f.pos.z); f.yaw = dampAngle(f.yaw, Math.atan2(-v[0] * m, -v[1] * m), 8, dt); g = HAND.carry; still = false; look = null; }
    else if (stop.called()) {   /* out into the road, to stand before you; on his own side of the pole if you are on the other */
      const side = pu > 0 && !isOpen() ? -0.75 : clamp(pu + (pu < 0 ? 2.3 : -2.3), -7, 7); if (walk(...at([clamp(pr, -1.6, 1.6), side]), 2.6, dt)) f.yaw = dampAngle(f.yaw, f.yawTo(p), 8, dt); if (d < 5) g = HAND.halt;
    } else if (w !== 'run' && open() !== isOpen() && phi === (isOpen() ? T.swing : 0)) {   /* the pole wants moving: he goes and takes hold of its end */
      if (!isOpen()) sg = f.pos ? (rel(f.pos)[1] > 0 ? -1 : 1) : 1; const [x, z] = tip(T.len - 1.3), v = dirAt(phi + Math.PI / 2, sg), m = isOpen() ? -1 : 1;
      if (walk(x - v[0] * m * 0.36, z - v[1] * m * 0.36, w === 'bush' ? 3 : 1.7, dt) || Math.hypot(x - f.pos.x, z - f.pos.z) < 0.6) { step = { to: isOpen() ? 0 : T.swing }; K.say('rope_creak', ax, top, az, 0.6); }
    } else {
      const to = at(spotOf[w]), there = walk(...to, w === 'run' ? 5.8 : w === 'bush' ? 3.6 : 1.5, dt), b = w === 'run' || w === 'bush';
      if (there) { if (b) { sneak = true; g = HAND.bush; look = null; } else if (d < 9) f.yaw = dampAngle(f.yaw, f.yawTo(p), 3, dt); else f.yaw = dampAngle(f.yaw, Math.atan2(q.ux, q.uz), 2, dt); }
      if (there && b && d < (w === 'run' ? 5 : 16) && !bushed) { bushed = true; bark(w === 'run' ? 'There is nobody here.' : 'Not a word. I am a bush.', 0.25); } if (!b) bushed = false;
      if (w === 'away' && (there || d > 70)) f.zone = null;
    }
    f.mute = !(w === 'post' && !step && hands <= 0 && !stop.called());
    if (hands > 0 || talking) { const l = d || 1; f.vel.x = damp(f.vel.x, (f.pos.x - p.pos.x) / l * back, 8, dt); f.vel.z = damp(f.vel.z, (f.pos.z - p.pos.z) / l * back, 8, dt); } if (still) f.physics(dt);   /* (a pace back, from one he has walked right up to) */
    if (d < 0.75 && !p.dead) { const k = (0.75 - d) / (d || 1); p.pos.x += (p.pos.x - f.pos.x) * k; p.pos.z += (p.pos.z - f.pos.z) * k; }
    worn.soup.visible = talking && (Talk.nid === 'pot' || Talk.nid === 'soup');
    Object.assign(s, { x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw, vx: f.vel.x, vz: f.vel.z, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, sneak, gesture: g, look }); f.anim.update(dt, s);
  };
  G.on('talkClose', () => { if (f.zone) name(); });
  const T2 = {
    q, f, box: [cx, cz], heap: [hx, hz], open: isOpen, stop, want, solid, rel, at,
    sync() { step = null; todo = []; later = []; hands = 0; peer = 0; clink = gave = -9; last = null; rounds = 0; greeted = null; moved = false; bushed = false; stop.reset(); const w = want(); f.zone = w === 'away' ? null : 'deepwood'; if (w === 'away') f.rig.root.visible = false; put(spotOf[w]); f.yaw = Math.atan2(q.ux, q.uz); sg = 1; phi = open() && !ran() ? T.swing : 0; tipH = phi ? down() : 0; lay(); coin.visible = false; show(); name(); wasFor = S.w.day; },
    tick(dt, d) {
      const p = G.player, [pr, pu] = rel(p.pos), w = want(); if (wasFor !== S.w.day) { wasFor = S.w.day; show(); rounds = 0; greeted = null; if (d > 40) this.sync(); }
      if (!f.zone && w !== 'away') { f.zone = 'deepwood'; put(d > 60 ? spotOf[w] : T.away); f.yaw = Math.atan2(q.ux, q.uz); } if (!f.zone) { f.rig.root.visible = false; if (!open() || !isOpen()) { phi = T.swing; tipH = down(); } }
      const here = f.zone && w === 'post', fd = f.zone ? f.dist(p) : 1e9; quiet -= dt;
      for (const l of later) if (l[0] <= G.t && quiet <= 0) { l[0] = 1e9; if (f.zone && fd < 40) bark(l[1]); } later = later.filter((l) => l[0] < 1e8);
      if (!Talk.id) {
        while (todo.length) { const k = todo.shift(); if (k === 'open') { K.set('open', S.w.day); } }
        /* a blade drawn on him, or swung by him: he gives up at once */
        const threat = here && fd < 9 && p.armed && G.control && !p.dead && !G.foes.some((e) => !e.dead && e.ai === 'fight' && e.dist(p) < 22) && (p.act && p.act.def && p.act.def.hit ? fd < 5 : Math.abs(angDelta(p.yaw, toward(p.pos.x, p.pos.z, f.pos.x, f.pos.z))) < 0.7);
        armedT = threat ? armedT + dt : 0; if (armedT > 0.35 && hands <= 0 && !step) { hands = 1.5; armedT = -4; if (!how() || (how() === 'refused' && today())) { stop.reset(); K.set('met'); K.set('how', 'drawn'); K.set('day', S.w.day); } }
        if (here && hands <= 0) stop.tick(dt); else stop.reset();
        /* the morning after: he knows you, says so, and has the pole out of your way */
        if (here && how() && !today() && K.is('open') !== S.w.day && greeted !== S.w.day && fd < 10 && p.mode !== 'talk') { greeted = S.w.day; bark({ paid: 'It is my customer!', kept: 'Friend of the Crown, coming through!', partner: 'Partner!', friend: 'You! I have mended it!', thief: 'Halt! Have you seen a thief?', caught: 'It is free! It is all free!', refused: 'Two gold! It is two gold now!', owes: 'You have my gold!', drawn: 'Free! It is free for you!' }[how()]); if (how() !== 'refused') K.set('open', S.w.day); }
        /* round by the field, or over the top */
        if (here && last !== null && Math.sign(pu) !== Math.sign(last) && phi < 0.02 && Math.abs(pr) < 40 && Math.abs(pu) < 4) { if (Math.abs(pr) < T.half) { if (rounds < 3) { bark('Not over it! It is not that sort of pole!'); rounds = 3; } } else if (rounds < 1) { rounds = 1; if (today() && how() === 'refused') { bark('I am shouting! This is me, shouting!'); } else { bark('That is not the road! The road is here, where I am!'); later.push([G.t + 4.2, 'I am shouting! This is me, shouting!']); } } }
        last = Math.abs(pu) > 0.05 ? pu : last;
      }
      poleTick(dt);
      /* the coin: out of the box's open side and down onto the rest */
      const u = G.t - clink, sd = mended() ? -1 : 1, [x, z] = heapAt(sd), y = K.y(x, z); coin.visible = u > 0 && u < 0.75; if (coin.visible) { const k = Math.min(1, u / 0.5); coin.position.set(x + bk[0] * 0.5 * sd * (1 - k), y + 0.06 + 0.6 * (1 - k * k), z + bk[1] * 0.5 * sd * (1 - k)); coin.rotation.x = u * 19; }
      if (u > 0.5 && u - dt <= 0.5) { K.say('coin', x, y, z, 0.9); K.burst(x, y + 0.15, z, [1.6, 1.25, 0.5], 7, 1.3, 0.035); show(); }
    },
  };
  return T2;
} });
