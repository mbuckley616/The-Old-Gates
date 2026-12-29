/* global THREE */
/* THE SEAL OF THE GATE OF STONE (Session 4036; docs/design/the-seal.md: "Yes, all six. Each with its own element."). It stands under the north wall of the giant's hall, behind him, and is there to be seen, jammed, from
   the first look over the ledge; he has to be beaten before it can be touched. What is done at it, and the moment, are game/sealmoment.js; this is where it stands, and `STONE`, the kit that makes the moment stone's.
     the wheel  free, it does not swing. A ring at a time it turns a notch, drops, and locks, and the floor rings with it
     the end    is his (actors/titan-fight.js, `ends`). Mended, he goes back to the place he tore himself out of and takes the mountain up again.
                Taken, his writing goes out and the mountain comes down over him; and from the loch the peak is seen to sink
   The gate's spell is The Ring (game/ringcast.js; Session 4071), given by the moment itself as at the other two seals. Nothing stands here to try it on */
import { G, say } from '../game/ctx.js';
import { Sealing, views, SPLITS, FRONT } from '../game/sealmoment.js';
import { GATES, gateOf } from '../game/sealgates.js';
import { Zones } from './collide.js';
import { GLOW } from './glow.js';
import { makeSeal } from './gateseal.js';
import { FIRE_IN } from './mark-loch-stone.js';
import { ID, HALL as ROOM } from './mark-gatehall-plan.js';
import { on } from './mark-plan.js';
import { drop, SUNK } from './mark-sunk.js';

export const AT = { x: 0, z: -92, floor: 0, foot: 0, heart: 15, hand: 1.42, r: 7.1, stand: 1.28 }, L = GLOW.stone;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); }, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const D = Math.PI / 180, NOTCH = 30 * D, EVERY = 2.1, FALL = 0.34;
/* a ring at a time: it turns a notch, falling, and is brought up short. `lock[i]` is how many notches each has gone, `t` how far into this one */
const lock = { n: [0, 0, 0, 0], i: 0, t: 0 };
function turning(seal, dt) {
  const s = seal.s, f = s.free; if (s.reset || f < 0.02) { lock.t = 0; if (s.reset) lock.n = [1, 2, 3, 5]; }
  if (f > 0.5) { const was = lock.t; lock.t += dt * (1 + 1.6 * clamp(s.lit)); if (was < FALL && lock.t >= FALL) { say('giant_slam', { x: 0, y: 8, z: AT.z }, 0.16 + 0.3 * clamp(s.lit)); if (G.cam && G.player && Math.hypot(G.player.pos.x, G.player.pos.z - AT.z) < 30) G.cam.shake(0.05 + 0.1 * clamp(s.lit)); } if (lock.t > EVERY) { lock.t = 0; lock.n[lock.i]++; lock.i = (lock.i + 1) % 4; } }
  seal.rings.forEach((m, i) => { const k = i === lock.i ? Math.min(1, lock.t / FALL) ** 2 : 0, sign = i % 2 ? -1 : 1; m.rotation.z += sign * (lock.n[i] + k) * NOTCH * ramp(f, 0, 1); m.position.y -= 0.1 * f * k * (i === lock.i ? Math.exp(-(lock.t - FALL) * 5) : 0) * (lock.t > FALL ? 1 : 0); m.updateMatrix(); });
}
let hall = null; export const seat = (g) => { hall = g; };   /* the hall, as it is built */
export const Seal = makeSeal(AT, { id: 'stone', light: L, ink: [0x76746f, 0xb7b1a4], bed: 0x33353b, swing: 0, zone: () => Zones[ID], group: () => hall, tick: turning });

/* the hall's own fires, which go out as the place goes still, and come back one after another from the seal outward */
let had = null;
function fires(k, r) { const F = FIRE_IN.uFires.value; if (!had) had = F.map((v) => v.w); for (let i = 0; i < 15; i++) { const d = Math.hypot(F[i].x, F[i].z - AT.z); F[i].w = Math.max(0.01, had[i] * Math.max(k, ramp(r, d - 4, d + 14))); } }
function lights() { if (!had) return; FIRE_IN.uFires.value.forEach((v, i) => { if (i < 15) v.w = had[i]; }); had = null; }

