/* global THREE */
// The Warden moves as his gate's own keeper (Session 3921). Michael, 28 Dec 2026: "if he is the warden of the wind gate, I feel
// like some of his attacks / movements should be wind-oriented. Fast dodges/repositioning, high leaping attacks in the air, fast
// distance closing, etc." His chains, his single blows, the opening after a chain and the throw are as they were (wardenchain.js,
// clearing.js); three moves go round them, and in each it is the wind that carries him, for there is nobody in there to jump:
//   the slip      he draws in, and is gone from before you: round to your flank, or five metres back. For one who only clicks, and
//                 one who circles. He is not to be struck while he goes, and stands open where he comes to. Never while he is
//                 already open or off his feet, and never more than twice with no blow of his own between. A quick blow as he draws in
//                 lands on the haft he holds across him; a big one stops it
//   the crossing  from eight metres off or more: the hammer goes back low behind him, he is told for 0.7 s, and he is through you in one
//                 low rush and out at the other side with his back to you. Step out of the line, roll, guard or turn it
//   the leap      up, higher than a house, to hang on the wind out before you in plain sight; and down on you along a slant. (It was 24 m, into the dark. Michael, 28 Dec
//                 2026: "The high leap pulls him out of view / the targeting doesn't follow him up"; and over an aisle of the hall, whose roof is
//                 21 m up, it had him through the stone. Session 3949.) A view locked on him goes up with him and comes down with him (`watch`);
//                 with no lock nothing turns the view, and he is known by the dust that falls from him, his sound, and the air at the
//                 place. Where he comes down is chosen 0.7 s before he does, a third of a second ahead of how you move, and from then on it is told there and not by
//                 him: the air comes in along the floor to that place (heard and seen), and his light comes down over it. Then a ring of air
//                 goes out along the floor, to be jumped, rolled or guarded
// The crossing and the leap, if they get nobody, leave him bent over as the last swing of a chain does (`spent`, wardenchain.js),
// and it is worth the same. Each move is a function of its own clock and nothing else (`placeAt`): the same at any frame rate, and what
// it strikes is asked of the whole way he came since the last frame. He keeps to his ground (GROUND) and out of what is solid: a
// way that is not clear is not taken, and he comes down no nearer a wall than leaves room between him and it for one to get by.
// How it looks is warden-gust.js. The captain of the first act borrows his numbers and has none of this: it hangs on this one body.
// Co-op rules: rolls by his id and his count of blows, the mark is the one `targetOf` gave, all on the game's clock.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { rng, clamp, sat, smooth, lerp, dampAngle, damp } from '../core/util.js';
import { Zones } from '../world/collide.js';
import { HALL } from '../world/layout.js';
import { strike, targets } from '../game/combat.js';
import { CHAINS, spent, wire, shoots } from './wardenchain.js';
import { Gust } from './warden-gust.js';

const V3 = THREE.Vector3;
/* where he may be carried: the keeper's ground less a body's width. `land`: how near its sides he comes down */
/* another place that is his says it on his row, `ground: { x, z, ap }`: a floor of eight sides about its middle, `ap` from there to the
   middle of a side (the cold forge of the lesser gate, world/gate2.js; Session 3934). With none it is the Old Gate's hall */
const GROUND = { x: HALL.w / 2 - 1.6, z0: -198.2, z1: -HALL.len + 1.8, land: 3.5 };
const GUARD = [0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], at = (t, q) => [t, ...q];
const CLOSE = [0.22, 1.12, -0.26, 0.10, 0.94, -0.30, -0.25, 0.20, 0.22], TRAIL = [0.50, 0.80, 0.30, 0.42, -0.30, 0.85, -1.10, 0.42, 0.20], THROUGH = [-0.32, 1.02, -0.42, -0.86, 0.16, -0.40, 0.95, 0.30, 0.14];
const HIGH = [0.16, 1.92, 0.06, 0.10, 0.62, 0.78, -0.10, -0.16, 0.00], DOWN = [0.10, 0.80, -0.46, 0.00, -0.66, -0.75, 0.12, 0.60, 0.40];
const BASE = { noHit: true, two: true, post: 3, stop: 0.14 };
/* `go`: when the wind has him, and when it lets go. `fix`: when the place is chosen, and not changed after. `rest`: how long he is bent over */
export const SLIP = { ...BASE, name: 'ww_slip', wind: 'slip', dmg: 0, dur: 1.34, go: [0.44, 0.74], fix: 0.24, slip: true, gapK: 0, range: 6, tell: 0.44, shut: 0.45,
  keys: [at(0, GUARD), at(0.3, CLOSE), at(0.8, CLOSE), at(1.14, GUARD), at(1.34, GUARD)] };
