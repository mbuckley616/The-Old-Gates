/* global THREE */
// The giant who holds up the mountain, fought (Session 4036): the first part of it, on his test links alone (`titan-fight` and the rest; the world's flag `titan`).
// His body, and how he is climbed, are actors/titan.js; what the whole fight is, blow by blow, is the page at the head of docs/devlog/4036.md.
//
// HE IS ONLY AS STRONG AS WHAT HE LEANS ON. Kneeling, his shoulder is 57 m up and his arm 53 long: he cannot touch the floor but by leaning out over it, so each blow puts
// his weight on one hand. 
// ONE THING OF HIS GLOWS AT A TIME, AND IT IS THE THING TO HIT (Session 4086; actors/titan-eyes.js). His eyes are always there to be struck by whoever is before them, and he lifts you to them himself; struck two or
// three times he brings his own hand down on his own face, and if you have got away his brow stands open. For one who stays on the floor it is the wrist he leans on (enough of it, and that arm folds and he comes down).
//   Three faces, three fighters: the one on whose side you stand fights you, with the arms on either side of it.
//     0 the sharp one  sees you: the PALM hangs over you and follows, and falls; it lies there, and who gets on it is lifted up to be looked at. One far off is SWEPT.
//     1 the worn one   two FISTS, one after the other; each sends a ring through the floor, and the second is stuck in it.
//     2 the third      is blind: a hand laid on the floor FEELS who runs or strikes. Walk.
//   To one who is on him: the SLAP, which he lands on himself if you have gone; and the SHRUG, which who holds on to a steep face sits out. To one no hand can reach: a STONE.
//   A face put out drops both its arms, and they hang there, a way up him.
// How he moves: his chest leans on the ball of his waist (`chest`), as far as the hand he is using needs (`need`), and each hand is somewhere (`arms[k].now`) and the arm is worked out from it.
// Every place here is his own metres (titan.js), every time the game's, every roll that decides anything off a stream keyed by his id and a count. Nothing is saved. All numbers are first guesses but where the entry says so.
import { G, groundMarks } from '../game/ctx.js';
import { strike } from '../game/combat.js';
import { throwDown } from './clearing.js';
import { Input } from '../core/input.js';
import { give, ITEMS, S, setFlag } from '../game/state.js';
import { A3, ARM, ARMS, Grip, HERE, Him, LIT, ZONE, along } from './titan.js';
import * as Walk from './titan-walk.js';
import { second, T2 } from './titan-second.js';
import { third, T3, MEND, TAKEN } from './titan-third.js';
import { eyes } from './titan-eyes.js';
import { angDelta, clamp, damp, lerp, rng, sat, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, Q = THREE.Quaternion;
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _s = new V3(), _p = new V3(), _x = new V3(), _y = new V3(), _z = new V3(), _m = new M4(), _m1 = new M4(), _m2 = new M4(), _q = new Q();
export const TF = {
  hp: 4200, soft: 3.4 /* how much more than its worth a blow does where he glows: an eye, a brow. (Eight to ten of them to a face, his own hand counted) */, near: { bow: 2.8, staff: 4, wand: 4 } /* a shot from before his face does as much in the same time as a blade there; from the floor it is a third of that */, dropped: 0.3 /* what a fall off him takes, of a whole health */, gap: [0.9, 1.6], wrist: 0.35, shot: [0.05, -0.35] /* the same for what is shot from a distance, at a wrist and at a brow: it comes seldomer, and nothing else he has can be reached from there */, afar: 0.6 /* an eye, shot at from the floor */, unheard: -0.9 /* a listening hand struck by one it had not heard: near three times as much */, fold: 130, harder: 45 /* what a wrist takes before the arm folds, and how much more each time */, rock: 62 /* how far the rock has gone up */,
  palm: { up: 21, follow: 11, tell: 2.5, lock: 0.72, lead: 0.42 /* it hangs so far ahead of one who only runs, in seconds of their run */, fall: 0.26, lies: 5.2 }, caught: { after: 0.8 }, sweep: { tell: 1.9, secs: 1.15, half: 0.62, r: [62, 78] },
  fists: { up: 1.5, first: 2.2, second: 3.7, lock: 0.62, fall: 0.24, stuck: 6.6, v: 17, far: 34 }, feel: { lay: 1.7, wait: 15, fold: 70 /* a hand that listens folds sooner: one gets a blow or two in at a time */, run: 2.7, heard: 0.5, warn: 2, quick: 0.95, creep: 3.2 }, slap: { after: 6.5, tell: 2, lock: 0.5, hold: 36, fall: 0.2, self: 150 }, shrug: { tell: 2.2, grip: 22, feet: 34 /* what a second of holding on takes, by the hands and on one's feet */ }, stone: { at: 84, tell: 1.6, fly: 1.7, r: 3.4 },
  down: { fall: 1.15, lies: 12, up: 3 },
};
export const TITAN_KIND = { hp: TF.hp, power: 26, posture: 1e9, armor: 0.8, poise: 1, radius: 1, height: 3, mass: 1e4, walk: 0, run: 0, fight: 0, turn: 0, sight: 200, leash: 1e9, keep: 4, gap: [1, 1], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'giant_fall', bloodless: true, metal: true, name: 'The Three', unique: true, loot: [], gold: [0, 0], think: mind };
export const titanRow = () => ({ id: 'titan:0', kind: 'titan', zone: ZONE, x: 0, z: 47, y: 0, yaw: 0 });
const no = { unblockable: true, parry: false, big: true, heavy: true };
const PALM = { ...no, name: 'ti_palm', dmg: 1.45, post: 3, stop: 0.14 }, SWEEP = { ...no, name: 'ti_sweep', dmg: 1.2, post: 3, stop: 0.12 }, FIST = { ...no, name: 'ti_fist', dmg: 1.6, post: 3, stop: 0.16 }, RING = { ...no, name: 'ti_ring', dmg: 0.5, post: 1, stop: 0.05 }, GRAB = { ...no, name: 'ti_pat', dmg: 1.05, post: 3, stop: 0.14 }, SLAP = { ...no, name: 'ti_slap', dmg: 1.9, post: 3, stop: 0.14 }, STONE = { ...no, name: 'ti_stone', dmg: 1.1, post: 2, stop: 0.1 }, FALL = { ...no, name: 'ti_down', dmg: 1, post: 3, stop: 0.14 };
const KNOCK = { fling: 9, up: 5, lie: 0.7, rise: 0.9 }, LIGHT = { fling: 5, up: 3.6, lie: 0.4, rise: 0.8 };
const hear = (n, v, vol, pitch) => G.sound && G.sound.play(n, { at: { x: v.x, y: v.y, z: v.z }, vol, pitch, carry: [70, 320] });

// ---- where things are
const place = (o, out) => out.copy(o.pos).applyMatrix4(Him.inv), world = (v, out) => out.copy(v).applyMatrix4(Him.at), bear = (v) => Math.atan2(v.x, v.z), polar = (r, b, y, out) => out.set(Math.sin(b) * r, y, Math.cos(b) * r);
const nameOf = (i) => (i >= 0 && Him.body.stones[i] ? Him.body.stones[i].name : ''), OF = (k) => ARMS[k].i;
/* the stone of his that someone is on, or '' (the floor he broke is the floor) */
const on = (p) => { if (p !== G.player || p.zone !== HERE.zone) return ''; const n = Grip.on ? nameOf(Grip.s) : (p.grounded || p.airT < 0.5) && p.deck === Him.body ? nameOf(p.stone) : ''; return n === 'floor' || n === 'hips' && Walk.W.on ? '' : n; };
/* the hand's own frame: P its palm's middle, f the way its fingers point, u the way its palm looks */
const turned = (f, u, out) => { _z.copy(f).normalize(); _y.copy(u).addScaledVector(_z, -u.dot(_z)).normalize(); _x.crossVectors(_y, _z); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); };
const DOWN = new V3(0, -1, 0), UP = new V3(0, 1, 0), WRIST = [1, -1].map((s) => new V3((ARM.wr[0] - ARM.palm[0]) * s, ARM.wr[1] - ARM.palm[1], ARM.wr[2] - ARM.palm[2]));
const wristAt = (k, P, q, out) => out.copy(WRIST[ARMS[k].s > 0 ? 0 : 1]).applyQuaternion(q).add(P);

