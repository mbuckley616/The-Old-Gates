// The two links on which a gate's cast is tried (Session 3912; game/gatecast.js, world/gatecast-yard.js), and the only places either is had
import { FIELD_AT } from './schoolfield.js';
import { gateGives } from './gatecast.js';
import { HOUSE, Yard } from '../world/gatecast-yard.js';
import { S, drop, give, setFlag } from './state.js';
import { G } from './ctx.js';

const FULL = ' It costs magicka, and then needs a wait: the seconds are counted under your bars.';
function lay(tag) { Yard.update(0); [['silver_charm', 1], ['gold', 20], ['ember', 1]].forEach(([id, n], i) => drop({ k: 'jump:' + tag + ':' + i, id, n, x: HOUSE.x - 1.1, y: HOUSE.y, z: HOUSE.z + (i - 1) * 0.7, zone: 'vale', day: S.w.day })); }
export const gateCastJumps = ({ arrived, carry, hand }) => {
  const ready = () => { arrived(); carry('iron_sword', 'leather_jerkin'); give('hunting_bow', 1, true); give('old_staff', 1, true); give('arrow', 40, true); hand(30, 22, 22, 22, 6, 40, 20); S.c.skills.bow = [30, 0]; S.c.bonus.mp = 30; };
  return {
    'gate-cast-wind': { name: 'What the Wind Gate could give: still air', what: 'A test. F stops the air for twelve metres round you, for six seconds: arrows hang in it, yours and theirs, and a fight in it brings nobody else. Three archers and a swordsman are thirty metres ahead. Walk up until they shoot, then press F. With the bow (it is in your pack), shoot while it lasts: your arrows hang, and all go at once when it ends. F again ends it early. To your left is a stone house with a wheel turning in its door.' + FULL, hour: 10.5,
      say: 'F stops the air. Let the archers shoot first.', at: FIELD_AT, setup() { ready(); setFlag('gatecast_wind'); gateGives('gaoth'); }, open() { lay('still'); } },
    'gate-cast-water': { name: 'What the Water Gate could give: a spring', what: 'A test. F calls up a pool of water where you stand, for ten seconds. Stay in it and it heals you, about a third of your health in all. It does not follow you, and it heals any living enemy who stands in it too. You begin hurt, with three outlaws thirty metres ahead. To your left is a stone house whose floor is burning coals: call the spring at its door.' + FULL, hour: 10.5,
      say: 'F calls up a spring that heals whoever stands in it.', at: FIELD_AT, setup() { ready(); setFlag('gatecast_water'); gateGives('uisce'); }, open() { lay('spring'); G.player.hp = Math.round(G.player.hpMax * 0.5); } },
  };
};
