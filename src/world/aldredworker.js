/* Aldred's figure, carved on a thread of its own (Session 3669). Started by `statueAside` (world/aldredstatue.js) for a
   start that is made in Ironhaven: the carving is the longest single thing in the city, it asks nothing of the game, and
   here it goes on while the land is made. The same code gives the same figure to the last bit; world/aldredfigure.js is
   where it is written, and builds it itself if this never answers */
self.window = self;   /* (three.js, a classic script, hangs itself on the window) */
await import('../../vendor/three.r170.min.js');
const { buildFigure } = await import('./aldredfigure.js'), scale = +new URL(self.location.href).searchParams.get('scale');
for (const detail of [1, 0]) {
  const g = buildFigure({ scale, detail }), out = { scale, detail, at: {}, index: g.index.array };
  for (const k in g.attributes) out.at[k] = [g.attributes[k].array, g.attributes[k].itemSize];
  postMessage(out, [out.index.buffer, ...Object.values(out.at).map(([a]) => a.buffer)]);
}
