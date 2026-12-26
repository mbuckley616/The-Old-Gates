/* global THREE */
// The Sky Leviathan (Session 3671): the Wind gate's keeper as Michael chose it (26 Dec 2026, DECISION #3184), a fight on
// its test links only (`leviathan`, `leviathan-foot`; the world's flag `leviathan`). Its body is leviathan-body.js, its
// sounds leviathan-sounds.js. It wants nothing of you: it is a thing of the wind, and this is its hall.
//
// The ground is the railed apron before the keeper's ground (`GROUND`): 32 m by 24 m of level stone with the whole hall
// open round three sides of it. The keeper's ground itself is 26 m wide under a low roof, and it could not turn there.
//
// It swims in slow rounds about the apron, always in bowshot, and comes in. Every coming-in is one line past or through
// you (`e.pass`), and what it does on that line is the attack:
//   DIVE   stops short, folds its sails, rattles from head to tail, and goes straight through where you stand. Step or
//          roll off the line. Then it is slow, and its sails go by at a sword's height.
//   TAIL   passes at arm's length, draws its tail away from you with a crackle, and lashes it back at head height: roll,
//          crouch away or guard. Its sails go by before it.
//   GUST   hangs before you, draws its sails back, and blows. A guard held to it, or the spire between you, stops it. One
//          blown against stone is hurt. It drifts on over you after.
//   GLIDE  swims by, low and slow, and does nothing, unless it is struck three times: then it shrugs, and throws you off.
//   CALL   (once it has been down) climbs and sings, and for some seconds the wind goes across the apron, and up, for
//          whoever can glide.
// Six sails. A sail has its own health; two of them gone and it falls (`FALL`), slides onto the apron and lies there with
// its skull and the light in its ribs open, which is when it is really hurt. It rises quicker. After the third fall it has
// no sail left, swims at your own height, and is brought down by whatever strikes it.
//
// What keeps it fair: nothing it does can put a body over the rail (`keep`); the wind does not move one who is in the air
// by the edge; round the apron the air rises for as long as it fights, so one who leaps off and can glide comes back up.
// Rolls are off a stream keyed by its id, a count and the day. All times are the game's own. Every number is a first guess
// but where the entry says it was measured.
import { G, say } from '../game/ctx.js';
import { strike, targets } from '../game/combat.js';
import { LIFTS } from '../game/lifts.js';
import { Zones } from '../world/collide.js';
import { S } from '../game/state.js';
import { clamp, damp, dampAngle, angDelta, lerp, rng, sat, smooth, TAU } from '../core/util.js';
import { throwDown } from './clearing.js';
import { Body, NODES, STEP, SAILS, thick } from './leviathan-body.js';
import './leviathan-sounds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3();
export const GROUND = { x0: -16, x1: 16, z0: -196, z1: -172, y: 0 };
export const LV = {
  hp: 1400, sail: 62, bone: 0.72, web: 0.55, low: 0.35, falls: 3, down: [8, 7.5, 7], more: 0.13 /* of its health, struck low, brings it down again */, lowDown: 5.5, quick: 0.13,
  round: { x: 0, z: -176, r: 14, y: [5.2, 7.4], v: 8, arc: [0.7, 1.2] }, again: 0.28 /* for each fall it has had, how likely it is to turn and come in again at once */,
  dive: { from: 17, tell: 1.0, v: 17, acc: 44, track: 6, lock: 4, r: 1.15, slow: 5.6 }, tail: { off: 3.2, h: 2.15, at: -6.0, tell: 1.0, swing: 0.34, v: 4.4, reach: 5.2 },
  gust: { at: 11.5, h: 3.9, tell: 1.0, secs: 1.7, push: 6.4, held: 0.12, stone: 0.4 }, glide: { off: 2.3, h: 2.35, v: 4.3, hits: 3 }, shrug: { tell: 0.75, r: 3.1 },
  call: { sing: 1.7, secs: 9, push: 2.3, every: 26 }, rise: { tell: 1.15, r: 3.3 }, gone: 11 /* seconds with nobody on its ground, and it lets you go */,
};
const DIVE = { name: 'lv_dive', dmg: 1.9, post: 3, big: true, parry: false, stop: 0.12 }, TAIL = { name: 'lv_tail', dmg: 1.35, post: 2.2, big: true, parry: false, stop: 0.09 }, GUST = { name: 'lv_gust', dmg: 0.75, post: 1, unblockable: true, parry: false, stop: 0.04 }, SHRUG = { name: 'lv_shrug', dmg: 1.1, post: 2, big: true, unblockable: true, parry: false, stop: 0.08 }, RISE = { name: 'lv_rise', dmg: 0.8, post: 2, big: true, unblockable: true, parry: false, stop: 0.06 };
const OVER = { fling: 6, up: 4.2, lie: 0.5, rise: 0.8 }, AWAY = { fling: 5, up: 3.8, lie: 0.4, rise: 0.75 };
/* its row in KINDS (actors/foes.js) */
export const LEVIATHAN = { hp: LV.hp, power: 28, posture: 1e9, armor: 0.7, poise: 1, radius: 0.5, height: 2, mass: 60, walk: 4, run: 8, fight: 6, turn: 3, sight: 60, leash: 200, keep: 4, gap: [1, 2], moves: [], staggerDur: 2, idle: 'stand', voice: null, dies: 'lv_end', bloodless: true, metal: false, name: 'The Sky Leviathan', unique: true, loot: [['ember', 1, 5]], gold: [0, 0], think: null };
export const LEVIATHAN_ROW = { id: 'leviathan:0', kind: 'leviathan', zone: 'gate', x: 0, z: -176, y: 0, yaw: 0 };

// ---- where it may go
const inside = (x, z, pad = 0) => x > GROUND.x0 + pad && x < GROUND.x1 - pad && z > GROUND.z0 + pad && z < GROUND.z1 - pad;
const onGround = (o) => (inside(o.pos.x, o.pos.z, -0.6) || (Math.abs(o.pos.x) < 13 && o.pos.z < -196 && o.pos.z > -199)) && o.pos.y > -1.5 && o.pos.y < 9;
/* how low its middle line may be there: clear of the stone, and over the rail and what is beyond it */
const least = (x, z) => { const d = Math.min(x - GROUND.x0, GROUND.x1 - x, GROUND.z1 - z); return lerp(2.45, 1.25, smooth(0.9, 3.2, d)); };
const clear = (x, y, z, r) => !Zones.gate.blocked(x, y, z, r);

