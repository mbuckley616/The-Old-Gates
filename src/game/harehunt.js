// Running down the giant hare at the ring fort (Session 3808; docs/story/the-sitters.md, answer A, approved 27 Dec 2026: "You cannot
// outrun her. Touch the stone and you can"). On its test links alone (`hare-chase`, `hare-stone`; the world's flag `harehunt`, set by them and
// by nothing else). The place is world/harefort.js; the beast is the one you ride (game/hares.js).
//   what she knows   you, when you are near, and the ground as it lies: the lanes of the fort, and which gates are shut. She learns nothing,
//                    is never quicker than she is and goes through nothing: her body is stepped by the land's own rules, as yours is.
//   what she does    left alone she sits up, looks, and crops the grass. Come near and she goes to whatever place she can reach that is
//                    furthest from you, by a way that does not pass you. Best of all she likes a ring, which has no end to be caught in: the
//                    ditch while both its gates are open, and then the round house while the gate behind it is. Shut one gate of a ring and
//                    it is a ring no more. Where there is room she will go by you; in a lane or a gateway not.
//   how she is had   in every straight line she is more than twice as fast as you. A gate shut is a way she has not got. When all that is
//                    left is the lane behind the round house, and its gate is shut, and you stand in its mouth, she lies down against
//                    the old stone and lets you come. Anywhere else she is never held: she finds the room to go by.
//   the stone        dark, and asking for nothing, while she is loose. As she lies down against it its signs light, and it gives the wind's
//                    sprint to your hand (game/earned.js); let her go again and it is dark again. The wind it wakes throws every gate
//                    open and lays two stretches of the hurdles flat, and she is off over the fields. You are as quick as she is
//                    now, and have the longer wind. Within a stride of her she stops, and will be ridden.
// There is no way to lose it, and it may be left and come back to. No word is spoken: what is said on the screen is said already elsewhere
// in the game, but for the gates' prompts, which are plain. Co-op: she flees one player, `prey`, asked for in one place.
import { G, say } from './ctx.js';
import { flag } from './state.js';
import { earnStone } from './earned.js';
import { addSpot } from './play.js';
import { Ride } from './ride.js';
import { HareMount } from './hares.js';
import { Fort, GATES, LANES, middle, NODES, STONE, TURNS } from '../world/harefort.js';
import { Track, windCoat } from '../fx/harelight.js';
import { heightAt } from '../world/land.js';
import { angDelta, clamp, damp } from '../core/util.js';

/* `near`: how close you come before she goes, metres: crept up on, walked up to, run at; `calm`: how much further off you must be
   for her to stay where she has got to; `pass`: the room she needs to go by you, and `gap`: in a lane; `lie`: how near you are when she
   lies down; `watch`: seconds she sits up and looks before she grazes; `turn`: how fast she comes round, radians a second; `have`: how near is caught;
   `free`: once the wind is woken, how near she lets you before she is off again, and `blown`: what is left of her wind by then, of a whole one: she has been run all morning;
   `home`: how long after a leap past you she is for the stone, seconds, and how much she would have it over anywhere else */
