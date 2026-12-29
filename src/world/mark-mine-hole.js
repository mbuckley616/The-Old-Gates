/* global THREE */
/* The hole at the bottom of the iron mine, and how it was shut (Session 4053). His note, 29 Dec 2026: "There's also undead at the bottom of the cave here, with an open passageway? Shouldn't that be sealed
   somehow?" The miners broke through by accident, somebody was in there, and they shut it in one night with the biggest timber they had: logs on end to either side and laid over the top, iron across them, props
   wedged against that, a tub of stones pushed up to it, and in the middle, because one of them was still inside, a leaf of planks with one great bar. A lamp is left burning before it and nobody works in sight of it.
     THE BAR turns on a bolt at its left end. It takes both hands and `LIFT` seconds, and a blow lets it fall back. From behind it is reached through a gap in the planks, which takes longer: so whoever comes
   in by the hill meets the dead first and the bar last, and nobody is shut in from either side (the hill's door, the cage and the bar are three ways).
     SHUTTING it is offered from both sides, in the middle of a fight too, unless somebody is standing in the way of it.
     THE DEAD do not come past the hole, open or shut (`keepIn`): they give up at its mouth and go home, mending, as any do that are drawn too far.
   Whether it stands open is the world's flag `mark:mine:hole`. While it is shut and one of them is on his feet, something leans on it now and then: one push, never the three knocks that mean a stone */
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { BANDS } from '../actors/band.js';
import { Mesher, SURF } from './kit.js';
import { clamp, lerp, smooth } from '../core/util.js';
import * as P from './mark-mine-plan.js';
import './mark-mine-sounds.js';

const Y = P.FOOT, Z0 = -25.05, HINGE = -0.8, WIDE = 1.6, FLAG = P.ID + ':hole', WOOD = [0x3d332a, 0x322a22, 0x463b30], LEAF = [0x8a745c, 0x766350, 0x9a8268] /* (what moves is not lit by the lamps the rest was laid under, so its wood is paler to match) */, IRON = 0x34343a;
export const HOLE = { flag: FLAG, z: Z0, lift: [2.2, 3.4], turn: 1.3, out: [0.5, -24.42], in: [0.35, -25.72], back: [0.75, -22.95], every: [11, 27], near: 17, stay: -25.7 };
const heard = (n, x, y, z, vol = 1, pitch = 1) => G.sound && G.sound.play(n, { at: { x, y, z }, vol, pitch });
export const Hole = { k: 0, bar: 0, on: null, leaf: null, beam: null, solid: [], next: 9, jolt: 0, pushes: 0 };
export const isOpen = () => !!S.w.flags[FLAG];