// ---- the line it swims. Its head is moved; everything behind follows where the head has been
function lay(e, x, y, z, dx, dz) { e.head.set(x, y, z); e.trail.length = 0; for (let i = 150; i >= 0; i--) e.trail.push(x - dx * i * 0.15, y, z - dz * i * 0.15); e.dir.set(dx, 0, dz); }
function moveTo(e, x, y, z) {
  const T = e.trail, n = T.length, lx = T[n - 3], ly = T[n - 2], lz = T[n - 1], dx = x - lx, dy = y - ly, dz = z - lz, l = Math.hypot(dx, dy, dz); const k = Math.floor(l / 0.15);
  for (let i = 1; i <= k; i++) { const u = i * 0.15 / l; T.push(lx + dx * u, ly + dy * u, lz + dz * u); } if (T.length > 3 * 150) T.splice(0, T.length - 3 * 130);
  if (l > 0.02) { _a.set(x - e.head.x, y - e.head.y, z - e.head.z); if (_a.lengthSq() > 1e-7) e.dir.lerp(_a.normalize(), 0.5).normalize(); } e.head.set(x, y, z);
}
/* a point so far behind the head */
function behind(e, d, o) { const T = e.trail; let ax = e.head.x, ay = e.head.y, az = e.head.z; for (let i = T.length - 3; i >= 0; i -= 3) { const dx = T[i] - ax, dy = T[i + 1] - ay, dz = T[i + 2] - az, l = Math.hypot(dx, dy, dz); if (l >= d) { const u = l > 1e-6 ? d / l : 0; return o.set(ax + dx * u, ay + dy * u, az + dz * u); } d -= l; ax = T[i]; ay = T[i + 1]; az = T[i + 2]; } return o.set(ax, ay, az); }
/* a smooth way from where it is through these points, as a table of them a quarter metre apart */
function way(e, pts) {
  const c = new THREE.CatmullRomCurve3([behind(e, 3, new V3()), e.head.clone(), ...pts.map((p) => new V3(...p))], false, 'centripetal'), N = pts.length + 1, n = N * 14, out = [e.head.clone()]; let last = out[0], got = 0;
  for (let i = 1; i <= n; i++) { const q = c.getPoint(lerp(1 / N, 1, i / n)), l = q.distanceTo(last); let from = last; got += l; while (got >= 0.25) { got -= 0.25; out.push(q.clone().lerp(from, l > 0 ? got / l : 0)); } last = q; } out.push(last.clone()); return out;
}
const wayClear = (w, r = 0.7) => { for (let i = 0; i < w.length; i += 5) { const q = w[i]; if (!clear(q.x, q.y, q.z, r)) return false; } return true; };
const swim = (e, w) => { e.way = w; e.s = 0; };
/* along the way it has, at the pace it has; true when it has come to its end */
function along(e, dt) { const w = e.way; if (!w) return true; e.s += e.v * dt / 0.25; const i = Math.min(Math.floor(e.s), w.length - 1), q = w[i], r = w[Math.min(i + 1, w.length - 1)], u = e.s - i; moveTo(e, lerp(q.x, r.x, sat(u)), lerp(q.y, r.y, sat(u)), lerp(q.z, r.z, sat(u))); if (e.s < w.length - 1) return false; e.way = null; return true; }

// ---- what it does
const quick = (f) => 1 + LV.quick * Math.min(3, f.lv.falls);
const roll = (f, k) => rng(k + ':' + f.id + ':' + (++f.lv.n) + ':' + S.w.day);
const sails = (e) => e.sail.reduce((n, h) => n + (h > 0 ? 1 : 0), 0);
const to = (e, k) => { e.state = k; e.t = 0; e.did = false; e.said = false; };
/* what follows a coming-in: a round; or, the angrier it is, another, with no round between, but never three */
function after(f, tg) { const e = f.lv; if (e.falls && !e.again && tg && onGround(tg) && roll(f, 'again')() < LV.again * Math.min(3, e.falls)) { e.again = true; choose(f, tg); if (e.state === 'near') return; } e.again = false; round(f); }
/* a round: from where it is, about the apron the way it is already going */
function round(f) {
  const e = f.lv, C = LV.round, R = roll(f, 'round'), a0 = Math.atan2(e.head.z - C.z, e.head.x - C.x), tx = -Math.sin(a0), tz = Math.cos(a0); e.way1 = tx * e.dir.x + tz * e.dir.z >= 0 ? 1 : -1;
  const arc = R.range(...C.arc) * (e.rest ? 1 : 0.75), lost = 6 - sails(e), h = Math.max(3.6, R.range(...C.y) - lost * 0.45); let best = null;
  /* the first of these that touches nothing, or else the one that touches least: on as it was going, tighter, over whatever is there, or back the other way */
  for (const [s, rr, up] of [[1, 1, 0], [1, 0.8, 1], [-1, 1, 0], [-1, 0.8, 1], [1, 0.6, 2.5], [-1, 0.6, 2.5]]) {
    const pts = []; for (let u = 0.42; u <= arc + 0.42; u += 0.36) { const a = a0 + e.way1 * s * u, r = (C.r + 1.2 * Math.sin(u * 3 + e.n)) * rr; pts.push([C.x + Math.cos(a) * r, h + up + 0.8 * Math.sin(u * 2.2), C.z + Math.sin(a) * r]); }
    const w = way(e, pts); let bad = 0; for (let i = 0; i < w.length; i += 4) if (!clear(w[i].x, w[i].y, w[i].z, 0.7)) bad++; if (!best || bad < best[0]) best = [bad, w]; if (!bad) break;
  }
  swim(e, best[1]); to(e, 'round');
}
/* the height of a coming-in at `D` metres before its mark (less than nothing: past it) */
const drop = (P, D) => (D > 0 ? lerp(P.h, P.y0, smooth(1.5, P.from * 0.85, D)) : lerp(P.h, P.y1, smooth(-P.stay, -P.stay - 11, D)));
/* where a coming-in would start from: of sixteen ways through the mark the nearest to hand that is clear from end to end,
   and before one's eyes rather than behind them */
