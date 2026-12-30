// The jump-ins of the ladder of metals (Session 3950; docs/design/metals.md), handed to game/jumps.js as rows: the five sets on the grass to try on, and
// one chest at three levels. The words are drafts.
import { G } from './ctx.js';
import { S, drop, equip, give, recalc } from './state.js';
import { LINES, STEPS } from './metals.js';
import { heightAt } from '../world/land.js';

/* what lies on the ground is laid in `open`, once the vale is the land that is loaded: in `setup` it may still be the region of the link before */
const SET = ['body', 'head', 'hands', 'legs', 'shield', 'sword'], ARMS = ['sword', 'dagger', 'axe', 'mace', 'great', 'greataxe', 'maul', 'bow', 'staff', 'wand'];   /* (ARMS: every kind of weapon, laid nearest; Session 3989) */
/* (its number is one whose rolls come up well, so that the link shows what it is for)
   the chest: laid the first time one of its links is opened, off by itself on the grass, and it holds three steel things by its place's own fill */
let laid = false; const HOLDS = [['steel_sword', 1], ['steel_shield', 1], ['steel_helm', 1]];
const chestAt = (x, z, yaw) => { if (laid) return; laid = true; G.emit('built', 'vale', { chests: [{ id: 'metals-413', x, z, yaw, zone: 'vale', loot: HOLDS.map((q) => [...q]), gold: 30, reach: 2, ruled: true }] }); };
export const metalJumps = ({ blooded, at }) => {
  const f = [-Math.sin(at[2]), -Math.cos(at[2])], on = (d, s) => [at[0] + f[0] * d - f[1] * s, at[1] + f[1] * d + f[0] * s];
  const chest = (level, what) => ({ name: `One chest, opened at level ${level}`, what, hour: 11, say: 'Open the chest, and see what metal comes out.', at: [...on(-24, 6), at[2] + Math.PI], setup() { blooded(); S.c.level = level; }, open() { const [x, z] = on(-27, 6); chestAt(x, z, at[2]); } });
  return {
    metals: { name: 'Six metals, six sets', what: 'On the grass ahead, six rows from left to right: bronze, iron, steel, mithril, orichalcum and adamant. In each lie all ten kinds of weapon, then a shield and a suit of heavy armour. Walk over a row to pick it up, then put it on from your pack.', hour: 10.5,
      say: 'Left to right: bronze, iron, steel, mithril, orichalcum, adamant.', at,
      setup() {
        blooded(); S.c.level = 24;
      },
      open() { let n = 0;
        STEPS.forEach((st, i) => [...ARMS, ...SET.filter((l) => l !== 'sword')].forEach((line, j) => { const [x, z] = on(4 + j * 1.3, (i - 2.5) * 2.6); drop({ k: 'jump:metal:' + n++, id: LINES[line][i], n: 1, x, y: +Math.max(0, heightAt(x, z)).toFixed(2), z, zone: 'vale', day: S.w.day }); }));
        G.Drops.sync();
      } },
    ...Object.fromEntries(['bronze', 'iron', 'steel', 'mithril', 'orichalcum', 'adamant'].map((m, i) => ['metal-' + m, { name: `Dressed in ${m}`, what: `You wear the whole ${m} set, with its sword and shield, and the other weapons of ${m} are in your pack. Two wolves are on the road ahead.`, hour: 10.5, at,
      setup() { blooded(); S.c.level = 24; for (const line in LINES) if (!line.startsWith('light')) give(LINES[line][i], 1, true); for (const line of SET) equip(LINES[line][i]); S.c.equip.cloak = null; recalc(true); } }])),
    'metal-chest-4': chest(4, 'One good chest, and you are level 4: no steel can be found yet, so its best is iron.'),
    'metal-chest-5': chest(5, 'The same chest at level 5, the first at which steel is found.'),
    'metal-chest-10': chest(10, 'The same chest at level 10, the first at which mithril is found. This one has it.'),
  };
};
