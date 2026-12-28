/* global THREE */
// Orla, who has sat for thirty years on a flat rock before the drowned tower (Session 3830; docs/story/the-sitters.md; every word she says is in
// game/sitters-words.js). The rock is world/seatown.js's (`CAMP`), and so are the ship's berth and the stone; what is hers stands on it and is here.
//   the stone     sleeps until you have been to the bottom of the Vault (`vault_deep`). Tried too early, she hears of it; woken, she is asleep as you come
//   what she sees is not said. What you tell her is `flag('orla')`: 'soup', or 'told'. Leaving before either decides nothing
//   'told'        she rows out while the screen is dark, and her lamp is seen going up the tower and coming down. She is there until you sail away;
//                 after that there is a chair turned away from the water, and cold ashes
//   'soup'        a second chair and more blankets from your next visit; the boat new tarred from the one after
// `V`, a visit: from tying up to sailing off, or to the next loaded game. Everything stands in the town's own numbers, and is only solid while that is held still
// (`Town.pinned`). In the frame of `L` the tower is toward -z and the ship lies on the -x side. Every place and number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Talk, stage, setStage } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { has, sat, sit, sitter, take, told } from '../game/sitters.js';
import { nobodyThere } from '../game/sitters-errands.js';
import { ORLA } from '../game/sitters-words.js';
import { hasMove } from '../game/earned.js';
import { addSpot, after, fadeTo } from '../game/play.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { BIRDS, perch } from '../render/perched.js';
import { lambert } from '../render/shared.js';
import { GLOWS } from './cavedark.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { CAMP } from './seatown.js';
import { Town } from './seatown-live.js';
import { SPIRE, STONE, W as TW } from './seaspire.js';
import { smooth } from '../core/util.js';

const Q = 'one_more_winter', PI = Math.PI, Y0 = CAMP.y;
export const YAW = Math.atan2(CAMP.x, CAMP.z);   /* facing the tower, whose middle is the town's */
const C = Math.cos(YAW), D = Math.sin(YAW);
/* a place on the rock: `x` to the right of one who looks at the tower, `z` behind them */
export const L = (x, z) => [CAMP.x + x * C + z * D, CAMP.z - x * D + z * C];

const V = { w: null, pin: false, landed: false, ate: false, told: false, read: false, row: null, away: false, f: null, made: false };
const woke = () => !!sat('orla:woke'), up = () => !!sat('orla:up'), soup = () => flag('orla') === 'soup', home = () => flag('orla') === 'told', gone = () => home() && !V.told;
const visits = () => sat('orla:visits') || 0;
/* the errand moves on with what has been done, and never back */
const on = (n) => { if (stage(Q) < n) setStage(Q, n); }, far = () => (woke() ? 30 : up() ? 25 : 20);

export const Orla = sitter('orla', { words: ORLA, when: {
  'The first time': () => true,
  'You come back, and the stone has not woken': () => !!sat('orla:met'),
  'You have just touched the stone, too early, and it was cold': () => up() && !woke() && !sat('orla:cold'),
  'The stone has woken for you, and you come back to her camp': () => woke() && !soup() && !home(),
  'You said nothing: your next visit': () => soup(),
  'You said nothing: later visits': () => soup() && visits() >= 2,
  'You said nothing, and have since found the fountain’s stone: once, if she has not marked the falls already': () => soup() && visits() >= 1 && sat('orla:marked') === 'fountain' && hasMove('uisce', 'jump') && !sat('orla:fell'),
  'Wen has asked you, and you have not said it yet': () => !!sat('wen:asked') && !sat('orla:asked'),
  'you have the letter': () => has('orla_letter'),
  'you still have the letter': () => has('orla_letter'),
  'you have his blankets and oil': () => has('orla_oil') && has('wool_blanket', 2),
  'the ring fort’s stone has woken, and you have not told her': () => !!sat('hodge:woke') && !sat('orla:whose'),
  'you have not asked': () => !sat('orla:thirty'),
  'you have not been up': () => !up(),
  'you have, and it was cold': () => up(),
  'you have met her': () => !!sat('orla:met'),
  'you have never met her': () => !sat('orla:met'),
  'you have not found the fountain’s stone': () => !hasMove('uisce', 'jump'),
  'you have found the fountain’s, and not the one behind the falls': () => hasMove('uisce', 'jump') && !hasMove('uisce', 'dodge'),
  'you have found them both': () => hasMove('uisce', 'jump') && hasMove('uisce', 'dodge'),
  'you have onions': () => has('onions') && !sat('orla:onions'),
  'you have one': () => has('wool_blanket'),
  'you have seen it, and have not told her': () => !!sat('wen:over') && !sat('orla:let'),
}, does: {
  first: () => { sit('orla:met'); if (!sat('wen:asked')) on(far()); },
  cold: () => { sit('orla:met'); sit('orla:cold'); on(25); },
  thirty: () => sit('orla:thirty'),
  wen: () => { sit('orla:asked'); on(far()); },
  letter: () => take('orla_letter'),
  last: () => take('orla_letter'),
  things: () => brought(),
  hodge: () => sit('orla:whose'),
  asleep: () => {},
  soup: () => { sit('orla:met'); setFlag('orla', 'soup'); V.ate = true; on(30); },
  /* the bowl does what a bowl of soup does: you are well again. And what she can mark goes by what you have found */
  mark: () => { const p = G.player; p.hp = p.hpMax; const m = !hasMove('uisce', 'jump') ? 'fountain' : !hasMove('uisce', 'dodge') ? 'falls' : 'none'; sit('orla:marked', m); if (m !== 'none') told(m); on(40); },
  told: () => { sit('orla:met'); setFlag('orla', 'told'); V.told = true; nobodyThere(); on(40); },
  row: () => rows(),
  tin: () => turned(),
  onions: () => { if (take('onions')) sit('orla:onions'); },
  /* another; and one who ate before giving her what Bartle sent gives her the whole of it now, or his errand could never end */
  blanket: () => { if (has('orla_oil') && has('wool_blanket', 2)) brought(); else take('wool_blanket'); sit('bartle:spare', false); },
  let: () => sit('orla:let'),
  falls: () => { sit('orla:fell'); told('falls'); },
} });
function brought() { take('wool_blanket', 2); take('orla_oil'); sit('orla:brought'); if (stage('everyones_out') === 10) setStage('everyones_out', 20); }
/* a talk broken off is taken up where it was: the soup eaten and the map not marked yet, or told and not yet gone to see */
{ const root = Orla.root; Orla.root = () => (V.told ? (sat('orla:rowed') ? 'tin' : 'told') : soup() && !sat('orla:marked') ? 'mark' : V.ate ? 'thanks' : soup() && has('orla_letter') ? 'letter' /* eaten before it was handed over: it is given first the next time, or it never would be */ : root()); }
/* and one she has fed has been up already */
for (const n in Orla.nodes) for (const o of Orla.nodes[n][1]) if (o[1] === 'climb') o[2] = () => !soup();

