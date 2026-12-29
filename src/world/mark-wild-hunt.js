/* global THREE */
/* How the white bear hunts (Session 4081; the Mark, piece 14). Michael, 29 Dec 2026, on the pair of Session 4016: "Polar bears should be slightly larger, and should not
   hunt in packs. They should have a long detection range though and come after you from much further than you'd expect." So there is one, and all that two did is in it.

   THE SCENT. It does not see you, it smells you: `SCENT.far` metres in the open, more when you are up the wind of it and less down it (`windAt`: which way it blows by the hour, seen in
     what drifts over the snow), half as far when you creep, and little over half when there is rock between. Held for `SCENT.hold` seconds, it comes.
   THE TRAIL. It does not come straight. It goes to where you have walked and crosses your tracks, and so is behind you, with its own great prints across yours. While you look its way it does not
     move: it lies flat, a white thing on white. Look for `TRAIL.found` seconds in all and it knows that it is seen.
   THE WALK. Then, or from `TRAIL.near` metres, it gets up on its hind legs once and looks at you, and comes: at a walk, straight, looked at or not, and quicker only if you are getting away. It does
     not give up where other beasts do. From `RUSH.range`, twice as far as any other bear's, its head goes down and it runs.
   WHAT ENDS IT. A fire (it stands off, walks up and down at the edge of the light, and goes); a door; a deck or deep water; a slope it cannot climb; being outrun, which on foot takes a third of a mile and
     on a horse nothing. And it goes to nobody who is among people, or in the middle of something else (`QUIET`).
   THE FIGHT. Its paws, its jaws and its weight are the bear's (actors/bear.js). Its own are two. THE HAUL: its long neck goes out low and takes hold as it would a seal, and it walks backward with
     what it has and throws it over its shoulder. A guard does not help: it takes hold of that. Step to the side. THE DRIFT: it rakes the snow up in your face, and behind that it is gone, low, round to
     the side your back is to; it huffs `warn` seconds before it runs in. Turn and find it, and it comes from in front. It does the same, with no snow raised, when rock has hidden it from you.
   Nothing here is saved; the wind is of the day and the hour. Every number is a first guess */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { BEAR, BEAR_MOVES } from '../actors/bear.js';
import { pressed, answered, clearingDue, cleared } from '../actors/clearing.js';
import { canTake, take, hold, hurt as cost, fling } from '../actors/taken.js';
import { strike, targets } from '../game/combat.js';
import { Zones } from './collide.js';
import * as Land from './land.js';
import { clamp, damp, dampAngle, angDelta, hash2, lerp, rng, smooth, TAU } from '../core/util.js';
import { off } from './mark-plan.js';

const V3 = THREE.Vector3, _h = new V3(), _q = new V3(), M = BEAR_MOVES;

export const SCENT = { far: 145, wind: 0.25, creep: 0.45, rock: 0.68, hold: 2.2, again: 90 };
export const TRAIL = { pace: 3.4, quick: 5.6, near: 72, found: 6, cone: 0.95, sees: 105, back: 26, most: 75 };
export const WALK = { stand: 2.1, pace: 2.7, brisk: 4.7, trot: 7.2, lost: 205, leash: 430, secs: 300, stuck: 7 };
export const FIRE = { ends: 9, stand: 15, waits: 6, begin: 34 };
export const ROUND = { every: [13, 19], took: 0.17, warn: 0.85, ring: 11, pace: 8.2, most: 9, cloud: 1.3, found: 1.1, hidden: 1.3 };
/* people, and what is another fight's or another place's: x, z and how far about it nobody is hunted */
export const QUIET = [[290, -470, 60], [540, -280, 45], [740, -320, 55], [72, 300, 80], [-520, 350, 110], [-440, 372, 50], [-50, 560, 90], [100, -130, 90], [700, 380, 110], [470, 310, 70], [500, 690, 150], [10, 846, 70], [136, 824, 50], [-440, -80, 130]];

