/* global THREE */
/* Ironhaven, piece 6: Low Town: the Market Hall, the inn, its houses (docs/regions/ironhaven.md, "in what order"; Session 3546).
   Where a traveller arrives: the working town inside the Lake Gate, grey stone and slate, crowded and tall.
   - ITS HOUSES are the kit's (`ironhaven-kit.js`, look 'grey'), laid along the streets of `ironhaven-lowtown-plan.js`:
     one near mesh and one far, switched by the kit itself.
   - ITS PAVING (`ironhaven-lowtown-paving.js`): setts in the streets, flags in the market place and the alleys.
   - THE MARKET HALL (`ironhaven-lowtown-hall.js`): an open arcade 46 m long under an upper hall and a slate roof,
     walked through, its roof stood on. A great building: one mesh near and one far.
   - THE INN (`ironhaven-lowtown-inn.js`): a shell, with a carriage arch through it to a yard. A great building.
   - THE MARKET PLACE'S THINGS and the lamps at the corners (`ironhaven-lowtown-props.js`).
   Nobody lives here: no person, shop, quest, line of talk, enemy, chest, bed or rest point; the inn has no name.
   `build` is called once, the first time the region is loaded; what it returns is `G.builtOf.ironhaven.lowtown` */
import { G } from '../game/ctx.js';
import { PLAN, cityY } from './ironhaven.js';
import { layDistrict, watch, bareStreets } from './ironhaven-kit.js';
import { BOX, ROWS, KEEP, PAVED, MARKET, HALL, INN, MEETS } from './ironhaven-lowtown-plan.js';
import { paving } from './ironhaven-lowtown-paving.js';
import { hall } from './ironhaven-lowtown-hall.js';
import { inn } from './ironhaven-lowtown-inn.js';
import { props } from './ironhaven-lowtown-props.js';

/* how far from the district's box the paving, the market's things and the two great buildings' near finish are drawn */
const SEEN = { near: 150, small: 230 };
const state = { bared: null };
/* no grass through the paving: the land's mask is made again each time the region is loaded (the kit's `bareStreets`) */
const BARE = [...PAVED.map((p) => ({ pts: p.pts, wide: p.wide + 1.2 })),
  { pts: [[MARKET.x0 - 1, (MARKET.z0 + MARKET.z1) / 2], [MARKET.x1 + 1, (MARKET.z0 + MARKET.z1) / 2]], wide: MARKET.z1 - MARKET.z0 + 2 },
  { pts: [[HALL.x - HALL.hx - 2, HALL.z - 0.5], [HALL.x + HALL.hx + 2, HALL.z - 0.5]], wide: 2 * HALL.hz + 5 },
  { pts: [[INN.x0 - 1, (INN.z0 + INN.z1) / 2 + 1], [INN.x1 + 1, (INN.z0 + INN.z1) / 2 + 1]], wide: INN.z1 - INN.z0 + 6 }];
const bare = () => { state.bared = G.region === 'ironhaven' ? bareStreets(BARE) : null; };
G.on('region', bare);

function build(g, zone) {
  const t0 = performance.now();
  const D = layDistrict({ id: 'lowtown', look: 'grey', bounds: [BOX[0] - 0.4, BOX[1] + 0.4, BOX[2] - 0.4, BOX[3] + 0.4], ok: (x) => Math.abs(x) >= 29.9, streets: ROWS, keep: KEEP });
  D.add(g, zone);
  const W = watch(g, [D]);
  const lamps = [];
  const P = paving(), H = hall(zone, lamps), I = inn(zone, lamps), T = props(zone, lamps, D);
  for (const m of [P, H.near, H.far, I.near, I.far, T.near, T.far]) g.add(m);
  if (G.fx && G.fx.lamps) for (const l of lamps) { l.zone = 'ironhaven'; G.fx.lamps.push(l); }   /* a halo round each lantern once it is dark (fx/fx.js) */
  /* which finish of the things that are not houses is drawn: asked with the houses' own switch, by where the player stands */
  const cx = (BOX[0] + BOX[1]) / 2, cz = (BOX[2] + BOX[3]) / 2, hx = (BOX[1] - BOX[0]) / 2, hz = (BOX[3] - BOX[2]) / 2;
  let was = -1;
  W.each = () => {
    const p = G.player && G.player.pos; if (!p) return;
    const d = Math.hypot(Math.max(0, Math.abs(p.x - cx) - hx), Math.max(0, Math.abs(p.z - cz) - hz)), k = d < SEEN.near ? 0 : d < SEEN.small ? 1 : 2; if (k === was) return; was = k;
    for (const B of [H, I, T]) { B.near.visible = k === 0; B.far.visible = k !== 0; }
    P.visible = k < 2;
  };
  bare();
  return { district: D, paving: P, hall: H, inn: I, props: T, lamps, ms: performance.now() - t0, MEETS };
}

export const LOWTOWN = {
  id: 'lowtown', order: 6, replaces: [],
  build,
  jumps({ facing, leaper, S }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    const C = PLAN.crag;
    return {
      'ironhaven-market': { name: 'Ironhaven’s market place', what: 'A clear morning at the south edge of the market place in Low Town, the working town just inside the city’s great gate. Ahead across the stalls is the Market Hall: an open arcade 46 m long that you can walk through, with a hall over it and a slate roof you can stand on. Tall grey houses stand round the other three sides, most with shop fronts. Nobody is here yet: no traders, no shop, nothing to buy. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'The market place. Walk under the Market Hall’s arches, then jump onto its roof.',
        at: facing(HALL.x, MARKET.z1 - 4, HALL.x, HALL.z), setup },
      'ironhaven-lowtown': { name: 'Ironhaven: a street in Low Town', what: 'A clear morning at the foot of Low Town’s east main street, where it leaves the street under the south wall. It climbs ahead of you between tall grey houses, bent so that the rock and the keep stand at its head. The inn is a short way to your left along the wall, the first big house inside the gate; it has no name yet and nobody in it. Lanes and alleys run off both sides. You have the great jump and the glide.', hour: 9.5, zone: 'ironhaven',
        say: 'A street in Low Town, climbing toward the keep. The inn is to your left along the wall.',
        at: facing(146, -103, 140 + (C.x - 140) * 0.12, -130), setup },
    };
  },
};
