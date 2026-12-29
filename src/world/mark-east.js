/* The Mark, piece 4: the seven terraces east of the great stair, first seen from the sea (Session 4025). Its ground: s 100 to 306, w -84 to -322; its houses stop where the street's ground begins (s 274).
   Each terrace has one trade, and is told from the water by what stands along its edge: from the bottom, FISH on tall frames; SHIPS, one of them in her ribs; GOODS under two cranes; the inn and the
   hot BATHS, steaming; IRON, black, with three furnaces; dyed CLOTH, hung out in the wind; and the TOP, with its pens, its horn and the gate over the road north.
   Between the lowest three go the plan's two stairs of stone; over those, four of plank up the walls' faces (`UP`), at one end and then the other: so there is a second way up the city, and it
   goes the length of every terrace. What a trade puts out is drawn by `world/mark-east-works.js` */
import { CITY, STAIRS, front } from './mark-plan.js';
import { begin } from './mark-kit.js';
import { Works, plankStair, planks, facing, place, DECK, YAW } from './mark-east-works.js';
import { Mesher } from './kit.js';

const S0 = 100, S1 = 274, SEA = 256;
/* the plank stairs: from terrace k, the foot at s */
export const UP = [[2, 112], [3, 252], [4, 112], [5, 252]];
const DYES = [0xb5322a, 0xd98a24, 0x2c6da3, 0x6d2f63, 0xe0c25a, 0x2f7f6a, 0xe6dcc4, 0x8f2447];

