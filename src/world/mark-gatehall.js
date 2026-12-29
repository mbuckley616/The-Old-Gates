/* The Mark, piece 9: the gate’s hall and its weights (Session 4033); and the giant’s fight in it, which is piece 10 (Session 4036). What a piece is and what its row may hold: the head of world/mark-parts.js.
   Its ground: none: a zone of its own, `mark-gatehall`, one goes into by the doors at the head of the loch.
     mark-gatehall-plan.js     every number: read that first
     mark-gatehall-shell.js    what does not move: the walls, the roof, the walks, the way in, the stair in the wall, the fires
     mark-gatehall-weight.js   a weight on its chain (`Weight`), and what he holds (`Foot`)
                               and the count of them that are down (`Load`)
     mark-gatehall-first.js    the first weight, LOAD IT; and the bars on the stairs in the walls. mark-gatehall-push.js is the look of somebody who pushes a block
     mark-gatehall-block.js    a block, its track, its place, the marks, and whose hands are on what (Session 4091): what is pale and lit is what there is to do
     mark-gatehall-guide.js    which weight is awake, and the line in the floor that goes to it (Session 4091)
     mark-gatehall-second.js   the second, BALANCE IT
     mark-gatehall-third.js    the third, LET GO OF IT
     mark-gatehall-fight.js    the giant's fight in it, and how he is found after it (Session 4036)
     mark-gatehall-seal.js     the gate's seal under the north wall, and what is done at it (Session 4036)
     mark-gatehall-live.js     the trolls, the gargoyles, the fire, the chest
   He is the giant of actors/titan.js, told on the way in which hall he is in (`Him.stand`). What this hall tells whoever wants to know: `G.emit('titan-weight', n)` as the n-th weight comes to rest, and one
   of his three faces is awake for each; and `G.emit('titan-free')` as the mountain stands clear of his hands after the third. THERE PIECE 10 BEGINS. A hall come into again after that is `free()`: his load is at LOAD.at[3], nothing of
   mine that moves or fights is about, and no moment is given: ask it on `Him.stand` */
import { G } from '../game/ctx.js';
import { on } from './mark-plan.js';
import { ID, UP, MID, LOW, NORTH, HALL, STAIR, STAIR2, WEIGHTS, WAY, LOAD } from './mark-gatehall-plan.js';
import { shell } from './mark-gatehall-shell.js';
import { Weight, Foot, Load } from './mark-gatehall-weight.js';
import { First, Bars, FLAG } from './mark-gatehall-first.js';
import { Second, FLAG2 } from './mark-gatehall-second.js';
import { Third, FLAG3 } from './mark-gatehall-third.js';
import { Hands, SPOT_AT } from './mark-gatehall-block.js';
import { Guide } from './mark-gatehall-guide.js';
import { left, fightJumps } from './mark-gatehall-fight.js';
import { seat } from './mark-gatehall-seal.js';
import { who, CHEST, FIRE, SPOT, WOKEN, giveRest, rested, plinths } from './mark-gatehall-live.js';
import { FIRE_IN } from './mark-loch-stone.js';
import { Him, HERE as HIS, bring } from '../actors/titan.js';
import { S, flag, setFlag } from '../game/state.js';

