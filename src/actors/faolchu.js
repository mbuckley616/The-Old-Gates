/* global THREE */
// The Faolchú, the first great fight (backlog 5.7; Session 3681). What it is and every word it is given is Michael's
// (docs/lore_canon.md, "Named antibodies"; docs/quest_writing.md, "In-fight log lines"). It stands on its test links
// only: no region's table has it, and without the world's flag `faolchu` nothing here is made. The body and how it moves
// are actors/faolchu-body.js; what is heard, actors/faolchu-sounds.js. All of the fight is here.
//
// HOW IT IS READ. The seam down its back is the tell, and it is on the body, never on the ground:
// - the light runs up the seam from the rump to the neck, with a sound that climbs, and it leaps as the light arrives. A
//   dip with no light in the seam is a lie;
// - an arm says which side it is coming from by where it is drawn; an open hand, held out flat, is for a shield;
// - the seam hanging open is the time to strike: nothing guards it then (`GAPE`).
// THE HUNT (all its health to two thirds). It runs a ring about you and comes in: over you in one leap, or for one bite and
//   away. A roll through the leap leaves you at its flank as it lands; walking backward from it is walking into the jaws.
// THE ARMS (to one third). The seam tears and it stands. Rakes from either side in runs of two and three, both hands down
//   from above (which stick in the earth), both in from the sides at once (nothing stands under them but the jaws). One who
//   holds a guard up has it caught and pulled aside, and the jaws come after. An arm parried brings the whole of it down.
//   From far off it drops to its feet and leaps.
// THE FIRE. The script burns white. It is on its feet again and quicker: leaps one after another, a storm of both arms, fire
//   thrown up out of the seam to come down where you are walking. After each of the three it is spent, and hangs open.
// ONE WHO STANDS ON IT AND SWINGS (actors/clearing.js) is swept off by both arms at once, in any phase.
// THE LESSER ONES are drawn out of its flank, one as each third is lost. They keep out of its way: none of theirs begins
//   while a blow of its own is being told.
// Co-op rules: it asks `targetOf` and `targets`; what it chooses comes off a stream keyed by its id and its count of blows;
// everything is on the game's clock; every tell is over 400 ms.
import { G, say } from '../game/ctx.js';
import { S, setFlag, flag } from '../game/state.js';
import { strike, targets } from '../game/combat.js';
import { parking, clearingDue, cleared, clearBlow, pressed, answered, isOpen } from './clearing.js';
import { buildFaolchu, FaolchuAnim } from './faolchu-body.js';
import { farmAt, FARMSTEAD } from '../world/farmstead.js';
import { SQUARE } from './faolchu-square.js';   /* its other place, the burned village (Session 3690) */
import { Zones } from '../world/collide.js';
import { clamp, damp, dampAngle, angDelta, smooth, sat, lerp, rng, TAU } from '../core/util.js';
import './faolchu-sounds.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _c = new V3();
/* his lines, word for word (docs/quest_writing.md) */
const LINES = {
  stir: 'Something is moving in the ruins.', tear: 'The Faolchú’s seams tear wider.', first: 'A second wolf-shape splits from its flank.',
  burn: 'The Faolchú’s sigils burn white-hot.', second: 'Another tears free of the seams.', spit: 'The Faolchú spits fire from the seams.', end: 'The Faolchú collapses. The seams unmake themselves.',
};
const line = (k) => G.emit('banner', '', LINES[k]);

export const FAOLCHU = { hid: (f) => f.ai !== 'fight' && !(f.fa && f.fa.woke) /* not shown till then: game/ctx.js, `shown` */, hp: 920, power: 18, posture: 190, armor: 0.3, poise: 1, radius: 0.8, height: 2.4, mass: 5, walk: 2, run: 7, fight: 5.6, turn: 5, sight: 60, leash: 70, keep: 6, gap: [0.8, 1.5], moves: [], staggerDur: 2.6, idle: 'stand', voice: 'fa_growl', dies: 'fa_unmake', bloodless: true, tellAt: 'hand', name: 'The Faolchú', unique: true, loot: [], gold: [0, 0], think: null };
export const TORN = { hp: 58, power: 11, posture: 34, radius: 0.42, height: 1.0, nose: 0.95, mass: 0.7, walk: 1.6, run: 6.2, fight: 3.1, turn: 8, sight: 60, leash: 80, keep: 3.6, gap: [1.4, 2.6], idle: 'stand', voice: 'fa_yelp', cry: 'fa_yelp', dies: 'fa_yelp', bloodless: true, name: 'Wolf-Shape', gold: [0, 0], loot: [], think: null,
  moves: [{ name: 'tornbite', pose: 'tornbite', dur: 1.3, hit: [0.55, 0.68], dmg: 1, post: 1.1, lunge: [0.45, 0.66, 2.2], sfx: 'fa_snap', stop: 0.05, tell: 0.55, range: 2.6, reach: 1.7, arc: 0.7 }] };

/* what of the fight is a number. `ring`: how far off it runs round you; `half`: where the thirds are; `gape`: how long the
   seam hangs open after a great effort, and after one that got you; `guard`: how long a shield is held up before a hand comes
   for it, and how long it is held aside */
const FA = { ring: 6.4, tear: 0.66, burn: 0.33, armor: 0.3, bare: 0.12, gape: 2.1, sated: 1.1, topple: 2.3, guard: 0.9, aside: 1.25, grabAgain: 6.5, quick: [1, 1, 0.72], birth: 1.7, stir: 10 };
export const PARKED = { within: 1.9, swung: 1.6, secs: 1.5, cools: 0.5, again: 6, rare: 16, chance: 0.1, knocks: 3, knock: 1.3, keeps: 0.4, earned: 2, missed: 1.5, steady: 5, trade: 1.4 };

const M = (o) => ({ noHit: true, armor: true, hit: [o.at, o.at + 0.1], ...o });
export const MOVES = {
  /* `at` is where the feet leave the ground; `land` a guess, for whoever asks (it is over when it is down) */
  pounce: M({ name: 'pounce', pose: 'pounce', at: 0.95, land: 1.6, dur: 3.6, after: 1.35 }),
  chain: M({ name: 'pounce', pose: 'pounce', at: 0.62, land: 1.2, dur: 3.0, after: 0.34, chain: true }),
  feint: M({ name: 'feint', pose: 'feint', at: 0.5, dur: 0.72, slip: true, hit: null }),
  snatch: M({ name: 'snatch', pose: 'snatch', at: 0.52, land: 0.65, dur: 1.35, runs: 1.7, near: 2.1, reach: 3.0, arc: 0.62, armor: false }),
  sweep: M({ name: 'sweep', pose: 'sweep', at: 1.05, dur: 2.5, r: 3.5 }),
  rake0: M({ name: 'rake', pose: 'rake', side: 0, at: 0.68, land: 0.84, dur: 1.5, link: 0.98, reach: 3.35, step: 1.1 }),
  rake1: M({ name: 'rake', pose: 'rake', side: 1, at: 0.68, land: 0.84, dur: 1.5, link: 0.98, reach: 3.35, step: 1.1 }),
  /* the one held back a moment longer than the last: whoever rolls to the count is caught by it */
  late0: M({ name: 'rake', pose: 'rake', side: 0, at: 1.02, land: 1.18, dur: 1.85, link: 1.3, reach: 3.35, step: 1.3 }),
  late1: M({ name: 'rake', pose: 'rake', side: 1, at: 1.02, land: 1.18, dur: 1.85, link: 1.3, reach: 3.35, step: 1.3 }),
  hammer: M({ name: 'hammer', pose: 'hammer', at: 1.05, dur: 2.9, stuck: 2.2, ahead: 2.0, r: 1.5, step: 0.9 }),
  clap: M({ name: 'clap', pose: 'clap', at: 0.9, dur: 1.75, link: 1.15, reach: 3.3, arc: 1.15, under: 1.35, step: 0.8 }),
  jaws: M({ name: 'jaws', pose: 'jaws', at: 0.52, dur: 1.4, reach: 2.6, arc: 0.85 }),
  grasp: M({ name: 'grasp', pose: 'grasp', at: 0.66, dur: 1.5, reach: 3.5, arc: 0.5, step: 0.9 }),
  /* what follows a shield that has been caught: 0.7 s, the first half of it the hand's pull */
  rend: M({ name: 'jaws', pose: 'jaws', rend: true, at: 0.72, dur: 1.6, reach: 3.2, arc: 0.95, step: 1.1 }),
  tear: M({ name: 'tear', pose: 'tear', at: 1.25, dur: 2.6, slip: true, hit: null }),
  burn: M({ name: 'burn', pose: 'burn', at: 1.1, dur: 2.7, slip: true, hit: null }),
  storm: M({ name: 'storm', pose: 'storm', at: 0.7, land: 2.35, dur: 2.7, beats: [0.7, 1.08, 1.46, 1.84, 2.3], reach: 3.1, step: 1.15 }),
  spit: M({ name: 'spit', pose: 'spit', at: 0.95, dur: 2.75, n: 6, every: 0.24, slip: true, hit: null }),
  rise: M({ name: 'rise', pose: 'rise', at: 0.5, dur: 0.75, slip: true, hit: null }),
};
/* the blows as `strike` is handed them. No guard stops the sweep; the leap, the hammer and the clap can be stood under one,
   and cost most of a breath; the arms, the hand and the jaws can be turned */
