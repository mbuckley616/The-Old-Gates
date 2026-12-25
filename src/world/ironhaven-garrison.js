/* Ironhaven, piece 8: the Garrison and the Close: the Barracks, the drill ground, the chapel, the Scholar’s Guild and its tower, the High Bridge (docs/regions/ironhaven.md, "in what order").
   An empty place kept for it (25 Dec 2026), so that the session which builds this piece edits this file and no line
   another piece edits. Everything of the piece lives here or in files of its own beside this one:
   - `build(g, zone)` is called once, the first time the region is loaded, in the order of `order`; what it returns
     is kept in `G.builtOf.ironhaven.garrison`.
   - `replaces` names the grey stand-ins of `world/ironhaven.js` this piece has built for real
     ('wall', 'keep', 'beacon', 'stack', 'mage', 'statue', 'bank'): they are then not drawn.
   - `jumps(kit)` returns this piece's jump-ins, as rows of `JUMPS` (`game/jumps.js`); `kit` holds what a row there
     is written with: `facing`, `leaper`, `glider`, `runner`, `blooded`, `seasoned`, and `S`.
   `PLAN`, `H`, `cityY`, `streetY`, `lakeD` and `tideAt` are imports from `./ironhaven.js`, which imports nothing of this */
export const GARRISON = {
  id: 'garrison', order: 8, replaces: [],
  build(g, zone) { },
  jumps(kit) { return {}; },
};
