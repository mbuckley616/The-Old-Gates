// How a ship of the open sea finds her way and what she has in mind (Session 3862): numbers alone, in the world's own places, so that days of it can be run by a script.
//   A ship is asked what she wants (`minds`: a heading and a pace), and is then steered (`steer`): a dozen headings about the one she wants are each sailed on in the head
// for twenty seconds, against the land, what stands in the sea, the coasts' mist, every other ship as it goes now, and yours; and the cheapest is taken. Whatever is
// chosen, no step is made that would bring two hulls nearer than `LEAST` (`go`): she loses her way first. So nobody is ever sailed through.
//     THE TRADER   keeps to her way, and comes over a little so as to pass you within hail. Steer for her, or slow down near her, and she takes in her sails and lies still for you
//                  (`STOP`; Session 3910). She waits as long as you are near and longer than that if you are aboard, and what happens alongside is world/seaships-trade.js
//     THE PATROL   turns out of her round to look at you, runs beside you for a minute, and goes back to it
//     THE RAIDER   comes for you. She gives it up when she has not gained on you for `HUNT.tires` seconds, when she cannot see you, when you are where she will not
//                  go (any of the seven places, shoal water), or when the Crown's ship is by. And if she comes up with you: she lies close on your windward side and
//                  takes the wind out of your sails while she looks you over, and then she goes. Nothing is fought and nothing is taken (a stand-in until fights
//                  at sea are designed)
import { KEEP, PACES, outOf, paceOf } from './seaships-course.js';
import { angDelta, clamp, damp, lerp, smooth } from '../core/util.js';

/* metres and seconds, first guesses. `hope`: how long a chase she will begin; `LEAST`: the least water between two hulls */
export const LEAST = 1.6, YOU = { long: 15.5, wide: 4.4 };
export const HAIL = { pass: 62, reach: 300, at: 135 };
/* a trader stops for one who comes within `aim` metres of her as they hold on now, from `sees` away, or who goes no faster than `slow` within `near` of her, for `sure` seconds together; and
   waits `waits` seconds for one who does nothing about it (a third as fast a clock while they are within `by`), and will not be asked again for `again` */
/* how far wide of her your bow points, whatever she does about it (she comes over to pass you at a distance, and that is not your doing) */
const points = (y, q) => { const dx = q.x - y.x, dz = q.z - y.z, c = Math.cos(y.yaw), n = Math.sin(y.yaw); return -dx * n - dz * c > 0 ? Math.abs(dx * c - dz * n) : 1e9; };
export const STOP = { sees: 420, aim: 34, sure: 2.5, slow: 6.5, near: 230, waits: 130, by: 170, leaves: 750, again: 150 };
export const LOOK = { sees: 950, off: 40, secs: 60, tries: 210, again: 1500 };
export const HUNT = { sees: 1500, hope: 200, off: 19, tires: 40, most: 420, blind: 8, crown: 700, holds: 2.5, takes: 24, lee: 0.14, shoal: -8 };

const at = (q, long, out) => { const s = -Math.sin(q.yaw) * long, c = -Math.cos(q.yaw) * long; out[0] = q.x - s; out[1] = q.z - c; out[2] = q.x + s; out[3] = q.z + c; return out; };
const _a = [0, 0, 0, 0], _b = [0, 0, 0, 0];
const pd = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1); return Math.hypot(x - a - u * t, z - b - v * t); };
/* the water between two hulls, each a line with a breadth: under nothing is one in the other */
export function gap(p, P, q, Q) {
  const far = Math.hypot(p.x - q.x, p.z - q.z) - P.long - Q.long; if (far > 60) return far;
  const [a, b, c, d] = at(p, P.long - P.wide, _a), [e, f, g, h] = at(q, Q.long - Q.wide, _b), o = (x1, z1, x2, z2, x, z) => (x2 - x1) * (z - z1) - (z2 - z1) * (x - x1);
  if (o(a, b, c, d, e, f) * o(a, b, c, d, g, h) < 0 && o(e, f, g, h, a, b) * o(e, f, g, h, c, d) < 0) return -P.wide - Q.wide;
  return Math.min(pd(a, b, e, f, g, h), pd(c, d, e, f, g, h), pd(e, f, a, b, c, d), pd(g, h, a, b, c, d)) - P.wide - Q.wide;
}
/* is she about to run into the mist of a coast she is not bound for? Her own way's ends lie in one */
const bound = (q) => q.W && !q.W.closed && (q.s < 260 || q.s > q.W.len - 260) && q.state === 'way';

