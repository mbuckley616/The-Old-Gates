// Running down the giant hare at the ring fort (Session 3808; docs/story/the-sitters.md, answer A, approved 27 Dec 2026: "You cannot
// outrun her. Touch the stone and you can"). On its test links alone (`hare-chase`, `hare-stone`; the world's flag `harehunt`, set by them and
// by nothing else). The place is world/harefort.js; the beast is the one you ride (game/hares.js).
//   what she knows   you, when you are near, and the ground as it lies: the lanes of the fort, and which gates are shut. She learns nothing,
//                    is never quicker than she is and goes through nothing: her body is stepped by the land's own rules, as yours is.
//   what she does    left alone she sits up, looks, and crops the grass. Come near and she goes to whatever place she can reach that is
//                    furthest from you, by a way that does not pass you. Best of all she likes a ring, which has no end to be caught in: the old
//                    lane outside, then the ditch, then the round house, each while what shuts it stands open (`RINGS`). Where there is room she will
//                    go by you; in a lane or a gateway not.
//   how she is had   in every straight line she is more than twice as fast as you. A gate shut is a way she has not got. Shut in anywhere she goes over
//                    your head, once, and is for the stone (`home`): so every dead end is a way to win. And at the stone, when each of the three ways out of
//                    the ground behind the round house (`EXITS`) is shut or has you in it, she lies down against it and lets you come.
//   what she is      a post hare, and nine years asleep beside a stone of the Wind gate: `dress`, `shine`, and fx/harelight.js (Session 3827).
//   the stone        one of the great ones (world/oldstone.js), asleep, and asking for nothing, while she is loose. As she lies down against it it is
//                    uncovered, with every old stone round the fort; it gives the wind's sprint to your hand (game/earned.js). As its light goes home the wind
//                    throws every gate open and lays two stretches of the hurdles flat, and she is off over the fields. You are as quick as she is
//                    now, and have the longer wind (`LAST`). Within a stride of her she stops, and will be ridden.
//   whose she is     on her links yours. Where game/sitters.js says there is somebody she belongs to (`G.sitters`: `hare()` is null, 'chase' or 'done', and
//                    `hers()`), her rein is taken where she lies at the stone, and she is led back (`rein`, `stand`); run down after it, she is ridden back to him (`lent`). Said on the bus:
//                    hareLoose; hareFled, a flight from you over; hareSlipped and a gate's id; hareCornered, hareLost; hareFree; hareHad; hareRein.
// There is no way to lose it, and it may be left and come back to. No word is spoken: what is said on the screen is said already elsewhere
// in the game, but for the gates' prompts, which are plain. Co-op: she flees one player, `prey`, asked for in one place.
import { G, say } from './ctx.js';
import { flag } from './state.js';
import { earnStone } from './earned.js';
import { addSpot } from './play.js';
import { Ride } from './ride.js';
import { HareMount } from './hares.js';
import { onScreen } from './horses.js';
import { Fort, GATES, LANES, middle, NODES, STONE, TURNS } from '../world/harefort.js';
import { RATH } from '../world/rath.js';
import { Moment } from '../fx/awaken.js';
import { Track, windCoat, windTack } from '../fx/harelight.js';
import { LightBody } from '../fx/lightbody.js';
import { heightAt, HALF } from '../world/land.js';
import { REGIONS } from '../world/regions.js';
import { angDelta, clamp, damp } from '../core/util.js';

/* `near`: how close you come before she goes, metres: crept up on, walked up to, run at; `calm`: how much further off you must be
   for her to stay where she has got to; `pass`: the room she needs to go by you, and `gap`: in a lane; `lie`: how near you are when she
   lies down; `watch`: seconds she sits up and looks before she grazes; `turn`: how fast she comes round, radians a second; `have`: how near is caught;
   `free`: once the wind is woken, how near she lets you before she is off again;
   `home`: how long after a leap past you she is for the stone, seconds, and how much she would have it over anywhere else */
export const WITS = { top: 17, quick: 27, /* how fast she goes in the maze, and is off the mark: hers when the chase was made, kept when she was made faster to ride (Session 4004) */  near: [7, 13, 17], calm: 7, pass: 2.3, gap: 3.4, lie: 11, watch: 5, turn: 11, have: 2.7, free: 24, home: [25, 48] };
/* the last run (Session 3964; Michael, 28 Dec 2026: "I was confused after I received the power - was the hare meant to run away again?"). `fright`: seconds she is up on her
   feet and looking before she goes, so that why she goes is seen and said; `clear`: and until she can be had; `tire`: [seconds of running, metres a second], what she has left in
   her: at the end of it she stands, and whoever is still coming has her; `bend`: and she takes a corner faster than she did in the maze by so much; `field`: where she makes for first. `lend`: metres of her in which the wind you run on costs you nothing, or it was spent in five seconds.
   `fields`: how far from the fort one who rides her for Hodge may take her, metres, and where she is content again */