const HIT = {
  pounce: { name: 'fa_pounce', dmg: 1.55, post: 2, big: true, parry: false, stop: 0.1 }, bite: { name: 'fa_bite', dmg: 1.1, post: 1.4, stop: 0.07 }, snap: { name: 'fa_bite', dmg: 0.85, post: 1.2, stop: 0.06 },
  rake: { name: 'fa_rake', dmg: 1.0, post: 1.3, stop: 0.07 }, both: { name: 'fa_rake', dmg: 1.35, post: 2, big: true, stop: 0.09 }, hammer: { name: 'fa_hammer', dmg: 1.75, post: 3, big: true, parry: false, stop: 0.13 }, clap: { name: 'fa_clap', dmg: 1.4, post: 2.4, big: true, parry: false, stop: 0.1 },
  jaws: { name: 'fa_jaws', dmg: 1.2, post: 1.5, stop: 0.08 }, grasp: { name: 'fa_grasp', dmg: 0.45, post: 0.5, stop: 0.05 }, rend: { name: 'fa_jaws', dmg: 1.7, post: 2, big: true, unblockable: true, parry: false, stop: 0.12 },
  sweep: { name: 'fa_sweep', dmg: 1.1, post: 0, big: true, unblockable: true, parry: false, stop: 0.12 }, fire: { name: 'fa_fire', dmg: 0.95, post: 1, parry: false, stop: 0.05 },
};
const THROWN = { fling: 8, up: 5, lie: 0.8, rise: 1.2 };

const alive = (f) => targets(f).filter((o) => !o.dead && o.zone === f.zone);
const ground = (f, x, z, y = f.pos.y + 1.5) => Zones[f.zone].groundAt(x, z, y);
/* where one is from it: how far, and how far round to its right (+) or its left */
const bearing = (f, o) => { const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, l = Math.hypot(dx, dz) || 1; return [l, Math.atan2(dx * -f.fz + dz * f.fx, dx * f.fx + dz * f.fz)]; };
const level = (f, o) => Math.abs(o.pos.y - f.pos.y) < 2.4;
function blow(f, a, def, ok) { let how = null; for (const o of alive(f)) { if (a.hit.has(o) || !level(f, o) || !ok(o)) continue; a.hit.add(o); how = strike(f, o, def, a, o.centre(new V3()), f.pos.x, f.pos.z); if (f.act !== a) return how; } return how; }
const begin = (f, name, o) => { const a = f.startMove(MOVES[name], o); a.id = name; f.fa.last = name; f.fa.did[name] = G.t; return a; };
const since = (f, k) => G.t - (f.fa.did[k] ?? -99);
const third = (f) => f.fa.phase;

/* ---- the seam open: it is spent, or it has been turned. It stands in the game's own stagger, in which a blow is worth half
   as much again, its hide is worth little, and a heavy blow does not shake it out of it */
function gape(f, secs, why) {
  const e = f.fa; f.act = null; e.q.length = 0; e.up = false; f.block = false; f.mode = 'stagger'; f.mt = secs; f.post = 0; e.gape = why; e.gapeT = G.t; f.cool = 0.35; say('fa_spent', f.pos, 1);
  if (why !== 'spent') { say('stagger', f.pos); f.flash = 1; }
}
const down = (f) => !!f.fa.gape && f.mode === 'stagger';

/* ---- the lesser ones. Each is a foe of a kind of its own, of the plainest: what they are is the sight of them coming */
function extrude(f, i) {
  const e = f.fa, id = f.id + ':torn:' + i; if (G.foes.some((o) => o.id === id && !o.dead)) return null;
  const sd = i % 2 ? 1 : -1, n = new f.constructor({ id, kind: 'faolchu-torn', zone: f.zone, x: f.pos.x, z: f.pos.z, yaw: f.yaw + sd * Math.PI / 2, y: f.pos.y, scale: 1 });
  n.fa.from = f; n.fa.side = sd; n.fa.born = 0; n.ai = 'fight'; n.woke = true; n.iframe = true; G.foes.push(n); G.actors.push(n); e.torn.push(n); say('fa_birth', f.pos, 1); line(i === 1 ? 'first' : 'second'); return n;
}
/* gone with it, when it has gone home or there is no more of it to be made from */
function clearTorn(f) { for (const n of f.fa.torn) { n.dead = true; n.gone = true; for (const L of [G.foes, G.actors]) { const i = L.indexOf(n); if (i >= 0) L.splice(i, 1); } n.dispose(); } f.fa.torn.length = 0; }
export function attachTorn(f, T) {
  f.fa = { born: 1, from: null, side: 1 }; f.rig = buildFaolchu({ lesser: true }); f.anim = new FaolchuAnim(f.rig, 0.44, T); f.anim.pose = (an, s, q, dt) => tornPose(f, an, s, q, dt); f.heavies = false;
  f.anim.onStep = (k, v) => { if (v > 5) say('fa_step', f.pos, 0.18); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { die(from, kx, kz); f.anim.unmake = 0.001; };
  const upd = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { if (s.mode === 'dead') f.anim.unmake = Math.min(1, s.u / 1.5); upd(dt, s); if (f.dead && s.u > 1.6) f.gone = true; if (f.anim.unmake > 0 && f.anim.unmake < 0.9 && !G.noDraw) embers(f, 2, 0.4); };
  const dispose = f.dispose.bind(f); f.dispose = () => { cords(f, 0); dispose(); };
}
function tornPose(f, an, s, q) {
  const a = f.act, t = a ? a.t : 0, b = f.fa.born; an.seam = 0.7; an.script = 0.12; an.tear = 0.02;
  if (b < 1) { an.sc = 0.44 * lerp(0.35, 1, smooth(0, 0.85, b)); an.root.scale.setScalar(an.sc); q.hop = lerp(1.15, 0, smooth(0.55, 1, b)); q.crouch = 0.3 * Math.sin(Math.PI * b); q.nx = -0.5 + 0.7 * b; q.jaw = b; q.pitch = 0.5 * (1 - b); q.shake = 1; q.fly = b < 0.8 ? 1 : 0; an.K = 30; an.seam = 1.4 - b * 0.7; return; }
  if (s.mode === 'dead') { q.crouch = 0.45; q.nx = -0.4; q.jaw = 0.8; q.lean = 0.25; return; }
  if (f.mode === 'stagger') { q.crouch = 0.25; q.nx = -0.5; q.jaw = 0.6; an.K = 14; return; }
  if (a) { const h = a.def.hit[0], w = smooth(0, h * 0.7, t) * (1 - smooth(h - 0.1, h, t)), g = smooth(h - 0.1, h, t) * (1 - smooth(h + 0.12, h + 0.45, t)); q.crouch = 0.22 * w; q.nx = 0.25 * w - 0.25 * g; q.hx = 0.25 * w; q.jaw = smooth(0.05, h * 0.6, t) * (1 - smooth(h, h + 0.07, t)); q.pitch = -0.1 * w + 0.08 * g; q.reach = g; an.K = 24; an.seam = 0.7 + 1.2 * w; }
}
TORN.think = (f, dt) => {
  const e = f.fa, m = e.from; if (!f.rig) return false;
  if (e.born < 1 && m) {
    e.born = Math.min(1, e.born + dt / FA.birth); const k = e.born, o = lerp(0.35, 2.3, smooth(0.15, 1, k)), rx = Math.cos(m.yaw) * e.side, rz = -Math.sin(m.yaw) * e.side;
    f.pos.x = m.pos.x + rx * o - m.fx * 0.2; f.pos.z = m.pos.z + rz * o - m.fz * 0.2; f.vel.set(0, 0, 0); f.yaw = m.yaw - e.side * Math.PI / 2; f.act = null; f.mode = 'move'; cords(f, 1 - smooth(0.82, 1, k));
    if (k >= 1) { f.iframe = false; f.cool = 1.2; cords(f, 0); say('fa_yelp', f.pos, 0.8); say('fa_step', f.pos, 0.6); f.anim.sc = 0.44; f.anim.root.scale.setScalar(0.44); f.anim.placed = false; } return true;
  }
  /* it holds off while the great one is about to strike, or has you down */
  if (m && !m.dead && !f.act && ((m.act && m.act.def.hit && m.act.t < (m.act.def.land || m.act.def.at) + 0.35) || (G.player && G.player.down))) f.cool = Math.max(f.cool, 0.5);
  return false;
};
/* what still holds it to the flank: cords, drawn out thinner until they part */
function cords(f, k) {
  const e = f.fa; if (!k) { if (e.cords) { e.cords.parent?.remove(e.cords); e.cords.geometry.dispose(); e.cords.material.dispose(); e.cords.dispose(); e.cords = null; } return; }
  if (!e.cords) { const g = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true); e.cords = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x2a0d0a, emissive: 0x3a0803 }), 18); e.cords.frustumCulled = false; G.scene.add(e.cords); }
  const m = e.from, A = m.anim, up = new V3(0, 1, 0), q = new THREE.Quaternion(), mt = new THREE.Matrix4(), o = Math.sin(f.fa.born * 9) * 0.02;
  for (let i = 0; i < 6; i++) { const z = (i / 5 - 0.5) * 0.9, h = Math.sin(i * 2.4) * 0.28; A.bone('chest', _a, e.side * 0.42, h, z + 0.05); f.anim.bone(i % 2 ? 'mid' : 'chest', _b, Math.sin(i * 1.7) * 0.2, 0.1 + h * 0.4, z * 0.6);
    let p = _a.clone(); for (let j = 1; j <= 3; j++) { const n = _a.clone().lerp(_b, j / 3); n.y -= Math.sin(Math.PI * j / 3) * (0.1 + 0.05 * i % 0.2) + o; const d = n.clone().sub(p), l = d.length() || 0.01, r = (0.05 - 0.03 * f.fa.born) * k * (1 - 0.35 * Math.sin(Math.PI * (j - 0.5) / 3)); q.setFromUnitVectors(up, d.multiplyScalar(1 / l)); mt.compose(p.clone().add(n).multiplyScalar(0.5), q, _c.set(r, l * 1.04, r)); e.cords.setMatrixAt(i * 3 + j - 1, mt); p = n; } }
  e.cords.instanceMatrix.needsUpdate = true;
}

