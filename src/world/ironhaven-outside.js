/* Ironhaven, piece 9: outside the walls: the Crypt’s door and grey fields, the Vault’s rock and its tidal way, the Old Workings and the trestle (docs/regions/ironhaven.md, "in what order").
   Built in Session 3544. Three places, each far from the city and from the others, each a module of its own beside
   this one (`ironhaven-outside-crypt.js`, `-vault.js`, `-works.js`) on the shared `ironhaven-outside-kit.js`:
   - `build(g, zone)` is called once, the first time the region is loaded, in the order of `order`; what it returns
     is kept in `G.builtOf.ironhaven.outside`.
   - `replaces` is empty: none of the grey stand-ins was this piece's.
   - `jumps(kit)` returns this piece's three jump-ins.
   Each place is one mesh near to and one far off (the trestle's long straight in three lengths, since it is 320 m
   long), switched by how far the eye is from it: from the Brow all of it is far.
   What the Hammers' piece (7) needs to meet the trestle: `WORKS.end`, `WORKS.y.end` and `STRAIGHTS[1].d`
   (`ironhaven-outside-works.js`); `WORKS.stop` false takes the bar off its end */
import { mapMark } from './mapmarks.js';
import { buildCrypt, CRYPT } from './ironhaven-outside-crypt.js';
import { buildVault, VAULT } from './ironhaven-outside-vault.js';
import { buildWorks, WORKS, STRAIGHTS } from './ironhaven-outside-works.js';

export const OUTSIDE = {
  id: 'outside', order: 9, replaces: [],
  build(g, zone) { return { crypt: buildCrypt(g, zone), vault: buildVault(g, zone), works: buildWorks(g, zone) }; },
  jumps({ facing, leaper, S }) {
    const both = () => { leaper(200); S.c.glide = true; }, e = STRAIGHTS[1], top = [WORKS.head[0] - 1.1, WORKS.head[1] + 1.8], down = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
    return {
      'ironhaven-crypt': { name: 'The Crypt of Embers’ door', what: 'A clear morning on the heath east of the road, at the edge of a paved court: ahead is a low mound of dark stone with an iron door in its porch, shut, and old standing stones round the court. Thin grey wheat grows in the walled fields either side. Nothing is behind the door yet, and nobody is here. You have the great jump and the glide to look round by.', hour: 8.3, zone: 'ironhaven',
        say: 'The door is shut and nothing is behind it yet. Come back after dark to see which stones still glow.',
        at: facing(CRYPT.x - 17, CRYPT.z + 1.5, CRYPT.house[0], CRYPT.house[1]), setup: both },
      'ironhaven-vault': { name: 'The way to the Vault of the Tide', what: 'Early morning on the lake’s north shore, at low water: an old paved way runs out across the lake bed to a rock with a great bronze door in its face, shut. The way is dry now. By mid-morning it is under water and by noon you must swim it; pairs of marker stones show where it runs. Nothing is behind the door yet. You have the great jump and the glide.', hour: 7, zone: 'ironhaven',
        say: 'Low water: the way is dry from four to eight, morning and evening, and swum around noon and midnight. The door is shut.',
        at: facing(VAULT.line[0][0] - 1.2, VAULT.line[0][1] - 9, VAULT.x, VAULT.face), setup: both },
      'ironhaven-workings': { name: 'The Old Workings, from the tower’s top', what: 'A clear morning on top of the winding tower in the mine’s bowl, 38 m up: the ore trestle runs from your feet over the rim of rock, turns, and goes down on tall timber legs toward the city’s west wall, where it stops short at a bar (the last stretch is not built). Walk it, or take the stair inside the tower down to the mine. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'Walk the trestle down toward the city. It ends at a bar 20 m short of the wall. The stair behind you goes down to the mine.',
        at: facing(top[0], top[1], down[0], down[1]), y: WORKS.y.head, setup: both },
    };
  },
};
/* on the region's map: the canon's two names, and a draft */
mapMark('ironhaven', 'The Crypt of Embers', CRYPT.house[0] - 4, CRYPT.house[1], 'gate', { at: 'at the Crypt of Embers', near: 70, small: true });
mapMark('ironhaven', 'The Vault of the Tide', VAULT.x, VAULT.z, 'gate', { at: 'at the Vault of the Tide', near: 60, small: true, side: 'e' });
mapMark('ironhaven', 'The Old Workings', WORKS.mine.x, WORKS.mine.z, 'cave', { at: 'at the Old Workings', near: 60, small: true });
