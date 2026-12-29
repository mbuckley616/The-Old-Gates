/* global THREE */
// Over whatever is in the way (Session 3952; Michael, 28 Dec 2026, of the crews in the fog: "They struggle greatly with pulling you over a small ledge. Also, they should be able to climb
// more freely so they can move around in a more frightening manner - not faster, just unobstructed").
//   `trail(from, to)` is the straight way from one place to another over everything that lies between: along the planks, up the face of whatever stands there, across its top and down the
// other side, off a rail and down a ship's side to the next deck under it or to the water. It is read off the zone's own floors and walls, so no ship has had to be told of it. Only what
// is taller than `most` is not gone over (a mast), and a trail that meets one is none.
//   Two things follow one. Whoever they have hold of is drawn along it to a rail and over (world/foggrab.js): nothing on the way can catch, because the way is already over it. And they
// themselves go by one wherever the planks do not lead to you, or lead a long way about: `crawl`, on a deck and from one ship to the next. Their pace is the pace they had.
//   A GAP a person would jump they jump (Session 3991; Michael, 28 Dec 2026: "They struggle with very short distances - they should be able to just hop from one deck to another if it's a
// reasonable leap"): `hop` looks for one before any way round or over is thought of. A short run at it, over their own rail and the next one's if they stand low enough, and down on the planks.
//   A trail is kept in the space of the deck it began on, so that it rides the sea with her.
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { waterAt } from './land.js';
import { wayOf } from '../actors/climb.js';
import { clamp, damp, dampAngle, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), STEP = 0.12;
/* `walk`, `up`, `down`: metres a second along each part of it (a face is gone up as a ship's side always was); `most`: metres, the tallest thing gone over; `knee`: and what is no more than a step; `thin`: how thick he is
   to what he goes over; `drop`: how far down a face of a ship he goes, at the most */
export const CRAWL = { walk: 3.0, up: 1.25, down: 1.7, most: 4.6, knee: 0.42, thin: 0.16, drop: 12, body: 0.3, cleft: 0.75 }, TALL = 2.2; /* a drop taller than this is gone down head first */
/* a face over a ledge's height is climbed no faster than you climb one (`PACES`, actors/climb.js; Session 3955); a rail or a bench is a pull, and as quick as yours */
const HIGH = { from: 1.6, up: 0.65, down: 0.82 }, pace = (k, h) => (h > HIGH.from ? HIGH[k] : CRAWL[k]);

/* a leap. `far`, `near`: metres from the planks he leaves to where his feet come down; `up`, `down`: how much higher or lower those may be; `run`: how much of a run he takes; `pace`: metres a second along it, and `fly` in the air;
   `over`: how high he can go, over the higher of the two; `deep`: how far down there must be between them for it to be a gap and not a bench */