// ---- him, as he is posed for a fight
const HANDS = ARMS.map(() => ({ now: { P: new V3(), q: new Q(), curl: 0 }, to: { P: new V3(), q: new Q(), curl: 0 }, from: { P: new V3(), q: new Q(), curl: 0 }, t: 1, dur: 1, arc: 0, free: true, dead: false, took: 0, need: TF.fold, band: new V3(), lit: 0, short: 0 }));
const chest = { x: 0, z: 0, tw: 0, vx: 0, vz: 0, vt: 0, wx: 0, wz: 0, wt: 0, rate: 2.2, bx: 0, by: 0, bz: 0 /* how far the ball of his waist has gone from where he knelt */, C: new M4() }, heads = { nod: 0, nodB: 0, want: 0, wantB: 0, roll: 0, wantR: 0, M: new M4(), rate: 2 };
const lean = (x, z, tw, out) => { const a = Math.hypot(x, z); out.makeTranslation(0, 20, 0); if (a > 1e-5) out.multiply(_m.makeRotationAxis(_c.set(z / a, 0, -x / a), a)); return out.multiply(_m.makeRotationY(tw)).multiply(_m.makeTranslation(0, -20, 0)); };
/* how he must lean for arm `k` to have its wrist at W: { x, z, tw } */
const shB = ARMS.map((A) => Math.atan2(A.sh.x, A.sh.z));
function need(k, W, out = {}) {
  const A = ARMS[k], b = bear(W), tw = clamp(angDelta(shB[k], b), -0.62, 0.62), most = A.l1 + A.l2 - 1.6; let best = 1e9, ba = 0;
  for (let a = 0; a <= 1.02; a += 0.04) { lean(Math.sin(b) * a, Math.cos(b) * a, tw, _m2); const d = _b.copy(A.sh).applyMatrix4(_m2).distanceTo(W); if (d < most) { ba = a; best = 0; break; } if (d < best) { best = d; ba = a; } }
  out.x = Math.sin(b) * ba; out.z = Math.cos(b) * ba; out.tw = tw; return out;
}
const leanTo = (n, rate) => { chest.wx = n.x; chest.wz = n.z; chest.wt = n.tw || 0; if (rate) chest.rate = rate; };
const upright = (rate = 1.6) => leanTo({ x: 0, z: 0, tw: 0 }, rate);
/* a hand sent somewhere: `P` its place, `f` and `u` its fingers' way and its palm's; there in `dur`, by a way that bows up by `arc` */
function send(k, P, f, u, dur, o = {}) { const h = HANDS[k]; h.free = false; h.from.P.copy(h.now.P); h.from.q.copy(h.now.q); h.from.curl = h.now.curl; h.to.P.copy(P); if (f) turned(f, u, h.to.q); if (o.curl !== undefined) h.to.curl = o.curl; h.t = 0; h.dur = Math.max(dur, 0.01); h.arc = o.arc || 0; h.hard = !!o.hard; }
const letGo = (k) => { const h = HANDS[k]; if (h.dead) return; h.free = true; h.from.P.copy(h.now.P); h.from.q.copy(h.now.q); h.from.curl = h.now.curl; h.t = 0; h.dur = 2.6; h.arc = 0; h.hard = false; };
/* a hand with nothing to do hangs open before him, one high and one low so that his face is seen between them, and goes with his chest */
function idle(k, h, t) { const A = ARMS[k], s = A.s; _a.set(s * (s > 0 ? 40 : 45) + 1.2 * Math.sin(t * 0.43 + k), (s > 0 ? 68 : 31) + 1.8 * Math.sin(t * 0.37 + k * 1.7), (s > 0 ? 38 : 35) + 1.4 * Math.sin(t * 0.31 + k * 2.3)).applyMatrix4(A.Y).applyMatrix4(chest.C); h.to.P.copy(_a); _d.set(-s * 0.25, -0.35, 1).applyMatrix4(_m2.copy(A.Y)); _e.set(-s * 0.35, -1, -0.1).applyMatrix4(_m2); turned(_d, _e, h.to.q); h.to.curl = 0.35 + 0.08 * Math.sin(t * 0.5 + k); }
/* and one that is done hangs from its shoulder to the floor between his knees */
function limp(k, h) { const A = ARMS[k]; _a.copy(A.sh).applyMatrix4(chest.C); const b = bear(_a); polar(39, b, 9.5, h.to.P); _d.set(Math.sin(b), -0.35, Math.cos(b)); turned(_d, UP, h.to.q); h.to.curl = 0.5; }
const G2 = 0.35;
/* the heads: over the neck as the chest has it, tilted a third as far as it is, bowed toward `B` by `nod`, laid over on one cheek by `roll`, and turned by `look` */
function headAt(C, x, z, nod, B, roll, look, H) { const a = Math.hypot(x, z); _s.set(0, 58, 0).applyMatrix4(C); H.makeTranslation(_s.x, _s.y, _s.z); if (Math.abs(roll) > 1e-4) H.multiply(_m.makeRotationAxis(_c.set(Math.sin(B), 0, Math.cos(B)), roll)); if (Math.abs(nod) > 1e-4) H.multiply(_m.makeRotationAxis(_c.set(Math.cos(B), 0, -Math.sin(B)), nod)); if (a > 1e-5) H.multiply(_m.makeRotationAxis(_c.set(z / a, 0, -x / a), a * G2)); return H.multiply(_m.makeRotationY(look)).multiply(_m.makeTranslation(0, -58, 0)); }
function pose(dt) {
  const t = Him.t, e = Fight.e; { /* his weight: he goes over slowly, and comes to rest */ const w = chest.rate, K = w * w, D = 2 * w * 0.92; for (const [p, v, q] of [['x', 'vx', 'wx'], ['z', 'vz', 'wz'], ['tw', 'vt', 'wt']]) { chest[v] += ((chest[q] - chest[p]) * K - chest[v] * D) * dt; chest[p] += chest[v] * dt; } }
  const br = 0.006 * Math.sin(t * 0.8), sh = e.shiver * 0.012; lean(chest.x + br + sh * Math.sin(t * 31), chest.z + sh * Math.sin(t * 37 + 1), chest.tw + sh * Math.sin(t * 29 + 2), chest.C); if (Walk.W.on) { const E = chest.C.elements; E[12] += chest.bx; E[13] += chest.by; E[14] += chest.bz; }
  const B = Him.body, set = (n, m) => B.bones[Him.no[n]].matrixWorld.multiplyMatrices(Him.at, m); set('floor', _m1.makeTranslation(0, -Walk.W.sunk * Walk.GO.slabs, 0)); set('hips', _m1.makeTranslation(0, -Walk.W.sunk * Walk.GO.sink, 0)); set('chest', chest.C);
  /* the heads: over the neck, held nearer upright than the chest is, bowed toward `nodB` by `nod`, and turned a little to whoever is there */
  heads.nod = damp(heads.nod, heads.want, heads.rate, dt); heads.nodB += angDelta(heads.nodB, heads.wantB) * (1 - Math.exp(-3 * dt)); heads.roll = damp(heads.roll, heads.wantR, heads.rate, dt); const H = headAt(chest.C, chest.x, chest.z, heads.nod, heads.nodB, heads.roll, Him.look + chest.tw * (Walk.W.on ? 1 : 0.4), heads.M); set('head', H);
  for (let k = 0; k < 6; k++) {
    const h = HANDS[k], A = ARMS[k], N = h.now; if (h.dead) limp(k, h); else if (h.free) idle(k, h, t); h.t += dt; const u = sat(h.t / h.dur), c = h.hard ? u * u : u * u * (3 - 2 * u);
    N.P.lerpVectors(h.from.P, h.to.P, c); N.P.y += h.arc * Math.sin(Math.PI * c); N.q.slerpQuaternions(h.from.q, h.to.q, c); N.curl = lerp(h.from.curl, h.to.curl, c);
    /* the arm: from the shoulder as it is to the wrist as it is asked for; what it is short by, the hand is short by */
    const S = _s.copy(A.sh).applyMatrix4(chest.C); wristAt(k, N.P, N.q, _e); _d.subVectors(_e, S); let d = _d.length(); const most = A.l1 + A.l2 - 0.05; h.short = Math.max(0, d - most); if (d > most) { N.P.addScaledVector(_d, (most - d) / d); _e.addScaledVector(_d, (most - d) / d); d = most; } _d.normalize();
    /* (the elbow is out and up over a hand on the floor, and out and down under one that hangs before him) */ _p.copy(S); _p.y = 0; _p.normalize().multiplyScalar(0.55); { const lo = smooth(34, 48, _e.y); if (lo > 0) { _b.set(A.s, 0, -0.15).applyMatrix4(_m2.copy(A.Y)); _p.lerp(_b.multiplyScalar(1.1), lo); } _p.y = lerp(0.75, -0.45, lo); } const hi = smooth(60, 90, _e.y); if (hi > 0) { _b.copy(A.pole).normalize(); _p.lerp(_b, hi); } if (h.out > 0) /* (and right out to the side as he holds somebody up to his face, or it is his own forearm that they climb) */ _p.lerp(_b.set(A.s, -0.25, 0.5).applyMatrix4(_m2.copy(A.Y)), h.out); h.out = damp(h.out || 0, h.wide ? 1 : 0, 2.5, dt); _p.addScaledVector(_d, -_p.dot(_d)); if (_p.lengthSq() < 1e-4) _p.copy(A.pole); _p.normalize();
    const q = (d * d + A.l1 * A.l1 - A.l2 * A.l2) / (2 * d), v = Math.sqrt(Math.max(0, A.l1 * A.l1 - q * q)); _b.copy(S).addScaledVector(_d, q).addScaledVector(_p, v);
    const M = _m1.makeRotationFromQuaternion(N.q).setPosition(N.P).multiply(_m2.makeTranslation(-ARM.palm[0] * A.s, -ARM.palm[1], -ARM.palm[2])).multiply(A.Yi); set('ha' + A.n, M);
    { const kx = (ARM.palm[0] - 0.5) * A.s, ky = ARM.palm[1], kz = ARM.palm[2] + 2.9; const f = M.clone().multiply(A.Y).multiply(_m2.makeTranslation(kx, ky, kz)).multiply(_m2.makeRotationX(-N.curl)).multiply(_m2.makeTranslation(-kx, -ky, -kz)).multiply(A.Yi); set('fi' + A.n, f); }
    const fo = along(_b.clone(), _e.clone(), _p.clone(), new M4()); set('up' + A.n, along(S.clone(), _b.clone(), _p.clone(), new M4()).multiply(A.up)); set('fo' + A.n, fo.multiply(A.fo));
    h.band.copy(A.wr).addScaledVector(_c.subVectors(A.wr, A.el).normalize(), -2.4).applyMatrix4(fo);
  }
}
/* a brow, and the point of it nearest to a place (his metres). `x` metres to the side of its middle */
const browAt = (i, x, out, M = heads.M) => { const a = i * A3, z = 5.2 + 12.6 * Math.sqrt(Math.max(0, 1 - (x / 10.4) ** 2)); return out.set(x * Math.cos(a) + z * Math.sin(a), 76.9 - 0.125 * x * x, -x * Math.sin(a) + z * Math.cos(a)).applyMatrix4(M); };
const browNear = (i, q, out) => { let b = 1e9, bx = 0; for (let x = -6; x <= 6; x += 1) { const d = browAt(i, x, _c).distanceToSquared(q); if (d < b) { b = d; bx = x; } } browAt(i, bx, out); return Math.sqrt(b); };

