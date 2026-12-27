/* global THREE */
// An archer at arm's length (Session 3666). Michael, 26 Dec 2026, of the one on top of the round tower: "when I climbed to
// the top, the archer just stared at me". He had seen him, and was in the fight. But an archer had one move, a shot that is
// not begun at a mark nearer than 5.5 m, and one who keeps a post does not move his feet: on a roof five metres across he
// had nothing he could do, and stood there facing him (twenty seconds, no blow begun). Every archer in the game had the same
// nothing, at a post or not. This is the one answer all of them have (KINDS.archer, actors/foes.js: `think`, `hurt`):
//   he STARTS: half a step back, and for half a second that is all;
//   he looses ONE hurried shot, half drawn, straight at whoever stands there. Told like any shot, only shorter;
//   he throws the bow down and pulls a long knife;
//   and he fights with that: two cuts, two thirds of an outlaw's, with longer rests between them. Where there is a drop
//     behind whoever he is fighting, he also puts both arms into their chest and tries to send them over it (`SHOVE`).
// Struck by hand before he has got that far, he goes straight to the knife. Once his mark is well away he goes back for his
// bow, if it is where he can walk to, and is an archer again.
// One who keeps a post does all this as soon as anyone is on his level and near. One in the open gives ground as he always
// did, and does it when he has been run down.
//
// THE EDGE. One who keeps a post is on a wall, a gallery, a roof. He does not walk off it, back off it or let himself be
// leaned off it, and a light blow only brings him to it (`footing`, asked each frame before he is moved). A heavy one
// (a move's `big`: a held blow, the last of a run) carries him over, and so does his own shove when nobody is there to stop it.
// What a fall costs him is the rule everyone has (`onLand`, actors/foes.js; Session 3693).
//
// LOOKING OUT. One at a post does not notice one who stands below the level of his feet, behind him and near: so he is come
// up on over the edge, and is not found already waiting.
//
// Nothing is saved, and nothing is by the frame but how the bow tumbles. First guesses, every number.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { Zones } from '../world/collide.js';
import { armOf } from './arms.js';
import { heldItem } from './rig.js';
import { rng, damp, dampAngle, angDelta, sat } from '../core/util.js';

/* `near`: how close is arm's length, for one at a post and for one in the open, who must have been that close `press` seconds;
   `level`: and no further above or below his feet than this. `start`: how long he starts for, the pace he goes back at and for how
   long; `wait`: and how much longer he waits his turn to loose. `away`, `gone`: his mark is this far off for this long,
   and he goes back for his bow. `drop`: a fall worth pushing someone down; `past`: how far behind them it is looked for.
   `shove`: how often the next blow is that, where there is one. `took`: how many blows by hand he takes at his post before
   he puts his head down and shoves through them. `hold`: how near an edge his feet stop */
export const CORNER = { near: [4.6, 3.0], press: 0.5, level: 0.7, start: [0.5, 1.6, 0.22], wait: 0.9, away: 7, gone: 1.4, drop: 3, past: [0.8, 1.4, 2.0], shove: 0.6, took: 2, hold: 0.32, below: 0.6, behind: 8 };