const HALL = { why: 'the hall, and him lying in it', at: (k) => [[-44 + 4 * k, 58 + 2 * k, 104], [2, 12, -34], 66] };
const [ex, ez] = on(720, -96), [px, pz] = on(1830, 40);
export const LAND = { zone: 'mark', why: 'the loch, and the mountain at the head of it', at: (k) => [[ex, 16 + 2 * k, ez], [px, 330, pz], 52] };
/* at him. Mended, from the side of the doors, where his face is, with the wheel lit behind him; taken, from there too, and high enough for wherever in the hall he fell */
const HIM = { why: 'him: what you did, done', at: (k, o) => (o.how === 'mend' ? [[-30 + 3 * k, 78 - 3 * k, 116], [0, 62 + 8 * k, 0], 70] : [[-36 + 3 * k, 62 - 2 * k, 112], [2, 16, -10], 64]) };
const cuts = views(AT, HALL, LAND); for (const how of ['mend', 'take']) cuts[how] = cuts[how].map((c) => (c.id === 'answer' ? { ...c, ...HIM } : c));
/* when his end is begun, so that it is seen: mended, he stirs as the front of light reaches him, and puts up his hands and takes the rock with the view on him; taken, the rock is coming down as the view goes to him, and is still before it leaves */
const BEGINS = { mend: 10.2, take: 12.6 };

export const STONE = {
  gate: GATES.cloch, at: AT, seal: Seal, light: L, pitch: -0.32 /* (and the view is given back looking up at him) */, cuts, land: LAND, lies: 'mark', tries: { live: false, build() {}, on() {}, tick() {} }, say: { hall: 'giant_slam', haul: 'seal_haul', free: 'giant_slam' }, begun: null,
  off() { lights(); this.begun = null; },
  rest(how, m, t) { if (m > 0 || t > 0) fires(1 - 0.75 * t, -99); else lights(); },
  hall(o, t, mend, dt, out) {
    if (o.cut !== 'land') fires(1 - out, mend ? (t < FRONT ? -99 : 26 * (t - FRONT)) : t > SPLITS + 1 ? 40 * (t - SPLITS - 1) : -99);
    if (this.begun !== o && t >= BEGINS[o.how]) { this.begun = o; if (G.titanFight) G.titanFight.ends(o.how); }
    if (!mend && o.cut === 'land') { const k = ramp(t, 22.8, 25.8); drop(k); if (G.fx && k > 0.02 && k < 0.98) for (let i = 0; i < 2; i++) { const a = rnd(Math.PI), r = 60 + Math.random() * 190; G.fx.soft.emit(SUNK.x + Math.sin(a) * r, 330 + Math.random() * 90 - SUNK.by * k * 0.5, SUNK.z + Math.cos(a) * r, Math.sin(a) * 14, 6 + rnd(4), Math.cos(a) * 14, 3.6, 22 + Math.random() * 26, 0.86, 0.89, 0.95, 0.34, 0, 0.5); } } else if (mend && o.was === 'take') drop(0);
  },
  moved() {},
  /* stone answers as a beat in the floor: one ring of dust goes out over it */
  front(t, mend, n, F) { if (t < FRONT || t > 13.2) return; const r = 26 * (t - FRONT); for (let i = n(mend ? 900 : 420); i--;) { const a = rnd(Math.PI), x = Math.sin(a) * r, z = AT.z + Math.cos(a) * r; if (z < ROOM.z0 || z > ROOM.z1 || Math.abs(x) > ROOM.x) continue; F.soft.emit(x, 0.3, z, Math.sin(a) * 6, 2 + Math.random() * 3.5, Math.cos(a) * 6, 1.5, 0.5 + Math.random() * 0.9, 0.5, 0.47, 0.42, 0.4, 3, 0.5); if (mend && i % 4 === 0) F.glow.emit(x, 0.4, z, 0, 3 + Math.random() * 3, 0, 1.2, 0.09, L[0], L[1], L[2], 1, 2, 0.3); } },
  freed(t, n, F) { for (let i = n(260 * ramp(t, SPLITS + 1, SPLITS + 1.6) * (1 - ramp(t, 22, 24))); i--;) { const x = rnd(7.5); F.soft.emit(x, Math.random() * 1.2, AT.z + rnd(1.5), x * 0.4, 0.6 + Math.random() * 1.6, 1 + Math.random() * 3, 1.8, 0.4 + Math.random() * 0.7, 0.5, 0.48, 0.44, 0.34, 1, 0.8); } },
};
Sealing.kits[ID] = STONE;
/* how he is found by one who comes in, or has the hall shown again in the middle of the moment: as he was, until his end has begun */
export const found = () => { const o = Sealing.scene; return (o && Sealing.gate === GATES.cloch && o.t < BEGINS[o.how] ? o.was : gateOf('cloch')) || 'lies'; };
