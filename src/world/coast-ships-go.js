/* global THREE */
/* The Gilded Coast, piece 10: where each ship is, and how she goes there (Session 3726).
     AT ANCHOR   she keeps her place and rocks on it
     ON A ROUND  her place is read off the hour and nothing else (`Round.at`): so she is where the hour says after a load, a rest or a
                 journey, and nothing of her is saved. A day holds a whole number of rounds. She gets under way and stops gently
   Everybody aboard is carried by the deck itself (world/deck.js). It is moved before any body is stepped, in the ship's own
   turn of the frame: `Sail.update` (game/sail.js), which main.js calls first of all, is called through, and so is what it offers the
   use key. What a player standing on a yard meets under the palace is air: the arch is 41.5 m clear and her highest mast 24.5 */
import { G } from '../game/ctx.js';
import { Sail } from '../game/sail.js';
import { Save } from '../game/save.js';
import { Input } from '../core/input.js';
import { Wake } from '../render/wake.js';
import { clamp, lerp, sat } from '../core/util.js';
import { Climb } from './coast-ships-climb.js';

const _a = new THREE.Vector3(), mv = [0, 0];
/* a closed line through points, walked by the metre */
export class Round {
  /* `pts`: [x, z]; `times`: rounds in a day; `rest`: how much of a round she lies still, at the first point; `ease`: how much of what is
     left she takes to gather way, and again to lose it */
  constructor(pts, { times, rest = 0, ease = 0.06 }) {
    const n = pts.length, P = [], K = 24, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    for (let i = 0; i < n; i++) { const g = (k) => pts[(i + k + n) % n]; for (let j = 0; j < K; j++) { const t = j / K; P.push([cr(g(-1)[0], g(0)[0], g(1)[0], g(2)[0], t), cr(g(-1)[1], g(0)[1], g(1)[1], g(2)[1], t)]); } }
    P.push(P[0]); this.P = P; this.D = [0]; for (let i = 1; i < P.length; i++) this.D.push(this.D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.len = this.D[this.D.length - 1]; Object.assign(this, { times, rest, ease });
  }
  /* how far along she is, in metres, at an hour */
  along(hour) { const u = (((hour / 24) * this.times) % 1 + 1) % 1, t = sat((u - this.rest) / (1 - this.rest)), e = this.rest ? this.ease : 0; if (!e) return t * this.len; const v = 1 / (1 - e); return this.len * (t < e ? v * t * t / (2 * e) : t > 1 - e ? 1 - v * (1 - t) * (1 - t) / (2 * e) : v * (t - e / 2)); }
  point(s) { s = ((s % this.len) + this.len) % this.len; const D = this.D; let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] <= s) a = m; else b = m; } const t = (s - D[a]) / (D[b] - D[a] || 1); return [lerp(this.P[a][0], this.P[b][0], t), lerp(this.P[a][1], this.P[b][1], t)]; }
  /* her place and the way she looks: along the line between where her bow and her stern are on it */
  pose(s, half) { const c = this.point(s), a = this.point(s + half), b = this.point(s - half); return { x: c[0] * 0.5 + (a[0] + b[0]) * 0.25, z: c[1] * 0.5 + (a[1] + b[1]) * 0.25, yaw: Math.atan2(-(a[0] - b[0]), -(a[1] - b[1])) }; }
  at(hour, half = 8) { return this.pose(this.along(hour), half); }
}

