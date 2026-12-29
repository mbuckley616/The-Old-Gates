/* global THREE */
// The Sky Leviathan's wind (Session 3968). Michael, 28 Dec 2026: "It's wind attacks (push/pull) should be WAY Stronger, to the point that it could easily
// push you off of a platform. It shouldn't ragdoll you, but you should have to sprint against / away from the wind force to potentially avoid getting
// knocked off. The visual effects of the wind attacks could also be more apparent than they currently are."
//
//   THE PUSH   it hangs before you, breathes in (what lies on the stone runs toward it, its sails go back) and blows. THE PULL is that turned over: it breathes
//              out first, its sails come forward, and then it draws all the air before it in, and you with it, under it and off the stone at its back.
//   Which      it takes the one that has the nearer edge to put you over (`which`), so where you stand when it comes says which.
//   The rule   the wind is a lane, `half` metres to each side of its line. In it you are carried faster than you run, and, while you sprint, never as fast as you do: it is
//              reckoned from your own pace (`carried`), so one who sprints straight against it always gains a little ground. Sprint across it and you are out in
//              a second. Stone between you and it stops it. A guard slows it, a roll slips it for as long as the roll lasts, and neither is an answer.
//   Your feet  you are never thrown down: you lean, your arm goes up, your feet slide (`Brace`).
//   The edge   it tears the platform's railing off the side it blows toward (world/gateapron.js; Session 4003), and what still stands holds you. Anywhere else, carried
//              against a rail you are tipped over it. Then the glide is yours if you have it. If you have not, or do not use it, the air that stands round the
//              apron while it is awake catches you `under` metres down and sets you back on the stone, for `cost` of your health: never your last (`borne`).
// All of it is worked out from the fight's own clock, and what is drawn (`seen`) is drawn from the same numbers: the front you see come is the front that takes you.
import { G, say } from '../game/ctx.js';
import { Zones } from '../world/collide.js';
import { loose } from './taken.js';
import { HOLD } from '../world/gatewind.js';
import { Apron } from '../world/gateapron.js';
import { Blown, KIND } from '../fx/blown.js';
import { clamp, damp, lerp, sat, smooth } from '../core/util.js';

export const GALE = {
  push: 6.85, more: 1.35 /* and so much more on one who is on their feet in it and not sprinting: a run against it held its ground, and nobody had to sprint (Session 4003) */, spare: 0.45 /* metres a second that a sprint has over it, at the least */, sprint: 7.3, tell: 1.5, least: 1.3 /* and never a shorter warning, however often it has fallen */, secs: 3.3, front: 26,
  half: [5.2, 7.6], reach: [20, 26], beyond: 10, guard: 0.62, roll: 0.5, glide: 0.9, tip: { after: 0.16, up: 7.7 }, under: 10, cost: 0.18, rise: 18,
};
const G0 = { x: 0, z: 0, on: false }, vec = { x: 0, z: 0 };
const pace = (p) => GALE.sprint * (p.speedK || 1) * (p.chill > G.t && p.chill < G.t + 9 ? 0.55 : 1);
/* no wind of its is more than this, whatever is blowing at once */
const slack = (p) => (p.grounded && !(G.t - p.sprints < 0.1) ? GALE.more : 1);
export const carried = (p) => Math.min(GALE.push, pace(p) - GALE.spare) * slack(p);

/* how far it is to where there is nothing underfoot, that way: null if stone stands before it, or it is too far to be carried */
function drop(x, y, z, dx, dz) {
  const Z = Zones.gate; for (let l = 1; l <= 17; l += 0.75) { const a = x + dx * l, b = z + dz * l; if (Z.groundAt(a, b, y + 1) < y - 6) return l; if (Z.blocked(a, y + 1.5, b, 0.25)) return null; } return null;
}
/* the push or the pull: the nearer edge, two times in three. (`r`: a roll of its own stream) */
export function which(p, dx, dz, r) { const a = drop(p.pos.x, p.pos.y, p.pos.z, dx, dz), b = drop(p.pos.x, p.pos.y, p.pos.z, -dx, -dz); if (a === null && b === null) return r < 0.5 ? 1 : -1; const near = b === null ? 1 : a === null ? -1 : a <= b ? 1 : -1; return r < 0.68 || a === null || b === null || Math.max(a, b) > 14.5 /* (never the far one if it would let you go short of it; Session 4003) */ ? near : -near; }