export const HOP = { near: 1, far: 3.7, up: 0.95, down: 2.3, run: 1.5, pace: 4.1, fly: 4.6, over: [0.4, 0.75, 1.15], deep: 0.9, ways: [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1] };
/* from (x, z) at height y along (ux, uz): how far and how high, { l, h, a } or null */
function leapt(Z, x, z, y, ux, uz) {
  /* nothing to leap where the planks go on (and that is most places, and cheap to know) */ { let edge = false; for (const s of [0.55, 0.95, 1.4, 1.9]) if (Z.groundAt(x + ux * s, z + uz * s, y) < y - HOP.deep) { edge = true; break; } if (!edge) return null; }
  for (let l = HOP.near; l <= HOP.far; l += 0.2) {
    const X = x + ux * l, W = z + uz * l, h = Z.groundAt(X, W, y + HOP.up - 0.65); if (h < waterAt(X, W, 0) + 0.15 || h - y > HOP.up || y - h > HOP.down) continue;
    /* planks enough to come down on, and room to stand on them */
    if ([[0.4, 0], [0, 0.28], [0, -0.28]].some(([a, b]) => Math.abs(Z.groundAt(X + ux * a - uz * b, W + uz * a + ux * b, h + 0.1) - h) > 0.35) || Z.blocked(X, h + 0.75, W, 0.3) || Z.blocked(X, h + 1.4, W, 0.3)) continue;
    let gap = 0, n = Math.ceil(l / 0.12); for (let i = 1; i < n; i++) { const u = i / n; if (Z.groundAt(x + ux * l * u, z + uz * l * u, Math.min(y, h) + 0.2) < Math.min(y, h) - HOP.deep) gap++; } if (gap * l / n < 0.25) return null; /* (there are planks all the way) */
    for (const o of HOP.over) { const a = Math.max(y, h) + o - (y + h) / 2; let ok = true; for (let i = 1; i < n && ok; i++) { const u = i / n, q = y + (h - y) * u + 4 * a * u * (1 - u); if (u * l > 0.3 && (1 - u) * l > 0.3 && Z.blocked(x + ux * l * u, q + 0.12, z + uz * l * u, 0.14) || Z.blocked(x + ux * l * u, q + 1.2, z + uz * l * u, 0.2) || Z.groundAt(x + ux * (l * u - 0.15), z + uz * (l * u - 0.15), q + 0.3) > q + 0.1) ok = false; } /* (nor through the lip of what he leaves) */ if (ok) return { l, h, a }; }
  }
  return null;
}
/* the leap there is toward `to`, or none: a trail of its own, the run to it and the flight. `most`: how far off he may begin it */
export function hop(from, to, zone = 'sea', most = 4.5) {
  const Z = Zones[zone], dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz); if (L < 1.2) return null;
  for (const t of HOP.ways) {
    const c = Math.cos(t), s = Math.sin(t), ux = (dx * c - dz * s) / L, uz = (dx * s + dz * c) / L; let y = from.y;
    for (let e = 0; e < Math.min(most, L); e += 0.25) {
      const x = from.x + ux * e, z = from.z + uz * e; if (e) { const g = Z.groundAt(x, z, y); if (Math.abs(g - y) > 0.45 || Z.blocked(x, g + 0.7, z, 0.2)) break; y = g; } const q = leapt(Z, x, z, y, ux, uz); if (!q) continue;
      const X = x + ux * q.l, W = z + uz * q.l; if (Math.hypot(to.x - X, to.z - W) > L - 0.8) break; /* (and it is nearer to you) */
      const P = [{ x: from.x, y: from.y, z: from.z, k: 'flat' }], f = { nx: ux, nz: uz }; if (e) P.push({ x, y, z, k: 'flat', ...f }); P.push({ x: X, y: q.h, z: W, k: 'leap', arc: q.a, ...f }); P.leap = true; P.high = 0; P.secs = e / HOP.pace + q.l / HOP.fly; return P;
    }
  }
  return null;
}
/* what a body has to be on the top of to be over (x, z), coming from height y: { h, wet } or null. Nothing under it is the sea */
function top(Z, x, z, y) {
  const g = Z.groundAt(x, z, y), w = waterAt(x, z, 0), at = g > -5 && Z.decks && Z.dry(x, g + 0.1, z) ? g : Math.max(g, w - 1.2), /* (in a ship's hold the sea is not) */ wall = (h) => Z.blocked(x, h + 0.5, z, CRAWL.thin) || Z.blocked(x, h + 1.15, z, CRAWL.thin);
  if (!wall(at) || at < y - 1.6 && !wall(y)) return at; const from = Math.max(at, y); if (at < from && !wall(from)) return at; for (let h = from + 0.1; h < from + CRAWL.most; h += 0.1) if (!wall(h - 0.35)) { const f = Z.groundAt(x, z, h + 0.1); return f > from && f <= h + 0.75 ? Math.max(f, from) : h; } return null;
}
/* `past`: metres on beyond `to`. Points { x, y, z, k } in the world, k what the stretch that ends there is: 'flat', 'up', 'down'; `nx`, `nz` the way he faces on a face. `secs` at the pace of each. `brink`: it ends at the edge of whatever stands over the sea */
export function trail(from, to, past = 0, brink = false, zone = 'sea') {
  const Z = Zones[zone], dx = to.x - from.x, dz = to.z - from.z, l = Math.hypot(dx, dz); if (l < 0.05 && !past) return null; const ux = dx / (l || 1), uz = dz / (l || 1), L = l + past, P = [{ x: from.x, y: from.y, z: from.z, k: 'flat' }]; let y = from.y, secs = 0;
  const put = (x, y1, z, k) => { const q = P[P.length - 1], d = Math.hypot(x - q.x, y1 - q.y, z - q.z); if (d < 1e-4) return; secs += d / (k === 'flat' ? CRAWL.walk : pace(k, d)); P.push({ x, y: y1, z, k, nx: ux, nz: uz }); };
  for (let s = STEP; s < L + STEP * 0.5; s += STEP) {
    const e = Math.min(s, L), x = from.x + ux * e, z = from.z + uz * e, h = top(Z, x, z, y); if (h === null) return null; const up = h - y;
    /* up a face: from a body's thickness before it. Down one: from a body's thickness past its edge */
    if (up > CRAWL.knee) { const q = P[P.length - 1], b = Math.min(CRAWL.body, Math.hypot(x - q.x, z - q.z)); put(x - ux * b, y, z - uz * b, 'flat'); put(x - ux * b, h, z - uz * b, 'up'); put(x, h, z, 'flat'); y = h; }
    /* a cleft no wider than a stride is gone over, not down into: between two casks, a hatch and the boat beside it, he sank into the one as he came down off the other (Session 3991) */
    else if (up < -CRAWL.knee && e < L - 0.1 && (() => { for (let a = STEP; a < CRAWL.cleft; a += STEP) { const q = top(Z, x + ux * a, z + uz * a, y); if (q === null) return false; if (q > y - CRAWL.knee) return true; } return false; })()) put(x, y, z, 'flat');
    else if (up < -CRAWL.knee) { if (brink && h < waterAt(x, z, 0) - 1.1) { put(x + ux * 0.1, y, z + uz * 0.1, 'flat'); P.brink = true; break; } if (-up > CRAWL.drop) return null; put(x + ux * CRAWL.body, y, z + uz * CRAWL.body, 'flat'); put(x + ux * CRAWL.body, h, z + uz * CRAWL.body, 'down'); s = Math.max(s, e + CRAWL.body); y = h; }
    else { put(x, h, z, 'flat'); y = h; }
    if (y === h && h < waterAt(x, z, 0) - 1.1 && !(Z.decks && Z.dry(x, h + 0.1, z))) { P.sea = true; break; }
  }
  /* (what he goes over he goes over whole: from one top to another no more than a stride off he does not come down between) */
  P.secs = secs; P.high = Math.max(...P.map((q) => q.y)) - Math.max(from.y, 0); return P;
}
/* ---- the rooms in your ship (world/ship-below.js), in her own space: which one a place is in, and the way from each to the one it is come to from. They go in after you by her door and her stair, and bring you
   out the same way: before Session 3991 they came straight through her side, for there was no other way in that they knew */
