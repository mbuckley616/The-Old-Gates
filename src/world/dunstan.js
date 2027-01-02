/* global THREE */
// Dunstan, the smith at Hearthwick (Session 3940; docs/story/the-deepwood-lines.md, section 6, chosen by Michael on 28 Dec 2026, #3444). Bram taught him. Every word he
// says is in game/wick-smith-words.js. He sells arms and armour, and buys them (Michael, 29 Dec 2026: "shouldn't he be a vendor as a smith?"; Session 4090):
// by the key for trade and by no word of his. What he has is world/smithrack.js, and hangs by the road; until he has been told of the smoke he sells nothing.
//   his day      in the lean-to of the smithy on the road, from half past six until dusk: the iron in the fire, then on the anvil, then the fire again, and slow
//                about it. With you near he comes to the anvil and stays there. In the evening he goes in at his own door, and is not seen until the morning
//                (the page gives him no evening and no bed).
//   he works     while you talk, at whatever can be said over it. He stops for the smoke's other end: once you are back from Ashenmoor burned he does not strike a blow
//                until he has been told, nor for the rest of that visit.
//   the tongs    his own, on the bench beside the anvil: bare until he has seen you, then under a cloth; out, with no cloth, when you have been home; in his hands as he
//                is told; and from the next visit on a nail on the wall, by themselves. What lies there changes only at a line of his or where you cannot see it.
// Every place, hour and number is a first guess.
import { G, say } from '../game/ctx.js';
import { S, count } from '../game/state.js';
import { Talk, stage } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { burnt } from '../game/wick.js';
import { DUNSTAN } from '../game/wick-smith-words.js';
import { Ride } from '../game/ride.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { lambert, mergeGeos } from '../render/shared.js';
import { SMITHY, STALLS } from './hearthwick.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { homeward } from './wat.js';
import { joined } from '../actors/emptyhand.js'; import { swing, lifted, OLD } from '../actors/hammering.js';
import { NOT_THERE, shopRow, trades } from '../game/trade.js';
import { Rack } from './smithrack.js';

const PI = Math.PI, T = { folk: null, w: undefined, tongs: null, still: false, line: null, since: 0, F: 0 };
const told = () => !!sat('dunstan:dead'), knowsTongs = () => !!sat('dunstan:cloth') || !!sat('dunstan:asked');
export const Dunstan = sitter('dunstan', { words: DUNSTAN, when: {
  'The first time': () => true,
  'Any other time': () => !!sat('dunstan:met'),
  'You are going home because of the smoke': homeward,
  'You had met him before, and have seen Ashenmoor burned: once': () => !!sat('dunstan:met') && burnt() && !told(),
  'Any time after that': () => burnt() && told(),
  'you have not asked': () => true /* a question stays (Session 4165) */,
  /* what he has told you, whatever order you asked in: nothing he or you say leans on a thing not yet said (Michael, 29 Dec 2026; Session 4052) */
  'you have not said where you come from': () => !sat('dunstan:from'),
  'he has told you who Bram is': () => !!sat('dunstan:who'),
  'he has told you about his tongs': knowsTongs,
  'he has told you about the rivet': () => !!sat('dunstan:rivet'),
  'he has told you who Bram is, and about his tongs': () => !!sat('dunstan:who') && knowsTongs(),
  'he asked you to tell Bram': () => !!sat('dunstan:asked'),
  'you have not seen Ashenmoor burned': () => !burnt(),
  'you have seen Ashenmoor burned': burnt,
  /* (only the first act has the tongs in it: Bram has them when that errand of his is done) */
  'you brought Bram his tongs': () => !!(S.w.flags && S.w.flags.act) && stage('first_blood') === 100,
  'you carry the Forge-Man’s Hammer': () => count('forge_hammer') > 0,
}, does: {
  first: () => sit('dunstan:met'),
  bram: () => { sit('dunstan:from'); sit('dunstan:who'); },
  smoke: () => { sit('dunstan:met'); sit('dunstan:who'); sit('dunstan:asked'); },
  cloth: () => { sit('dunstan:cloth'); sit('dunstan:who'); },
  rivet: () => sit('dunstan:rivet'),
  dead: () => { sit('dunstan:dead'); G.emit('save'); },
} });