/* how much of the wind is at a place, 0 to 1, and its way (`w`: { way, x, y, z, dx, dz, t }) */
export function at(w, k, x, z) {
  const ax = x - w.x, az = z - w.z, l = ax * w.dx + az * w.dz, s = Math.abs(ax * w.dz - az * w.dx);
  if (l < (w.way > 0 ? -1 : -GALE.beyond) || l > w.t * GALE.front) return 0; return k * (1 - smooth(...GALE.half, s)) * (1 - smooth(...GALE.reach, l));
}
export function reset(e) { e.gale = null; e.tip = 0; e.over1 = e.went = false; e.bo = null; e.brace = 0; HOLD.gale = null; }

/* what it does to one body this frame: metres a second, or null. `also`: what else blows there */
export function blows(e, p, dt, also) {
  let x = also.x, z = also.z; const w = e.gale, cap = carried(p); let k = 0;
  if (w && e.blow > 0) {
    k = at(w, e.blow, p.pos.x, p.pos.z); if (k > 0 && !Zones.gate.sight(w.x, w.y, w.z, p.pos.x, p.pos.y + 1.1, p.pos.z)) k = 0;
    const face = -(p.fx * w.dx + p.fz * w.dz) * 1; if (p.block && face > 0.2) k *= GALE.guard; if (p.mode === 'roll') k *= GALE.roll; if (p.gliding) k *= GALE.glide;
    const v = k * GALE.push * slack(p); x += w.dx * w.way * v; z += w.dz * w.way * v;
  }
  const l = Math.hypot(x, z); if (l > cap) { x *= cap / l; z *= cap / l; } e.felt = k;
  G0.on = l > 1.4; G0.x = l > 0 ? x / l : 0; G0.z = l > 0 ? z / l : 0; tip(e, p, x, z, dt); vec.x = x; vec.z = z; return x || z ? vec : null;
}
const TURNS = [0, 0.6, -0.6, 1.1, -1.1];
/* whatever they were in the middle of */
const quit = (p) => { if (p.act || p.mode === 'attack') { p.act = null; p.mode = 'move'; } };
/* against a rail with nothing behind it: up, and over */
function tip(e, p, x, z, dt) {
  const v = Math.hypot(x, z); if (v < 3 || p.dead || p.down || p.mode === 'roll') { e.tip = 0; return; } const ux = x / v, uz = z / v, y = p.pos.y;
  if (p.grounded) e.went = false;   /* (told of once a fall) */
  if (!p.grounded) { if (!e.went && y < -0.6 && e.gale) { e.went = true; G.emit('blownOff', p); } if (e.over1 && p.vel.y < 1 && Zones.gate.groundAt(p.pos.x, p.pos.z, y) < y - 5) e.over1 = false; return; }
  const goes = v + p.vel.x * ux + p.vel.z * uz, Z = Zones.gate, own = Math.abs(y) < 1 && Math.abs(p.pos.x) < 17 && p.pos.z < -171 && p.pos.z > -197 /* (the platform's own railing holds while it stands, and is torn off: world/gateapron.js; Session 4003) */;
  /* felt for to each side of the wind's way as well: it seldom blows square at a rail, and one it slid along was held by it for good */
  const rail = !own && goes > 1.2 && TURNS.some((r) => { const a = Math.atan2(uz, ux) + r, c = Math.cos(a), s = Math.sin(a); return Z.blocked(p.pos.x + c * (p.radius + 0.25), y + 0.6, p.pos.z + s * (p.radius + 0.25), 0.1) && !Z.blocked(p.pos.x + c * 0.8, y + 1.7, p.pos.z + s * 0.8, 0.2) && Z.groundAt(p.pos.x + c * 1.5, p.pos.z + s * 1.5, y + 0.5) < y - 5; });
  e.tip = rail ? (e.tip || 0) + dt : 0; if (e.tip < GALE.tip.after) return;
  e.tip = 0; e.over1 = e.went = true; p.block = false; quit(p); p.vel.y = GALE.tip.up; p.grounded = false; p.airT = 0; say('jump', p.pos, 0.8); G.cam?.shake(0.25); G.emit('blownOff', p);
}

