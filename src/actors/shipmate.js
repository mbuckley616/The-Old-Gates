/* global THREE */
// One who lives aboard your ship (Session 3953; docs/story/the-crew.md). A `Folk`, who is spoken to like any other, and whose place is in the ship's own space: x across
// her, y up, z along, her bow to -z. She carries the body and its planted feet as she carries everybody (world/deck.js), and each step it is put back on the very plank it
// stood on, so that it never slides, whatever she does. The same body stands ashore, in a region's numbers, and walks up her plank from there.
//   `plan(f)` is asked each step and answers with a place, always the same object for the same place:
//     { ship: true, x, z, y, yaw, … }     aboard; `y` is only which deck is meant, the plank under it is found
//     { zone: 'coast', x, z, y?, yaw, … } ashore, walked to in a straight line, by `by` if it has points
//     null                                nowhere: not drawn, and not spoken to
//   and with what `sitting` (actors/sitting.js) has for the hands and the seat: does, seat, rest, lie, tall, look, turns. `there`: put there and never walked to.
// `Nav` is where feet can go aboard: every plank of her that a body can stand on, found once, a few milliseconds a step, and the way over it.
import { G } from '../game/ctx.js';
import { Folk } from './folk.js';
import { HANDS } from './sitting.js';
import { Talk } from '../game/quests.js';
import { Zones } from '../world/collide.js';
import { Gangway } from '../world/gangway.js';
import { heightAt } from '../world/land.js';
import { REST, POSES, NEEDS, prop, hold } from '../world/ironhaven-roomfolk-poses.js';
import { angDelta, clamp, damp, dampAngle } from '../core/util.js';

const V3 = THREE.Vector3, _h = new V3(), _w = new V3(), _l = new V3(), PACE = 1.25, EASE = 0.9, SEE = 90;
/* ---- where feet can go in her */
const STEP = 0.35, X0 = -3.5, Z0 = -13.3, NX = 21, NZ = 78, FEET = [4.5, 3.4, 2.4, 1.6, 0.4, -0.7], UP = 0.5;
export const Nav = {
  of: null, nodes: null, job: null, at: null,
  /* `open`: what is solid in her only some of the time (her cabin's door) */
  *lay(deck, open) {
    const b = deck.body, at = new Map(), all = [], shut = open.map((o) => o.dead); let n = 0;
    for (let i = 0; i < NX; i++) for (let k = 0; k < NZ; k++) {
      const x = X0 + i * STEP, z = Z0 + k * STEP, here = [];
      open.forEach((o) => { o.dead = true; });
      for (const f of FEET) { const y = b.groundAt(x, z, f); if (y < -1 || here.some((q) => Math.abs(q.y - y) < 0.2)) continue; _l.set(x, y, z); if (b.resolve(_l, 0.24, y, 1.55) && Math.hypot(_l.x - x, _l.z - z) > 0.03) continue; const q = { i, k, x, y, z, n: [] }; here.push(q); all.push(q); }
      open.forEach((o, j) => { o.dead = shut[j]; }); if (here.length) at.set(i * 100 + k, here); if (++n % 24 === 0) yield;
    }
    for (const q of all) { for (const [di, dk] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const o of at.get((q.i + di) * 100 + q.k + dk) || []) if (Math.abs(o.y - q.y) < UP && (!(di && dk) || (this.by(at, q.i + di, q.k, q.y) && this.by(at, q.i, q.k + dk, q.y)))) { const l = Math.hypot(di, dk) * STEP + Math.abs(o.y - q.y); q.n.push([o, l]); o.n.push([q, l]); } if (++n % 120 === 0) yield; }
    this.nodes = all; this.at = at; this.of = deck;
  },
  by(at, i, k, y) { return (at.get(i * 100 + k) || []).find((o) => Math.abs(o.y - y) < UP); },
  ready(deck, open) { if (this.of === deck) return true; if (!this.job || this.job.deck !== deck) this.job = { deck, go: this.lay(deck, open) }; const t = performance.now(); while (performance.now() - t < 2.5) if (this.job.go.next().done) { this.job = null; return true; } return false; },
  near(x, y, z, r = 1.6) { let b = null, d = r; for (const q of this.nodes) { const e = Math.hypot(q.x - x, q.z - z) + Math.abs(q.y - y) * 1.5; if (e < d) { d = e; b = q; } } return b; },
  /* whether a body goes straight from one place to another over planks that are all there */
  straight(a, b) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / 0.2); let y = a.y; for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, q = this.by(this.at, Math.round((x - X0) / STEP), Math.round((z - Z0) / STEP), y); if (!q) return false; const g = this.of ? this.of.body.groundAt(x, z, y + 0.35) : q.y; if (Math.abs(g - q.y) > UP) return false; /* (and a plank under the very line: a stair's edge is between two of these) */ y = q.y; } return Math.abs(y - b.y) < UP; },
  /* the way from a to b as corners, or null */
  way(a, b) {
    const s = this.near(a.x, a.y, a.z), e = this.near(b.x, b.y, b.z, 2.2); if (!s || !e) return null; const D = new Map([[s, 0]]), from = new Map(), Q = [[0, s]], done = new Set();
    while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [, q] = Q.splice(m, 1)[0]; if (done.has(q)) continue; if (q === e) break; done.add(q); const d = D.get(q); for (const [o, l] of q.n) if (d + l < (D.get(o) ?? 1e9)) { D.set(o, d + l); from.set(o, q); Q.push([d + l + Math.hypot(o.x - e.x, o.z - e.z), o]); } }
    if (s !== e && !from.has(e)) return null; const P = []; for (let q = e; q; q = from.get(q)) P.push(q); P.reverse(); const out = []; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !this.straight(P[i], P[j])) j--; out.push(P[j]); i = j; } return out;
  },
};
export const shipOf = () => (G.sail && G.sail.on && G.sail.ship ? G.sail.ship.deck : null);

