/* global THREE */
/* The dead beacon, and the pillar (Session 4070; the Mark's piece 15). A black tooth of rock on the nose of the ridge under the north road, 280 m from the top terrace, with an iron basket on its
   head that the whole city could see if it burned.

   SEEN       the basket, and round the tooth the stumps of the stair that went up to it: six of them, each as high over the last as nobody can climb
   ONCE       the stone gives the pillar. On the lowest stump, which is a step off the ground, it throws you up level with the next
   IN EARNEST from stump to stump up the face, a jump across at each, and a wind off the range that comes and goes: it is with you on the first of them and against you on the last. Who falls, falls in snow
   FOR GOOD   `mark:stones:pillar:<i>`: a pillar raised on a stump stays, and the treads between it and the one before slide out of the rock again, so nobody climbs any of it twice. `mark:stones:beacon`: it burns */
import { G, say } from '../game/ctx.js';
import { S as Save, flag, setFlag } from '../game/state.js';
import { Stone } from '../game/stoneway.js';
import { earnStone, hasMove } from '../game/earned.js';
import { addSpot } from '../game/play.js';
import { lambert } from '../render/shared.js';
import { pillarGeo, pillarMat, pillarTurn } from '../fx/stonefx.js';
import { Looks } from '../fx/schoolfx.js';
import { clamp, lerp, rng, smooth } from '../core/util.js';
import { mapMark } from './mapmarks.js';
import { Mesher, SURF } from './kit.js';
import { LINES } from './mark-plan.js';
import { watchFire } from './mark-landing-live.js';
import { bar } from './mark-mine-hall.js';
import { awake } from './mark-stones-plan.js';
import { Hint, Lit } from './mark-stones-hint.js';

const V3 = THREE.Vector3, _a = new V3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(1, 1, 1), UP = new V3(0, 1, 0), D = Math.PI / 180;
/* `r`: the middle of the stair, out from the middle of the tooth; `turn`: from one stump to the next, degrees; `rise`: how much higher it is; `lift`: a pillar's height; `half`: a stump's half breadth */
export const B = { x: 98, z: -379, y: 148.6, n: 6, r: 6.6, from: -90, turn: 48, first: 0.5, rise: 3.7, lift: 4.6, half: 1.28, wide: 1.08 }, LIT = 'mark:stones:beacon', UPF = (i) => 'mark:stones:pillar:' + i;
export const stump = (i) => { const a = (B.from + B.turn * i) * D; return { a, x: B.x + Math.cos(a) * B.r, z: B.z + Math.sin(a) * B.r, y: B.y + B.first + B.rise * i }; }, TOP = B.y + B.first + B.rise * (B.n - 1) + B.lift;
const isUp = (i) => !!flag(UPF(i)), ROCK = [0x34363c, 0x3b3d44, 0x44464e, 0x3e4048], OLD = [0x54565b, 0x606268, 0x4b4d52, 0x686a6e], SNOW = 0xe3eaf2;
/* level ground about it, a little heaped where the wind drops its snow, and none of that on the road */
const toRoad = (x, z) => { let d = 1e9; for (const p of LINES.north) { const k = (p.x - x) ** 2 + (p.z - z) ** 2; if (k < d) d = k; } return Math.sqrt(d); };
export const LAND = { box: [B.x - 27, B.x + 27, B.z - 27, B.z + 27], y(x, z, h) { const d = Math.hypot(x - B.x, z - B.z); if (d > 26) return h; const k = smooth(26, 13.5, d) * smooth(3.5, 9, toRoad(x, z)); return k > 0 ? lerp(h, B.y + 0.35 * smooth(8, 10, d) * smooth(13.5, 11, d), k) : h; } };
/* its rock: columns of the kind that cools out of fire, six-sided and pressed together, as the pillars are that you raise: the same stone. On the stair's side the outer ones end under the stair, and
   carried it; on the other they go down in steps, and three or four stand up over the head like the edge of a broken tooth. `CORE`: how far out they go to the top */