/* which way it blows, by the hour, and how hard: the same for everybody who asks */
const TURN = (n) => hash2(n, 3, 4081) * TAU;
export function windAt(day, hour, out = {}) { const t = (day * 24 + hour) / 3, i = Math.floor(t), k = smooth(0, 1, t - i), a = TURN(i) + angDelta(TURN(i), TURN(i + 1)) * k; out.x = Math.cos(a); out.z = Math.sin(a); out.k = lerp(0.35, 1, lerp(hash2(i, 9, 4081), hash2(i + 1, 9, 4081), k)); return out; }
const W = {}; const windNow = () => windAt(S.w.day || 1, G.sky ? G.sky.hour : 12, W);
/* how far off it has the scent of a body: `W` blows toward (x, z), so one up the wind of it is smelt from further */
export function scentOf(f, tg, d) {
  const w = windNow(); let r = SCENT.far * (1 + SCENT.wind * w.k * ((f.pos.x - tg.pos.x) * w.x + (f.pos.z - tg.pos.z) * w.z) / (d || 1)); if (tg.sneak) r *= SCENT.creep;
  return d < r && d > r * SCENT.rock && !(Zones[f.zone].sight(f.pos.x, f.pos.y + 1.6, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z) && over(f.pos, tg.pos, 2.5)) ? 0 : r;
}
const clear = (f, tg) => Zones[f.zone].sight(f.pos.x, f.pos.y + 1.6, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z) && over(f.pos, tg.pos, 0);
/* the land itself between them: a rise hides as a rock does */
function over(a, b, up) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(24, Math.ceil(d / 6)); for (let i = 1; i < n; i++) { const u = i / n; if (Land.heightAt(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u) > a.y + 1.6 + up + (b.y - a.y - 0.2) * u) return false; } return true; }
/* the fire nearest, in metres */
export function fireBy(p) { let m = 1e9; for (const o of G.fx ? G.fx.fires : []) { if (o.zone !== 'mark' || o.out || o.cold || (o.r || 0) < 0.3 || Math.abs(o.y - p.y) > 6) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < m) m = d; } return m; }
/* `on`: it has been seen to come for you, and then it is only well inside such a place that it lets go: two steps over a line that nobody can see ended a fight, and mended the bear (Session 4081) */
const among = (p, on) => { const [s, w] = off(p.x, p.z); return (on ? s > 90 && s < 560 && w > -400 && w < 160 : s > 60 && s < 590 && w > -430 && w < 190) || QUIET.some((q) => Math.hypot(p.x - q[0], p.z - q[1]) < q[2] * (on ? 0.6 : 1)); };
/* where it will not follow: 0 nowhere, 1 a fire, 2 anything else */
function safe(tg, on) { if (tg.deck || tg.mode === 'climb') return 2; if (tg.wet > 1) return 2; if (among(tg.pos, on)) return 2; return fireBy(tg.pos) < FIRE.ends ? 1 : 0; }
/* which way somebody is looking: the player by their view, anybody else by their face */
function looks(tg, x, z) { const y = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, dx = x - tg.pos.x, dz = z - tg.pos.z, l = Math.hypot(dx, dz) || 1; return (-Math.sin(y) * dx - Math.cos(y) * dz) / l; }

const still = (f, dt) => { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); };
const face = (f, x, z, dt, k = 3) => { f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - x, f.pos.z - z), k, dt); };
const pose = (f, low, lie, tall) => { const A = f.anim.to; A.low = low; A.lie = lie; A.tall = tall; };
const to = (h, s) => { h.stage = s; h.t = 0; };
export const fresh = () => ({ stage: 'rest', t: 0, off: -99, nose: 0, froze: 0, crossed: false, seen: false, was: null, wasT: 0, round: 0, took: 0, huff: 0, held: 0, blind: 0, waits: 0, safeT: 0, safe: 0 });
/* it has given you up, and will not think of it again for a while */
export function quit(f, secs = SCENT.again) { const h = f.hunt; if (f.gripped) return; to(h, 'home'); h.off = G.t + secs; h.waits = 0; h.huff = 0; f.act = null; f.release(); f.ai = 'return'; if (G.boss === f) G.boss = null; pose(f, 0, 0, 0); }

