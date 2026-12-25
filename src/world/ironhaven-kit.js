/* Ironhaven, piece 1: the house kit: one house, near and far, in the two looks (grey and iron; pale and tile), and the rule that lays a district out and merges it (docs/regions/ironhaven.md, "in what order").
   An empty place kept for it (25 Dec 2026), so that the session which builds this piece edits this file and no line
   another piece edits. Everything of the piece lives here or in files of its own beside this one:
   - `build(g, zone)` is called once, the first time the region is loaded, in the order of `order`; what it returns
     is kept in `G.builtOf.ironhaven.kit`.
   - `replaces` names the grey stand-ins of `world/ironhaven.js` this piece has built for real
     ('wall', 'keep', 'beacon', 'stack', 'mage', 'statue', 'bank'): they are then not drawn.
   - `jumps(kit)` returns this piece's jump-ins, as rows of `JUMPS` (`game/jumps.js`); `kit` holds what a row there
     is written with: `facing`, `leaper`, `glider`, `runner`, `blooded`, `seasoned`, and `S`.
   `PLAN`, `H`, `cityY`, `streetY`, `lakeD` and `tideAt` are imports from `./ironhaven.js`, which imports nothing of this */
export const KIT = {
  id: 'kit', order: 1, replaces: [],
  build(g, zone) { },
  jumps(kit) { return {}; },
};