function comeIn(f, tg, k) {
  const e = f.lv, M = LV[k], off = M.off || 0, from = k === 'gust' ? M.at + 3 : k === 'dive' ? LV.dive.from + 1 : 12, R = roll(f, 'way'), yaw = tg === G.player && G.cam ? G.cam.yaw : tg.yaw, list = [], live = (s) => e.sail.reduce((n, h, i) => n + (h > 0 && (i < 3) === (s < 0) ? 1 : 0), 0);   /* it goes by with a side toward you that has something left to strike */
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU, dx = Math.cos(a), dz = Math.sin(a), P = { k, dx, dz, h: M.h || 1.45, y0: k === 'gust' ? 4.6 : 6.2, y1: 6.4, stay: k === 'gust' ? 3 : k === 'dive' ? 5 : 7, from, off: 0, want: off, D: from, u: 0 };
    let ok = true, L = true, Q = true; const px = clamp(tg.pos.x, GROUND.x0 + 1, GROUND.x1 - 1), pz = clamp(tg.pos.z, GROUND.z0 + 1.5, GROUND.z1 - 1);
    for (let D = from; D > -13 && ok; D -= 1.5) { const x = px - dx * D, z = pz - dz * D, y = Math.max(drop(P, D), least(x, z)); if (D > 6 || !off) ok = clear(x, y, z, D > 0 ? 0.75 : 0.5); else { if (L && !clear(x - dz * off, y, z + dx * off, 0.7)) L = false; if (Q && !clear(x + dz * off, y, z - dx * off, 0.7)) Q = false; ok = L || Q; } } if (!ok) continue; P.side = L && Q ? (live(1) === live(-1) ? (R() < 0.5 ? 1 : -1) : live(1) > live(-1) ? 1 : -1) : L ? 1 : -1;
    const sx = px - dx * from, sz = pz - dz * from, vx = sx - e.head.x, vz = sz - e.head.z, l = Math.hypot(vx, vz) || 1, look = Math.abs(angDelta(yaw, Math.atan2(-(sx - tg.pos.x), -(sz - tg.pos.z))));
    const turn = 2 - (vx / l * e.dir.x + vz / l * e.dir.z) - (vx / l * dx + vz / l * dz); list.push([l / 9 + turn * 1.1 + look * 0.7 + (l < 5 ? 3 : 0) + (off && sails(e) && !live(P.side) ? 2.5 : 0) + R() * 0.8, P, sx, sz]);
  }
  list.sort((p, q) => p[0] - q[0]);
  for (let i = 0; i < Math.min(8, list.length); i++) { const [, P, sx, sz] = list[i], w = way(e, [[sx - P.dx * 6, P.y0 + 0.6, sz - P.dz * 6], [sx, P.y0, sz]]); if (!wayClear(w)) continue; swim(e, w); e.pass = P; to(e, 'near'); return true; }
  return false;
}
/* along that line: the mark is followed sideways until it is nearly there, and then is wherever it was */
function ride(f, tg, dt) {
  const e = f.lv, P = e.pass, lx = -P.dz, lz = P.dx; if (!P.set) { const m = tg || { pos: { x: e.head.x + P.dx * P.from, z: e.head.z + P.dz * P.from } }; P.mx = m.pos.x; P.mz = m.pos.z; P.D = (P.mx - e.head.x) * P.dx + (P.mz - e.head.z) * P.dz; P.set = true; P.lat = (e.head.x - P.mx) * lx + (e.head.z - P.mz) * lz; }
  const lock = P.k === 'dive' ? LV.dive.lock : 2.5; if (tg && P.D > lock && onGround(tg)) { const D0 = P.D; P.mx = tg.pos.x; P.mz = tg.pos.z; P.D = Math.max((P.mx - e.head.x) * P.dx + (P.mz - e.head.z) * P.dz, Math.min(D0, lock)); P.lat = (e.head.x - P.mx) * lx + (e.head.z - P.mz) * lz; }
  const step = e.v * dt; P.D -= step; const w = P.side * P.want - P.lat, m = (P.k === 'dive' ? LV.dive.track * (P.D > lock ? 1 : 0) : Math.max(2.5, e.v * 0.6)) * dt, s = clamp(w, -m, m); P.lat += s;
  const x = e.head.x + P.dx * step + lx * s, z = e.head.z + P.dz * step + lz * s, y = Math.max(drop(P, P.D), least(x, z)); moveTo(e, x, e.head.y + clamp(y - e.head.y, -11 * dt - step * 0.7, 9 * dt + step * 0.7), z);
}
const pace = (e, v, dt, a = 12) => { e.v += clamp(v - e.v, -a * dt, a * dt); };

// ---- what its blows do to you
/* the way a body is thrown, turned if it would go over the rail; and it is held inside while it is in the air (`keep`) */
function flung(f, o, kx, kz, T) { const x = o.pos.x + kx * 5, z = o.pos.z + kz * 5; if (!inside(x, z, 1.5)) { const cx = 0 - o.pos.x, cz = -184 - o.pos.z, l = Math.hypot(cx, cz) || 1; kx = kx * 0.35 + cx / l; kz = kz * 0.35 + cz / l; const m = Math.hypot(kx, kz) || 1; kx /= m; kz /= m; } throwDown(o, f, kx, kz, T); f.lv.held = o; }
function hits(f, o, def, x, y, z, fx, fz, T) { const a = { n: ++f.swingN, charge: 1 }, r = strike(f, o, def, a, _d.set(x, y, z).clone(), fx, fz); if (r === 'hit' && !o.dead && T) { const kx = o.pos.x - fx, kz = o.pos.z - fz, l = Math.hypot(kx, kz) || 1; flung(f, o, kx / l, kz / l, T); } return r; }
function keep(f) { const o = f.lv.held; if (!o) return; if (!o.down || o.dead) { f.lv.held = null; return; } const p = o.pos; if (p.y < -2) return; p.x = clamp(p.x, GROUND.x0 + 0.9, GROUND.x1 - 0.9); p.z = Math.min(p.z, GROUND.z1 - 0.9); }
/* whom it can reach */
const marks = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone);
const nearest = (f, o, from = 0, till = NODES - 1) => { let b = 1e9, at = 0; for (let j = from; j <= till; j++) { const q = f.lv.body.p[j], d = Math.hypot(q.x - o.pos.x, q.z - o.pos.z) - thick(j * STEP); if (d < b) { b = d; at = j; } } return [b, at]; };
function burst(f, def, r) { const e = f.lv; G.cam?.shake(0.35); for (const o of marks(f)) { const [d, j] = nearest(f, o, 0, 13), q = e.body.p[j]; if (d < r && Math.abs(q.y - o.pos.y - 1) < 3.2) hits(f, o, def, o.pos.x, o.pos.y + 1, o.pos.z, q.x, q.z, AWAY); } if (G.fx && !G.noDraw) for (let j = 0; j < 14; j += 2) { const q = e.body.p[j]; G.fx.burst(q, [0.5, 0.9, 1.5], 7, 7, 0.08); } }

// ---- the wind: asked by game/play.js each frame, as the wisps' is (actors/wisp.js), for as long as it fights
const out = { x: 0, z: 0 }; let master = null, was;
function wind(p, dt) {
  const f = master, e = f && f.lv; out.x = out.z = 0; if (!e || f.dead || f.ai !== 'fight' || p.dead || p.down) return null;
  const free = p.grounded || inside(p.pos.x, p.pos.z, 3.5);   /* one in the air by the edge is not blown over it */
  if (e.blow && free && onGround(p)) {
    const P = e.pass, h = e.body.head, dx = p.pos.x - h.x, dz = p.pos.z - h.z, l = Math.hypot(dx, dz) || 1, ahead = (dx * P.dx + dz * P.dz) / l;
    const hid = !Zones.gate.sight(h.x, h.y, h.z, p.pos.x, p.pos.y + 1.1, p.pos.z), faced = p.block && p.fx * -dx / l + p.fz * -dz / l > 0.2, k = ahead < 0.2 || l > 24 || hid ? 0 : faced ? LV.gust.held : 1;
    const v = LV.gust.push * k * e.blow; out.x += dx / l * v; out.z += dz / l * v; e.pressed = k === 1 ? e.pressed : 0; e.felt = k;
  }
  if (e.windT > 0 && free && onGround(p) && p.grounded) { const v = LV.call.push * sat(e.windT) * (p.block ? 0.3 : 1); out.x += Math.cos(e.windA) * v; out.z += Math.sin(e.windA) * v * 0.6; }
  /* the hall breathes out of the keeper's ground while it is awake: you are carried back to the apron, not shut out of it */
  if (p.pos.z < -197 && p.pos.z > -262 && Math.abs(p.pos.x) < 14) out.z += 4.6 * sat((-197 - p.pos.z) / 2);
  return out.x || out.z ? out : null;
}
const RIM = [[23, -185], [22, -168], [8, -163], [-8, -163], [-22, -168]];
function wake(f) { if (master === f) return; const Z = Zones.gate; was = Z.air; Z.air = wind; master = f; f.lv.rim = RIM.map(([x, z], i) => { const l = { id: 'leviathan:rim:' + i, zone: 'gate', room: true, air: true, x, z, r: 8, base: -44, tall: 62, rise: 15, core: 0.8, hold: 30 }; LIFTS.push(l); return l; }); }
function hush(f) { const e = f.lv; for (const l of [...(e.rim || []), ...(e.up ? [e.up] : [])]) { const i = LIFTS.indexOf(l); if (i >= 0) LIFTS.splice(i, 1); } e.rim = e.up = null; if (master === f) { Zones.gate.air = was; was = undefined; master = null; } }
function windUp(f, on) { const e = f.lv; if (on && !e.up) { e.up = { id: 'leviathan:up', zone: 'gate', room: true, air: true, x: 0, z: -180, r: 13, base: -4, tall: 17, rise: 13, core: 0.85, hold: 20 }; LIFTS.push(e.up); } else if (!on && e.up) { const i = LIFTS.indexOf(e.up); if (i >= 0) LIFTS.splice(i, 1); e.up = null; } }