// ---- what a blow of his does
const fresh = () => ({ awake: false, over: false, act: null, face: 0, cool: 2.5, n: 0, got: [0, 0, 0], out: [false, false, false], shiver: 0, onT: 0, noise: 0, heardAt: new V3(), rings: [], stones: [], last: '', lastArm: -1, folds: 0, stage: 1, part: 'stone', partT: -9, hx: 0, hy: 0, hz: 0, struckHim: -9, slaps: 0, brow: [0, 0, 0], swept: 0 });
const R = (e, f, w) => rng('titan:' + f.id + ':' + w + ':' + e.n);
function boom(P, k, size = 1) {
  world(P, _a); const w = _a.clone(), p = G.player, d = Math.hypot(p.pos.x - w.x, p.pos.y - w.y, p.pos.z - w.z); hear('giant_slam', w, 1.5 * k, 0.5 / Math.sqrt(size)); hear('giant_fall', w, 0.5 * k, 0.6); G.cam.shake(clamp(0.95 * k * (1.15 - d / 90), 0.1, 0.95));
  if (G.fx && !G.noDraw) for (let i = 0; i < 90 * k; i++) { const a = Math.random() * TAU, r = (3 + Math.random() * 6) * size; G.fx.soft.emit(w.x + Math.cos(a) * r, w.y - 1.5 + Math.random(), w.z + Math.sin(a) * r, Math.cos(a) * (6 + Math.random() * 9), 1 + Math.random() * 4, Math.sin(a) * (6 + Math.random() * 9), 1.8 + Math.random() * 1.6, 1.3, 0.34, 0.34, 0.35, 0.32, 0.5, 1.6, 1.8); }
}
/* it lands on one, and throws them (kx, kz) */
function lands(f, p, def, T, kx, kz, from) { const e = f.ti; if (p.dead || p.down) return 'none'; world(from, _b); const how = strike(f, p, def, { n: ++f.swingN, charge: 1 }, p.centre(new V3()), _b.x, _b.z); if (how === 'hit' && !p.dead && !p.dying && T) { const l = Math.hypot(kx, kz) || 1; throwDown(p, f, kx / l, kz / l, T); } void e; return how; }
/* who is on him when he shakes or strikes, and has the breath for it, holds: by the hands where they are on a face, and down on one knee where they stood. Only one with nothing left is thrown (his note, Session 4074) */
const knee = (p) => { if (p.mode === 'move' || p.mode === 'attack' || p.mode === 'cast' || p.mode === 'stagger') { p.act = null; p.block = false; p.mode = 'stagger'; p.mt = 0.3; p.vel.x = p.vel.z = 0; } };
/* off him, whoever is on him: out, and with the air to open a glider in. What it takes is never the last of them */
function shed(f, p, out, share, last) { if (Fight.e) Fight.e.spare = G.t + 7;
  if (last && p.hp < p.hpMax * 0.35) { /* one with so little left, who stays for the hand, is killed by it. (It never took the last of them, and one who only clicked sat on his breast and won) */ if (Grip.on) Grip.letGo(p); lands(f, p, SLAP, LIGHT, out.x, out.z, HANDS[f.ti.act.k].now.P); return; }
  const x = out.x, z = out.z, l = Math.hypot(x, z) || 1; if (Grip.on) Grip.letGo(p, x / l * 11, 6, z / l * 11); else { p.vel.set(x / l * 11, 6, z / l * 11); p.grounded = false; p.airT = 0.1; if (p.mode === 'mantle' || p.mode === 'attack' || p.mode === 'roll' || p.mode === 'cast') p.mode = 'move'; /* (never left in the middle of a blow it no longer has) */ } p.stone = -1; p.act = null; p.softFall = true; p.swept = { x: x / l * 15, z: z / l * 15, t: 0 }; f.ti.glided = f.ti.off = true; /* (it has been paid for: the landing costs nothing more) */ Grip.wait = G.t + 1.2; const was = p.hp; p.hp = Math.max(Math.min(was, p.hpMax * 0.08), was - p.hpMax * share); G.emit('playerHurt'); G.cam.shake(0.8); hear('hurt', p.pos, 1); f.ti.sheds = (f.ti.sheds || 0) + 1;
}
/* where a point is in a hand's own frame: x across it, z along its fingers */
const inHand = (k, q, out) => out.copy(q).sub(HANDS[k].now.P).applyQuaternion(_q.copy(HANDS[k].now.q).invert());
/* a hand has come down on the floor: whoever is under it */
function under(f, k, def, fist) {
  const p = G.player, h = HANDS[k]; if (p.zone !== HERE.zone || p.dead || on(p)) return false; place(p, _d); const y = _d.y; inHand(k, _d, _e); const hit = fist ? Math.hypot(_e.x, _e.z - 1) < 5 : Math.abs(_e.x) < 4.5 && _e.z > -5.4 && _e.z < 9.6; if (!hit || y > h.now.P.y + 1.2) return false;
  /* out from under it by the nearer side */
  const s = _e.x < 0 ? -1 : 1, way = new V3(s, 0, 0).applyQuaternion(h.now.q); way.y = 0; way.normalize(); const how = lands(f, p, def, KNOCK, way.x, way.z, h.now.P); const by = Math.max(0, (fist ? 6.2 : 5.3) - Math.abs(_e.x)); p.pos.x += way.x * by; p.pos.z += way.z * by; return how === 'hit';
}
/* where a blow is about to land, for those who ask to be shown (the settings' Attack warnings) */
const mark = (P, y, r, secs) => { if (!groundMarks() || !G.fx) return; world(_a.set(P.x, y + 0.15, P.z), _b); G.fx.ring(_b.x, _b.y, _b.z, r, 0xff5030, secs); };
const ringFrom = (f, P, far = TF.fists.far) => f.ti.rings.push({ x: P.x, y: P.y, z: P.z, r: -1.5 /* (it comes out from under the fist: begun at its edge, it was on whoever had just got clear before they could jump) */, far, hit: false });
/* the floor's height where someone stands, as a hand would find it */
const floorOf = (p) => (p.grounded ? place(p, _d).y : Math.max(0, Him.body.ground(p.pos.x, p.pos.z, p.pos.y, HERE.floor) - HERE.floor));

