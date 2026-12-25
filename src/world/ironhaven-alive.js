/* global THREE */
/* Ironhaven, what moves in the city, and what is heard of it (Session 3568; laid out empty by Session 3580).
   Backlog 5.2, "its sounds"; and the cards he passed on 25 Dec said the hammer and the cranes do not move and the boats do not rock.
   This file says WHEN and HOW MUCH. The bodies that move are `ironhaven-alive-works.js`, the sounds `core/ironsounds.js`.
   Two ways of being heard:
   - what happens at a moment (a blow, a bell, a gull) is played where it happens. Most of it carries as far as any
     sound of the game's does, ninety metres; the hammer and the bells carry over the whole city and the lake (`carry`);
   - what goes on (the furnace, the market, the water, the beacon, wind on the walls) is one bed of the ambience, `iron`,
     tuned to where you stand (`heard`), which also thins the open air's own beds in the streets (`mix`, game/play.js).
   All of it sits under a fight. Nothing here decides anything: it is seen, stood on and heard.
   Every number is a first guess, and every level one that nobody has heard.
   Everything this piece makes lives here, or in new files named `ironhaven-alive-*.js`. The row's keys are told in
   `world/ironhaven.js` over `PARTS`. A piece edits neither that file, nor `ironhaven-parts.js`, nor `game/jumps.js`, nor another piece */
import { G } from '../game/ctx.js';
import { smooth, clamp } from '../core/util.js';
import { tuneIron } from '../core/ironsounds.js';
import { PLAN, tideAt, lakeD, streetY } from './ironhaven.js';
import { hammer, cranes, tub, boats, clock, lift, BEAT, STRUCK, ROUND_S } from './ironhaven-alive-works.js';

/* the hours things are at work, by the game's clock */
export const HOURS = { hammer: [6.2, 19], cranes: [6.8, 18.6], mine: [6.4, 18.8], market: [6.5, 8.5, 17.2, 19.2], drill: [7, 9.2], smiths: [6.6, 18.4], gulls: [5.4, 18.6], dusk: 18.6 };
/* where the sounds that have no body stand */
const AT = { furnace: [-165, 241, -252], market: [-112, -40, -146, -110], drill: [161, 244.5, -346], beacon: [PLAN.crag.beacon[0], PLAN.crag.beaconTop, PLAN.crag.beacon[1]], bell: [PLAN.tall.bell[0], PLAN.square.y + 30, PLAN.tall.bell[1]], hammers: PLAN.districts.hammers.box };
/* how far each of the great ones carries: heard half as loud at `half` metres, and not at all at `end` */
const CARRY = { hammer: { half: 42, end: 760 }, bell: { half: 140, end: 900 }, drill: { half: 26, end: 210 }, tip: { half: 24, end: 170 } };
const between = (h, [a, b]) => h >= a && h < b, hourNow = () => (G.sky && isFinite(G.sky.hour) ? G.sky.hour : 9);

let W = null;   /* what `build` made */
function build(g, zone) {
  const t0 = performance.now(), root = new THREE.Object3D(); root.name = 'ironhaven:alive'; g.add(root);
  W = { root, zone, hammer: hammer(root, zone), cranes: cranes(root, zone), tub: tub(root, zone), clock: clock(root), boats: null, beat: { n: null, on: true, blown: null }, on: [], hour: null, toll: [], next: {}, ear: [0, 0, 0] };
  W.clock.set(hourNow()); W.ms = performance.now() - t0; return W;
}

/* ---------------- heard ---------------- */
const play = (name, x, y, z, vol, pitch) => { if (G.sound && G.sound.ready) G.sound.play(name, { vol, pitch, at: { x, y, z } }); };
/* one of the great ones: `core/audio.js` lets nothing be heard past ninety metres, so it is played close to the ear on
   the side it comes from, as loud as it should be */