/* ---- who she is: seventy, small, brown as a boat, in a blue coat that was once a very good one */
LOOKS.orla = { fair: 0.5, woman: true, skin: 0xa87a5c, hair: 0xb9b4a8, hairStyle: 'bun', tunic: 0x3f5068, dress: 0x3f5068, sleeve: 0x44566c, trousers: 0x4c4434, boots: 0x33281e, leather: 0x4a3a2a, trim: 0x8b7a4c, skirt: 'long', bulk: 0.98, shoulders: 0.95 }; SCALE.orla = 0.95;

/* ---- where things stand on the rock */
const SEAT = [0.9, 2.1], SECOND = [-0.25, 2.3], NEARER = [0.05, 2.15], FIRE = [2.0, 1.1], TENT = [0.9, 4.55], BOAT = [4.25, -1.1], LAMP = [1.75, 2.85], PILE = [-1.35, 4.0];
const spot = (x, z, yaw, o) => { const [a, b] = L(x, z); return { x: a, z: b, y: Y0, yaw: YAW + yaw, ...o }; };
const deep = (P, A, e, h, hy) => { const y = h + 0.12; A.f0.set(0.12, 0.085, -0.55); A.f1.set(-0.1, 0.085, -0.46); P.lean = -0.1 * e; P.crouch = 0; return hy + (y - hy) * e; };
const at3 = (x, y, z) => { const v = new THREE.Vector3(...L(x, z)); v.z = v.y; v.y = y; return v; };
const TOWER = new THREE.Vector3(...TW(0, 22, 0));
/* hands in her lap */
const lap = (P, t, c) => { P.rw = P.lw = 1; P.rh.set(0.09, 1.02 + c.dy, -0.26); P.lh.set(-0.08, 1.01 + c.dy, -0.27); P.rd.set(-0.7, 0, -0.6); P.head = -0.02 + 0.015 * Math.sin(t * 0.6); };
const sleep = (P, t, c) => { lap(P, t, c); P.head = -0.34 + 0.02 * Math.sin(t * 0.9); P.bend = 0.05; };
/* leaning to see past whoever has stood in the way */
const past = (P, t, c) => { lap(P, t, c); P.roll = 0.16; P.lean = 0.12; P.twist = 0.1; };
const bowl = (P, t, c) => { P.rw = P.lw = 1; P.rh.set(0.12, 1.16 + c.dy + 0.006 * Math.sin(t * 1.3), -0.5); P.lh.set(-0.08, 1.14 + c.dy, -0.48); P.rd.set(-0.4, 0.2, -0.9); P.lean = 0.1; P.head = -0.06; };
const pot = (P, t, c) => { const x = 0.05 * Math.cos(t * 1.7), z = 0.04 * Math.sin(t * 1.7); P.rw = 1; P.rh.set(0.36 + x, 1.06 + c.dy, -0.52 + z); P.rd.set(0.2, -0.5, -0.8); P.lw = 1; P.lh.set(-0.08, 1.0 + c.dy, -0.27); P.lean = 0.2; P.twist = -0.3; P.head = -0.3; };
const read = (P, t, c) => { const u = (t / 11) % 1, k = u > 0.92 ? Math.sin((u - 0.92) / 0.08 * PI) : 0; P.rw = P.lw = 1; P.rh.set(0.1 + 0.12 * k, 1.17 + c.dy - 0.08 * k, -0.33); P.lh.set(-0.09, 1.17 + c.dy, -0.33); P.rd.set(-0.8, 0.3, -0.4); P.lean = 0.06; P.head = -0.36 + 0.03 * Math.sin(t * 0.8); };
const count = (P, t, c) => { const k = Math.max(0, Math.sin(t * 2.1)); P.lw = 1; P.lh.set(-0.1, 1.04 + c.dy, -0.32); P.rw = 1; P.rh.set(0.02 + 0.05 * k, 1.12 + c.dy + 0.06 * k, -0.34); P.rd.set(-0.8, -0.3, -0.5); P.lean = 0.12; P.head = -0.38; };
const laugh = (P, t, c) => { lap(P, t, c); const k = Math.exp(-c.laugh * 0.5); P.lean = 0.14 * k; P.head = 0.16 * k + 0.05 * k * Math.sin(t * 17); P.lh.set(-0.1, 1.2 + c.dy, -0.2); };
const chair = { seat: 0.43, rest: deep, turns: false, look: TOWER };
const SPOT = {
  chair: spot(...SEAT, 0, { ...chair, does: lap }), sleep: spot(...SEAT, 0, { ...chair, does: sleep, away: true, look: null }), eat: spot(...SEAT, 0, { ...chair, does: 'eat', tall: 0.7 }), mend: spot(...SEAT, 0, { ...chair, does: 'mend' }),
  pot: spot(1.95, 2.0, 0.05, { does: 'stir' }), tally: spot(-2.75, 2.2, PI / 2, { does: 'write', tall: 1.2 }), boat: spot(3.05, -0.9, -PI / 2, { does: 'warm', tall: 0.7 }), bed: spot(...SEAT, 0, { ...chair, does: 'doze', away: true, look: null }),
  pack: spot(1.05, 2.82, 0.25, { does: 'fold', turns: false }), tin: spot(...SEAT, PI, { seat: 0.43, rest: deep, turns: false, does: read, away: true, look: null }),
};
const DAY = [[5, SPOT.pot], [6, SPOT.eat], [7, SPOT.chair], [8.5, SPOT.tally], [9, SPOT.chair], [11.5, SPOT.pot], [12.2, SPOT.eat], [13, SPOT.chair], [14.5, SPOT.mend], [16, SPOT.chair], [17.5, SPOT.pot], [18.3, SPOT.eat], [19, SPOT.chair], [23, SPOT.bed]];
const byHour = (h) => { let q = DAY[DAY.length - 1][1]; for (const [a, w] of DAY) if (h >= a) q = w; return q; };
function where() {
  if (V.told) return sat('orla:tin') ? SPOT.tin : sat('orla:rowed') ? SPOT.pack : SPOT.chair;
  if (woke() && !soup()) return SPOT.sleep;
  return sat('orla:met') ? byHour(G.sky.hour) : SPOT.chair;   /* until you have met her she is where one would walk in front of her */
}
LINE_MOOD.orla = { '*': 'calm', first: 'noticing', wake: 'calm', thirty: 'amused', longer: 'noticing', if: 'noticing', children: 'pleased', crusts: 'sad', letter: 'pleased', read: 'amused', things: 'pleased', whose: 'noticing', hodge: 'amused', boat: 'noticing', cold: 'amused', queue: 'amused', asleep: 'noticing', soup: 'amused', thanks: 'pleased', told: 'sad', row: 'sad', sorry: 'sad', tent: 'noticing', tin: 'sad', last: 'sad', chair: 'pleased', onions: 'pleased', blanket: 'amused', keep: 'pleased', tar: 'pleased', falls: 'amused', wrote: 'sad' };
/* what is told in italics, done */
function during(n, c, f) {
  if (n !== 'hodge') c.laugh = 0; else c.laugh += 0.016; f.face = null; if (V.told) return null; if (n !== 'aside') c.past = 0;
  if (n === 'aside') return past;
  if (n === 'if' || n === 'crusts') return pot;
  if (n === 'letter' || n === 'things') return count;
  if (n === 'hodge') return laugh;
  if (n === 'cold' || n === 'queue' || n === 'soup' || n === 'falls' || n === 'wrote') return bowl;
  if (n === 'asleep') return lap;
  return null;
}

