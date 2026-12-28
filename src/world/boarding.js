/* global THREE */
// From one ship to another that lies beside her, on foot (Session 3938; Michael, 28 Dec 2026: the raiders "were teleporting around a bit to be able to climb aboard"). For any
// enemy, from any deck to any deck: a fight at sea, or one at a quay. One who is told to cross (`crossOver`) is one body the whole way, and each part of it is a pose and a path:
//     go     he runs to a place at the rail by the deck's own ways (world/deckway.js). He waits his turn there if a friend is on it
//     mount  a hand on the rail, and up on to the top of it
//     set    crouched there, looking across
//     leap   over the water. To a side that stands higher than the one he leaves he goes for its rail with his hands; to a lower one, for the planks inside it
//     hang   he has it: his feet find her side. He stays there while somebody stands where he would come down
//     pull   up, a leg over, and he is on the rail; the rest is an ordinary fall to the deck
//   He is never set down anywhere. Each step he goes toward where his path has him by now, no faster than `FAST`, against the deck he is with; and if he is kept back, his path
// waits for him. From `mount` until he has a leg over he has no hand free, and any blow puts him in the water.
//   A `side` is a ship as this needs her: { deck, half(z), rail(z), floor(z) }: half her width, the top of her side and her planks, z along her, in her own space.
import { G, say } from '../game/ctx.js';
import { damp, dampAngle, lerp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _w = new V3();
/* seconds and metres, first guesses. `hang`: how far under the top of the rail the feet are as it is caught; `in`: how far inside a side one stands who is at it; `free`: of the pull, after
   which a blow only hurts */
export const CROSS = { mount: 0.62, set: 0.34, leap: 0.62, hold: 0.3, pull: 1.05, hang: 1.72, in: 0.8, free: 0.62, run: 4.2, wait: 2.2, tries: 7 };
const FAST = { mount: 3.6, set: 2, leap: 8.5, hang: 4, pull: 4 };
/* both hands out for the rail before him; and crouched on the top of one, an arm out for the balance */
const REACH = (P) => { P.rw = P.lw = 1; P.rh.set(0.2, 1.62, -0.55); P.lh.set(-0.2, 1.66, -0.52); P.rd.set(0, 0.6, -0.8); P.lean = 0.2; P.head = -0.1; };
const POISE = (P) => { P.crouch = 0.62; P.lean = 0.34; P.head = -0.2; P.rw = 0.8; P.rh.set(0.5, 1.0, -0.2); P.rd.set(0.6, 0, -0.8); P.lw = 0.8; P.lh.set(-0.42, 0.95, -0.34); };

/* where along the two of them one can go over: from standing room at one rail to standing room at the other, clear of what is on both. In `to`'s space. `s`: which of her sides */
export function places(from, to, s) {
  const A = from.deck.way, B = to.deck.way; if (!A.work() | !B.work()) return A.none || B.none ? [] : null; const out = [];
  for (let i = -15; i <= 15; i++) { const z = i * 0.6, p = ends(from, to, s, z); if (!open(A, p.a) || !open(B, p.b)) continue; if (p.ry - from.floor(p.a[2]) > 1.7 || p.top - p.ry > CROSS.hang + 0.1 || p.top - p.b[1] > 1.7) continue; out.push(z); }
  return out;
}
/* room for one to stand there, at the height it is meant to have, and joined to the rest of her */
const _p = { x: 0, z: 0 };
function open(W, [x, y, z]) { const b = W.deck.body, n = W.node(x, y, z, 1); if (n < 0 || Math.abs(W.Y[n] - y) > 0.2 || Math.abs(b.groundAt(x, z, y + 0.1) - y) > 0.1) return false; _p.x = x; _p.z = z; b.resolve(_p, 0.42, y, 1.7); return Math.hypot(_p.x - x, _p.z - z) < 0.02; }
/* the two ends of a crossing at `z`: where he stands before it, the top of the rail he leaves (each in the ship's space he leaves), the top of hers and where he comes down */
function ends(from, to, s, z) {
  const w = to.deck.world(s * (to.half(z) + 0.6), 2, z, _w), l = from.deck.local(w, _w), e = Math.sign(l.x) || 1, fz = l.z, h = from.half(fz);
  return { e, a: [e * (h - CROSS.in), from.floor(fz) + 0.02, fz], r: [e * h, from.rail(fz), fz], ry: from.rail(fz), b: [s * (to.half(z) - CROSS.in), to.floor(z) + 0.02, z], top: to.rail(z), out: s * (to.half(z) + 0.42) };
}

/* whether somebody stands where one who goes over at `z` comes down: one of them, and `you` as well if it is asked */
export function taken(f, to, s, z, you) { to.deck.world(s * (to.half(z) - CROSS.in), to.floor(z), z, _b); const on = (o) => o !== f && !o.dead && !o.gone && !o.cross && Math.hypot(o.pos.x - _b.x, o.pos.z - _b.z) < 0.7 && Math.abs(o.pos.y - _b.y) < 1.2; return G.foes.some(on) || !!you && on(G.player); }
/* `done(f)`: he stands on the other deck */
export function crossOver(f, from, to, s, z, done) { f.cross = { from, to, s, z, at: 'go', t: 0, late: 0, tried: 0, done }; if (f.act) f.act = null; f.release(); }
/* whether his hands are taken up with it, so that a blow puts him in the water */
export const caught = (f) => { const c = f.cross; return !!c && c.at !== 'go' && c.at !== 'drop' && !(c.at === 'pull' && c.t > CROSS.pull * CROSS.free); };
export const crossing = (f) => !!f.cross && f.cross.at !== 'go';
const busy = (f, c, on) => G.foes.some((o) => o !== f && !o.dead && o.cross && o.cross.to === c.to && Math.abs(o.cross.z - c.z) < 1 && on.includes(o.cross.at));

/* on his feet yet: called from his mind (`think`) for as long as he is told to cross */
export function toRail(f, dt) {
  const c = f.cross, D = c.from.deck, p = ends(c.from, c.to, c.s, c.z), l = D.local(f.pos, _a), d = Math.hypot(p.a[0] - l.x, p.a[2] - l.z), up = Math.abs(l.y - p.a[1]); c.late += dt;
  if (d > 0.3 || up > 0.7) {
    const w = D.way.to(f, p.a[0], p.a[1], p.a[2], _b); if (w) f.steer(w.x, w.z, d < 1 ? 2.2 : CROSS.run, dt); else f.steer(D.world(...p.a, _b).x, _b.z, 3, dt);
    /* kept from it for so long: another place, and never from where he is */
    if (c.late > CROSS.tries) { c.late = 0; c.tried++; const L = places(c.from, c.to, c.s); if (L && L.length) c.z = L.reduce((a, z) => { const q = ends(c.from, c.to, c.s, z).a, e = Math.hypot(q[0] - l.x, q[2] - l.z) + (Math.abs(z - c.z) < 1 ? 50 : 0); return e < a[1] ? [z, e] : a; }, [c.z, 1e9])[0]; f._way = null; } return true;
  }
  f.vel.x = damp(f.vel.x, 0, 14, dt); f.vel.z = damp(f.vel.z, 0, 14, dt); f.yaw = dampAngle(f.yaw, D.yaw - p.e * Math.PI / 2, 12, dt); if (busy(f, c, ['mount', 'set', 'leap', 'hang', 'pull', 'drop'])) return true;
  begin(f, 'mount'); c.p0 = [l.x, l.y, l.z]; c.yaw = f.yaw; say('step_wood', f.pos, 0.8); return true;
}
function begin(f, at) { const c = f.cross; c.at = at; c.t = 0; f.act = null; f.doing = null; f.grounded = false; f.airT = 0; }
/* toward a place on a deck, no faster than a man; how far off it he still is */
function go(f, D, x, y, z, fast, dt) { D.world(x, y, z, _c); _c.sub(f.pos); const l = _c.length(), m = fast * dt; f.pos.addScaledVector(_c, l > m ? m / l : 1); f.deck = D; f.deckK = 1; return Math.max(0, l - m); }

/* and off them: in place of his own step (`physics`). `true` when it has seen to him */
export function carry(f, dt) {
  const c = f.cross, A = c.from.deck, B = c.to.deck, p = ends(c.from, c.to, c.s, c.z), was = f.pos.y, high = c.top !== undefined ? c.top : (c.top = p.top > p.ry - 0.4), out = B.yaw + c.s * Math.PI / 2; let left = 0; if (c.at === 'drop') return false; f.vel.set(0, 0, 0); f.grounded = false; f.airT = 0;
  /* what his hands are on, for actors/climb.js: a place on a deck */
  if (c.at === 'mount') { c.lip = p.r; c.on = A; } else if (c.at !== 'set') { c.lip = [c.s * c.to.half(c.z), p.top, c.z]; c.on = B; }
  if (c.at === 'mount') { const u = Math.min(1, c.t / CROSS.mount), y = smooth(0.08, 0.8, u), x = smooth(0.4, 1, u); f.yaw = dampAngle(f.yaw, A.yaw - p.e * Math.PI / 2, 14, dt); left = go(f, A, lerp(c.p0[0], p.r[0], x), lerp(c.p0[1], p.r[1], y), lerp(c.p0[2], p.r[2], x), FAST.mount, dt); if (u >= 1 && left < 0.05) { begin(f, 'set'); say('step_wood', f.pos, 0.9); } }
  else if (c.at === 'set') { left = go(f, A, ...p.r, FAST.set, dt); f.yaw = dampAngle(f.yaw, out, 10, dt); if (c.t >= CROSS.set && (high || c.t > CROSS.wait || !taken(f, c.to, c.s, c.z))) { begin(f, 'leap'); c.p0 = B.local(f.pos, _a).toArray(); say('jump', f.pos, 0.8); } }
  else if (c.at === 'leap') { const T = CROSS.leap, u = Math.min(1, c.t / T), y1 = high ? p.top - CROSS.hang : p.b[1], x1 = high ? p.out : p.b[0]; f.yaw = dampAngle(f.yaw, out, 14, dt); left = go(f, B, lerp(c.p0[0], x1, u), lerp(c.p0[1], y1, u) + 4 * u * (1 - u) * (high ? 0.42 : 0.6), lerp(c.p0[2], c.z, u), FAST.leap, dt); if (u >= 1 && left < 0.06) { if (high) { begin(f, 'hang'); say('raid_grab', f.pos, 0.9); } else drop(f, true); } }
  else if (c.at === 'hang') { f.yaw = out; left = go(f, B, p.out, p.top - CROSS.hang - 0.07 * Math.sin(Math.min(1, c.t / 0.3) * Math.PI), c.z, FAST.hang, dt); const full = taken(f, c.to, c.s, c.z, true); if (c.t > CROSS.hold && (!full || c.t > CROSS.wait)) begin(f, 'pull'); }
  else if (c.at === 'pull') { const u = Math.min(1, c.t / CROSS.pull), y = smooth(0.12, 0.72, u), x = smooth(0.5, 1, u); f.yaw = out; left = go(f, B, lerp(p.out, p.b[0], x), lerp(p.top - CROSS.hang, p.top + 0.02, y), c.z, FAST.pull, dt); if (u >= 1 && left < 0.05) { drop(f); return true; } }
  if (left < 0.12) c.t += dt; c.vy = dt > 0 ? (f.pos.y - was) / dt : 0; return true;
}
/* over the rail: he falls the rest of the way as anybody falls */
function drop(f, down) { const c = f.cross; begin(f, 'drop'); f.deck = c.to.deck; f.deckK = 1; f.vel.set(0, down ? -3 : 0, 0); }
/* after his own step */
export function landed(f) {
  const c = f.cross; if (!c || c.at !== 'drop') return false; if (!f.grounded) return false;
  f.cross = null; f.homeDeck = c.to.deck; f.home.x = f.pos.x; f.home.z = f.pos.z; f.firm = null; f.pin = null; f._way = null; say('body_land', f.pos, 0.5); say('step_wood', f.pos, 1); c.done(f); return true;
}
/* how he is held in it: put into his pose as it is handed over */
export function posed(f, s) {
  const c = f.cross; if (!c || c.at === 'go') return false; s.armed = false; s.mode = 'air'; s.vy = c.at === 'drop' ? f.vel.y : c.vy || 0; s.gesture = null;
  if (c.at === 'mount' || c.at === 'hang' || c.at === 'pull') { s.gesture = 'mantle'; s.u = c.at === 'mount' ? Math.min(1, c.t / CROSS.mount) : c.at === 'pull' ? Math.min(1, c.t / CROSS.pull) : 0; s.lip = c.lip; s.deck = c.on; s.reach = Math.max(0, c.on.world(...c.lip, _a).y - s.y); }
  else if (c.at === 'set') { s.mode = 'move'; s.vx = s.vz = 0; s.gesture = POISE; } else if (c.at === 'leap' && c.top) s.gesture = REACH;
  return true;
}
