/* global THREE */
// The sands the wreck lies on (Session 3715), and everything about the fight that is the beach's and not the crab's: the
// wet places a leg goes down in, the three masts that stand in the sand, what is solid of the ship as it sleeps and as it
// lies on its side, the sand and splinters that fly. coast-wreck-crab.js calls it; coast-wreck.js builds it.
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';
import { inland } from './coast-plan.js';
import { lambert } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { HULL, J, half, deckY, secX, keel } from './coast-wreck-body.js';
import { gangway } from './coast-wreck-crab.js';
import { clamp, lerp, sat, smooth, rng, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
/* where it lies: the tear of the ship, and which way the crab in it will look. The sea is fifty metres to the east */
export const AT = { x: 764, z: 455, yaw: -0.95 };
/* the wet places on the beach above the tide's own: [x, z, half as long, half as wide, turned] */
export const POOLS = [[784, 470, 8.5, 6, 0.4], [757, 428, 8, 5.4, 1.1], [792, 440, 6.5, 5, 2.2], [741, 446, 6, 4.4, 0.2], [774, 495, 7.5, 5.2, 2.7]];
/* the three masts that stand: how tall, how thick, how they lean */
export const MASTS = [{ x: 783, z: 452.5, h: 9.5, r: 0.5, tilt: 0.1, to: 2.4 }, { x: 768, z: 434, h: 7.6, r: 0.42, tilt: 0.15, to: 0.6 }, { x: 767, z: 481, h: 8.4, r: 0.45, tilt: 0.12, to: 5.0 }];
const poolK = (P, x, z) => { const c = Math.cos(P[4]), s = Math.sin(P[4]), dx = x - P[0], dz = z - P[1], a = (dx * c - dz * s) / P[2], b = (dx * s + dz * c) / P[3], th = Math.atan2(b, a); return Math.hypot(a, b) / (1 + 0.1 * Math.sin(th * 3 + P[0]) + 0.07 * Math.sin(th * 5 + P[1])); };
export const TIDE = 13;   /* how far up from the sea the sand is always wet */
/* is the sand soft here: a leg that is set down goes in to the shin */
export function soft(x, z) { for (const P of POOLS) if (Math.abs(x - P[0]) < 11 && Math.abs(z - P[1]) < 11 && poolK(P, x, z) < 0.96) return true; const e = inland(x, z); return e < TIDE - 1 && e > -14; }

/* the sand the wind has filled the tear of the ship with, as it does any wreck's: it hides what is in there, and runs out as that gets up */
let heap = null, heapK = 1;
function drift(g) {
  const n = 14, m = 12, p = [], c = [], ix = [], R = rng('wreck:drift'), y0 = heightAt(AT.x, AT.z), k = Math.cos(AT.yaw), s = Math.sin(AT.yaw);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, z = lerp(-2.4, 5, j / m), x = u * (z < 0 ? 4.9 : half(z) * 0.97), top = 3.35 + 0.3 * Math.sin(u * 2.1 + 0.6) + 0.12 * Math.sin(u * 7), h = top * smooth(-2.4, 2.7, z + 0.5 * Math.sin(u * 3)) * (1 - smooth(0.6, -0.4, z) * Math.pow(Math.abs(u), 3)), v = 0.88 + 0.2 * R(); p.push(x, h + (heightAt(AT.x + x * k + z * s, AT.z - x * s + z * k) - y0) * (z < 1 ? 1 : 0) - (j ? 0 : 0.15), z); c.push(0.56 * v, 0.41 * v, 0.235 * v); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const G3 = new THREE.BufferGeometry(); G3.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G3.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G3.setIndex(ix); G3.computeVertexNormals();
  heap = new THREE.Mesh(G3, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'wreck-drift' })); heap.name = 'coast:wreck:drift'; heap.receiveShadow = true; heap.position.set(AT.x, y0, AT.z); heap.rotation.y = AT.yaw; g.add(heap);
}

let zone = null, items = [], floors = [], stillB = null, sleeping = false;
const box = (...a) => { const b = zone.box(...a); items.push(b); return b; }, floor = (...a) => { const f = zone.floor(...a); floors.push(f); return f; };
function lift() { for (const b of items) zone.remove(b); for (const f of floors) { const i = zone.floors.indexOf(f); if (i >= 0) zone.floors.splice(i, 1); } items = []; floors = []; }

