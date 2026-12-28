// The lamps of the other ships as light that falls on things (Session 3874). They shone and lit nothing: by night her people were black cut-outs under a lantern.
//   The game's three real lights go to what burns nearest you, which is your own ship's. So hers are a table, as a city's lamps are (render/lamplight.js), which every
// world material asks already, and which at sea nobody had filled: her planks, her canvas and her people are lit alike, near or far. A city stands still and a ship does not,
// so this table is a very small one, a square round the nearest ship with lamps, moved with her: every square of it names all her lights, and only their places are written
// again each step. One ship at a time, for no two of them come near enough to each other to be told apart by it; it comes up as she nears, so that none is seen to begin.
import { G } from '../game/ctx.js';
import { U } from '../render/shared.js';
import { LAMP_U, LM, burn, lampLay } from '../render/lamplight.js';
import { smooth } from '../core/util.js';

/* each in her own space: x, y, z, how far it reaches, how strong, and how warm (4 a lamp's amber, 0 the red of the raider's one) */
const LIGHTS = {
  'trader:gate': [[0, 7.6, 13.0, 15, 6.5, 4], [-4, 7.0, 6.0, 13, 5.5, 4], [4, 7.0, 6.0, 13, 5.5, 4], [0, 4.4, 4.6, 11, 3.2, 4], [0, 6.2, -9.0, 11, 3, 4], [0, 14.6, -2.2, 12, 3, 4]],
  'patrol:crown': [[-1.3, 6.4, 18.2, 15, 6, 4], [1.3, 6.4, 18.2, 15, 6, 4], [0, 4.2, 9.6, 11, 3.4, 4], [0, 4.6, -9.0, 11, 3, 4]],
  'trader:aurenne': [[0, 8.6, 14.8, 16, 6.5, 4], [-2.8, 7.4, 12.6, 13, 5, 4], [2.8, 7.4, 12.6, 13, 5, 4], [0, 5.6, 3.4, 12, 3.8, 4], [0, 4.6, -3.4, 12, 3.6, 4], [0, 6.2, -10.5, 11, 3, 4], [0, 13, 0.6, 13, 3, 4]],
  'raider:gate': [[0, 3.2, -17.1, 24, 17, 0], [-2.0, 4.2, 8.8, 15, 9, 0], [0, 3.2, -4.6, 13, 6, 0]],
  'raider:mark': [[0, 4.1, -18.9, 26, 20, 0], [-0.95, 2.4, -6.4, 14, 9, 0], [0.95, 2.4, 5.6, 14, 9, 0]],
};
const MOST = 8, N = 24, HALF = N * LM.cell / 2, LAY = lampLay(N + 32, 24, 0, 0, N, N, MOST), W = LAY.w, FAR = [420, 300];
const _p = new THREE.Vector3(); let map = null, data = null, whose = null;
function make() {
  data = new Float32Array(W * LAY.h * 4); map = new THREE.DataTexture(data, W, LAY.h, THREE.RGBAFormat, THREE.FloatType); map.magFilter = map.minFilter = THREE.NearestFilter; map.userData.lay = LAY;
}
/* every square names lights 1 to `n`, two to a number */
function names(n) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) data[(j * W + i) * 4 + k] = (k * 2 < n ? k * 2 + 1 : 0) + 4096 * (k * 2 + 1 < n ? k * 2 + 2 : 0); }
export const SeaLamps = {
  off: false,
  /* `ships`: those that have a hull; or none */
  update(ships) {
    const night = U.uNight.value; let b = null; if (!this.off && night > 0.02 && ships) for (const s of ships) if (s.q && LIGHTS[s.id] && s.q.d < FAR[0] && (!b || s.q.d < b.q.d)) b = s;
    if (!b) { if (whose) { burn('sea', map, false); whose = null; } return; }
    if (!map) make(); const L = LIGHTS[b.id]; if (whose !== b.id) { whose = b.id; names(L.length); }
    const x0 = Math.floor((b.deck.pos.x - HALF) / LM.cell) * LM.cell, z0 = Math.floor((b.deck.pos.z - HALF) / LM.cell) * LM.cell; LAY.x0 = x0; LAY.z0 = z0;
    L.forEach(([x, y, z, reach, power, warm], i) => { b.deck.world(x, y, z, _p); const o = (LAY.col + i * 2) * 4; data[o] = _p.x; data[o + 1] = _p.y; data[o + 2] = _p.z; data[o + 3] = reach; data[o + 4] = power * (0.96 + 0.04 * Math.sin(G.t * 6.3 + i * 2.1)); data[o + 5] = 0.02; data[o + 6] = Math.round(warm * 10); data[o + 7] = -10; });
    map.needsUpdate = true; burn('sea', map, true, (1 - 0.3 * U.uRain.value) * smooth(FAR[0], FAR[1], b.q.d), night); LAMP_U.uLampBox.value.set(x0, z0, N, N);   /* (a table's square is told when it is put in: this one has moved) */
  },
};
G.SeaLamps = SeaLamps;
