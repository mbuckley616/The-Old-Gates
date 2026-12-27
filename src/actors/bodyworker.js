/* People's bodies, and the farms' animals, cut on a thread beside the game (Session 3778). Asked by actors/bodies.js: `{ id, spec, level, own }` in, the
   same shape actors/figure-shape.js makes on the game's own thread out, to the bit, as bare arrays */
self.window = self;   /* (three.js, a classic script, hangs itself on the window) */
const early = []; self.onmessage = (e) => early.push(e.data);   /* (what is asked while this is still being read) */
await import('../../vendor/three.r170.min.js');
const { figureGeometry } = await import('./figure-shape.js'), { withOver } = await import('./figure-over.js');
async function cut({ id, spec, level, own, stock, far }) {
  try {
    const beast = stock && (await import('./farmstock.js')).buildStock(stock, far), g = beast ? beast.geo : withOver(figureGeometry(spec, level), own), at = {}, send = [g.index.array.buffer]; for (const k in g.attributes) { const a = g.attributes[k]; at[k] = [a.array, a.itemSize, a.normalized]; send.push(a.array.buffer); }
    postMessage({ id, at, index: g.index.array, figure: g.userData.figure, bones: beast ? beast.bones : null }, send);
  } catch (e) { postMessage({ id, bad: String(e) }); }
}
self.onmessage = (e) => cut(e.data); for (const d of early) cut(d);