// ---- his blows. Each is a list of what is done when: `at(T)` is true on the one step that passes T
const ACTS = {
  palm(f, e, a, dt, at, P, r, b) {
    const T = TF.palm, k = a.k, h = HANDS[k]; if (at(0)) { a.P = P.clone(); a.g = floorOf(G.player); hear('giant_lift', world(h.now.P, _a), 1.1, 0.34); send(k, _a.copy(a.P).setY(a.g + T.up), polar(1, b, 0, new V3()), DOWN, 1.5, { curl: 0.1, arc: 5 }); }
    if (a.t < T.tell - T.lock) { a.g = floorOf(G.player); _a.subVectors(P, a.P).setY(0); { const v = G.player.vel; _a.x += v.x * T.lead; _a.z += v.z * T.lead; } const l = _a.length(), m = Math.min(l, T.follow * dt * (a.t < 1.2 ? 2.4 : 1)); if (l > 1e-3) a.P.addScaledVector(_a, m / l); const R0 = Math.hypot(a.P.x, a.P.z); if (R0 > 85) a.P.multiplyScalar(85 / R0); a.b = bear(a.P); h.to.P.set(a.P.x, a.g + T.up, a.P.z); turned(polar(1, a.b, 0, new V3()), DOWN, h.to.q); leanTo(need(k, wristAt(k, _d.set(a.P.x, a.g + 2.2, a.P.z), h.to.q, new V3())), 2.4); }
    if (at(T.tell - T.lock)) { hear('giant_hum', world(h.now.P, _a), 0.8, 0.5); chest.rate = 5; mark(a.P, a.g, 5.6, T.lock + T.fall); }
    if (at(T.tell)) send(k, _a.set(a.P.x, a.g + 2.1, a.P.z), null, null, T.fall, { hard: true });
    if (at(T.tell + T.fall)) { boom(h.now.P, 1); a.hit = under(f, k, PALM); h.lit = 1; h.weight = true; }
    if (a.t > T.tell + T.fall) { const n = on(G.player), mine = n === 'ha' + ARMS[k].n || n === 'fi' + ARMS[k].n; a.held = mine ? (a.held || 0) + dt : 0; if (a.held > TF.caught.after) return next(e, 'caught', { k, face: a.face, up: -1 }); if (a.t > T.tell + T.fall + T.lies) return done(f, e, k); }
  },
  sweep(f, e, a, dt, at, P, r) {
    const T = TF.sweep, k = a.k, h = HANDS[k]; if (at(0)) { a.b = shB[k] + clamp(angDelta(shB[k], bear(P)), -0.3, 0.3); a.r = clamp(r, T.r[0], T.r[1]); a.s = angDelta(a.b, bear(P)) > 0 ? -1 : 1; if (Math.abs(angDelta(a.b, bear(P))) < 0.05) a.s = -ARMS[k].s; a.y = 3; }
    const put = (u) => { const b = a.b + a.s * lerp(T.half, -T.half, u); return { P: polar(a.r, b, a.y, new V3()), f: new V3(Math.sin(b), 0, Math.cos(b)) }; }, q = put(0); if (at(0)) { send(k, q.P, q.f, DOWN, 1.25, { arc: 9, curl: 0.55 }); leanTo(need(k, wristAt(k, q.P, turned(q.f, DOWN, new Q()), new V3())), 2.6); hear('giant_lift', world(q.P, _a), 1, 0.36); }
    if (at(1.25)) { for (let u = 0; u <= 1; u += 0.125) { const m = put(u).P; mark(m, 0, 7, T.tell + T.secs * u - 1.25); } boom(h.now.P, 0.45); hear('giant_drag', world(h.now.P, _a), 1.4, 0.4); }
    if (a.t > T.tell && a.t < T.tell + T.secs) { const u = (a.t - T.tell) / T.secs, v = u * u * (3 - 2 * u), w = put(v); h.t = h.dur; h.from.P.copy(w.P); h.to.P.copy(w.P); turned(w.f, DOWN, h.to.q); leanTo(need(k, wristAt(k, w.P, h.to.q, new V3())), 6);
      if (!a.hit) { const p = G.player; if (!on(p) && !p.dead && !p.down) { place(p, _d); const y = _d.y; inHand(k, _d, _e); const vel = Math.max(1, Math.abs(a.r * T.half * 2 / T.secs) * dt); if (Math.abs(_e.x) < 4.4 + vel / 2 && _e.z > -6 && _e.z < 9.9 && y < a.y + 1.6) { a.hit = true; const d = -a.s; lands(f, p, SWEEP, KNOCK, Math.cos(a.b) * d + Math.sin(a.b) * 0.3, -Math.sin(a.b) * d + Math.cos(a.b) * 0.3, h.now.P); } } }
      if (G.fx && !G.noDraw) for (let i = 0; i < 6; i++) { world(h.now.P, _a); G.fx.soft.emit(_a.x + (Math.random() - 0.5) * 12, HERE.floor + 0.5 + Math.random() * 2, _a.z + (Math.random() - 0.5) * 12, 0, 2 + Math.random() * 4, 0, 1.6, 1.3, 0.34, 0.34, 0.35, 0.3, 0.4, 1.4, 1.6); } }
    if (at(T.tell)) hear('giant_drag', world(h.now.P, _a), 1.8, 0.5); if (at(T.tell + T.secs)) { boom(h.now.P, 0.5); h.lit = 1; h.weight = true; } if (a.t > T.tell + T.secs + 1.5) return done(f, e, k);
  },
  fists(f, e, a, dt, at, P, r, b) {
    const T = TF.fists, S = [a.k, a.k2]; if (at(0)) { a.L = [P.clone(), P.clone()]; a.g = [0, 0]; hear('giant_lift', world(HANDS[a.k].now.P, _a), 1.3, 0.3); }
    /* both go up over him, and wait there */
    const up = (k) => _a.set(ARMS[k].s * 17, 92, 30).applyMatrix4(ARMS[k].Y).applyMatrix4(chest.C); if (at(0)) for (const k of S) send(k, up(k), polar(1, b, 0.4, new V3()), DOWN, T.up, { curl: 1.75, arc: 4 });
    [T.first, T.second].forEach((L, j) => { const k = S[j], h = HANDS[k]; if (a.t < L - T.lock) { h.to.P.copy(up(k)); const w = a.L[j]; w.copy(P); a.g[j] = floorOf(G.player); const R0 = Math.hypot(w.x, w.z); if (R0 > 84) w.multiplyScalar(84 / R0); const B = bear(w); a['b' + j] = B; if (j === 0 ? a.t > 0.5 : a.t > T.first + 0.25) leanTo(need(k, wristAt(k, _d.set(w.x, a.g[j] + 3, w.z), turned(polar(1, B, 0, new V3()), DOWN, new Q()), new V3())), j ? 4.6 : 2.6); }
      if (at(L - T.lock)) { chest.rate = 6.5; mark(a.L[j], a.g[j], 5, T.lock + T.fall); hear('giant_hum', world(h.now.P, _a), 0.9, 0.42 + 0.1 * j); } if (at(L)) send(k, _a.set(a.L[j].x, a.g[j] + (j ? 0.8 : 2.6), a.L[j].z), polar(1, a['b' + j], 0, new V3()), DOWN, T.fall, { hard: true, curl: 1.75 });
      if (at(L + T.fall)) { boom(h.now.P, 1.15); under(f, k, FIST, true); ringFrom(f, h.now.P); h.weight = true; h.lit = j ? 1 : 0; if (j) hear('giant_crack', world(h.now.P, _a), 1.4, 0.5); } });
    if (at(T.second - T.lock)) { HANDS[S[0]].weight = false; HANDS[S[0]].lit = 0; letGo(S[0]); } const end = T.second + T.fall + T.stuck; if (at(end - 1.1)) hear('giant_drag', world(HANDS[S[1]].now.P, _a), 1.2, 0.42); if (a.t > end - 1.1) e.shake = S[1]; if (a.t > end) return done(f, e, S[1]);
  },
  /* blind: the hand is laid down and listens through its fingers */
  feel(f, e, a, dt, at, P, r, b) {
    const T = TF.feel, k = a.k, h = HANDS[k]; if (at(0)) { const s = ARMS[k].s; a.P = polar(clamp(r, 58, 80), b - s * 9 / Math.max(r, 40), 0, new V3()); a.g = floorOf(G.player); a.quiet = 0; e.noise = 0; a.P.y = a.g + 2; send(k, a.P, polar(1, bear(a.P), 0, new V3()), DOWN, T.lay, { arc: 6, curl: 0.05 }); leanTo(need(k, wristAt(k, a.P, turned(polar(1, bear(a.P), 0, new V3()), DOWN, new Q()), new V3())), 2); hear('giant_lift', world(h.now.P, _a), 0.6, 0.3); }
    if (at(T.lay)) { boom(h.now.P, 0.25); h.lit = 1; h.weight = true; e.listens = true; a.took0 = h.took; h.need = Math.min(h.need, h.took + T.fold); }
    if (a.t < T.lay) return; if (!a.pat) {
      /* its fingers stir at what it hears */
      h.to.curl = 0.05 + 0.5 * sat(e.noise / T.heard) * (0.6 + 0.4 * Math.sin(a.t * 17)); h.from.curl = h.to.curl; if (e.noise > 0.15 && Math.random() < dt * 5) hear('step_stone', world(h.now.P, _a), 0.8, 0.5);
      /* the first time, it does no more than show that it has: its fingers close on nothing, its head comes round to where the step was, and it goes quiet again */
      if (!e.taught && (e.noise > T.heard || h.took > a.took0 + 1)) { e.taught = true; a.warn = a.t; a.warnB = bear(e.heardAt.lengthSq() ? e.heardAt : P); hear('giant_hum', world(_a.set(Math.sin(a.warnB) * 15, 70, Math.cos(a.warnB) * 15), _b), 1.4, 0.6); hear('giant_drag', world(h.now.P, _b), 1, 0.7); G.cam.shake(0.2); }
      if (a.warn !== undefined && a.t - a.warn < T.warn) { const u = a.t - a.warn; h.to.curl = h.from.curl = u < 0.5 ? 1.3 * sat(u / 0.18) : 1.3 * sat((1.1 - u) / 0.6); Him.look += angDelta(Him.look, clamp(angDelta(2 * A3, a.warnB), -0.6, 0.6)) * (1 - Math.exp(-3.5 * dt)); e.noise = 0; a.took0 = h.took; return; }
      /* and it creeps toward the last of it */
      if (e.noise > 0.05) { _a.subVectors(e.heardAt, a.P).setY(0); const l = _a.length(); if (l > 5) { a.P.addScaledVector(_a, Math.min(T.creep * dt, l) / l); h.to.P.copy(a.P); h.from.P.copy(a.P); leanTo(need(k, wristAt(k, a.P, h.to.q, new V3())), 2); } }
      if (h.took > a.took0 + 1) { e.heardAt.copy(P); e.noise = 9; } if (e.noise > T.heard) { a.pat = a.t; e.pats = (e.pats || 0) + 1; h.lit = 0; h.weight = false; const w = a.W = e.heardAt.clone(), R0 = Math.hypot(w.x, w.z); if (R0 > 84) w.multiplyScalar(84 / R0); a.g = floorOf(G.player); mark(w, a.g, 5.6, T.quick); send(k, _b.set(lerp(a.P.x, w.x, 0.8), a.g + 12, lerp(a.P.z, w.z, 0.8)), polar(1, bear(w), 0, new V3()), DOWN, T.quick - 0.2, { curl: 0 }); hear('giant_drag', world(h.now.P, _a), 1.3, 0.6); leanTo(need(k, wristAt(k, _d.set(w.x, a.g + 2.1, w.z), h.to.q, new V3())), 4.5); }
      else if (a.t > T.lay + T.wait) { e.listens = false; return done(f, e, k); } return; }
    const u = a.t - a.pat, q = T.quick; if (u >= q - 0.2 && u - dt < q - 0.2) send(k, _a.set(a.W.x, a.g + 2.1, a.W.z), null, null, 0.2, { hard: true }); if (u >= q && u - dt < q) { boom(h.now.P, 0.9); under(f, k, GRAB); h.lit = 1; h.weight = true; } if (u > q + 0.9) { /* and listens again, twice at the most */ if ((a.pats = (a.pats || 0) + 1) < 3) { a.pat = 0; a.P.copy(a.W).setY(a.g + 2); a.t = T.lay + 1; e.noise = 0; a.took0 = h.took; } else { e.listens = false; return done(f, e, k); } }
  },
  /* at one who is on him: a hand comes over, and down on where they are. If they have gone, it is himself */
  slap(f, e, a, dt, at, P) {
    const T = TF.slap, k = a.k, h = HANDS[k], out = (v, o) => { o.copy(v); const up = Walk.W.on ? v.y > 46 : v.y > 60, c = up ? _b.set(0, 72, 0).applyMatrix4(heads.M) : Walk.W.on ? _b.set(0, 42, 0).applyMatrix4(chest.C) : _b.set(0, 0, 0); o.set(v.x - c.x, 0, v.z - c.z); if (o.lengthSq() < 1) o.set(0, 0, 1); return o.normalize(); };
    if (at(0)) { a.P = P.clone(); a.o = out(P, new V3()); { const w = Walk.W.on && Walk.W.hands.find((q) => q.k === k); if (w) { w.own = true; w.up = false; } } hear('giant_lift', world(P, _a), 1, 0.42); hear('giant_hum', _a, 1, 0.5); upright(1.8); }
    if (a.t < T.tell - T.lock) { a.P.lerp(P, 1 - Math.exp(-6 * dt)); out(a.P, a.o); } e.hot = sat(a.t / 0.5); const f2 = _d.set(-a.o.z * ARMS[k].s * -1, 0.35, a.o.x * ARMS[k].s * -1), u2 = _e.copy(a.o).negate();
    const hang = _p.copy(a.P).addScaledVector(a.o, 13); hang.y += 2; if (at(0)) send(k, hang, f2, u2, T.tell * 0.75, { curl: 0.1, arc: 4 }); else if (a.t < T.tell) { h.to.P.copy(hang); turned(f2, u2, h.to.q); }
    if (at(T.tell - T.lock)) { if (!on(G.player)) { /* nobody there: he stays his hand. (One who stepped on and off his breast had him beat himself to death, 22 times) */ e.hot = 0; e.onT = 0; return done(f, e, k); } mark(a.P, a.P.y, 5.5, T.lock + T.fall); }
    if (at(T.tell)) send(k, _p.copy(a.P).addScaledVector(a.o, 1.6), null, null, T.fall, { hard: true });
    if (at(T.tell + T.fall)) { e.hot = 0; boom(h.now.P, 0.8, 0.8); const p = G.player, n = on(p); place(p, _d); const d = _d.distanceTo(a.P); if (n && d < 6.2) { e.swatted = (e.swatted || 0) + 1; if (p.stam >= T.hold && p.hp >= p.hpMax * 0.35) { /* it hurts them, and they are still there */ p.spend(T.hold); p.hp -= p.hpMax * 0.2; if (!Grip.on) knee(p); G.emit('playerHurt'); G.cam.shake(0.8); hear('hurt', p.pos, 1); } else shed(f, p, a.o, 0.3, true); } else if (!a.miss) { a.miss = true; wound(f, a.face, TF.slap.self * Math.max(0.2, Math.pow(0.7, e.slaps++)) /* (and he learns) */, a.P); e.shiver = 1; hear('giant_crack', world(a.P, _a), 1.6, 0.4); } }
    if (a.t > T.tell + T.fall) e.shiver = damp(e.shiver, 0, 2, dt); if (a.t > T.tell + T.fall + 0.9) { e.onT = 1.5; return done(f, e, k); }
  },
  /* he shakes them off: two seconds of a tremble that grows, and then who has breath to hold with stays */
  shrug(f, e, a, dt, at) { const T = TF.shrug.tell; if (at(0)) a.again = G.t - (e.shook ?? -9) < 5; /* (one who sits out one shake is thrown by the next that follows on it: resting on a finger of his last hand, one was shaken fifty times and never moved) */ if (at(0)) hear('giant_drag', world(_a.set(0, 50, 0), _b), 1.4, 0.55); e.shiver = a.t < T ? 0.25 * a.t / T : a.t < T + 0.7 ? 1.6 : damp(e.shiver, 0, 6, dt); if (at(T)) { hear('giant_burst', world(_a.set(0, 50, 0), _b), 1.2, 0.5); G.cam.shake(0.6); } if (a.t > T && a.t < T + 0.7) { const p = G.player, n = on(p); if (n && n !== 'hips') { p.spend((Grip.on ? TF.shrug.grip : TF.shrug.feet) * dt); if (p.stam <= 0 || a.again && a.t > T + 0.4) { place(p, _d); shed(f, p, _d.setY(0), 0.12); } else if (!Grip.on) knee(p); } } if (a.t > T + 1.1) { e.shiver = 0; e.onT = 2.5; e.shook = G.t; return done(f, e, -1); } },
  /* at one by the walls: a slab out of the ring he has broken */
  stone(f, e, a, dt, at, P, r, b) {
    const T = TF.stone, k = a.k, h = HANDS[k]; if (at(0)) { const q = polar(60, b, 4, new V3()); send(k, q, polar(1, b, -0.4, new V3()), DOWN, 0.9, { arc: 4, curl: 1.2 }); leanTo(need(k, wristAt(k, q, turned(polar(1, b, 0, new V3()), DOWN, new Q()), new V3())), 2.8); } if (at(0.9)) { boom(h.now.P, 0.5); send(k, polar(46, b, 52, new V3()), polar(1, b, 1, new V3()), DOWN, 0.6, { curl: 1.0 }); upright(3); }
    if (at(T.tell)) { send(k, polar(62, b, 44, new V3()), polar(1, b, 0, new V3()), DOWN, 0.25, { curl: 0.1, hard: true }); hurl(e, h.now.P, P); mark(P, P.y, TF.stone.r, TF.stone.fly); hear('giant_drag', world(h.now.P, _a), 1.3, 0.7); } if (a.t > T.tell + 0.9) return done(f, e, k);
  },
  /* the arm he was leaning on has gone: he comes down between his knees, on his cheek */
  down(f, e, a, dt, at, P) {
    const T = TF.down, k = a.k, i = a.face; if (at(0)) { a.b = gapOf(k); if (a.self) for (let j = 0; j < 6; j++) { const g = gapOf(j); if (Math.abs(angDelta(g, bear(P))) < Math.abs(angDelta(a.b, bear(P))) - 0.05) a.b = g; } /* (his own blow has him over on the side of whoever he meant it for) */ a.b += clamp(angDelta(a.b, bear(P)), -0.2, 0.2); /* (toward whoever did it, and his brow on their side: the way to it is over the broken floor) */ e.folds++; hear('giant_crack', world(HANDS[k].now.P, _a), 1.8, 0.35); hear('giant_hum', _a, 1.2, 0.35); a.L = angDelta(i * A3, a.b); for (let j = 0; j < 6; j++) if (j !== k && !HANDS[j].dead) letGo(j); const q = polar(56, a.b + Math.sign(angDelta(a.b, shB[k])) * 0.6, 6, new V3()); send(k, q, polar(1, bear(q), 0, new V3()), DOWN, T.fall, { hard: true, curl: 0.9 }); }
    if (a.t < T.fall + T.lies) { if (!a.D) { a.side = Math.sin(angDelta(a.b, bear(P))) > 0 ? 1 : -1; a.D = lying(a.b, i, a.side); } const D = a.D; heads.wantR = a.side * CHEEK; leanTo({ x: Math.sin(a.b) * D.a, z: Math.cos(a.b) * D.a, tw: 0 }, 3.4); heads.want = D.nod; heads.wantB = a.b; heads.rate = 4; Him.look += angDelta(Him.look, a.L) * (1 - Math.exp(-5 * dt)); }
    if (at(T.fall)) { browAt(i, 0, _p); boom(_p.clone().setY(1), 1.4, 1.6); hear('giant_fall', world(_p, _a), 1.4, 0.4); const p = G.player; place(p, _d); if (!on(p) && Math.hypot(_d.x - _p.x, _d.z - _p.z) < 12 && Math.abs(angDelta(bear(_d), a.b)) < 0.35 && Math.hypot(_d.x, _d.z) > 40) lands(f, p, FALL, LIGHT, Math.cos(a.b), -Math.sin(a.b), _p.clone()); ringFrom(f, _p.setY(0), 13); }
    e.brow[i] = a.t > T.fall && a.t < T.fall + T.lies + 0.4 ? 1 : 0; if (at(T.fall + T.lies - 1.4)) { hear('giant_drag', world(browAt(i, 0, _p), _a), 1.4, 0.4); } if (a.t > T.fall + T.lies - 1.4) e.shiver = 0.2;
    if (at(T.fall + T.lies)) { e.shiver = 0; upright(1.5); heads.want = heads.wantR = 0; heads.rate = 1.6; hear('giant_lift', world(browAt(i, 0, _p), _a), 1.4, 0.3); } if (a.t > T.fall + T.lies + T.up) return done(f, e, k);
  },
  /* a face goes dark, and its two arms are done. (What comes after is titan-second.js) */
  dark(f, e, a, dt, at) {
    const i = a.face; if (at(0)) { e.out[i] = true; e.brow[i] = 0; e.glided = true; G.player.softFall = true; upright(1.3); heads.want = heads.wantR = 0; hear('giant_wake', world(browAt(i, 0, _p), _a), 1.6, 0.4); hear('giant_crack', _a, 1.8, 0.3); G.cam.shake(0.8); }
    e.shiver = a.t < 3 ? 0.7 * (1 - a.t / 3) : 0; LIT.uAlive.value[i] = lerp(1, 0.02, sat(a.t / 2.5)); if (at(1.2)) for (let k = 0; k < 6; k++) if (OF(k) === i) { const h = HANDS[k]; h.dead = true; h.free = false; h.lit = 0; h.from.P.copy(h.now.P); h.from.q.copy(h.now.q); h.from.curl = h.now.curl; h.t = 0; h.dur = 1.5; h.hard = true; h.arc = 0; } if (at(2.7)) for (let k = 0; k < 6; k++) if (OF(k) === i) boom(HANDS[k].now.P, 0.9);
    if (at(3.6)) { e.stage = 2; e.shiver = 0; return next(e, 'rise', { face: i }); }
  },
};
/* how far he goes over in a gap to come down on his cheek, his face to whoever is before him, with the low end of his brow a blade's reach over the broken floor: tried on his own bones, for the side his head falls to */
const CHEEK = 1.3, UPRIGHT = 0.12;
function lying(b, i, side) {
  const B = Him.body, look = angDelta(i * A3, b), M = new M4(), C = new M4(), v = new V3(); let best = null, bd = 1e9;
  for (let a = 1.4; a < 2.02; a += 0.02) { const x = Math.sin(b) * a, z = Math.cos(b) * a, nod = UPRIGHT - G2 * a; headAt(lean(x, z, 0, C), x, z, nod, b, side * CHEEK, look, M); let d = 0; for (const X of [-6, 6]) { browAt(i, X, v, M); if (X === -6) { d = v.y; continue; } if (v.y > d) browAt(i, -6, v, M); } const l = Math.hypot(v.x, v.z), y = v.y; let g = 1e9; for (const o of [2.5, 5]) { world(_a.set(v.x * (1 + o / l), 14, v.z * (1 + o / l)), _b); B.gather(_b); g = Math.min(g, Math.max(0, B.ground(_b.x, _b.z, _b.y, HERE.floor) - HERE.floor)); } /* (the lower of two places before it: a hand of his that lay there held his brow nine metres up) */ const q = Math.abs(y - g - 2.4); if (q < bd) { bd = q; best = { a, nod, y, g }; } }
  B.gather(G.player.pos); return best;
}
/* the middle of the gap between two knees that an arm's shoulder is over */
const gapOf = (k) => { const A = ARMS[k]; return A.i * A3 + A.s * A3 / 2; };
const next = (e, name, o) => { e.fell = 0; e.act = { name, t: -1e-6, ...o }; e.n++; e.shake = -1; e.hot = 0; return true; };
function done(f, e, k) { if (Walk.W.on) return (Walk.W.two ? Third : Second).done(f, e); const a = e.act; e.last = a.name; e.act = null; e.shake = -1; e.hot = 0; e.listens = false; e.shiver = 0; for (let j = 0; j < 3; j++) e.brow[j] = 0; for (let j = 0; j < 6; j++) { HANDS[j].lit = 0; HANDS[j].weight = HANDS[j].wide = false; if (!HANDS[j].free && !HANDS[j].dead && !e.over) letGo(j); } if (k >= 0) e.lastArm = k; if (!e.over) upright(1.5); heads.want = heads.wantR = 0; const [lo, hi] = TF.gap; e.cool = R(e, f, 'gap').range(lo, hi) * (1.15 - 0.5 * sat(Math.max(...e.got) / (f.hpMax / 3))); return true; }
function hurl(e, from, to, quiet) { const r = Math.hypot(to.x, to.z); void r; let m = null; if (!G.headless) { const g = new THREE.DodecahedronGeometry(2.3, 0); g.scale(1.2, 0.6, 1); m = new THREE.Mesh(g, hurl.mat || (hurl.mat = new THREE.MeshLambertMaterial({ color: 0x4c4f55, flatShading: true, side: THREE.DoubleSide }))); G.scene.add(m); } e.stones.push({ from: from.clone(), to: to.clone(), t: 0, m, quiet }); }
/* what he has when the face that is fighting must go out: a third of him is each one's */
const lowest = (f) => Math.max(1, f.hpMax * (1 - (f.ti.stage || 1) / 3));
/* his writing broken at a face: what it takes from him, and when it is enough */
function wound(f, i, n, P) { const e = f.ti; if (e.over) return; e.got[i] += n; f.hp = Math.max(lowest(f), f.hp - n); f.hpShown = G.t; world(P, _a); if (G.fx) { G.fx.burst(_a, [2.6, 1.7, 0.6], 40, 9, 0.2); G.fx.number(_a.clone(), Math.round(n), 'crit'); } }