function carry(name, x, y, z, how, vol, pitch) {
  const c = G.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz) || 1; if (d > how.end) return 0;
  const k = vol / (1 + (d / how.half) ** 1.25) * (1 - (d / how.end) ** 2) * (G.under ? 0.25 : 1), near = Math.min(d, 2) / d;
  if (k > 0.004) play(name, c.x + dx * near, c.y + dy * near, c.z + dz * near, k, pitch); return k;
}
const rain = () => (G.weather ? clamp(G.weather.now.rain, 0, 1) : 0), fighting = () => G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === 'ironhaven' && f.dist(G.player) < 30);
/* how much of each part of the bed is heard at a place and an hour, 0 to 1 */
export function heard(x, y, z, h, wet = 0, fight = false) {
  const [fx, fy, fz] = AT.furnace, [mx0, mx1, mz0, mz1] = AT.market, [bx, by, bz] = AT.beacon, H = HOURS.market, q = fight ? 0.45 : 1;
  const df = Math.hypot(x - fx, y - fy, z - fz), dm = Math.hypot(Math.max(0, mx0 - x, x - mx1), Math.max(0, mz0 - z, z - mz1), Math.max(0, y - streetY(z) - 3)), db = Math.hypot(x - bx, y - by, z - bz);
  const work = between(h, HOURS.hammer) ? 1 : 0.5;   /* a furnace is never let go out */
  const open = smooth(H[0], H[1], h) * (1 - smooth(H[2], H[3], h)) * (1 - 0.65 * wet), ld = lakeD(x, z), over = y - tideAt(h);
  const inside = x > -260 && x < 270 && z < -70 && z > -540;
  return {
    forge: q * work * clamp(1 - df / 75, 0, 1) ** 1.6, crowd: q * open * clamp(1 - dm / 62, 0, 1) ** 1.7,
    lap: q * (1 - 0.6 * wet) * smooth(17, 1, ld) * smooth(11, 1.2, over), flame: q * clamp(1 - db / 42, 0, 1) ** 1.5,
    high: q * (inside ? clamp((y - streetY(z) - 7) / 60, 0, 1) ** 0.8 : 0),
  };
}
/* the ambience's mix as game/play.js has it, with the city laid over it: its own bed, less wind and fewer crickets down in the streets, more wind up on the walls */
let last = null;
function mix(m) {
  if (G.zone !== 'ironhaven' || !G.player) return m;
  const p = G.player.pos, h = last = heard(p.x, p.y, p.z, hourNow(), rain(), fighting()), B = AT.hammers;
  const inside = p.x > -245 && p.x < 252 && p.z < -84 && p.z > -530, low = inside ? 1 - clamp((p.y - streetY(p.z) - 4) / 10, 0, 1) : 0, smoke = p.x > B[0] && p.x < B[1] && p.z > B[2] && p.z < B[3] ? 1 : 0;
  tuneIron(h); m.iron = Math.max(...Object.values(h)) > 0.01 ? 1 : 0;
  m.wind = clamp(m.wind * (1 - 0.45 * low) + 0.3 * h.high, 0, 1); m.birds *= 1 - 0.8 * smoke * low; m.night *= 1 - 0.6 * low; return m;
}

/* something that comes round again and again: true when it is due, and then not for `lo` to `hi` seconds */
function due(key, dt, lo, hi) { const n = W.next; if (n[key] === undefined) n[key] = Math.random() * hi; if ((n[key] -= dt) > 0) return false; n[key] = lo + Math.random() * (hi - lo); return true; }
/* the nearest of some places to the ear, within `r` */
function near(list, r) { const c = G.camera.position; let b = null, bd = r; for (const l of list) { const d = Math.hypot(l.x - c.x, (l.y || c.y) - c.y, l.z - c.z); if (d < bd) { bd = d; b = l; } } return b; }