export const WITS = { near: [7, 13, 17], calm: 7, pass: 2.3, gap: 3.4, lie: 11, watch: 5, turn: 11, have: 2.7, free: 24, blown: 0.56, home: [25, 48] };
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
  has(L) { return (!L.far || Fort.broken) && (!L.gate || Fort.open(L.gate)); },
  begin(m, kind) {
    this.m = m; this.stage = kind === 'stone' ? 'lying' : 'loose'; this.at = kind === 'stone' ? POCKET : 'px'; this.path = []; this.still = 9; this.think = 0; this.lane = null; this.wind = 1; this.t0 = G.t; this.home = 0; this.log = { flights: 0, passes: 0 };
    Fort.show(true, kind === 'stone' ? ['wall', 'green'] : []); this.dress(m); this.stone(); this.made.was = null; m.state = 'loose'; m.hunt = this; m.act = kind === 'stone' ? 'flat' : 'graze';
  },
  /* what is in her besides a hare (fx/harelight.js): the signs in her coat, the line she leaves; at the top of a leap she hangs; and she is a moment
     ahead of her own footfalls */
  dress(m) {
    this.coat = windCoat(); m.rig.mesh.material = this.coat; if (!this.track) { this.track = new Track(); G.scene.add(this.track.mesh); } this.track.clear(); this.steps = []; this.eye = 0;
    const hoof = m.hoof, physics = m.physics; m.hoof = (g) => { this.steps.push([G.t + (m.state === 'ridden' ? WIND.late[1] : WIND.late[0]), g]); };
    m.physics = (dt) => { if (!m.grounded && Math.abs(m.vel.y) < WIND.hang[0]) m.vel.y += GRAV * WIND.hang[1] * dt; physics.call(m, dt); }; this.heard = () => { while (this.steps.length && this.steps[0][0] <= G.t) hoof.call(m, this.steps.shift()[1]); };
  },
  /* each frame, whoever has the ordering of her */
  shine(dt) {
    const m = this.m; if (!m) return; const u = this.coat.wind, near = clamp(1 - Math.hypot(m.pos.x - STONE.x, m.pos.z - STONE.z) / 48, 0, 1), run = clamp(m.v / 11, 0, 1), sees = !!m.look && m.v < 0.5 && m.dist(prey()) < 34;
    u.uRun.value = damp(u.uRun.value, run, run > u.uRun.value ? 7 : 1.6, dt); u.uNear.value = damp(u.uNear.value, this.stage === 'lying' ? 1.6 : near * near, 3, dt); u.uFlow.value += dt * (1.2 + m.v * 0.75);
    this.eye = damp(this.eye, sees || this.stage === 'lying' ? 1 : 0, sees ? 3 : 6, dt); u.uLook.value = this.eye; if (sees && (this.ear = (this.ear || 0) - dt) <= 0) { this.ear = 0.8; const p = prey(); m.anim.hear(p.pos.x, p.pos.z); }
    this.track.tick(dt, m, 0.55 + 0.45 * run); this.heard();
  },
  end() { if (this.track) this.track.clear(); if (this.m) this.m.hunt = null; this.m = null; this.stage = null; Fort.show(false); },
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
    const m = this.m; if (m.state === 'stand' && this.stage === 'had') return false; m.state = 'loose'; Fort.tick(dt);
    const d = m.dist(p), v = Math.hypot(p.vel.x, p.vel.z), fear = p.dead ? 0 : this.stage === 'free' ? WITS.free : WITS.near[p.sneak ? 0 : v > 4.5 ? 2 : 1]; this.still += dt; m.jk = null;
    if (this.stage === 'free' && d < WITS.have && Math.abs(p.pos.y - m.pos.y) < 2 && !p.dead) { this.stage = 'had'; this.path = []; say('hare_thump', m.pos, 1); }
    if (this.stage === 'had') { this.steer(dt, 0, m.yaw); if (m.v < 0.2) { m.v = 0; m.state = 'stand'; m.act = 'stand'; m.actT = 3; Ride.mine = m; G.emit('hareHad', m); } return true; }
    if ((this.think -= dt) <= 0 && !p.dead) {
      this.think = 0.12; const going = this.path.length > 0;
      if (going) { /* a way that has been shut, or that you have got into, is thought of again */
        const ahead = this.path.slice(0, 3); if (ahead.some((s, i) => (s.L && !this.clear(s, i === 0 ? m.pos : null)) || (!this.past && s.L && near(i ? s.pts : [[m.pos.x, m.pos.z], ...s.pts.slice(s.i)], p.pos.x, p.pos.z) < (s.L.strait ? WITS.gap : WITS.pass)))) { const P = this.choose(p); if (P) this.go(P); else if (!this.corner(p, d)) this.path.length = 0; }
      } else if (this.stage === 'lying') { if (d > WITS.lie + 2 || !this.corner(p, d)) { this.stage = 'loose'; m.act = 'watch'; } }
      else if (d < fear || (this.still < 0.5 && d < fear + WITS.calm)) { const P = this.choose(p); if (P) { this.go(P); this.log.flights++; if (this.still > 1) say('hare_thump', m.pos, 0.8); } else if (!this.corner(p, d) && d < 5) this.by(p); }
    }
    /* her wind: when she is free of the fort she runs on what a hare has, as she does with you up (game/hares.js) */
    const top = this.stage === 'free' ? (this.wind > 0 ? m.h.speed : m.pace[3]) : m.h.speed; if (this.stage === 'free') this.wind = this.path.length ? Math.max(0, this.wind - dt / m.h.stamina) : Math.min(1, this.wind + dt * 0.01);
    if (!this.path.length) {
      this.past = false; if (this.at === POCKET) this.home = 0; this.steer(dt, 0, this.stage === 'lying' ? Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z) : m.yaw); if (this.stage !== 'lying') m.act = d < fear + 9 ? 'stand' : this.still < WITS.watch ? 'up' : 'graze'; m.look = d < 34 && this.stage !== 'lying' ? p.pos : null; return true;
    }
    this.still = 0; m.look = null; m.act = 'stand';
    let s = this.path[0], t = s.pts[s.i], dx = t[0] - m.pos.x, dz = t[1] - m.pos.z, l = Math.hypot(dx, dz);
    const last = this.path.length === 1 && s.i === s.pts.length - 1;
    if (l < (last ? 1.1 + m.v * 0.09 : 1.5 + m.v * 0.06)) { s.i++; if (s.i >= s.pts.length) { this.at = s.to; this.path.shift(); this.lane = this.path.length ? this.path[0].L : null; } if (!this.path.length) return true; s = this.path[0]; t = s.pts[s.i]; dx = t[0] - m.pos.x; dz = t[1] - m.pos.z; l = Math.hypot(dx, dz); }
    /* what is after the next turn, so that she is slow enough for it */
    const n = s.pts[s.i + 1] || (this.path[1] && this.path[1].pts[1]), to = Math.atan2(-dx, -dz), off = Math.abs(angDelta(m.yaw, to)), bend = n ? Math.abs(angDelta(to, Math.atan2(-(n[0] - t[0]), -(n[1] - t[1])))) : 2.4;
    this.steer(dt, Math.min(top, Math.sqrt((4 + 7 / (0.25 + bend)) ** 2 + 2 * 24 * Math.max(0, l - 1.2))) * (off > 1.2 ? 0.45 : off > 0.6 ? 0.75 : 1), to);
    if (this.stopped > 0.35) { this.stopped = 0; m.vel.y = 7; m.grounded = false; m.airT = 0; const P = this.choose(p); if (P) this.go(P); }
    return true;
  },
  /* whether a leg of her way can still be gone: its gate open, or behind her already */
  clear(s, from) { const L = s.L; if (L.far && !Fort.broken) return false; if (!L.gate || Fort.open(L.gate)) return true; if (!from) return false; return near([[from.x, from.z], ...s.pts.slice(s.i)], ...middle(L.gate)) > 1.2; },
  steer(dt, want, yaw) {
    const m = this.m, y0 = m.yaw, off = angDelta(m.yaw, yaw), rate = WITS.turn * dt; m.yaw += clamp(off, -rate, rate); m.turn = dt > 0 ? angDelta(y0, m.yaw) / dt * 0.6 : 0; this.jk = damp(this.jk || 0, m.v > 4 && Math.abs(off) > 0.7 ? Math.sign(off) : 0, 14, dt); m.s.jink = this.jk;
    if (m.grounded) m.v = want > m.v ? Math.min(want, m.v + m.h.accel * dt) : damp(m.v, want, want ? 7 : 6, dt); if (m.v < 0.05 && !want) m.v = 0;
    const hit = m.go(dt); this.stopped = hit && want > 1 ? (this.stopped || 0) + dt : 0; m.cap = 4;
  },
  held(p) { const m = this.m; return EXITS.every((g) => { if (!Fort.open(g)) return true; const [x, z] = middle(g); return Math.hypot(p.pos.x - x, p.pos.z - z) < Math.hypot(m.pos.x - x, m.pos.z - z) + 1.5; }); },
  /* nowhere to go. Behind the round house she lies down against the stone; true if she has */
  corner(p, d) {
    const m = this.m, b = xz(POCKET); if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 7 || d > WITS.lie + 2 || this.stage === 'free' || !this.held(p)) return false;
    if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 1.6) { if (!this.path.length || this.path[this.path.length - 1].to !== POCKET) { this.path = [{ to: POCKET, of: 'b1', pts: [[m.pos.x, m.pos.z], b], L: this.lane || LANES.find((L) => L.a === 'b1' && L.b === 'b0'), i: 1 }]; this.lane = this.path[0].L; } return true; }
    if (this.stage !== 'lying') { say('hare_thump', m.pos, 0.7); this.stage = 'lying'; } this.path.length = 0; this.lane = null; this.at = POCKET; m.act = 'flat'; return true;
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
    const p = G.player; say('body_slam', p.pos, 0.5); G.cam?.shake(0.45); G.fx?.footDust(p.pos, 30); Fort.burst(); this.stage = 'free'; this.wind = WITS.blown; 
    const w = LANES.find((L) => L.gate === 'wall'); this.at = POCKET; this.lane = null; this.go([{ to: 'g2', of: POCKET, pts: w.pts, L: w, i: 1 }]); this.think = 0.7; G.emit('hareFree', this.m);
  },
  /* the stone's touch, made once, when there is first a chase */
  stone() { if (this.made) return; this.made = earnStone({ id: 'stone:fort', zone: 'vale', x: STONE.x, z: STONE.z, y: heightAt(STONE.x, STONE.z) /* the grass: the ground there is the stone's own top */, r: 3.7, move: 'swift', bare: true, when: () => this.stage === 'lying', off: () => !Fort.on || !!Ride.phase || (!Fort.broken && this.stage !== 'lying') /* loose, it asks for nothing: this stone is never said to be cold */, lit: (on) => Fort.wake(on), then: () => this.woke() }); },
};
/* a mount left alone is the chase's while there is one */
const alone = HareMount.prototype.alone; HareMount.prototype.alone = function (dt, p) { if (this.hunt) this.hunt.shine(dt); if (this.hunt && p && this.state !== 'ridden' && this.hunt.tick(dt, p)) { this.snortT -= dt; this.pose(dt, this.look || null, false); return; } alone.call(this, dt, p); };
/* there while its link is, by the world's flag, and put by with it */
const sync = Ride.sync; Ride.sync = function () { sync.call(this); const kind = G.started && !G.opening && G.zone === 'vale' ? flag('harehunt') : null, m = kind && this.all.find((o) => o instanceof HareMount); if (m && Hunt.m !== m) Hunt.begin(m, kind); else if (!m && Hunt.m) Hunt.end(); };
/* the gates and the stone, to use */
for (const id in GATES) { const T = GATES[id], x = (T.a[0] + T.b[0]) / 2, z = (T.a[1] + T.b[1]) / 2; let y = null; addSpot({ id: 'hare:gate:' + id, zone: 'vale', x, z, r: 3.1, get label() { return Fort.open(id) ? 'Shut the gate' : 'Open the gate'; }, when: () => Fort.on && !Fort.broken && !Ride.phase,
  act() { const p = G.player, m = Hunt.m; if (Fort.push(id, [{ x: p.pos.x, z: p.pos.z, r: 0.45 }, { x: m.pos.x, z: m.pos.z, r: 1.3 }])) { say('door', { x, y: y ??= heightAt(x, z), z }, 0.6); Hunt.think = 0; } else say('deny'); } }); }
/* the turning stones answer at both of each pair, standing or down */
for (const id in TURNS) { const [x, z] = middle(id); addSpot({ id: 'hare:turn:' + id, zone: 'vale', x, z, r: 3.6, label: 'Turn the stones', when: () => Fort.on && !Fort.broken && !Ride.phase,
  act() { const p = G.player, m = Hunt.m, pr = TURNS[id].pair; if (Fort.turn(pr, [{ x: p.pos.x, z: p.pos.z, r: 0.8 }, { x: m.pos.x, z: m.pos.z, r: 1.5 }])) { say('door', { x, y: p.pos.y, z }, 0.9); say('body_slam', { x, y: p.pos.y, z }, 0.35); G.cam?.shake(0.12); G.fx?.footDust(p.pos, 14); Hunt.think = 0; } else say('deny'); } }); }
const ridden = HareMount.prototype.ridden; HareMount.prototype.ridden = function (dt, ctl) { if (this.hunt) this.hunt.shine(dt); ridden.call(this, dt, ctl); };
G.hareHunt = Hunt;
