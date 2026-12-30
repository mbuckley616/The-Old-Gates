/* The Mark, piece 13: the iron mine, where adamant comes from (Session 4015; his A, 28 Dec 2026: one new metal with each island). This is its row; what a piece is and what a row may hold:
   the head of world/mark-parts.js. Its ground: x -140 to 60, z 440 to 610. Its files: mark-mine-plan.js (every number, and the ground under the hill), -yard.js (out of doors), -hall.js (the
   hollow, built), -works.js (the cage, the weight, the roof that falls; and `leave`, who may use the weight),
   -hole.js (how the hole at the bottom was shut), -folk.js (the miners, her who makes the pieces, the captains' man at the winch), -sounds.js */
import { G } from '../game/ctx.js';
import { give, equip } from '../game/state.js';
import { strikeFor } from './mark-captains.js';
import { tick as anvil } from './mark-anvil.js';   /* (Session 4103) */
import * as P from './mark-mine-plan.js';
import { hall } from './mark-mine-hall.js';
import { works, run, lights, wind, loose, Weight, Cage, cageFrom, stillFalls, leave, giveLeave } from './mark-mine-works.js';
import { folk, askSpot, guardSpot, hewSpot, stopped } from './mark-mine-folk.js';
import { holeDoors } from './mark-mine-hole.js';
import { yard, turnYard } from './mark-mine-yard.js';
import { under } from './under.js';
import * as Tunnel from './mark-stones-tunnel.js';   /* piece 15: the way through the fall, for the charge (Session 4046) */

const { ID, HEAD, HILL, CAGE, FOOT, SHELF, GALLERY, OLD, WINCH } = P, NAME = 'The Iron Mine';
const LIGHT = { amb: [0.62, 0.58, 0.56], ambI: 0.95, gnd: [0.26, 0.22, 0.2], fog: [0.018, 0.018, 0.021], fogD: 0.0075, key: [1, 0.76, 0.5], keyI: 0.75, dir: [0.2, 0.9, 0.35], rim: [0.1, 0.12, 0.12], fill: 0.75 };
const inTop = { x: CAGE.x, z: CAGE.z + 0.3, yaw: 0, y: CAGE.top + 0.05, name: NAME }, inOld = { x: OLD.end + 1.6, z: (OLD.z0 + OLD.z1) / 2, yaw: -Math.PI / 2, y: OLD.top + 0.02, name: NAME };
const out = (play, at, name) => play.enterZone('mark', { x: at.x, z: at.z, yaw: at.yaw, y: at.y ?? P.YARD.y, name });
export const down = (play) => { cageFrom(true); play.enterZone(ID, inTop); };

const ROOM = {
  id: ID, name: NAME, within: 'Within the iron mine', door: { x: HEAD.x, z: HEAD.z, y: P.YARD.y, yaw: HEAD.yaw }, stand: [3.4, 16, 0, 0], wake: [3.4, 16, 0, 0], light: { day: LIGHT, night: LIGHT }, air: 0.35, step: 'stone',
  plan: [[-36, -26, 36, 26], [P.ROOM.x0, P.ROOM.z0, P.ROOM.x1, P.ROOM.z1], [OLD.end, OLD.z0, OLD.x0, OLD.z1], [P.TUN.x1, P.TUN.z - P.TUN.h, P.TUN.x0, P.TUN.z + P.TUN.h], [P.SHUT.x0, P.SHUT.z0, P.SHUT.x1, P.SHUT.z1]],
  zone(Z) { Z.ground = P.ground; Z.land = true; Z.solid = P.ROCK; }, roof: P.roof,
  *build(g, zone) { const o = yield* hall(g, zone); yield; yield* works(g, zone); yield* folk(g); yield* Tunnel.build(g, zone, o); lights(); o.spots.push(askSpot(), hewSpot(), guardSpot()); under({ id: 'mark:mine', zone: ID, kind: 'cave', size: 60, box: [-107, 37, -50, 28], at: () => ({ k: 1 }) }); return o; },
  tick(p, dt) { run(p, dt); Tunnel.tick(p, dt); anvil(p, dt); },
  doors: () => [
    ...Tunnel.doors((play, at, name) => out(play, at, name), NAME),
    { id: ID + ':in', zone: 'mark', x: P.YARD.x, z: P.YARD.z + 1.6, y: P.YARD.y, r: 2.6, label: 'Get in the cage, and go down', door: true, act: (q, play) => down(play) },
    { id: ID + ':out', zone: ID, x: CAGE.x, z: CAGE.z, y: 0, r: 1.5, label: 'Go up in the cage', door: true, when: () => Cage.y === 0 && !Cage.up, act: (q, play) => { Cage.to = CAGE.top; Cage.up = () => { cageFrom(false); out(play, HEAD, 'The Mark'); }; } },
    { id: ID + ':old-in', zone: 'mark', x: HILL.x, z: HILL.z - 0.6, y: HILL.y, r: 1.9, label: 'Go in: an old stone door', door: true, act: (q, play) => { cageFrom(false); play.enterZone(ID, inOld); } },
    { id: ID + ':old-out', zone: ID, x: OLD.end + 0.9, z: inOld.z, y: OLD.top, r: 1.7, label: 'Go out to the hillside', door: true, act: (q, play) => out(play, { ...HILL, yaw: Math.PI }, 'The Mark') },
    { id: 'mark:mine:wind', zone: ID, x: WINCH[0] + 0.75, z: WINCH[1] - 0.55, y: SHELF, r: 1.5, label: 'Wind up the weight', when: () => Weight.state === 'down', act: () => (leave() ? wind() : stopped()) },
    { id: 'mark:mine:loose', zone: ID, x: WINCH[0] + 0.75, z: WINCH[1] - 0.55, y: SHELF, r: 1.5, label: 'Let it go', when: () => Weight.state === 'up', act: loose },
    ...holeDoors(),
  ],
};