function sounds(dt, h) {
  const c = G.camera.position, wet = rain(), forges = W.forges || (W.forges = G.fx ? G.fx.fires.filter((f) => f.zone === 'ironhaven' && f.forge) : []);
  /* the smiths: one works a piece, a run of blows about a second apart, and stops to heat it. Two are heard at most */
  if (between(h, HOURS.smiths)) for (const i of [0, 1]) {
    const s = W['smith' + i] || (W['smith' + i] = { left: 0, t: 2 + i * 3, at: null, pitch: 1 }); if ((s.t -= dt) > 0) continue;
    if (s.left > 0) { s.left--; s.t = s.pace * (0.94 + Math.random() * 0.12); play('iron_anvil', s.at.x, s.at.y, s.at.z, 0.62 + Math.random() * 0.2, s.pitch); }
    else { const L = forges.filter((f) => Math.hypot(f.x - c.x, f.z - c.z) < 85); s.at = L.length ? L[Math.floor(Math.random() * L.length)] : null; s.left = s.at ? 4 + Math.floor(Math.random() * 7) : 0; s.pace = 0.62 + Math.random() * 0.4; s.pitch = 0.86 + Math.random() * 0.3; s.t = 3 + Math.random() * 7; }
  }
  { const f = near(forges, 34); if (f && due('bellows', dt, 3.3, 3.9)) play('iron_bellows', f.x, f.y, f.z, between(h, HOURS.smiths) ? 0.36 : 0.14); }
  /* the lake: gulls by day, fewer in rain; the boats' ropes and the quay's timbers */
  if (between(h, HOURS.gulls) && lakeD(c.x, c.z) < 130 && due('gull', dt, 5 + 9 * wet, 17 + 20 * wet)) { const a = Math.random() * 6.28, r = 25 + Math.random() * 45, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (lakeD(x, z) < 25) play('gull', x, tideAt(h) + 14 + Math.random() * 12, z, 1.5, 0.9 + Math.random() * 0.25); }
  if (W.boats) { const o = near(W.boats.list.filter((b) => b.afloat > 0.5).map((b) => b.b), 32); if (o && due('rope', dt, 3.5, 9)) play(Math.random() < 0.68 ? 'rope_creak' : 'timber_groan', o.x, tideAt(h) + 1, o.z, 0.7, 0.85 + Math.random() * 0.3); }
  /* a crane at work: the pawl while it hoists or lets down, its post's groan as it swings */
  for (const k of W.cranes) { if (!k.moving || Math.hypot(k.x - c.x, k.z - c.z) > 60) continue; if (k.moving & 2 && due('pawl' + k.id, dt, 0.36, 0.4)) play('iron_pawl', k.x, k.y + 2, k.z, 1.3); if (k.moving & 1 && due('groan' + k.id, dt, 2.6, 4)) play('timber_groan', k.x, k.y + 4, k.z, 0.5, 1.1); }
  /* the tub on its rails, and its load going into the furnace's loft */
  { const T = W.tub; if (T.v > 0.5 && Math.hypot(T.now.x - c.x, T.now.y - c.y, T.now.z - c.z) < 75 && due('tub', dt, 2.1 / T.v, 2.3 / T.v)) play('iron_tub', T.now.x, T.now.y, T.now.z, 0.18 + 0.04 * T.v); }
  /* the drill ground in the morning: the caller, and what answers */
  if (between(h, HOURS.drill) && wet < 0.7) { if (W.answer > 0 && (W.answer -= dt) <= 0) carry('drill_clash', ...AT.drill, CARRY.drill, 0.45); else if (due('drill', dt, 3, 3.6)) { if (carry('drill_call', AT.drill[0] - 8, AT.drill[1], AT.drill[2] + 10, CARRY.drill, 0.8) > 0.004) W.answer = 0.95; } }
}
/* the bells: the hour from the tower by the King's Square, its count of strokes, softer in the small hours; and at dusk
   three of a deeper one. Only an hour that is lived through is struck, never one that is slept past */
function bells(dt, h) {
  const was = W.hour; W.hour = h; if (was !== null) { const d = ((h - was) + 24) % 24; if (d > 0 && d < 0.06) {
    if (Math.floor(was) !== Math.floor(h)) { const n = ((Math.floor(h) + 11) % 12) + 1; W.toll = Array.from({ length: n }, (_, i) => [0.3 + i * 2.5, 'iron_bell', h > 21.5 || h < 5 ? 0.24 : 0.42]); }
    if (was < HOURS.dusk && h >= HOURS.dusk) for (let i = 0; i < 3; i++) W.toll.push([0.3 + i * 5.5, 'iron_bell_dusk', 0.45]); } else if (d) W.toll = []; }
  if (!W.toll.length) return; for (const q of W.toll) q[0] -= dt; while (W.toll.length && W.toll[0][0] <= 0) { const [, name, vol] = W.toll.shift(); W.rang = (W.rang || 0) + 1; carry(name, ...AT.bell, CARRY.bell, vol); }
}