/* ---- where things are. The smithy's own frame: its lean-to is on the road's side, toward −z (world/hearthwick.js, `smithy`) */
const P = (lx, lz) => [SMITHY.x + lx, SMITHY.z + lz], ANVIL = [0.2, -5.7], TOP = 0.87, STAND = [0.2, -4.82], FIRE = [2.75, -5.98], DOOR = [-2.6, -2.95], BENCH = { x: 1.07, z: -5.52, hx: 0.25, hz: 0.56, y: 0.84 }, LIES = [0.98, -5.3], NAIL = [0.95, -3.47, 1.72];
const ROUND = [[0.2, -6.55], [-0.62, -5.75], [-0.5, -4.95]];   /* between the fire and the anvil, round the anvil's far side: the bench is on the near one */
const pts = (a) => a.map(([x, z]) => P(x, z));
const FACE = Math.atan2(-(LIES[0] - STAND[0]), -(LIES[1] - STAND[1]));   /* turned from the anvil to the bench */

/* ---- his hands. `aim` is which way what is in his right hand points, before him */
const RATE = 0.72, TURN = 9, aim = new THREE.Vector3(0, 0, -1), work = { at: 0.88, hot: 0, tool: 'hammer' };
const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const NEAR = -0.78, IRON = T.mark = [-0.03, TOP + 0.05 + 0.008, NEAR].map((v) => v / 1.04), DOWN = [0, -1, 0], AHEAD = [-0.38, 0, -1], ACROSS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
/* five blows, and then he holds it up and looks at it for as long again */
const beat = (t) => { const u = (t * RATE) % TURN; return u < 5 ? { k: u % 1, look: 0 } : { k: 0, look: ease(5, 5.8, u) * (1 - ease(8.2, 9, u)) }; };
const strike = (P, t) => { const { k, look } = beat(t), up = lifted(k); T.blow = look ? null : k; P.rw = P.lw = 1; swing(P, OLD, IRON, DOWN, AHEAD, Math.max(up, 0.4 * look), 0.34, 0.95); aim.copy(P.rd); P.lh.set(-0.22, 1.0 + 0.24 * look, -0.36); P.lean = 0.3 - up * 0.13 - 0.12 * look; P.head = -0.26 + 0.1 * look; work.y = TOP + 0.05 + 0.42 * look; work.z = NEAR + 0.1 * look; };
/* the iron laid on the anvil and the hammer down: he is listening */
const stopped = (P) => { P.rw = P.lw = 1; P.rh.set(0.24, 0.98, -0.32); aim.set(-0.15, -0.12, -0.98); P.rd.copy(aim); P.lh.set(-0.22, 1.0, -0.36); P.lean = 0.05; P.head = -0.04; work.y = TOP + 0.05; work.z = -0.88; };
const heat = (P, t) => { const s = 0.03 * Math.sin(t * 1.1); P.lw = 1; P.lh.set(-0.1, 1.12, -0.42 + s); P.lean = 0.12; P.head = -0.2; work.y = 1.1; work.z = -1.2 + s; };
const laying = (P, t) => { const k = ease(0.35, 1.5, G.t - T.since); P.rw = P.lw = 1; P.rh.set(0.2, 1.24 - 0.2 * k, -0.36 - 0.24 * k); P.lh.set(-0.2, 1.24 - 0.2 * k, -0.36 - 0.24 * k); P.rd.set(-0.2, -0.3, -0.9); P.lean = 0.08 + 0.14 * k; P.head = -0.3 + 0.2 * ease(1.7, 2.4, G.t - T.since); };
const lifting = (P, t) => { const k = ease(0.4, 1.2, G.t - T.since); P.rw = 1; P.rh.set(0.1, 0.99 + 0.16 * k, -0.56 + 0.02 * k); P.rd.set(-0.3, -0.4, -0.8); P.lw = 0.6; P.lh.set(-0.22, 1.0, -0.3); P.lean = 0.2 - 0.06 * k; P.head = -0.3; };
const empty = (P) => { P.rw = P.lw = 0.75; P.rh.set(0.2, 0.92, -0.2); P.lh.set(-0.2, 0.92, -0.2); P.head = -0.03; };
const behind = (P) => { const k = ease(0.1, 0.9, G.t - T.since); P.rw = P.lw = 1; P.rh.set(0.3 - 0.22 * k, 0.94 + 0.06 * k, -0.1 + 0.36 * k); P.lh.set(-0.3 + 0.22 * k, 0.92 + 0.06 * k, -0.1 + 0.38 * k); P.rd.set(0, -1, 0.1); if (k > 0.6) joined(P, 2); P.lean = -0.02; P.head = -0.08; };
/* opened, and shut, and held so */
const REACH = 1.3, gape = (e) => { const u = (e - REACH - 0.9) % 3.4; return e < REACH + 0.9 ? 0.25 : u < 0.9 ? ease(0, 0.9, u) : u < 1.5 ? 1 - ease(0.9, 1.4, u) : 0; };
const shows = (P) => { const e = G.t - T.since, k = ease(0.2, REACH * 0.8, e) * (1 - ease(REACH, REACH + 0.8, e)), a = T.line === 'dead' ? gape(e) : 0; P.rw = P.lw = 1; P.rh.set(0.081 + 0.055 * a, 1.12 - 0.1 * k, -0.36 - 0.26 * k); P.lh.set(-0.081 - 0.055 * a, 1.12 - 0.1 * k, -0.36 - 0.26 * k); P.rd.set(0, 0.72, -0.69); P.lean = 0.05 + 0.15 * k; P.head = -0.3; };

