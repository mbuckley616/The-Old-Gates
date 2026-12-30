/* global THREE */
/* A shard of adamant struck at the breaker's bench (Session 4103). His A on #3630, 29 Dec 2026: "Then you strike the shard at the anvil, in time and along its cracks. A bad blow breaks it."
   The breaker holds the chisel on the shard for you, from her side of the bench (`HERS`, read by mark-mine-folk.js). You have her hammer, and your left hand on the shard. The next crack shows as a line of light through the stone: LEFT and RIGHT turn the shard until
   the crack lies under the chisel's edge, and a brighter light runs along it, over and over. STRIKE as it comes to the chisel. Five good blows, and what isn't a sword has fallen off it.
   HOW GOOD A BLOW IS goes by the worse of two things, how far off the line and how far off the time: `GOOD`, a piece comes away; `NEAR`, it only chips, and that crack is to be struck again; anything else, and it breaks.
   Nothing is counted before the light has run the first crack once, for the look of it. It can be put down at any moment, and the shard is as it was. A lump of dull glass is struck the same way and costs nothing.
   What it costs is not here: `begin({ kind, glass, done })` hands `done` how it went, 'made', 'broke' or 'left' (mark-mine-folk.js). First guesses, every number; no window is under 150 ms from end to end */
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { S, ITEMS, pieceOf, recalc } from '../game/state.js';
import { heldItem } from '../actors/rig.js';
import { swing, lifted, FORGE, UP, LANDS } from '../actors/hammering.js';
import { lambert } from '../render/shared.js';
import { pieceFor } from '../actors/figure-piece.js';
import { BENCH } from './mark-mine-plan.js';
import { damp, rng } from '../core/util.js';

const V3 = THREE.Vector3, RAD = Math.PI / 180, AT = { x: BENCH.x - 0.3, y: 1.0, z: BENCH.z - 0.06 }, OFFZ = 0.8, STAND = AT.z - OFFZ;
export const RULE = { blows: 5, good: { ang: 7 * RAD, t: 0.13 }, near: { ang: 16 * RAD, t: 0.34 }, turn: 78 * RAD, run: 2.1, last: 1.55, rest: 0.55 };
const HALF = 0.15, TOP = 0.088, BUTTONS = ['attack', 'interact', 'jump', 'dodge', 'heavy'], _m = [0, 0];
export const Anvil = { on: false, n: 0, ang: 0, u: 0, runs: 0, state: '', chips: 0 };
let W = null, A = null;   /* what stands on the bench, made the first time; and the sitting there is */

