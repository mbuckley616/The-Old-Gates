/* The Gilded Coast, piece 13: the broken bridge and the isle’s stones (Session 3706). What a piece is and what its row may
   hold: the head of world/coast-parts.js. Its ground (x; z): -170 to 10; -200 to 20. The bridge is coast-isle-bridge.js,
   the isle coast-isle-ring.js, and the great blocks both are of coast-isle-stone.js.
   By day the isle has nobody on it. By night (`NIGHT`) its gate's dead walk round the stones, and at first light they are
   gone. That is read off the hour, so nothing of it is saved and everyone who asks is told the same. Names are drafts */
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { spawnFoes } from '../actors/foes.js';
import { mapMark } from './mapmarks.js';
import { buildBridge, ramp, RAMP, GREEN, ROOM, HOLD, SPAN } from './coast-isle-bridge.js';
import { buildIsle, RING, DEAD } from './coast-isle-ring.js';

export const NIGHT = [20, 5.5];
export const isNight = (h) => h >= NIGHT[0] || h < NIGHT[1];
const hour = () => (G.sky ? G.sky.hour : S.w.hour || 0), PRE = 'coast:isle:dead:';
mapMark('coast', 'The broken bridge', SPAN.x, -150, 'bridge', { to: [SPAN.x, 2], side: 'w', small: true, at: 'on the broken bridge', near: 90 });
mapMark('coast', 'The isle of stones', RING.x, RING.z, 'stones', { side: 'e', small: true, at: 'on the isle of stones', near: 45 });

let was = null;
function clear() {
  for (let i = G.foes.length - 1; i >= 0; i--) {
    const f = G.foes[i]; if (!String(f.id).startsWith(PRE)) continue;
    if (G.player && G.player.target === f) G.player.target = null;
    f.release(); f.dispose(); G.foes.splice(i, 1); const k = G.actors.indexOf(f); if (k >= 0) G.actors.splice(k, 1);
  }
}
export const ISLE = {
  id: 'isle', order: 13, replaces: ['broken', 'isle'],
  land: [{ box: RAMP, y: ramp }],
  clear: [{ box: [-176, -106, -200, 20] }, { x: RING.x, z: RING.z, r: 36 }],
  names: [[SPAN.x, -70, 86, 'The Broken Bridge'], [RING.x, RING.z, 36, 'The Isle of Stones']],
  paint(T) { T.bare([{ pts: [[-55, RING.z], [-39, RING.z]], wide: 3 }, { poly: Array.from({ length: 16 }, (_, i) => [RING.x + Math.cos(i * Math.PI / 8) * 8.4, RING.z + Math.sin(i * Math.PI / 8) * 8.4]) }]); T.grass(GREEN); },
  foes: () => [...HOLD, ...(isNight(hour()) ? DEAD : [])],
  life: () => ({ flocks: [{ x: -140, z: -64, y: 30, r: 34, n: 8, kind: 1 }, { x: -22, z: -140, y: 19, r: 24, n: 4, kind: 1 }], herons: [{ x: -166, z: -149 }, { x: -118, z: -16 }, { x: -46, z: -126 }] }),
  *build(g, zone) {
    yield* buildBridge(g, zone); yield; buildIsle(g, zone); yield; was = null;
    return { chests: [{ id: 'coast:isle:tower', x: ROOM.x, z: ROOM.z, yaw: 0, reach: 3 }] };
  },
  /* dusk lets the dead in and dawn takes them */
  tick(dt, p, h) {
    if (!G.started || G.zone !== 'coast') { was = null; return; }
    const n = isNight(h); if (n === was) return; const first = was === null; was = n;
    if (!n) clear(); else if (!first || !G.foes.some((f) => String(f.id).startsWith(PRE))) spawnFoes(true);
  },
  views: [{ jump: 'coast-bridge', name: 'The broken bridge' }],
  jumps({ facing, leaper }) {
    const setup = () => { leaper(200); S.c.glide = true; };
    return {
      'coast-bridge': { name: 'The Gilded Coast: the broken bridge', what: 'at the north end of an old bridge over the river, on a clear morning, where its road stops in the air. The great jump and the glide are yours. Two archers hold the tower in the middle, and there is a chest up in it. There is one way up a pier out of the water. The isle of stones is on the left', hour: 9.2, zone: 'coast', say: 'Hold jump to leap. Hold it in the air to glide.', at: facing(-140, -152, -140, -60), y: SPAN.D, setup },
      'coast-isle': { name: 'The Gilded Coast: the isle of stones by night', what: 'on the shore of the isle in the river, a little before midnight: seven standing stones round a shut door in the ground, and the dead walking round them. They are gone by day', hour: 23, zone: 'coast', say: 'The dead walk here until first light.', at: facing(-42.5, -139.8, -22, -140), setup },
    };
  },
};
