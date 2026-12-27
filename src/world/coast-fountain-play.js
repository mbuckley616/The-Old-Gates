/* global THREE */
/* The fountain that never ran: what is done there (Session 3810). Three gates, each worked by its wheel, in any order; the water comes as far
   as the first that is shut (`reach`). With all three open the pipe knocks and the round stone lifts a hand and stops. One puts one's
   back to it and it goes over; it is touched; and the fountain runs for the first time, with you standing on it (`Ride`).
   The world remembers, by the flags `coast:fountain:a`, `b`, `c`, `turned`, `runs` and `gate`. Nothing here takes the player's body
   for longer than it holds it: the wheel and the stone are poses that end by the clock, and the ride is a speed given each step,
   which stops being given the moment anything else has you (`carry`) */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { addSpot } from '../game/play.js';
import { Mesher, SURF as S } from './kit.js';
import { limb } from './coast-trees.js';
import { HumanAnim } from '../actors/anim.js';
import { dressed } from './ironhaven-folk-body.js';
import { POSE, SEATED } from './ironhaven-folk-crowd.js';
import { lookName } from './coast-folk-body.js';
import { drawSpout } from '../fx/spoutfx.js';
import { KIT } from '../core/audio.js';
import { clamp, damp, dampAngle, rng, smooth, TAU } from '../core/util.js';
import { Y, F, GATES, DINE, WASH, HOPPER } from './coast-fountain-plan.js';
import { SEATS, GATE } from './coast-fountain-build.js';
import { Wake, flow } from './coast-fountain-wake.js';
import { Turning, TWO } from './coast-fountain-turn.js';
import { earnStone, hasMove } from '../game/earned.js';

const ID = 'coast:fountain:', on = (k) => !!flag(ID + k), all = () => on('a') && on('b') && on('c'), REST = Y + F.steps[2][1], MID = REST + F.thick / 2;
export const RIDE = { wait: 1.5, up: 2.1, over: 1.15, high: 48.3, most: 7 }, WIND = 1.5, PI = Math.PI;
/* how thick its plain back is */ const BED = 0.12;
const _w = new THREE.Vector3();

/* ---------------- sounds: worked out in code, first guesses ---------------- */
const { def, tone, hiss, j } = KIT;
def('ftn_wheel', 1.7, 0.2, (v, t, p) => { for (let i = 0; i < 9; i++) { tone(v, t + i * 0.16, { type: 'triangle', f: 260 * p * j(), to: 190 * p, dur: 0.07, a: 0.003, vol: 0.16 }); hiss(v, t + i * 0.16 + 0.05, { f: 1500 * j(), q: 4, dur: 0.05, vol: 0.12 }); } });
def('ftn_rush', 2.6, 0.3, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 700 * p, to: 1500 * p, q: 0.6, dur: 2.4, a: 0.5, hump: 1, vol: 0.5 }); });
def('ftn_knock', 0.8, 0.45, (v, t, p) => { tone(v, t, { f: 140 * p * j(), to: 84 * p, dur: 0.3, a: 0.002, vol: 0.6 }); tone(v, t, { type: 'triangle', f: 520 * p * j(), to: 430 * p, dur: 0.16, a: 0.001, vol: 0.2 }); });
def('ftn_groan', 2.2, 0.4, (v, t, p) => { tone(v, t, { type: 'sawtooth', f: 58 * p, to: 82 * p, dur: 1.9, a: 0.4, hump: 1, vol: 0.16 }); tone(v, t + 0.1, { type: 'triangle', f: 171 * p, to: 133 * p, dur: 1.6, a: 0.3, hump: 1, vol: 0.12 }); });
def('ftn_heave', 1.2, 0.3, (v, t, p) => { for (let i = 0; i < 7; i++) hiss(v, t + i * 0.12 * j(), { buf: 'pink', f: 330 * p * j(), q: 1.4, dur: 0.2, a: 0.05, hump: 1, vol: 0.5 }); tone(v, t + 0.1, { type: 'triangle', f: 62 * p, to: 88 * p, dur: 0.9, a: 0.25, hump: 1, vol: 0.3 }); });
def('ftn_slam', 1.8, 0.2, (v, t, p) => { tone(v, t, { f: 104 * p, to: 34 * p, dur: 0.8, a: 0.001, vol: 1.1 }); tone(v, t, { type: 'triangle', f: 310 * p, to: 140 * p, dur: 0.16, a: 0.001, vol: 0.4 }); hiss(v, t, { buf: 'pink', f: 900 * p, to: 240 * p, q: 0.6, dur: 0.6, a: 0.001, vol: 0.9 }); for (let i = 0; i < 6; i++) hiss(v, t + 0.15 + Math.random() * 0.8, { f: 2600 * j(), q: 5, dur: 0.05, vol: 0.12 }); });
def('ftn_run', 2.4, 0.4, (v, t, p) => { hiss(v, t, { buf: 'pink', f: 1250 * p * j(), q: 0.5, dur: 2.3, a: 0.7, hump: 1, vol: 0.3 }); for (let i = 0; i < 9; i++) tone(v, t + Math.random() * 2, { f: 620 * p * (0.7 + Math.random() * 0.9), to: 980 * p, dur: 0.05, a: 0.004, hump: 1, vol: 0.025 }); });
def('ftn_drip', 2.0, 0.4, (v, t, p) => { for (let i = 0; i < 7; i++) tone(v, t + Math.random() * 1.8, { f: 900 * p * (0.7 + Math.random() * 0.7), to: 1500 * p, dur: 0.045, a: 0.003, hump: 1, vol: 0.05 }); hiss(v, t, { buf: 'pink', f: 2100 * p, q: 0.7, dur: 1.9, a: 0.6, hump: 1, vol: 0.06 }); });
def('ftn_spoon', 0.9, 0.25, (v, t, p) => { for (const [a, k] of [[0, 1], [0.17, 0.6], [0.27, 0.35], [0.33, 0.2]]) for (const f of [2950, 4730, 7100]) tone(v, t + a, { f: f * p * j(), dur: 0.2 * k + 0.05, a: 0.001, vol: 0.1 * k }); });
const play = (n, x, y, z, vol = 1, pitch = 1) => G.sound && G.sound.play(n, { at: _w.set(x, y, z).clone(), vol, pitch });

