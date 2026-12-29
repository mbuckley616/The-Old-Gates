/* global THREE */
/* What the snow of the Mark keeps of whoever has walked in it (Session 4016): yours, the white bears' and the troll's. One draw, a ring of
   `N` prints of which the oldest gives way to the next, each a shallow dish laid on the land as it slopes, blue at the bottom and the snow's own
   white at its lip, so that its edge is nowhere. It is a thing seen and a sign to be read (which way the second bear went), and nothing asks it
   anything: no print is saved, and none is laid on a floor, a road or bare rock */
import { G } from '../game/ctx.js';
import * as Land from './land.js';
import { lambert } from '../render/shared.js';
import { roadD, waterD } from './mark-plan.js';

const N = 320, LIFE = 110, DUMMY = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), NOR = new THREE.Vector3(), Q = new THREE.Quaternion();
let mesh = null, next = 0, sweep = 0; const born = new Float32Array(N).fill(-1e9);
function dish() {
  /* longer than it is wide, a heel and a ball: `x` across, `z` along */
  const p = [0, 0, 0], c = [0.36, 0.46, 0.64], I = [], S = 12, ring = (r, col) => { for (let i = 0; i < S; i++) { const a = i / S * Math.PI * 2, w = 0.5 * (1 + 0.16 * Math.cos(a) - 0.1 * Math.cos(2 * a)); p.push(Math.sin(a) * r * w, 0, -Math.cos(a) * r * 0.5); c.push(...col); } };
  ring(0.62, [0.42, 0.53, 0.72]); ring(1, [0.8, 0.87, 0.97]);
  for (let i = 0; i < S; i++) { const j = (i + 1) % S; I.push(0, 1 + j, 1 + i, 1 + i, 1 + j, 1 + S + i, 1 + j, 1 + S + j, 1 + S + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function makeTracks(g, zone) {
  const m = lambert({ vertexColors: true }); m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4;
  mesh = new THREE.InstancedMesh(dish(), m, N); mesh.name = 'mark:wild:tracks'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0;
  g.add(mesh);
}
/* a print of `l` metres by `w` at x, z, its toe the way `yaw` faces; `y` is where the foot is, and off the land there is no snow for it */
export function print(x, z, yaw, l, w, y) {
  if (!mesh || G.zone !== 'mark') return; const h = Land.heightAt(x, z); if ((y !== undefined && Math.abs(y - h) > 0.35) || h < 1.2) return;
  const e = 0.4, dx = Land.heightAt(x + e, z) - Land.heightAt(x - e, z), dz = Land.heightAt(x, z + e) - Land.heightAt(x, z - e); if (Math.hypot(dx, dz) / (2 * e) > 0.9 || roadD(x, z) < 3 || waterD(x, z) < 2) return;
  NOR.set(-dx / (2 * e), 1, -dz / (2 * e)).normalize(); DUMMY.position.set(x, h + 0.025, z); DUMMY.quaternion.setFromUnitVectors(UP, NOR).multiply(Q.setFromAxisAngle(UP, yaw)); DUMMY.scale.set(w, 1, l); DUMMY.updateMatrix();
  mesh.setMatrixAt(next, DUMMY.matrix); mesh.instanceMatrix.needsUpdate = true; born[next] = G.t; next = (next + 1) % N; mesh.count = Math.min(N, Math.max(mesh.count, next || N));
}
/* one body's feet, told where it is each frame: a print each side in turn, every `step` metres of its way */
export function walker(step, wide, l, w) {
  const s = { x: 0, z: 0, on: false, side: 1 };
  return (x, z, yaw, y, grounded = true) => {
    if (!s.on || Math.hypot(x - s.x, z - s.z) > 6) { s.x = x; s.z = z; s.on = true; return; } if (!grounded) return;
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d < step) return; const way = Math.atan2(-dx, -dz); s.x = x; s.z = z; s.side = -s.side;
    print(x + Math.cos(way) * wide * s.side, z - Math.sin(way) * wide * s.side, way, l, w, y);
  };
}
/* the wind fills them: a few looked at a frame, and one that has lain its time is taken up */
export function fill() {
  if (!mesh || !mesh.count) return;
  for (let k = 0; k < 4; k++) { sweep = (sweep + 1) % N; if (born[sweep] > 0 && G.t - born[sweep] > LIFE) { born[sweep] = -1e9; DUMMY.scale.set(0, 0, 0); DUMMY.updateMatrix(); mesh.setMatrixAt(sweep, DUMMY.matrix); mesh.instanceMatrix.needsUpdate = true; } }
}
export const laid = () => { let n = 0; for (const b of born) if (b > 0) n++; return n; };