const OFFS = [0, 0.12, -0.12, 0.26, -0.26, 0.45, -0.45, 0.75, -0.75, 1.15, -1.15, 1.7, -1.7, 2.4, -2.4, Math.PI], _t = {};
const turnOf = (P, v) => P.turn * lerp(0.4, 1, clamp(v / 7, 0, 1));
/* what it would cost her to hold a heading at a pace for twenty seconds and more */
function cost(q, yaw, v, w, most) {
  const P = PACES[q.kind], T = _t, H = 1.5, N = 16; T.x = q.x; T.z = q.z; T.yaw = q.yaw; let u = q.v, sum = 0; const free = bound(q);
  for (let i = 1; i <= N; i++) {
    const t = i * H, soon = 1 - 0.65 * (i / N); u = damp(u, v, 0.35, H); T.yaw += clamp(angDelta(T.yaw, yaw), -turnOf(P, u) * H, turnOf(P, u) * H); const sx = -Math.sin(T.yaw), sz = -Math.cos(T.yaw); T.x += sx * u * H; T.z += sz * u * H;
    if (i % 2 === 0) {
      for (const k of KEEP) { const d = Math.hypot(T.x - k.x, T.z - k.z) - k.r; if (d < 0) sum += (1.4 - d / 45) * soon; }
      if (!free) { const d = outOf(T.x, T.z); if (d < 40) sum += (1.4 + (40 - d) / 30) * soon; }
      if (w.ground(T.x + sx * P.long, T.z + sz * P.long) > -7.5) sum += 34 * soon;
    }
    for (const o of w.ships) { if (o === q || Math.hypot(o.x - q.x, o.z - q.z) > 620) continue; const O = PACES[o.kind], g = gap(T, P, ahead(o, t), O); if (g < 5) sum += 40 * soon; else if (g < 34) sum += (34 - g) / 34 * 2.2 * soon; }
    if (w.you && Math.hypot(w.you.x - q.x, w.you.z - q.z) < 620) { const near = q.state === 'come' || q.state === 'hunt' || q.state === 'beside', g = gap(T, P, ahead(w.you, t), YOU); if (g < 3.5) sum += 50 * soon; else { const room = near ? 9 : q.kind === 'trader' ? 30 : 24; if (g < room) sum += (room - g) / room * 2.6 * soon; } }
    if (sum > most) return sum;
  }
  return sum;
}
const _o = {};
const ahead = (o, t) => { const s = clamp(o.spin || 0, -0.2, 0.2) * Math.min(t, 5), y = o.yaw + s / 2; _o.x = o.x - Math.sin(y) * o.v * t; _o.z = o.z - Math.cos(y) * o.v * t; _o.yaw = o.yaw + s; return _o; };