/* ---------------- the three gates ---------------- */
function works(g) {
  return GATES.map((q) => {
    const W = new Mesher(38120), P = new Mesher(38121), o = q.runs === 'x', wheel = new THREE.Group(), paddle = new THREE.Group(), n = 14, r = 0.36; W.at(0, 0, 0).ink(0x3a3d3f, S.plain, 0.05);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; limb(W, [Math.cos(a) * r, 0, Math.sin(a) * r], [Math.cos(b) * r, 0, Math.sin(b) * r], 0.028, 0.028); } for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; limb(W, [0, 0, 0], [Math.cos(a) * r, 0, Math.sin(a) * r], 0.02, 0.02); } W.ink(0xb03a2a, S.plain, 0.05).drum(r, 0, 0, 0.03, 0.022, 0.13, 8); W.ink(0x55585a, S.plain, 0.05).drum(0, -0.12, 0, 0.05, 0.05, 0.16, 8);
    P.at(0, 0, 0).ink(0x6b4f34, S.wood, 0.1); for (let i = 0; i < 4; i++) { const u = -0.36 + i * 0.24; P.box(o ? 0 : u, 0.28, o ? u : 0, o ? 0.035 : 0.115, 0.3, o ? 0.115 : 0.035); } P.ink(0x3a3d3f, S.plain, 0.04).box(0, 0.4, 0, o ? 0.045 : 0.47, 0.03, o ? 0.47 : 0.045).drum(0, 0.5, 0, 0.022, 0.022, 0.75, 6);
    wheel.add(W.mesh(ID + 'wheel')); paddle.add(P.mesh(ID + 'paddle')); wheel.position.set(q.x, q.y + 1.1, q.z); paddle.position.set(q.x, q.sill, q.z); for (const m of [wheel, paddle]) { m.children[0].matrixAutoUpdate = false; g.add(m); } return { ...q, wheel, paddle, k: on(q.id) ? 1 : 0 };
  });
}

/* ---------------- the stone ---------------- */
function stoneOf(g) {
  const M = new Mesher(38130), t = F.thick / 2, r = F.stone, b = r - 0.09, o = new THREE.Group();
  /* the bed: a plain dish of stone, back up. What it holds is one of the old stones (world/oldstone.js; Session 3826), laid round, and its rings turn in it */
  M.at(0, 0, 0).ink(0x8f8a7c, S.slab, 0.06).drum(0, -t, 0, r - 0.03, r, 0.06, 40, false, 0.8).drum(0, -t + 0.06, 0, r, r, F.thick - 0.12, 40, false).drum(0, t - 0.06, 0, r, r - 0.04, 0.06, 40, true, 1).ink(0x7b7669, S.plain, 0.05);
  for (let i = 0; i < 40; i++) { const u = i / 40 * TAU, v = (i + 1) / 40 * TAU, p = (a, q, y) => [Math.cos(a) * q, y, Math.sin(a) * q], up = t - BED; M.tri(p(u, r - 0.03, -t), p(v, r - 0.03, -t), p(v, b, -t), 0.9, 0.9, 0.9).tri(p(u, r - 0.03, -t), p(v, b, -t), p(u, b, -t), 0.9, 0.9, 0.9).tri(p(u, b, -t), p(v, b, -t), p(v, b, up), 0.7, 0.7, 0.6).tri(p(u, b, -t), p(v, b, up), p(u, b, up), 0.7, 0.6, 0.6).tri(p(u, b, up), p(v, b, up), [0, up, 0], 0.6, 0.6, 0.6); }
  /* what is cut on the other side runs over the edge, all round, a finger's breadth: that is all that shows */
  const cut = new Mesher(38132).at(0, 0, 0).ink(0x3f3a30, S.plain, 0); for (let i = 0; i < 60; i++) if (i % 5) { const a = i / 60 * TAU, w = 0.012 + 0.012 * (i % 3), h = 0.03 + 0.025 * ((i * 7) % 4); cut.box(Math.cos(a) * (r + 0.001), -t + 0.03 + h / 2, Math.sin(a) * (r + 0.001), 0.006, h / 2 + 0.01, w, -a); }
  const body = M.mesh(ID + 'stone'), edge = cut.mesh(ID + 'cut'); edge.castShadow = false; o.add(body, edge); o.position.set(F.x, MID, F.z); g.add(o); return { o, k: on('turned') ? 1 : 0, up: 0, r: b - 0.012 };
}

