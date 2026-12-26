/* global THREE */
// What lies in the water at the diving test (Session 3614; game/diving.js): the rock with a way through it
// (world/searock.js), a sunken ship on the bed before it to swim through, a chest in the ship and one in the rock's hollow,
// weed that leans with the water, and the small lights that show where the way goes on. Made the first time one of the
// test's links is opened, shown and solid only while the world's flag `dive` is set, and nothing of it is in the game
// otherwise: no land is changed, no other file knows the place. Every size and place is a first guess; the names are drafts.
import { G } from '../game/ctx.js';
import { Zones } from './collide.js';
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { AT, WAY, POCKET, HOLLOW, LEDGE, ROCK, rockMesh, rockAt, rockOut, darkTop, within } from './searock.js';
import { lambert, U } from '../render/shared.js';
import { gloomMap } from '../render/gloom.js';
import { under } from './under.js';
import { GLOWS } from './cavedark.js';
import { rng, clamp, lerp } from '../core/util.js';

const V3 = THREE.Vector3, ZONE = 'vale', world = (x, z) => [AT.x + x, AT.z + z], bed = (x, z) => Land.heightAt(AT.x + x, AT.z + z);
/* the ship: her middle in the rock's plan, the way her stern points (+z of her own), and how long she is */
export const SHIP = { x: -18, z: 46, yaw: 2.06, len: 19 };
const shipAt = (lx, lz) => { const c = Math.cos(SHIP.yaw), s = Math.sin(SHIP.yaw); return [SHIP.x + lx * c + lz * s, SHIP.z - lx * s + lz * c]; };
/* where the links stand you, in the world: the shelf over the ship, and before the mouth of the way with the ship behind */
export const STAND = { x: AT.x + LEDGE.x, z: AT.z + LEDGE.z + 1.5, yaw: Math.atan2(-(SHIP.x - LEDGE.x), -(SHIP.z - LEDGE.z - 1.5)) };
export const MOUTH = { x: AT.x + WAY[0][0] + 3.2, y: WAY[0][1], z: AT.z + WAY[0][2] + 5, yaw: Math.atan2(3.2 + WAY[0][0] - WAY[1][0], 5 + WAY[0][2] - WAY[1][2]) };

// ---- the ship: upright on the bed with the sand in her, a hole in her side toward the shelf and her stern gone
const beam = (t) => (t < 0.15 ? lerp(3.2, 0.5, Math.pow((0.15 - t) / 1.15, 1.7)) : lerp(3.2, 2.3, Math.pow((t - 0.15) / 0.85, 2)));
const FLARE = [0.66, 0.84, 0.94, 1, 1.02, 1.0], STRAKE = 0.62, SEG = 9;
function ship(M, Z, R) {
  const y0 = Math.min(bed(SHIP.x, SHIP.z), bed(...shipAt(0, -6)), bed(...shipAt(0, 6))) - 0.55, H = SHIP.len / 2;
  /* one timber, drawn and solid as the same box: from a to b in her own plan, between two heights over her keel */
  const timber = (ax, az, bx, bz, lo, hi, th) => {
    const cx = (ax + bx) / 2, cz = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az) / 2, a = Math.atan2(-(bz - az), bx - ax), [wx, wz] = shipAt(cx, cz);
    M.at(AT.x + wx, 0, AT.z + wz, SHIP.yaw + a).box(0, y0 + (lo + hi) / 2, 0, l + 0.03, (hi - lo) / 2, th / 2, 0, 0.8);
    Z.box(AT.x + wx, AT.z + wz, l + 0.03, th / 2, SHIP.yaw + a, y0 + lo, y0 + hi);
  };
  const gone = (i, k, s) => (s > 0 ? (i === 4 || i === 5) && k > 1 && k < 6 : i === 7 && k > 3) || (i === 1 && k > 4 && s > 0) || (i === 0 && k === 5) || (i >= 7 && k === 5) || (i === 2 && k === 3 && s < 0);
  for (let i = 0; i < SEG; i++) for (const s of [1, -1]) for (let k = 0; k < 6; k++) {
    if (gone(i, k, s)) continue; const t0 = -1 + 2 * i / SEG, t1 = -1 + 2 * (i + 1) / SEG, f = FLARE[k];
    M.ink(R.pick([0x4a4335, 0x3f3a2f, 0x55503f, 0x454a3a]), SURF.wood, 0.16); timber(s * beam(t0) * f, t0 * H, s * beam(t1) * f, t1 * H, k * STRAKE, (k + 1) * STRAKE - 0.03, 0.2);
  }
  /* her ribs, standing over what is left of her sides */
  for (let i = 1; i <= SEG; i++) for (const s of [1, -1]) {
    const t = -1 + 2 * i / SEG, b = beam(t), broken = s > 0 && (i === 5); M.ink(0x38332a, SURF.wood, 0.12);
    for (let k = 0; k < 7; k++) { if (broken && k > 1 && k < 6) continue; if (k === 6 && R() < 0.35) continue; const f = FLARE[Math.min(k, 5)], x = s * (b * f - 0.22); timber(x - 0.12, t * H, x + 0.12, t * H, k * STRAKE, (k + 1) * STRAKE + (k === 6 ? R.range(-0.2, 0.7) : 0), 0.24); }
  }
  /* what is left of her deck, over the after half: planks across her with some gone */
  for (let z = 1.2; z < 7.6; z += 0.62) { if ((z > 2.6 && z < 3.4) || R() < 0.12) continue; const b = beam(z / H) - 0.25, cut = R() < 0.25 ? R.range(0.3, 0.7) : 1; M.ink(R.pick([0x5a5342, 0x4b4637, 0x514b3c]), SURF.wood, 0.14); timber(-b, z, lerp(-b, b, cut), z, 3.42, 3.56, 0.55); }
  /* her stem, and her mast gone over the side: its foot in her, its head on the sand */
  M.ink(0x38332a, SURF.wood, 0.1); timber(-0.2, -H - 0.1, 0.2, -H - 0.1, 0, 5.1, 0.5);
  const a = [1.0, 3.9, -2.6], b = [-10.5, 0.75, -6.5], n = 16;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u), hx = (b[0] - a[0]) / n / 2, hz = (b[2] - a[2]) / n / 2; timber(x - hx, z - hz, x + hx, z + hz, y - 0.2, y + 0.2, 0.36); }
  return y0;
}