/* yours, kept as you go: a point every five metres, the last forty. It is what it crosses */
const track = [];
export function trod(p) { const q = track[track.length - 1]; if (!q || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > 60) track.length = 0; if (!track.length || Math.hypot(q.x - p.pos.x, q.z - p.pos.z) > 5) { track.push({ x: p.pos.x, z: p.pos.z }); if (track.length > 40) track.shift(); } }
const crossing = (tg) => { let l = 0, a = tg.pos; for (let i = track.length - 1; i >= 0; i--) { const q = track[i]; l += Math.hypot(q.x - a.x, q.z - a.z); a = q; if (l >= TRAIL.back) return q; } return null; };

/* where it is going, over whatever lies between; and whether it has come any nearer to it lately */
function go(f, h, x, z, sp, dt) {
  f.steer(x, z, sp, dt); h.wasT += dt; if (h.wasT < 1) return false; const w = h.was || (h.was = { x: f.pos.x, z: f.pos.z, n: 0 }), m = Math.hypot(f.pos.x - w.x, f.pos.z - w.z); w.n = m < sp * h.wasT * 0.3 ? w.n + h.wasT : 0; w.x = f.pos.x; w.z = f.pos.z; h.wasT = 0; return w.n > WALK.stuck;
}
/* one that nobody is near is not stepped by the game (actors/foes.js: 120 metres), and this one begins further off than that. Told each frame by the piece */
export function afar(f, dt, tg) {
  const h = f.hunt; if (f.dead || f.gone || !h) return; const d = f.dist(tg); if (d < 120) return;
  if (f.ai === 'return') { f.reset(); return; } if (f.ai === 'fight') return;
  if (h.stage !== 'trail' && h.stage !== 'come') { if (d < SCENT.far * 1.4) nose(f, h, tg, d, dt); return; }
  h.t += dt; if (d > WALK.lost || f.distHome() > WALK.leash || safe(tg, h.stage === 'come')) { f.reset(); h.off = G.t + SCENT.again; return; }
  const sp = (h.stage === 'come' ? WALK.trot : TRAIL.quick) * dt, x = f.pos.x + (tg.pos.x - f.pos.x) / d * sp, z = f.pos.z + (tg.pos.z - f.pos.z) / d * sp; if (Land.slopeAt(x, z) > 1.2) return; f.yaw = f.yawTo(tg); f.pos.set(x, Land.heightAt(x, z), z);
}
function nose(f, h, tg, d, dt) {
  h.sniff = (h.sniff || 0) - dt; if (h.sniff <= 0) { h.sniff = 0.5; h.has = G.t > h.off && !tg.dead && d < scentOf(f, tg, d) && !safe(tg) && fireBy(tg.pos) > FIRE.begin; }
  h.nose = clamp(h.nose + (h.has ? dt : -dt * 0.5), 0, SCENT.hold); if (h.nose < SCENT.hold) return false; h.nose = 0; h.froze = 0; h.crossed = false; h.was = null; to(h, 'trail'); return true;
}
export function spring(f, tg, d, mv) { const h = f.hunt; f.aggro(true); to(h, 'fight'); h.round = rng('round:' + f.id + ':' + f.swingN).range(...ROUND.every); h.took = 0; h.hp = f.hp; pose(f, 0, 0, 0); f.cool = 0; if (mv && f.token()) f.begin(mv, tg, d); }