export const CROSS = { ...BASE, name: 'ww_cross', wind: 'cross', armor: true, big: true, fell: 1.2, dmg: 1.15, dur: 3.1, hit: [0.7, 1.1], go: [0.7, 1.1], fix: 0.56, land: 1.1, rest: 2.55, gapK: 0.4, range: 22, minRange: 6.6, tell: 0.7, wide: 1.2, past: 2.8, pace: 30, secs: [0.28, 0.65],
  keys: [at(0, GUARD), at(0.42, TRAIL), at(0.9, TRAIL), at(1.02, THROUGH), at(1.25, THROUGH), at(1.6, DOWN), at(2.55, DOWN), at(3.1, GUARD)] };
export const LEAP = { ...BASE, name: 'ww_leap', wind: 'leap', armor: true, big: true, fell: 1.2, dmg: 1.5, dur: 4.6, hit: [2.4, 2.5], go: [0.6, 1.2], fix: 1.7, drop: 2.0, down: 2.4, land: 2.4, rest: 4.05, gapK: 0.4, range: 22, minRange: 1.0, tell: 0.7, high: 10, off: [9, 11], lead: 0.35, reach: 1.9, wave: [1.6, 9.5, 7.4],
  keys: [at(0, GUARD), [0.38, 0.40, 0.84, 0.10, 0.50, -0.60, 0.62, -0.60, 0.46, 0.44], [0.6, 0.38, 0.84, 0.10, 0.50, -0.60, 0.62, -0.62, 0.48, 0.46], at(0.85, HIGH), at(2.22, HIGH), at(2.42, DOWN), at(4.05, DOWN), at(4.6, GUARD)] };
/* the ring of air: it takes the legs, and a guard; it does not throw */
const WAVE = { name: 'ww_wave', dmg: 0.65, post: 1.6, stop: 0.06, shove: 6, parry: false };
/* shares: how often each is what he does when it could be, in the first half of his health and the second; and for one who shoots */
export const WIND = { on: true, slip: 0.4, knocks: 2, round: 2.6, near: 3.2, again: 1.1, running: 2, cross: [0.6, 0.75, 0.8], crossT: 4, leap: [0.35, 0.45, 0.4], close: [0.3, 0.4], leapT: [9, 7], follow: 3.6, chain: [0.7, 1], every: 2.5, up: 0.7 };

/* how far over the middle of the picture he is kept; how steeply a view looks up and still has the one he is after at its foot; how far up in it he is let go for
   that, and past it he is what is followed (one who has run in under him); and how steeply at the most;
   `under`: with him no further before the eye than this he is over one's head or behind it, and it is the floor one needs to see */
const WATCH = { over: 0.34, both: 0.36, edge: 0.46, most: 1.0, under: 4 };
const _a = new V3(), _b = new V3(), _p = new V3(), _o = new V3();
const on = (f, x, z, m = 0) => { const g = f.row.ground; if (!g) return Math.abs(x) <= GROUND.x + m && z <= GROUND.z0 + m && z >= GROUND.z1 - m; const u = Math.abs(x - g.x), v = Math.abs(z - g.z), a = g.ap - 1.6 + m; return u <= a && v <= a && (u + v) * Math.SQRT1_2 <= a; };
const floorAt = (f, x, z) => Zones[f.zone].groundAt(x, z, f.wind.floor + 1.2);
/* whether he can stand there, and whether the way to it is clear of what is solid */
const clear = (f, x, z, r = 1.15) => on(f, x, z) && !Zones[f.zone].resolve(_o.set(x, f.wind.floor, z), f.radius * r, f.wind.floor + 0.5, f.height);