/* ---- things in her hands */
const thing = (fn) => () => { const M = new Mesher(5); fn(M); return M.mesh('orla:held'); };
const extra = {
  bowl: thing((M) => { M.ink(0x7a5638, SURF.wood).drum(0, -0.045, 0, 0.06, 0.11, 0.08, 12, false); M.ink(0x8a6a3c, SURF.plain).drum(0, 0.015, 0, 0.095, 0.095, 0.005, 12); M.ink(0xb9762f, SURF.plain).box(0.03, 0.022, 0.02, 0.015, 0.004, 0.012, 0.4).box(-0.04, 0.022, -0.01, 0.013, 0.004, 0.015, 1.1); }),
  letter: thing((M) => { M.ink(0xe2d6b0, SURF.plain).box(0, 0, 0, 0.1, 0.075, 0.002); M.ink(0x5a4c3a, SURF.plain, 0); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) M.box(-0.01 + (i % 2) * 0.01, 0.05 - i * 0.022, s * 0.0035, 0.075 - (i === 4 ? 0.04 : 0), 0.003, 0.001); }),
};
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function lay(c) {
  const f = V.f, n = Talk.id === 'orla' ? Talk.nid : null, put = (k, bone, x, y, z, tilt = 0) => { const m = c.extra[k]; m.visible = f.rig.root.visible; f.rig.bones[bone].getWorldPosition(_p); _q.setFromEuler(_e.set(tilt, f.yaw, 0, 'YXZ')); m.position.set(x, y, z).applyQuaternion(_q).add(_p); m.quaternion.copy(_q); m.matrixAutoUpdate = true; };
  if (during(n, { ...c }, {}) === bowl) put('bowl', 'handR', -0.1, 0.05, -0.05);
  if (n === 'letter' || (V.told && sat('orla:tin'))) put('letter', 'handR', -0.09, 0.05, -0.06, -0.5);
  if (V.told && V.read) f.mute = true;   /* she is reading, and has done with talk */
}

