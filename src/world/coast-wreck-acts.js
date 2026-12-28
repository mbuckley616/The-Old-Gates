/* global THREE */
// What the wreck's crab does since Session 3965 (Michael, 28 Dec 2026: "it needs other attacks, needs to move occasionally ... more jump
// attacks / AOE attacks would make it more of a challenge"), and what those leave going when the move is over: a low wave of sand running
// out in a ring, and things in the air. coast-wreck-crab.js begins each and says where its body is; the poses are here too, beside the
// blow each belongs to (`POSE`), so that what is seen and what lands are read together.
//   skitter  it goes ten or fifteen metres to one side, legs drawn in, quick: whoever is under it is thrown. Then it settles
//   pound    both claws up, and down twice: a wave from each, a second apart. A jump for each
//   drop     propped on a claw it cannot leap: it heaves itself up and falls. One wave
//   bite     for one at its face: the head drawn back, and out
//   pinch    the small claw high and open, two clacks, and it takes you up before its eyes, and throws you up the beach
//   hurl     for one far off: a timber dug out of the sand and thrown; with no great claw, three gouts of wet sand (`lob`)
//   flinch   a claw gone, or its face struck too often: it rears back behind what claws it has
// A wave is jumped, or rolled through. What is in the air has its shadow on the sand from the moment it is let go.
import { G, say } from '../game/ctx.js';
import { strike } from '../game/combat.js';
import { seize, hold, hurt, fling } from '../actors/taken.js';
import { lambert } from '../render/shared.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { AT, Sands, soft } from './coast-wreck-sands.js';
import { clamp, damp, lerp, sat, smooth, TAU } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3();
const no = { unblockable: true, parry: false, big: true, heavy: true };
const SCUTTLE = { ...no, name: 'wk_skitter', dmg: 0.85, post: 2, stop: 0.08 }, WAVE = { ...no, name: 'wk_wave', dmg: 1.05, post: 1.5, stop: 0.08 }, POUND = { ...no, name: 'wk_pound', dmg: 1.8, post: 3, stop: 0.14 }, DROP = { ...no, name: 'wk_drop', dmg: 1.9, post: 3, stop: 0.14 }, BITE = { ...no, name: 'wk_bite', dmg: 1.45, post: 2, stop: 0.1 }, PINCH = { ...no, name: 'wk_pinch', dmg: 0.7, post: 0, stop: 0.08 }, SQUEEZE = { name: 'wk_squeeze', dmg: 0.55, post: 0 }, HURL = { ...no, name: 'wk_hurl', dmg: 1.45, post: 2, stop: 0.1 }, GOUT = { ...no, heavy: false, name: 'wk_gout', dmg: 0.95, post: 1, stop: 0.05 };
const LIGHT = { fling: 5, up: 3.6, lie: 0.4, rise: 0.8 }, HARD = { fling: 7.5, up: 5, lie: 0.7, rise: 0.9 };
/* `at`: when it lands; the rest as each needs. First guesses all */
export const MORE = {
  skitter: { dur: 2.55, at: 0.75, run: 1.05, v: 13 },
  pound: { dur: 4.3, at: 1.35, two: 2.45, r: 2.4 },
  drop: { dur: 3.2, at: 1.3, r: 5.2 },
  bite: { dur: 2.0, at: 0.95, lock: 0.3 },
  pinch: { dur: 2.2, at: 1.05, end: 1.35, lock: 0.28, look: 1.15, dur2: 3.4 },
  hurl: { dur: 3.0, dig: 0.55, at: 1.4 },
  lob: { dur: 3.3, at: 1.05, gap: 0.45 },
  flinch: { dur: 2.5 },
  dig: { dur: 3.4 },
};
export const MORE_CD = { skitter: 12, pound: 9, drop: 7, bite: 4.5, pinch: 11, hurl: 4.5, lob: 5 };
/* a wave: how fast, how thick (either side of its crest), how far, how tall it is drawn */
export const RING = { v: 12, half: 0.6, end: 17, tall: 0.72 };