/* where he is, `t` seconds into a move: from `a.w`, which the move wrote as it chose its way, and from nothing else */
const ease = (k) => k - Math.sin(k * 2 * Math.PI) / (2 * Math.PI) * 0.7;
export function placeAt(a, t, out) {
  const d = a.def, w = a.w; if (!w || !w.set) return null;
  if (d.wind === 'slip') { const k = ease(sat((t - d.go[0]) / (d.go[1] - d.go[0]))), r = lerp(w.r0, w.r1, k), an = w.a0 + w.da * k; return out.set(w.mx + Math.sin(an) * r, w.y + 0.12 * Math.sin(Math.PI * k), w.mz + Math.cos(an) * r); }
  if (d.wind === 'cross') { const k = ease(sat((t - d.go[0]) / (d.go[1] - d.go[0]))); return out.set(w.x + w.dx * w.len * k, w.y, w.z + w.dz * w.len * k); }
  /* up, and along on the wind as he goes, to where he hangs (`hangs`); and there he stays until he comes down */
  if (t < d.drop) { const u = sat((t - d.go[0]) / (d.go[1] - d.go[0])), k = smooth(d.go[0], d.fix - 0.1, t); return out.set(lerp(w.x, w.hx, k), w.y + w.high * (1 - (1 - u) ** 1.8), lerp(w.z, w.hz, k)); }
  const k = sat((t - d.drop) / (d.down - d.drop)); return out.set(lerp(w.hx, w.tx, k), lerp(w.y + w.high, w.ty, k ** 1.35), lerp(w.hz, w.tz, k));
}
/* how far out the ring of air has come */
export const waveAt = (t) => { const [r0, v, r1] = LEAP.wave; return t < LEAP.down ? -1 : Math.min(r1, r0 + v * (t - LEAP.down)); };
const waveOver = LEAP.down + (LEAP.wave[2] - LEAP.wave[0]) / LEAP.wave[1];

/* a way round the mark, or back from it: tried in an order that is rolled, and none taken that is not clear all along */
function slipWay(f, a, tg) {
  const w = a.w, dx = f.pos.x - tg.pos.x, dz = f.pos.z - tg.pos.z, r0 = Math.hypot(dx, dz) || 1, a0 = Math.atan2(dx, dz), R = rng('slip:' + f.id + ':' + a.n), sd = R.chance(0.5) ? 1 : -1, ways = [];
  for (const da of [2.2, 1.8, 1.4]) for (const s of [sd, -sd]) ways.push([da * s, 3.7]);
  const back = [[0, r0 + 6], [0, r0 + 5], [0, r0 + 4]]; if (R.chance(0.3)) ways.unshift(...back); else ways.push(...back);
  for (const [da, r1] of ways) {
    let ok = true; for (let i = 1; i <= 8 && ok; i++) { const k = i / 8, r = lerp(r0, r1, k), an = a0 + da * k; ok = clear(f, tg.pos.x + Math.sin(an) * r, tg.pos.z + Math.cos(an) * r); }
    if (ok) { Object.assign(w, { set: true, mx: tg.pos.x, mz: tg.pos.z, r0, r1, a0, da, y: f.wind.floor }); placeAt(a, 9, _a); w.ex = _a.x; w.ez = _a.z; return true; }
  }
  return false;
}
/* the straight way through where the mark stands and out beyond it, as far as it is clear */
function lane(f, tg, past) {
  const dx = tg.pos.x - f.pos.x, dz = tg.pos.z - f.pos.z, d = Math.hypot(dx, dz) || 1, L = d + past; let len = 0;
  for (let s = 0.5; s <= L + 0.01; s += 0.5) { if (!clear(f, f.pos.x + dx / d * s, f.pos.z + dz / d * s, 1.05)) break; len = s; }
  return { dx: dx / d, dz: dz / d, d, len: Math.min(len, L) };
}
/* where he comes down: a place in his ground with room round it, nearest to `x, z` */
function roomFor(f, x, z) {
  const g = GROUND, q = f.row.ground, e = g.land - 1.6;
  if (q) { const a = q.ap - g.land; let u = clamp(x - q.x, -a, a), v = clamp(z - q.z, -a, a); const o = ((Math.abs(u) + Math.abs(v)) * Math.SQRT1_2 - a) * Math.SQRT1_2; if (o > 0) { u -= Math.sign(u) * o; v -= Math.sign(v) * o; } x = q.x + u; z = q.z + v; }
  else { x = clamp(x, -g.x + e, g.x - e); z = clamp(z, g.z1 + e, g.z0 - e); }
  if (clear(f, x, z, 2)) return [x, z];
  for (let r = 0.6; r < 5; r += 0.6) for (let i = 0; i < 10; i++) { const an = i * 0.6283, u = x + Math.sin(an) * r, v = z + Math.cos(an) * r; if (on(f, u, v, -e) && clear(f, u, v, 2)) return [u, v]; }
  return [f.pos.x, f.pos.z];
}