export const FLEET = [];
/* `S`: a ship (coast-ships-hull.js, `make`); `at`: { x, z, yaw } or { round }; `sway`: how much she rocks */
export function moor(S, at, sway = 1) { Object.assign(S, { at, sway, ph: (at.x || 0) * 0.013 + (at.z || 0) * 0.021 + S.H.L, v: 0, x: 0, z: 0, yaw: 0, creak: 2 }); if (at.round && S.deck) S.wake = new Wake((t) => S.H.half(t), S.H.L * 2); set(S, 0, true); if (S.deck) S.deck.lay(); FLEET.push(S); return S; }
/* her place this moment. The sea is flat and she rocks on it: more on a rough day */
function set(S, dt, jump) {
  const h = G.sky ? G.sky.hour : 12, q = S.at.round ? S.at.round.at(h, S.H.L * 0.6) : S.at, t = G.t || 0, w = G.weather && G.weather.now, k = S.sway * (1 + 1.2 * (w && w.rain || 0)), a = S.ph, big = clamp(13 / S.H.L, 0.5, 1.8);
  if (dt > 0) S.v = Math.hypot(q.x - S.x, q.z - S.z) / dt; S.x = q.x; S.z = q.z; S.yaw = q.yaw;
  const y = k * (0.055 * Math.sin(t * 0.66 + a) + 0.025 * Math.sin(t * 1.09 + a * 2)), pitch = k * big * 0.006 * Math.sin(t * 0.81 + a * 1.7), roll = k * big * (0.011 * Math.sin(t * 0.73 + a * 0.6) + 0.006 * Math.sin(t * 0.47 + a));
  if (S.deck) { S.deck.set(q.x, y, q.z, q.yaw, pitch, roll, jump); S.root.matrix.copy(S.deck.m); } else { S.root.rotation.set(0, q.yaw, roll, 'YXZ'); S.root.position.set(q.x, y, q.z); S.root.updateMatrix(); } S.root.matrixWorldNeedsUpdate = true;
}
const here = () => G.zone === 'coast' && FLEET.length > 0;

function update(dt) {
  if (!here() || !(dt > 0)) return; const p = G.player, c = G.camera ? G.camera.position : p.pos;
  if (p.boarding && p.mode !== 'mantle') { const S = FLEET.find((s) => s.deck === p.boarding); if (S) { p.boarding = null; p.deck = S.deck; p.deckK = 1; } }
  for (const S of FLEET) {
    const d = Math.hypot(S.x - c.x, S.z - c.z);
    /* the hour leapt with somebody aboard (a night passed, a link): she is a mile off at once, and so are they */
    const x = S.x, z = S.z, with_ = S.deck && p.deck === S.deck && S.deck.out(...own(S, p.pos)) < 1; set(S, dt, !!S.first); S.first = false; if (with_ && Math.hypot(S.x - x, S.z - z) > 12) { S.deck.take(p, 1); S.deck.at3(G.cam.piv, 1); G.cam.yaw += S.deck.turn; S.deck.d.identity(); S.deck.turn = 0; S.v = 0; S.deck.was.copy(S.deck.inv); }
    S.show(d);
    if (!S.deck) continue; if (S.fold) S.fold(S.foldAt(S.x, S.z));
    const q = Math.hypot(S.x - p.pos.x, S.z - p.pos.z); if (q < S.H.L + 40) {
      S.deck.step(dt); if (Climb.on && Climb.ship === S && p.deck !== S.deck) { G.cam.yaw += S.deck.turn; if (G.cam.init) S.deck.at3(G.cam.piv, 1); }
      if (S.chest) sit(S);
    }
    if (S.wake) { const on = d < 420; if (on !== S.wake.group.visible) { S.wake.group.visible = on; S.wake.clear(); } if (on) S.wake.update(dt, S.x, S.z, S.yaw, S.x + Math.sin(S.yaw) * (S.H.L - 1), S.z + Math.cos(S.yaw) * (S.H.L - 1), S.v); }
    if (q < 90) sounds(S, p, dt);
  }
  Climb.update(dt); if (!Climb.on) { Climb.reach(FLEET, p, dt); low(p, dt); }
}
/* what stands in her hold goes with her */
function sit(S) { const C = S.chest; if (!C.g) { const q = (G.chests || []).find((k) => k.def.id === C.id); if (!q) return; C.g = q.group; } S.deck.world(C.x, C.y, C.z, C.g.position); C.g.quaternion.setFromRotationMatrix(S.deck.m); C.g.updateMatrixWorld(true); }
function sounds(S, p, dt) {
  if (!G.sound) return; const [lx, lz] = own(S, p.pos), far = Math.max(0, S.H.out(lx, lz)), n = clamp(1 - far / 45, 0, 1); if (S.wake && G.sound.hold) G.sound.hold('hull', n * n * (0.1 + 0.6 * clamp(S.v / 7, 0, 1)), clamp(S.v / 15, 0, 1));
  S.creak -= dt * (0.5 + S.v * 0.05); if (S.creak <= 0) { S.creak = 4 + Math.random() * 6; const m = S.H.s.masts[0]; S.deck.world(0, 3, m.z, _a); G.sound.play('ship_creak', { at: _a, vol: 0.28 * clamp(S.H.L / 13, 0.4, 1) }); }
}
const own = (S, q) => { const l = S.deck.local(q, _a); return [l.x, l.z]; };