export function think(f, dt, tg, d) {
  const h = f.hunt; h.t += dt; f.gaze = null; f.foot(f.pos.x, f.pos.z, f.yaw, f.pos.y, f.grounded); f.breath(dt);
  if (f.ai === 'fight') return fight(f, h, dt, tg, d);
  if (f.ai === 'return') {
    /* it goes home, and nothing calls it back until it has done with you; struck, it turns (`aggro`) */
    pose(f, 0, 0, 0); f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.09 * dt); if (go(f, h, f.home.x, f.home.z, f.k.walk * 2.1, dt)) { f.pos.x = f.home.x; f.pos.z = f.home.z; }
    if (f.distHome() < 1.4) { f.ai = 'idle'; to(h, 'rest'); } return true;
  }
  if (f.mode !== 'move' || f.act) return false;
  const near = tg && !tg.dead ? d : 1e9;
  if (h.stage === 'fight' || h.stage === 'gone' || h.stage === 'home') to(h, 'rest');
  if (h.stage === 'rest') {
    /* it lies in the snow by its place, and gets up and turns about once in a while */
    const up = near < 1e8 && h.nose > 0.4; pose(f, 0, up ? 0 : (h.t % 46) < 31 ? 1 : 0, 0); still(f, dt); if (up) { face(f, tg.pos.x, tg.pos.z, dt, 2); f.gaze = tg.headPos(_q); } else f.yaw = dampAngle(f.yaw, f.home.yaw + Math.sin(h.t * 0.05) * 1.2, 1, dt);
    if (f.distHome() > 1.6) { pose(f, 0, 0, 0); f.steer(f.home.x, f.home.z, f.k.walk, dt); }
    if (near < 7 && !tg.sneak) { spring(f, tg, d, M.ROAR); return true; } if (near < 1e8) nose(f, h, tg, d, dt); return true;
  }
  if (near > WALK.lost || f.distHome() > WALK.leash || h.t > WALK.secs) { quit(f); return true; }
  h.safeT -= dt; if (h.safeT <= 0) { h.safeT = 0.3; h.safe = safe(tg, h.stage === 'come'); } if (h.safe) return standOff(f, h, dt, tg, d); h.waits = 0;
  h.eyes = (h.eyes || 0) - dt; if (h.eyes <= 0) { h.eyes = 0.2; h.clear = clear(f, tg); h.seen = h.clear && d < TRAIL.sees && looks(tg, f.pos.x, f.pos.z) > TRAIL.cone; }
  if (h.stage === 'trail') {
    if (h.seen) { h.froze += dt; still(f, dt); pose(f, 0, 1, 0); face(f, tg.pos.x, tg.pos.z, dt, 1); }
    else {
      pose(f, 0.7, 0, 0); const x = h.crossed ? null : crossing(tg); if (!x || Math.hypot(x.x - f.pos.x, x.z - f.pos.z) < 4) h.crossed = h.crossed || !!x; const g = x || tg.pos;
      if (go(f, h, g.x, g.z, d > 70 ? TRAIL.quick : TRAIL.pace, dt)) { if (h.crossed || !x) { quit(f); return true; } h.crossed = true; h.was = null; }
      step(f, h, dt, 0.5);
    }
    if (h.froze > TRAIL.found || near < TRAIL.near || h.t > TRAIL.most) { to(h, 'come'); h.was = null; } if (near < RUSH.range && h.clear) return run(f, h, tg, d, dt); return true;
  }
  /* it comes. First it stands, and is a great deal taller than you thought */
  if (h.t < WALK.stand && near > 16) { still(f, dt); face(f, tg.pos.x, tg.pos.z, dt); pose(f, 0, 0, 1); f.gaze = tg.headPos(_q); if (!h.told) { h.told = true; say('bear_huff', f.pos, 0.8); } return true; }
  h.told = false; if (near < RUSH.range && h.clear && Math.abs(f.pos.y - tg.pos.y) < near * 0.5) return run(f, h, tg, d, dt);
  pose(f, 0.15, 0, 0); f.gaze = tg.headPos(_q); const v = Math.hypot(tg.vel.x, tg.vel.z); if (go(f, h, tg.pos.x, tg.pos.z, d > 85 ? WALK.trot : v > 3.6 && d > 34 ? WALK.brisk : WALK.pace, dt)) quit(f); step(f, h, dt, 0.9); return true;
}
function step(f, h, dt, k) { h.stepT = (h.stepT || 0) - dt; if (h.stepT <= 0) { h.stepT = 0.9; say('mw_creep', f.pos, k); } }
function run(f, h, tg, d, dt) { if (Math.abs(angDelta(f.yaw, f.yawTo(tg))) > 0.5) { still(f, dt); face(f, tg.pos.x, tg.pos.z, dt, 5); return true; } h.last = 'rush'; say('bear_roar', f.pos, 0.8); f.chargeT = G.t; spring(f, tg, d, RUSH); return true; }
/* at the edge of the light: up and down, a while, looking; and then it has somewhere else to be */
function standOff(f, h, dt, tg, d) {
  h.waits += dt; if (h.safe === 2 || h.waits > FIRE.waits) { quit(f); return true; } pose(f, 0.45, 0, 0); f.gaze = tg.headPos(_q);
  const a = Math.atan2(f.pos.z - tg.pos.z, f.pos.x - tg.pos.x) + (Math.sin(h.t * 0.9) > 0 ? 0.35 : -0.35), r = Math.max(FIRE.stand, Math.min(d, 30)); if (d > FIRE.stand + 14) f.steer(tg.pos.x, tg.pos.z, WALK.pace, dt); else f.steer(tg.pos.x + Math.cos(a) * r, tg.pos.z + Math.sin(a) * r, 2.6, dt); return true;
}