const HIGH = TOP - B.y, CORE = 4.7, LEAN = 215 * D, SIDE = 0.6;
const stairAt = (a) => { let k = (a / D - (B.from - 66) + 720) % 360; return k < 66 ? lerp(-0.6, B.first + B.lift, k / 66) : k < 66 + B.turn * (B.n - 1) + 16 ? B.first + B.lift + (k - 66) / B.turn * B.rise : -9; };
const COLUMNS = (() => {
  const R = rng('mark:stones:tooth'), L = [], w = SIDE * Math.sqrt(3) * 0.985, h = SIDE * 1.5 * 0.985; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const x = (i + (j & 1) * 0.5) * w, z = j * h, r = Math.hypot(x, z), a = Math.atan2(z, x), lee = Math.max(0, Math.cos(a - LEAN)), st = stairAt(a); let top = null;
    if (r < CORE - 0.35) { top = HIGH; if (lee > 0.75 && r > 2.9) top += R.range(0.5, 2.2) + (r - 2.9) * 1.1; } else if (Math.abs(((a / D - (B.from - 78) + 540) % 360) - 180) < 17) continue; /* (the way on to the stair) */ else if (st < -8) { const k = (r - CORE + 0.35) / (0.9 + 2.6 * lee); if (k < 1) top = HIGH * (1 - 0.3 * k - 0.62 * k * k) * R.range(0.82, 1.05); } else if (r < CORE + 0.85) { top = st - R.range(0.9, 1.4) - R() * R() * st * 0.7; } else if (r < CORE + 1.9 && R() < 0.45) top = Math.min(st - 1.2, R.range(0.3, 2.4)); if (top === null || top < 0.25) continue;
    L.push({ x, z, r: SIDE * 0.99, top: Math.abs(top - HIGH) < 0.3 ? HIGH : top, hue: Math.floor(R() * 4), turn: R.range(-0.05, 0.05), cut: R.range(0, 2) });
  } return L;
})();

