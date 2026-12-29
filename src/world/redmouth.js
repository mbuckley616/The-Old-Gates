/* global THREE */
// Redmouth: the hamlet on the bay, its one rope and what the rope is given to (Session 3486; docs/story/the-hamlet.md,
// his A on the writers' card of 23 Dec 2026, "One rope, two families"). This is that page's "What it costs" without the
// talk: the hamlet's name, five people as bodies, the broken lift, the big boat on the shore, the coil of rope in the
// wreck's hold, and the two states the hamlet is left in. No line is spoken, nothing is written in the journal and no
// quest is begun: a player who finds the rope can do the job by hand.
//
//   the name     Redmouth, shown as a place's name is on coming in (`REDMOUTH`, read by game/play.js).
//   the lift     the old road's pasture hangs 58 m over open water 360 m east of the hamlet, and there is no cliff
//                under it: so the lift is a ropeway. Its foot is a timber stage on the shore south of the jetty with a
//                pair of sheer legs leaning out over it and a winding drum between their feet; its head is a stile over
//                the pasture's wall with a davit, beside the hoist the goats came up by. Broken, the basket lies on
//                its side on the stage and a frayed end hangs from the sheers. Rigged, the basket rides a round read
//                off the hour (`ROUND`, one hour of the clock, a hundred seconds): it waits at the foot, is hauled up
//                under the sheers, rides the rope to the road, waits there, and comes down again. One who is standing
//                in it when it leaves is held in it until it is set down: there is no falling out, and no key to
//                press. You walk in and you walk out.
//   the boat     twice the others' size, hauled up on skids south of the lift, its mast bare, with no yard and no
//                stays. Rigged, it is gone from the shore and sails the bay on a round of its own among `Boats`.
//   the rope     a great coil of new rope in the wreck's hold (world/wreck.js), taken by hand: `redmouth_rope`, a
//                quest thing. With it in the pack the lift's foot and the boat each offer the job.
//   the choice   `rig(which)`: the named action. It takes the rope and sets the world's flag `redmouth` to 'lift' or
//                'boat', once, and nothing sets it back. Everything here is drawn from that flag each frame, so a
//                save, a jump-in or another world shows what it holds.
//   the five     a goatherd with a crook by the lift's foot, a boat owner in oilskins at the big boat, his daughter
//                between the two doors, the net shed's keeper at her nets, a boy who runs the jetty. Bodies with a
//                day read off the hour and a nod, as the townsfolk are (actors/folk.js): no name shown, no line.
//                The two who stood on this shore looking up at the road (world/oldroad.js) are stood down: the
//                goatherd is the one of them who mattered.
//
// Since Session 3524 (Michael, 24 Dec 2026: the lift should not cheapen the climb to the old road) the lift's side is a
// job, and what is said of the lift above is where it ends, not where the rope alone takes it. The old line was cut at
// the top: until a new one is tied there the basket hangs where it was left, on the davit at the head, and a frayed end
// hangs at each end. Giving the rope to the lift lays it on the stage and Marren Hob, the goatherd, asks you to carry
// it up, since you are going up anyway (her one conversation: `TALK.goatherd`, game/quests.js; drafts he has seen).
// You go up as everyone does; at the top stage you tie the line on (`Tie the line on`, a few seconds of the hands);
// the basket's first ride is you coming down in it, or you glide or climb down; back at the foot she pays (`PAY`) and
// from then the basket rides its round, and the five lift a hand as you come up. The states and their named changes
// are game/liftjob.js's. The boat's side is as it was: the lift then hangs cut for good and she never asks.
//
// Since Session 3535 (Michael's *Not right* on the job, 24 Dec 2026: he flew down and "half expected the rope to be in
// my hand", and "could not figure out how to trigger the bucket to ride back up") two things above are no longer so.
// The line comes down in your hand: tied at the top it is drawn from the davit to you, sagging, as you walk, jump or
// glide down (drawn only; never solid), and you make it fast yourself at the winding drum on the foot's stage. That
// makes the lift work; her pay comes after, when you speak to her. And the basket keeps no round: each landing has one
// prompt, offered from anywhere on it, "Ride the basket up" or "Ride the basket down", or "Call the basket" if it is
// at the other end; a ride is 16 seconds.
// Crown crates stand about as doorsteps and benches: a crate with the Crown's mark, the crimson field and gilt pale of
// the banners at the North Door (world/build.js). Where everything stands, every size and every hour are first guesses,
// and the words on the three prompts are plain drafts.
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { Zones } from './collide.js';
import { HAMLET, jettyAt } from './layout.js';
import { boat, sail, boatLoop, Boats, HULL, netting } from './hamlet.js';
import { WRECK, wreckAt } from './wreck.js';
import { ROAD, PASTURE, roadAt, ROAD_YAW } from './oldroad.js';
import { rng, dampAngle } from '../core/util.js';
import { G, say } from '../game/ctx.js';
import { count, flag } from '../game/state.js';
import { ROPE, FLAG, TAKEN, JOB, job, works, inHand, basketEnd, takeRope, rig, tie, drop, takeUp, fasten, send } from '../game/liftjob.js';
import { buildHuman } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610) */
import { HumanAnim } from '../actors/anim.js';

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
export const REDMOUTH = { x: 290, z: 350, r: 62, name: 'Redmouth' };
export { ROPE, FLAG, TAKEN, JOB, takeRope, rig };   /* the rope's named changes are game/liftjob.js's (Session 3524) */
/* game/play.js reads `REDMOUTH` as it loads, so its `startTalk` is fetched once everything has: never at this file's head */
let startTalk = null; import('../game/play.js').then((m) => { startTalk = m.startTalk; });

/* The lift. `foot`: where the basket stands on the stage; `stage`: the stage's middle and half sizes; `sheer`: how tall
   the sheer legs' head is over the stage; `haul`: how far the basket is hauled up off the stage before it rides;
   `sling`: from the basket's floor to the block on the rope; `sag`: how far the rope hangs under a straight line at
   its middle with the basket on it. `top`: the head, in the old road's frame (s along it, v across): the stile's
   steps and stage, and where the basket hangs beside it */
export const LIFT = {
  foot: { x: 299.5, z: 381.5 }, stage: { x: 299, z: 379.8, hx: 3, hz: 3.6 }, sheer: 7.3, haul: 4, sling: 2.6, sag: 6, r: 0.8, rim: 1,
  top: { s0: 131, s1: 132.4, v0: 4.4, v1: 10.9, up: 1.2, bs: 133.25, bv: 10.1 },
};
/* The basket's rides (Session 3535; asked for at a landing, never by the hour): `haul` seconds off or onto the foot's
   stage and `rope` on the rope, 16 for the whole height where the round took 32 (28 and 4); `tie`: how long a knot
   takes; `board`: how fast one walks into it, m a second; `reach`: how far from the top anchor the line in the hand pays
   out before it is let go, m (the hamlet is 360 off) */
export const RIDE = { haul: 2, rope: 14, tie: 2.4, board: 2.4, reach: 700 };
/* The big boat: where it lies on the shore (its middle, its bow up the beach) and its round when it sails. `len` is the
   length the others' shape is made at, and `k` what it is scaled by */
export const BIG = {
  x: 301, z: 394, yaw: Math.PI / 2 + 0.1, len: 8, k: 2, band: 0x7a2e22,
  sail: { id: 'boat:big', len: 8, band: 0x7a2e22, out: [6.5, 18], laps: 3, route: [[384, 358], [440, 418], [600, 440], [716, 412], [790, 340], [700, 304], [570, 322], [480, 352]] },
};
/* the gap in the basket's side looks back along the old road (north, near enough): the way in at both ends */
const GAP = Math.atan2(Math.cos(ROAD_YAW), Math.sin(ROAD_YAW));
const WOOD = 0x6a4c32, WOOD2 = 0x7a5a3a, WOODD = 0x3e2c1e, OLD = 0x8a7458, HEMP = 0x8a7a58, NEW = 0xdccb94, IRON = 0x2c2c30, WICKER = 0xa8884e, WICKERD = 0x86683a;
const CRIMSON = 0x8c1d19, GILT = 0xb38d30;

