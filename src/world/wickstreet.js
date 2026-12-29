/* global THREE */
// Hearthwick's street (Session 3980): who is out on it at noon, who lights its lamps, and what says that somebody lives in the west houses. The people are `wickstreet-crowd.js`,
// which is the two cities' crowd (world/ironhaven-folk-crowd.js) with a plan of its own; it is fetched when the rest of the cities' files have come (world/far.js), so this file
// may import nothing of theirs. What is here is what does not walk: the flames in the street's lamp posts, the goods on the stall by the market cross, the washing and a gate.
//                 before you answer Wat       told to sell                          told to keep
//   the lights    seven posts, by one man     the same                              the nine lanterns on the sills, by the same man; the posts are lit as it gets dark
//   the stall     roots and apples            and Godric's coats behind, tried on   roots and apples, fewer
//   the washing   linen                       linen, and a new red cloak            linen, and three horses' blankets
import { G } from '../game/ctx.js';
import { town } from '../game/wick.js';
import { Ride } from '../game/ride.js';
import { lambert, RIM } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { whenFar } from './far.js';
import { heightAt, region } from './land.js';
import { LINES, FENCE, STALL } from './wickstreet-plan.js';
import { POSTS } from './hearthwick.js';
import { dark } from './wicklanterns.js';

const W = G.wickstreet = { crowd: null, made: null, knows: (i) => !!(W.crowd && W.crowd.on && W.crowd.rounds.keep.has('sill' + i)), lit: (i) => W.crowd.litAt('sill' + i) };
const LIT = new THREE.Color(1.9, 0.95, 0.32), OUT = new THREE.Color(0.1, 0.085, 0.06), WHITE = [0xe6decb, 0xd8cdb2, 0xcfc8b4, 0xe2d8c0, 0x9fb0b4, 0xd9d4c6];
/* what hangs on the two lines: [colour, wide, long] */
const CLOTHS = {
  before: [[WHITE[0], 0.9, 1.2], [WHITE[4], 0.6, 0.8], [WHITE[1], 0.8, 1.0], [0x8a7a5e, 0.6, 0.9], [WHITE[3], 0.95, 1.25], [WHITE[2], 0.55, 0.7]],
  sell: [[WHITE[0], 0.9, 1.2], [WHITE[4], 0.6, 0.8], [0x8e2f26, 1.15, 1.35], [WHITE[3], 0.95, 1.25], [WHITE[5], 0.9, 1.2], [WHITE[2], 0.55, 0.7]],
  keep: [[0x6a4a32, 1.3, 1.1], [WHITE[1], 0.7, 1.0], [0x4c5a62, 1.3, 1.1], [0x7a6a44, 1.3, 1.1], [WHITE[4], 0.55, 0.8], [WHITE[2], 0.5, 0.7]],
};
/* how many are out at an hour: hung from eight to half past nine, taken in from five */
const out = (h, n) => (h < 8 || h > 17.8 ? 0 : h < 9.5 ? Math.ceil((h - 8) / 1.5 * n) : h < 17 ? n : Math.ceil((17.8 - h) / 0.8 * n));

