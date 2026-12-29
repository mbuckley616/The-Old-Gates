/* The Mark, piece 4: the terraces past the river, with the ravine (Session 4026). What a piece is and what its row may hold: the head of world/mark-parts.js. Its ground: s 306 to 560, w -84 to -322.
   What makes this side its own is the ravine (world/mark-west-ravine.js): the houses along both its lips stand half out over it on timber, one over another up the cliff, and look across at each other;
   three bridges of stone cross it, and a path goes up under all of it beside a frozen beck, from the lowest terrace to the fall it comes from, with a stair out to the third terrace and the fifth.
   Each terrace has its own trade. From the water up: fish; boats and iron; the inn on the ravine; the road out to the loch; timber and hides; the market end; the captains' cousins, who have halls and the view, and the gate to the road north.
     The stair's ground begins at s 340 (piece 3). Until its row has replaced the grey `street`, the bare terrace from 306 to 340 is laid here, so that there is no hole */
import { begin } from './mark-kit.js';
import { PARTS } from './mark.js';
import { CITY, STAIRS, level, front, on, off } from './mark-plan.js';
import { rng } from '../core/util.js';
import * as Ravine from './mark-west-ravine.js';

const END = 556, EDGE = 340, S = CITY.ravine, deckOf = (k) => level(k) + 0.12;
/* the houses on the lips: [terrace, side (-1 the seaward lip, 1 the other), metres back from the terrace's front to its middle, half its width, how far it hangs out, what else]. The bridges come in at
   9 metres back on the second, fourth and sixth terraces, and nothing stands within 6 of them there */
const LEAN = [
  [1, -1, 20.5, 3.9, 2.6, { storeys: 2, wood: 1 }], [1, -1, 29.2, 3.6, 2.0, { storeys: 1, wood: 5 }], [1, 1, 21, 4.1, 3.0, { storeys: 2, wood: 2 }],
  [2, -1, 5.6, 4.2, 3.2, { storeys: 2, wood: 6 }], [2, -1, 15.6, 4.2, 2.4, { storeys: 3, wood: 0 }], [2, 1, 6, 3.8, 2.6, { storeys: 2, wood: 7 }], [2, 1, 15, 4.2, 3.4, { storeys: 3, wood: 3 }], [2, 1, 28.6, 4, 2.2, { storeys: 1, wood: 1 }],
  [3, -1, 20.6, 4.1, 3.2, { storeys: 3, wood: 2 }], [3, 1, 21, 3.8, 2.8, { storeys: 2, wood: 0 }],
  [4, -1, 5.4, 3.9, 3.4, { storeys: 3, wood: 1, id: 'over', opens: true }], [4, -1, 14.4, 4.0, 2.6, { storeys: 2, wood: 5 }], [4, 1, 5.8, 4.1, 2.8, { storeys: 2, wood: 6 }], [4, 1, 14.8, 3.7, 3.4, { storeys: 3, wood: 2 }, 3],
  [5, -1, 21, 4.1, 3.4, { storeys: 2, wood: 0 }], [5, -1, 29.6, 3.7, 2.8, { storeys: 3, wood: 4 }], [5, 1, 21.4, 4.2, 3.2, { storeys: 3, wood: 7 }],
  [6, -1, 6.4, 4.4, 3.4, { storeys: 2, wood: 2 }], [6, 1, 6.6, 4.4, 3.4, { storeys: 2, wood: 1 }], [6, 1, 17, 4.1, 2.8, { storeys: 1, wood: 6 }],
];
/* the way up the ravine: flights of it on the inward side of the beck, [from, to] metres north of the line; between two of them it is trodden snow. And the two stairs out, along the walls */
const PATH = 5.6, FLIGHTS = [[128, 150], [166, 188], [204, 226], [242, 264], [284, 306]], OUT = [[2, -1, 151.5], [4, 1, 210]];