// ---- weed, and the lights
const weedMat = () => lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'dive:weed', vpars: 'attribute vec2 aSway;', vmain: /* glsl */`{
  float ph = aSway.y + uTime * 0.7, k = aSway.x; transformed.x += (sin(ph) * 0.32 + 0.28) * k * k + sin(ph * 2.3 + k * 2.0) * 0.05 * k; transformed.z += cos(ph * 0.83 + 1.0) * 0.24 * k * k; transformed.y -= 0.05 * k * k;
}` });
const lampMat = () => lambert({ vertexColors: true }, { key: 'dive:lamp', flight: 'outgoingLight += vColor * (1.5 + 0.35 * sin(uTime * 0.9 + vWPos.x * 0.8 + vWPos.z * 0.6));' });
class Strands {
  constructor() { this.p = []; this.c = []; this.s = []; this.i = []; }
  add(x, y, z, tall, wide, yaw, col, ph) {
    const n = Math.max(3, Math.min(9, Math.round(tall / 0.6))), c = Math.cos(yaw) * wide, s = Math.sin(yaw) * wide, base = this.p.length / 3, k = Math.pow(tall, 0.62);
    for (let i = 0; i <= n; i++) { const u = i / n, w = Math.sin(Math.PI * Math.min(1, 0.18 + u * 0.82)) * (i % 2 ? 1 : 0.72), sh = 0.5 + 0.6 * u; for (const q of [-1, 1]) { this.p.push(x + c * w * q, y + tall * u, z + s * w * q); this.c.push(col[0] * sh, col[1] * sh, col[2] * sh); this.s.push(u * k, ph); } if (i) { const o = base + i * 2; this.i.push(o - 2, o - 1, o, o - 1, o + 1, o); } }
  }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry(), nn = new Float32Array(this.p.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(this.s, 2)); g.setIndex(this.i); g.computeBoundingSphere(); g.boundingSphere.radius += 2;
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; return m;
  }
}
const OLIVE = [[0.13, 0.135, 0.035], [0.16, 0.12, 0.035], [0.1, 0.14, 0.05], [0.19, 0.15, 0.05]], TEAL = [0.1, 0.95, 0.72];

