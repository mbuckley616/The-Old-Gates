/* global THREE */
/* Glowing metal burns the foot that stands on it (Session 3685; Michael's yes, 26 Dec 2026). One rule for every place, begun
   in the Furnace House (Session 3584) and carried out to the yard. What is drawn glowing says so as it is drawn, and nothing
   here lists a place: `coals` (ironhaven-hammers-kit.js) for each bed, `Hot.lay` (ironhaven-rooms-furnace-fire.js) for iron.
   A patch is a rectangle (or, with `r`, a disc) in a zone, with the height a foot has on it. What it does:
   - it spits a step before it is touched, and sparks go up from it while you are by;
   - the first touch hisses, steams, and hops you off it, onto the nearest ground that is cool, or nowhere if there is none;
   - then `HEAT.rate` a second while you stay, in beats. It leaves a fifth of anybody's health, always.
   An enemy takes the same. A jump clears it, a roll goes through it, a horse's shoes do not mind it. Townsfolk have no
   health to lose, and go round. It is harm with no blow in it, so it asks the challenge itself (game/challenge.js) */
import { G, say } from '../game/ctx.js';
import { theirs, yours } from '../game/challenge.js';
import { Zones } from './collide.js';

/* `rate`: health a second, a twentieth of what a new character has; `touch`: how long a foot is on it before it is felt;
   `first`: from the touch to the first harm; `again`: off it this long, and the next touch hops again */
export const HEAT = { rate: 5, beat: 0.5, touch: 0.05, first: 0.5, leaves: 0.2, again: 3, pad: 0.08, near: 0.75, reach: 2.4 };

