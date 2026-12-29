/* global THREE */
/* The gorge under the pass, and the boulders (Session 4100; the Mark's piece 15). The road north runs along a ledge over a deep valley, and here a gorge is cut clean across both: nobody goes on to the pass.
   Everything is said by the road: `at(u, v)`, u metres to its right (east) and v metres along it, north, from the middle of the gorge.

   SEEN       a road that ends at a gorge; on the other lip a stone as tall as a tower, that leans out over it; and two trolls before its foot, who throw rocks at whoever comes near
   ONCE       behind a heap of boulders is the old stone, and it gives boulders of one's own. By the road a lesser stone leans over it, its foot lit: one thrown at the foot, and it comes down across the road.
              That is what is asked of the great one, seen small; and it lies there as the next thing to stand behind
   IN EARNEST from behind it, theirs come at you and yours go back. A troll that is beaten goes over the edge
   FOR GOOD   the foot of the great stone is lit, with nobody before it now. Two at that and it falls over the gorge, on whoever is in its way, and the road goes on over it (`mark:stones:gorge`)

   The old stone gives magicka back on all of the near side until that is done, and takes the wait off the spell. One who falls in is on the lip again, a seventh of their health the worse */
import { G, say } from '../game/ctx.js';
import { S as Save, flag, setFlag } from '../game/state.js';
import { earnStone } from '../game/earned.js';
import { Boulders } from '../game/bouldercast.js';
import { strike } from '../game/combat.js';
import { theirs } from '../game/challenge.js';
import { fadeTo } from '../game/play.js';
import { T as BLOWS, TROLL, TrollMind } from '../actors/troll.js';
import { SnowAnim, lump as capped, snowBody } from './mark-wild-troll.js';
import { lambert } from '../render/shared.js';
import { dampAngle, lerp, rng, sat, smooth } from '../core/util.js';
import { mapMark } from './mapmarks.js';
import { Mesher, SURF } from './kit.js';
import * as Land from './land.js';
import { awake } from './mark-stones-plan.js';
import { Hint, Lit } from './mark-stones-hint.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _t = new THREE.Quaternion(), UP = new V3(0, 1, 0);
export const C = { x: -489, z: -792, y: 225, deep: 146, half: 10.4 }, DONE = 'mark:stones:gorge', FIRST = 'mark:stones:gorge-first';
const DX = 0.363, DZ = -0.932, YAW = Math.atan2(-DX, -DZ);   /* the road's way here: north, and a little east */
export const at = (u, v) => [C.x - DZ * u + DX * v, C.z + DX * u + DZ * v], uv = (x, z) => { const a = x - C.x, b = z - C.z; return [-DZ * a + DX * b, DX * a + DZ * b]; };
/* the great stone: where its foot is, how long it is over that, half its breadth and half its thickness, how far it leans; and the lesser one, that lies along u */
export const GREAT = { u: 0, v: 23, y: C.y - 0.5, long: 41.5, foot: 3, w: 2.3, t: 1.1, lean: 0.3, hits: 2 }, LESS = { u: -6.6, v: -27, y: C.y + 0.6, long: 10.6, foot: 1.4, w: 0.95, t: 0.68, lean: 0.26 };
export const COVER = { u: 1.8, v: -42 }, STONE = [5.6, -46.8], POSTS = [[-2.5, 15.9], [2.5, 16.7]];
export const LAND = { box: [C.x - 190, C.x + 190, C.z - 130, C.z + 130], y(x, z, h) {
  const [u, v] = uv(x, z); if (Math.abs(v) > 60 || u < -66 || u > 176) return h;
  /* the ledge the road is on is a broad shelf either side */
  const k = smooth(-12.5, -8, u) * smooth(18, 13.5, u) * (v < 0 ? smooth(-60, -48, v) : smooth(50, 38, v)); if (k > 0) h = lerp(h, C.y + 0.18 * Math.sin(u * 0.9) * Math.sin(v * 0.7), k);
  const w = Math.abs(v + (2.4 * Math.sin(u * 0.13) + 1.3 * Math.sin(u * 0.31 + 1)) * smooth(9, 20, Math.abs(u - 2))), c = smooth(C.half + 2.6, C.half - 0.6, w) * smooth(-62, -36, u) * smooth(172, 134, u); return c > 0 ? lerp(h, Math.min(h, C.deep), c) : h;
} };
export const CLEAR = [{ x: C.x, z: C.z, r: 58 }];