/* ---- the fire out of the seam: gouts thrown high, each to a place, and they come down there. Seen in the air the whole way */
const FIRE = { up: 1.2, r: 1.25, g: 13 };
function gout(f, tx, tz) { const p = f.anim.back(_a), T = FIRE.up, y = ground(f, tx, tz, 50); f.fa.fire.push({ x: p.x, y: p.y, z: p.z, vx: (tx - p.x) / T, vz: (tz - p.z) / T, vy: (y - p.y) / T + 0.5 * FIRE.g * T, t: 0, n: ++f.swingN, y1: y }); say('fa_spit', p, 0.8); }
function burning(f, dt) {
  const L = f.fa.fire; for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; s.t += dt; s.vy -= FIRE.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    if (!G.noDraw && G.fx) { const r = () => (Math.random() - 0.5); for (let k = 0; k < 3; k++) G.fx.glow.emit(s.x + r() * 0.2, s.y + r() * 0.2, s.z + r() * 0.2, s.vx * 0.15 + r(), s.vy * 0.15 + r(), s.vz * 0.15 + r(), 0.3 + Math.random() * 0.25, 0.42, 1.6, 0.42, 0.1, 0.8, 0, 1, -0.5); if (Math.random() < 0.5) G.fx.soft.emit(s.x, s.y, s.z, r() * 0.4, 0.5, r() * 0.4, 0.9, 0.3, 0.1, 0.09, 0.09, 0.35, 0, 0.8, 0.5); }
    /* on its way down it is stopped by what stands there, and whoever is behind that is not reached (`shelter`) */
    const low = f.fa.place.shelter && s.vy < 0 && s.y < s.y1 + 4 && Zones[f.zone].blocked(s.x, s.y, s.z, 0.05); if (low && s.y > s.y1 + 0.3) s.y1 = s.y; else if (s.t < FIRE.up) continue; L.splice(i, 1); _c.set(s.x, s.y1 + 0.2, s.z); say('fa_burst', _c, 0.9);
    if (G.fx && !G.noDraw) { G.fx.burst(_c, [1, 0.3, 0.08], 22, 5, 0.13); for (let k = 0; k < 9; k++) { const an = Math.random() * TAU, v = 1 + Math.random() * 2; G.fx.glow.emit(s.x, s.y1 + 0.2, s.z, Math.cos(an) * v, 1 + Math.random() * 1.6, Math.sin(an) * v, 0.45, 0.7, 1.4, 0.36, 0.08, 0.6, 0, 2, 0.8); } G.fx.dust(_c, 5); }
    const a = { n: s.n, charge: 1 }; for (const o of alive(f)) if (Math.hypot(o.pos.x - s.x, o.pos.z - s.z) < FIRE.r + o.radius * 0.6 && Math.abs(o.pos.y - s.y1) < 1.6 && !(f.fa.place.shelter && hid(f, s, o))) strike(f, o, HIT.fire, a, o.centre(new V3()), s.x, s.z);
  }
}
/* one who has something solid, knee high or more, between them and where it burst */
const hid = (f, s, o) => { const Z = Zones[f.zone]; for (let k = 0.15; k < 0.86; k += 0.1) if (Z.blocked(lerp(s.x, o.pos.x, k), o.pos.y + 0.7, lerp(s.z, o.pos.z, k), 0.02)) return true; return false; };
const embers = (f, n, r = 1) => { if (!G.fx) return; for (let i = 0; i < n; i++) { f.anim.bone(['hips', 'loin', 'mid', 'chest', 'neck'][Math.floor(Math.random() * 5)], _a, (Math.random() - 0.5) * 0.7, (Math.random() - 0.3) * 0.7, (Math.random() - 0.5) * 0.5); G.fx.glow.emit(_a.x, _a.y, _a.z, (Math.random() - 0.5) * r, 0.5 + Math.random() * 1.4, (Math.random() - 0.5) * r, 0.7 + Math.random() * 0.9, 0.07, 1.3, 0.26, 0.06, 0.9, -0.3, 0.6, 0); } };
/* what is on the air of a farm that was burnt: ash, about whoever is looking */
function ash(f, dt) { const e = f.fa; if (!e.place.ash || G.noDraw || !G.fx || !G.cam) return; e.ash += dt * 26; const p = G.cam.pos || G.player.pos; while (e.ash > 1) { e.ash--; const a = Math.random() * TAU, d = 2 + Math.random() * 13, k = 0.42 + Math.random() * 0.25; G.fx.soft.emit(p.x + Math.cos(a) * d, p.y + 0.5 + Math.random() * 4.5, p.z + Math.sin(a) * d, 0.35 + Math.random() * 0.5, -0.32 - Math.random() * 0.25, 0.1 + Math.random() * 0.3, 5, 0.035 + Math.random() * 0.04, k, k * 0.97, k * 0.94, 0.75, 0, 0, 0); } }

/* ---- its body, for whoever strikes at it, shoots at it or walks into it */
const LIMBS = [['hips', 0, 0, 0.2, 0.44], ['mid', 0, 0.05, 0.1, 0.62], ['chest', 0, -0.1, -0.4, 0.74], ['neck', 0, 0, -0.15, 0.42], ['head', 0, 0.02, -0.35, 0.3]];
function hide(f) { const h = f.fa.hide || (f.fa.hide = { t: -1, p: LIMBS.map(() => new V3()), a: [new V3(), new V3(), new V3(), new V3()] }); if (h.t !== G.t) { h.t = G.t; LIMBS.forEach(([b, x, y, z], i) => f.anim.bone(b, h.p[i], x, y, z)); for (const i of [0, 1]) { f.anim.bone('aL' + i, h.a[i * 2]); f.anim.claws(i, h.a[i * 2 + 1]); } } return h; }
const segd = (p, a, b) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = x * x + y * y + z * z || 1e-6, t = clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / l, 0, 1); return Math.sqrt((p.x - a.x - x * t) ** 2 + (p.y - a.y - y * t) ** 2 + (p.z - a.z - z * t) ** 2); };
function touches(f, p, pad) { const h = hide(f); for (let i = 0; i < h.p.length - 1; i++) if (segd(p, h.p[i], h.p[i + 1]) < (LIMBS[i][4] + LIMBS[i + 1][4]) / 2 + pad) return true; if (f.fa.up || f.act) for (const i of [0, 2]) if (segd(p, h.a[i], h.a[i + 1]) < 0.14 + pad) return true; return false; }