/* ---------------- who is there ---------------- */
/* the four at dinner, the one who washes, and those who sit by the fountain once it runs: [look, x, y, z, yaw, seat, what the hands do] */
const E = -Math.PI / 2, WST = Math.PI / 2, faces = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
/* when the stone is uncovered two of them get up and come to the rail to see: past the chairs, then up to it. The other two turn in their seats */
const RAIL = [[[210.52, -472.3], [210.18, -472.3]], null, [[212.48, -473.62], [210.6, -473.62], [210.18, -473.35]], null], BADE = 0.98, GETUP = 0.7;
const DINERS = SEATS.map(([s, o], i) => ({ look: ['gent5', 'lady2', 'lady6', 'gent1'][i], x: DINE.table[0] + s * 0.98, y: DINE.y, z: DINE.table[1] + o, yaw: s < 0 ? E : WST, h: 0.47, does: 'meal', dines: true, rail: RAIL[i] }));
const rimSeat = (a, more) => { const r = F.r - 0.18, x = F.x + Math.cos(a) * r, z = F.z + Math.sin(a) * r; return { x, y: Y, z, yaw: Math.atan2(-Math.cos(a), -Math.sin(a)), h: F.rim, after: true, ...more }; };
const CROWD = [...DINERS, { look: 'washer1', x: 217.3, y: WASH.f0, z: -461.35, yaw: Math.PI, does: 'scrub', from: 6, to: 21 },
  rimSeat(0.42, { look: 'walkw3', does: 'chat', pair: 1, from: 8, to: 22 }), rimSeat(0.62, { look: 'walkm4', does: 'chat', pair: 1, turn: -1, from: 8, to: 22 }), rimSeat(2.75, { look: 'old1', does: 'bench', old: true, from: 7, to: 21 }), rimSeat(-1.0, { look: 'mother2', does: 'bench', from: 9, to: 20 }),
  { look: 'girl1', x: 196.1, y: Y, z: -467.7, yaw: faces(196.1, -467.7, 201, -471), does: 'look', after: true, from: 9, to: 20 }, { look: 'boy2', x: 199.2, y: Y, z: -465.7, yaw: faces(199.2, -465.7, 201, -471), does: 'arms', after: true, from: 9, to: 20 }, { look: 'watergirl2', x: 206.35, y: Y, z: -472.3, yaw: faces(206.35, -472.3, 201, -471), does: 'fill', after: true, from: 7, to: 13 }];