/* ---------------- the two on the far side: the snow troll's body and the cave troll's blows (never asleep, never under the snow), and what they do while nobody can come at them is throw */
/* they are seen before they are felt. At first sight of somebody, and at each thing that is done here, both throw up their arms and roar, and no rock comes until they have; and one who waits for its turn beats the air. Bigger than their kind and darker, or at forty metres in the snow they are a white bush */
const GREET = { ...BLOWS.throw, name: 'gorge_roar', troll: undefined, dig: undefined, throwAt: undefined, dur: 2.4, noHit: true, dmg: 0 }, BIG = 1.3, SKIN = 0xa3937c;
class Waiting extends SnowAnim { want(s, v) { const D = super.want(s, v), A = s.action, roar = A && A.def === GREET, up = roar ? smooth(0, 0.4, A.t) * smooth(2.4, 1.9, A.t) : !A && s.mode !== 'dead' && s.mode !== 'stagger' && this.of.ai === 'fight' ? 0.8 : 0; if (up) { const q = Math.sin(this.t * (roar ? 11 : 5)), h = (k, e) => [k * lerp(1.38, 1.5, up), lerp(1.28, 3.9 + 0.55 * e, up), lerp(-1.0, -0.35, up)]; D.L = h(1, q); D.R = h(-1, roar ? q : -q); D.jaw = roar ? 1 : 0.5; D.lean = lerp(D.lean ?? 0.28, -0.12, up); D.direct = false; } return D; } }
const FLING = { ...BLOWS.throw, name: 'gorge_throw', speed: 24, lead: 0.3, dmg: 0.8, range: 80 }, T = { who: null, turn: 0, hits: 0, fall: 0, ang: GREAT.lean, small: LESS.lean, sv: 0, gv: 0, safe: null, back: 0, idle: 0, wasD: false, felled: 0, lost: 0, over: 0 };
const reaches = (p) => { const [u, v] = uv(p.pos.x, p.pos.z); return v > -60 && v < 9 && Math.abs(u) < 34 && p.pos.y > C.y - 12; };
function think(e, dt, tg) {
  const p = tg, home = POSTS[e.id.endsWith('0') ? 0 : 1], pin = !p || uv(p.pos.x, p.pos.z)[1] < 9; if (pin) { const [x, z] = at(...home); e.pos.x += (x - e.pos.x) * Math.min(1, dt * 4); e.pos.z += (z - e.pos.z) * Math.min(1, dt * 4); } if (e.mode === 'hurt' || e.mode === 'stagger') { if (pin) e.vel.x = e.vel.z = 0; return false; } if (!p || p.dead) { e.vel.x = e.vel.z = 0; if (e.act) e.runMove(dt); return true; } const [, v] = uv(p.pos.x, p.pos.z); if (v > 9 && p.pos.y > C.y - 8) return false;   /* (one who has got across has a troll before them, as anywhere) */
  e.vel.x = e.vel.z = 0; if (e.act) { if (!e.runMove(dt)) { e.mode = 'move'; e.act = null; } return true; } e.mode = 'move'; const on = reaches(p); e.ai = on ? 'fight' : 'idle'; if (!on) { e.sawT = 0; return true; }
  e.yaw = dampAngle(e.yaw, e.yawTo(p), 2.5, dt); const st = 1 + (has() ? 1 : 0) + (flag(FIRST) ? 1 : 0); e.sawT = (e.sawT || 0) + dt; if (e.sawT < 1.5) return true; /* (the picture is still coming up) */ if (e.greeted !== st && !p.rapt) { e.greeted = st; T.turn = Math.max(T.turn, 2.7); e.startMove(GREET); say('boss_roar', e.pos, 1); return true; } if (T.turn > 0 || p.rapt || T.felled || T.back || !G.control) return true; T.turn = 2.5; e.startMove(FLING); return true;
}
const KIND = { ...TROLL, name: 'Troll', hp: 400, armor: 0, posture: 9999, sight: 70, leash: 22, boss: false, unique: true, gold: [0, 0], loot: [], think, attach(f, R) { f.rig = snowBody(); f.rig.mesh.material.color.set(SKIN); f.rig.root.scale.setScalar(BIG); f.anim = new Waiting(f.rig, R); f.anim.of = f; f.mind = new TrollMind(f); f.heavies = false; f.noGrave = true; } };
export const FOES = POSTS.map(([u, v], i) => { const [x, z] = at(u, v); return { kind: 'snowtroll', id: 'mark:stones:troll:' + i, x, z, yaw: YAW + Math.PI, zone: 'mark', own: KIND, alone: true, asIs: true }; });
const trolls = () => G.foes.filter((f) => f.id.startsWith('mark:stones:troll:')), standing = () => trolls().filter((f) => !f.dead && !f.gone);