/* ---- what is hers */
const WOOD = 0x857c6c, OLD = 0x6a6154, CANVAS = 0x8f8872, NET = 0x5a5648;
function oneChair(M) {   /* of wrecked ship: a square, deep-seated thing, its arms worn pale */
  M.ink(OLD, SURF.wood, 0.1); for (const x of [-0.27, 0.27]) { M.box(x, 0.32, -0.24, 0.028, 0.32, 0.028); M.box(x, 0.54, 0.25, 0.028, 0.54, 0.028); M.box(x, 0.18, 0, 0.016, 0.02, 0.25); M.ink(0xa39a86, SURF.wood, 0.06).box(x * 1.05, 0.655, -0.03, 0.05, 0.018, 0.3).ink(OLD, SURF.wood, 0.1); }
  for (let i = 0; i < 4; i++) M.ink([WOOD, 0x7a7262, 0x8d8573, 0x767060][i], SURF.wood, 0.08).box(0, 0.4, -0.2 + i * 0.135, 0.28, 0.016, 0.06); for (const [y, h] of [[0.66, 0.05], [0.82, 0.055], [0.98, 0.05]]) M.ink(y === 0.82 ? 0x6c7f86 : WOOD, SURF.wood, 0.08).box(0, y, 0.255, 0.27, h, 0.013);
}
/* a blanket folded in four and laid down: a few soft layers, none quite over the last, a paler band near its end */
const blanket = (M, x, y, z, hex, r = 0, w = 0.42) => { for (let k = 0; k < 3; k++) { const o = 0.02 * Math.sin(k * 2.3 + x * 9 + y * 31), h = 0.0165; M.ink(hex, SURF.cloth, 0.06).box(x + o, y - 0.03 + k * 0.031, z + o * 0.7, w - 0.012 * (k % 2), h, 0.28 - 0.01 * (k % 3), r + o); } M.ink(0x7f7a6c, SURF.cloth, 0.03).box(x + w * 0.72 * Math.cos(r), y + 0.0005, z - w * 0.72 * Math.sin(r), 0.022, 0.0455, 0.279, r); };
/* her boat: eleven feet, lapped, on two rollers, oars in her. `hex` is the pitch on her */
function boat(M, hex, wet) {
  const n = 12, half = 1.75, S = (k) => { const e = k / n * 2 - 1, a = Math.abs(e), w = 0.62 * Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.62) * (e > 0.98 ? 0 : 1) + 0.012, y = 0.24 + 0.2 * Math.pow(a, 5), h = 0.72 + 0.2 * a * a, z = e * (half + 0.16 * a); const R = []; for (let i = 0; i <= 5; i++) { const t = i / 5; R.push([w * Math.pow(Math.sin(t * PI / 2), 0.75), y + (h - y) * Math.pow(t, 1.7), z * (0.93 + 0.07 * t)]); } return R; };
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = S(k), b = S(k + 1); for (let i = 0; i < 5; i++) { const q = (p, o = 0, dn = 0) => [s * Math.max(0.004, p[0] + o), p[1] - dn, p[2]]; const lap_ = 0.016;
    M.ink(i === 4 && !wet ? 0x5b6f7a : hex, wet ? SURF.plain : SURF.wood, wet ? 0.03 : 0.1); const A = [q(a[i], lap_), q(b[i], lap_), q(b[i + 1]), q(a[i + 1])]; if (s > 0) M.quad(A[1], A[0], A[3], A[2]); else M.quad(...A);
    M.ink(0x776a55, SURF.wood, 0.08); const B = [q(a[i], -0.02), q(b[i], -0.02), q(b[i + 1], -0.02), q(a[i + 1], -0.02)]; if (s > 0) M.quad(...B, 0.7, 0.7, 0.95, 0.95); else M.quad(B[1], B[0], B[3], B[2], 0.7, 0.7, 0.95, 0.95); }
    const t = S(k)[5], u = S(k + 1)[5]; M.ink(0x9a907a, SURF.wood, 0.06).quad([s * (t[0] + 0.02), t[1] + 0.02, t[2]], [s * (u[0] + 0.02), u[1] + 0.02, u[2]], [s * Math.max(0, u[0] - 0.04), u[1] + 0.02, u[2]], [s * Math.max(0, t[0] - 0.04), t[1] + 0.02, t[2]]).quad([s * Math.max(0, t[0] - 0.04), t[1] + 0.02, t[2]], [s * Math.max(0, u[0] - 0.04), u[1] + 0.02, u[2]], [s * (u[0] + 0.02), u[1] + 0.02, u[2]], [s * (t[0] + 0.02), t[1] + 0.02, t[2]]); }
  M.ink(hex, SURF.wood).box(0, 0.2, 0, 0.025, 0.04, 1.62); for (const e of [-1, 1]) M.box(0, 0.62, e * 1.88, 0.03, 0.36, 0.035);
  M.ink(0x8a7f69, SURF.wood, 0.08); for (const [z, w] of [[-0.75, 0.52], [0.25, 0.6], [1.15, 0.45]]) M.box(0, 0.56, z, w, 0.018, 0.12); M.box(0, 0.3, 0, 0.3, 0.012, 1.1);
  for (const s of [-1, 1]) { M.ink(0xa89c80, SURF.wood, 0.06).box(s * 0.2, 0.6, 0.1, 0.024, 0.024, 1.5, s * 0.05).box(s * 0.13, 0.6, -1.35, 0.075, 0.012, 0.34, s * 0.05); M.ink(0x4a4a48, SURF.plain).box(s * 0.6, 0.79, 0.0, 0.012, 0.05, 0.05); }
}
const solids = [], P = {}; let lampM = null, spark = null;
function build(root) {
  V.made = true; const g = new THREE.Group(), Z = Zones.sea, G_ = (k, fn, x = 0, z = 0, yaw = 0) => { const M = new Mesher(38303); M.at(0, 0, 0); fn(M); const m = M.mesh('orla:' + k), h = P[k] = new THREE.Group(), [a, b] = L(x, z); h.position.set(a, Y0, b); h.rotation.y = YAW + yaw; h.add(m); g.add(h); return h; };
  g.name = 'orla'; root.add(g); g.position.set(0, 0, 0);
  const hold = (k, x, z, hx, hz, yaw, h, y = 0) => { const [a, b] = L(x, z); solids.push([k, Z.box(a, b, hx, hz, YAW + yaw, Y0 + (y || -0.5), Y0 + h)]); }, round = (k, x, z, r, h) => { const [a, b] = L(x, z); solids.push([k, Z.circle(a, b, r, Y0 - 0.5, Y0 + h)]); };

  G_('chair', oneChair, ...SEAT); hold('chairs', ...SEAT, 0.25, 0.25, 0, 0.42);
  G_('chair2', oneChair, ...SECOND, -0.06);
  /* the tent: a sail on two oars and a spar, guyed to iron pins, more seam than cloth; stones all round its foot, and its back to the ship */
  G_('tent', (M) => {
    const l = 1.45, w = 1.12, H = 1.5, n = 6, R = () => M.rnd(), row = (s, k) => { const e = k / n, x = -l + e * 2 * l, sag = 0.12 * Math.sin(e * PI), o = 0.06 * Math.sin(e * 9 + s); return [[x, H - sag, 0], [x, 0.68 - sag * 0.5, s * (w * 0.56 + o)], [x, 0.0, s * (w + o)]]; };
    const T = [CANVAS, 0x847d69, 0x99927c, 0x6f7a7c, CANVAS, 0x7f7864]; for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = row(s, k), b = row(s, k + 1); for (let i = 0; i < 2; i++) { M.ink(T[(k + i * 2 + (s > 0 ? 1 : 0)) % 6], SURF.cloth, 0.08); if (s > 0) M.quad(a[i + 1], b[i + 1], b[i], a[i], 0.85, 0.85, 1, 1); else M.quad(b[i + 1], a[i + 1], a[i], b[i], 0.85, 0.85, 1, 1); } }
    M.ink(0x6c6654, SURF.cloth).tri([l, 0, w], [l, 0, -w], [l, H, 0], 0.7, 0.7, 1); for (const s of [-1, 1]) { const a = [-l, H - 0.02, 0], b = [-l, 0, s * w], c = [-l - 0.05, 0.02, s * (w - 0.4)], d = [-l - 0.02, 0.85, s * 0.46]; M.ink(CANVAS, SURF.cloth); if (s < 0) M.quad(c, b, a, d); else M.quad(b, c, d, a); }
    M.ink(0xa79d86, SURF.wood, 0.06); for (const x of [-l + 0.04, l - 0.04]) M.box(x, H / 2 + 0.1, 0, 0.026, H / 2 + 0.1, 0.026); M.log(0, H - 0.03, 0, 0.032, l + 0.16, 6);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) M.ink([0x8b8576, 0x777264, 0x9a9484][i % 3], SURF.stone, 0.12).box(-l + 0.12 + i * 0.35, 0.09, s * (w + 0.12 + 0.05 * R()), 0.15 + 0.04 * R(), 0.12, 0.13, R());
    M.ink(0x7a6c4a, SURF.thatch, 0.12).box(0.15, 0.07, 0.15, 1.15, 0.08, 0.5); blanket(M, 0.25, 0.19, 0.15, 0x474b4e, 0.02, 0.9); M.ink(0x4b5a70, SURF.cloth).box(1.08, 0.26, 0.15, 0.17, 0.08, 0.3, 0.1);
    M.ink(OLD, SURF.wood).box(0.9, 0.2, -0.62, 0.34, 0.2, 0.2, 0.05).ink(0x4a4a48, SURF.plain).box(0.9, 0.3, -0.62, 0.35, 0.02, 0.21, 0.05);
  }, ...TENT); hold('tent', ...TENT, 1.35, 0.8, 0, 1.0);
  /* the fire, in a ring nobody has moved in thirty years, the rock burnt red under it; an iron pot on three legs */
  const ring = (M, cold) => { M.ink(0x5a3f34, SURF.plaster, 0.1).drum(0, -0.05, 0, 0.8, 0.74, 0.062, 13); M.ink(cold ? 0x8b877e : 0x3a342e, SURF.plaster, 0.1).drum(0, 0.0, 0, 0.42, 0.36, cold ? 0.07 : 0.05, 11); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; M.ink(i % 3 ? 0x4b4742 : 0x6a655c, SURF.stone, 0.12).box(Math.cos(a) * 0.52, 0.09, Math.sin(a) * 0.52, 0.13, 0.11, 0.1, a + 0.2 * M.rnd()); } };
  G_('fire', (M) => { ring(M); M.ink(0x2a211a, SURF.wood).log(0, 0.12, 0, 0.05, 0.36, 6, 0.4).log(0, 0.16, 0, 0.045, 0.36, 6, 2.0); M.ink(0xff8030, SURF.ember, 0).box(0, 0.09, 0, 0.22, 0.05, 0.22, 0.4, 1); M.ink(0x252422, SURF.plain, 0.04); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; M.box(Math.cos(a) * 0.26, 0.24, Math.sin(a) * 0.26, 0.018, 0.22, 0.018); } M.drum(0, 0.4, 0, 0.2, 0.27, 0.13, 12, false).drum(0, 0.53, 0, 0.27, 0.22, 0.12, 12, false).drum(0, 0.4, 0, 0.2, 0.2, 0.01, 12).ink(0x7d5c30, SURF.plain).drum(0, 0.6, 0, 0.22, 0.22, 0.012, 12).ink(0x8b7a5c, SURF.wood).box(0.1, 0.74, 0.04, 0.014, 0.16, 0.014, 0.4); }, ...FIRE); round('fire', ...FIRE, 0.5, 0.5);
  G_('ash', (M) => { ring(M, true); M.ink(0x2a2623, SURF.wood).log(0.1, 0.1, 0, 0.04, 0.2, 6, 0.9).log(-0.12, 0.09, 0.1, 0.035, 0.14, 6, 2.4); }, ...FIRE); round('ash', ...FIRE, 0.5, 0.2);
  /* within her reach: a box with the tin on it, a cup, and an iron spoon */
  G_('box', (M) => { M.ink(0x6c7f86, SURF.wood, 0.08).box(0, 0.18, 0, 0.24, 0.18, 0.19).ink(OLD, SURF.wood).box(0, 0.37, 0, 0.26, 0.014, 0.21); M.ink(0x8f4a34, SURF.plain, 0.03).box(-0.03, 0.44, 0, 0.13, 0.055, 0.09, 0.15).ink(0xb8a468, SURF.plain, 0.02).box(-0.03, 0.5, 0, 0.133, 0.012, 0.093, 0.15); M.ink(0x7d5a40, SURF.plaster).drum(0.17, 0.385, 0.06, 0.035, 0.045, 0.08, 8, false); }, 1.55, 2.3, -0.12); hold('box', 1.55, 2.3, 0.22, 0.18, -0.12, 0.38);
  /* her lamp, on a boat hook wedged in the rock */
  G_('post', (M) => { M.ink(0x8c8270, SURF.wood, 0.06).box(0, 0.95, 0, 0.022, 0.98, 0.022); M.ink(0x3c3a36, SURF.plain).box(0.0, 1.93, -0.09, 0.012, 0.012, 0.11).box(0, 2.0, 0, 0.018, 0.08, 0.018); for (let i = 0; i < 5; i++) { const a = i * 1.26; M.ink(0x827c6e, SURF.stone, 0.12).box(Math.cos(a) * 0.15, 0.08, Math.sin(a) * 0.15, 0.1, 0.1, 0.08, a); } }, ...LAMP); round('post', ...LAMP, 0.1, 1.9);
  lampM = G_('lamp', (M) => { M.ink(0x4a4642, SURF.plain, 0.04).drum(0, -0.15, 0, 0.075, 0.075, 0.02, 8).drum(0, 0.06, 0, 0.08, 0.02, 0.06, 8); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; M.box(Math.cos(a) * 0.066, -0.04, Math.sin(a) * 0.066, 0.006, 0.1, 0.006); } M.ink(0xffc070, SURF.ember, 0).box(0, -0.05, 0, 0.026, 0.055, 0.026, 0.5, 1); }, LAMP[0], LAMP[1] - 0.17); lampM.position.y = Y0 + 1.76;
  /* rain, caught in an old sail and led into a barrel; and in a second barrel, sawn short, something green */
  G_('rain', (M) => { M.ink(0x6a5a44, SURF.wood, 0.1).drum(0, 0, 0, 0.29, 0.34, 0.42, 12, false).drum(0, 0.42, 0, 0.34, 0.29, 0.42, 12, false); M.ink(0x3f3c38, SURF.plain); for (const y of [0.12, 0.42, 0.7]) M.drum(0, y, 0, 0.345, 0.345, 0.04, 12, false); M.ink(0x3c4c50, SURF.plain, 0.01).drum(0, 0.74, 0, 0.29, 0.29, 0.01, 12);
    M.ink(0xa79d86, SURF.wood, 0.06); for (const [x, z, h] of [[-0.95, 0.75, 1.75], [0.95, 0.75, 1.75], [-0.8, -0.55, 1.35], [0.8, -0.55, 1.35]]) M.box(x, h / 2, z, 0.024, h / 2, 0.024); const mid = [0, 0.95, -0.02], c = [[-0.95, 1.7, 0.75], [0.95, 1.7, 0.75], [0.8, 1.3, -0.55], [-0.8, 1.3, -0.55]]; M.ink(0x9b947f, SURF.cloth, 0.05); for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; M.tri(a, b, mid, 1, 1, 0.75); M.tri(b, a, mid, 0.85, 0.85, 0.6); }
    M.ink(0x6a5a44, SURF.wood, 0.1).drum(0.95, 0, 1.25, 0.3, 0.33, 0.34, 11, false).ink(0x3e3226, SURF.plaster).drum(0.95, 0.27, 1.25, 0.31, 0.31, 0.02, 11); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.05 + 0.24 * ((i * 7) % 11) / 11, x = 0.95 + Math.cos(a) * r, z = 1.25 + Math.sin(a) * r, h = 0.1 + 0.1 * M.rnd(); M.ink([0x4f7a3e, 0x6a8c4a, 0x3f6636][i % 3], SURF.cloth, 0.1); for (const q of [0, 1.57]) { const cx = Math.cos(a + q) * 0.05, cz = Math.sin(a + q) * 0.05; M.tri([x - cx, 0.29, z - cz], [x + cx, 0.29, z + cz], [x + cx, 0.3 + h, z + cz]); M.tri([x + cx, 0.29, z + cz], [x - cx, 0.29, z - cz], [x + cx, 0.3 + h, z + cz]); } } }, -3.55, 3.05, 0.5); round('rain', -3.55, 3.05, 0.36, 0.86);
  /* driftwood, stood to dry against a rail, and cut */
  G_('drift', (M) => { M.ink(OLD, SURF.wood); for (const x of [-0.85, 0.85]) M.box(x, 0.5, 0, 0.03, 0.52, 0.03); M.log(0, 0.96, 0, 0.028, 0.98, 6); const n = 11; for (let i = 0; i < n; i++) { const x = -0.8 + i * 0.16 + 0.05 * (M.rnd() - 0.5), h = 0.95 + 0.5 * M.rnd(), lean = 0.42, r = 0.028 + 0.028 * M.rnd(), bend = 0.1 * (M.rnd() - 0.5); M.ink([0xb7ae9c, 0xa1988a, 0xc4bba8, 0x91887a][i % 4], SURF.wood, 0.08); const A = [x, 0, lean], B = [x + bend, h, lean - lean * h / 0.94], q = (p, a, b) => [p[0] + a, p[1], p[2] + b], e = [[-r, -r], [r, -r], [r, r], [-r, r]]; for (let k = 0; k < 4; k++) { const u = e[k], v = e[(k + 1) % 4]; M.quad(q(A, ...v), q(A, ...u), q(B, u[0] * 0.6, u[1] * 0.6), q(B, v[0] * 0.6, v[1] * 0.6)); } }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) M.ink([0xb0a794, 0x989082, 0xbfb6a2][(i + r) % 3], SURF.wood, 0.1).log(-0.55 + i * 0.2 + r * 0.1, 0.09 + r * 0.15, 0.78, 0.08, 0.2, 6, PI / 2); }, 3.6, 3.55, -0.75); hold('drift', 3.6, 3.55, 0.9, 0.35, -0.75, 0.95);
  /* the gannets: strokes in fives, on the lid of somebody's sea chest, all but full */
  G_('tally', (M) => { M.ink(OLD, SURF.wood); for (const x of [-0.4, 0.4]) M.box(x, 0.62, 0.05, 0.025, 0.64, 0.025); M.ink(0x565046, SURF.wood, 0.05).box(0, 0.95, 0, 0.52, 0.33, 0.018); M.ink(0xd9d3c2, SURF.plain, 0.04); for (let r = 0; r < 6; r++) for (let i = 0; i < (r === 5 ? 3 : 7); i++) { const x = -0.44 + i * 0.13, y = 1.2 - r * 0.098; for (let k = 0; k < (r === 5 && i === 2 ? 2 : 4); k++) M.box(x + k * 0.021, y, 0.0205, 0.004, 0.032, 0.002); if (!(r === 5 && i === 2)) M.quad([x - 0.012, y - 0.022, 0.024], [x - 0.012, y - 0.03, 0.024], [x + 0.078, y + 0.022, 0.024], [x + 0.078, y + 0.03, 0.024]); } }, -3.5, 2.15 - 0.55, -PI / 2 + PI); hold('tally', -3.5, 1.6, 0.06, 0.42, 0, 1.25);
  /* a line of split fish between the drying rail and a pole */
  G_('fish', (M) => { M.ink(0xa79d86, SURF.wood); for (const x of [-0.9, 0.9]) M.box(x, 0.75, 0, 0.022, 0.78, 0.022); M.ink(0x8f7d55, SURF.plain).box(0, 1.48, 0, 0.92, 0.006, 0.006); for (let i = 0; i < 6; i++) { const x = -0.68 + i * 0.27, w = 0.065; M.ink([0xb9ad93, 0xc7bda5, 0xa89c84][i % 3], SURF.plain, 0.06); for (const s of [0, 1]) { const a = [x - w, 1.38, 0.01], b = [x + w, 1.38, 0.01], c = [x + 0.02, 1.08, 0.02], d = [x - 0.02, 1.08, 0.02]; if (s) M.quad(a, b, c, d); else M.quad(d, c, b, a); M.tri([x - 0.045, 1.02, 0.02], [x + 0.045, 1.02, 0.02], [x, 1.1, 0.02]); M.tri([x + 0.045, 1.02, 0.02], [x - 0.045, 1.02, 0.02], [x, 1.1, 0.02]); } M.ink(0x8f7d55, SURF.plain).box(x, 1.43, 0, 0.004, 0.055, 0.004); } }, 4.35, 1.9, 1.1); { const [x, z] = [4.35, 1.9]; for (const s of [-0.9, 0.9]) round('fish', x + Math.cos(1.1) * s, z - Math.sin(1.1) * s, 0.06, 1.5); }

  const berth = (M) => { M.ink(0x6a6154, SURF.wood, 0.1).log(0, 0.09, -0.9, 0.09, 0.75, 8).log(0, 0.09, 0.9, 0.09, 0.75, 8); };
  G_('boat', (M) => { berth(M); boat(M, 0x3b3833, false); }, ...BOAT, -0.12); G_('boatTar', (M) => { berth(M); boat(M, 0x0b0a0a, true); M.ink(0x2c2a27, SURF.plain).drum(-1.05, 0, 0.9, 0.12, 0.14, 0.2, 10, false).ink(0x080707, SURF.plain, 0).drum(-1.05, 0.14, 0.9, 0.12, 0.12, 0.01, 10).ink(0x8b7a5c, SURF.wood).box(-1.05, 0.3, 0.9, 0.014, 0.17, 0.014, 0.4); }, ...BOAT, -0.12);
  for (const z of [-1.2, -0.4, 0.4, 1.2]) hold('boats', BOAT[0] - Math.sin(0.12) * z, BOAT[1] + Math.cos(0.12) * z, Math.abs(z) > 1 ? 0.32 : 0.58, 0.42, -0.12, 0.82);

  /* more blankets than there were, visit by visit */
  const HUE = [0x55524a, 0x5f594c, 0x4c4b48, 0x625543, 0x57534b, 0x504c44]; for (let k = 0; k < 4; k++) G_('pile' + k, (M) => { for (let i = 0; i < 3; i++) { const j = k * 3 + i, stack = k < 2 ? 0 : 1; blanket(M, stack * 0.72, 0.05 + (j - stack * 6) * 0.095, stack * 0.05, HUE[j % 6], 0.05 * Math.sin(j * 2.1), 0.33); } }, ...PILE, 0.25);
  hold('pile1', ...PILE, 0.33, 0.3, 0.25, 0.55); hold('pile3', PILE[0] + 0.72 * Math.cos(0.25), PILE[1] - 0.72 * Math.sin(0.25), 0.33, 0.3, 0.25, 0.55);
  /* gone: the chair, turned; a pale place where the tent was, with its stones; the marks of two rollers */
  G_('left', (M) => { M.ink(0xa39d8c, SURF.plaster, 0.04).box(0, 0.004, 0, 1.4, 0.008, 1.0, 0.02); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) if ((i * 5 + s) % 7) M.ink([0x8b8576, 0x777264, 0x9a9484][i % 3], SURF.stone, 0.12).box(-1.33 + i * 0.35, 0.09, s * (1.22 + 0.05 * M.rnd()), 0.16, 0.12, 0.13, M.rnd()); }, ...TENT);

  /* her lamp seen a long way off */
  const c = document.createElement('canvas'); c.width = c.height = 64; { const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.12, 'rgba(255,200,120,.75)'); r.addColorStop(0.4, 'rgba(255,150,60,.16)'); r.addColorStop(1, 'rgba(255,130,40,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
  spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide })); spark.renderOrder = 20; spark.visible = false; g.add(spark);

  const [fx, fz] = L(...FIRE), [lx, lz] = L(LAMP[0], LAMP[1] - 0.17); V.fire = { x: fx, y: Y0 + 0.24, z: fz, r: 0.8, zone: 'sea' }; V.smoke = { x: fx, y: Y0 + 0.9, z: fz, k: 0.7, zone: 'sea' }; V.glow = { zone: 'sea', x: lx, y: Y0 + 1.7, z: lz, glow: true, dark: 1, r: 0.4, reach: 8, color: [1, 0.66, 0.32] };
  addSpot({ id: 'orla:ashes', zone: 'sea', x: fx, z: fz, y: Y0, r: 2.3, label: 'Look at the fire', when: () => Town.pinned && gone(), act: () => { say('ui_page'); G.emit('note', 'The ashes are cold. The chair has been left facing away from the water.'); } });
  /* her gannets, where the tower's gulls leave room */
  perch({ region: 'sea', id: 'sea:gannets', kind: 'gull', size: 2.05, look: { ...BIRDS.gull.look, back: 0xf1f0ea, bar: 0xf1f0ea, dark: 0xe3c98c, bill: 0xc9d3da }, at: [[2.1, 26.92, -5.3], [3.3, 26.92, -5.3]].map(([u, v, w]) => [...TW(u, v, w), u + w]), near: 6, r: 24, up: 10, far: 520, when: () => Town.pinned });
  V.f = sitting('orla', { x: SPOT.chair.x, z: SPOT.chair.z, yaw: YAW, zone: 'sea', name: 'Orla', where, during, shown: () => Town.pinned && !gone() && !V.away, extra, round: [[...L(...FIRE), 0.85], [...L(...SEAT), 0.5]] }); V.f.after = lay;
  const own = Town.stone.o.when; Town.stone.o.when = () => !!flag('vault_deep') && (!own || !!own());   /* and whatever the place itself waits for (its dead, gathered; Session 3825) */
  Town.stone.o.tried = (how) => { if (how === 'cold') { if (flag('vault_deep')) return; /* not her cold: it is only not yet */ sit('orla:up'); if (stage(Q)) on(25); } else if (!woke()) { sit('orla:up'); sit('orla:woke'); if (stage(Q)) on(30); } };
}