/* which line is said over the work, and which is not */
const AT_LINE = { first: laying, cloth: lifting, bram: strike, no: strike, well: strike, held: stopped, rivet: strike, any: strike, smoke: strike, told: empty, small: empty, hammer: behind, dead: shows, good: shows, after: strike };
const AT_BENCH = { first: 1, cloth: 1 }, hush = () => burnt() && !!sat('dunstan:met') && !told() || T.still;
function during(n, c, f) {
  if (T.line !== n) { T.line = n; T.since = G.t; if (n === 'dead') T.still = true; }
  const does = AT_LINE[n] || null, e = G.t - T.since; f.face = AT_BENCH[n] && (n === 'cloth' || e < 2) || (n === 'dead' && e < REACH) ? FACE : does === strike || does === stopped ? 0 : null;
  return does === strike && T.still ? stopped : does;
}

/* ---- his places and his hours */
const DAY = [6.5, 19.4], ROUNDS = 0.52;
let PL = null;
function places() {
  const y = T.F, at = ([x, z]) => { const q = P(x, z); return { x: q[0], z: q[1], y }; };
  PL = { anvil: { ...at(STAND), yaw: 0, does: strike, turns: false, get by() { return from('anvil'); } }, idle: { ...at(STAND), yaw: 0, does: empty, get by() { return from('anvil'); } }, fire: { ...at(FIRE), yaw: PI, does: heat, turns: false, get by() { return from('fire'); } }, home: { ...at(DOOR), yaw: PI, does: null, in: true, get by() { return from('home'); } } };
  return PL;
}
/* the way on from wherever he is, round what stands between */
function from(to) {
  const f = T.folk, lx = f ? f.pos.x - SMITHY.x : 0, lz = f ? f.pos.z - SMITHY.z : -9, out = [[-2.6, -5.0], [-1.6, -5.85]];
  const way = to === 'fire' ? (lx < -1 ? [...out.slice(0, 2), [-0.6, -6.4], ROUND[0]] : [...ROUND].reverse()) : to === 'anvil' ? (lx > 1.6 ? ROUND : lx < -1 ? [...out, ROUND[2]] : []) : [...(lx > 1.6 ? [ROUND[0], [-0.6, -6.4]] : [[-0.62, -5.4]]), out[1], out[0]];
  return pts(to === 'anvil' && lx <= 1.6 && lz < -5.9 ? ROUND.slice(1) : way);
}
const near = () => { const [x, z] = P(...STAND), p = G.player.pos; return Math.hypot(p.x - x, p.z - z); };
function where() {
  const h = G.sky.hour, W = PL || places(), talking = Talk.id === 'dunstan', d = near(); T.close = d < (T.close ? 9 : 7);
  if (!talking && (h < DAY[0] || h >= DAY[1])) return W.home; if (hush()) return W.idle; if (talking || T.close) return W.anvil;
  return (h % ROUNDS) / ROUNDS < 0.3 ? W.fire : W.anvil;
}
const shown = () => !!G.started && !G.opening && G.zone === 'deepwood' && STALLS.length > 8;