/* where he hangs: far enough before his mark that both are in one picture, on the side he went up from if there is floor there, and else as near to that as there is */
function hangs(f, tg) {
  /* (one who has run in under him has him out ahead, the way they are going) */
  const under = f.dist(tg) < 3.5 && tg.vel.lengthSq() > 4, a0 = under ? Math.atan2(tg.vel.x, tg.vel.z) : Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z), R = clamp(f.dist(tg), ...LEAP.off); let best = [f.pos.x, f.pos.z], far = 0;
  for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5, 3.1]) { let r = 0; while (r < R && on(f, tg.pos.x + Math.sin(a0 + da) * (r + 0.5), tg.pos.z + Math.cos(a0 + da) * (r + 0.5))) r += 0.5; if (r > far + 1) { far = r; best = [tg.pos.x + Math.sin(a0 + da) * r, tg.pos.z + Math.cos(a0 + da) * r]; } if (far > R - 1.5) break; }
  return best;
}

/* asked as he chooses a blow, before his chains are: one of the two that strike, or nothing */
function windPick(f, d, tg) {
  const W = f.wind;
  /* out of a slip he does not stand and wait: a chain as often as not, if his mark has come after him, or whatever reaches it from there */
  if (W.after) { W.after = false; const c = d - f.radius - tg.radius < WIND.follow && rng('after:' + f.id + ':' + f.swingN).chance(WIND.chain[W.pressed ? 1 : 0]) && CHAINS[shoots(tg) ? 'march' : rng('which:' + f.id + ':' + f.swingN).pick(Object.keys(CHAINS).filter((q) => q !== f.lastChain))][0]; if (c) return c; }
  if (!usable(f, tg) || f.balked || f.aiT < WIND.up) return null;
  const R = rng('wind:' + f.id + ':' + f.swingN + ':' + Math.floor(G.t / WIND.every)), late = f.hp < f.hpMax * 0.5 ? 1 : 0, far = shoots(tg), a = R.chance(WIND.cross[far ? 2 : late]), b = R.chance(d < 5 ? WIND.close[late] : WIND.leap[far ? 2 : late]);
  if (a && d >= CROSS.minRange && d <= CROSS.range && G.t - W.crossT > WIND.crossT) { const l = lane(f, tg, CROSS.past); if (l.len > l.d - 0.6) return CROSS; }
  if (b && d >= LEAP.minRange && d <= LEAP.range && G.t - W.leapT > WIND.leapT[late]) return LEAP;
  return null;
}
const usable = (f, tg) => WIND.on && (f.row.ground || f.zone === 'gate') && on(f, f.pos.x, f.pos.z, 0.5) && on(f, tg.pos.x, tg.pos.z, 1.8) && Math.abs(tg.pos.y - f.pos.y) < 4;
/* whether he should be gone: struck by quick blows nobody earned, or walked round and round */
function slipDue(f, dt, tg, d) {
  const W = f.wind, p = f.parked, an = Math.atan2(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z), near = d - f.radius - tg.radius < WIND.near;
  if (near && W.an !== undefined) W.round += Math.atan2(Math.sin(an - W.an), Math.cos(an - W.an)); W.an = an; W.round *= Math.exp(-dt * (near ? 0.3 : 1.5));
  if (!near || f.act || f.mode !== 'move' || tg.dead || tg.down || tg.floored || !usable(f, tg) || W.slips >= WIND.running || G.t - W.slipT < WIND.again || G.t < f.openT || (p && G.t < p.openT)) return false;
  if (Math.abs(W.round) > WIND.round) { W.round = 0; W.pressed = false; return true; }
  const k = p ? Math.floor(p.knocks + 1e-6) : 0; if (k < WIND.knocks || G.t > p.till) { W.asked = 0; return false; }
  if (W.asked === k) return false; W.asked = k; W.pressed = true; return rng('gone:' + f.id + ':' + f.swingN + ':' + k).chance(WIND.slip);
}