export const EAST = {
  id: 'east', order: 4, replaces: ['east'],
  *build(g, zone) {
    const D = begin(g, zone, { id: 'east' }), W = [0, 1, 2, 3, 4, 5, 6].map((k) => new Works(zone, k)), keep = (k) => UP.filter((q) => q[0] === k).map((q) => planks.keep(q[1])), P = new Works(zone, 0);
    for (let k = 0; k < 7; k++) { const up = UP.find((q) => q[0] === k - 1); D.terrace({ k, s: [S0, k < 2 ? SEA + 2 : S1], gaps: up ? [planks.gap(up[1])] : [] }); }
    for (const t of STAIRS) if (t.side && t.s < CITY.street) D.stair(t); yield;
    const house = (kind, id, k, s, o) => D.house({ kind, id, k, s, w: 'back', ...o }), row = (k, s, kinds, more, o) => D.row({ k, s, kinds, clutter: 0, ...o, keep: [...keep(k), ...(more || [])] }), thing = (k, what, s, u, face) => D.thing(what, { s, w: front(k) - 34 + u, y: DECK(k), face: face || 'cliff' });

    /* what stands along a terrace's edge, its back to the parapet and its door to the lane, so that the lane has two sides */
    const edge = (kind, id, k, s, o) => D.house({ kind, id, s, w: front(k) - 34 + (kind === 'shed' ? 30.4 : kind === 'store' ? 28.6 : 27.6), y: DECK(k), face: 'cliff', front: 'side', ...o });

    /* 0, fish */
    { const w = W[0]; D.house({ kind: 'tower', id: 'watch', s: 107, w: front(0) - 8, y: DECK(0), width: 10, tall: 25, face: 'cliff' }); w.frames(124, 9, 28.2); w.frames(176, 8, 28.2); w.smokehouse(127, 6); w.smokehouse(133.6, 6, 7.4); w.smokehouse(140.2, 6);
      row(0, [S0 + 14, SEA], { shed: 2, house: 3, store: 3 }, [[122, 147.6]]); for (const [s, q] of [[214, 0], [221, 1]]) thing(0, 'boat', s, q ? 29 : 31.4); thing(0, 'nets', 163, 31.4); thing(0, 'nets', 168, 31.4); thing(0, 'fire', 167, 18, 'water'); thing(0, 'fire', 228, 31.8); edge('house', 'e0', 0, 249, { wood: 2 }); edge('shed', 'e0b', 0, 172.4); edge('shed', 'e0c', 0, 117.4); thing(0, 'heap', 118, 31.6); }
    yield;
    /* 1, ships */
    { const w = W[1]; w.stocks(118, 27.2); w.ropewalk(138, 206, 28); w.sail(214, 31.6); w.sail(224.6, 31.6, 3.4, 0x2f5f80, 0xcfc3a6); house('hall', 'loft', 1, 190, { opens: true, front: 'side', width: 22, wood: 2 });
      row(1, [S0 + 1, SEA], { house: 3, hall: 2, store: 2, shed: 1 }); thing(1, 'fire', 131.6, 20, 'water'); thing(1, 'fire', 212, 20, 'water'); w.crates(103, 16, 5); thing(1, 'logs', 109, 20.4); thing(1, 'logs', 113, 20.4); thing(1, 'logs', 122, 32); thing(1, 'boat', 254, 31.2); edge('store', 'e1', 1, 246); w.coil(134.5, 24, 0.7); w.coil(134, 26, 0.55); }
    yield;
    /* 2, goods */
    { const w = W[2]; w.crane(140, 31.2, 26); w.crane(222, 31.2, 26); house('hall', 'weigh', 2, 180, { opens: true, front: 'gable', width: 11, wood: 5, crest: 1 });
      for (let i = 0; i < 6; i++) w.stall(163 + i * 6.4 + (i > 2 ? 2 : 0), 28.6, [0x9a2f22, 0x2f5f80, 0xc08a35][i % 3], 0xcfc3a6, [[0xb04a2a, 0x7c8f3a, 0xc9a24a], [0x8a6a48, 0x5f4a38, 0xb9a58a], [0x9aa6ae, 0x6d7b86, 0xb9c4c9]][i % 3]);
      row(2, [S0 + 1, S1], { store: 5, house: 2, tall: 2 }, null, { gap: [0.6, 1.6] }); w.crates(147, 30.6, 6); w.crates(150.4, 31.8, 3); w.crates(229, 30.8, 5); w.crates(212, 31.6, 4); thing(2, 'barrel', 153.6, 31.6); thing(2, 'sacks', 156.6, 31.8); thing(2, 'barrel', 244.6, 31.8); edge('store', 'e2a', 2, 108); edge('store', 'e2b', 2, 118); edge('house', 'e2c', 2, 264, { wood: 4 }); thing(2, 'fire', 182.6, 27.4, 'water'); thing(2, 'fire', 250, 31.8); thing(2, 'sledge', 243, 30.6); thing(2, 'fire', 131, 31.8); }
    yield;
    /* 3, the inn and the baths */
    { const w = W[3]; house('inn', 'inn', 3, 226, { opens: true, wood: 0, paint: 3 }); house('hall', 'baths', 3, 166, { opens: true, front: 'side', width: 24, wood: 3, crest: 0 }); w.pool(152, 26.4, 2.9); w.pool(161, 28.4, 2.2); w.pool(171, 26.2, 3.3); w.pool(180.4, 28.4, 2.1);
      row(3, [S0 + 1, S1], { house: 3, tall: 5, hall: 1 }, null, { alley: 0.05 }); for (const s of [147, 166, 185]) thing(3, 'bench', s, 32, 'cliff'); for (const s of [218, 226, 234]) thing(3, 'bench', s, 30); thing(3, 'fire', 222, 30.4, 'water'); thing(3, 'fire', 157, 32); thing(3, 'banner', 212, 31.6); thing(3, 'banner', 240, 31.6); thing(3, 'fire', 116, 31.8); thing(3, 'skis', 137, 32.6); thing(3, 'heap', 190, 31.4); edge('house', 'e3a', 3, 127, { wood: 6 }); edge('tall', 'e3b', 3, 202, { wood: 2, front: 'gable' }); edge('house', 'e3c', 3, 266, { wood: 3 }); }
    yield;
    /* 4, iron */
    { const w = W[4]; for (const [s, h] of [[150, 12.5], [190, 14.5], [222, 12.5]]) w.furnace(s, 6, h); for (const s of [166, 206]) house('smithy', 's' + s, 4, s, {}); /* tarred black, and little snow lies on them: the furnaces are warm */ for (const [kind, s, o] of [['house', 135, {}], ['tall', 178, { front: 'gable' }], ['hall', 236, { front: 'side' }], ['house', 251, { front: 'gable' }]]) house(kind, 'b' + s, 4, s, { wood: 0, paint: 5, snow: 0.3, ...o }); w.anchor(158, 31, 1); w.anchor(162, 31, 1); w.anchor(166, 31, 1); w.anchor(170, 31, 1); w.chain([182, 31.6, 2.6], [190, 31.6, 2.6], 26); w.chain([190, 31.6, 2.6], [198, 31.6, 2.6], 26); for (const s of [182, 190, 198]) w.ink(0x4a372a).post(s, 31.6, 0, 2.9, 0.16); w.heap(144, 30.6, 2.6, 1.8); w.heap(214, 30.6, 3, 2.1); w.heap(219, 31, 2, 1.3); w.heap(242, 30.4, 2.4, 1.5, 0x3a2a22);
      row(4, [S0 + 1, S1], { house: 4, shed: 3, store: 2 }, [[145.4, 154.6], [185.4, 194.6], [217.4, 226.6]]); thing(4, 'logs', 134, 32); thing(4, 'logs', 138, 32); thing(4, 'logs', 230, 32); thing(4, 'barrel', 205, 31.8); thing(4, 'fire', 122, 31.8); thing(4, 'fire', 247, 31.8); edge('shed', 'e4a', 4, 107); edge('shed', 'e4b', 4, 114); edge('store', 'e4c', 4, 128, { wood: 0 }); edge('house', 'e4d', 4, 265, { wood: 0, snow: 0.4 }); w.crates(174, 19, 5); thing(4, 'sledge', 178.6, 19.4); }
    yield;
    /* 5, cloth */
    { const w = W[5], c = (i, n) => Array.from({ length: n }, (_, j) => DYES[(i + j * 3) % DYES.length]); [[116, 0], [126, 1], [148, 2], [158, 5], [180, 3], [190, 6], [214, 4], [224, 1], [234, 7]].forEach(([s, i]) => w.lengths(s, 31.8, c(i, 6))); for (const [s, i] of [[140, 0], [172, 3], [203, 5], [246, 2]]) w.over(s, 21.5, 30, c(i, 6)); house('hall', 'dyers', 5, 188, { opens: true, front: 'gable', width: 10.6, wood: 7, paint: 1 });
      [[156, 24, 0], [160, 26.6, 2], [164.4, 24.2, 3], [212, 24, 1], [216.4, 26.4, 5]].forEach(([s, u, i]) => { w.vat(s, u, DYES[i]); w.fires.push({ ...w.at(s, u + 1.5, 0.4), r: 0.4, glow: false }); w.smokes.push({ ...w.at(s, u, 1.3), k: 0.3 }); }); row(5, [S0 + 1, S1], { house: 5, tall: 3, hall: 1 }); thing(5, 'fire', 134.4, 27, 'water'); thing(5, 'hides', 104, 31.6); edge('tall', 'e5', 5, 266, { wood: 7, front: 'gable' }); edge('shed', 'e5b', 5, 257); }
    yield;
    /* 6, the top */
    { const w = W[6]; w.gate(116, 12.5, 23.5); D.house({ kind: 'tower', id: 'road', s: 124, w: front(6) - 34 + 7.5, y: DECK(6), width: 9, tall: 17, face: 'water' }); w.horn(150, 29.6); house('hall', 'byre0', 6, 146, { front: 'side', width: 24, wood: 0, lit: 0.15, smoke: false }); house('hall', 'byre1', 6, 176, { front: 'side', width: 22, wood: 3, lit: 0.15, smoke: false });
      for (const [a, b] of [[164, 180], [182, 198]]) { w.fence([a, 24.4], [b, 24.4]); w.fence([a, 24.4], [a, 32.4]); w.fence([b, 24.4], [b, 32.4]); w.fence([a, 32.4], [b, 32.4]); thing(6, 'heap', a + 3, 30); } row(6, [136, S1], { hall: 5, house: 3, tall: 1 }); for (const [s, u] of [[206, 31], [210, 30.6], [214, 31.2], [130, 28.6], [133.6, 28.4]]) thing(6, 'sledge', s, u); for (const s of [218, 221]) thing(6, 'skis', s, 32.6); thing(6, 'fire', 127, 24.6, 'water'); thing(6, 'fire', 202, 31.8); thing(6, 'banner', 113.4, 10.6, 'out'); thing(6, 'banner', 113.4, 25.4, 'out'); thing(6, 'logs', 226, 32); thing(6, 'fire', 243, 31.8); edge('house', 'e6a', 6, 235, { wood: 1 }); edge('store', 'e6b', 6, 262); edge('store', 'e6c', 6, 270); }
    yield;
    const T = new Mesher(4026); for (const [k, a] of UP) { const q = new Works(zone, k); q.M = T; const [x, z] = place(k, 0, 0); T.at(x, q.y0, z, YAW); plankStair(W[k], q, a); } { const m = T.mesh('mark:east:planks:stair'); m.castShadow = m.receiveShadow = true; g.add(m); } yield;
    const out = yield* D.done(); for (const w of W) { w.mesh(g); out.fires.push(...w.fires); out.smokes.push(...w.smokes); yield; }
    const chest = (id, k, s, u, o) => { const [x, z] = place(k, s, u); return { id: 'mark:east:' + id, x, z, y: DECK(k), yaw: YAW, reach: 2, ...o }; };
    out.chests = [chest('smoke', 0, 145, 2.6, { reach: 1 }), chest('ridge', 1, 172, 28, { up: 4.95, reach: 3, yaw: YAW + Math.PI / 2 })];
    return out;
  },
  life: () => ({ stock: [[172, 0], [190, 1]].map(([s, i]) => { const [x, z] = place(6, s, 28.4); return { id: 'mark-east-pen' + i, x, z, hx: 6.4, hz: 2.6, rot: -0.302, ewe: 5 - i, ram: i, lamb: 2 }; }) }),
  views: [{ jump: 'mark-east-cloth', name: 'The Mark: the cloth terrace' }],
  jumps(kit) {
    const get = () => { kit.glider(200); }, J = (name, what, say, k, a, b, o) => ({ name, what, say, hour: 9.6, zone: 'mark', at: facing(k, ...a, ...b), y: DECK(k) + 0.02, setup: get, ...o });
    return {
      'mark-east': J('The Mark: the lower terraces', 'on the lowest street of the snowy city, among cod drying on frames taller than the houses. Seven streets climb the cliff over you, and each has a trade of its own. Go up: two stairs of stone, then four of plank along the walls. A furnace, a hot pool or any fire warms you', 'Go up through all seven streets.', 0, [172, 24], [140, 22], { pitch: -0.06 }),
      'mark-east-cloth': J('The Mark: the cloth terrace', 'high in the same city, where the dyers hang their cloth out in the wind over the harbour. The iron street is under you, and the pens and the great horn are up the plank stair at the far end', 'Walk along under the cloth.', 5, [148, 25], [190, 25.4], { pitch: 0 }),
      'mark-east-night': J('The Mark: the baths by night', 'at the hot pools of the same city after dark. The inn is along the street. Its lamp means one will be able to go in', 'The pools keep the cold off.', 3, [146, 23], [172, 26], { hour: 21.5, pitch: 0.02 }),
    };
  },
};
