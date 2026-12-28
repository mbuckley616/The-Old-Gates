/* global THREE */
// A wisp for each of the other five gates (Session 3680). Michael, 26 Dec 2026, of the Wind gate's: "Wisps are a great
// addition, and maybe we have one per element for each gate type?" They stand on two test links alone (`wisps` and
// `wisps-dead`, game/jumps.js), in no region's table and on no gate, and this file is not fetched until one is opened.
//
// Five enemies and not five colours of one: each asks something else, and each is beaten with a sword and nothing more.
//   FIRE     drifts round you and leaves the ground burning behind it. Come at and crowded, or when it is ready, it SWELLS
//            for `swell` seconds and spits a low ring of fire; then it is burnt down, small and near the ground, and open.
//            Struck while it swells, it bursts, with whoever struck it. Asked: when to leave it alone.
//   WATER    a globe that rolls about you and swallows a blow. It draws itself up tall, then goes over you, and what it has
//            gone over is slow. A strong blow while it is drawn up FREEZES it, and any blow breaks what is frozen. Having
//            rushed it lies flat a moment, and a blow is felt. Asked: the right blow, at the right time.
//   STONE    stones about a small light. Ordinary blows spark off them. It throws them one after another, and has nothing
//            about it until it calls them in. Asked: get through the volley and be there at the end of it.
//   SHADOW   keeps behind you, puts out the lamps near it, and is all but unseen in the dark. Its one warning is a breath
//            drawn in at your back. Turned to and looked at in that breath, it shrinks and hangs where it is. A light in
//            your hand shows it and slows it. Asked: listen, and turn round.
//   LIGHT    draws its needles in and flashes: your view is white for two seconds, unless you looked away or had a guard
//            up. It does next to no harm itself. Where there are dead it hangs low over one and it GETS UP. A blow stops
//            either. Asked: which of them first.
// What keeps it fair: one begins a blow only with a turn (`token`, as every enemy asks for one), nothing of it is drawn on
// the ground, no window is under 150 ms, and rolls come off a stream keyed by the wisp, a count and the day. The way a
// wisp moves and keeps its height is the Wind gate's own (actors/wisp.js), which nothing here touches. Every number and
// every name is a first guess.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { strike, targets } from '../game/combat.js';
import { Shots } from '../game/shots.js';
import { Zones } from '../world/collide.js';
import { GLOWS } from '../world/cavedark.js';
import { U } from '../render/shared.js';
import { Actor } from './actor.js';
import { Foe, lightAt } from './foes.js';
import { layFire, wave, tick as burn, clearFires } from './ember.js';
import { clamp, damp, angDelta, rng, TAU } from '../core/util.js';
import { buildFire, buildWater, buildStone, buildShadow, buildLight, tickLooks, veil, STONES, PEBBLES } from '../fx/gate-wisps.js';
import './gate-wisps-sounds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), _e = new THREE.Euler();
export const GW = {
  sight: 11, leash: 19, high: 0.55 /* its middle over its feet */, first: [0.7, 1.3],
  fire: { ring: 3.4, pace: 3.3, flee: 4.1 /* from one who comes at it, with its fire left between them */, up: 0.45, step: 1.25, r: 0.62, life: 3.4, near: 2.3, crowd: 0.55, cool: [4.2, 6.2], swell: 1.2, grace: 0.25, out: 4.6, run: 8.5, spent: 2.6, burst: 2.7 },
  water: { ring: 4.6, pace: 3.0, cool: [1.3, 2.4], gather: 1.25, lock: 0.25, run: 10.5, secs: 0.95, wide: 0.95, flat: 1.7, frozen: 3.6, chill: 3.2, hide: 0.72, drawn: 0.5 },
  stone: { ring: 5.6, pace: 2.6, up: 0.35, cool: [1.4, 2.4], wind: 1.05, each: 0.24, beat: 0.45 /* one that has struck home holds the next back this long: seven in a row on one who cannot raise a guard is no volley to get through */, speed: 15, bare: 3.1, call: 0.9, flee: 2.6, hide: 0.8 },
  shadow: { back: 5.2, pace: 5.0, lit: 2.5, up: 0.6, cool: [1.5, 2.8], breath: 1.05, near: 2.5, look: 0.85, leap: 0.36, shy: 1.7, held: 2.6, slip: 0.9, dark: 2.6, torch: 6, douse: 4.5 },
  light: { ring: 5.4, pace: 3.0, flee: 4.4 /* from one who comes at it: under a run, over a guard's walk */, up: 0.95, first: [0.1, 0.4] /* it flashes before one who runs straight at it is there */, cool: [1.6, 2.6], draw: 1.35, reach: 13, look: 1.05, white: 2.1, spent: 2.8, raise: 2.3, dead: 9, low: 0.35, life: 0.6 },
};
const RING = 0.86;   /* how hard its own ring burns, of the great fire's (actors/ember.js) by its power */
const BURST = { name: 'ws_burst', dmg: 2.8, post: 1.6, big: true, parry: false, stop: 0.07 }, WASH = { name: 'ws_wash', dmg: 0.8, post: 1.2, big: true, parry: false, stop: 0.05 }, SHARD = { name: 'ws_shard', dmg: 0.55, post: 0.5, shot: true, stop: 0.03 }, CLOAK = { name: 'ws_cloak', dmg: 1.7, post: 1.2, big: true, parry: false, stop: 0.07 }, FLASH = { name: 'ws_flash', dmg: 0.3, post: 0.4, parry: false, stop: 0.02 };
export const stats = { ring: 0, burst: 0, wash: 0, froze: 0, broke: 0, shard: 0, turned: 0, cloak: 0, seen: 0, slip: 0, flash: 0, away: 0, raised: 0, stopped: 0 };   /* counted, for a measure (nothing reads it) */

/* a row for each, as KINDS holds them (actors/foes.js): `own` on a foe's row carries it, since these are in no table there */
const row = (o) => ({ armor: 0, radius: 0.5, height: 1.1, mass: 0.5, walk: 1.5, run: 5, fight: 4, turn: 6, sight: GW.sight, leash: GW.leash, keep: 3, gap: [1, 2], moves: [], staggerDur: 2.2, idle: 'stand', dies: 'ws_end', bloodless: true, gold: [0, 0], loot: [], think, attach, ...o });
export const KIN = {
  fire: row({ of: 'fire', name: 'Fire Wisp', hp: 44, power: 9, posture: 60, voice: 'ws_fire', cry: 'ws_fire' }),
  water: row({ of: 'water', name: 'Water Wisp', hp: 34, power: 9, posture: 90, voice: 'ws_water', cry: 'ws_plop' }),
  stone: row({ of: 'stone', name: 'Stone Wisp', hp: 30, power: 9, posture: 90, voice: 'ws_stone', cry: 'ws_clack' }),
  shadow: row({ hid: (f) => f.ai !== 'fight' /* not shown till then: game/ctx.js, `shown` */, of: 'shadow', name: 'Shadow Wisp', hp: 32, power: 9, posture: 40, voice: 'ws_shadow', cry: 'ws_shy' }),
  light: row({ of: 'light', name: 'Light Wisp', hp: 34, power: 7, posture: 40, voice: 'ws_light', cry: 'ws_light' }),
};