/* ---- things. [geometry, colour] in one mesh */
const thing = (parts, o = {}) => { const m = new THREE.Mesh(mergeGeos(parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), lambert({ vertexColors: true, ...o })); m.castShadow = true; return m; };
const box = (x, y, z, a = 0, b = 0, c = 0) => new THREE.BoxGeometry(x, y, z).translate(a, b, c);
/* one half of a pair of tongs, its rivet at the middle, the jaws toward −z: `s` is its side. `L` reins behind, `wide` how far each stands from the middle where it is held */
const REIN = 0.04;
const half = (s, hex, L, wide) => { const line = new THREE.CatmullRomCurve3([[s * wide * 1.05, s * 0.006, L], [s * wide, s * 0.006, L * 0.55], [s * Math.min(0.022, wide), s * 0.006, 0.07], [0, s * 0.006, 0], [-s * 0.026, s * 0.004, -0.05], [-s * 0.03, 0, -0.1], [-s * 0.009, 0, -0.15]].map((p) => new THREE.Vector3(...p))); return [[new THREE.TubeGeometry(line, 26, 0.0085, 6), hex], [box(0.012, 0.022, 0.05, -s * 0.008, 0, -0.155), hex]]; };
function pair(hex, L, wide = REIN) { const g = new THREE.Group(), a = thing(half(1, hex, L, wide)), b = thing(half(-1, hex, L, wide)), r = thing([[new THREE.CylinderGeometry(0.014, 0.014, 0.034, 9), 0xa8a49a]]); g.add(a, b, r); g.open = (k) => { a.rotation.y = 0.17 * k; b.rotation.y = -0.17 * k; }; return g; }
/* the cloth, laid over them: a sheet of points whose middle stands up a little and whose hem falls. `k`: 0 held over the bench, 1 lying; `c`: a corner lifted */
const NU = 10, NV = 12, CW = 0.4, CL = 0.62;
function clothMesh() { const g = new THREE.PlaneGeometry(CW, CL, NU, NV).rotateX(-PI / 2), m = new THREE.Mesh(g, lambert({ color: 0x8a7f6a, side: THREE.DoubleSide })); m.castShadow = true; m.was = ''; return m; }
function drape(m, k, c) {
  const id = k.toFixed(2) + c.toFixed(2); if (m.was === id) return; m.was = id; const A = m.geometry.attributes.position;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const u = i / NU - 0.5, v = j / NV - 0.5, over = 0.052 * Math.exp(-((u * 5.5) ** 2) - (v * 1.7) ** 6), fold = 0.006 * Math.sin(u * 23 + v * 9) * (0.3 + Math.abs(u)) + 0.004 * Math.sin(v * 31), lie = 0.008 + over + Math.abs(fold), high = 0.3 - 0.16 * Math.abs(u) * 2 * Math.abs(v) + 0.02 * Math.sin(v * 12), corner = c * Math.max(0, -u - v * 0.8 + 0.05) ** 1.5;
    A.setXYZ(j * (NU + 1) + i, u * CW + corner * 0.16, high + (lie - high) * k + corner * 0.3, v * CL + corner * 0.18);
  }
  A.needsUpdate = true; m.geometry.computeVertexNormals();
}
function build() {
  const g = new THREE.Group(), Z = G.Zones.deepwood, M = new Mesher(39401), b = BENCH, q = P(b.x, b.z); g.name = 'hearthwick:dunstan';
  M.at(q[0], T.F, q[1]).ink(0x5a4028, SURF.wood, 0.1).box(0, b.y - 0.035, 0, b.hx, 0.035, b.hz).ink(0x3e2c1c, SURF.wood, 0.1); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * (b.hx - 0.05), (b.y - 0.07) / 2, sz * (b.hz - 0.07), 0.035, (b.y - 0.07) / 2, 0.035); M.box(0, 0.24, 0, b.hx - 0.05, 0.02, b.hz - 0.06);
  M.ink(0x4a4e55, SURF.plain, 0.06).box(0.02, 0.285, 0.18, 0.035, 0.025, 0.2, 0.2).box(-0.06, 0.28, -0.2, 0.02, 0.02, 0.22, -0.1); g.add(M.mesh('hearthwick:bench')); Z.box(q[0], q[1], b.hx, b.hz, 0, T.F - 1, T.F + b.y);
  const l = P(...LIES), n = P(NAIL[0], NAIL[1]), nail = thing([[new THREE.CylinderGeometry(0.007, 0.007, 0.1, 6).rotateX(PI / 2), 0x2a2826], [box(0.22, 0.09, 0.022, 0, 0, 0.045), 0x5a4028]]);   /* (on a bit of board: alone on the stone it read as a fleck in the air) */ nail.position.set(n[0], T.F + NAIL[2] + 0.012, n[1]); g.add(nail);
  T.tongs = pair(0x7d828a, 0.3); T.cloth = clothMesh(); T.cloth.position.set(l[0] + 0.05, T.F + b.y, l[1] - 0.06); T.old = pair(0x3f4248, 0.42, 0.011);   /* (these are worked in one hand: both reins lie in his fist) */
  T.hammer = thing([[box(0.028, 0.032, 0.42, 0, 0, -0.13), 0x5c4630], [box(0.15, 0.08, 0.084, 0, 0, -0.35), 0x4a4e55], [box(0.018, 0.074, 0.076, -0.082, 0, -0.35), 0xb9bec6]]);
  T.iron = thing([[box(0.028, 0.016, 0.26, 0, 0, -0.05), 0x30241e]]); T.hot = new THREE.Mesh(box(0.03, 0.018, 0.13, 0, 0, -0.16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.42, 0.09) }));
  g.add(T.tongs, T.cloth, T.old, T.hammer, T.iron); T.iron.add(T.hot); T.g = g; Rack.build(g, Z, P, T.F); (G.builtOf.deepwood.group || G.scene).add(g);
}

