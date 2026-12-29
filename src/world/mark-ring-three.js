/* global THREE */
/* Three more of the Mark's captains (Session 4103; the head of mark-ring-men.js is how a man is made):
     KETIL  short, bald and as broad as a door, an axe in each hand. He throws them, the one and then the other. Then he has none, and has to go and fetch them from where they stuck. So get out of their way, and be
            standing over them when he comes: he stoops for each, and stooping he is yours. Stand in his road and he will put his shoulder into you
     SVALA  small and quick, two knives. She does not stay: a flurry, and off again. And she kicks up the snow and is gone in it, and comes out at your back. She is always at your back. Turn right round, and she runs on to
            a guard she did not look for, and stands there a second and a half with her arms full
     EIRIK  the oldest, and a greatsword. He does nothing. Swing at him, and he is a step back from where you swung and his own blow is on its way; every time. But he has no patience left. Leave him be, and in
            two seconds or three he begins it himself, slowly, and with everything he has; and what follows that is a long time getting the sword up again
   First guesses, every number */
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { strike, targets } from '../game/combat.js';
import { HumanAnim } from '../actors/anim.js';
import { person } from '../actors/people.js';
import { heldItem } from '../actors/rig.js';
import { FIGHTS, LIKE, pickOf, ring, slow, wear } from './mark-wild-ring.js';
import { parkedOn, clearingDue, cleared } from '../actors/clearing.js';
import { GUARD, NEVER, end, heaves, man, reaches } from './mark-ring-men.js';
import * as Land from './land.js';
import { angDelta, damp, dampAngle, sat } from '../core/util.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), NOSE = new V3(0, 0, -1);
const K = { chop: MOVES.chop.keys, hack: MOVES.hack.keys, fell: MOVES.fell.keys, thrust: MOVES.thrust.keys, mow: MOVES.mow.keys, back: MOVES.mowback.keys, crown: MOVES.crown.keys };
/* a weapon in the other hand: hung on it, and pointed by `dir`, in the body's own way (x right, y up, −z before). `keys` of a blow's `other`: [t, hand x y z, points x y z] */
function lefty(f, m) {
  const L = f.lefty = { m, dir: new V3(-0.2, 0.45, -0.85), at: [-0.3, 1.04, -0.26], on: true }; f.anim.b.handL.add(m); m.position.set(0, -0.075, -0.005);
  const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => {
    const A = s.action, d = A && A.def, O = d && d.other; let x = -0.2, y = 0.45, z = -0.85; L.at[0] = -0.3; L.at[1] = 1.04; L.at[2] = -0.26;
    if (O) { let i = 0; while (i < O.length - 2 && O[i + 1][0] < A.t) i++; const p = O[i], q = O[i + 1], u = sat((A.t - p[0]) / (q[0] - p[0])), k = u * u * (3 - 2 * u), m2 = (j) => p[j] + (q[j] - p[j]) * k; L.at[0] = m2(1); L.at[1] = m2(2); L.at[2] = m2(3); x = m2(4); y = m2(5); z = m2(6); }
    if (d && !d.left) d.left = L.at; else if (!d && f.ai === 'fight' && !s.rest && !s.gesture) { s.gesture = (P) => { P.lw = 1; P.lh.fromArray(L.at); P.rw = 1; P.rh.set(0.3, 1.04, -0.26); P.rd.set(-0.18, 0.5, -0.85); }; L.mine = true; }
    up(dt, s); if (L.mine) { s.gesture = null; L.mine = false; }
    L.m.visible = L.on; if (!L.on) return; L.dir.set(x, y, z).normalize(); _q.setFromAxisAngle(_a.set(0, 1, 0), s.yaw); _b.copy(L.dir).applyQuaternion(_q); _q.setFromUnitVectors(NOSE, _b); f.anim.b.handL.getWorldQuaternion(_q2); L.m.quaternion.copy(_q2).invert().multiply(_q);
  }; return L;
}
const base = { sfx: 'swing_light', stop: 0.06, noHit: true };

