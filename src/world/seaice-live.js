/* global THREE */
// The blue ice as something that goes on (Session 3819; world/seaice.js is its shape, render/icewall.js how it is drawn): where it is, the small ice about it, what is
// heard of it, and what is kept in its hall.
//   Where it is, is read off the day and the hour: once round a slow loop a day (`COURSE`). While a ship is near, the sea's numbers begin at its middle and go along
// with it (`hold`), and the ship goes too, for the water that carries the one carries the other: so nothing within has ever to know that it moves.
//   Nothing of it is saved but its chest.
import { G, say } from '../game/ctx.js';
import { Zones } from './collide.js';
import { SEA } from './sea.js';
import { shelter } from './shelter.js';
import { addPoint } from '../game/rest.js';
import { lying } from './beds.js';
import { under } from './under.js';
import { perch } from '../render/perched.js';
import { gloomMap } from '../render/gloom.js';
import { U, lambert } from '../render/shared.js';
import { iceMaterials, lightIce, ICE_U } from '../render/icewall.js';
import { surf } from '../fx/beacon.js';
import { alsoInSpareTime } from '../core/idle.js';
import { Mesher, SURF } from './kit.js';
import { Swell } from './swell.js';
import { THINGS } from './seachart.js';
import { wayUp, waySolids } from './seaice-way.js';   /* what shows where one gets up on to it (Session 3874) */
import { topSteps } from './tops.js';
import { CHEST, HALL, MADE, NICHE, TURN, floorOf, hollow, iceAt, into, makeIce, mountain, out, within } from './seaice.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';

const Q = THINGS.ice, V3 = THREE.Vector3, _v = new V3(), _e = new V3(), TAU = Math.PI * 2;
/* its loop: the middle, and how far to each side of it, in metres; `pace`: the fastest it is ever moved while a ship is by, metres a second */
export const COURSE = { x: Q.x, z: Q.z, rx: 210, rz: 130, pace: 0.9 };
export const courseAt = (day, hour) => { const a = ((day + hour / 24) % 1) * TAU; return [COURSE.x + Math.cos(a) * COURSE.rx, COURSE.z + Math.sin(a) * COURSE.rz]; };

