/* The hall of the gate of stone (Session 4033): who is in it, and where one rests. Trolls on the floor (actors/troll.js); gargoyles asleep in the wall's niches between one weight and the next (actors/gargoyle.js), each in a court of its own;
   a fire at the foot of the north stair, before the third weight; and a chest under the walk the third hangs by. None of them once the mountain is off his hands: the hall is his then */
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { addPoint } from '../game/rest.js';
import { COURTS } from '../actors/gargoyle.js';
import { targetOf } from '../actors/foes.js';
import { clamp } from '../core/util.js';
import { Hew, KINDS, hewn } from './mark-loch-stone.js';
import { HERE as AT, INK } from './mark-gatehall-shell.js';
import { ID, MID, NORTH, REST, FLAG3 } from './mark-gatehall-plan.js';
import { giantRow, GIANT } from './mark-gatehall-fight.js';

const H = 1.5, E = -Math.PI / 2, W = Math.PI / 2, SO = Math.PI, PRE = 'mark:gatehall:garg:';
/* `way`: x and z it keeps to while it fights. One by the head of the bridge, one before the second weight, one on the walk by the third */
const SLEEP = [
  { id: PRE + 0, x: 93.6, z: 86, y: MID, yaw: W, hp: 170, way: [81, 95, 72, 105] },
  { id: PRE + 1, x: -93.6, z: 84, y: MID, yaw: E, hp: 180, way: [-95, -81, 52, 105] },
  { id: PRE + 2, x: 78, z: -97.4, y: NORTH, yaw: SO, hp: 190, way: [32, 84, -98.6, -86] },
];
const WAKE = { walk: 4.4, run: 8, creep: 1.1, noise: 11 };
for (const q of SLEEP) {
  let y = q.y; const w = q.way;
  COURTS[q.id] = {
    top: q.y, pillars: [], show() {}, mend() { y = q.y; }, seat: { x: q.x, y: q.y + H, z: q.z, out: [-Math.sin(q.yaw) * 2.2, -Math.cos(q.yaw) * 2.2] },
    gg: { ring: 5.5, alt: 4.6, arena: 16, push: 6 /* (there is an edge) */, leash: 40, spent: 1.7, spent2: 1.4 },
    keep(x, z, o) { o.x = clamp(x, w[0], w[1]); o.z = clamp(z, w[2], w[3]); return o; },
    low(f) { const t = targetOf(f); if (t && t.grounded && Math.abs(t.pos.y - q.y) < 3) y = t.pos.y; return y; },
    lost: (f, t) => Math.abs(t.pos.y - q.y) > 9,
    hold(p) { p.x = clamp(p.x, w[0] - 6, w[1] + (q.x > 90 ? 0 : 6)); p.z = clamp(p.z, w[2] - 2, w[3] + 6); },
    wakes(f, t) { if (Math.abs(t.pos.y - q.y) > 3) return false; const d = Math.hypot(t.pos.x - q.x, t.pos.z - q.z), v = Math.hypot(t.vel.x, t.vel.z), hit = t.act && t.hitting && t.hitting() && t.act.hit && t.act.hit.size; return d < (hit ? WAKE.noise : t.sneak ? WAKE.creep : v > 6.3 ? WAKE.run : WAKE.walk); },
  };
}
export const who = () => (flag(FLAG3) ? giantRow() : [
  ...SLEEP.map((q) => ({ id: q.id, kind: 'gargoyle', x: q.x, z: q.z, y: q.y, yaw: q.yaw, hp: q.hp, power: 13 })),
  { id: 'mark:gatehall:troll:0', kind: 'troll', x: -84, z: 20, y: 0, yaw: SO }, { id: 'mark:gatehall:troll:1', kind: 'troll', x: 76, z: -91, y: 0, yaw: W },
].map((r) => ({ ...r, zone: ID })));
/* and as the mountain leaves his hands, whoever is still about in it and is not at you is gone */
export function clear() { const p = G.player; for (const f of [...G.foes]) if (f.zone === ID && !f.dead && f.id !== GIANT /* (he is made a moment before this is asked) */ && f.dist(p) > 25) { f.release(); f.dispose(); for (const l of [G.foes, G.actors]) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); } } }
export const CHEST = { id: 'mark:gatehall:chest', x: 86, z: -90, y: 0, yaw: W, reach: 3 };

/* the fire, and where one wakes who fell anywhere in the hall after resting at it */
export const FIRE = 'mark-gatehall-fire', WOKEN = [REST.x + 2.1, REST.z + 1.2, Math.atan2(2.1, 1.2), 0], SPOT = { id: 'mark-gatehall-fire', x: REST.x, z: REST.z, y: 0, r: 3, label: 'Rest by the fire', act: 'rest', arg: FIRE };
export const giveRest = () => addPoint(FIRE, { region: 'mark', zone: ID, kind: 'fire', name: 'The Fire under the Mountain', travel: false, cost: 0, seat: 1.75, back: false, at: () => REST, wake: WOKEN.slice(0, 3) });
export const rested = () => S.w.restAt === FIRE;
/* the plinths they sit on */
export function plinths(g, zone) { const T = new Hew(4433); T.in(AT); for (const q of SLEEP) { T.ink(INK.band, KINDS.cut); T.block(q.x - 1.05, q.x + 1.05, q.y, q.y + H, q.z - 1.05, q.z + 1.05, 0.12); zone.box(q.x, q.z, 1.05, 1.05, 0, q.y - 0.2, q.y + H - 0.05); zone.floor(q.x, q.z, 1.05, 1.05, 0, q.y + H, true); } g.add(T.mesh('mark:gatehall:plinths', hewn(true))); }