// ---- what they share
const roll = (f) => rng('gw:' + f.id + ':' + (++f.w.n) + ':' + S.w.day), of = (f) => f.k.of;
const to = (f, st) => { f.w.state = st; f.w.st = 0; };
const cool = (f, q) => { f.w.cool = roll(f).range(q[0], q[1]); };
const floor = (f, x = f.pos.x, z = f.pos.z) => Zones[f.zone].groundAt(x, z, f.pos.y + 1.2);
function fly(f, x, y, z, sp, dt, k = 4) { const p = f.pos, dx = x - p.x, dy = y - p.y, dz = z - p.z, l = Math.hypot(dx, dz) || 1e-4, v = Math.min(sp, l * 3); f.vel.x = damp(f.vel.x, dx / l * v, k, dt); f.vel.z = damp(f.vel.z, dz / l * v, k, dt); f.vel.y = damp(f.vel.y, clamp(dy * 4, -5, 5), 8, dt); return l; }
const hold = (f, y, dt, k = 6) => { f.vel.x = damp(f.vel.x, 0, k, dt); f.vel.z = damp(f.vel.z, 0, k, dt); f.vel.y = damp(f.vel.y, clamp((floor(f) + y - f.pos.y) * 4, -5, 5), 8, dt); };
/* which way a mark looks, and how far off that a place is: the view's way for the player, the body's for any other */
const gaze = (tg) => (tg === G.player && G.cam ? G.cam.yaw : tg.yaw);
const off = (tg, x, z) => Math.abs(angDelta(gaze(tg), Math.atan2(-(x - tg.pos.x), -(z - tg.pos.z))));
const clear = (f, tg) => Zones[f.zone].sight(f.pos.x, f.pos.y + 0.6, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z);
/* a circle round a mark: `w.ang` goes on by itself, and the place is `r` out */
function circle(f, tg, r, pace, up, dt) { const w = f.w; w.ang += w.dir * pace / r * dt; const x = tg.pos.x + Math.cos(w.ang) * r, z = tg.pos.z + Math.sin(w.ang) * r; return fly(f, x, floor(f) + up + Math.sin(w.t * 1.7) * 0.1, z, pace * 1.35, dt); }
const ready = (f, tg, dt) => { const w = f.w; w.cool -= dt; if (w.cool > 0 || tg.down || tg.floored) return false; if (!f.token()) { w.cool = 0.3; return false; } return true; };
const over = (f, st, secs) => { f.release(); f.w.secs = secs; to(f, st); };
const n1 = (r) => (Math.random() - 0.5) * 2 * r;

function think(f, dt, tg, d) {
  const w = f.w, p = f.pos, kind = of(f), Q = GW[kind]; w.st += dt; w.t += dt; f.act = null; f.armor = 0;
  if (kind === 'fire') burn(f, dt, false);
  if (f.mode === 'stagger') { if (w.state !== 'reel') { f.release(); drop(f); to(f, 'reel'); } hold(f, 0.05, dt); f.mt -= dt; if (f.mt <= 0) { f.mode = 'move'; f.riposted = false; to(f, 'about'); cool(f, Q.cool); } return true; }
  if (f.mode === 'hurt') f.mode = 'move';
  /* heard before it is seen: its own sound, every few seconds, oftener in a fight for the one you may not see */
  if ((w.hum -= dt) <= 0) { w.hum = (kind === 'shadow' && f.ai === 'fight' ? 1.7 : 2.6) + Math.random() * 1.2; say(f.k.voice, p, f.ai === 'fight' ? 0.6 : 0.9); }
  if (f.ai !== 'fight') {
    fly(f, f.home.x + Math.sin(w.t * 0.5) * 0.6, floor(f) + (Q.up || 0.1) + Math.sin(w.t * 0.9) * 0.15, f.home.z + Math.cos(w.t * 0.4) * 0.6, 3, dt, 2); f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.2 * dt); if (kind === 'light') corpses(f);
    f.seeT -= dt; if (tg && f.seeT <= 0) { f.seeT = 0.25; if (d < f.sight * (tg.sneak ? 0.45 : 1) && Math.abs(tg.pos.y - p.y) < 5 && clear(f, tg)) { f.aggro(); to(f, 'about'); cool(f, Q.first || GW.first); w.ang = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x); } }
    return true;
  }
  if (!tg || Math.hypot(tg.pos.x - f.home.x, tg.pos.z - f.home.z) > f.leash || Math.abs(tg.pos.y - p.y) > 12) { f.release(); drop(f); f.ai = 'idle'; f.woke = false; to(f, 'about'); return true; }
  f.yaw = f.yawTo(tg); MIND[kind](f, dt, tg, d, w, Q); return true;
}
/* what it had in hand is let go of (struck down, lost its mark, gone) */
function drop(f) { const w = f.w; w.calling = null; if (of(f) === 'stone') for (const s of w.stones) if (s.at === 'fly') s.at = 'lie'; relight(f); }