export const LAST = { fright: 1.7, clear: 4.2, tire: [[0, 22], [8, 21], [13, 15], [19, 8], [25, 4]], bend: 1.6, field: 'm2', lend: 150, fields: [125, 104] };
const tired = (t) => { const T = LAST.tire; for (let i = 1; i < T.length; i++) if (t < T[i][0]) { const [a, x] = T[i - 1], [b, y] = T[i]; return x + (y - x) * (t - a) / (b - a); } return 0; };
/* borrowed: how near the pass she turns, and is content again; the same of a ship's plank; how far you walk from her, or how long she waits, before she goes; how fast; and how far off she is out of sight */
const QUAY = [344.9, 353.4]; /* the foot of the plank at Redmouth (world/gangway.js, `BERTHS`) */
export const LOAN = { pass: [38, 62], ship: [9.5, 14], stays: [9, 25], pace: 11, gone: 190 };
/* the rings: the gates that must be open for each, the places on it, and how many metres of distance from you it is worth to her */
const on = (q) => q.split(' ');
const RINGS = [{ gates: ['outer', 'A1'], on: on('o1 o2 o3 o4 o5 o6 o7 o8 o9 oa ob oc'), worth: 26 }, { gates: ['north', 'south', 'B1'], on: on('n1 n2 n3 n4 w s4 s3 s2 s1'), worth: 20 }, { gates: ['wall', 'foot'], on: on('g1 g2 g3 g4 b1'), worth: 13 }];
/* the three ways out of the ground behind the round house: she is had there when each is shut, or has you in it */
const EXITS = ['wall', 'foot', 'B2'];
/* `late`: how long after her feet her footfalls are heard, seconds, loose and with you up; `hang`: under what speed of rise or fall she hangs, and how much
   of her weight is taken; `over`: how high she goes by you, metres */
