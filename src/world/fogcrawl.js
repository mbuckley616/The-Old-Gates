/* global THREE */
// Over whatever is in the way (Session 3952; Michael, 28 Dec 2026, of the crews in the fog: "They struggle greatly with pulling you over a small ledge. Also, they should be able to climb
// more freely so they can move around in a more frightening manner - not faster, just unobstructed").
//   `trail(from, to)` is the straight way from one place to another over everything that lies between: along the planks, up the face of whatever stands there, across its top and down the
// other side, off a rail and down a ship's side to the next deck under it or to the water. It is read off the zone's own floors and walls, so no ship has had to be told of it. Only what
// is taller than `most` is not gone over (a mast), and a trail that meets one is none.
//   Two things follow one. Whoever they have hold of is drawn along it to a rail and over (world/foggrab.js): nothing on the way can catch, because the way is already over it. And they
// themselves go by one wherever the planks do not lead to you, or lead a long way about: `crawl`, on a deck and from one ship to the next. Their pace is the pace they had.
//   A trail is kept in the space of the deck it began on, so that it rides the sea with her.
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { waterAt } from './land.js';
import { wayOf } from '../actors/climb.js';
import { clamp, damp, dampAngle, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), STEP = 0.12;
/* `walk`, `up`, `down`: metres a second along each part of it (a face is gone up as a ship's side always was); `most`: metres, the tallest thing gone over; `knee`: and what is no more than a step; `thin`: how thick he is
   to what he goes over; `drop`: how far down a face of a ship he goes, at the most */
export const CRAWL = { walk: 3.0, up: 1.25, down: 1.7, most: 4.6, knee: 0.42, thin: 0.16, drop: 12, body: 0.3 }, TALL = 2.2; /* a drop taller than this is gone down head first */
/* a face over a ledge's height is climbed no faster than you climb one (`PACES`, actors/climb.js; Session 3955); a rail or a bench is a pull, and as quick as yours */
const HIGH = { from: 1.6, up: 0.65, down: 0.82 }, pace = (k, h) => (h > HIGH.from ? HIGH[k] : CRAWL[k]);

/* what a body has to be on the top of to be over (x, z), coming from height y: { h, wet } or null. Nothing under it is the sea */
function top(Z, x, z, y) {
  const g = Z.groundAt(x, z, y), w = waterAt(x, z, 0), at = Math.max(g, w - 1.2), wall = (h) => Z.blocked(x, h + 0.5, z, CRAWL.thin) || Z.blocked(x, h + 1.15, z, CRAWL.thin);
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
    else if (up < -CRAWL.knee) { if (brink && h < waterAt(x, z, 0) - 1.1) { put(x + ux * 0.1, y, z + uz * 0.1, 'flat'); P.brink = true; break; } if (-up > CRAWL.drop) return null; put(x + ux * CRAWL.body, y, z + uz * CRAWL.body, 'flat'); put(x + ux * CRAWL.body, h, z + uz * CRAWL.body, 'down'); s = Math.max(s, e + CRAWL.body); y = h; }
    else { put(x, h, z, 'flat'); y = h; }
    if (h < waterAt(x, z, 0) - 1.1) { P.sea = true; break; }
  }
  /* (what he goes over he goes over whole: from one top to another no more than a stride off he does not come down between) */
  P.secs = secs; P.high = Math.max(...P.map((q) => q.y)) - Math.max(from.y, 0); return P;
}
/* put into a deck's own space, with how far along each point is */
export function laid(P, D) { let s = 0, q0 = null; const pts = P.map((q) => { const l = D ? D.local(_a.set(q.x, q.y, q.z), _a) : _a.set(q.x, q.y, q.z), r = { x: l.x, y: l.y, z: l.z, k: q.k, s: 0 }; if (q0) s += Math.hypot(r.x - q0.x, r.y - q0.y, r.z - q0.z); r.s = s; q0 = r; return r; }); return { D, pts, len: s, sea: !!P.sea, nx: P[P.length - 1].nx || 0, nz: P[P.length - 1].nz || 0, yaw: D ? D.yaw : 0 }; }
/* the place so far along it, in the world; answers which stretch it is on */
export function along(T, s, out) { const A = T.pts; let i = 1; while (i < A.length - 1 && A[i].s < s) i++; const a = A[i - 1], b = A[i], u = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1), x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u; if (T.D) T.D.world(x, y, z, out); else out.set(x, y, z); return b; }
/* and which way it goes, now */
export function heading(T, out) { const a = T.D ? T.D.yaw - T.yaw : 0, c = Math.cos(a), s = Math.sin(a); out[0] = T.nx * c + T.nz * s; out[1] = -T.nx * s + T.nz * c; return out; }