const MIND = {
  // ---- fire
  fire(f, dt, tg, d, w, Q) {
    const p = f.pos;
    if (w.state === 'about') {
      circle(f, tg, Q.ring, d < Q.ring - 0.7 ? Q.flee : Q.pace, Q.up, dt);
      /* it burns what it goes over: a patch each step, never one laid under the feet of one who stands still */
      if (Math.hypot(p.x - w.lx, p.z - w.lz) > Q.step) { w.lx = p.x; w.lz = p.z; if (Math.hypot(p.x - tg.pos.x, p.z - tg.pos.z) > Q.r + 0.7) layFire(f, { x: p.x, z: p.z, y: p.y, r: Q.r, life: Q.life, quiet: true }).cards.renderOrder = 6; }
      w.crowd = d < Q.near ? w.crowd + dt : Math.max(0, w.crowd - dt * 0.5);
      if (w.crowd > Q.crowd) w.cool = Math.min(w.cool, 0);
      if (ready(f, tg, dt)) { w.crowd = 0; to(f, 'swell'); say('ws_swell', p, 1); }
    } else if (w.state === 'swell') {
      hold(f, Q.up, dt); if (w.st < Q.swell) return;
      stats.ring++; wave(f); const v = f.em.waves[f.em.waves.length - 1]; v.max = Q.out; v.v = Q.run; say('ws_boom', p, 0.8); over(f, 'spent', Q.spent);
    } else { hold(f, 0.02, dt); if (w.st > w.secs) { to(f, 'about'); cool(f, Q.cool); w.ang = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x); } }
  },
  // ---- water
  water(f, dt, tg, d, w, Q) {
    const p = f.pos;
    if (w.state === 'about') { f.armor = Q.hide; circle(f, tg, Q.ring, Q.pace, 0.02, dt); if (ready(f, tg, dt)) { if (d < 8 && clear(f, tg)) { to(f, 'gather'); say('ws_well', p, 1); } else { f.release(); w.cool = 0.4; } } }
    else if (w.state === 'gather') {
      f.armor = Q.drawn; hold(f, 0.05, dt); if (w.st < Q.gather - Q.lock || !w.dx && !w.dz) { const l = Math.hypot(tg.pos.x - p.x, tg.pos.z - p.z) || 1; w.dx = (tg.pos.x - p.x) / l; w.dz = (tg.pos.z - p.z) / l; }
      if (w.st >= Q.gather) { to(f, 'rush'); w.hit = new Set(); say('ws_wave', p, 1); }
    } else if (w.state === 'rush') {
      f.armor = Q.drawn; const v = Q.run * Math.min(1, w.st * 9) * (w.held ? 0.15 : 1); f.vel.x = w.dx * v; f.vel.z = w.dz * v; f.vel.y = (floor(f) + 0.02 - p.y) * 8;
      for (const o of targets(f)) {
        if (o.dead || o.zone !== f.zone || w.hit.has(o) || Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > Q.wide + o.radius * 0.6 || Math.abs(o.pos.y - p.y) > 1.3) continue; w.hit.add(o);
        const how = strike(f, o, WASH, { n: ++f.swingN, charge: 1 }, _b.set(o.pos.x, o.pos.y + 0.9, o.pos.z).clone(), p.x - w.dx, p.z - w.dz);
        if (how === 'hit') { stats.wash++; o.chill = G.t + Q.chill; } else if (how === 'block') { stats.turned++; w.held = true; }   /* it breaks on a guard */
      }
      if (w.st >= Q.secs || (w.held && w.st > 0.3)) { w.held = false; w.dx = w.dz = 0; over(f, 'flat', Q.flat); say('ws_plop', p, 0.8); }
    } else if (w.state === 'flat') { hold(f, -0.05, dt, 5); if (w.st > w.secs) { to(f, 'about'); cool(f, Q.cool); w.ang = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x); } }
    else { /* ice: it lies where it dropped until it thaws */ f.vel.x = damp(f.vel.x, 0, 5, dt); f.vel.z = damp(f.vel.z, 0, 5, dt); f.vel.y = Math.max(f.vel.y - 16 * dt, -9); if (w.st > Q.frozen) { to(f, 'about'); cool(f, Q.cool); say('ws_plop', p, 0.7); } }
  },
  // ---- stone
  stone(f, dt, tg, d, w, Q) {
    const p = f.pos;
    if (w.state === 'about') { f.armor = Q.hide; circle(f, tg, Q.ring, Q.pace, Q.up, dt); if (ready(f, tg, dt)) { if (clear(f, tg)) { to(f, 'wind'); say('ws_grind', p, 1); } else { f.release(); w.cool = 0.4; } } }
    else if (w.state === 'wind') { f.armor = Q.hide; hold(f, Q.up + 0.25, dt); if (w.st >= Q.wind) { to(f, 'throw'); w.gone = 0; w.next = 0; } }
    else if (w.state === 'throw') {
      f.armor = Q.hide * (1 - w.gone / STONES); hold(f, Q.up + 0.25, dt);
      if (tg.mode === 'hurt') w.next = Math.max(w.next, w.st + Q.beat);
      if (w.gone < STONES && w.st >= w.next) {
        const s = w.stones.filter((q) => q.at === 'round').sort((a, b) => a.p.distanceToSquared(tg.pos) - b.p.distanceToSquared(tg.pos))[0]; w.gone++; w.next = w.st + Q.each;
        if (s) { const t = s.p.distanceTo(tg.pos) / Q.speed, k = w.gone % 3 === 0 ? 0.8 : 0.25; /* every third is sent where one is going */ _a.set(tg.pos.x + tg.vel.x * t * k, tg.pos.y + 0.95, tg.pos.z + tg.vel.z * t * k); s.v.copy(_a).sub(s.p).normalize().multiplyScalar(Q.speed); s.v.y += 3 * t; s.at = 'fly'; s.t = 0; s.n = ++f.swingN; say('ws_sling', s.p, 0.8); }   /* (each a guard's or a roll's to answer; aimed at the mark and not the ground) */
      }
      if (w.gone >= STONES && w.st > w.next) { over(f, 'bare', Q.bare); }
    } else if (w.state === 'bare') {
      /* with nothing about it, it backs off, no faster than a walk */
      const l = d || 1; fly(f, p.x + (p.x - tg.pos.x) / l * 4, floor(f) + 0.3, p.z + (p.z - tg.pos.z) / l * 4, d < 5 ? Q.flee : 0.5, dt); if (w.st > w.secs) { to(f, 'call'); say('ws_grind', p, 0.8); }
    } else { hold(f, 0.3, dt); for (const s of w.stones) if (s.at === 'lie') s.at = 'back'; if (w.st > Q.call) { for (const s of w.stones) s.at = 'round'; to(f, 'about'); cool(f, Q.cool); w.ang = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x); } }
  },
  // ---- shadow
  shadow(f, dt, tg, d, w, Q) {
    const p = f.pos, yaw = gaze(tg), o = off(tg, p.x, p.z), held = lightAt(f), carried = tg === G.player && G.fx && G.fx.fires.some((q) => q.torch) && d < 7; douse(f, Q);
    w.shown = Math.max(0.0, held);
    if (w.state === 'about') {
      /* round to the back of where the mark looks, by the side it is on already; one it can be seen by goes slower in a carried light */
      const want = Math.atan2(Math.cos(yaw), Math.sin(yaw)), now = Math.atan2(p.z - tg.pos.z, p.x - tg.pos.x), pace = carried && o < 0.9 ? Q.lit : Q.pace, dA = clamp(angDelta(now, want), -pace / Math.max(d, 2) * 0.5, pace / Math.max(d, 2) * 0.5), r = Q.back;
      fly(f, tg.pos.x + Math.cos(now + dA) * r, floor(f) + Q.up, tg.pos.z + Math.sin(now + dA) * r, pace, dt, 5); w.cool -= o < 1.2 ? 0 : dt;
      /* kept in view it does not hang there to be stared at: it closes up, and opens again at the back. Not out of a light, though: a torch in the hand holds it where it is */
      w.watched = o < 1.1 && d < 9 ? (w.watched || 0) + dt : 0; if (w.watched > Q.held && held < 0.25 && !carried) { to(f, 'slip'); w.did = false; say('ws_shy', p, 0.7); if (G.player.target === f) G.player.target = null; return; }
      if (w.cool <= 0 && o > 1.9 && d < Q.back + 2 && !tg.down && !tg.floored) { if (f.token()) { to(f, 'breath'); say('ws_breath', p, 1); } else w.cool = 0.3; }
    } else if (w.state === 'breath') {
      const l = d || 1; fly(f, tg.pos.x + (p.x - tg.pos.x) / l * Q.near, floor(f) + 0.45, tg.pos.z + (p.z - tg.pos.z) / l * Q.near, 4.5, dt, 6);
      if (w.st > 0.2 && o < Q.look) { stats.seen++; say('ws_shy', p, 1); over(f, 'shy', Q.shy); return; }   /* turned to: it cannot bear it */
      if (w.st >= Q.breath) { to(f, 'close'); w.dx = -(p.x - tg.pos.x) / l; w.dz = -(p.z - tg.pos.z) / l; w.did = false; }
    } else if (w.state === 'close') {
      f.vel.x = w.dx * 9; f.vel.z = w.dz * 9; f.vel.y = (floor(f) + 0.25 - p.y) * 6;
      if (!w.did && w.st > 0.12) for (const q of targets(f)) {
        if (q.dead || q.zone !== f.zone || f.dist(q) > 1.15 + q.radius * 0.5 || Math.abs(q.pos.y - p.y) > 1.6) continue; w.did = true;
        if (strike(f, q, CLOAK, { n: ++f.swingN, charge: 1 }, _b.set(q.pos.x, q.pos.y + 1.1, q.pos.z).clone(), p.x - w.dx, p.z - w.dz) === 'hit') { stats.cloak++; say('ws_close', p, 1); if (q === G.player) { Veil.dark = G.t + Q.dark; Veil.d0 = G.t; if (carried) G.torch = Veil.torch = { zone: f.zone, out: true, until: G.t + Q.torch }; } }
      }
      if (w.st > Q.leap) over(f, 'away', 1.3);
    } else if (w.state === 'slip') {
      hold(f, Q.up, dt, 9); if (!w.did && w.st > Q.slip * 0.5) { w.did = true; const x = tg.pos.x + Math.sin(yaw) * Q.back * 0.8, z = tg.pos.z + Math.cos(yaw) * Q.back * 0.8, y = floor(f, x, z); if (Math.abs(y - tg.pos.y) < 2 && Zones[f.zone].sight(tg.pos.x, tg.pos.y + 1.2, tg.pos.z, x, y + 1.2, z)) { p.set(x, y + Q.up, z); f.vel.set(0, 0, 0); stats.slip++; } }
      if (w.st > Q.slip) { to(f, 'about'); w.watched = 0; w.cool = Math.min(w.cool, 0.5); }
    } else if (w.state === 'shy') { hold(f, 0.35, dt); if (w.st > w.secs) { to(f, 'about'); cool(f, Q.cool); } }
    else { const l = d || 1; fly(f, p.x + (p.x - tg.pos.x) / l * 4, floor(f) + Q.up, p.z + (p.z - tg.pos.z) / l * 4, 4, dt); if (w.st > w.secs) { to(f, 'about'); cool(f, Q.cool); } }
  },
  // ---- light
  light(f, dt, tg, d, w, Q) {
    const p = f.pos; const dead = corpses(f);
    if (w.state === 'about') {
      if (dead) { to(f, 'go'); w.calling = dead; return; }
      /* it keeps before one who looks about, so that it is found; and over a sword's reach */
      const a = Math.atan2(-Math.cos(gaze(tg)), -Math.sin(gaze(tg))) + 0.45 * w.dir; w.ang += clamp(angDelta(w.ang, a), -0.7 * dt, 0.7 * dt);
      fly(f, tg.pos.x + Math.cos(w.ang) * Q.ring, floor(f) + Q.up + Math.sin(w.t * 1.7) * 0.12, tg.pos.z + Math.sin(w.ang) * Q.ring, d < Q.ring - 1 ? Q.flee : Q.pace, dt);
      if (ready(f, tg, dt)) { if (d < Q.reach && clear(f, tg)) { to(f, 'draw'); say('ws_draw', p, 1); } else { f.release(); w.cool = 0.4; } }
    } else if (w.state === 'draw') {
      hold(f, Q.up, dt); if (w.st < Q.draw) return; const lookd = off(tg, p.x, p.z) < Q.look; stats.flash++; say('ws_flash', p, 1); w.lit = 1;
      if (G.fx) { G.fx.burst(_a.set(p.x, p.y + GW.high, p.z), [2.4, 2.1, 1.5], 40, 9, 0.05); }
      if (d < Q.reach && lookd && clear(f, tg)) { const how = strike(f, tg, FLASH, { n: ++f.swingN, charge: 1 }, _b.set(tg.pos.x, tg.pos.y + 1.5, tg.pos.z).clone(), p.x, p.z); if (how === 'hit') { if (tg === G.player) { Veil.white = G.t + Q.white; Veil.w0 = G.t; G.player.target = null; } } else stats.away++; } else stats.away++;
      w.dir = -w.dir; over(f, 'spent', Q.spent);
    } else if (w.state === 'go' || w.state === 'raise') {
      const c = w.calling; if (!c || !c.dead || c.gone) { w.calling = null; f.release(); to(f, 'about'); cool(f, Q.cool); return; }
      /* it is the one to deal with first, and it can be: it hangs low, and any blow puts it off */
      const l = fly(f, c.pos.x, floor(f) + Q.low, c.pos.z, w.state === 'go' ? 5.5 : 1.5, dt); if (w.state === 'go') { if (l < 0.5) { to(f, 'raise'); say('ws_call', p, 1); } } else if (w.st >= Q.raise) { raise(c); w.calling = null; to(f, 'about'); cool(f, Q.cool); }
    } else { hold(f, 0.02, dt); if (w.st > w.secs) { to(f, 'about'); cool(f, Q.cool); } }
  },
};