const ROOMS = { cabin: ['deck', [[0, 2.1, 4.5], [0, 1.5, 6.9]]], stern: ['cabin', [[0, 1.5, 7.9], [0, 1.5, 9.1]]], hold: ['cabin', [[2, 1.5, 7.9], [2, -0.8, 4.4]]], fore: ['hold', [[0.9, -0.8, -0.3], [0.9, -0.8, -1.5]]] };
const roomOf = (D, l) => (!D.inside || !D.inside(l.x, l.y + 0.1, l.z) ? 'deck' : l.y > 1.2 ? (l.z > 8.5 ? 'stern' : 'cabin') : l.z > -0.9 ? (l.z > 4.8 && l.x < 1.4 ? 'cabin' : 'hold') : 'fore');
/* the trail from one place aboard to another, through the rooms between them; or to her open deck where `to` is null. Null where both are in one room already */
export function indoors(D, from, to, past = 0) {
  if (!D.inside) return null; const up = (r) => { const o = [r]; while (ROOMS[r]) o.push((r = ROOMS[r][0])); return o; }, A = up(roomOf(D, D.local(from, _a))), B = to ? up(roomOf(D, D.local(to, _a))) : ['deck']; if (A[0] === B[0]) return null;
  while (A.length > 1 && B.length > 1 && A[A.length - 2] === B[B.length - 2]) { A.pop(); B.pop(); } const Q = []; for (const r of A.slice(0, -1)) Q.push(...ROOMS[r][1].slice().reverse()); for (const r of B.slice(0, -1).reverse()) Q.push(...ROOMS[r][1]);
  const pts = Q.map((q) => D.world(q[0], q[1], q[2], new V3())); if (to) pts.push(to); let at = from, all = null; for (let i = 0; i < pts.length; i++) { const last = to && i === pts.length - 1, w = i && !last ? lane(at, pts[i]) : trail(at, pts[i], last ? past : 0); if (!w) { if (Math.hypot(at.x - pts[i].x, at.z - pts[i].z) < 0.05) continue; return null; } if (last && all && Math.abs(w[w.length - 1].y - to.y) > 1.2) return all; /* (you are over the room he came out of: he came out at its door and went in again under you, for ever; Session 4075) */ all = joined(all, w); at = w[w.length - 1]; } return all;
}
/* through a door or down a stair, whose way is known to be clear: along the floor there, and nothing else asked */
function lane(a, b) { const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / STEP)), P = [{ x: a.x, y: a.y, z: a.z, k: 'flat' }]; let y = a.y; for (let i = 1; i <= n; i++) { const u = i / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, g = Zones.sea.groundAt(x, z, y); if (Math.abs(g - y) < 1.2) y = g; P.push({ x, y, z, k: 'flat', nx: (b.x - a.x) / (l || 1), nz: (b.z - a.z) / (l || 1) }); } P.secs = l / CRAWL.walk; P.high = 0; return P; }
export function joined(a, b) { if (!a) return b; if (!b) return a; const P = a.concat(b.slice(1)); P.secs = a.secs + b.secs; P.high = Math.max(a.high, b.high); P.sea = b.sea; P.brink = b.brink; return P; }
/* put into a deck's own space, with how far along each point is */
export function laid(P, D) { let s = 0, q0 = null; const pts = P.map((q) => { const l = D ? D.local(_a.set(q.x, q.y, q.z), _a) : _a.set(q.x, q.y, q.z), r = { x: l.x, y: l.y, z: l.z, k: q.k, s: 0, arc: q.arc || 0 }; if (q0) s += Math.hypot(r.x - q0.x, r.y - q0.y, r.z - q0.z); r.s = s; q0 = r; return r; }); return { D, pts, len: s, leap: !!P.leap, sea: !!P.sea, nx: P[P.length - 1].nx || 0, nz: P[P.length - 1].nz || 0, yaw: D ? D.yaw : 0 }; }
/* the place so far along it, in the world; answers which stretch it is on */
export function along(T, s, out) { const A = T.pts; let i = 1; while (i < A.length - 1 && A[i].s < s) i++; const a = A[i - 1], b = A[i], u = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u + 4 * b.arc * u * (1 - u), z = a.z + (b.z - a.z) * u; if (T.D) T.D.world(x, y, z, out); else out.set(x, y, z); return b; }
/* and which way it goes, now */
export function heading(T, out, b = null) { /* `b`: on that stretch, which may not be the last one's way */ if (b) { const a = T.pts[T.pts.indexOf(b) - 1]; if (a && Math.hypot(b.x - a.x, b.z - a.z) > 0.06) { T.D ? T.D.world(a.x, 0, a.z, _d) : _d.set(a.x, 0, a.z); const x = _d.x, z = _d.z; T.D ? T.D.world(b.x, 0, b.z, _d) : _d.set(b.x, 0, b.z); const l = Math.hypot(_d.x - x, _d.z - z) || 1; out[0] = T.hx = (_d.x - x) / l; out[1] = T.hz = (_d.z - z) / l; return out; } if (T.hx !== undefined) { out[0] = T.hx; out[1] = T.hz; return out; } } const a = T.D ? T.D.yaw - T.yaw : 0, c = Math.cos(a), s = Math.sin(a); out[0] = T.nx * c + T.nz * s; out[1] = -T.nx * s + T.nz * c; return out; }

