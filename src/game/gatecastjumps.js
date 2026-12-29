// The links on which the great gates' spells are tried (Sessions 3912 and 3933; game/gatecast.js, world/gatecast-yard.js): each alone, and both at once at two levels of Arcana
import { FIELD_AT } from './schoolfield.js';
import { gateGives } from './gatecast.js';
import { HOUSE, Yard } from '../world/gatecast-yard.js';
import { S, drop, give, setFlag } from './state.js';
import { G } from './ctx.js';

const FULL = ' It costs magicka, and then needs a wait: the seconds are counted under your bars.';
function lay(tag) { Yard.update(0); [['silver_charm', 1], ['gold', 20], ['ember', 1]].forEach(([id, n], i) => drop({ k: 'jump:' + tag + ':' + i, id, n, x: HOUSE.x - 1.1, y: HOUSE.y, z: HOUSE.z + (i - 1) * 0.7, zone: 'vale', day: S.w.day })); }
export const gateCastJumps = ({ arrived, carry, hand }) => {
  const ready = () => { arrived(); carry('iron_sword', 'leather_jerkin'); give('hunting_bow', 1, true); give('old_staff', 1, true); give('arrow', 40, true); hand(30, 22, 22, 22, 6, 40, 20); S.c.skills.bow = [30, 0]; S.c.bonus.mp = 30; };
  /* wind's taken and water's mended, so that what is held is seen to go back, and the pool is one to stand in; `-other` is the two the other way about */
  const both = (lv, wind = 'take', water = 'mend') => () => { ready(); setFlag('gatecast_wind'); setFlag('gatecast_both'); gateGives('uisce', water); gateGives('gaoth', wind); S.c.skills.arcana = [lv, 0]; }, hurt = () => { lay('both'); G.player.hp = Math.round(G.player.hpMax * 0.5); };
  const KEYS_ = ' Press 4 to put Still Air on F, or 2 for The Spring; the line under your bars says which it is. P opens the page of what each does. You begin hurt, with three archers and three outlaws who come close, thirty metres ahead.';
  return {
    'gate-spells': { name: 'Both gates’ spells, Arcana 15', what: 'Still Air and The Spring as somebody new to magic has them: a push and then still air, and a pool ten metres across that heals you and slows enemies a little.' + KEYS_ + ' Then try the same field at Arcana 100, on the link beside this one.', hour: 10.5,
      say: '4 or 2 chooses a spell. F casts it. P shows what each does.', at: FIELD_AT, setup: both(15), open: hurt },
    'gate-spells-100': { name: 'Both gates’ spells, Arcana 100', what: 'The two at the top of Arcana. Still Air begins with a blast that knocks down everyone within fifteen metres, and the arrows it stops fly back twice as hard. The Spring is twenty-two metres across; a wall of ice stands round it that you walk through and enemies cannot. In it you heal, and enemies freeze solid until it ends; a blow frees the one it hits, and does half as much again.' + KEYS_, hour: 10.5,
      say: '4: let them come close, or let the archers shoot, then F. 2: F, and stay in the water.', at: FIELD_AT, setup: both(100), open: hurt },
    'gate-spells-100-other': { name: 'Arcana 100, each gate answered the other way', what: 'The same field and the same two spells, from a Wind Gate mended and a Water Gate taken from: the arrows that hang fall and can be picked up, and only your own go out twice as hard; the pool goes with you, for half as long.' + KEYS_, hour: 10.5,
      say: '4 or 2 chooses a spell. F casts it. P shows what each does.', at: FIELD_AT, setup: both(100, 'mend', 'take'), open: hurt },
    'spring-wall': { name: 'The Spring’s wall of ice, with enemies on all sides', what: 'The Spring at Arcana 100. Seven outlaws come at you from every side, two archers with them, and a troll a little after. Let the nearest get close and press F: whoever is inside freezes until the spring ends, and the rest are shut out by a wall of ice. Only the troll can break it. You can walk out through the wall and back in.', hour: 10.5,
      say: 'Let the nearest come close, then F.', at: FIELD_AT, setup() { ready(); gateGives('uisce', 'mend'); S.c.skills.arcana = [100, 0]; }, open() {
        for (const f of G.muster([...[0, 1, 2, 3, 4, 5, 6].map((i) => ['bandit', i * 0.9 + 0.3, i % 3 ? 21 : 13]), ['archer', 1.2, 25], ['archer', 4.4, 25], ['troll', 2.9, 40]].map(([kind, a, d], i) => ({ id: 'springjump:' + kind + ':' + i, kind, zone: 'vale', x: FIELD_AT[0] + Math.sin(a) * d, z: FIELD_AT[1] - Math.cos(a) * d, yaw: -a, ...(kind === 'bandit' ? { weapon: i % 2 ? 'axe' : 'sword', shield: i % 4 === 0 } : {}) })))) f.aggro(true); } },
    'gate-cast-wind': { name: 'What the Wind Gate gives: Still Air', what: 'F pushes back whoever is close and stops the air for twelve metres round you, for six seconds: arrows hang in it, yours and theirs, and a fight in it brings nobody else. Three archers and a swordsman are thirty metres ahead. Walk up until they shoot, then press F. With the bow (it is in your pack), shoot while it lasts: your arrows hang, and all go at once when it ends. F again ends it early. To your left is a stone house with a wheel turning in its door.' + FULL, hour: 10.5,
      say: 'F stops the air. Let the archers shoot first.', at: FIELD_AT, setup() { ready(); setFlag('gatecast_wind'); gateGives('gaoth'); }, open() { lay('still'); } },
    'gate-cast-water': { name: 'What the Water Gate gives: The Spring', what: 'F calls up a pool of water where you stand, for ten seconds. Stay in it and it heals you, about a third of your health in all. It does not follow you, and enemies who stand in it grow cold and slow. You begin hurt, with three outlaws thirty metres ahead. To your left is a stone house whose floor is burning coals: call the spring at its door.' + FULL, hour: 10.5,
      say: 'F calls up a spring. Stand in it to heal; enemies in it slow down.', at: FIELD_AT, setup() { ready(); setFlag('gatecast_water'); gateGives('uisce'); }, open() { lay('spring'); G.player.hp = Math.round(G.player.hpMax * 0.5); } },
  };
};