/* ---------------- what stands on the bench ---------------- */
/* a lump with flat faces, longer one way */
function lump(key, L, r, seed, a, b) {
  const R = rng('anvil:' + key + seed), N = 6, K = [-1, -0.55, 0.05, 0.6, 1], ring = K.map((k, i) => Array.from({ length: N }, (_, j) => { const w = (j + (i % 2) * 0.35) / N * Math.PI * 2, q = (i === 0 || i === 4 ? 0.34 : 1) * r * (0.84 + 0.3 * R()); return [k * L * (0.94 + 0.1 * R()), Math.sin(w) * q * 0.8, Math.cos(w) * q]; }));
  const p = [], c = [], ca = new THREE.Color(a), cb = new THREE.Color(b), t = new THREE.Color(), tri = (x, y, z) => { t.copy(ca).lerp(cb, R() ** 1.5); for (const v of [x, y, z]) { p.push(...v); c.push(t.r, t.g, t.b); } };
  for (let i = 0; i < 4; i++) for (let j = 0; j < N; j++) { const k = (j + 1) % N; tri(ring[i][j], ring[i][k], ring[i + 1][k]); tri(ring[i][j], ring[i + 1][k], ring[i + 1][j]); } for (const i of [0, 4]) for (let j = 1; j < N - 1; j++) tri(ring[i][0], ring[i][i ? j : j + 1], ring[i][i ? j + 1 : j]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, W.mat);
}
/* where the five pieces sit that are to come off, on the core: along it, up, across, how long, how thick */
const OFF = [[0.105, 0.0, 0.085, 0.085, 0.056], [-0.11, 0.0, -0.08, 0.09, 0.058], [-0.09, 0.005, 0.09, 0.08, 0.052], [0.1, 0.0, -0.09, 0.085, 0.054], [0.0, 0.03, 0.03, 0.115, 0.06]];
function bench() {
  if (W) return W; W = { g: new THREE.Group(), mat: lambert({ vertexColors: true }, { key: 'markanvil' }) }; W.g.name = 'mark:mine:anvil';
  const glow = (c, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
  W.turn = new THREE.Group(); W.turn.position.set(AT.x, AT.y + 0.06, AT.z); W.g.add(W.turn); W.line = new THREE.Group(); W.turn.add(W.line); W.cracks = [];
  for (let i = 0; i < 5; i++) { const R = rng('anvil:crack:' + i), n = 9, p = [], g = new THREE.BufferGeometry(); let a = [-HALF, 0]; for (let k = 1; k <= n; k++) { const b = [-HALF + 2 * HALF * k / n, k === n ? 0 : (R() - 0.5) * 0.017], w = 0.0032; p.push(a[0], 0, a[1] - w, a[0], 0, a[1] + w, b[0], 0, b[1] + w, a[0], 0, a[1] - w, b[0], 0, b[1] + w, b[0], 0, b[1] - w); a = b; } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Mesh(g, glow([0.35, 1.0, 0.7], 1, 1).material); m.position.y = TOP; m.renderOrder = 5; W.line.add(m); W.cracks.push(m); }
  W.spark = glow([2.4, 3.6, 3.0], 0.034, 0.034); W.spark.geometry.rotateY(Math.PI / 4); W.spark.geometry.scale(1.35, 1, 0.55); W.spark.renderOrder = 7; W.spark.position.y = TOP; W.line.add(W.spark); W.tail = glow([0.6, 1.5, 1.05], 0.12, 0.009); W.tail.renderOrder = 6; W.tail.position.y = TOP; W.line.add(W.tail);
  /* the chisel: a flat blade on edge, its edge away from you, its shank leaned over to her side, where her hand has it; and on the stone, either side of it, how its edge lies */
  const C = new THREE.Group(), steel = lambert({ color: 0x8d949c }, { key: 'markchisel' }), b = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.055, 0.062), steel), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.15, 7), steel), hd = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.022, 8), steel); b.position.y = 0.028; sh.position.y = 0.12; hd.position.y = 0.2; C.add(b, sh, hd); C.position.set(AT.x, AT.y + 0.06 + TOP, AT.z); C.rotation.set(0.3, 0, -0.22, 'ZXY'); W.g.add(C); W.chisel = C;
  W.edge = new THREE.Group(); for (const s of [-1, 1]) { const e = glow([1.5, 1.0, 0.5], 0.006, 0.07); e.position.set(AT.x, AT.y + 0.06 + TOP, AT.z + s * 0.215); e.renderOrder = 6; W.edge.add(e); } W.g.add(W.edge); return W;
}
function lay(glass) {
  const c = glass ? [0x4c5444, 0x7f8a72] : [0x2a6a50, 0xb4ecd0]; for (const m of A.bits.splice(0)) { m.parent && m.parent.remove(m); m.geometry.dispose(); } A.core = lump('core', 0.155, 0.1, glass ? 1 : 2, ...c); W.turn.add(A.core); A.core.position.y = 0.0; A.bits.push(A.core);
  A.flakes = OFF.map(([x, y, z, L, r], i) => { const m = lump('bit', L, r, i, ...c); m.position.set(x, y, z); m.rotation.y = [0.75, 0.75, -0.8, -0.8, 0.1][i]; W.turn.add(m); A.bits.push(m); return m; }); A.fly = [];
}

