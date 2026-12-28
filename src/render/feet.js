/* The dark under a foot (Session 3654). The sun's shadow map has six centimetres to a texel and is blurred over four of
   them, so a shin and a foot are lost in it: a body's shadow began at the knee, half a metre off, and everybody in the
   game seemed to hover. Here each foot that is near the ground has a small soft shade on it, and the body a wide faint one:
   what keeps the sky's own light from the ground there, so it is the same by night, in shade and within doors.
   - `footed(skel)`: every skeleton is told of as it is made (`makeSkeleton`, actors/rig.js), and held by a weak reference,
     so that a body thrown away is forgotten. Which bones are feet is read off their names: `footL`, a horse's pasterns
     (`flP`), or else a beast's lower legs (`hrL`), whose sole is straight under the bone as it was built.
   - `Feet`: found and written as the scene is about to be drawn, when every bone is where it will be drawn. Nothing is
     drawn for a body in another scene, one hidden, one over 32 m off, or one whose foot is half a metre up.
   It is drawn after everything solid and before the bodies themselves (their meshes are given an order of 2), so that it
   lies on whatever ground is drawn there and never on a shoe. One draw for all of them. Drawn only: nothing reads it. */
import { U } from './shared.js';
const kept = [], SOLE = /^foot[LR]$/, PASTERN = /^[fh][lr]P$/, SHANK = /^[fh][lr]L$/;
export function footed(skel, defs) {
  const n = defs.map((d) => d[0]), named = [SOLE, PASTERN, SHANK].map((r) => n.filter((k) => r.test(k))).find((l) => l.length); if (!named) return skel;
  const man = SOLE.test(named[0]), R = skel.rest, feet = named.map((k) => ({ b: skel.bones[k], y: -R[k].y, z: man ? -0.05 : 0 }));
  const x = Math.max(...named.map((k) => Math.abs(R[k].x))), zs = named.map((k) => R[k].z), z = Math.max(...zs) - Math.min(...zs), tall = R[defs[0][0]].y;
  kept.push(new WeakRef(hold(skel, { feet, man, hx: x + 0.28 + 0.06 * tall, hz: z / 2 + 0.3 + 0.06 * tall, fx: man ? 0.125 : 0.07 + 0.08 * tall, fz: man ? 0.235 : 0.08 + 0.09 * tall })));
  return skel;
}
/* what is kept hangs on the skeleton's first bone, and lives as long as the body does */
function hold(skel, o) { o.root = skel.root; skel.root.shade = o; return o; }