const fx = () => !G.noDraw && G.fx && G.fx.soft;
export const Sands = {
  masts: [], fore: null,   /* `fore`: the part of the ship it has broken off, as a solid */
  set(z) { zone = z; },
  bodyIs(b) { stillB = b; },
  still(on) { if (stillB) stillB.root.visible = on; },
  /* asleep: the ship, down in the sand on its keel, is a thing to walk round and to stand on; the claw in the tear of it is a wall */
  asleep() {
    if (sleeping || !zone) return; lift(); sleeping = true; const y = heightAt(AT.x, AT.z) - 2.2, c = Math.cos(AT.yaw), s = Math.sin(AT.yaw), at = (x, z) => [AT.x + x * c + z * s, AT.z - x * s + z * c];
    for (let z = 0; z < 23; z += 1.5) { const w = Math.max(half(z), half(z + 1.5)) * 0.99, [x1, z1] = at(0, z + 0.75), top = deckY(z) + y; if (w < 0.2) continue; box(x1, z1, w, 0.78, AT.yaw, y - 2, top - 0.12); floor(x1, z1, w * 0.96, 0.78, AT.yaw, (lx, lz) => y + deckY(z + 0.75 + lz) + 0.05 + lx * 0.07, true); for (const k of [1, -1]) { const [a, b] = at(k * w * 0.96, z + 0.75); box(a, b, 0.12, 0.78, AT.yaw, top - 0.2, top + 0.85); } }
    const [x2, z2] = at(-0.2, 2.4); box(x2, z2, 3.9, 0.95, AT.yaw, y, y + 4.9); { const [a, b] = at(0, 0.25); box(a, b, 4, 1.25, AT.yaw, y, y + 3.6); } for (const m of HULL.mast) { const [a, b] = at(0, m.z), q = zone.circle(a, b, m.r + 0.05, y, y + deckY(m.z) + m.h); items.push(q); }
  },
  rise() { lift(); sleeping = false; },
  /* on its side: the planks it lies on, the deck a wall with two doors in it, a gangway up to each and sand inside to go down by */
  lay(M, s, hy, broken) {
    lift(); sleeping = false; const H = _a.set(0, HULL.axis, 0).applyMatrix4(M).clone(), c = Math.cos(hy), n = Math.sin(hy), at = (l, z) => [H.x + l * s * c + z * n, H.z - l * s * n + z * c], g = heightAt(H.x, H.z) - 2, len = HULL.len;
    /* the side that is down, and the side that is up */
    const f0 = (z0, z1, l0, l1) => { const lm = (l0 + l1) / 2, zm = (z0 + z1) / 2, [x, z] = at(lm, zm); floor(x, z, (l1 - l0) / 2, (z1 - z0) / 2, hy, (lx, lz) => H.y - secX(clamp(HULL.axis + lm + lx * s, 0.4, 6.2), clamp(zm + lz, 0, 23)) + 0.12); floor(x, z, (l1 - l0) / 2, (z1 - z0) / 2, hy, (lx, lz) => H.y + secX(clamp(HULL.axis + lm + lx * s, 0.4, 6.2), clamp(zm + lz, 0, 23)) + 0.1, true); };
    f0(0, len, -2.7, 3.2); const wall = (z0, z1, l, t, y0, y1) => { if (z1 - z0 < 0.05 || y1 - y0 < 0.05) return; const [x, z] = at(l, (z0 + z1) / 2); box(x, z, t, (z1 - z0) / 2, hy, y0, y1); };
    let z = 0; for (const h of HULL.hatch) { const l = deckY((h.z0 + h.z1) / 2) - HULL.axis, w = HULL.half; wall(z, h.z0, l, 0.14, g, H.y + w); wall(h.z0, h.z1, l, 0.14, g, H.y - h.w - 0.05); wall(h.z0, h.z1, l, 0.14, H.y + h.w + 0.1, H.y + w); z = h.z1; }
    wall(z, len, deckY(14) - HULL.axis, 0.14, g, H.y + HULL.half); wall(0, len, -2.95, 0.3, g, H.y + 2.6); { const [x, zz] = at(0.1, len); box(x, zz, 3.3, 0.12, hy, g, H.y + 4.4); } { const [x, zz] = at(0.1, 0.35); box(x, zz, 3.3, 0.15, hy, g, H.y + 4.4); }
    if (!broken) for (let q = len; q < 23; q += 2) { const w = half(q + 1), k = Math.max(0, HULL.axis - 0.5) - Math.max(0, q - 14) * 0.3, l1 = deckY(q + 1) - HULL.axis, l0 = -Math.max(0.2, k), [x, zz] = at((l0 + l1) / 2, q + 1); box(x, zz, (l1 - l0) / 2, 1, hy, g, H.y + w * 0.92); floor(x, zz, (l1 - l0) / 2, 1, hy, H.y + w * 0.92, true); }
    HULL.hatch.forEach((h, i) => {
      const run = gangway(M, s, i, 0, _b, _c), dx = (_c.x - _b.x) / run, dz = (_c.z - _b.z) / run, y0 = _b.y + 0.12, y1 = _c.y + 0.12, w = (h.z1 - h.z0) / 2, long = run + 0.6;
      floor((_b.x + _c.x) / 2 - dx * 0.05, (_b.z + _c.z) / 2 - dz * 0.05, long / 2, w, hy, (lx) => lerp(y0, y1, clamp((lx * s + long / 2 - 0.35) / run, 0, 1.05)));
      const base = heightAt(_b.x - dx * 2, _b.z - dz * 2) - 0.25; floor(_b.x - dx * 1.7, _b.z - dz * 1.7, 1.75, w + 0.35, hy, (lx) => lerp(y0, base, clamp((1.75 - lx * s) / 3.5, 0, 1)));
    });
    /* one mast sticks out along the beach, over a head */
  },
  unlay() { lift(); },
  /* killed: it is left as it lies, and the ship is still one to walk into */
  keep(b) { if (stillB) { for (let i = 0; i < b.at.length; i++) stillB.at[i].copy(b.at[i]); stillB.u.beat.value = 0; stillB.u.sand.value = 0.1; stillB.set(); stillB.root.visible = true; } },
  /* the masts */
  caught(p, x, z, r) { let best = null, b = 1; const dx = x - p.x, dz = z - p.z, l2 = dx * dx + dz * dz || 1; for (const m of this.masts) { if (m.down) continue; const k = ((m.x - p.x) * dx + (m.z - p.z) * dz) / l2; if (k < 0.05 || k > 1.12) continue; if (Math.hypot(p.x + dx * k - m.x, p.z + dz * k - m.z) < r + m.r && k <= b + 0.2) { best = m; b = k; } } return best; },
  fell(m, to) { if (m.down) return; m.down = true; m.fallT = 0; m.fallTo = to; m.solid.dead = true; for (let i = 0; i < 5; i++) this.splinter(_a.set(m.x, heightAt(m.x, m.z) + 0.8 + i * 0.5, m.z), 6); m.drawn(); },
  ram(f, r = 5.2) { for (const m of this.masts) if (!m.down && Math.hypot(m.x - f.pos.x, m.z - f.pos.z) < r) { say('wk_mast', _a.set(m.x, 1, m.z), 1); this.fell(m, Math.atan2(m.x - f.pos.x, m.z - f.pos.z)); } },
  met(a, b) { for (const m of this.masts) if (!m.down) for (let i = 1; i <= 4; i++) if (Math.hypot(lerp(a.x, b.x, i / 4) - m.x, lerp(a.z, b.z, i / 4) - m.z) < 1.15) return m; return null; },
  restore() { for (const m of this.masts) { m.down = false; m.lean = 0; m.fallT = 0; m.solid.dead = false; m.drawn(); } if (this.fore) { this.fore.lift(); this.fore = null; } lift(); sleeping = false; },
  /* a claw came down close by one and missed it: it rocks, and is heard. Whether one was near enough to */
  brush(x, z, r) { for (const m of this.masts) if (!m.down && Math.hypot(m.x - x, m.z - z) < r) { m.rock = 1; m.to = Math.atan2(m.x - x, m.z - z); say('wk_knock', _a.set(m.x, m.y + 2, m.z), 1); this.splinter(_a, 5); return true; } return false; },
  tick(dt) { if (heap) { heapK = sleeping ? 1 : Math.max(0, heapK - dt / 1.3); heap.visible = heapK > 0.01; heap.scale.y = Math.max(0.01, heapK * heapK * (3 - 2 * heapK)); } for (const m of this.masts) if (m.rock > 0) { m.rock = m.down ? 0 : Math.max(0, m.rock - dt / 1.3); m.lean = 0.075 * m.rock * Math.sin(m.rock * 17); } for (const m of this.masts) if (m.lean || m.down) { if (m.down) { if (m.fallT >= 1.4) continue; m.fallT += dt; } m.drawn(); if (m.down && m.fallT >= 1.4) { const x = m.x + Math.sin(m.fallTo) * m.h * 0.5, z = m.z + Math.cos(m.fallTo) * m.h * 0.5; for (let i = 0; i < 6; i++) this.spray(x + (Math.random() - 0.5) * 5, z + (Math.random() - 0.5) * 5, 4, 1); say('wk_slam', _a.set(x, 1, z), 0.6); } } },
  /* what flies */
  spray(x, z, n, up, wet = false) { const S = fx(); if (!S) return; const y = Math.max(heightAt(x, z), 0) + 0.05, w = wet || soft(x, z), c = w ? [0.24, 0.2, 0.14] : [0.52, 0.43, 0.3]; for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = Math.random() * 2.2 * up; S.emit(x + Math.cos(a) * 0.4, y, z + Math.sin(a) * 0.4, Math.cos(a) * v, (1.5 + Math.random() * 3.2) * up, Math.sin(a) * v, 0.7 + Math.random() * 0.6, 0.16 + Math.random() * 0.24, c[0], c[1], c[2], 0.6, w ? 9 : 5, 0.8, w ? 0.3 : 1.1); } },
  pour(f, dt, k) { const S = fx(); if (!S) return; const M = f.wk.body.at[J.hull]; for (let i = Math.floor(dt * 260 * k + Math.random()); i > 0; i--) { const z = Math.random() * 20, s = Math.random() < 0.5 ? 1 : -1; _a.set(s * half(z) * (0.9 + Math.random() * 0.12), lerp(3, deckY(z) + 0.8, Math.random()), z).applyMatrix4(M); S.emit(_a.x, _a.y, _a.z, (Math.random() - 0.5) * 0.8, -0.5, (Math.random() - 0.5) * 0.8, 1.1, 0.13 + Math.random() * 0.2, 0.55, 0.45, 0.31, 0.65, 7, 0.4, 0.7); } },
  gulp(f, dt) { const S = fx(); if (!S) return; const p = f.anim.face; for (let i = Math.floor(dt * 90 + Math.random()); i > 0; i--) { const a = f.yaw + (Math.random() - 0.5) * 1.6, r = 3 + Math.random() * 5, x = p.x - Math.sin(a) * r, z = p.z - Math.cos(a) * r, y = heightAt(x, z) + 0.1, T = 0.55; S.emit(x, y, z, (p.x - x) / T, (p.y - 0.8 - y) / T, (p.z - z) / T, T, 0.12 + Math.random() * 0.14, 0.45, 0.36, 0.24, 0.6, 0, 0, -0.1); } },
  wash(f, dt) { const S = fx(); if (!S) return; for (let i = Math.floor(dt * 70 + Math.random()); i > 0; i--) { const a = Math.random() * TAU, r = 3.5 + Math.random() * 3.5, x = f.pos.x + Math.cos(a) * r, z = f.pos.z + Math.sin(a) * r; S.emit(x, 0.1, z, Math.cos(a) * 0.8, 0.6 + Math.random() * 1.6, Math.sin(a) * 0.8, 1.0, 0.18 + Math.random() * 0.25, 0.8, 0.86, 0.88, 0.5, 3, 1, 0.7); } },
  /* sand and chips running out of a leg that is giving, from a third of the way up its shin */
  bleed(a, b, k, dt) { const S = fx(); if (!S) return; for (let i = Math.floor(dt * 85 * k + Math.random()); i > 0; i--) { const u = 0.35 + Math.random() * 0.5; S.emit(lerp(a.x, b.x, u) + (Math.random() - 0.5) * 0.3, lerp(a.y, b.y, u), lerp(a.z, b.z, u) + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.9, -0.3, (Math.random() - 0.5) * 0.9, 0.9, 0.1 + Math.random() * 0.13 + 0.08 * k, 0.62, 0.5, 0.33, 0.85, 8, 0.3, 0.5); } },
  splinter(p, n) { const S = fx(); if (!S) return; for (let i = 0; i < n; i++) S.emit(p.x + (Math.random() - 0.5) * 0.6, p.y + (Math.random() - 0.5) * 0.6, p.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 7, 1 + Math.random() * 4, (Math.random() - 0.5) * 7, 0.8, 0.05 + Math.random() * 0.08, 0.3, 0.24, 0.17, 1, 10, 0.5, 0); },
};