export const Ice = {
  pinned: false, made: false, group: null, job: null, mats: null, chest: null, box: null, bits: [], small: null, foam: null, solids: [], next: 9, shut: 0,
  build(root, deck) {
    if (this.made) return; this.made = true; this.deck = deck; this.group = new THREE.Group(); this.group.name = 'sea:ice'; this.group.rotation.y = TURN; root.add(this.group); this.job = this.work(); alsoInSpareTime(this.job); [Q.x, Q.z] = courseAt(G.S.w.day || 1, G.sky.hour);
    const c = out(CHEST.x, CHEST.z), n = Zones.sea.n; G.emit('built', 'sea', { chests: [{ id: 'sea:ice', zone: 'sea', x: c[0], z: c[1], y: floorOf(CHEST.x, CHEST.z), yaw: TURN - Math.PI / 2, reach: 2 }], spots: [] });
    this.chest = (G.chests || []).find((q) => q.def.id === 'sea:ice'); for (const l of Zones.sea.grid.values()) for (const it of l) if (it.id === n) this.box = it;
    /* a place to lie down in the lee of it, by the way in, so that a death within does not cost the voyage again (Session 3840) */
    { const b = out(CAMP.x, CAMP.z), sd = out(CAMP.x, CAMP.z + 1.25), h = out(-1, 0); addPoint('sea-ice', { region: 'sea', zone: 'sea', kind: 'bed', name: 'The Lee of the Ice', travel: false, cost: 0, at: () => ({ x: b[0], z: b[1] }), bed: () => lying(b, h, CAMP.y + 0.24, [sd[0], sd[1], CAMP.y]), wake: [sd[0], sd[1], TURN] }); const f = out(CAMP.x - 0.3, CAMP.z + 2.7); this.fire = { x: f[0], y: CAMP.y + 0.24, z: f[1], r: 0.55, zone: '' }; G.fx.fires.push(this.fire); }
    this.pin(false, true);
  },
  /* its shape is worked out in the time frames leave, and at once if somebody is near (`ready`) */
  *work() {
    yield* makeIce(); const m = this.mats = iceMaterials(), add = (g, mat, name, cast) => { const e = new THREE.Mesh(g, mat); e.name = name; e.castShadow = cast; e.receiveShadow = !cast; this.group.add(e); return e; };
    this.shell = add(MADE.shell, m.shell, 'ice:shell', true); add(MADE.lip, m.shell, 'ice:lip', true); this.inside = add(MADE.inside, m.inside, 'ice:inside', false); this.group.add(offerings()); this.group.add(camp()); this.group.add(wayUp()); waySolids((x, z, r, a, b) => { const [X, Z] = out(x, z); this.solids.push(Zones.sea.circle(X, Z, r, a, b)); }); this.edge();
    /* over the hall it is stood on as it is anywhere else on it: one who came down there went through the roof, and into the hall (world/tops.js; Session 4085) */
    this.group.updateMatrixWorld(true); yield* topSteps(this.group, this.deck.body, { frame: new THREE.Matrix4().makeRotationY(-TURN).premultiply(this.group.matrixWorld), not: /inside/, land: (X, Z) => iceAt(...into(X, Z)) }); this.growlers();
    gloomMap({ zone: 'sea', x: 0, z: 0, hx: 58, hz: 58, dark: () => (this.pinned ? 0.38 : 0), mouth: out(-9, 46), ramp: [2, 26] }, (X, Z) => { const [x, z] = into(X, Z); if (z > 48) return null; for (let y = 47; y > 6; y -= 3) for (const [a, b] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (hollow(x + a, y, z + b) > 0) return y + 3; return null; });
    this.done = true; this.pin(this.pinned, true);
  },
  ready() { if (!this.done) { for (const _ of this.job); this.done = true; } },
  /* the sea's foam where it meets the ice, and the birds that sit on its shelf and high on it */
  edge() {
    const ring = []; for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, c = Math.cos(a), s = Math.sin(a); let r = 30; for (let q = 30; q < 128; q += 1) if (Math.max(iceAt(c * q, s * q) > -0.4 ? 1 : -1, mountain(c * q, 0.2, s * q)) > 0) r = q; ring.push([c, s, r]); }
    const pts = ring.map(([c, s, r], i) => { const n = ring.length, w = (ring[(i + 1) % n][2] + ring[(i + n - 1) % n][2] + 2 * r) / 4, R = Math.min(r, w + 3), [x, z] = out(c * R, s * R), [nx, nz] = out(c, s); return [x, z, nx, nz]; }); this.foam = surf([pts]); this.foam.rotation.y = -TURN; this.group.add(this.foam);
    const sit = []; for (const [x, z, y] of [[14, 62, 0.4], [18, 60, 1.2], [21, 57, 2], [-20, 63, 5.4], [8, 55, 3.6]]) { const [X, Z] = out(x, z); sit.push([X, iceAt(x, z) + 0.02, Z, y]); } perch({ region: 'sea', id: 'sea:ice:shelf', kind: 'gull', at: sit, near: 11, r: 16, far: 420, when: () => this.pinned });
  },
  /* pieces that have come off it: they ride the swell, are shouldered aside by a hull or a swimmer, and drift back */
  growlers() {
    const R = rng('sea:ice:small'), n = 46, g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const k = 0.78 + 0.3 * Math.abs(Math.sin(_v.x * 5.1 + _v.y * 3.3) * Math.cos(_v.z * 4.7 + _v.x)); P.setXYZ(i, _v.x * k, _v.y * k * 0.62, _v.z * k); } g.computeVertexNormals();
    const A = new Float32Array(P.count * 4).fill(1.5), B = new Float32Array(P.count * 4).fill(1.5); for (let i = 3; i < B.length; i += 4) B[i] = 0.45; g.setAttribute('aTa', new THREE.BufferAttribute(A, 4)); g.setAttribute('aTb', new THREE.BufferAttribute(B, 4));
    const m = this.small = new THREE.InstancedMesh(g, smallMat(), n); m.name = 'ice:small'; m.frustumCulled = false; this.bits.length = 0;
    for (let i = 0; i < n; i++) { let x = 0, z = 0; for (let t = 0; t < 40; t++) { const a = R.range(0, TAU), r = 78 + 120 * R.range(0, 1) ** 1.4; x = Math.cos(a) * r; z = Math.sin(a) * r; if (iceAt(x + 4, z) < -4 && iceAt(x - 4, z) < -4 && iceAt(x, z + 4) < -4 && iceAt(x, z - 4) < -4 && mountain(x, 0.5, z) < -5 && Math.hypot(x - HALL.moor[0], z - HALL.moor[1]) > 26) break; } const [X, Z] = out(x, z); this.bits.push({ x: X, z: Z, hx: X, hz: Z, vx: 0, vz: 0, s: R.range(0.45, 1) ** 2 * 3 + 0.35, a: R.range(0, TAU), t: R.range(0, 9), k: 0 }); } this.group.add(m); m.rotation.y = 0;
  },
  /* the sea's numbers begin at its middle and go with it, or they do not */
  pin(on, now) {
    if (on === this.pinned && !now) return; this.pinned = on; if (on) this.ready(); if (this.box) this.box.dead = !on; for (const q of this.solids) q.dead = !on; if (this.chest) this.chest.group.visible = on && G.zone === 'sea';
    const o = out(HALL.x, HALL.z - 2); shelter({ id: 'sea:ice:hall', zone: 'sea', kind: 'stone', x: o[0], z: o[1], yaw: TURN, hx: on ? 46 : 0, hz: on ? 30 : 0, top: 44, floor: 0 }); const w = out(-6, 30); shelter({ id: 'sea:ice:way', zone: 'sea', kind: 'stone', x: w[0], z: w[1], yaw: TURN, hx: on ? 13 : 0, hz: on ? 14 : 0, top: 14, floor: 0 });
  },
  /* asked once a step of the crossing (game/crossing.js, `pin`): `C` it, `x`, `z` where you are in the world */
  hold(C, x, z) {
    if (!this.made) return; const o = SEA.origin, [cx, cz] = courseAt(G.S.w.day || 1, G.sky.hour); let on = Math.abs(o[0] - Q.x) + Math.abs(o[1] - Q.z) < 0.01;
    const near = Math.hypot(x - Q.x, z - Q.z); if (near < 2600 && !this.done && this.job) for (let t = performance.now() + (near < 1200 ? 6 : 2); performance.now() < t && !this.done;) this.job.next();
    /* where it should be, made for no faster than ice goes while anybody could see it; and out of sight simply there */
    const dt = clamp(G.t - (this.was ?? G.t), 0, 0.1), dx = cx - Q.x, dz = cz - Q.z, d = Math.hypot(dx, dz), step = near > 4000 || this.was === undefined /* (the first a page knows of it: a save made in its hall woke 200 metres off it; Session 4110) */ ? d : Math.min(d, COURSE.pace * dt), mx = d ? dx / d * step : 0, mz = d ? dz / d * step : 0; this.was = G.t;
    Q.x += mx; Q.z += mz; if (on) { o[0] = Q.x; o[1] = Q.z; if (step) C.drift(); }
    else if (near < 620) { const a = Q.x - o[0], b = Q.z - o[1]; C.shift(-a, -b); o[0] = Q.x; o[1] = Q.z; C.seat(); on = true; } else if (step) { const t = SEAS().things.find((q) => q.id === 'ice'); if (t) { t.x = Q.x; t.z = Q.z; } }
    this.pin(on);
  },
  update(dt) {
    if (this.fire) this.fire.zone = this.pinned && G.S.c.found && G.S.c.found['sea-ice'] ? 'sea' : '';
    if (this.chest) this.chest.group.visible = this.pinned && G.zone === 'sea'; if (!this.made || !this.done) return; const o = SEA.origin, p = G.player, e = G.camera.position, gx = Q.x - o[0], gz = Q.z - o[1], far = Math.hypot(e.x - gx, e.z - gz); this.group.position.set(gx, 0, gz); this.group.visible = far < 6500 && G.zone === 'sea'; this.inside.visible = far < 1200;   /* (from two hundred and sixty metres off the sky was seen through the mountain by its own way in) */  this.foam.visible = this.small.visible = far < 1500; if (!this.group.visible) return;
    { const [a, b] = into(e.x - gx, e.z - gz); _e.set(a, e.y, b); } const s = U.uSunDir.value, [sx, sz] = into(s.x, s.z); ICE_U.uSunL.value.set(sx, s.y, sz); lightIce(_e);
    const [px, pz] = into(p.pos.x - gx, p.pos.z - gz), inn = this.pinned && within(px, p.pos.y, pz); this.inn = inn;
    /* the clear ice in the middle of the hall slides the feet a little: nothing is there to be slid into */
    { const on = inn && p.grounded && Math.hypot(px, pz - HALL.z) < HALL.pool; if (on) p.slick = 0.22; else if (this.slid) p.slick = 0; this.slid = on; }
    /* the dark thing: nearly still, and when nobody has moved for a while, not quite */
    this.shut = inn && Math.hypot(p.vel.x, p.vel.z) < 0.3 ? this.shut + dt : 0; ICE_U.uStirs.value = smooth(9, 16, this.shut);
    if (far < 1500) this.float(dt, gx, gz);
    /* what is heard: a groan now and then; within, a crack that runs through it */
    if ((this.next -= dt) <= 0 && far < 1300) { this.next = inn ? 13 + Math.random() * 16 : 20 + Math.random() * 26; if (inn && Math.random() < 0.6) say('floe_crack', _v.set(gx + (Math.random() - 0.5) * 60, 22, gz + (Math.random() - 0.5) * 60), 0.75); else say('ice_groan', inn ? _v.set(gx, 16, gz) : null, inn ? 0.6 : lerp(0.75, 0.12, smooth(120, 1300, far))); }
  },
  float(dt, gx, gz) {
    const s = G.crossing && G.crossing.sail, p = G.player, m = _m, q = _q, at = _v; const c = s ? Math.cos(s.yaw) : 1, n = s ? Math.sin(s.yaw) : 0;
    this.bits.forEach((b, i) => {
      let x = gx + b.x, z = gz + b.z; if (s) { const dx = x - s.x, dz = z - s.z, u = dx * c - dz * n, v = dx * n + dz * c, w = 3.1 + b.s * 0.7; if (Math.abs(v) < 13 && Math.abs(u) < w) { const side = Math.sign(u) || 1, k = (w - Math.abs(u)) * side; b.x += c * k; b.z -= n * k; const go = Math.abs(s.v || 0); b.vx += c * side * (0.2 + go * 0.12) * (b.k <= 0 ? 1 : 0); b.vz -= n * side * (0.2 + go * 0.12) * (b.k <= 0 ? 1 : 0); if (b.k <= 0 && go > 0.5) { say('ice_knock', _v.set(x, 0.4, z), clamp(0.25 + go * 0.06 + b.s * 0.1, 0, 1)); b.k = 1.6; } } }
      if (p.wet > 0.4 || p.pos.y < 1) { const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx, dz), w = b.s + 0.4; if (d < w && d > 0.01) { b.x += dx / d * (w - d); b.z += dz / d * (w - d); b.vx += dx / d * 0.3; b.vz += dz / d * 0.3; } }
      b.k -= dt; b.vx += (b.hx - b.x) * 0.004 * dt; b.vz += (b.hz - b.z) * 0.004 * dt; const drag = Math.exp(-0.35 * dt); b.vx *= drag; b.vz *= drag; b.x += b.vx * dt; b.z += b.vz * dt; if (this.pinned) { const [lx, lz] = into(b.x, b.z); if (iceAt(lx, lz) > -3) { const l = Math.hypot(b.x, b.z); b.x += b.x / l * 0.6; b.z += b.z / l * 0.6; b.vx = b.vz = 0; } }
      x = gx + b.x; z = gz + b.z; const h = Swell.at(x, z), [ax, az] = into(b.x, b.z), a = b.a + G.t * 0.02 * (i % 2 ? 1 : -1); q.setFromEuler(_r.set(Math.sin(G.t * 0.6 + b.t) * 0.09, a, Math.sin(G.t * 0.47 + b.t * 2) * 0.09)); this.small.setMatrixAt(i, m.compose(at.set(ax, h - b.s * 0.12, az), q, _s.setScalar(b.s)));
    }); this.small.instanceMatrix.needsUpdate = true;
  },
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _r = new THREE.Euler(), _s = new V3(), SEAS = () => G.Seas;
const smallMat = () => lambert({ color: 0xffffff, side: THREE.FrontSide }, { key: 'ice:small', vpars: 'varying float vHi;', vmain: 'vHi = position.y;', fpars: 'varying float vHi;', fcolor: 'diffuseColor.rgb = mix(vec3(0.16, 0.46, 0.58), vec3(0.78, 0.86, 0.90), smoothstep(-0.12, 0.3, vHi));' });
/* a bed of old sail between a boat's bottom boards and the ice, and a ring for a fire, which burns once you have slept there */
const CAMP = { x: 2.2, z: 51.6, y: 1.9 };
function camp() {
  const M = new Mesher(3840), { x, z, y } = CAMP; M.ink(0x6d5a45, SURF.wood, 0.14); for (let i = 0; i < 6; i++) M.box(x - 1.15 + i * 0.46, y + 0.62, z - 1.05 + 0.04 * Math.sin(i * 4), 0.2, 0.66 + 0.08 * Math.sin(i * 7), 0.03, 0.03 * Math.sin(i * 3)); M.ink(0x55452f, SURF.wood, 0.1); M.box(x, y + 0.9, z - 0.99, 1.4, 0.05, 0.04); for (const e of [-1, 1]) M.box(x + e * 0.95, y + 0.05, z, 0.05, 0.05, 0.5); M.box(x, y + 0.1, z, 1.12, 0.03, 0.46);
  M.ink(0x9a927c, SURF.cloth, 0.1); M.box(x, y + 0.17, z, 1.06, 0.05, 0.43); M.ink(0x4a4030, SURF.cloth, 0.1); M.box(x + 0.28, y + 0.235, z, 0.76, 0.035, 0.45); M.ink(0xb9b09a, SURF.cloth, 0.06); M.box(x - 0.84, y + 0.25, z, 0.17, 0.05, 0.3);
  const fx = x - 0.3, fz = z + 2.7; M.ink(0x4c5358, SURF.stone, 0.1); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; M.box(fx + Math.cos(a) * 0.46, y + 0.06, fz + Math.sin(a) * 0.46, 0.12, 0.1, 0.09, a); } M.ink(0x2a1a10, SURF.wood, 0.1); for (let i = 0; i < 4; i++) M.box(fx, y + 0.08 + i * 0.03, fz, 0.34, 0.035, 0.04, i * 0.8); return M.mesh('ice:camp');
}
/* what somebody left at the end of the niche, before the thing in the wall: a row of small bowls, frozen over, one a little less than the one before; and in the last of them heather, in flower, with no frost on it */
function offerings() {
  const M = new Mesher(3819), CLAY = 0x6b4630, FROST = 0xc9d8e0;
  for (let i = 0; i < 9; i++) { const x = NICHE.x - 0.95 + (i % 5) * 0.5 + (i > 4 ? 0.25 : 0), z = -43.7 + (i > 4 ? 0.65 : 0) + Math.sin(i * 2.7) * 0.08, y = iceAt(x, z), last = i === 8, r = 0.17 + 0.02 * Math.sin(i * 3.1); M.ink(CLAY, SURF.stone, 0.1); M.drum(x, y, z, r * 0.6, r, 0.14, 10); M.ink(last ? 0x2a1c14 : FROST, SURF.stone, 0.04); M.drum(x, y + 0.1, z, r * 0.86, r * 0.8, last ? 0.02 : 0.07, 10);
    if (last) for (let k = 0; k < 16; k++) { const a = k * 2.4, l = 0.24 + 0.12 * Math.abs(Math.sin(k * 5)), dx = Math.cos(a) * 0.12, dz = Math.sin(a) * 0.12; M.ink(0x3c4a26, SURF.plain, 0.1); M.box(x + dx * 0.5, y + 0.1 + l / 2, z + dz * 0.5, 0.008, l / 2, 0.008, a); M.ink(0x9a4f8e, SURF.plain, 0.12); for (let e = 0; e < 4; e++) M.box(x + dx * (0.6 + e * 0.14), y + 0.1 + l * (0.6 + e * 0.13), z + dz * (0.6 + e * 0.14), 0.022, 0.024, 0.022, a + e); } }
  /* and a low stool, turned to the wall */
  const y = iceAt(NICHE.x, -41.4);
  M.ink(0x5a4632, SURF.wood, 0.12); M.box(NICHE.x + 0.1, y + 0.42, -41.4, 0.27, 0.035, 0.19, 0.12); for (const [a, b] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.12], [0.2, 0.12]]) M.box(NICHE.x + 0.1 + a, y + 0.2, -41.4 + b, 0.03, 0.2, 0.03, 0.12);
  const m = M.mesh('ice:offerings'); m.castShadow = false; return m;
}
under({ id: 'sea-ice', zone: 'sea', kind: 'hall', size: 60, box: [-60, 60, -60, 60], at(X, y, Z) { if (!Ice.pinned || !Ice.done) return null; const [x, z] = into(X, Z); return within(x, y, z) ? { k: smooth(48, 24, z), keep: 'sea', kept: 0.15 } : null; } });
G.ice = Ice;