/* ---- one of them, on one. `f.hands` is 'crawl' from here until it ends: on planks, or in the water */
export function crawl(f, P, D) { f.cr = laid(P, D); f.cs = 0; f.hands = 'crawl'; f.act = null; f.mode = 'move'; f.hhp = f.hp; f.crk = 'flat'; f.crw = null; f.crT = G.t; f.goal = null; f.to = null;
  /* one who leaps comes down on whoever's planks they are, wherever the sea has them by then */ if (f.cr.leap) { const q = P[P.length - 1], T = f.planksAt ? f.planksAt(q) : null; if (T) { const l = T.deck.local(_a.set(q.x, q.y, q.z), _a); f.to = { P: T, x: l.x, y: l.y, z: l.z }; } }
}
const DIR = [0, 0];
/* answers false when he has come to the end of it */
export function crawls(f, dt) {
  const T = f.cr, b = along(T, f.cs, _a), k = b.k, v = T.leap ? (k === 'leap' ? HOP.fly : HOP.pace) : k === 'flat' ? Math.min(CRAWL.walk, f.crk === 'flat' ? 9 : 1.6) : pace(k, Math.abs(b.y - T.pts[T.pts.indexOf(b) - 1].y)) * (0.72 + 0.5 * Math.abs(Math.cos(f.cs * 4.2)) /* hand over hand */), [ux, uz] = heading(T, DIR, b);
  if (k !== f.crk) { f.crk = k; f.crw = null; if (k === 'leap') { say('jump', f.pos, 0.9); say('fog_sigh', f.pos, 0.8); } else if (k !== 'flat') say('fog_hand', f.pos, 0.8); } f.cs += v * dt; along(T, f.cs, _b); const on = k === 'flat' || k === 'leap'; f.vel.set(on ? ux * v : 0, 0, on ? uz * v : 0);
  if (k === 'leap') { const a = T.pts[T.pts.indexOf(b) - 1], u = clamp((f.cs - a.s) / (b.s - a.s), 0, 1); f.lu = u; f.vel.y = (b.y - a.y + 4 * b.arc * (1 - 2 * u)) * v / (b.s - a.s); if (f.to) { along(T, T.len, _a); const w = f.to.P.deck.world(f.to.x, f.to.y, f.to.z, _c); _b.x += (w.x - _a.x) * u; _b.y += (w.y - _a.y) * u; _b.z += (w.z - _a.z) * u; } }
  /* on the flat his feet are on the planks that are there: a trail keeps to the ship it was begun on, and the next one rides the sea by herself */
  else if (k === 'flat') { const g = Zones[f.zone].groundAt(_b.x, _b.z, _b.y - 0.2); if (Math.abs(g - _b.y) < 0.42) _b.y = g; }
  f.pos.copy(_b); f.yaw = dampAngle(f.yaw, Math.atan2(-ux, -uz), 10, dt); f.crv = k === 'down' ? -v : v;
  if (k !== 'flat' && k !== 'leap') { if ((f.knockT = (f.knockT || 0) - dt) <= 0) { f.knockT = 0.62; say('fog_hand', f.pos, 0.6); }
    /* what his hands and feet go to: the face he is on, a hand's breadth before his chest */
    if (!f.crw || f.crwb !== b) { const i = T.pts.indexOf(b), a = T.pts[i - 1], e = CRAWL.body + 0.02, lx = Math.cos(T.yaw) * T.nx - Math.sin(T.yaw) * T.nz, lz = Math.sin(T.yaw) * T.nx + Math.cos(T.yaw) * T.nz, g = k === 'down' ? -1 : 1, X = a.x + lx * e * g, Z = a.z + lz * e * g, lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y); f.crwb = b; f.crf = g; f.crw = wayOf({ p: [[X, lo - 1.2, Z], [X, hi + 0.02, Z]], kind: 'face', out: [-lx * g, -lz * g], y0: lo, step: 0.4, hi, frame: T.D || undefined, edge: g > 0 ? [X, hi, Z] : undefined }); }
    f.crh = Math.abs(b.y - T.pts[T.pts.indexOf(b) - 1].y); f.crq = clamp((f.cs - (b.s - f.crh)) / f.crh, 0, 1); if (f.crf < 0 && f.crh <= TALL) f.yaw = dampAngle(f.yaw, Math.atan2(ux, uz), 14, dt); }
  return f.cs < T.len;
}
/* what his body does on it (`tell`, world/fogclimb.js): on a face, hand over hand up it, and down it with his head first. */
export function told(f, s) {
  if (f.cr.leap) { s.gesture = f.crk === 'leap' ? (f.flies || (f.flies = FLY(f))) : null; s.mode = f.crk === 'leap' ? 'air' : 'move'; if (f.crk === 'leap') s.vy = f.vel.y; s.climb = null; return; }
  if (f.crk === 'flat') { s.mode = 'move'; s.gesture = LOW; return; }
  if (f.crk === 'up' || f.crh <= TALL) { s.mode = 'air'; s.vx = s.vz = s.vy = 0; s.gesture = null; s.climb = f.crw; return; }
  s.mode = 'air'; s.vx = s.vz = 0; s.vy = 0.6; s.gesture = DOWN; s.climb = null;
}
/* bent low, the hands before him, near the planks */
const LOW = (P, t) => { const k = Math.sin(t * 9.5); P.rw = P.lw = 1; P.rh.set(0.24, 0.62 + 0.16 * k, -0.62 - 0.12 * k); P.lh.set(-0.24, 0.62 - 0.16 * k, -0.62 + 0.12 * k); P.rd.set(0, -0.6, -0.8); P.lean = 0.95; P.crouch = 0.26; P.head = 0.75; };
/* in the air between two ships: his arms go up and back as he leaves, and then out before him, for you */
const FLY = (f) => (P) => { const u = f.lu || 0, k = smooth(0.15, 0.7, u); P.rw = P.lw = 1; P.rh.set(0.42 - 0.2 * k, 1.5 - 0.06 * k, 0.12 - 0.68 * k); P.lh.set(-0.42 + 0.2 * k, 1.56 - 0.06 * k, 0.1 - 0.7 * k); P.rd.set(0, 0.4, -0.9); P.lean = 0.12 + 0.3 * k; P.head = -0.1; };
/* on a face with the head down: the arms are over his head, which is under him, one and then the other */
const DOWN = (P, t) => { const k = Math.sin(t * 5.2); P.rw = P.lw = 1; P.rh.set(0.27, 1.78 + 0.16 * k, -0.3); P.lh.set(-0.27, 1.78 - 0.16 * k, -0.3); P.rd.set(0, 0.7, -0.7); P.lean = 0.02; P.head = 0.72; P.twist = 0.22 * k; P.crouch = 0; };
/* and the whole of him turned over, once he is posed: he goes over the edge forward, and down it with his feet to the top and his face to her planks */
export function turned(f) {
  const down = f.hands === 'crawl' && f.crk === 'down' && f.crh > TALL; if (!down && !f.over) return; f.over = damp(f.over || 0, down ? 1 : 0, 6, G.dt || 0.016); const r = f.rig.root; if (!down && f.over < 0.02) { f.over = 0; r.rotation.x = 0; return; }
  const u = smooth(0, 1, f.over); r.rotation.order = 'YXZ'; r.rotation.x = -Math.PI * u; if (down) f.hung = 1.8 * f.crq; r.position.y += (f.hung || 0) * u;
}
