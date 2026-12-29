/* The Mark, piece 11: the heights (the contract: world/mark-parts.js; Session 4013). Three places off the road, each a power's and each somebody's to come back from without it:
     mark-heights-farm.js     a farm on a ledge that only a glider reaches, and its hearth
     mark-heights-fall.js     a frozen fall, climbed by the great leap or slid down beside, with a cave behind it
     mark-heights-slide.js    a slope of snow that lets go, and mark-heights-snow.js, the snow
   Their numbers, and the ground they need, are mark-heights-plan.js; what they share is mark-heights-kit.js.
   Every name on the screen here is a plain draft */
import { mapMark } from './mapmarks.js';
import './mark-heights-sounds.js';
import { F, FALL, FARM, LAND, S } from './mark-heights-plan.js';
import * as Fall from './mark-heights-fall.js';
import * as Farm from './mark-heights-farm.js';
import * as Slide from './mark-heights-slide.js';

const box = (F, X0, X1, D0, D1) => { const P = [F.at(X0, D0), F.at(X1, D0), F.at(X0, D1), F.at(X1, D1)], x = P.map((p) => p[0]), z = P.map((p) => p[1]); return { box: [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)] }; };
const P_ = F.path.map(([X, D]) => { const [x, z] = FALL.at(X, D); return { x, z }; });
const [fx, fz] = FALL.at(0, 0), [ax, az] = FARM.at(0, 0);
mapMark('mark', 'The Frozen Fall', fx, fz, 'falls', { side: 's', small: true, at: 'at the frozen fall', near: 60 });
mapMark('mark', 'The Ledge Farm', ax, az, 'post', { side: 's', small: true, at: 'at the farm on its ledge', near: 45 });
mapMark('mark', 'The Loose Slope', S.x + 60, S.z, 'land', { small: true, at: 'at the loose slope', near: 90 });

export const HEIGHTS = {
  id: 'heights', order: 11, replaces: ['farm', 'fall'], land: LAND, holes: Fall.holes(),
  clear: [box(FALL, -34, 40, -26, 58), ...[-96, -80, -64, -48, -32].map((X, i) => { const [x, z] = FALL.at(X, 14 + i * 5); return { x, z, r: 14 }; }), box(FARM, -34, 40, -46, 30), { box: [S.x - 44, S.x + S.run + 22, S.z - S.half - 8, S.z + S.half + 34] }],
  names: [[fx, fz, 46, 'The Frozen Fall'], [ax, az, 24, 'The Ledge Farm'], [S.x + 62, S.z, 74, 'The Loose Slope']],
  paint(T) { T.fill([FARM.at(-17, -9), FARM.at(9.5, -9), FARM.at(9.5, 10), FARM.at(-17, 10)], '#700000', 2.5); T.fill([FALL.at(-27, -16), FALL.at(17, -16), FALL.at(17, 12), FALL.at(-27, 12)], '#00a000', 2); /* a breath of paint nobody can see, under the snow that slides: no lone tree or bush is set where the ground is painted */ T.fill([[S.x - 6, S.z - S.half - 5], [S.x + S.run - 8, S.z - S.half - 5], [S.x + S.run - 8, S.z + S.half + 5], [S.x - 6, S.z + S.half + 5]], '#0c0000', 2); T.stroke(P_, 3, '#600000', 0.8); },
  *build(g, zone) { const out = { chests: [], spots: [], fires: [], smokes: [], lit: [] }; for (const p of [Fall, Farm, Slide]) yield* p.build(g, zone, out); return out; },
  life: Farm.life, lifts: Farm.lifts,
  tick(dt, p, hour) { Farm.tick(dt, p, hour); Slide.tick(dt, p); },
  views: [{ jump: 'mark-fall', name: 'The Mark: the frozen fall' }],
  jumps: (kit) => ({ ...Fall.jumps(kit), ...Farm.jumps(kit), ...Slide.jumps(kit) }),
};
