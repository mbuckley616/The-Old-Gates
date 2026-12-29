/* global THREE */
// Cast off, with the missing crews still after you (Session 4075; Michael, 29 Dec 2026: "Only complaint is that they all disappeared the moment detached all ropes and grabbed the wheel. I think that should
// stop the spawning, but whoever is left should still continue pursuing you").
//   The last rope off her, or her own way on her, ends the calling of new ones and nothing else (`Tie.off`, world/fogtie.js). From then on:
//     aboard you   they come on, along your deck and to the wheel. Hands on you there take you from it, and she sails on by herself with the sail she has. One who reels by her rail goes over it
//     beside you   they leap while the gap is one a body leaps; sometimes one tries what is too wide, and falls short; the rest go to their rail and stand looking at you
//     in the water they come to her side and reach for it, and slide off along it as she gathers way; one low on her side loses his hold
//   Nobody is taken away before your eyes: `away` asks that. The fog goes with her for as long as one of them is aboard. When none is and none can come, that is the end of it: a last stroke of
// the bell, not a sound after it, and the fog opens on all of them, at their rails.
import { G, say } from '../game/ctx.js';
import { unseen, STAND } from './fogstare.js';
import { hands } from './foggrab.js';
import { crawl, hop } from './fogcrawl.js';
import { SHIP } from './ship.js';
import { clamp, damp, dampAngle, smooth } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3();
/* First guesses. `way`: metres a second at which a hand no longer holds her side; `reach`: how wide a gap one may still try and fall short of, `least` and `most`; `dares`: how many in ten do; `paw`: seconds he keeps a hand on her;
   `slip`: how far up her side, of the whole of it, he still loses it; `gap`: metres of water between her and the nearest of their ships before it can be over; `far`: metres astern, and he gives up; `bell`: seconds from stroke to stroke;
   `open`: how thick the fog is once it has opened, and for how many seconds */
export const CAST = { way: 1.1, reach: { least: 3.4, most: 6 }, dares: 0.4, paw: 1.7, slip: 0.6, gap: 6, far: 26, bell: 7.5, open: [0.014, 16], over: 0.75 };

const ship = () => (G.sail && G.sail.on ? G.sail : null);
/* the place on your ship's planks over against him: straight across, as near as may be */
export function across(f, v) { const s = ship(), D = s.ship.deck, l = D.local(f.pos, _a), z = clamp(l.z, -11, 11.4), y = D.body.groundAt(0, z, 5); return D.world(Math.sign(l.x) * 0.9, y > -5 ? y : 2, z, v); }
/* metres of water from her sides to the nearest hull of theirs */
export function water(fog) {
  const s = ship(); if (!s) return 0; const D = s.ship.deck, out = D.out; let m = 99; void out;
  for (const q of fog.ships) { const H = q.row.hull; for (let z = -13; z <= 13; z += 2) for (const x of [-2.8, 0, 2.8]) { const w = D.world(x, 0, z, _a); if (q.d.far(w.x, w.z)) continue; const l = q.d.local(w, _b), o = H.out(l.x, l.z); if (o < m) m = o; } } return m;
}
/* out of the picture, or lost in the fog as thick as it is now: only there is anybody taken away */
export const away = (f) => { const k = G.fog ? G.fog.thick : 0.08; return unseen(f.pos.x, f.pos.y, f.pos.z, 1.3, k > 0.06 ? 40 : k > 0.04 ? 60 : 160); };

