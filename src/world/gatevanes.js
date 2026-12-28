/* global THREE */
// Four stone rings hung out from the piers on the way back from the seal (Session 3913): the first thing there is to use the gate's power on. Still, until a breath of wind is sent
// down the hall; then each swings round on its rod as it is reached, lights, and sings one note, the four of them a chord. Where the gate was mended they go on turning after; where it was
// taken they run down. Nothing opens by them and nothing is asked for. On the seal's test links alone (game/sealmoment.js), and nobody can touch one: they hang over your head.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Cut, stoneOf, kinOf } from './oldstone.js';

const AT = [[-6.7, -238], [6.7, -238], [-6.7, -224], [6.7, -224]], Y = 4.1, R = 1.05, PI = Math.PI;
export const Vanes = {
  g: null, list: [], live: false,
  build() {
    if (this.g) return; const g = (this.g = new THREE.Group()), K = kinOf('wind'); g.name = 'gate-vanes'; const dull = stoneOf({ ...K, ink: [0x3c3b40, 0x5b5a5e] }, { form: 'small', size: 0.13, r: R, y: 0, grown: 0 }); dull.userData.u.uLight.value.set(0, 0, 0);   /* the arms are plain */
    AT.forEach(([x, z], i) => {
      const s = Math.sign(x), wall = s * 12.9, m = stoneOf(K, { form: 'small', size: 0.13, r: R, y: 0, grown: 0 }), q = new THREE.Group(), C = new Cut(R); C.ring = i + 1; C.arc(0.62, R, 0, PI * 2, 0.16, 300 + i, { jag: 0, worn: 0.04, sign: 0.13 }); C.arc(0.16, 0.42, 0, PI * 2, 0.12, 310 + i, { jag: 0, worn: 0.03, sign: 0.1 }); q.add(C.mesh('gate-vane', m)); q.position.set(x, Y, z); g.add(q);
      /* the arm that carries it out from the side wall, over the aisle, and the rod it turns on */
      const B = new Cut(4), len = Math.abs(wall - x) + 0.25; B.ring = 0; B.arc(-0.13, 0.13, -len / 2, len / 2, 0.24, 320 + i, { straight: true, worn: 0.04, sign: 0.4, jag: 0 }); const arm = B.mesh('gate-vane:arm', dull); arm.rotation.z = PI / 2; arm.position.set((wall + x) / 2 - s * 0.12, Y + R + 0.42, z); g.add(arm);
      const T = new Cut(4); T.ring = 0; T.arc(-0.05, 0.05, -R - 0.1, R + 0.45, 0.1, 330 + i, { straight: true, worn: 0.02, sign: 0.4, jag: 0 }); const rod = T.mesh('gate-vane:rod', dull); rod.position.set(x, Y, z); g.add(rod);
      for (const w of [q.children[0], arm, rod]) w.castShadow = false; this.list.push({ q, m, x, z, v: 0, a: 0.4 * s, lit: 0, hit: -9, i });
    });
    (G.hall && G.hall.group ? G.hall.group : G.scene).add(g);
  },
  on(yes) { if (this.g) this.g.visible = yes; if (!yes) for (const v of this.list) { v.v = v.lit = 0; } },
  /* the breath has got to (x, z), and is so wide */
  blown(x, z, wide) { for (const v of this.list) if (G.t - v.hit > 2 && Math.hypot(v.x - x, v.z - z) < wide) { v.hit = G.t; v.v = 13; v.lit = 1; say('seal_vane' + v.i, v.q.position); } },
  tick(dt) { if (!this.g || !this.g.visible) return; const keep = S.w.sigil === 'seal'; for (const v of this.list) { const met = v.hit > 0, k = Math.exp(-dt * 0.55); v.v = keep && met ? Math.max(1.1, v.v * k) : v.v * k; v.lit = keep && met ? Math.max(0.35, v.lit * Math.exp(-dt * 0.4)) : v.lit * Math.exp(-dt * 0.4); v.a += v.v * dt; v.q.rotation.y = v.a; v.m.userData.u.uSt.value.set(v.lit, 0, v.lit > 0.5 ? (v.lit - 0.5) : 0, 0); } },
};