/* the blow: the bar's sparks thrown out along the anvil, a flash of its heat, dust off the bed */
function blow() {
  const H = W.hammer, c = G.camera.position, d = Math.hypot(H.x - c.x, H.z - c.z); W.blows = (W.blows || 0) + 1;
  carry(d < 120 ? 'iron_hammer' : 'iron_hammer_far', H.x, H.y, H.z, CARRY.hammer, d < 120 ? 0.5 : 0.9);
  if (d > 110 || G.noDraw || !G.fx) return; const glow = G.fx.glow, r = (a) => (Math.random() * 2 - 1) * a;
  glow.emit(H.x, H.y + 0.05, H.z, 0, 0, 0, 0.2, 2.6, 0.75, 0.27, 0.06, 1); glow.emit(H.x, H.y, H.z, 0, 0, 0, 0.45, 1.3, 0.7, 0.2, 0.03, 1);
  for (let i = 0; i < 34; i++) { const a = Math.random() * 6.283, v = 2.5 + Math.random() * 5; glow.emit(H.x + Math.cos(a) * 0.4, H.y + 0.02, H.z + Math.sin(a) * 0.4, Math.cos(a) * v, 0.6 + Math.random() * 2.6, Math.sin(a) * v, 0.35 + Math.random() * 0.55, 0.035 + Math.random() * 0.035, 3.2, 1.3 + Math.random() * 0.5, 0.25, 1, 8, 0.6); }
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283; G.fx.soft.emit(H.x + Math.cos(a) * 1.1, H.y - 1.3, H.z + Math.sin(a) * 1.1, Math.cos(a) * 1.4 + r(0.3), 0.35, Math.sin(a) * 1.4 + r(0.3), 0.9, 0.16, 0.36, 0.33, 0.3, 0.35, 0.1, 2, 0.9); }
}

/* each frame (main.js), wherever you are: `dt` the game's, 0 while it is held */
function update(dt) {
  if (!W || G.zone !== 'ironhaven') { if (W) W.hour = null; return; }
  const h = hourNow(), t = G.t, B = W.beat, run = dt > 0;
  /* the hammer: whether a beat is struck is settled as it begins, so the last of the day is finished */
  { const n = Math.floor(t / BEAT.every), u = t / BEAT.every - n; if (n !== B.n) { if (B.n === null) B.blown = u * BEAT.every >= STRUCK ? n : n - 1; B.n = n; B.on = between(h, HOURS.hammer); } W.hammer.set(B.on ? lift(u) : 0); if (B.on && u * BEAT.every >= STRUCK && B.blown !== n) { if (u * BEAT.every < STRUCK + 0.4 && run) blow(); B.blown = n; } }
  W.cranes.forEach((k, i) => { const q = t + k.phase, n = Math.floor(q / ROUND_S), o = W.on[i] || (W.on[i] = { n: null, on: true }); if (n !== o.n) { o.n = n; o.on = between(h, HOURS.cranes); } k.set(o.on ? q - n * ROUND_S : 0); if (!run) k.moving = 0; });
  if (run) { W.tub.step(Math.min(dt, 0.1), between(h, HOURS.mine)); if (W.tub.tipped) carry('iron_tip', W.tub.now.x, W.tub.now.y, W.tub.now.z, CARRY.tip, 0.42); }
  if (!W.boats && G.builtOf && G.builtOf.ironhaven && G.builtOf.ironhaven.causeway) W.boats = boats(G.builtOf.ironhaven.causeway.boats);
  if (W.boats) { G.builtOf.ironhaven.causeway.place(); W.boats.set(t, clamp(0.4 + rain(), 0, 1)); }
  W.clock.set(h);
  if (run) { bells(dt, h); if (G.camera) sounds(dt, h); }
}
export const Alive = { update, mix, heard, get works() { return W; }, get last() { return last; } };
G.IronAlive = Alive;   /* reached through `G` by main.js and game/play.js, so that neither has to load the city to ask */

export const ALIVE = {
  id: 'alive', order: 15, build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'ironhaven-anvil': { name: 'Ironhaven: the ironworks at work', what: 'A clear morning in the yard of the ironworks, beside the great hammer: it is lifted and falls about every five seconds, with sparks. Behind it a crane hoists iron, swings and lets it down. Smiths, the furnace and the ore tub overhead are heard. Everything stops in the evening. You have the great jump and the glide.', hour: 9.2, zone: 'ironhaven',
        say: 'The great hammer. Walk toward the furnace, then out of the gateway behind you, and listen as it falls away.', at: facing(-172.5, -217.5, -182, -226), setup },
      'ironhaven-harbour': { name: 'Ironhaven: the quay, just before the bell', what: 'Mid-morning on the city’s east quay, about ten seconds before ten: the bell by the King’s Square strikes the hour. Boats rock at their ropes, the crane on the stone pier swings its load round, gulls are about, water laps under the quay, and the great hammer is heard small from the other side of the city. You have the great jump and the glide.', hour: 9.88, zone: 'ironhaven',
        say: 'The quay at mid-morning. The hour is about to strike. Listen for the water, the ropes, the gulls and the far hammer.', at: facing(101, -66, 114, -30), setup },
    };
  },
};