let heard = false;
export function attachFaolchu(f, T) {
  if (!heard) { heard = true; G.on('blocked', (tgt, att) => { if (att && att.fa && att.act && att.act.id === 'grasp') caught(att, tgt); }); G.on('hit', (att, tgt) => { if (att && att.fa && att.fa.torn) att.fa.fed = G.t; }); }
  const late = S.w.flags && (S.w.flags.faolchu_fire ? 3 : S.w.flags.faolchu_arms ? 2 : 1);
  f.fa = { place: placeNow(), show: 0, late: late || 1, phase: 1, up: false, woke: false, lt: 0, spoke: false, did: {}, q: [], gape: null, gapeT: -9, guardT: 0, fed: -9, torn: [], fire: [], ash: 0, strafe: 1, peel: -9, stuck: 0, last: '', count: 0, breath: 3 };
  f.rig = buildFaolchu(); f.anim = new FaolchuAnim(f.rig, 1, T); f.anim.pose = (an, s, q, dt) => pose(f, an, s, q, dt); f.heavies = false;
  f.anim.onStep = (k, v) => { say('fa_step', f.pos, f.fa.up ? 0.9 : clamp(0.25 + v * 0.07, 0.25, 0.8)); if (f.fa.up || v > 6) { const d = f.dist(G.player); if (d < 9) G.cam?.shake(0.05 * (1 - d / 9)); if (!G.noDraw) G.fx?.dust(k.at, 2); } };
  f.wide = () => down(f) || (!!f.act && f.act.id === 'hammer' && f.act.t > f.act.def.at + 0.1 && f.act.t < f.act.def.stuck);
  f.swept = (att, a0, b0, a1, b1, out) => { for (let s = 1; s <= 3; s++) for (let k = 0; k <= 6; k++) { out.lerpVectors(a0, a1, s / 3); _c.lerpVectors(b0, b1, s / 3); out.lerp(_c, k / 6); if (touches(f, out, 0.16)) return true; } return false; };
  f.within = (x, y, z, pad) => touches(f, _c.set(x, y, z), pad);
  /* on its feet it is long: whoever walks into its side is stopped by its side. In the air it is over you */
  f.shove = (o) => { if (f.dead || o === f || !f.grounded || Math.abs(o.pos.y - f.pos.y) > 1.6 || (o.fa && o.fa.from === f && o.fa.born < 1)) return; const b = f.fa.up || f.anim.p.rear > 0.5 ? [-0.2, 0.25] : [-0.95, 1.25], dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, al = clamp(dx * f.fx + dz * f.fz, b[0], b[1]), ex = dx - f.fx * al, ez = dz - f.fz * al, l = Math.hypot(ex, ez), min = 0.5 + o.radius * 0.9; if (l >= min) return; const nx = l > 1e-3 ? ex / l : -f.fz, nz = l > 1e-3 ? ez / l : f.fx; o.pos.x += nx * (min - l); o.pos.z += nz * (min - l); };
  /* where the blow in hand is told from: the arm that is coming, or both, or the jaws. Gold is what can be turned, red what cannot */
  f.tell = (a, dt) => { const p = a.def.pose, c = a.def.pose in { rake: 1, storm: 1, snatch: 1, jaws: 1, grasp: 1 } && !a.def.rend ? [1.3, 0.8, 0.25] : [1.5, 0.22, 0.08], n = Math.max(1, Math.round(dt * 150)); if (p === 'pounce') return;
    const at = p === 'rake' ? [a.def.side] : p === 'grasp' ? [f.fa.arm] : p === 'hammer' || p === 'clap' || p === 'sweep' ? [0, 1] : p === 'storm' ? [(a.k || 0) % 2] : [2];
    for (const i of at) { if (i === 2) f.anim.jaws(_a); else f.anim.claws(i, _a); for (let j = 0; j < n; j++) G.fx.glow.emit(_a.x + (Math.random() - 0.5) * 0.24, _a.y + (Math.random() - 0.5) * 0.24, _a.z + (Math.random() - 0.5) * 0.24, 0, 0, 0, 0.1, 0.11, c[0], c[1], c[2], 1); } };
  /* the view of one who has marked it: over their head and down upon its back while it is on its feet, so the seam is seen; further off, and lower, when it stands */
  f.eye = (cam, p, dt) => { const d = p.dist(f), up = f.fa.up || f.anim.p.rear > 0.5; if (d > 0.9) cam.yaw = dampAngle(cam.yaw, Math.atan2(-(f.pos.x - p.pos.x), -(f.pos.z - p.pos.z)), 5.5 * sat((d - 0.9) / 1.6), dt); cam.pitch = damp(cam.pitch, up ? 0.14 : 0.28, 1.6, dt); cam.eyeFar = damp(cam.eyeFar || 0, up ? 1.9 : 1.2, 2.5, dt); };
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { if (down(f)) { f.flash = 1; f.anim.flinch(kx, kz, def.big ? 1.6 : 0.9); if (!G.noDraw) embers(f, 5, 2); return; } if (f.ai !== 'fight') rouse(f); hurt(from, def, kx, kz); };
  /* an arm turned, or the jaws of it standing: all of it comes down, and the seam with it */
  const parried = f.onParried.bind(f); f.onParried = (by) => { const a = f.act; if (f.fa.phase > 1 && a && a.def.pose !== 'snatch') { f.openT = G.t + 0.9; f.riposted = false; gape(f, FA.topple, 'turned'); f.vel.x = -f.fx * 1.5; f.vel.z = -f.fz * 1.5; } else parried(by); };
  const stag = f.onStagger.bind(f); f.onStagger = (dur) => { stag(dur); gape(f, FA.topple, 'broken'); };
  const die = f.onDie.bind(f); f.onDie = (from, kx, kz) => { const e = f.fa; e.fire.length = 0; e.gape = null; e.up = false; f.act = null; for (const n of e.torn) { cords(n, 0); if (!n.dead) { n.iframe = false; n.fa.born = 1; n.hp = 0; n.onDie(from, 0, 0); } } line('end'); die(from, kx, kz); f.vel.set(0, 0, 0); G.hitstop = 0.35; G.cam?.shake(0.6); };
  const upd = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { ash(f, dt); burning(f, dt); { const k = f.rig.mesh.material.userData.dark; k.value = damp(k.value, f.fa.place.stir && !f.fa.woke && !f.dead ? 1 : 0, 1.6, dt); } if (s.mode === 'dead') { f.anim.unmake = smooth(1.1, 4.6, s.u) * 1.0; if (s.u > 4.8) f.gone = true; if (!G.noDraw && s.u > 0.3) embers(f, s.u < 4 ? 7 : 2, 1.6); } upd(dt, s); };
  const reset = f.reset.bind(f); f.reset = () => { calm(f); reset(); };
  const dispose = f.dispose.bind(f); f.dispose = () => { clearTorn(f); if (G.boss === f) G.boss = null; dispose(); };
}
/* where it is met: in the burned village, where the world's flags say that too, or at the farm */
const FARM = { ash: true, row() { const [x, z] = farmAt(...STIR[0]); return { id: 'faolchu:0', kind: 'faolchu', x, z, yaw: FARMSTEAD.yaw + Math.PI }; } };
const placeNow = () => (flag('burned') ? SQUARE : FARM);
export const faolchuRow = () => placeNow().row();
export const tornKind = 'faolchu-torn';

/* ---- before it comes: it goes about behind the house, and what is seen of it is a back over a broken wall. The places are
   the farm's own frame (world/farmstead.js), each with the second it is reached; then over the house and into the yard */
const STIR = [[-14.5, -9.5], [-7, -10.5], [1.5, -11.5], [4.5, -9], [-2, -10.5], [-9.5, -9]], STIR_AT = [0, 2.6, 4.8, 6.0, 7.6, 9.3];
function calm(f) { const e = f.fa; clearTorn(f); Object.assign(e, { phase: 1, up: false, woke: false, lt: 6, gape: null, guardT: 0, did: {}, count: 0, peel: -9, out: null, show: 0 }); e.q.length = e.fire.length = 0; f.armor = FA.armor; f.iframe = false; f.anim.unmake = 0; f.anim.placed = false; if (G.boss === f) G.boss = null; }
function rouse(f) {
  const e = f.fa; f.ai = 'fight'; f.aiT = 0; f.woke = true; f.cool = 0.9; if (e.woke) return; e.woke = true; G.boss = f;
  if (e.late > 1) { f.hp = Math.min(f.hp, Math.floor(f.hpMax * (e.late === 3 ? FA.burn : FA.tear))); if (e.late === 3) e.phase = 2; f.cool = 1.2; }
}
function stir(f, dt, tg, d) {
  const e = f.fa; if (!tg || G.control === false) { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); return; }
  if (f.air) return aloft(f, dt);
  if (e.place.stir) return e.place.stir(f, dt, tg, d, { rouse, leap, line });
  if (d > 46) { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); return; }   /* (it waits for one who has gone) */
  e.lt += dt; const quick = e.late > 1, t = quick ? e.lt + 7 : e.lt;
  if (!e.spoke && t > 1.6 && !quick) { e.spoke = true; line('stir'); say('fa_growl', f.pos, 0.7); }
  if ((e.breath -= dt) < 0) { e.breath = 2.2 + Math.random(); say('fa_breath', f.pos, 1); }
  let i = 0; while (i < STIR_AT.length - 1 && t > STIR_AT[i]) i++; const [x, z] = farmAt(...STIR[i]), l = Math.hypot(x - f.pos.x, z - f.pos.z);
  if (l > 0.4) f.steer(x, z, Math.min(6, 1.5 + l * 1.4), dt); else { f.vel.x = damp(f.vel.x, 0, 8, dt); f.vel.z = damp(f.vel.z, 0, 8, dt); f.yaw = dampAngle(f.yaw, f.yawTo(tg), 4, dt); }
  if (t >= FA.stir || d < 6.5) { /* over what is left of the house, and down before whoever is there */
    const [hx, hz] = farmAt(-3.2, 3.4), q = d < 6.5 ? [tg.pos.x, tg.pos.z] : [hx, hz]; f.yaw = Math.atan2(-(q[0] - f.pos.x), -(q[1] - f.pos.z)); leap(f, q[0], q[1], d < 6.5 ? 0.6 : 1.12); say('fa_howl', f.pos, 1); rouse(f); f.air.first = true; }
}

/* ---- in the air: thrown from where it stands to a place, `T` seconds; the ground takes it back */
function leap(f, x, z, T) { const dx = x - f.pos.x, dz = z - f.pos.z, y = ground(f, x, z, f.pos.y + 3); f.grounded = false; f.airT = 0; f.vel.x = dx / T; f.vel.z = dz / T; f.vel.y = (y - f.pos.y) / T + 12 * T; f.air = { vx: f.vel.x, vz: f.vel.z, T, t: 0 }; say('fa_leap', f.pos, 1); }
function aloft(f, dt) { const a = f.air; a.t += dt; f.vel.x = a.vx; f.vel.z = a.vz; if ((f.grounded && a.t > 0.12) || a.t > 3) { f.air = null; f.fa.landT = G.t; f.vel.x *= 0.4; f.vel.z *= 0.4; say('fa_land', f.pos, 1); const d = f.dist(G.player); G.cam?.shake(0.35 * (1 - Math.min(1, d / 16))); if (!G.noDraw) for (let i = 0; i < 4; i++) G.fx?.dust(_a.set(f.pos.x + f.fx * (i - 1), f.pos.y + 0.1, f.pos.z + f.fz * (i - 1)), 6); return true; } return false; }

/* ---- the hand on the shield. It is drawn out of the way for `aside` seconds, and nothing holds the one behind it: they
   may roll, step back or strike. The jaws come 0.72 s after */
