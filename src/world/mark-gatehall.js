/* The Mark, piece 9: the gate’s hall and its weights (Session 4033); and the giant’s fight in it, which is piece 10 (Session 4036). What a piece is and what its row may hold: the head of world/mark-parts.js.
   Its ground: none: a zone of its own, `mark-gatehall`, one goes into by the doors at the head of the loch.
     mark-gatehall-plan.js     every number: read that first
     mark-gatehall-shell.js    what does not move: the walls, the roof, the walks, the way in, the stair in the wall, the fires
     mark-gatehall-weight.js   a weight on its chain (`Weight`), and what he holds (`Foot`)
     mark-gatehall-first.js    the first weight's lesson, and the bars on the stair
   He is the giant of actors/titan.js, told on the way in which hall he is in (`Him.stand`). What this hall tells whoever wants to know: `G.emit('titan-weight', n)` as the n-th weight comes to rest */
import { G } from '../game/ctx.js';
import { on } from './mark-plan.js';
import { ID, UP, MID, HALL, LOAD, WEIGHTS, WAY } from './mark-gatehall-plan.js';
import { shell } from './mark-gatehall-shell.js';
import { Weight, Foot } from './mark-gatehall-weight.js';
import { First, Bars, FLAG, PUSH, LANES } from './mark-gatehall-first.js';
import { FIRE_IN } from './mark-loch-stone.js';
import { Him, HERE as HIS } from '../actors/titan.js';
import { setFlag } from '../game/state.js';

const H = { group: null, foot: null, first: null, weights: [], bars: null, t: 0, warned: false };
function* build(g, zone) {
  const fires = yield* shell(g, zone); fires.forEach((f, i) => { if (i < 15) FIRE_IN.uFires.value[i].set(f.x, f.y + 1, f.z, 13 + f.r * 14); });
  H.group = g; H.foot = new Foot(g, zone); yield* H.foot.build(); yield;
  H.weights = []; for (const r of WEIGHTS) { const w = new Weight(r, g, zone); yield; yield* w.build(); w.deck.lay(); w.hang(H.foot.y); H.weights.push(w); yield; }
  H.bars = new Bars(g, zone); H.first = new First(H.weights[0], H.foot, H.bars, g); H.first.build(); yield;
  /* and every time the hall is shown again it is asked afresh how it was left (the room's own `raise` does nothing the second time) */
  const R = G.rooms[ID], raise = R.raise; H.fresh = true; R.raise = function () { raise.call(this); H.fresh = true; };
  return { spots: [], chests: [], fires, lamps: [], smokes: [], glows: [] };
}
/* the lamp in each weight's room lights that room's own stone, and goes where the weight goes: from across the hall it is lit windows (the shader's last three fires) */
const lamps = () => H.weights.forEach((w, i) => FIRE_IN.uFires.value[15 + i].set(w.row.x, w.y - 3.4, w.row.z, 13));
/* whoever comes in finds him here, and the weights as they were left */
function arrive() { H.first.reset(); H.warned = false; Him.stand({ zone: ID, group: H.group, floor: 0, load: H.foot.y }); Him.go(Him.t); }
function tick(p, real, room) {
  if (!room.out) return; if (H.fresh || HIS.zone !== ID) { H.fresh = false; arrive(); H.t = G.t; }
  const dt = Math.min(0.1, Math.max(0, G.t - H.t)); H.t = G.t; if (!(dt > 0)) return; H.first.step(dt, p); lamps(); H.bars.step(dt);
  /* before one steps off: the ledge says what a fall is */
  if (!H.warned && p.pos.z < 132 && p.pos.z > 104 && Math.abs(p.pos.y - UP) < 1.6) { H.warned = true; G.emit('note', 'The floor is seventy metres down. A fall kills. A glide does not.'); }
}
const [dx, dz] = on(1497.5, 0), [sx, sz] = on(1501.5, 0), [ox, oz] = on(1480, 0), OUT = Math.atan2(dx - ox, dz - oz);   /* one comes out looking down the loch */
const ROOM = {
  id: ID, name: 'The Hall of the Gate of Stone', within: 'Within the gate of stone', door: { x: dx, z: dz, y: 45, yaw: OUT }, spot: { x: sx, z: sz, r: 6 }, enter: 'Go in: the gate of stone', exit: 'Go out to the loch', street: 'The gate of stone',
  stand: [0, 141.6, 0, UP + WAY.up], leave: { x: 0, z: 143.8, r: 2 }, wake: [0, 137, 0, UP + WAY.up], air: 0, step: () => 'step_stone', roof: () => HALL.top, zone(Z) { Z.lookUp = () => -1.2; }, build, tick,
  light: ((L) => ({ day: L, night: L }))({ amb: [0.42, 0.5, 0.64], ambI: 0.66, gnd: [0.22, 0.17, 0.12], fog: [0.05, 0.062, 0.085], fogD: 0.0021, key: [1.0, 0.93, 0.82], keyI: 2.4, dir: [-0.36, 0.52, 0.78], rim: [0.3, 0.36, 0.46], fill: 0.6 }),
  plan: [[-HALL.x, HALL.z0, HALL.x, HALL.z1], [-WAY.half, HALL.z1, WAY.half, WAY.z1]], foes: () => [],
  jumps: () => ({}),
};
export const GATEHALL = {
  id: 'gatehall', order: 9, replaces: [], rooms: [ROOM],
  jumps: (kit) => { const get = () => { kit.blooded(); kit.glider(200); setFlag(FLAG, false); }; return {
    'mark-gatehall': { name: 'The hall of the gate of stone', what: 'just inside the great doors at the head of the loch, on a ledge seventy metres up: a hall two hundred metres long, and the giant with three faces who holds up the mountain in the middle of it, with three houses of stone hung on chains about him. The first of them, on your left hand, can be brought down', hour: 12, zone: ID, say: 'Go along the wall to the left, to the weight that hangs level with you.', at: [0, 139, 0], y: UP + WAY.up, setup: get },
    'mark-gatehall-load': { name: 'The gate of stone: the first weight', what: 'on the walk beside the first of the three hung weights, behind two blocks that stand in grooves. Walk at a block and it slides', hour: 12, zone: ID, say: 'Push both blocks on to the weight. Then stand on it.', at: [91.4, LANES[0], Math.PI / 2], y: UP, setup: get },
  }; },
};
void MID; void LOAD; void PUSH;