/* what never moves, laid with the rest of the mine's timber (mark-mine-hall.js) */
export function shutters(W, zone, bar, tub) {
  const log = (x, y0, y1, r, i) => bar(W, [x, y0, Z0 + 0.03 * (i % 2)], [x, y1, Z0 + 0.03 * (i % 2)], r, WOOD[i % 3]); let i = 0;
  for (const x of [-2.42, -2.03, -1.64, -1.22]) { log(x, Y - 0.3, Y + 3.45 + 0.14 * (i % 3), 0.2, i++); log(-x, Y - 0.3, Y + 3.5 - 0.12 * (i % 3), 0.2, i++); }
  for (const y of [2.42, 2.81, 3.2]) bar(W, [-2.5, Y + y, Z0 - 0.02], [2.5, Y + y + 0.05 * (i++ % 2), Z0 - 0.02], 0.2, WOOD[i % 3]);
  bar(W, [-1.7, Y + 3.6, Z0 - 0.04], [1.7, Y + 3.62, Z0 - 0.04], 0.21, WOOD[1]); /* (the crown of the arch, where light showed over the others: Session 4092) */
  for (const s of [-1, 1]) log(s * 0.93, Y - 0.2, Y + 2.4, 0.12, i++);
  /* and whatever else there was, nailed on as it came to hand */
  for (const [x0, y0, x1, y1, z] of [[-2.7, 1.0, -0.95, 1.5, 0.27], [-2.6, 3.45, 0.7, 2.5, 0.27], [2.75, 2.2, 1.0, 1.35, 0.27], [2.6, 3.0, -0.4, 3.42, 0.31], [2.7, 0.55, 1.05, 0.9, 0.27]]) bar(W, [x0, Y + y0, Z0 + z], [x1, Y + y1, Z0 + z], 0.075, WOOD[i++ % 3]);
  /* iron across, its bolts, and the two hooks the bar lies in */
  for (const s of [-1, 1]) for (const y of [0.45, 1.75, 2.62]) { W.ink(IRON, SURF.plain, 0.05).box(s * 1.72, Y + y, Z0 + 0.23, 0.82, 0.07, 0.022); for (let j = 0; j < 4; j++) W.box(s * (1.05 + j * 0.45), Y + y, Z0 + 0.26, 0.035, 0.035, 0.02); }
  W.ink(IRON, SURF.plain, 0.05).box(1.22, Y + 1.02, Z0 + 0.36, 0.07, 0.03, 0.16); W.box(1.22, Y + 1.1, Z0 + 0.51, 0.07, 0.11, 0.025); W.box(-1.22, Y + 1.15, Z0 + 0.3, 0.1, 0.12, 0.03);
  /* wedged: two long props on this side and the tub, and wedges under their feet */
  for (const [x, z, y] of [[-2.05, -22.7, 2.3], [1.75, -22.2, 2.62]]) { bar(W, [x, Y + 0.05, z], [x * 0.98, Y + y, Z0 + 0.3], 0.15, WOOD[1]); W.ink(WOOD[2], SURF.wood, 0.1).box(x, Y + 0.09, z + 0.2, 0.2, 0.1, 0.16); zone.box(x, (z + Z0 + 0.3) / 2 + 0.25, 0.16, (z - Z0 - 0.3) / 2 - 0.1, 0, Y - 1, Y + 1.9); }
  tub(W, zone, 1.98, -24.1, Y, 0.06, true); tub(W, zone, 3.45, -23.9, Y, 1.35, true);
  for (const s of [-1, 1]) zone.box(s * 1.7, Z0 - 0.12, 0.88, 0.42, 0, Y - 1, Y + 6); zone.box(0, Z0, 2.5, 0.25, 0, Y + 2.24, Y + 6);
}
/* and what does: the leaf, on its hinge, and the bar, on its bolt */
export function* leaf(g, zone) {
  const M = new Mesher(4061), B = new Mesher(4062), h = 2.14; for (let i = 0; i < 4; i++) M.ink(LEAF[(i + 1) % 3], SURF.wood, 0.1).box(0.2 + i * 0.4, 0.05 + h / 2, 0.02 * (i % 2), 0.17, h / 2, 0.075); /* (a hand goes between two of them) */
  for (const y of [0.4, 1.72]) { M.ink(LEAF[1], SURF.wood, 0.08).box(WIDE / 2, y, 0.12, 0.76, 0.1, 0.05); M.ink(0x5a5a62, SURF.plain, 0.05).box(0.55, y, 0.18, 0.55, 0.045, 0.014); } M.ink(0x5a5a62, SURF.plain, 0.05).box(1.42, 1.38, 0.13, 0.03, 0.14, 0.05);
  B.ink(LEAF[2], SURF.wood, 0.1).box(1.24, 0, 0, 1.36, 0.105, 0.085); for (const x of [0, 1.0, 2.3]) B.ink(0x5a5a62, SURF.plain, 0.05).box(x, 0, 0, 0.06, 0.118, 0.098);
  const put = (M2, name, x, y, z) => { const m = M2.mesh(name), G1 = new THREE.Group(); G1.position.set(x, y, z); G1.add(m); g.add(G1); return G1; }; Hole.leaf = put(M, 'mark:mine:leaf', HINGE, Y, Z0 + 0.02); Hole.beam = put(B, 'mark:mine:bar', -1.22, Y + 1.16, Z0 + 0.4);
  Hole.solid = [zone.box(0, Z0, WIDE / 2, 0.13, 0, Y - 1, Y + 2.3), zone.box(HINGE - 0.08, Z0 + WIDE / 2, 0.1, WIDE / 2, 0, Y - 1, Y + 2.2)]; still(); yield;
}
/* as the world has it, with nothing on the way: a load, a jump, the room made */
export function still() { const p = G.player; if (Hole.on && p) let_(p); Hole.on = null; Hole.k = Hole.bar = isOpen() ? 1 : 0; Hole.jolt = 0; pose(); }
function pose() {
  const H = Hole; if (!H.leaf) return; const j = H.jolt > 0 ? Math.sin(H.jolt * 40) * H.jolt * 0.05 : 0; H.leaf.rotation.y = -1.62 * H.k - Math.abs(j) * 0.35; H.beam.rotation.z = 1.72 * smooth(0, 1, H.bar) + j * 0.1; H.beam.position.z = Z0 + 0.4 + Math.abs(j) * 0.3;
  H.solid[0].dead = H.k > 0.5; H.solid[1].dead = H.k < 0.75;
}
const let_ = (p) => { p.rapt = false; if (p.pose === hands) p.pose = null; };
const hands = (Q) => { const o = Hole.on, a = o && o.inside ? 0.06 : 0, k = Hole.bar; Q.rw = Q.lw = 1; Q.rh.set(0.2 - a, 1.02 + 0.55 * k, -0.42 - a); Q.lh.set(-0.16 + a, 1.0 + 0.62 * k, -0.42 - a); Q.rd.set(0, 0.5, -1); Q.ld && Q.ld.set(0, 0.5, -1); Q.lean = 0.16 * (1 - k); };
/* somebody in the way of the leaf, or of its frame */
const inWay = () => G.foes.some((e) => e.zone === P.ID && !e.dead && Math.abs(e.pos.y - Y) < 2 && Math.abs(e.pos.x) < 1.6 && e.pos.z > Z0 - 0.9 && e.pos.z < Z0 + 2);
const inside = (p) => p.pos.z < Z0;
function begin(open) {
  const p = G.player, i = inside(p); if (Hole.on) return; if (!open && inWay()) { G.emit('note', 'Something is in the way of it.'); return; }
  Hole.on = { open, inside: i, t: 0, hp: p.hp, from: [p.pos.x, p.pos.z] }; p.rapt = true; p.armed = false; p.vel.x = p.vel.z = 0; p.pose = hands; if (open) heard('mm_bar', 0, Y + 1.1, Z0, 0.8);
}
function done(p) { let_(p); Hole.on = null; pose(); }
function work(p, dt) {
  const H = Hole, o = H.on, L = HOLE.lift[o.inside ? 1 : 0], near = o.inside ? HOLE.in : HOLE.out, face = o.inside ? Math.PI : 0; o.t += dt; p.yaw = face; const go = (a, b, k) => { p.pos.x = lerp(a[0], b[0], k); p.pos.z = lerp(a[1], b[1], k); };
  if (p.dead || !p.rapt || G.zone !== P.ID) { H.bar = H.k = isOpen() ? 1 : 0; done(p); return; }
  if (o.open) {
    if (o.t < L) { go(o.from, near, smooth(0, 0.35, o.t)); H.bar = smooth(0.35, L, o.t); if (p.hp < o.hp - 0.01) { H.bar = 0; heard('mm_bar_down', 0, Y + 1.1, Z0, 0.9); G.emit('note', 'The bar fell back.'); done(p); return; } o.hp = p.hp; }
    else { H.bar = 1; if (!o.rang) { o.rang = true; setFlag(FLAG, true); heard('mm_leaf', 0, Y + 1, Z0, 0.9); } const k = clamp((o.t - L) / HOLE.turn, 0, 1); H.k = smooth(0, 1, k); if (!o.inside) go(near, HOLE.back, smooth(0, 0.55, k)); if (k >= 1) done(p); }
  } else {
    /* pulled to, from whichever side one is on, and the bar let down */
    const k = clamp(o.t / 0.8, 0, 1), to = o.inside ? HOLE.in : [0.75, -23.2]; go(o.from, to, smooth(0, 0.4, o.t)); H.k = 1 - smooth(0, 1, k); if (k >= 1 && !o.rang) { o.rang = true; setFlag(FLAG, false); heard('mm_leaf', 0, Y + 1, Z0, 0.7); }
    if (k >= 1) { H.bar = 1 - clamp((o.t - 0.9) / 0.45, 0, 1); if (H.bar <= 0) { heard('mm_bar_down', 0, Y + 1.1, Z0, 1); done(p); } }
  }
  pose();
}
const theirs = (e) => e.row && typeof e.row.id === 'string' && e.row.id.startsWith('mark:mine:old:');
const lost = (p) => p.zone === P.ID && p.pos.z > HOLE.stay + 1.2;   /* a group lets its leashes out as it is roused (actors/band.js), so the three are told as a group that one past the hole is lost to them */
function keepIn() { for (const n in BANDS) if (n.startsWith('gang:mark:mine:old')) BANDS[n].lost = lost; for (const e of G.foes) if (theirs(e)) e.leash = Math.hypot(e.home.x, e.home.z - HOLE.stay); }
export function runHole(p, dt) {
  const H = Hole; if (!H.leaf) return; keepIn(); if (H.on) { work(p, dt); return; } if (H.k !== (isOpen() ? 1 : 0)) still();
  if (H.jolt > 0) { H.jolt = Math.max(0, H.jolt - dt * 2.2); pose(); }
  if (isOpen() || inside(p) || Math.hypot(p.pos.x, p.pos.z - Z0) > HOLE.near || p.pos.y > Y + 4 || !G.foes.some((e) => theirs(e) && !e.dead)) return;
  if ((H.next -= dt) > 0) return; H.next = HOLE.every[0] + Math.random() * (HOLE.every[1] - HOLE.every[0]); H.pushes++; if (Math.random() < 0.6) { H.jolt = 1; heard('mm_push', 0, Y + 1.2, Z0 - 0.5, 0.9); if (G.fx) for (let i = 0; i < 9; i++) G.fx.soft.emit((Math.random() - 0.5) * 3, Y + 2.3, Z0 + 0.3, 0, -0.5, 0.15, 0.9, 0.09, 0.45, 0.43, 0.4, 0.4, 0.3, 0.6, 0.5); } else heard('mm_nails', 0.3, Y + 1.0, Z0 - 0.4, 0.8);
}
const spot = (id, z, r, label, when, act) => ({ id: P.ID + ':hole:' + id, zone: P.ID, x: 0.35, z, y: Y, r, label, door: true, when, act });
export const holeDoors = () => [
  spot('lift', HOLE.out[1], 1.5, 'Lift the bar (it takes both hands)', () => !isOpen() && !Hole.on && !inside(G.player), () => begin(true)),
  spot('reach', HOLE.in[1], 1.5, 'Reach through and lift the bar (it takes both hands)', () => !isOpen() && !Hole.on && inside(G.player), () => begin(true)),
  spot('shut', -23.3, 1.5, 'Shut it and drop the bar', () => isOpen() && !Hole.on && !inside(G.player), () => begin(false)),
  spot('pull', -26.0, 1.4, 'Pull it to and drop the bar', () => isOpen() && !Hole.on && inside(G.player), () => begin(false)),
];