// ---- shapes
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/* a round timber or a rope from a to b in the mesher's own frame, r0 thick at a and r1 at b (world/wreck.js's, without its hull) */
function tube(M, a, b, r0, r1 = r0, seg = 6, cap = true) {
  const d = sub(b, a), l = Math.hypot(...d) || 1, e = d.map((q) => q / l);
  let u = Math.abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const v0 = cross(e, u), vl = Math.hypot(...v0), v = v0.map((q) => q / vl); u = cross(v, e);
  const ring = (p, r, i) => { const th = (i / seg) * Math.PI * 2, c = Math.cos(th) * r, s = Math.sin(th) * r; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s]; };
  for (let i = 0; i < seg; i++) {
    M.quad(ring(a, r0, i), ring(a, r0, i + 1), ring(b, r1, i + 1), ring(b, r1, i));
    if (cap) { M.tri(ring(b, r1, i), ring(b, r1, i + 1), b); M.tri(ring(a, r0, i + 1), ring(a, r0, i), a, 0.7, 0.7, 0.7); }
  }
  return M;
}
/* a crate with the Crown's mark on its long faces and its lid: `hx` by `hy` by `hz` its half sizes. It is stood on */
function crown(M, x, z, hx, hy, hz, yaw, R, y = H(x, z)) {
  M.at(x, y, z, yaw).ink(R.pick([0x6a4a2e, 0x735234, 0x624428]), SURF.wood, 0.1).box(0, hy, 0, hx, hy, hz);
  M.ink(WOODD, SURF.wood, 0.08).box(0, hy * 2, 0, hx * 1.03, 0.025, hz * 1.03).box(-hx * 0.62, hy, 0, 0.035, hy, hz * 1.02, 0, 1).box(hx * 0.62, hy, 0, 0.035, hy, hz * 1.02, 0, 1);
  const m = Math.min(hx * 0.36, hy * 0.72, 0.2);
  for (const s of [-1, 1]) { M.ink(CRIMSON, SURF.cloth, 0.04).box(0, hy, s * (hz + 0.006), m, m * 1.15, 0.006, 0, 1); M.ink(GILT, SURF.cloth, 0.03).box(0, hy, s * (hz + 0.013), m * 0.26, m * 0.95, 0.004, 0, 1); }
  M.ink(CRIMSON, SURF.cloth, 0.04).box(0, hy * 2 + 0.027, 0, m, 0.004, m * 1.15, 0, 1); M.ink(GILT, SURF.cloth, 0.03).box(0, hy * 2 + 0.032, 0, m * 0.26, 0.004, m * 0.95, 0, 1);
  Z.box(x, z, hx, hz, yaw, y - 1, y + hy * 2 - 0.02); Z.floor(x, z, hx, hz, yaw, y + hy * 2 + 0.025);
}

// ---- the hull's lines, as world/hamlet.js draws them (its `hb`, `sheer` and `keel` are its own)
const hb = (len, t) => len * HULL.beam / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.2)), 0.62);
const sheer = (t) => HULL.rim + HULL.rise * Math.pow(Math.abs(t), 3.5) * (t < 0 ? 1.15 : 1);
const keelAt = (t) => HULL.keel + (sheer(t) - HULL.keel) * Math.pow(Math.abs(t), 7);
/* where the feet are inside a hull `len` long, at (x, z) of its own frame: on its bottom boards amidships, and on its
   planking where they end, down into the bilge and up the turn of its side */
function inside(len, x, z) {
  const t = Math.max(-1, Math.min(1, z / (len / 2))), b = hb(len, t), ax = Math.abs(x), sh = sheer(t), k = keelAt(t), fw = hb(len, 0) * 0.62;
  if (Math.abs(t) < 0.55 && ax < fw) return HULL.floor + 0.03;
  const r = b > 0.02 ? Math.min(1, ax / b) : 1, y0 = k + 0.08, y1 = k + 0.2 * (sh - k) + 0.06, y2 = sh - 0.36 * (sh - k);
  return r < 0.7 ? y0 + (y1 - y0) * r / 0.7 : y1 + (y2 - y1) * Math.min(1, (r - 0.7) / 0.27);
}

/* a solid or a floor that is there only some of the time: `on(yes)` */
const switched = (o) => { const keep = { y0: o.y0, y1: o.y1, r: o.r }, floor = o.hx !== undefined && o.y0 === undefined; return (yes) => { if (floor) o.r = yes ? keep.r : -1; else { o.y0 = yes ? keep.y0 : -9e8; o.y1 = yes ? keep.y1 : -9e8 + 1; } }; };

// ---- the five
/* a hat on the head's bone: a sou'wester, its brim long behind */
function souwester(col) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); crown.scale.set(1, 0.85, 1.08); crown.position.set(0, 0.2, 0.0);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.235, 0.022, 12), m); brim.scale.set(1, 1, 1.28); brim.position.set(0, 0.2, 0.045); brim.rotation.x = 0.16;
  g.add(crown, brim); return g;
}
/* a crook, stood upright in the body's own frame beside the right hand: a staff taller than she is, hooked at its head */
function crook() {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: 0x8a6a42, side: THREE.DoubleSide });
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.022, 1.78, 6), m); staff.position.y = 0.89; g.add(staff);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 5, 10, Math.PI * 1.15), m); hook.position.set(0, 1.78, -0.085); hook.rotation.y = Math.PI / 2; g.add(hook);
  for (const o of g.children) o.castShadow = true;
  return g;
}
const CROOK = [0.33, 0, -0.2];
/* what the hands do: a function of the pose (actors/anim.js) */
const GEST = {
  crook: (P) => { P.rw = 1; P.rh.set(CROOK[0], 1.2, CROOK[2]); P.rd.set(0, 1, 0); },
  mend: (P, t) => { const k = Math.sin(t * 3.1), k2 = Math.max(0, Math.sin(t * 3.1 + 0.9)); P.rw = 1; P.lw = 1; P.lh.set(-0.14, 0.98, -0.44); P.rh.set(0.12 + k2 * 0.12, 1.0 + k2 * 0.1, -0.42 + k * 0.03); P.rd.set(0.3, 0.1, -1); P.lean = 0.14; P.head = -0.3; },
  /* a hand lifted to one who is known here (after the lift's job: Session 3524); and with the crook in the other */
  hail: (P, t) => { P.lw = 1; P.lh.set(-0.36, 1.5 + 0.03 * Math.sin(t * 7), -0.14); },
  crookHail: (P, t) => { GEST.crook(P); GEST.hail(P, t); },
  /* the player's hands at the davit, making the line fast: both up before the face, one going round the other */
  tie: (P, t) => { const a = t * 5.2; P.rw = 1; P.lw = 1; P.lh.set(-0.12, 1.42, -0.42); P.rh.set(0.1 + Math.cos(a) * 0.09, 1.44 + Math.sin(a) * 0.09, -0.42); P.rd.set(0, 0.2, -1); P.head = 0.12; },
  hips: (P) => { P.rw = 1; P.lw = 1; P.rh.set(0.21, 0.98, 0.02); P.lh.set(-0.21, 0.98, 0.02); P.rd.set(0, -0.3, -1); },
};
const FIELD = [...roadAt(131, 0)];   /* what the goatherd looks up at: her herd's pasture */
/* Each: a look, a height, and a day of [hour, place, gesture]: at that hour they leave for the place at a walk, in a
   straight line, and do that there. A place is [x, z, yaw] or a door (`home`: they go in, and are not drawn). `sea`:
   with the boat rigged he is out in it by day, and not on the shore */
const DOOR = { hob: [281.0, 361.7], keane: [290.9, 381.8], pip: [303.7, 324.0] };
const AT = {
  lift: [296.4, 375.6, -1.9], bench: [283.4, 359.6, -1.6], boat: [292.2, 397.4, 0.5], jetty: [301.2, 351, -Math.PI / 2], head: [341.6, 350.2, -1.75],
  doors: [292.6, 372.2, -0.6], shed: [293.6, 364.2, 2.6], nets: [299.2, 367.3, -Math.PI / 2], shore: [305.6, 372.6, -1.7],
};
export const FIVE = [
  { id: 'goatherd', talk: 'goatherd', name: 'Marren Hob', title: 'Goatherd', scale: 0.96, home: DOOR.hob, prop: 'crook', look: { woman: true, skin: 0xa9785a, hair: 0x9a958a, hairStyle: 'bun', tunic: 0x5e5a40, dress: 0x5e5a40, sleeve: 0x7d7358, trousers: 0x3a342c, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x403c2a, mantle: 0xb9ae96, skirt: 'long', bulk: 1.0, shoulders: 0.96 },
    day: [[6.2, 'lift', 'crook'], [12.1, 'bench', 'crook'], [13.2, 'lift', 'crook'], [19.3, 'home']], up: true },
  { id: 'boatman', scale: 1.05, home: DOOR.keane, prop: 'souwester', look: { skin: 0xb07a56, hair: 0x2a221c, hairStyle: 'short', beard: 0x2a221c, tunic: 0x5f5630, sleeve: 0x5f5630, trousers: 0x3a3428, boots: 0x1e1a16, leather: 0x1e1a16, trim: 0x3e3a22, skirt: 'tunic', bulk: 1.26, shoulders: 1.16 },
    day: [[5.8, 'boat', 'arms'], [12.3, 'jetty', 'hips'], [13.5, 'boat', 'arms'], [19.0, 'home']], sea: [[18.3, 'jetty', 'hips'], [20, 'home']] },
  { id: 'daughter', scale: 0.97, home: DOOR.keane, look: { woman: true, skin: 0xd6aa88, hair: 0x9a4a22, hairStyle: 'tail', tunic: 0x3f6f80, dress: 0x3f6f80, sleeve: 0xddd4c0, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x2c4c58, apron: 0xddd4c0, skirt: 'long', bulk: 0.88, shoulders: 0.9 },
    day: [[7.0, 'doors', null], [11.6, 'shed', 'talk'], [13.0, 'doors', null], [18.8, 'home']] },
  { id: 'netkeeper', scale: 0.99, home: DOOR.hob, look: { woman: true, skin: 0xc09272, hair: 0x4a4038, hood: 0x7a2e26, tunic: 0x4c4638, dress: 0x4c4638, sleeve: 0x9a8f78, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x39342a, apron: 0x2e2a22, skirt: 'long', bulk: 1.1, shoulders: 1.0 },
    day: [[6.5, 'nets', 'mend'], [19.5, 'home']] },
  { id: 'boy', scale: 0.64, home: DOOR.pip, run: true, look: { skin: 0xd2a684, hair: 0xd0aa58, hairStyle: 'short', tunic: 0xb05a26, sleeve: 0xb05a26, trousers: 0x4a3c2a, boots: 0xc49a78, leather: 0x3a2a1a, trim: 0x7a3c18, headScale: 1.34, child: 8, kid: 2, bulk: 0.9, skirt: 'tunic' },
    day: [[7.4, 'run'], [12.4, 'home'], [13.3, 'run'], [18.6, 'home']] },
];
/* the boy's round: along the jetty to its head, a look up at the road, back, and round the shore to the lift. [x, z,
   seconds stood there] */
