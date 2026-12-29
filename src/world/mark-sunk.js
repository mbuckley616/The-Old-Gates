/* The Mark's peak, sunk (Session 4036). Docs: docs/regions/the-mark.md, "the mountain's top is a mesh with two shapes, so that it can be seen from the sea". Where the gate of stone's power has been taken the giant no longer holds
   the mountain up, and its top stands lower. It is done to the land as it is drawn, by `drop(k)`, 0 as it always stood and 1 sunk; nobody can stand up there to find the land they walk on a different height */
import { G } from '../game/ctx.js';
import { gateOf } from '../game/sealgates.js';
import { U } from '../render/shared.js';
import { PEAK, on } from './mark-plan.js';
const [x, z] = on(PEAK.s, PEAK.w), BY = 165;   /* metres */
export const SUNK = { x, z, by: BY };
/* as it was left: asked as the Mark's own land is loaded, and let go of with it (the same sum would sink whatever stands there in another country) */
G.on('region', (id) => drop(id === 'mark' && gateOf('cloch') === 'take' ? 1 : 0));
export function drop(k) { U.uSunk.value.set(x, z, BY, k); }