/* the air that stands round the apron, for one who is falling past it and not gliding. True while it has them */
export function borne(e, p, GROUND, RIM, dt, f) {
  let b = e.bo; const o = p.pos, near = o.x > GROUND.x0 - 15 && o.x < GROUND.x1 + 15 && o.z > GROUND.z0 - 6 && o.z < GROUND.z1 + 15;
  if (!b) {
    if (p.dead || p.grounded || p.gliding || p.leaping || p.vel.y > -6 || o.y > -GALE.under || o.y < -40 || !near) return false;
    if (p.down) loose(p, f); /* (one struck off their feet as they fell was let fall to the floor, and died of it; Session 4003) */
    let q = RIM[0], d = 1e9; for (const r of RIM) { const l = Math.hypot(r[0] - o.x, r[1] - o.z); if (l < d) { d = l; q = r; } }
    b = e.bo = { t: 0, x: q[0], z: q[1] }; quit(p); p.block = false; p.hp = Math.min(p.hp, Math.max(1, p.hp - p.hpMax * GALE.cost)); p.combatT = G.t; G.emit('playerHurt'); say('hurt', o); say('lv_gust', o, 0.7); G.cam?.shake(0.45); e.nextAir = G.t + 5;
  }
  b.t += dt; if (p.down) loose(p, f); if (p.dead || p.gliding || b.t > 7 || (b.t > 0.4 && p.grounded)) { e.bo = null; return false; }
  p.softFall = true; const top = o.y > 2.6; if (top) b.top = true;
  /* up outside the rail, and then in over it, to the nearest of the open stone, and let down */
  const tx = b.top ? clamp(o.x, GROUND.x0 + 3.5, GROUND.x1 - 3.5) : b.x, tz = b.top ? clamp(o.z, GROUND.z0 + 5, GROUND.z1 - 3.5) : b.z, dx = tx - o.x, dz = tz - o.z, l = Math.hypot(dx, dz);
  p.vel.y = b.top ? (l > 0.4 ? Math.max(p.vel.y, damp(p.vel.y, clamp((3 - o.y) * 4, -3, 3), 9, dt)) + 24 * dt : p.vel.y) : Math.min(GALE.rise, p.vel.y + (90 + 24) * dt);
  const v = Math.min(l * 4, b.top ? 8.5 : 7); vec.x = l > 0.05 ? dx / l * v - p.vel.x : 0; vec.z = l > 0.05 ? dz / l * v - p.vel.z : 0;
  if (!G.noDraw && Math.random() < dt * 60) Blown.add(Math.random() < 0.4 ? KIND.sign : KIND.streak, o.x + rnd(1.4), o.y - 1 + rnd(1), o.z + rnd(1.4), rnd(2), 11, rnd(2), 0.7, Math.random() < 0.4 ? 0.09 : 0.7, WHITE);
  return vec;
}
const rnd = (a) => (Math.random() * 2 - 1) * a, WHITE = { c: [1.2, 1.4, 1.6], curl: 3 }, SIGN = { c: [1.4, 1.65, 1.9], curl: 5 }, LEAVES = [{ c: [0.42, 0.33, 0.16], curl: 12, up: -1 }, { c: [0.3, 0.34, 0.17], curl: 12, up: -1 }, { c: [0.5, 0.27, 0.12], curl: 12, up: -1 }], RAG = { c: [0.5, 0.46, 0.42], curl: 9, up: -0.6 }, GRIT = { c: [0.62, 0.6, 0.57], curl: 2, up: -2 }, STREAK = { c: [0.95, 0.98, 1.02], curl: 1.5 };