/* one on another ship's planks, you on your own and she is loose. True when it is seen to */
export function beside(f, dt, p, S) {
  const s = ship(); if (!s || p.deck !== s.ship.deck || S.deck === s.ship.deck) return false; const T = across(f, _c), out = S.out, D = S.deck, dx = T.x - f.pos.x, dz = T.z - f.pos.z, l = Math.hypot(dx, dz) || 1; let g = 0;
  if (l < 14 && G.t > (f.crT || 0)) {
    f.crT = G.t + 0.3 + (f.stareN % 5) * 0.06; f.slide = false; const j = hop(f.pos, T); if (j) { crawl(f, j, D); return true; }
    /* too wide to be leapt: he is at his own rail, and goes all the same, or not. Once he has thought about it he does not again */
    const a = D.local(f.pos, _a), o = out(a.x, a.z); if (o > -1.1 && f.dared === undefined) { g = 0; const M = s.ship.deck; for (; g < 8; g += 0.2) { const q = M.local(_d.set(f.pos.x + dx / l * g, f.pos.y, f.pos.z + dz / l * g), _d); if (M.out(q.x, q.z) < 0.1) break; } if (g > CAST.reach.least && g < CAST.reach.most) { f.dared = f.dice() < CAST.dares; if (f.dared) { short(f, D, dx / l, dz / l, Math.min(g - 0.55, 4.3)); return true; } } }
  }
  const q = S.rail(T, f, _a), x = q.x - f.pos.x, z = q.z - f.pos.z, r = Math.hypot(x, z); if (l > 14 && s.v < CAST.way) return false; /* (further back, they come over their own ships as they always did) */
  if (r > 0.6) { const b = D.local(q, _b), w = D.way.work() && D.way.to(f, b.x, b.y, b.z, _d); f.steer(w ? w.x : q.x, w ? w.z : q.z, l < 14 ? f.k.run : f.k.walk, dt); } else { f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); f.yaw = dampAngle(f.yaw, f.yawTo(p), 4, dt); f.doing = STAND(f); } return true;
}
/* and it was too far: off the rail, up, and down between the two of them */
function short(f, D, ux, uz, g) {
  const P = [{ x: f.pos.x, y: f.pos.y, z: f.pos.z, k: 'flat' }, { x: f.pos.x + ux * g, y: -0.9, z: f.pos.z + uz * g, k: 'leap', arc: 1.1 + f.pos.y * 0.4, nx: ux, nz: uz }]; P.leap = true; P.sea = true; P.high = 0; P.secs = 1; crawl(f, P, D); f.to = null; f.fell = true;
}

/* you are at her wheel, and it stands between you: round it, by the side he is on, and at you from there. True while he is on his way */
export function atHelm(f, dt, p) {
  const s = ship(); if (!s || f.on.id !== 'mine' || f.hands || !f.grounded || f.slide || p.deck !== s.ship.deck) return false; const D = s.ship.deck, h = SHIP.helm[2], q = D.local(p.pos, _a); if (!s.helm && (q.z < h || q.z > h + 1.8 || Math.abs(q.x) > 0.8 || q.y < SHIP.quarter - 0.6)) return false;
  const l = D.local(f.pos, _a), x = l.x, z = l.z; if (Math.abs(l.y - SHIP.quarter) > 0.6 || z < h - 2.6 || Math.abs(x) > 2.6) return false; if (z > h + 0.2) { hands(f, dt, p); return true; }   /* (beside you there is no way to be thought about: one thought of it for ever, a stride off) */
  const e = f.hside || (f.hside = Math.abs(x) > 0.4 ? Math.sign(x) : f.stareN % 2 ? 1 : -1), side = x * e < 1.1, w = D.world(e * 1.5, l.y, side ? z : h + 0.7, _b); f.steer(w.x, w.z, f.k.fight, dt); return true;   /* (out to the side first: between the wheel and the compass's stand there is no other way) */
}

