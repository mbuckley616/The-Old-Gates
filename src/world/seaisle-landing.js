/* global THREE */
// The one place where a ship can come in to the low green island, and why nobody takes it for any other (Session 3918; world/seaisle.js has the brim of rock that keeps her off everywhere else).
//   There is no sign. What says it is what would be there: an old tree over it that stands higher than the island does, and gulls going round over that all day, because fish lie in the still water under it;
// a strand of broken shell, with what the sea has let go of there and two stakes somebody drove; smooth water out from it, and white water everywhere else. By night the beads of the saltlamp that the
// sea has carried round and left, in the weed in the old tree's forks and along the strand, are still alight. The tree is seen from every side; the strand only from its own.
//   `Landing` draws it and keeps the birds; `mooring` is the row the gangway has for it (world/gangway.js), whose place goes up and down with the island and is let go of as it begins to sink.
import { SHIP, half, railY } from './ship.js';
import { G } from '../game/ctx.js';
import { U, lambert } from '../render/shared.js';
import { crownGeo } from '../render/flora.js';
import { perch } from '../render/perched.js';
import { fbm, lerp, rng, smooth } from '../core/util.js';
import { Mesher } from './kit.js';
import { beam, spar } from './fogship-kit.js';
import { GREAT, SHELF, heads, heightAt } from './seaisle.js';

const V3 = THREE.Vector3, _v = new V3(), _w = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), UP = new V3(0, 1, 0);
/* the stakes, x and z and how high; her place against the shelf; and what each of her lines goes from, in her own space */
export const STAKES = [[46.2, SHELF.z - 8.5, 1.75], [45.7, SHELF.z + 6, 1.55]], BERTH = [56.4, SHELF.z, 0], FOOT = [47.9, SHELF.z + 2.2];

/* ---------------- the old tree ---------------- */
/* one stem that lies along the ground before it goes up, as the others do, and has had longer to; made whole, not a small one drawn large, or its leaves would be a yard across. The weed in its forks is hung with beads */
export function oldTree() {
  const R = rng('sea:isle:great'), M = new Mesher(57), P = [[0, -1.4, 0.5], [0, 0.5, 0.1], [0.3, 2.2, -0.9], [-0.1, 4.2, -2.0], [0.4, 6.0, -3.5]], r = [0.95, 0.66, 0.52, 0.4, 0.24], tips = [], beads = [], puffs = [];
  M.ink(0x5b5346, 0, 0.12); for (let i = 1; i < P.length; i++) spar(M, P[i - 1], P[i], r[i - 1], r[i], 10, i === 4);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + R.range(-0.2, 0.2), l = R.range(1.5, 2.6); spar(M, [Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2 + 0.1], [Math.cos(a) * l, -0.7, Math.sin(a) * l], 0.34, 0.1, 6, false); }
  for (let i = 0; i < 11; i++) { const j = 2 + (i % 3), b = P[j], s = i % 2 ? 1 : -1, c = [b[0] + s * R.range(1.2, 3.1), b[1] + R.range(0.5, 1.8), b[2] - R.range(0.4, 2.4)]; spar(M, b, c, 0.19, 0.08, 6, false); for (let k = 0; k < 3; k++) { const d = [c[0] + s * R.range(0, 1.1), c[1] + R.range(0.1, 0.9), c[2] - R.range(0.3, 1.6)]; spar(M, c, d, 0.07, 0.025, 4, false); tips.push(d); } tips.push(c); }
  for (let i = 0; i < 40; i++) { const b = tips[i % tips.length], l = R.range(0.7, 2.1), w = R.range(0.05, 0.1); M.ink(i % 3 ? 0x2f2712 : 0x3d4a1c, 0, 0.15); let p = [b[0] + R.range(-0.4, 0.4), b[1] + 0.03, b[2] + R.range(-0.4, 0.4)]; for (let j = 0; j < 4; j++) { const q = [p[0] + R.range(-0.08, 0.08), p[1] - l / 4, p[2] - 0.07 * (j + 1)], a = w * (1 - j * 0.2), c = w * (0.8 - j * 0.2); M.quad([p[0] - a, p[1], p[2]], [p[0] + a, p[1], p[2] + 0.02], [q[0] + c, q[1], q[2] + 0.02], [q[0] - c, q[1], q[2]]); p = q; if (R() < 0.42) beads.push([p[0], p[1], p[2], R.range(0.6, 1.1)]); } }
  M.ink(0x1d2130, 0, 0.2); for (let i = 0; i < 60; i++) { const a = R.range(0, 6.28), y = R.range(-0.1, 0.9); M.drum(Math.cos(a) * 0.68, y, Math.sin(a) * 0.68 + 0.1, 0.05, 0.02, 0.1, 5, true); }
  for (let i = 0; i < 26; i++) { const t = tips[(i * 5) % tips.length]; puffs.push({ c: new V3(t[0] * 0.92, t[1] + 0.5, t[2] - 0.3), r: new V3(R.range(1.2, 1.9), R.range(0.5, 0.8), R.range(1.4, 2.2)), dense: 15 }); }
  return { trunk: M.mesh('sea:isle:old').geometry, crown: crownGeo(puffs, rng('sea:isle:oldleaf'), [[0.055, 0.085, 0.045], [0.08, 0.1, 0.052], [0.105, 0.108, 0.06]], 0.55), beads };
}