// ---- the dead it gets up
/* the nearest one lying near it that it may raise; and while it is by, those keep */
function corpses(f) { let best = null, b = GW.light.dead; for (const o of G.foes) { if (o.type !== 'dead' || !o.dead || o.gone || o.zone !== f.zone) continue; const l = f.dist(o); if (l < GW.light.dead * 1.6) o.deadT = Math.min(o.deadT, 3); if (o.sink > 0.05 || o.deadT < 1.2 || l > b) continue; b = l; best = o; } return best; }
function raise(o) {
  stats.raised++; delete S.w.dead[o.id]; o.dead = false; o.hp = Math.round(o.hpMax * GW.light.life); o.post = 0; o.deadT = 0; o.u = 0; o.act = null; o.vel.set(0, 0, 0); o.ai = 'idle'; o.woke = true; o.cool = 1; o.mode = 'stagger'; o.mt = 1.2; o.riposted = false; o.sink = 0;
  if (o.anim.rag) { o.anim.rag = null; o.anim.lastMode = null; o.anim.started = false; }
  if (!o.risen) { o.risen = true; o.onDie = (from, kx, kz) => { /* it was paid for the first time */ o.release(); o.dead = true; o.mode = 'dead'; o.act = null; o.hp = 0; o.block = false; o.u = 0; o.deadT = 0; o.fallDir = o.fx * kx + o.fz * kz < 0 ? 1 : -1; o.vel.x = kx * 2.5; o.vel.z = kz * 2.5; Shots.back(o); S.w.dead[o.id] = true; say('undead_groan', o.pos); if (G.player.target === o) G.player.target = null; }; }
  say('undead_groan', o.pos, 1); o.aggro(true); if (G.fx) for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = Math.random() * 0.8; G.fx.glow.emit(o.pos.x + Math.cos(a) * r, o.pos.y + 0.1, o.pos.z + Math.sin(a) * r, 0, 1 + Math.random() * 1.6, 0, 0.8, 0.05, 2, 1.7, 1.1, 1, 0, 0.5); }
}

// ---- the lamps it puts out: the world's fires near it, but for one that is carried. Lit again when it has gone or is dead
function douse(f, Q) {
  const w = f.w, F = G.fx && G.fx.fires; if (!F) return;
  for (let i = F.length - 1; i >= 0; i--) { const q = F[i]; if (q.torch || q.ring || q.zone !== f.zone || Math.hypot(q.x - f.pos.x, q.z - f.pos.z) > Q.douse) continue; F.splice(i, 1); w.out.push(q); say('ws_snuff', _a.set(q.x, q.y, q.z), 0.7); for (let k = 0; k < 10; k++) G.fx.soft.emit(q.x + n1(0.1), q.y + 0.1, q.z + n1(0.1), n1(0.2), 0.6 + Math.random() * 0.5, n1(0.2), 1.6, 0.16, 0.25, 0.25, 0.27, 0.5, 0, 0.6, 0.3); }
  for (let i = w.out.length - 1; i >= 0; i--) { const q = w.out[i]; if (Math.hypot(q.x - f.pos.x, q.z - f.pos.z) > Q.douse * 2.6) { w.out.splice(i, 1); F.push(q); } }
}
function relight(f) { const w = f.w; if (w.out && w.out.length && G.fx) { G.fx.fires.push(...w.out); w.out.length = 0; } }