// ---- how the beach is drawn
/* a sheet of wet sand laid on the beach, its edge fading into the dry */
function wetMat() {
  return lambert({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { key: 'wreck-wet', vpars: 'attribute float aWet; varying float vWet; varying vec3 vUpW;', vnormal: 'vWet = aWet; vUpW = normal;', fpars: 'uniform sampler2D noiseTex; varying float vWet; varying vec3 vUpW;',
    fcolor: 'float wn = texture2D(noiseTex, vWPos.xz * 0.06).r, wf = texture2D(noiseTex, vWPos.xz * vec2(0.5, 0.36)).g; float wk = smoothstep(0.12, 0.55, vWet + 0.35 * (wn - 0.5)); float pud = smoothstep(0.62, 0.86, vWet + 0.5 * (wn - 0.5) + 0.12 * (wf - 0.5)); diffuseColor.rgb *= 0.75 + 0.4 * wf; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.06, 0.06), pud * 0.75); diffuseColor.a = wk * (0.72 + 0.25 * pud);',
    flight: 'vec3 Vw = normalize(cameraPosition - vWPos); float rip = (texture2D(noiseTex, vWPos.xz * 0.35 + uTime * 0.01).b - 0.5) * 0.1; float fz = pow(max(1.0 - max(Vw.y + rip, 0.0), 0.0), 4.0); outgoingLight = mix(outgoingLight, uSkyColor * 0.95 + 0.0, clamp(fz * (0.25 + 0.75 * pud) + 0.05 * pud, 0.0, 0.85)); vec3 hw = normalize(Vw + uSunDir); outgoingLight += uSunColor * pow(max(hw.y + rip * 0.4, 0.0), 260.0) * (0.15 + 0.85 * pud) * 0.7;' });
}
function wetMesh() {
  const p = [], c = [], w = [], idx = [], add = (x, z, k, col) => { p.push(x, heightAt(x, z) + 0.075, z); c.push(...col); w.push(k); return p.length / 3 - 1; }, WET = [0.15, 0.12, 0.082];
  for (const P of POOLS) { const nr = 9, na = 40, cs = Math.cos(P[4]), sn = Math.sin(P[4]), o = p.length / 3; for (let i = 0; i <= nr; i++) for (let k = 0; k < na; k++) { const a = k / na * TAU, r = i / nr * 1.35, e = 1 + 0.1 * Math.sin(a * 3 + P[0]) + 0.07 * Math.sin(a * 5 + P[1]), lx = Math.cos(a) * r * P[2] * e, lz = Math.sin(a) * r * P[3] * e; add(P[0] + lx * cs + lz * sn, P[1] - lx * sn + lz * cs, 1.2 * (1 - smooth(0.35, 1.32, r)), WET); } for (let i = 0; i < nr; i++) for (let k = 0; k < na; k++) { const A = o + i * na + k, B = o + i * na + (k + 1) % na; idx.push(A, B, B + na, A, B + na, A + na); } }
  /* the tide's own, all down the shore */
  { const o = p.length / 3, nz = 200, nx = 24; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const z = 385 + j * 0.9, u = i / nx; let x = 860; for (let q = 0; q < 14; q++) x += clamp(inland(x, z) - lerp(TIDE + 7, -6, u), -30, 30) * 0.8; add(x, z, 0.95 * smooth(0, 0.45, u) * smooth(0, 0.08, j / nz) * smooth(1, 0.92, j / nz), WET); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const A = o + j * (nx + 1) + i, B = A + nx + 1; idx.push(A, B, B + 1, A, B + 1, A + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aWet', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, wetMat()); m.name = 'coast:wreck:wet'; m.receiveShadow = true; m.renderOrder = 1; return m;
}
const WOOD = 0x6a5844, DARKW = 0x5a4a39, PALEW = 0x8b7c66, WEEDY = 0x59633f, CHALK = 0xb9b1a0, SHELLY = 0x8a5a44;
/* one mast: its foot, that stays, is drawn with the beach; this is what stands on it and comes down */
function mastMesh(m, i) {
  const M = new Mesher(3715 + i); M.at(0, 0, 0); M.ink([0x7c6c57, 0x6f604d, 0x77664f][i], SURF.wood, 0.05); M.drum(0, 0, 0, m.r, m.r * 0.8, m.h, 12); for (const y of [1.6, 3.4, 5.2]) M.ink(0x57483a, SURF.wood).drum(0, y, 0, m.r * 1.14, m.r * 1.12, 0.28, 12); M.ink(DARKW, SURF.wood); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, q = m.r * 0.52; M.box(Math.cos(a) * q, m.h + 0.1 + 0.35 * ((k * 5 + i) % 7) / 7, Math.sin(a) * q, 0.13, 0.55, 0.09, -a); }
  /* what still hangs on it: a spar dropped to one end, or a rope and its block */
  if (i === 0) { limb(M, 0.55, m.h - 1.2, -0.9, 0.62, m.h - 6.6, 1.9, 0.15, WOOD, 0.1); M.cloth([0.62, m.h - 3.2, 0.12], [0.62, m.h - 5.9, 1.5], [0.7, m.h - 6.9, 0.7], [0.72, m.h - 5.4, -0.1], 0.5); }
  for (const [a, l] of i === 1 ? [[0.4, 5.2], [3.4, 3.1]] : [[1.9, 4.1]]) { limb(M, Math.cos(a) * m.r, m.h - 0.7, Math.sin(a) * m.r, Math.cos(a) * (m.r + 0.12), m.h - 0.7 - l, Math.sin(a) * (m.r + 0.12), 0.035, 0x6b5a3e); M.ink(DARKW, SURF.wood).box(Math.cos(a) * (m.r + 0.12), m.h - 0.75 - l, Math.sin(a) * (m.r + 0.12), 0.09, 0.14, 0.12); } return M.mesh('coast:wreck:mast' + i);
}
export function* buildSands(g, z) { drift(g); yield;
  zone = z; const M = new Mesher(3715), R = rng('wreck:sands'), Y = (x, zz) => heightAt(x, zz); g.add(wetMesh());
  Sands.masts = MASTS.map((d, i) => { const m = { ...d, i, lean: 0, down: false, fallT: 0, y: Y(d.x, d.z) }, mesh = mastMesh(m, i); mesh.matrixAutoUpdate = true; mesh.castShadow = true; g.add(mesh); m.mesh = mesh; m.solid = z.circle(m.x, m.z, m.r + 0.08, m.y - 2, m.y + m.h); const q = new THREE.Quaternion(), ax = new V3();
    m.drawn = () => { const u = sat(m.fallT / 1.4), fall = m.down ? u * u * 1.5 : 0, set = (to, a) => { ax.set(Math.cos(to), 0, -Math.sin(to)); q.setFromAxisAngle(ax, a); mesh.quaternion.premultiply(q); }; mesh.quaternion.identity(); set(d.to, d.tilt * (1 - u)); if (m.lean && !m.down) set(m.to, m.lean); if (m.down) set(m.fallTo, fall); mesh.position.set(m.x, m.y - 0.5 + (m.down ? 1.0 * (1 - u * 0.5) : 0), m.z); }; m.drawn();
    M.at(m.x, m.y, m.z); M.ink(DARKW, SURF.wood).drum(0, -1, 0, m.r * 1.25, m.r * 1.15, 1.9, 10); return m; });
  /* other ships' bones: two keels with what is left of their ribs, and timbers by themselves. All of it stands clear of where
     the thing goes about */
  const keelAt = (x, zz, yaw, L, w, h, gone, solidR) => {
    M.at(x, Y(x, zz), zz, yaw); const c = Math.cos(yaw), s = Math.sin(yaw), W = (lx, lz) => [x + lx * c + lz * s, zz - lx * s + lz * c];
    const lie = (lz) => { const [a, b] = W(0, lz); return Y(a, b) - Y(x, zz); }; for (let i = 0; i < 8; i++) { const z0 = lerp(-L, L, (i + 0.5) / 8); M.ink(i % 2 ? WOOD : DARKW, SURF.wood).box(0, lie(z0) + 0.14, z0, 0.3, 0.32, L / 8 + 0.02); }
    const [bx, bz] = W(0, 0); z.box(bx, bz, 0.3, L, yaw, -3, Y(x, zz) + 0.35);
    for (let i = 0; i < 15; i++) for (const sd of [1, -1]) { if (R() < gone) continue; const t = i / 14 * 2 - 1, lz = t * L * 0.94, b = w * Math.pow(1 - t * t * 0.9, 0.55), H = h * (0.35 + 0.65 * R()) * (1 - 0.3 * t * t), y0 = lie(lz); let px = 0.2 * sd, py = y0 + 0.1; for (let k = 1; k <= 6; k++) { const u = k / 6, a = u * 1.5, qx = sd * (0.2 + b * Math.sin(a)), qy = y0 + 0.1 + H * (1 - Math.cos(a)) * 1.05 + 0.1 * u; limb(M, px, py, lz, qx, qy, lz + (R() - 0.5) * 0.05, 0.17 - 0.05 * u, k > 4 ? PALEW : k < 2 ? WEEDY : WOOD); px = qx; py = qy; } if (py > 0.8) { const [a, d] = W(sd * (0.2 + b * 0.93), lz); z.circle(a, d, 0.22, -3, Y(x, zz) + py); } }
    void solidR;
  };
  keelAt(716, 478, 0.5, 9.5, 3.1, 3.4, 0.16); keelAt(741, 512, 1.9, 7.5, 2.5, 2.6, 0.3); keelAt(728, 408, 2.6, 6, 2.2, 2.0, 0.45);
  for (const [x, zz, yaw, l, r, up] of [[735, 470, 0.8, 3.4, 0.24, 0.1], [722, 440, 2.1, 4.2, 0.28, 0.06], [752, 503, 0.2, 2.8, 0.2, 0.2], [745, 398, 1.2, 3.6, 0.26, 0.05], [707, 455, 1.5, 2.4, 0.2, 0.3], [800, 512, 2.5, 3.0, 0.25, 0.08], [757, 531, 0.4, 3.4, 0.22, 0.12], [786, 402, 0.9, 3.2, 0.24, 0.1], [712, 508, 2.8, 2.6, 0.18, 0.25]]) { const c = Math.cos(yaw), s = Math.sin(yaw); M.at(0, 0, 0); const a = [x - s * l, Y(x - s * l, zz - c * l) + 0.05, zz - c * l], b = [x + s * l, Y(x + s * l, zz + c * l) + l * up * 2, zz + c * l]; limb(M, a[0], a[1], a[2], b[0], b[1], b[2], r, R() < 0.5 ? WOOD : PALEW, r * 0.8); z.box(x, zz, r, l, yaw, -3, Y(x, zz) + r); }
  /* and two that are still ships to look at, as the great one is: heeled over in the sand, green with weed to the rail */
  yield; husk(M, z, R, 727, 432, 2.35, 0.78, 0.42, 1.5); yield; husk(M, z, R, 741, 503, 0.75, 0.62, -0.5, 1.1);
  /* the small signs. A furrow as wide as a ship, coming up from the sea and round to where it lies, and beside it on both
     sides holes in a row; and by the tear of it, shells picked clean */
  yield; signs(M, R, Y); yield; const m = M.mesh('coast:wreck:sands'); m.castShadow = m.receiveShadow = true; g.add(m); g.add(furrow());
}
function limb(M, ax, ay, az, bx, by, bz, r, hex, r2 = r * 0.9) { const d = _a.set(bx - ax, by - ay, bz - az), l = d.length() || 1; d.divideScalar(l); const u = Math.abs(d.y) > 0.9 ? _b.set(1, 0, 0) : _b.set(0, 1, 0), v = _c.crossVectors(d, u).normalize(); u.crossVectors(v, d).normalize(); const P = (x, y, z, q, k) => { const a = k / 6 * TAU, c = Math.cos(a) * q, s = Math.sin(a) * q; return [x + u.x * c + v.x * s, y + u.y * c + v.y * s, z + u.z * c + v.z * s]; }; M.ink(hex, SURF.wood, 0.05); for (let k = 0; k < 6; k++) M.quad(P(ax, ay, az, r, k + 1), P(ax, ay, az, r, k), P(bx, by, bz, r2, k), P(bx, by, bz, r2, k + 1)); for (let k = 0; k < 6; k++) M.tri(P(bx, by, bz, r2, k), [bx, by, bz], P(bx, by, bz, r2, k + 1), 0.8, 0.9, 0.8); }
/* a hull with its deck gone: planks on ribs, open along the top where the sea has had them; `k` its size, `lean` its heel, `sunk` how deep */
function husk(M, z, R, x, zz, yaw, k, lean, sunk) {
  const y = heightAt(x, zz) - sunk, cy = Math.cos(yaw), sy = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), W = (a, b, c) => { const p = (a * cl - b * sl) * k, q = (a * sl + b * cl) * k, r = (c - 11) * k; return [x + p * cy + r * sy, y + q, zz - p * sy + r * cy]; }, N = 11, up = (q, c) => { const lo = keel(c); return lo + (deckY(c) - lo) * q; }; M.at(0, 0, 0);
  for (const s of [1, -1]) { for (let i = 0; i < N; i++) { const q0 = i / N * 1.02, q1 = (i + 1) / N * 1.02; let c = 0.4 + R() * 2; while (c < 22.6) { const e = Math.min(22.9, c + 2 + R() * 3); if (R() > 0.03 + 0.045 * Math.max(0, i - 3)) { const m = (c + e) / 2, P = (q, v, o) => { const h = up(Math.max(q, 0.02), v); return W(s * (secX(Math.min(h, deckY(v)), v) + o), h, v); }; M.ink(i < 4 ? WEEDY : i === 7 ? 0x7a7466 : R() < 0.5 ? 0x6a6549 : WOOD, SURF.wood, 0.12); const A = P(q0, c, 0.05), B = P(q0, m, 0.05), C = P(q0, e, 0.05), D = P(q1, c, 0), E = P(q1, m, 0), F = P(q1, e, 0); if (s > 0) { M.quad(B, A, D, E); M.quad(C, B, E, F); M.ink(DARKW, SURF.wood); M.quad(A, B, E, D, 0.6, 0.6, 0.6, 0.6); M.quad(B, C, F, E, 0.6, 0.6, 0.6, 0.6); } else { M.quad(A, B, E, D); M.quad(B, C, F, E); M.ink(DARKW, SURF.wood); M.quad(B, A, D, E, 0.6, 0.6, 0.6, 0.6); M.quad(C, B, E, F, 0.6, 0.6, 0.6, 0.6); } } c = e; } }
    for (let c = 0.8; c < 22; c += 1.5) { const top = 0.75 + R() * 0.45; let a = null; for (let j = 0; j <= 6; j++) { const h = up(Math.max(0.02, j / 6 * top), c), b = W(s * Math.max(0.02, secX(Math.min(h, deckY(c)), c) - 0.14), h, c); if (a) limb(M, ...a, ...b, 0.13 * k, j > 4 ? PALEW : DARKW); a = b; } } }
  for (const [a, b] of [[0, 8], [8, 15], [15, 19], [19, 23]]) limb(M, ...W(0, keel(a), a), ...W(0, keel(b), b), 0.3 * k, WEEDY); limb(M, ...W(0, 3.9, 23), ...W(0, 8.2, 24.4), 0.26 * k, DARKW);
  for (let c = 1; c < 21; c += 4) { const [a, , b] = W(0, 3, c + 2); let w0 = 1e9, w1 = -1e9; const w = half(c + 2) * k * 1.02; w0 = -w; w1 = w; z.box(a, b, (w1 - w0) / 2, 2 * k, yaw, y - 2, y + deckY(c + 2) * k * cl * 0.82); }
}
/* the way it last came: from the sea in a long bend to its bow */
const WAY = [[812, 520], [795, 512], [776, 503], [758, 494], [746, 482], [745, 470]];
const wayAt = (u) => { const k = clamp(u, 0, 0.9999) * (WAY.length - 1), i = Math.floor(k), t = k - i, p = WAY[Math.max(0, i - 1)], a = WAY[i], b = WAY[i + 1], q = WAY[Math.min(WAY.length - 1, i + 2)]; return [0, 1].map((j) => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t * t * t)); };
function furrow() {
  const p = [], c = [], w = [], idx = [], n = 60, X = [-2.6, -1.9, -1.2, -0.5, 0.5, 1.2, 1.9, 2.6], K = [0, 0.3, 0.75, 0.9, 0.9, 0.75, 0.3, 0]; for (let i = 0; i <= n; i++) { const u = i / n, [x, z] = wayAt(u), [x1, z1] = wayAt(Math.min(1, u + 0.01)), [x0, z0] = wayAt(Math.max(0, u - 0.01)), l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l, nz = (x1 - x0) / l, age = 0.35 + 0.65 * u; X.forEach((q, k) => { const a = x + nx * q, b = z + nz * q; p.push(a, heightAt(a, b) + (Math.abs(q) > 1.6 && Math.abs(q) < 2.2 ? 0.16 * age : 0.03), b); c.push(0.21, 0.165, 0.11); w.push(K[k] * 0.8 * age * smooth(1.02, 0.97, u)); }); }
  const m = X.length; for (let i = 0; i < n; i++) for (let k = 0; k < m - 1; k++) { const A = i * m + k, B = A + m; idx.push(A, A + 1, B + 1, A, B + 1, B); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aWet', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(idx); g.computeVertexNormals(); const q = new THREE.Mesh(g, lambert({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, { key: 'wreck-furrow', vpars: 'attribute float aWet; varying float vWet;', vnormal: 'vWet = aWet;', fpars: 'uniform sampler2D noiseTex; varying float vWet;', fcolor: 'float fn = texture2D(noiseTex, vWPos.xz * 0.4).g; diffuseColor.rgb *= 0.8 + 0.5 * fn; diffuseColor.a = smoothstep(0.05, 0.75, vWet + 0.4 * (fn - 0.5)) * 0.8 * step(0.001, vWet);' })); q.name = 'coast:wreck:furrow'; q.receiveShadow = true; return q;
}
function signs(M, R, Y) {
  M.at(0, 0, 0); for (let i = 1; i < 15; i++) for (const s of [1, -1]) { const u = i / 15 + (s > 0 ? 0.02 : 0), [x, z] = wayAt(u), [x1, z1] = wayAt(u + 0.01), l = Math.hypot(x1 - x, z1 - z) || 1, nx = -(z1 - z) / l * s, nz = (x1 - x) / l * s, d = 5.6 + R() * 1.2, a = x + nx * d, b = z + nz * d; M.ink(0x2e261c, SURF.plain, 0.1); for (let k = 0; k < 7; k++) { const t = k / 7 * TAU, t1 = (k + 1) / 7 * TAU, r = 0.34; M.tri([a, Y(a, b) + 0.05, b], [a + Math.cos(t1) * r, Y(a, b) + 0.05, b + Math.sin(t1) * r], [a + Math.cos(t) * r, Y(a, b) + 0.05, b + Math.sin(t) * r], 0.35, 0.9, 0.9); } }
  /* broken shells: half cups of a crab's back and joints of its legs, thickest by the claw */
  for (let i = 0; i < 26; i++) { const a = AT.yaw + (R() - 0.5) * 2.4, d = 5 + R() * R() * 24, x = AT.x - Math.sin(a) * d, z = AT.z - Math.cos(a) * d, y = Y(x, z), r = 0.07 + R() * 0.13, t0 = R() * TAU; M.ink(R() < 0.3 ? CHALK : SHELLY, SURF.plain, 0.2); if (R() < 0.6) for (let k = 0; k < 6; k++) { const t = t0 + k / 6 * TAU, t1 = t0 + (k + 1) / 6 * TAU, P = (tt, q, h) => [x + Math.cos(tt) * r * q * 1.3, y + h * r, z + Math.sin(tt) * r * q]; M.quad(P(t1, 1, 0), P(t, 1, 0), P(t, 0.6, 0.6), P(t1, 0.6, 0.6)); M.tri(P(t1, 0.6, 0.6), P(t, 0.6, 0.6), [x, y + r * 0.75, z]); } else limb(M, x, y + 0.04, z, x + Math.cos(t0) * r * 3, y + 0.06, z + Math.sin(t0) * r * 3, r * 0.3, SHELLY, r * 0.12); }
}