// ---- one step of him, in the place of titan.js's clock; and what comes after whoever is on him has been carried
export const Fight = {
  e: fresh(), f: null, holds: false /* he begins with his hands over his head */, near: null /* how near one must come before he minds */,
  begin(f) { this.f = f; this.e = f.ti = fresh(); Eyes.begin(); Object.assign(Walk.W, { on: false, two: false, lifted: false, sunk: 0, lay: null }); chest.bx = chest.by = chest.bz = 0; LIT.uBreak.value = 0; chest.x = chest.z = chest.tw = chest.vx = chest.vz = chest.vt = 0; upright(); heads.nod = heads.want = heads.roll = heads.wantR = 0; Him.mind = this; Him.lift(TF.rock); Him.look = 0; LIT.uAlive.value.fill(1); lean(0, 0, 0, chest.C); for (let k = 0; k < 6; k++) { const h = HANDS[k]; Object.assign(h, { dead: false, free: true, took: 0, need: TF.fold, lit: 0, weight: false, t: 1, dur: 1, arc: 0, hard: false }); idle(k, h, 0); h.now.P.copy(h.to.P); h.now.q.copy(h.to.q); h.from.P.copy(h.to.P); h.from.q.copy(h.to.q); if (this.holds) { /* they are over his head, and nothing is in them: they come down */ h.now.P.copy(ARMS[k].palm); h.now.q.setFromRotationMatrix(ARMS[k].Y); h.now.curl = 0; letGo(k); h.dur = 3.4 + 0.3 * (k % 3); } } if (this.holds) this.e.cool = 4.6; this.holds = false; pose(0); Him.keep(); if (this.first) { const go = this.first; this.first = null; go(f, this.e); } },
  end() { Eyes.end(); if (Him.mind === this) { Him.mind = null; Him.lift(0); for (const n of ['uWrist', 'uBrow', 'uEye']) LIT[n].value.fill(0); LIT.uAlive.value.fill(1); LIT.uBreak.value = 0; Object.assign(Walk.W, { on: false, two: false, lifted: false, sunk: 0 }); } for (const s of this.e.stones) if (s.m) s.m.parent?.remove(s.m); this.e.stones.length = 0; },
  step(dt) {
    const e = this.e, f = this.f, p = G.player; if (!f || f.gone) { this.end(); return; } place(p, _d); const r = Math.hypot(_d.x, _d.z), b = bear(_d), P = _d.clone();
    if (p.act && !Grip.on) Grip.wait = Math.max(Grip.wait || 0, G.t + 0.7);   /* one who is striking at his wrist does not take hold of it */
    /* a fall from him, thrown or carried or their own fault, takes a third at the most and never the last: he is there to be climbed */
    if (e.act && /^(smack|hang|down)/.test(e.act.name)) e.easy = G.t + 7; /* (one who leaps from his own hand has got away: the floor does not take it back) */
    if (on(p)) { e.offY = P.y; e.off = true; } else if (e.off && !p.gliding && !p.grounded && e.offY > 7) { p.softFall = true; e.offY = Math.max(e.offY, P.y); } else if (e.off && p.grounded) { const h = e.offY - P.y; e.off = false; if (h > 4) e.landT = G.t; if (h > 11 && !p.dead && !e.glided && G.t > (e.easy || 0)) { const was = p.hp; p.hp = Math.max(Math.min(was, p.hpMax * 0.08), was - p.hpMax * TF.dropped * sat((h - 6) / 24)); G.emit('playerHurt'); hear('hurt', p.pos, 1); G.cam.shake(0.6); } e.glided = false; } if (e.off && p.gliding) { e.glided = true; e.offY = P.y; p.softFall = false; }
    /* what the blind face can hear: a running step, a roll, a blow */
    const sp = Math.hypot(p.vel.x, p.vel.z), loud = !on(p) && p.grounded && !p.sneak && sp > TF.feel.run || p.mode === 'roll' || !!p.act; if (loud && r < 100) { e.noise = Math.min(1, e.noise + dt * (p.mode === 'roll' || p.act ? 1.6 : 0.9)); e.heardAt.copy(P); } else e.noise = Math.max(0, e.noise - dt * 0.5);
    if (e.awake && !p.dead) {
      /* whose side you are on: a little past the line before it changes, and never to one that is out */
      const W = Walk.W, walks = W.on, wb = walks ? Math.atan2(P.x - W.x, P.z - W.z) - chest.tw : b;
      if (!e.act) { let best = 1e9, bi = e.face; for (let i = 0; i < 3; i++) if (!e.out[i] && Him.awake[i]) { const d = Math.abs(angDelta(i * A3, wb)) - (i === e.face ? 0.16 : 0); if (d < best) { best = d; bi = i; } } e.face = bi; }
      const n = on(p); e.onT = G.t < (e.spare || 0) ? 0 /* (one he has just thrown has a while to find their feet) */ : n ? e.onT + dt * (G.t - e.struckHim < 4 ? (n !== 'hips' ? 1 : 0.7) : n !== 'hips' ? 0.65 : 0.4) /* (one who only climbs is a fly on him, and one who strikes is not; his knees and his waist are a rest, and a rest ends) */ : Math.max(0, e.onT - dt * 2);
      /* who is in the air off him, or down, or has only just come to the ground, is waited for: a blow that has not yet been let go hangs, and none is begun */
      const mercy = e.off && !n || p.down || G.t - (e.landT ?? -9) < 1.3, H = { palm: 1.7, fists: 1.7, sweep: 1.3, stone: 0.85, stamp: 1.3, rake: 1.2, pound: 1.2, drop: 1, charge: 1.1, reach: 0.45, clap: 0.7, butt: 0.65, haul: 0.7, flop: 0.6, cast: 1.2 };
      e.onHim = !!n; if (e.act && walks && e.act.t < 0 && !Walk.still() && !FALLS.has(e.act.name)) { /* (a blow begins when all his hands are down) */ } else if (e.act) { const a = e.act, t0 = a.t; a.t += a.name.startsWith('down') && a.t > 1.3 && a.t < 3 && !(e.browed > G.t - a.t) && browNear(a.face ?? e.face, P, _d) > 7 && (e.fell = (e.fell || 0) + dt) < 10 /* (he lies there for one who is still on the way to him) */ ? 0 : mercy && a.t > 0.02 && a.t < (H[a.name] || 0) ? Math.min(dt, Math.max(0, H[a.name] - 0.02 - a.t)) : dt; (Eyes.ACTS[a.name] || ACTS[a.name] || Second.ACTS[a.name] || Third.ACTS[a.name])(f, e, a, dt, (T) => t0 < T && a.t >= T || T === 0 && t0 < 0, P, r, b); if (e.act === a && !FALLS.has(a.name)) { for (let k = 0; k < 6; k++) { const h = HANDS[k]; if (h.weight && h.took >= h.need) { h.need += TF.harder; h.took = 0; h.lit = 0; h.weight = false; next(e, walks ? W.two ? 'down3' : 'down2' : 'down', { k, face: OF(k) }); break; } } } }
      else if (!e.over && !mercy && (e.cool -= dt) <= 0) walks ? (n || W.two || Walk.settled()) && (W.two ? Third : Second).choose(f, e, P, n) : this.choose(f, e, P, r, b, n);
      if (!e.act && walks) for (const h of W.hands) { const H = HANDS[h.k]; if (H.weight && H.took >= H.need) { H.need += TF.harder; H.took = 0; next(e, W.two ? 'down3' : 'down2', { k: h.k, face: OF(h.k) }); break; } }
      if (!e.over && (!e.act || !DARK.has(e.act.name))) if (f.hp <= lowest(f) + 0.5) { /* a third of him is gone: the face that has lost the most goes out */ for (let k = 0; k < 6; k++) HANDS[k].weight = false; next(e, walks ? W.two ? 'last' : 'dark2' : 'dark', { face: e.got.indexOf(Math.max(...e.got)) }); }
      /* the face that has you turns after you, as far as its neck goes */
      if (walks) { if (!e.act || !e.act.name.startsWith('down')) { const want = n === 'head' || e.over || W.two && W.still || e.act && Eyes.UPS.has(e.act.name) ? Him.look : clamp(angDelta(e.face * A3, wb), W.two ? -0.6 : -1.15, W.two ? 0.6 : 1.15) /* (he goes with the gap between two faces before him: each must come sixty degrees round to look where he goes) */; Him.look += clamp((want - Him.look) * 1.8, -0.9, 0.9) * dt; } } else if (!e.act || e.act.name !== 'down' && !Eyes.UPS.has(e.act.name) && !(e.act.warn && e.act.t - e.act.warn < TF.feel.warn)) { const want = clamp(angDelta(e.face * A3, b), -0.6, 0.6) * (n === 'head' || e.over ? 0 : 1); if (n !== 'head') Him.look += clamp((want - Him.look) * 0.9, -0.32, 0.32) * dt; }
    }
    if (Walk.W.on) (Walk.W.two ? Third : Second).go(dt, f, e, P);
    pose(dt); for (let i = 0; i < 3; i++) { LIT.uEye.value[i] = damp(LIT.uEye.value[i], e.act && e.act.name === 'mends' ? Math.max(0.3 * (i === e.face), smooth(MEND.lit, MEND.lit + 2.5, e.act.t)) /* (the gate mended, all six eyes are lit again, those the fight put out too) */ : e.awake && (!e.over || e.beaten) && !e.out[i] && Him.awake[i] ? (e.act && e.act.name.startsWith('down') && e.act.face === i ? 0 : i === e.face ? e.beaten ? 0.3 * (1 - (e.gone || 0)) : 1 + 0.8 * (e.hot || 0) : 0.18) : 0, 3, dt); } Eyes.tick(dt, f, e, P);
  },
  choose(f, e, P, r, b, n) {
    const i = e.face, ok = (k) => !HANDS[k].dead, near = (q, l) => l.filter(ok).sort((x, y) => HANDS[x].now.P.distanceTo(q) - HANDS[y].now.P.distanceTo(q)), pair = [i, i + 3], a = (k) => Math.abs(angDelta(shB[k], b)), byB = pair.slice().sort((x, y) => a(x) - a(y)), q = R(e, f, 'which')();
    if (Eyes.choose(f, e, P, n)) return; if (n) { if (e.onT > TF.slap.after) { const steep = Grip.on; if (!steep && n !== 'hips' && e.last !== 'shrug' && q < 0.4) return next(e, 'shrug', { face: i }); const l = near(P, [0, 1, 2, 3, 4, 5]).filter((k) => !n.endsWith(ARMS[k].n)); return next(e, 'slap', { k: l[0], face: i }); } e.cool = 0.3; return; }
    if (r > TF.stone.at + 2) return next(e, 'stone', { k: byB[0], face: i });
    if (i === 0) { const k = e.last === 'palm' && e.lastArm === byB[0] && a(byB[1]) < 1.5 ? byB[1] : byB[0]; return next(e, r > 61 && e.last !== 'sweep' && q < 0.36 ? 'sweep' : 'palm', { k, face: 0 }); }
    if (i === 1) return next(e, 'fists', { k: byB[1], k2: byB[0], face: 1 }); return next(e, 'feel', { k: byB[0], face: 2 });
  },
  after(dt) {
    const e = this.e, f = this.f, p = G.player; if (!f) return; const y = on(p) ? 99 : place(p, _d).y;
    for (let i = e.rings.length - 1; i >= 0; i--) { const w = e.rings[i], was = w.r; w.r += TF.fists.v * dt; if (!w.hit && !p.dead && p.zone === HERE.zone && y < 90) { place(p, _d); const d = Math.hypot(_d.x - w.x, _d.z - w.z); if (w.r > 2 && d > was - 0.5 && d < w.r + 0.3 && p.grounded) { w.hit = true; lands(f, p, RING, LIGHT, _d.x - w.x, _d.z - w.z, _e.set(w.x, 0, w.z)); } }
      if (w.r > 2 && G.fx && !G.noDraw) for (let j = 0; j < 26; j++) { const a = Math.random() * TAU; world(_b.set(w.x + Math.cos(a) * w.r, 0, w.z + Math.sin(a) * w.r), _a); G.fx.soft.emit(_a.x, HERE.floor + (w.y > 5 ? w.y - 2 : 0.3), _a.z, Math.cos(a) * 5, 3.4 + Math.random() * 1.5, Math.sin(a) * 5, 0.7, 0.75, 0.42, 0.42, 0.43, 0.55, 3, 1, 1); } if (w.r > w.far) e.rings.splice(i, 1); }
    for (let i = e.stones.length - 1; i >= 0; i--) { const s = e.stones[i]; s.t += dt; const u = sat(s.t / TF.stone.fly), q = _p.lerpVectors(s.from, s.to, u); q.y += 26 * 4 * u * (1 - u) * 0.5; if (s.m) { world(q, s.m.position); s.m.rotation.set(s.t * 4, s.t * 2, 0); } if (u < 1) continue; if (s.m) { s.m.parent?.remove(s.m); s.m.geometry.dispose(); } e.stones.splice(i, 1); boom(s.to, s.quiet ? 0.2 : 0.7, 0.6); place(p, _d); if (!s.quiet && !on(p) && Math.hypot(_d.x - s.to.x, _d.z - s.to.z) < TF.stone.r) lands(f, p, STONE, KNOCK, _d.x - s.to.x, _d.z - s.to.z, s.to); }
    Eyes.after(dt, f, e, p);
    this.stab(dt, p, f, e);
  },
  /* struck while one hangs on to him: a blade driven in at the writing, a brow's or a lit wrist's, one-handed */
  stab(dt, p, f, e) {
    this.wait = Math.max(0, (this.wait || 0) - dt); if (!Grip.on || Grip.leap || p.zone !== HERE.zone || p.dead) return; if (!(this.wait <= 0) || !Input.buffered('attack', 0.2)) return; this.wait = 0.95; if (p.stam < 12) return; p.stam -= 12; p.stamT = G.t; place(p, _d); _d.y += 1.3; let got = -1, eye = false; for (let i = 0; i < 3; i++) { if (e.brow[i] && browNear(i, _d, _e) < 3.2) { got = i; break; } if (Eyes.can(e, i) && Eyes.near(i, _d, _e) < 3) { got = i; eye = true; break; } }
    world(got < 0 ? _d : _e, _a); let part = got < 0 ? 'stone' : eye ? 'eye' : 'brow'; if (got < 0) { const q = touch(e, _a.x, _a.y, _a.z, 0.8); if (q && q[0] === 'wrist') { part = 'wrist'; got = q[1]; } } this.touched(part, got, _a); strike(p, f, { name: 'ti_stab', dmg: 1.5, post: 1, stop: 0.09, big: true }, { n: ++p.swingN, charge: 1 }, _a.clone()); say2('swing', p.pos);
  },
  touched(part, i, w) { const e = this.e; e.part = part; e.partI = i; e.partT = G.t; e.hx = w.x; e.hy = w.y; e.hz = w.z; },
};
const FALLS = new Set(['down', 'down2', 'down3', 'dark', 'dark2', 'rise', 'sink', 'last', 'mends', 'fell', 'taken']), DARK = new Set(['dark', 'dark2', 'rise', 'sink', 'last', 'mends', 'fell', 'taken']);
const Eyes = eyes({ HANDS, heads, chest, send, letGo, turned, hear, world, place, on, boom, next, wound, shed, browAt, browNear, inHand, floorOf, leanTo, need, wristAt, upright, mark, done: (...a) => done(...a) });
const Second = second({ Eyes,  HANDS, chest, heads, TF, send, turned, hear, world, place, on, boom, lands, under, ringFrom, mark, next, R, browAt, headAt, lean, hurl, wound, polar, bear, leanTo, Grip, CHEEK, out: (P) => Third.out(P) });
/* he holds the rock again: his own clock has him, and there is no more fight in him */
const held = () => { const f = Fight.f; Him.t = -0.5; Him.did = 'holds'; Him.look = 0; Fight.end(); Fight.over = true; for (let i = 0; i < 3; i++) Him.shine[i] = Him.awake[i] ? 1 : 0; if (f) f.ti.act = null; };
const Third = third({ Eyes,  HANDS, chest, heads, TF, send, turned, hear, world, place, on, boom, lands, under, ringFrom, mark, next, R, browAt, headAt, lean, CHEEK, Grip, held, hurl, done2: () => Second.done });
const say2 = (n, at) => G.sound && G.sound.play(n, { at, vol: 0.8 });