function caught(f, o) {
  if (!o || o.dead || f.fa.gape) return; o.guardOff = G.t + FA.aside; o.block = false; say('fa_grab', o.pos, 1); G.cam?.shake(0.25); o.anim?.flinch?.(f.fx, f.fz, 1);
  const s = f.fa.arm ? 1 : -1; o.vel.x += (-f.fx * 2.2) + -f.fz * s * 1.5; o.vel.z += (-f.fz * 2.2) + f.fx * s * 1.5; f.fa.held = { o, till: G.t + 0.55, i: f.fa.arm }; f.fa.q.length = 0; f.fa.q.push('rend');
  if (o === G.player && !o.pose) { const P0 = (P) => { const k = smooth(0, 0.12, FA.aside - (o.guardOff - G.t)) * smooth(0, 0.3, o.guardOff - G.t); if (o.guardOff <= G.t || o.dead) { if (o.pose === P0) o.pose = null; return; } P.lw = Math.max(P.lw || 0, k); P.lh.set(lerp(P.lh.x, -0.72, k), lerp(P.lh.y, 1.25, k), lerp(P.lh.z, 0.02, k)); P.twist += 0.35 * k; }; o.pose = P0; }
}

/* ---- the choosing */
function choose(f, tg, d, R) {
  const e = f.fa, near = d < 3.7, n = e.phase;
  if (tg.down) return null;
  if (clearingDue(f, PARKED) && d < 3.6) return 'sweep';
  if (n === 1) {
    if (d < 3.2 && Math.abs(angDelta(f.yaw, f.yawTo(tg))) < 0.7 && R.chance(0.7)) return 'snatch';
    if (d < 3.4) { e.peel = G.t + 0.9; f.cool = 0.9; return null; }
    if (d < 4.8 && R.chance(0.75)) { e.peel = G.t + 0.7; f.cool = 0.5; return null; }   /* too near to be leapt at fairly: it draws off first */
    if (e.lied) { e.lied = false; return 'pounce'; }
    const r = R(); if (d < 11 && r < 0.2 && since(f, 'feint') > 7) { e.lied = R.chance(0.65); return 'feint'; }
    if (d < 12 && r < 0.66 && !(e.last === 'pounce' && r < 0.4)) return 'pounce'; return d < 14 ? 'snatch' : null;
  }
  if (n === 2) {
    if (!e.up) { if (d > 6.5 && d < 14 && since(f, 'pounce') > 3.2) return 'pounce'; if (d < 6.8) return 'rise'; return null; }
    if (d > 8) { e.up = false; f.cool = 0.4; return null; }
    if (e.guardT > FA.guard && d > 1.2 && d < 4.6 && since(f, 'grasp') > FA.grabAgain) return 'grasp';
    if (d < 1.75) return R.chance(0.65) ? 'jaws' : 'clap';
    if (d > 4.7) return null;
    const s = R.chance(0.5) ? 0 : 1, o = 1 - s, r = R(); e.q.length = 0;
    if (r < 0.26) { e.q.push('rake' + o); return 'rake' + s; }
    if (r < 0.46) { e.q.push('rake' + o, 'late' + s); return 'rake' + s; }
    if (r < 0.6) { e.q.push('late' + o); return 'rake' + s; }
    if (r < 0.74) { e.q.push('hammer'); return 'rake' + s; }
    if (r < 0.88) { e.q.push('jaws'); return 'clap'; }
    return 'hammer';
  }
  /* the fire. None of the three great ones twice running */
  if (e.lied) { e.lied = false; return 'chain'; }
  const r = R(), big = [['chain', d > 4.4 && d < 13 ? 1.4 : 0], ['storm', d < 5 ? 1.4 : d < 8 ? 0.5 : 0], ['spit', d > 4.2 ? 1.1 : 0.15], ['snatch', d < 12 ? 0.8 : 0], ['feint', d > 4 && since(f, 'feint') > 9 ? 0.3 : 0]].map(([k, w]) => [k, k === e.last ? 0 : w]);
  let t = r * big.reduce((m, q) => m + q[1], 0); for (const [k, w] of big) if ((t -= w) < 0 && w > 0) { if (k === 'chain') { e.leaps = R.chance(0.45) ? 3 : 2; } if (k === 'feint') e.lied = R.chance(0.6); return k; }
  return null;
}
const VOICE = { pounce: 'fa_wave', chain: 'fa_wave', snatch: 'fa_growl', sweep: 'fa_joints', rake0: 'fa_joints', rake1: 'fa_joints', late0: 'fa_joints', late1: 'fa_joints', hammer: 'fa_growl', clap: 'fa_joints', jaws: 'fa_gape', rend: 'fa_gape', grasp: 'fa_joints', storm: 'fa_howl', spit: 'fa_draw', feint: 'fa_growl' };
function start(f, k) {
  const e = f.fa, a = begin(f, k); if (VOICE[k]) say(VOICE[k], f.pos, 1); if (k === 'sweep') { cleared(f); e.up = false; } if (k !== 'feint' && k !== 'rise') answered(f); if (k === 'chain' && !(e.leaps > 0)) e.leaps = 2; if (k === 'rise') e.up = true; if (k === 'spit') line('spit'); if (k === 'grasp') e.arm = rng('hand:' + f.id + ':' + f.swingN).chance(0.5) ? 0 : 1; if (k === 'snatch') a.run = 0; return a;
}

