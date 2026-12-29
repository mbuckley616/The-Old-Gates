/* global THREE */
// Stone's gift, The Ring (Session 4071; docs/design/gate-casts.md): standing stones come up in a circle, and for as long as they stand "who is in stays in; who is out stays out".
// It is a row of CASTS (game/gatecast.js, whose head is the contract), in a file of its own.
//
//   A BODY is held by the circle itself and not by the stones one sees (`Wall.push`, asked by `Zone.resolve` as `zone.ring`), so nobody slips out between two. It is held to the side
//     its middle was on as the stones came up. Mended, you and whoever fights beside you walk through: the stones go down before you and come up behind. Taken, nobody does.
//     What is very great (a body over `BIG` in radius) is not held: it would be stood in the middle of it.
//   A BLOW by hand does not cross it, from either side (`between`, asked by `strike`); what is cast or shot is told by where it flies.
//   A SHOT of an enemy's that comes to the stones falls there, and can be picked up. Yours goes through: the stone in its way goes down for it.
//   HOW TO SHUT OUT AND HOW TO SHUT IN: it comes up round you, until Arcana 50. From then on it comes up where the middle of the screen points, at most `away` metres off; round the
//     enemy you are locked on to; and about the two of you, if they are close.
//   Whoever cannot come at you for the stones waits for them, and does not give the fight up (`waits`).
//   `stands(x, z)` is for what a stone may hold up: a gate that falls on it stays there (world/gatecast-yard.js).
import { G, say } from './ctx.js';
import { Zones } from '../world/collide.js';
import { strike } from './combat.js';
import { bowl, shoved } from '../actors/bowled.js';
import { aimPoint } from '../actors/sightline.js';
import { isBig } from './cold.js';
import { targetOf } from '../actors/foes.js';
import { RingLooks } from '../fx/ringfx.js';
import { clamp, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), TAU = Math.PI * 2;
export const STONE = { n: 16, thick: 0.34 /* half through, as a body meets it */, high: 2.3, up: 0.4 /* seconds to come up */, BIG: 2.2, near: 5 /* an enemy this close is shut in with you */, out: 3.4 /* how far beyond it the stones fall */ };
const RISE = { name: 'ring', spell: true, dmg: 0.25, post: 2.2, big: true, stop: 0.04, unblockable: true }, FALL = { name: 'ring', spell: true, dmg: 0.9, post: 3, big: true, stop: 0.08, unblockable: true };
const alive = (f) => !f.dead && !f.gone && f.zone === G.zone && f.team === 'foe';
let L = null;   /* the one that stands */

const far = (p) => Math.hypot(p.x - L.x, p.z - L.z), out = (p) => far(p) > L.r;
/* who the stones go down for: mended, you and whoever fights beside you */
const lets = (p) => L.how !== 'take' && (p === G.player.pos || (G.ally && p === G.ally.pos));
const Wall = {
  push(p, r, feet, height) {
    if (!L || L.zone !== G.zone || r > STONE.BIG || lets(p)) return false; const i = at(p.x, p.z), y = L.ys[i]; if (y === null || feet > y + STONE.high || feet + height < y - 1) return false;
    const dx = p.x - L.x, dz = p.z - L.z, d = Math.hypot(dx, dz) || 1e-4, w = (STONE.thick + r) * smooth(0, STONE.up, L.t); if (Math.abs(d - L.r) >= w) return false;
    const to = d > L.r ? L.r + w : Math.max(0, L.r - w); p.x = L.x + dx / d * to; p.z = L.z + dz / d * to; return true;
  },
};
/* which stone stands at a bearing */
const at = (x, z) => { const a = Math.atan2(x - L.x, z - L.z); return ((Math.round(a / TAU * STONE.n) % STONE.n) + STONE.n) % STONE.n; };

/* where it comes up */
function where(q) {
  const p = G.player, t = p.target && alive(p.target) ? p.target : null; q.x = p.pos.x; q.z = p.pos.z; q.y = p.pos.y; if (!q.away) return;
  if (t && Math.hypot(t.pos.x - p.pos.x, t.pos.z - p.pos.z) < STONE.near) { q.x = (p.pos.x + t.pos.x) / 2; q.z = (p.pos.z + t.pos.z) / 2; }
  else { const m = t ? _a.copy(t.pos) : aimPoint(_a) || _a, dx = m.x - p.pos.x, dz = m.z - p.pos.z, d = Math.hypot(dx, dz) || 1, k = Math.min(d, q.away) / d; q.x += dx * k; q.z += dz * k; }
  /* on ground that goes with yours, and not behind a wall: as far along the way to it as that is so */
  const Z = Zones[p.zone], x = q.x, z = q.z; for (let k = 1; k >= 0; k -= 0.1) { q.x = p.pos.x + (x - p.pos.x) * k; q.z = p.pos.z + (z - p.pos.z) * k; q.y = Z.groundAt(q.x, q.z, p.pos.y + 1.6); if (Math.abs(q.y - p.pos.y) < 1.2 + 5 * k && Z.sight(p.pos.x, p.pos.y + 1.4, p.pos.z, q.x, q.y + 1.2, q.z)) break; }
}
/* thrown off their feet, outward from the middle of the stone that did it */
function thrown(f, kx, kz, v, lie) { if (bowl(f, kx * v * 0.6, 4, kz * v * 0.6, lie)) return; if (isBig(f)) { f.vel.x += kx * v / (f.mass || 1); f.vel.z += kz * v / (f.mass || 1); if (!f.boss && f.mode !== 'stagger') f.onStagger?.(1.4); } else shoved(f, kx, kz, v + 3); }
/* an enemy the stones keep from the one it wants: it waits, and the fight is not given up for it */
function waits() { for (const f of G.foes) { if (!alive(f) || f.ai !== 'fight') continue; const o = targetOf(f); if (o && o.pos && out(f.pos) !== out(o.pos)) { f.balk = 0; f.balked = false; f.whiffs = 0; } } }

