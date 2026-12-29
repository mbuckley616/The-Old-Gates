/* The roofs that stand out of the water over the drowned town's street (Session 3944). Michael, 28 Dec 2026: "the roofs of this area should be climbable / offer a bit of a respite from
   the water." A roof is a slope that goes down into the sea, so there is nothing to press: one swims against it, finds one's feet and walks up. Every one of them can be stood on, from the
   eaves to the ridge, and jumped from to the next; and the dead cannot follow (world/sea-dead.js reaches for nobody who stands on one). Two reasons to be up there, besides breath: a seat
   somebody has nailed to the ridge nearest the tower, and two small things on the bottom of the street that catch the light, seen from a roof and not from the water beside them.
     To one who skates a roof is still a wall, as the way home was made for (`skating`: seatown-lane.js): or they would run up it and be thrown off the other side. */
import { G } from '../game/ctx.js';
import { flag, give, setFlag } from '../game/state.js';
import { addSpot } from '../game/play.js';
import { U } from '../render/shared.js';
import { makeKitMaterial, Mesher, SURF } from './kit.js';

export const ROOFS = [];
let skating = false;
/* one of them, as world/seatown-lane.js puts it down: `P` its own place, half its ridge and half its width, its walls and its roof's rise */
export function footing(P, Z, ha, hb, h, rise) {
  const [x, z] = P.w(0, 0, h + rise * 0.6), y0 = P.y + h, W = hb + Math.max(0.12, (y0 + 1.35) * hb / rise) /* (one whose eaves are near the water's top has its slope carried on under it, or a swimmer meets a wall) */, at = (lz) => y0 + rise * (1 - Math.abs(lz) / hb), walk = [], wall = [], box = (L, a, b, hx, hz, lo, hi) => { const [X, Q] = P.w(a, b, (lo + hi) / 2); L.push(Z.box(X, Q, hx, hz, P.yaw, P.y + lo, P.y + hi)); };
  Z.floor(x, z, ha + 0.1, W, P.yaw, (lx, lz) => (skating ? -1e9 : at(lz)));
  for (let i = 0; i < 3; i++) box(walk, 0, 0, ha, hb * (1 - (i + 1) / 4) - 0.1, h + rise * i / 4, h + rise * (i + 1) / 4 - 0.15);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(walk, s * (ha + 0.05), 0, 0.2, hb * (1 - i / 5) + 0.12, h + rise * i / 5, h + rise * (i + 1) / 5 + 0.4);   /* its stepped gables */
  for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; box(wall, 0, 0, ha, hb * (1 - k) + 0.12, h + rise * (k - 0.125), h + rise * (k + 0.125)); }
  /* boards under the tiles, so that one who stands where the tiles have gone stands on something */
  P.draw((K) => { K.ink(0x4b3f31, SURF.wood, 0.05); for (const s of [-1, 1]) { const e = [[-ha, h - 0.14, s * hb], [ha, h - 0.14, s * hb], [ha, h + rise - 0.14, 0], [-ha, h + rise - 0.14, 0]]; K.quad(...(s > 0 ? e : [e[1], e[0], e[3], e[2]])); } });
  ROOFS.push({ x, z, yaw: P.yaw, ha, hb, ridge: y0 + rise, walk, wall, at: (a, b) => { const [X, Q] = P.w(a, b, h + rise * 0.6); return [X, at(b), Q]; } });
}