/* the hurried shot: a shot's own keys run through in just over half the time */
const HASTE = 0.6 / MOVES.f_shoot.loose;
export const SNAP = { ...MOVES.f_shoot, name: 'ar_snap', keys: MOVES.f_shoot.keys.map((q) => [q[0] * HASTE, ...q.slice(1)]), dur: 1.0, loose: 0.6, dmg: 0.8, tell: 0.45, range: 9, minRange: 0, gapK: 0.1 };
/* the knife out: the hand goes across to the hip, and comes up with it at `out` */
const DRAW = { name: 'ar_draw', noHit: true, dur: 0.6, out: 0.24, gapK: 0.15, keys: [[0, 0.24, 1.02, -0.12, 0, -0.3, -1, -0.2, 0, 0], [0.2, -0.12, 0.96, -0.2, 0.3, -0.2, 0.9, 0.4, 0.1, 0.06], [0.4, 0.34, 1.24, -0.28, -0.2, 0.6, -0.75, -0.15, 0.04, 0.06], [0.6, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] };
/* the knife's two cuts are an outlaw's first two, each told as long, for less */
export const CUT = { ...MOVES.f_slash, name: 'ar_cut', dmg: 0.65, post: 0.7 }, BACK = { ...MOVES.f_back, name: 'ar_back', dmg: 0.65, post: 0.7 };
/* the shove: gathered with both forearms at the chest and the weight back, then thrown out from the legs. It is no blade:
   everyone in the arc before him. Once begun, a blow does not stop it (`armor`): it is rolled, stepped out of or guarded. `shove` is how fast it sends whoever it reaches (actors/actor.js, `onHurt`): a metre
   and a half, or half a metre behind a guard, as any big blow does */
export const SHOVE = { name: 'ar_shove', dur: 1.35, hit: [0.66, 0.8], reach: 1.45, arc: 0.85, dmg: 0.4, post: 1.2, lunge: [0.6, 0.8, 1.6], big: true, armor: true, shove: 10.5, sfx: 'swing_heavy', stop: 0.07, tell: 0.66, range: 2.1,
  keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], [0.36, 0.22, 1.2, -0.06, -0.7, 0.7, -0.1, 0, -0.12, 0.14], [0.62, 0.22, 1.2, -0.03, -0.7, 0.7, -0.1, 0, -0.16, 0.18], [0.72, 0.17, 1.34, -0.6, -0.7, 0.7, -0.1, 0, 0.32, 0.1], [0.9, 0.17, 1.32, -0.62, -0.7, 0.7, -0.1, 0, 0.36, 0.1], [1.1, 0.26, 1.1, -0.34, -0.4, 0.6, -0.6, 0, 0.12, 0.05], [1.35, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] };
const OFF = [[0, -0.24, 1.08, -0.2], [0.36, -0.2, 1.2, -0.06], [0.62, -0.2, 1.2, -0.03], [0.72, -0.15, 1.34, -0.62], [0.9, -0.15, 1.32, -0.64], [1.1, -0.22, 1.12, -0.32], [1.35, -0.26, 1.02, -0.2]];   /* and where its other hand is */
/* where the knife's edge is told (actors/foes.js, `EDGES`): along the blade */
const EDGE = [[0, 0.027, -0.12, 0, 0, -0.88, 0.075], [0, -0.027, -0.12, 0, 0, -0.88, 0.075]];
const BOWS = [MOVES.f_shoot], CUTS = [CUT, BACK], PUSH = [SHOVE];

const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _z = new THREE.Vector3(0, 0, 1);
const lying = [];   /* the bows thrown down: { o, f } */
const lift = (o) => { o.parent?.remove(o); const i = lying.findIndex((q) => q.o === o); if (i >= 0) lying.splice(i, 1); };
/* whoever threw one down has been made again, or taken away: it is gone with them */
G.on('foes', () => { for (const q of [...lying]) if (!G.foes.includes(q.f)) lift(q.o); });
/* and one whose owner falls while it is still in the air is laid down */
G.on('death', (f) => { const c = f && f.corner; if (c && c.bow) settle(c, 1); });

const groundUnder = (f, x, z) => Zones[f.zone].groundAt(x, z, f.pos.y + 0.5);
const sheer = (f, x, z) => groundUnder(f, x, z) < f.pos.y - 1;
/* is there a fall behind this mark, seen from him */
function dropBehind(f, tg, d) {
  const ux = (tg.pos.x - f.pos.x) / (d || 1), uz = (tg.pos.z - f.pos.z) / (d || 1), Z = Zones[f.zone];
  return CORNER.past.some((s) => Z.groundAt(tg.pos.x + ux * s, tg.pos.z + uz * s, tg.pos.y + 0.5) < tg.pos.y - CORNER.drop);
}
/* the bow leaves his hand, turns over once and lies flat */
function letGo(f, c) {
  const o = f.anim.item, h = f.anim.hand(-1, new THREE.Vector3()); f.anim.hold(null); if (!o) return;
  if (sheer(f, h.x, h.z)) { h.x = f.pos.x; h.z = f.pos.z; }   /* never over the edge: he may want it again */
  G.scene.add(o); o.position.copy(h); o.rotation.set(0, f.yaw, 0); o.visible = true;
  const turn = rng('bow:' + f.id)() * 6.28; lying.push({ o, f }); c.bow = o; c.fall = { v: 0.6, y: groundUnder(f, h.x, h.z) + 0.025, to: new THREE.Quaternion().setFromAxisAngle(_y, turn).multiply(_q.setFromAxisAngle(_z, Math.PI / 2)) };
}
function settle(c, dt) {
  const q = c.fall, o = c.bow; if (!q || !o) return;
  q.v -= 14 * dt; o.position.y = Math.max(q.y, o.position.y + q.v * dt); o.quaternion.slerp(q.to, 1 - Math.exp(-11 * dt));
  if (o.position.y <= q.y) { o.quaternion.copy(q.to); c.fall = null; say('step_wood', o.position, 0.8); }
}
function knife(f, c) {
  if (c.st === 'blade') return;
  c.st = 'blade'; c.off = 0; if (!c.held) { c.held = true; f.anim.hold(heldItem('rogueknife')); say('equip_iron', f.pos, 0.5); }
  f.k = c.steel; f.moves = CUTS; f.posted = false; f.edge = EDGE;
}
/* the bow in his hands again, and what goes with it */
function rearm(f, c) {
  if (c.bow) lift(c.bow); c.bow = c.fall = null; c.held = false; c.st = 'bow'; c.t = 0; c.press = 0; c.took = 0; c.met = false; c.over = false;
  f.k = c.k; f.moves = BOWS; f.posted = c.post; f.edge = null; f.anim.hold(armOf(f.row, 'bow'));
}
const halt = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt); };