// ---- what is laid on the player's view, and the torch it put out: read off the clock, so that it ends whoever is dead
export const Veil = { white: -9, w0: -9, dark: -9, d0: -9, torch: null };
function view() {
  const p = G.player, t = G.t, up = (t0, s) => clamp((t - t0) / s, 0, 1), live = p && !p.dead && t >= Veil.w0 - 0.01 && t >= Veil.d0 - 0.01;
  veil('white', live && t < Veil.white ? 0.93 * up(Veil.w0, 0.16) * Math.min(1, (Veil.white - t) / 1.1) : 0);
  veil('dark', live && t < Veil.dark ? 0.9 * up(Veil.d0, 0.3) * Math.min(1, (Veil.dark - t) / 1.0) : 0);
  const T = Veil.torch; if (T && (t > T.until || T.until - t > 60 || (p && p.dead))) { if (G.torch === T) G.torch = null; Veil.torch = null; }
}

// ---- its body, set from its state each frame
class Look {
  constructor(f, r) { this.f = f; this.rig = f.rig; this.t = r() * 9; this.kick = 0; this.k = {}; this.roll = 0; this.dir = new V3(0, 0, -1); this.spin = 0; this.ang = r() * 40; }
  flinch() { this.kick = 1; }
  head(o) { return o.set(this.f.pos.x, this.f.pos.y + GW.high, this.f.pos.z); }
  hand(sd, o) { return this.head(o); }
  to(q, sp, dt) { for (const n in q) this.k[n] = this.k[n] === undefined ? q[n] : damp(this.k[n], q[n], sp, dt); return this.k; }
  update(dt) {
    const f = this.f, w = f.w, kind = of(f), st = f.dead ? 'dead' : f.ai === 'fight' ? w.state : 'rest'; this.t += dt; this.kick = Math.max(0, this.kick - dt * 4); tickLooks(G.t); view(f);
    const root = this.rig.root; this.head(root.position); root.updateMatrixWorld(true);
    if (f.dead) { this.gone(dt); return; }
    this[kind](dt, st, w, GW[kind]);
    const l = w.lamp, c = root.position; if (l) { l.x = c.x; l.y = c.y - 0.2; l.z = c.z; l.zone = f.zone; }
  }
  gone(dt) { const f = this.f, w = f.w; if (of(f) === 'fire') burn(f, dt, true); if (of(f) === 'stone') this.rocks(dt, 'dead', w, GW.stone); shine(f, false); if (f.deadT > 2.4 && !(f.em && (f.em.fires.length || f.em.waves.length))) f.gone = true; }
  fire(dt, st, w, Q) {
    const g = st === 'swell' ? clamp(w.st / Q.swell, 0, 1) : 0, low = st === 'spent' || st === 'reel', r = this.rig;
    const k = this.to(low ? { s: 0.5, k: 0.55, hot: 0, tall: 0.55, h: 0.5 } : st === 'swell' ? { s: 1 + 0.6 * g, k: 1, hot: 0.1 + 0.55 * g, tall: 0.6, h: 1 + g } : { s: 0.95, k: 1, hot: 0, tall: 1, h: 0.8 }, st === 'swell' ? 12 : 7, dt), shake = st === 'swell' ? 0.05 * g * Math.sin(this.t * 60) : 0;
    r.flame.u.uS.value = (k.s + shake) * (1 + 0.3 * this.kick); r.flame.u.uK.value = k.k; r.flame.u.uHot.value = k.hot; r.flame.u.uTall.value = k.tall; r.flame.u.uV.value.copy(this.f.vel);
    r.heart.position.y = -0.1 * k.s; r.heart.u.uR.value = 0.5 * k.s * k.h; r.heart.u.uK.value = 0.55 + 0.45 * k.h;
    for (let i = 0; i < 7; i++) { const a = this.t * (0.7 + 0.5 * g) + i * 2.4, d = i ? (0.1 + 0.012 * i) * k.s * (1 + 0.35 * g) : 0;   /* one clump, never two of anything side by side: two coals in a flame are eyes */ _e.set(this.t * 0.6 + i, i * 2, this.t * 0.4); r.coals.setMatrixAt(i, _m.compose(_a.set(Math.cos(a) * d, -0.16 * k.s + 0.06 * Math.sin(i * 2.4 + this.t), Math.sin(a) * d), _q.setFromEuler(_e), _s.setScalar((i ? 0.045 + 0.014 * (i % 3) : 0.115) * (0.7 + 0.3 * k.s) * (1 - g) + 1e-4))); } r.coals.instanceMatrix.needsUpdate = true;
    w.lamp.r = 0.16 + 0.12 * k.s * k.h; if (G.noDraw || !G.fx || dt <= 0) return; const c = r.root.position;
    if (low ? Math.random() < dt * 14 : false) G.fx.soft.emit(c.x + n1(0.12), c.y + 0.1, c.z + n1(0.12), n1(0.15), 0.7, n1(0.15), 1.8, 0.14, 0.16, 0.15, 0.15, 0.5, 0, 0.5, 0.35);
    if (Math.random() < dt * (low ? 4 : 16 + 60 * g)) { const a = Math.random() * TAU, d = g ? 1.4 : 0.2; G.fx.glow.emit(c.x + Math.cos(a) * d, c.y + n1(0.2), c.z + Math.sin(a) * d, g ? -Math.cos(a) * 2.4 : n1(0.5), g ? 0.4 : 1.2 + Math.random(), g ? -Math.sin(a) * 2.4 : n1(0.5), 0.6 + Math.random() * 0.5, 0.035, 2.8, 1.1, 0.25, 1, -0.3, 0.4); }
  }
  water(dt, st, w, Q) {
    const r = this.rig, u = r.globe.u, ice = st === 'ice', g = st === 'gather' ? clamp(w.st / Q.gather, 0, 1) : 0, v = this.f.vel, sp = Math.hypot(v.x, v.z);
    const k = this.to(st === 'gather' ? { s: 0.5, tall: 1 + 0.95 * g, w: 0.6 + 3 * g, h: 0.9 + 1.2 * g } : st === 'rush' ? { s: 0.66, tall: 1.35, w: 3, h: 1.4 } : st === 'flat' || st === 'reel' ? { s: 0.56, tall: 0.34, w: 0.7, h: 0.4 } : { s: 0.53, tall: 0.96, w: 1, h: 1 }, st === 'rush' ? 16 : 8, dt);
    if (sp > 0.3) { this.dir.set(v.x / sp, 0, v.z / sp); this.roll += sp / 0.55 * dt; }
    u.uS.value = k.s; u.uTall.value = k.tall + 0.35 * this.kick * Math.sin(this.t * 24); u.uW.value = k.w + 3 * this.kick; u.uRoll.value = this.roll; u.uDir.value.copy(this.dir); u.uHeart.value = k.h;
    const sun = U.uSunColor.value, sky = U.uSkyColor.value; u.uLit.value.set(0.2 * sun.r + sky.r + 0.05, 0.2 * sun.g + sky.g + 0.06, 0.2 * sun.b + sky.b + 0.07); for (const n of ['x', 'y', 'z']) u.uLit.value[n] = Math.min(u.uLit.value[n], 1.1);
    r.ice.visible = ice; r.globe.visible = !ice; if (ice) { const q = Math.min(1, w.st * 6), sh = w.st > Q.frozen - 0.7 ? 0.02 * Math.sin(this.t * 70) : 0; r.ice.scale.setScalar(0.55 * (0.5 + 0.5 * q)); r.ice.position.set(sh, -0.08, 0); r.ice.rotation.set(0.4, this.ang, 0.3); }
    w.lamp.r = ice ? 0.06 : 0.14 * k.h; if (G.noDraw || !G.fx || dt <= 0 || ice) return; const c = r.root.position, F = G.fx.soft, y = this.f.pos.y + 0.05;
    if (st === 'rush') for (let i = 0; i < 4; i++) F.emit(c.x + n1(0.5), y + Math.random() * 0.7, c.z + n1(0.5), v.x * 0.3 + n1(1.4), 1 + Math.random() * 2, v.z * 0.3 + n1(1.4), 0.5, 0.05, 0.75, 0.9, 0.95, 0.7, 9, 0.6, 0.06);
    else if (Math.random() < dt * 9) F.emit(c.x + n1(0.35), c.y - 0.35, c.z + n1(0.35), 0, -0.4, 0, 0.45, 0.03, 0.7, 0.88, 0.95, 0.8, 9, 0.2);
    if (st === 'gather' && Math.random() < dt * 50) { const a = Math.random() * TAU; F.emit(c.x + Math.cos(a) * 1.3, y, c.z + Math.sin(a) * 1.3, -Math.cos(a) * 2.4, 0.5, -Math.sin(a) * 2.4, 0.5, 0.04, 0.7, 0.88, 0.95, 0.7, 0, 0.2); }
  }
  stone(dt, st, w, Q) { this.rocks(dt, st, w, Q); }
  rocks(dt, st, w, Q) {
    const r = this.rig, f = this.f, c = r.root.position, g = st === 'wind' ? clamp(w.st / Q.wind, 0, 1) : st === 'throw' ? 1 : 0, Z = Zones[f.zone]; this.ang += dt * (1.1 + 6 * g); const still = !w.set; w.set = true;
    const bare = st === 'bare' || st === 'call' || st === 'reel', k = this.to(bare ? { h: 0.5, r: 0.24 } : { h: 0.8 + 0.9 * g, r: 0.3 + 0.12 * g }, 7, dt), tg = G.player; r.heart.u.uR.value = k.r * 1.25; r.heart.u.uK.value = st === 'dead' ? 0 : k.h * (0.94 + 0.06 * Math.sin(this.t * 6));
    w.stones.forEach((s, i) => {
      if (s.at === 'round') {
        /* round it in two rings aslant to each other; winding up, they draw into one level ring that stands wide */
        const a = this.ang * (i % 2 ? -1 : 1) * (1 - g) + this.ang * g + i / STONES * TAU, tilt = (i % 2 ? 0.8 : -0.6) * (1 - g), d = 0.52 + 0.06 * (i % 3) + 0.34 * g; _a.set(Math.cos(a) * d, Math.sin(a) * d * Math.sin(tilt) + 0.05 * Math.sin(this.t * 2 + i), Math.sin(a) * d * Math.cos(tilt)).add(c); s.p.lerp(_a, still ? 1 : 1 - Math.exp(-14 * dt)); s.a += dt * (1 + 5 * g);
      } else if (s.at === 'fly') {
        s.t += dt; s.v.y -= 6 * dt; s.p.addScaledVector(s.v, dt); s.a += dt * 14; const y = Z.groundAt(s.p.x, s.p.z, s.p.y + 0.6) + 0.12;
        if (!f.dead) for (const o of targets(f)) { if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z) > o.radius + 0.16 || s.p.y < o.pos.y || s.p.y > o.pos.y + o.height) continue; const how = strike(f, o, SHARD, { n: s.n, charge: 1 }, s.p.clone(), s.p.x - s.v.x, s.p.z - s.v.z); if (how === 'dodge') continue; if (how === 'hit') stats.shard++; else stats.turned++; s.v.set(-s.v.x * 0.12 + n1(1), 2, -s.v.z * 0.12 + n1(1)); s.at = 'fall'; say('ws_clack', s.p, 0.8); break; }
        if (s.at === 'fly' && (s.p.y <= y || s.t > 2.5 || Z.blocked(s.p.x, s.p.y, s.p.z, 0.08))) { s.at = 'fall'; s.v.multiplyScalar(0.18); s.v.y = 1.6; say('ws_clack', s.p, 0.6); if (G.fx) G.fx.dust(s.p, 3); }
      } else if (s.at === 'fall' || s.at === 'lie') { s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); const y = Z.groundAt(s.p.x, s.p.z, s.p.y + 0.6) + 0.1; if (s.p.y < y) { s.p.y = y; s.v.multiplyScalar(0.2); s.v.y = 0; s.at = 'lie'; } else s.a += dt * 6; }
      else { /* called: over the ground to it, and up */ _a.copy(c).sub(s.p); const l = _a.length(); s.p.addScaledVector(_a, Math.min(1, dt * (2 + 9 * w.st) / Math.max(l, 0.4))); s.a += dt * 9; if (G.fx && !G.noDraw && Math.random() < dt * 12) G.fx.dust(_b.set(s.p.x, Z.groundAt(s.p.x, s.p.z, s.p.y + 0.5), s.p.z), 1); }
      _e.set(s.a, i, s.a * 0.7); r.big.setMatrixAt(i, _m.compose(_a.copy(s.p).sub(c), _q.setFromEuler(_e), _s.setScalar(s.size))); }); r.big.instanceMatrix.needsUpdate = true;
    const thin = st === 'dead' ? 0 : bare ? 0.35 : 1; for (let i = 0; i < PEBBLES; i++) { const a = this.ang * (0.8 + (i % 4) * 0.25) + i * 2.4, y = Math.sin(i * 1.7 + this.t * 1.1), d = (0.34 + 0.06 * (i % 5) + 0.28 * g) * (bare ? 0.7 : 1); _e.set(a * 2, i, 0); r.bits.setMatrixAt(i, _m.compose(_a.set(Math.cos(a) * d, y * 0.34 * (1 - 0.6 * g), Math.sin(a) * d), _q.setFromEuler(_e), _s.setScalar((0.035 + 0.02 * (i % 3)) * thin + 1e-4))); } r.bits.instanceMatrix.needsUpdate = true;
    if (w.lamp) w.lamp.r = 0.13 * k.h; if (tg && !G.noDraw && G.fx && dt > 0 && st !== 'dead' && Math.random() < dt * (3 + 24 * g)) G.fx.soft.emit(c.x + n1(0.5), c.y - 0.3, c.z + n1(0.5), n1(0.3), -0.5, n1(0.3), 0.9, 0.07, 0.6, 0.56, 0.47, 0.5, 2, 0.6, 0.12);
  }
  shadow(dt, st, w, Q) {
    const r = this.rig, u = r.disc.u, f = this.f, tg = G.player, g = st === 'breath' ? clamp(w.st / Q.breath, 0, 1) : st === 'close' ? 1 : 0, lit = st === 'rest' ? lightAt(f) : w.shown || 0;
    /* seen as well as it is lit: by day, by a lamp or a torch, or by a weapon a school has lit; and when it shrinks from a look */
    const by = Math.max(lit, G.schools && S.c.schools && tg && f.dist(tg) < 7 ? 0.8 : 0), k = this.to({ s: st === 'slip' ? (w.did ? 0.5 : 0.01) : st === 'shy' || st === 'reel' ? 0.34 : 0.5 + 0.16 * g, see: clamp(0.22 + 0.55 * g + by * 1.4 + (st === 'shy' || st === 'reel' ? 0.8 : 0), 0, 1), open: g * g, rim: st === 'shy' || st === 'reel' ? 1.5 : 0.12 + by * 1.1 + 0.25 * g }, st === 'close' ? 20 : st === 'slip' ? 11 : 6, dt);
    u.uS.value = k.s * (1 + 0.25 * this.kick); u.uSee.value = k.see; u.uOpen.value = k.open; u.uRim.value = k.rim; r.rags.u.uV.value.copy(f.vel);
    if (tg) { _a.set(tg.pos.x - f.pos.x, 0, tg.pos.z - f.pos.z); if (_a.lengthSq() > 0.01) this.dir.lerp(_a.normalize(), 1 - Math.exp(-8 * dt)).normalize(); } r.rags.u.uDir.value.copy(this.dir);
    if (G.noDraw || !G.fx || dt <= 0) return; if (Math.random() < dt * 9 * k.see) { const c = r.root.position, a = Math.random() * TAU; G.fx.soft.emit(c.x + Math.cos(a) * 0.6, c.y + n1(0.5), c.z + Math.sin(a) * 0.6, -Math.cos(a) * 0.5, -0.1, -Math.sin(a) * 0.5, 1.1, 0.12, 0.01, 0.01, 0.02, 0.5, 0, 0.3, -0.06); }
  }
  light(dt, st, w, Q) {
    const r = this.rig, g = st === 'draw' ? clamp(w.st / Q.draw, 0, 1) : 0, low = st === 'spent' || st === 'reel', call = st === 'raise'; w.lit = Math.max(0, (w.lit || 0) - dt * 2.2);
    const k = this.to(low ? { len: 0.3, k: 0.3, h: 0.22, hr: 0.6, hs: 1 } : st === 'draw' ? { len: 1 - 0.93 * g, k: 1 + 0.6 * g, h: 0.26 + 0.12 * g, hr: 1 + 6 * g, hs: 1 - 0.72 * g } : call ? { len: 1.15, k: 1.2, h: 0.4, hr: 3, hs: 1.25 } : { len: 1, k: 0.85, h: 0.32, hr: 1, hs: 1 }, 9, dt);
    this.spin += dt * k.hr; r.rays.u.uLen.value = k.len * 0.92 + w.lit * 3 - 0.2 * this.kick; r.rays.u.uK.value = k.k + w.lit * 2; r.rays.u.uSpin.value = this.spin * 0.35; r.rays.u.uJit.value = g; r.heart.u.uR.value = k.h + w.lit * 2.2; r.heart.u.uK.value = (low ? 0.4 : 0.9) + 0.5 * g + w.lit;
    r.hoops[0].rotation.set(this.spin * 0.9, this.spin * 0.6, 0); r.hoops[1].rotation.set(0.9 - this.spin * 0.5, 0.3, this.spin * 0.8); for (const h of r.hoops) { h.scale.setScalar(k.hs); h.material.opacity = low ? 0.3 : 0.85; }
    const b = r.beam, c = r.root.position; b.visible = call; if (call) { const y = this.f.pos.y - Q.low, h = Math.max(0.2, c.y - y); b.scale.set(1.2, h, 1.2); b.position.set(0, -h / 2, 0); b.material.uniforms.uK.value = Math.min(1, w.st * 1.2) * 1.2; }
    w.lamp.r = (low ? 0.08 : 0.26) + 0.3 * g + w.lit * 3; if (G.noDraw || !G.fx || dt <= 0) return;
    if (g && Math.random() < dt * 70) { const a = Math.random() * TAU, q = n1(1), d = 1.8; _a.set(Math.cos(a) * Math.sqrt(1 - q * q), q, Math.sin(a) * Math.sqrt(1 - q * q)); G.fx.glow.emit(c.x + _a.x * d, c.y + _a.y * d, c.z + _a.z * d, -_a.x * 3.6, -_a.y * 3.6, -_a.z * 3.6, 0.48, 0.035, 2, 1.7, 1.1, 1, 0, 0); }
    else if (Math.random() < dt * 5) G.fx.glow.emit(c.x + n1(0.6), c.y + n1(0.5), c.z + n1(0.6), n1(0.1), -0.15, n1(0.1), 1.4, 0.03, 1.8, 1.5, 0.9, 1, 0, 0);
  }
}
/* what it lights about it after dark: one of the lights that are no fire (world/cavedark.js), but for the fire wisp, which is one */
const HUE = { fire: [1.0, 0.5, 0.18], water: [0.3, 0.85, 0.95], stone: [0.85, 0.9, 0.45], light: [1.0, 0.9, 0.66] };
function shine(f, on) { const l = f.w.lamp, A = of(f) === 'fire' ? G.fx && G.fx.fires : GLOWS; if (!l || !A) return; const i = A.indexOf(l); if (on && i < 0) A.push(l); else if (!on && i >= 0) A.splice(i, 1); }