/* a blow of the wind's: at one, from where he set out. True if the move is still his after it (a parry ends it) */
function lands(f, a, o, def, x, z) {
  a.hit.add(o); if (a.mild) return true;
  const how = strike(f, o, def, a, _p.set(o.pos.x, o.pos.y + o.height * 0.6, o.pos.z).clone(), x, z); if (how === 'hit' || how === 'block') a.got = true; return f.act === a;
}
const struck = (f, a) => (a.mild ? [] : targets(f).filter((o) => !o.dead && o.zone === f.zone && !a.hit.has(o)));

/* one frame of a move */
function ride(f, a, dt, tg) {
  const d = a.def, w = a.w || (a.w = begun(f, a)), W = f.wind, t0 = a.t, passed = (t) => t0 < t && a.t >= t;
  if (d.wind === 'cross' && a.t >= d.go[0] && a.t < d.go[1]) a.t += dt * a.rate * (d.go[1] - d.go[0]) / w.takes;
  else a.t += dt * a.rate * ((a.got || a.brisk) && a.t > (d.wind === 'leap' ? waveOver : d.go[1]) ? 2.2 : 1);   /* one who got somebody is not left standing over his hammer */
  const t = a.t, going = t > d.go[0] && t < (d.down || d.go[1]);
  if (t0 < d.go[0]) { f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt); if (tg && t < (d.fix > d.go[0] ? d.go[0] : d.fix)) f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.turn * 1.6, dt); }
  if (d.wind === 'slip') {
    if (passed(d.fix) && !(tg && slipWay(f, a, tg))) { done(f, a, tg); return; }   /* nowhere to go to: he does not */
    if (w.set && t > d.fix && t < d.go[1]) { W.air.stir(w.ex, w.y, w.ez, dt, 0.5); }
    if (passed(d.go[0])) { w.x = f.pos.x; w.z = f.pos.z; w.r0 = Math.hypot(w.x - w.mx, w.z - w.mz); w.a0 = Math.atan2(w.x - w.mx, w.z - w.mz); const to = Math.atan2(w.ex - w.mx, w.ez - w.mz), da = Math.atan2(Math.sin(to - w.a0), Math.cos(to - w.a0)); w.da = w.da && Math.sign(da) !== Math.sign(w.da) && Math.abs(da) > 2.4 ? da + Math.sign(w.da) * 6.28319 : da; say('ww_slip', f.pos, 1); W.air.puff(f.pos, 10); }
    if (going && tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 16, dt);
    if (passed(d.go[1])) say('ww_close', f.pos, 0.8);
  } else if (d.wind === 'cross') {
    if (passed(d.fix)) { const l = tg ? lane(f, tg, d.past) : { dx: f.fx, dz: f.fz, len: 1, d: 1 }; Object.assign(w, { set: true, x: f.pos.x, z: f.pos.z, y: W.floor, dx: l.dx, dz: l.dz, len: Math.max(l.len, 0.5) }); w.takes = clamp(w.len / d.pace, d.secs[0], d.secs[1]); w.yaw = Math.atan2(-l.dx, -l.dz); }
    if (w.set) f.yaw = dampAngle(f.yaw, w.yaw, 22, dt);
    if (passed(d.go[0])) { w.x = f.pos.x; w.z = f.pos.z; say('ww_rush', f.pos, 1.1); W.air.puff(f.pos, 14); }
    if (passed(d.go[1])) { say('ww_close', f.pos, 0.9); say('boss_step', f.pos, 1); W.air.puff(f.pos, 10); }
    if (passed(d.go[1] + 0.1)) opens(f, a, tg);
  } else {
    if (passed(d.go[0])) { Object.assign(w, { set: true, x: f.pos.x, z: f.pos.z, tx: f.pos.x, tz: f.pos.z, hx: f.pos.x, hz: f.pos.z, ty: W.floor }); if (tg) [w.hx, w.hz] = hangs(f, tg); say('ww_up', f.pos, 1.1); W.air.puff(f.pos, 22); G.cam?.shake(0.15); }
    if (passed(d.go[1])) say('ww_draw', f.pos.clone(), 1.1);   /* he is heard up there */
    if (t > d.go[0] && t < d.fix && tg) f.yaw = dampAngle(f.yaw, f.yawTo(tg), 9, dt);
    if (passed(d.fix)) {
      const o = tg || f, [x, z] = roomFor(f, o.pos.x + (tg ? tg.vel.x : 0) * d.lead, o.pos.z + (tg ? tg.vel.z : 0) * d.lead); w.tx = x; w.tz = z; w.ty = floorAt(f, x, z); say('ww_fall', _a.set(x, w.ty + 1, z).clone(), 1.2);
    }
    if (t > d.go[1] && t < d.drop) W.air.shed(f.pos, W.floor, dt);
    if (t > d.fix && t < d.down) { W.air.stir(w.tx, w.ty, w.tz, dt, 1); if (tg && Math.hypot(tg.pos.x - w.tx, tg.pos.z - w.tz) > 0.3) f.yaw = Math.atan2(w.tx - tg.pos.x, w.tz - tg.pos.z); }
    if (passed(d.down)) {
      say('ww_land', _a.set(w.tx, w.ty, w.tz).clone(), 1.2); say('boss_slam', _a.clone(), 0.9); const o = G.player, q = o ? Math.hypot(o.pos.x - w.tx, o.pos.z - w.tz) : 99; if (q < 20) G.cam?.shake(0.6 * (1 - q / 24));
      for (const u of struck(f, a)) if (Math.hypot(u.pos.x - w.tx, u.pos.z - w.tz) < d.reach + u.radius && u.pos.y - w.ty < 2.5 && !lands(f, a, u, d, w.tx, w.tz)) return;
    }
    if (t >= d.down && t0 < waveOver) {
      const r1 = waveAt(t), r0 = t0 < d.down ? 0 : waveAt(t0) - 0.25; W.air.wave(w.tx, w.ty, w.tz, r1, dt);
      for (const u of struck(f, a)) { const q = Math.hypot(u.pos.x - w.tx, u.pos.z - w.tz); if (q > r1 + u.radius * 0.5 || q < r0 - u.radius || u.pos.y - floorAt(f, u.pos.x, u.pos.z) > 0.3) continue; if (!lands(f, a, u, WAVE, w.tx, w.tz)) return; }
    }
    if (passed(waveOver + 0.02)) opens(f, a, tg);
  }
  f.iframe = going && d.wind !== 'cross'; f.aloft = going && d.wind === 'leap';
  if (w.set && t > d.go[0] && t0 < (d.down || d.go[1])) {
    placeAt(a, t, _a); const x0 = f.pos.x, z0 = f.pos.z;
    if (d.wind === 'cross') for (const u of struck(f, a)) {   /* anyone within his arm's length of the way he came since the last frame */
      const ex = _a.x - x0, ez = _a.z - z0, L = ex * ex + ez * ez, k = L > 0 ? sat(((u.pos.x - x0) * ex + (u.pos.z - z0) * ez) / L) : 0;
      if (Math.hypot(u.pos.x - x0 - ex * k, u.pos.z - z0 - ez * k) < d.wide + u.radius && u.pos.y - w.y < 2.4 && !lands(f, a, u, d, w.x, w.z)) return;
    }
    f.pos.x = _a.x; f.pos.z = _a.z; f.vel.set(0, 0, 0);
    if (f.aloft) { f.pos.y = _a.y; f.vel.y = 24 * dt; f.grounded = false; f.airT = 0; } else { f.pos.y = floorAt(f, _a.x, _a.z); f.grounded = true; f.airT = 0; }
  } else if (t0 >= d.go[0]) { f.vel.x = damp(f.vel.x, 0, 12, dt); f.vel.z = damp(f.vel.z, 0, 12, dt); }
  if (a.t >= d.dur || ((a.got || a.brisk) && d.rest && a.t >= d.rest)) done(f, a, tg);
}
/* what is landed by hand as he draws in to slip lands on the haft held close across him: a quick blow is worth `shut` of itself, and a big one, which
   stops him, all. Hung on him at his first gust in a fight and not before: the rule against trading blows (clearing.js) hangs itself only where nothing else does */