/* a course chosen, twice to four times a second, and followed until the next */
export function steer(q, dt, w) {
  const P = PACES[q.kind]; q.think = (q.think || 0) - dt; if (q.state === 'heave') { q.head = q.yaw; q.top = 0; q.think = 0; }   /* (lying to: she looks for no course) */
  else if (q.think <= 0) {
    const you = w.you ? Math.hypot(w.you.x - q.x, w.you.z - q.z) : 1e9; q.think = you < 500 ? 0.25 : 0.5; let best = 1e9;
    for (const k of [1, 0.4, 0]) {
      for (const o of k ? OFFS : [0]) { const c = Math.abs(o) * 1.1 + (o && Math.abs(angDelta(q.want + o, q.head ?? q.want)) > 0.3 ? 0.25 : 0) + (1 - k) * 6; if (c >= best) continue; const a = c + cost(q, q.want + o, q.pace * k, w, best - c); if (a < best) { best = a; q.head = q.want + o; q.top = q.pace * k; } }
      if (best < 9) break;
    }
    q.cost = best;
  }
  const most = turnOf(P, q.v); q.spin = damp(q.spin || 0, clamp(angDelta(q.yaw, q.head) * 1.2, -most, most), 1.4, dt); q.v = damp(q.v, q.top, q.top < q.v ? 0.5 : 0.32, dt); go(q, dt, w);
}
/* and one step made, if it may be */
function go(q, dt, w) {
  const P = PACES[q.kind], n = { x: q.x - Math.sin(q.yaw) * q.v * dt, z: q.z - Math.cos(q.yaw) * q.v * dt, yaw: q.yaw + q.spin * dt }; let shut = null;
  const meets = (p, o, O) => { if (Math.hypot(o.x - q.x, o.z - q.z) > 90) return false; const g = gap(p, P, o, O); return g < LEAST && g < gap(q, P, o, O) - 1e-6; };
  for (const o of w.ships) if (o !== q && meets(n, o, PACES[o.kind])) shut = o; if (w.you && meets(n, w.you, YOU)) shut = w.you;
  for (const e of [-1, 1]) if (w.ground(n.x - Math.sin(n.yaw) * P.long * e, n.z - Math.cos(n.yaw) * P.long * e) > -4.5 && w.ground(n.x, n.z) >= w.ground(q.x, q.z) - 1e-6) shut = shut || 'land';
  if (!shut) { q.x = n.x; q.z = n.z; q.yaw = n.yaw; q.held = 0; return; }
  q.held = (q.held || 0) + dt; q.v *= Math.exp(-4 * dt); q.spin *= Math.exp(-4 * dt);
  /* she is let drift off it by her own weight, if that way is clear */
  if (shut !== 'land') { const l = Math.hypot(q.x - shut.x, q.z - shut.z) || 1, d = { x: q.x + (q.x - shut.x) / l * 0.7 * dt, z: q.z + (q.z - shut.z) / l * 0.7 * dt, yaw: q.yaw }; if (![...w.ships.filter((o) => o !== q).map((o) => [o, PACES[o.kind]]), ...(w.you ? [[w.you, YOU]] : [])].some(([o, O]) => meets(d, o, O))) { q.x = d.x; q.z = d.z; } }
}

/* ---------------- what each has in mind ---------------- */
const _p = {}, vel = (o) => [-Math.sin(o.yaw) * o.v, -Math.cos(o.yaw) * o.v];
const toward = (q, x, z) => Math.atan2(-(x - q.x), -(z - q.z));
function turnTo(q, state, w) { q.state = state; q.since = w.now; if (state === 'way') q.s = q.W.near(q.x, q.z, q.s, true); }
/* on her way: a point some way on along it */
function onWay(q, w, dt) {
  const W = q.W, end = !W.closed && q.s > W.len - 30; q.s = W.near(q.x, q.z, q.s); void dt; const a = W.at(q.s + 90 + q.v * 6, _p); q.want = end || (!W.closed && q.s + 90 + q.v * 6 > W.len) ? W.at(W.len - 1, _p).yaw : toward(q, a.x, a.z);
  q.pace = paceOf(q.kind, q.yaw, w.wind[0], w.wind[1], w.rough) * PACES[q.kind].cruise;
}
/* in how many seconds she could be where you will be, if you hold on as you go: the wind counts, so before it she can and across it mostly not. 0: never, or not in `most` */
function meet(q, X, Z, y, w, most) { const [vx, vz] = vel(y); for (let t = 4; t <= most; t += 4) { const x = X + vx * t - q.x, z = Z + vz * t - q.z; if (Math.hypot(x, z) <= t * paceOf(q.kind, Math.atan2(-x, -z), w.wind[0], w.wind[1], w.rough)) return t; } return 0; }
/* a berth beside you, `off` metres out on `side`: she comes to it, and then goes as you go. Answers how far she is from it */
function berth(q, w, side, off, full) {
  const y = w.you, fx = -Math.sin(y.yaw), fz = -Math.cos(y.yaw), rx = Math.cos(y.yaw), rz = -Math.sin(y.yaw), X = y.x + rx * side * off, Z = y.z + rz * side * off, dx = X - q.x, dz = Z - q.z, d = Math.hypot(dx, dz), along = dx * fx + dz * fz, out = dx * rx + dz * rz;
  if (d > 150) { const t = meet(q, X, Z, y, w, 260) || 30, [vx, vz] = vel(y); q.want = toward(q, X + vx * t, Z + vz * t); q.pace = full; }
  else { q.want = y.yaw - clamp(out * 0.022, -0.6, 0.6); q.pace = clamp(y.v + clamp(along * 0.16, -6, 6), 0, full); }
  return d;
}
/* the side of you the wind comes from: 1 your right */
const weather = (y, w) => (Math.cos(y.yaw) * w.wind[0] - Math.sin(y.yaw) * w.wind[1] > 0 ? -1 : 1);
export const haven = (x, z) => KEEP.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 25);