/* on the bottom: what, and where, in the street's own numbers (`put`, by world/seatown-live.js) */
export const FOUND = [{ id: 'cup', item: 'blue_glass', u: 50, off: 3.5, label: 'Take the cup' }, { id: 'bell', item: 'silver_charm', u: 66, off: 3.5, label: 'Take the bell' }];
export const Roofs = {
  t: 0, at: [], glints: null, bits: [],
  /* `on(u, off)`: a place on the street's floor */
  build(g, on, pinned) {
    const M = new Mesher(3944), r = this.seat = ROOFS[0], s = Math.hypot(...r.at(-r.ha, 0).filter((_, i) => i !== 1)) < Math.hypot(...r.at(r.ha, 0).filter((_, i) => i !== 1)) ? -1 : 1, [x, y, z] = r.at(s * (r.ha - 1.5), 0), way = Math.atan2(x, z);   /* at the ridge's end that is nearer the tower, facing it */
    M.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), way), new THREE.Vector3(1, 1, 1));
    M.ink(0x7d6a4e, SURF.wood, 0.12).box(0, 0.46, 0, 0.62, 0.03, 0.2).box(0, 0.86, 0.2, 0.62, 0.11, 0.022).ink(0x5f503c, SURF.wood, 0.1); for (const e of [-0.52, 0.52]) { M.box(e, 0.2, 0, 0.035, 0.25, 0.16); M.box(e, 0.66, 0.21, 0.03, 0.32, 0.025); }
    M.ink(0xe2d8b8, SURF.plain, 0.03);   /* a stroke a day: four upright and the fifth across them, and the last three with none (Michael, 28 Dec 2026, of the first ones, which had no fifth: "actually shows tallies of 4, not 5"; Session 3969) */
    const cut = (a0, b0, a1, b1, w = 0.0065) => { a0 = -a0; a1 = -a1; /* (read from in front, where left is the seat's right) */ const a = a1 - a0, b = b1 - b0, l = Math.hypot(a, b) || 1, p = -b / l * w, q = a / l * w, Z0 = 0.174, V = (u, v) => [u, 0.86 + v, Z0]; M.quad(V(a0 + p, b0 + q), V(a1 + p, b1 + q), V(a1 - p, b1 - q), V(a0 - p, b0 - q)); };
    for (let k = 0; k < 6; k++) { const x0 = -0.52 + k * 0.187, n = k === 5 ? 3 : 4; for (let i = 0; i < n; i++) cut(x0 + i * 0.034, -0.06, x0 + i * 0.034 + 0.004, 0.06); if (k < 5) cut(x0 - 0.02, -0.045, x0 + 0.126, 0.045); }
    M.ink(0x6a4a34, SURF.plain, 0.05).drum(0.44, 0.49, 0.02, 0.05, 0.06, 0.12, 9).drum(0.44, 0.61, 0.02, 0.05, 0.03, 0.04, 9);   /* a jar, left on it */
    M.m.identity(); const m = M.mesh('sea:town:seat'); m.castShadow = true; g.add(m); this.solid = pinned.zone.circle(x, z, 0.42, y - 0.5, y + 0.95);
    addSpot({ id: 'sea:town:seat', zone: 'sea', x, z, y, r: 1.9, label: 'Look at the seat', when: () => pinned.on(), act: () => G.emit('note', 'Somebody nailed a seat up here, facing the bell. There are strokes cut in the back of it, in fives. The last of them has three.') });
    /* and what lies on the bottom */
    const P = [], mat = pinned.sunk(makeKitMaterial(), 0); FOUND.forEach((q, i) => {
      const p = on(q.u, q.off), K = new Mesher(3945 + i), is = () => pinned.on() && !flag('sea:town:' + q.id); this.at.push(p); P.push(p[0], p[1] + 0.25, p[2]);
      K.m.makeRotationZ(1.25); if (i) K.ink(0xb9c2c8, SURF.gilt, 0.03).drum(0, 0, 0, 0.12, 0.05, 0.16, 12).drum(0, 0.16, 0, 0.02, 0.03, 0.05, 8); else K.ink(0x2f6fb0, SURF.plain, 0.03).drum(0, 0, 0, 0.07, 0.02, 0.03, 12).drum(0, 0.03, 0, 0.015, 0.015, 0.06, 8).drum(0, 0.09, 0, 0.03, 0.09, 0.11, 12, false); K.m.identity();
      const b = K.mesh('sea:town:' + q.id); b.material = mat; b.position.set(p[0], p[1] + 0.12, p[2]); b.rotation.y = i * 2 + 0.7; b.scale.setScalar(1.7); b.matrixAutoUpdate = true; g.add(b); this.bits.push({ b, is });
      addSpot({ id: 'sea:town:' + q.id, zone: 'sea', x: p[0], z: p[2], y: p[1], r: 2.4, label: q.label, when: is, act: () => { setFlag('sea:town:' + q.id); give(q.item); } });
    });
    const B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); B.setAttribute('aOn', new THREE.Float32BufferAttribute(FOUND.map(() => 1), 1));
    /* a point of light that comes and goes, as something small does that lies askew under moving water. It is seen from over it, not from the water's top beside it */
    const p = this.glints = new THREE.Points(B, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uNight: U.uNight },
      vertexShader: 'attribute float aOn; uniform float uTime; varying float vK; void main() { vec4 w = modelMatrix * vec4(position, 1.0); if (cameraPosition.y > 0.0) w.y *= ' + pinned.raise.toFixed(3) + '; /* as the town under the water is drawn (`sunk`, world/seatown-live.js) */ vec4 m = viewMatrix * w; gl_Position = projectionMatrix * m; float t = uTime * 1.7 + position.x, s = pow(max(sin(t) * 0.55 + sin(t * 2.63 + 1.0) * 0.45, 0.0), 3.0), far = length(cameraPosition - w.xyz); vK = aOn * (0.3 + 1.5 * s) * (cameraPosition.y > 0.0 ? 5.0 : 1.0) /* (the water over it takes the most of it) */ * max(smoothstep(1.6, 3.4, cameraPosition.y), smoothstep(9.0, 4.0, far)) * smoothstep(75.0, 45.0, far); gl_PointSize = clamp(1100.0 / max(-m.z, 1.0), 14.0, 70.0); }',
      fragmentShader: 'uniform float uNight; varying float vK; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float d = length(q), c = max(1.0 - d, 0.0), r = max(1.0 - abs(q.x) * 14.0, 0.0) * c + max(1.0 - abs(q.y) * 14.0, 0.0) * c; gl_FragColor = vec4(vec3(1.0, 0.97, 0.86) * (c * c * c * 1.6 + r * 0.7) * vK * mix(1.0, 0.25, uNight), 1.0); }' })); p.renderOrder = -1; p.frustumCulled = false; p.name = 'sea:town:glints'; g.add(p);
  },
  update() {
    skating = !!G.player.icy; for (const r of ROOFS) { for (const b of r.walk) b.dead = skating; for (const b of r.wall) b.dead = !skating; }
    const A = this.glints.geometry.attributes.aOn; this.bits.forEach((q, i) => { const k = q.is() ? 1 : 0; q.b.visible = !!k; if (A.getX(i) !== k) { A.setX(i, k); A.needsUpdate = true; } });
  },
};
G.seaRoofs = { ROOFS, FOUND, Roofs };