/* ---------------- a sitting ---------------- */
/* where the hammer lands, on the chisel's head, and where the other hand is, on the near side of the shard: in the body's own metres, as she leans over it (measured on the drawn hands: the lean carries both forward) */
export const AIM = { hit: [-0.045, 1.36, -0.84], down: [0.2, -1, 0.2], ahead: [-0.35, 0, -1], left: [-0.17, 1.12, -0.63], lean: 0.46 };
/* and hers: how near the bench she comes, and her right hand on the chisel's shank, in her own metres */
export const HERS = { z: AT.z + 0.76, hand: [0.06, 1.18, -0.635], lean: 0.4 };
export const holding = () => Anvil.on && !!W && W.chisel.visible;
const hands = (P) => { const up = lifted(A.k); swing(P, FORGE, AIM.hit, AIM.down, AIM.ahead, up, 0.1, 0.3); P.rh.x += 0.27 * up; P.rd.x += 0.42 * up; /* (raised, it is off to the right, clear of the stone you are looking at) */ P.lw = 1; P.lh.set(...AIM.left); const w = A.away || 0; if (w) { P.lh.x -= 0.24 * w; P.lh.z += 0.3 * w; P.rh.x += 0.16 * w; P.rh.z += 0.2 * w; } /* (it is over: both hands off it, and you look at what you have) */ P.lean = AIM.lean; P.head = -0.5; };
const line = (t) => G.hud && G.hud.teach(t);
export function begin({ kind = 'sword', glass = false, done }) {
  const p = G.player; if (Anvil.on || !p || p.dead) return false; bench(); A = { kind, glass, done, bits: [], fly: [], k: 0, hit: -1, t: 0, wait: 0.8, end: null, R: rng('anvil:' + (glass ? 'glass' : kind) + ':' + ((S.w && S.w.day) || 1) + ':' + Anvil.chips++) };
  lay(glass); G.scene.add(W.g); W.g.visible = true; for (const o of [W.line, W.chisel, W.edge]) o.visible = true; Object.assign(Anvil, { on: true, n: 0, runs: 0, state: 'run' }); crack();
  p.mode = 'move'; p.act = null; p.block = false; p.armed = true; p.target = null; p.vel.set(0, 0, 0); p.rapt = true; p.pos.x = AT.x; p.pos.z = STAND; p.yaw = Math.PI; p.pose = hands;
  /* her hammer, and nothing on the other arm: what you came with is put on again as you go (`recalc`) */
  p.anim.hold(heldItem('hammer'), null); if (p.anim.case) p.anim.case.visible = false;
  /* from before your own face, over the left hand: the shard, the chisel and the hammer, and the breaker's apron beyond */
  G.cam.frame(new V3(AT.x + 0.04, 2.02, AT.z - 0.5), new V3(AT.x + 0.01, AT.y + 0.08, AT.z + 0.05), 44, 0.7);
  const k = (a, b) => `<b>${Input.pad ? b : a}</b>`; line(`${k('A', '◀')} ${k('D', '▶')} Turn the shard until the bright crack lies under the chisel. ${k('LMB', 'RT')} Strike when the light reaches the chisel. ${k('E', 'X')} Put it down`);
  for (const q of BUTTONS) Input.clear(q); return true;
}
function crack() { const s = A.R() < 0.5 ? -1 : 1, i = Anvil.n; A.local = Math.PI / 2 - W.turn.rotation.y + s * (34 + 44 * A.R()) * RAD; Anvil.u = 0; A.runs = 0; A.wait = 0.45; W.cracks.forEach((m, j) => { m.visible = j === i; }); W.line.rotation.y = A.local; }
/* how far the crack is off the chisel's edge, as an angle under a right one */
const wrong = () => { let a = W.turn.rotation.y + A.local - Math.PI / 2; a = ((a + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; return a; };
export const judge = (ang, t) => { const a = Math.abs(ang), s = Math.abs(t); return a <= RULE.good.ang && s <= RULE.good.t ? 'good' : a <= RULE.near.ang && s <= RULE.near.t ? 'near' : 'bad'; };
/* how it stands, for a check that plays it: how far off the line, and how long until the light is at the chisel (under nought: since) */
export const stand = () => ({ n: Anvil.n, ang: A ? wrong() : 0, t: A ? A.late : 9, ready: !!A && Anvil.on && !A.end && A.hit < 0 && Anvil.runs > 0 });
function throwOff(m, v) { const w = new V3(); m.getWorldPosition(w); const r = m.rotation.clone(); W.turn.remove(m); W.g.add(m); m.position.copy(w); m.rotation.copy(r); m.rotation.y += W.turn.rotation.y; A.fly.push({ m, v: new V3(v[0], v[1], v[2]), w: [A.R() * 9 - 4, A.R() * 9 - 4, A.R() * 9 - 4], t: 0 }); }
function lands(how) {
  const at = { x: AT.x, y: AT.y + 0.12, z: AT.z }, F = G.fx, col = A.glass ? [0.6, 0.7, 0.5] : [0.5, 1.6, 1.05]; say(how === 'good' ? 'mm_flake' : how === 'near' ? 'mm_pick' : 'mm_shatter', at, 0.9); if (F) F.burst(at, how === 'near' ? [1, 0.8, 0.5] : col, how === 'bad' ? 34 : how === 'good' ? 16 : 7, how === 'bad' ? 3.2 : 1.7, 0.03); G.cam.shake(how === 'bad' ? 0.35 : 0.12);
  if (how === 'good') { throwOff(A.flakes[Anvil.n], [(A.R() < 0.5 ? -1 : 1) * (0.7 + A.R() * 0.6), 1.3 + A.R(), 0.3 - A.R() * 0.7]); Anvil.n++; if (Anvil.n >= RULE.blows) { A.end = Anvil.state = 'made'; A.t = 0; W.line.visible = W.edge.visible = W.chisel.visible = false; made(); } else crack(); }
  else if (how === 'bad') { A.end = Anvil.state = 'broke'; A.t = 0; W.line.visible = W.edge.visible = W.chisel.visible = false; for (const m of [A.core, ...A.flakes.slice(Anvil.n)]) throwOff(m, [A.R() * 3 - 1.5, 1 + A.R() * 1.6, A.R() * 2.4 - 1.2]); line('It broke.'); }
  else { A.wait = 0.6; Anvil.u = 0; line(Math.abs(A.badA) > RULE.good.ang ? 'Only a chip. Turn it closer to the crack, and strike again.' : A.badT > 0 ? 'Only a chip. That was late. Strike again.' : 'Only a chip. That was early. Strike again.'); A.told = G.t; }
}
/* what it was all the time, lying where the shard lay */
function made() {
  line(''); if (A.glass) return; const it = ITEMS['adamant_' + A.kind], worn = pieceOf(it, G.player.rig.spec || {}), m = it.mesh ? heldItem(it.mesh) : worn && pieceFor(worn.spec, worn.slot); if (!m) return; const b = new THREE.Box3().setFromObject(m), s = b.getSize(new V3()), k = Math.min(1, 0.62 / Math.max(s.x, s.y, s.z, 0.01)), c = b.getCenter(new V3()), g = new THREE.Group(); const flat = new THREE.Group(); m.position.sub(c); flat.add(m); if (A.kind === 'shield' || A.kind === 'bow') { if (s.x <= s.z) flat.rotation.z = Math.PI / 2; else flat.rotation.x = -Math.PI / 2; } g.add(flat); g.scale.setScalar(k); g.position.set(AT.x, AT.y + 0.12, AT.z); if (s.z > s.x && s.z > s.y) { g.rotation.y = Math.PI / 2 - 0.3; } W.turn.visible = false; W.g.add(g); A.thing = g; say('mm_strike', AT, 0.25);
}
export function stop(how) {
  if (!Anvil.on) return; const p = G.player, a = A; Anvil.on = false; Anvil.state = how; line(''); if (p) { p.armed = false; p.combatT = -99; recalc(true); p.rapt = false; if (p.pose === hands) p.pose = null; } W.g.visible = false; W.turn.visible = true; if (a.thing) W.g.remove(a.thing); for (const m of a.bits) { m.parent && m.parent.remove(m); m.geometry.dispose(); } G.scene.remove(W.g); G.cam.release(0.8); for (const q of BUTTONS) Input.clear(q); a.done && a.done(how);
}
export function tick(p, dt) {
  if (!Anvil.on) return; if (!p || p.dead || G.zone !== 'mark-mine') { stop('left'); return; } const a = A; a.t += dt; p.vel.x = p.vel.z = 0; p.pos.x = AT.x; p.pos.z = STAND; p.yaw = Math.PI; p.armed = true; p.combatT = G.t; /* (or the hammer is hung up on your back) */
  for (const f of a.fly) { f.t += dt; f.v.y -= 9 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.w[0] * dt; f.m.rotation.z += f.w[2] * dt; if (f.m.position.y < AT.y + 0.02 && Math.abs(f.m.position.x - AT.x) < 0.34 && Math.abs(f.m.position.z - AT.z) < 0.28) { f.m.position.y = AT.y + 0.02; f.v.y = Math.abs(f.v.y) * 0.3; } if (f.m.position.y < 0.04) { f.m.position.y = 0.04; f.v.set(0, 0, 0); f.w = [0, 0, 0]; } }
  /* the arm: up, and held there; let fall in a tenth of a second; and up again */
  if (a.hit >= 0) { a.hit += dt; const T = 0.1; if (a.hit < T) a.k = UP + (LANDS - UP) * a.hit / T; else { a.k = LANDS; if (a.how) { const h = a.how; a.how = null; lands(h); } if (a.hit > 0.32) { a.hit = -1; a.k = 0; } } } else a.k = Math.min(UP, a.k + dt * 1.5);
  if (a.end) a.away = Math.min(1, (a.away || 0) + dt * (a.t > 0.3 ? 2.2 : 0));
  if (a.end) { if (a.thing) a.thing.rotation.y += dt * 0.35; if (a.t > (a.end === 'made' ? (a.glass ? 1.1 : 2.4) : 1.5)) stop(a.end); return; }
  if (G.paused) return; if (Input.pressed('interact')) { stop('left'); return; }
  Input.move(_m); const v = -_m[0]; a.spin = damp(a.spin || 0, v * RULE.turn, 14, dt); W.turn.rotation.y += a.spin * dt - (Input.lookX || 0) * 0.0022 * (Input.sens || 1); /* (or by the mouse) */ Anvil.ang = wrong();
  /* the light: from your side of the shard to the far one, a breath, and again */
  const T = RULE.run + (RULE.last - RULE.run) * Anvil.n / (RULE.blows - 1); if (a.wait > 0) { a.wait -= dt; Anvil.u = 0; } else { Anvil.u += dt / T; if (Anvil.u >= 1) { Anvil.u = 0; a.wait = RULE.rest; Anvil.runs++; if (a.told && G.t - a.told > 2) { a.told = 0; line(''); } if (Anvil.runs === 4) line(''); } }
  a.late = a.wait > 0 ? (Anvil.u === 0 && a.wait > RULE.rest / 2 ? 9 : -(a.wait + T / 2)) : (Anvil.u - 0.5) * T; const run = a.wait <= 0, d = Math.cos(W.turn.rotation.y + a.local - Math.PI / 2) >= 0 ? 1 : -1, x = (Anvil.u * 2 - 1) * HALF * d;
  W.spark.visible = W.tail.visible = run; W.spark.position.x = x; W.tail.position.x = x - d * 0.065; const lit = Math.abs(wrong()) <= RULE.good.ang; W.cracks[Anvil.n].material.color.setRGB(...(a.glass ? [0.9, 0.85, 0.5] : lit ? [0.7, 2.0, 1.4] : [0.3, 0.85, 0.6])); for (const e of W.edge.children) e.material.color.setRGB(...(lit ? [2.2, 1.6, 0.8] : [0.9, 0.55, 0.25]));
  if (Input.pressed('attack') && a.hit < 0 && a.k >= UP && Anvil.runs > 0 && a.wait < 0.3) { a.badA = wrong(); a.badT = a.late; a.how = judge(a.badA, a.badT); a.hit = 0; }
}
G.anvil = { begin, stop, stand, judge, Anvil, RULE };