/* ---------------- what is built ---------------- */
const ROCK = [0x34383f, 0x2d3037, 0x3a3f46, 0x30343b], SNOW = 0xe3eaf2;
let great = null, less = null, lits = null, solids = null, floor = null, stone = null;
/* a standing stone of the old kind: rough, a little narrower as it goes up, broken off aslant. Its own y is its length, from under its foot; `w` is half its breadth (x), `t` half its thickness (z) */
function monolith(o, seed) {
  const M = new Mesher(seed), R = rng('mark:stones:mono:' + seed), n = Math.round(o.long / (o.w * 0.9)), P = [[-1, -0.5], [-0.66, -1], [0.7, -1], [1, -0.42], [0.94, 0.62], [0.5, 1], [-0.62, 0.94], [-1, 0.45]];
  const ring = (i) => { const k = i / n, y = lerp(-o.foot, o.long - o.foot, k), w = o.w * (1.0 - 0.3 * k ** 3 + 0.05 * Math.sin(k * 11 + seed)), t = o.t * (1.0 - 0.16 * k), cut = (x) => (i === n ? -0.55 * (x + o.w) : i === n - 1 ? -0.2 * (x + o.w) : 0); return P.map(([a, b], j) => { const g = i ? R.range(-0.09, 0.09) * o.w : 0, x = a * w + g; return [x, y + cut(x) + (i && i < n ? R.range(-0.22, 0.22) * o.w : 0), b * t + (Math.abs(b) > 0.9 ? g * 0.3 : g * 0.7)]; }); };
  let a = ring(0); for (let i = 1; i <= n; i++) { const b = ring(i); for (let j = 0; j < 8; j++) { const q = (j + 1) % 8, c = ROCK[Math.floor(R() * 4)]; M.ink(c, SURF.plain, 0.12); if ((i + j) % 2) { M.tri(a[j], b[j], b[q]); M.tri(a[j], b[q], a[q]); } else { M.tri(a[j], b[j], a[q]); M.tri(a[q], b[j], b[q]); } } a = b; }
  M.ink(SNOW, SURF.plain, 0.03); for (let j = 1; j < 7; j++) M.tri(a[0], a[j + 1], a[j]); return M;
}
/* where a point `s` metres up a stone is, and `f` out from its middle on the side it leans to, as it leans by `k`. The great one leans down the road, the lesser one across it */
const up = (o, s, f, k, w = 0) => { const a = s * Math.sin(k) + f * Math.cos(k), y = o.y + s * Math.cos(k) - f * Math.sin(k), [x, z] = o === GREAT ? at(o.u + w, o.v - a) : at(o.u + a, o.v + w); return [x, y, z]; };
function pose(o, m, k) { const [x, z] = at(o.u, o.v); m.position.set(x, o.y, z); _q.setFromAxisAngle(UP, YAW + (o === GREAT ? 0 : Math.PI / 2)); /* its own -z is the way it leans to */ if (o === GREAT) _q.setFromAxisAngle(UP, YAW + Math.PI); else _q.setFromAxisAngle(UP, YAW - Math.PI / 2); _t.setFromAxisAngle(_a.set(1, 0, 0), -k); m.quaternion.copy(_q).multiply(_t); m.updateMatrix(); }
const FELL = Math.PI / 2;
export function* build(g, zone) {
  const M = new Mesher(4100), R = rng('mark:stones:gorge'), H = Land.heightAt, res = { foes: [] };
  const mat = lambert({ vertexColors: true }), G0 = [0, 1, 2, 3].map((k) => capped(70 + k, 1, 1, 0.86)), rocks = [], rock = (u, v, r, solid = 0.9, sink = 0.2) => { const [x, z] = at(u, v), y = H(x, z); if (Math.min(H(x + 1, z), H(x - 1, z), H(x, z + 1), H(x, z - 1)) < C.y - (u > 12 ? 2.2 : 0.8)) return; /* (never one that hangs over the edge) */ rocks.push([x, y + r * sink, z, r, R() * 6]); if (solid) zone.circle(x, z, r * solid, y - 2, y + r * (sink + 0.72)); };
  /* the heap one comes to first, with the stone behind it */
  for (const [u, v, q] of [[COVER.u - 1.2, COVER.v, 1.9], [COVER.u + 1.4, COVER.v + 0.4, 2.25], [COVER.u + 4.2, COVER.v, 2.1], [COVER.u + 6.4, COVER.v + 0.5, 1.6], [COVER.u - 3.2, COVER.v + 0.3, 0.8], [COVER.u + 0.4, COVER.v - 2, 0.55]]) rock(u, v, q, 0.92, 0.42);
  /* the shelf's outer edge: a bank of stones all along, so that nobody walks off it backwards; and what has broken from the lip */
  for (let v = -53; v < 44; v += R.range(1.1, 1.7)) if (Math.abs(v) > 12.6) rock(13.2 + R.range(-0.7, 0.5), v, R.range(0.6, 1.25), 0.95); for (const k of [-1, 1]) for (let i = 0; i < 12; i++) { const u = R.range(-8, 11); if (Math.abs(u) > 3) rock(u, k * R.range(13, 16.5), R.range(0.14, 0.42), 0); }
  /* the trolls': a heap of stones to throw, and what they have eaten */
  for (let i = 0; i < 15; i++) rock(R.range(6.2, 9.6), R.range(15, 21), R.range(0.35, 0.7), 0, i > 9 ? 1.1 : 0.3); { const [x, z] = at(7.9, 18); zone.circle(x, z, 2, H(x, z) - 1, H(x, z) + 1.1); }
  /* about the great one's foot, the ground it has broken */
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, u = GREAT.u + Math.cos(a) * R.range(2.9, 3.7), v = GREAT.v + 0.6 + Math.sin(a) * 2.3; if (Math.abs(u) > 2.2) rock(u + Math.sign(u) * 0.9, v, R.range(0.6, 1.1), 0.85); /* (never where the road will go) */ } { const [x, z] = at(LESS.u - 1.3, LESS.v); void x; void z; } rock(LESS.u - 1.5, LESS.v + 0.6, 0.9, 0.85); rock(LESS.u - 1.2, LESS.v - 1, 0.7, 0.85); yield;
  { const O = new THREE.Object3D(); G0.forEach((geo, k) => { const L = rocks.filter((_, i) => i % 4 === k), m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, z, q, a], i) => { O.position.set(x, y, z); O.rotation.set(0, a, 0); O.scale.setScalar(q); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.name = 'mark:stones:gorge-rocks' + k; m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); }); }
  for (let i = 0; i < 11; i++) { const [x, z] = at(R.range(-8, -4.5), R.range(16, 23)); M.at(x, H(x, z) + 0.06, z, R() * 6).ink(0xcfc6b0, SURF.plain, 0.06).log(0, 0, 0, 0.05, R.range(0.2, 0.5), 6, 0); } M.at(0, 0, 0); { const m = M.mesh('mark:stones:gorge'); m.castShadow = m.receiveShadow = true; g.add(m); } yield;
  /* the two that lean (`hang`: neither is stood on as it is drawn: world/mark-tops.js) */
  great = monolith(GREAT, 4101).mesh('mark:stones:hang-great'); less = monolith(LESS, 4102).mesh('mark:stones:hang-lesser'); for (const m of [great, less]) { m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.frustumCulled = false; g.add(m); } yield;
  const foot = (o, r) => { const [x, z] = at(o.u, o.v); return zone.circle(x, z, r, C.y - 4, C.y + 7); }, [gx, gz] = at(GREAT.u, 5.1), rot = Math.atan2(-DZ * 0 - DX, -DZ) /* its own z is the road */;
  const [lx, lz] = at(LESS.u + 4.9, LESS.v); solids = { great: foot(GREAT, 2.0), less: foot(LESS, 1.0), lying: zone.box(lx, lz, 4.7, LESS.w * 0.95, Math.atan2(-DX, -DZ), C.y - 1, C.y + 1.22) };
  /* the bridge: flat along its top, and at either end a slope of what it broke */
  const top = C.y + 0.6, len = 21.4; floor = zone.floor(gx, gz, 2.05, len, rot, (a, b) => { const e = len - Math.abs(b); return top - 0.62 * (1 - sat(e / 1.9)); }); floor.in = () => T.wasD;
  const lit = (o, s0, s1, name, wide) => { const l = new Lit(); for (const w of wide) { const a = up(o, s0, o.t + 0.05, o.lean, w), b = up(o, s1, o.t * 0.99 + 0.05, o.lean, w), c = up(o, s0, o.t, o.lean, w + 1); l.line(a, b, 0.2 * o.w, 0.3 * o.w, { side: [c[0] - up(o, s0, o.t, o.lean, w)[0], 0, c[2] - up(o, s0, o.t, o.lean, w)[2]] }); } return l.mesh(name, g); };
  lits = { great: lit(GREAT, 1.1, 5.4, 'mark:stones:lit', [-1.3, 0, 1.3]), less: lit(LESS, 0.2, 2.7, 'mark:stones:lit', [-0.45, 0.35]) };
  { const [x, z] = at(...STONE); stone = earnStone({ id: 'mark:stones:boulders', zone: 'mark', x, z, y: H(x, z) - 0.05, yaw: YAW + Math.PI + 0.35, move: 'cloch:cast', cast: 'boulders', form: 'small', grown: 0.3, r: 3.2, when: awake }); }
  if (!T.wired) { T.wired = true; const r = (o, q) => (out) => { out.set(...up(o, q, o.t, o.lean)); return true; }, a = r(LESS, 1.5), b = r(GREAT, 3.2); Boulders.marks.push({ zone: 'mark', r: 1.25, at: (o) => has() && !flag(FIRST) && !T.felled && a(o), hit: () => fells() }, { zone: 'mark', r: 2.3, at: (o) => has() && !flag(DONE) && !T.felled && !standing().length /* (they stand before it) */ && b(o), hit: () => struck() }); G.on('boulder', met); }
  put(); return res;
}
const has = () => !!(Save.c.casts || {}).boulders;
/* as the save has it */
function put() { T.who = Save.w; T.felled = T.back = T.hits = 0; T.sv = T.gv = 0; T.wasD = !!flag(DONE); T.ang = T.wasD ? FELL : GREAT.lean; T.small = flag(FIRST) ? FELL : LESS.lean; T.safe = null; T.turn = 1.5; pose(GREAT, great, T.ang); pose(LESS, less, T.small); ends(); }
function ends() { solids.great.dead = T.wasD; solids.less.dead = T.small >= FELL; solids.lying.dead = T.small < FELL; }
const dust = (u, v, n, k = 1) => { for (let i = 0; i < n; i++) { const [x, z] = at(u + (Math.random() - 0.5) * 5 * k, v + (Math.random() - 0.5) * 3 * k), a = Math.random() * 6.283, s = (1 + Math.random() * 4) * k; G.fx?.soft.emit(x, C.y + 0.4 + Math.random(), z, Math.cos(a) * s, 0.6 + Math.random() * 2.4 * k, Math.sin(a) * s, 1 + Math.random() * 1.3, 0.5 * k, 0.8, 0.82, 0.85, 0.5, 2, 0.8, 1.4); } };
function fells() { setFlag(FIRST); T.sv = 0.5; say('rock_rise', _a.set(...up(LESS, 1, 0, LESS.lean))); G.cam?.shake(0.3); G.emit('save'); }
function struck() {
  T.hits++; T.idle = 0; const [x, y, z] = up(GREAT, 3, GREAT.t, GREAT.lean); say('boss_slam', _a.set(x, y, z), 0.8); G.cam?.shake(0.35); dust(0, 21, 26, 1.2); if (T.hits < GREAT.hits) { T.ang += 0.035; pose(GREAT, great, T.ang); G.emit('note', 'It moved. Once more.'); return; }
  T.felled = 1e-6; T.gv = 0.06; setFlag(DONE); G.emit('save'); G.sound?.play('rock_rise', { vol: 1.5, pitch: 0.45, at: _a, carry: [30, 200] });
}
/* a boulder at a troll that nobody can come at: the first makes it reel, and the second takes it over the edge, whatever the boulder does to one elsewhere */
function met(s) { const f = s.on, p = G.player; if (!f || f.dead || !String(f.id).startsWith('mark:stones:troll:') || uv(p.pos.x, p.pos.z)[1] > 9) return; T.idle = 0; f.knocks = (f.knocks || 0) + 1; if (f.knocks >= 2) strike(p, f, { name: 'boulder', spell: true, dmg: 1, big: true, unblockable: true }, { n: ++p.swingN, charge: 400 }, f.centre(new V3()), f.pos.x - DX, f.pos.z - DZ); }
/* it comes down: on trolls who are under it, and on you, whom it does not kill */
function lands() {
  T.wasD = true; T.felled = 0; T.ang = FELL; ends(); const p = G.player; for (let v = -15; v < 22; v += 2.5) if (Math.abs(v) > 9) dust(0, v, 16, 1.5); G.sound?.play('boss_slam', { vol: 1.6, pitch: 0.6, at: _a.set(at(0, -10)[0], C.y, at(0, -10)[1]), carry: [40, 260] }); G.cam?.shake(1);
  const n = ++p.swingN; for (const f of standing()) { const [u, v] = uv(f.pos.x, f.pos.z); if (Math.abs(u) < GREAT.w + f.radius && v < 22.5) strike(p, f, { name: 'boulder', spell: true, dmg: 1, big: true, unblockable: true }, { n, charge: 400 }, f.centre(new V3()), f.pos.x - DX, f.pos.z - DZ); }
  const [u, v] = uv(p.pos.x, p.pos.z); if (Math.abs(u) < GREAT.w + 0.5 && v < 22.5 && v > -16.5 && p.pos.y < C.y + 3 && !p.dead) { hurt(p, 0.3); p.pos.y = C.y + 0.65; p.vel.x += -DZ * 7 * (u < 0 ? -1 : 1); p.vel.z += DX * 7 * (u < 0 ? -1 : 1); }
  G.emit('banner', 'The Road Goes On', 'The great stone lies across the gorge'); G.emit('save');
}
const hurt = (p, k) => { p.hp = Math.max(1, p.hp - p.hpMax * k * theirs()); G.emit('playerHurt'); say('hurt', p.pos); };
/* one who goes over the edge is on it again */
function falls(p) {
  if (p.grounded && !p.dead) { const [u, v] = uv(p.pos.x, p.pos.z); if (Math.abs(v) > 12.6 || T.wasD && Math.abs(u) < 1.7) { if (!p.steep && p.pos.y > C.y - 3 && u > -8 && u < 12.6) { T.safe = T.safe || new V3(); if (Math.abs(v) > 13.6) T.safe.copy(p.pos); } else if (p.pos.y < C.y - 14) T.safe = null; } return; }
  if (T.back || !T.safe || p.dead || p.gliding || p.pos.y > T.safe.y - 11 || p.vel.y > -9) return; T.back = 1; T.over++; G.control = false; hurt(p, 1 / 7);
  fadeTo(1, 0.25, () => { p.vel.set(0, 0, 0); p.pos.copy(T.safe); p.airT = 0; p.grounded = true; p.fallFrom = undefined; G.cam.snap(p); T.back = 0; G.control = true; fadeTo(0, 0.6); });
}
function guide(dt, p, u, v) {
  const d = Math.hypot(u, v), done = flag(DONE), can = has() && awake(), first = flag(FIRST), near = v < 0 && d < 66 && p.pos.y > C.y - 12, foes = standing(), L = G.gatecast && G.gatecast.live, out = L && L.id === 'boulders' ? L.b.length : 0; T.idle = can && !done && near ? T.idle + dt : 0; const calm = Math.min(T.idle, 40);
  lits.less.call(can && !first, 8, dt, calm); lits.great.call(can && first && !done && !T.felled && !foes.length, 5, dt, calm); if (T.small >= FELL) lits.less.m.visible = false; if (T.felled || done) lits.great.m.visible = false;
  if (!near || done || T.felled || !awake()) return; if (!has()) { if (d < 62) Hint.ask('', '', 'Get behind the boulders, and touch the stone'); return; }
  if (Save.c.spell !== 'boulders') return Hint.ask('3', '←', 'The Boulders, in place of your other spell'); const hide = first && v < -31 && foes.length;
  if (hide) Hint.ask('', '', 'Run to the fallen stone, and get behind it'); else if (!out) Hint.ask('F', 'LT', 'Boulders come up beside you'); else Hint.ask('F', 'LT', !first ? 'Throw one at the lit foot of the leaning stone' : foes.length ? 'Throw one at a troll' : 'Throw one at the lit foot of the great stone');
}
export const Gorge = { T, uv, at, standing, has };
export function tick(dt, p) {
  if (!great || G.zone !== 'mark') return; if (T.who !== Save.w) put(); const [u, v] = uv(p.pos.x, p.pos.z), d = Math.hypot(u, v); T.turn -= dt;
  if (T.small < FELL && flag(FIRST)) { T.sv += 5.5 * Math.sin(T.small) * dt; T.small = Math.min(FELL, T.small + T.sv * dt); if (T.small >= FELL) { ends(); say('boss_slam', _a.set(...up(LESS, 5, 0, FELL)), 1); G.cam?.shake(0.6); dust(-2, LESS.v, 34, 1.1); if (Math.abs(v - LESS.v) < 1.6 && Math.abs(u + 1.6) < 5.5 && p.pos.y < C.y + 2) { p.pos.x -= DX * 2; p.pos.z -= DZ * 2; hurt(p, 0.1); } } pose(LESS, less, T.small); }
  if (T.felled) { T.gv += 1.15 * Math.sin(T.ang) * dt; T.ang = Math.min(FELL, T.ang + T.gv * dt); pose(GREAT, great, T.ang); if (Math.random() < dt * 40) dust(0, 22, 2, 1); if (T.ang >= FELL) lands(); }
  /* one who is close behind the fallen stone, or the first heap, is behind it: a rock at them is a rock at that. (It is as high as the chest, to see and to throw over, and theirs come down from above) */
  for (const f of trolls()) { const s = f.mind && f.mind.shot, k = f.mind && f.mind.rock; if (k && !k.dark) { k.dark = true; k.material = k.material.clone(); k.material.color.multiplyScalar(0.42); } if (!s || s.met) continue; s.met = true; const w = T.small >= FELL && Math.abs(u + 1.8) < 5 && v < LESS.v && v > LESS.v - 4.4 && p.grounded ? [u, LESS.v + 0.8, C.y + 0.75] : Math.abs(u - 3.4) < 4.6 && v < COVER.v && v > COVER.v - 7 ? [u, COVER.v + 1.6, C.y + 1] : null; if (!w) continue; const [x, z] = at(w[0], w[1]), q = Math.hypot(x - s.p.x, w[2] - s.p.y, z - s.p.z) / FLING.speed; s.v.set((x - s.p.x) / q, (w[2] - s.p.y) / q + 7 * q, (z - s.p.z) / q); }
  /* a troll that is beaten goes over the edge; and none is there once there is a bridge */
  for (const f of trolls()) { if (f.dead) { const q = uv(f.pos.x, f.pos.z); if (f.deadT < 5 && q[1] > 8 && !T.wasD) { const k = 7 * smooth(0.35, 0.9, f.deadT); f.vel.x = -DX * k; f.vel.z = -DZ * k; } else if (f.pos.y < C.y - 40 || T.wasD && f.deadT > 6) f.gone = true; } else if (T.wasD && !T.felled) f.gone = true; if (f.gone) f.rig.root.visible = false; }
  if (d > 130) return; falls(p); if (d < 90) guide(dt, p, u, v);
  if (has() && awake() && !flag(DONE) && v < 0 && v > -58 && p.pos.y > C.y - 6 && !p.dead) { const W = Save.c.waits; if (W && W.boulders) delete W.boulders; if (p.mp < p.mpMax) p.mp = Math.min(p.mpMax, p.mp + 40 * dt); }
}
mapMark('mark', 'The Gorge', C.x, C.z, 'post', { small: true, at: 'at the gorge under the pass', near: 45 });
void _b; void stone;