// ---- its mind
const fresh = () => ({ state: 'idle', t: 0, did: false, said: false, n: 0, v: 5, rest: 0, last: null, falls: 0, lowAt: 0, sail: new Array(SAILS).fill(LV.sail), torn: new Array(SAILS).fill(0), pass: null, way: null, s: 0, blow: 0, pressed: 0, felt: 0, windT: 0, windA: 0, callT: 0, away: 0, inPass: 0, shrugT: 0, bend: 0, part: 'bone', partT: -1, pick: -1, pickT: -9, hx: 0, hy: 0, hz: 0, held: null });
const open = (f) => { const s = f.lv.state; return s === 'down' || (s === 'fall' && f.lv.landed); };
const spent = (f) => f.lv.falls >= LV.falls || !sails(f.lv);   /* no sail left: it swims low */
function choose(f, tg) {
  const e = f.lv, R = roll(f, 'pick'); if (!tg || !onGround(tg)) return round(f);
  const low = spent(f), bag = low ? ['dive', 'glide', 'tail', 'glide'] : ['dive', 'glide', 'tail', 'gust', 'dive']; let k = e.n < 3 && !e.falls ? 'glide' : !e.firstDive ? 'dive' : R.pick(bag.filter((q) => q !== e.last));
  if (!low && e.falls && G.t - e.callT > LV.call.every) k = 'call';
  if (k === 'call') { e.callT = G.t; e.last = k; swim(e, way(e, (() => { const C = LV.round, a0 = Math.atan2(e.head.z - C.z, e.head.x - C.x), s = -Math.sin(a0) * e.dir.x + Math.cos(a0) * e.dir.z >= 0 ? 1 : -1; return [0.5, 1, 1.5, 2].map((u) => [C.x + Math.cos(a0 + s * u) * 13, 7 + u * 3.2, C.z + Math.sin(a0 + s * u) * 13]); })())); return to(e, 'call'); }
  if (!comeIn(f, tg, k)) return round(f); e.last = k; if (k === 'dive') e.firstDive = true; e.inPass = 0;
}
/* it can hold itself up no longer: round to one end of the apron, over the rail, and down along it */
function fall(f) {
  const e = f.lv; e.pass = null; e.blow = 0; windUp(f, false); e.windT = Math.min(e.windT, 0.5); let best = null;
  for (const s of [1, -1]) for (const z of [-186, -183]) for (const wide of [0, 6]) { const w = way(e, [...(wide ? [[-s * 15, 6, z + 9]] : []), [-s * 20.5, 5.2, z + 2.5], [-s * 15.5, 3.1, z], [-s * 9, 1.15, z], [s * 6.5, 0.95, z]]), c = w.length + (wayClear(w, 0.4) ? 0 : 400) + (s * e.dir.x < 0 ? 40 : 0); if (!best || c < best[0]) best = [c, w, s]; }
  swim(e, best[1]); e.fallS = best[2]; e.landed = false; e.v = Math.max(e.v, 8); e.falls++; to(e, 'fall'); say('lv_moan', e.head, 1);
}
const COLD = [0.4, 0.8, 1.5];
export function mind(f, dt, tg) {
  const e = f.lv; e.t += dt; if (e.windT > 0) { e.windT -= dt; e.windA += dt * 0.35; if (e.windT <= 0) windUp(f, false); }
  if (f.ai !== 'fight') { if (e.state !== 'idle') { round(f); e.state = 'idle'; } pace(e, 5, dt); if (along(e, dt)) { round(f); e.state = 'idle'; } f.act = null; if (tg && onGround(tg) && e.t > 0.9) f.aggro(true); f.hp = Math.min(f.hpMax, f.hp + f.hpMax * 0.2 * dt); return true; }
  G.boss = f; wake(f); f.act = null; f.mode = open(f) ? 'stagger' : 'move'; f.mt = 1; keep(f);
  /* nobody on its ground: it swims, and after a while it is as if nobody had come */
  if (tg && !onGround(tg) && !(tg.gliding && tg.pos.y > -20)) { e.away += dt; if (e.away > LV.gone) { f.reset(); return true; } } else e.away = 0;
  const q = quick(f), P = e.pass;
  if (e.state === 'idle') { say('lv_song', e.head, 1); e.rest = 1; round(f); e.state = 'round'; e.callT = G.t; }
  if (e.state === 'round') { pace(e, LV.round.v * q * (0.75 + 0.25 * sails(e) / SAILS), dt, 7); if (along(e, dt)) { e.rest = 0; choose(f, tg); } }
  else if (e.state === 'near') { pace(e, (P.k === 'dive' ? 7.5 : 7) * q, dt, 9); if (e.way && e.way.length - e.s < 14) pace(e, P.k === 'dive' ? 1.6 : 5, dt, 14); if (along(e, dt)) { to(e, P.k); if (tg) { P.mx = tg.pos.x; } } }
  else if (e.state === 'dive') {
    const T = LV.dive.tell / q; if (!e.said) { e.said = true; say('lv_draw', e.head, 1); }
    if (e.t < T) pace(e, 0.9, dt, 20); else { if (!e.did) { e.did = true; say('lv_dive', e.head, 1); e.hit = new Set(); } pace(e, P.D > -2.5 ? LV.dive.v * q : P.D > -13 ? LV.dive.slow : 8, dt, P.D > -2.5 ? LV.dive.acc : 40); }
    ride(f, tg, dt); if (e.did && e.v > 9) for (const o of marks(f)) { if (e.hit.has(o)) continue; const h = e.body.nose; const d = Math.min(Math.hypot(o.pos.x - h.x, o.pos.z - h.z), Math.hypot(o.pos.x - e.head.x, o.pos.z - e.head.z)); if (d < LV.dive.r && o.pos.y < e.head.y + 0.9 && o.pos.y + o.height > e.head.y - 0.95) { e.hit.add(o); hits(f, o, DIVE, o.pos.x, o.pos.y + 1.1, o.pos.z, o.pos.x - P.dx * 2 - (o.pos.x - e.head.x) * 0.5, o.pos.z - P.dz * 2 - (o.pos.z - e.head.z) * 0.5, OVER); } }
    if (P.D < -15) after(f, tg);
  } else if (e.state === 'tail') {
    const T = LV.tail, sd = -P.side; pace(e, P.D > 3 ? 7 : P.D > -14 ? T.v : 8, dt, 16); ride(f, tg, dt);
    if (P.D < T.at && !e.u0) { e.u0 = G.t; say('lv_coil', e.body.p[16], 1); }
    if (e.u0) { const u = (G.t - e.u0) * q; e.bend = u < T.tell ? -0.55 * smooth(0, T.tell * 0.7, u) * sd : u < T.tell + T.swing ? lerp(-0.55, 1, smooth(0, 1, (u - T.tell) / T.swing)) * sd : e.bend;
      if (u >= T.tell && !e.did) { e.did = true; e.hit = new Set(); say('lv_lash', e.body.p[17], 1); }
      if (e.did && u < T.tell + T.swing + 0.08) for (const o of marks(f)) { if (e.hit.has(o)) continue; for (let j = 11; j < NODES; j++) { const w = e.body.p[j]; if (Math.hypot(w.x - o.pos.x, w.z - o.pos.z) < 0.5 + o.radius + thick(j * STEP) && w.y > o.pos.y + 0.2 && w.y < o.pos.y + o.height + 0.5) { e.hit.add(o); hits(f, o, TAIL, w.x, w.y, w.z, o.pos.x + P.dz * sd * 2, o.pos.z - P.dx * sd * 2, AWAY); break; } } }
      if (u > T.tell + T.swing + 0.5) e.bend = damp(e.bend, 0, 3, dt); }
    if (P.D < -19) { e.u0 = 0; after(f, tg); }
  } else if (e.state === 'gust') {
    const T = LV.gust, tl = T.tell / q; if (!e.said) { e.said = true; say('lv_fill', e.head, 1); P.want = 0; }
    if (e.t < tl) pace(e, 0.7, dt, 14); else if (e.t < tl + T.secs) { pace(e, 0.7, dt, 14); if (!e.did) { e.did = true; e.pressed = 0; e.paid = false; say('lv_gust', e.head, 1); } e.blow = smooth(0, 0.25, e.t - tl) * (1 - smooth(T.secs - 0.3, T.secs, e.t - tl));
      const o = tg; if (o && e.felt === 1 && !o.down && o.grounded && e.blow > 0.6) { const vx = (o.pos.x - (e.ox ?? o.pos.x)) / Math.max(dt, 1e-3), vz = (o.pos.z - (e.oz ?? o.pos.z)) / Math.max(dt, 1e-3), h = e.body.head, dx = o.pos.x - h.x, dz = o.pos.z - h.z, l = Math.hypot(dx, dz) || 1; if (e.ox !== undefined && (vx * dx + vz * dz) / l < 1.2) e.pressed += dt; if (e.pressed > T.stone && !e.paid) { e.paid = true; hits(f, o, GUST, o.pos.x, o.pos.y + 1, o.pos.z, h.x, h.z, null); } } if (o) { e.ox = o.pos.x; e.oz = o.pos.z; }
    } else { e.blow = 0; P.want = LV.glide.off; P.h = LV.glide.h; pace(e, P.D > 4 ? 6.5 : P.D > -11 ? LV.glide.v : 8, dt, 9); }
    ride(f, tg, dt); if (P.D < -15) { e.ox = undefined; after(f, tg); }
  } else if (e.state === 'glide') { pace(e, P.D > 4 ? 7 : P.D > -12 ? LV.glide.v * (0.85 + 0.15 * q) : 8, dt, 9); ride(f, tg, dt); if (P.D < -16) after(f, tg); }
  else if (e.state === 'call') {
    pace(e, 4.5, dt, 8); if (!e.said) { e.said = true; say('lv_song', e.head, 1); } if (e.t > LV.call.sing && !e.did) { e.did = true; e.windT = LV.call.secs; e.windA = tg ? Math.atan2(-184 - tg.pos.z, -tg.pos.x) : 0; windUp(f, true); say('lv_gust', e.head, 0.8); }
    if (along(e, dt)) { e.rest = 1; round(f); }
  } else if (e.state === 'fall') {
    const left = e.way ? (e.way.length - e.s) * 0.25 : 0; pace(e, Math.min(12, Math.sqrt(Math.max(0.3, left) * 2 * 6.5)), dt, 26); if (!e.landed && e.head.y < 1.7 && left < 17) { e.landed = true; say('lv_crash', e.head, 1); G.cam?.shake(0.6); grit(e, 60); }
    if (e.landed) grit(e, dt * 60 * e.v / 8); if (along(e, dt)) { e.landed = true; to(e, 'down'); e.v = 0; e.lowAt = f.hp; }
  } else if (e.state === 'down') {
    if (e.t > (spent(f) && e.falls > LV.falls ? LV.lowDown : LV.down[Math.min(e.falls, 3) - 1])) { to(e, 'rise'); say('lv_rise', e.body.p[4], 1); e.lowAt = f.hp; }
  } else if (e.state === 'rise') {
    const T = LV.rise.tell; if (e.t > T && !e.did) { e.did = true; burst(f, RISE, LV.rise.r); say('lv_lash', e.head, 1); const s = e.fallS, x = e.head.x, z = e.head.z; swim(e, way(e, [[x + s * 4, 3.4, z + 0.6], [x + s * 9, 5.6, z + 3.5], [x + s * 11, 6.6, z + 10], [x + s * 6, 6.6, z + 18]])); }
    if (e.did) { pace(e, 9, dt, 16); if (along(e, dt)) { e.rest = 1; round(f); } }
  }
  /* struck again and again as it goes by, it shrugs: a light runs down it, its sails close, and they open */
  if (e.shrugT) { const u = G.t - e.shrugT; if (open(f) || e.state === 'fall') e.shrugT = 0; else if (u > LV.shrug.tell) { e.shrugT = 0; e.inPass = 0; burst(f, SHRUG, LV.shrug.r); say('lv_lash', e.body.p[4], 1); e.shrugged = G.t; } }
  /* two more sails gone, or enough taken from it with none left */
  if (!['fall', 'down', 'rise'].includes(e.state)) { if (6 - sails(e) >= 2 * (e.falls + 1)) fall(f); else if (!sails(e) && f.hp < e.lowAt - f.hpMax * LV.more) fall(f); }
  return true;
}
LEVIATHAN.think = mind;
function grit(e, n) { if (!G.fx || G.noDraw) return; for (n = Math.floor(n + Math.random()); n > 0; n--) { const q = e.body.p[Math.floor(Math.random() * 12)]; if (q.y < 2) G.fx.soft.emit(q.x + (Math.random() - 0.5) * 2, 0.15, q.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 4, 1 + Math.random() * 2, (Math.random() - 0.5) * 4, 1.1, 0.25, 0.5, 0.5, 0.52, 0.55, 1.5, 2, 1.1); } }