/* ---- she goes to see. Dark; her lamp crosses, goes up, stays, and comes down again; dark, and she is back. Twelve seconds, then the words */
const ROW = { out: 0.8, up: 2.6, top: 6.2, down: 7.8, dark: 10.4, back: 11.3, end: 12 };
function rows() {
  if (sat('orla:rowed')) return 0; V.row = { t: 0, k: 0 }; fadeTo(1, 0.6); return ROW.end;
}
const FOOT = L(0, -(Math.hypot(CAMP.x, CAMP.z) - 9)), HIGH = [STONE.x, STONE.y + 1, STONE.z];
function seen(dt) {
  const r = V.row; r.t += dt; const step = (k, fn) => { if (r.k < k) { r.k = k; fn(); } };
  if (Talk.id !== 'orla' && r.t < ROW.back) r.t = ROW.back;   /* taken from it: she is back at once */
  if (r.t >= ROW.out && r.t < ROW.back) step(1, () => { V.away = true; G.sky.hour = (G.sky.hour + 2) % 24; const p = at3(-1.2, Y0 + 2.0, -1.5); G.cam.frame(p, new THREE.Vector3(TOWER.x, 14, TOWER.z), 13, 0.01); fadeTo(0, 0.9); });
  if (r.t >= ROW.dark) step(2, () => fadeTo(1, 0.7));
  if (r.t >= ROW.back) step(3, () => { V.away = false; sit('orla:rowed'); if (G.talking) G.cam.frame(at3(-0.35, Y0 + 1.62, 0.15), at3(1.0, Y0 + 1.22, 2.85), 38, 0.01); V.f.settle(); fadeTo(0, 0.6); });
  /* outside, on the side that is seen from the rock */
  const a = smooth(ROW.out, ROW.up, r.t), b = smooth(ROW.up, ROW.top, r.t), d = smooth(ROW.down, ROW.dark + 0.4, r.t), h = b * (1 - d), on_ = r.t >= ROW.out && r.t < ROW.back; spark.visible = on_;
  if (on_) { const [bx, bz] = L(0, -40), w = Math.sin(h * 14) * 2.2 * (1 - h); spark.position.set(bx + (FOOT[0] - bx) * a + (HIGH[0] - FOOT[0]) * h + w * C, 1.4 + (HIGH[1] - 1.4) * h, bz + (FOOT[1] - bz) * a + (HIGH[2] - FOOT[1]) * h - w * D); spark.scale.setScalar(5.2 + 0.4 * Math.sin(G.t * 9)); }
  if (r.t >= ROW.end) { V.row = null; spark.visible = false; }
}
function turned() {
  if (sat('orla:tin')) return 0; fadeTo(1, 0.35); after(0.4, () => { sit('orla:tin'); V.f.settle(); if (G.talking) G.cam.frame(at3(-0.75, Y0 + 1.5, 3.2), at3(0.9, Y0 + 0.86, 2.15), 44, 0.01); fadeTo(0, 0.6); }); return 1.1;
}
G.on('talkClose', () => { if (V.told && sat('orla:tin')) V.read = true; });