let lits = [], piles = [], treads = null, T_ = [], flame = null, stone = null, fire = null, smoke = null; const W = { who: null, grow: [], said: 0, snow: 0, k: 0, x: 0.8, z: 0.6 };
export const Beacon = { W, stump, isUp, gust: () => W.k, get stone() { return stone; } };
/* the treads of the stair as it was: each flight from the pillar before it (the first from the ground) to its own */
function flights() {
  const L = []; for (let i = 0; i < B.n; i++) { const a1 = B.from + B.turn * i - 9.6, y1 = stump(i).y + B.lift, a0 = i ? a1 - B.turn + 12.8 : a1 - 56, y0 = i ? y1 - B.rise : B.y, n = i ? 7 : 10; for (let k = 0; k < n; k++) L.push({ i, k, n, a: lerp(a0, a1, (k + 0.5) / n) * D, half: (a1 - a0) / n / 2 * D, y: lerp(y0, y1, (k + 1) / (n + 1)) }); } return L;
}
export function* build(g, zone) {
  const M = new Mesher(4190), R = rng('mark:stones:beacon'), res = { fires: [], smokes: [] };
  /* the tooth, column by column; what is drawn is what is solid */
  M.at(0, 0, 0); for (const q of COLUMNS) {
    const P = (y, k = 1) => Array.from({ length: 6 }, (_, i) => { const a = (i + 0.5) / 6 * Math.PI * 2 + q.turn; return [B.x + q.x + Math.cos(a) * q.r * k, B.y + y, B.z + q.z + Math.sin(a) * q.r * k]; }), ys = [-6]; for (let y = -0.6 + q.cut; y < q.top - 0.8; y += 1.5 + ((q.hue * 7 + ys.length * 5) % 9) * 0.22) ys.push(y); ys.push(q.top); const head = q.top === HIGH, inner = head && Math.hypot(q.x, q.z) < CORE - 1.5;
    if (!inner) for (let j = 0; j + 1 < ys.length; j++) { const lo = P(ys[j], j % 2 ? 0.97 : 1), hi = P(ys[j + 1], j % 2 ? 0.97 : 1); M.ink(ROCK[(q.hue + j) % 4], SURF.plain, 0.09); for (let i = 0; i < 6; i++) { const k = (i + 1) % 6; M.tri(lo[i], hi[i], hi[k]); M.tri(lo[i], hi[k], lo[k]); } }
    const t = P(q.top, (ys.length - 2) % 2 ? 0.97 : 1), snowy = !head && q.top < HIGH * 0.97; M.ink(snowy ? SNOW : ROCK[q.hue], SURF.plain, 0.05); for (let i = 1; i < 5; i++) M.tri(t[0], t[i + 1], t[i]); const o = P(0).map((p) => [p[0], p[2]]); if (!inner || head) zone.prism(o, B.y - 6, B.y + q.top - 0.02); if (!head) zone.prism(o, 0, 0, B.y + q.top);
  }
  zone.prism(Array.from({ length: 12 }, (_, i) => [B.x + Math.cos(i / 12 * 6.283) * (CORE - 0.1), B.z + Math.sin(i / 12 * 6.283) * (CORE - 0.1)]), 0, 0, TOP);
  for (let i = 0; i < 9; i++) { const a = (178 + i * 9) * D, r = 2.3 + 0.3 * R(); M.at(B.x + Math.cos(a) * r, TOP, B.z + Math.sin(a) * r, -a).ink(SNOW, SURF.plain, 0.02).drum(0, -0.1, 0, 0.75, 0.2, 0.28, 8); }
  yield;
  /* the stumps, each a landing of the old stair broken off short, and between them the ends of its treads still in the rock */
  T_ = flights(); for (let i = 0; i < B.n; i++) {
    const q = stump(i), in0 = B.r - CORE + 0.5, half = (in0 + B.half) / 2, mid = (B.half - in0) / 2, c = Math.cos(q.a), s = Math.sin(q.a), th = i ? 0.42 : 0.6; M.at(q.x, q.y, q.z, -q.a);
    M.ink(OLD[i % 4], SURF.slab, 0.1).box(mid, -th, 0, half, th, B.half); for (let k = 0; k < 9; k++) M.ink(R.pick(OLD), SURF.stone, 0.12).box(B.half + R.range(-0.12, 0.12), -th + R.range(-0.25, 0.1), R.range(-1, 1), R.range(0.1, 0.26), R.range(0.14, 0.32), R.range(0.12, 0.3), R()); if (i) { M.ink(OLD[(i + 1) % 4], SURF.stone, 0.1).box(-in0 + 0.55, -1.3, 0, 0.7, 0.55, 0.75).box(-in0 + 0.35, -1.9, 0, 0.5, 0.4, 0.5); }
    zone.box(q.x + c * mid, q.z + s * mid, half, B.half, -q.a, i ? q.y - th * 2 : B.y - 2, q.y - 0.02); zone.floor(q.x + c * mid, q.z + s * mid, half, B.half, -q.a, q.y, !!i);
  }
  for (const t of T_) { const r = CORE + 0.1; M.at(B.x + Math.cos(t.a) * r, t.y, B.z + Math.sin(t.a) * r, -t.a).ink(OLD[(t.i + t.k) % 4], SURF.stone, 0.12).box(R.range(-0.2, 0.05), -0.13, 0, 0.3, 0.13, 0.24); }
  /* what fell, lying about its foot */
  for (let i = 0; i < 22; i++) { const a = R.range(-20, 200) * D, r = R.range(8.6, 12.4), k = R.range(0.25, 0.7), x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r, y = G.Land.heightAt(x, z); M.at(x, y + k * 0.2, z, R() * 3).ink(R.pick(OLD), SURF.stone, 0.12).box(0, 0, 0, k, k * 0.5, k * 0.75, R.range(-0.3, 0.3)); if (k > 0.45) zone.box(x, z, k * 0.8, k * 0.6, 0, y - 1, y + k * 0.6); }
  basket(M, zone, R); yield; { const m = M.mesh('mark:stones:beacon'); m.castShadow = m.receiveShadow = true; g.add(m); } yield;
  /* the pillars that stand for good, and the treads */
  piles = []; for (let i = 0; i < B.n; i++) { const q = stump(i), m = new THREE.Mesh(pillarGeo(), pillarMat()), y = q.y + B.lift; m.position.set(q.x, y, q.z); m.rotation.y = pillarTurn(q); m.scale.y = (B.lift + 0.25) / 6.4; m.name = 'mark:stones:pillar'; m.castShadow = m.receiveShadow = true; g.add(m); const f = zone.floor(q.x, q.z, 1.2, 1.2, 0, y); f.in = (a, b) => isUp(i) && a * a + b * b < 1.44; const s = zone.circle(q.x, q.z, B.wide, q.y - 0.6, y - 0.32); piles.push({ m, s, y }); }
  { const b = new Mesher(4191); b.ink(0xffffff, SURF.stone, 0.05).box(0, -0.15, 0, 1.72, 0.15, 0.5); for (let i = 0; i < 6; i++) b.box(-1.5 + i * 0.6, -0.34, 0, 0.26, 0.08, 0.3); const geo = b.mesh('t').geometry, ink = new THREE.Color(); treads = new THREE.InstancedMesh(geo, lambert({ color: 0xffffff, vertexColors: true }, { key: 'mark:tread' }), T_.length); treads.name = 'mark:stones:treads'; treads.castShadow = treads.receiveShadow = true; treads.frustumCulled = false; T_.forEach((t, i) => { treads.setColorAt(i, ink.set(OLD[(t.i * 3 + t.k) % 4])); const f = zone.floor(B.x + Math.cos(t.a) * B.r, B.z + Math.sin(t.a) * B.r, 1.7, Math.tan(t.half) * 8 + 0.12, -t.a, t.y); f.in = () => t.on === 1; }); g.add(treads); }
  lits = []; yield; flame = watchFire(g, B.x, TOP + 1.9, B.z); flame.f.name = 'mark:stones:flame'; flame.o.name = 'mark:stones:glow'; flame.f.scale.setScalar(0.8);
  { const q = [B.x + 4.4, B.z - 10.6]; stone = earnStone({ id: 'mark:stones:rise', zone: 'mark', x: q[0], z: q[1], y: G.Land.heightAt(...q) - 0.05, yaw: Math.PI, move: 'cloch:rise', form: 'small', grown: 0.35, r: 3.2, when: awake, then: () => {} }); }
  /* round each stump, a line that is lit where the next pillar is wanted (Session 4098); and the basket's, once there is a way up to it */
  for (let i = 0; i < B.n; i++) { const q = stump(i), l = new Lit(); l.ring(q.x, q.z, () => q.y + 0.03, 1.02, 0.17, 0.34).ring(q.x, q.z, () => q.y + 0.03, 1.24, 0.03); lits.push(l.mesh('mark:stones:lit', g)); } { const l = new Lit(); l.ring(B.x, B.z, () => TOP + 0.03, 1.5, 0.17, 0.34); lits.push(l.mesh('mark:stones:lit', g)); }
  addSpot({ id: 'mark:stones:beacon', zone: 'mark', x: B.x, z: B.z, y: TOP, r: 2.7, label: 'Light the beacon', when: () => !flag(LIT), act: light }); if (!W.wired) { W.wired = true; G.on('pillar', takes); } const was = zone.air; zone.air = (p, dt) => wind(p) || (was ? was(p, dt) : null); put(); return res;
}
/* the basket: iron, on a foot of old masonry, with the last of its wood grey in it */
function basket(M, zone, R) {
  M.at(B.x, TOP, B.z, 0.3); for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) { const a = (i + j * 0.5) / 8 * 6.283; M.ink(OLD[(i + j) % 4], SURF.stone, 0.12).box(Math.cos(a) * 0.62, 0.2 + j * 0.38, Math.sin(a) * 0.62, 0.3, 0.18, 0.27, -a); } zone.circle(B.x, B.z, 0.98, TOP - 1, TOP + 2.7);
  const I = 0x2b2320, y0 = 0.85, y1 = 2.55; M.ink(I, SURF.plain, 0.12); for (const [y, r, h] of [[y0, 0.62, 0.07], [1.6, 0.98, 0.06], [y1, 1.3, 0.1]]) M.drum(0, y, 0, r, r + 0.02, h, 14, false); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, c = Math.cos(a), s = Math.sin(a); bar(M, [c * 0.5, y0, s * 0.5], [c * 0.98, 1.6, s * 0.98], 0.045, I); bar(M, [c * 0.98, 1.6, s * 0.98], [c * 1.3, y1 + 0.05, s * 1.3], 0.045, I); if (i % 3 === 0) bar(M, [c * 1.3, y1, s * 1.3], [c * 1.42, y1 + 0.5, s * 1.42], 0.06, I); } M.drum(0, y0 - 0.04, 0, 0.6, 0.6, 0.06, 12);
  for (let i = 0; i < 15; i++) { const a = R() * 3.14, l = R.range(0.5, 0.95), c = Math.cos(a) * l, s = Math.sin(a) * l, y = 1.05 + i * 0.085; bar(M, [-c, y, -s], [c, y + R.range(-0.1, 0.14), s], 0.075, R.pick([0x5a5550, 0x4a4641, 0x6a655e])); }
}
const pose = (i, t, k) => { const r = lerp(CORE - 1.7, B.r, k); treads.setMatrixAt(i, _m.compose(_a.set(B.x + Math.cos(t.a) * r, t.y, B.z + Math.sin(t.a) * r), _q.setFromAxisAngle(UP, -t.a), _s)); };
const whole = (i) => isUp(i) && (!i || isUp(i - 1));
/* as the save has it */
function put() { W.who = Save.w; W.grow.length = 0; piles.forEach((q, i) => { q.m.visible = isUp(i); q.s.dead = !isUp(i); }); T_.forEach((t, i) => { t.on = whole(t.i) ? 1 : 0; t.t = 0; pose(i, t, t.on); }); treads.instanceMatrix.needsUpdate = true; burn(!!flag(LIT)); }
function burn(on) {
  flame.f.visible = flame.o.visible = on; if (on && !fire && G.fx) { fire = { x: B.x, y: TOP + 2.0, z: B.z, r: 1.5, zone: 'mark' }; G.fx.fires.push(fire); smoke = { x: B.x, y: TOP + 5, z: B.z, k: 2.2, zone: 'mark' }; G.fx.smokes.push(smoke); }
  if (!on && fire) { for (const [L, o] of [[G.fx.fires, fire], [G.fx.smokes, smoke]]) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); } fire = smoke = null; }
}
function light() { setFlag(LIT); burn(true); G.sound?.play('torch_light', { vol: 1, at: _a.set(B.x, TOP + 2, B.z) }); say('spell_hit', _a, 0.6); G.cam?.shake(0.2); G.emit('banner', 'The Beacon Burns', 'They can see it from the city'); G.emit('save'); }
/* a pillar is asked for: on a stump it comes up in the stump's middle, and stays */
function takes(q) {
  if (q.zone !== 'mark' || !piles.length) return; for (let i = 0; i < B.n; i++) { const s = stump(i); if (isUp(i) || Math.abs(q.y - s.y) > 0.4 || Math.hypot(q.x - s.x, q.z - s.z) > B.half * 1.5) continue; q.x = s.x; q.z = s.z; q.y = q.top = s.y; q.high = B.lift; q.thin = true; q.up = () => raised(i); return; }
}
function raised(i) {
  setFlag(UPF(i)); piles[i].m.visible = true; piles[i].s.dead = false; Looks.landed(stump(i).x, stump(i).y, stump(i).z, 1.6); let n = 0; for (const j of [i, i + 1]) if (j < B.n && whole(j)) T_.forEach((t, m) => { if (t.i === j && !t.on && !t.t) { t.t = 1e-6; t.wait = 0.45 + 0.16 * n++; W.grow.push(m); } });
  if (!W.said) { W.said = 1; G.emit('note', 'It stands, and the old treads come back to it'); } G.emit('save');
}
/* what is asked, and where: the next stump is lit, and the key is said until two pillars stand */
function guide(dt, p, d) {
  const next = [...Array(B.n).keys()].findIndex((i) => !isUp(i)), can = awake() && hasMove('cloch', 'rise'), lit = flag(LIT); W.wait = can && !lit && d < 30 ? (W.wait || 0) + dt : 0; if (next !== W.next) { W.next = next; W.wait = 0; }
  lits.forEach((l, i) => { const q = i < B.n ? stump(i) : { x: B.x, z: B.z, y: TOP }; l.call(can && !lit && i === (next < 0 ? B.n : next), Math.hypot(p.pos.x - q.x, p.pos.z - q.z, p.pos.y - q.y), dt, W.wait); });
  if (!can || lit || d > 16 || next < 0 || !p.grounded || Stone.pillars.some((k) => k.up)) return; const q = stump(next), at = Math.hypot(p.pos.x - q.x, p.pos.z - q.z) < B.half * 1.5 && Math.abs(p.pos.y - q.y) < 0.5, up = next && Math.hypot(p.pos.x - stump(next - 1).x, p.pos.z - stump(next - 1).z) < 1.5 && p.pos.y > stump(next - 1).y + B.lift - 0.4;
  if (at) { if (next < 2) Hint.ask('Hold right click and press Space', 'Hold LB and press A', 'Stone comes up under you'); else if (W.wait > 8) Hint.ask('Hold right click and press Space', 'Hold LB and press A', ''); }
  else if (!next && p.pos.y < q.y + 2.5) Hint.ask('', '', 'Stand on the lit stump of the old stair');
  else if (up && next < 4) Hint.ask('Space', 'A', 'Jump to the next one. Wait for the wind to drop');
}
/* the wind off the range: still, a moment's warning, and a gust. It takes only one who is off their feet */
export const WIND = { still: 2.9, warn: 0.75, blow: 1.5, push: 3.3 }; const OFF = { x: 0, z: 0 }, near = (p) => p.zone === 'mark' && Math.hypot(p.pos.x - B.x, p.pos.z - B.z) < 13 && p.pos.y > B.y - 1 && p.pos.y < TOP + 9;
function wind(p) { if (!W.k || p.grounded || p.dead || !near(p) || p.pos.y < B.y + 2) return null; OFF.x = W.x * WIND.push * W.k; OFF.z = W.z * WIND.push * W.k; return OFF; }
export function tick(dt, p) {
  if (!piles.length || G.zone !== 'mark') return; if (W.who !== Save.w) put();
  if (W.grow.length) { for (const m of [...W.grow]) { const t = T_[m]; if ((t.wait -= dt) > 0) continue; if (!t.t || t.t < 1e-5) { G.sound?.play('rock_rise', { vol: 0.35, pitch: 1.3 + 0.05 * t.k, at: _a.set(B.x + Math.cos(t.a) * 6, t.y, B.z + Math.sin(t.a) * 6) }); Looks.dustAt(_a.x, t.y - 0.3, _a.z, 3, 0.8); } t.t = Math.min(1, t.t + dt / 0.42); pose(m, t, 1 - (1 - t.t) ** 3); if (t.t >= 1) { t.on = 1; W.grow.splice(W.grow.indexOf(m), 1); } } treads.instanceMatrix.needsUpdate = true; }
  const d = Math.hypot(p.pos.x - B.x, p.pos.z - B.z); W.k = 0; if (d < 160) guide(dt, p, d); if (d > 60) return; const c = G.t % (WIND.still + WIND.warn + WIND.blow), w = c - WIND.still, on = near(p) && p.pos.y > B.y + 2; W.k = w > WIND.warn ? smooth(0, 0.2, w - WIND.warn) * smooth(WIND.blow, WIND.blow - 0.35, w - WIND.warn) : 0;
  if (w > 0 && W.last <= 0 && on) say('gust_big', p.pos, 0.5); W.last = w; if (w > 0) for (let i = Math.ceil(dt * (w > WIND.warn ? 240 : 80)); i > 0; i--) { const s = (Math.random() - 0.5) * 18, y = Math.random() * (TOP - B.y + 3), v = 11 + Math.random() * 6; G.fx?.soft.emit(B.x - W.x * 11 - W.z * s, B.y + y, B.z - W.z * 11 + W.x * s, W.x * v, -0.4, W.z * v, 1.3, 0.09, 0.93, 0.96, 1, 0.5, 0, 0.1, 0.3); }
  /* one who falls from it falls in what the wind has heaped there */
  if (d < 16 && d > 3 && !p.grounded && !p.dead && p.pos.y > B.y - 6 && p.vel.y < -9) { p.softFall = true; W.snow = p.vel.y; } else if (W.snow && p.grounded) { if (p.pos.y < B.y + 1.6) { for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3; G.fx?.soft.emit(p.pos.x + Math.cos(a) * 0.4, p.pos.y + 0.2, p.pos.z + Math.sin(a) * 0.4, Math.cos(a) * v, 1.5 + Math.random() * 3.4, Math.sin(a) * v, 0.8 + Math.random() * 0.5, 0.3, 0.94, 0.96, 1, 0.55, 5, 0.5, 1); } say('body_land', p.pos, 0.7); } W.snow = 0; }
}
mapMark('mark', 'The Beacon', B.x, B.z, 'tower', { side: 's', small: true, at: 'at the beacon under the north road', near: 40 });