export const WIND = { late: [0.32, 0.1], hang: [3.2, 0.62], over: 2.1 };
const GRAV = 24 /* actors/actor.js */, prey = () => G.player, xz = (k) => NODES[k], POCKET = 'b0';
const ways = {}; for (const L of LANES) { L.pts = [xz(L.a), ...L.by, xz(L.b)]; L.len = L.pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - L.pts[i - 1][0], p[1] - L.pts[i - 1][1]) : 0), 0); (ways[L.a] = ways[L.a] || []).push([L.b, L, false]); (ways[L.b] = ways[L.b] || []).push([L.a, L, true]); }
/* the nearest a line of points comes to (x, z) */
function near(pts, x, z) { let b = 1e9; for (let i = 0; i < pts.length - 1; i++) { const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, l = dx * dx + dz * dz, t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0; b = Math.min(b, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return b; }

export const Hunt = {
  m: null, stage: null, at: 'p1', path: [], think: 0, still: 0, log: { flights: 0, passes: 0 },
  /* once she is out in the open field she keeps to it: run to a stand between two banks, she could not be ridden out of them */
  has(L) { return !(this.stage === 'free' && this.afield && !L.far) && (!L.far || Fort.broken) && (!L.gate || Fort.open(L.gate)); },
  begin(m, kind) {
    this.m = m; this.kind = kind; this.want = null; this.shown = false; this.gate = null; this.stage = kind === 'stone' ? 'lying' : 'loose'; this.at = kind === 'stone' ? POCKET : 'px'; this.path = []; this.still = 9; this.think = 0; this.lane = null; this.ran_ = 0; this.fright = 0; this.t0 = G.t; this.home = 0; this.log = { flights: 0, passes: 0 };
    Fort.show(true, kind === 'stone' ? ['wall', 'green'] : []); this.dress(m); this.stone(); this.made.was = null; m.state = 'loose'; m.hunt = this; m.act = kind === 'stone' ? 'flat' : 'graze'; if (kind === 'done') { Fort.ruin(); this.keep(); } else if (this.stage === 'loose') G.emit('hareLoose', m);
  },
  /* what is in her besides a hare (fx/harelight.js): the signs in her coat, the line she leaves; at the top of a leap she hangs; and she is a moment
     ahead of her own footfalls */
  dress(m) {
    this.light?.end(); const light = this.light = new LightBody(m, G.scene); this.coat = windCoat(light.u.uLit); m.rig.mesh.material = this.coat; m.rig.tack.material = windTack(light.u.uLit); if (this.kind === 'done') light.k = 0; if (!this.track) { this.track = new Track(); G.scene.add(this.track.mesh); } this.track.clear(); this.steps = []; this.eye = 0;
    const hoof = m.hoof, physics = m.physics; m.hoof = (g) => { this.steps.push([G.t + (m.state === 'ridden' ? WIND.late[1] : WIND.late[0]), g]); };
    m.physics = (dt) => { if (!m.grounded && Math.abs(m.vel.y) < WIND.hang[0]) m.vel.y += GRAV * WIND.hang[1] * dt; physics.call(m, dt); }; this.heard = () => { while (this.steps.length && this.steps[0][0] <= G.t) hoof.call(m, this.steps.shift()[1]); };
  },
  /* each frame, whoever has the ordering of her */
  shine(dt) {
    const m = this.m; if (!m || !this.light) return; const u = this.coat.wind, near = clamp(1 - Math.hypot(m.pos.x - STONE.x, m.pos.z - STONE.z) / 48, 0, 1), run = clamp(m.v / 11, 0, 1), sees = !!m.look && m.v < 0.5 && m.dist(prey()) < 34;
    u.uRun.value = damp(u.uRun.value, run, run > u.uRun.value ? 7 : 1.6, dt); u.uNear.value = damp(u.uNear.value, this.stage === 'lying' ? 1.6 : near * near, 3, dt); u.uFlow.value += dt * (1.2 + m.v * 0.75);
    this.eye = damp(this.eye, sees || this.stage === 'lying' ? 1 : 0, sees ? 3 : 6, dt); u.uLook.value = this.eye; if (sees && (this.ear = (this.ear || 0) - dt) <= 0) { this.ear = 0.8; const p = prey(); m.anim.hear(p.pos.x, p.pos.z); }
    this.track.tick(dt, m, 0.55 + 0.45 * run); this.heard();
  },
  /* and how much of her is light, once she stands as she will be drawn */
  glow(dt) {
    const m = this.m; if (!m || !this.light) return;
    /* loose, she is light; lain down at the stone it goes from her into it, and there is a hare; let go she takes it up again, and had she is a hare for good (Session 3849) */
    const wild = this.stage === 'loose' || this.stage === 'free' && m.state !== 'ridden'; this.lain = this.stage === 'lying' ? (this.lain || 0) + dt : 0;
    this.light.tick(dt, wild || this.lain > 0 && this.lain < 0.5 ? 1 : 0, wild ? 1.7 : this.stage === 'lying' ? 0.36 : 0.9, this.stage === 'lying' && this.made ? this.made.heart : null);
  },
  end() { if (this.track) this.track.clear(); this.light?.end(); this.light = null; if (this.m) this.m.hunt = null; this.m = null; this.stage = null; Fort.show(false); },
  /* every place she could go, with how far it is and the lanes to it. From the middle of a lane both its ends are ways out, by what is left of it */
  reach(p) {
    const D = {}, open = [], q = this.m.pos, add = (k, d, from, pts, L) => { if (D[k] && D[k].d <= d) return; D[k] = { d, from, pts, L }; if (!open.includes(k)) open.push(k); };
    /* `shut`: a lane she will not take because you are in it, or by it */
    const barred = (pts, L) => { const n = near(pts, p.pos.x, p.pos.z); return n < (L && L.strait ? WITS.gap : WITS.pass); };
    if (this.lane && this.path.length) {
      const L = this.lane, on = this.path[0].pts.slice(this.path[0].i); 
      const fwd = [[q.x, q.z], ...on], done = this.path[0].pts.slice(0, this.path[0].i).reverse(), back = [[q.x, q.z], ...done];
      const len = (a) => a.reduce((n, c, i) => (i ? n + Math.hypot(c[0] - a[i - 1][0], c[1] - a[i - 1][1]) : 0), 0), free = (pts) => { if (!L.gate || Fort.open(L.gate)) return true; return near(pts, ...middle(L.gate)) > 1.2; };
      if (free(fwd) && !barred(fwd.length > 1 ? fwd : [fwd[0], fwd[0]], L)) add(this.path[0].to, len(fwd), null, fwd, L); if (free(back) && !barred(back.length > 1 ? back : [back[0], back[0]], L)) add(this.path[0].of, len(back), null, back, L);
    } else add(this.at, 0, null, [[q.x, q.z], xz(this.at)], null);
    while (open.length) { let b = 0; for (let i = 1; i < open.length; i++) if (D[open[i]].d < D[open[b]].d) b = i; const k = open.splice(b, 1)[0];
      for (const [to, L, rev] of ways[k] || []) if (this.has(L) && !(D[to] && D[to].d <= D[k].d + L.len) && !barred(L.pts, L)) add(to, D[k].d + L.len, k, rev ? L.pts.slice().reverse() : L.pts, L); }
    return D;
  },
  /* the best of them: far from you, and not far to go. Null where nothing is better than where she is */
  choose(p) {
    const D = this.reach(p), here = this.m.dist(p); let best = null, bs = -1e9;
    for (const k in D) { const n = xz(k), dp = Math.hypot(n[0] - p.pos.x, n[1] - p.pos.z), s = Math.min(dp, this.stage === 'free' ? 60 : 48) - D[k].d * (this.stage === 'free' ? 0.3 : 0.12) + this.ring(k); if (s > bs) { bs = s; best = k; } }
    if (!best || Math.hypot(xz(best)[0] - p.pos.x, xz(best)[1] - p.pos.z) < Math.min(here + 1.5, 20)) return null;
    const P = []; for (let k = best; k; k = D[k].from) P.unshift({ to: k, of: D[k].from, pts: D[k].pts, L: D[k].L, i: 1 }); return P;
  },
  /* and once she has been shut in anywhere and has had to leap you to be out of it, she is for the stone: every dead end is a way to it */
  ring(k) { let w = 0; if (k === POCKET && G.t < this.home) return WITS.home[1]; if (this.stage !== 'free') for (const q of RINGS) if (q.on.includes(k) && q.gates.every((g) => Fort.open(g))) w = Math.max(w, q.worth); return w; },
  go(P) {
    /* the first step's `of` is the end she would turn back to */
    const f = P[0]; if (!f.of) f.of = this.lane && this.path.length ? (f.to === this.path[0].to ? this.path[0].of : this.path[0].to) : this.at;
    if (f.L === this.lane && this.path.length && f.L) { const was = this.path[0], same = f.to === was.to; f.pts = same ? was.pts : was.pts.slice().reverse(); f.i = same ? was.i : f.pts.length - was.i; f.of = same ? was.of : was.to; if (!same) this.log.passes++; }
    this.path = P; this.lane = f.L; this.past = false;
  },
  /* each frame, in place of what a mount left alone does (game/hares.js) */
  tick(dt, p) {
    const m = this.m; Fort.wake(this.stage !== 'loose'); Fort.tick(dt); if (this.stage === 'kept') { this.loaned(dt); return this.kept(dt); } if (m.state === 'stand' && this.stage === 'had') return this.hers() && !this.lent(); m.state = 'loose';
    /* she has lain down against it: it is uncovered, once, and she does not stir for that nor for the touch */
    if (this.stage === 'lying' && !this.shown && G.t > this.t0 + 1.2 && !this.made.had()) { this.shown = true; this.made.reveal(); } if (Moment.on && this.stage === 'lying') { this.path.length = 0; m.act = 'flat'; m.look = p.pos; this.steer(dt, 0, m.yaw); return true; }
    const d = m.dist(p), v = Math.hypot(p.vel.x, p.vel.z), fear = p.dead ? 0 : this.stage === 'free' ? (tired(this.ran_) > 0 ? WITS.free : 0) : WITS.near[p.sneak ? 0 : v > 4.5 ? 2 : 1]; this.still += dt; m.jk = null;
    if (this.stage === 'free') {
      if (this.at === 'h2' || this.at === 'm1') this.afield = true;
      if (d < LAST.lend && !p.dead) p.mp = p.mpMax; /* the wind that is awake here is what you run on, and not your own */
      if (this.fright) { m.act = 'watch'; m.look = p.pos; const W = this.out(p), q = W.pts[1]; this.steer(dt, 0, Math.atan2(m.pos.x - q[0], m.pos.z - q[1])); if (G.t < this.fright) return true; this.fright = 0; this.bolt(p, W); }
    }
    if (this.stage === 'free' && G.t > this.off_ && d < WITS.have && Math.abs(p.pos.y - m.pos.y) < 2 && !p.dead) { this.stage = 'had'; this.m.v = Math.min(this.m.v, 2); this.path = []; say('hare_thump', m.pos, 1); }
    if (this.stage === 'had') { this.steer(dt, 0, m.yaw); if (m.v < 0.2) { m.v = 0; m.state = 'stand'; m.act = 'stand'; m.actT = 3; if (!this.hers()) Ride.mine = m; G.emit('hareHad', m); } return true; }
    if ((this.think -= dt) <= 0 && !p.dead) {
      this.think = 0.12; const going = this.path.length > 0;
      if (going) { /* a way that has been shut, or that you have got into, is thought of again */
        const ahead = this.path.slice(0, 3); if (ahead.some((s, i) => (s.L && !this.clear(s, i === 0 ? m.pos : null)) || (!this.past && s.L && near(i ? s.pts : [[m.pos.x, m.pos.z], ...s.pts.slice(s.i)], p.pos.x, p.pos.z) < (s.L.strait ? WITS.gap : WITS.pass)))) { const P = this.choose(p); if (P) this.go(P); else if (this.stage !== 'free' && !this.corner(p, d)) this.path.length = 0; }
      } else if (this.stage === 'lying') { if (d > WITS.lie + 2) { /* down, she stays down while you are by, whichever side of her you go to */ this.stage = 'loose'; m.act = 'watch'; this.shown = false; G.emit('hareLost', m); } }
      else if (d < fear || (this.still < 0.5 && d < fear + WITS.calm)) { const P = this.choose(p); if (P) { this.go(P); this.log.flights++; this.ran = d < 10;  if (this.still > 1) say('hare_thump', m.pos, 0.8); } else if (!this.corner(p, d) && d < 5) this.by(p); }
    }
    /* free of the fort she has so much running left in her, and no more: she is slower by the second while you are after her (`LAST.tire`) */
    if (this.stage === 'free' && this.path.length && d < 90) this.ran_ += dt; const left = this.stage === 'free' ? tired(this.ran_) : 0, top = this.stage === 'free' ? left : WITS.top; if (this.stage === 'free' && !left) this.path.length = 0;
    if (!this.path.length) {
      this.past = false; if (this.at === POCKET) this.home = 0;
      if (this.stage === 'loose') { if (this.gate) G.emit('hareSlipped', this.gate); if (this.ran) G.emit('hareFled', m); } this.gate = null; this.ran = false; this.steer(dt, 0, this.stage === 'lying' ? Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z) : m.yaw); if (this.stage !== 'lying') m.act = d < fear + 9 ? 'stand' : this.still < WITS.watch ? 'up' : 'graze'; m.look = d < 34 && this.stage !== 'lying' ? p.pos : null; return true;
    }
    this.still = 0; m.look = null; m.act = 'stand';
    let s = this.path[0], t = s.pts[s.i], dx = t[0] - m.pos.x, dz = t[1] - m.pos.z, l = Math.hypot(dx, dz);
    const last = this.path.length === 1 && s.i === s.pts.length - 1;
    if (l < (last ? 1.1 + m.v * 0.09 : 1.5 + m.v * 0.06)) { s.i++; if (s.i >= s.pts.length) { if (s.L && GATES[s.L.gate] && !Fort.broken) this.gate = s.L.gate; this.at = s.to; this.path.shift(); this.lane = this.path.length ? this.path[0].L : null; } if (!this.path.length) return true; s = this.path[0]; t = s.pts[s.i]; dx = t[0] - m.pos.x; dz = t[1] - m.pos.z; l = Math.hypot(dx, dz); }
    /* what is after the next turn, so that she is slow enough for it */
    const n = s.pts[s.i + 1] || (this.path[1] && this.path[1].pts[1]), to = Math.atan2(-dx, -dz), off = Math.abs(angDelta(m.yaw, to)), bend = n ? Math.abs(angDelta(to, Math.atan2(-(n[0] - t[0]), -(n[1] - t[1])))) : 2.4;
    this.steer(dt, Math.min(top, Math.sqrt(((4 + 7 / (0.25 + bend)) * (this.stage === 'free' ? LAST.bend : 1)) ** 2 + 2 * 24 * Math.max(0, l - 1.2))) * (off > 1.2 ? 0.45 : off > 0.6 ? 0.75 : 1), to);
    if (this.stopped > 0.35) { this.stopped = 0; m.vel.y = 7; m.grounded = false; m.airT = 0; const P = this.choose(p); if (P) this.go(P); }
    return true;
  },
  /* whether a leg of her way can still be gone: its gate open, or behind her already */
  clear(s, from) { const L = s.L; if (L.far && !Fort.broken) return false; if (!L.gate || Fort.open(L.gate)) return true; if (!from) return false; return near([[from.x, from.z], ...s.pts.slice(s.i)], ...middle(L.gate)) > 1.2; },
  steer(dt, want, yaw) {
    const m = this.m, y0 = m.yaw, off = angDelta(m.yaw, yaw), rate = WITS.turn * dt; m.yaw += clamp(off, -rate, rate); m.turn = dt > 0 ? angDelta(y0, m.yaw) / dt * 0.6 : 0; this.jk = damp(this.jk || 0, m.v > 4 && Math.abs(off) > 0.7 ? Math.sign(off) : 0, 14, dt); m.s.jink = this.jk;
    if (m.grounded) m.v = want > m.v ? Math.min(want, m.v + WITS.quick * dt) : damp(m.v, want, want ? 7 : 6, dt); if (m.v < 0.05 && !want) m.v = 0;
    const hit = m.go(dt); this.stopped = hit && want > 1 ? (this.stopped || 0) + dt : 0; m.cap = 4;
  },
  held(p) { const m = this.m; return EXITS.every((g) => { if (!Fort.open(g)) return true; const [x, z] = middle(g); return Math.hypot(p.pos.x - x, p.pos.z - z) < Math.hypot(m.pos.x - x, m.pos.z - z) + 1.5; }); },
  /* nowhere to go. Behind the round house she lies down against the stone; true if she has */
  corner(p, d) {
    const m = this.m, b = xz(POCKET); if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 7 || d > WITS.lie + 2 || this.stage === 'free' || !this.held(p)) return false;
    if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 1.6) { if (!this.path.length || this.path[this.path.length - 1].to !== POCKET) { this.path = [{ to: POCKET, of: 'b1', pts: [[m.pos.x, m.pos.z], b], L: this.lane || LANES.find((L) => L.a === 'b1' && L.b === 'b0'), i: 1 }]; this.lane = this.path[0].L; } return true; }
    if (this.stage !== 'lying') { say('hare_thump', m.pos, 0.7); this.stage = 'lying'; G.emit('hareCornered', m); } this.path.length = 0; this.lane = null; this.at = POCKET; m.act = 'flat'; return true;
  },
  /* nowhere to go and no stone: by you, on the side there is most of, and off the ground as she does it, higher than your head */
  by(p) {
    const d0 = this.m.dist(p); let best = null, bd = 0; for (const [to, L, rev] of ways[this.at] || []) if (this.has(L)) { const n = xz(to), e = Math.hypot(n[0] - p.pos.x, n[1] - p.pos.z); if (e > bd) { bd = e; best = { to, of: this.at, pts: rev ? L.pts.slice().reverse() : L.pts, L, i: 1 }; } }
    /* a place beside you, on whichever side is the clearer, before the rest of the lane */
    if (best) { const m = this.m, dx = best.pts[1][0] - m.pos.x, dz = best.pts[1][1] - m.pos.z, l = Math.hypot(dx, dz) || 1, Z = G.Zones.vale; let side = null; for (const o of [2.5, -2.5, 1.9, -1.9]) { const x = p.pos.x - dz / l * o, z = p.pos.z + dx / l * o; if (!side && !Z.blocked(x, p.pos.y + 1, z, 0.8)) side = [x, z]; } const n = xz(best.to); best = { ...best, pts: [[m.pos.x, m.pos.z], ...(side ? [side] : []), ...best.pts.slice(1, -1).filter((q) => Math.hypot(q[0] - n[0], q[1] - n[1]) < Math.hypot(p.pos.x - n[0], p.pos.z - n[1])), n] }; }
    if (best) { this.path = [best]; this.lane = best.L; this.past = true; /* once begun it is finished */ this.home = G.t + WITS.home[0]; this.log.passes++; this.think = 1.1; if (d0 < 6.5) { this.m.vel.y = Math.sqrt(2 * GRAV * WIND.over); this.m.grounded = false; this.m.airT = 0; say('gust', this.m.pos, 0.8); } }
  },
  /* the stone has given the sprint (game/earned.js): the wind it wakes opens everything, and she is off */
  woke() {
    const p = G.player, kept = this.stage === 'kept'; if (!this.m || Fort.broken) return; say('body_slam', p.pos, 0.5); G.cam?.shake(0.45); G.fx?.footDust(p.pos, 30); Fort.burst(); if (!kept) this.start();
  },
  /* the fright, and the run after it */
  start() {
    this.stage = 'free'; this.ran_ = 0; this.afield = false; this.fright = G.t + LAST.fright; this.off_ = G.t + LAST.clear; /* away, before she can be had */ this.path = []; this.lane = null; this.at = POCKET; say('hare_thump', this.m.pos, 1); G.emit('hareFree', this.m);
  },
  /* off, by whichever of the three ways out has most room between it and you, and nothing puts her off it: one who stood where the stone is touched stood in two of them, and she never
     went at all (measured, Session 3964). Close by you, she goes over your head */
  out(p) {
    const m = this.m; let best = null, bd = -1; for (const g of EXITS) { const L = LANES.find((q) => q.gate === g), rev = L.b === POCKET, pts = rev ? L.pts.slice().reverse() : L.pts, n = near([[m.pos.x, m.pos.z], ...pts.slice(1)], p.pos.x, p.pos.z) + (g === 'B2' ? 1.5 : 0) /* over the bank and out to the west is the better sight */; if (n > bd) { bd = n; best = { to: rev ? L.a : L.b, of: POCKET, pts, L, i: 1 }; } } return best;
  },
  bolt(p, way) {
    const m = this.m, D = { [way.to]: 0 }, by = {}, Q = [way.to]; /* and from there the shortest way to the open field, all of it one flight */
    while (Q.length) { Q.sort((a, b) => D[a] - D[b]); const k = Q.shift(); for (const [to, L, rev] of ways[k] || []) if (this.has(L) && L !== way.L && to !== POCKET && !(D[to] <= D[k] + L.len)) { D[to] = D[k] + L.len; by[to] = { to, of: k, pts: rev ? L.pts.slice().reverse() : L.pts, L, i: 1 }; Q.push(to); } }
    const rest = []; for (let k = LAST.field; by[k]; k = by[k].of) rest.unshift(by[k]); this.path = [way, ...rest]; this.lane = way.L; this.past = true; this.think = 0;
    if (m.dist(p) < 3) { m.v = 8; m.vel.y = Math.sqrt(2 * GRAV * WIND.over); m.grounded = false; m.airT = 0; say('gust', m.pos, 0.9); }
  },
  /* the stone's touch, made once, when there is first a chase */
  stone() {
    if (this.made) return; const n = [Math.sin(STONE.yaw), Math.cos(STONE.yaw)], y = Math.min(...[-1.5, 0, 1.5].map((s) => heightAt(STONE.x + n[0] * 0.5 + n[1] * s, STONE.z + n[1] * 0.5 - n[0] * s)));
    this.made = earnStone({ id: 'stone:fort', zone: 'vale', ...STONE, y, r: 3.4, move: 'swift', into: 'feet', reveal: false, there: () => Fort.on, when: () => this.stage === 'lying' || this.stage === 'kept' || Fort.broken,
      off: () => !Fort.on || !!Ride.phase || this.stage === 'loose' /* loose, it asks for nothing: this stone is never said to be cold */, then: () => this.woke() });
  },
  /* ---- for whoever she belongs to (game/sitters.js; Session 3830), by `G.hareHunt`. `hers()`: she is not yours to ride, and her rein is there to be taken */
  hers() { return !!(G.sitters && G.sitters.hers()); },
  /* run down after the stone, she lets you up, and is ridden back to him (Session 3964; his "I couldn't manage to ride it"): his all the same */
  lent() { return this.stage === 'had' && Fort.broken && this.hers(); },
  /* borrowed (Session 3978; Michael, 28 Dec 2026: "Ride her any time you're at Hodge's camp. She goes home when you're done"). `loan`: null; 'out', while you ride her or have only just got
     down; 'home', while she is on her own way back. She is his: nothing of it is saved, no whistle brings her, and `S.w.horse` is another beast's */
  loan: null, ready() { return this.stage === 'kept' && this.kind === 'done' && this.hers() && !this.want; },
  mine() { return this.lent() || this.ready(); },
  /* how far she goes: anywhere in the vale, but not over the pass into the next region, nor out along the jetty to the ships. There she turns round under you */
  leash(m, dt) {
    const w = REGIONS.vale.ways[0], over = -HALF - m.pos.x, near = -over < LOAN.pass[this.homing ? 1 : 0] && Math.abs(m.pos.z - w.at) < w.half + 20, [bx, bz] = QUAY, ship = Math.hypot(m.pos.x - bx, m.pos.z - bz) < LOAN.ship[this.homing ? 1 : 0];
    if (!near && !ship) { this.homing = false; return false; } if (!this.homing) { this.homing = true; G.emit('hareWont', near ? 'pass' : 'ship'); }
    const to = near ? -Math.PI / 2 : Math.atan2(m.pos.x - 318, m.pos.z - 351), k = 3.2 * dt; m.yaw += clamp(angDelta(m.yaw, to), -k, k); m.gear = near ? 2 : 1; return true;
  },
  /* got down from: she waits by you a little, in case; then she goes, over whatever is in the way, and once nobody sees her she is there */
  loaned(dt) {
    const m = this.m, p = prey(), q = G.sitters.bed ? G.sitters.bed() : null; if (!this.loan || !q) return; if (Ride.phase) { if (Ride.mount === m) { this.loan = 'out'; this.left = 0; } return; }
    if (Ride.mine === m) Ride.mine = Ride.all.find((o) => o.own) || null; if (this.loan === 'out') { this.homing = false; this.left += dt; const d = m.dist(p); if (d < LOAN.stays[0] && this.left < LOAN.stays[1]) return; this.loan = 'home'; say('hare_thump', m.pos, 1); }
    const dx = q.x - m.pos.x, dz = q.z - m.pos.z, l = Math.hypot(dx, dz), c = G.camera.position; if (l < 12) { this.loan = null; m.to = null; this.want = { x: q.x, z: q.z, yaw: q.yaw, t: 0 }; return; }
    if (Math.hypot(c.x - m.pos.x, c.z - m.pos.z) > LOAN.gone || (m.dist(p) > 25 && !onScreen(m.pos.x, m.pos.y + 1, m.pos.z) && (!onScreen(q.x, heightAt(q.x, q.z) + 1, q.z) || Math.hypot(c.x - q.x, c.z - q.z) > 120))) { this.loan = null; m.to = null; this.put(q.x, q.z, q.yaw); return; }
    m.to = [q.x, q.z, LOAN.pace];
  },
  /* the west field lies within the wind that turns one back from the edge of the land: it holds off while she is run down there and ridden home */
  lax(p) { if (!this.m || G.zone !== 'vale' || !(this.stage === 'free' || this.lent())) return (this.lull = false); const k = this.lull ? 1 : 0; return (this.lull = p.pos.x > [-985, -1008][k] && Math.hypot(p.pos.x - RATH.x, p.pos.z - RATH.z) < [130, 160][k]); },
  /* where she will take you: round the fort. Past its fields she turns for home, whoever is on her back */
  bound(m, dt) {
    const far = Math.hypot(m.pos.x - RATH.x, m.pos.z - RATH.z); if (!this.homing && (far > LAST.fields[0] || m.pos.x < -996)) { this.homing = true; G.emit('hareHome', m); } else if (this.homing && far < LAST.fields[1] && m.pos.x > -978) this.homing = false;
    if (!this.homing) return false; const off = angDelta(m.yaw, Math.atan2(m.pos.x - RATH.x, m.pos.z - RATH.z)), k = 2.6 * dt; m.yaw += clamp(off, -k, k); m.gear = 2; return true;
  },
  /* her rein taken, at the stone or after the last run: she stands, and the hunt is over */
  rein() { const m = this.m; if (!m || this.stage === 'kept') return false; this.keep(); m.yaw0 = m.yaw; G.emit('hareRein', m); return true; },
  keep() { const m = this.m; this.stage = 'kept'; this.loan = null; this.homing = false; if (Ride.mine === m && this.hers()) Ride.mine = Ride.all.find((o) => o.own) || null; this.path = []; this.lane = null; this.want = null; m.state = 'stand'; m.act = 'stand'; m.actT = 3; m.look = null; m.v = Math.min(m.v, 3); },
  /* she is to be at a place, looking a way, and graze there: walked to it where you would see her put there */
  stand(x, z, yaw = 0) { const m = this.m; if (!m) return false; if (this.stage !== 'kept') this.keep(); if (m.dist(prey()) > 45 || !onScreen(m.pos.x, m.pos.y + 1, m.pos.z) && !onScreen(x, heightAt(x, z) + 1, z)) { this.put(x, z, yaw); return true; } this.want = { x, z, yaw, t: 0 }; return true; },
  put(x, z, yaw) { const m = this.m; this.want = null; m.pos.set(x, G.Zones.vale.groundAt(x, z, heightAt(x, z) + 0.6), z); m.vel.set(0, 0, 0); m.v = 0; m.yaw = yaw; m.state = 'stand'; m.act = 'graze'; m.actT = 9; if (this.track) this.track.clear(); },
  /* a hare who is somebody's, each frame: true while she is on her way to where she is to stand */
  kept(dt) {
    const m = this.m, w = this.want; if (!w) return false; const dx = w.x - m.pos.x, dz = w.z - m.pos.z, l = Math.hypot(dx, dz); w.t += dt; m.state = 'loose'; m.jk = null; m.act = 'stand';
    if (l > 0.7 && w.t < 14) { this.steer(dt, Math.min(4.5, 1 + l * 0.9), Math.atan2(-dx, -dz)); return true; }
    if (l > 0.7) { this.put(w.x, w.z, w.yaw); return false; } this.steer(dt, 0, w.yaw); if (Math.abs(angDelta(m.yaw, w.yaw)) < 0.1 && m.v < 0.2) { this.want = null; m.v = 0; m.state = 'stand'; m.act = 'graze'; m.actT = 9; } return true;
  },
};
/* a mount left alone is the chase's while there is one */
const alone = HareMount.prototype.alone; HareMount.prototype.alone = function (dt, p) { if (this.hunt) this.hunt.shine(dt); if (this.hunt && p && this.state !== 'ridden' && this.hunt.tick(dt, p)) { this.snortT -= dt; this.pose(dt, this.look || null, false); this.hunt.glow(dt); return; } alone.call(this, dt, p); if (this.hunt) this.hunt.glow(dt); };
/* there while its link is, by the world's flag, and put by with it */
const sync = Ride.sync; Ride.sync = function () { sync.call(this); const kind = G.started && !G.opening && G.zone === 'vale' ? flag('harehunt') || (G.sitters && G.sitters.hare()) || null : null; let m = kind && this.all.find((o) => o instanceof HareMount);
  /* in the game itself, where there is no link to stand her up: the post rider's own, beside whatever horse is yours */
  if (kind && !m) { m = new HareMount({ id: 'hare:dorcas', zone: 'vale', x: NODES.px[0], z: NODES.px[1], yaw: Math.PI / 2, horse: 'hare' }); m.theirs = true; G.scene.add(m.root); this.all.push(m); }
  if (!kind) { const i = this.all.findIndex((o) => o.theirs); if (i >= 0) { const [o] = this.all.splice(i, 1); o.root.parent?.remove(o.root); if (this.mount === o) this.mount = this.all[0] || null; } }
  if (m && Hunt.m !== m) Hunt.begin(m, kind); else if (!m && Hunt.m) Hunt.end(); else if (m && kind === 'done' && Hunt.kind !== 'done') { Hunt.kind = kind; if (Hunt.stage !== 'kept') Hunt.keep(); }
  /* hers is not a back you get up on: another of yours by you is asked for before her */
  if (m && !this.phase && Hunt.hers() && !Hunt.mine() && this.all.length > 1) { let b = null, bd = 1e9; for (const o of this.all) if (o !== m) { const d = o.dist(G.player); if (d < bd) { bd = d; b = o; } } this.mount = b; } };