const DOOR = [0, 137, 0, UP + WAY.up];
/* his shape is fetched while one is still on the loch's stair (`bring`), so that he is there when the doors open */
const near = (dt, p) => { if (Math.hypot(p.pos.x - dx, p.pos.z - dz) < 160) bring(); };
export const free = () => !!flag(FLAG3);
const H = { group: null, foot: null, first: null, weights: [], bars: null, t: 0, warned: false };
function* build(g, zone) {
  const fires = yield* shell(g, zone); fires.forEach((f, i) => { if (i < 15) FIRE_IN.uFires.value[i].set(f.x, f.y + 1, f.z, 13 + f.r * 14); });
  bring(); H.group = g; seat(g); H.foot = new Foot(g, zone); yield* H.foot.build(); yield;
  H.weights = []; for (const r of WEIGHTS) { const w = new Weight(r, g, zone); yield; yield* w.build(); w.deck.lay(); w.hang(H.foot.y); H.weights.push(w); yield; }
  H.load = new Load(H.foot, H.weights); H.bars = [new Bars(STAIR, g, zone), new Bars(STAIR2, g, zone)]; H.first = new First(H.weights[0], H.load, H.bars[0], g); H.first.build(); yield; H.second = new Second(H.weights[1], H.load, H.bars[1], g); H.second.build(); yield; H.third = new Third(H.weights[2], H.load, g, zone); H.third.build(); H.guide = new Guide(H.weights, g); H.guide.build(); yield; plinths(g, zone); yield;
  /* and every time the hall is shown again it is asked afresh how it was left (the room's own `raise` does nothing the second time) */
  const R = G.rooms[ID], raise = R.raise; H.fresh = true; R.raise = function () { raise.call(this); H.fresh = true; };
  return { spots: [SPOT, SPOT_AT], chests: [CHEST], fires, lamps: [], smokes: [], glows: [] };
}
/* the lamp in each weight's room lights that room's own stone, and goes where the weight goes: from across the hall it is lit windows (the shader's last three fires) */
const lamps = () => H.weights.forEach((w, i) => FIRE_IN.uFires.value[15 + i].set(w.row.x, w.y - 3.4, w.row.z, 13));
/* a weight that was still on its way down when the game was left hangs at the top again (what is kept is that it has come down), and whoever rode it would wake in the
   room inside it, where they never went: they are set down on the walk beside it. The height that was kept tells them from one who was in that room (a load has stood them on its floor by now) */
