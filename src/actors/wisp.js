/* global THREE */
// The wisp (Session 3667): a small enemy of the Wind gate, on its test links only. docs/story/the-wind-gate.md: "wisps
// over the drops". Michael, 26 Dec 2026: "they are forces of nature". So it is a knot of moving air with a white light in
// it, seen by the dust it carries (fx/wisp.js), heard as air (wisp-sounds.js). It wants nothing and has no face.
//
// It hangs over a drop beside a walkway, where a sword does not reach. It does little damage: its danger is where you
// stand. Three things it does, and each asks something else:
//   GUST     it comes to one side of you, draws tight and whistles for `gust.tell` seconds, then blows a straight line.
//            Unbraced you are lifted off your feet and carried about four metres, which clears a low wall for one who
//            stood within two and a half metres of it, and leaves one who stood in the middle on the walkway. A guard
//            raised toward it holds you where you are and spends it; a roll goes through it; a step aside is out of it.
//   PULL     over the drop it opens like a mouth and draws you to it for `pull.secs`. A walk away beats it, a guard
//            holds, any hit stops it at once. One who does neither is brought to the wall, and then over it.
//   TWISTER  a small one, set down ahead of you, that wanders after you: it throws you straight up, for next to
//            nothing. Step round it, or roll through; or go up in it on purpose, if you can glide.
// After two of these, or at once when it is braced against or hit in the act, it is spent: it sinks to the walkway beside
// you, slack and dim, and hangs in reach for `spent` seconds. That is the sword's turn, and it needs no other.
// For one who can glide, a twister, the mouth of a pull and the burst a wisp dies in are all rising air (game/lifts.js).
//
// What keeps it fair, for any number of them:
//   - one thing moves a mark at a time: a gust and a pull are claimed on the mark (`airBy`) before they are told, a
//     twister does nothing to one who is being moved, and after any of them there are `gap` seconds with none;
//   - none is begun by one the mark is not looking toward (`seen`): it drifts round into view first;
//   - it will not blow at one an enemy of stone is fighting (`hushed`).
// Rolls are off a stream keyed by its id, a count and the day. It finds its mark with the one function a foe uses. What
// moves a body is a wind laid over its own legs (`blow`, actors/actor.js), which `air` below answers each frame for the
// player (game/play.js asks the zone); it is dropped the moment the wisp that blows is hit, dead or gone. Every number
// is a first guess.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { LIFTS } from '../game/lifts.js';
import { Zones } from '../world/collide.js';
import { S } from '../game/state.js';
import { clamp, damp, angDelta, rng, TAU } from '../core/util.js';
import { buildWisp, lightWisp } from '../fx/wisp.js';
import './wisp-sounds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
export const WI = {
  sight: 17, leash: 34, high: 2.3, over: 12 /* it lets go of a mark this far over or under it */, gap: 1.5, first: [0.8, 1.4], cool: [1.4, 2.4], tricks: 2, spent: 3.2, reel: 2.4, near: 1.9,
  gust: { tell: 1.15, lock: 0.3, secs: 0.45, from: 4.4, len: 12, wide: 1.5, carry: 8.4, held: 0.52, up: 6.7 },
  pull: { tell: 0.9, secs: 2.6, reach: 11, sp: 3.1, edge: 1.1, pinned: 1.15 /* seconds held at the wall before it takes you over */, brace: 1.0 },
  twist: { tell: 0.75, form: 0.9, secs: 5.5, sp: 1.9, r: 0.95, up: 12.5, ahead: 4.5, tall: 3.4 },
  draft: { r: 6, tall: 17, rise: 16, secs: 4.5 },
};
const GUST = { name: 'wi_gust', dmg: 0.6, post: 0.9, big: true, parry: false, stop: 0.04 }, OVER = { name: 'wi_pull', dmg: 0.4, post: 0.5, parry: false, stop: 0.03 }, TOSS = { name: 'wi_toss', dmg: 0.5, post: 0.6, parry: false, stop: 0.04 };
/* its row in KINDS (actors/foes.js). `noCarry`: nothing in it for a blade to be told by */
export const WISP = { hp: 34, power: 7, posture: 26, armor: 0, radius: 0.5, height: 1.1, mass: 0.4, walk: 1.5, run: 5, fight: 4, turn: 6, sight: WI.sight, leash: WI.leash, keep: 3, gap: [1, 2], moves: [], staggerDur: 2.4, idle: 'stand', voice: 'wi_wake', cry: 'wi_hurt', dies: 'wi_burst', bloodless: true, name: 'Wisp', loot: [['ember', 0.35, 1]], gold: [0, 0], think: null };