/* ---------------- the blows that are its own ---------------- */
const ROAR = { name: 'roar', pose: 'roar', dur: 2.1, noHit: true, hit: [99, 99] };
/* the run: the bear's charge from twice as far. Its head goes down and it tears at the snow for as long; then `run` seconds of it at the most */
const T0 = 0.85, T1 = 2.15, END = T0 + T1; export const RUSH = { ...M.CHARGE, dur: END + 2.4, hit: [END + 1, END + 1.05], lunge: [T0, END, 32], gather: END, leap: END + 0.5, land: END + 1, skid: [END + 1, END + 1.4, 3], tell: T0, range: 31 };
/* out of the snow behind you there is no pawing of the ground: the huff was that */
const S0 = 0.12, S1 = 0.95, SE = S0 + S1; const BEHIND = { ...M.CHARGE, dur: SE + 2.4, hit: [SE + 1, SE + 1.05], lunge: [S0, SE, 14], gather: SE, leap: SE + 0.5, land: SE + 1, skid: [SE + 1, SE + 1.4, 3], tell: S0 };
/* the drift: up a little on its haunches, and both paws through the snow at you. It strikes nothing; `at` is when the snow is in the air, `off` when it goes */
export const DRIFT = { name: 'drift', pose: 'drift', noHit: true, dur: 1.15, hit: [99, 99], at: 0.55, off: 0.75, armor: true };
/* the haul: the neck drawn back low for most of a second; out, to `reach` before its nose; then `back` seconds of walking backward with what it has, and the throw */
export const HAUL = { name: 'haul', pose: 'haul', noHit: true, dur: 2.5, hit: [0.82, 1.0], lunge: [0.7, 0.98, 2.2], tell: 0.82, range: 5.4, minRange: 2.4, dmg: 0.7, post: 1, big: true, parry: false, armor: true, stop: 0.1, arc: 0.72, r: 3.5, wide: 0.85 };
const HAULING = { name: 'haul', pose: 'hauling', noHit: true, hit: [99, 99], armor: true, dur: 2.5, back: 1.25, off: 1.5, sp: 3.4 }, TORN = { name: 'bear_haul', dmg: 0.75, post: 0, big: true, unblockable: true, parry: false, stop: 0.1 };
const OVER = { x: 6.6, y: 5.2, lie: 0.7, rise: 1.1 };
/* a guard is what it takes hold of: whoever is behind it comes with it, two steps, and has no guard for `reel` seconds */
const GUARD = { name: 'haul', dmg: 0.35, post: 0, big: true, unblockable: true, parry: false, stop: 0.08, shove: 0.1 }, REEL = 0.95;
const jaws = (f, out) => { f.anim.head(out); out.x += f.fx * 0.95; out.z += f.fz * 0.95; out.y -= 0.12; return out; };
function haul(f, a, tg) {
  a.hold = null; if (a.t > 0.62) f.turn = 0.6; if (a.t > 0.8) f.turn = 0; if (!a.said && a.t > 0.06) { a.said = true; say('bear_growl', f.pos, 1); }
  if (a.did || a.t < HAUL.hit[0] || a.t > HAUL.hit[1]) return; if (!a.snap) { a.snap = true; say('bear_snap', f.pos, 1); }
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone) continue; const x = o.pos.x - f.pos.x, z = o.pos.z - f.pos.z, al = x * f.fx + z * f.fz, ac = Math.abs(-x * f.fz + z * f.fx); if (al < 0.8 || al > HAUL.r + o.radius || ac > HAUL.wide + o.radius * 0.5 || Math.abs(o.pos.y - f.pos.y) > 1.7) continue;
    a.did = true; const guarded = o.block && !o.iframe && o.fx * f.fx + o.fz * f.fz < -0.15, can = !guarded && canTake(o); _h.set(o.pos.x, o.pos.y + 1, o.pos.z);
    if (can) o.seize = f; const how = strike(f, o, guarded ? GUARD : HAUL, a, _h.clone()); o.seize = null; if (how !== 'hit') { if (how === 'dodge') a.did = false; return; } a.hit.add(o); say('maul', o.pos, 0.8);
    if (guarded) { if (o.dead) return; if (o.mode !== 'stagger') o.onStagger(REEL); o.vel.x = -f.fx * 5; o.vel.z = -f.fz * 5; f.vel.x = -f.fx * 2; f.act = null; f.last = HAUL; f.begin(M.SWIPE, o, f.dist(o)); return; }
    if (o.dead || !can || !take(o, f, 'held')) return; const b = f.startMove(HAULING); b.o = o; f.gripped = o; f.last = HAUL; b.hit.add(o); b.side = rng('haul:' + f.id + ':' + f.swingN).chance(0.5) ? 1 : -1; return;
  }
}
function hauling(f, a) {
  const o = a.o, d = HAULING; f.turn = 0; f.gripped = o && o.down && o.down.by === f && !a.let ? o : null;
  if (a.t < d.back && f.gripped) { const k = d.sp * (0.75 + 0.45 * Math.sin(a.t * 11)); f.vel.x = -f.fx * k; f.vel.z = -f.fz * k; jaws(f, _h); hold(o, f, _h.x, _h.y - 0.15, _h.z); if (!a.torn && a.t > 0.55) { a.torn = true; say('bear_growl', f.pos, 1); cost(o, f, TORN); o.anim?.flinch?.(f.fx, f.fz, 1.4); } return; }
  if (f.gripped && a.t < d.off) { still(f, 1 / 60); jaws(f, _h); hold(o, f, _h.x, _h.y + (a.t - d.back) * 3, _h.z); return; }
  if (!a.let) { a.let = true; if (f.gripped) { const D = o.down; D.lieFor = OVER.lie; D.rise = OVER.rise; /* over its shoulder and past its flank, to land behind it */ const sx = -f.fz * a.side, sz = f.fx * a.side; fling(o, f, (sx * 0.9 - f.fx * 0.45) * OVER.x, OVER.y, (sz * 0.9 - f.fz * 0.45) * OVER.x); say('bear_roar', f.pos, 0.7); G.cam?.shake(0.4); } f.gripped = null; } still(f, 1 / 60);
}
/* snow, a great deal of it: what a rake of both paws lifts, going at you and hanging there */
function cloud(f, n = 90) {
  if (!G.fx || G.noDraw) return; const c = f.fx, s = f.fz; for (let i = 0; i < n; i++) { const u = Math.random(), w = (Math.random() - 0.5) * (2 + u * 5), v = 2.5 + u * 5.5, x = f.pos.x + c * (1.6 + u * 2.4) - s * w * 0.6, z = f.pos.z + s * (1.6 + u * 2.4) + c * w * 0.6; G.fx.soft.emit(x, f.pos.y + 0.2 + Math.random() * 1.6, z, c * v - s * w * 0.7, 0.6 + Math.random() * 2.6, s * v + c * w * 0.7, 1.5 + Math.random() * 1.6, 0.4 + Math.random() * 0.5, 0.9, 0.93, 1, 0.62, 0.5, 1.9, 1.5); }
}
function drift(f, h, a, tg) { if (!a.did && a.t >= DRIFT.at) { a.did = true; cloud(f); say('mw_burst', f.pos, 0.8); for (const o of targets(f)) if (!o.dead && !o.iframe && !o.down && f.dist(o) < 6 && o.fx * f.fx + o.fz * f.fz < 0) { o.anim?.flinch?.(f.fx, f.fz, 0.7); o.vel.x += f.fx * 2.4; o.vel.z += f.fz * 2.4; } } if (a.t >= DRIFT.off) { f.act = null; f.release(); f.last = DRIFT; gone(f, h, true); } }
function gone(f, h, snow) { to(h, 'gone'); h.snow = snow; h.held = 0; h.huff = 0; h.blind = 0; h.took = 0; h.hp = f.hp; h.side = 0; }