/* a blow has landed on him (KINDS.archer.hurt) */
export function struck(f, from, def) {
  const c = f.corner; if (!c) return;
  c.over = !!(def && def.big);
  if (!def || def.shot || def.spell || def.word) return;
  if (c.st === 'bow') c.press = CORNER.press;
  c.took++;
}

/* each frame he is alive (KINDS.archer.think): true when this has seen to him, false when he is to go on as any enemy does */
export function cornered(f, dt, tg, d) {
  const c = f.corner || (f.corner = { st: 'bow', t: 0, press: 0, took: 0, off: 0, met: false, held: false, over: false, sent: false, post: f.posted, k: f.k, steel: { ...f.k, ranged: undefined, gap: f.posted ? [0.8, 1.5] : [1.2, 2.1], keep: 2.4 }, bow: null, fall: null, safe: null });
  if (c.fall) settle(c, dt);
  /* leaned on at an edge, or with a foot in a crack of a broken floor, he stands where he last had ground under him */
  if (c.post) {
    const gone = sheer(f, f.pos.x, f.pos.z), s = c.safe || (c.safe = { x: f.pos.x, y: f.pos.y, z: f.pos.z });
    if (f.grounded && !gone) { s.x = f.pos.x; s.y = f.pos.y; s.z = f.pos.z; c.sent = false; }
    else {
      if ((f.mode !== 'move' && c.over) || (f.act && f.act.def === SHOVE)) c.sent = true;   /* carried over it: he is let go */
      if (gone && !c.sent && Math.abs(s.y - f.pos.y) < 0.6) { f.pos.set(s.x, s.y, s.z); f.vel.set(0, 0, 0); f.grounded = true; }
    }
  }
  const dy = tg ? tg.pos.y - f.pos.y : 0;
  if (f.ai === 'idle') {
    if (c.st !== 'bow') rearm(f, c);
    c.met = false; c.press = 0;
    if (f.posted && tg && dy < -CORNER.below && d < CORNER.behind && f.fx * (tg.pos.x - f.pos.x) + f.fz * (tg.pos.z - f.pos.z) < 0.1 * d) { f.sees = false; f.seeT = 0.05; }
    return false;
  }
  if (f.ai !== 'fight') return false;
  const a = f.act;
  if (a) {
    if (a.def === DRAW && a.t >= DRAW.out && !c.held) { c.held = true; f.anim.hold(heldItem('rogueknife')); say('equip_iron', f.pos, 0.5); }
    if (a.def === SHOVE) { let i = 0; while (i < OFF.length - 2 && OFF[i + 1][0] < a.t) i++; const p = OFF[i], q = OFF[i + 1], k = sat((a.t - p[0]) / (q[0] - p[0])); a.left = [1, 2, 3].map((n) => p[n] + (q[n] - p[n]) * k); }
    return false;
  }
  if (f.mode !== 'move') {
    if (c.st === 'start' || c.st === 'snap') c.st = 'throw';
    /* struck again and again on his post he puts his head down and goes through the blows, so that one who only swings is sent back, or off */
    if (f.mode === 'hurt' && c.took >= CORNER.took && c.post && tg && !tg.floored && d < 2.6 && Math.abs(dy) < CORNER.level) {
      if (c.st === 'throw') letGo(f, c);
      knife(f, c); f.mode = 'move'; f.moves = PUSH; c.took = 0; f.yaw = f.yawTo(tg); f.token(); f.begin(SHOVE, tg, d);
    }
    return false;
  }
  if (!tg) return false;
  const near = d < CORNER.near[c.post && f.posted ? 0 : 1] && Math.abs(dy) < CORNER.level;

  if (c.st === 'bow') {
    c.post = f.posted;   /* (one of a fort is given his post when the horn goes: world/greywatch.js) */
    c.press = near ? c.press + dt : Math.max(0, c.press - dt);
    if (!near || tg.floored || (c.press < CORNER.press && !(f.posted && !c.met))) return false;
    /* one who has met them already, and gone back for his bow, does not start twice */
    c.st = c.met || !f.clear ? 'throw' : 'start'; c.t = 0; c.met = true;
    if (c.st === 'start') { f.anim.flinch(-f.fx, -f.fz, 1.5); say('jump', f.pos, 0.9); say('step_stone', f.pos, 0.9); }
  }
  if (c.st === 'start') {
    c.t += dt; f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn * 1.6, dt);
    if (c.t < CORNER.start[2]) { const s = CORNER.start[1] / (d || 1); f.vel.x = (f.pos.x - tg.pos.x) * s; f.vel.z = (f.pos.z - tg.pos.z) * s; } else halt(f, dt);
    if (c.t < CORNER.start[0]) return true;
    if (d > CORNER.near[0] + 1.5) { c.st = 'bow'; c.press = 0; c.met = false; return false; }
    if (Math.abs(angDelta(f.yaw, f.yawTo(tg))) < 0.5 && !tg.floored && f.token()) { f.begin(SNAP, tg, d); c.st = 'snap'; } else if (c.t > CORNER.start[0] + CORNER.wait) c.st = 'throw';
    return true;
  }
  if (c.st === 'snap') c.st = 'throw';
  if (c.st === 'throw') { letGo(f, c); f.startMove(DRAW); c.st = 'draw'; return true; }
  if (c.st === 'draw') knife(f, c);
  /* the knife. Which blow is next is told off a stream of his and the count of his blows, as every enemy's is */
  c.off = d > CORNER.away || Math.abs(dy) > 1.2 ? c.off + dt : 0;
  if (c.post && dy < -1.2) f.cool = Math.max(f.cool, 0.2);   /* one below his edge is not struck at through it */
  if (c.st === 'blade') {
    f.moves = dropBehind(f, tg, d) && f.last !== SHOVE && rng('shove:' + f.id + ':' + f.swingN).chance(CORNER.shove) ? PUSH : CUTS;
    if (c.off < CORNER.gone || !c.bow || c.fall || Math.abs(c.bow.position.y - f.pos.y) > 1) {
      /* a knife's reach is less than how near an enemy comes to wait its turn: with the turn his, he steps in to it */
      const Z = Zones[f.zone]; if (f.cool > 0 || tg.floored || f.crowded() || d > 5 || d - tg.radius <= f.moves[0].range * 0.9 || (Z.via && Z.via(f.pos, tg.pos, f))) return false;
      f.steer(tg.pos.x, tg.pos.z, f.k.fight, dt); return true;
    }
    c.st = 'fetch';
  }
  if (c.st === 'fetch') {
    if (d < CORNER.near[0]) { c.st = 'draw'; knife(f, c); return false; }
    if (f.steer(c.bow.position.x, c.bow.position.z, f.k.fight, dt) < 0.75) { rearm(f, c); c.met = true; f.cool = 0.5; }
    return true;
  }
  return false;
}

/* before he is moved (actors/foes.js): the step that would take him off his post is not taken */
export function footing(f, dt) {
  const c = f.corner; if (!c || !c.post || !f.grounded || f.dead || (f.act && f.act.def === SHOVE) || (f.mode !== 'move' && c.over)) return;
  const l = Math.hypot(f.vel.x, f.vel.z); if (l < 0.02) return;
  const on = (vx, vz) => { const v = Math.hypot(vx, vz); if (v < 1e-4) return true; return [0, 0.16, CORNER.hold].every((h) => { const s = h / v + dt; return !sheer(f, f.pos.x + vx * s, f.pos.z + vz * s); }); };
  if (on(f.vel.x, f.vel.z)) return;
  if (on(f.vel.x, 0)) f.vel.z = 0; else if (on(0, f.vel.z)) f.vel.x = 0; else f.vel.x = f.vel.z = 0;
}