// ---- how it is drawn: `anim`, as every body in the game has one
const ARCH = [-0.3, 0.14, 0.42, 0.4, 0.22, 0.06];
class Swim {
  constructor(f) { this.f = f; this.flap = new Array(SAILS).fill(0.4); this.fold = new Array(SAILS).fill(0); this.lag = new Array(SAILS).fill(0); this.gape = 0.1; this.turn = 0; this.nod = 0; this.bank = 0; this.shake = 0; this.lit = 0.5; this.amp = 1; this.arch = 1; this.pose = { roll: (j) => this.bank * (1 - j / NODES * 0.7), flap: this.flap, fold: this.fold, lag: this.lag, turn: 0, nod: 0, gape: 0, t: 0 }; }
  flinch() { this.shake = 1; }
  head(o) { return o.copy(this.f.lv.body.head); }
  hand(s, o) { return o.copy(this.f.lv.body.heart); }
  update(dt) {
    const f = this.f, e = f.lv, B = e.body, t = G.t, dead = f.dead, down = open(f) || (dead && e.landed), P = e.pass, st = dead ? 'dead' : e.state;
    /* the chain: where the head has been, with a slow wave down it that grows to the tail; and the tail's own lash */
    this.amp = damp(this.amp, down ? 0.12 : st === 'dive' && e.did ? 0.25 : st === 'gust' ? 0.7 : 1, 3, dt); this.shake = Math.max(0, this.shake - dt * 5); this.wt = (this.wt || 0) + dt * (0.9 + e.v * 0.24);
    this.arch = damp(this.arch, down ? 0.25 : st === 'dive' && e.did ? 0.3 : (st === 'dive' || st === 'gust') && !e.did ? 1.25 : 1, 5, dt);
    const rise = st === 'rise' && !e.did ? sat(e.t / LV.rise.tell) : 0;
    for (let j = 0; j < NODES; j++) {
      const q = behind(e, j * STEP, B.p[j]), k = j / (NODES - 1); if (j === 0) _c.copy(e.dir); else { _c.subVectors(B.p[j - 1], q); if (_c.lengthSq() > 1e-8) _c.normalize(); } const lx = -_c.z, lz = _c.x, w = this.amp * (0.1 + 0.75 * k * k) * Math.sin(this.wt * 2.2 - j * 0.42) + this.shake * 0.1 * Math.sin(t * 60 + j);
      let b = 0; if (e.bend && P && j > 7) { const m = (j - 7) / 13; b = e.bend * LV.tail.reach * m * m * (1.5 - 0.5 * m); } if (b) { q.x += -P.dz * b; q.z += P.dx * b; q.y = lerp(q.y, 1.5, Math.min(1, Math.abs(e.bend) * 1.4) * sat((j - 7) / 4) * (P.D < 0 ? 1 : 0)); }
      q.x += lx * w; q.z += lz * w; q.y += this.amp * 0.22 * k * Math.sin(this.wt * 1.3 - j * 0.3) + rise * 0.12 * Math.sin(t * 34 + j * 1.7);
      /* the neck arches: up from the shoulders, over, and down to a head carried low */
      if (j < 6) q.y += ARCH[j] * this.arch;
      if (down) q.y = Math.max(q.y, 0.1 + thick(j * STEP) * 0.8); if (dead) q.y -= f.sink || 0;
    }
    /* it leans into its turns */
    _a.subVectors(B.p[0], B.p[3]); _b.subVectors(B.p[4], B.p[9]); const bend = (_a.x * _b.z - _a.z * _b.x) / ((Math.hypot(_a.x, _a.z) * Math.hypot(_b.x, _b.z)) || 1); let bank = clamp(bend * 0.9, -0.6, 0.6); if (down) bank = 0.16 * (e.fallS || 1); if (st === 'glide' || st === 'gust' || (st === 'tail' && !e.u0)) if (P && P.D < 5) bank = -P.side * 0.12; this.bank = damp(this.bank, bank, 3, dt);
    /* the skull looks where you are, as far as its neck lets it */
    const tg = !dead && f.ai === 'fight' && !down ? G.player : null; let tu = 0, no = down ? 0.05 : 0; if (tg) { const yaw = Math.atan2(-e.dir.x, -e.dir.z), dx = tg.pos.x - e.head.x, dz = tg.pos.z - e.head.z; tu = clamp(angDelta(yaw, Math.atan2(-dx, -dz)), -0.55, 0.55); no = clamp(Math.atan2(tg.pos.y + 1.4 - e.head.y, Math.hypot(dx, dz)), -0.5, 0.3); if (st === 'dive' && e.did) { tu *= 0.2; no *= 0.3; } } this.turn = damp(this.turn, tu, 4, dt); this.nod = damp(this.nod, no, 4, dt);
    const tell = (st === 'dive' && !e.did) || st === 'call' || (st === 'gust' && !e.blow && e.t < 1.2); this.gape = damp(this.gape, dead ? 0.42 : st === 'dive' ? 0.55 : tell ? 0.5 : e.blow ? 0.6 : down ? 0.18 + 0.1 * Math.sin(t * 3) : 0.02 + 0.02 * Math.sin(t * 1.3), 6, dt);
    /* the sails */
    for (let i = 0; i < SAILS; i++) {
      const sd = i < 3 ? 1 : -1, r = i % 3, near = P && P.side && Math.sign(P.side) === -sd; let fl = 0.34 + 0.3 * Math.sin(this.wt * 1.7 - r * 0.7), fo = 0, k = 4; const come = P && P.D < 8 && ['glide', 'tail', 'gust', 'dive'].includes(st) && !(st === 'dive' && P.D > -1) && !(st === 'gust' && e.t < 3);
      if (come) { fl = (st === 'dive' ? -0.36 : near ? -0.34 : 0.3) + 0.1 * Math.sin(this.wt * 1.7 - r * 0.7); fo = 0.05; }
      if (st === 'dive' && P.D > -1) { fo = 0.78; fl = 0.12; k = 7; } if (st === 'gust' && !e.did) { fl = 0.85; fo = -0.25; k = 5; } if (e.blow) { fl = -0.1 + 0.55 * Math.sin(t * 9 - r * 0.5); fo = -0.3; k = 12; } if (e.shrugT) { fo = 0.85; fl = 0.3; k = 9; } if (e.shrugged && t - e.shrugged < 0.5) { fo = -0.3; fl = -0.3; k = 16; }
      if (down) { fl = (i < 3) === ((e.fallS || 1) > 0) ? 0.5 + 0.05 * Math.sin(t * 2 + r) : -0.2; fo = 0.25; k = 5; } if (rise) { fo = 0.7 * rise; fl = 0.4; } if (e.sail[i] <= 0) { fl = (down ? -0.1 : -0.55) + 0.12 * Math.sin(this.wt * 2.4 - r); fo = 0.55; }
      const o = this.flap[i]; this.flap[i] = damp(o, fl, k, dt); this.fold[i] = damp(this.fold[i], fo, k, dt); this.lag[i] = damp(this.lag[i], clamp((o - this.flap[i]) / Math.max(dt, 1e-3) * 0.1, -0.5, 0.5) + (down ? 0.05 : 0.12), 8, dt);
      e.torn[i] = damp(e.torn[i], e.sail[i] <= 0 ? 1 : 0, 3.5, dt); B.u.torn.value[i] = e.torn[i] > 0.96 ? 1 : e.torn[i]; B.u.sore.value[i] = e.sail[i] > 0 ? 1 - e.sail[i] / LV.sail : 0;
    }
    const L = dead ? 0 : down ? 1.5 + 0.35 * Math.sin(t * 6) : tell || e.shrugT ? 1.35 : rise ? 1 + rise : f.ai === 'fight' ? 0.6 : 0.45; this.lit = damp(this.lit, L, dead ? 0.8 : 5, dt); B.u.lit.value = this.lit;
    const p = this.pose; p.turn = this.turn; p.nod = this.nod + this.arch * 0.5; p.gape = this.gape; p.t = t; B.set(p); B.root.visible = f.rig.root.visible; f.pos.x = B.p[4].x; f.pos.z = B.p[4].z; f.pos.y = Math.max(dead ? 0 : -40, B.p[4].y - 1.1); f.yaw = Math.atan2(-e.dir.x, -e.dir.z); f.rig.mesh.material.userData.flash.value = f.flash * 0.75; aim(f, dt);
    if (!G.noDraw && G.fx) this.air(dt);
  }
  /* what is seen of the wind it makes */
  air(dt) {
    const f = this.f, e = f.lv, S_ = G.fx.soft, n = (r) => { const q = r * dt; return Math.floor(q) + (Math.random() < q % 1 ? 1 : 0); }, R = () => Math.random() - 0.5, h = e.body.head, P = e.pass;
    if (e.blow > 0.1 && P) for (let i = n(190 * e.blow); i > 0; i--) { const l = Math.random() * 12; S_.emit(h.x + P.dx * l + R() * 7, 0.2 + Math.random() * 3.6, h.z + P.dz * l + R() * 7, P.dx * 17 + R(), R() * 0.6 - 0.3, P.dz * 17 + R(), 0.55, 0.05 + Math.random() * 0.07, 0.86, 0.9, 0.95, 0.6, 0, 0.6, 0.2); }
    if (e.state === 'gust' && !e.did && P) for (let i = n(60); i > 0; i--) { const l = 3 + Math.random() * 6; const x = h.x + P.dx * l + R() * 6, z = h.z + P.dz * l + R() * 6; S_.emit(x, h.y + R() * 3, z, (h.x - x) * 1.6, 0, (h.z - z) * 1.6, 0.6, 0.05, 0.86, 0.9, 0.95, 0.5, 0, 0.3); }
    if (e.windT > 0) { const c = Math.cos(e.windA), s = Math.sin(e.windA) * 0.6; for (let i = n(70); i > 0; i--) S_.emit(R() * 32, 0.1 + Math.random() * 2.5, -184 + R() * 24, c * 8 + R(), 0.6 + Math.random(), s * 8 + R(), 1.1, 0.04 + Math.random() * 0.04, 0.84, 0.88, 0.94, 0.55, 0, 0.3); }
    if (f.ai === 'fight') for (let i = n(e.windT > 0 ? 80 : 26); i > 0; i--) { const [x, z] = RIM[Math.floor(Math.random() * 5)]; S_.emit(x + R() * 12, -4 + Math.random() * 7, z + R() * 9, R(), 6 + Math.random() * 5, R(), 1.5, 0.04 + Math.random() * 0.04, 0.84, 0.88, 0.94, 0.5, 0, 0.2); }
    if (e.shrugT || (e.state === 'dive' && !e.did)) for (let i = n(90); i > 0; i--) { const q = e.body.p[Math.floor(Math.random() * 14)]; G.fx.glow.emit(q.x + R(), q.y + R(), q.z + R(), R() * 2, R() * 2, R() * 2, 0.3, 0.07, 0.4, 0.8, 1.5, 1); }
  }
}