function hang(f) {
  if (f.wind.hung || !f.parked || !f.parked.P) return; f.wind.hung = true; wire(f);
  const soft = f.soft; f.soft = (def) => soft(def) * (f.act && f.act.def.shut && f.act.t < f.act.def.go[0] && !def.big && !def.crit ? f.act.def.shut : 1);
}
/* what a move begins with, and how it is heard to */
function begun(f, a) {
  const W = f.wind, k = a.def.wind; hang(f); W.floor = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.pos.y + 1); W.round = 0; say('ww_draw', f.pos, k === 'slip' ? 0.8 : 1);
  if (k === 'slip') { W.slips++; W.after = true; W.slipT = G.t + a.def.go[1]; } else { W.slips = 0; if (k === 'cross') W.crossT = G.t; else W.leapT = G.t; }
  const z = Zones[f.zone], roof = z.roof ? z.roof(f.pos.x, f.pos.z, W.floor + 1) : 99;
  return { set: false, x: f.pos.x, z: f.pos.z, y: W.floor, takes: 0.4, high: Math.min(LEAP.high, (Number.isFinite(roof) ? roof : 99) - W.floor - f.height - 1) };
}
/* it got nobody: he is bent over his hammer and is worth what he is after a chain */
function opens(f, a, tg) {
  const p = f.parked, d = a.def; if (a.got || a.spent || a.mild || (p && p.fed)) return;
  /* one who shoots has his back for half a second and no more, and then he turns on them where they are: they had shot at him all the while he came */
  if (tg && shoots(tg)) { a.brisk = true; f.wind.after = true; return; }
  a.spent = true; const till = G.t + (d.rest - a.t) / (a.rate || 1); f.openT = till; f.riposted = false; if (p) { p.openT = till; p.knocks = 0; }
}
function done(f, a, tg) {
  if (f.act === a) f.act = null; f.release(); f.iframe = f.aloft = false; f.mode = 'move';
  const R = rng('gap:' + f.id + ':' + f.swingN); f.cool = R.range(f.k.gap[0], f.k.gap[1]) * (a.def.gapK || 1); f.last = a.def; if (a.hit.size && tg) f.swung(a, tg);
}