const RUN = [[301.5, 351.3, 0], [338, 351.4, 0], [343.2, 349.2, 0], [345.2, 351, 9], [343, 352.8, 0], [338, 350.6, 0], [301.5, 350.6, 0], [296.5, 355, 0], [296.2, 372.4, 5], [293, 360, 0], [295.5, 349.5, 0]];
const PACE = 1.25, TROT = 3.3, _v = new THREE.Vector3();
class Body {
  constructor(o, i, scene) {
    this.o = o; this.x = o.home[0]; this.z = o.home[1]; this.y = 0; this.yaw = 0; this.seen = false; this.shown = false; this.hail = 0; this.near = false;
    if (o.talk) this.npc = { pos: new THREE.Vector3(o.home[0], 0, o.home[1]), scale: o.scale, name: o.name, title: o.title, talkId: o.talk };   /* whom a talk is opened on (game/play.js) */
    this.rig = person(o.look); this.anim = new HumanAnim(this.rig, { scale: o.scale, r: rng('walk:redmouth:' + o.id) });
    if (o.prop === 'souwester') this.anim.b.head.add(souwester(0x6a5e30));
    if (o.prop === 'crook') { const c = crook(); c.position.set(...CROOK); this.rig.root.add(c); }
    this.rig.root.visible = false; scene.add(this.rig.root);
    this.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null };
    if (o.run) { let t = 0; this.lap = RUN.map((q, k) => { const n = RUN[(k + 1) % RUN.length], l = Math.hypot(n[0] - q[0], n[1] - q[1]), row = { q, n, t0: t, stand: q[2], go: l / TROT }; t += q[2] + row.go; return row; }); this.lapT = t; }
  }
  /* where the hour puts them: [x, z, yaw, there, hidden, gesture] */
  place(hour, sea) {
    const D = sea && this.o.sea ? this.o.sea : this.o.day; let k = D.length - 1; for (let j = 0; j < D.length; j++) if (D[j][0] <= hour) k = j;
    const leg = D[k], from = D[(k + D.length - 1) % D.length], secs = ((hour - leg[0] + 24) % 24) * 100;
    const P = (id) => id === 'home' ? [...this.o.home, 0] : id === 'run' ? RUN[0] : AT[id];
    const a = P(from[1]), b = P(leg[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = secs * (this.o.run ? TROT : PACE);
    if (m < l) { const t = m / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), false, from[1] === 'home' && m < 0.6, null]; }
    if (leg[1] === 'run') {
      const u = ((secs - l / TROT) % this.lapT + this.lapT) % this.lapT; let r = this.lap[0]; for (const q of this.lap) if (q.t0 <= u) r = q;
      const w = u - r.t0; if (w < r.stand) return [r.q[0], r.q[1], null, true, false, null];
      const t = Math.min(1, (w - r.stand) / r.go); return [r.q[0] + (r.n[0] - r.q[0]) * t, r.q[1] + (r.n[1] - r.q[1]) * t, Math.atan2(-(r.n[0] - r.q[0]), -(r.n[1] - r.q[1])), false, false, null];
    }
    return [b[0], b[1], b[2], true, leg[1] === 'home', leg[2] || null];
  }
  update(dt, hour, p, sea, warm) {
    const o = this.o, at = sea && o.sea && hour > 6.3 && hour < 18.3 ? null : this.place(hour, sea), wx = this.x, wz = this.z;
    if (at) { this.x = at[0]; this.z = at[1]; }
    const d = Math.hypot(p.pos.x - this.x, p.pos.z - this.z), on = !!at && !at[4] && d < 130;
    this.rig.root.visible = on; this.shown = on; if (!on) { this.seen = false; this.near = false; return; }
    const moved = Math.hypot(this.x - wx, this.z - wz), jumped = !this.seen || moved > 3; this.seen = true;
    this.y = Z.groundAt(this.x, this.z, H(this.x, this.z) + 1.6);
    let vx = 0, vz = 0; if (!at[3] && dt > 0 && !jumped) { const v = moved / dt; if (v > 0.05 && v < 6) { vx = (this.x - wx) / dt; vz = (this.z - wz) / dt; } }
    if (this.npc) this.npc.pos.set(this.x, this.y, this.z);
    /* known here, they turn to you from further off and lift a hand as you come up (`warm`) */
    const near = d < 5 && !p.dead, close = at[3] && d < (warm ? 4.6 : this.npc && G.talking ? 5 : 2.6) && !p.dead, face = Math.atan2(-(p.pos.x - this.x), -(p.pos.z - this.z));
    /* stood on the jetty's head the boy looks up at the road, as she does from the lift: somebody may fall off it */
    const up = at[3] && (o.up || o.run), want = close ? face : at[2] === null ? Math.atan2(-(FIELD[0] - this.x), -(FIELD[1] - this.z)) : at[2];
    this.yaw = jumped || dt <= 0 ? want : dampAngle(this.yaw, want, at[3] ? 3 : 9, dt);
    if (!o.run && d < 0.8 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - this.x) * k; p.pos.z += (p.pos.z - this.z) * k; }
    const s = this.st, g = at[5] && GEST[at[5]] ? GEST[at[5]] : at[5];
    s.x = this.x; s.y = this.y; s.z = this.z; s.yaw = this.yaw; s.vx = vx; s.vz = vz;
    if (close && !this.near && warm) this.hail = G.t + 2.2; this.near = close; const hail = warm && close && G.t < this.hail;
    s.gesture = o.prop === 'crook' ? (hail ? GEST.crookHail : GEST.crook) : close ? (hail ? GEST.hail : null) : g;
    s.look = near ? p.headPos(_v) : up ? _v.set(FIELD[0], ROAD.top, FIELD[1]) : null;
    this.anim.update(dt, s);
  }
}

