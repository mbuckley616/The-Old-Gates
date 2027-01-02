/* global THREE */
// One of the four beside the stones, as a body (Session 3830; game/sitters.js has the rules, world/hodge.js the first of them). A `Folk` like any
// other, but where it is and what its hands do is asked each frame of `where(f)`, which answers with one of its places:
//   { x, z, y?, yaw, does?, seat?, rest?, tall?, by? }
//   does   a pose, a name in POSES (world/ironhaven-roomfolk-poses.js), one of this file's `HANDS`, or a function (P, t, c)
//   seat   how high what is sat on is; `rest` a way of resting (a name in REST, or a function); `tall` the height of a table before them
//   by     points to go by on the way there. A place is walked to at a walk, never run; one out of sight is simply there
//   lie    how high what is lain on is: on their back, their feet the way they face (`busy`: their hands are at `does`, which is given the height too); `there`: put there and not walked to, as up a ladder (Session 3901)
//   turns  false: they do not turn to you, only look (their hands are full)
//   look   where their eyes go with nobody close: a point, or a getter of one
// `f.struck` = { does, yaw }: stopped where they stand, turned so, their hands at that, and with nothing to say, until it is null again.
// While you talk, `during(node, c)` may answer with what the hands do at that line, so what is told in italics is seen;
// and may set `f.face`, the way they stand turned while it is said.
import { G } from '../game/ctx.js';
import { Folk } from './folk.js';
import { Talk } from '../game/quests.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { bare } from './emptyhand.js';
import { REST, POSES, NEEDS, prop, hold } from '../world/ironhaven-roomfolk-poses.js';
import { angDelta, damp, dampAngle, clamp } from '../core/util.js';

const _h = new THREE.Vector3(), PACE = 1.4, SEE = 110;
const EASE = 0.9;   /* seconds to sit down or to get up */