class People {
  constructor(g, zone) { this.g = g; this.list = CROWD.map((o, i) => ({ o, i, c: { i, pair: o.pair || i, turn: o.turn || 1 }, rig: null, stare: 0 })); this.zone = zone; }
  make(q) { const { rig } = dressed(ID + 'folk:' + q.i, lookName(q.o.look)); q.rig = rig; q.anim = new HumanAnim(rig, { scale: 1, r: rng(ID + 'breath:' + q.i) }); q.yaw = q.o.yaw; rig.root.visible = false; this.g.add(rig.root); q.st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, look: null, rest: null, gesture: null, fall: 0 }; }
  legs(q) { if (q.L) return q.L; const o = q.o, L = [[o.x, o.z, 0]]; for (const [x, z] of o.rail) { const a = L[L.length - 1]; L.push([x, z, a[2] + Math.hypot(x - a[0], z - a[1])]); } return (q.L = L); }
  update(dt, p, hour) {
    let made = false; const runs = on('runs');
    for (const q of this.list) {
      const o = q.o, d = Math.hypot(p.pos.x - o.x, p.pos.z - o.z), hours = o.dines ? hour > 7 && hour < 24 || Ride.on || Ride.done && d < 30 : hour > o.from && hour < o.to; let want = d < (o.does === 'scrub' ? 22 : 52) && hours && (!o.after || runs && (q.here || d > 18 || !q.seen)); if (d < 60) q.seen = true; else q.seen = false;
      if (want && !q.rig) { if (made) want = false; else { this.make(q); made = true; } } q.here = want; if (!q.rig) continue; q.rig.root.visible = want; if (!want) continue; q.rig.detail = d < 9 ? 2 : d < 22 ? 1 : 0;
      const s = q.st, near = d < (o.dines ? 9 : 3.2) && !p.dead && Math.abs(p.pos.y - o.y) < 3; let does = o.does, turn = o.yaw;
      /* at dinner: whoever comes up over their rail is looked at. Nobody says anything */
      if (o.dines) { q.stare = near ? Math.min(1, q.stare + dt * 5) : Math.max(0, q.stare - dt * 0.15); if (q.stare > 0.3 && !(q.way > 0)) does = 'stop'; if (q.stare > 0.9 && q.i === 1 && !this.dropped) { this.dropped = true; this.spoonT = G.t; play('ftn_spoon', o.x, DINE.y, o.z, 0.9); } if (!near && q.stare <= 0 && q.i === 1 && d > 25) this.dropped = false; }
      let px = o.x, pz = o.z, vx = 0, vz = 0; if (o.rail) { const L = this.legs(q), end = L[L.length - 1][2]; q.way = clamp((q.way || 0) + (G.fountain.woken || q.way > GETUP && Ride.on ? dt : -dt), 0, GETUP + end / BADE); if (q.way > 0) { const w = (q.way - GETUP) * BADE; let i = 1; while (i < L.length - 1 && w > L[i][2]) i++; const [ax, az, a0] = L[i - 1], [bx, bz, a1] = L[i], u = clamp((w - a0) / (a1 - a0), 0, 1); px = ax + (bx - ax) * u; pz = az + (bz - az) * u; does = 'up'; const go = w > 0 && w < end - 0.01; turn = go ? faces(ax, az, bx, bz) + (G.fountain.woken ? 0 : PI) : !go && w > 0 ? Ride.done && near ? faces(px, pz, p.pos.x, p.pos.z) : faces(px, pz, F.x, F.z) : o.yaw; if (go) { const k = BADE / (a1 - a0) * (G.fountain.woken ? 1 : -1); vx = (bx - ax) * k; vz = (bz - az) * k; } if (!go && w > 0 && !(Ride.done && near)) does = 'rail'; } }
      s.vx = vx; s.vz = vz; q.yaw = dampAngle(q.yaw, turn, 4, dt); s.x = px; s.y = o.y; s.z = pz; s.yaw = q.yaw; if (o.h && q.rest) q.rest.k = o.rail ? 1 - smooth(0, GETUP, q.way) : 1; s.look = G.fountain.woken && o.dines && !Ride.on ? SEEN : near || o.dines && q.stare > 0 || Ride.on && d < 26 ? p.headPos(q.eye || (q.eye = new THREE.Vector3())) : null;
      s.rest = o.h ? q.rest || (q.rest = { kind: 'sit', k: 1, h: o.h, pose: (P, A, e, h, hy) => { const y = SEATED.chair(P, A, e, h, hy); q.dy = y - 0.98; return y; } }) : null;
      s.gesture = does === 'scrub' ? 'scrub' : (P, t) => { if (does === 'up') { /* on their feet */ } else if (does === 'rail') { P.rw = P.lw = 1; P.rh.set(0.24, 0.98, -0.3); P.lh.set(-0.24, 0.98, -0.3); P.rd.set(0, -0.2, -1); P.lean = 0.2; P.head = -0.15; } else if (does === 'stop') STOP(P, q); else if (POSE[does]) POSE[does](P, t, q.c); if (q.dy && q.rest && q.rest.k > 0.5) { P.rh.y += q.dy; P.lh.y += q.dy; } }; { const z = q.rig.person?.fig?.F?.gz; if (z && o.dines && q.stare > 0.3) { if (z.kind === 'you') z.until = G.t + 0.6; else z.youAt = 0; } } /* a stare: nobody looks away for as long as you stand there */ q.anim.update(dt, s);
      if (!o.h && d < 0.72 && !p.dead && Math.abs(p.pos.y - o.y) < 1.5) { const k = (0.72 - d) / (d || 1); p.pos.x += (p.pos.x - o.x) * k; p.pos.z += (p.pos.z - o.z) * k; }
    }
  }
}
/* a mouthful that has stopped half way */
const STOP = (P, q) => { P.rw = P.lw = 1; const drop = q.i === 1; P.rh.set(0.12, drop ? 1.3 : 1.4, -0.33); P.rd.set(-0.6, 0.6, -0.1); P.lh.set(-0.18, 1.28, -0.38); P.lean = -0.04; P.crouch = 0; P.head = 0; const p = G.player, a = Math.atan2(-(p.pos.x - q.o.x), -(p.pos.z - q.o.z)) - q.yaw; P.twist = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.65, 0.65) * q.stare; };

