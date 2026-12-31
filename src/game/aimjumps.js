// Where a staff's and a wand's aim is tried (Session 3896): the practice field of world/aimfield.js, on this link alone
import { AIM } from '../world/aimfield.js';
import { ROW } from '../world/weakfield.js';
import { HEADS } from '../world/headfield.js';
import { S, setFlag, equip, give } from './state.js';
import { G } from './ctx.js';
import { LINES } from './metals.js';

export const aimJumps = ({ facing, arrived, carry, hand }) => ({
  'aim-magic': { name: 'A staff and a wand, aimed', what: 'A test: a field with five painted targets, the nearest six metres off and the furthest forty-six, a staff in your hands and a wand and a bow in your pack. Every shot goes where the small ring in the middle of the screen is. Behind the tall wall on the right stands an outlaw you cannot lock on to until you can see him; over the low wall on the left another shows his head, and him you can.', hour: 9.5,
    say: 'Aim with the ring in the middle and attack.', at: facing(...AIM.from, AIM.butts[1][0], AIM.butts[1][1]), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 30); carry('iron_wand', 'hunting_bow', 'iron_staff'); equip('iron_staff'); setFlag('aim_field'); } },
});

/* every metal of a line, and enemies who come at you over the field: [kind, to the side, before you, weapon, grade] */
const ALL = (line) => LINES[line], come = (id, list) => { const p = G.player, f = [-Math.sin(p.yaw), -Math.cos(p.yaw)]; G.muster(list.map(([kind, s, d, weapon, grade], i) => ({ id: `field:${id}:${i}`, kind, zone: 'vale', x: p.pos.x + f[0] * d - f[1] * s, z: p.pos.z + f[1] * d + f[0] * s, yaw: p.yaw + Math.PI, ...(weapon ? { weapon } : null), ...(grade ? { grade } : null), ...(kind === 'dead' ? { family: 'gate' } : null) }))); };
/* and where the right weapon for an enemy is tried (Session 3928): the row of world/weakfield.js, on this link alone */
export const weakJumps = ({ facing, arrived, carry, hand }) => ({
  /* and what a hammer, a mace and an axe look like as they land (Session 4019): the same four, and nothing in the pack but what has a face to it */
  'swing-heavy': { name: 'Every one-handed weapon, to swing', what: 'A test: four enemies in a row that stand still, do not fight and heal when you leave them alone. Bram’s hammer is in your hand, and a sword, a dagger, a mace and two axes are in your pack. Hold the attack with each: it carries you seven metres forward, and strikes as it gets there. Try a quick blow too, one on the run and one off a jump. The flat of the hammer, a flange of the mace or the edge of the axe should be what hits.', hour: 9.5,
    say: 'Swing, hold, run and jump. The weapons are in your pack.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); S.c.skills.blunt = [20, 0]; carry('steel_dagger', 'steel_sword', 'steel_mace', 'steel_axe', 'wood_axe', 'forge_hammer'); /* and the blades, for the charge (Session 4143) */ setFlag('weak_field'); } },
  /* a fourth blow for a sword in a practised hand (LONGER, game/moves.js; Session 4077) */
  'swing-fourth': { name: 'A sword’s fourth blow', what: 'A test: four enemies in a row that stand still, do not fight and heal when you leave them alone. Your skill with a sword is 50. Click four times: after the usual three blows comes a fourth, a rising cut, a little stronger than the third. Then you pause for a second.', hour: 9.5,
    say: 'Click four times.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); S.c.skills.blade = [50, 0]; carry('steel_sword'); setFlag('weak_field'); setFlag('longer'); } },
  /* the two-handers side by side (Session 4078): the great blade, the great axe and the maul, then every metal of the two new ones */
  'swing-great': { name: 'Three two-handed weapons, side by side', what: 'A test: four enemies in a row that stand still, do not fight and heal when you leave them alone. A steel great axe is in your hands, and a steel maul and a steel greatsword are in your pack. Try three quick blows, a held one, one on the run and one off a jump with each. Held, the great axe goes all the way round you, and the maul throws down the one it lands on.', hour: 9.5,
    say: 'Swing, hold, run and jump. The other two are in your pack.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); S.c.skills.blunt = [20, 0]; carry('steel_greatsword', 'steel_maul', 'steel_greataxe'); setFlag('weak_field'); } },
  /* each of the two with somebody who fights back, and in the pack the same thing in the other five metals */
  'fight-greataxe': { name: 'A great axe, and three outlaws', what: 'Three outlaws come at you, and a steel great axe is in your hands. Hold the attack: it goes all the way round you and hits all three. The same axe in bronze, iron, mithril, orichalcum and adamant is in your pack, to see how each looks.', hour: 9.5,
    say: 'Let them close in, then hold the attack.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 60, 60); S.c.level = 24; S.c.skills.blunt = [30, 0]; carry(...ALL('greataxe')); equip('steel_greataxe'); }, open: () => come('greataxe', [['bandit', -2.2, 12], ['bandit', 0.4, 13.5, 'axe'], ['bandit', 2.6, 12]]) },
  'fight-maul': { name: 'A maul, and three in armour', what: 'Two armoured undead and an outlaw in steel come at you, and a steel maul is in your hands. Hold the attack: it comes straight down, and the one it lands on is thrown off their feet. The same maul in bronze, iron, mithril, orichalcum and adamant is in your pack.', hour: 9.5,
    say: 'Hold the attack, and bring it down as they reach you.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 60, 60); S.c.level = 24; S.c.skills.blunt = [30, 0]; carry(...ALL('maul')); equip('steel_maul'); }, open: () => come('maul', [['dead', -2.2, 12], ['bandit', 0.4, 13.5, null, 3], ['dead', 2.6, 12]]) },
  /* and the blades, edge first (Session 4034) */
  'swing-blades': { name: 'A sword, a greatsword and a dagger, to swing', what: 'A test: four enemies in a row that stand still, do not fight and heal when you leave them alone. A sword is in your hand, and a greatsword and a dagger are in your pack. Try quick blows one after another, a held one, and one off a jump. The edge should be what hits, never the flat of the blade.', hour: 9.5,
    say: 'Swing, hold and jump. The blades are in your pack.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); carry('steel_dagger', 'steel_greatsword', 'steel_sword'); setFlag('weak_field'); } },
  'right-weapon': { name: 'The right weapon for each enemy', what: 'A test: four enemies in a row that stand still, do not fight and heal when you leave them alone. From the left: a bear, a gargoyle, a wisp and an outlaw in steel. You have a sword, a mace, a bow and a staff. Hit each one with each weapon. The health bar turns gold for the right one: the bear bleeds from the sword, the gargoyle cracks under the mace, the wisp is knocked away by an arrow, and magic runs over the steel.', hour: 9.5,
    say: 'Try each weapon on each of them.', at: facing(...ROW.from, 600, 590), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); for (const k of ['blunt', 'bow', 'arcana']) S.c.skills[k] = [20, 0]; carry('iron_mace', 'hunting_bow', 'iron_staff', 'iron_sword'); give('arrow', 60, true); setFlag('weak_field'); } },
});

/* and where a shot in the head is tried (Session 3956): the four of world/headfield.js, on this link alone */
export const headJumps = ({ facing, arrived, carry, hand }) => ({
  headshot: { name: 'Headshots', what: 'A test: four enemies who do not fight and heal when you leave them alone. An outlaw stands close, a wolf a little further off, an outlaw in steel further still, and one more outlaw walks to and fro at the back. You have a bow, a staff and a wand. Every shot goes where the small ring in the middle of the screen is, however fast you shoot. One in the head does more damage: red strokes show round the ring, with a red number and a crack.', hour: 9.5,
    say: 'Put the ring on a head and shoot.', at: facing(...HEADS.from, ...HEADS.near), setup() { arrived(); hand(20, 20, 20, 24, 8, 50, 60); for (const k of ['bow', 'arcana']) S.c.skills[k] = [20, 0]; carry('iron_staff', 'iron_wand', 'hunting_bow'); equip('hunting_bow'); give('arrow', 90, true); setFlag('head_field'); } },
});
