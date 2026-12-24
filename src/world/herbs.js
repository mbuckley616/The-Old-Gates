// The herbs a player picks (Session 3495): what each plant looks like, and where the two newer ones grow.
//
// Three herbs go into the flask (game/brew.js). Moonwort was the only one that grew: fourteen in the river meadows
// (world/build.js) and seven in the hermit's beds (world/hermitage.js), and those rows stand as they stood. Yarrow is
// the herb for stamina, in the Stamina Tonic's place (his word of 24 Dec 2026: "Yes, replace the stamina tonic with a
// herb"); its name is a plain draft, a real plant of dry banks and field edges. Bluecap was only ever sold; it now
// grows too, a little, where the game's own line for it says: on damp stone where the light is poor.
//
// The three are told apart at a glance, by shape before colour:
//   moonwort  one leafy stem to the knee, bent over at the top, and one pale bell hanging from it
//   yarrow    tall, three thin stems to the knee and over, each under a flat plate of yellow-white flower
//   bluecap   a grey stone knee high with squat mushrooms on it, their caps a hard blue
// A row is { id, kind, x, z, y, zone }: `id` is of place and index and survives a reload (the world's flag
// `herb:<id>`), `kind` is the item's id (none: moonwort), `zone` the region's outdoors it stands in (none: the vale).
// game/play.js draws each with `plant`, offers it with `LABEL`, and gives `kind` when it is picked; a picked plant is
// back on the third day, as moonwort always was.
import { Mesher, SURF } from './kit.js';
import { rng } from '../core/util.js';
import * as Land from './land.js';

export const LABEL = { moonwort: 'Gather moonwort', yarrow: 'Gather yarrow', bluecap: 'Gather bluecap' };
const DRAW = {
  /* one stem to the knee with leaves up it in a spiral, and one pale bell that hangs from its bent top. Until this
     session it stood a hand high (0.27 m) and the meadow's grass, half a metre of it, hid every one: the same plant,
     grown tall enough to be seen */
  moonwort(M) {
    M.ink(0x5a8054, 0, 0.1).box(0, 0.33, 0, 0.016, 0.33, 0.016).box(0.05, 0.67, 0, 0.06, 0.014, 0.014);
    for (let i = 0; i < 6; i++) { const a = i * 1.257; M.ink(0x7c9c74, 0, 0.12).box(Math.cos(a) * 0.1, 0.06 + i * 0.085, Math.sin(a) * 0.1, 0.1, 0.008, 0.05, -a); }
    M.ink(0xdfe9ff, SURF.plain, 0).drum(0.11, 0.5, 0, 0.085, 0.03, 0.16, 7, true).drum(0.11, 0.47, 0, 0.11, 0.085, 0.03, 7, false);
  },
  /* three stems of different heights, a few feathered leaves low on each, and a flat head: the plate is the plant */
  yarrow(M, R) {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + R.range(0, 0.8), d = 0.05 + i * 0.045, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.5 + i * 0.1 + R.range(-0.04, 0.05);
      M.ink(0x6f8a4a, 0, 0.08).box(x, h / 2, z, 0.011, h / 2, 0.011);
      for (let k = 0; k < 3; k++) { const la = a + k * 2.2; M.ink(0x86a05c, 0, 0.1).box(x + Math.cos(la) * 0.07, 0.1 + k * 0.1, z + Math.sin(la) * 0.07, 0.07, 0.006, 0.022, -la); }
      M.ink(0xf3e9a8, SURF.plain, 0.04).drum(x, h, z, 0.03, 0.115, 0.03, 7, true).drum(x, h + 0.03, z, 0.115, 0.09, 0.016, 7, true);
    }
  },
  /* a stone that stands over the grass, knee high, and five caps on it and against it: big for a mushroom, or the
     grass (half a metre of it) hides the lot */
  bluecap(M, R) {
    M.ink(0x7d7f7a, SURF.stone, 0.1).box(0, 0.24, 0, 0.36, 0.3, 0.28, R.range(0, 3)).box(0.2, 0.14, 0.2, 0.22, 0.2, 0.18, R.range(0, 3));
    for (let i = 0; i < 5; i++) {
      const top = i < 3, a = i * 1.5 + R.range(0, 0.5), d = top ? 0.14 : 0.46, x = Math.cos(a) * d, z = Math.sin(a) * d, y = top ? 0.52 : 0.3, r = 0.1 + R.range(0, 0.05), h = 0.12 + R.range(0, 0.08);
      M.ink(0xd9d6c4, SURF.plain, 0.04).box(x, y + h / 2 - (top ? 0 : 0.3), z, 0.025, h / 2 + (top ? 0 : 0.15), 0.025);
      M.ink(0x2f66d6, SURF.plain, 0.03).drum(x, y + h, z, r, r * 0.5, 0.07, 8, true);
    }
  },
};
/* one plant's mesh, where it stands */
export function plant(h) {
  const kind = DRAW[h.kind] ? h.kind : 'moonwort', M = new Mesher(9), R = rng('herb:' + h.id);
  M.at(h.x, h.y, h.z, kind === 'moonwort' ? h.x : R.range(0, 6.28)); DRAW[kind](M, R);
  const mesh = M.mesh('herb'); mesh.castShadow = false; return mesh;
}