export const RingCast = {
  get live() { return L; },
  /* the stones between two bodies: no hand reaches over them. One who is on the line itself is on neither side */
  between(a, b, def) {
    if (!L || L.zone !== a.zone || L.t < STONE.up * 0.6 || def.shot || def.spell || def.word || !a.pos || !b.pos || a.radius > STONE.BIG || b.radius > STONE.BIG) return false;
    const u = far(a.pos), v = far(b.pos); if ((u > L.r) === (v > L.r) || Math.abs(u - L.r) < 0.3 || Math.abs(v - L.r) < 0.3) return false; const y = L.ys[at(b.pos.x, b.pos.z)]; return y !== null && b.pos.y < y + STONE.high && a.pos.y < y + STONE.high;
  },
  /* the top of a stone that stands within `r` of a place, or null: what comes down on it is held there */
  stands(zone, x, z, r = 0.8) { if (!L || L.zone !== zone || L.t < STONE.up) return null; for (let i = 0; i < STONE.n; i++) { if (L.ys[i] === null) continue; const a = i / STONE.n * TAU; if (Math.hypot(L.x + Math.sin(a) * L.r - x, L.z + Math.cos(a) * L.r - z) < r) return L.ys[i] + STONE.high; } return null; },
};
G.ringcast = RingCast;