const BOX = (() => { const Q = [[EDGE - 2, -82], [END + 2, -82], [END + 2, -324], [EDGE - 2, -324]].map(([s, w]) => on(s, w)), X = Q.map((p) => p[0]), Z = Q.map((p) => p[1]); return [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)]; })();
function sunk(x, z, h) {
  const [s, w] = off(x, z), into = -w - CITY.shore, k = Math.floor(into / CITY.deep), e = Math.abs(s - S); if (k < 0 || k >= CITY.n || s < (k > 1 ? EDGE : CITY.harbour[1]) - 1 || s > END + 1) return h;
  const b = into - k * CITY.deep, y = level(k);
  /* the ravine's banks go straight down behind its walls, not leaning out through them */
  if (e < 15.6) return Math.min(h, -6 + Math.max(0, into - 3) * 0.36);
  if (e < 22) return Math.min(h, y - 0.36);
  for (const u of [2, 5]) if (s > 516 && ((k === u && b > 24) || (k === u + 1 && b < 3.6))) return Math.min(h, level(u) - 0.36);   /* (under the two roads' banks) */
  return b < 9 && h <= y + 0.6 ? Math.min(h, y - 0.36) : h;
}

function* build(g, zone) {
  const D = begin(g, zone, { id: 'west' }), V = Ravine.begin(), r = rng('mark:west:lean'), open = [], stair = PARTS.find((p) => p.id === 'street');
  const bare = !(stair && (stair.replaces || []).includes('street'));
  for (let k = 0; k < CITY.n; k++) D.terrace({ k, s: [k > 1 ? (bare ? CITY.street : EDGE) : CITY.harbour[1], END] });
  for (const t of STAIRS) if (t.side && t.s > CITY.street) D.stair(t);
  yield;
  /* the bridges' ends are open; the houses close the rest */
  for (const [k, side] of OUT) open.push({ k, side, z0: -front(k) + CITY.deep - 3.8, z1: -front(k) + CITY.deep - 0.6 });
  for (const k of [1, 3, 5]) for (const side of [-1, 1]) open.push({ k, side, z0: -front(k) + 9 - 4.7, z1: -front(k) + 9 + 4.7 });
  for (const [k, side, back, half, over, o, drop] of LEAN) {
    const depth = 9.6 + (half - 3.6), s = S + side * (Ravine.LIP - 0.4 - over + depth / 2), w = front(k) - back;
    const h = D.house({ kind: 'hall', id: `lean:${k}:${side < 0 ? 'e' : 'w'}:${Math.round(back)}`, s, w, y: deckOf(k), face: side < 0 ? 'out' : 'in', front: 'gable', width: half * 2, depth, up: 0.28, porch: false, ...o });
    h.s = s; h.w_ = w; Ravine.prop(V, h, side, half, r, drop); const z = -w; open.push({ k, side, z0: z - half - 0.05, z1: z + half + 0.05 });
  }
  yield;
  for (const side of [-1, 1]) { open.push({ k: 0, side, z0: 112.6, z1: 117.4 }); Ravine.ramp(V, side, 112.8, 117.2); }
  Ravine.fronts(V, (k) => (k > 1 ? (bare ? CITY.street : EDGE) : CITY.harbour[1]), END);
  Ravine.sides(V, open); yield; Ravine.bridges(V); yield; Ravine.beck(V, 108, 326); Ravine.head(V, 326, 368); yield;

  /* ---- the way up through it ---- */
  const bed = Ravine.bed, fl = (s, z0, z1, y0, y1, half) => D.stair({ s, w0: -z0, w1: -z1, y0, y1, half });
  for (const [a, b] of FLIGHTS) fl(S + PATH, a, b, bed(a, PATH) - 0.06, bed(b, PATH) - 0.06, 1.5);
  for (const [k, e, z0] of OUT) { const z1 = -front(k) + CITY.deep - 4; fl(S + e * 10.7, z0, z1, bed(z0, e * 10.7) - 0.06, level(k), 1.5); Ravine.landing(V, e, z1 - 0.1, z1 + 3.4, deckOf(k)); }

  D.thing('fire', { s: S + 6.6, w: -314, y: bed(314, 6.6) + 0.05 }); D.thing('bench', { s: S + 8.6, w: -316, y: bed(316, 8.6) + 0.05, face: 'out' });   /* (somebody sits up here under the ice) */

  /* ---- by hand, a terrace at a time ---- */
  const at = (k, back) => front(k) - back, y = deckOf;
  /* the lowest: fish, stores and boats, and the ravine's mouth with boats drawn up in it */
  for (const [s, b] of [[374, 9], [398, 7], [428, 12], [486, 8], [520, 8]]) D.thing('fish', { s, w: at(0, b), y: y(0) });
  D.house({ kind: 'tower', id: 'tower:0', s: 547, w: at(0, 8), y: y(0), width: 10, tall: 24, face: 'cliff' });
  for (const [x, z, e] of [[-7, 106, 'cliff'], [5.6, 104.5, 'cliff']]) D.thing('boat', { s: S + x, w: -z, y: bed(z, x) + 0.05, face: e });
  /* the second: iron, and boats being mended */
  D.house({ kind: 'smithy', id: 'smithy', s: 407, w: 'back', k: 1, opens: true }); for (const s of [390, 420, 484, 514]) D.thing('boat', { s, w: at(1, 6.5), y: y(1), face: 'cliff' }); D.thing('nets', { s: 402, w: at(1, 2), y: y(1), face: 'cliff' });
  /* the third: the inn, that stands across the terrace's end and has the ravine at its back */
  D.house({ kind: 'tower', id: 'tower:2', s: 368, w: at(2, 7.4), y: y(2), width: 10.5, tall: 25, face: 'cliff' });
  D.house({ kind: 'inn', id: 'inn', s: 414, w: 'back', k: 2, opens: true }); for (const s of [404, 424]) { D.thing('fire', { s, w: at(2, 14), y: y(2) }); D.thing('bench', { s: s + 2.4, w: at(2, 14), y: y(2) }); }
  /* the fourth: the road to the loch goes out between two towers */
  for (const [b, n] of [[4.6, 's'], [22.6, 'n']]) D.house({ kind: 'tower', id: 'gate:' + n, s: 545, w: at(3, b), y: y(3), width: 7.4, tall: 15, face: 'out' }); for (const b of [9.8, 17.4]) D.thing('banner', { s: 539.5, w: at(3, b), y: y(3), face: 'out' });
  D.thing('sledge', { s: 524, w: at(3, 5), y: y(3) }); D.thing('sledge', { s: 519, w: at(3, 5.4), y: y(3) }); D.thing('fire', { s: 533, w: at(3, 21), y: y(3) }); D.thing('logs', { s: 529, w: at(3, 24), y: y(3) });
  /* the fifth: timber and hides */
  for (const [s, what] of [[352, 'hides'], [366, 'logs'], [378, 'hides'], [474, 'logs'], [516, 'hides'], [530, 'logs']]) D.thing(what, { s, w: at(4, 6.6), y: y(4) }); D.house({ kind: 'tower', id: 'tower:4', s: 548, w: at(4, 8), y: y(4), width: 9, tall: 21, face: 'cliff' });
  /* the seventh: halls, the greatest of them open */
  D.house({ kind: 'hall', id: 'cousins', s: 398, w: 'back', k: 6, front: 'side', width: 19, depth: 11, storeys: 2, crest: 1, opens: true }); for (const s of [386, 410]) D.thing('fire', { s, w: at(6, 15), y: y(6) }); for (const s of [382, 398, 414]) D.thing('banner', { s, w: at(6, 3), y: y(6), face: 'water' });
  /* and at its west end the road north begins, over the moor to the pass (w -304, `ROADS.north`): out between two towers as the loch's does, with a fire, sledges to be loaded and a tall stone just
     past them; the parapet turns the corner either side, so that the way out is the gap */
  for (const [w, n] of [[-295.4, 's'], [-313.6, 'n']]) D.house({ kind: 'tower', id: 'north:' + n, s: 545, w, y: y(6), width: 7, tall: 14, face: 'out' });
  for (const w of [-300, -308]) D.thing('banner', { s: 539.8, w, y: y(6), face: 'out' });
  D.thing('fire', { s: 533, w: -309.6, y: y(6) }); D.thing('bench', { s: 530.4, w: -309.6, y: y(6), face: 'water' }); D.thing('sledge', { s: 528, w: -298, y: y(6) }); D.thing('sledge', { s: 523.6, w: -297.4, y: y(6) }); D.thing('sacks', { s: 531.4, w: -297.6, y: y(6) });
  for (const [w0, w1] of [[-288.4, -292], [-317, -321.6]]) D.wall({ from: [END - 11, w0], to: [END - 11, w1], y0: level(6) - 1, y1: y(6) + 1 });
  Ravine.stone(V, 550, -309.4);
  yield;

  /* ---- and the rest in rows ---- */
  const KINDS = [{ store: 4, house: 3, tall: 2 }, { house: 5, store: 2, tall: 3 }, { tall: 5, house: 4 }, { house: 5, tall: 3, hall: 2 }, { house: 4, hall: 2, store: 2, tall: 2 }, { tall: 3, house: 4, hall: 3 }, { hall: 5, house: 2 }];
  for (let k = 0; k < CITY.n; k++) D.row({ k, s: [k > 1 ? EDGE : CITY.harbour[1] + 4, k === 6 ? 520 : END - 1], kinds: KINDS[k], clutter: k === 6 ? 0.3 : 0.45, keep: k ? [] : [[430, 474]] });   /* (the lowest is left open at the back by the ravine: the ramps down are there) */
  const out = yield* D.done(); yield* Ravine.finish(V, g, zone); return out;
}