/* ---- the move in hand */
function act(f, dt, tg, d) {
  const e = f.fa, a = f.act, df = a.def, p = df.pose, t0 = a.t, at = (t) => t0 < t && a.t >= t, face = (k) => { f.yaw = dampAngle(f.yaw, f.yawTo(tg), f.k.turn * k, dt); }, still = (k = 8) => { f.vel.x = damp(f.vel.x, 0, k, dt); f.vel.z = damp(f.vel.z, 0, k, dt); };
  const step = (from, to, m) => { if (a.t > from && a.t < to) { const v = Math.min(m, Math.max(0, d - 1.5)) / (to - from); f.vel.x = f.fx * v; f.vel.z = f.fz * v; } else still(12); };
  /* it runs in first, and the bite is told from when it is near */
  if (p === 'snatch' && a.run !== null) { a.run += dt; a.t = 0.001; f.steer(tg.pos.x, tg.pos.z, e.phase === 3 ? 9.4 : 8.4, dt); if (d < df.near + 1.5 || a.run > df.runs) { a.run = null; say('fa_gape', f.pos, 1); if (d > 5.5) { f.act = null; f.mode = 'move'; f.cool = 0.4; return; } } return; }
  a.t += dt * a.rate; f.mode = 'move';
  if (p === 'pounce') {
    if (!a.up) { still(); if (a.t < df.at - 0.14) face(2.2);
      if (a.t >= df.at) { a.up = true; const lead = 0.35 * clamp(d / 12, 0.3, 1), gx = tg.pos.x + tg.vel.x * lead - f.pos.x, gz = tg.pos.z + tg.vel.z * lead - f.pos.z, l = Math.hypot(gx, gz) || 1, off = clamp(angDelta(f.yaw, Math.atan2(-gx, -gz)), -0.3, 0.3), L = clamp(l + 2.4, 5, 12.5); f.yaw += off; const s = [f.pos.x - Math.sin(f.yaw) * L, f.pos.z - Math.cos(f.yaw) * L]; leap(f, s[0], s[1], 0.46 + L * 0.014); } }
    else if (f.air) { const done = aloft(f, dt); if (done || f.air.t > 0.1) blow(f, a, HIT.pounce, (o) => { const dx = o.pos.x - f.pos.x, dz = o.pos.z - f.pos.z, al = clamp(dx * f.fx + dz * f.fz, -0.4, 1.65); return Math.hypot(dx - f.fx * al, dz - f.fz * al) < 0.78 + o.radius && o.pos.y < f.pos.y + 1.7; }); if (done) a.down = a.t; }
    else { const u = a.t - a.down; still(5);
      /* whoever backed off before it is where its head is as it lands */
      if (u > 0.02 && !a.snapped) { const [l, b] = bearing(f, tg); a.snapped = !a.hit.has(tg) && l < 4 && Math.abs(b) < 0.6 ? a.t : -1; if (a.snapped > 0) say('fa_gape', f.pos, 0.9); }
      if (a.snapped > 0 && t0 - a.snapped < 0.42 && a.t - a.snapped >= 0.42) { say('fa_snap', f.pos, 1); f.vel.x = f.fx * 4; f.vel.z = f.fz * 4; blow(f, a, HIT.snap, (o) => { const [l, b] = bearing(f, o); return l < 3.4 && Math.abs(b) < 0.6; }); }
      if (u > df.after + (a.snapped > 0 ? 0.35 : 0)) { if (df.chain) { e.leaps--; if (e.leaps > 0 && !a.hit.has(tg)) { begin(f, 'chain'); say('fa_wave', f.pos, 1); return; } e.leaps = 0; return spent(f, a.hit.size); } e.peel = G.t + 0.8; return over(f); } }
    return;
  }
  if (p === 'feint') { still(); face(1.5); if (a.t >= df.dur) { f.act = null; f.cool = e.lied ? 0.15 : 0.8; f.fa.strafe *= -1; } return; }
  if (p === 'rise') { still(); face(1); if (a.t >= df.dur) { f.act = null; f.cool = 0.25; } return; }
  if (p === 'tear' || p === 'burn') {
    still(); f.armor = 0.75; face(0.5);
    if (at(0.12)) { say('fa_tear', f.pos, 1); line(p); } if (at(df.at)) { say('fa_howl', f.pos, 1); G.cam?.shake(0.4); if (p === 'burn' && !G.noDraw) embers(f, 40, 5); }
    if (a.t > 0.3 && !G.noDraw) embers(f, 2, 2);
    if (at(1.55) && !(e.late === 3 && p === 'tear')) extrude(f, p === 'tear' ? 1 : 2);
    if (a.t >= df.dur + 0.75) { f.act = null; f.cool = 0.5; f.armor = FA.armor; if (p === 'tear') e.up = true; } return;
  }
  if (p === 'snatch') { if (a.t < df.at - 0.12) face(1.7); step(df.at - 0.16, df.at + 0.06, 1.9);
    if (at(df.at)) { say('fa_snap', f.pos, 1); blow(f, a, HIT.bite, (o) => { const [l, b] = bearing(f, o); return l < df.reach && Math.abs(b) < df.arc; }); if (f.act !== a) return; if (a.hit.size) a.t = Math.max(a.t, df.at + 0.3); }
    if (a.t >= df.dur) { e.peel = G.t + 1.2; return over(f); } return; }
  if (p === 'sweep') { still(); if (a.t < df.at - 0.3) face(0.8); if (at(df.at - 0.05)) say('fa_rake', f.pos, 1); if (at(df.at)) { clearBlow(f, a, f.pos.x, f.pos.z, df.r, HIT.sweep, THROWN); G.cam?.shake(0.3); if (!G.noDraw) for (let i = 0; i < 10; i++) { const b = i / 10 * TAU; G.fx?.dust(_a.set(f.pos.x + Math.cos(b) * 2.6, f.pos.y + 0.1, f.pos.z + Math.sin(b) * 2.6), 3); } } if (a.t >= df.dur) over(f); return; }
  if (p === 'rake') { const sd = df.side ? -1 : 1; if (a.t < df.at - 0.1) face(1.5); step(df.at - 0.22, df.at + 0.1, df.step); if (at(df.at - 0.05)) say('fa_rake', f.pos, 1);
    if (a.t >= df.at && t0 < df.land) { const w = lerp(1.9, -0.95, sat((a.t - df.at) / (df.land - df.at))); blow(f, a, HIT.rake, (o) => { const [l, b] = bearing(f, o); return l < df.reach + o.radius && b * sd >= w && b * sd < 2.1; }); if (f.act !== a) return; } return linked(f, a, df, d); }
  if (p === 'hammer') { if (a.t < df.at - 0.24) face(1.2); step(df.at - 0.3, df.at, df.step); if (at(df.at)) { const x = f.pos.x + f.fx * df.ahead, z = f.pos.z + f.fz * df.ahead; say('fa_slam', _a.set(x, f.pos.y, z), 1); G.cam?.shake(0.5 * (1 - Math.min(1, d / 14))); if (!G.noDraw) for (let i = 0; i < 8; i++) G.fx?.dust(_a.set(x + Math.cos(i) * 0.8, f.pos.y + 0.1, z + Math.sin(i) * 0.8), 5); blow(f, a, HIT.hammer, (o) => Math.hypot(o.pos.x - x, o.pos.z - z) < df.r + o.radius * 0.5); } if (a.t >= df.dur) over(f); return; }
  if (p === 'clap') { if (a.t < df.at - 0.2) face(1.3); step(df.at - 0.25, df.at, df.step); if (at(df.at - 0.06)) say('fa_rake', f.pos, 1); if (at(df.at)) { say('fa_snap', f.pos, 0.6); blow(f, a, HIT.clap, (o) => { const [l, b] = bearing(f, o); return l < df.reach + o.radius && l > df.under && Math.abs(b) < df.arc; }); } return linked(f, a, df, d); }
  if (p === 'jaws') { if (a.t < df.at - 0.14) face(1.6); step(df.at - 0.16, df.at + 0.04, df.step || 0.5); if (at(df.at)) { say('fa_snap', f.pos, 1); blow(f, a, df.rend ? HIT.rend : HIT.jaws, (o) => { const [l, b] = bearing(f, o); return l < df.reach && Math.abs(b) < df.arc; }); if (f.act !== a) return; } if (a.t >= df.dur) over(f); return; }
  if (p === 'grasp') { if (a.t < df.at - 0.12) face(1.5); step(df.at - 0.24, df.at, df.step); if (at(df.at)) { const how = blow(f, a, HIT.grasp, (o) => { const [l, b] = bearing(f, o); return l < df.reach + o.radius && Math.abs(b) < df.arc; }); if (f.act !== a) return; if (how === 'block' && e.q[0] === 'rend') { begin(f, e.q.shift()); say('fa_gape', f.pos, 1); return; } } if (a.t >= df.dur) over(f); return; }
  if (p === 'storm') { const i = a.k || 0, b = df.beats[i], last = i === df.beats.length - 1; if (b === undefined) { still(); if (a.t >= df.dur) spent(f, a.got); return; }
    if (a.t < b - 0.1) face(1.4); step(b - 0.2, b + 0.06, df.step); if (at(b - 0.06)) say('fa_rake', f.pos, 1);
    if (at(b)) { a.hit.clear(); const sd = i % 2 ? -1 : 1; if (last) { say('fa_slam', f.pos, 0.8); G.cam?.shake(0.3); } const how = blow(f, a, last ? HIT.both : HIT.rake, (o) => { const [l, q] = bearing(f, o); return l < df.reach + o.radius && (last ? Math.abs(q) < 0.9 : q * sd > -0.9 && q * sd < 1.7); }); if (f.act !== a) return; if (how === 'hit') a.got = 1; a.k = i + 1; a.n = ++f.swingN; } return; }
  if (p === 'spit') { still(); if (a.t < df.at) face(0.6); if (!G.noDraw && a.t > 0.3) embers(f, a.t < df.at ? 3 : 1, 1); const R = rng('spit:' + f.id + ':' + a.n);
    for (let i = 0; i < df.n; i++) if (at(df.at + i * df.every)) { /* the first, and every other after it, for where you will be; the rest shut the way round */ const lead = i % 2 ? 0.45 : FIRE.up * 0.92, an = (i * 2.4 + R() * TAU) , o = i % 2 ? 1.5 + R() : R() * 0.4; gout(f, tg.pos.x + tg.vel.x * lead + Math.cos(an) * o, tg.pos.z + tg.vel.z * lead + Math.sin(an) * o); }
    if (a.t >= df.dur) spent(f, G.t - e.fed < 1.6 ? 1 : 0); return; }
  still(); if (a.t >= df.dur) over(f);
}
/* the next of a run, if you are still there for it */
function linked(f, a, df, d) { const q = f.fa.q; if (q.length && a.t >= df.link) { if (d < 5.2) { const k = q.shift(); if (k === 'jaws' && d > 3) return over(f); begin(f, k); if (VOICE[k]) say(VOICE[k], f.pos, 0.8); answered(f); return; } q.length = 0; } if (a.t >= df.dur) over(f); }
function over(f) { const e = f.fa, R = rng('gap:' + f.id + ':' + f.swingN), g = f.k.gap; f.act = null; f.mode = 'move'; f.cool = R.range(g[0], g[1]) * FA.quick[e.phase - 1]; if (R.chance(0.45)) e.strafe *= -1; }
function spent(f, got) { gape(f, got ? FA.sated : FA.gape, 'spent'); }

/* ---- its mind, each frame (`think`) */
function mind(f, dt, tg, d) {
  const e = f.fa;
  if (f.ai !== 'fight') { if (e.woke) calm(f); f.ai = 'idle'; stir(f, dt, tg, d); return true; }
  if (!e.woke) rouse(f); if (!tg || (e.place.lost ? e.place.lost(f) : f.distHome() > f.leash) || d > 55) { f.reset(); return true; }
  if (!G.boss) G.boss = f;
  if (f.air && !f.act) { if (aloft(f, dt)) f.cool = 0.9; return true; }
  if (e.gape && f.mode !== 'stagger') e.gape = null;
  f.armor = down(f) ? FA.bare : FA.armor;
  parking(f, tg, d, dt, PARKED);
  /* how long a guard has been up before it */
  e.guardT = tg.block && d < 5.5 ? e.guardT + dt : Math.max(0, e.guardT - dt * 1.5);
  const turn = e.phase === 1 && f.hp <= f.hpMax * FA.tear ? 2 : e.phase === 2 && f.hp <= f.hpMax * FA.burn ? 3 : 0;
  if (turn && f.grounded && !f.air) { e.phase = turn; e.q.length = 0; e.gape = null; e.up = false; e.lied = false; f.post = 0; begin(f, turn === 2 ? 'tear' : 'burn'); return true; }
  if (f.mode === 'hurt' || f.mode === 'stagger') return false;
  if (f.act) { act(f, dt, tg, d); return true; }
  const R = rng('ai:' + f.id + ':' + f.swingN + ':' + (e.count = (e.count || 0)) + ':' + S.w.day), fast = e.phase === 3 ? 1.22 : 1;
  if (pressed(f, PARKED) && f.cool > 0) f.cool = 0;
  if (f.cool <= 0 && f.grounded) { e.count++; const k = choose(f, tg, d, R); if (k) { start(f, k); return true; } if (f.cool <= 0) f.cool = 0.25; }
  if (e.up) { /* on its hind legs: slow, and straight at you */ f.yaw = dampAngle(f.yaw, f.yawTo(tg), 3.2, dt); const v = d > 3 ? 2.3 : d < 1.9 ? -1.1 : 0.4; f.vel.x = damp(f.vel.x, f.fx * v, 5, dt); f.vel.z = damp(f.vel.z, f.fz * v, 5, dt); return true; }
  /* on its feet: a ring about you, or away from you for a moment */
  const ax = f.pos.x - tg.pos.x, az = f.pos.z - tg.pos.z, an = Math.atan2(az, ax), away = G.t < e.peel, rr = FA.ring + 0.9 * Math.sin(G.t * 0.7), to = an + e.strafe * (away ? 0.5 : 0.75), r = away ? rr + 2 : lerp(d, rr, 0.6), x = tg.pos.x + Math.cos(to) * r, z = tg.pos.z + Math.sin(to) * r, q = { x, z }, sp = (away ? 7.4 : d > 10 ? 7 : 5.2) * fast;
  const bx = f.pos.x, bz = f.pos.z; if (e.place.hold) e.place.hold(f, tg, q); f.steer(q.x, q.z, sp, dt); /* a wall in its way: it turns the other way about you, and if that is no better it goes over */
  if (e.was && Math.hypot(bx - e.was.x, bz - e.was.z) < sp * dt * 0.3) e.stuck += dt; else e.stuck = Math.max(0, e.stuck - dt * 2); e.was = { x: bx, z: bz };
  if (e.stuck > 0.45) { e.stuck = 0; e.strafe *= -1; if ((e.jams = (e.jams || 0) + 1) % 2 === 0) { const u = Math.atan2(az, ax) + 0.9 * e.strafe; f.yaw = Math.atan2(-(tg.pos.x + Math.cos(u) * 5 - f.pos.x), -(tg.pos.z + Math.sin(u) * 5 - f.pos.z)); leap(f, tg.pos.x + Math.cos(u) * 5, tg.pos.z + Math.sin(u) * 5, 0.95); } }
  if ((e.breath -= dt) < 0) { e.breath = 2 + Math.random() * 2; say(Math.random() < 0.5 ? 'fa_growl' : 'fa_breath', f.pos, 0.7); }
  return true;
}
FAOLCHU.think = mind;

