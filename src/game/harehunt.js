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
//   the stone        with her lying there it wakes under your hand and gives the wind's sprint (`learn`). The wind it wakes throws every gate
//                    open and lays two stretches of the hurdles flat, and she is off over the fields. You are as quick as she is
//                    now, and have the longer wind. Within a stride of her she stops, and will be ridden.
// There is no way to lose it, and it may be left and come back to. No word is spoken: what is said on the screen is said already elsewhere
// in the game, but for the gates' prompts, which are plain. Co-op: she flees one player, `prey`, asked for in one place.
import { G, say } from './ctx.js';
import { S, flag, learn } from './state.js';
import { addSpot } from './play.js';
import { Input } from '../core/input.js';
import { Ride, RIDE } from './ride.js';
import { HareMount } from './hares.js';
import { Fort, GATES, LANES, NODES, STONE } from '../world/harefort.js';
import { heightAt } from '../world/land.js';
import { angDelta, clamp, damp } from '../core/util.js';

/* `near`: how close you come before she goes, metres: crept up on, walked up to, run at; `calm`: how much further off you must be
   for her to stay where she has got to; `pass`: the room she needs to go by you, and `gap`: in a lane; `lie`: how near you are when she
   lies down; `watch`: seconds she sits up and looks before she grazes; `turn`: how fast she comes round, radians a second; `have`: how near is caught;
   `free`: once the wind is woken, how near she lets you before she is off again, and `blown`: what is left of her wind by then, of a whole one: she has been run all morning */