/* ---------------- the ride ---------------- */
const SEEN = new THREE.Vector3(F.x, Y + 1.6, F.z);
export const Ride = {
  on: false, done: false, t: 0, phase: null, at: null, from: null,
  begin(p) { this.on = true; this.done = false; this.t = 0; this.phase = 'wait'; this.from = { x: p.pos.x, z: p.pos.z }; this.fall = G.t; },
  end(p) { if (!this.on) return; this.on = false; this.phase = null; this.at = null; if (p && !p.grounded) p.softFall = true; },
  /* a speed for this step, that would bring the body where it should be by the end of it; walls stop it as they stop anybody */
  carry(p, x, y, z, dt) { const k = 1 / Math.max(dt, 1 / 120), c = (v, m) => clamp(v, -m, m); p.vel.x = c((x - p.pos.x) * k, 14); p.vel.z = c((z - p.pos.z) * k, 14); p.vel.y = c((y - p.pos.y) * k, 13) + 24 * dt; p.grounded = false; p.airT = 0; p.coyote = 0; p.softFall = true; p.gliding = false; },
  update(dt, p) {
    if (!this.on) { if (this.fall !== undefined) { drawSpout(null, dt, 'fountain'); if (G.t - this.fall > 4) this.fall = undefined; } return; }
    if (p.dead || p.mode !== 'move' || p.seize || G.zone !== 'coast' || (this.t += dt) > RIDE.most) { this.end(p); this.fall = G.t; return; }
    const K = RIDE, u = this.t; this.fall = G.t;
    if (this.phase === 'wait') { /* a moment: brought to the middle of it, on one's own feet */
      p.vel.x = damp(p.vel.x, clamp((F.x - p.pos.x) * 4, -2, 2), 20, dt); p.vel.z = damp(p.vel.z, clamp((F.z - p.pos.z) * 4, -2, 2), 20, dt); if (Math.random() < dt * 9) G.cam.shake(0.05); if (u < K.wait) return;
      this.phase = 'up'; this.y0 = p.pos.y; setFlag(ID + 'runs'); G.emit('save'); G.cam.shake(0.35); play('ftn_rush', F.x, Y + 1, F.z, 1.6, 0.8); play('step_water', F.x, Y + 1, F.z, 1.5, 0.6); }
    const a = u - K.wait, k = clamp(a / K.up, 0, 1), e = 1 - Math.pow(1 - k, 2.2), top = this.y0 + (K.high - this.y0) * e, [lx, lz] = DINE.land;
    /* moved off it by something else: it has lost you */
    if (this.phase === 'up' ? Math.hypot(p.pos.x - F.x, p.pos.z - F.z) > 2.5 : Math.hypot(p.pos.x - lx, p.pos.z - lz) > 14) { this.end(p); return; }
    if (this.phase === 'up') { this.carry(p, F.x, top, F.z, dt); if (G.t - (this.hiss || -9) > 0.2) { this.hiss = G.t; play('step_water', p.pos.x, p.pos.y, p.pos.z, 0.7, 0.6 + Math.random() * 0.2); } if (k >= 1 || (a > 1 && Math.abs(p.pos.y - top) > 2.5)) { this.phase = 'over'; this.t1 = u; this.sx = p.pos.x; this.sy = p.pos.y; this.sz = p.pos.z; } }
    else if (this.phase === 'over') { const q = clamp((u - this.t1) / K.over, 0, 1), s = smooth(0, 1, q); this.carry(p, this.sx + (lx - this.sx) * s, this.sy + 0.9 * Math.sin(Math.PI * q) * (1 - q) - (this.sy - DINE.y - 0.15) * q * q, this.sz + (lz - this.sz) * s, dt); if (q >= 1) { this.done = true; this.end(p); p.vel.set(0, -1, 0); G.emit('fountain'); return; } }
    this.at = { x: F.x, z: F.z, base: REST + F.thick, top: this.phase === 'up' ? p.pos.y : Math.max(REST + 2.4, K.high - 9 * (u - this.t1)) }; drawSpout(this.at, dt, 'fountain');
  },
};