export function sitting(id, { x, z, yaw = 0, zone = 'vale', name, title = '', where, during = null, shown = () => true, extra = {}, round = [] }) {
  const f = new Folk(id, { x, z, yaw, name, title }); f.zone = zone; f.apart = true; G.folk.push(f); G.actors.push(f);
  const c = { rig: f.rig, st: f.st, sc: f.scale, props: {}, ph: 1.7, i: 0, pair: 0, turn: 1, dy: 0, T: 0.77, settled: 0, doing: null, mug: 0, tip: 0, spoon: 0, extra: {} };
  f.c = c; let at = null, way = null, seated = 0, t = 0, was = null, h0 = 0, hour = null;
  /* what the hands of the ordinary poses hold; and things of this person's own, built once: `extra[k]` makes a mesh that is laid at the hand by `lay` */
  const need = (does) => { for (const k of NEEDS[does] || []) if (!c.props[k]) { const m = c.props[k] = prop(k); f.rig.root.add(m); } };
  for (const k in extra) { const m = extra[k](); m.visible = false; G.scene.add(m); c.extra[k] = m; }
  const ground = (q) => q.y ?? Zones[zone].groundAt(q.x, q.z, zone !== 'sea' && (zone === 'vale' || Zones[zone].open) ? heightAt(q.x, q.z) + 1.2 : f.pos.y + 0.3);
  /* `round`: what is walked round on the way, [x, z, how wide]: a fire. One corner to each, on the side that is nearer */
  const clear = (P) => { const o = []; let a = { x: f.pos.x, z: f.pos.z }; for (const b of P) { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); for (const [x, z, r] of round) { const k = ((x - a.x) * dx + (z - a.z) * dz) / (l * l || 1), s = ((x - a.x) * dz - (z - a.z) * dx) / (l || 1); if (k > 0 && k < 1 && Math.abs(s) < r) { const q = s > 0 ? -1 : 1, w = r + 0.35; o.push({ x: x + dz / l * w * q, z: z - dx / l * w * q }); } } o.push(b); a = b; } return o; };
  const put = (q) => { f.pos.set(q.x, 0, q.z); f.pos.y = ground(q); f.yaw = q.yaw; at = q; way = null; seated = q.seat !== undefined || q.rest || q.lie !== undefined ? 1 : 0; };
  /* set down where they should be with no walking: after a dark screen */
  f.settle = () => { const q = where(f); if (q) { put(q); was = q; } };
  f.busy = () => !!way || (seated > 0 && seated < 1);
  f.sits = (dt, d) => {
    const s = f.st, p = G.player, on = shown(); f.mute = !on || !!way; if (!on) { f.rig.root.visible = false; for (const o of [c.props, c.extra]) for (const k in o) o[k].visible = false; at = null; return; }
    const h = G.sky.hour, turned = hour !== null && Math.abs(h - hour) > 0.05 && Math.abs(h - hour) < 23.9; hour = h;   /* the clock moved on (a rest, a journey): they are where the hour has them */
    const q = where(f), far = d > SEE || !at || turned; if (q !== was) { was = q; if (q !== at) { if (far || q.there) put(q); else if (Math.hypot(q.x - f.pos.x, q.z - f.pos.z) < 0.3) { at = q; way = null; } /* where they are already: got up, or sat down */ else way = clear([...(q.by || []).map(([x, z]) => ({ x, z })), q]); } }
    f.rig.root.visible = d < 130; if (d >= 130) { if (way) put(q); for (const o of [c.props, c.extra]) for (const k in o) o[k].visible = false; return; }
    const talking = Talk.id === id, line = talking && during ? during(Talk.nid, c, f) : null; if (!talking) f.face = null; let vx = 0, vz = 0; t += dt;
    f.mute = !!way || !!f.struck;
    if (way && !talking && !f.struck) {
      if (seated > 0) seated = Math.max(0, seated - dt / EASE);
      else { const g = way[0], dx = g.x - f.pos.x, dz = g.z - f.pos.z, l = Math.hypot(dx, dz), end = way.length === 1;
        if (l < (end ? 0.06 : 0.35)) { way.shift(); if (!way.length) { way = null; at = q; } }
        else { const v = Math.min(PACE * (g.slow || 1), l / Math.max(dt, 1e-3)); vx = dx / l * v; vz = dz / l * v; f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 7, dt); f.pos.x += vx * dt; f.pos.z += vz * dt; }
      }
    } else if (at) {
      const sits = at.seat !== undefined || at.rest || at.lie !== undefined, near = d < 5 && !p.dead && at.turns !== false && !sits, to = f.struck ? f.struck.yaw : f.face !== undefined && f.face !== null ? f.face : talking && !sits && at.turns !== false ? f.yawTo(p) : near ? at.yaw + clamp(angDelta(at.yaw, f.yawTo(p)), -0.9, 0.9) : at.yaw;
      f.yaw = dampAngle(f.yaw, to, talking ? 6 : 3, dt); if (!sits) seated = Math.max(0, seated - dt / EASE); else if (Math.abs(angDelta(f.yaw, at.yaw)) < 0.3) seated = Math.min(1, seated + dt / EASE);
    }
    f.pos.y = way || !at ? ground({ x: f.pos.x, z: f.pos.z }) : at.y ?? ground(at);
    /* nobody walks through them */
    if (d < 0.7 && !p.dead) { const k = (0.7 - d) / (d || 1); p.pos.x += (p.pos.x - f.pos.x) * k; p.pos.z += (p.pos.z - f.pos.z) * k; }
    const here = at || {}, does = f.struck ? f.struck.does : way ? null : line || here.does || (talking ? 'talk' : null), named = typeof does === 'string' ? does : null, pose = typeof does === 'function' ? does : HANDS[named] || (POSES[named] && !(named === 'talk') ? POSES[named] : null);
    if (named) need(named); if (c.doing !== named) c.settled = 0; c.doing = named; c.settled = Math.min(1, c.settled + dt * 2.5); c.T = here.tall ?? 0.77; c.mug = c.tip = c.spoon = 0;
    for (const k in c.extra) c.extra[k].visible = false;
    s.x = f.pos.x; s.y = f.pos.y; s.z = f.pos.z; s.yaw = f.yaw; s.vx = vx; s.vz = vz; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = s.block = false; s.action = null;
    s.look = (talking || d < 6) && !p.dead && !here.away ? p.headPos(_h) : here.look || null;
    const r = here.rest, rp = typeof r === 'function' ? r : REST[r] || null, k = seated * seated * (3 - 2 * seated); h0 = here.lie ?? here.seat ?? 0;
    s.rest = seated > 0 ? { kind: 'sit', k, h: h0, pose: rp ? (P, A, e, h, hy) => { const y = rp(P, A, e, h, hy); c.dy = y - hy; if (pose) pose(P, A.t, c); return y; } : null, feet: 0 } : null;
    if (s.rest && here.lie !== undefined) { s.rest.kind = 'lie'; s.rest.pose = null; s.rest.feet = 0.72; s.rest.hands = pose && here.busy ? pose : null; }
    c.dy = s.rest ? c.dy : 0;
    s.gesture = pose && !(s.rest && rp) ? (P, tt) => pose(P, tt, c) : named === 'talk' ? 'talk' : null;
    f.anim.update(dt, s); hold(c); if (f.after) f.after(c, dt);
  };
  return f;
}