// ---- the lift
const smooth = (t) => { const a = 0.14; return t < a ? t * t / (2 * a * (1 - a)) : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a * (1 - a)) : (t - a / 2) / (1 - a); };
function basketMesh() {
  const M = new Mesher(34861), r = LIFT.r, h = LIFT.rim, n = 12; M.at(0, 0, 0);
  const ring = (a, rad, y) => [Math.cos(a) * rad, y, Math.sin(a) * rad], ang = (i) => GAP + Math.PI / 6 + (i / n) * Math.PI * 2;   /* the first two staves' width is the gap, about GAP */
  M.ink(WICKERD, SURF.thatch, 0.12).drum(0, -0.04, 0, r * 0.9, r * 0.94, 0.1, n, true);
  for (let i = 1; i < n - 1; i++) {
    const a = ang(i), b = ang(i + 1);
    for (let j = 0; j < 4; j++) {
      const y0 = 0.02 + (h - 0.02) * j / 4, y1 = 0.02 + (h - 0.02) * (j + 1) / 4, r0 = r * (0.92 + 0.08 * j / 4), r1 = r * (0.92 + 0.08 * (j + 1) / 4);
      M.ink((i + j) % 2 ? WICKER : WICKERD, SURF.thatch, 0.14).quad(ring(b, r0, y0), ring(a, r0, y0), ring(a, r1, y1), ring(b, r1, y1), 0.85, 0.85, 1, 1);
      M.ink(0x6e5630, SURF.thatch, 0.1).quad(ring(a, r0 - 0.04, y0), ring(b, r0 - 0.04, y0), ring(b, r1 - 0.04, y1), ring(a, r1 - 0.04, y1), 0.6, 0.6, 0.8, 0.8);
    }
    M.ink(0x7a5c30, SURF.thatch, 0.1); tube(M, ring(a, r - 0.02, h), ring(b, r - 0.02, h), 0.045, 0.045, 5, false);
  }
  /* the gap's two posts, and a rope across it at the waist */
  for (const i of [1, n - 1]) { M.ink(WOODD, SURF.wood, 0.08); tube(M, ring(ang(i), r * 0.93, 0), ring(ang(i), r, h + 0.06), 0.04, 0.035, 5); }
  M.ink(NEW, SURF.plain, 0.06); tube(M, ring(ang(1), r * 0.98, 0.92), ring(ang(n - 1), r * 0.98, 0.92), 0.016, 0.016, 4, false);
  const body = M.mesh('redmouth:basket');
  /* its sling: four ropes from the rim to a ring over its middle */
  const S = new Mesher(34862); S.at(0, 0, 0).ink(NEW, SURF.plain, 0.06);
  for (const i of [2.5, 5, 8, 10.5]) tube(S, ring(ang(i), r, h), [0, 2.3, 0], 0.016, 0.016, 4, false);
  S.ink(IRON, SURF.plain, 0.04).drum(0, 2.27, 0, 0.07, 0.07, 0.06, 6, true);
  const sling = S.mesh('redmouth:sling'); body.add(sling);
  for (const m of [body, sling]) { m.matrixAutoUpdate = true; m.frustumCulled = false; }
  return { body, sling };
}
/* a rope between two places that move: a unit length of it, stretched and turned each frame */
function strand(r, col, name) {
  const M = new Mesher(34863); M.at(0, 0, 0).ink(col, SURF.plain, 0.04); tube(M, [0, 0, 0], [0, 1, 0], r, r, 5, false);
  const m = M.mesh(name); m.matrixAutoUpdate = true; m.frustumCulled = false; return m;
}
const UP = new THREE.Vector3(0, 1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3();
function span(m, a, b) { _a.set(...a); _b.set(...b).sub(_a); const l = _b.length() || 1e-3; m.position.copy(_a); m.quaternion.setFromUnitVectors(UP, _b.multiplyScalar(1 / l)); m.scale.set(1, l, 1); }

/* the lift's foot and head, into `M`; gives where the basket stands and hangs at each */
function liftBuild(M, R) {
  const F = LIFT.foot, st = LIFT.stage, T = LIFT.top, Y = ROAD.top;
  // -- the foot: a stage of old boards on piles, level, a hand over the highest ground under it
  let ys = 0; for (const sx of [-1, 1]) for (const sz of [-1, 1]) ys = Math.max(ys, H(st.x + sx * st.hx, st.z + sz * st.hz)); ys = Math.max(ys + 0.12, 0.85);
  M.at(st.x, ys, st.z);
  for (let x = -st.hx + 0.16; x < st.hx; x += 0.33) M.ink(R.pick([0x7a6248, 0x6e5840, 0x846a4e, 0x655038]), SURF.wood, 0.1).box(x, -0.04, R.range(-0.04, 0.04), 0.155, 0.04, st.hz + R.range(-0.08, 0.03), R.range(-0.012, 0.012), 0.9, 2);
  M.ink(WOODD, SURF.wood, 0.08); for (const sz of [-1, 0, 1]) M.box(0, -0.17, sz * (st.hz - 0.3), st.hx, 0.09, 0.1);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) { const px = st.x + sx * (st.hx - 0.2), pz = st.z + sz * (st.hz - 0.25), g = H(px, pz); M.ink(R.pick([0x4a3a2a, 0x433426]), SURF.wood, 0.1).drum(sx * (st.hx - 0.2), g - 0.6 - ys, sz * (st.hz - 0.25), 0.16, 0.14, ys - g + 0.52, 7, true); }
  Z.floor(st.x, st.z, st.hx, st.hz, 0, ys); Z.box(st.x, st.z, st.hx, st.hz, 0, -3, ys - 0.03);
  /* a board laid as a step where the ground falls away from its north edge */
  M.ink(0x6e5840, SURF.wood, 0.1).box(1.2, -0.26, -st.hz - 0.35, 1.1, 0.05, 0.3); Z.floor(st.x + 1.2, st.z - st.hz - 0.35, 1.1, 0.3, 0, ys - 0.21); Z.box(st.x + 1.2, st.z - st.hz - 0.35, 1.1, 0.3, 0, -3, ys - 0.24);
  M.at(0, 0, 0);
  // -- the sheer legs: two spars from the stage's west side, leaning out over where the basket stands, lashed at the head
  const head = [F.x + 0.2, ys + LIFT.sheer, F.z], feet = [[F.x - 2.35, ys, F.z - 1.3], [F.x - 2.35, ys, F.z + 1.3]];
  for (const f of feet) {
    M.ink(R.pick([WOOD, WOOD2]), SURF.wood, 0.1); tube(M, f, [head[0] + (f[2] < F.z ? 0.05 : -0.05), head[1] + 0.5, head[2] + (f[2] < F.z ? 0.12 : -0.12)], 0.14, 0.1, 7);
    for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6 * 0.36; Z.circle(f[0] + (head[0] - f[0]) * t, f[2] + (head[2] - f[2]) * t, 0.17, ys + LIFT.sheer * (t - 0.03), ys + LIFT.sheer * (t + 0.035)); }
  }
  M.ink(HEMP, SURF.plain, 0.1); for (let k = 0; k < 4; k++) tube(M, [head[0] - 0.14, head[1] - 0.16 + k * 0.08, head[2] - 0.13], [head[0] - 0.14, head[1] - 0.16 + k * 0.08, head[2] + 0.13], 0.035, 0.035, 5, false);   /* the lashing */
  M.ink(WOODD, SURF.wood, 0.08); tube(M, [feet[0][0] + 0.9, ys + 2.65, feet[0][2] + 0.44], [feet[1][0] + 0.9, ys + 2.65, feet[1][2] - 0.44], 0.07, 0.07, 6);   /* a spreader between them */
  /* the block at the head, and two backstays to stakes in the bank behind */
  M.ink(WOODD, SURF.wood, 0.06).at(head[0], head[1] - 0.52, head[2]).box(0, 0, 0, 0.09, 0.17, 0.13).at(0, 0, 0);
  for (const sz of [-1, 1]) {
    const sx = F.x - 6.6, szz = F.z + sz * 2.3, g = H(sx, szz);
    M.ink(HEMP, SURF.plain, 0.08); tube(M, [head[0] - 0.1, head[1] + 0.1, head[2]], [sx, g + 0.5, szz], 0.02, 0.02, 4, false);
    M.ink(WOODD, SURF.wood, 0.1); tube(M, [sx + 0.12, g - 0.3, szz], [sx - 0.1, g + 0.62, szz], 0.07, 0.06, 6); Z.circle(sx, szz, 0.14, g - 1, g + 0.6);
  }
  // -- the winding drum between the legs' feet: a barrel on two cheeks, a crank at each end, a few turns of old line on it
  { const dx = F.x - 2.05, dz = F.z, dy = ys + 0.72;
    M.ink(WOODD, SURF.wood, 0.08); for (const sz of [-1, 1]) { M.at(dx, ys, dz + sz * 0.92).box(0, 0.42, 0, 0.3, 0.42, 0.07).box(0, 0.05, 0, 0.5, 0.05, 0.1); }
    M.at(dx, dy, dz, Math.PI / 2).ink(WOOD2, SURF.wood, 0.1).log(0, 0, 0, 0.34, 0.84, 10);
    M.ink(HEMP, SURF.plain, 0.1); for (let k = 0; k < 3; k++) M.log(-0.5 + k * 0.11, 0, 0, 0.37, 0.05, 10);
    M.ink(IRON, SURF.plain, 0.04); for (const s of [-1, 1]) { M.log(s * 1.06, 0, 0, 0.03, 0.14, 5); M.box(s * 1.2, s * 0.17, 0, 0.022, 0.2, 0.022, 0, 1); M.log(s * 1.32, s * 0.36, 0, 0.028, 0.13, 5); }
    M.at(0, 0, 0); Z.box(dx, dz, 0.5, 1.4, 0, ys - 0.2, ys + 1.12); }
  /* crates of the Crown's by the stage: a seat, and a step up onto its landward side */
  crown(M, st.x - st.hx - 0.75, st.z - 1.6, 0.6, 0.2, 0.4, 0.1, R); crown(M, st.x - st.hx + 0.9, st.z - st.hz + 0.6, 0.42, 0.3, 0.42, 0.5, R, ys);

  // -- the head, on the old road: a stile over the pasture's wall and a stage out past it, in the road's own frame
  M.at(ROAD.x, Y, ROAD.z, ROAD_YAW);
  const B = (s0, s1, v, hv, y0, y1, foot = 0.9, skip = 0) => M.box(v, (y0 + y1) / 2, -(s0 + s1) / 2, hv, (y1 - y0) / 2, (s1 - s0) / 2, 0, foot, skip);
  const floor = (s0, s1, v0, v1, y) => { const [x, z] = roadAt((s0 + s1) / 2, (v0 + v1) / 2); return Z.floor(x, z, (v1 - v0) / 2, (s1 - s0) / 2, ROAD_YAW, Y + y); };
  const sc = (T.s0 + T.s1) / 2, hs = (T.s1 - T.s0) / 2;
  /* three steps up from the turf, each a box of old board on bearers */
  for (let k = 0; k < 3; k++) {
    const v0 = T.v0 + k * 0.6, y = 0.3 * (k + 1);
    M.ink(R.pick([OLD, 0x7e6a50, 0x957f62]), SURF.wood, 0.12); B(T.s0, T.s1, v0 + 0.3, 0.3, y - 0.07, y, 0.95);
    M.ink(WOODD, SURF.wood, 0.1); for (const e of [T.s0 + 0.08, T.s1 - 0.08]) B(e - 0.06, e + 0.06, v0 + 0.3, 0.28, 0, y - 0.07, 0.8, 1);
    floor(T.s0, T.s1, v0, v0 + 0.6, y); { const [x, z] = roadAt(sc, v0 + 0.3); Z.box(x, z, 0.3, hs, ROAD_YAW, Y, Y + y - 0.03); }
  }
  /* the stage: boards across two long bearers that run out over the wall, propped from the road's side below */
  const vA = T.v0 + 1.8, vB = T.v1;
  for (let v = vA + 0.15; v < vB; v += 0.31) { M.ink(R.pick([OLD, 0x7e6a50, 0x957f62, 0x86704f]), SURF.wood, 0.12); B(T.s0 - R.range(0, 0.06), T.s1 + R.range(0, 0.06), v, 0.145, T.up - 0.06, T.up + R.range(-0.006, 0.004), 0.95); }
  M.ink(WOODD, SURF.wood, 0.1); for (const e of [T.s0 + 0.14, T.s1 - 0.14]) { B(e - 0.07, e + 0.07, (vA + vB) / 2, (vB - vA) / 2, T.up - 0.22, T.up - 0.06, 0.85); tube(M, [ROAD.fhw + 0.15, -1.9, -e], [vB - 0.5, T.up - 0.2, -e], 0.07, 0.06, 5); }
  for (const e of [T.s0 + 0.14, T.s1 - 0.14]) B(e - 0.07, e + 0.07, vA + 0.1, 0.07, 0, T.up - 0.22, 0.8);
  floor(T.s0, T.s1, vA, vB, T.up); { const [x, z] = roadAt(sc, (vA + vB) / 2); Z.box(x, z, (vB - vA) / 2, hs, ROAD_YAW, Y + T.up - 0.24, Y + T.up - 0.03); }
  /* a rail of posts and a rope along its north side and across its end; its south side is open by the basket */
  const posts = [[T.s0 + 0.06, ROAD.fhw + 0.5], [T.s0 + 0.06, vB - 0.08], [T.s1 - 0.06, vB - 0.08], [T.s1 - 0.06, ROAD.fhw + 0.5]];
  for (const [s, v] of posts) { M.ink(WOODD, SURF.wood, 0.1); B(s - 0.05, s + 0.05, v, 0.05, T.up, T.up + 1.02, 0.9); Z.circle(...roadAt(s, v), 0.09, Y + T.up, Y + T.up + 1.02); }
  M.ink(HEMP, SURF.plain, 0.08); for (const [a, b] of [[0, 1], [1, 2]]) tube(M, [posts[a][1], T.up + 0.95, -posts[a][0]], [posts[b][1], T.up + 0.95, -posts[b][0]], 0.016, 0.016, 4, false);
  { const [x, z] = roadAt(T.s0 - 0.02, (ROAD.fhw + 0.5 + vB) / 2); Z.box(x, z, (vB - ROAD.fhw - 0.5) / 2, 0.05, ROAD_YAW, Y + T.up, Y + T.up + 1.0); }
  { const [x, z] = roadAt(sc, vB + 0.02); Z.box(x, z, 0.05, hs, ROAD_YAW, Y + T.up, Y + T.up + 1.0); }
  { const v0 = ROAD.fhw + 0.5, v1 = T.bv - 0.62, s = T.s1 - 0.06, [x, z] = roadAt(T.s1 + 0.02, (v0 + v1) / 2);
    M.ink(WOODD, SURF.wood, 0.1); B(s - 0.05, s + 0.05, v1, 0.05, T.up, T.up + 1.02, 0.9); Z.circle(...roadAt(s, v1), 0.09, Y + T.up, Y + T.up + 1.02);
    M.ink(HEMP, SURF.plain, 0.08); tube(M, [v0, T.up + 0.95, -s], [v1, T.up + 0.95, -s], 0.016, 0.016, 4, false);
    Z.box(x, z, (v1 - v0) / 2, 0.05, ROAD_YAW, Y + T.up, Y + T.up + 1.0); }
  /* the davit: a post at the stage's outer corner and an arm out over where the basket hangs, kneed */
  const dv = [T.s1 - 0.1, vB - 0.35], armY = T.up + LIFT.sling + 0.42, arm = [T.bv, armY, -T.bs];
  M.ink(WOOD, SURF.wood, 0.1); B(dv[0] - 0.09, dv[0] + 0.09, dv[1], 0.09, T.up - 0.3, armY + 0.14, 0.9);
  M.ink(WOOD2, SURF.wood, 0.1); tube(M, [dv[1], armY, -dv[0]], [arm[0] - 0.12, armY, arm[2] - 0.18], 0.075, 0.065, 6);
  M.ink(WOODD, SURF.wood, 0.1); tube(M, [dv[1], armY - 0.95, -dv[0]], [(dv[1] + arm[0]) / 2, armY - 0.04, (-dv[0] + arm[2]) / 2], 0.05, 0.05, 5);
  M.ink(WOODD, SURF.wood, 0.06).box(arm[0], armY - 0.2, arm[2], 0.07, 0.13, 0.1, 0, 1);
  Z.circle(...roadAt(...dv), 0.13, Y + T.up, Y + armY);
  M.at(0, 0, 0);
  PASTURE.keep.push([sc, T.v0 + 0.9, 1.5]);   /* the goats go round the steps (actors/goat.js) */
  const [tx, tz] = roadAt(T.bs, T.bv);
  return { ys, head, footAt: [F.x, ys + 0.06, F.z], topAt: [tx, Y + T.up + 0.04, tz], topRope: [tx, Y + armY - 0.3, tz], footRope: [head[0], head[1] - 0.6, head[2]] };
}