// ---- rising air that lasts a moment: a row of LIFTS while it does
const drafts = [];
function draft(id, x, y, z, o = {}) { const l = { id: 'wisp:' + id, zone: 'gate', room: true, air: true, x, z, r: WI.draft.r, base: y, tall: WI.draft.tall, rise: WI.draft.rise, core: 0.85, hold: 40, until: G.t + WI.draft.secs, ...o }; LIFTS.push(l); drafts.push(l); return l; }
function endDraft(l) { const i = LIFTS.indexOf(l); if (i >= 0) LIFTS.splice(i, 1); const k = drafts.indexOf(l); if (k >= 0) drafts.splice(k, 1); }

// ---- what is moving the player: a throw, and a pull
const out = { x: 0, z: 0 }; let thrown = null;
export const wispStats = { gust: 0, braced: 0, dodged: 0, thrown: 0, pulled: 0, over: 0, tossed: 0, broken: 0 };   /* counted, for a measure (nothing reads it) */
const claimed = (tg, f) => tg.airBy && tg.airBy !== f && !tg.airBy.dead && !tg.airBy.gone && tg.airBy.w.holds;
const free = (tg, f) => !claimed(tg, f) && G.t >= (tg.shoveT || 0) && !tg.down && !(tg === G.player && thrown);
const letGo = (f) => { const p = f.w.tg; f.w.holds = false; if (p && p.airBy === f) { p.airBy = null; p.shoveT = Math.max(p.shoveT || 0, G.t + WI.gap); } };
function lift(o, up, x, z) {
  if (o !== G.player || o.dead || o.down) return; o.vel.set(0, up, 0); o.grounded = false; o.airT = 0.1; o.act = null; o.block = false; if (o.mode !== 'hurt') o.mode = 'hurt'; o.mt = x || z ? 0.5 : 0.3;
  if (x || z) thrown = { x, z, t: 0 };
}
/* asked by game/play.js each frame for a zone that has one: how the air moves the player, metres a second. It also
   carries the twisters and lets old drafts go, since those outlive the wisp that made them */
export function air(p, dt) {
  out.x = out.z = 0;
  for (let i = drafts.length - 1; i >= 0; i--) if (G.t > drafts[i].until || G.t < drafts[i].until - 30) endDraft(drafts[i]);
  if (p.dead || p.down) { thrown = null; return null; }
  if (thrown) {
    thrown.t += dt; if (thrown.t > WI.gust.held || (thrown.t > 0.2 && p.grounded)) thrown = null;
    else if (thrown.t > 0.09) { out.x += thrown.x * WI.gust.carry; out.z += thrown.z * WI.gust.carry; }
  }
  const f = p.airBy, w = f && f.w;
  if (w && w.state === 'pull' && !f.dead && !p.block && !(p.mode === 'roll' && p.iframe) && !thrown) {
    const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, v = WI.pull.sp * Math.min(1, w.st * 3) * Math.min(1, l / 1.5) * (p.grounded ? 1 : 1.5); out.x += dx / l * v; out.z += dz / l * v;
  }
  return out.x || out.z ? out : null;
}