/* ---- each frame after his body has been drawn: what is in his hands, and what lies on the bench */
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, -1);
/* the middle of a closed fist, and a hand turned so that what it is closed on lies along `dir` with the forefinger's side toward the far end: the right hand is turned so by its pose
   (`rd`, actors/anim.js), and the left only by this. The fingers close by `curl` (actors/figure.js) */
const fist = (S, out) => out.set(0, -0.075, -0.005).applyMatrix4(T.folk.rig.bones['hand' + S].matrixWorld);
const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _r = new THREE.Quaternion(), _f = new THREE.Vector3(), _g = new THREE.Vector3(), _across = new THREE.Vector3();
function grip(S, dir) {
  const b = T.folk.rig.bones, h = b['hand' + S], f = b['fore' + S]; f.updateWorldMatrix(true, false); _y.setFromMatrixPosition(f.matrixWorld).sub(_z.setFromMatrixPosition(h.matrixWorld)); _z.copy(dir).normalize().negate();
  _y.addScaledVector(_z, -_y.dot(_z)); if (_y.lengthSq() < 1e-4) _y.set(0, 1, 0).addScaledVector(_z, -_z.y); _y.normalize(); _x.crossVectors(_y, _z);
  h.quaternion.copy(f.getWorldQuaternion(_r).invert()).multiply(_q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z))); h.updateWorldMatrix(false, true);
}
/* the tongs in both his hands, a rein in each: as far open as his fists are apart, `UP_REIN` behind the rivet */
const UP_REIN = 0.2;
const setIn = (d) => {
  fist('R', _f); fist('L', _g); _x.copy(_f).sub(_g); _x.addScaledVector(d, -_x.dot(d)); const apart = _x.length() / 2; _x.normalize(); const k = Math.asin(Math.min(0.5, Math.max(0, (apart - REIN) / UP_REIN)));
  _z.copy(d).negate(); _y.crossVectors(_z, _x); T.tongs.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); T.tongs.position.copy(_f).add(_g).multiplyScalar(0.5).addScaledVector(d, UP_REIN * Math.cos(k)); T.tongs.open(k / 0.17); T.apart = apart; return k;
};
/* (turned to its own rein a fist has moved a little: so they are set in his hands again, and the second time is the one drawn) */
function bothHands(d) {
  for (const S of ['R', 'L']) grip(S, d); const k = Math.tan(setIn(d)), across = _across.copy(_x);
  grip('R', _w.copy(d).addScaledVector(across, -k)); grip('L', _w.copy(d).addScaledVector(across, k)); setIn(d);
}
const inHand = (m, bone, dir, out = 0) => { fist(bone.slice(-1), _p); m.position.copy(_p); _d.copy(dir).normalize(); m.quaternion.setFromUnitVectors(FWD, _d); m.position.addScaledVector(_d, out); m.visible = true; };
const world = (v) => v.applyAxisAngle(UP, T.folk.yaw), _w = new THREE.Vector3(), _e2 = new THREE.Vector3(), _t = new THREE.Vector3();
/* what the bench should show with nobody looking on */
const rests = () => (told() ? 'wall' : burnt() && sat('dunstan:met') ? 'bare' : sat('dunstan:met') ? 'cloth' : 'bare');
function after(c) {
  const f = T.folk, vis = f.rig.root.visible && !(f.st && G.sky && inside()), n = Talk.id === 'dunstan' ? Talk.nid : null, e = G.t - T.since; f.rig.root.visible = vis; if (!vis || hour() < DAY[0] || hour() >= DAY[1]) f.mute = !n; if (!n) T.line = null;
  /* at the work */
  const fig = f.rig.person && f.rig.person.fig, cu = fig ? fig.F.curl : {};   /* (his fingers are the figure's, once he has it on: actors/people.js) */
  delete cu.Rx; delete cu.Lx;
  const busy = !!f.busy(), pose = n ? AT_LINE[n] : hush() ? empty : busy ? null : f.spotDoes, at = pose === strike || pose === stopped, hot = pose === heat, tools = vis && (at || hot);
  T.hammer.visible = T.old.visible = T.iron.visible = false;
  if (tools) {
    cu.Lx = 1; if (at) cu.Rx = 1;
    if (at) inHand(T.hammer, 'handR', world(_w.copy(aim))); if (pose === strike) f.rig.bones.handR.getWorldQuaternion(T.hammer.quaternion).multiply(ACROSS);   /* (its face before the fist: actors/hammering.js; Session 3973) */
    _t.set(at ? -0.03 : 0.0, 0, work.z); world(_t).add(f.pos); _t.y = T.F + work.y; for (let i = 0; i < 2; i++) { fist('L', _p); _w.copy(_t).sub(_p); grip('L', _w); } const l = _w.copy(_t).sub(fist('L', _p)).length(); T.span = l - 0.13; inHand(T.old, 'handL', _w, l - 0.13); T.old.open(0.12); T.iron.visible = true; T.iron.position.copy(_t); T.iron.quaternion.copy(T.old.quaternion); T.hot.visible = !T.still;
    if (at && pose === strike && T.blow !== null && !T.still) { const k = T.blow, was = T.was ?? k; T.was = k; if (was < 0.72 && k >= 0.72) say('anvil', f.pos, n ? 0.4 : 0.8); } else T.was = undefined;
  }
  /* the bench */
  const l = P(...LIES), held = n === 'dead' && e > REACH * 0.75 || n === 'good', y = T.F + BENCH.y;
  if (n === 'first' && T.lies === 'bare' && !T.cover) T.cover = G.t; const o = T.cover ? G.t - T.cover : 0; if (o > 1.5) { T.lies = 'cloth'; T.cover = 0; }   /* (begun, it is finished, whether you stay for it or not) */ if (n === 'told' || n === 'dead') T.lies = 'bare';
  T.tongs.visible = true; T.cloth.visible = o > 0.3 || T.lies === 'cloth'; if (T.cloth.visible) drape(T.cloth, T.lies !== 'cloth' ? ease(0.35, 1.5, o) : 1, n === 'cloth' ? ease(0.4, 1.2, e) : 0);
  if (held) { cu.Rx = cu.Lx = 1 - 0.12 * (n === 'dead' ? gape(e) : 0); bothHands(world(_e2.set(0, 0.72, -0.69)).normalize()); }
  else if (T.lies === 'wall') { const q = P(NAIL[0], NAIL[1] - 0.03); T.tongs.position.set(q[0], T.F + NAIL[2] - 0.02, q[1]); T.tongs.quaternion.setFromEuler(_e.set(PI / 2, 0, 0)); T.tongs.open(0.1); }
  else { T.tongs.position.set(l[0], y + 0.014, l[1] - 0.04); T.tongs.quaternion.setFromEuler(_e.set(0, 0.35, 0)); T.tongs.open(0.1); }
}
const hour = () => G.sky.hour, inside = () => { const f = T.folk; return Math.hypot(f.pos.x - P(...DOOR)[0], f.pos.z - P(...DOOR)[1]) < 0.35; };

