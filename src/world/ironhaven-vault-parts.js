/* The Vault of the Tide, its pieces (Session 3619): the one list, and how a piece joins on. V0 (the tide, the plain shell, the three
   bells) is `ironhaven-rooms-vault.js` and the modules named `ironhaven-vault-*`. A LATER PIECE EDITS NONE OF THEM. It is a module
   of its own, `ironhaven-vault-<what>.js`, that exports one row, and it is listed here on two lines: an import and a place in
   `PIECES`, both in the order of the alphabet.

     export const GIANT = {
       id: 'giant',
       replaces: ['giant'],            the parts of the plain shell it has built for real, which are then neither drawn nor solid.
                                       Their names: 'way' (the stair under the lake), 'wall' (the hall's round wall and its arches),
                                       'dome' (roof and eye), 'floor' (paving, pools), 'deep' (the last pool), 'quay', 'rim' (the rim stair),
                                       'twins' (the two double stairs), 'pier' (the far landing), 'bridge', 'giant', 'pillars' (the pillar
                                       hall and its passage), 'well' (and its ledge), 'gallery', 'gates', 'lamps', 'dark' (the well's and
                                       the pillar hall's gloom), 'dead' (the enemies)
       build(k) { … },                 called once, as the hall is first entered. `k` is what it is handed (below). What it returns is what
                                       a region's build returns, each optional: `chests`, `spots`, `fires`, `glows`, `lamps`, `smokes`
       bells: [{ id, x, y, z, hang, r, pitch, mesh, solid }],   a bell with the id of one of the three takes its place (the same
                                       bell, moved or carved); a new id is a fourth. `mesh` is drawn instead of the plain one
       strikes: (bell, coming) => …,   told that a bell has rung and the water has begun to move
       struck: (bell) => …,            told of every blow on a bell, those that moved nothing with them
       wet(L, was, dt, t) { … },       each frame you are in the hall: the water's top now and a frame ago, the frame, and seconds
                                       since the bell (over T.SECS: it is still). Whoever cares when the water passes a height asks
                                       `was > h && L <= h` (uncovered) or `was < h && L >= h` (covered)
       ask(p, dt) { … },               each frame too, for whatever else it does
       light: (L) => { … },            each frame, the hall's own light, to be made less (the great gate as it wakes)
       hush: () => 1,                  how much of the water one hears where they stand, 1 all of it (the room behind the flood door)
       last: () => y,                  the last pool's top while the tide is out, if not T.OUT (V4: the great bell lets it go; one owner)
       foes: [{ id: 'vault:…', … }],   its enemies, as rows of a region's `foes`; `zone` is put on for it. One with `sinks: true`
                                       does not float: it walks the bottom, and looks up
       pale: false,                    if false, the pale thing of V0 is not made (V4 has its own)
       jumps: (kit) => ({ … }),        its jump-ins, each id beginning `ironhaven-vault-`
     };

   WHAT `build` IS HANDED (`k`):
     k.T           every number (`ironhaven-vault-plan.js`), and k.plan the functions there: ground, roof, rimY, wayY, twinY, at, angle
     k.group       where to draw: `k.group.add(mesh)`; `matrixAutoUpdate` is off on what the kit makes
     k.zone        what is solid: k.zone.box, wall, circle, prism, floor (world/collide.js). THE GROUND IS NOT A PIECE'S TO CHANGE: it is
                   `ground` in the plan, and a carving stands on it or in front of it. Whatever is solid under y 58 must have
                   nothing open beneath it (it stands on the floor), or a swimmer the water lifts will meet its underside
     k.mesher(n)   a Mesher (world/kit.js), and k.mesh(M, name, { cast }) its mesh in the hall's own stone, which is dark and runs with
                   water where the tide has left it, and goes into the dark under it. Use it for all that stands in the hall
     k.stone(m)    the same for a mesh made another way: gives it that material (it must have a `color` attribute)
     k.tide        `ironhaven-vault-tide.js`: k.tide.level(), moving(), coming(), ring(id), since()

   SINCE SESSION 3649. What of the walls is solid is boxes of their own (`ironhaven-vault-solid.js`), at the lines where `ground` turns to rock: they
   stay whatever part is replaced, so a piece adds what is solid of its carving and never a wall again. The giant is `ironhaven-vault-giant.js`, and
   `marbleMaterial()` there is its stone, for whatever else is to be of it. The hall's music is by the water and by nothing else: `moving() && !isIn()`
   plays the drain's piece, `T.SECS` long and laid against `since()`; so any bell that lets the water out has it, and a new bell need do nothing for it.

   WHO WANTS WHAT: V1 replaces 'way', 'wall', 'dome', 'quay', 'rim', 'twins'; V2 'giant', 'bridge'; V3 'pillars', 'well', 'gallery',
   'pier'; V4 'deep' and `pale`, with `last`; V5 'dead'. */

import { DEEPS } from './ironhaven-vault-deep.js';
import { GREATGATE } from './ironhaven-greatgate.js';   /* water's great gate: its writing through the hall, and the gate itself at the bottom (Session 3788) */
import { WAY } from './ironhaven-vault-way.js';
import { WELL } from './ironhaven-vault-well.js';

export const PIECES = [
  DEEPS,
  GREATGATE,
  WAY,
  WELL,
];
export const gone = (part) => PIECES.some((p) => p.replaces && p.replaces.includes(part));