export const WITS = { near: [7, 13, 17], calm: 7, pass: 2.3, gap: 3.4, lie: 11, watch: 5, turn: 11, have: 2.7, free: 24, blown: 0.56 };
/* the rings: the gates that must be open for each, the places on it, and how many metres of distance from you it is worth to her */
const RINGS = [{ gates: ['north', 'south'], on: 'n1 n2 n3 n4 w s4 s3 s2 s1'.split(' '), worth: 22 }, { gates: ['wall'], on: 'g1 g2 g3 g4 b1'.split(' '), worth: 13 }];
const COLD = 'The stone is cold under your hand.', WARM = 'The old carving warms under your hand.', SPENT = 'The stone is warm, and has no more to give you.';
const prey = () => G.player, xz = (k) => NODES[k], POCKET = 'b0';
const ways = {}; for (const L of LANES) { L.pts = [xz(L.a), ...L.by, xz(L.b)]; L.len = L.pts.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - L.pts[i - 1][0], p[1] - L.pts[i - 1][1]) : 0), 0); (ways[L.a] = ways[L.a] || []).push([L.b, L, false]); (ways[L.b] = ways[L.b] || []).push([L.a, L, true]); }
/* the nearest a line of points comes to (x, z) */
function near(pts, x, z) { let b = 1e9; for (let i = 0; i < pts.length - 1; i++) { const ax = pts[i][0], az = pts[i][1], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az, l = dx * dx + dz * dz, t = l ? clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1) : 0; b = Math.min(b, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return b; }

export const Hunt = {
  m: null, stage: null, at: 'p1', path: [], think: 0, still: 0, log: { flights: 0, passes: 0 },
  has(L) { return (!L.far || Fort.broken) && (!L.gate || Fort.open(L.gate)); },
  begin(m, kind) {
    this.m = m; this.stage = kind === 'stone' ? 'lying' : 'loose'; this.at = kind === 'stone' ? POCKET : 'px'; this.path = []; this.still = 9; this.think = 0; this.lane = null; this.wind = 1; this.t0 = G.t; this.log = { flights: 0, passes: 0 };
    Fort.show(true, kind === 'stone' ? ['wall', 'green'] : []); m.state = 'loose'; m.hunt = this; m.act = kind === 'stone' ? 'flat' : 'graze';
  },
  end() { if (this.m) this.m.hunt = null; this.m = null; this.stage = null; Fort.show(false); },
  /* every place she could go, with how far it is and the lanes to it. From the middle of a lane both its ends are ways out, by what is left of it */
  reach(p) {
    const D = {}, open = [], q = this.m.pos, add = (k, d, from, pts, L) => { if (D[k] && D[k].d <= d) return; D[k] = { d, from, pts, L }; if (!open.includes(k)) open.push(k); };
    /* `shut`: a lane she will not take because you are in it, or by it */
    const barred = (pts, L) => { const n = near(pts, p.pos.x, p.pos.z); return n < (L && L.strait ? WITS.gap : WITS.pass); };
    if (this.lane && this.path.length) {
      const L = this.lane, on = this.path[0].pts.slice(this.path[0].i); if (this.has(L) || !L.gate) { }
      const fwd = [[q.x, q.z], ...on], done = this.path[0].pts.slice(0, this.path[0].i).reverse(), back = [[q.x, q.z], ...done];
      const len = (a) => a.reduce((n, c, i) => (i ? n + Math.hypot(c[0] - a[i - 1][0], c[1] - a[i - 1][1]) : 0), 0), free = (pts) => { if (!L.gate || Fort.open(L.gate)) return true; const T = GATES[L.gate], gx = (T.a[0] + T.b[0]) / 2, gz = (T.a[1] + T.b[1]) / 2; return near(pts, gx, gz) > 1.2; };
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
  ring(k) { let w = 0; if (this.stage !== 'free') for (const q of RINGS) if (q.on.includes(k) && q.gates.every((g) => Fort.open(g))) w = Math.max(w, q.worth); return w; },
  go(P) {
    /* the first step's `of` is the end she would turn back to */
    const f = P[0]; if (!f.of) f.of = this.lane && this.path.length ? (f.to === this.path[0].to ? this.path[0].of : this.path[0].to) : this.at;
    if (f.L === this.lane && this.path.length && f.L) { const was = this.path[0], same = f.to === was.to; f.pts = same ? was.pts : was.pts.slice().reverse(); f.i = same ? was.i : f.pts.length - was.i; f.of = same ? was.of : was.to; if (!same) this.log.passes++; }
    this.path = P; this.lane = f.L;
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
        const ahead = this.path.slice(0, 3); if (ahead.some((s, i) => (s.L && !this.clear(s, i === 0 ? m.pos : null)) || (s.L && near(i ? s.pts : [[m.pos.x, m.pos.z], ...s.pts.slice(s.i)], p.pos.x, p.pos.z) < (s.L.strait ? WITS.gap : WITS.pass)))) { const P = this.choose(p); if (P) this.go(P); else if (!this.corner(p, d)) this.path.length = 0; }
      } else if (this.stage === 'lying') { if (d > WITS.lie + 2 || !this.corner(p, d)) { this.stage = 'loose'; m.act = 'watch'; } }
      else if (d < fear || (this.still < 0.5 && d < fear + WITS.calm)) { const P = this.choose(p); if (P) { this.go(P); this.log.flights++; if (this.still > 1) say('hare_thump', m.pos, 0.8); } else if (!this.corner(p, d) && d < 5) this.by(p); }
    }
    /* her wind: when she is free of the fort she runs on what a hare has, as she does with you up (game/hares.js) */
    const top = this.stage === 'free' ? (this.wind > 0 ? m.h.speed : m.pace[3]) : m.h.speed; if (this.stage === 'free') this.wind = this.path.length ? Math.max(0, this.wind - dt / m.h.stamina) : Math.min(1, this.wind + dt * 0.01);
    if (!this.path.length) {
      this.steer(dt, 0, this.stage === 'lying' ? Math.atan2(m.pos.x - p.pos.x, m.pos.z - p.pos.z) : m.yaw); if (this.stage !== 'lying') m.act = d < fear + 9 ? 'stand' : this.still < WITS.watch ? 'up' : 'graze'; m.look = d < 34 && this.stage !== 'lying' ? p.pos : null; return true;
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
  clear(s, from) { const L = s.L; if (L.far && !Fort.broken) return false; if (!L.gate || Fort.open(L.gate)) return true; if (!from) return false; const T = GATES[L.gate]; return near([[from.x, from.z], ...s.pts.slice(s.i)], (T.a[0] + T.b[0]) / 2, (T.a[1] + T.b[1]) / 2) > 1.2; },
  steer(dt, want, yaw) {
    const m = this.m, y0 = m.yaw, off = angDelta(m.yaw, yaw), rate = WITS.turn * dt; m.yaw += clamp(off, -rate, rate); m.turn = dt > 0 ? angDelta(y0, m.yaw) / dt * 0.6 : 0; this.jk = damp(this.jk || 0, m.v > 4 && Math.abs(off) > 0.7 ? Math.sign(off) : 0, 14, dt); m.s.jink = this.jk;
    if (m.grounded) m.v = want > m.v ? Math.min(want, m.v + m.h.accel * dt) : damp(m.v, want, want ? 7 : 6, dt); if (m.v < 0.05 && !want) m.v = 0;
    const hit = m.go(dt); this.stopped = hit && want > 1 ? (this.stopped || 0) + dt : 0; m.cap = 4;
  },
  /* nowhere to go. Behind the round house she lies down against the stone; true if she has */
  corner(p, d) {
    const m = this.m, b = xz(POCKET); if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 7 || Fort.open('wall') || d > WITS.lie + 2 || this.stage === 'free') return false;
    if (Math.hypot(m.pos.x - b[0], m.pos.z - b[1]) > 1.6) { if (!this.path.length || this.path[this.path.length - 1].to !== POCKET) { this.path = [{ to: POCKET, of: 'b1', pts: [[m.pos.x, m.pos.z], b], L: this.lane || LANES.find((L) => L.a === 'b1' && L.b === 'b0'), i: 1 }]; this.lane = this.path[0].L; } return true; }
    if (this.stage !== 'lying') { say('hare_thump', m.pos, 0.7); this.stage = 'lying'; } this.path.length = 0; this.lane = null; this.at = POCKET; m.act = 'flat'; return true;
  },
  /* nowhere to go and no stone: by you, on the side there is most of */
  by(p) {
    let best = null, bd = 0; for (const [to, L, rev] of ways[this.at] || []) if (this.has(L)) { const n = xz(to), e = Math.hypot(n[0] - p.pos.x, n[1] - p.pos.z); if (e > bd) { bd = e; best = { to, of: this.at, pts: rev ? L.pts.slice().reverse() : L.pts, L, i: 1 }; } }
    /* a place beside you, on whichever side is the clearer, before the rest of the lane */
    if (best) { const m = this.m, dx = best.pts[1][0] - m.pos.x, dz = best.pts[1][1] - m.pos.z, l = Math.hypot(dx, dz) || 1, Z = G.Zones.vale; let side = null; for (const o of [2.5, -2.5, 1.9, -1.9]) { const x = p.pos.x - dz / l * o, z = p.pos.z + dx / l * o; if (!side && !Z.blocked(x, p.pos.y + 1, z, 0.8)) side = [x, z]; } const n = xz(best.to); best = { ...best, pts: [[m.pos.x, m.pos.z], ...(side ? [side] : []), ...best.pts.slice(1, -1).filter((q) => Math.hypot(q[0] - n[0], q[1] - n[1]) < Math.hypot(p.pos.x - n[0], p.pos.z - n[1])), n] }; }
    if (best) { this.path = [best]; this.lane = best.L; this.log.passes++; this.think = 1.1; }
  },
  touch() {
    const p = G.player; if (this.stage === 'free' || this.stage === 'had' || !this.stage) { G.emit('note', SPENT); return; } if (this.stage !== 'lying') { G.emit('note', COLD); say('deny'); return; }
    learn('swift'); p.mp = p.mpMax; Fort.wake(); say('heal', p.pos); say('body_slam', p.pos, 0.5); G.cam?.shake(0.45); G.emit('note', WARM); G.fx?.burst({ x: STONE.x + 0.6, y: p.pos.y + 1.4, z: STONE.z }, [0.75, 0.9, 1.0], 40, 5, 0.06); G.fx?.footDust(p.pos, 30);
    Fort.burst(); this.stage = 'free'; this.wind = WITS.blown; this.at = POCKET; this.path = []; const P = this.choose({ ...p, pos: { x: STONE.x, y: p.pos.y, z: STONE.z - 60 } }) || null; const w = LANES.find((L) => L.gate === 'wall'); this.lane = null; this.go(P && P[0] ? P : [{ to: 'g2', of: POCKET, pts: w.pts, L: w, i: 1 }]); this.think = 1.2; G.emit('hareFree', this.m);
  },
};
/* a mount left alone is the chase's while there is one */
const alone = HareMount.prototype.alone; HareMount.prototype.alone = function (dt, p) { if (this.hunt && p && this.state !== 'ridden' && this.hunt.tick(dt, p)) { this.snortT -= dt; this.pose(dt, this.look || null, false); return; } alone.call(this, dt, p); };
/* there while its link is, by the world's flag, and put by with it */
const sync = Ride.sync; Ride.sync = function () { sync.call(this); const kind = G.started && !G.opening && G.zone === 'vale' ? flag('harehunt') : null, m = kind && this.all.find((o) => o instanceof HareMount); if (m && Hunt.m !== m) Hunt.begin(m, kind); else if (!m && Hunt.m) Hunt.end(); };
/* the gates and the stone, to use */
for (const id in GATES) { const T = GATES[id], x = (T.a[0] + T.b[0]) / 2, z = (T.a[1] + T.b[1]) / 2; let y = null; addSpot({ id: 'hare:gate:' + id, zone: 'vale', x, z, r: 3.1, get label() { return Fort.open(id) ? 'Shut the gate' : 'Open the gate'; }, when: () => Fort.on && !Fort.broken && !Ride.phase,
  act() { const p = G.player, m = Hunt.m; if (Fort.push(id, [{ x: p.pos.x, z: p.pos.z, r: 0.45 }, { x: m.pos.x, z: m.pos.z, r: 1.3 }])) { say('door', { x, y: y ??= heightAt(x, z), z }, 0.6); Hunt.think = 0; } else say('deny'); } }); }
addSpot({ id: 'hare:stone', zone: 'vale', x: STONE.x + 0.8, z: STONE.z - 0.6, r: 2.8, label: 'Touch the stone', when: () => Fort.on && !Ride.phase, act: () => Hunt.touch() });
G.hareHunt = Hunt; void S; void Input; void RIDE;