/* `tell(what, q)`: something has happened that is heard or read */
export function minds(q, dt, w, tell) {
  const y = w.you, d = y ? Math.hypot(y.x - q.x, y.z - q.z) : 1e9, t = w.now - (q.since || 0), full = paceOf(q.kind, q.yaw, w.wind[0], w.wind[1], w.rough), seen = y && y.aboard && !y.hidden;
  if (!y && q.state !== 'way') turnTo(q, 'way', w);
  if (q.state === 'show') { q.want = q.yaw; q.pace = 0; if (d > 900) turnTo(q, 'way', w); return; }   /* lying still under all her sail to be looked at (the link `sea-peoples`; Session 3910) */
  if (q.kind === 'trader') {
    if (q.state === 'warp' || q.state === 'moored' || q.state === 'off') { q.want = q.yaw; q.pace = 0; return; }
    if (q.state === 'heave') {
      q.want = q.yaw; q.pace = 0; if (q.v < 0.8 && !q.lies) { q.lies = true; if (!q.sour) tell('waits', q); } q.idle = q.guest ? 0 : (q.idle || 0) + dt * (d < STOP.by ? 0.33 : 1); if (q.guest) return;
      if (q.sour || q.idle > STOP.waits || d > STOP.leaves) { if (!q.sour && q.idle < 1e8) tell('goes', q); q.no = w.now + STOP.again; q.idle = q.ask = 0; turnTo(q, 'way', w); } return;
    }
    onWay(q, w, dt);
    if (y && d < 950) {
      const [ax, az] = vel(y), [bx, bz] = vel(q), rx = y.x - q.x, rz = y.z - q.z, ux = ax - bx, uz = az - bz, uu = ux * ux + uz * uz || 1, tc = -(rx * ux + rz * uz) / uu, mx = rx + ux * tc, mz = rz + uz * tc, m = Math.hypot(mx, mz);
      const asks = seen && !w.ships.some((o) => o.kind === 'raider' && (o.raid || o.state === 'hunt' || o.state === 'beside')) /* (nobody stops for one with a raider after them) */ && !q.sour && !q.guest && w.now > (q.no || 0) && !bound(q) && ((d < STOP.sees && y.v > 2 && (tc > 0 && tc < 70 && m < STOP.aim || points(y, q) < STOP.aim)) || (d < STOP.near && y.v < STOP.slow)); q.ask = asks ? (q.ask || 0) + dt : Math.max(0, (q.ask || 0) - dt * 2);
      if (q.ask > STOP.sure) { q.lies = false; q.hailed = w.now; q.idle = q.ask = 0; turnTo(q, 'heave', w); tell('heaves', q); return; }
      if (tc > 4 && tc < 90 && m < HAIL.reach && q.v > 2) { const right = mx * Math.cos(q.yaw) - mz * Math.sin(q.yaw) > 0 ? 1 : -1; q.want -= right * clamp((m - HAIL.pass) / (tc * q.v), -0.3, 0.3); }
      if (d < HAIL.at && !(w.now - (q.hailed ?? -1e9) < 400)) { q.hailed = w.now; tell('hail', q); }
    }
    return;
  }
  if (q.kind === 'patrol') {
    if (q.state === 'way') { onWay(q, w, dt); if (seen && d < LOOK.sees && w.now > (q.again || 0) && !haven(y.x, y.z)) { q.with = 0; q.side = (q.x - y.x) * Math.cos(y.yaw) - (q.z - y.z) * Math.sin(y.yaw) > 0 ? 1 : -1; turnTo(q, 'come', w); tell('sighted', q); } return; }
    if (q.state === 'come' || q.state === 'beside') {
      const e = berth(q, w, q.side, LOOK.off, full); if (e < 26) { if (q.state === 'come') { turnTo(q, 'beside', w); tell('looks', q); } q.with += dt; }
      if (q.with > LOOK.secs || !y.aboard || haven(y.x, y.z) || (q.state === 'come' && t > LOOK.tries) || d > LOOK.sees * 1.5) { q.again = w.now + LOOK.again; tell(q.with > LOOK.secs ? 'done' : 'leaves', q); q.off = y.yaw - q.side * 0.75; turnTo(q, 'leave', w); } return;
    }
    q.want = q.off; q.pace = full * 0.8; if (t > 16) turnTo(q, 'way', w); return;
  }
  /* the raider */
  if (q.state === 'way') {
    onWay(q, w, dt); if (q.done || w.spared /* (they have been paid: game/raidyield.js) */ || !seen || y.tied /* (a trader is made fast to you: she leaves the two of you alone; Session 3910) */ || d > HUNT.sees || haven(y.x, y.z) || outOf(y.x, y.z) < 260 || w.ships.some((o) => o.kind === 'patrol' && Math.hypot(o.x - y.x, o.z - y.z) < HUNT.crown)) return;
    if (d > 150 && !meet(q, y.x, y.z, y, w, HUNT.hope)) return;   /* (she knows what she cannot catch) */
    q.best = d; q.gained = w.now; q.blind = q.shoal = q.close = 0; turnTo(q, 'hunt', w); tell('hunts', q); return;
  }
  const over = (why) => { q.done = true; q.why = why; q.off = d < 260 ? y.yaw + weather(y, w) * -0.9 : Math.atan2(q.x - y.x, q.z - y.z) + Math.PI; q.off = d < 260 ? q.off : toward(q, 2 * q.x - y.x, 2 * q.z - y.z); turnTo(q, 'leave', w); tell(why, q); };
  if (q.state === 'hunt') {
    const e = berth(q, w, weather(y, w), HUNT.off, full); if (e < q.best - 3) { q.best = e; q.gained = w.now; }
    q.blind = seen ? 0 : q.blind + dt; q.shoal = haven(y.x, y.z) || w.ground(y.x, y.z) > HUNT.shoal ? q.shoal + dt : 0; q.close = e < 13 && Math.abs(q.v - y.v) < 4 ? q.close + dt : 0;
    if (q.blind > HUNT.blind) over('blind'); else if (q.shoal > 3) over('haven'); else if (w.ships.some((o) => o.kind === 'patrol' && Math.hypot(o.x - y.x, o.z - y.z) < HUNT.crown)) over('crown');
    else if (q.close > HUNT.holds) { turnTo(q, 'beside', w); tell('caught', q); } else if ((w.now - q.gained > HUNT.tires && e > 34) || w.now - q.gained > HUNT.tires * 2 || t > HUNT.most) over('outrun'); return;
  }
  if (q.state === 'beside') { berth(q, w, weather(y, w), HUNT.off, full); w.lee = lerp(1, HUNT.lee, smooth(0, 3, t)); if (t > HUNT.takes || d > 120 || !y.aboard) over('taken'); return; }
  q.want = q.off; q.pace = full; if (t > 45) turnTo(q, 'way', w);
}
