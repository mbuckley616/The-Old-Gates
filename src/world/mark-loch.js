/* The Mark, piece 8 (Session 4012): the gate of stone from outside, its stair, its forecourt and the head of the loch. What a piece is: the head of world/mark-parts.js.
   Its ground: s 1250 to 1620, w -190 to 190. The gate is mark-loch-gate.js, the two who bear it mark-loch-figure.js, the stair, the court and the shore mark-loch-stair.js, and what
   they are cut from mark-loch-stone.js. The doors do not open: the hall behind them is pieces 9 and 10 */
import { on, off } from './mark-plan.js';
import { gate, Y0 } from './mark-loch-gate.js';
import { approach, QUAY } from './mark-loch-stair.js';

const spot = (s, w, s2, w2) => { const [x, z] = on(s, w), [a, b] = on(s2, w2); return [x, z, Math.atan2(-(a - x), -(b - z))]; };
export const LOCH = { id: 'loch', order: 8, replaces: ['gate'],
  *build(g, zone) { yield* gate(g, zone); yield; const fires = yield* approach(g, zone); return { fires }; },
  /* the land leans up to the mountain's face some way before it: under the court and behind the doors it is kept down, or it stands before them */
  land: [{ box: (() => { const q = [[1488, -52], [1488, 52], [1513, -52], [1513, 52]].map(([s, w]) => on(s, w)); return [Math.min(...q.map((v) => v[0])), Math.max(...q.map((v) => v[0])), Math.min(...q.map((v) => v[1])), Math.max(...q.map((v) => v[1]))]; })(), y: (x, z, h) => { if (h < 42) return h; const [s, w] = off(x, z); return s > 1488 && s < 1512.6 && Math.abs(w) < 51 ? 42 : h; } }],
  clear: [{ x: on(1420, 0)[0], z: on(1420, 0)[1], r: 96 }, { x: on(1355, 0)[0], z: on(1355, 0)[1], r: 100 }],
  views: [{ jump: 'mark-loch-door', name: 'The Mark: before the doors of the gate of stone' }],
  jumps(kit) { const setup = () => { kit.glider(200); }; return {
    'mark-loch-quay': { name: 'The gate of stone: from the water’s edge', what: 'on the quay at the head of the loch, at the foot of the stair, with the whole of the gate over you: the two who bear it, the broken stone on their backs, and the doors, which do not open yet. It is very cold; the fires warm you', hour: 9.8, zone: 'mark', say: 'Go up the stair to the doors.', at: spot(1356, 4, 1500, 0), y: QUAY.y + 0.02, pitch: -0.34, setup },
    'mark-loch-door': { name: 'The gate of stone: before its doors', what: 'in the court at the head of the stair, before two shut doors a hundred metres tall, with the gate’s writing cut into everything round you', hour: 9.8, zone: 'mark', say: 'Look up. The doors do not open yet.', at: spot(1460, 5, 1500, 0), y: Y0 + 0.02, pitch: -0.42, setup },
    'mark-loch-night': { name: 'The gate of stone by night', what: 'on the first landing of the same stair, at eleven at night, with the fires lit and the writing alight over you', hour: 23, zone: 'mark', say: 'Go up to the doors.', at: spot(1382.6, 3, 1500, 0), y: 10.24, pitch: -0.36, setup },
  }; },
};