let site = null;
export function buildSite() {
  if (site) return site;
  const Z = Zones[ZONE], n0 = Z.n, group = new THREE.Group(), R = rng('dive:site'), glows = [], solids = [];
  group.name = 'dive:site'; G.scene.add(group);
  /* the rock, in the kit's own stone */
  const M = new Mesher(3614); ship(M, Z, R);
  const rock = rockMesh(lambert({ vertexColors: true }, { key: 'dive:rock', fpars: 'uniform sampler2D noiseTex; varying vec3 vRk;', uniforms: { noiseTex: U.noiseTex }, vpars: 'varying vec3 vRk;', vmain: 'vRk = normal;', fcolor: /* glsl */`{ vec3 q = vWPos * 0.21, k = pow(abs(vRk), vec3(4.0)); k /= k.x + k.y + k.z; float a = texture2D(noiseTex, q.zy).r * k.x + texture2D(noiseTex, q.xz).r * k.y + texture2D(noiseTex, q.xy).r * k.z, b = texture2D(noiseTex, vWPos.zy * 1.1).g * k.x + texture2D(noiseTex, vWPos.xz * 1.1).g * k.y + texture2D(noiseTex, vWPos.xy * 1.1).g * k.z; diffuseColor.rgb *= 0.42 + 0.8 * a + 0.45 * b; }` }));
  group.add(rock);
  /* the lights: a stalk or two with a few small bulbs on it, thicker toward where the way goes on. From the ship's stern along the
     bed to the mouth, on the floor and the walls of the way, close about the foot of the chimney, and to the hollow's water */
  const L = new Mesher(36140), bulb = (x, y, z, r) => { L.at(x, y, z, R() * 6); L.ink(0xffffff, 0, 0.1); L.col.setRGB(TEAL[0], TEAL[1], TEAL[2]); L.drum(0, -r, 0, r * 0.45, r, r, 6, false, 0.9); L.drum(0, 0, 0, r, r * 0.35, r, 6, true, 1); };
  const lamp = (x, y, z, n, nx = 0, ny = 1, nz = 0) => { for (let i = 0; i < n; i++) { const h = R.range(0.12, 0.5), a = R() * 6.283, q = R.range(0, 0.4), bx = x + Math.cos(a) * q * (1 - Math.abs(nx)) + nx * h, by = y + ny * h + (1 - Math.abs(ny)) * Math.sin(a) * q, bz = z + Math.sin(a) * q * (1 - Math.abs(nz)) + nz * h; bulb(bx, by, bz, R.range(0.05, 0.1)); for (let k = 1; k < 5; k++) { const u = k / 5; L.ink(0x1c2a1a, 0, 0.1); L.col.setRGB(0.004, 0.05, 0.036); L.at(lerp(x, bx, u), lerp(y, by, u), lerp(z, bz, u), a); L.box(0, 0, 0, 0.011, 0.011 + h * 0.1 * Math.abs(ny), 0.011, 0, 1); } } };
  const [sx, sz] = shipAt(0, SHIP.len / 2 + 2), mx = WAY[0][0], mz = WAY[0][2];
  for (let i = 0; i <= 9; i++) { const u = i / 9, x = lerp(sx, mx + 1.5, u) + R.range(-0.8, 0.8), z = lerp(sz, mz + 4, u) + R.range(-0.8, 0.8), [wx, wz] = world(x, z), y = Z.ground(wx, wz); lamp(wx, y, wz, 4 + Math.round(u * 5)); if (i % 3 === 0) glows.push([wx, y + 0.8, wz, 0.17, 8]); }
  { const [wx, wz] = world(mx, mz); for (let a = 0; a < 12; a++) { const d = [Math.cos(a / 12 * 6.283), Math.sin(a / 12 * 6.283)], sx2 = Math.cos(0.58), sz2 = -Math.sin(0.58); let r = 1; const q = (rr) => [wx - 1.3 * Math.sin(0.58) + d[0] * rr * sx2, WAY[0][1] + 0.1 + d[1] * rr, wz - 3.6 + d[0] * rr * sz2]; while (r < 5 && rockAt(...q(r)) > 0.05) r += 0.12; if (r < 5) { const p = q(r), n = rockOut(...p); lamp(p[0], p[1], p[2], 3, n.x, n.y, n.z); } } }
  for (let i = 2; i < WAY.length; i++) {
    const a = WAY[i - 1], b = WAY[i], end = i > 17;
    for (const u of [0.25, 0.75]) {
      const x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u), [wx, wz] = world(x, z), way = Math.abs(i - 9) < 2 || end ? 3 : 1;
      for (let q = 0; q < way; q++) { const an = q ? R() * 6.283 : -1.57 + R.range(-0.7, 0.7), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ox = -(b[2] - a[2]) / l, oz = (b[0] - a[0]) / l; let r = 0.6; const f = (rr) => [wx + ox * Math.cos(an) * rr, y + Math.sin(an) * rr, wz + oz * Math.cos(an) * rr]; while (r < 5 && rockAt(...f(r)) > 0.04) r += 0.1; if (r >= 5) continue; const p = f(r), n = rockOut(...p); lamp(p[0], p[1], p[2], 3 + (way > 1 ? 2 : 0), n.x, n.y, n.z); }
      if (u < 0.5) glows.push([wx, y, wz, 0.17 + 0.08 * (way > 1), 10]);
    }
  }
  /* the day that finds its way in over the pocket and the hollow: cracks in the roof, too narrow for a hand */
  const D = new Mesher(36141), crack = (x, z, len, yaw, k) => { for (let i = 0; i < 9; i++) { const u = (i / 8 - 0.5) * len, q = Math.sin(i * 2.4) * 0.14, wx = AT.x + x + Math.cos(yaw) * u + Math.sin(yaw) * q, wz = AT.z + z - Math.sin(yaw) * u + Math.cos(yaw) * q, y = ROCK.ceil(wx, wz, 0.4, 12); if (y > 12 || y < 2) continue; D.at(wx, y - 0.02, wz, yaw + R.range(-0.3, 0.3)); D.ink(0xffffff, 0, 0); D.col.setRGB(0.75 * k, 0.9 * k, k); D.box(0, 0, 0, len / 15, 0.05, 0.035 + 0.05 * (1 - Math.abs(u) * 2 / len), 0, 1); } };
  crack(POCKET.bx, POCKET.bz, 2.4, 0.5, 1); crack(HOLLOW.x + 1.5, -0.6, 5.5, 0.9, 1.25); crack(HOLLOW.x - 1.8, 1.4, 2.4, 2.2, 1); crack(HOLLOW.x + 3.2, 2, 2.6, 0.2, 1);
  const day = new THREE.MeshBasicMaterial({ vertexColors: true }); const cracks = D.mesh('dive:day'); cracks.material = day; cracks.castShadow = false; group.add(cracks);
  /* and where it falls: a faint shaft from the hollow's crack down to its water and its sand */
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.3, 8.4, 20, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 1 } }, vertexShader: 'varying vec2 vU; varying float vE; void main(){ vU = uv; vec3 n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vE = abs(dot(n, normalize(p.xyz))); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vU; varying float vE; uniform float uK; void main(){ gl_FragColor = vec4(vec3(0.55, 0.75, 0.8) * uK * 0.13 * vE * vE * smoothstep(0.0, 0.35, vU.y), 1.0); }' }));
  shaft.position.set(AT.x + HOLLOW.x + 1.7, 4.2, AT.z - 0.4); shaft.renderOrder = 6; group.add(shaft);
  { const lamps = L.mesh('dive:lamps'); lamps.material = lampMat(); lamps.castShadow = false; group.add(lamps); const hull = M.mesh('dive:ship'); group.add(hull); }
  /* weed: a stand of it either side of the way to the mouth, about the ship, and on the rock's own shoulders. Never in the mouth, nor over the lights' line */
  const W = new Strands(), line = (x, z) => { const ax = sx, az = sz, bx = mx, bz = mz, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return Math.hypot(x - lerp(ax, bx, t), z - lerp(az, bz, t)); };
  for (let i = 0; i < 1500 && W.p.length < 21000; i++) {
    const a = R() * 6.283, r = Math.sqrt(R()) * 40, x = -4 + Math.cos(a) * r, z = 34 + Math.sin(a) * r * 0.85, [wx, wz] = world(x, z); if (Math.sin(x * 0.21) + Math.sin(z * 0.17 + 1) + Math.sin((x + z) * 0.09) < 0.25) continue;
    if (line(x, z) < 3 || Math.hypot(x - mx, z - mz) < 7 || (Math.abs((x - SHIP.x) * Math.sin(SHIP.yaw) + (z - SHIP.z) * Math.cos(SHIP.yaw)) < 11 && Math.abs((x - SHIP.x) * Math.cos(SHIP.yaw) - (z - SHIP.z) * Math.sin(SHIP.yaw)) < 4.2)) continue;
    const y = Math.max(Z.ground(wx, wz), ROCK.ground(wx, wz, -2.5, -99)); if (y > -5) continue; const tall = Math.min(R.range(1.2, 6.5) * (0.6 + 0.4 * Math.sin(x * 0.3)), -2 - y); if (tall < 0.8) continue; W.add(wx, y - 0.1, wz, tall, R.range(0.07, 0.16), R() * 6.283, R.pick(OLIVE), R() * 6.283 + x * 0.2);
  }
  /* short stuff in the ship and by the lights */
  for (let i = 0; i < 260; i++) { const [x, z] = i % 2 ? shipAt(R.range(-4, 4), R.range(-10, 11)) : [lerp(sx, mx, R()) + R.range(-3, 3), lerp(sz, mz + 3, R()) + R.range(-3, 3)], [wx, wz] = world(x, z), y = Z.ground(wx, wz); if (rockAt(wx, y + 0.3, wz) < 0.2) continue; W.add(wx, y - 0.05, wz, R.range(0.25, 0.8), R.range(0.03, 0.07), R() * 6.283, R.pick(OLIVE), R() * 6.283); }
  group.add(W.mesh(weedMat(), 'dive:weed'));

  /* the chests: one in the ship, under what is left of her deck, and one on the hollow's sand */
  const [cx, cz] = shipAt(-1.35, 3.0), [wx, wz] = world(cx, cz), up = (x, z, y) => y - Z.groundAt(x, z, 1e9), hx = AT.x + 7.6, hz = AT.z - 1.2;
  const chests = [{ id: 'dive:ship', x: wx, z: wz, yaw: SHIP.yaw - Math.PI / 2, up: up(wx, wz, Z.ground(wx, wz) - 0.03), reach: 1 }, { id: 'dive:hollow', x: hx, z: hz, yaw: Math.PI / 2, up: 0, reach: 3 }];
  Z.rock = ROCK; chests[1].up = up(hx, hz, ROCK.ground(hx, hz, 2, -99) - 0.02);
  const c0 = G.chests.length; G.emit('built', ZONE, { chests }); const mine = G.chests.splice(c0);
  for (const a of Z.grid.values()) for (const it of a) if (it.id >= n0) solids.push(it);

  /* the dark of the way through, in its own shape, black a few strokes past the mouth; and the ear, which knows a cave */
  const dark = gloomMap({ zone: ZONE, x: AT.x, z: AT.z, hx: 25, hz: 25, dark: () => 0.94, mouth: [AT.x + WAY[1][0] + 1, AT.z + WAY[1][2] + 2], ramp: [0, 11] }, darkTop);
  under({ id: 'dive:way', zone: ZONE, kind: 'cave', size: 24, box: [AT.x - 24, AT.x + 24, AT.z - 24, AT.z + 27], at: (x, y, z) => (site.on && y > -1.4 && within(x, y + 1, z) ? { k: 1 } : null) });
  under({ id: 'dive:water', zone: ZONE, kind: 'water', size: 10, box: [-1024, 1024, -1024, 1024], at: () => (site.on && G.diving && G.diving.under ? { k: 1 } : null) });
  const rows = [...glows.map(([x, y, z, r, reach]) => ({ zone: ZONE, x, y: y - 0.5, z, glow: true, dark: 1, r, reach, color: [0.24, 0.85, 0.7] })),
    { zone: ZONE, x: AT.x + POCKET.bx, y: 1.3, z: AT.z + POCKET.bz, glow: true, dark: 1, r: 0.22, reach: 9, lit: [0.75, 0.9, 1] }, { zone: ZONE, x: AT.x + HOLLOW.x + 1.5, y: 5.4, z: AT.z - 0.4, glow: true, dark: 1, r: 1.1, reach: 17, lit: [0.8, 0.92, 1] }];
  for (const q of rows) if (q.lit) Object.defineProperty(q, 'color', { get() { const k = 0.06 + 0.94 * (1 - (U.uNight.value || 0)); return q.lit.map((v) => v * k); } });
  GLOWS.push(...rows);
  site = {
    on: false, group, shaft, cracks, mine, floor: { ship: Z.ground(wx, wz) },
    set(on) {
      if (on === this.on) return; this.on = on; Z.rock = on ? ROCK : undefined; dark.zone = on ? ZONE : null;
      for (const it of solids) it.dead = !on; for (const q of rows) q.zone = on ? ZONE : null;
      if (on) G.chests.push(...mine); else for (const c of mine) { const i = G.chests.indexOf(c); if (i >= 0) G.chests.splice(i, 1); c.group.visible = false; }
      if (!on) group.visible = false;
    },
    /* a frame of it: shown only under the vale's sky, and the light of its cracks by the day */
    tick() { group.visible = this.on && G.zone === ZONE; const k = 0.05 + 0.95 * (1 - (U.uNight.value || 0)); day.color.setScalar(2.2 * k); shaft.material.uniforms.uK.value = k; },
  };
  dark.zone = null; Z.rock = undefined; for (const it of solids) it.dead = true; for (const q of rows) q.zone = null;
  return site;
}
export { within };