/* what the jump-in `warden-wind` shows: each once, slowly, at nobody, across the view of one who stands at the head of his ground.
   It is over as soon as anyone comes near him or strikes him */
const SHOW = [{ def: SLIP, wait: 1.8, mark: [0.6, 3.2] }, { def: CROSS, wait: 1.3, mark: [-9.5, 1.5] }, { def: LEAP, wait: 1.6, mark: [5.5, 2.5] }];
function show(f, dt) {
  const W = f.wind, q = W.show, p = G.player; if (!q) return false;
  if (!q.mark) q.mark = { pos: new V3(), vel: new V3(), radius: 0.35, height: 1.8, stand: true };
  if (!f.act) {
    if (q.i >= SHOW.length || f.hp < f.hpMax || f.dist(p) < 6) { W.show = null; f.aggro(); return false; }
    f.ai = 'fight'; G.boss = f; q.t += dt; const s = SHOW[q.i]; f.vel.x = damp(f.vel.x, 0, 9, dt); f.vel.z = damp(f.vel.z, 0, 9, dt);
    q.mark.pos.set(f.home.x + s.mark[0], f.pos.y, f.home.z + s.mark[1]); if (q.t > 0.4) f.yaw = dampAngle(f.yaw, f.yawTo(q.mark), f.turn, dt);
    if (q.t < s.wait) return true; q.t = 0; q.i++; f.begin(s.def, q.mark, f.dist(q.mark)); f.act.mild = true; f.act.rate = 0.55;
  }
  ride(f, f.act, dt, q.mark); return true;
}

