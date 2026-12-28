// The jump-ins of a fight at sea (Session 3911; world/searaid.js, docs/design/sea-fights.md), handed to game/shipjumps.js as rows: the only way there is to one. The words are drafts.
import { G } from './ctx.js';
import { S, equip, give } from './state.js';

const made = ['redmouth', 'portclare', 'aurenne'], ACROSS = Math.atan2(-0.6, 0.8);   /* (the wind on her left side) */
/* two rocks are ahead to the right (world/seachart.js, `SMALL`); she comes from the left, down the wind. And open water, before the wind, for the other two */
const OPEN = { zone: 'sea', x: 3500, z: -2900, yaw: Math.atan2(-0.8, -0.6), v: 14, set: 2, blow: 0.3 };
export const RAID_START = { raid: { zone: 'sea', x: 1584, z: -4572, yaw: ACROSS, v: 14, set: 2, blow: 0.3 }, raidclose: OPEN, raiddeck: { ...OPEN, v: 5, set: 2 } };
/* one at the end of the first act (level eleven or so), with one of each way of fighting to hand */
const kit = () => { for (const id of ['steel_sword', 'iron_shield', 'studded_coat', 'war_bow', 'steel_staff']) give(id, 1, true); give('arrow', 80, true); equip('steel_sword'); equip('iron_shield'); equip('studded_coat'); Object.assign(S.c.skills, { blade: [32, 0], bow: [32, 0], arcana: [32, 0], guard: [28, 0], acrobatics: [24, 0], athletics: [24, 0] }); S.c.level = 11; S.c.bonus.hp = 64; S.c.bonus.stam = 28; };
const come = (right, ahead, yaw, v, phase) => () => { const q = G.seaships.put('raider', right, ahead, { yaw, v, way: 'prowl0', state: 'hunt' }); G.raid.begin(q, phase); };
/* on your own planks, wherever they are by now */
const aboard = (x, y, z, turn) => { const p = G.player, d = G.sail.ship.deck, w = d.world(x, y, z, p.pos.clone()); p.pos.copy(w); p.vel.set(0, 0, 0); p.yaw = G.cam.yaw = d.yaw + turn; p.deck = d; p.deckK = 1; p.grounded = true; };
/* and where on the sea that is by the time anybody looks: the middle of it is where her middle began, and she has gone on for a second and a half (as game/homejumps.js) */
const seaAt = ({ yaw, v }, x, z, turn) => { const c = Math.cos(yaw), s = Math.sin(yaw), Z = z - v * 1.5; return [x * c + Z * s, -x * s + Z * c, yaw + turn]; };
export const raidRows = (row) => ({
  'sea-raid': row('raid', made, { name: 'A fight at sea: from the first sight of her', hour: 15.8, look: 0.9, pitch: 0.12, kit, then: come(-560, 210, -0.9, 15), what: 'You are at the wheel under full sail, and a raider has turned toward you, on your left. She is faster than you. Two rocks stand ahead to the right, and rounding one buys you time. Near you, her men shoot, throw a harpoon, haul themselves in and board you. Any attack lets go of the wheel. Three to four minutes', say: 'She is on your left. Make for the rocks, or stand and fight.' }),
  'sea-raid-close': row('raidclose', made, { name: 'A fight at sea: the harpoon is in', hour: 16.6, look: -0.8, pitch: 0.1, kit, then() { come(23, -2, 0, 14, 'hook')(); }, what: 'Her harpoon is in your ship’s right side, and she is hauling herself in. Leave the wheel and run to the rope at the right rail. Cut it, or strike it twice, and she must come round and throw again. Let it be, and in ten seconds she is alongside', say: 'The rope is at your right rail. Cut it, or get ready.' }),
  'sea-raid-deck': row('raiddeck', made, { name: 'A fight at sea: they are coming aboard', hour: 17.2, ashore: true, at: seaAt(RAID_START.raiddeck, -0.6, 0.4, -Math.PI / 2), y: 2.12, pitch: 0.02, kit, then() { aboard(-0.6, 2.12, 0.4, -Math.PI / 2); G.player.armed = true; come(7.7, 0.5, 0, 5, 'lashed')(); }, what: 'The two ships are side by side, and you stand on your own deck as her men climb over the right rail. Hit one while he hangs there and he falls in the sea. Their captain comes last. When he falls, or most of his men have, the rest give up and her chest is yours', say: 'They come over the right rail.' }),
});