const MOST = 240, FAR = 32, V = /* glsl */`
attribute vec4 aP; attribute vec4 aQ; attribute vec2 aS; varying vec2 vU; varying float vK;
void main(){
  vU = position.xz; vK = aP.w; vec2 l = position.xz * aQ.xy, d = vec2(l.x * aQ.z + l.y * aQ.w, -l.x * aQ.w + l.y * aQ.z);
  vec4 m = viewMatrix * vec4(aP.x + d.x, aP.y + dot(aS, d) + 0.012, aP.z + d.y, 1.0);
  float far = length(m.xyz); m.xyz *= 1.0 - min(0.32, far * 0.3) / max(far, 0.01);   /* nearer the eye by a foot, at the same place on the screen: a city's slabs are drawn up to a hand over the ground that is stood on */
  gl_Position = projectionMatrix * m;
}`, F = /* glsl */`
varying vec2 vU; varying float vK;
void main(){ float d = max(0.0, 1.0 - dot(vU, vU)), a = vK * d * d; if (a < 0.006) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a); }`;
export const Feet = {
  on: true, n: 0,
  init(scene, G) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    const P = at('aP', 4), Q = at('aQ', 4), S = at('aS', 2); g.instanceCount = 0;
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    m.name = 'feet'; m.frustumCulled = false; m.renderOrder = 1; m.matrixAutoUpdate = false; m.castShadow = false; m.receiveShadow = false; scene.add(m);
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    let n = 0;
    const put = (x, y, z, k, hx, hz, c, s, gx, gz) => { if (n >= MOST || k < 0.01) return; P.array.set([x, y, z, k], n * 4); Q.array.set([hx, hz, c, s], n * 4); S.array.set([gx, gz], n * 2); n++; };
    const shown = (o) => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
    /* in a bank of fog that stands, a shade is hidden as what it lies on is (render/shared.js, MURK; Session 3851) */
    const hid = (d) => { const M = U.uMurk.value; return M.w > 0 ? Math.exp(-((M.w * d) ** 1.6)) : 1; };
    const write = (camera) => {
      n = 0; const Z = G.Zones && G.Zones[G.zone], e = camera.matrixWorld.elements; if (!this.on || !Z || G.opening) { g.instanceCount = this.n = 0; m.visible = false; return; }
      let gone = 0; const open = !!Z.open, Land = G.Land;
      for (const r of kept) {
        const b = r.deref(); if (!b) { gone++; continue; }
        const t = b.root.matrixWorld.elements, dx = t[12] - e[12], dy = t[13] - e[13], dz = t[14] - e[14], far = Math.hypot(dx, dy, dz);
        if (!(far < FAR) || (far > 6 && dx * e[8] + dy * e[9] + dz * e[10] > 0) || !shown(b.root)) continue;
        if (!b.over) { b.over = true; (b.root.parent || b.root).traverse((o) => { if (o.isSkinnedMesh && o.renderOrder === 0) o.renderOrder = 2; }); }
        const size = Math.hypot(t[4], t[5], t[6]) || 1, fade = Math.min(1, (FAR - far) / 10) * hid(far);
        let lo = 1e9; const at = b.at || (b.at = b.feet.map(() => new THREE.Vector4()));
        b.feet.forEach((f, i) => { v.set(0, f.y, f.z).applyMatrix4(f.b.matrixWorld); w.set(0, 0, -1).transformDirection(f.b.matrixWorld); at[i].set(v.x, v.y, v.z, Math.atan2(-w.x, -w.z)); if (v.y < lo) lo = v.y; });
        if (!Number.isFinite(lo)) continue;
        const x = t[12], z = t[14], y = Z.groundAt(x, z, lo + 0.1); if (!(lo - y < 0.6) || (open && Land.waterAt(x, z) > y + 0.04)) continue;
        /* the lean of the ground: none where it breaks in a step */
        let gx = 0, gz = 0; if (far < 16) { gx = (Z.groundAt(x + 0.3, z, lo + 0.1) - Z.groundAt(x - 0.3, z, lo + 0.1)) / 0.6; gz = (Z.groundAt(x, z + 0.3, lo + 0.1) - Z.groundAt(x, z - 0.3, lo + 0.1)) / 0.6; if (Math.abs(gx) > 0.9) gx = 0; if (Math.abs(gz) > 0.9) gz = 0; }
        else if (open) { gx = (Land.heightAt(x + 0.5, z) - Land.heightAt(x - 0.5, z)); gz = (Land.heightAt(x, z + 0.5) - Land.heightAt(x, z - 0.5)); if (Math.abs(gx) > 0.9) gx = 0; if (Math.abs(gz) > 0.9) gz = 0; }
        let yaw = 0, cx = 0, cz = 0, near = 0;
        at.forEach((p, i) => {
          const f = far < 16 ? Z.groundAt(p.x, p.z, p.y + 0.12) : y + gx * (p.x - x) + gz * (p.z - z), k = Math.max(0, 1 - Math.max(0, p.y - f) / (0.3 * size)); near = Math.max(near, k); cx += p.x / at.length; cz += p.z / at.length;
          if (i === 0) yaw = p.w;
          put(p.x, f, p.z, 0.78 * k * k * fade, b.fx * size * (1.5 - 0.5 * k), b.fz * size * (1.5 - 0.5 * k), Math.cos(p.w), Math.sin(p.w), gx, gz);
        });
        if (!b.man) { w.set(0, 0, -1).transformDirection(b.root.matrixWorld); yaw = Math.atan2(-w.x, -w.z); }
        put(cx, y + gx * (cx - x) + gz * (cz - z), cz, 0.52 * near * fade, b.hx * size, b.hz * size, Math.cos(yaw), Math.sin(yaw), gx, gz);
        if (n >= MOST - 6) break;
      }
      if (gone > 40) for (let i = kept.length - 1; i >= 0; i--) if (!kept[i].deref()) kept.splice(i, 1);
      g.instanceCount = this.n = n; m.visible = true; if (n) { P.needsUpdate = Q.needsUpdate = S.needsUpdate = true; }
    };
    scene.onBeforeRender = (r, s, camera) => write(camera);
  },
};