// ---- where things are
const level = (tg) => Zones[tg.zone].groundAt(tg.pos.x, tg.pos.z, tg.pos.y + 0.3);
/* how far along a line from a mark the ground falls away, or 99 where it does not within `far` */
function edge(tg, dx, dz, far = 5) { const Z = Zones[tg.zone], y = tg.pos.y; for (let s = 0.4; s <= far; s += 0.4) { const g = Z.groundAt(tg.pos.x + dx * s, tg.pos.z + dz * s, y + 1); if (g > y + 1.2) return 99; if (g < y - 3) return s; } return 99; }
/* whether a mark is looking toward a place: the view's way for the player, the body's for any other */
function seen(tg, x, z) { const yaw = tg === G.player && G.cam ? G.cam.yaw : tg.yaw; return Math.abs(angDelta(yaw, Math.atan2(-(x - tg.pos.x), -(z - tg.pos.z)))) < 1.0; }
const hushed = (tg) => G.foes.some((e) => e.type === 'gargoyle' && !e.dead && e.ai === 'fight' && e.zone === tg.zone && e.dist(tg) < 26);
/* the nearest place to `to` on its own line over the drop (`line`: x0, z0, x1, z1; a row's) */
function onLine(f, x, z, o) { const [a, b, c, d] = f.line, ex = c - a, ez = d - b, l2 = ex * ex + ez * ez || 1, u = clamp(((x - a) * ex + (z - b) * ez) / l2, 0, 1); o.x = a + ex * u; o.z = b + ez * u; return o; }
function fly(f, x, y, z, sp, dt, k = 4) {
  const p = f.pos, dx = x - p.x, dy = y - p.y, dz = z - p.z, l = Math.hypot(dx, dy, dz) || 1e-4, v = Math.min(sp, l * 3);
  f.vel.x = damp(f.vel.x, dx / l * v, k, dt); f.vel.y = damp(f.vel.y, dy / l * v, k, dt); f.vel.z = damp(f.vel.z, dz / l * v, k, dt); return l;
}
/* where a gust would come from: the side of the mark from which the way it blows ends in a drop, the nearer of the two
   first, and only one that is in view and inside the hall */
function gustFrom(f, tg) {
  const [a, b, c, d] = f.line, l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l, nz = (c - a) / l, Z = Zones[tg.zone]; let best = null, bs = 1e9;
  for (const s of [-1, 1]) {
    if (edge(tg, nx * s, nz * s) > 4.8) continue;
    /* a little ahead of square to the way, so that it stands in view of one who walks along it */
    const yaw = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, along = -Math.sin(yaw) * nz + Math.cos(yaw) * nx > 0 ? 1 : -1;
    let r = WI.gust.from; let x, z;
    for (; r >= 2.4; r -= 0.4) { x = tg.pos.x - nx * s * r + nz * along * 3.4; z = tg.pos.z - nz * s * r - nx * along * 3.4; if (Math.abs(x) < 51.2 && Z.ground(x, z) < tg.pos.y + 4 && !Z.blocked(x, tg.pos.y + WI.high, z, 0.3)) break; }
    if (r < 2.4 || !seen(tg, x, z)) continue; const q = Math.hypot(x - f.pos.x, z - f.pos.z); if (q < bs) { bs = q; best = { x, z }; }
  }
  return best;
}
/* a place on the walkway beside a mark, on the side a thing comes from if there is floor there */
function beside(tg, fx, fz, r, o) {
  const Z = Zones[tg.zone], a0 = Math.atan2(fz - tg.pos.z, fx - tg.pos.x);
  for (let i = 0; i < 12; i++) { const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = tg.pos.x + Math.cos(a) * r, z = tg.pos.z + Math.sin(a) * r, g = Z.groundAt(x, z, tg.pos.y + 1); if (Math.abs(g - tg.pos.y) < 1.4 && !Z.blocked(x, g + 0.9, z, 0.45)) { o.x = x; o.z = z; o.y = g; return o; } }
  o.x = tg.pos.x; o.z = tg.pos.z; o.y = tg.pos.y; return o;
}