/* one who stands in it: leaning into it whichever way they face, an arm before the face if they face it, both out if it is at their back, and the feet a little apart */
export function brace(e, p, dt) {
  const w = G0, on = w.on && !p.dead && !p.down && !p.gliding && p.mode === 'move' && !e.bo; e.brace = damp(e.brace || 0, on ? 1 : 0, on ? 9 : 5, dt); w.on = false;
  if (on && !p.act && !p.pose) p.pose = POSE; if (p.pose === POSE && (e.brace < 0.03 || p.act)) p.pose = null; POSE.k = e.brace; POSE.x = w.x; POSE.z = w.z; POSE.p = p;
}
function POSE(P, t) {
  const p = POSE.p, k = POSE.k, to = -(p.fx * POSE.x + p.fz * POSE.z) /* 1: it is in your face */, side = POSE.x * p.fz - POSE.z * p.fx, s = 0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 23), f = Math.max(0, to), b = Math.max(0, -to);
  P.lean += k * (0.44 * f - 0.3 * b + s * 0.5); P.crouch += 0.2 * k; P.spread = Math.max(P.spread || 0, 0.5 * k); P.twist += k * side * 0.3; P.head += k * 0.24 * f;
  if (!p.block) { P.lw = Math.max(P.lw || 0, k); P.lh.set(lerp(-0.52, -0.02, f), lerp(1.2, 1.44, f) + s, lerp(-0.12, -0.42, f)); }
  if (!p.armed) { P.rw = Math.max(P.rw || 0, k); P.rh.set(lerp(0.54, 0.44, f), lerp(1.22, 0.92, f) - s, lerp(-0.1, 0.16, f)); P.rd.set(0.3, -0.5, -0.6); }
}