/* ---- at her side in the water, with way on her. His hand is on her planks; she goes on under it */
export function slips(f) { const s = ship(); return !!s && f.wayP && f.wayP.deck === s.ship.deck && Math.abs(s.v) > CAST.way; }
/* and she need not pass where he meant to climb: any of her side that goes by him will do */
export function nigh(f) { if (!slips(f) || f.pos.y < -3.6) return false; const D = ship().ship.deck, l = D.local(f.pos, _a); if (Math.abs(l.z) > 11) return false; const o = D.out(l.x, l.z); return o > -0.6 && o < 1.8; }
export function paws(f) { f.hands = 'paw'; f.pw = 0; f.act = null; f.homeDeck = f.deck = null; const s = ship(), l = s.ship.deck.local(f.pos, _a); f.pz = l.z; f.ps = Math.sign(l.x) || 1; f.px = l.x; f.py = f.pos.y; say('fog_hand', f.pos, 0.9); }
/* false when she is gone from under his hand */
export function pawing(f, dt) {
  const s = ship(); if (!s) return false; f.pw += dt; const u = f.pw / CAST.paw, D = s.ship.deck, k = smooth(0.25, 1, u); f.pz += s.v * k * dt; f.py = damp(f.py, -1.02, 4, dt); const side = f.on && f.wayP.inset ? f.wayP.inset(f.pz, 0.4) : 0, w = Math.abs(D.out(0, f.pz)) ; void w;
  const y = f.py; let x = Math.abs(f.px); for (let i = 0; i < 40 && D.out(f.ps * x, clamp(f.pz, -13, 13)) < 0.34 - side * 0.5; i++) x += 0.1; f.px = f.ps * damp(Math.abs(f.px), x, 6, dt); D.world(f.px, y, f.pz, _b); f.pos.x = _b.x; f.pos.z = _b.z; f.pos.y = y + 0.05 * Math.sin(G.t * 5 + f.stareN); D.world(0, y, f.pz, _a);
  f.vel.set(s.fx * s.v * (1 - k), 0, s.fz * s.v * (1 - k)); f.yaw = dampAngle(f.yaw, Math.atan2(f.pos.x - _a.x, f.pos.z - _a.z), 9, dt); if ((f.knockT = (f.knockT || 0) - dt) <= 0) { f.knockT = 0.45; say('fog_hand', f.pos, 0.7); } return u < 1 && f.pz < 13.6;
}
/* both hands up her side, one over the other, and finding nothing */
export const PAW = (f) => f.pawp || (f.pawp = (P, t) => { const a = Math.sin(t * 7.5), k = smooth(0.5, 1, (f.pw || 0) / CAST.paw); P.rw = P.lw = 1; P.rh.set(0.2, 1.75 + 0.14 * a - 0.3 * k, -0.44); P.lh.set(-0.2, 1.75 - 0.14 * a - 0.2 * k, -0.44); P.rd.set(0, 0.8, -0.6); P.head = -0.35; P.lean = 0.12; });

/* ---- one who reels at your rail goes over it. True if he has */
export function tossed(f) {
  const s = ship(); if (!s || f.on.id !== 'mine' || f.dead || (f.mode !== 'stagger' && f.mode !== 'hurt') || f.hands && f.hands !== 'reach') return false; const D = s.ship.deck, l = D.local(f.pos, _a); if (D.inside && D.inside(l.x, l.y + 0.1, l.z)) return false; const o = f.on.out(l.x, l.z); if (o < -CAST.over) return false;
  /* which way is out here, and does he go that way */
  const e = 0.2, gx = f.on.out(l.x + e, l.z) - f.on.out(l.x - e, l.z), gz = f.on.out(l.x, l.z + e) - f.on.out(l.x, l.z - e), n = Math.hypot(gx, gz) || 1, a = D.world(l.x, l.y, l.z, _b), b = D.world(l.x + gx / n, l.y, l.z + gz / n, _c), x = b.x - a.x, z = b.z - a.z, v = (f.vel.x - s.fx * 0) * x + (f.vel.z - s.fz * 0) * z; if (v < 0.9) return false;
  f.hands = 'fall'; f.mode = 'move'; f.act = null; f.homeDeck = f.deck = null; f.grounded = false; f.vel.set(x * 2.6 + s.fx * s.v * 0.7, 3.4, z * 2.6 + s.fz * s.v * 0.7); f.way = null; f.tossT = G.t; G.fog.tie.count2.over++; say('fog_sigh', f.pos, 1); say('fog_heave', f.pos, 0.8); return true;
}