// ---- what can be struck now, and what a blow touched
const M = new V3();
function aim(f, dt) {
  const e = f.lv, B = e.body, p = G.player; f.aimAt = f.aimAt || new V3(); if (!p) return; const at = (q) => Math.hypot(q.x - p.pos.x, q.z - p.pos.z) + 0.8 * Math.max(0, Math.abs(q.y - p.pos.y - 1.2) - 1);
  if (open(f)) M.copy(at(B.head) < at(B.heart) ? B.head : B.heart);
  else if (!sails(e)) { let b = 1e9; for (let j = 1; j < 11; j++) { const d = at(B.p[j]); if (d < b) { b = d; M.copy(B.p[j]); } } }
  else { let b = 1e9, k = -1; for (let i = 0; i < SAILS; i++) if (e.sail[i] > 0) { const d = at(B.sailMid[i]) - (i === e.pick ? 0.9 : 0); if (d < b) { b = d; k = i; } } if (k !== e.pick && (G.t - e.pickT > 0.35 || !(e.sail[e.pick] > 0))) { e.pick = k; e.pickT = G.t; } M.copy(B.sailMid[e.pick >= 0 ? e.pick : 0]); }
  if (f.aimAt.distanceTo(M) > 12 || e.fresh !== true) { f.aimAt.copy(M); e.fresh = true; } else f.aimAt.lerp(M, 1 - Math.exp(-14 * dt));
}
const ab = new V3(), ac = new V3(), ap = new V3();
/* how far a point is from a sail's web, by its two triangles */
function triDist(p, a, b, c) {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a); const d1 = ab.dot(ap), d2 = ac.dot(ap), aa = ab.dot(ab), bb = ac.dot(ac), m = ab.dot(ac), det = aa * bb - m * m || 1e-6; let u = clamp((bb * d1 - m * d2) / det, 0, 1), v = clamp((aa * d2 - m * d1) / det, 0, 1); if (u + v > 1) { const s = u + v; u /= s; v /= s; }
  return ap.addScaledVector(ab, -u).addScaledVector(ac, -v).length();
}
/* what is there: 'sail0'.., 'open' (its skull or its light, laid bare), 'bone', or nothing */
function touch(f, p, pad) {
  const e = f.lv, B = e.body; if (p.distanceToSquared(B.p[7]) > 170) return null; const o = open(f);
  if (!o) for (let i = 0; i < SAILS; i++) if (e.sail[i] > 0) { const T = B.tri[i]; if (triDist(p, T[0], T[1], T[3]) < 0.24 + pad || triDist(p, T[1], T[2], T[3]) < 0.2 + pad) return 'sail' + i; }
  if (p.distanceTo(B.head) < 0.95 + pad || p.distanceTo(B.nose) < 0.42 + pad || p.distanceTo(B.p[0]) < 0.7 + pad) return o ? 'open' : 'bone';
  for (let j = 1; j < NODES; j++) if (p.distanceTo(B.p[j]) < thick(j * STEP) * 1.05 + 0.08 + pad) return o && j >= 2 && j <= 8 ? 'open' : 'bone'; return null;
}

