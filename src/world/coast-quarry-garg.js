/* The quarry's gargoyles (Session 3727): cut here and never sent, some of them only stone. Four of these wake. The two on the floor
   wake one at a time, where there is room to learn them; of the two by the chest on the highest ledge
   the second wakes when the first is at half its health. The body and the fight are actors/gargoyle.js, each in a court of its own (`COURTS`) */
import { G } from '../game/ctx.js';
import { COURTS, GargAnim, buildGargoyle } from '../actors/gargoyle.js';
import { targetOf } from '../actors/foes.js';
import { clamp } from '../core/util.js';
import { stone } from './coast-quarry-works.js';
import { F, top } from './coast-quarry-plan.js';

const H = 1.5, E = -Math.PI / 2, SO = Math.PI, NO = 0;
export const TOP = { x: -603.4, z: 446 };
const SLEEP = [
  { id: 'coast:quarry:garg:0', x: -497, z: 402, y: F.y, yaw: E, hp: 180, way: [-511, -487, 373, 424], up: 9 },
  { id: 'coast:quarry:garg:1', x: -546, z: 388, y: F.y, yaw: E, hp: 190, way: [-548.5, -540, 372, 425], up: 9 },
  { id: 'coast:quarry:garg:2', x: -603.6, z: 434.6, y: top(4), yaw: E, hp: 135, way: [-604.6, -597.4, 402, 468], up: 7, pair: true },
  { id: 'coast:quarry:garg:3', x: -603.6, z: 457, y: top(4), yaw: E, hp: 135, way: [-604.6, -597.4, 402, 468], up: 7, pair: true },
];
const STILL = [{ x: -489, z: 415.5, y: F.y, yaw: E }, { x: -535, z: 417.5, y: F.y, yaw: SO }, { x: -524, z: 434.6, y: top(0), yaw: NO }, { x: -593, z: 371, y: top(3) - 14, yaw: E, off: true }].filter((q) => !q.off);
const PAIR = new Set(SLEEP.filter((q) => q.pair).map((q) => q.id)), WAKE = { walk: 4.4, run: 9, creep: 1.1, noise: 12 };

for (const q of SLEEP) {
  let y = q.y; const w = q.way;
  COURTS[q.id] = {
    top: q.y, pillars: [], show() {}, mend() { y = q.y; }, seat: { x: q.x, y: q.y + H, z: q.z, out: [-Math.sin(q.yaw) * 2.2, -Math.cos(q.yaw) * 2.2] },
    gg: { ring: q.pair ? 4.5 : 6.5, alt: q.pair ? 4.2 : 5, arena: 16, push: q.pair ? 6 : 12, leash: 40, spent: 1.6, spent2: 1.4 },
    keep(x, z, o) { o.x = clamp(x, w[0], w[1]); o.z = clamp(z, w[2], w[3]); return o; },
    low(f) { const t = targetOf(f); if (t && t.grounded && Math.abs(t.pos.y - q.y) < 4) y = t.pos.y; return y; },
    lost: (f, t) => Math.abs(t.pos.y - q.y) > q.up,
    hold(p) { p.x = clamp(p.x, w[0] - (q.pair ? 0 : 6), w[1] + (q.pair ? 9 : 6)); p.z = clamp(p.z, w[2] - 4, w[3] + (q.pair ? 4 : 2)); },
    wakes(f, t) {
      if (t.pos.y - q.y > 5 || q.y - t.pos.y > 3) return false; const awake = G.foes.some((e) => e !== f && String(e.id).startsWith('coast:quarry:garg') && !e.dead && e.ai === 'fight');
      if (q.pair) return awake ? G.foes.some((e) => e !== f && PAIR.has(e.id) && !e.dead && e.ai === 'fight' && e.hp <= e.hpMax * 0.5) : Math.hypot(t.pos.x - TOP.x, t.pos.z - TOP.z) < 3.2 || Math.hypot(t.pos.x - q.x, t.pos.z - q.z) < 2.6; if (awake) return false;
      const d = Math.hypot(t.pos.x - q.x, t.pos.z - q.z), v = Math.hypot(t.vel.x, t.vel.z), hit = t.act && t.hitting && t.hitting() && t.act.hit && t.act.hit.size;
      return d < (hit ? WAKE.noise : t.sneak ? WAKE.creep : v > 6.3 ? WAKE.run : WAKE.walk);
    },
  };
}
export const GARGS = SLEEP.map((q) => ({ id: q.id, kind: 'gargoyle', x: q.x, z: q.z, y: q.y, yaw: q.yaw, hp: q.hp, power: q.pair ? 12 : 13 }));

/* the ones that are only stone: a sleeper's own body in its pose, worked out once and laid down as many times as are wanted */
function carved(at) {
  const rig = buildGargoyle(), f = { gg: { state: 'stone', st: 0 }, act: null, mode: 'move', grounded: true, vel: new THREE.Vector3(), pos: new THREE.Vector3(), room: 1 }, an = new GargAnim(rig, f, () => 0.4); for (let i = 0; i < 60; i++) an.update(0.05, { x: 0, y: 0, z: 0, yaw: 0, look: null });
  const g = rig.mesh.geometry, P = g.attributes.position, C = g.attributes.color, I = g.index, v = new THREE.Vector3(), one = []; rig.root.updateMatrixWorld(true); rig.mesh.skeleton.update(); for (let i = 0; i < P.count; i++) { rig.mesh.getVertexPosition(i, v); one.push(v.x, v.y, v.z); }
  const pos = [], col = [], idx = []; at.forEach((q, k) => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), o = k * P.count; for (let i = 0; i < P.count; i++) { const x = one[i * 3], z = one[i * 3 + 2]; pos.push(q.x + x * c + z * s, q.y + H + one[i * 3 + 1], q.z - x * s + z * c); col.push(C.getX(i), C.getY(i), C.getZ(i)); } const n = I ? I.count : P.count; for (let i = 0; i < n; i++) idx.push(o + (I ? I.getX(i) : i)); });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx); out.computeVertexNormals(); const mat = rig.mesh.material; mat.userData.tint.value.setRGB(1.1, 1.1, 1.1); rig.seams.geometry.dispose(); rig.seams.material.dispose(); g.dispose();
  const m = new THREE.Mesh(out, mat); m.name = 'coast:quarry:stills'; m.castShadow = m.receiveShadow = true; return m;
}
export function* buildGargs(g, zone, M) { for (const q of [...SLEEP, ...STILL]) stone(M, zone, q.x + Math.sin(q.yaw) * 0.2, q.y, q.z + Math.cos(q.yaw) * 0.2, 1, H / 2, 1, 0, 0xd9d2c1); yield; const m = carved(STILL), lod = new THREE.LOD(); m.position.set(500, -46, -400); lod.position.set(-500, 46, 400); lod.addLevel(m, 0); lod.addLevel(new THREE.Group(), 130); g.add(lod); }
/* a sleeper lets a little dust go now and then, and a carving never does */
let sift = 0;
export function sifting(dt) { if (G.noDraw || !G.fx || (sift -= dt) > 0) return; sift = 0.12; for (const f of G.foes) if (f.gg && f.gg.state === 'stone' && COURTS[f.id] && (G.t * 0.24 + f.home.z * 0.37) % 1 < 0.16) { const p = f.pos, r = () => Math.random() - 0.5; G.fx.soft.emit(p.x + r() * 0.9, p.y + 0.9 + Math.random() * 0.5, p.z + r() * 0.9, r() * 0.2, -0.3, r() * 0.2, 1.4, 0.045, 0.72, 0.72, 0.7, 0.6, 2.2, 0.4); } }