/* Where they grow. A patch is a middle, a reach and a count; its plants are scattered from a stream of the patch's
   own, on ground that suits the herb: dry (`dry` metres over the water at least), walked on, off the road and the
   cobbles and out of the crop. `shade`: under trees is no bar (bluecap). */
export const PATCHES = {
  vale: [
    { id: 'yw-hill', kind: 'yarrow', x: 34, z: 512, r: 9, n: 4, dry: 2.4 },       /* the crypt hill's brow, by the first wayshrine: the one a new character walks past */
    { id: 'yw-post', kind: 'yarrow', x: 8, z: 112, r: 9, n: 3, dry: 2.4 },        /* the verge north of the village, by the signpost */
    { id: 'yw-mill', kind: 'yarrow', x: -150, z: 262, r: 10, n: 4, dry: 2.4 },    /* the pasture's edge under the old windmill */
    { id: 'yw-bank', kind: 'yarrow', x: 170, z: 158, r: 9, n: 4, dry: 2.4 },      /* the dry bank over the river meadows east of the bridge road, moonwort below it: the jump-in `herbs` */
    { id: 'bc-bank', kind: 'bluecap', x: 172, z: 157, r: 7, n: 3, dry: 0.7, shade: true },   /* stones at the foot of that bank */
    { id: 'bc-den', kind: 'bluecap', x: 40, z: -350, r: 8, n: 3, dry: 1.2, shade: true },    /* under the trees south of the Crown's camp */
  ],
  deepwood: [
    { id: 'dw-yw-road', kind: 'yarrow', x: 772, z: 388, r: 8, n: 4, dry: 2 },     /* the roadside by the waystone, where the farmland begins */
  ],
};
/* the rows of a region's patches, on its land as it is loaded: call it while that region is the one loaded. `ok`
   may refuse a place for reasons of the caller's (something built there) */
export function herbRows(region, ok) {
  const out = [];
  for (const p of PATCHES[region] || []) {
    const R = rng('herbs:' + p.id);
    for (let i = 0, n = 0; i < 300 && n < p.n; i++) {
      const a = R.range(0, 6.2832), d = Math.sqrt(R.range(0, 1)) * p.r, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = Land.heightAt(x, z);
      if (y < Land.waterAt(x, z) + p.dry) continue;
      if (Math.abs(Land.heightAt(x + 1, z) - Land.heightAt(x - 1, z)) > 1.2 || Math.abs(Land.heightAt(x, z + 1) - Land.heightAt(x, z - 1)) > 1.2) continue;
      if (region === 'vale' && (Land.maskAt(x, z, 0) > 0.15 || Land.maskAt(x, z, 1) > 0.15 || Land.maskAt(x, z, 2) > 0.5)) continue;
      if (!p.shade && Land.forestAt(x, z, y) > 0.55) continue;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6) || (ok && !ok(x, z, y))) continue;
      out.push({ id: p.id + ':' + n, kind: p.kind, x, z, y, zone: region }); n++;
    }
  }
  return out;
}