/* a boat that lies low in the water is climbed into anywhere along her side, by swimming at it, as a raft in the market is */
let push = 0;
function low(p, dt) {
  if (p.dead || p.down || p.act || p.mode !== 'move' || !(p.wet > 0.7) || G.paused || !G.control || !Input.move(mv)) { push = 0; return; }
  const y = G.cam.yaw, wx = -Math.sin(y) * mv[1] + Math.cos(y) * mv[0], wz = -Math.cos(y) * mv[1] - Math.sin(y) * mv[0]; let B = null;
  for (const S of FLEET) { if (!S.deck || !S.spec.low || S.deck.far(p.pos.x, p.pos.z)) continue; const [x, z] = own(S, p.pos), o = S.H.out(x, z); if (o > 1 || o < -0.5) continue; const c = Math.cos(S.yaw), s = Math.sin(S.yaw), ax = wx * c - wz * s, az = wx * s + wz * c, end = Math.abs(z) > S.H.L * 0.93, into = end ? -Math.sign(z) * az : -Math.sign(x) * ax; if (into > 0.35) B = { S, x, z, end }; }
  push = B ? push + dt : 0; if (push < 0.3) return; push = 0; const { S, x, z, end } = B, d = S.deck, y0 = S.spec.decks[0][2];
  for (const o of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.2, -3.2]) { const qz = end ? Math.sign(z) * (S.H.L - 1.1) : clamp(z + o, 1.2 - S.H.L, S.H.L - 1.2), w = Math.max(0, S.H.half(qz / S.H.L) - 0.62), qx = end ? clamp(x + o * 0.4, -w, w) : Math.sign(x) * w; if (d.body.blocked(qx, y0 + 0.9, qz, 0.33) || d.body.groundAt(qx, qz, y0 + 0.6) > y0 + 0.5) continue; d.world(qx, y0, qz, _a); p.boarding = d; p.mode = 'mantle'; p.u = 0; p.act = null; p.block = false; p.vel.set(0, 0, 0); p.yaw = Math.atan2(-(_a.x - p.pos.x), -(_a.z - p.pos.z)); p.man = { x0: p.pos.x, y0: p.pos.y, z0: p.pos.z, x: _a.x, y: _a.y, z: _a.z, secs: 0.8 }; if (G.sound) G.sound.play('step_water', { at: p.pos, vol: 0.8 }); return; }
}
/* what the use key offers */
function prompt() { const p = G.player; if (!here() || !G.started || G.talking || !Climb.free(p) || (p.combatT !== undefined && G.t - p.combatT < 2)) return null; const q = Climb.find(FLEET, p, p.wet > 0.6 ? 2 : 1.15); return q ? { type: 'ship', label: Climb.label(q), go: () => Climb.take(q) } : null; }

/* called through, once: the ships before the bodies, their ways up beside the wheel, planks underfoot heard as wood */
/* a game taken up again at another hour: every ship is where that hour has her before anybody is set down on one */
const settle = () => { for (const S of FLEET) { set(S, 0, true); S.first = true; } };
let hooked = false;
export function hook() {
  if (hooked) return; hooked = true; const up = Sail.update, ask = Sail.prompt, was = G.surfaceAt, stand = Save.stand;
  Sail.update = function (dt) { up.call(this, dt); update(dt); }; Sail.prompt = function () { return ask.call(this) || prompt(); };
  Save.stand = function (...a) { if (!a[0]) settle(); return stand.apply(this, a); };
  G.surfaceAt = (x, z) => { const p = G.player, d = p && p.deck; return d && p.zone === 'coast' && Math.abs(x - p.pos.x) + Math.abs(z - p.pos.z) < 2 && FLEET.some((S) => S.deck === d) ? 'step_wood' : was(x, z); };
}