// ---- the big boat on the shore
function bigBuild(M, R, scene) {
  const o = BIG, k = o.k, L = o.len / 2, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
  const along = (z) => [o.x + z * s, o.z + z * c];                       /* a point of its keel's line, z metres aft of its middle */
  const gb = H(...along(-L * k * 0.8)), ga = H(...along(L * k * 0.8)), pitch = Math.atan2(gb - ga, L * k * 1.6), oy = (gb + ga) / 2 + 0.42 * k + 0.24;
  const W = new Mesher(34864); boat(W.at(0, 0, 0), { len: o.len, band: o.band, bare: true, norig: true }, rng('redmouth:big'));
  const hull = W.mesh('redmouth:bigboat'); hull.matrixAutoUpdate = true; hull.scale.setScalar(k); hull.position.set(o.x, oy, o.z); hull.rotation.set(pitch, o.yaw, 0, 'YXZ'); hull.updateMatrix(); scene.add(hull);
  const at = (p) => _a.set(...p).applyMatrix4(hull.matrix).toArray();    /* a point of the hull's own frame, in the world */
  /* what it lies on: three skids under the keel, and three shores a side from the ground to the turn of the bilge */
  for (const t of [-0.62, 0, 0.62]) {
    const [x, y, z] = at([0, HULL.keel, t * L]), g = H(x, z);
    M.at(x, g, z, o.yaw).ink(WOODD, SURF.wood, 0.1).box(0, (y - g) / 2 - 0.02, 0, 1.7, Math.max(0.08, (y - g) / 2), 0.15);
    for (const sd of [-1, 1]) { const a = at([sd * hb(o.len, t) * 0.96, HULL.rim * 0.55, t * L]), f = [a[0] + sd * c * 1.5, 0, a[2] - sd * s * 1.5]; f[1] = H(f[0], f[2]) - 0.15;
      M.at(0, 0, 0).ink(R.pick([WOOD, WOOD2]), SURF.wood, 0.1); tube(M, f, a, 0.09, 0.075, 6); Z.circle(f[0] - sd * c * 0.3, f[2] + sd * s * 0.3, 0.16, f[1], f[1] + 0.75); }
  }
  M.at(0, 0, 0);
  /* what is solid of it: its sides, stem to stern, from the ground to the rail; its bottom boards, stood on; and under them its body */
  const offs = [];
  const n = 9, T = (i) => -1 + 2 * i / n;
  for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
    const t0 = T(i), t1 = T(i + 1), a = at([sd * hb(o.len, t0) * 0.96, sheer(t0), t0 * L]), b = at([sd * hb(o.len, t1) * 0.96, sheer(t1), t1 * L]);
    const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    offs.push(switched(Z.box(mx, mz, 0.16, l / 2 + 0.05, Math.atan2(b[0] - a[0], b[2] - a[2]), H(mx, mz) - 1, Math.min(a[1], b[1]))));
  }
  { const f = Z.floor(o.x, o.z, hb(o.len, 0) * k, L * k * 0.97, o.yaw, (lx, lz) => at([lx / k, inside(o.len, lx / k, lz / k), lz / k])[1]);
    f.in = (lx, lz) => Math.abs(lz) < L * k * 0.9 && Math.abs(lx) <= hb(o.len, lz / (L * k)) * k * 0.96 - 0.1; offs.push(switched(f)); }
  { const [x, y, z] = at([0, HULL.floor, -L * (1 - HULL.mast * 0.95)]); offs.push(switched(Z.circle(x, z, 0.24, y, y + o.len * 0.82 * k))); }
  /* a crate of the Crown's against its side, to climb in by, and another turned up as a seat by its bow */
  { const a = at([hb(o.len, 0.1) + 0.42, 0, 0.1 * L]); crown(M, a[0], a[2], 0.5, 0.45, 0.5, o.yaw + 0.08, R); }
  { const a = at([-1.6, 0, -L - 0.9]); crown(M, a[0], a[2], 0.55, 0.22, 0.4, o.yaw + 0.7, R); }
  // -- and as it sails: the same hull with its yard and stays, and a sail to set (world/hamlet.js's own shapes)
  const B = BIG.sail, RS = rng(B.id), HM = new Mesher(34865), rigAt = boat(HM.at(0, 0, 0), { len: B.len, band: B.band, gear: true, bare: true }, RS), sailing = HM.mesh(B.id);
  const SM = new Mesher(34866); sail(SM.at(0, 0, 0), { len: B.len }, rigAt); const cloth = SM.mesh(B.id + ':sail');
  for (const m of [sailing, cloth]) { m.matrixAutoUpdate = true; m.frustumCulled = false; }
  sailing.scale.setScalar(k); sailing.add(cloth); sailing.visible = false; scene.add(sailing);
  return { hull, solid: (yes) => { for (const f of offs) f(yes); }, row: { b: B, hull: sailing, cloth, path: boatLoop(B.route), ph: RS.range(0, 6.28) } };
}