const asked = Ride.prompt; Ride.prompt = function (look) {
  if (!this.mount || this.mount !== Hunt.m || !Hunt.hers()) return asked.call(this, look); if (this.phase) return asked.call(this, look); if (!Hunt.mine()) return null;
  const q = asked.call(this, look); if (!q || !Hunt.ready()) return q; const o = look && look(); if (o && o.d < this.mount.dist(G.player)) return null; /* Hodge beside her is spoken to first */
  return { ...q, label: 'Ride Dorcas', go: () => { const first = !Hunt.loan; Hunt.loan = 'out'; Hunt.left = 0; Hunt.m.to = null; q.go(); if (!this.phase) { if (first) Hunt.loan = null; } else if (first) G.emit('hareLent', Hunt.m); } };
};
const called = Ride.whistle; Ride.whistle = function () { if (this.mount && this.mount === Hunt.m && Hunt.hers() && !(this.mine && this.mine.own)) return; return called.apply(this, arguments); };
addSpot({ id: 'hare:rein', zone: 'vale', get x() { return Hunt.m ? Hunt.m.pos.x : 0; }, get z() { return Hunt.m ? Hunt.m.pos.z : 0; }, r: 2.7, label: 'Take the rein', when: () => !!Hunt.m && Hunt.hers() && !Hunt.lent() && (Hunt.stage === 'lying' || Hunt.stage === 'had') && !Moment.on, act: () => Hunt.rein() });
/* the gates and the stone, to use */
for (const id in GATES) { const T = GATES[id], x = (T.a[0] + T.b[0]) / 2, z = (T.a[1] + T.b[1]) / 2; let y = null; addSpot({ id: 'hare:gate:' + id, zone: 'vale', x, z, r: 3.1, get label() { return Fort.open(id) ? 'Shut the gate' : 'Open the gate'; }, when: () => Fort.on && !Fort.broken && !Ride.phase,
  act() { const p = G.player, m = Hunt.m; if (Fort.push(id, [{ x: p.pos.x, z: p.pos.z, r: 0.45 }, { x: m.pos.x, z: m.pos.z, r: 1.3 }])) { say('door', { x, y: y ??= heightAt(x, z), z }, 0.6); Hunt.think = 0; } else say('deny'); } }); }
/* the turning stones answer at both of each pair, standing or down */
for (const id in TURNS) { const [x, z] = middle(id); addSpot({ id: 'hare:turn:' + id, zone: 'vale', x, z, r: 3.6, label: 'Turn the stones', when: () => Fort.on && !Fort.broken && !Ride.phase,
  act() { const p = G.player, m = Hunt.m, pr = TURNS[id].pair; if (Fort.turn(pr, [{ x: p.pos.x, z: p.pos.z, r: 0.8 }, { x: m.pos.x, z: m.pos.z, r: 1.5 }])) { say('door', { x, y: p.pos.y, z }, 0.9); say('body_slam', { x, y: p.pos.y, z }, 0.35); G.cam?.shake(0.12); G.fx?.footDust(p.pos, 14); Hunt.think = 0; } else say('deny'); } }); }
const ridden = HareMount.prototype.ridden; HareMount.prototype.ridden = function (dt, ctl) { const H = this.hunt; if (H) H.shine(dt); ridden.call(this, dt, H && (H.lent() ? H.bound(this, dt) : H.loan && H.leash(this, dt)) ? false : ctl); if (this.hunt) this.hunt.glow(dt); };
G.hareHunt = Hunt;