/* ---------------- Ketil ---------------- */
const AXES = { speed: 15, lead: 0.55, r: 0.24, over: 3, spin: 17, near: 0.95 };
/* the axe in the air: what it does to whoever it meets */
const FLIES = { name: 'cp_kaxe', dmg: 0.85, post: 1.6, stop: 0.08, shot: true, big: true, sfx: 'swing_light' };
const THROW1 = { ...base, name: 'cp_kthrow', dur: 1.35, hit: NEVER, link: 0.98, loose: 0.76, side: 0, tell: 0.76, voice: 0.5, keys: [[0, ...GUARD], [0.36, 0.4, 1.62, 0.16, 0.05, 0.75, 0.6, -0.7, -0.1, 0.1], [0.66, 0.4, 1.7, 0.24, 0.05, 0.6, 0.78, -0.85, -0.16, 0.12], [0.76, 0.3, 1.5, -0.42, 0, 0.3, -0.95, 0.1, 0.24, 0.12], [0.9, 0.1, 1.05, -0.6, -0.1, -0.5, -0.85, 0.4, 0.36, 0.16], end(1.35)], other: [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [0.6, -0.26, 1.24, -0.5, -0.1, 0.5, -0.8], [1.35, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
const THROW2 = { ...base, name: 'cp_kthrow2', dur: 1.35, hit: NEVER, loose: 0.62, side: 1, tell: 0.62, keys: [[0, 0.3, 1.0, -0.3, -0.18, -0.5, -0.8, 0.3, 0.2, 0.1], [0.5, 0.3, 1.1, -0.4, -0.18, -0.5, -0.8, 0.75, -0.12, 0.12], [0.66, 0.34, 0.95, -0.1, -0.18, -0.5, -0.8, -0.2, 0.26, 0.12], [0.85, 0.36, 0.9, 0.05, -0.18, -0.6, -0.8, -0.4, 0.34, 0.14], end(1.35)], other: [[0, -0.3, 1.1, -0.2, -0.1, 0.6, -0.6], [0.46, -0.4, 1.7, 0.22, -0.05, 0.6, 0.78], [0.52, -0.4, 1.7, 0.22, -0.05, 0.6, 0.78], [0.62, -0.3, 1.5, -0.42, 0, 0.3, -0.95], [0.78, -0.1, 1.05, -0.58, 0.1, -0.5, -0.85], [1.35, -0.3, 1.0, -0.2, -0.2, -0.5, -0.85]] };
const CHOP1 = { ...base, name: 'cp_kchop', keys: slow(K.chop, 0.3, 0.3), dur: 1.3, hit: [0.6, 0.74], link: 0.82, r: 2.0, wide: 0.6, dmg: 1, post: 1.2, lunge: [0.48, 0.68, 1.4], tell: 0.6, range: 2.3, other: [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [0.6, -0.46, 1.1, 0.1, -0.6, 0.5, 0.3], [1.3, -0.4, 1.3, 0.1, -0.4, 0.8, 0.3]] };
const CHOP2 = { ...base, name: 'cp_kchop2', dur: 1.15, hit: [0.44, 0.58], link: 0.7, r: 2.0, wide: 0.6, dmg: 1, post: 1.2, lunge: [0.34, 0.54, 1.3], tell: 0.44, range: 2.3, keys: [[0, 0.2, 0.95, -0.4, -0.3, -0.6, -0.7, 0.4, 0.2, 0.12], [0.36, 0.42, 1.0, 0.1, 0.4, -0.3, -0.6, 0.75, 0.02, 0.1], [0.5, 0.44, 1.0, 0.2, 0.5, -0.3, -0.5, -0.45, 0.22, 0.12], [0.7, 0.4, 1.0, 0.1, 0.3, -0.2, -0.8, -0.5, 0.2, 0.1], end(1.15)], other: [[0, -0.42, 1.3, 0.1, -0.5, 0.7, 0.4], [0.36, -0.5, 1.56, 0.22, -0.4, 0.75, 0.55], [0.46, -0.3, 1.35, -0.45, -0.1, 0.2, -0.98], [0.58, 0.16, 1.05, -0.5, 0.8, -0.35, -0.5], [0.75, 0.2, 1.0, -0.3, 0.85, -0.3, 0.1], [1.15, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
/* the both of them together, over his head */
const BOTH = { ...base, name: 'cp_kboth', keys: slow(K.fell, 0.36, 0.52), dur: 1.95, link: 1.5, hit: [0.88, 1.02], r: 2.25, wide: 0.55, dmg: 1.8, post: 2.4, lunge: [0.76, 0.98, 2.2], tell: 0.88, range: 3, big: true, heavy: true, parry: false, sfx: 'swing_heavy', stop: 0.1, voice: 0.7, other: [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [0.5, -0.22, 1.75, 0.05, 0, 0.6, 0.8], [0.8, -0.2, 1.8, 0.1, 0, 0.5, 0.86], [0.95, -0.2, 1.1, -0.6, 0, -0.35, -0.95], [1.4, -0.2, 0.9, -0.55, 0, -0.5, -0.85], [1.95, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
/* and one of them alone, if that is what he has */
const STOOP = { ...base, name: 'cp_kstoop', dur: 1.6, hit: NEVER, stuck: true, takes: 0.92, free: 1.25, turn: 0.3, tell: 9, keys: [[0, 0.3, 0.9, -0.3, 0, -0.6, -0.8, 0, 0.2, 0.1], [0.32, 0.16, 0.42, -0.56, 0, -0.8, -0.6, 0, 0.95, 0.46], [0.6, 0.16, 0.36, -0.5, 0, -0.8, -0.6, 0.1, 1.0, 0.5], [0.9, 0.18, 0.44, -0.46, 0, -0.8, -0.6, -0.1, 0.9, 0.46], [1.2, 0.3, 0.8, -0.36, 0, -0.2, -0.95, 0, 0.35, 0.2], end(1.6)], other: [[0, -0.3, 0.9, -0.3, -0.2, 0, -0.95], [0.4, -0.3, 0.7, -0.42, -0.2, -0.3, -0.9], [1.6, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
const BARGE = { ...base, name: 'cp_kbarge', dur: 1.45, link: 1.15, hit: [0.62, 0.95], out: 0.8, r: 0.95, dmg: 1.3, post: 1.4, lunge: [0.6, 0.92, 4.4], tell: 0.62, range: 5, big: true, unblockable: true, parry: false, voice: 0.9, keys: [[0, ...GUARD], [0.36, 0.34, 0.86, 0.1, 0.1, -0.5, -0.85, 0.7, 0.3, 0.26], [0.6, 0.34, 0.84, 0.14, 0.1, -0.5, -0.85, 0.85, 0.36, 0.32], [0.95, 0.34, 0.9, 0.06, 0.1, -0.5, -0.85, 0.75, 0.46, 0.24], end(1.45)], other: [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [0.5, -0.12, 1.2, -0.3, 0.6, 0.2, -0.7], [0.95, -0.12, 1.2, -0.34, 0.6, 0.2, -0.7], [1.45, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
const HOP = { ...base, name: 'cp_khop', dur: 0.72, hit: NEVER, link: 0.6, turn: 5, tell: 9, lunge: [0.05, 0.46, -5], keys: [[0, ...GUARD], [0.2, 0.36, 0.95, -0.1, 0.1, 0.3, -0.95, 0, 0.26, 0.24], [0.45, 0.36, 1.05, -0.2, 0, 0.4, -0.9, 0, 0.05, 0.12], end(0.72)] };
const hands = (f) => (f.ax[0].st === 'hand' ? 1 : 0) + (f.ax[1].st === 'hand' ? 1 : 0), lying = (f) => f.ax.filter((x) => x.st === 'lies').sort((a, b) => Math.hypot(a.m.position.x - f.pos.x, a.m.position.z - f.pos.z) - Math.hypot(b.m.position.x - f.pos.x, b.m.position.z - f.pos.z))[0];
function holds(f, i) { const x = f.ax[i], A = f.anim; if (x.st !== 'hand' && x.m.parent) x.m.parent.remove(x.m); x.st = 'hand'; if (i) { f.lefty.m = x.m; A.b.handL.add(x.m); x.m.position.set(0, -0.075, -0.005); f.lefty.on = true; } else { x.m.quaternion.identity(); A.hold(x.m, null); if (A.case) A.case.visible = false; } x.m.visible = true; }
function looses(f, i, tg) {
  const x = f.ax[i], A = f.anim; x.m.updateWorldMatrix(true, false); x.m.getWorldPosition(_a); if (i) f.lefty.on = false; else { A.item = null; } x.m.parent?.remove(x.m); f.rig.root.parent.add(x.m); x.m.visible = true; x.m.position.copy(_a); x.from = _a.clone(); x.st = 'fly'; x.t = 0; x.n = {}; x.dodged = false;
  const d = Math.max(1, Math.hypot(tg.pos.x - _a.x, tg.pos.z - _a.z)), T = d / AXES.speed, tx = tg.pos.x + (tg.vel ? tg.vel.x : 0) * T * AXES.lead - _a.x, tz = tg.pos.z + (tg.vel ? tg.vel.z : 0) * T * AXES.lead - _a.z, l = Math.hypot(tx, tz) || 1; x.v = new V3(tx / l * AXES.speed, 0, tz / l * AXES.speed); x.yaw = Math.atan2(-tx, -tz); const T2 = (l + AXES.over) / AXES.speed; x.v.y = (tg.pos.y + 1.15 - _a.y) / (l / AXES.speed) + 2.2; x.g = 2 * (_a.y + x.v.y * T2 - tg.pos.y) / (T2 * T2);
  say('swing_heavy', _a, 0.8); G.emit('thrown', f, x);
}
function drops(f, x) { const p = x.m.position, g = ring(); if (g) { const a = p.x - g.x, b = p.z - g.z, l = Math.hypot(a, b), r = g.r - 1.5; if (l > r) { p.x = g.x + a / l * r; p.z = g.z + b / l * r; } } p.y = Land.heightAt(p.x, p.z) + 0.2; x.st = 'lies'; x.m.rotation.set(-1.05, x.yaw, 0, 'YXZ'); say('mw_pick', p, 0.8); G.fx?.dust(p, 5); }
function flies(f, dt) {
  for (const x of f.ax) {
    if (x.st !== 'fly') continue; const p = x.m.position, n = 3, h = dt / n; x.t += dt; if (!x.sung || G.t - x.sung > 0.14) { x.sung = G.t; say('swing_light', p, 0.35); }
    for (let i = 0; i < n && x.st === 'fly'; i++) {
      x.v.y -= x.g * h; p.addScaledVector(x.v, h); const g = ring(); if (p.y < Land.heightAt(p.x, p.z) + 0.16 || (g && Math.hypot(p.x - g.x, p.z - g.z) > g.r - 0.7) || x.t > 3) { drops(f, x); break; }
      for (const o of targets(f)) {
        if (o.dead || o.zone !== f.zone || x.n[o.id || 'you'] || Math.hypot(o.pos.x - p.x, o.pos.z - p.z) > o.radius + AXES.r || p.y < o.pos.y - 0.1 || p.y > o.pos.y + (o.height || 1.8) + 0.15) continue;
        const how = strike(f, o, FLIES, { n: 1 }, p.clone(), x.from.x, x.from.z); x.n[o.id || 'you'] = 1; if (how !== 'dodge' && how !== 'none') { p.addScaledVector(x.v, -0.05); drops(f, x); break; }
      }
    }
    if (x.st === 'fly') x.m.rotation.set(-x.t * AXES.spin, x.yaw, 0, 'YXZ');
  }
}
const PARKED = { within: 2.2, swung: 1.6, secs: 2, cools: 1, again: 3 };
const ketil = man({
  kind: { hp: 500, power: 34, armor: 0.28, posture: 140, scale: 1.06, height: 1.85, radius: 0.5, mass: 1.7, run: 5.8, fight: 2.8, hurry: 5.8, turn: 7, keep: 1.7, staggerDur: 2.2, name: 'Ketil, Captain of the Ring' },
  moves: [CHOP1, BOTH, THROW1], wait: [0.6, 1.1], parked: PARKED,
  wears(f, T) {
    f.rig = person({ ...LIKE, skin: 0xc08a68, hair: 0x7a2f1c, hairStyle: 'bald', beard: 0x8a3a20, beardFull: true, tunic: 0xa3967a, sleeve: 0x7e2a20, armour: 0x4b3426, bulk: 1.5, shoulders: 1.42, limb: 1.24, brawn: 1, mass: 1.25, neck: 1.35, headScale: 1.12, eyes: 0x50616a }, { who: f }); wear(f.rig, 2, true);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.ax = [0, 1].map(() => ({ m: heldItem('axe'), st: 'hand' })); f.anim.hold(f.ax[0].m, null); if (f.anim.case) f.anim.case.visible = false; lefty(f, f.ax[1].m); f.shielded = false; f.voice = ['outlaw2', 0.94];
    const rs = f.reset.bind(f); f.reset = (...q) => { rs(...q); for (const i of [0, 1]) if (f.ax[i].st !== 'hand') holds(f, i); }; const gone = f.dispose.bind(f); f.dispose = (...q) => { for (const x of f.ax) if (x.st !== 'hand') x.m.parent?.remove(x.m); gone(...q); };
    f.also = (dt) => { flies(f, dt); if (f.eased) for (const i of [0, 1]) if (f.ax[i].st === 'lies' && G.t - (f.beatT ?? 0) > 6) holds(f, i); };
  },
  stands(f, s) { if (!hands(f)) { s.armed = false; } },
  acting(f, a, dt, tg, m) {
    const d = a.def; a.hold = null; if (d.loose !== undefined) { if (!a.did && a.t >= d.loose) { a.did = true; if (f.ax[d.side].st === 'hand') looses(f, d.side, tg); } return; }
    if (d === STOOP) { if (!a.did && a.t >= d.takes) { a.did = true; const x = m.goal; if (x && x.st === 'lies') { holds(f, f.ax.indexOf(x)); say('mw_tug', f.pos, 0.8); G.fx?.dust(f.pos, 6); } m.goal = null; } return; }
    if (d === BARGE) { heaves(f, a, d, { fling: 7, up: 3, lie: 0.3, rise: 0.95 }); return; } if (d.r) reaches(f, a, d);
  },
  runs(f, m, tg, d, reach, off, R) {
    const n = hands(f), x = lying(f); m.barge = Math.max(0, (m.barge || 0) - 1 / 60);
    if (n < 2) {
      if (!x) return null; const l = Math.hypot(x.m.position.x - f.pos.x, x.m.position.z - f.pos.z), a = Math.atan2(-(x.m.position.x - f.pos.x), -(x.m.position.z - f.pos.z)); if (l < AXES.near) { m.goal = x; return [STOOP]; }
      /* you, in his road */
      if (reach < 1.9 && !m.barge && off < 0.7 && Math.abs(angDelta(a, f.yawTo(tg))) < 0.7) { m.barge = 5; return [BARGE]; } if (n === 1 && f.ax[0].st === 'hand' && reach < 1.6 && off < 0.5 && m.wait <= 0) return [CHOP1]; return null;
    }
    if (reach < 2.2 && off < 0.7 && f.last !== BARGE && clearingDue(f, PARKED)) { cleared(f); return [BARGE]; }
    if (off > 0.4 || m.wait > 0) return null; if (reach <= CHOP1.range) return pickOf(R('run'), [[[CHOP1, CHOP2, HOP, THROW1, THROW2], 3], [[BOTH, HOP, THROW1, THROW2], 1.6], [[CHOP1, CHOP2, BOTH], 0.8]]); if (d > 3.9) return [THROW1, THROW2]; return null;
  },
  goes(f, m, tg, d, reach, off, dt) {
    const x = hands(f) < 2 ? lying(f) : null; let vx = 0, vz = 0;
    if (x) { const a = x.m.position.x - f.pos.x, b = x.m.position.z - f.pos.z, l = Math.hypot(a, b) || 1, v = l > 0.8 ? 4.6 : 0; vx = a / l * v; vz = b / l * v; f.yaw = dampAngle(f.yaw, Math.atan2(-a, -b), 9, dt); }
    /* with both he would rather have the length of the ring between you */
    else { const g = ring(), back = d < 4.4 && m.wait > 0.1; f.yaw = dampAngle(f.yaw, f.yawTo(tg), 8, dt); const s = f.strafe * 1.2, v = back ? -2.4 : reach > 2 && d < 3.9 ? 1.9 : d > 8 ? 2.4 : 0; vx = f.fx * v - f.fz * s; vz = f.fz * v + f.fx * s; if (g && back && Math.hypot(f.pos.x - g.x, f.pos.z - g.z) > g.r - 2.2) { vx = -f.fz * f.strafe * 3; vz = f.fx * f.strafe * 3; } }
    f.vel.x = damp(f.vel.x, vx, 7, dt); f.vel.z = damp(f.vel.z, vz, 7, dt); return true;
  },
  soft: (f) => (f.act && f.act.def === STOOP && f.act.t < STOOP.free ? 1.8 : 1),
});

/* ---------------- Svala ---------------- */
const knives = (dur, t0, t1) => [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [t0, -0.46, 1.2, 0.12, -0.7, 0.3, 0.4], [t1, 0.1, 1.15, -0.55, 0.7, -0.1, -0.7], [t1 + 0.14, 0.24, 1.05, -0.36, 0.95, -0.1, 0], [dur, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]], still = (dur) => [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [dur * 0.4, -0.42, 1.0, 0.05, -0.4, 0.4, -0.6], [dur, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]];
const N1 = { ...base, name: 'cp_s1', keys: slow(K.chop, 0.3, 0.14), dur: 0.95, hit: [0.44, 0.56], link: 0.6, r: 1.75, wide: 0.55, dmg: 0.7, post: 0.7, lunge: [0.3, 0.5, 1.9], tell: 0.44, range: 2.7, other: still(0.95) };
const N2 = { ...base, name: 'cp_s2', dur: 0.9, hit: [0.32, 0.44], link: 0.5, r: 1.75, wide: 0.55, dmg: 0.7, post: 0.7, lunge: [0.2, 0.4, 1.4], tell: 0.32, range: 2.7, keys: [[0, 0.1, 1.1, -0.4, -0.5, -0.2, -0.8, 0.4, 0.14, 0.1], [0.26, 0.4, 1.05, 0, 0.3, 0, -0.9, 0.7, 0, 0.12], [0.44, 0.42, 1.05, 0.12, 0.4, 0, -0.9, -0.5, 0.16, 0.12], end(0.9)], other: knives(0.9, 0.26, 0.38) };
const N3 = { ...base, name: 'cp_s3', keys: slow(K.thrust, 0.14, 0.32), dur: 1.05, hit: [0.46, 0.6], link: 0.72, r: 1.9, wide: 0.45, dmg: 1, post: 1, lunge: [0.36, 0.56, 2.2], tell: 0.46, range: 3, other: [[0, -0.2, 1.1, -0.3, -0.1, 0.2, -0.95], [0.36, -0.4, 1.15, 0.16, 0, 0.1, -1], [0.5, -0.16, 1.2, -0.6, 0.05, 0, -1], [0.64, -0.16, 1.2, -0.6, 0.05, 0, -1], [1.05, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
const AWAY = { ...base, name: 'cp_saway', dur: 0.66, hit: NEVER, link: 0.52, turn: 6, tell: 9, lunge: [0.03, 0.4, -5], keys: [[0, ...GUARD], [0.18, 0.36, 0.9, 0, 0.1, 0.2, -0.95, 0, 0.34, 0.3], [0.42, 0.34, 1.0, -0.2, 0, 0.4, -0.9, 0, 0.04, 0.12], end(0.66)], other: still(0.66) };
/* the snow, kicked up: and then nobody there */
const KICK = { ...base, name: 'cp_skick', dur: 0.62, hit: NEVER, up: 0.46, tell: 9, turn: 4, voice: 0.4, keys: [[0, ...GUARD], [0.3, 0.4, 0.7, 0.1, 0.4, -0.5, -0.6, -0.6, 0.5, 0.5], [0.46, 0.44, 1.2, -0.4, 0.5, 0.5, -0.6, 0.6, 0.2, 0.2], [0.62, 0.4, 1.2, -0.3, 0.5, 0.5, -0.6, 0.6, 0.2, 0.2]], other: [[0, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85], [0.3, -0.3, 0.6, -0.1, -0.4, -0.5, -0.6], [0.46, -0.36, 1.25, -0.45, -0.5, 0.5, -0.6], [0.62, -0.36, 1.2, -0.4, -0.5, 0.5, -0.6]] };
const PIN = { ...base, name: 'cp_spin', dur: 1.35, hit: [0.74, 0.9], r: 2.0, wide: 0.5, dmg: 1.9, post: 2, lunge: [0.44, 0.86, 6], tell: 0.74, range: 9, big: true, voice: 0.6, keys: [[0, 0.34, 1.0, 0.1, 0, 0.1, -1, -0.4, 0.3, 0.26], [0.5, 0.36, 1.5, 0.2, 0, 0.2, -1, -0.6, 0.1, 0.2], [0.68, 0.36, 1.6, 0.16, 0, 0, -1, -0.6, 0.04, 0.1], [0.78, 0.18, 1.3, -0.6, 0, -0.35, -0.95, 0.1, 0.32, 0.16], [0.95, 0.18, 1.15, -0.55, 0, -0.45, -0.9, 0.1, 0.4, 0.2], end(1.35)], other: [[0, -0.34, 1.0, 0.1, 0, 0.1, -1], [0.5, -0.36, 1.5, 0.2, 0, 0.2, -1], [0.68, -0.36, 1.6, 0.16, 0, 0, -1], [0.78, -0.18, 1.3, -0.6, 0, -0.35, -0.95], [0.95, -0.18, 1.15, -0.55, 0, -0.45, -0.9], [1.35, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
/* you were looking at her: she sits down in the snow, nearly, and her hands go out to save it */
const CAUGHT = { ...base, name: 'cp_scaught', dur: 1.95, hit: NEVER, stuck: true, free: 1.6, turn: 0.4, tell: 9, lunge: [0, 0.35, 0.9], keys: [[0, 0.36, 1.3, 0, 0, 0.1, -1, -0.3, 0.1, 0.2], [0.25, 0.62, 0.95, 0.1, 0.8, 0.1, -0.3, 0.2, -0.42, 0.46], [0.6, 0.6, 0.86, 0.16, 0.85, -0.1, -0.2, -0.15, -0.3, 0.52], [1.1, 0.5, 0.8, -0.1, 0.6, 0, -0.7, 0.1, 0.2, 0.44], [1.55, 0.36, 0.92, -0.2, 0.1, 0.3, -0.9, 0, 0.2, 0.22], end(1.95)], other: [[0, -0.36, 1.3, 0, 0, 0.1, -1], [0.25, -0.64, 1.05, 0.1, -0.8, 0.1, -0.3], [0.6, -0.62, 0.92, 0.16, -0.85, -0.1, -0.2], [1.1, -0.5, 0.8, -0.1, -0.6, 0, -0.7], [1.95, -0.3, 1.04, -0.26, -0.2, 0.45, -0.85]] };
const GONE = { secs: 1.05, far: 3.7, sees: 0.72, from: 0.16 };
const drift = (p, n, up = 1) => { const F = G.fx; if (!F || !F.soft) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283, r = 0.2 + ((i * 7) % 10) / 10; F.soft.emit(p.x + Math.cos(a) * r * 0.5, p.y + 0.2 + ((i * 3) % 7) / 7 * 1.3 * up, p.z + Math.sin(a) * r * 0.5, Math.cos(a) * 1.6 * r, 0.5 + ((i * 5) % 9) / 9 * 1.6 * up, Math.sin(a) * 1.6 * r, 0.9 + ((i * 11) % 7) / 10, 0.45, 1.5, 0.66, 0.7, 0.76, 0.42, 1.6, 0.5); } };
/* which way you are looking: the eye, when it is you */
const faces = (o, f) => Math.abs(angDelta(o === G.player && G.cam ? G.cam.yaw : o.yaw, Math.atan2(-(f.pos.x - o.pos.x), -(f.pos.z - o.pos.z)))) < GONE.sees;
/* one who only stands there and swings gets one blow in, and not two */
const STOOD = { secs: 0.9, again: 0 };
const svala = man({
  kind: { hp: 440, power: 35, posture: 95, scale: 0.98, height: 1.72, radius: 0.38, mass: 0.95, run: 6.4, fight: 4, hurry: 6.4, turn: 9, keep: 1.6, staggerDur: 2.2, name: 'Svala, Captain of the Ring' },
  moves: [N1, N3], wait: [0.5, 1.0], parked: { within: 2, swung: 1.6, secs: 2.4, cools: 1, again: 3 },
  wears(f, T) {
    f.rig = person({ ...LIKE, woman: true, skin: 0xd6ab8c, hair: 0xa8482a, hairStyle: 'tail', beard: undefined, beardFull: false, tunic: 0x5a2638, sleeve: 0x3c2c30, armour: 0x4a3626, bulk: 0.9, shoulders: 0.94, limb: 0.94, brawn: 0.2, mass: 0.92, neck: 0.98, headScale: 1.02, eyes: 0x5d7a62 }, { who: f }); wear(f.rig, 3, false);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.anim.hold(heldItem('steeldagger'), null); if (f.anim.case) f.anim.case.visible = false; lefty(f, heldItem('steeldagger')); f.shielded = false; f.voice = ['woman', 1.06]; f.hid = () => !!f.lost2;
    f.also = (dt) => { if (f.lost2 && (f.eased || f.ai !== 'fight')) { f.lost2 = null; } f.rig.root.visible = f.rig.root.visible && !f.lost2; };
  },
  acting(f, a, dt, tg, m) {
    const d = a.def; a.hold = null; /* struck twice in a flurry, she is out of it, and into the snow */ if (f.hp < (m.was ?? f.hpMax) - 1 && d !== CAUGHT) { m.took = (m.took || 0) + 1; if (m.took > (parkedOn(f, STOOD) ? 0 : 1) && d !== KICK && d !== AWAY && d !== PIN) m.seq = [AWAY, KICK]; } m.was = f.hp; if (d === CAUGHT || d === KICK) m.took = 0; if (d === KICK) { if (!a.did && a.t >= d.up) { a.did = true; drift(f.pos, 46); say('mw_dig', f.pos, 0.9); /* where your back is, from the way you look now */ const y = tg === G.player && G.cam ? G.cam.yaw : tg.yaw; m.seq.length = 0; f.lost2 = { t: 0, y, x: 0, z: 0, step: 0, sx: f.pos.x, sz: f.pos.z, side: f.strafe || 1 }; a.t = d.dur; if (G.player.target === f) G.player.target = null; } return; }
    if (d === PIN) { const l = f.dist(tg), w = 1.15 + tg.radius; if (l > w + 0.6 && a.t > d.lunge[0] && a.t < d.lunge[1]) { const e = Math.min(6, (l - w - 0.4) * 8) * dt; f.pos.x += f.fx * e; f.pos.z += f.fz * e; } /* (one who only runs on is run down) */ if (l < w && l > 0.05 && !a.met && a.t < d.hit[1] && Math.abs(angDelta(f.yaw, f.yawTo(tg))) < 1.4) { f.pos.x -= f.fx * (w - l); f.pos.z -= f.fz * (w - l); } /* (on to your back, and not through you) */ if (a.t < d.hit[0] && a.t > GONE.from && !a.met && faces(tg, f) && !tg.down) { a.met = true; m.next = CAUGHT; } if (a.met && a.t >= d.hit[0] - 0.02) { a.t = d.dur; return; } }
    if (d === CAUGHT && !a.puff) { a.puff = true; say('mw_tug', f.pos, 0.7); drift(f.pos, 10, 0.4); } if (d.r) reaches(f, a, d);
  },
  runs(f, m, tg, d, reach, off, R, dt) {
    const q = f.lost2; if (q) {
      /* round you in the white, and only her feet are heard */
      q.t += dt; q.step -= dt; const k = sat(q.t / GONE.secs), g = ring(), cx = tg.pos.x, cz = tg.pos.z; q.x = cx + Math.sin(q.y) * GONE.far; q.z = cz + Math.cos(q.y) * GONE.far; if (g) { const a = q.x - g.x, b = q.z - g.z, l = Math.hypot(a, b), r = g.r - 1.7; if (l > r) { q.x = g.x + a / l * r; q.z = g.z + b / l * r; } }
      const a0 = Math.atan2(q.sz - cz, q.sx - cx), a1 = Math.atan2(q.z - cz, q.x - cx), a = a0 + (Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) + (Math.abs(Math.abs(angDelta(a0, a1)) - Math.PI) < 0.02 ? 0.01 * q.side : 0)) * k, r = Math.hypot(q.sx - cx, q.sz - cz) * (1 - k) + Math.hypot(q.x - cx, q.z - cz) * k; f.pos.x = cx + Math.cos(a) * r; f.pos.z = cz + Math.sin(a) * r; f.vel.x = f.vel.z = 0; f.yaw = f.yawTo(tg);
      if (q.step <= 0) { q.step = 0.19; say('snow_creak', f.pos, 1.0); drift(f.pos, 2, 0.2); }
      if (k >= 1) { f.lost2 = null; drift(f.pos, 26); say('mw_burst', f.pos, 0.7); m.runs = 0; return [PIN, AWAY]; } return null;
    }
    if (f.hp < (m.was ?? f.hpMax) - 1) m.took = (m.took || 0) + 1; m.was = f.hp; if ((m.took || 0) > (parkedOn(f, STOOD) ? 0 : 1)) { m.took = 0; return [AWAY, KICK]; }
    if (off > 0.6 || m.wait > 0) return null; if (reach <= N1.range) { m.runs = (m.runs || 0) + 1; return m.runs > 1 || f.hp < f.hpMax * 0.5 ? [N1, N2, AWAY, KICK] : pickOf(R('run'), [[[N1, N2, AWAY], 2], [[N1, N2, N3, AWAY], 2], [[N3, AWAY], 1]]); } if (d > 5.5 && R('far')() < 0.02) return [KICK]; return null;
  },
  goes(f, m, tg, d, reach, off, dt) {
    if (f.lost2) { f.vel.x = f.vel.z = 0; return true; } const want = m.wait > 0 ? 3.9 : 1.4, v = d > want + 0.4 ? (d > 6 ? 5 : 3.6) : d < want - 0.6 ? -2.6 : 0, s = f.strafe * (m.wait > 0 ? 2.6 : 0.8); f.yaw = dampAngle(f.yaw, f.yawTo(tg), 10, dt); f.vel.x = damp(f.vel.x, f.fx * v - f.fz * s, 8, dt); f.vel.z = damp(f.vel.z, f.fz * v + f.fx * s, 8, dt); return true;
  },
  soft: (f) => (f.act && f.act.def === CAUGHT && f.act.t < CAUGHT.free ? 1.5 : 1),
});

/* ---------------- Eirik ---------------- */
const long = { two: true, grip: -0.2, sfx: 'swing_heavy', stop: 0.09, noHit: true }, WAITS = [0.2, 1.0, -0.34, -0.14, 0.42, -0.9, -0.3, 0.02, 0.1], eend = (t) => [t, ...WAITS];
/* a step out from under it, and the blow that was waiting */
const SLIP = { ...long, name: 'cp_eslip', dur: 0.62, hit: NEVER, link: 0.34, turn: 9, tell: 9, lunge: [0.0, 0.22, -2.7], keys: [[0, ...WAITS], [0.2, 0.36, 1.3, 0.06, 0.3, 0.7, 0.3, -0.7, -0.08, 0.16], [0.34, 0.4, 1.4, 0.16, 0.35, 0.7, 0.5, -0.9, -0.1, 0.16], [0.62, 0.4, 1.4, 0.16, 0.35, 0.7, 0.5, -0.9, -0.1, 0.16]] };
const REPAY = { ...long, name: 'cp_erepay', dur: 1.35, hit: [0.36, 0.52], r: 3.0, wide: 0.75, dmg: 1.45, post: 1.8, lunge: [0.2, 0.46, 3.0], tell: 0.36, range: 9, turn: 6, big: true, voice: 0.4, keys: [[0, 0.4, 1.4, 0.16, 0.35, 0.7, 0.5, -0.9, -0.1, 0.16], [0.26, 0.42, 1.44, 0.2, 0.35, 0.7, 0.55, -1.0, -0.1, 0.18], [0.4, 0.16, 1.24, -0.52, 0.2, 0.0, -1, 0.1, 0.24, 0.18], [0.52, -0.16, 1.05, -0.4, -0.75, -0.3, -0.6, 0.65, 0.26, 0.2], [0.8, -0.2, 0.98, -0.3, -0.8, -0.35, -0.3, 0.75, 0.2, 0.16], eend(1.35)] };
/* his own, when he can stand it no longer: across, and then down */
const SCYTHE = { ...long, name: 'cp_escythe', keys: slow(K.mow, 0.38, 0.56), dur: 1.95, hit: [0.94, 1.12], link: 1.3, r: 3.05, wide: 1.5, dmg: 1.4, post: 2, lunge: [0.82, 1.06, 2.0], tell: 0.94, range: 3.4, turn: 2.4, big: true, voice: 0.6 };
const SPLIT = { ...long, name: 'cp_esplit', dur: 2.9, hit: [1.12, 1.26], r: 3.2, wide: 0.4, dmg: 2.1, post: 3, lunge: [0.98, 1.2, 1.9], tell: 1.12, range: 3.6, turn: 1.6, big: true, heavy: true, parry: false, stop: 0.13, stuck: true, open: [1.3, 2.5], voice: 0.9, keys: [[0, ...WAITS], [0.5, 0.18, 1.72, 0.06, 0, 0.72, 0.68, -0.3, -0.12, 0.1], [0.98, 0.16, 1.84, 0.12, 0, 0.55, 0.84, -0.4, -0.2, 0.06], [1.12, 0.1, 1.5, -0.5, 0, 0.3, -0.95, 0, 0.2, 0.16], [1.22, 0.08, 0.82, -0.62, 0, -0.36, -0.93, 0.1, 0.56, 0.34], [1.5, 0.08, 0.76, -0.58, 0, -0.42, -0.9, 0.1, 0.62, 0.4], [2.2, 0.1, 0.78, -0.54, 0, -0.42, -0.9, 0, 0.55, 0.36], [2.55, 0.16, 0.9, -0.44, -0.05, 0, -0.98, -0.2, 0.25, 0.2], eend(2.9)] };
/* and at one who stands off and shoots */
const COMES = { ...long, name: 'cp_ecomes', keys: slow(K.thrust, 0.14, 0.8), dur: 2.3, hit: [0.92, 1.24], near: 0, r: 2.9, wide: 0.4, dmg: 1.5, post: 2, lunge: [0.9, 1.22, 5.6], tell: 0.92, range: 8.2, turn: 2.6, big: true, voice: 0.8, stuck: true, open: [1.3, 1.95] };
const PATIENCE = [1.8, 2.8], SEES = 3.5;
const eirik = man({
  kind: { hp: 470, power: 28, posture: 190, armor: 0.2, scale: 1.16, height: 2.05, radius: 0.46, mass: 1.6, run: 4.8, fight: 2.0, hurry: 4.8, turn: 7, keep: 2.6, staggerDur: 2.2, name: 'Eirik, Captain of the Ring' },
  moves: [SCYTHE, SPLIT, COMES], wait: [0.2, 0.4], parked: { within: 2.0, swung: 1.6, secs: 99, cools: 1, again: 9 },
  wears(f, T) {
    f.rig = person({ ...LIKE, skin: 0xb98d72, hair: 0xc9c6be, hairStyle: 'long', beard: 0xc9c6be, beardFull: true, old: true, tunic: 0x2a2d34, sleeve: 0x33353b, armour: 0x3a3d43, bulk: 1.12, shoulders: 1.2, limb: 1.04, brawn: 0.6, mass: 1.02, neck: 1.1, headScale: 1.1, eyes: 0x8a95a0 }, { who: f }); wear(f.rig, 1, true);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.anim.hold(heldItem('greatsword'), null); if (f.anim.case) f.anim.case.visible = false; f.shielded = false; f.voice = ['outlaw', 0.8];
  },
  stands(f, s) { s.armed = true; const on = f.ai === 'fight' && !f.eased; if (on) s.gesture = (P) => { P.rw = 1; P.rh.set(WAITS[0], WAITS[1], WAITS[2]); P.rd.set(WAITS[3], WAITS[4], WAITS[5]); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, -0.2); P.twist = WAITS[6]; P.lean = WAITS[7]; P.crouch = Math.max(P.crouch || 0, WAITS[8]); }; },
  acting(f, a, dt, tg, m) { const d = a.def; m.saw = tg.act; m.idle = 0; f.block = false; if (d.r) reaches(f, a, d); else a.hold = null; if (d === SPLIT && !a.rung && a.t > 1.2) { a.rung = true; say('mw_wall', f.pos, 0.8); G.cam?.shake(0.2); G.fx?.dust(_a.set(f.pos.x + f.fx * 2, f.pos.y, f.pos.z + f.fz * 2), 9); } },
  runs(f, m, tg, d, reach, off, R, dt) {
    /* a blow begun within his reach, and he has it already */
    const A = tg.act, swings = A && A !== m.saw && A.def && (A.def.hit || A.def.shot); if (swings) { m.saw = A; if (d < SEES && off < 1.2) return [SLIP, REPAY]; } if (!A) m.saw = null;
    m.idle = (m.idle || 0) + dt; if (!m.till) m.till = R('till').range(...PATIENCE); if (m.idle < (d > 4.6 ? m.till * 0.5 : m.till) || off > 0.4) return null;
    if (reach <= SCYTHE.range) { m.till = 0; return pickOf(R('run'), [[[SPLIT], 2.4], [[SCYTHE, SPLIT], 2.2]]); } if (d > 4.4 && reach < COMES.range) { m.till = 0; return [COMES]; } return null;
  },
  goes(f, m, tg, d, reach, off, dt) {
    f.block = d > SEES; /* a shaft, or anything thrown at him from off, he turns with the flat of it while he waits */ const g = ring(), v = d > 3.1 ? (d > 6 ? 3.0 : 1.7) : d < 2 ? -1.3 : 0, s = f.strafe * 0.7; f.yaw = dampAngle(f.yaw, f.yawTo(tg), 8, dt); let x = f.fx * v - f.fz * s, z = f.fz * v + f.fx * s; if (g && v < 0 && Math.hypot(f.pos.x - g.x, f.pos.z - g.z) > g.r - 2) { x = -f.fz * f.strafe * 1.6; z = f.fx * f.strafe * 1.6; }
    f.vel.x = damp(f.vel.x, x, 5, dt); f.vel.z = damp(f.vel.z, z, 5, dt); return true;
  },
  soft: (f) => { const a = f.act; return a && a.def.open && a.t > a.def.open[0] && a.t < a.def.open[1] ? 1.4 : 1; },
});
/* who has something of his own going on besides his blows: an axe in the air, a flurry of snow */
for (const M of [ketil, svala, eirik]) { const at = M.attach; M.attach = (f, T) => { at(f, T); const up = f.update.bind(f); f.update = (dt, ...q) => { const r = up(dt, ...q); if (f.also) f.also(dt); return r; }; const was = f.meets; f.meets = (...q) => !!f.lost2 || (!!f.act && f.act.def === SLIP) || was(...q); /* (nobody there to strike: she is in the snow, or he has stepped out from under it) */ }; }
Object.assign(FIGHTS, { ketil, svala, eirik });
export const THREE_MEN = { ketil, svala, eirik }, BLOWS3 = { THROW1, THROW2, CHOP1, CHOP2, BOTH, STOOP, BARGE, HOP, N1, N2, N3, AWAY, KICK, PIN, CAUGHT, SLIP, REPAY, SCYTHE, SPLIT, COMES };