/* whether one who is said to be at a place is not in it: half a metre along her, or half a deck up or down */
export const strayed = (l, q) => Math.hypot(l.x - q.x, l.z - q.z) > 0.5 || Math.abs(l.y - q.y) > 0.5;

/* ---- the body */
export function shipmate(id, { name, title = '', look = id, plan, during = null, talk = id, muted = null }) {
  const f = new Folk(id, { x: 0, z: 0, yaw: 0, name, title }); f.apart = true; f.talkId = talk; f.mute = true; f.pos.y = -999; f.zone = 'none'; f.dy = 0; G.folk.push(f); G.actors.push(f);
  const c = { rig: f.rig, st: f.st, sc: f.scale, props: {}, ph: id.length * 0.7, i: 0, pair: 0, turn: 1, dy: 0, T: 0.77, settled: 0, doing: null, mug: 0, tip: 0, spoon: 0, extra: {} }; f.c = c;
  /* `l`: where they are in the numbers of the place they are in; `aboard`: that is hers */
  const l = f.l = new V3(); let at = null, was = null, way = null, seated = 0, h0 = 0, t = 0, hour = null, floorT = 0; f.aboard = false; f.lyaw = 0;
  const need = (does) => { for (const k of NEEDS[does] || []) if (!c.props[k]) { const m = c.props[k] = prop(k); f.rig.root.add(m); } };
  const hide = () => { f.rig.root.visible = false; f.mute = true; for (const k in c.props) c.props[k].visible = false; };
  const sits = (q) => q && (q.seat !== undefined || q.rest || q.lie !== undefined);
  /* the floor under a point, or `else_` where there is none. Aboard it is hers and nothing else: asked of the world, a step off a stair's edge found the deck they were in from outside her, a
     little higher each time, and one on the way down to supper was carried up through the stair to the main deck, and sat down there over his own chair (Session 4069) */
  const floor = (deck, x, y, z, else_ = y) => { if (!f.aboard) return Zones[f.zone].groundAt(x, z, f.zone !== 'sea' && Zones[f.zone].open ? Math.max(y, heightAt(x, z) + 0.6) : y + 0.4); const h = deck.body.groundAt(x, z, y + 0.1); return h > -5 ? h : else_; };
  const put = (deck, q) => { f.aboard = !!q.ship; f.zone = q.ship ? deck.zone : q.zone; l.set(q.x, q.y ?? 0, q.z); l.y = q.y !== undefined && !q.ship ? q.y : floor(deck, q.x, q.ship ? q.y + 0.2 : 50, q.z, q.y); f.lyaw = q.yaw; at = q; way = null; seated = sits(q) ? 1 : 0; f.anim.started = false; };
  f.busy = () => !!way || (seated > 0 && seated < 1); f.place = () => at; f.settle = () => { was = null; at = null; };
  /* set down where another body of theirs stood on her deck, to walk on from there (world/crewfight.js; Session 4068) */
  f.stand = (deck, pos, yaw) => { deck.local(pos, l); f.lyaw = yaw - deck.yaw; f.aboard = true; f.zone = deck.zone; f.pos.copy(pos); f.yaw = yaw; f.last = G.t; way = hour = null; at = was = {}; seated = 0; f.anim.started = false; };
  /* which rooms are heard and seen from which: nobody is spoken to through a deck or the cabin's front */
  const room = (x, y, z) => (y < 0.9 ? 'low' : z > 5.4 && y < 3.2 ? 'cabin' : 'deck');
  /* one who is nowhere, or too far off to be stepped, is put where they should be: asked by whoever keeps them (world/crew-aboard.js) */
  f.last = -9; f.wake = () => { if (G.t - f.last < 0.4 && f.last <= G.t) return; const deck = shipOf(), q = plan(f); if (!q || (q.ship && !deck)) { if (f.zone !== 'none') { hide(); at = was = way = null; f.pos.y = -999; f.zone = 'none'; } return; } if (at !== q || q.ship) { put(deck, q); was = q; } if (f.aboard) { deck.world(l.x, l.y, l.z, f.pos); f.yaw = f.lyaw + deck.yaw; } else { f.pos.copy(l); f.yaw = f.lyaw; } };
  f.sits = (dt, d) => { f.last = G.t;
    const deck = shipOf(), q = plan(f), p = G.player, s = f.st; if (!q || (q.ship && !deck)) { hide(); at = was = way = null; f.pos.y = -999; f.zone = 'none'; return; }
    const h = G.sky.hour, turned = hour !== null && Math.abs(h - hour) > 0.05 && Math.abs(h - hour) < 23.9; hour = h;
    if (!at && !way) { put(deck, q); was = q; }
    else if (q !== was) {
      /* from the quay to her deck: where they stand is told in her numbers, and they go up the plank */
      if (!!q.ship !== f.aboard) { if (q.ship && d < SEE && !turned && Gangway.at && Gangway.place && f.zone === deck.zone) { deck.local(f.pos, l); f.lyaw -= deck.yaw; f.aboard = true; const r = Gangway.place.rail || Gangway.place.p.rail; if (Gangway.foot) Gangway.foot(_w); else _w.set(...Gangway.b.foot); deck.local(_w, _h); way = [{ x: _h.x, y: _h.y, z: _h.z, off: 1 }, { x: r[0] * 1.02, y: r[1], z: r[2], off: 1 }, { x: r[0] * 0.72, y: 2.2, z: r[2], off: 1 }]; const go = Nav.of === deck && Nav.way(way[2], q); way.push(...(go || []), q); at = null; was = q; } else { put(deck, q); was = q; } }
      else if (turned || q.there || d > SEE || (!q.ship && f.zone !== q.zone)) { put(deck, q); was = q; }
      else if (q.ship) { if (Nav.of === deck) { const go = Nav.way(l, q); if (go) way = [...go, q]; else put(deck, q); at = way ? null : at; was = q; } }
      else { way = [...(q.by || []).map(([x, z]) => ({ x, z })), q]; at = null; was = q; }
    }
    if (d > 130) { if (way) put(deck, was); hide(); }
    else f.rig.root.visible = !(f.hidden && f.hidden());
    const talking = Talk.id && Talk.npc === f, line = talking && during ? during(Talk.nid, c, f) : null; if (!talking) f.face = null; let vx = 0, vz = 0; t += dt;
    /* you, in the same numbers */
    const you = f.aboard ? deck.local(p.pos, _h).clone() : _h.copy(p.pos).clone(), same = !f.aboard || room(you.x, you.y, you.z) === room(l.x, l.y, l.z), near = same && d < 5 && !p.dead;
    if (way && !talking) {
      if (seated > 0) seated = Math.max(0, seated - dt / EASE);
      else { const g = way[0], dx = g.x - l.x, dz = g.z - l.z, r = Math.hypot(dx, dz), end = way.length === 1; if (r < (end ? 0.07 : 0.22)) { way.shift(); if (!way.length) { way = null; at = was; } }
        else if (Math.hypot(you.x - l.x - dx / r * 0.6, you.z - l.z - dz / r * 0.6) < 0.5 && Math.abs(you.y - l.y) < 1.2 && !(f.stuck > 3)) f.stuck = (f.stuck || 0) + dt;   /* you are in the way: a moment's wait, and then past you */
        else { f.stuck = Math.max(0, (f.stuck || 0) - dt * 0.5); const v = Math.min(PACE * (was.pace || 1), r / Math.max(dt, 1e-3)); vx = dx / r * v; vz = dz / r * v; f.lyaw = dampAngle(f.lyaw, Math.atan2(-dx, -dz), 7, dt); l.x += vx * dt; l.z += vz * dt; if (g.off) { const k = clamp(v * dt / r, 0, 1); l.y += (g.y - l.y) * k; } } }
    } else if (at) {
      const sit = sits(at), own = at.yaw, to = (w) => Math.atan2(-(w.x - l.x), -(w.z - l.z)), want = talking && f.face !== null && f.face !== undefined ? f.face : talking && !sit ? to(you) : near && d < 3.4 && at.turns !== false && !sit ? own + clamp(angDelta(own, to(you)), -0.9, 0.9) : own;
      f.lyaw = dampAngle(f.lyaw, want, talking ? 6 : 3, dt); if (!sit) seated = Math.max(0, seated - dt / EASE); else if (Math.abs(angDelta(f.lyaw, own)) < 0.3) seated = Math.min(1, seated + dt / EASE);
    }
    if (!(way && way[0].off)) { if (at && at.y !== undefined && !at.ship) l.y = at.y; else { const y = floor(deck, l.x, l.y + 0.25, l.z, l.y); l.y = Math.abs(y - l.y) < 0.02 || !dt ? y : damp(l.y, y, 16, dt); } }
    /* THE RULE: nobody is at a place, with its seat and what its hands do, who is not there. Whatever brought them wrong, they are put right */
    if (at && at.ship && f.aboard && strayed(l, at)) { put(deck, at); f.astray = (f.astray || 0) + 1; }
    /* put on the plank it stood on, wherever she has gone since */
    if (f.aboard) { f.zone = deck.zone; deck.world(l.x, l.y, l.z, f.pos); f.yaw = f.lyaw + deck.yaw; const cy = Math.cos(deck.yaw), sy = Math.sin(deck.yaw), a = vx; vx = a * cy + vz * sy; vz = -a * sy + vz * cy; } else { f.pos.copy(l); f.yaw = f.lyaw; }
    f.grounded = true; f.vel.set(0, 0, 0); const abed = at && at.lie !== undefined; f.asleep = !!abed && seated > 0.5; f.mute = !f.rig.root.visible || !!way || (f.asleep && !(f.wakes && f.wakes())) || !same || (muted ? !!muted(f) : false);
    if (!f.rig.root.visible) { for (const k in c.props) c.props[k].visible = false; return; }
    if (!abed && same && Math.abs(you.y - l.y) < 1.2 && p.mode !== 'rest' && !p.dead) { const e = Math.hypot(you.x - l.x, you.z - l.z); if (e < 0.62) { const k = (0.62 - e) / (e || 1), X = you.x + (you.x - l.x) * k, Z = you.z + (you.z - l.z) * k; if (f.aboard) deck.world(X, you.y, Z, _w); else _w.set(X, 0, Z); p.pos.x = _w.x; p.pos.z = _w.z; } }
    const here = at || {}, does = way ? null : f.hands /* (at the ship's table: world/crew-table.js) */ || line || (talking && !sits(here) ? 'talk' : here.does) || (talking ? 'talk' : null), named = typeof does === 'string' ? does : null, pose = typeof does === 'function' ? does : HANDS[named] || (POSES[named] && named !== 'talk' ? POSES[named] : null);
    if (named) need(named); if (c.doing !== named) c.settled = 0; c.doing = named; c.settled = Math.min(1, c.settled + dt * 2.5); c.T = here.tall ?? 0.77; c.mug = c.tip = c.spoon = 0; c.carry = way ? was.carry : here.carry;
    s.x = f.pos.x; s.y = f.pos.y; s.z = f.pos.z; s.yaw = f.yaw; s.vx = vx; s.vz = vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null;
    const eye = here.look && f.aboard && here.look.length ? deck.world(...here.look, _w) : here.look; s.look = f.asleep ? null : f.heeds ? f.heeds.headPos(_h) : talking || (near && !here.away) ? p.headPos(_h) : (f.eyes && f.eyes()) || eye || null;
    const r = here.rest, rp = typeof r === 'function' ? r : REST[r] || null, k = seated * seated * (3 - 2 * seated); h0 = here.lie ?? here.seat ?? h0;
    s.rest = seated > 0 ? { kind: 'sit', k, h: h0, pose: rp ? (P, A, e, H, hy) => { const y = rp(P, A, e, H, hy); c.dy = y - hy; if (pose) pose(P, A.t, c); return y; } : null, feet: 0 } : null;
    if (s.rest && here.lie !== undefined) { s.rest.kind = 'lie'; s.rest.pose = null; s.rest.feet = here.feet ?? 0.1; } c.dy = s.rest ? c.dy : 0;
    s.gesture = pose && !(s.rest && rp) ? (P, tt) => pose(P, tt, c) : named === 'talk' ? 'talk' : null; f.anim.update(dt, s); hold(c); if (f.after) f.after(c, dt);
  };
  return f;
}
