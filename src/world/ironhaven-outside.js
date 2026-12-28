/* Ironhaven, piece 9: outside the walls: the Crypt’s door and grey fields, the Vault’s rock and its tidal way, the Old Workings and the trestle (docs/regions/ironhaven.md, "in what order").
   Built in Session 3544. Three places, each far from the city and from the others, each a module of its own beside
   this one (`ironhaven-outside-crypt.js`, `-vault.js`, `-works.js`) on the shared `ironhaven-outside-kit.js`:
   - `build(g, zone)` is called once, the first time the region is loaded, in the order of `order`; what it returns
     is kept in `G.builtOf.ironhaven.outside`.
   - `jumps(kit)` returns this piece's three jump-ins.
   Each place is one mesh near to and one far off (the trestle's long straight in three lengths, since it is 320 m
   long), switched by how far the eye is from it: from the Brow all of it is far.
   What the Hammers' piece (7) needs to meet the trestle: `WORKS.end`, `WORKS.y.end` and `STRAIGHTS[1].d`
   (`ironhaven-outside-works.js`); `WORKS.stop` false takes the bar off its end */
import { mapMark } from './mapmarks.js';
import { WAYSHRINES, buildWayshrines } from './wayshrines.js';   /* the one by the Crypt's track (Session 3708) */
import { foundRest } from '../game/state.js';
import { buildCrypt, CRYPT } from './ironhaven-outside-crypt.js';
import { buildVault, VAULT } from './ironhaven-outside-vault.js';
import { buildWorks, WORKS, STRAIGHTS } from './ironhaven-outside-works.js';

export const OUTSIDE = {
  id: 'outside', order: 9,
  *build(g, zone) { return { crypt: yield* buildCrypt(g, zone), vault: (yield, yield* buildVault(g, zone)), works: (yield, yield* buildWorks(g, zone)), spots: (yield, 0) || buildWayshrines(g, zone, 'ironhaven').spots }; },
  jumps({ facing, leaper, S }) {
    const both = () => { leaper(200); S.c.glide = true; }, e0 = STRAIGHTS[0], top = [e0.a[0] + e0.d[0] * 2, e0.a[1] + e0.d[1] * 2], down = e0.b;   /* (on the trestle's own line and facing down it: held forward from beside it, one walked off its side in the third second; Session 3638) */
    return {
      'ironhaven-crypt': { name: 'The Crypt of Embers’ door', what: 'A clear morning on the heath east of the road, at the edge of a paved court: ahead is a low mound of dark stone with an iron door in its porch, and old standing stones round the court. Thin grey wheat grows in the walled fields either side. The door opens now: go in with a torch, and the first rooms of the dungeon are behind it. Nobody is out here by day. You have the great jump and the glide to look round by.', hour: 8.3, zone: 'ironhaven',
        say: 'The door opens. Come back after dark to see which stones still glow.',
        at: facing(CRYPT.x - 17, CRYPT.z + 1.5, CRYPT.house[0], CRYPT.house[1]), setup: both },
      'ironhaven-crypt-rest': { name: 'The wayshrine by the Crypt of Embers', what: 'Morning on the heath, just outside the dungeon’s iron door, as if you had come up out of it. A wayshrine stands down the track ahead, where the grey fields end. Light it, and you can rest there and travel from it to the inn in the city, whose bed you have found.', hour: 8.3, zone: 'ironhaven',
        say: 'Follow the track ahead to the wayshrine and light it. From its rest you can travel to the city.',
        at: facing(CRYPT.x + 3, CRYPT.z, WAYSHRINES.ironhaven[0].x, WAYSHRINES.ironhaven[0].z), setup() { leaper(200); foundRest('ironhaven'); } },
      'ironhaven-vault-way': {   /* (`ironhaven-vault` until Session 3619, which is now the hall within) */ name: 'The way to the Vault of the Tide', what: 'Early morning on the lake’s north shore, at low water: an old paved way runs out across the lake bed to water’s great gate: rings of carved stone standing in the lake, with writing alight on them. The way is dry now. By mid-morning it is under water and by noon you must swim it; pairs of marker stones show where it runs. Go into the dark slit in the middle of it (E), and the way goes down under the lake. You have the great jump and the glide.', hour: 7, zone: 'ironhaven',
        say: 'Low water: the way is dry from four to eight, morning and evening, and swum around noon and midnight. The way in is the dark slit in the gate.',
        at: facing(VAULT.line[0][0] - 1.2, VAULT.line[0][1] - 9, VAULT.x, VAULT.z), setup: both },
      /* (the two links of Session 3712's drawing of it, standing at the real thing) */
      'vault-gate-a': { name: 'Water’s great gate, from the way', what: 'late afternoon on the old paved way at low water: the great gate before you, five rings of carved stone standing in the lake with its writing alight and things growing over it. Walk into the dark slit (E) to go down into the Vault of the Tide. You have the great jump and the glide', hour: 17, zone: 'ironhaven', say: 'Walk up to it, and go in.', at: facing(457, 14, VAULT.x, VAULT.z), y: VAULT.way, setup: both },
      'vault-gate-a-night': { name: 'Water’s great gate, from the city’s bridge by night', what: 'the same gate from the causeway into Ironhaven, half a kilometre off over the water, after dark', hour: 22.5, zone: 'ironhaven', say: 'Look east, over the water.', at: facing(3.6, 100, VAULT.x, VAULT.z), y: 218.7, setup: both },
      'ironhaven-workings': { name: 'The Old Workings, from the tower’s top', what: 'A clear morning on top of the winding tower in the mine’s bowl, 38 m up: the ore trestle runs from your feet over the rim of rock, turns, and goes down on tall timber legs over the city’s west wall and into its forges. Walk it, or take the stair inside the tower down to the mine. You have the great jump and the glide.', hour: 8.3, zone: 'ironhaven',
        say: 'Walk the trestle down: it runs over the city wall and into the forges. The stair behind you goes down to the mine.',
        at: facing(top[0], top[1], down[0], down[1]), y: WORKS.y.head, setup: both },
    };
  },
};
/* on the region's map: the canon's two names, and a draft */
mapMark('ironhaven', 'The Crypt of Embers', CRYPT.house[0] - 4, CRYPT.house[1], 'gate', { at: 'at the Crypt of Embers', near: 70, small: true });
mapMark('ironhaven', 'The Vault of the Tide', VAULT.x, VAULT.z, 'gate', { at: 'at the Vault of the Tide', near: 60, small: true, side: 'e' });
mapMark('ironhaven', 'The Old Workings', WORKS.mine.x, WORKS.mine.z, 'cave', { at: 'at the Old Workings', near: 60, small: true });
