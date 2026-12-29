/* The Mark, piece 8 (Session 4012): the gate of stone from outside, its stair, its forecourt and the head of the loch. What a piece is: the head of world/mark-parts.js.
   Its ground: s 1250 to 1620, w -190 to 190. The gate is mark-loch-gate.js, those who bear it mark-loch-figure.js, the stair and the shore mark-loch-stair.js, and what they
   are cut from mark-loch-stone.js. The doors do not open: the hall behind them is pieces 9 and 10 */
import { gate } from './mark-loch-gate.js';

export const LOCH = { id: 'loch', order: 8, replaces: ['gate'],
  *build(g, zone) { yield* gate(g, zone); return { fires: [] }; },
};