export const RING = {
  school: 'cloch', name: 'The Ring', gloss: 'fáinne', line: 'Standing stones rise in a circle. Who is in stays in, and who is out stays out.', cost: 30, wait: 30, secs: 10, r: 4, away: 0, look: true,
  steps: [
    [25, { secs: 12 }, 'It stands for 12 seconds.'],
    [50, { away: 12 }, 'You choose where it rises, up to 12 metres off: where you look, or round the enemy you are locked on to.', 'It rises where you look, up to 12 metres off, or round the enemy you are locked on to. One who is close is shut in with you.'],
    [75, { wait: 24, throws: true }, 'The stones throw down whoever stands where they rise. A shorter wait.', 'The stones throw down whoever stands where they rise.'],
    [100, { wait: 20, falls: true }, 'Press the key again, and the stones fall outward on everybody round them. A shorter wait.', 'Press the key again, and the stones fall outward on everybody round them.'],
  ],
  ways: { mend: 'You can walk through it, and so can whoever fights beside you.', take: 'Nobody can walk through it, and that includes you.' },
  facts: (q) => `${q.r * 2} metres wide, for ${q.secs} seconds. Then a wait of ${q.wait}. No blade reaches across it. Enemy arrows stop at it, and yours do not.`,
  /* both hands down to the ground, and up */
  move: { dur: 1.05, fire: 0.5, noHit: true, left: [-0.24, 0.5, -0.42], keys: [[0, 0.3, 1.0, -0.24, 0, 0.2, -1, 0, 0, 0], [0.3, 0.34, 0.72, -0.2, 0.1, 0.3, -0.95, 0, 0.46, 0.46], [0.5, 0.42, 1.3, -0.36, 0.1, 0.8, -0.5, 0, 0.1, 0.1], [0.76, 0.42, 1.36, -0.36, 0.1, 0.85, -0.5, 0, 0.04, 0.04], [1.05, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0]] },
  press: (l) => (l.falls ? 'again to throw it down' : 'again to end it'),
  begin(l) {
    where(l); L = l; l.deck = G.player.deck || null; if (l.deck) l.on = _a.set(l.x, l.y, l.z).clone().applyMatrix4(l.deck.inv); const Z = Zones[l.zone]; l.ys = []; l.down = new Float32Array(STONE.n); Z.ring = Wall;
    for (let i = 0; i < STONE.n; i++) { const a = i / STONE.n * TAU, x = l.x + Math.sin(a) * l.r, z = l.z + Math.cos(a) * l.r, y = Z.groundAt(x, z, l.y + 1.6); l.ys.push(Math.abs(y - l.y) < 3.2 ? y : null); }
    say('ring_rise', _a.set(l.x, l.y, l.z)); G.cam?.shake(0.3); RingLooks.begin(l);
    if (l.throws) { const p = G.player, n = ++p.swingN; for (const f of [...G.foes]) { if (!alive(f) || f.radius > STONE.BIG) continue; const d = far(f.pos); if (Math.abs(d - l.r) > STONE.thick + f.radius + 0.25 || Math.abs(f.pos.y - l.y) > 3) continue; const s = d > l.r ? 1 : -1, kx = (f.pos.x - l.x) / (d || 1) * s, kz = (f.pos.z - l.z) / (d || 1) * s; if (strike(p, f, RISE, { n, charge: 1 }, f.centre(new V3()), f.pos.x - kx, f.pos.z - kz) === 'hit' && !f.dead) thrown(f, kx, kz, s > 0 ? 5 : 2.5, 1.2); } }
  },
  tick(l, dt) {
    waits(); if (l.hits && l.t - l.fell > 0.32) { l.hits(); l.hits = null; }
    if (l.deck) { if (l.deck.on && l.deck.zone === l.zone) { _a.copy(l.on).applyMatrix4(l.deck.m); const y = _a.y - l.y; l.x = _a.x; l.y = _a.y; l.z = _a.z; for (let i = 0; i < STONE.n; i++) if (l.ys[i] !== null) l.ys[i] += y; } else l.deck = null; }   /* on a ship that goes somewhere, it goes with her */
    /* the stones that are in the way of one they let through go down, and come up behind them */
    const p = G.player, near = l.how === 'take' ? [] : [p, G.ally].filter((o) => o && !o.dead && o.zone === l.zone);
    for (let i = 0; i < STONE.n; i++) { const a = i / STONE.n * TAU, x = l.x + Math.sin(a) * l.r, z = l.z + Math.cos(a) * l.r; let to = 0; for (const o of near) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 1.35) to = 1; if ((l.shot || (l.shot = {}))[i] > G.t) to = 1; l.down[i] += clamp(to - l.down[i], -dt * 3, dt * 9); }
    RingLooks.update(l, dt);
  },
  /* a shot in flight: an enemy's is stopped at the stones; yours finds the stone in its way gone down */
  holds(l, s, dt) {
    if (l.t < STONE.up * 0.5) return false; const ax = s.p.x - l.x, az = s.p.z - l.z, bx = ax + s.v.x * dt, bz = az + s.v.z * dt, a = Math.hypot(ax, az) - l.r, b = Math.hypot(bx, bz) - l.r;
    if (s.att.team !== 'foe') { if (Math.abs(a) < 5) l.shot = { ...l.shot, [at(s.p.x + s.v.x * 0.03, s.p.z + s.v.z * 0.03)]: G.t + 0.25 }; return false; }
    if (a > 0 === b > 0) return false; const k = a / (a - b), y = s.p.y + s.v.y * dt * k, i = at(l.x + ax + (bx - ax) * k, l.z + az + (bz - az) * k); if (l.ys[i] === null || y > l.ys[i] + STONE.high || y < l.ys[i] - 0.3) return false;
    s.p.set(l.x + ax + (bx - ax) * k * 0.97, y, l.z + az + (bz - az) * k * 0.97); say('ring_hit', s.p); G.fx?.burst(s.p, [0.8, 0.76, 0.68], 8, 2, 0.05); s.v.set(s.v.x * -0.03, 0, s.v.z * -0.03); s.dropped = true; return true;
  },
  /* pressed again: at the last of Arcana it is thrown down outward, on whoever is round it */
  again(l) {
    if (!l.falls || l.fell) return !!l.fell; l.fell = l.t; l.secs = l.t + 0.55; const p = G.player, n = ++p.swingN; say('ring_fall', _a.set(l.x, l.y, l.z)); RingLooks.fall(l); Zones[l.zone].ring = null;
    l.hits = () => { if (p.dead) return; G.cam?.shake(0.6); for (const f of [...G.foes]) { if (!alive(f)) continue; const dx = f.pos.x - l.x, dz = f.pos.z - l.z, d = Math.hypot(dx, dz) || 1; if (d < l.r - 0.2 || d > l.r + STONE.out + f.radius || Math.abs(f.pos.y - l.y) > 3) continue; if (strike(p, f, FALL, { n, charge: 1 }, f.centre(new V3()), l.x, l.z) === 'hit' && !f.dead) thrown(f, dx / d, dz / d, 6, 1.6); } };
    return true;
  },
  end(l) { const Z = Zones[l.zone]; if (Z && Z.ring === Wall) Z.ring = null; L = null; if (!l.fell) say('ring_sink', _a.set(l.x, l.y, l.z)); RingLooks.end(l); },
};