// ---- what the shared files ask of him (actors/colossus.js has the list)
/* what a point touches: a lit wrist, a brow that is lit or that one has climbed to, or his stone */
function touch(e, x, y, z, pad) {
  /* (a lit place is his stone, and not the air by it: nothing is answered for where there is none of him, as far as his solid shape is known, which is about the player) */ const c = G.player.pos, air = (r) => Math.hypot(c.x - x, c.y - y, c.z - z) < 9 && !Him.body.nearestTo(x, y, z, r + pad, null, _e);
  _p.set(x, y, z).applyMatrix4(Him.inv); const g = Eyes.glow; if (g && g.what === 'wrist') { const h = HANDS[g.i]; if (Math.abs(h.band.y - _p.y) < 6 && Math.hypot(h.band.x - _p.x, h.band.z - _p.z) < 5.3 + pad && !air(0.4)) /* (from the floor up to the top of the writing: a blade reaches what is over it) */ return ['wrist', g.i]; }
  for (let i = 0; i < 3; i++) { if (e.brow[i] && browNear(i, _p, _e) < (e.act && e.act.name === 'hang' ? 2.4 : 1.7) + pad && !air(0.8)) return ['brow', i]; if ((e.brow[i] || Eyes.can(e, i)) && Eyes.near(i, _p, _e) < 0.75 + pad) return [e.brow[i] ? 'brow' : 'eye', i]; /* (an eye that is shut under his open brow is a part of it) */ }
  const q = Him.body.nearestTo(x, y, z, 0.2 + pad, null, _e); return q && nameOf(Him.body.F[q.o + 18]) !== 'floor' ? ['stone', -1] : null;
}
export function attachTitan(f) {
  const root = new THREE.Group(), e0 = () => f.ti, none = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), empty = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)), none); none.userData.flash = { value: 0 }; none.userData.tint = { value: new THREE.Color(0, 0, 0) }; none.userData.glow = { value: 0 }; empty.visible = false; root.add(empty); f.rig = { root, mesh: empty };   /* (his body is titan.js's: this one is empty) */ f.aimAt = new V3(0, 6, 47); f.heavies = false; f.noPush = true; f.unique = true; f.farLock = 140; f.boss = true;
  f.anim = { update() {}, flinch() {}, dispose() {}, blade: () => false, root }; f.physics = () => {}; f.pose = () => {}; f.onStagger = () => { f.post = 0; }; f.onParried = () => {}; f.shove = () => {};
  Object.defineProperty(f, 'armor', { get: () => { const e = e0(), q = e.partT === G.t ? e.part : 'stone', p = G.player, far = Math.hypot(e.hx - p.pos.x, e.hy - p.pos.y, e.hz - p.pos.z) > 10; if (q === 'eye') return Math.hypot(e.hx - p.pos.x, e.hy - p.pos.y, e.hz - p.pos.z) > Eyes.TE.near ? TF.afar : 0; if (far && q !== 'stone') return (q === 'brow' ? TF.shot[1] : TF.shot[0]) - (Walk.W.two ? 0.35 : 0); return q === 'brow' ? 0 : q === 'wrist' ? (e.act && (e.act.name === 'feel' && !e.act.pat || e.act.name === 'hark') ? TF.unheard : TF.wrist) : 0.8; }, set() {}, configurable: true });
  f.soft = () => { const e = e0(); return e.partT !== G.t || e.part === 'stone' ? 0.2 : e.part === 'wrist' ? 1.6 : TF.soft * (e.shotT === G.t && Math.hypot(e.hx - G.player.pos.x, e.hy - G.player.pos.y, e.hz - G.player.pos.z) < 13 ? TF.near[ITEMS[S.c.equip.weapon]?.hand] || 1 : 1); };
  f.centre = (o) => o.copy(f.aimAt); f.headPos = (o) => o.copy(f.aimAt);
  f.within = (x, y, z, pad = 0) => { const q = touch(e0(), x, y, z, pad); if (q) { Fight.touched(q[0], q[1], _a.set(x, y, z)); e0().shotT = G.t; } return !!q; };
  f.swept = (att, b0, t0, b1, t1, out) => { let best = null; for (let s = 1; s <= 3; s++) for (let k = 0; k <= 6; k++) { const u = s / 3, w = k / 6; _a.lerpVectors(b0, b1, u); _b.lerpVectors(t0, t1, u); _a.lerp(_b, w); const X = _a.x, Y = _a.y, Z = _a.z, q = touch(e0(), X, Y, Z, 0.25); if (!q || (best && q[0] === 'stone')) continue; best = q; out.set(X, Y, Z); if (q[0] !== 'stone') { s = 9; break; } } if (best) Fight.touched(best[0], best[1], out); return !!best; };
  /* the view of one who has him marked: toward what is lit, and tipped up for what is high */
  f.eye = (cam, p, dt) => { if (p.down) return; const dx = f.aimAt.x - p.pos.x, dz = f.aimAt.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 1.5) { const go = angDelta(cam.yaw, Math.atan2(-dx, -dz)); cam.yaw += clamp(go * (1 - Math.exp(-4 * dt)), -2.2 * dt, 2.2 * dt) * sat((d - 1.5) / 3); } const up = Math.atan2(f.aimAt.y - p.pos.y - 1.5, d + 4); cam.pitch = damp(cam.pitch, clamp(0.12 - up * 0.45, -0.3, 0.2), 2.2, dt); cam.tiltTo = clamp(up * 0.55 - 0.1, 0, 0.75); cam.eyeFar = damp(cam.eyeFar || 0, 3.4, 2, dt); };
  const hurt = f.onHurt.bind(f); let last = f.hp; f.onHurt = (from, def, kx, kz) => { const e = e0(), lost = Math.max(0, last - f.hp); hurt(from, def, kx, kz); f.act = null; f.mode = 'move'; f.vel.set(0, 0, 0); f.post = 0; if (e.partT !== G.t || e.over || e.out[e.part === 'wrist' ? OF(e.partI) : e.partI]) return f.hp = last; e.struckHim = G.t; if (e.part === 'brow') { e.browed = G.t; e.got[e.partI] += lost; Eyes.throw_(_e.set(e.hx, e.hy, e.hz).applyMatrix4(Him.inv).clone(), _x.set(0, 0.3, 0), 10); } else if (e.part === 'eye') { e.got[e.partI] += lost; const p = G.player; Eyes.struck(f, e.partI, lost, _e.set(e.hx, e.hy, e.hz).applyMatrix4(Him.inv).clone(), Math.hypot(e.hx - p.pos.x, e.hy - p.pos.y, e.hz - p.pos.z) > Eyes.TE.near); } else if (e.part === 'wrist') { HANDS[e.partI].took += lost; e.got[OF(e.partI)] += lost; } if (e.part !== 'stone') { hear('giant_light', _a.set(e.hx, e.hy, e.hz), 1, 0.7); G.fx?.burst(_a, [2.4, 1.6, 0.6], 16, 5, 0.1); } last = f.hp; };
  /* he does not die: the first part ends when a face is out */
  let hp = f.hpMax; Object.defineProperty(f, 'hp', { get: () => hp, set(v) { hp = Math.max(v, lowest(f)); }, configurable: true });
  const tick = f.update.bind(f); f.update = (dt) => { last = hp; const p = G.player; if (f.zone === G.zone && Him.body && p) { if (Fight.f !== f) Fight.begin(f); follow(f, p); } tick(dt); };
  const reset = f.reset.bind(f); f.reset = () => { Fight.end(); reset(); hp = last = f.hpMax; if (Him.body && f.zone === G.zone) Fight.begin(f); }; const dispose = f.dispose.bind(f); f.dispose = () => { if (G.boss === f) G.boss = null; if (Fight.f === f) { Fight.end(); Fight.f = null; } dispose(); };
  f.ti = fresh();
}
const this_ = { s: 1 };   /* which of the two eyes he is marked at */
/* where he is marked: what is lit, else the foot of him nearest you; and his own place goes with it, so that he is never far */
function follow(f, p) { const e = f.ti; place(p, _d); let best = 1e9; const P = _d.clone(), m = _s.set(0, 0, 0), g = Eyes.glow; if (g) { if (g.what === 'wrist') { m.copy(HANDS[g.i].band); best = m.distanceTo(P); m.y = Math.max(1.4, m.y - (best < 12 ? 3.4 : -0.6)); /* (over the broken slabs, for one who shoots) */ } else if (g.what === 'brow') { best = browNear(g.i, P, _e); m.copy(_e); } else { const a = Eyes.eyeAt(g.i, 1, _e).distanceTo(P), b = Eyes.eyeAt(g.i, -1, _e).distanceTo(P); this_.s = a < b - 1 ? 1 : b < a - 1 ? -1 : this_.s; Eyes.eyeAt(g.i, this_.s, m); best = Math.min(a, b); } } const W = Walk.W, cx = W.on ? W.x + Math.sin(W.dir) * 14 : 0, cz = W.on ? W.z + Math.cos(W.dir) * 14 : 0; if (best > 1e8 && W.on) m.set(cx, 30, cz); else if (best > 1e8) { browAt(e.face, 0, _e); const l = Math.hypot(P.x, P.z) || 1; m.set(P.x / l * 20, Math.min(_e.y, 60), P.z / l * 20); } world(m, _b); f.aimAt.lerp(_b, f.aimAt.distanceTo(_b) > 60 ? 1 : 0.12); const l = Math.hypot(P.x - cx, P.z - cz) || 1, r = Math.min(W.on ? 20 : 46, l); world(_a.set(cx + (P.x - cx) / l * r, 0, cz + (P.z - cz) / l * r), f.pos); f.pos.y = HERE.floor; f.home.x = f.pos.x; f.home.z = f.pos.z; f.vel.set(0, 0, 0); }
function mind(f, dt, tg) { const e = f.ti; if (e.over) return true; if (!e.awake && tg && f.zone === G.zone && G.control && (!Fight.near || Fight.near(G.player))) { e.awake = true; f.ai = 'fight'; f.aiT = 0; f.woke = true; G.boss = f; hear('giant_wake', _a.set(0, 60, 0), 1.6, 0.4); G.cam.shake(0.5); } f.mode = 'move'; f.act = null; return true; }