// ---- onto a foe just made (actors/foes.js calls a kind's own `attach`)
const MAKE = { fire: buildFire, water: buildWater, stone: buildStone, shadow: buildShadow, light: buildLight };
function attach(f, T) {
  const kind = of(f), strong = (d, a) => !!(d.big || d.heavy || d.crit || d.burst);
  f.w = { state: 'about', st: 0, t: T() * 9, n: 0, cool: 1, hum: T() * 2.5, ang: T() * TAU, dir: T() < 0.5 ? -1 : 1, crowd: 0, lx: f.pos.x, lz: f.pos.z, dx: 0, dz: 0, secs: 1, hit: new Set(), out: [], calling: null, lamp: HUE[kind] ? { x: f.pos.x, y: 0, z: f.pos.z, r: 0.5, zone: f.zone, color: HUE[kind], glow: true, ring: kind === 'fire', dark: 0, reach: 13 } : null };
  if (kind === 'fire') f.em = { fires: [], shots: [], waves: [], burn: new Map(), n: 0, phase2: false, kindled: false };
  f.rig = MAKE[kind](); f.anim = new Look(f, T); f.heavies = false; f.grounded = false; f.shove = () => {};
  if (kind === 'stone') f.w.stones = Array.from({ length: STONES }, (_, i) => ({ at: 'round', p: new V3(), v: new V3(), a: i * 1.7, t: 0, n: 0, size: 0.17 + 0.025 * ((i * 3) % 5) }));
  f.pos.y = Zones[f.zone].groundAt(f.pos.x, f.pos.z, f.homeY === undefined ? 1e9 : f.homeY + 1) + 0.4; shine(f, true);
  f.physics = (dt) => {
    if (f.dead) return; const p = f.pos, Z = Zones[f.zone]; p.x += f.vel.x * dt; p.y += f.vel.y * dt; p.z += f.vel.z * dt; f.wet = 0; f.grounded = false; Z.resolve(p, 0.4, p.y + 0.1, 0.9);
    const y = Z.groundAt(p.x, p.z, p.y + 0.8); if (p.y < y - 0.05) p.y = y - 0.05;
  };
  /* struck: what that does is the whole of what each one is */
  const hurt = f.onHurt.bind(f), end = (from, kx, kz) => { f.hp = 0; f.onDie(from, kx, kz); };
  f.onHurt = (from, def, kx, kz) => {
    const w = f.w, st = w.state, Q = GW[kind], p = f.pos, c = _a.set(p.x, p.y + GW.high, p.z).clone(); hurt(from, def, kx, kz); f.mode = 'move'; const push = kind === 'water' ? 1.6 : 2.6; f.vel.x = kx * push; f.vel.z = kz * push;
    if (kind === 'fire' && st === 'swell') {
      if (w.st < Q.grace) { say('ws_snuff', p, 1); over(f, 'spent', Q.spent * 0.7); return; }   /* caught as it began: put out */
      stats.burst++; say('ws_boom', p, 1); G.cam?.shake(0.4); if (G.fx) { G.fx.burst(c, [2.8, 1.1, 0.25], 70, 9, 0.12); G.fx.burst(c, [3, 1.9, 0.7], 30, 5, 0.16); }
      const n = ++f.swingN; for (const o of targets(f)) if (!o.dead && o.zone === f.zone && f.dist(o) < Q.burst + o.radius * 0.5 && Math.abs(o.pos.y - p.y) < 2.4) strike(f, o, BURST, { n, charge: 1 }, o.centre(new V3()), p.x, p.z); end(from, kx, kz);
    } else if (kind === 'water') {
      if (st === 'ice') { stats.broke++; say('ice_break', p, 1); if (G.fx) for (let i = 0; i < 40; i++) G.fx.soft.emit(c.x + n1(0.3), c.y + n1(0.3), c.z + n1(0.3), kx * 3 + n1(3.4), 1 + Math.random() * 3.4, kz * 3 + n1(3.4), 0.9, 0.045 + Math.random() * 0.06, 0.72, 0.9, 1.0, 0.95, 9, 0.4); end(from, kx, kz); return; }
      if (st === 'gather' && strong(def)) { stats.froze++; f.release(); w.dx = w.dz = 0; f.vel.x = f.vel.z = 0; to(f, 'ice'); say('ice_form', p, 1); if (G.fx) G.fx.burst(c, [0.9, 1.6, 2.0], 26, 3, 0.05); return; }
      say('ws_plop', p, 0.9);
    } else if (kind === 'stone' && f.armor > 0.4) { say('ws_clack', c, 1); if (G.fx) G.fx.spark(c, 'block', 8); if (strong(def) && st === 'about') w.cool = Math.min(w.cool, 0.2); }
    else if (kind === 'shadow' && (st === 'breath' || st === 'close')) { say('ws_shy', p, 1); over(f, 'shy', Q.shy); }
    else if (kind === 'light' && (st === 'draw' || st === 'go' || st === 'raise')) { stats.stopped++; w.calling = null; say('ws_shy', p, 0.8); over(f, 'spent', Q.spent); }
  };
  const stop = () => { f.release(); drop(f); shine(f, false); if (Veil.torch) Veil.torch.until = Math.min(Veil.torch.until, G.t + 1); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => {
    if (f.dead) return; stop(); const c = _a.set(f.pos.x, f.pos.y + GW.high, f.pos.z), S_ = G.fx && G.fx.soft; if (kind === 'stone') for (const s of f.w.stones) { if (s.at === 'round') s.v.set(n1(2), 1 + Math.random() * 2, n1(2)); s.at = 'fall'; }
    if (S_ && !G.noDraw) { const C = { fire: [0.2, 0.18, 0.17], water: [0.65, 0.88, 0.95], stone: [0.6, 0.56, 0.47], shadow: [0.01, 0.01, 0.02], light: [0.95, 0.9, 0.75] }[kind]; for (let i = 0; i < 34; i++) S_.emit(c.x + n1(0.3), c.y + n1(0.3), c.z + n1(0.3), n1(2.2), kind === 'water' ? 1.5 + Math.random() * 2 : 0.4 + Math.random(), n1(2.2), 0.9 + Math.random() * 0.6, kind === 'water' ? 0.05 : 0.18, C[0], C[1], C[2], 0.7, kind === 'water' ? 9 : 0, 1.4, kind === 'water' ? 0 : 0.3); }
    if (G.fx && kind === 'light') G.fx.burst(c, [2.4, 2.1, 1.5], 40, 5, 0.05); for (const m of f.rig.parts) if (m !== f.rig.big) m.visible = false; die(from, kx, kz);
  };
  const reset = f.reset.bind(f); f.reset = () => { stop(); if (f.em) clearFires(f); reset(); Object.assign(f.w, { state: 'about', st: 0, cool: 1, crowd: 0, held: false }); if (f.w.stones) for (const s of f.w.stones) s.at = 'round'; shine(f, true); };
  const dispose = f.dispose.bind(f); f.dispose = () => { stop(); if (f.em) clearFires(f); f.rig.drop(); dispose(); };
}

// ---- the two test links: the five in a ring about one place, each with what it needs to be itself; and the dead with a light over them
const add = (o) => { const f = new Foe(o); G.foes.push(f); G.actors.push(f); return f; };
export const RING_R = 24, ORDER = ['fire', 'water', 'stone', 'shadow', 'light'];
/* where each stands: the first straight ahead of one who looks along `yaw`, and the rest by turning right */
export const place = (at, i) => { const a = (at[2] || 0) - i / 5 * TAU; return [at[0] - Math.sin(a) * RING_R, at[1] - Math.cos(a) * RING_R]; };
let posts = [];
/* four lamps on poles about the shadow's place, for it to put out: made here, for these links alone */
function lamps(zone, x, z) {
  sweep(); const Z = Zones[zone]; for (const [dx, dz] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) {
    const px = x + dx, pz = z + dz, y = Z.groundAt(px, pz, 1e9), m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.7, 7), new THREE.MeshLambertMaterial({ color: 0x2c2a28 })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.1, 0.2, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0x2c2a28, side: THREE.DoubleSide })); m.position.set(px, y + 0.85, pz); b.position.set(px, y + 1.75, pz);
    G.scene.add(m, b); const fire = { x: px, y: y + 1.8, z: pz, r: 0.42, zone }; G.fx.fires.push(fire); posts.push({ m, b, fire });
  }
}
function sweep() { for (const q of posts) { for (const m of [q.m, q.b]) { m.parent?.remove(m); m.geometry.dispose(); m.material.dispose(); } const i = G.fx.fires.indexOf(q.fire); if (i >= 0) G.fx.fires.splice(i, 1); } posts = []; }
G.on('foes', (added) => { if (!added) { Veil.white = Veil.dark = -9; view(); sweep(); } });
export function ring(at, zone = 'vale') { ORDER.forEach((k, i) => { const [x, z] = place(at, i); add({ id: 'wisps:' + k, own: KIN[k], kind: 'gate-' + k, zone, x, z, yaw: 0 }); if (k === 'shadow') lamps(zone, x, z); }); }
export function dead(at, zone = 'vale') {
  const fx = -Math.sin(at[2] || 0), fz = -Math.cos(at[2] || 0), P = (f, s) => [at[0] + fx * f - fz * s, at[1] + fz * f + fx * s];
  [[13, -2.2], [14.5, 2.4]].forEach(([f, s], i) => { const [x, z] = P(f, s); add({ id: 'wisps:dead:' + i, kind: 'dead', family: 'grave', zone, x, z, yaw: (at[2] || 0) + Math.PI, sight: 11 }); });
  const [x, z] = P(17, 0); add({ id: 'wisps:light', own: KIN.light, kind: 'gate-light', zone, x, z, yaw: 0, sight: 15 });
}