/* ---- one of them, on one. `f.hands` is 'crawl' from here until it ends: on planks, or in the water */
export function crawl(f, P, D) { f.cr = laid(P, D); f.cs = 0; f.hands = 'crawl'; f.act = null; f.mode = 'move'; f.hhp = f.hp; f.crk = 'flat'; f.crw = null; f.crT = G.t; f.goal = null; }
const DIR = [0, 0];
/* answers false when he has come to the end of it */
export function crawls(f, dt) {
  const T = f.cr, b = along(T, f.cs, _a), k = b.k, v = k === 'flat' ? Math.min(CRAWL.walk, f.crk === 'flat' ? 9 : 1.6) : pace(k, Math.abs(b.y - T.pts[T.pts.indexOf(b) - 1].y)) * (0.72 + 0.5 * Math.abs(Math.cos(f.cs * 4.2)) /* hand over hand */), [ux, uz] = heading(T, DIR);
  if (k !== f.crk) { f.crk = k; f.crw = null; if (k !== 'flat') say('fog_hand', f.pos, 0.8); } f.cs += v * dt; along(T, f.cs, _b); f.vel.set(k === 'flat' ? ux * v : 0, 0, k === 'flat' ? uz * v : 0); f.pos.copy(_b); f.yaw = dampAngle(f.yaw, Math.atan2(-ux, -uz), 10, dt); f.crv = k === 'down' ? -v : v;
  if (k !== 'flat') { if ((f.knockT = (f.knockT || 0) - dt) <= 0) { f.knockT = 0.62; say('fog_hand', f.pos, 0.6); }
    /* what his hands and feet go to: the face he is on, a hand's breadth before his chest */
    if (!f.crw || f.crwb !== b) { const i = T.pts.indexOf(b), a = T.pts[i - 1], e = CRAWL.body + 0.02, lx = Math.cos(T.yaw) * T.nx - Math.sin(T.yaw) * T.nz, lz = Math.sin(T.yaw) * T.nx + Math.cos(T.yaw) * T.nz, g = k === 'down' ? -1 : 1, X = a.x + lx * e * g, Z = a.z + lz * e * g, lo = Math.min(a.y, b.y), hi = Math.max(a.y, b.y); f.crwb = b; f.crf = g; f.crw = wayOf({ p: [[X, lo - 1.2, Z], [X, hi + 0.02, Z]], kind: 'face', out: [-lx * g, -lz * g], y0: lo, step: 0.4, hi, frame: T.D || undefined, edge: g > 0 ? [X, hi, Z] : undefined }); }
    f.crh = Math.abs(b.y - T.pts[T.pts.indexOf(b) - 1].y); f.crq = clamp((f.cs - (b.s - f.crh)) / f.crh, 0, 1); if (f.crf < 0 && f.crh <= TALL) f.yaw = dampAngle(f.yaw, Math.atan2(ux, uz), 14, dt); }
  return f.cs < T.len;
}
/* what his body does on it (`tell`, world/fogclimb.js): on a face, hand over hand up it, and down it with his head first. */
export function told(f, s) {
  if (f.crk === 'flat') { s.mode = 'move'; s.gesture = LOW; return; }
  if (f.crk === 'up' || f.crh <= TALL) { s.mode = 'air'; s.vx = s.vz = s.vy = 0; s.gesture = null; s.climb = f.crw; return; }
  s.mode = 'air'; s.vx = s.vz = 0; s.vy = 0.6; s.gesture = DOWN; s.climb = null;
}
/* bent low, the hands before him, near the planks */
const LOW = (P, t) => { const k = Math.sin(t * 9.5); P.rw = P.lw = 1; P.rh.set(0.24, 0.62 + 0.16 * k, -0.62 - 0.12 * k); P.lh.set(-0.24, 0.62 - 0.16 * k, -0.62 + 0.12 * k); P.rd.set(0, -0.6, -0.8); P.lean = 0.95; P.crouch = 0.26; P.head = 0.75; };
/* on a face with the head down: the arms are over his head, which is under him, one and then the other */
const DOWN = (P, t) => { const k = Math.sin(t * 5.2); P.rw = P.lw = 1; P.rh.set(0.27, 1.78 + 0.16 * k, -0.3); P.lh.set(-0.27, 1.78 - 0.16 * k, -0.3); P.rd.set(0, 0.7, -0.7); P.lean = 0.02; P.head = 0.72; P.twist = 0.22 * k; P.crouch = 0; };
/* and the whole of him turned over, once he is posed: he goes over the edge forward, and down it with his feet to the top and his face to her planks */
export function turned(f) {
  const down = f.hands === 'crawl' && f.crk === 'down' && f.crh > TALL; if (!down && !f.over) return; f.over = damp(f.over || 0, down ? 1 : 0, 6, G.dt || 0.016); const r = f.rig.root; if (!down && f.over < 0.02) { f.over = 0; r.rotation.x = 0; return; }
  const u = smooth(0, 1, f.over); r.rotation.order = 'YXZ'; r.rotation.x = -Math.PI * u; if (down) f.hung = 1.8 * f.crq; r.position.y += (f.hung || 0) * u;
}