/* ---------------- the rocks, and what lies on the strand ---------------- */
/* the heads of rock, in one: each a lump broken by its own noise, wider under the water than out of it; dark, brown with weed at the foot and crusted pale at the water's line */
export function rocks() {
  const P = [], C = [], I = [], R = rng('sea:isle:rocks'), n = 15, K = [[-2.4, 1.45], [-1.1, 1.3], [-0.3, 1.16], [0.16, 1.04], [0.48, 0.9], [0.76, 0.66], [0.94, 0.36], [1, 0.0]];   /* (under the water in metres, out of it in shares of how high it stands) */
  for (const [x, z, r, h] of heads()) { const at = P.length / 3, s = R.range(0, 90), lean = R.range(-0.18, 0.18); K.forEach(([y, k], j) => { for (let i = 0; i <= n; i++) { const a = (i % n) / n * 6.283, c = Math.cos(a), q = Math.sin(a), f = fbm(c * 1.3 + s, q * 1.3 + y * 0.7, 3, 5), e = fbm(c * 3.4 + s, q * 3.4 + y * 2.1, 2, 11), w = r * k * (1 + 0.42 * f + 0.2 * e), Y = y < 0 ? y : y * h * (1 + 0.32 * f * (1 - k)) + 0.07 * e; P.push(x + c * w + lean * Math.max(Y, 0), Y, z + q * w * 1.25 - 0.2 * Math.max(Y, 0));
    const crust = smooth(0.0, 0.16, e + 0.05) * smooth(0.75, 0.1, Math.abs(Y - 0.22)), weed = smooth(0.35, -0.15, Y + f * 0.4), t = 0.75 + 0.6 * (e + 0.5) * 0.7, base = [0.058 * t, 0.06 * t, 0.063 * t]; C.push(...base.map((v, m) => lerp(lerp(v, [0.075, 0.062, 0.02][m] * t, weed), [0.29, 0.275, 0.23][m], crust * 0.75))); } });
    for (let j = 0; j < K.length - 1; j++) for (let i = 0; i < n; i++) { const a = at + j * (n + 1) + i, b = a + 1, c = a + n + 1; I.push(a, c, b, b, c, c + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.Mesh(g, lambert({ vertexColors: true }, { key: 'sea:isle:rocks', fpars: 'uniform sampler2D noiseTex;', fcolor: 'float rk_ = texture2D(noiseTex, vWPos.xz * 0.23 + vWPos.y * 0.31).g, rj_ = texture2D(noiseTex, vWPos.zx * 0.9 + vWPos.y * 0.7).r; diffuseColor.rgb *= 0.5 + 0.55 * rk_ + 0.5 * rj_;' })); o.name = 'sea:isle:rocks'; o.receiveShadow = true; return o;
}
export function shoreMesh() {
  const M = new Mesher(3918), R = rng('sea:isle:shore'), Y = heightAt;
  for (const [x, z, h] of STAKES) { const y = Y(x, z); M.ink(0x54483a, 0, 0.1); spar(M, [x, y - 0.8, z], [x + 0.2, y + h, z - 0.12], 0.17, 0.14, 8); M.ink(0x8a7a5a, 0, 0.12); for (let i = 0; i < 4; i++) M.drum(x + 0.13, y + h * 0.62 + i * 0.055, z - 0.08, 0.2, 0.2, 0.05, 9, true); M.ink(0xb3ab96, 0, 0.18); for (let i = 0; i < 12; i++) { const a = R.range(0, 6.28); M.drum(x + Math.cos(a) * 0.17, y + R.range(0.05, 0.5), z + Math.sin(a) * 0.17, 0.045, 0.018, 0.05, 5, true); } }
  /* the rope's end that was on one of them, over the shell toward the water */
  { const [x, z, h] = STAKES[1]; M.ink(0x8a7a5a, 0, 0.12); let p = [x + 0.3, Y(x, z) + h * 0.7, z]; for (let j = 1; j < 10; j++) { const a = x + 0.3 + j * 0.42, b = z + 0.5 * Math.sin(j * 0.9), q = [a, Math.max(Y(a, b) + 0.04, p[1] - 0.45), b]; spar(M, p, q, 0.032, j === 9 ? 0.06 : 0.032, 5, true); p = q; } }
  /* timber the sea has brought, silver, along the head of the strand; it lies as it was left, not in rows */
  for (let i = 0; i < 9; i++) { const x = R.range(29, 37), z = SHELF.z + R.range(-10, 11), a = 1.57 + R.range(-0.7, 0.7), l = R.range(0.8, 2.6), c = Math.cos(a) * l, s = Math.sin(a) * l, w = R.range(0.07, 0.17); M.ink([0x8f8a7e, 0x7d776a, 0x9a9486][i % 3], 0, 0.14); const A = [x - c, Y(x - c, z - s) + w * 0.8, z - s], B = [x + c, Y(x + c, z + s) + w * 0.9, z + s]; if (i % 3) spar(M, A, B, w, w * 0.7, 7, true); else beam(M, A, B, w * 2, w); }
  const o = M.mesh('sea:isle:shore'); o.castShadow = o.receiveShadow = true; return o;
}
/* petals of the ebb-rose, that the wind has carried up the back the way everything goes: few at the strand's head and thicker toward where they came from, so that whoever comes ashore has seen the colour of
   what grows here before they have seen it grow (Session 3918) */
export function drift() {
  const M = new Mesher(3919), R = rng('sea:isle:drift'), way = [[33, -138], [24, -116], [15, -84], [9, -48], [10, -14], [12.5, 10]]; let c = [0, 0]; for (let i = 0; i < 620; i++) {
    if (i % 9 === 0) { const t = Math.pow(R(), 0.72) * (way.length - 1), j = Math.min(way.length - 2, Math.floor(t)), f = t - j; c = [lerp(way[j][0], way[j + 1][0], f) + R.range(-5, 5), lerp(way[j][1], way[j + 1][1], f)]; }
    /* and most of all where the first of them stands, in a drift one sees from the island's back as a patch of its colour */
    const thick = i >= 300, x = thick ? 13 + (R() + R() + R() - 1.5) * 2.6 : c[0] + (R() + R() - 1) * 1.7, z = thick ? 11.6 + (R() + R() + R() - 1.5) * 4.6 : c[1] + (R() + R() - 1) * 5, a = R.range(0, 6.28), l = R.range(0.05, 0.09) * (thick ? 1.35 : 1), w = l * 0.62, y = heightAt(x, z) + (thick ? R.range(0.16, 0.42) : R.range(0.1, 0.24) * (z > -130 ? 1 : 0.35)), C = Math.cos(a), S = Math.sin(a), q = (u, v, h) => [x + C * u - S * v, y + h, z + S * u + C * v]; M.ink([0xf4d6c8, 0xeda58e, 0xe58872, 0xf2cdbb][i % 4], 0, 0.1); M.quad(q(-l, 0, 0), q(0, -w, 0.03), q(l, 0, 0.05), q(0, w, 0.03));
  }
  const o = M.mesh('sea:isle:drift'); o.receiveShadow = true; return o;
}
/* one rope's end of a line, and the other: a sag between, thinned to what is seen */
const SEG = 12;

export const Landing = {
  group: null, birds: null, t: 0, line: null,
  build(g, near, root, beads) {
    g.add(rocks(), shoreMesh()); near.add(drift()); const R = rng('sea:isle:beads'), at = beads.map(([x, y, z, s]) => [GREAT.x + x, heightAt(GREAT.x, GREAT.z) + y, GREAT.z + z, s]);
    for (let i = 0; i < 64; i++) { const x = 38 + 8 * Math.pow(R(), 1.6) + 1.2 * Math.sin(i), z = SHELF.z + (R() + R() - 1) * 13; at.push([x, heightAt(x, z) + 0.05, z, R.range(0.45, 0.9)]); }   /* in the line the sea leaves along the strand */
    /* one point each, never smaller than the eye can find: past where it would be, it is dimmer instead */
    const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap((q) => q.slice(0, 3)), 3)); p.setAttribute('aS', new THREE.Float32BufferAttribute(at.map((q) => q[3]), 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uNight: U.uNight, uTime: U.uTime, uTall: { value: 720 } },
      vertexShader: 'attribute float aS; uniform float uNight, uTime, uTall; varying float vK; void main(){ vec4 q = viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; float s = 0.34 * aS * uTall * projectionMatrix[1][1] * 0.5 / max(-q.z, 0.1), m = uTall / 210.0; gl_PointSize = clamp(s, m, uTall * 0.06); vK = uNight * aS * (0.8 + 0.2 * sin(uTime * 0.9 + position.x * 5.0 + position.z * 3.0)) * clamp(0.3 + 0.7 * s / m, 0.0, 1.0) * smoothstep(1400.0, 700.0, -q.z); }',
      fragmentShader: 'varying float vK; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float k = exp(-d * d * 5.0) * smoothstep(1.0, 0.7, d) * vK; if (k < 0.004) discard; gl_FragColor = vec4(vec3(0.34, 0.86, 0.8) * k * 1.25, 1.0); }' });
    this.glints = new THREE.Points(p, m); this.glints.name = 'sea:isle:beads'; this.glints.frustumCulled = false; g.add(this.glints);
    this.line = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 5), new THREE.MeshLambertMaterial({ color: 0x9a865c, side: THREE.DoubleSide }), SEG * 2); this.line.name = 'sea:isle:lines'; this.line.frustumCulled = false; this.line.visible = false; root.add(this.line);
  },
  /* the birds that go round over the old tree while it is light, and come down about it for the night */
  flock(I) {
    const [X, Z] = I.o, c = Math.cos(I.yaw), s = Math.sin(I.yaw), R = rng('sea:isle:wheel'), at = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 4 + 9 * R(), x = GREAT.x + Math.cos(a) * d, z = GREAT.z + Math.sin(a) * d; at.push([X + x * c + z * s, heightAt(x, z) + 0.02, Z - x * s + z * c, R.range(0, 6.28)]); }
    this.birds = perch({ region: 'sea', id: 'sea:isle:wheel', kind: 'gull', at, near: 0, r: 17, up: 15, far: 1300, size: 2.3, out: [1e8, 1e9], when: () => I.pinned && !(I.state === 'gone' && I.t > 90) });
  },
  draw(dt, I) {
    const f = this.birds, st = I.state, night = U.uNight.value; this.glints.visible = night > 0.02; { const h = G.renderer.domElement.height; if (h) this.glints.material.uniforms.uTall.value = h; }
    if (f && I.pinned) {
      const stay = night < 0.55 || st !== 'up'; for (let i = 0; i < f.birds.length; i++) { const b = f.birds[i]; if (stay && b.mode !== 'up') { b.mode = 'up'; b.wait = this.fresh ? 0 : i * 0.3; b.t = 0; b.stay = 1e9; b.cry = false; if (this.fresh) { const a = b.a, r = f.reach * 0.6 + f.r * b.k; b.x = f.c[0] + Math.cos(a) * r; b.z = f.c[2] + Math.sin(a) * r; b.y = f.top + f.up * b.k; b.t = 2; b.spread = 1; } } else if (!stay && b.mode === 'up' && b.stay > 1e8) b.stay = b.t + 1 + i * 0.7; } this.fresh = false;
      if (st !== 'up') { const k = st === 'warn' ? smooth(0, 9, I.t) : 1; f.r = lerp(17, 60, k); f.up = lerp(15, 34, k); }
    }
    /* her lines, when she lies there: from each stake over her rail; they are let go of when it goes */
    const s = G.sail, on = I.moored && (st === 'up' || st === 'warn'), L = this.line; L.visible = on; if (on) {
      let n = 0; for (const [[x, z, h], z1] of [[STAKES[0], -9.5], [STAKES[1], 9.5]]) { const e = I.berthAbout ? -1 : 1, a = I.deck.world(x + 0.13, heightAt(x, z) + h * 0.75, z, new V3()), b = s.ship.deck.world(-half(z1 * e / (SHIP.len / 2)) * e, railY(z1 * e / (SHIP.len / 2)) + 0.02, z1 * e, new V3()), sag = 0.05 * a.distanceTo(b), P = (t, o) => { o.lerpVectors(a, b, t); o.y -= sag * 4 * t * (1 - t); return o; };
        for (let i = 0; i < SEG; i++) { P(i / SEG, _v); P((i + 1) / SEG, _w); const l = _w.distanceTo(_v); _q.setFromUnitVectors(UP, _s.subVectors(_w, _v).normalize()); _m.compose(_v.lerp(_w, 0.5), _q, _s.set(1, l * 1.02, 1)); L.setMatrixAt(n++, _m); } } L.instanceMatrix.needsUpdate = true; }
    /* a sea that breaks on a head of rock goes up it: seen from a long way, all round but in the one place */
    if (st === 'up' || st === 'warn') { this.t += dt * 9 * smooth(1000, 700, I.near) * (I.pinned ? 1 : 0); while (this.t > 1) { this.t--; const q = I.heads[Math.floor(Math.random() * I.heads.length)], e = I.deck.world(q[0], 0.1, q[1], _v), far = Math.hypot(e.x - G.camera.position.x, e.z - G.camera.position.z), lit = lerp(0.95, 0.2, night), k = 0.5 + Math.random() * 0.8, n = far < 160 ? 9 : 4; for (let i = 0; i < n; i++) G.fx.soft.emit(e.x + (Math.random() - 0.5) * q[2] * 2.4, 0.2, e.z + (Math.random() - 0.5) * q[2] * 2.4, (Math.random() - 0.5) * 2.4, (2.4 + Math.random() * 3.6) * k, (Math.random() - 0.5) * 2.4, 0.9 + Math.random() * 0.6, far < 160 ? 0.18 + Math.random() * 0.22 : 0.5 + Math.random() * 0.5, 0.86 * lit, 0.92 * lit, 0.95 * lit, 0.34, 8, 0.6, 1.4); } }
  },
};
/* her place at the shelf, for the gangway: it moves, so each is asked for as it is */
export const mooring = (I) => ({
  region: 'sea', get on() { return I.pinned && (I.state === 'up' || I.state === 'warn' || (I.state === 'going' && I.t < 16)); }, get slack() { return I.state !== 'up'; },
  get ship() { const [X, Z] = I.o, c = Math.cos(I.yaw), s = Math.sin(I.yaw); return [X + BERTH[0] * c + BERTH[1] * s, Z - BERTH[0] * s + BERTH[1] * c, I.yaw + BERTH[2]]; }, rail: [-3.3, 3.12, 2.2],
  wide: 0.72, run: [-9.5, 14],   /* (the length of the strand; Session 3943) */
  get foot() { const w = I.deck.world(FOOT[0], heightAt(...FOOT) + 0.08, FOOT[1], _w); return [w.x, w.y, w.z]; },
});