/* ---- what is seen of it. `C`: { x0.. } the stone it blows over. Nothing here is ever the wind: it is drawn from the wind */
const count = (r, dt) => { const q = r * dt; return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0); };
function one(x, y, z, vx, vy, vz, life, k = 1) {
  const r = Math.random(); if (r < 0.52) Blown.add(KIND.streak, x, y, z, vx, vy, vz, life, 0.55 + Math.random() * 1.1, STREAK); else if (r < 0.7) Blown.add(KIND.grit, x, y, z, vx, vy, vz, life, 0.03 + Math.random() * 0.03, GRIT);
  else if (r < 0.82) Blown.add(KIND.leaf, x, y, z, vx * 0.85, vy, vz * 0.85, life * 1.3, 0.07 + Math.random() * 0.06, LEAVES[Math.floor(Math.random() * 3)]); else if (r < 0.88) Blown.add(KIND.rag, x, y, z, vx * 0.8, vy, vz * 0.8, life * 1.3, 0.11 + Math.random() * 0.12, RAG); else Blown.add(KIND.sign, x, y, z, vx * 0.9, vy, vz * 0.9, life * 1.2, (0.09 + Math.random() * 0.08) * k, SIGN);
}
const floorOf = (x, y, z) => Zones.gate.groundAt(x, z, y + 1);
export function seen(e, P, head, gy, dt) {
  const w = e.gale, S = G.fx.soft; Blown.ready();
  /* before it: the stone's own dust and leaves run to it (or from it), faster and faster */
  if (e.state === 'gust' && !e.did && P) {
    const u = sat(e.t / GALE.tell), s = e.way1 > 0 ? -1 : 1; HOLD.gale = { x: P.dx * s, z: P.dz * s, k: 0.4 * u };
    for (let i = count(150 + 190 * u, dt); i > 0; i--) { const l = 2 + Math.random() * 17, q = rnd(6.5), x = head.x + P.dx * l - P.dz * q, z = head.z + P.dz * l + P.dx * q, g = floorOf(x, gy, z), y = (Math.abs(g - gy) < 3 ? g : gy) + 0.08 + Math.random() ** 2 * 2.2, v = s * (3 + 9 * u);
      const tx = (head.x - x), tz = (head.z - z), n = Math.hypot(tx, tz) || 1; if (s < 0) one(x, y, z, tx / n * -v, 0.4 + 2.4 * u * Math.random(), tz / n * -v, 0.7, 0.8); else one(x, y, z, P.dx * v, 0.2, P.dz * v, 0.7, 0.8);
      if (i % 3 === 0) S.emit(x, y * 0.3 + gy * 0.7 + 0.05, z, P.dx * v * 0.7, 0.3, P.dz * v * 0.7, 0.8, 0.2, 0.58, 0.58, 0.58, 0.16 * u, 0, 0.6, 0.35); }
  }
  if (!w || e.blow <= 0.02) { if (HOLD.gale && !(e.state === 'gust' && !e.did)) { HOLD.gale.k = damp(HOLD.gale.k, 0, 2.2, dt); if (HOLD.gale.k < 0.03) HOLD.gale = null; } return; }
  const dx = w.dx * w.way, dz = w.dz * w.way, front = w.t * GALE.front; HOLD.gale = { x: dx, z: dz, k: e.blow };
  const spot = (l, q) => { const x = w.x + w.dx * l - w.dz * q, z = w.z + w.dz * l + w.dx * q, g = floorOf(x, gy, z); return [x, Math.abs(g - gy) < 3 ? g : gy, z]; };
  /* its front: a rolling line of dust across the stone, thick with what it has picked up, going out from it as far as it reaches */
  if (front < GALE.reach[1]) for (let i = count(1500, dt); i > 0; i--) { const [x, y, z] = spot(front - Math.random() * 1.6, rnd(GALE.half[1])); if (i % 2) S.emit(x, y + 0.1 + Math.random() ** 2 * 1.9, z, dx * 13 + rnd(2), 1.6 + rnd(1.6), dz * 13 + rnd(2), 0.55 + Math.random() * 0.4, 0.34, 0.6, 0.6, 0.62, 0.15, 0, 1.6, 1.3); else one(x, y + 0.1 + Math.random() * 2.8, z, dx * 21, rnd(1.6), dz * 21, 0.7); }
  /* and behind it the wind itself, all of its lane for as long as it blows */
  for (let i = count(430 * e.blow, dt); i > 0; i--) { const l = Math.random() * Math.min(front, GALE.reach[1]) - (w.way < 0 ? GALE.beyond * 0.6 * Math.random() : 0), [x, y, z] = spot(l, rnd(GALE.half[1]) * (0.5 + 0.5 * Math.random())), h = 0.1 + Math.random() * 3.6, v = 17 + Math.random() * 7; one(x, y + h, z, dx * v, rnd(1.2), dz * v, 0.55); if (i % 5 === 0) S.emit(x, y + 0.08, z, dx * 11, 0.3, dz * 11, 0.5, 0.2, 0.6, 0.6, 0.6, 0.16, 0, 0.5, 0.9); }
  /* and at your feet, if they slide */
  const p = G.player; if (e.felt > 0.2 && p.grounded) for (let i = count(60 * e.felt, dt); i > 0; i--) S.emit(p.pos.x + rnd(0.25), p.pos.y + 0.05, p.pos.z + rnd(0.25), dx * 5 + rnd(0.8), 0.5 + Math.random(), dz * 5 + rnd(0.8), 0.5, 0.12, 0.66, 0.64, 0.6, 0.5, 1, 1.5, 0.6);
}