/* p: { x, z, hx, hz, yaw, y } or { x, z, r, y }; y a height, or a function of the patch's own x and z */
export function hotPatch(zone, p) {
  if (!zone) return; const q = { c: Math.cos(p.yaw || 0), s: Math.sin(p.yaw || 0), hx: p.r, hz: p.r, ...p }, L = zone.hot || (zone.hot = Object.assign([], { box: [1e9, -1e9, 1e9, -1e9] })), b = L.box, e = Math.hypot(q.hx, q.hz) + 1;
  L.push(q); b[0] = Math.min(b[0], q.x - e); b[1] = Math.max(b[1], q.x + e); b[2] = Math.min(b[2], q.z - e); b[3] = Math.max(b[3], q.z + e);
}
/* the patch whose edge is within `pad` of a foot at (x, y, z), or null */
export function hotAt(zone, x, y, z, pad = HEAT.pad) {
  const L = zone && zone.hot; if (!L || x < L.box[0] || x > L.box[1] || z < L.box[2] || z > L.box[3]) return null;
  for (const q of L) {
    if (q.out > G.t) continue;   /* put out by water (game/gatecast.js; Session 3912) */
    const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > q.hx + q.hz + pad || Math.abs(dz) > q.hx + q.hz + pad) continue;
    const lx = dx * q.c - dz * q.s, lz = dx * q.s + dz * q.c; if (q.r ? Math.hypot(dx, dz) > q.r + pad : Math.abs(lx) > q.hx + pad || Math.abs(lz) > q.hz + pad) continue;
    const h = typeof q.y === 'function' ? q.y(lx, lz) : q.y; if (y > h - 0.3 && y < h + 0.24) return q;
  }
  return null;
}
/* the nearest ground a body can be on that is cool, by rings about it; the way it came from first */
function coolBy(o, zone) {
  const p = o.pos, v = Math.hypot(o.vel.x, o.vel.z), a0 = v > 0.3 ? Math.atan2(-o.vel.z, -o.vel.x) : Math.atan2(o.fz, o.fx) + Math.PI;
  for (let r = 0.4; r <= HEAT.reach; r += 0.2) for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = zone.groundAt(x, z, p.y + 0.2);
    if (y > p.y - 1.4 && y < p.y + 0.6 && !hotAt(zone, x, y, z, 0.16) && zone.clearAt(x, z, y, 0.36, null, o.radius)) return [x, z, r];
  }
  return null;
}
const R = (k) => (Math.random() - 0.5) * k;
function puff(o, n) {
  const F = G.fx, p = o.pos; if (!F) return; F.burst({ x: p.x, y: p.y + 0.1, z: p.z }, [1.6, 0.7, 0.16], n, 2.2, 0.06);
  for (let i = 0; i < n; i++) F.soft.emit(p.x + R(0.4), p.y + 0.08, p.z + R(0.4), R(0.7), 0.8 + Math.random() * 0.8, R(0.7), 0.7 + Math.random() * 0.5, 0.16, 0.8, 0.8, 0.82, 0.3, 0, 1.2, 0.9);
}
let on = new Map(), nearT = 0, last = null;
function foot(o, zone, dt, mine) {
  let s = on.get(o); const p = o.pos;
  /* the hop holds its pace over the way until the feet are down */
  if (s && s.hop) { if (o.grounded && s.hop.t > 0.06 || s.hop.t > 0.6 || o.dead || o.iframe) s.hop = null; else { s.hop.t += dt; o.vel.x = s.hop.x; o.vel.z = s.hop.z; return; } }
  if (o.dead || (mine && (!G.control || o.down || o.dying || o.mode === 'ride' || o.mode === 'rest'))) { on.delete(o); return; }
  const m = o.grounded && !o.iframe ? hotAt(zone, p.x, p.y, p.z) : null;
  if (!m) { if (s) { s.off += dt; s.t = 0; s.due = HEAT.first; if (s.off > HEAT.again) on.delete(o); } return; }
  if (!s) on.set(o, (s = { t: 0, off: 0, due: HEAT.first, hopped: false, hop: null })); s.off = 0; const t0 = s.t; s.t += dt;
  if (t0 === 0) { say('hot_foot', p, mine ? 0.9 : 0.6); puff(o, 6); }
  if (!s.hopped && s.t >= HEAT.touch) {
    s.hopped = true; const c = coolBy(o, zone);
    if (c) { const up = 2.6 + c[2] * 0.7, air = 2 * up / 24, k = 1.1 / air; o.vel.y = up; o.grounded = false; o.airT = 0; s.hop = { x: (c[0] - p.x) * k, z: (c[1] - p.z) * k, t: 0 }; if (mine) { G.cam?.shake(0.12); say('hurt', p, 0.5); } return; }
  }
  if (s.t < s.due) return; s.due += HEAT.beat; puff(o, 5); say('hot_foot', p, 0.5);
  const h = Math.min(o.hp - o.hpMax * HEAT.leaves, HEAT.rate * HEAT.beat * (mine || o.team === 'ally' ? theirs() : yours())); if (h <= 0) return;
  o.hp -= h; if (mine) { G.emit('playerHurt'); G.cam?.shake(0.08); } else { o.hpShown = G.t; if (G.fx) G.fx.number(new THREE.Vector3(p.x, p.y + 1.4, p.z), Math.max(1, Math.round(h)), 'hit dull'); }
}
export const HotGround = {
  update(dt) {
    const zone = Zones[G.zone], p = G.player; if (!(dt > 0) || !p) return; if (zone !== last) { last = zone; on = new Map(); } if (!zone || !zone.hot) return;
    foot(p, zone, dt, true); if (G.ally) foot(G.ally, zone, dt, false); for (const f of G.foes) if (f.zone === G.zone) foot(f, zone, dt, false);
    /* seen and heard before it is felt: sparks off what is near, and it spits as a foot comes to it */
    if (G.fx) for (const q of zone.hot) { if (q.out > G.t || Math.abs(q.x - p.pos.x) > 14 || Math.abs(q.z - p.pos.z) > 14 || Math.random() > dt * (0.5 + 1.6 * Math.min(3, q.hx * q.hz * 4))) continue; const a = R(2 * q.hx), b = R(2 * q.hz), y = typeof q.y === 'function' ? q.y(a, b) : q.y + (q.over || 0); G.fx.glow.emit(q.x + a * q.c + b * q.s, y + 0.06, q.z - a * q.s + b * q.c, R(0.3), 0.5 + Math.random() * 0.7, R(0.3), 0.8 + Math.random() * 0.6, 0.035, 1.3, 0.5, 0.1, 0.9, 0, 0.4, 0); }
    nearT -= dt; if (nearT <= 0 && p.mode !== 'ride' && hotAt(zone, p.pos.x, p.pos.y, p.pos.z, HEAT.near)) { nearT = 0.7 + Math.random() * 0.4; say('hot_near', p.pos, 0.6); }
  },
};
