/* global THREE */
/* A dog's body (Session 3736, for the Coast's old town; moved here for a second dog in Session 3980, drawn as it was): one unit ball, drawn once for each part of it. Whoever keeps
   a dog says where it is (`x`, `y`, `z`, `yaw`), how it is (`k`: sit, lie, wag and go, each 0 to 1; `ph`, its stride; `look`, how far its head is turned), and calls `draw`.
   Where it goes and what it wants is its keeper's: `Dog` in world/coast-court-life.js, and in world/wickstreet-crowd.js */
import { G } from '../game/ctx.js';
import { lambert, RIM } from './shared.js';

const COAT = 0x9a6f45, PALE = 0xc9a87c, DARK = 0x4a3526;
const _o = new THREE.Object3D();
const DOG = [[0, 0, 0.02, 0.105, 0.12, 0.25, COAT], [0, 0.01, -0.17, 0.115, 0.135, 0.15, COAT], [0, 0.0, -0.08, 0.11, 0.125, 0.19, COAT], [0, 0.0, 0.16, 0.1, 0.115, 0.13, COAT], [0, -0.05, -0.02, 0.085, 0.08, 0.22, PALE], ['n', 0.085, 0.07, COAT], ['h', 0, 0, 0, 0.08, 0.075, 0.095, COAT], ['h', 0, -0.022, -0.115, 0.04, 0.036, 0.075, PALE], ['h', 0, -0.006, -0.18, 0.017, 0.015, 0.015, DARK], ['h', 0.068, 0.035, 0.025, 0.018, 0.055, 0.036, DARK], ['h', -0.068, 0.035, 0.025, 0.018, 0.055, 0.036, DARK],
  ...[[1, -1], [-1, -1], [1, 1], [-1, 1]].flatMap(([s, f]) => [['l', s, f, 0], ['l', s, f, 1]]), ['t', 0], ['t', 1]];
export class DogBody {
  constructor(root, name, tint = (h) => h) {
    const g = new THREE.IcosahedronGeometry(1, 2); g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
    this.m = new THREE.InstancedMesh(g, lambert({ vertexColors: true }, { key: 'dog', fpars: '#define RIM_K 0.2', flight: RIM }), DOG.length); this.m.name = name; this.m.castShadow = true; this.m.frustumCulled = false; root.add(this.m); const c = new THREE.Color();
    DOG.forEach((q, i) => this.m.setColorAt(i, c.set(tint(typeof q[0] === 'number' || q[0] === 'h' || q[0] === 'n' ? q[q.length - 1] : q[0] === 't' ? (q[1] ? PALE : COAT) : q[3] ? PALE : COAT)))); this.x = this.y = this.z = 0; this.yaw = 0; this.k = { sit: 0, lie: 0, wag: 0, go: 0 }; this.ph = 0; this.leg = -1; this.look = 0;
  }
  draw() {
    const { sit, lie, wag, go } = this.k, c = Math.cos(this.yaw), s = Math.sin(this.yaw), bob = go * 0.018 * Math.abs(Math.sin(this.ph)), hip = 0.43 * (1 - lie) + 0.12 * lie - 0.03 * sit + bob + lie * 0.006 * Math.sin(G.t * 1.7), tilt = 0.62 * sit, cy = Math.cos(tilt), sy = Math.sin(tilt); let i = 0;
    const put = (x, y, z, a, b, d, rx = 0, ry = 0) => { _o.position.set(this.x + x * c + z * s, this.y + y, this.z - x * s + z * c); _o.rotation.set(rx, this.yaw + ry, 0, 'YXZ'); _o.scale.set(a, b, d); _o.updateMatrix(); this.m.setMatrixAt(i++, _o.matrix); };
    /* the back is hung from the shoulders, and drops behind as it sits */
    const sh = hip + 0.02, bk = (z, y) => [sh + y * cy - (z + 0.2) * sy, -0.2 + (z + 0.2) * cy + y * sy], nod = -0.55 * lie + 0.05 * Math.sin(G.t * 0.8) - (go ? 0.04 * Math.sin(this.ph) : 0), hx = 0, hY = sh + 0.24 * (1 - lie) - 0.02 * lie + 0.05 * sit, hz = -0.4 - 0.04 * lie, L = this.look, cl = Math.cos(L), sl = Math.sin(L), cn = Math.cos(nod), sn = Math.sin(nod);
    for (const q of DOG) {
      if (typeof q[0] === 'number') { const [y, z] = bk(q[2], q[1]); put(q[0], y, z, q[3], q[4], q[5], tilt); }
      else if (q[0] === 'n') put(hx, (sh + 0.03 + hY) / 2, (-0.24 + hz) / 2, 0.07, 0.075, 0.07 + 0.09 * (1 - lie * 0.4), Math.atan2(hY - sh - 0.03, 0.17));
      else if (q[0] === 'h') { const [, x, y, z, a, b, d] = q, z1 = z * cn + y * sn, y1 = y * cn - z * sn; put(hx + x * cl + z1 * sl, hY + y1, hz + z1 * cl - x * sl, a, b, d, nod, L); }
      else if (q[0] === 'l') {
        const [, e, f, low] = q, front = f < 0, a = go * 0.62 * Math.sin(this.ph + (e * f > 0 ? 0 : Math.PI)), fold = front ? lie : Math.max(lie, sit), top = front ? sh - 0.05 : bk(0.17, -0.04)[0], zt = front ? -0.2 : bk(0.17, -0.04)[1], h = Math.max(0.05, top), len = h / 2;
        if (fold > 0.5) { if (low) put(e * (front ? 0.07 : 0.105), 0.03, front ? zt - 0.2 : zt - 0.16, 0.026, 0.026, 0.11); else put(e * (front ? 0.08 : 0.1), front ? 0.09 : 0.1, front ? zt - 0.04 : zt - 0.02, front ? 0.035 : 0.05, front ? 0.05 : 0.085, front ? 0.07 : 0.11); }
        else { const k = low ? 1.45 : 0.5, bend = low ? a - go * 0.4 * Math.max(0, Math.cos(this.ph + (e * f > 0 ? 0 : Math.PI))) : a; put(e * 0.07, top - len * k * Math.cos(a), zt - len * k * Math.sin(a) * 1.1, low ? 0.03 : front ? 0.048 : 0.055, len * (low ? 0.7 : 0.85), low ? 0.034 : front ? 0.06 : 0.08, -bend); }
      } else { const n = q[1], [y, z] = bk(0.25, 0.05), w = wag * 0.75 * Math.sin(G.t * 13) * (0.6 + 0.5 * n), up = 0.55 * (1 - Math.max(sit, lie)) + 0.12, r = 0.05 + 0.12 * n; put(Math.sin(w) * r, Math.max(0.025, y + up * r), z + Math.cos(w) * r, 0.021 - n * 0.005, 0.021 - n * 0.005, 0.08, up, w); }
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
