/* global THREE */
// What a maul does to the ground (Session 4078; game/moves.js, `thump`). Michael, 29 Dec 2026: "we should have 2-handed axes and hammers/mauls."
// When its head comes down the ground answers: dust and a dull knock for a quick blow, and for the third and the held one a ring that is felt as well (`r` metres, from where the head is).
// The held blow's ring takes off their feet those it reaches (`bowl`, actors/bowled.js), a raised guard or none; a beast, or one who is too heavy to throw, is pushed back.
//   One thrown so is not thrown again for `KEEP` seconds: he is pushed. Without it a maul held three times over was a fight nobody else took part in.
//   A great fight's enemy (`unique`, `boss`) is never thrown, only struck.
// Fetched after the start (game/late-all.js): the player asks for it by `G.thump`, with a guard.
import { G, say } from './ctx.js';
import { Zones } from '../world/collide.js';
import { waterAt } from '../world/land.js';
import { blast } from './combat.js';
import { bowl, shoved } from '../actors/bowled.js';
import { clamp } from '../core/util.js';
import '../fx/thump-sounds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), rnd = (r) => (Math.random() * 2 - 1) * r;
export const THUMP = { keep: 6, out: 3.4, up: 3.6, lie: 1.1, shove: 3, earth: 0x6e6250 };
/* earth thrown up in a low skirt that goes outward */
function skirt(x, y, z, r, n) { const S = G.fx && G.fx.soft; if (!S) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(0.2), v = r * (1.1 + Math.random() * 0.7); S.emit(x + Math.cos(a) * 0.25, y + 0.08, z + Math.sin(a) * 0.25, Math.cos(a) * v, 0.5 + Math.random() * 0.8, Math.sin(a) * v, 0.5 + Math.random() * 0.4, 0.13, 0.27, 0.22, 0.16, 0.3, 0.8, 2.8, 0.8); } }
const SHOCK = (T) => ({ name: 'thump', dmg: T.dmg, post: T.post, ground: true, big: true, stop: 0.05, parry: false, unblockable: !!T.bowl });
G.thump = (p, a, T) => {
  if (!p.anim || !p.anim.blade || !p.anim.blade(_a, _b)) return; const y = Zones[p.zone].groundAt(_b.x, _b.z, p.pos.y + 0.7);
  if (Math.abs(y - p.pos.y) > 1.2) return;   /* off an edge: there is nothing there to strike */
  if (waterAt(_b.x, _b.z, p.pos.y) > y + 0.15) { G.fx?.splash?.(_b, 1); return; }
  _b.y = y; const r = T.r;
  skirt(_b.x, y, _b.z, r || 0.7, r ? Math.round(16 * r) : 10); say(r ? 'maul_ground' : 'maul_tap', _b, T.bowl ? 1 : 0.8); G.cam?.shake(T.bowl ? 0.5 : r ? 0.32 : 0.14);
  if (!r) return; const was = new Set(a.hit); G.emit('thump', p, _b, T);
  const near = G.foes.filter((f) => !f.dead && f.zone === p.zone && f.grounded && !f.iframe && (f.pos.x - _b.x) ** 2 + (f.pos.z - _b.z) ** 2 <= (r + f.radius) ** 2 && Math.abs(f.pos.y - y) < 1.6);
  /* whoever the head itself struck has had the blow, and is not struck again by the ground */
  const struck = new Set(near.filter((f) => !was.has(f))); if (struck.size) blast(p, _b.x, _b.z, r, SHOCK(T), { n: a.n, charge: a.charge, only: struck });
  if (T.bowl) for (const f of near) {
    if (f.dead || f.unique || f.boss || f.swept) continue; const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, k = 1 / clamp(f.mass || 1, 0.8, 2);
    if (G.t - (f.thrownAt ?? -99) > THUMP.keep && bowl(f, dx / l * THUMP.out * k, THUMP.up * k, dz / l * THUMP.out * k, THUMP.lie)) f.thrownAt = G.t; else shoved(f, dx / l, dz / l, THUMP.shove);
  }
};