/* true when it has seen to itself this frame */
function fight(f, h, dt, tg, d) {
  if (!tg || tg.dead) return false; if (h.stage !== 'fight' && h.stage !== 'gone') { spring(f, tg, d, null); }
  h.safeT -= dt; if (h.safeT <= 0) { h.safeT = 0.3; h.safe = safe(tg, true); }
  if (h.safe && !f.act && f.mode === 'move' && !f.gripped) { h.huff = 0; if (h.stage === 'gone') to(h, 'fight'); return standOff(f, h, dt, tg, d); } if (!h.safe) h.waits = 0;
  if (d > 60 && !f.act && f.mode === 'move') { to(h, 'come'); h.t = 99; h.was = null; f.ai = 'idle'; f.release(); if (G.boss === f) G.boss = null; return true; }   /* you have got away from it, and it walks again */
  if (f.act || f.mode !== 'move') { if (h.stage === 'gone' && f.mode !== 'move') to(h, 'fight'); h.blind = 0; return false; }
  h.eyes = (h.eyes || 0) - dt; if (h.eyes <= 0) { h.eyes = 0.15; h.clear = clear(f, tg); h.seen = h.clear && looks(tg, f.pos.x, f.pos.z) > 0.74; }
  if (h.stage === 'gone') return about(f, h, dt, tg, d);
  h.blind = h.clear ? 0 : h.blind + dt; if (h.blind > ROUND.hidden && d < 24 && d > 5) { gone(f, h, false); return true; }   /* rock has it: it does not come round the side you watch */
  h.took += Math.max(0, (h.hp ?? f.hp) - f.hp) / f.hpMax; h.hp = f.hp; h.round -= dt;
  if ((h.round <= 0 || h.took >= ROUND.took * (f.rate > 1 ? 0.8 : 1)) && !tg.down && d < 9 && !f.rageDue && f.token()) { h.round = rng('round:' + f.id + ':' + f.swingN).range(...ROUND.every); h.took = 0; f.begin(DRIFT, tg, d); return true; }
  return false;
}
/* behind the snow, or the rock: low, wide and quick, to the side your back is to */
function about(f, h, dt, tg, d) {
  const y = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, a = Math.atan2(f.pos.z - tg.pos.z, f.pos.x - tg.pos.x), bk = Math.atan2(Math.cos(y), Math.sin(y)); if (!h.side) h.side = angDelta(a, bk) >= 0 ? 1 : -1;
  const q = angDelta(a, bk), hid = h.t < (h.snow ? ROUND.cloud : 0); pose(f, 1, 0, 0); if (!hid && h.seen) h.held += dt; else h.held = Math.max(0, h.held - dt * 0.5);
  if (h.huff > 0) {
    still(f, dt); face(f, tg.pos.x, tg.pos.z, dt, 9); h.huff -= dt; if (h.huff > 0) return true; to(h, 'fight'); pose(f, 0, 0, 0); f.chargeT = G.t; if (tg.down) { f.cool = 0.4; return true; }
    if (f.token()) f.begin(d < 5.2 ? HAUL : BEHIND, tg, d); return true;
  }
  const found = h.held > ROUND.found; if ((found || Math.abs(q) < 0.6 || h.t > ROUND.most) && d > 4.2) { h.huff = ROUND.warn; say('bear_huff', f.pos, 1); pose(f, found ? 0.2 : 1, 0, 0); return true; }
  const st = h.side * Math.min(0.7, Math.abs(q)), r = clamp(d, ROUND.ring * 0.9, ROUND.ring * 1.15); f.steer(tg.pos.x + Math.cos(a + st) * r, tg.pos.z + Math.sin(a + st) * r, ROUND.pace, dt); step(f, h, dt, 1); return true;
}