export const SET = ['adamant_sword', 'adamant_shield', 'adamant_plate', 'adamant_helm', 'adamant_gauntlets', 'adamant_greaves'];
const REST = ['adamant_greatsword', 'adamant_greataxe', 'adamant_maul', 'adamant_axe', 'adamant_mace', 'adamant_dagger', 'adamant_bow', 'adamant_staff', 'adamant_wand'];
export const MINE = {
  id: 'mine', order: 13, replaces: ['mine'], build: yard, rooms: [ROOM],
  foes: [{ id: 'mark:mine:old:0', kind: 'dead', family: 'gate', zone: ID, x: -2.6, z: -44.4, y: FOOT, yaw: Math.PI }, { id: 'mark:mine:old:1', kind: 'dead', family: 'gate', zone: ID, x: 3.2, z: -45.2, y: FOOT, yaw: Math.PI + 0.3, way: 'wall' }, { id: 'mark:mine:old:2', kind: 'dead', family: 'gate', zone: ID, x: -6.2, z: -40.6, y: FOOT, yaw: Math.PI / 2 }],
  tick(dt) { if (G.zone === 'mark') turnYard(dt); },
  names: [[HILL.x, HILL.z, 16, 'The Old Door']],
  views: [{ jump: 'mark-mine', name: 'The Mark: the iron mine’s yard' }, { jump: 'mark-mine-ledge', name: 'The Mark: under the iron mine' }],
  jumps(kit) {
    const set = () => { kit.seasoned(); kit.S.c.level = 24; kit.S.c.gold = 2000; stillFalls(); }, at = (x, z, tx, tz) => [x, z, Math.atan2(-(tx - x), -(tz - z))];
    return {
      'mark-mine': { name: 'The iron mine', what: 'in the snow before an iron mine on the island of the Mark. The wheel over the shaft is turning. Get in the cage and ride it down', hour: 10.5, zone: 'mark', say: 'Get in the cage under the wheel.', at: at(-44, 536, -60, 521), y: 58.02, pitch: -0.1, setup: set },
      'mark-mine-down': { name: 'The iron mine: the cage', what: 'in the cage, going down the shaft into the mine. Wait for the roof to open under you', hour: 10.5, zone: ID, say: 'Look ahead of you as you come out of the shaft.', at: [CAGE.x, CAGE.z + 0.3, 0], y: CAGE.top + 0.05, pitch: 0.12, setup() { set(); cageFrom(true); }, open() { cageFrom(true); } },
      'mark-mine-ledge': { name: 'The iron mine: the great blade', what: 'on the top ledge under the mine, by the fire. A green stone as tall as a ship’s mast stands in the middle of the hole. The woman at the bench makes things of it, and the way down begins on the right', hour: 10.5, zone: ID, say: 'The stair down is on your right.', at: at(2.6, 13.6, 0, 0), y: 0.02, pitch: 0.02, setup() { set(); cageFrom(false); } },
      'mark-mine-weight': { name: 'The iron mine: the weight', what: 'on the second ledge, at the winch, with the token of a captain you have beaten. The guard stands aside for it, once. Wind the weight up, let it go, and then go down for the piece that broke off. When you hear three knocks, move', hour: 10.5, zone: ID, say: 'Wind up the weight, and let it go.', at: at(11.4, -8.3, 6, -4.4), y: SHELF + 0.08, pitch: 0.05, setup() { set(); cageFrom(false); giveLeave(); } },
      'mark-mine-guard': { name: 'The iron mine: the captains’ man', what: 'on the second ledge, before the winch. A guard with a shield stands at it. Try to wind up the weight, and he says why not, and what would change his mind', hour: 10.5, zone: ID, say: 'Try the winch.', at: at(12.6, -9.2, 6, -4.4), y: SHELF + 0.08, pitch: 0.02, setup() { set(); cageFrom(false); } },
      'mark-mine-foot': { name: 'The iron mine: the bottom', what: 'at the bottom, under the falling rock, with a piece of adamant lying by the green stone. Take it up, and look at what the miners shut in the wall behind the stone', hour: 10.5, zone: ID, say: 'Three knocks mean a rock is coming. Move.', at: at(14, 6.5, 4, 0), y: FOOT + 0.02, pitch: -0.1, setup() { set(); cageFrom(false); giveLeave(); strikeFor('osk'); }, open() { G.Drops.spill('mark:mine:shard:jump', 10.4, FOOT, 6.2, ID, { loot: [['adamant_shard', 1]], up: 3 }); } },
      'mark-mine-old': { name: 'The iron mine: the old room', what: 'at the bottom of the mine, before a hole the miners broke by accident and then shut with everything they had. Listen for a while. Lift the bar and the way is open, and three of the dead are behind it, with a chest and an old stair up to the hillside. You can shut it again', hour: 10.5, zone: ID, say: 'Listen. Then lift the bar, or do not.', at: at(0.4, -20.4, 0, -30), y: FOOT + 0.02, setup() { set(); cageFrom(false); } },
      'mark-mine-hill': { name: 'The iron mine: the old door on the hill', what: 'on the hillside under the mine, at a stone door older than it. Go in and down: the dead come first, and the miners’ bar last. You can reach through and lift it', hour: 10.5, zone: 'mark', say: 'Go in, and down the stair.', at: [HILL.x, HILL.z + 3.4, 0], y: HILL.y + 0.02, setup: set },
      'mark-mine-breaker': { name: 'The anvil: strike your own', what: 'at the bench under the mine, with a captain’s token, one shard of adamant and the gold for anything she makes. Choose something, and strike it yourself. Five good blows make it, and a bad one breaks the shard. She has a lump of glass to practise on, which costs nothing', hour: 10.5, zone: ID, say: 'Talk to the woman at the bench.', at: at(8.2, 14.4, 8.3, 18), y: 0.02, setup() { set(); cageFrom(false); kit.S.c.gold = 5000; kit.S.c.met.mark_breaker = true; giveLeave(); strikeFor('osk'); give('adamant_shard', 1, true); } },
      'mark-mine-asks': { name: 'The breaker, to a stranger', what: 'at the bench under the mine, as somebody the captains have never heard of. Ask her to make you something, and she says why she can’t, whom you have to beat first, and who stands in the ring today. Talk to her twice, and she has a word about the old stone too. A miner at the iron, on the right, has another', hour: 10.5, zone: ID, say: 'Talk to the woman at the bench.', at: at(8.2, 14.4, 8.3, 18), y: 0.02, setup() { set(); cageFrom(false); } },
      'mark-adamant': { name: 'Adamant, worn and held', what: 'on the top ledge under the mine in a whole set of adamant, sword and shield, with every other weapon of it in your pack', hour: 10.5, zone: ID, say: 'Open your pack: every weapon of adamant is in it.', at: at(3.4, 14.6, 9, 16), y: 0.02, setup() { set(); cageFrom(false); for (const id of [...SET, ...REST]) give(id, 1, true); for (const id of SET) equip(id); } },
    };
  },
};
void GALLERY;