// ---- the rope in the wreck's hold: a great coil, on the hold's own slant
function coilBuild(scene, out) {
  const hd = WRECK.hold, Y = WRECK.depth - hd.deep, at = [-0.82, Y, hd.z0 + 2.3];
  const M = new Mesher(34867); M.at(0, 0, 0); coilInto(M);
  const m = M.mesh('redmouth:rope'), o = wreckAt(at), e = (d) => { const q = wreckAt([at[0] + d[0], at[1] + d[1], at[2] + d[2]]); return new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]); };
  m.matrix.makeBasis(e([1, 0, 0]), e([0, 1, 0]), e([0, 0, 1])).setPosition(o[0], o[1], o[2]); m.frustumCulled = false; scene.add(m);
  const solid = switched(Z.circle(o[0], o[2], 0.5, o[1] - 0.3, o[1] + 0.45));
  out.spots.push({ id: 'redmouth:rope', x: o[0], z: o[2], y: o[1], r: 1.7, label: 'Take the coil of rope', when: () => !flag(TAKEN), act: takeRope });
  return { mesh: m, solid, at: o };
}
/* the coil itself, about the mesher's own origin: five turns and its whipped end */
function coilInto(M) {
  for (let k = 0; k < 5; k++) { const r = 0.5 - 0.035 * (k % 2), y = 0.045 + k * 0.085; M.ink(k % 2 ? 0xcdbb84 : NEW, SURF.plain, 0.08); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + k * 0.2, b = (i + 1) / 12 * 6.283 + k * 0.2; tube(M, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(b) * r, y, Math.sin(b) * r], 0.05, 0.05, 5, false); } }
  M.ink(NEW, SURF.plain, 0.08); tube(M, [0.5, 0.39, 0], [0.62, 0.05, 0.3], 0.045, 0.045, 5); M.ink(0x3a2c20, SURF.plain, 0.05); tube(M, [0.6, 0.11, 0.25], [0.63, 0.02, 0.32], 0.05, 0.05, 5);   /* its end, whipped and tarred */
}

// ---- the named changes are game/liftjob.js's: `takeRope`, `rig`, `carry`, `tie`, `landed`, `paid`