// ---- its mind
const roll = (f) => rng('wisp:' + f.id + ':' + (++f.w.n) + ':' + S.w.day);
const to = (f, st) => { f.w.state = st; f.w.st = 0; };
const cool = (f, q = WI.cool) => { f.w.cool = roll(f).range(q[0], q[1]); };
function sink(f, secs = WI.spent) { letGo(f); f.w.tricks = 0; f.w.secs = secs; f.w.at = null; to(f, 'sink'); say('wi_spent', f.pos, 1); }
function done(f) { letGo(f); if (++f.w.tricks >= WI.tricks) sink(f); else { to(f, 'hover'); cool(f); } }
function pick(f, tg) {
  const w = f.w, R = roll(f), can = [], q = onLine(f, tg.pos.x, tg.pos.z, _a);
  const from = gustFrom(f, tg); if (from) can.push('gust');
  if (Math.hypot(q.x - tg.pos.x, q.z - tg.pos.z) < WI.pull.reach && seen(tg, f.pos.x, f.pos.z) && Zones[tg.zone].sight(f.pos.x, f.pos.y + 0.5, f.pos.z, tg.pos.x, tg.pos.y + 1.4, tg.pos.z)) can.push('pull');
  if (!(tg.twist && G.t < tg.twist)) can.push('twist');
  const c = can.filter((k) => k !== w.last), k = c.length ? R.pick(c) : can[0] || null;   /* not the same twice, unless there is nothing else */
  if (!k) { w.cool = 0.5; return; }
  w.last = k; w.tg = tg;
  if (k !== 'twist') { tg.airBy = f; w.holds = true; }
  if (k === 'gust') { w.from = from; to(f, 'set'); } else if (k === 'pull') { to(f, 'open'); say('wi_draw', f.pos, 1); } else { to(f, 'cast'); say('wi_spin', f.pos, 1); }
}
function blow(f, tg) {
  const w = f.w, p = f.pos, Q = WI.gust;
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone || w.hit.has(o)) continue;
    const dx = o.pos.x - p.x, dz = o.pos.z - p.z, al = dx * w.dx + dz * w.dz, ac = Math.abs(dx * w.dz - dz * w.dx);
    if (al < 0 || al > Q.len || ac > Q.wide + o.radius || Math.abs(o.pos.y + 1 - p.y) > 4) continue;
    if (o === G.player && o.airBy !== f) continue;
    const how = strike(f, o, GUST, { n: ++f.swingN, charge: 1 }, _b.set(o.pos.x, o.pos.y + 1.1, o.pos.z).clone(), o.pos.x - w.dx, o.pos.z - w.dz); w.hit.add(o); wispStats.gust++;
    if (how === 'block') { w.braced = true; wispStats.braced++; } else if (how === 'dodge') wispStats.dodged++; else if (how === 'hit') { wispStats.thrown++; lift(o, Q.up, w.dx, w.dz); }
  }
}
function think(f, dt, tg) {
  const w = f.w, p = f.pos; w.st += dt; w.t += dt; f.act = null;
  twister(f, dt, tg);
  if (f.mode === 'stagger') {   /* its knot come undone: it hangs where it is, sinking to the walkway, for as long as that lasts */
    if (w.state !== 'spent') { const q = tg && !tg.dead ? beside(tg, p.x, p.z, WI.near, _a) : _a.copy(p); w.at = { x: q.x, y: q.y, z: q.z }; to(f, 'spent'); w.secs = WI.reel; }
    f.mt -= dt; if (f.mt <= 0) { f.mode = 'move'; f.riposted = false; }
  } else if (f.mode === 'hurt') f.mode = 'move';
  const far = !tg || Math.hypot(tg.pos.x - f.home.x, tg.pos.z - f.home.z) > WI.leash || Math.abs(tg.pos.y - w.lvl) > WI.over;
  if (f.ai !== 'fight') {
    fly(f, f.home.x + Math.sin(w.t * 0.5) * 0.5, f.homeY + Math.sin(w.t * 0.9) * 0.25, f.home.z + Math.cos(w.t * 0.4) * 0.5, 4, dt, 2); f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.2 * dt); w.lvl = f.homeY - WI.high;
    f.seeT -= dt; if (tg && f.seeT <= 0) { f.seeT = 0.25; const k = tg.sneak ? 0.45 : 1; if (Math.hypot(tg.pos.x - p.x, tg.pos.y - p.y, tg.pos.z - p.z) < WI.sight * k && Zones[f.zone].sight(p.x, p.y + 0.6, p.z, tg.pos.x, tg.pos.y + 1.5, tg.pos.z)) { f.aggro(); cool(f, WI.first); to(f, 'hover'); } }
    return true;
  }
  if (far) { letGo(f); f.ai = 'idle'; f.woke = false; to(f, 'hover'); return true; }
  f.yaw = f.yawTo(tg); if (tg.grounded) w.lvl = level(tg);
  /* its place over the drop, a little ahead of where the mark looks, so that it is found without turning round; of two, one each side of that */
  const yaw = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, q = onLine(f, tg.pos.x - Math.sin(yaw) * (6.5 + w.slot * 2.5), tg.pos.z - Math.cos(yaw) * (6.5 + w.slot * 2.5), _a), hx = q.x, hz = q.z, hy = w.lvl + WI.high + Math.sin(w.t * 1.7) * 0.25;
  if (w.state === 'hover') {
    fly(f, hx, hy, hz, 6.5, dt); w.cool -= dt;
    if (w.cool <= 0) { if (hushed(tg) || !tg.grounded) w.cool = 0.5; else if (free(tg, f)) pick(f, tg); }
  } else if (w.state === 'set') {
    const l = fly(f, w.from.x, w.lvl + WI.high - 0.6, w.from.z, 11, dt, 6);
    if (l < 0.6 || w.st > 1.5) { if (!seen(tg, p.x, p.z)) { letGo(f); to(f, 'hover'); w.cool = 0.5; } else { to(f, 'tell'); w.hit = new Set(); w.braced = false; say('wi_gather', p, 1); } }
  } else if (w.state === 'tell') {
    fly(f, w.from.x, w.lvl + WI.high - 0.6, w.from.z, 4, dt, 8);
    if (w.st < WI.gust.tell - WI.gust.lock || w.dx === undefined) { const dx = tg.pos.x - p.x, dz = tg.pos.z - p.z, l = Math.hypot(dx, dz) || 1; w.dx = dx / l; w.dz = dz / l; }
    if (w.st >= WI.gust.tell) { if (G.t < (tg.shoveT || 0)) { letGo(f); to(f, 'hover'); w.cool = 0.8; } else { to(f, 'gust'); say('wi_gust', p, 1); } }
  } else if (w.state === 'gust') {
    f.vel.multiplyScalar(Math.exp(-6 * dt)); blow(f, tg);
    if (w.st >= WI.gust.secs) { if (w.braced) sink(f); else done(f); }
  } else if (w.state === 'open') { fly(f, hx, w.lvl + 1.6, hz, 5, dt); if (w.st >= WI.pull.tell) { to(f, 'pull'); w.held = 0; w.near = 0; } }
  else if (w.state === 'pull') {
    const Q = WI.pull, c = onLine(f, tg.pos.x, tg.pos.z, _b); fly(f, c.x, w.lvl + 1.6, c.z, 2.5, dt);
    if (!w.up || G.t > w.up.until) w.up = draft(f.id + ':pull', p.x, w.lvl - 6, p.z, { until: G.t + Q.secs + 1.5 });
    const dx = p.x - tg.pos.x, dz = p.z - tg.pos.z, l = Math.hypot(dx, dz) || 1;
    if (tg.block) { w.held += dt; if (w.held >= Q.brace) { wispStats.braced++; sink(f); return true; } }
    else if (tg.grounded && tg.airBy === f && edge(tg, dx / l, dz / l, 1.6) <= Q.edge + 0.4 && !(tg.mode === 'roll') && tg.vel.x * dx + tg.vel.z * dz > -0.4 * l) {
      w.near += dt; if (w.near > Q.pinned && strike(f, tg, OVER, { n: ++f.swingN, charge: 1 }, _b.set(tg.pos.x, tg.pos.y + 1, tg.pos.z).clone()) === 'hit') { wispStats.over++; lift(tg, WI.gust.up, dx / l, dz / l); done(f); return true; }
    } else w.near = Math.max(0, w.near - dt * 2);
    if (w.st >= Q.secs && !w.near) { wispStats.pulled++; done(f); }
  } else if (w.state === 'cast') {
    fly(f, hx, w.lvl + 1.3, hz, 4, dt);
    if (w.st >= WI.twist.tell) { const Q = WI.twist, s = beside(tg, tg.pos.x - Math.sin(yaw) * 5, tg.pos.z - Math.cos(yaw) * 5, Q.ahead, _b); w.tw = { x: s.x, y: s.y, z: s.z, t: 0, a: roll(f).range(0, TAU), k: 0, up: null, tg }; tg.twist = G.t + Q.form + Q.secs + 2; done(f); if (w.state === 'hover') w.cool += 1; }
  } else if (w.state === 'sink') {
    if (!w.at) { const s = beside(tg, p.x, p.z, WI.near, _b); w.at = { x: s.x, y: s.y, z: s.z }; }
    /* over the wall and then down to it, so that it never comes through one */
    const l = Math.hypot(w.at.x - p.x, w.at.z - p.z); fly(f, w.at.x, l > 1.2 ? Math.max(p.y, w.at.y + 1.5) : w.at.y + 0.45, w.at.z, 8, dt, 6); if (l < 0.5 && p.y < w.at.y + 0.8 || w.st > 1.8) to(f, 'spent');
  } else if (w.state === 'spent') { fly(f, w.at.x, w.at.y + 0.42 + Math.sin(w.t * 1.3) * 0.08, w.at.z, 3, dt, 4); if (w.st >= w.secs && f.mode !== 'stagger') { to(f, 'hover'); cool(f); } }
  return true;
}
/* the twister it cast: it forms, comes on at a walk, a little crooked, and keeps to the walkway */
function twister(f, dt, tg) {
  const w = f.w, T = w.tw, Q = WI.twist; if (!T) return; T.t += dt; const Z = Zones[f.zone];
  T.k = Math.min(1, T.t / Q.form) * clamp((Q.form + Q.secs - T.t) / 0.5, 0, 1);
  if (T.t > Q.form + Q.secs || !tg || tg.dead) { if (T.up) endDraft(T.up); w.tw = null; if (T.tg) T.tg.twist = 0; return; }
  if (T.t < Q.form) return;
  const dx = tg.pos.x - T.x, dz = tg.pos.z - T.z, l = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx) + 0.7 * Math.sin(T.t * 1.9 + T.a), nx = T.x + Math.cos(a) * Q.sp * dt, nz = T.z + Math.sin(a) * Q.sp * dt, g = Z.groundAt(nx, nz, T.y + 0.6);
  if (Math.abs(g - T.y) < 0.5 && !Z.blocked(nx + Math.cos(a) * 0.4, g + 0.6, nz + Math.sin(a) * 0.4, 0.1)) { T.x = nx; T.z = nz; T.y = g; }
  if (Q.form + Q.secs - T.t <= 0.5) return;
  if (!T.up) T.up = draft(f.id + ':twist', T.x, T.y - 1, T.z, { r: 5, tall: 15, until: G.t + Q.secs + 0.5 }); T.up.x = T.x; T.up.z = T.z; T.up.base = T.y - 1;
  for (const o of targets(f)) {
    if (o.dead || o.zone !== f.zone || Math.hypot(o.pos.x - T.x, o.pos.z - T.z) > Q.r + o.radius * 0.5 || o.pos.y - T.y > 1.6 || o.pos.y - T.y < -1.2 || G.t < (o.tossT || 0)) continue;
    if (o === G.player && (thrown || o.down || G.t < (o.shoveT || 0) || (o.airBy && (o.airBy.w.state === 'pull' || o.airBy.w.state === 'gust')))) continue;
    const how = strike(f, o, TOSS, { n: ++f.swingN, charge: 1 }, _b.set(o.pos.x, o.pos.y + 0.6, o.pos.z).clone(), T.x, T.z); o.tossT = G.t + 1.2;
    if (how === 'hit') { wispStats.tossed++; lift(o, Q.up, 0, 0); o.shoveT = G.t + WI.gap; say('wi_toss', o.pos, 1); T.t = Math.max(T.t, Q.form + Q.secs - 0.5); /* one throw, and it has blown itself out; the air over it goes on rising a moment */ if (T.up) { T.up.until = G.t + 3; T.up = null; } }
  }
}
WISP.think = think;