const BESIDE = [[88, UP, 82, 0.22], [-86, MID, 68, -Math.PI / 2], [60, NORTH, -92, Math.PI]], _r = new THREE.Vector3();
function rider(p) {
  const at0 = S.w.y !== undefined && Math.hypot(S.w.x - p.pos.x, S.w.z - p.pos.z) < 0.6 ? S.w.y : p.pos.y;
  [H.first, H.second, H.third].forEach((L, i) => { const w = H.weights[i], y = at0 - w.y, l = w.deck.local(p.pos, _r); if (L.stage || y > -0.6 || at0 < w.row.top[1] - 1 || !w.within(l.x, l.z, 1.02)) return;
    if (Math.abs(y + 8.4) < 0.5 || y > -8.4 && l.z < -5.4) return; const [x, at, z, yaw] = BESIDE[i]; p.pos.set(x, at, z); p.vel.set(0, 0, 0); p.yaw = yaw; });
}
/* whoever comes in finds him here, and the weights as they were left */
function arrive() { Hands.reset(); H.first.reset(); H.second.reset(); H.third.reset(); H.load.set([FLAG, FLAG2, FLAG3].filter((f) => flag(f)).length); H.warned = false; Him.stand({ zone: ID, group: H.group, floor: 0, load: H.foot.y }); Him.sleep(); for (let i = 0; i < H.load.n; i++) Him.wake(FACES[i], true); H.shown = false; Him.bears = (y) => H.load.at(Math.min(y, LOAD.at[3])); H.left = false; guide(0, true); }
/* the order his faces wake in: the one that looks at the doors, the one to the right of it, and the blind one last */
const FACES = [0, 1, 2];
G.on('titan-weight', (n) => { if (G.zone === ID) Him.wake(FACES[n - 1]); });
/* which weight is next, and what of it */
function guide(dt, now) { const L = [H.first, H.second, H.third], n = L.findIndex((w) => w.stage === 0), going = L.some((w) => w.stage === 1); H.third.on = n === 2; const at = n < 0 ? null : L[n].next; H.guide.step(dt, going ? 3 : n < 0 ? 3 : n, L.reduce((a, w) => a + w.done, 0), at && { x: at.x, y: at.y + 0.6, z: at.z }, going, now); }
function tick(p, real, room) {
  if (!room.out) return; if (H.fresh || HIS.zone !== ID) { H.fresh = false; arrive(); rider(p); H.t = G.t; }
  const dt = Math.min(0.1, Math.max(0, G.t - H.t)); H.t = G.t; if (!(dt > 0)) return; Hands.begin(); H.first.step(dt, p); H.second.step(dt, p); H.third.step(dt, p); Hands.end(dt, p); guide(dt); lamps(); for (const b of H.bars) b.step(dt, p);
  room.wake = rested() ? WOKEN : DOOR;
  /* his shape may come a moment after one is in here: he is stood up as soon as it has, and not before he can be */
  if (Him.body && !H.shown) { H.shown = true; Him.go(Him.t); } if (Him.body && !H.left && left()) H.left = true;
  /* before one steps off: the ledge says what a fall is */
  if (!H.warned && p.pos.z < 132 && p.pos.z > 104 && Math.abs(p.pos.y - UP) < 1.6) { H.warned = true; G.emit('note', 'The floor is seventy metres down. A fall kills. A glide does not.'); }
}
const [dx, dz] = on(1497.5, 0), [sx, sz] = on(1501.5, 0), [ox, oz] = on(1480, 0), OUT = Math.atan2(dx - ox, dz - oz);   /* one comes out looking down the loch */
const ROOM = {
  id: ID, name: 'The Hall of the Gate of Stone', within: 'Within the gate of stone', door: { x: dx, z: dz, y: 45, yaw: OUT }, spot: { x: sx, z: sz, r: 6 }, enter: 'Go in: the gate of stone', exit: 'Go out to the loch', street: 'The gate of stone',
  stand: [0, 141.6, 0, UP + WAY.up], leave: { x: 0, z: 143.8, r: 2 }, wake: DOOR, air: 0, step: () => 'step_stone', roof: () => HALL.top, zone(Z) { Z.lookUp = () => -1.2; }, build, tick,
  light: ((L) => ({ day: L, night: L }))({ amb: [0.42, 0.5, 0.64], ambI: 0.66, gnd: [0.22, 0.17, 0.12], fog: [0.05, 0.062, 0.085], fogD: 0.0021, key: [1.0, 0.93, 0.82], keyI: 2.4, dir: [-0.36, 0.52, 0.78], rim: [0.3, 0.36, 0.46], fill: 0.6 }),
  plan: [[-HALL.x, HALL.z0, HALL.x, HALL.z1], [-WAY.half, HALL.z1, WAY.half, WAY.z1]],
  jumps: () => ({}),
};
export const GATEHALL = {
  id: 'gatehall', order: 9, replaces: [], rooms: [ROOM], get foes() { return who(); }, tick: near, build() { giveRest(); return {}; },
  jumps: (kit) => {
    const get = (n, more) => () => { kit.blooded(); kit.glider(200); [FLAG, FLAG2, FLAG3].forEach((f, i) => setFlag(f, i < n)); for (const k of ['0', '1', '2']) delete S.w.dead['mark:gatehall:garg:' + k]; if (more) more(); }, row = (name, what, say, at, y, setup) => ({ name, what, hour: 12, zone: ID, say, at, y, setup });
    return {
      ...fightJumps(row, get, kit),
      'mark-gatehall': row('The hall of the gate of stone', 'just inside the great doors at the head of the loch, on a ledge seventy metres up: a hall two hundred metres long, and the giant with three faces who holds up the mountain in the middle of it, with three weights of stone hung on chains about him, each as big as a house', 'Follow the light in the floor, to the right.', [0, 139, 0], UP + WAY.up, get(0)),
      'mark-gatehall-load': row('The gate of stone: the first weight', 'on the walk beside the first of the three hung weights, where two pale blocks stand on worn tracks that run out on to it', 'Send the weight down.', [88, 82, 0.22], UP, get(0)),
      'mark-gatehall-even': row('The gate of stone: the second weight', 'on the west walk, before the second of the hung weights, which leans. Its two pale blocks have slid to the low end', 'Go out on to it, and bring it level.', [-86, 68, -Math.PI / 2], MID, get(1)),
      'mark-gatehall-floor': row('The gate of stone: the floor', 'on the landing the second weight came down to, with the floor of the hall below, a troll on it, the giant over it, and the stair to the third weight across it', 'Down the stair, past the troll, and north round behind him to the fire.', [-86, 66, Math.PI], LOW, get(2)),
      'mark-gatehall-rest': row('The gate of stone: the fire under the mountain', 'by the fire at the foot of the north stair, behind the giant’s back, with two weights down', 'Rest at the fire, or go up the stair to the third weight.', [REST_AT[0], REST_AT[1], WOKEN[2]], 0, get(2, () => { S.w.restAt = FIRE; })),
      'mark-gatehall-pins': row('The gate of stone: the third weight', 'on the north walk beside the last of the weights, which three chains hold back, each by an iron pin: two on its roof and one on the walk', 'Break it loose.', [60, -92, Math.PI], NORTH, get(2)),
    };
  },
};
const REST_AT = WOKEN;