/* cloth on a line from `a` to `b`: one mesh, moved by the air */
class Washing {
  constructor(g, [ax, az, bx, bz], rows) {
    this.a = [ax, heightAt(ax, az) + 1.85, az]; this.b = [bx, heightAt(bx, bz) + 1.85, bz]; this.l = Math.hypot(bx - ax, bz - az); this.d = [(bx - ax) / this.l, (bz - az) / this.l];
    const P = [], C = [], I = [], k = new THREE.Color(), n = this.n = rows.length; rows.forEach(([hex, w, h], i) => { const u0 = (i + 0.5) / n * this.l - w / 2, o = P.length / 3; k.set(hex); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { P.push(u0 + c / 3 * w, -r / 4 * h, 0); const s = r === 4 ? 0.8 : 1; C.push(k.r * s, k.g * s, k.b * s); } for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const a = o + r * 4 + c; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); } });
    this.rest = P.slice(); const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => [-this.d[1], 0, this.d[0]][i % 3]), 3)); e.setIndex(I);
    this.m = new THREE.Mesh(e, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'wickstreet:washing', fpars: '#define RIM_K 0.2', flight: RIM })); this.m.name = 'hearthwick:washing'; this.m.castShadow = this.m.receiveShadow = true; this.m.frustumCulled = false; g.add(this.m);
  }
  update(k) {
    this.m.visible = k > 0; if (!k) return; const e = this.m.geometry, A = e.attributes.position.array, R = this.rest, t = G.t, [dx, dz] = this.d; e.setDrawRange(0, k * 72);
    for (let i = 0; i < k * 20; i++) { const u = R[i * 3], y = R[i * 3 + 1], q = 0.01 + 0.1 * -y, w = q * (Math.sin(t * 1.4 + u * 1.3 - y * 1.6) + 0.5 * Math.sin(t * 2.6 + u * 2.9) + 0.6), f = u / this.l; A[i * 3] = this.a[0] + dx * u + dz * w; A[i * 3 + 1] = this.a[1] + (this.b[1] - this.a[1]) * f - 0.14 * Math.sin(Math.PI * f) + y; A[i * 3 + 2] = this.a[2] + dz * u - dx * w; }
    e.attributes.position.needsUpdate = true;
  }
}
/* a round pole from one point to another */
const _x = new THREE.Vector3(1, 0, 0), _v = new THREE.Vector3();
function beam(M, a, b, r) { _v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = _v.length(); M.at(0, 0, 0); M.m.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(_x, _v.divideScalar(l)), new THREE.Vector3(1, 1, 1)); M.box(0, 0, 0, l / 2, r, r); }
function make() {
  const g = new THREE.Group(), Z = G.Zones.deepwood; g.name = 'hearthwick:street'; (G.builtOf.deepwood.group || G.scene).add(g); const T = W.made = { g, town: null };
  /* the posts' flames, each its own colour: lit or not */
  T.flames = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.26, 0.13), new THREE.MeshBasicMaterial({ color: 0xffffff }), POSTS.length); T.flames.name = 'hearthwick:flames'; T.flames.frustumCulled = false; const o = new THREE.Object3D(); T.was = [];
  POSTS.forEach((q, i) => { o.position.set(q.lamp.x, q.lamp.y, q.lamp.z); o.rotation.y = q.yaw; o.updateMatrix(); T.flames.setMatrixAt(i, o.matrix); T.flames.setColorAt(i, OUT); }); g.add(T.flames);
  const M = new Mesher(3980), wood = 0x5a4028, post = (x, z, h, r = 0.05) => { const y = heightAt(x, z); M.at(x, y, z).ink(wood, SURF.wood, 0.1).box(0, h / 2 - 0.1, 0, r, h / 2 + 0.1, r); Z.circle(x, z, r + 0.05, y - 1, y + h); return y; };
  /* the washing lines: two posts and the line itself, which sags as the cloth does */
  T.lines = {}; for (const [ax, az, bx, bz] of LINES) { const ya = post(ax, az, 2), yb = post(bx, bz, 2); M.at(0, 0, 0).ink(0xb8ab8c); const n = 8, at = (f) => [ax + (bx - ax) * f, ya + 1.86 + (yb - ya) * f - 0.14 * Math.sin(Math.PI * f), az + (bz - az) * f]; for (let i = 0; i < n; i++) beam(M, at(i / n), at((i + 1) / n), 0.008); }
  for (const t in CLOTHS) T.lines[t] = LINES.map((l, i) => new Washing(g, l, CLOTHS[t].slice(i * 3, i * 3 + 3)));
  /* the fence before the westernmost house on the road, with its gate */
  { const { z, xs, hang } = FENCE; for (const [a, b] of xs) { const n = Math.round((b - a) / 1.1); let p = null; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = post(x, z, 0.95, 0.045); if (p) { M.at(0, 0, 0).ink(wood, SURF.wood, 0.1); for (const r of [0.35, 0.78]) beam(M, [p[0], p[1] + r, z], [x, y + r, z], 0.035); } p = [x, y]; } const y0 = Math.min(heightAt(a, z), heightAt(b, z)); Z.box((a + b) / 2, z, (b - a) / 2, 0.06, 0, y0 - 1, Math.max(heightAt(a, z), heightAt(b, z)) + 0.9); }
    const D = new Mesher(3981); D.at(0, 0, 0).ink(0x6a4a2e, SURF.wood, 0.1); for (let i = 0; i < 5; i++) D.box(0.12 + i * 0.22, 0.52, 0, 0.045, 0.4, 0.014); D.box(0.55, 0.28, 0.025, 0.55, 0.04, 0.014).box(0.55, 0.76, 0.025, 0.55, 0.04, 0.014); D.box(0.55, 0.94, 0, 0.56, 0.025, 0.045);
    T.gate = D.mesh('hearthwick:gate'); T.gate.matrixAutoUpdate = true; T.gate.position.set(hang, heightAt(hang, z), z); g.add(T.gate); }
  /* on the stall's board, over the odds and ends that were on it: a basket each of apples, turnips and onions */
  { const y = heightAt(STALL.x, STALL.z) + 0.94, fill = (N, x, hex, top, n) => { N.at(STALL.x, y, STALL.z, STALL.yaw).ink(0x8a6c3e, SURF.thatch, 0.1).drum(x, 0, -0.85, 0.2, 0.27, 0.17, 10, false); for (let i = 0; i < n; i++) { const a = i * 2.4, r = i < 1 ? 0 : i < 6 ? 0.1 : 0.19, h = i < 1 ? 0.24 : i < 6 ? 0.21 : 0.16; N.ink(hex, 0, 0.12).drum(x + Math.cos(a) * r, h - 0.045, -0.85 + Math.sin(a) * r, 0.03, 0.058, 0.05, 7, false).ink(top, 0, 0.12).drum(x + Math.cos(a) * r, h + 0.005, -0.85 + Math.sin(a) * r, 0.058, 0.012, 0.045, 7, true); } };
    fill(M, -1.0, 0x9a3a28, 0xa84a30, 14); fill(M, 0.95, 0xb07a3a, 0xc08a48, 13); const N = new Mesher(3982); fill(N, 0.0, 0xd8cdb8, 0x8a4a68, 13); T.more = N.mesh('hearthwick:turnips'); g.add(T.more); }
  g.add(M.mesh('hearthwick:street-things'));
}
const broke = (e) => { W.broken = true; console.error('hearthwick street', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); };
function crowd() {
  /* the file may come when whoever was here has gone on into another region, whose roads and heights it would then read: they are made here, on a step taken in the wood */
  if (W.crowd || W.broken) return; if (W.mod) { try { W.crowd = new W.mod.Streetfolk(G.builtOf.deepwood, G.Zones.deepwood); G.actors.push(W.crowd); } catch (e) { broke(e); } return; }
  if (W.asked) return; W.asked = true; whenFar(() => import('./wickstreet-crowd.js').then((m) => { W.mod = m; }).catch(broke));
}
function tick() {
  if (!G.started || G.zone !== 'deepwood' || !G.builtOf || !G.builtOf.deepwood || !POSTS.length || region().id !== 'deepwood') return;
  if (!W.made) make(); crowd(); const T = W.made, t = town(), h = G.sky.hour, C = W.crowd && W.crowd.on ? W.crowd : null, wet = G.weather && G.weather.now.rain > 0.15; let moved = false;
  POSTS.forEach((q, i) => { const on = C && t !== 'keep' ? C.litAt('post' + i) : dark(); if (T.was[i] !== on) { T.was[i] = on; T.flames.setColorAt(i, on ? LIT : OUT); q.lamp.lit = on ? 1 : 0; moved = true; } }); if (moved) T.flames.instanceColor.needsUpdate = true;
  for (const k in T.lines) for (const L of T.lines[k]) L.update(k === t && !wet ? out(h, L.n) : 0);
  T.more.visible = t !== 'keep'; T.gate.rotation.y = -1.25 - (C && C.child && C.child.there && !C.child.hide ? 0.22 * Math.sin(G.t * 0.9) : 0);
}
const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
