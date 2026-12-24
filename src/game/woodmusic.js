// Which of the Deepwood's three pieces plays where you stand (Session 3494; core/wood.js plays them, core/
// wood-scores.js is what they are). The region is three bands from south to north, and the music follows them:
//
//   wood-road   the road and the farmland: south of the scarp's foot
//   wood-open   the open wood: the scarp and the upland above it, as far as the close wood's edge by An Dearg
//   wood-deep   under the great trees: the close wood north of that edge (where the region's danger is 3)
//
// A band's edge is not a line: the piece changes `MARGIN` metres past it and changes back that far before it, so
// that one who walks along an edge, or fights across it, does not hear the music turn over and over. The change
// itself is slow (wood.js, CROSS). What is asked is two distances the region's own land gives (world/deepwood.js,
// its `music`): metres north of the scarp's foot, and metres north of the close wood's edge.

export const WOODMUSIC = { margin: 30, scarp: 20 };
let was = null;
export function woodMood(north, deep) {
  const m = WOODMUSIC.margin;
  let now = deep > 0 ? 'wood-deep' : north > WOODMUSIC.scarp ? 'wood-open' : 'wood-road';
  if (was && now !== was) {
    /* past the edge between the two by the margin, or it is still what it was */
    const edge = (a, b) => (a === 'wood-deep' || b === 'wood-deep' ? Math.abs(deep) : Math.abs(north - WOODMUSIC.scarp));
    const far = was === 'wood-road' && now === 'wood-deep' || was === 'wood-deep' && now === 'wood-road';
    if (!far && edge(was, now) < m) now = was;
  }
  return (was = now);
}