/* Redmouth, into the vale's group (world/build.js, after the hamlet, the wreck and the old road) */
export function buildRedmouth(g, out) {
  const M = new Mesher(3486), R = rng('redmouth'); M.at(0, 0, 0);
  const L = liftBuild(M, R), big = bigBuild(M, R, g), coil = coilBuild(g, out);
  /* crates of the Crown's about the hamlet: a doorstep at two doors, a bench by the others and by the shed, two on the jetty */
  for (const id of ['hamlet-1', 'hamlet-3']) { const f = out.fronts[id]; if (f) crown(M, f.at[0] + (f.out[0] - f.at[0]) * 0.42, f.at[1] + (f.out[1] - f.at[1]) * 0.42, 0.55, 0.09, 0.3, f.yaw, R); }
  for (const [id, side] of [['hamlet-2', 1.7], ['hamlet-4', -1.7], ['hamlet-3', 1.8]]) { const f = out.fronts[id]; if (!f) continue; const ux = f.out[0] - f.at[0], uz = f.out[1] - f.at[1], l = Math.hypot(ux, uz); crown(M, f.at[0] + ux / l * 0.5 - uz / l * side, f.at[1] + uz / l * 0.5 + ux / l * side, 0.62, 0.21, 0.3, f.yaw, R); }
  crown(M, 292.2, 363.2, 0.5, 0.24, 0.36, 2.5, R);
  { const [x, z] = jettyAt(0.8, -20); crown(M, x, z, 0.4, 0.3, 0.4, 0.4, R, HAMLET.jetty.top); }
  /* the keeper's work: a net over a trestle before the shed, on the shore side */
  { const x = AT.nets[0] + 0.62, z = AT.nets[1], y = H(x, z);
    M.at(x, y, z).ink(WOODD, SURF.wood, 0.1).box(0, 0.45, -0.75, 0.04, 0.45, 0.04).box(0, 0.45, 0.75, 0.04, 0.45, 0.04).box(0, 0.9, 0, 0.035, 0.035, 0.85);
    M.ink(0x8a7a5a, SURF.cloth, 0.1); netting(M, [0, 0.94, -0.8], [0, 0.94, 0.8], [0.5, 0.06, 0.9], [0.45, 0.04, -0.85], 8, 5); netting(M, [0, 0.94, 0.8], [0, 0.94, -0.8], [-0.32, 0.3, -0.7], [-0.3, 0.26, 0.75], 8, 4);
    M.at(0, 0, 0); Z.box(x, z, 0.12, 0.85, 0, y - 1, y + 0.9); }
  g.add(M.mesh('redmouth'));

  /* What is drawn by where the rope went and how far the lift's job has come (game/liftjob.js). The old line was cut at
     the top, so until a new one is tied on there the basket hangs where it was left, on the davit at the head, and a
     frayed end hangs at each end of the ropeway. `new`: the new line is made fast at the top (the job at 'tied' or
     after); `whole`: it reaches the foot as well ('down' or 'done'); `runs`: the basket rides its round ('done') */
  const BK = basketMesh(); g.add(BK.body);
  const FR = new Mesher(34868); FR.at(0, 0, 0).ink(HEMP, SURF.plain, 0.1);
  { const [x, y, z] = L.footRope; tube(FR, [x, y, z], [x + 0.05, y - 2.7, z + 0.03], 0.04, 0.034, 5, false); for (let k = 0; k < 6; k++) { const a = k * 1.1; tube(FR, [x + 0.05, y - 2.7, z + 0.03], [x + 0.05 + Math.cos(a) * 0.14, y - 3.15 - 0.06 * k, z + 0.03 + Math.sin(a) * 0.14], 0.016, 0.004, 3, false); } }
  const frayed = FR.mesh('redmouth:frayed'); g.add(frayed);
  /* the cut at the top: what is left of the old line on the davit's arm, a short end hanging over the water, cut clean */
  const CT = new Mesher(34871); CT.at(0, 0, 0).ink(HEMP, SURF.plain, 0.1);
  { const [x, y, z] = L.topRope, f = L.footAt, dl = Math.hypot(f[0] - x, f[2] - z), ux = (f[0] - x) / dl, uz = (f[2] - z) / dl;
    /* it leaves the arm toward the foot, as the line did, and hangs clear of the basket's side: two and a half metres of it */
    const a = [x + ux * 0.7, y + 0.1, z + uz * 0.7], q = [x + ux * 1.3, y - 2.5, z + uz * 1.3];
    for (let k = 0; k < 3; k++) tube(CT, [x - 0.1, y + 0.22 + k * 0.05, z - 0.1], [x + 0.1, y + 0.22 + k * 0.05, z + 0.1], 0.04, 0.04, 5, false);
    tube(CT, [x, y + 0.2, z], a, 0.05, 0.05, 5, false); tube(CT, a, q, 0.05, 0.046, 5, false); CT.ink(0xd8c99a, SURF.plain, 0.03); tube(CT, q, [q[0], q[1] - 0.07, q[2]], 0.05, 0.044, 5, true); }
  const cut = CT.mesh('redmouth:cut'); g.add(cut);
  /* the new line made fast there: turns of it round the arm */
  const KN = new Mesher(34872); KN.at(0, 0, 0).ink(NEW, SURF.plain, 0.06);
  { const [x, y, z] = L.topRope; for (let k = 0; k < 5; k++) { const a = k * 1.3, d = 0.11; tube(KN, [x - Math.cos(a) * d, y + 0.2 + k * 0.035, z - Math.sin(a) * d], [x + Math.cos(a) * d, y + 0.2 + k * 0.035, z + Math.sin(a) * d], 0.04, 0.04, 5, true); } tube(KN, [x, y + 0.28, z], [x, y, z], 0.035, 0.035, 5, false); }
  const knotAt = KN.mesh('redmouth:knot'); g.add(knotAt);
  /* the coil where it was left for the lift, on the stage by the drum, until she is told yes */
  const LD = new Mesher(34873); LD.at(LIFT.foot.x - 1.1, L.ys + 0.01, LIFT.foot.z - 2.1, 0.6); coilInto(LD); LD.at(0, 0, 0);
  const laid = LD.mesh('redmouth:laid'); g.add(laid); const laidSolid = switched(Z.circle(LIFT.foot.x - 1.1, LIFT.foot.z - 2.1, 0.5, L.ys - 0.2, L.ys + 0.45));
  const NW = new Mesher(34869); { const F = LIFT.foot; NW.at(F.x - 2.05, L.ys + 0.72, F.z, Math.PI / 2).ink(NEW, SURF.plain, 0.06); for (let k = 0; k < 9; k++) NW.log(-0.12 + k * 0.1, 0, 0, 0.39 + (k % 2) * 0.012, 0.05, 10); NW.at(0, 0, 0); tube(NW, [F.x - 2.05, L.ys + 1.1, F.z + 0.3], L.footRope, 0.028, 0.028, 5, false); }
  const wound = NW.mesh('redmouth:wound'); g.add(wound);
  const ropeA = strand(0.035, NEW, 'redmouth:rope-a'), ropeB = strand(0.035, NEW, 'redmouth:rope-b'), fall = strand(0.022, NEW, 'redmouth:fall'), fallOld = strand(0.024, HEMP, 'redmouth:fall-old'); g.add(ropeA, ropeB, fall, fallOld);
  const BM = new Mesher(34870); BM.at(0, 0, 0).ink(WOODD, SURF.wood, 0.06).box(0, 0, 0, 0.07, 0.12, 0.1, 0, 1); const block = BM.mesh('redmouth:block'); block.matrixAutoUpdate = true; block.frustumCulled = false; g.add(block);
  /* the basket's floor goes with it; and its sides are solid where it stands, at each end */
  const floor = Z.floor(L.topAt[0], L.topAt[2], LIFT.r * 0.74, LIFT.r * 0.74, 0, L.topAt[1]);
  const sides = {}; for (const [key, q] of [['foot', L.footAt], ['top', L.topAt]]) { const list = []; for (let a = GAP + 0.95; a < GAP + 6.283 - 0.9; a += 0.44) list.push(switched(Z.circle(q[0] + Math.cos(a) * LIFT.r * 0.98, q[2] + Math.sin(a) * LIFT.r * 0.98, 0.17, q[1], q[1] + LIFT.rim))); sides[key] = (yes) => { for (const f of list) f(yes); }; }

  const five = FIVE.map((o, i) => new Body(o, i, g)), her = five.find((b) => b.npc); G.redmouth = { boatman: five.find((b) => b.o.id === 'boatman') };   /* (asked to take you across: game/nocrossing.js; Session 3931) */
  /* the two who stood on this shore (world/oldroad.js) are stood down: the goatherd is here now */
  if (out.oldroad && out.oldroad.watchers) { for (const w of out.oldroad.watchers.list) g.remove(w.rig.root), w.rig.root.visible = false; out.oldroad.watchers.list.length = 0; }

  // ---- what is offered. The words on the prompts and the notes are plain drafts
  let busy = false;   /* the hands are at a knot, or a fade is over a boarding */
  /* she asks, if she is by: the rope has just been given to the lift */
  const ask = () => { if (job() !== 'given') return; const p = G.player; if (startTalk && her.shown && !p.dead && p.mode === 'move' && Math.hypot(her.x - p.pos.x, her.z - p.pos.z) < 16) startTalk(her.npc.talkId, her.npc); else G.emit('note', 'The rope lies at the lift’s foot. The goatherd will want a word.'); };
  const offer = (which) => (s, h) => {
    if (flag(FLAG) || !count(ROPE)) return;
    say('door', G.player.pos);
    h.fadeTo(1, 0.7, () => { rig(which); h.after(0.9, () => { if (which === 'boat') G.emit('note', 'The boat is rigged. She will sail with the morning.'); h.fadeTo(0, 1.1, which === 'lift' ? ask : null); }); });
  };
  out.spots.push({ id: 'redmouth:lift', x: LIFT.foot.x - 0.2, z: LIFT.foot.z - 1.4, y: L.ys, r: 2.6, label: 'Rig the lift with the rope', when: () => !flag(FLAG) && count(ROPE) > 0, act: offer('lift') });
  { const a = _a.set(1.9, 0, -1.2).applyMatrix4(big.hull.matrix); out.spots.push({ id: 'redmouth:boat', x: a.x, z: a.z, r: 3.2, label: 'Rig the boat with the rope', when: () => !flag(FLAG) && count(ROPE) > 0, act: offer('boat') }); }
  /* her one conversation: the ask while the rope lies at the foot, and the pay once the line is fast at both ends.
     Between, and after, she only nods: she never asks twice */
  out.spots.push({ id: 'redmouth:goatherd', x: her.x, z: her.z, r: 3.2, label: 'Talk to ' + her.o.name, when() { this.x = her.x; this.z = her.z; /* play.js keeps a copy of a spot: it is moved to where she stands as it is asked */ const j = job(); return her.shown && !busy && !ride && !!startTalk && (j === 'given' || j === 'fast'); }, act: () => startTalk(her.npc.talkId, her.npc) });
  /* a knot: a few seconds of the hands at `at`, then `then` */
  const knot = (h, at, then) => {
    const p = G.player; busy = true; p.mode = 'talk'; p.act = null; p.block = false; p.target = null; p.faceTo = at; p.pose = GEST.tie; say('door', p.pos);
    h.after(RIDE.tie, () => { busy = false; p.pose = null; if (p.mode === 'talk' && !G.talking) p.mode = 'move'; p.faceTo = null; then(); });
  };
  const T = LIFT.top, YT = ROAD.top + T.up, sc = (T.s0 + T.s1) / 2, topMid = roadAt(sc, (T.v0 + 1.8 + T.v1) / 2);
  /* the top anchor, at the davit's post: one end is tied on, and the line is in your hand from there; let go (a death,
     a rest, a journey), it hangs there to be taken up again */
  { const [x, z] = roadAt(T.s1 - 0.5, T.v1 - 0.9), at = new THREE.Vector3(L.topRope[0], YT + 2.4, L.topRope[2]);
    out.spots.push({ id: 'redmouth:tie', x, z, y: YT, r: 2.2, label: 'Tie the line on',
      when() { const j = job(); this.label = j === 'held' ? 'Take up the line' : 'Tie the line on'; return !busy && ((j === 'carried' && count(ROPE) > 0) || (j === 'held' && !count(ROPE))); },
      act: (s, h) => {
        if (busy) return; const j = job();
        if (j === 'held') { if (takeUp()) { say('door', G.player.pos); G.emit('note', 'The line is in your hand again.'); } return; }
        if (j === 'carried') knot(h, at, () => { if (tie()) G.emit('note', 'One end is fast. Bring the other down to the drum at the lift’s foot.'); });
      } }); }
  /* the bottom anchor, the winding drum on the foot's stage: the end you brought down is made fast, and the lift works */
  { const F = LIFT.foot, at = new THREE.Vector3(F.x - 2.05, L.ys + 0.9, F.z);
    out.spots.push({ id: 'redmouth:fasten', x: F.x - 1.2, z: F.z, y: L.ys, r: 2.6, label: 'Tie the line to the drum', when: () => !busy && inHand(),
      act: (s, h) => { if (busy || !inHand()) return; knot(h, at, () => { if (!inHand()) return; h.fadeTo(1, 0.5, () => { fasten(); h.after(0.5, () => { G.emit('note', 'The line is fast at both ends. The lift works.'); h.fadeTo(0, 0.9); }); }); }); } }); }

  // ---- the basket: where it stands, and its rides (asked for; Session 3535: it kept a round by the hour before, and he
  // could not find how to make it go)
  const TOP = () => [L.topAt[0], L.topAt[1], L.topAt[2], 'top', 1, LIFT.sling], FOOT = () => [L.footAt[0], L.footAt[1], L.footAt[2], 'foot', 0, LIFT.sling + LIFT.haul];
  /* on its way to `to`, `e` seconds in: hauled up off the stage and along the rope, or along the rope and let down */
  const wayAt = (to, e) => {
    const f = L.footAt, t = L.topAt, H = RIDE.haul, R = RIDE.rope, up = to === 'top', eh = up ? e : e - R, er = up ? e - H : e;
    if (e >= H + R) return up ? TOP() : FOOT();
    if (eh >= 0 && eh < H) { const k = eh / H, s = k * k * (3 - 2 * k), a = up ? s : 1 - s; return [f[0], f[1] + LIFT.haul * a, f[2], null, 0, LIFT.sling + LIFT.haul * (1 - a)]; }
    const q = smooth(Math.min(1, Math.max(0, er) / R)), k = up ? q : 1 - q;
    return [f[0] + (t[0] - f[0]) * k, f[1] + LIFT.haul + (t[1] - f[1] - LIFT.haul) * k - 4 * LIFT.sag * k * (1 - k), f[2] + (t[2] - f[2]) * k, null, k, LIFT.sling];
  };
  let state, jb, bk = TOP(), was = null, riding = false, stepped = false;
  let walk = null;   /* the steps into the basket: { x, z, y: its floor, to: the points still to be walked to, t, other } */
  let ride = null;   /* a ride in hand: { to, t0 } on the game's clock. The world's flag already says where it ends */
  const where = () => { if (ride) { const r = wayAt(ride.to, G.t - ride.t0); if (r[3]) ride = null; return r; } return basketEnd() === 'foot' ? FOOT() : TOP(); };
  const depart = (to, withYou) => {
    if (ride || !send(to)) return false; const p = G.player; ride = { to, t0: G.t }; say('door', p.pos);
    if (withYou) { riding = true; p.mode = 'talk'; p.faceTo = null; p.act = null; p.block = false; p.target = null; }
    return true;
  };
  /* A landing's one prompt, offered from anywhere on it: ride if the basket is here, call it if it is at the other end */
  const station = (id, end, x, z, y, r, label) => out.spots.push({ id, x, z, y, r, label,
    when() { if (!works() || busy || ride || riding) return false; this.label = basketEnd() === end ? label : 'Call the basket'; return true; },
    act: (s, h) => {
      if (busy || ride || !works()) return; const p = G.player, other = end === 'foot' ? 'top' : 'foot';
      if (basketEnd() !== end) { if (depart(end, false)) G.emit('note', 'The basket is coming.'); return; }
      /* into the basket on their own feet, by its gap, and away (Session 4066: it was a blink of dark, over what is two or three steps) */
      const q = end === 'foot' ? L.footAt : L.topAt, m = [q[0] + Math.cos(GAP) * (LIFT.r + 0.35), q[2] + Math.sin(GAP) * (LIFT.r + 0.35)];
      busy = true; p.mode = 'talk'; p.act = null; p.block = false; p.target = null; p.faceTo = null; p.vel.set(0, 0, 0);
      walk = { x: p.pos.x, z: p.pos.z, y: q[1], to: Math.hypot(p.pos.x - q[0], p.pos.z - q[2]) < LIFT.r ? [[q[0], q[2]]] : [m, [q[0], q[2]]], t: 0, other };
    } });
  station('redmouth:ride-up', 'foot', LIFT.stage.x, LIFT.stage.z, L.ys, 5.2, 'Ride the basket up');
  station('redmouth:ride-down', 'top', topMid[0], topMid[1], YT, 3.8, 'Ride the basket down');

  /* the line in the hand: one strip from the top anchor to whoever carries it, sagging as a rope does. Drawn only */
  const LN = 28, lineGeo = new THREE.BufferGeometry(), linePos = new Float32Array((LN + 1) * 3 * 3), lineNor = new Float32Array((LN + 1) * 3 * 3);
  { const idx = []; for (let i = 0; i < LN; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + (k + 1) % 3; idx.push(a, b, a + 3, b, b + 3, a + 3); }
    lineGeo.setIndex(idx); lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3)); lineGeo.setAttribute('normal', new THREE.BufferAttribute(lineNor, 3)); }
  const line = new THREE.Mesh(lineGeo, new THREE.MeshLambertMaterial({ color: NEW, side: THREE.DoubleSide })); line.frustumCulled = false; line.visible = false; line.name = 'redmouth:line'; g.add(line);
  const lineTo = (hx, hy, hz) => {
    const a = L.topRope, dx = hx - a[0], dy = hy - a[1], dz = hz - a[2], len = Math.hypot(dx, dy, dz), flat = Math.hypot(dx, dz) || 1e-3, sag = Math.min(0.09 * flat, 26), rr = 0.035;
    const sx = -dz / flat, sz = dx / flat;   /* level, across the line */
    for (let i = 0; i <= LN; i++) {
      const t = i / LN, x = a[0] + dx * t, z = a[2] + dz * t; let y = a[1] + dy * t - 4 * sag * t * (1 - t);
      /* it never dips into the sea, nor far under the lower end */
      y = Math.max(y, Math.min(a[1], hy) - 1.2 * Math.sin(Math.PI * t), Land.waterAt(x, z) + 0.25 * Math.sin(Math.PI * t));
      for (let k = 0; k < 3; k++) { const th = k * 2.094, c = Math.cos(th), s = Math.sin(th), o = (i * 3 + k) * 3; linePos[o] = x + sx * c * rr; linePos[o + 1] = y + s * rr; linePos[o + 2] = z + sz * c * rr; lineNor[o] = sx * c; lineNor[o + 1] = s; lineNor[o + 2] = sz * c; }
    }
    lineGeo.attributes.position.needsUpdate = true; lineGeo.attributes.normal.needsUpdate = true; return len;
  };
  /* let go of: a death, a rest or a journey leaves the line hanging at the top, to be taken up again there */
  const letGo = () => { if (drop()) G.emit('note', 'The line slips from your hand. It hangs at the top of the old road.'); };
  for (const ev of ['playerDead', 'resting', 'rest', 'travelled']) G.on(ev, letGo);

  const apply = (st, j) => {
    state = st; jb = j; ride = null; riding = false;
    const sails = st === 'boat', list = out.boats ? out.boats.list : null, isNew = j === 'held' || j === 'fast' || j === 'done', whole = j === 'fast' || j === 'done';
    frayed.visible = !whole; wound.visible = ropeA.visible = ropeB.visible = fall.visible = whole; cut.visible = !isNew; fallOld.visible = !whole; knotAt.visible = isNew;
    laid.visible = j === 'given'; laidSolid(j === 'given');
    sides.foot(false); sides.top(false); was = null; BK.body.rotation.set(0, 0, 0);
    big.hull.visible = !sails; big.solid(!sails); big.row.hull.visible = sails;
    if (list) { const i = list.indexOf(big.row); if (sails && i < 0) list.push(big.row); else if (!sails && i >= 0) list.splice(i, 1); }
  };
  /* The one who rides. It is stepped before the player each frame (first among `G.actors`), so that the basket's floor
     is under their feet when their own step looks for it: the basket and its rider are then drawn in one place */
  const rider = {
    update(dt) {
      stepped = true;
      if (G.zone !== 'vale' || state === undefined) { riding = false; if (walk) { walk = null; busy = false; } return; }
      const p = G.player;
      if (walk) {
        const w = walk; w.t += dt;
        if (p.dead || p.mode !== 'talk' || G.talking) { walk = null; busy = false; }   /* (struck, or called away) */
        else {
          const [x, z] = w.to[0], dx = x - w.x, dz = z - w.z, l = Math.hypot(dx, dz), go = Math.min(l, RIDE.board * dt); if (l > 1e-3) { w.x += dx / l * go; w.z += dz / l * go; p.vel.set(dx / l * RIDE.board, 0, dz / l * RIDE.board); p.yaw = dampAngle(p.yaw, Math.atan2(-dx, -dz), 9, dt); }
          p.pos.x = w.x; p.pos.z = w.z; if (w.to.length === 1) p.pos.y = Math.max(p.pos.y, w.y); p.grounded = true; p.airT = 0;
          if (l - go < 0.02) { w.to.shift(); if (!w.to.length) { walk = null; busy = false; p.mode = 'move'; p.vel.set(0, 0, 0); depart(w.other, true); } }
        }
      }
      bk = where();
      floor.x = bk[0]; floor.z = bk[2]; floor.y = bk[1];
      if (bk[3] !== was) {
        if (was) sides[was](false); if (bk[3]) sides[bk[3]](true);
        /* it is set down: whoever rode has their feet again */
        if (bk[3] && riding) { riding = false; if (p.mode === 'talk' && !G.talking) p.mode = 'move'; }
        was = bk[3];
      }
      if (riding) { if (p.dead || p.mode !== 'talk') riding = false; else { p.pos.set(bk[0], bk[1], bk[2]); p.vel.set(0, 0, 0); p.grounded = true; p.airT = 0; } }
    },
  };
  return {
    lift: L, big, coil, five, her, rider, basket: BK.body, line,
    get riding() { return riding; }, get moving() { return !!ride; }, get state() { return state; }, get job() { return jb; }, basketNow: () => bk,
    update(dt, hour, t, p, run) {
      const st = flag(FLAG) || null, j = job(); if (st !== state || j !== jb) apply(st, j);
      const got = !!flag(TAKEN); if (coil.mesh.visible === got) { coil.mesh.visible = !got; coil.solid(!got); }
      if (G.actors[0] !== rider) { const i = G.actors.indexOf(rider); if (i >= 0) G.actors.splice(i, 1); G.actors.unshift(rider); }
      if (!run || !stepped) { bk = where(); floor.x = bk[0]; floor.z = bk[2]; floor.y = bk[1]; }
      const top = [bk[0], bk[1] + bk[5], bk[2]], ring = [bk[0], bk[1] + 2.3, bk[2]], whole = jb === 'fast' || jb === 'done';
      BK.body.position.set(bk[0], bk[1], bk[2]); BK.body.rotation.z = bk[3] ? 0 : 0.03 * Math.sin(t * 1.3); BK.body.rotation.x = bk[3] ? 0 : 0.025 * Math.sin(t * 0.9 + 1);
      block.position.set(top[0], top[1], top[2]); span(whole ? fall : fallOld, ring, top);
      if (whole) { span(ropeB, top, L.topRope); span(ropeA, L.footRope, top); }
      /* the line in the hand; and it is let go of anywhere but under the vale's sky */
      const held = jb === 'held' && count(ROPE) > 0;
      if (held && (p.dead || Math.hypot(p.pos.x - L.topRope[0], p.pos.z - L.topRope[2]) > RIDE.reach)) letGo();
      line.visible = held && !p.dead; if (line.visible) lineTo(p.pos.x + Math.cos(p.yaw) * 0.24, p.pos.y + 0.98, p.pos.z - Math.sin(p.yaw) * 0.24);
      stepped = false;
      const sea = state === 'boat', warm = jb === 'done'; for (const b of five) b.update(dt, hour, p, sea, warm);
    },
  };
}