/* ---- how each of it looks. `t` is the move's own clock */
function pose(f, an, s, q, dt) {
  const e = f.fa, a = f.act, df = a && a.def, t = a ? a.t : 0, p = df && df.pose, u = (x, y) => smooth(x, y, t), n = e.phase, T = an.t, tg = G.player;
  /* the light it has when nothing is asked of it, by thirds; it breathes */
  let seam = [0.2, 0.5, 0.85][n - 1] + 0.06 * Math.sin(T * 1.6), tear = [0.03, 0.1, 0.14][n - 1], script = [0.006, 0.09, 0.6][n - 1] * (n === 3 ? 0.85 + 0.15 * Math.sin(T * 9) : 1), white = n === 3 ? 1 : 0; an.wave = -9;
  const R = (i, on, x, y, z, open, palm, roll) => an.reach(i, on, x * (i ? -1 : 1), y, z, open, palm, roll), up = e.up && !s.dead;
  if (up) { q.rear = 1; q.nx = -0.32; q.hx = 0.25; q.front = -0.1; an.K = 7; const w = Math.sin(T * 1.3) * 0.12; R(0, 1, 1.15, 1.75 + w, 0.95, 0.75, 0.2); R(1, 1, 1.2, 1.6 - w, 0.9, 0.7, 0.2); }
  if (s.mode === 'dead') { /* it goes down on its forelegs, the arms reaching for something, and then there is less and less to go down */
    const k = smooth(0, 0.9, s.u), l = smooth(1.2, 3.5, s.u); q.crouch = 0.62 * k; q.front = -0.18 * k; q.nx = -0.5 * k + 0.75 * l; q.hx = 0.5 * l; q.jaw = 0.5 + 0.5 * Math.sin(T * 5) * (1 - l); q.shake = 1 - l; q.arch = 0.3 * k; an.K = 6; R(0, k * (1 - 0.3 * l), 1.0, 0.5 + 1.3 * l, 1.4, 0.9, 0.6); R(1, k * (1 - 0.3 * l), 1.2, 0.35, 1.1, 0.8, 0.8);
    an.seam = damp(an.seam, 1.5, 3, dt); an.white = damp(an.white, 1, 2, dt); an.script = damp(an.script, 1.0, 2, dt); an.tear = damp(an.tear, 0.34, 1.6, dt); return; }
  if (e.show > 0) { /* seen across the smoke: the head comes round, and the arms go up off its back */ const k = e.show; q.ny = 0.7 * k; q.nx = 0.25 * k; q.jaw = 0.35 * k; q.front = 0.08 * k; an.K = 6; R(0, k, 1.35, 3.5, 0.5, 0.9, 0.1); R(1, k, 1.15, 3.2, -0.5, 0.9, 0.1); }
  if (f.air || (p === 'pounce' && a.up && !a.down)) { const k = f.air ? sat(f.air.t / f.air.T) : 1; q.fly = 1; q.reach = 1 - smooth(0.45, 0.9, k) * 0.4; q.pitch = lerp(0.28, -0.3, k); q.jaw = 0.9; q.nx = 0.15; q.tail = 0.6; an.K = 26; seam *= 1.7; }
  else if (down(f)) { const r = G.t - e.gapeT, end = smooth(0.35, 0, f.mt), k = smooth(0, 0.25, r) * (1 - end), b = Math.sin(T * 5.5);
    q.crouch = 0.42 * k + 0.03 * b; q.front = -0.2 * k; q.nx = -0.45 * k; q.hx = -0.15 * k; q.arch = 0.22 * k; q.jaw = 0.5 + 0.12 * b; q.lean = (e.gape === 'spent' ? 0.05 : 0.14) * k; an.K = 12; R(0, k, 1.15, 0.12, 0.7, 0.85, 0.9); R(1, k, 1.3, 0.12, 0.25, 0.85, 0.9); tear = lerp(tear, 0.27, k); seam = lerp(seam, 1.25 + 0.25 * b, k); if (!G.noDraw && Math.random() < 0.5) embers(f, 1, 0.6); }
  else if (f.mode === 'hurt') { q.nx = 0.3; q.hx = 0.3; q.crouch = 0.15; q.twist = 0.3; q.jaw = 0.8; an.K = 16; }
  else if (p === 'pounce') {
    const w = a.up ? 0 : u(0.04, df.at * 0.6), land = a.down ? smooth(0.55, 0, t - a.down) : 0, sn = a.snapped > 0 ? t - a.snapped : -1;
    if (!a.up) { const k = sat((t - 0.08) / (df.at - 0.1)); an.wave = lerp(1.35, -1.75, k); if (!G.noDraw && G.fx && k > 0) { const L = ['hips', 'loin', 'mid', 'chest', 'neck'], v = k * 3.99, i = Math.floor(v); an.bone(L[i], _a, 0, 0.42, 0); an.bone(L[i + 1], _b, 0, 0.42, 0); _a.lerp(_b, v - i); for (let j = 0; j < 5; j++) G.fx.glow.emit(_a.x + (Math.random() - 0.5) * 0.3, _a.y + Math.random() * 0.2, _a.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 1.4, (Math.random() - 0.5) * 0.6, 0.34, 0.2, 1.9, 0.3, 0.07, 1, 0, 1, -0.3); } }
    q.crouch = 0.4 * w + 0.34 * land; q.front = -0.16 * w; q.pitch = -0.1 * w - 0.08 * land; q.nx = -0.12 * w - 0.2 * land; q.hx = 0.1 * w; q.arch = 0.25 * w; q.tail = 0.3 * w; q.jaw = 0.3 * w + 0.4 * land; an.K = a.up ? 18 : 11; seam += 0.6 * w;
    if (sn >= 0 && sn < 0.75) { const c = smooth(0, 0.28, sn) * (1 - smooth(0.36, 0.42, sn)), g = smooth(0.34, 0.42, sn) * (1 - smooth(0.5, 0.75, sn)); q.nx = 0.4 * c - 0.15 * g; q.hx = 0.3 * c; q.jaw = c * 1.1; an.K = 26; }
  } else if (p === 'feint') { /* everything of the leap but the light */ const w = Math.sin(Math.PI * sat(t / df.dur)); q.crouch = 0.42 * w; q.nx = -0.1 * w; q.tail = 0.3 * w; q.jaw = 0.3; an.K = 14; seam *= 0.4; }
  else if (p === 'snatch') { if (a.run !== null) { q.jaw = 0.35; q.nx = -0.2; seam += 0.2; } else { const h = df.at, w = u(0.02, h * 0.55) * (1 - u(h - 0.12, h)), g = u(h - 0.12, h) * (1 - u(h + 0.12, h + 0.5)); q.crouch = 0.16 * w; q.nx = 0.42 * w - 0.2 * g; q.hx = 0.32 * w + 0.1 * g; q.hz = 0.5 * w * e.strafe; q.jaw = 1.15 * u(0.02, h * 0.6) * (1 - u(h - 0.02, h + 0.04)); q.front = 0.1 * w - 0.1 * g; an.K = 24; } }
  else if (p === 'sweep') { /* both arms up off its back as high as they go, and round */ const h = df.at, w = u(0.06, 0.55), g = u(h - 0.16, h + 0.1), r = u(h + 0.5, df.dur - 0.2); q.crouch = 0.3 * w * (1 - r); q.arch = 0.4 * w * (1 - g); q.jaw = 0.9 * w * (1 - r); q.nx = 0.1; q.shake = w * (1 - g); q.twist = -0.5 * w * (1 - g) + 0.9 * g * (1 - r); an.K = 20; seam += 0.9 * w * (1 - r); tear += 0.05 * w;
    const sp = 2.6 * g; for (const i of [0, 1]) { const an0 = 0.3 + sp; R(i, w * (1 - r), lerp(1.15, 2.15 * Math.cos(an0 - 0.6), g), lerp(3.7, 0.55, g), lerp(0.1, 2.0 * Math.sin(an0 - 0.6), g), 1, lerp(0, 0.6, g)); } }
  else if (p === 'rake') { const i = df.side, sd = i ? -1 : 1, h = df.at, w = u(0.02, h * 0.55), g = u(h - 0.12, df.land), r = u(df.land + 0.1, df.dur - 0.1); q.rear = 1; q.twist = sd * (-0.28 * w * (1 - g) + 0.7 * g * (1 - r)); q.lean = sd * 0.14 * w * (1 - r); q.front = -0.22 * g * (1 - r); q.nx = -0.35; q.hz = sd * 0.35 * w * (1 - g); q.jaw = 0.45 * w; an.K = 20;
    const ang = lerp(2.0, -0.75, g); R(i, 1, lerp(lerp(1.15, 2.3, w), 2.35 * Math.sin(ang), g), lerp(lerp(1.75, 3.7, w), 1.15, smooth(0, 0.6, g)), lerp(lerp(0.95, 0.05, w), 0.35 + 2.15 * Math.cos(ang), g), 0.95, 0.75 * w); R(1 - i, 1, 1.1, 1.9, 0.6, 0.5, 0.3); seam += 0.5 * w * (1 - g); }
  else if (p === 'hammer') { const h = df.at, w = u(0.04, h * 0.6), g = u(h - 0.17, h), r = u(df.stuck - 0.3, df.stuck + 0.25), hold = (1 - g); q.rear = 1; q.front = 0.16 * w * hold - 0.42 * g * (1 - r); q.pitch = 0.14 * w * hold - 0.2 * g * (1 - r); q.nx = -0.15 * w - 0.2 * g; q.jaw = w * hold + 0.4 * g; q.crouch = 0.3 * g * (1 - r); an.K = g > 0 && r < 0.5 ? 30 : 12; seam += 0.8 * w * (1 - r); tear += 0.07 * g * (1 - r); const jerk = g * (1 - r) * Math.sin(T * 13) * 0.05;
    for (const i of [0, 1]) R(i, 1, lerp(lerp(1.15, 0.65, w), 0.42, g) + jerk, lerp(lerp(1.7, 4.7, w), 0.12, g * (1 - r)), lerp(lerp(0.9, -0.25, w), 2.05, g * (1 - r)), lerp(0.9, 0.5, g), lerp(0.2, 0.8, w)); }
  else if (p === 'clap') { const h = df.at, w = u(0.04, h * 0.55), g = u(h - 0.13, h), r = u(h + 0.12, df.dur - 0.1); q.rear = 1; q.front = 0.1 * w * (1 - g) - 0.2 * g * (1 - r); q.nx = -0.3; q.jaw = 0.7 * w * (1 - r); an.K = 20; seam += 0.5 * w * (1 - g); for (const i of [0, 1]) R(i, 1, lerp(lerp(1.15, 2.45, w), 0.16, g * (1 - r)), lerp(1.75, 1.3 + 0.7 * w * (1 - g), w), lerp(lerp(0.95, 0.35, w), 2.0, g), 1, 0.5); }
  else if (p === 'jaws') { const h = df.at, w = u(0.02, h * 0.55) * (1 - u(h - 0.13, h)), g = u(h - 0.13, h) * (1 - u(h + 0.15, h + 0.55)); if (up || df.rend) q.rear = 1; q.front = 0.14 * w - 0.5 * g; q.pitch = -0.22 * g; q.nx = 0.45 * w - 0.5 * g; q.hx = 0.35 * w - 0.1 * g; q.jaw = 1.2 * u(0.02, h * 0.6) * (1 - u(h - 0.02, h + 0.05)); q.crouch = 0.25 * g; an.K = 26;
    if (df.rend && e.held && G.t < e.held.till) { const o = e.held.o, [l, b] = bearing(f, o); R(e.held.i, 1, Math.sin(b) * l * (e.held.i ? -1 : 1) + 0.75, 1.25, Math.cos(b) * l - 0.1, 0.35, 0.3); } else for (const i of [0, 1]) R(i, 1, 1.2, 2.2, 0.3, 0.8, 0.2); }
  else if (p === 'grasp') { const i = e.arm, h = df.at, w = u(0.03, h * 0.6), g = u(h - 0.18, h), r = u(h + 0.25, df.dur - 0.1); /* the arm held out straight, the hand flat and the fingers wide: nothing else it does looks so */ q.rear = 1; q.nx = -0.2; q.hy = (i ? -1 : 1) * -0.3 * w; q.front = -0.16 * g * (1 - r); q.twist = (i ? -1 : 1) * 0.3 * g * (1 - r); an.K = 17; R(i, 1, lerp(lerp(1.15, 0.75, w), 0.2, g), lerp(1.75, lerp(2.15, 1.3, g), w), lerp(lerp(0.95, 1.15, w), 2.3, g * (1 - r)), 1.25, 0); R(1 - i, 1, 1.0, 2.1, -0.1, 0.3, 0); }
  else if (p === 'tear' || p === 'burn') { const h = df.at, w = u(0.05, 0.5), o = u(h - 0.2, h + 0.15), r = u(df.dur - 0.5, df.dur + 0.1); q.arch = 0.75 * w * (1 - o); q.crouch = 0.42 * w * (1 - o); q.nx = -0.4 * w * (1 - o) + 0.6 * o * (1 - r); q.hx = 0.5 * o * (1 - r); q.jaw = (p === 'burn' || o > 0 ? 1 : 0.3) * o * (1 - r); q.shake = w * (1 - o); if (p === 'tear') q.rear = o; an.K = 13; tear = lerp(p === 'tear' ? 0.03 : 0.1, lerp(0.26, tear, r), u(0.2, h)); seam = lerp(seam, 1.9, w * (1 - r)); if (p === 'burn') { white = u(0.4, h); script = lerp(0.12, 1.1, u(0.4, h)); }
    const y = p === 'tear' ? 3.3 : 2.9; for (const i of [0, 1]) R(i, u(h - 0.45, h) * (p === 'burn' ? 1 - r : 1), lerp(0.7, 2.0, o), lerp(3.2, y, o), lerp(-0.4, 0.25, o), lerp(0.2, 1.15, o), 0.1); }
  else if (p === 'storm') { const i = Math.min(a.k || 0, df.beats.length - 1), b = df.beats[i], pr = i ? df.beats[i - 1] : 0, done = (a.k || 0) >= df.beats.length, w = done ? 0 : smooth(pr + 0.03, pr + (b - pr) * 0.6, t), g = done ? 1 : smooth(b - 0.1, b + 0.02, t), sd = i % 2 ? -1 : 1, last = i === df.beats.length - 1; q.crouch = 0.12; q.jaw = 0.8; q.nx = 0.05; q.front = last ? 0.3 * w * (1 - g) - 0.3 * g : 0.08; q.twist = last ? 0 : sd * (-0.45 * w * (1 - g) + 0.55 * g); q.pitch = last ? 0.25 * w * (1 - g) - 0.12 * g : 0.06; an.K = 24; seam += 0.5;
    for (const k of [0, 1]) { const mine = last || k === i % 2; R(k, 1, mine ? lerp(lerp(1.0, 1.7, w), last ? 0.4 : -0.6, g) : 0.9, mine ? lerp(lerp(1.9, 3.3, w), last ? 0.15 : 0.9, g) : 2.0, mine ? lerp(lerp(1.2, 0.2, w), 2.25, g) : 1.3, 0.95, 0.75); } }
  else if (p === 'spit') { /* its back up like a cat's, the seam to the sky, and the head put down out of the way */ const w = u(0.05, df.at * 0.8) * (1 - u(df.dur - 0.45, df.dur)), k = t > df.at ? Math.max(0, Math.sin((t - df.at) / df.every * TAU)) : 0; q.arch = 0.85 * w + 0.1 * k; q.crouch = -0.06 * w + 0.12 * k; q.nx = -0.75 * w; q.hx = -0.1 * w; q.jaw = 0.2 + 0.3 * k; q.side = w; q.shake = 0.6 * w; an.K = 14; tear = lerp(tear, 0.24 + 0.05 * k, w); seam = lerp(seam, 1.7 + 1.2 * k, w); an.wave = t < df.at ? -9 : lerp(1.2, -1.6, ((t - df.at) / df.every) % 1); for (const i of [0, 1]) R(i, w, 1.35, 0.1, i ? 0.3 : 0.9, 0.9, 0.9); }
  else if (f.ai !== 'fight') { q.crouch = 0.12; q.nx = -0.3; seam = 0.1; }
  const K = p === 'spit' || p === 'pounce' ? 12 : 6; an.seam = damp(an.seam, seam, K, dt); an.tear = damp(an.tear, tear, K, dt); an.script = damp(an.script, script, 5, dt); an.white = damp(an.white, white, 4, dt);
}

/* for whoever measures it, and the links: put back as it was before it came */
export const Faolchu = { FA, HIT, start, extrude, gape };
export function faolchuFlags(from) { setFlag('faolchu'); if (from) setFlag(from); for (let i = 0; i < FARMSTEAD.foes.length; i++) S.w.dead[FARMSTEAD.id + ':' + i] = true; }