export const WEST = {
  id: 'west', order: 4, replaces: ['west'], build,
  /* the land lies a hand and a half lower under the paving where it leans: the front of each terrace, and the third one's back at the end where the hill comes down. A body with the land within
     0.3 m under its feet is on the land, whatever floor it stands on, and slid along the terraces' edges as down a cliff (`steepAt`, actors/actor.js); what holds one there is `Ravine.fronts` */
  land: [{ box: BOX, y: sunk }],
  /* the ravine's floor is snow and stone, not the city's paving */
  paint(T) { T.g.globalCompositeOperation = 'source-over'; T.fill([on(S - 12.4, -76), on(S + 12.4, -76), on(S + 12.4, -372), on(S - 12.4, -372)], '#4c3c00'); },
  views: [{ jump: 'mark-west', name: 'The Mark, the houses over the ravine' }, { jump: 'mark-west-beck', name: 'The Mark, up the ravine' }],
  jumps(kit) {
    const get = () => { kit.glider(200); }, spot = (s, w, s2, w2) => { const [x, z] = on(s, w), [a, b] = on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };
    return {
      'mark-west': { name: 'The Mark: the houses over the ravine', what: 'on the middle bridge over the ravine that cuts the snowy city, on a cold morning. The houses on both sides hang out over the drop, and a path goes up beside a frozen stream far under you. The leap and the glide are yours', hour: 10.4, zone: 'mark', say: 'Look over the side, then jump off and glide down to the stream.', at: spot(S - 4, front(3) - 9, S + 2, front(3) - 60), y: deckOf(3) + 0.6, pitch: 0.02, setup: get },
      'mark-west-night': { name: 'The Mark: the ravine by night', what: 'on the lowest of the three bridges over the same ravine after dark, with the windows lit over you', hour: 21.2, zone: 'mark', say: 'The windows are lit all the way up.', at: spot(S - 4, front(1) - 9, S + 1, front(1) - 60), y: deckOf(1) + 0.6, pitch: -0.2, setup: get },
      'mark-west-beck': { name: 'The Mark: under the bridges', what: 'at the bottom of the same ravine, beside the frozen stream, under its bridges and houses. A path goes up through it, with stairs out to the city', hour: 11.6, zone: 'mark', say: 'Go up the ravine. The stairs on either side come out in the city.', at: spot(S + PATH, -122, S + 2, -190), y: 6.1, pitch: -0.2, setup: get },
    };
  },
};