/* ---------------- all of it, by the step ---------------- */
export class Fountain {
  constructor(g, zone, water, line) {
    this.water = water; this.line = line; this.gates = works(g); this.stone = stoneOf(g); this.top = zone.prism(Array.from({ length: 16 }, (_, i) => [F.x + Math.cos(i / 16 * TAU) * (F.stone - 0.02), F.z + Math.sin(i / 16 * TAU) * (F.stone - 0.02)]), 0, 0, REST + F.thick); this.folk = Ride.folk = new People(g, zone); this.hold = null; this.turning = new Turning(F, REST, (n, v, k) => play(n === 'step' ? 'step_stone' : n, F.x, REST, F.z, v, k), (w) => this.told(w)); this.wake = new Wake(g); this.fresh = true; this.snd = 0;
    const L = new Mesher(38140); L.at(0, 0, 0).ink(0x6b4f34, S.wood, 0.1); for (let i = 0; i < 5; i++) L.box(0, 1.25, 0.12 + i * 0.235, 0.04, 1.22, 0.112); L.ink(0x3a3d3f, S.plain, 0.04); for (const y of [0.5, 2.0]) L.box(0, y, 0.6, 0.05, 0.05, 0.58); this.leaf = new THREE.Group(); this.leaf.add(L.mesh(ID + 'leaf')); this.leaf.children[0].matrixAutoUpdate = false; this.leaf.position.set(GATE.x, Y, GATE.z - GATE.hz); g.add(this.leaf); this.bar = zone.box(GATE.x, GATE.z, 0.08, GATE.hz, 0, Y - 0.2, Y + GATE.h); this.swing = 0;
    const sp = new Mesher(38141); sp.at(0, 0, 0).ink(0xd8d8d4, S.plain, 0).box(0, 0, 0.05, 0.007, 0.004, 0.07).drum(0, -0.004, -0.045, 0.022, 0.025, 0.007, 8); this.spoon = sp.mesh(ID + 'spoon'); this.spoon.matrixAutoUpdate = true; this.spoon.visible = false; g.add(this.spoon);
    for (const q of this.gates) addSpot({ id: ID + 'gate:' + q.id, zone: 'coast', x: q.x, z: q.z, y: q.y, r: 1.9, label: q.label, when: () => !on(q.id) && !this.hold, act: () => this.wind(q) });
    addSpot({ id: ID + 'stone', zone: 'coast', x: F.x, z: F.z, y: REST, r: 2.7, label: 'Look at the round stone', when: () => !on('turned') && !all() && !this.hold, act: () => { G.emit('note', 'It lies face down. Something is cut on the underside.'); say('deny'); } });
    addSpot({ id: ID + 'turn', zone: 'coast', x: F.x, z: F.z, y: REST, r: 2.7, label: 'Lift the stone', when: () => !on('turned') && all() && this.stone.up > 0.9 && !this.hold && !this.turning.busy, act: () => this.turning.begin(G.player) });
    addSpot({ id: ID + 'heave', zone: 'coast', x: F.x, z: F.z, y: REST, r: 2.7, label: 'Heave', when: () => this.turning.phase === 'wait', act: () => { setFlag(ID + 'turned'); this.turning.heave(); } });
    /* what it gives is water's jump (game/earned.js); had already, there is still the ride */
    const lies = () => on('turned') && !this.turning.busy && !this.hold && !Ride.on && !this.owed, y = REST + F.thick, had = () => hasMove('uisce', 'jump'), rides = () => Ride.begin(G.player);
    /* one of the old stones, and all that is theirs: how it wakes, the moment, the touch (game/earned.js). It lies in the dish, and goes over with it */
    this.old = earnStone({ id: 'stone:fountain', zone: 'coast', x: F.x, z: F.z, y, r: 2.7, move: 'uisce:jump', form: 'flat', size: this.stone.r, thick: F.thick - BED - 0.012, parent: g, grown: 0, reveal: false, heart: [F.x, y + 0.1, F.z], off: () => !lies() || had(), when: () => on('turned') && !(this.turning.phase === 'two' && this.turning.t < TWO.down), then: rides });
    { const q = this.old.g; let R = 0.1; q.updateMatrixWorld(true); q.traverse((m) => { if (m.isMesh) { const b = new THREE.Box3().setFromObject(m); R = Math.max(R, b.max.x - F.x); } }); const k = this.stone.r / R; q.scale.set(k, 1, k); /* it fills its bed, whatever its rings come to */ this.stone.o.add(q); q.position.set(0, -(BED + 0.012) / 2, 0); q.rotation.set(PI, 0, 0); }
    addSpot({ id: ID + 'again', zone: 'coast', x: F.x, z: F.z, y, r: 2.7, label: 'Touch the stone', when: () => lies() && had(), act: () => { say('heal', G.player.pos); rides(); } });
    addSpot({ id: ID + 'latch', zone: 'coast', x: GATE.x, z: GATE.z, y: Y, r: 1.9, label: 'Open the gate', when: () => !on('gate') && G.player.pos.x > 223.5, act: () => { if (G.player.pos.x > GATE.x) { G.emit('note', 'It is latched on the other side.'); say('deny'); } else { setFlag(ID + 'gate'); say('door', G.player.pos); } } });
  }
  /* one's hands on a thing for as long as it takes. It lets go by the clock, and at once if anything else has you */
  grip(secs, pose, x, z, tx, tz) { const p = G.player; this.hold = { t: 0, secs, pose, x, z }; p.pose = pose; p.vel.x = p.vel.z = 0; p.yaw = Math.atan2(-(tx - p.pos.x), -(tz - p.pos.z)); }
  loose() { const p = G.player; if (this.hold && p.pose === this.hold.pose) p.pose = null; this.hold = null; }
  wind(q) { const p = G.player; setFlag(ID + q.id); G.emit('save'); play('ftn_wheel', q.x, q.y + 1, q.z, 1); const pose = (P) => { const a = (this.hold ? this.hold.t : 0) * 4.4; P.rw = P.lw = 1; P.rh.set(0.16 + Math.cos(a) * 0.12, 1.12, -0.42 + Math.sin(a) * 0.12); P.lh.set(-0.16 - Math.cos(a) * 0.12, 1.12, -0.42 - Math.sin(a) * 0.12); P.rd.set(0, -0.2, -1); P.lean = 0.14; P.twist = Math.sin(a) * 0.1; }; this.grip(WIND, pose, p.pos.x, p.pos.z, q.x, q.z); this.rushT = G.t + 0.9; this.rushAt = q; }
  /* what the stone has just done */
  told(w) {
    if (w === 'over') return; const big = w === 'down'; if (big) this.owed = G.t + 0.45; play('ftn_slam', F.x, REST, F.z, big ? 1.8 : 0.7, big ? 1 : 1.5); G.cam.shake(big ? 0.55 : 0.12); if (!G.fx) return;
    const n = big ? 70 : 14; for (let i = 0; i < n; i++) { const c = Math.random() * TAU, r = F.stone * (0.9 + Math.random() * 0.15), v = (big ? 3.4 : 1.4) * (0.4 + Math.random() * 0.6), wet = i % 2; G.fx.soft.emit(F.x + Math.cos(c) * r, REST + 0.06, F.z + Math.sin(c) * r, Math.cos(c) * v, big ? Math.random() * 1.6 : 0.5, Math.sin(c) * v, big ? 0.9 : 0.5, wet ? 0.08 : 0.2, wet ? 0.75 : 0.6, wet ? 0.85 : 0.57, wet ? 0.9 : 0.5, 0.5, wet ? 9 : 1.5, 0.6, 0.5); }
  }
  tick(dt, p, hour) {
    const d = Math.hypot(p.pos.x - F.x, p.pos.z - F.z); const V = this.turning; if (G.zone !== 'coast' || d > 160) V.loose(p); if (G.zone !== 'coast') { this.loose(); Ride.end(p); return; } if (d > 160 && !this.fresh) { this.loose(); if (Ride.on) Ride.end(p); return; } const first = this.fresh; this.fresh = false;
    /* whoever holds the wheel */
    const h = this.hold; if (h) { h.t += dt; if (h.t >= h.secs || p.dead || p.mode !== 'move' || p.act) this.loose(); else { p.vel.x = damp(p.vel.x, clamp((h.x - p.pos.x) * 6, -2, 2), 25, dt); p.vel.z = damp(p.vel.z, clamp((h.z - p.pos.z) * 6, -2, 2), 25, dt); } }
    /* the gates, and the water as far as it is let */
    for (const q of this.gates) { const o = on(q.id) ? 1 : 0; q.k = first ? o : q.k + clamp(o - q.k, -dt / WIND, dt / WIND); q.wheel.rotation.y = q.k * TAU * 1.05; q.paddle.position.y = q.sill + 0.5 * smooth(0, 1, q.k); q.wheel.visible = q.paddle.visible = d < 120; }
    const turned0 = on('turned'), W = this.water, g = this.gates, s = first ? -1 : dt, A = g[0].k > 0.5, B = A && W.a.k > 0.97 && g[1].k > 0.5, D = B && W.b.k > 0.97 && g[2].k > 0.5, all3 = first ? all() : D && W.c.k > 0.97; W.a.set(first ? on('a') : A, s, 4); W.b.set(first ? on('a') && on('b') : B, s, 4); W.c.set(first ? all() : D, s, 1.6); const runs = on('runs');
    /* uncovered, and not yet touched: everything stops where it is, and the light goes out from it */
    const still = turned0 && !runs && !(V.phase === 'two' && V.t < TWO.down); flow.rate = still ? Math.max(0, flow.rate - dt * 5) : Math.min(1, flow.rate + dt * 1.5); if (first) flow.rate = still ? 0 : 1; flow.tick(dt); if (still !== this.wake.on) { if (still) this.wake.begin(p, first); else this.wake.end(); } this.woken = still && !first && d < 60 || Ride.on || Ride.done && Math.hypot(p.pos.x - DINE.x, p.pos.z - DINE.z) < 14 && p.pos.y > DINE.y - 2; this.wake.tick(dt);
    if (this.owed && (G.t > this.owed || p.dead)) { this.owed = 0; if (!p.dead) this.old.reveal(); }
    W.run.set(runs, s, 1.4); this.line.visible = !runs;
    if (this.rushT && G.t > this.rushT) { this.rushT = 0; const q = this.rushAt; if (q.id === 'a' || (q.id === 'b' && on('a')) || (q.id === 'c' && all())) play('ftn_rush', q.x, q.y, q.z, 0.9); }
    /* the stone: it lifts a hand and stops, and works there, knocking; then it goes over */
    const T = this.stone, turned = on('turned'), press = all3 && !turned; T.up = first ? (press ? 1 : 0) : clamp(T.up + (press ? dt / 2.4 : -dt), 0, 1); V.tick(dt, p); if (first) V.th = 0; T.k = V.busy ? V.th / Math.PI : turned ? 1 : 0;
    const over = V.busy, a = T.k * Math.PI; if (V.axis) T.axis = V.axis; if (!T.axis) T.axis = new THREE.Vector3(1, 0, 0);
    T.o.position.y = over ? V.y(a) : MID + 0.1 * smooth(0.6, 1, T.up) * (turned ? 0 : 1) + (press && T.up >= 1 ? 0.02 * Math.max(0, Math.sin(G.t * 9) * Math.sin(G.t * 1.7)) : 0); T.o.quaternion.setFromAxisAngle(T.axis, a); 
    /* one stands on it, but not while it goes over, nor until one is clear of it */
    { const y = REST + F.thick + (turned ? 0 : 0.1 * smooth(0.6, 1, T.up)), off = over || this.gap && d < F.stone + 0.25 && p.pos.y < y - 0.05 && G.t - (this.fell || 0) < 4; if (over) this.fell = G.t; this.gap = off; const at = off ? REST - 9 : y; for (const f of this.top) if (f.y !== at) f.y = at; }
    if (press && d < 60 && G.t > (this.knockT || 0)) { this.knockT = G.t + 0.35 + Math.random() * 1.5; const u = Math.random(); play('ftn_knock', F.x + (HOPPER.x - F.x) * u, Y, F.z + (HOPPER.z - F.z) * u, 0.8, 0.8 + Math.random() * 0.5); if (Math.random() < 0.3) play('ftn_groan', F.x, Y, F.z, 0.8, 0.9 + Math.random() * 0.2); if (d < 7) G.cam.shake(0.04); }
    if (press && T.up > 0.6 && d < 45 && G.fx && Math.random() < dt * 26) { const c = Math.random() * TAU, r = F.stone; G.fx.soft.emit(F.x + Math.cos(c) * r, REST + 0.07, F.z + Math.sin(c) * r, Math.cos(c) * 1.6, 0.5 + Math.random(), Math.sin(c) * 1.6, 0.4, 0.07, 0.75, 0.85, 0.9, 0.5, 9, 0.6, 0.5); }
    /* what is heard: the drip of a channel that runs, over your head, and the fountain when it does */
    if (d < 70 && (this.snd -= dt) <= 0) { this.snd = 1.5; if (runs) play('ftn_run', F.x, Y + 1, F.z, 1.1); if (still) { /* nothing drips */ } else if (W.b.k > 0.5) play('ftn_drip', clamp(p.pos.x, 190, 212), 38, -460, 0.8); else if (W.a.k > 0.5) play('ftn_drip', 190, 38, clamp(p.pos.z, -481, -463), 0.8); }
    Ride.update(dt, p); this.folk.update(dt, p, hour);
    /* the spoon */
    if (this.folk.spoonT !== undefined) { const u = G.t - this.folk.spoonT, q = DINERS[1], fx = q.x - 0.42, fz = q.z - 0.3; this.spoon.visible = this.folk.dropped; const h = u < 0.32 ? 0.75 - 7.3 * u * u : u < 0.5 ? 0.13 * Math.sin((u - 0.32) / 0.18 * Math.PI) : 0; this.spoon.position.set(fx, DINE.y + 0.012 + Math.max(0, h), fz); this.spoon.rotation.set(u < 0.5 ? u * 14 : 0, 0.7 + Math.min(u, 0.5) * 3, 0); }
    /* the gate at the foot of their stair */
    const o = on('gate') ? 1 : 0; this.swing = first ? o : damp(this.swing, o, 3, dt); this.leaf.rotation.y = this.swing * 1.75; this.bar.dead = o === 1;
  }
}