// ---- how it looks doing each. `S` is its stance, `T` where its claws are wanted, `o` what its body does (all of it added to what it was)
export function pose(S, k, m, t, o) {
  const d = MORE[k], up = (a, b) => smooth(a, b, t), T = S.T, e = S.f.wk;
  if (k === 'skitter') { const w = up(0, 0.55) * (1 - up(d.at + d.run, d.dur)); S.mix('tuck', w); o.lift -= 0.8 * up(0.1, 0.6) * (1 - up(d.at, d.at + 0.15)); o.br -= 0.12 * m.side * w; o.dip = 0.5; if (t > 0.25 && t < d.at) S.shake = Math.max(S.shake, 0.45); }
  else if (k === 'pound') { const w1 = up(0, d.at * 0.7) * (1 - up(d.at - 0.16, d.at)), w2 = up(d.at + 0.25, d.two - 0.35) * (1 - up(d.two - 0.16, d.two)), w = Math.max(w1, w2 * 0.85), on = Math.max(up(d.at - 0.16, d.at) * (1 - up(d.at + 0.25, d.at + 0.6)), up(d.two - 0.16, d.two) * (1 - up(d.two + 0.8, d.dur))); S.mix('poundW', w); S.mix('low', on); o.bp += 0.3 * w - 0.08 * on; o.lift += 0.7 * w - 0.3 * on; o.dip = w > 0.3 ? 0 : 0.8; o.body = 13; o.snap = on > 0.02 ? 32 : 9; }
  else if (k === 'drop') { const w = up(0, d.at * 0.75) * (1 - up(d.at - 0.18, d.at)), on = up(d.at - 0.16, d.at) * (1 - up(d.at + 0.9, d.dur)); S.mix('wide', w * 0.7); S.mix('low', on); o.lift += 1.5 * w; o.lift = lerp(o.lift, -0.5, on); o.bp += 0.16 * w; o.dip = 0; o.body = on > 0.02 && t < d.at + 0.2 ? 28 : 7; if (w > 0.3) S.shake = Math.max(S.shake, 0.6); }
  else if (k === 'bite') { const w = up(0, 0.6) * (1 - up(d.at - 0.12, d.at)), on = up(d.at - 0.1, d.at) * (1 - up(d.at + 0.3, d.dur)); S.mix('wide', Math.max(w, on) * 0.55); o.dip = 1; o.lunge = -1.3 * w + 2.3 * on; o.bp += 0.13 * w - 0.05 * on; o.body = on > 0.02 ? 26 : 8; }
  else if (k === 'pinch') { const w = up(0, 0.7) * (1 - up(d.at - 0.1, d.at)); S.mix('pinchW', w); o.dip = 0.9; if (t > 0.35 && t < d.at) T.Lg = 0.85 + 0.25 * Math.abs(Math.sin(t * 9)); if (m.got) { const g = t - m.gotT, l = smooth(0, 0.45, g) * (1 - smooth(d.look + 0.25, d.look + 0.8, g)), th = smooth(d.look - 0.25, d.look + 0.05, g); T.L[0] = lerp(T.L[0], lerp(-0.6, -8.4, th), l); T.L[1] = lerp(T.L[1], lerp(4.3, 5.2, th), l); T.L[2] = lerp(T.L[2], lerp(-8.4, -5.0, th), l); T.Ld[0] = lerp(T.Ld[0], lerp(-0.1, 1.1, th), l); T.Ld[1] = lerp(T.Ld[1], 0.25, l); T.Lg = g < d.look ? 0.22 : 0.9; o.snap = g > d.look - 0.25 ? 16 : 9; } else if (t > d.at - 0.1) { const on = up(d.at - 0.1, d.at + 0.05) * (1 - up(d.end + 0.1, d.dur)); T.L[0] = lerp(T.L[0], clamp(m.lx, -6.5, 3), on); T.L[2] = lerp(T.L[2], clamp(m.lz, -10.4, -6), on); T.L[1] = lerp(T.L[1], 1.15, on); T.Ld[1] = lerp(T.Ld[1], -0.1, on); T.Lg = t > d.end ? 0.05 : 0.9; o.snap = 26; } }
  else if (k === 'hurl') { const s = up(0, d.dig) * (1 - up(d.dig + 0.05, d.dig + 0.45)), w = up(d.dig + 0.05, d.dig + 0.5) * (1 - up(d.at - 0.14, d.at)), on = up(d.at - 0.12, d.at) * (1 - up(d.at + 0.5, d.dur)); S.mix('scoop', s); S.mix('slamW', w); if (on > 0) { T.R[0] = lerp(T.R[0], 0.8, on); T.R[1] = lerp(T.R[1], 3.4, on); T.R[2] = lerp(T.R[2], -10.6, on); T.Rd[0] = lerp(T.Rd[0], 0, on); T.Rd[1] = lerp(T.Rd[1], -0.1, on); } T.Rg = t < d.at ? 0.3 : 0.9; o.bp += 0.18 * w - 0.08 * on; o.by -= 0.22 * w; o.by += 0.12 * on; o.dip = w > 0.3 ? 0.2 : 0.7; o.snap = on > 0.02 ? 24 : 8; }
  else if (k === 'lob') { const w = up(0, 0.8) * (1 - up(d.at + d.gap * 2 + 0.2, d.dur)); S.mix('wide', w * 0.6); o.dip = 0.25; o.bp += 0.24 * w; if (t > d.at - 0.2) { const u = ((t - d.at) / d.gap) % 1; if (t < d.at + d.gap * 3) o.lunge = 0.5 * Math.max(0, 1 - Math.abs(u) * 3); } o.body = 9; }
  else if (k === 'flinch') { const w = up(0, 0.22) * (1 - up(1.8, d.dur)); S.mix('guard', w); o.bp += 0.26 * w; o.lift += 0.3 * w; o.dip = 0; o.body = 13; S.shake = Math.max(S.shake, 0.6 * (1 - up(0, 1.2))); }
  else if (k === 'dig') { const w = up(0.3, 3.0); S.mix('tuck', up(0, 1)); S.mix('sleep', up(1, 2.8)); o.lift = lerp(o.lift, -2.2, w); o.inn = up(1.2, 3); o.dip = 0; S.shake = Math.max(S.shake, 0.4 * (1 - w)); }
  void e; return o;
}