/* what actors/foes.js asks of a beast. All that is the bear's is left to the bear */
export const MIND = {
  aggro() {},
  after(f, a, tg) { BEAR.beast.after(f, a, tg); },
  tick(f, dt, tg, d) { const h = f.hunt; BEAR.beast.tick(f, dt, tg, d); const a = f.act; if (!a) return; if (a.def === HAUL) haul(f, a, tg); else if (a.def === HAULING) hauling(f, a); else if (a.def === DRIFT) drift(f, h, a, tg); },
  pace(f, sp, dir, d) { return BEAR.beast.pace(f, sp, dir, d); },
  pick(f, d, tg) {
    const h = f.hunt; if (h.stage !== 'fight' || tg.down || h.safe) return null; const R = rng('ai:' + f.id + ':' + f.swingN), reach = d - tg.radius, l = d || 1, hot = f.rate > 1;
    if (d >= M.CHARGE.minRange) {
      const flee = (tg.vel.x * (tg.pos.x - f.pos.x) + tg.vel.z * (tg.pos.z - f.pos.z)) / l; if (flee > 4) return reach <= 9.5 ? M.CHASE : reach < RUSH.range && G.t - (f.chargeT ?? -99) > 6 ? ((f.chargeT = G.t), RUSH) : null;
      if (G.t - (f.chargeT ?? -99) < 6) return null; if (reach > 15) { if (reach > RUSH.range) return null; f.chargeT = G.t; return RUSH; } f.chargeT = G.t; return hot ? M.CHARGE_A : M.CHARGE;
    }
    if (reach > HAUL.range * 0.9) return null; const hit = pressed(f, M.PARKED), can = f.last !== HAUL && G.t - (f.haulT ?? -99) > (hot ? 7 : 9);
    if (can && reach >= HAUL.minRange && (tg.block ? R.chance(0.8) : R.chance(0.42))) { f.haulT = G.t; answered(f); return HAUL; }
    if (reach > M.SWIPE.range) return null; f.stopped = 0; answered(f); if (f.last !== M.CRASH && clearingDue(f, M.PARKED)) { cleared(f); return M.CRASH; }
    return !hit && f.last !== M.SLAM && R.chance(hot ? 0.45 : 0.36) ? M.SLAM : M.SWIPE;
  },
};
G.on('blocked', (tgt, att) => { if (att && att.k && att.k.beast === MIND && att.act && att.act.def.pose === 'swipe') att.stopped = 1; });

/* what is seen of the wind: a little snow going by along the ground, the way it blows */
let airT = 0;
export function blowing(dt, p) { airT -= dt; if (airT > 0 || !G.fx || G.noDraw || p.pos.y < 3) return; airT = 0.09; const w = windNow(), a = Math.random() * TAU, r = 2 + Math.random() * 13, x = p.pos.x + Math.cos(a) * r - w.x * 4, z = p.pos.z + Math.sin(a) * r - w.z * 4, y = Land.heightAt(x, z), v = 3 + 5 * w.k; if (Math.abs(y - p.pos.y) > 4) return; G.fx.soft.emit(x, y + 0.08 + Math.random() * 0.25, z, w.x * v, 0.12, w.z * v, 1.5, 0.16 + Math.random() * 0.14, 0.9, 0.94, 1, 0.3 * w.k, 0, 0.2, 0.5); }
