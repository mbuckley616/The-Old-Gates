/* what the fountain's stone gives (Session 3810): water's jump. A stand-in, until the move itself is on main (Session 3809) */
import { G, say } from '../game/ctx.js';
export function gift(at) { const p = G.player; p.mp = p.mpMax; say('heal', p.pos); if (G.fx) G.fx.burst(new THREE.Vector3(at.x, at.y + 0.6, at.z), [0.45, 0.8, 1.0], 26, 2.4, 0.07); G.emit('note', 'The writing wakes under your hand.'); }
/* global THREE */