/* for a link: he is out of the floor, two of his faces are done, and `i` is the one that is left */
function lastOf(f, e, i) {
  e.awake = true; f.ai = 'fight'; G.boss = f; e.stage = 3; f.hp = f.hpMax / 3; e.face = i; for (let j = 0; j < 3; j++) { e.out[j] = j !== i; LIT.uAlive.value[j] = j === i ? 1 : 0.02; } const W = Walk.W; Walk.begin((i + 1) % 3, 0, 0, 0); W.sunk = 1; LIT.uBreak.value = 1; W.dir = 0.33; W.tl = W.tilt = 1.05; W.y = 10; chest.tw = chest.wt = 0.33 - i * A3; chest.x = chest.wx = Math.sin(0.33) * 1.05; chest.z = chest.wz = Math.cos(0.33) * 1.05; chest.by = -10; pose(0.02); for (let k = 0; k < 6; k++) { const h = HANDS[k], b = 0.33 + angDelta(0, Math.atan2(ARMS[k].sh.x, ARMS[k].sh.z) - i * A3) * 0.8; h.free = false; h.to.P.set(Math.sin(b) * 46, 4, Math.cos(b) * 46); h.from.P.copy(h.to.P); h.t = h.dur = 1; h.now.P.copy(h.to.P); }
}
/* and he is beaten, and one of his two ends begins */
function beatenOf(f, e, i, how) { next(e, 'sink', { face: i }); e.then = how; }
/* HIS TWO ENDS, asked for by whoever has the gate's seal (game/sealmoment.js' kits): `ends('mend')`, he takes the mountain up again; `ends('take')`, he lies where he fell and it comes down over him.
   Either may be asked for after the other, and `now` has it already done, for one who comes back. It gives the seconds till it is over; and `ends('lies')` has him beaten, and nothing done yet at the seal. His fight need not have been fought on this page: he is
   made to lie where he would have */
