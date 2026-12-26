// Who is at the round tower and at the old theatre (Session 3653; backlog 1.14, owed since Sessions 3637 and 3639):
// enemies the game already has, and each place played in its own way.
//   the round tower: three outlaws who keep it as a lookout. One with a bow stands on the last landing, twenty metres up in
//     the breach, and has the whole meadow under him. Under the wall he has no line, and the way to him is the stair
//     inside. The other two stand at the foot, and cannot follow anyone up the fallen stones to the door.
//   the old theatre: an audience. Five of the Uncleared kneel here and there in the tiers with their faces to the
//     stage. Whoever steps out on it on their feet is seen by the house, and it comes down to them, one after another.
//     Gone round by the wing and crouched, each can be come up on from the side it does not look to.
// The rows are the vale's (`stageFoes`, called in actors/foes.js, `table`), and the same at every hour. Every place and
// number is a first guess.
import { Zones } from './collide.js';
import { band } from '../actors/band.js';
import { TOWER, towerAt, towerTreads, towerBase } from './roundtower.js';
import { THEATRE, theatreAt, theatreBase, rowTop, rowsIn } from './theatre.js';
import { WORN, place } from './valefour.js';


/* the tower's three: `bow`, how far round from the breach's middle he stands and how far
   out from the tower's: on the broken wall's own lip, for from a step inside it the lip hid the meadow from him; `foot`, the
   two below as a bearing (from the door's) and a distance; `sight`, how far he sees, and how far they do */
export const LOOKOUT = { bow: [0.12, 2.75], hp: 64, foot: [[-0.5, 8, 'sword'], [0.62, 9.5, 'axe']], sight: [18, 11] };
/* the theatre's five: each a bearing about the round floor's middle (0 is up the slope, minus is north) and a row, from 0;
   the first carries what one who leads does. `hp`, `power`: between the ring fort's dead (23, 10) and the gate's (62, 11).
   `sight`: from the middle of the tiers to the stage and a step beyond it */
export const HOUSE = { seats: [[0.12, 1], [-0.62, 3], [0.5, 4], [-0.2, 6], [0.72, 1]], hp: 34, power: 10, sight: 17, stage: [-3.5, 0] };

band('roundtower', { zone: 'vale', at: [TOWER.x, TOWER.z], far: 55, horn: null });
/* nobody in the house can come at one who is up on the stage wall, or out over the slab: they let them go */
band('theatre', { zone: 'vale', at: [THEATRE.x, THEATRE.z], far: 48, horn: null, gap: 1.1,
  lost: (p) => Math.hypot(p.pos.x - THEATRE.x, p.pos.z - THEATRE.z) < 30 && p.grounded && p.pos.y > theatreBase() + 4.75 });

const seat = ([th, k]) => { const r = THEATRE.r0 + (k + 0.5) * THEATRE.row; return theatreAt(Math.cos(th) * r, Math.sin(th) * r); };
export function stageFoes() {
  const T = [], A = LOOKOUT, top = towerBase() + towerTreads().at(-1).y;
  { const [x, z] = towerAt(TOWER.a0 + A.bow[0], A.bow[1]); T.push({ id: 'roundtower:0', kind: 'archer', x, z, y: Zones.vale.groundAt(x, z, top + 0.6), yaw: Math.atan2(-Math.cos(TOWER.a0), -Math.sin(TOWER.a0)), sight: A.sight[0], hp: A.hp, stay: true, post: true, band: 'roundtower' }); }
  A.foot.forEach(([a, r, weapon], i) => { const [x, z] = towerAt(TOWER.a0 + a, r); T.push({ id: 'roundtower:' + (i + 1), kind: 'bandit', x, z, yaw: Math.atan2(-(x - TOWER.x), -(z - TOWER.z)), shield: !i, weapon, sight: A.sight[1], lead: !i, stay: true, band: 'roundtower' }); });
  const F = theatreBase(), [sx, sz] = theatreAt(...HOUSE.stage);
  HOUSE.seats.forEach((q, i) => { const [x, z] = seat(q); T.push({ id: 'theatre:' + i, kind: 'dead', family: 'grave', x, z, y: F + rowTop(q[1]), yaw: Math.atan2(-(sx - x), -(sz - z)), hp: HOUSE.hp, power: HOUSE.power, glow: WORN.glow, sight: HOUSE.sight, lead: !i, stay: true, band: 'theatre' }); });
  return T;
}

/* the way about the theatre for one with stone between it and its mark (world/valefour.js, `via`): the round floor, the
   step, the stage, and the tiers in five lines up from the floor */
place('theatre', { x: THEATRE.x, z: THEATRE.z, r: 27, at: () => {
  const F = theatreBase(), P = THEATRE, o = [], put = (u, v, y) => { const [x, z] = theatreAt(u, v); o.push([x, z, F + y]); };
  for (const [u, v] of [[0.4, 0], [0.4, -5], [0.4, 5], [4.5, 0], [3.5, -4.5], [3.5, 4.5]]) put(u, v, 0);
  put(P.stage.u1 + 0.4, 0, P.stage.h / 2);
  for (const v of [-12, -6, 0, 6, 12]) put(-2.6, v, P.stage.h);
  for (const th of [-1.4, -0.95, -0.45, 0.05, 0.5, 0.8]) for (const k of [0, 3, 6, 9]) { const s = Math.floor((th + Math.PI / 2) / Math.PI * P.sectors); if (k >= rowsIn(s)) continue; const [x, z] = seat([th, k]); o.push([x, z, F + rowTop(k)]); }
  return o;
} });