/* a big slow young man with his hands too far from him */
LOOKS.dunstan = { fair: 0.45, faceSeed: 7, skin: 0xc79270, hair: 0x4a3420, hairStyle: 'short', tunic: 0x5c5a4e, sleeve: 0xa89c80, trousers: 0x35302a, boots: 0x2a1c12, leather: 0x2a1c12, apron: 0x3e2c1e, trim: 0x46443a, bracer: 0x3a2a1a, bulk: 1.12, shoulders: 1.12, skirt: 'tunic' };
SCALE.dunstan = 1.04;
LINE_MOOD.dunstan = { '*': 'wary', first: 'strain', bram: 'noticing', no: 'sad', well: 'pleased', held: 'noticing', cloth: 'pleased', rivet: 'strain', any: 'strain', smoke: 'calm', told: 'noticing', small: 'sad', hammer: 'afraid', dead: 'sad', good: 'sad', after: 'tired' };
function tick() {
  if (!shown() || !G.builtOf || !G.builtOf.deepwood) return;
  if (!T.folk) {
    const q = P(...STAND); T.F = G.Zones.deepwood.groundAt(q[0], q[1], heightAt(q[0], q[1]) + 1.2); places(); build(); T.lies = rests();
    T.folk = sitting('dunstan', { x: q[0], z: q[1], zone: 'deepwood', name: 'Dunstan', title: 'Smith', where: () => { const w = where(); T.folk && (T.folk.spotDoes = w.does); return w; }, during, shown }); T.folk.after = after;
  }
  Rack.look();
  if (near() > 40) { T.lies = rests(); T.still = false; T.cover = 0; }   /* out of sight of the bench */
  if (T.w !== S.w) { T.w = S.w; T.lies = rests(); T.still = false; T.cover = 0; T.folk.settle(); }
}
const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
/* at his work, and with nothing on his mind that comes before it */
export const sells = () => (!T.folk || T.folk.mute || !T.folk.rig.root.visible ? NOT_THERE : hush() && !Talk.id ? 'speak to him first' : hush() ? 'not now' : '');
trades('dunstan', shopRow('wick-smith', sells)); G.dunstan = { sells, T, STAND, P, BENCH, rests, DAY, fist };