/* what these four do with their hands that nobody else in the game does */
export const HANDS = {
  /* the face put against a neck as high as one's own head, both arms round it */
  nuzzle(P, t) { P.rw = P.lw = 1; P.rh.set(0.2, 1.42, -0.42); P.lh.set(-0.2, 1.3, -0.44); P.rd.set(-0.7, 0.4, -0.5); bare(P, [-1, 0, 0], [1, 0, 0], 0.2); P.lean = 0.2; P.head = -0.22 + 0.02 * Math.sin(t * 1.1); P.bend = 0.12; },
  /* a hand up at the back of his own head, the other loose: he has seen something he has no word for (Session 3964) */
  marvel(P, t) { P.rw = 1; P.rh.set(0.2, 1.62 + 0.012 * Math.sin(t * 5), 0.06); P.rd.set(-0.5, 0.6, 0.5); P.lw = 0.8; P.lh.set(-0.34, 1.0, -0.16); bare(P, null, [0.85, -0.3, 0.3]); P.lean = -0.04; P.head = -0.1 + 0.04 * Math.sin(t * 0.9); },
  /* laughing, with both arms out to you, and his shoulders going */
  joy(P, t) { const b = Math.abs(Math.sin(t * 6.5)) * Math.max(0, Math.sin(t * 0.9 + 0.6)), w = 0.03 * Math.sin(t * 1.4); P.rw = P.lw = 1; P.rh.set(0.44 + w, 1.24 + 0.03 * b, -0.42); P.lh.set(-0.44 + w, 1.2 + 0.03 * b, -0.4); P.rd.set(0.3, 0.5, -0.8); bare(P, [-0.4, 0.8, -0.45], [0.4, 0.8, -0.45], 0.2); P.lean = -0.05 + 0.05 * b; P.head = 0.1 - 0.07 * b; },
  /* both hands about his mouth, to call across */
  hands(P, t) { P.rw = P.lw = 1; P.rh.set(0.09, 1.52, -0.17); P.lh.set(-0.09, 1.52, -0.17); P.rd.set(-0.3, 0.9, -0.1); bare(P, [-0.25, 0, 1], [0.25, 0, 1], 0.16); P.lean = 0.06 + 0.02 * Math.sin(t * 2); P.head = 0.08; },
  /* something small held out on a flat palm */
  offer(P, t) { P.rw = 1; P.rh.set(0.12, 1.22 + 0.01 * Math.sin(t * 1.3), -0.52); P.rd.set(0, 0.1, -1); P.lw = 0.9; P.lh.set(-0.2, 1.36, -0.36); P.lean = 0.12; P.head = -0.15; },
  /* a pot that hangs low over a fire on the ground */
  stir(P, t) { const x = 0.05 * Math.cos(t * 1.7), z = 0.05 * Math.sin(t * 1.7); P.rw = P.lw = 1; P.rh.set(0.12 + x * 0.4, 1.3, -0.36 + z * 0.4); P.lh.set(0.03 + x, 1.06, -0.52 + z); P.rd.set(-0.6, -0.4, -0.6); P.lean = 0.26; P.head = -0.34; },
  /* a strap in both hands, forgotten */
  strap(P) { P.rw = P.lw = 1; P.rh.set(0.14, 1.06, -0.3); P.lh.set(-0.12, 0.98, -0.3); P.rd.set(-0.5, 0.2, -0.6); P.lean = 0.03; P.head = 0.02; },
  /* letters gone through, one hand to the other */
  count(P, t) { const u = (t * 0.9) % 1, k = u < 0.5 ? u * 2 : 2 - u * 2; P.rw = P.lw = 1; P.lh.set(-0.1, 1.14, -0.3); P.rh.set(-0.06 + 0.2 * k, 1.17 + 0.03 * k, -0.31); P.rd.set(-1, 0.2, -0.1); P.lean = 0.08; P.head = -0.36; },
  /* bread, standing */
  chew(P, t) { const u = (t / 3.4) % 1, k = u < 0.3 ? 0 : u < 0.42 ? (u - 0.3) / 0.12 : u < 0.62 ? 1 : u < 0.76 ? 1 - (u - 0.62) / 0.14 : 0; P.rw = 1; P.rh.set(0.16 - 0.09 * k, 1.16 + 0.27 * k, -0.3 + 0.06 * k); { const a = 2.3 * k; P.rd.set(-Math.cos(a), 0.3 - 0.1 * k, 0.9 * Math.sin(a) - 0.1 * (1 - k)); }   /* the hand turns over as it comes up, so that it is the palm that comes to the mouth: it came with its back to it (Session 3957) */
    P.lw = 0.8; P.lh.set(-0.08, 1.08, -0.26); P.head = -0.04 + 0.05 * Math.sin(t * 7) * (1 - k) * 0.4; },
  /* a hand on a stone: the palm, and then the back of it, as to a child's forehead */
  feel(P, t, c) { c.felt = c.felt ?? t; const e = t - c.felt, turn = damp(0, 1, 6, Math.max(0, e - 1.6)), off = Math.exp(-(((e - 1.6) / 0.25) ** 2)); P.rw = 1; P.rh.set(0.14, 1.36, -0.5 + 0.1 * off); P.rd.set(-0.2 + 0.9 * turn, 0.95 - 0.5 * turn, -0.2); P.lean = 0.12; P.head = -0.06; },
  /* a forearm up across the brow against a light, the other hand back a little; leaning from it */
  shield(P, t) { P.rw = 1; P.rh.set(-0.05, 1.68 + 0.008 * Math.sin(t * 5), -0.3); P.rd.set(-0.8, 0.5, 0.2); P.lw = 0.7; P.lh.set(-0.36, 1.05, 0.05); bare(P, [0, -0.35, -1], [0.85, -0.3, 0.3], 0.16); P.lean = -0.09; P.head = -0.2; P.bend = 0.05; },
  /* the crust cut off a slice, and now and then eaten */
  crust(P, t) { const u = (t / 9) % 1, k = u < 0.62 ? 0 : u < 0.68 ? (u - 0.62) / 0.06 : u < 0.84 ? 1 : u < 0.9 ? 1 - (u - 0.84) / 0.06 : 0, saw = Math.sin(t * 7) * (1 - k) * (u < 0.55 ? 1 : 0); P.rw = P.lw = 1; P.rh.set(0.1 - 0.05 * k, 0.99 + 0.54 * k + 0.012 * saw, -0.36 + 0.12 * k + 0.05 * saw); P.rd.set(-0.4, -0.3 + 0.6 * k, -0.8); P.lh.set(-0.14, 0.95, -0.38); P.lean = 0.2 - 0.12 * k; P.head = -0.42 + 0.34 * k; },
  /* a blanket held by two corners, brought together, and laid out again */
  fold(P, t) { const u = (t / 5) % 1, k = u < 0.35 ? u / 0.35 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4, x = 0.36 - 0.26 * k, y = 0.08 * Math.sin(k * Math.PI); P.rw = P.lw = 1; P.rh.set(x, 1.0 + y, -0.42); P.lh.set(-x, 1.0 + y, -0.42); P.rd.set(-0.4, -0.2, -0.8); P.lean = 0.14; P.head = -0.36; },
  /* an arm round whoever is on one's knee */
  hug(P, t) { P.rw = P.lw = 1; P.rh.set(0.12, 0.92 + 0.006 * Math.sin(t * 1.2), -0.4); P.lh.set(-0.16, 0.86, -0.38); P.rd.set(-0.8, 0.1, -0.4); P.lean = 0.05; P.head = -0.2 + 0.03 * Math.sin(t * 0.5); },
  /* pointing over somebody's shoulder, from their knee, with the arm that is not against them */
  over(P, t) { P.lw = 1; P.lh.set(-0.34, 1.42 + 0.01 * Math.sin(t * 3), -0.56); P.head = 0.04; },
  /* pointing, the arm out */
  point(P, t) { P.rw = 1; P.rh.set(0.3, 1.38 + 0.008 * Math.sin(t * 2), -0.62); P.rd.set(0.2, 0.05, -1); P.twist = -0.08; },
};