/* ---- each frame */
const inList = (l, o, yes) => { const i = l.indexOf(o); if (yes && i < 0) l.push(o); else if (!yes && i >= 0) l.splice(i, 1); };
export function tickOrla(dt) {
  if (!V.made) { if (Town.made && Town.stone) build(Town.group); else return; }
  const p = G.player, near = Town.pinned && G.zone === 'sea' && Math.hypot(p.pos.x - CAMP.x, p.pos.z - CAMP.z) < 24 && !G.opening && G.started;
  /* a visit begins and ends */
  if (V.w !== S.w || V.pin !== Town.pinned) { V.w = S.w; V.pin = Town.pinned; V.landed = V.ate = V.told = V.read = V.away = false; if (V.row) { V.row = null; spark.visible = false; } if (V.f) V.f.settle(); }
  if (near && !V.landed) { V.landed = true; if (soup()) sit('orla:visits', visits() + 1); }
  if (V.row) seen(dt);
  const live = !gone(), n = soup() ? visits() + (V.landed ? 0 : 1) - (V.ate ? 1 : 0) : 0, out = V.away, lit = woke() && !soup() ? true : G.sky.hour < 6.5 || G.sky.hour > 17.5, turn = home() && (sat('orla:tin') || gone());
  const show = { chair: true, chair2: n >= 1, tent: live, fire: live, ash: !live, box: live, post: live, lamp: live && !out, rain: live, drift: live, tally: live, fish: live, boat: live && !out && n < 2, boatTar: live && !out && n >= 2, left: !live, pile0: live, pile1: live && n >= 1, pile2: live && n >= 2, pile3: live && n >= 3 };
  for (const k in show) P[k].visible = !!show[k];
  P.chair.rotation.y = YAW + (turn ? PI : 0); { const [x, z] = L(...(sat('orla:let') ? NEARER : SECOND)); P.chair2.position.set(x, Y0, z); }
  for (const [k, s] of solids) s.dead = !Town.pinned || !(k === 'chairs' ? true : k === 'boats' ? show.boat || show.boatTar : show[k]);
  const here = Town.pinned && G.zone === 'sea' && live; inList(G.fx.fires, V.fire, here); inList(G.fx.smokes, V.smoke, here); inList(GLOWS, V.glow, here && lit && !out);
}
G.actors.push({ id: 'orla:visit', team: 'folk', act: null, dead: true, zone: 'none', pos: new THREE.Vector3(0, -999, 0), hitting: () => false, update: (dt) => tickOrla(dt || 0) });
G.orla = { V, P, L, YAW, SPOT, SPIRE, tick: tickOrla };