// ---- its body, set from its state each frame
class WispAnim {
  constructor(rig, f, r) { this.rig = rig; this.f = f; this.t = r() * 9; this.k = { r: 0.55, spin: 2.2, open: 0, hang: 0.35, core: 0.55, lit: 0.75, dust: 0.75, st: 0, len: 8, wide: 1.2 }; this.ang = r() * 40; this.run = 0; this.fun = 0; this.dir = new V3(0, 0, -1); this.kick = 0; }
  flinch() { this.kick = 1; }
  head(o) { return o.set(this.f.pos.x, this.f.pos.y + 0.55, this.f.pos.z); }
  hand(sd, o) { return this.head(o); }
  update(dt) {
    const f = this.f, w = f.w, u = this.rig.u, k = this.k, st = f.ai === 'fight' ? w.state : 'rest'; this.t += dt; let run = 0, sp = 9;
    let q = { r: 0.58, spin: 2.4, open: 0, hang: 0.35, core: 0.55, lit: 0.8, dust: 0.75, st: 0, len: 8, wide: 1.2 };
    if (st === 'set') q = { ...q, spin: 6, r: 0.5 };
    else if (st === 'tell') { const g = clamp(w.st / WI.gust.tell, 0, 1); q = { ...q, r: 0.62 - 0.36 * g, spin: 6 + 20 * g, hang: 0, core: 0.6 + 0.35 * g, lit: 0.9 + 0.9 * g, dust: 1, st: 0.12 * g, len: WI.gust.len, wide: 0.5 }; run = -9; }
    else if (st === 'gust') { q = { ...q, r: 0.8, spin: 14, core: 0.7, lit: 1.5, dust: 0.9, st: 0.95, len: WI.gust.len, wide: WI.gust.wide }; run = 26; sp = 30; }
    else if (st === 'open' || st === 'pull') { const g = st === 'pull' ? 1 : clamp(w.st / WI.pull.tell, 0, 1); q = { ...q, r: 0.6 + 0.65 * g, spin: 3 + 7 * g, open: g, hang: 0, core: 0.5, lit: 0.8 + 0.4 * g, dust: 1, st: 0.75 * g * g, len: 9, wide: 1.5 }; run = -11; }
    else if (st === 'cast') q = { ...q, spin: 12, r: 0.7, hang: 1.2, lit: 1.2 };
    else if (st === 'sink' || st === 'spent') q = { ...q, r: 0.42, spin: 0.9, hang: 0.55, core: 0.34, lit: 0.38, dust: 0.42 };
    for (const n in k) k[n] = damp(k[n], q[n], n === 'st' && st !== 'gust' ? 6 : sp, dt);
    this.ang += k.spin * dt; this.run += run * dt; this.kick = Math.max(0, this.kick - dt * 3);
    const tg = w.tg || G.player; if ((st === 'tell' || st === 'gust') && w.dx !== undefined) { const l = tg ? clamp((tg.pos.y + 1 - f.pos.y - 0.55) / 6, -0.5, 0.2) : 0; _a.set(w.dx, l, w.dz).normalize(); } else if (tg) _a.set(tg.pos.x - f.pos.x, tg.pos.y + 1 - f.pos.y - 0.55, tg.pos.z - f.pos.z).normalize(); else _a.copy(this.dir);
    if (st !== 'gust') this.dir.lerp(_a, 1 - Math.exp(-10 * dt)).normalize(); else this.dir.copy(_a);
    if (!(this.dir.lengthSq() > 0.5)) this.dir.set(0, 0, -1);
    this.head(u.uPos.value); u.uVel.value.copy(f.vel); u.uDir.value.copy(this.dir);
    u.uKnot.value.set(k.r * (1 + 0.5 * this.kick), this.ang, k.open, k.hang); u.uCore.value.set(k.core * (1 + 0.06 * Math.sin(this.t * 5)), k.lit * (0.92 + 0.08 * Math.sin(this.t * 3.1)), k.dust, 0); u.uStream.value.set(k.st, this.run + 400, k.len, k.wide);
    const T = w.tw; this.fun += dt * 9; if (T) u.uFun.value.set(T.x, T.y, T.z, T.k * 0.95); else u.uFun.value.w = 0; u.uFunT.value.set(WI.twist.tall, this.fun);
    if (G.noDraw || !G.fx || dt <= 0) return; lightWisp(this.rig, G.renderer); this.grit(st, dt);
  }
  /* loose grit in the particles the game has: what a gust picks up, what a pull draws off the walkway, what a twister lifts */
  grit(st, dt) {
    const S_ = G.fx.soft, f = this.f, w = f.w, p = f.pos, d = this.dir, n = (r) => { const q = r * dt; return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0); }, R = () => Math.random() - 0.5;
    if (st === 'gust') for (let i = n(150); i > 0; i--) { const l = Math.random() * 6; S_.emit(p.x + d.x * l + R(), p.y + 0.5 + d.y * l + R(), p.z + d.z * l + R(), d.x * 17, d.y * 12 + R(), d.z * 17, 0.35, 0.05 + Math.random() * 0.06, 0.85, 0.87, 0.9, 0.6, 0, 1, 0.2); }
    else if (st === 'pull' && w.tg) for (let i = n(45); i > 0; i--) { const t = w.tg.pos, x = t.x + R() * 4, z = t.z + R() * 4, y = w.lvl + 0.1; S_.emit(x, y, z, (p.x - x) * 1.1, 0.8 + Math.random(), (p.z - z) * 1.1, 0.8, 0.04 + Math.random() * 0.04, 0.8, 0.82, 0.85, 0.6, -1, 0); }
    if (w.tw) for (let i = n(40 * w.tw.k); i > 0; i--) { const a = Math.random() * TAU, r = 0.3 + Math.random() * 0.5; S_.emit(w.tw.x + Math.cos(a) * r, w.tw.y + 0.05, w.tw.z + Math.sin(a) * r, -Math.sin(a) * 3, 2 + Math.random() * 3, Math.cos(a) * 3, 0.7, 0.05 + Math.random() * 0.05, 0.75, 0.76, 0.78, 0.6, 0, 0.6, 0.1); }
    if (st === 'rest' || st === 'hover') for (let i = n(5); i > 0; i--) { const a = Math.random() * TAU; S_.emit(p.x + Math.cos(a) * 0.7, p.y + 0.4 + R() * 0.6, p.z + Math.sin(a) * 0.7, -Math.sin(a) * 1.4, 0.3 * R(), Math.cos(a) * 1.4, 1, 0.03, 0.9, 0.93, 0.97, 0.6, 0, 0.3); }
  }
}