// ---- what is left going: rings on the sand, and things in the air. Kept on `f.wk`: `waves`, `shots`
const rows = [[-1.0, 0], [-0.4, 0.5], [-0.08, 1], [0.16, 0.86], [0.42, 0]], ROUND = 72;
let ringMat = null, shadeGeo = null, timber = null, gout = null;
function ringMesh() {
  const g = new THREE.BufferGeometry(), n = ROUND * rows.length, c = new Float32Array(n * 3), ix = []; for (let i = 0; i < n; i++) { const q = 0.95 + 0.4 * rows[i % rows.length][1] + 0.1 * Math.sin(i * 1.9); c[i * 3] = 0.47 * q; c[i * 3 + 1] = 0.365 * q; c[i * 3 + 2] = 0.235 * q; }
  for (let a = 0; a < ROUND; a++) for (let k = 0; k < rows.length - 1; k++) { const p = a * rows.length + k, q = ((a + 1) % ROUND) * rows.length + k; ix.push(p, p + 1, q, q, p + 1, q + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(ix);
  ringMat ??= lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'wreck-wave' }); const m = new THREE.Mesh(g, ringMat); m.frustumCulled = false; m.name = 'coast:wreck:wave'; return m;
}
function drawRing(w) {
  const P = w.mesh.geometry.attributes.position, N = w.mesh.geometry.attributes.normal, tall = RING.tall * smooth(0, 0.12, w.t) * (1 - smooth(w.end - 3.5, w.end, w.r)); let i = 0;
  for (let a = 0; a < ROUND; a++) { const q = a / ROUND * TAU, c = Math.cos(q), s = Math.sin(q), h = 0.86 + 0.13 * Math.sin(q * 7 + w.t * 5) + 0.09 * Math.sin(q * 17 - w.t * 3); for (let k = 0; k < rows.length; k++, i++) { const r = Math.max(0.1, w.r + rows[k][0]), x = w.x + c * r, z = w.z + s * r; P.setXYZ(i, x, Math.max(heightAt(x, z), -0.1) - 0.03 + rows[k][1] * tall * h, z); const o = [-0.5, -0.75, 0.05, 0.85, 0.7][k]; N.setXYZ(i, c * o, Math.sqrt(1 - o * o), s * o); } }
  P.needsUpdate = N.needsUpdate = true;
}
export function wave(f, x, z, r = 2.5, end = RING.end) { const w = { x, z, r, t: 0, end, n: f.swingN, hits: new Set(), mesh: ringMesh() }; drawRing(w); f.rig.root.add(w.mesh); f.wk.waves.push(w); return w; }
function shadeMesh() { if (!shadeGeo) { shadeGeo = new THREE.CircleGeometry(1, 28); shadeGeo.rotateX(-Math.PI / 2); const n = shadeGeo.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a[i * 4 + 3] = i ? 0 : 1; shadeGeo.setAttribute('color', new THREE.BufferAttribute(a, 4)); } const m = new THREE.Mesh(shadeGeo, new THREE.MeshBasicMaterial({ color: 0, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.name = 'coast:wreck:shade2'; return m; }
function thing(kind) {
  if (kind === 'gout') { gout ??= new THREE.IcosahedronGeometry(0.55, 1); const m = new THREE.Mesh(gout, lambert({ color: 0x6d5638, side: THREE.DoubleSide }, { key: 'wreck-gout' })); m.name = 'coast:wreck:gout'; return m; }
  if (!timber) { const M = new Mesher(3965); M.at(0, 0, 0); M.ink(0x7d6850, SURF.wood, 0.08).box(0, 0, 0, 0.26, 0.24, 2.1).ink(0x8a745a, SURF.wood, 0.08).box(0.18, 0.2, -0.7, 0.75, 0.11, 0.16, 0.3).box(-0.1, 0.24, 0.8, 0.6, 0.1, 0.15, -0.2); timber = M.mesh('coast:wreck:timber'); }
  const m = timber.clone(); m.castShadow = true; m.matrixAutoUpdate = true; m.scale.setScalar(1.35); return m;
}
/* let fly from `p`, to come down on (x, z) after `T` seconds */
export function loose(f, kind, p, x, z, T, r) { const s = { kind, p: p.clone(), x, z, y: heightAt(x, z), T, r, t: 0, n: ++f.swingN, mesh: thing(kind), shade: shadeMesh() }; s.mesh.position.copy(p); f.rig.root.add(s.mesh); f.rig.root.add(s.shade); f.wk.shots.push(s); return s; }
const drop = (o) => { if (!o) return; o.parent?.remove(o); if (o.name === 'coast:wreck:wave') o.geometry.dispose(); else if (o.name !== 'coast:wreck:timber') o.material.dispose(); };
export function clear(f) { const e = f.wk; for (const w of e.waves || []) drop(w.mesh); for (const s of e.shots || []) { drop(s.mesh); drop(s.shade); } e.waves = []; e.shots = []; }
/* each step, whatever else it is doing */
export function going(f, dt, H) {
  const e = f.wk; for (let i = e.waves.length - 1; i >= 0; i--) {
    const w = e.waves[i], r0 = w.r; w.t += dt; w.r += RING.v * dt; if (w.r >= w.end) { drop(w.mesh); e.waves.splice(i, 1); continue; } if (!G.noDraw) { drawRing(w); for (let q = 0; q < 2; q++) { const a = Math.random() * TAU; Sands.spray(w.x + Math.cos(a) * w.r, w.z + Math.sin(a) * w.r, 2, 0.6); } }
    if (w.r > w.end - 1.5) continue; for (const o of H.foes(f)) { const d = Math.hypot(o.pos.x - w.x, o.pos.z - w.z); if (w.hits.has(o) || d < r0 - RING.half || d > w.r + RING.half || o.pos.y > heightAt(o.pos.x, o.pos.z) + 1.4) continue; if (o.grounded === false) continue; if (H.land(f, o, WAVE, LIGHT, w.n, w.x, w.z) !== 'none') w.hits.add(o); }
  }
  for (let i = e.shots.length - 1; i >= 0; i--) {
    const s = e.shots[i]; s.t += dt; const u = sat(s.t / s.T), top = s.kind === 'gout' ? 4 : 3; s.mesh.position.set(lerp(s.p.x, s.x, u), lerp(s.p.y, s.y + 0.3, u) + top * 4 * u * (1 - u), lerp(s.p.z, s.z, u)); if (s.kind !== 'gout') { s.mesh.rotation.x += dt * 6.5; s.mesh.rotation.y += dt * 1.7; } s.shade.position.set(s.x, s.y + 0.1, s.z); s.shade.scale.setScalar(lerp(s.r * 1.7, s.r, u)); s.shade.material.opacity = 0.35 + 0.45 * u;
    if (s.t < s.T) continue; say(s.kind === 'gout' ? 'wk_plash' : 'wk_crash', s.mesh.position, s.kind === 'gout' ? 0.9 : 0.7); G.cam?.shake(0.25 * sat(1.3 - Math.hypot(G.player.pos.x - s.x, G.player.pos.z - s.z) / 20)); Sands.spray(s.x, s.z, 18, 1.4, s.kind === 'gout'); if (s.kind !== 'gout') Sands.splinter(s.mesh.position, 14);
    for (const o of H.foes(f)) if (Math.hypot(o.pos.x - s.x, o.pos.z - s.z) < s.r + o.radius * 0.5 && o.pos.y - s.y < 2.2) H.land(f, o, s.kind === 'gout' ? GOUT : HURL, LIGHT, s.n, s.x, s.z); drop(s.mesh); drop(s.shade); e.shots.splice(i, 1);
  }
}

// ---- each blow. `H` is what the crab's own file lends: foes, land, boom, wind, inFront, done, and so on
export function begins(f, k, m, tg, R, H) {
  const an = f.anim; if (k === 'skitter') { m.side = H.way(f, tg, R); say('wk_clack', an.face, 1); say('wk_groan', f.pos, 0.6); }
  else if (k === 'pound') { say('wk_lift', an.face, 1); say('wk_roar', an.face, 0.6); } else if (k === 'drop') say('wk_groan', f.pos, 1); else if (k === 'bite') say('wk_clack', an.face, 1); else if (k === 'pinch') say('wk_open', an.tipAt[1], 1); else if (k === 'hurl') say('wk_drag', an.tipAt[0], 1); else if (k === 'lob') { m.shot = 0; say('wk_gulp', an.face, 1); }
}
export function acts(f, m, k, t0, t, dt, tg, H) {
  const e = f.wk, d = MORE[k], an = f.anim, at = (x) => t0 < x && t >= x, want = Math.atan2(f.pos.x - tg.pos.x, f.pos.z - tg.pos.z), aim = (T, lead) => [tg.pos.x + (tg.vel?.x || 0) * lead * T, tg.pos.z + (tg.vel?.z || 0) * lead * T];
  if (k === 'skitter') {
    /* sideways as it stands, and nobody is followed: which way is seen by the lean */
    if (t > 0.3 && t < d.at && G.t - (m.c || 0) > 0.15) { m.c = G.t; say('wk_clack', f.pos, 0.55); } const run = t >= d.at && t < d.at + d.run, v = run ? d.v * H.mob(e) * smooth(0, 0.12, t - d.at) : 0, x = Math.cos(f.yaw) * m.side, z = -Math.sin(f.yaw) * m.side; if (at(d.at)) { say('wk_rush', f.pos, 1); m.n = ++f.swingN; }
    f.vel.x = damp(f.vel.x, x * v, run ? 14 : 7, dt); f.vel.z = damp(f.vel.z, z * v, run ? 14 : 7, dt); if (!run) return; Sands.spray(f.pos.x + (Math.random() - 0.5) * 9, f.pos.z + (Math.random() - 0.5) * 9, 2, 0.9, soft(f.pos.x, f.pos.z)); if (!H.room(f, x, z)) m.t = Math.max(m.t, d.at + d.run);
    for (const o of H.foes(f)) { if (m.hits.has(o) || o.pos.y - f.pos.y > 2.5) continue; const hit = H.under(f, o) || an.feet.some((w) => w.out > 0.5 && Math.hypot(w.x - o.pos.x, w.z - o.pos.z) < 0.75); if (hit && H.land(f, o, SCUTTLE, LIGHT, m.n, f.pos.x, f.pos.z, x, z) !== 'dodge') m.hits.add(o); }
  }
  else if (k === 'pound') {
    if (t < d.at - 0.4) H.wind(f, want, 1.2, dt); for (const a of [d.at, d.two]) { if (at(a - 0.42)) say('wk_down', an.face, 1); if (!at(a)) continue; const x = f.pos.x - Math.sin(f.yaw) * 7.2, z = f.pos.z - Math.cos(f.yaw) * 7.2; m.n = ++f.swingN; H.boom(f, x, z, 3, 0.9); for (const o of H.foes(f)) if (Math.hypot(o.pos.x - x, o.pos.z - z) < d.r + 1 && o.pos.y - f.pos.y < 2.2) H.land(f, o, POUND, HARD, m.n, x, z); wave(f, x, z, 3.2); }
  }
  else if (k === 'drop') { if (at(d.at)) { H.boom(f, f.pos.x, f.pos.z, 6, 1); m.n = ++f.swingN; for (const o of H.foes(f)) if (Math.hypot(o.pos.x - f.pos.x, o.pos.z - f.pos.z) < d.r && o.pos.y - f.pos.y < 2.2) H.land(f, o, DROP, HARD, m.n, f.pos.x, f.pos.z); wave(f, f.pos.x, f.pos.z, 5.4); } }
  else if (k === 'bite') { if (t < d.at - d.lock) H.wind(f, want, 1.4, dt); if (at(0.45)) say('wk_clack', an.face, 0.9); if (at(d.at)) { say('wk_shut', an.face, 1); G.cam?.shake(0.2); for (const o of H.foes(f)) { const q = H.inFront(f, o.pos.x, o.pos.z); if (Math.abs(q.x) < 2.1 && q.z > -9.4 && q.z < -2 && o.pos.y - f.pos.y < 3) H.land(f, o, BITE, LIGHT, m.n, f.pos.x, f.pos.z); } } }
  else if (k === 'pinch') {
    if (t < d.at - d.lock) { H.wind(f, want, 1.6, dt); const q = H.inFront(f, tg.pos.x, tg.pos.z); m.lx = q.x; m.lz = q.z - 0.5; } for (const c of [0.4, 0.75]) if (at(c)) say('wk_clack', an.tipAt[1], 1); if (at(d.at + 0.1) && !m.got) say('wk_shut', an.tipAt[1], 0.9);
    if (!m.got && t > d.at - 0.02 && t < d.end) for (const o of H.foes(f)) { let near = 99; for (let i = 1; i <= 4; i++) { _a.lerpVectors(an.wrist[1], an.tipAt[1], i / 4); near = Math.min(near, Math.hypot(_a.x - o.pos.x, _a.z - o.pos.z)); } if (near > 1.25 || o.pos.y - f.pos.y > 2.4 || m.hits.has(o)) continue; if (seize(o, f, () => strike(f, o, PINCH, { n: m.n, charge: 1 }, o.centre(new V3()), an.tipAt[1].x, an.tipAt[1].z), 'held')) { m.got = o; m.gotT = t; say('wk_shut', an.tipAt[1], 1); break; } }
    if (m.got && !m.gone) { const o = m.got, g = t - m.gotT, p = _b.lerpVectors(an.wrist[1], an.tipAt[1], 0.86); if (!hold(o, f, p.x, p.y, p.z)) { m.gone = true; return; } if (g > 0.75 && !m.hurt) { m.hurt = true; m.n = ++f.swingN; hurt(o, f, SQUEEZE); say('wk_creak', p, 1); } if (g >= d.look) { m.gone = true; const c = Math.cos(f.yaw), s = Math.sin(f.yaw); fling(o, f, -c * 9 - 3, 6.5, s * 9); say('wk_sweep', p, 0.9); } }
  }
  else if (k === 'hurl') {
    if (t < d.at - 0.2) H.wind(f, want, 1.6, dt); if (at(d.dig)) { const p = an.tipAt[0]; Sands.spray(p.x, p.z, 20, 1.6); say('wk_lift', p, 1); m.log = thing('log'); f.rig.root.add(m.log); } if (m.log) { m.log.position.copy(an.tipAt[0]); m.log.rotation.set(0.3, f.yaw + 1.4, 0); }
    if (at(d.at)) { drop(m.log); m.log = null; const T = clamp(Math.hypot(tg.pos.x - f.pos.x, tg.pos.z - f.pos.z) / 24, 0.85, 1.5), [x, z] = aim(T, 0.7); say('wk_shoot', an.tipAt[0], 1); loose(f, 'log', an.tipAt[0], x, z, T, 2.5); }
  }
  else if (k === 'lob') { if (t < d.at) { H.wind(f, want, 1.4, dt); Sands.gulp(f, dt); } while (m.shot < 3 && t >= d.at + m.shot * d.gap) { const T = 1.25, [x, z] = aim(T, m.shot === 1 ? 0 : 0.6); say('wk_shoot', an.face, 0.9); loose(f, 'gout', an.face, x, z, T, 1.9); m.shot++; } }
  else if (k === 'dig') { H.turnTo(f, AT.yaw, 0.8, dt); if (!G.noDraw) Sands.spray(f.pos.x + (Math.random() - 0.5) * 12, f.pos.z + (Math.random() - 0.5) * 12, 3, 1.4); if (at(0.3)) say('wk_groan', f.pos, 1); }
}
/* a move that ends before its time leaves nothing in the hand and nobody in the claw */
export function ends(f, m) { if (!m) return; if (m.log) { drop(m.log); m.log = null; } }