export function wardenWind(f) {
  const W = f.wind = { slips: 0, slipT: -9, crossT: -99, leapT: -99, round: 0, asked: 0, floor: f.pos.y, air: null, show: null }; W.air = new Gust(f, placeAt, waveAt);
  if (S.w && S.w.flags && S.w.flags.warden_wind) W.show = { i: 0, t: 0 };
  /* a view locked on him while he is up: it comes round to him no quicker than a lock does and not at all when he is overhead, stands a little further off,
     and looks up from low down until he is in the upper part of the picture, or as far as leaves the one he is after at the foot of it */
  /* and when he is down it goes on so until it has come round to him: he may land at one's back, and a lock by itself would throw the view about */
  const watch = (cam, p, dt) => {
    const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, d = Math.hypot(dx, dz), c = cam.pos, up_ = f.aloft; cam.eyeFar = damp(cam.eyeFar || 0, up_ ? 1.6 : 0, 5, dt); cam.pitch = damp(cam.pitch, up_ ? -0.12 : clamp(0.3 - d * 0.012 - (f.height - 1.8) * 0.06, 0.02, 0.5), up_ ? 5 : 3, dt);
    let go = Math.atan2(-dx, -dz) - cam.yaw; go = Math.atan2(Math.sin(go), Math.cos(go)); cam.yaw += clamp(go * (1 - Math.exp(-5.5 * dt)), -2.6 * dt, 2.6 * dt) * (up_ ? sat((d - 1.5) / 3) : 1); if (!up_) { W.seen = Math.abs(go) < 0.12 && !(cam.tilt > 0.01) && cam.eyeFar < 0.05; return; }
    const on_ = (f.pos.x - c.x) * -Math.sin(cam.yaw) + (f.pos.z - c.z) * -Math.cos(cam.yaw), up = Math.atan2(f.pos.y + f.height * 0.5 - c.y, Math.max(2, on_)); cam.tiltTo = clamp(Math.max(Math.min(up - WATCH.over, WATCH.both), on_ > WATCH.under ? Math.min(up - WATCH.edge, WATCH.most) : 0) - (cam.flat || 0), 0, 1.2);
  };
  f.k = { ...f.k, think: (e, dt, tg, d) => {
    if (e !== f) return false;
    const a = f.act; if (f.aloft && f.pos.y - W.floor > 1) { f.eye = watch; W.seen = false; } else if (f.eye && (W.seen || G.player.target !== f)) f.eye = null;
    if (a && a.def.wind) { ride(f, a, dt, W.show ? W.show.mark : tg); return true; }
    if (f.iframe || f.aloft) { f.iframe = f.aloft = false; W.dropped = true; }   /* a move that was broken off: he comes down, and it does him no hurt */
    if (W.show && show(f, dt)) return true;
    if (a && !a.ww) { a.ww = true; W.slips = 0; }
    if (f.ai !== 'fight' || !tg) { W.an = undefined; W.round = 0; return false; }
    if (slipDue(f, dt, tg, d) && f.token()) { f.begin(SLIP, tg, d); ride(f, f.act, dt, tg); return true; }
    return false;
  } };
  const bin = f.dispose.bind(f); f.dispose = () => { W.air.dispose(); bin(); };
  const pick = f.pickMove.bind(f), land = f.onLand && f.onLand.bind(f), reset = f.reset.bind(f), an = f.anim, was = an.update.bind(an);
  f.pickMove = (d, tg) => windPick(f, d, tg) || pick(d, tg);
  f.onLand = (sp) => { if (W.dropped || (f.act && f.act.def.wind)) { W.dropped = false; return; } if (land) land(sp); };
  f.reset = () => { reset(); f.iframe = f.aloft = false; f.eye = null; W.slips = 0; W.round = 0; W.crossT = W.leapT = -99; W.air.still(); };
  /* carried, and not stepping: the feet hang from him while the wind has him */
  an.update = (dt, s) => {
    const a = f.act, d = a && a.def.wind ? a.def : null, up = d && a.t > d.go[0] && a.t < (d.down || d.go[1]); if (up) { s.mode = 'air'; s.vy = d.wind === 'leap' && a.t > d.drop ? -6 : 1; }
    was(dt, s); W.air.update(dt);
  };
}