const NOBODY = { id: 'titan:ends', hpMax: 3, hp: 1, ai: 'idle', zone: '' };
export function ends(how, now) {
  if (!Him.body) return 0; const name = how === 'mend' ? 'mends' : 'taken', e0 = Fight.e, lies = Him.mind === Fight && e0 && e0.beaten; Fight.ended = how; if (!lies) {
    if (how === 'mend' && !Him.mind) { LIT.uAlive.value.fill(1); LIT.uBreak.value = 0; Him.lift(0); return 0; }
    const f = NOBODY, up = Him.mind ? Him.up : 0, had = Fight.first; f.zone = HERE.zone; Fight.first = null; Fight.begin(f); Fight.first = had; const e = Fight.e; lastOf(f, e, 1); G.boss = null; Object.assign(e, { over: true, beaten: true }); const W = Walk.W; W.two = true; W.live = 1; W.pull = null; W.stand = true; W.a = 1.05; W.hands = ARMS.map((A, k) => ({ k, s: A.s, i: 0, own: false, up: false, P: new V3(), front: true })).filter((h) => OF(h.k) === 1); W.dead = ARMS.map((A, k) => ({ k, rel: angDelta(A3, Math.atan2(A.sh.x, A.sh.z)), P: null })).filter((d) => OF(d.k) !== 1);
    if (!now && !up && how !== 'lies') { /* he has it in his hands now */ Him.lift(0); W.sunk = 0; W.a = 0; W.y = 20; chest.x = chest.wx = chest.z = chest.wz = 0; chest.by = 0; LIT.uAlive.value.fill(1); LIT.uBreak.value = 0; for (let k = 0; k < 6; k++) { const h = HANDS[k]; h.now.P.copy(ARMS[k].palm); h.now.q.setFromRotationMatrix(ARMS[k].Y); h.now.curl = 0; h.to.P.copy(h.now.P); h.to.q.copy(h.now.q); h.from.P.copy(h.now.P); h.from.q.copy(h.now.q); h.t = h.dur = 1; } next(e, 'fell', { face: 1 }); return 3 + TAKEN.stops; }
    next(e, 'last', { face: 1 }); if (now || how === 'lies') hush(() => { for (let i = 0; i < 150; i++) Fight.step(1 / 30); }); }
  if (how === 'lies') { Him.keep(); return 0; } next(Fight.e, name, { face: Walk.W.live }); const secs = how === 'mend' ? MEND.done : TAKEN.stops + 1; if (now) { hush(() => { for (let i = 0; i < secs * 30 + 10 && Him.mind; i++) Fight.step(1 / 30); }); Him.keep(); return 0; } return secs;
}
/* gone through with nothing heard, seen or felt of it */
function hush(fn) { const s = G.sound, x = G.fx, c = G.cam, k = c && c.shake; G.sound = null; G.fx = null; if (c) c.shake = () => {}; try { fn(); } finally { G.sound = s; G.fx = x; if (c) c.shake = k; } }
// ---- his links
export const titanFightJumps = (own) => {
  const kit = () => { own.kit(); give('hunting_bow', 1, true); give('arrow', 200, true); give('old_staff', 1, true); setFlag('titan'); }, row = (name, what, say, at, open) => ({ name, what, say, zone: ZONE, at, hour: 12, setup: kit, open });
  return {
    'titan-fight': row('The giant, fought: the first part', 'A test, and not yet in the game: the first part of the fight. He has three faces, and the one on whose side you stand fights you. Very soon he puts an open hand along the floor, takes you up on it and looks at you: strike his eye. After two or three blows he brings his other hand down on his own face to get at you. Get away from it and he strikes himself, and his brow splits open. Only what glows can be hurt. It ends when one face goes dark.', 'Let him lift you. Strike his eye. When the shadow falls on you, get away.', [28, 82, 0.33], () => { G.cam.pitch = -0.3; }),
    'titan-fight-hand': row('The giant, fought: up in his hand', 'A test, and not yet in the game: you are on the back of his hand as he lifts you to his eyes. Strike an eye. When his other hand comes, run back along the arm, leap, or jump and glide.', 'Strike his eye. Away when his other hand comes.', [33, 68.4, 0.33], () => { Fight.first = (f, e) => { const p = G.player, h = HANDS[0]; e.awake = true; f.ai = 'fight'; G.boss = f; const P = polar(76, 0.45, 2.1, new V3()); send(0, P, polar(1, 0.45, 0, new V3()), DOWN, 0.01); leanTo(need(0, wristAt(0, P, h.to.q, new V3()))); chest.x = chest.wx; chest.z = chest.wz; chest.tw = chest.wt; pose(0.02); Him.keep(); world(_a.copy(h.now.P).setY(h.now.P.y + 3), p.pos); p.vel.set(0, 0, 0); p.grounded = false; e.last = 'palm'; next(e, 'palm', { k: 0, face: 0, b: 0.45, P: P.clone(), g: 0, hit: true }); e.act.t = TF.palm.tell + TF.palm.fall + 0.1; h.weight = true; }; }),
    'titan-fight-face': row('The giant, fought: his face on the floor', 'A test, and not yet in the game: he is coming down with his face to the floor, as he does when you have got clear of his own blow. Run in and strike the glowing brow before he gets up.', 'Run in. Strike the glowing brow.', [77, 45, 1.04], () => { Fight.first = (f, e) => { e.awake = true; f.ai = 'fight'; G.boss = f; next(e, 'down', { k: 0, face: 0 }); }; G.cam.pitch = -0.16; }),
    'titan-fight-up': row('The giant, fought: out of the floor', 'A test, and not yet in the game: the second part of the fight. One face is out. He puts four hands on the floor, tears himself loose at the waist, and comes after you on his hands. Each step is a blow. Every so often he takes you up to look at you: strike his eye, and get away from the hand that comes for you.', 'He is getting up. Let him lift you, and strike his eye.', [30, -84, Math.PI + 0.35], () => { Fight.first = (f, e) => { e.awake = true; f.ai = 'fight'; G.boss = f; e.stage = 2; f.hp = f.hpMax * 2 / 3; e.out[0] = true; LIT.uAlive.value[0] = 0.02; for (let k = 0; k < 6; k++) if (OF(k) === 0) { const h = HANDS[k]; h.dead = true; h.free = false; h.t = h.dur = 1; limp(k, h); h.now.P.copy(h.to.P); h.from.P.copy(h.to.P); h.from.q.copy(h.to.q); } e.face = 1; next(e, 'rise', { face: 0 }); }; G.cam.pitch = -0.2; }),
    'titan-fight-last': row('The giant, fought: the last face', 'A test, and not yet in the game: the third part of the fight. Two faces are out. He drags himself after you on two hands, with his face low. When he throws his head or his whole weight at you and misses, his face is on the floor: strike the glowing brow. When he takes you up, strike his eye.', 'He is down to one face. Get aside when he throws himself at you, then strike what glows.', [26, 74, 0.33], () => { Fight.first = (f, e) => { lastOf(f, e, 1); next(e, 'sink', { face: 1 }); }; G.cam.pitch = -0.1; }),
    'titan-fight-mends': row('The giant, afterwards: he takes the mountain up again', 'A test, and not yet in the game: the end of him if the gate is mended. He goes back to the place he tore himself out of, his knees come up under him, all three faces light, and the rock comes down into his hands.', 'The gate is mended. Watch him take the mountain up again.', [40, 88, 0.42], () => { Fight.first = (f, e) => { lastOf(f, e, 1); beatenOf(f, e, 1, 'mends'); }; G.cam.pitch = -0.32; }),
    'titan-fight-taken': row('The giant, afterwards: he lies where he fell', 'A test, and not yet in the game: the end of him if the power of the gate is taken. The writing in him goes out, and the rock he held for an age comes down over him and stops.', 'Its power is taken. Look at him, and then look up.', [58, 76, 0.7], () => { Fight.first = (f, e) => { lastOf(f, e, 1); beatenOf(f, e, 1, 'taken'); }; G.cam.pitch = -0.2; }),
    'titan-fight-blind': row('The giant, fought: the blind one', 'A test, and not yet in the game: the third face cannot see. Its hand lies on the floor and feels who runs, rolls or strikes. It takes you up as the others do, and its eyes open wide when they are struck. Its fingers go over its own face to find you before they come down: be still, or be gone.', 'Walk. It feels you run.', [-72, -30, -1.97], () => { Fight.first = (f, e) => { e.awake = true; e.face = 2; f.ai = 'fight'; G.boss = f; next(e, 'feel', { k: 2, face: 2 }); }; }),
  };
};
G.titanFight = { lying, gapOf, Eyes, ends, lastOf, limp, Third, T3, MEND, TAKEN, Fight, TF, HANDS, chest, heads, on, browAt, ACTS, next, Walk, T2, Second, turned, DOWN, pose };