/* its body and what it keeps, onto a foe just made (actors/foes.js calls this where bodies are picked) */
export function attachWisp(f, T, o) {
  f.w = { state: 'hover', st: 0, t: T() * 9, n: 0, cool: 1, tricks: 0, last: null, slot: o.slotW || 0, lvl: (o.y || 0) - WI.high, tw: null, tg: null, holds: false, dx: undefined, dz: undefined, at: null, secs: WI.spent, hit: new Set() };
  f.line = o.line; f.rig = buildWisp(); f.anim = new WispAnim(f.rig, f, T); f.heavies = false; f.homeY = o.y; f.pos.y = o.y; f.grounded = false; f.shove = () => {};   /* air is not shouldered aside */
  f.physics = (dt) => {
    const p = f.pos, Z = Zones[f.zone], ox = p.x, oz = p.z; p.x += f.vel.x * dt; p.y += f.vel.y * dt; p.z += f.vel.z * dt; f.wet = 0; f.grounded = false;
    if (Z.ground(p.x, p.z) >= Z.solid - 1) { p.x = ox; p.z = oz; } const g = Z.groundAt(p.x, p.z, p.y + 0.4) + 0.2; if (p.y < g) p.y = g;
  };
  /* struck, what it was doing is over; caught in the act it is spent at once */
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { const w = f.w, st = w.state; hurt(from, def, kx, kz); f.mode = 'move'; f.vel.x = kx * 3; f.vel.z = kz * 3; if (st === 'set' || st === 'tell' || st === 'open' || st === 'pull' || st === 'cast') { wispStats.broken++; sink(f, WI.reel); } else if (st === 'hover') w.cool = Math.max(w.cool, 0.5); };
  const end = () => { letGo(f); if (f.w.tw) { if (f.w.tw.up) endDraft(f.w.tw.up); if (f.w.tw.tg) f.w.tw.tg.twist = 0; f.w.tw = null; } if (f.w.up) { endDraft(f.w.up); f.w.up = null; } };
  /* it comes apart: a burst, and for a moment the air it held goes up */
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { end(); const p = f.pos; draft(f.id + ':burst', p.x, p.y - 4, p.z); if (G.fx) { G.fx.burst(_a.set(p.x, p.y + 0.55, p.z), [1.5, 1.6, 1.7], 34, 6, 0.07); if (!G.noDraw) for (let i = 0; i < 70; i++) { const a = Math.random() * TAU, r = Math.random() * 1.6; G.fx.soft.emit(p.x + Math.cos(a) * r, p.y + Math.random(), p.z + Math.sin(a) * r, -Math.sin(a) * 3, 4 + Math.random() * 9, Math.cos(a) * 3, 1.2 + Math.random(), 0.025 + Math.random() * 0.035, 0.88, 0.9, 0.94, 0.6, 0, 0.5, 0.05); } } die(from, kx, kz); f.gone = true; f.rig.root.visible = false; };
  const reset = f.reset.bind(f); f.reset = () => { end(); reset(); Object.assign(f.w, { state: 'hover', st: 0, tricks: 0, last: null, cool: 1 }); f.pos.set(f.home.x, f.homeY, f.home.z); f.vel.set(0, 0, 0); };
  const dispose = f.dispose.bind(f); f.dispose = () => { end(); dispose(); };
}