/* its body and its mind, onto a foe just made (actors/foes.js, where bodies are picked) */
export function attachLeviathan(f) {
  const body = new Body(), e = f.lv = Object.assign(fresh(), { body, head: new V3(), dir: new V3(0, 0, -1), trail: [], rim: null, up: null });
  f.rig = { root: body.root, mesh: body.mesh }; f.anim = new Swim(f); f.heavies = false; f.noPush = true; f.hpMax = f.hp = LV.hp; f.unique = true;
  const begin = () => { lay(e, 14, 13, -176, 0, 1); f.pos.set(14, 12, -172); }; begin(); f.anim.update(1e-3);
  f.physics = (dt) => { if (!f.dead) return; if (e.state !== 'end') { e.state = 'end'; e.end = e.landed && e.falls ? 1 : 0; } if (e.way) { pace(e, Math.min(11, Math.sqrt(Math.max(0.3, (e.way.length - e.s) * 0.25) * 13)), dt, 26); if (!e.landed && e.head.y < 1.7) { e.landed = true; say('lv_crash', e.head, 1); G.cam?.shake(0.6); grit(e, 60); } if (along(e, dt)) e.landed = true; } };
  f.onStagger = () => { f.post = 0; }; f.onParried = () => {};
  Object.defineProperty(f, 'armor', { get: () => { const k = e.partT === G.t ? e.part : open(f) ? 'open' : 'bone'; return k === 'open' ? 0 : k[0] === 's' ? LV.web : spent(f) ? LV.low : LV.bone; }, set() {}, configurable: true });
  f.centre = (o) => o.copy(f.aimAt || body.heart); f.headPos = (o) => o.copy(body.head);
  const felt = (k, p) => { e.part = k; e.partT = G.t; e.hx = p.x; e.hy = p.y; e.hz = p.z; };
  f.within = (x, y, z, pad = 0) => { _e.set(x, y, z); const k = touch(f, _e, pad); if (k) felt(k, _e); return !!k; };
  /* a blade goes for a sail, or for what is laid bare, before the bone it meets on the way */
  f.swept = (att, b0, t0, b1, t1, o) => { let best = null; for (let s = 1; s <= 3 && (!best || best === 'bone'); s++) for (let k = 0; k <= 7; k++) { const u = s / 3, w = k / 7 * 1.12; _a.lerpVectors(b0, b1, u); _b.lerpVectors(t0, t1, u); _a.lerp(_b, w); const q = touch(f, _a, 0.14); if (q && (!best || q !== 'bone')) { best = q; o.copy(_a); if (q !== 'bone') break; } } if (best) felt(best, o); return !!best; };
  f.shove = (p) => { if (e.state === 'dive' && e.v > 9) return; let px = 0, pz = 0; const push = (q, r, top) => { if (q.y - r > p.pos.y + p.height * 0.75 || q.y + top < p.pos.y + 0.2) return; const dx = p.pos.x + px - q.x, dz = p.pos.z + pz - q.z, l = Math.hypot(dx, dz), w = r + p.radius - l; if (w > 0) { const m = Math.min(w, 0.25); px += (l > 1e-3 ? dx / l : 1) * m; pz += (l > 1e-3 ? dz / l : 0) * m; } }; push(body.head, 0.75, 0.8); for (let j = 1; j < 14; j++) { const r = thick(j * STEP) * 0.85; if (r > 0.2) push(body.p[j], r, r); } const l = Math.hypot(px, pz); if (l > 0) { const k = Math.min(l, 0.3) / l; p.pos.x += px * k; p.pos.z += pz * k; } };
  /* the view of one who has it marked: turned by its body more than by the sail that is marked, tipped up to it, and not
     swung about as it goes over */
  f.eye = (cam, p, dt) => {
    const q = body.p[3]; _c.copy(q).lerp(f.aimAt, open(f) ? 0.8 : 0.35); if (!e.look || e.look.distanceTo(_c) > 14) e.look = _c.clone(); else e.look.lerp(_c, 1 - Math.exp(-9 * dt)); const dx = e.look.x - p.pos.x, dz = e.look.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d > 1) { const go = angDelta(cam.yaw, dampAngle(cam.yaw, Math.atan2(-dx, -dz), 4.6 * sat((d - 1) / 3), dt)); cam.yaw += clamp(go, -3.4 * dt, 3.4 * dt); } const want = open(f) ? 0.2 : clamp(0.2 - Math.atan2(e.look.y - p.pos.y - 1.2, d + 5) * 0.75, -0.3, 0.22); cam.pitch = damp(cam.pitch, want, 3, dt); cam.eyeFar = damp(cam.eyeFar || 0, open(f) ? 1.6 : 2.6, 2.5, dt);
  };
  const hurt = f.onHurt.bind(f); let last = f.hp; f.onHurt = (from, def, kx, kz) => {
    const lost = Math.max(0, last - f.hp), m = f.mode, k = e.partT === G.t ? e.part : open(f) ? 'open' : 'bone'; hurt(from, def, kx, kz); f.act = null; f.mode = m === 'hurt' ? 'move' : m; f.vel.set(0, 0, 0); f.post = 0; body.u.hit.value.set(e.hx, e.hy, e.hz); last = f.hp;
    if (f.ai !== 'fight') f.aggro(true);
    if (k[0] === 's') { const i = +k.slice(4); e.sail[i] -= lost / (1 - LV.web); if (e.sail[i] <= 0) { e.sail[i] = 0; say('lv_tear', body.sailMid[i], 1); G.fx?.burst(body.sailMid[i], COLD, 26, 5, 0.09); G.hitstop = Math.max(G.hitstop, 0.1); e.shrugT = 0; e.inPass = 0; } else say('lv_web', body.sailMid[i], 1); } else if (k === 'open') say('lv_heart', _a.set(e.hx, e.hy, e.hz), 1);
    if (!def.shot && !open(f) && e.state !== 'rise' && !e.shrugT && ++e.inPass >= LV.glide.hits) { e.shrugT = G.t; say('lv_coil', body.p[4], 1); }
  };
  const tick = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { last = f.hp; tick(dt, s); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { const d = open(f) || e.state === 'rise'; if (!d) fall(f); e.shrugT = 0; e.blow = 0; e.windT = 0; hush(f); f.pos.set(clamp(body.p[4].x, -12, 12), 0, clamp(body.p[4].z, -193, -176)); if (Math.hypot(f.pos.x - 8, f.pos.z + 178) < 3) f.pos.z = -183; die(from, kx, kz); };
  const reset = f.reset.bind(f); f.reset = () => { hush(f); if (G.boss === f) G.boss = null; const keepB = { body, head: e.head, dir: e.dir, trail: e.trail }; reset(); Object.assign(e, fresh(), keepB, { rim: null, up: null }); begin(); last = f.hp; };
  const dispose = f.dispose.bind(f); f.dispose = () => { hush(f); if (G.boss === f) G.boss = null; dispose(); body.dispose(); };
}
