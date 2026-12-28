// The little windmills on the vale's west road (Session 3866; world/roadside.js). Eight painted ones on posts, a stride from the wheel ruts, that somebody has set
// nine metres apart. Each is thrown round by whoever goes by it, the faster the longer, and runs down again in a few seconds. A runner gets four or five going and
// loses the first; at the pace of the wind's run all eight are going at once, and then they do not stop, that day or any other.
// Material: Ashenmoor is a village with a windmill over its pasture (world/mill.js), and children who have looked at it.
import { G } from '../game/ctx.js';
import { SURF } from './kit.js';
import { near, road, stretch, toward } from './roadside.js';

export const WHEELS = { n: 8, gap: 9, off: 3.1, high: 2.15, reach: 4.2, holds: 6.6, from: [-270, 137] };
const PAINT = [0xa8332a, 0xd9cfb4, 0x2f5f86, 0xc98f2c];
road({ id: 'wheels', region: 'vale', at: [-303, 131], build(K) {
  const W = WHEELS, L = stretch('vale', 'west', W.from[0], W.from[1], -372, 122), M = K.M(1), list = [];
  for (let i = 0; i < W.n; i++) {
    let q = L.at(i * W.gap), side = 1; if (!K.clear(q.x + q.rx * W.off, q.z + q.rz * W.off, 0.9)) side = -1;
    const x = q.x + q.rx * W.off * side, z = q.z + q.rz * W.off * side, y = K.y(x, z), yaw = Math.atan2(q.ux, q.uz), h = W.high + (i % 3) * 0.12;
    M.at(x, y, z, yaw + (i % 2 ? 0.1 : -0.08)).ink(0x6d5a41, SURF.wood).drum(0, -0.4, 0, 0.055, 0.04, h + 0.5, 6).box(0, h, 0.09, 0.03, 0.03, 0.1);
    K.Z.circle(x, z, 0.09, y - 1, y + h);
    const w = K.M(10 + i), R = 0.62; w.at(0, 0, 0).ink(0x3a2f24, SURF.wood).box(0, 0, 0.02, 0.05, 0.05, 0.03);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), P = (u, v, d) => [u * c - v * s, u * s + v * c, d]; w.ink(PAINT[(k + i) % 4], SURF.cloth); w.cloth(P(0.02, 0.02, 0), P(R, 0.02, 0), P(R * 0.86, R * 0.52, 0.13), P(0.05, 0.06, 0.02), 0); }
    const m = K.live(w, x + Math.sin(yaw) * 0.2, y + h, z + Math.cos(yaw) * 0.2, yaw); list.push({ x, y: y + h, z, m, v: 0.4, a: i, till: -1 });
  }
  K.still(M);
  return {
    list,
    sync() { for (const q of list) q.till = -1; },
    tick(dt) {
      const p = G.player, v = Math.hypot(p.vel.x, p.vel.z), done = K.is(); let going = 0;
      for (const [i, q] of list.entries()) {
        const d = near(q.x, q.z);
        if (d < W.reach && v > 2.5) { if (G.t > q.till - W.holds + 1) { K.say('road_whirr', q.x, q.y, q.z, 1.3 + v / 12); if (!done) K.say('road_chime_' + i, q.x, q.y, q.z, 0.5); } q.till = G.t + (v > 4 ? W.holds : 2.5); q.v = Math.max(q.v, Math.min(30, 6 + v * 1.4)); }
        const on = done || G.t < q.till; if (G.t < q.till) going++;
        q.v += ((on ? (done ? 9 : 16) : 0.5 + 0.4 * Math.sin(G.t * 0.4 + i)) - q.v) * Math.min(1, dt * (on ? 0.5 : 1.6)); q.a += q.v * dt; q.m.rotation.z = q.a;
      }
      if (!done && going === W.n) {
        K.set(); const e = list.reduce((a, b) => (near(a.x, a.z) < near(b.x, b.z) ? a : b)); for (const q of list) K.burst(q.x, q.y, q.z, [1.6, 1.4, 0.8], 10, 2.2, 0.05);
        list.forEach((q, i) => K.say('road_chime_' + i, q.x, q.y, q.z, 0.6)); const y = toward(e.x, e.z, p.pos.x, p.pos.z); K.pay(e.x - Math.sin(y) * 0.6, e.y - 1.2, e.z - Math.cos(y) * 0.6, 2);
      }
    },
  };
} });
