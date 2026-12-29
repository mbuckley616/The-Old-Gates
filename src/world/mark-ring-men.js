/* global THREE */
/* How the Mark's captains fight (Session 4103), but for Gunnar and his great axe (mark-wild-ring.js, mark-wild-axe.js). Seven who are told apart by what they carry, how they are built and ONE HABIT each, and it is the
   habit that beats them: more health is nowhere the difference.
     OSK    sword and shield; the youngest, and slight. He cannot stop. A cut, a cut back and a third with all of him in it, and if that third does not land he goes stumbling after it for two seconds. So give
            ground, or guard, or turn one, and hit him then. He runs at you with the point as well, and stumbles off the end of that
     INGA   a mace and a shield as tall as she is. She does not step back, not for anything: she comes on behind it at a walk, and what strikes it does nothing to her. But she turns slowly. Go round, or roll past, and
            her back is yours until she has swung about; or beat the shield down with heavy blows. Stand before it too long and it is put in your face, and you are on yours
     HAKON  a spear, and he is a head and a half over you. All of his blows are at the length of it: a long thrust, two short ones, the shaft round at your shins. Inside it he can do nothing at all but
            back away, until the ring stops him, and at last put the shaft across your chest and heave
   KETIL, SVALA and EIRIK are mark-ring-three.js.
   A man is a row `M` handed to `man()`: `runs` picks what he does next, `acting` sees to a blow that is not tried by its blade, `goes` how he carries himself between blows. What the ring asks of him is `f.cp`
   (the head of mark-wild-ring.js), and `fit` gives him its terms. First guesses, every number */
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { strike, targets } from '../game/combat.js';
import { HumanAnim } from '../actors/anim.js';
import { person } from '../actors/people.js';
import { heldItem } from '../actors/rig.js';
import { keptShape } from '../actors/builder.js';
import { clearBlow, parking, pressed, answered, clearingDue, cleared } from '../actors/clearing.js';
import { FIGHTS, LIKE, RING, eased, fit, furMat, pickOf, ring, roundShield, slow, wear } from './mark-wild-ring.js';
import { edged } from './mark-wild-axe.js';
import { angDelta, clamp, damp, dampAngle, rng } from '../core/util.js';

const V3 = THREE.Vector3, _v = new V3();
const K = { chop: MOVES.chop.keys, hack: MOVES.hack.keys, fell: MOVES.fell.keys, thrust: MOVES.thrust.keys };
const base = { sfx: 'swing_light', stop: 0.06, range: 2.5 };
export const GUARD = [0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0], NEVER = [99, 99], end = (t) => [t, ...GUARD];

/* ---------------- the mind they share ---------------- */
export function man(M) {
  const KIND = { walk: 1.5, leash: 60, sight: 30, gap: [1, 1], gold: [0, 0], loot: [], idle: 'stand', poise: 1, armor: 0.15, ...M.kind, moves: M.moves, think, attach };
  function think(f, dt, tg, d) {
    if (eased(f, dt)) return true; const m = f.cp, g = ring(); f.cool = 9; if (f.dead) return false;
    if (f.ai !== 'fight' || !tg) { m.seq.length = 0; m.busy = false; if (f.ai === 'return') return false; f.vel.x = damp(f.vel.x, 0, 7, dt); f.vel.z = damp(f.vel.z, 0, 7, dt); const p = G.player; if (p && f.dist(p) < 40) f.yaw = dampAngle(f.yaw, f.yawTo(p), 3, dt); return true; }
    if (g && g.id === f.id && g.st !== 'shut') g.begin(f);
    f.hpShown = -99; if (!G.boss) G.boss = f; parking(f, tg, d, dt, M.parked); m.wait -= dt;
    const start = (mv) => { if (!f.token()) return false; f.begin(mv, tg, d); if (mv.voice) say('bellow', f.pos, mv.voice); return true; }, a = f.act;
    if (a) {
      f.turn = a.def.turn ?? KIND.turn; M.acting(f, a, dt, tg, m);
      if (a.hit.size) m.fed = true; if (m.seq.length && a.def.link && a.t >= a.def.link) { const mv = m.seq.shift(); f.release(); if (!start(mv)) m.seq.length = 0; }
      return false;
    }
    f.turn = KIND.turn; if (f.mode !== 'move') { m.seq.length = 0; m.next = null; m.busy = false; m.inside = 0; m.rush = 0; m.behind = 0; return false; }
    if (m.next) { const mv = m.next; m.next = null; m.busy = true; if (f.token()) f.begin(mv, tg, d); return false; }
    if (m.seq.length) { const mv = m.seq.shift(); if (start(mv)) m.busy = true; else m.seq.length = 0; return false; }
    if (m.busy) { m.busy = false; m.fed = false; m.wait = rng('cap:' + f.id + ':wait:' + m.n++).range(...M.wait); }
    const R = (w) => rng('cap:' + f.id + ':' + w + ':' + (m.n++)), reach = d - tg.radius, off = Math.abs(angDelta(f.yaw, f.yawTo(tg)));
    if (!tg.down) { const q = M.runs(f, m, tg, d, reach, off, R, dt); if (q) { m.seq = q.slice(); answered(f); const mv = m.seq.shift(); if (start(mv)) { m.busy = true; return false; } m.seq.length = 0; } }
    return M.goes(f, m, tg, d, reach, off, dt);
  }
  function attach(f, T) {
    M.wears(f, T); f.edge = null; f.heavies = false; f.through = 0.6; f.cp = { seq: [], wait: 1.1, n: 0, half: false, quick: true, busy: false, hit: false, fed: false, man: null, next: null, inside: 0, behind: 0, far: 0, rush: 0 };
    const up = f.anim.update.bind(f.anim); f.anim.update = (dt, s) => { const A = s.action; s.action = edged(A); if (M.stands && !A && f.mode === 'move') M.stands(f, s); up(dt, s); s.action = A; };
    const rs = f.reset.bind(f); f.reset = (...q) => { rs(...q); f.turn = KIND.turn; f.cp.seq.length = 0; Object.assign(f.cp, { wait: 1.1, busy: false, hit: false, fed: false, man: null, next: null, inside: 0, behind: 0, far: 0, rush: 0 }); };
    if (M.soft) f.soft = () => M.soft(f); if (M.braced) { f.mass = KIND.mass; } fit(f);
  }
  return KIND;
}
export const before = (f, o, d) => { const x = o.pos.x - f.pos.x, z = o.pos.z - f.pos.z, al = x * f.fx + z * f.fz, ac = Math.abs(z * f.fx - x * f.fz); return !o.dead && o.zone === f.zone && al > (d.near || 0) && al < d.r + o.radius && ac < d.wide + o.radius && Math.abs(o.pos.y - f.pos.y) < 1.8; };
/* a blow tried by where it goes and not by its blade: between `near` and `r` before him, `wide` to each side; `low`, one that a jump clears */
export function reaches(f, a, d) {
  a.hold = null; if (a.t < d.hit[0] || a.t > d.hit[1]) return;
  for (const o of targets(f)) { if (a.hit.has(o) || !before(f, o, d)) continue; if (d.low && o.pos.y - f.pos.y > d.low) { a.hit.add(o); G.emit('dodged', o, f, d); continue; } if (strike(f, o, d, a, _v.set(o.pos.x, f.pos.y + (d.low ? 0.5 : 1.25), o.pos.z).clone()) !== 'dodge') { a.hit.add(o); f.cp.fed = true; } }
}
/* a shield, or a shaft, put into whoever stands before him */
export function heaves(f, a, d, T) { a.hold = null; if (a.did || a.t < d.hit[0] || a.t > d.hit[1]) return; if (clearBlow(f, a, f.pos.x + f.fx * d.out, f.pos.z + f.fz * d.out, d.r, d, T, f.pos.x - f.fx * 2, f.pos.z - f.fz * 2)) { a.did = true; f.cp.fed = true; say('mw_wall', f.pos, 1); } }

/* ---------------- shapes: boxes and drums in one mesh, coloured ---------------- */
const _c = new THREE.Color();
function shape(key, draw, len, extra) {
  const g = keptShape(key, function* () {
    const p = [], c = [], add = (geo, hex, k = 1) => { const q = geo.index ? geo.toNonIndexed() : geo, A = q.attributes.position; _c.set(hex); for (let i = 0; i < A.count; i++) { const w = k * (0.9 + 0.2 * (((Math.floor(i / 3) * 37) % 11) / 11)); p.push(A.getX(i), A.getY(i), A.getZ(i)); c.push(_c.r * w, _c.g * w, _c.b * w); } };
    draw({ box: (w, h, d, x, y, z, hex) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); add(b, hex); }, rod: (r0, r1, z0, z1, hex, n = 7) => { const b = new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), n); b.rotateX(-Math.PI / 2); b.translate(0, 0, (z0 + z1) / 2); add(b, hex); }, tris: (v, hex, k) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); add(b, hex, k); } });
    yield; const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); o.computeVertexNormals(); return o;
  });
  const m = new THREE.Mesh(g, furMat()); m.castShadow = true; m.userData = { len, ...extra }; return m;
}
/* the spear: ash, a socketed leaf blade two hands long, a wing on either side under it so that nothing runs down it, and an iron foot. The hand is a third of the way up */
const SPEAR = 2.15;
const spear = () => shape('markspear', (B) => {
  B.rod(0.019, 0.017, 0.86, -1.72, 0x7a5c3a); B.rod(0.024, 0.012, 0.8, 0.95, 0x5a5f66); B.rod(0.02, 0.028, -1.62, -1.74, 0x5a5f66); for (let i = 0; i < 5; i++) B.rod(0.0225, 0.0225, -0.02 - i * 0.05, -0.05 - i * 0.05, 0x3a2819);
  B.box(0.2, 0.02, 0.022, 0, 0, -1.7, 0x6a6f76); const w = 0.05, t = 0.014, L = [[0, 0.02, -1.74], [w, 0, -1.88], [0, 0, -SPEAR], [-w, 0, -1.88]], T = [0, t, -1.88], U = [0, -t, -1.88]; for (let i = 0; i < 4; i++) { const a = L[i], b = L[(i + 1) % 4]; B.tris([a, T, b], 0xb4bac2, i % 2 ? 0.85 : 1.1); B.tris([a, b, U], 0xb4bac2, i % 2 ? 0.8 : 1); }
}, SPEAR, { great: true, kind: 'markspear' });
/* Inga's shield: five planks taller than a man's belt is high, rounded over, bound with iron, her mountain on it. +x is its face */
const tall = () => shape('marktall', (B) => {
  const H = 1.36, W = 0.76, at = (u, v) => { const z = (u - 0.5) * W, y = (v - 0.44) * H; return [0.09 * (1 - (2 * u - 1) ** 2), y - (v > 0.8 ? ((v - 0.8) / 0.2) ** 2 * 0.22 * (2 * u - 1) ** 2 * H * 0.6 : 0) + (v < 0.12 ? (1 - v / 0.12) * 0.07 * (2 * u - 1) ** 2 * H : 0), z]; }, G2 = 0x3f5d3a, P = 0xd2c6a8;
  const nu = 10, nv = 16;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i / nu, j / nv), b = at((i + 1) / nu, j / nv), c = at((i + 1) / nu, (j + 1) / nv), d = at(i / nu, (j + 1) / nv), rim = j === 0 || j === nv - 1 || i === 0 || i === nu - 1, hex = rim ? 0x565b62 : G2, k = 0.82 + 0.3 * (((i >> 1) * 7 % 5) / 5); B.tris([a, c, b, a, d, c], hex, k); const K2 = [a, b, c, d].map((q) => [q[0] - 0.03, q[1], q[2]]); B.tris([K2[0], K2[1], K2[2], K2[0], K2[2], K2[3]], 0x6d5a45, 0.8 * k); }
  /* two peaks, the one before the other, painted on in thin upright strips that follow the bend of it */
  const high = (u) => { const x = (u - 0.5) * 2; return Math.max(0, 0.56 * (1 - Math.abs(x + 0.2) / 0.56), 0.36 * (1 - Math.abs(x - 0.34) / 0.44)); }, face = (u, v) => { const q = at(u, v); return [q[0] + 0.006, q[1], q[2]]; };
  for (let i = 0; i < 28; i++) { const u0 = 0.1 + 0.8 * i / 28, u1 = 0.1 + 0.8 * (i + 1) / 28, h0 = high(u0), h1 = high(u1); if (h0 + h1 < 0.004) continue; for (let j = 0; j < 4; j++) { const a = face(u0, 0.24 + h0 * j / 4), b = face(u1, 0.24 + h1 * j / 4), c = face(u1, 0.24 + h1 * (j + 1) / 4), d = face(u0, 0.24 + h0 * (j + 1) / 4); B.tris([a, c, b, a, d, c], P); } }
  B.box(0.03, 0.05, 0.34, -0.04, 0, 0, 0x3a2819); B.box(0.03, 0.05, W * 0.8, 0.07, -0.33, 0, 0x565b62); B.box(0.03, 0.05, W * 0.8, 0.07, 0.36, 0, 0x565b62); for (const y of [-0.33, 0.36]) for (const z of [-0.24, 0, 0.24]) B.box(0.03, 0.035, 0.035, 0.09, y, z, 0x8d9299);
}, 0, { kind: 'shield' });

/* ---------------- Osk ---------------- */
const O1 = { ...base, name: 'cp_o1', keys: slow(K.chop, 0.3, 0.26), dur: 1.25, hit: [0.56, 0.7], link: 0.82, dmg: 0.9, post: 1, lunge: [0.44, 0.64, 1.5], tell: 0.56 };
const O2 = { ...base, name: 'cp_o2', keys: slow(K.hack, 0.27, 0.16), dur: 1.15, hit: [0.43, 0.58], link: 0.72, dmg: 0.9, post: 1, lunge: [0.32, 0.52, 1.5], tell: 0.43 };
const O3 = { ...base, name: 'cp_o3', keys: slow(K.fell, 0.36, 0.34), dur: 1.5, hit: [0.7, 0.86], dmg: 1.4, post: 1.8, lunge: [0.56, 0.84, 2.9], tell: 0.7, range: 3.6, big: true, sfx: 'swing_heavy', voice: 0.5, trips: 1.0 };
const RUN = { ...base, name: 'cp_orun', keys: slow(K.thrust, 0.18, 0.5), dur: 1.5, hit: [0.68, 1.02], dmg: 1.1, post: 1.3, lunge: [0.66, 1.02, 5.6], tell: 0.68, range: 8, minRange: 3.4, big: true, voice: 0.6, trips: 1.14 };
/* and what it costs him: three steps after his own sword, the shield out for balance, and up again */
const TRIP = { name: 'cp_trip', noHit: true, stuck: true, hit: NEVER, dur: 2.15, free: 1.8, turn: 0.5, lunge: [0.0, 0.5, 1.5], left: [-0.62, 1.12, -0.1], keys: [[0, 0.14, 0.62, -0.62, 0, -0.55, -0.83, 0.2, 0.62, 0.3], [0.2, 0.34, 0.42, -0.6, 0.3, -0.75, -0.6, 0.45, 0.84, 0.34], [0.45, 0.46, 0.5, -0.4, 0.6, -0.7, -0.4, -0.3, 0.74, 0.42], [0.75, 0.42, 0.44, -0.48, 0.3, -0.8, -0.5, 0.25, 0.7, 0.46],
  [1.15, 0.38, 0.52, -0.42, 0.2, -0.85, -0.5, -0.1, 0.6, 0.44], [1.6, 0.36, 0.66, -0.36, 0, -0.6, -0.8, 0.05, 0.42, 0.3], [1.85, 0.32, 0.9, -0.28, -0.1, 0.2, -0.97, 0, 0.12, 0.08], end(2.15)] };
const PUSH = { ...base, name: 'cp_push', keys: slow(K.thrust, 0.18, 0.44), left: [0.04, 1.28, -0.56], dur: 1.45, noHit: true, hit: [0.62, 0.8], out: 0.8, r: 0.85, dmg: 0.6, post: 1.4, lunge: [0.56, 0.78, 1.3], tell: 0.62, big: true, unblockable: true, parry: false, voice: 0.6 };
/* the same off the end of a run, which is all the warning there is: and if it finds nobody he falls on past */
const RAM = { ...PUSH, name: 'cp_oram', keys: slow(K.thrust, 0.18, 0.04), dur: 1.05, dmg: 1.5, hit: [0.2, 0.5], r: 0.95, out: 0.9, lunge: [0, 0.48, 3.4], tell: 0.2, trips: 0.52 };
/* what he does to one who stands and swings, and how soon; and to one who keeps off and shoots: `after` so long out of his reach he puts the shield up and runs, `secs` of it, as straight as he can turn. It ends in the shield in
   your face; or you were not there, and he falls over his own feet */
const OSKS = { within: 2.2, swung: 1.6, secs: 1.9, cools: 1, again: 3 }, RUSH = { after: 2, v: 8.2, secs: 2.4, turn: 1.9 };
const osk = man({
  kind: { hp: 460, power: 26, posture: 120, scale: 1.05, height: 1.9, radius: 0.42, mass: 1.1, run: 5.4, fight: 3.1, hurry: 5.4, turn: 7, keep: 1.7, staggerDur: 2.2, name: 'Osk, Captain of the Ring' },
  moves: [O1, O2, O3, RUN, RAM], wait: [0.7, 1.4], parked: OSKS,
  wears(f, T) {
    f.rig = person({ ...LIKE, skin: 0xd8b090, hair: 0xd0a860, hairStyle: 'tail', beard: undefined, beardFull: false, tunic: 0x27506e, sleeve: 0x5f6a70, armour: 0x5a4632, bulk: 0.98, shoulders: 1.02, limb: 1, brawn: 0.4, mass: 1, neck: 1.02, headScale: 1.04, eyes: 0x5f8296 }, { who: f }); wear(f.rig, 1, false);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.anim.hold(heldItem('steelsword'), roundShield(1)); f.shielded = true; f.voice = ['outlaw', 1.12];
  },
  acting(f, a, dt, tg, m) { const d = a.def; if (d === PUSH || d === RAM) heaves(f, a, d, { fling: 7, up: 3, lie: 0.3, rise: 0.95 }); if (d.trips && !a.tripped && a.t >= d.trips) { a.tripped = true; if (!a.hit.size && !m.fed) { m.seq.length = 0; m.next = TRIP; a.t = d.dur; } } if (d === TRIP && !a.puff) { a.puff = true; say('mw_tug', f.pos, 0.6); G.fx?.dust(f.pos, 7); } },
  runs(f, m, tg, d, reach, off, R) {
    if (off > 0.6) return null; if (reach < 2.2 && f.last !== PUSH && clearingDue(f, OSKS)) { cleared(f); return [PUSH]; }
    if (m.rush > 0) { if (reach < 1.7) { m.rush = 0; m.far = 0; m.fed = false; return [RAM]; } if (off > 1.1 || G.t > m.gives) { m.rush = 0; m.far = 0; return [TRIP]; } return null; }
    if (m.wait > 0) return null; if (reach <= O1.range) return pickOf(R('run'), [[[O1, O2, O3], 4], [[O1], 1], [[O1, O2], 1]]); if (d >= RUN.minRange && reach <= RUN.range) return [R('far')() < 0.55 ? RUN : O3]; return null;
  },
  goes(f, m, tg, d, reach, off, dt) {
    m.far = reach > 2.6 && !tg.down ? (m.far || 0) + dt : Math.max(0, (m.far || 0) - dt * 2); if (!(m.rush > 0)) { if (m.far < RUSH.after || off > 0.5) return false; m.rush = 1; m.gives = G.t + RUSH.secs; say('bellow', f.pos, 0.6); }
    f.block = true; const lim = RUSH.turn * dt; f.yaw += clamp(angDelta(f.yaw, f.yawTo(tg)), -lim, lim); f.vel.x = damp(f.vel.x, f.fx * RUSH.v, 5, dt); f.vel.z = damp(f.vel.z, f.fz * RUSH.v, 5, dt); return true;
  },
  soft: (f) => (f.act && f.act.def === TRIP && f.act.t < TRIP.free ? 1.5 : 1),
});

/* ---------------- Inga ---------------- */
const SWEEP = { ...base, name: 'cp_isweep', dur: 1.75, hit: [0.86, 1.04], link: 1.16, dmg: 1.2, post: 2, lunge: [0.72, 0.98, 1.1], tell: 0.86, range: 2.4, big: true, turn: 1.2, sfx: 'swing_heavy', left: [-0.3, 1.1, -0.36], keys: [[0, ...GUARD],
  [0.34, 0.5, 1.2, 0.16, 0.7, 0.35, 0.6, -0.8, 0, 0.08], [0.72, 0.56, 1.26, 0.26, 0.74, 0.3, 0.6, -1.05, -0.02, 0.12], [0.86, 0.52, 1.2, -0.26, 0.86, 0.04, -0.5, -0.45, 0.1, 0.13], [0.94, 0.12, 1.14, -0.56, -0.1, 0, -1, 0.2, 0.18, 0.14], [1.04, -0.32, 1.08, -0.34, -0.9, -0.05, -0.4, 0.8, 0.18, 0.12], [1.2, -0.36, 1.06, -0.1, -0.85, 0.05, 0.3, 0.9, 0.1, 0.08], end(1.75)] };
const AGAIN = { ...base, name: 'cp_iagain', dur: 1.45, hit: [0.6, 0.76], dmg: 1, post: 1.6, lunge: [0.46, 0.7, 1], tell: 0.6, range: 2.4, turn: 1.2, sfx: 'swing_heavy', keys: slow(K.hack, 0.27, 0.33) };
const CRUSH = { ...base, name: 'cp_icrush', dur: 2.0, hit: [1.1, 1.24], dmg: 1.9, post: 2.6, lunge: [0.98, 1.2, 1.5], tell: 1.1, range: 2.9, big: true, heavy: true, parry: false, turn: 1.0, sfx: 'swing_heavy', stop: 0.12, voice: 0.7, keys: slow(K.fell, 0.36, 0.74) };
const BOARD = { ...base, name: 'cp_iboard', dur: 1.7, noHit: true, hit: [0.7, 0.92], out: 0.95, r: 1.0, dmg: 1.45, post: 1.6, lunge: [0.64, 0.9, 1.7], tell: 0.7, big: true, unblockable: true, parry: false, turn: 1.4, voice: 0.8, left: [0.1, 1.12, -0.66], keys: [[0, ...GUARD], [0.4, 0.42, 0.86, 0.14, 0.2, -0.3, -0.9, 0.55, 0.12, 0.2], [0.64, 0.44, 0.84, 0.18, 0.2, -0.3, -0.9, 0.7, 0.16, 0.26], [0.78, 0.4, 0.96, 0.06, 0.2, 0.1, -0.95, -0.5, 0.3, 0.14], [0.96, 0.4, 0.96, 0.06, 0.2, 0.1, -0.95, -0.5, 0.28, 0.12], end(1.7)] };
/* she has found that you are behind her, and comes all the way about with the mace held out at the arm's length. One who is close is in it wherever they stand: a step back, or a roll, as she winds up */
const ABOUT = { ...base, name: 'cp_iabout', noHit: true, dur: 1.75, hit: [0.8, 1.14], near: 0, r: 2.55, wide: 0.55, dmg: 1.2, post: 1.8, tell: 0.8, range: 2.6, big: true, turn: 0.6, sfx: 'swing_heavy', voice: 0.6, left: [-0.42, 1.12, -0.2], keys: [[0, ...GUARD],
  [0.4, 0.56, 1.06, 0.16, 0.85, 0.05, 0.5, -0.7, 0.08, 0.2], [0.76, 0.6, 1.04, 0.2, 0.9, 0.0, 0.44, -0.85, 0.1, 0.26], [0.84, 0.5, 1.12, -0.36, 0.5, 0, -0.87, -0.1, 0.1, 0.2], [1.14, 0.4, 1.12, -0.5, 0.3, 0, -0.95, 0.1, 0.12, 0.18], [1.3, 0.1, 1.05, -0.46, -0.3, -0.1, -0.95, 0.3, 0.14, 0.14], end(1.75)] }, ROUND = 5.2;
const BROKE = 3.4, SLOW = 1.05;
const inga = man({
  kind: { hp: 470, power: 28, posture: 210, armor: 0.3, scale: 1.16, height: 2.05, radius: 0.5, mass: 3.4, run: 2.6, fight: 1.7, hurry: 2.6, turn: SLOW, keep: 1.2, staggerDur: 2.6, name: 'Inga, Captain of the Ring' },
  moves: [SWEEP, AGAIN, CRUSH, BOARD, ABOUT], wait: [0.7, 1.3], parked: { within: 2.4, swung: 1.6, secs: 3, cools: 0.7, again: 4 }, braced: true,
  wears(f, T) {
    f.rig = person({ ...LIKE, woman: true, skin: 0xc99a7c, hair: 0xb9b2a4, hairStyle: 'bun', beard: undefined, beardFull: false, tunic: 0x3f5d3a, sleeve: 0x3a4438, armour: 0x4a4e54, bulk: 1.32, shoulders: 1.2, limb: 1.14, neck: 1.12, headScale: 1.12, eyes: 0x6c7a5a }, { who: f }); wear(f.rig, 2, true);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.board = tall(); f.anim.hold(heldItem('steelmace'), f.board); f.shielded = true; f.voice = ['woman', 0.88];
  },
  acting(f, a, dt, tg, m) { const d = a.def; if (d === BOARD) heaves(f, a, d, { fling: 7.5, up: 3.4, lie: 0.5, rise: 1.05 }); if (d === ABOUT) { if (!a.way) a.way = Math.sign(angDelta(f.yaw, f.yawTo(tg))) || 1; if (a.t > d.hit[0] && a.t < d.hit[1]) f.yaw += a.way * ROUND * dt / (d.hit[1] - d.hit[0]) * (a.rate || 1); reaches(f, a, d); } m.behind = 0; },
  runs(f, m, tg, d, reach, off, R, dt) {
    /* round behind her: a second and a half of it, and then she comes about */
    m.behind = off > 1.25 && d < 4.5 ? m.behind + dt : Math.max(0, m.behind - dt * 2); if (m.behind > 1.5) { m.behind = 0; return [ABOUT]; }
    /* before it: every second of standing there is counted, and a blow on it more */
    m.inside = off < 0.7 && reach < 2 ? m.inside + dt : Math.max(0, m.inside - dt); if (m.hit) { m.hit = false; m.inside += 0.45; } if (m.inside > 1.7 && off < 0.5 && f.last !== BOARD) { m.inside = 0; return [BOARD]; }
    if (off > 0.5 || m.wait > 0) return null; if (reach <= SWEEP.range) return pickOf(R('run'), [[[SWEEP, AGAIN], 2.4], [[SWEEP], 1.4], [[CRUSH], 1.8]]); if (reach <= CRUSH.range && R('far')() < 0.02) return [CRUSH]; return null;
  },
  /* on she comes. She never gives ground, and nothing sends her back (`mass`); only her shield, beaten down, leaves her open */
  goes(f, m, tg, d, reach, off, dt) {
    f.block = !(f.brokeT > G.t); const v = reach > 1.5 && off < 1 ? (d > 5 ? 2.6 : 1.9) : 0; const w = f.yawTo(tg), da = angDelta(f.yaw, w), lim = SLOW * (d > 5 ? 2.4 : 1.25) * dt; f.yaw += clamp(da, -lim, lim);
    f.vel.x = damp(f.vel.x, f.fx * v, 5, dt); f.vel.z = damp(f.vel.z, f.fz * v, 5, dt); return true;
  },
});
{ const at = inga.attach; inga.attach = (f, T) => { at(f, T); const st = f.onStagger.bind(f); f.onStagger = (n) => { st(n); f.brokeT = G.t + (n || 2) + BROKE; f.cp.seq.length = 0; }; }; }

/* ---------------- Hakon ---------------- */
const two = { two: true, grip: 0.62, sfx: 'swing_light', stop: 0.07, noHit: true }, HELD = [0.34, 1.12, 0.1, -0.12, 0.06, -1, -0.62, 0.02, 0.08], hend = (t) => [t, ...HELD];
const THRUST = { ...two, name: 'cp_hthrust', dur: 1.35, hit: [0.72, 0.88], link: 1.02, near: 1.95, r: 3.85, wide: 0.34, dmg: 1.25, post: 1.4, lunge: [0.6, 0.82, 1.3], tell: 0.72, range: 4.1, keys: [[0, ...HELD],
  [0.36, 0.4, 1.22, 0.42, -0.1, 0.0, -1, -0.95, -0.08, 0.14], [0.62, 0.42, 1.24, 0.48, -0.1, 0.0, -1, -1.05, -0.1, 0.18], [0.74, 0.2, 1.26, -0.46, -0.05, -0.02, -1, 0.1, 0.3, 0.2], [0.9, 0.18, 1.26, -0.52, -0.05, -0.02, -1, 0.18, 0.34, 0.22], hend(1.35)] };
const JAB = { ...two, name: 'cp_hjab', dur: 1.1, hit: [0.4, 0.54], link: 0.66, near: 1.95, r: 3.55, wide: 0.32, dmg: 0.8, post: 0.9, lunge: [0.3, 0.48, 0.8], tell: 0.4, range: 3.8, keys: [[0, 0.24, 1.2, -0.2, -0.05, 0, -1, -0.1, 0.16, 0.14], [0.26, 0.38, 1.24, 0.3, -0.1, 0.02, -1, -0.85, -0.02, 0.12], [0.42, 0.22, 1.28, -0.4, -0.05, 0, -1, 0.05, 0.24, 0.16], [0.56, 0.22, 1.28, -0.42, -0.05, 0, -1, 0.05, 0.24, 0.16], hend(1.1)] };
const SHINS = { ...two, name: 'cp_hshins', dur: 1.8, hit: [0.92, 1.1], near: 1.35, r: 3.3, wide: 2.2, low: 0.4, dmg: 1, post: 1.6, tell: 0.92, range: 3.7, big: true, parry: false, sfx: 'swing_heavy', keys: [[0, ...HELD],
  [0.4, 0.5, 1.0, 0.2, 0.8, -0.05, -0.2, -1.0, 0.1, 0.2], [0.8, 0.54, 0.84, 0.24, 0.95, -0.24, 0.1, -1.25, 0.22, 0.34], [0.92, 0.46, 0.74, -0.16, 0.8, -0.24, -0.6, -0.6, 0.3, 0.4], [1.0, 0.1, 0.72, -0.44, 0, -0.24, -1, 0.1, 0.32, 0.4], [1.1, -0.26, 0.76, -0.28, -0.85, -0.2, -0.45, 0.75, 0.26, 0.32], [1.3, -0.3, 0.86, -0.16, -0.85, -0.05, -0.2, 0.8, 0.14, 0.2], hend(1.8)] };
const LONG = { ...two, name: 'cp_hlong', dur: 1.9, hit: [0.86, 1.26], near: 1.4, r: 3.5, wide: 0.4, dmg: 1.6, post: 2.2, lunge: [0.82, 1.24, 5.4], tell: 0.86, range: 9, minRange: 4.6, big: true, heavy: true, parry: false, voice: 0.9, keys: [[0, ...HELD],
  [0.4, 0.42, 1.06, 0.3, -0.1, -0.02, -1, -0.95, 0.2, 0.26], [0.78, 0.44, 1.02, 0.36, -0.1, 0.0, -1, -1.05, 0.24, 0.34], [0.92, 0.26, 1.14, -0.3, -0.05, 0, -1, -0.2, 0.36, 0.2], [1.28, 0.24, 1.14, -0.36, -0.05, 0, -1, -0.15, 0.36, 0.2], hend(1.9)] };
/* the shaft across your chest: all he has for one who is inside it */
const HEAVE = { ...two, name: 'cp_hheave', dur: 1.3, link: 1.02, hit: [0.6, 0.74], out: 0.8, r: 1.25, dmg: 1.75, post: 1, lunge: [0.52, 0.7, 0.8], tell: 0.6, big: true, unblockable: true, parry: false, grip: 0.7, keys: [[0, ...HELD], [0.3, 0.42, 1.16, -0.14, -1, 0.06, -0.06, 0, -0.06, 0.12], [0.54, 0.42, 1.16, -0.1, -1, 0.06, -0.06, 0, -0.14, 0.2], [0.64, 0.42, 1.3, -0.6, -1, 0.06, -0.06, 0, 0.26, 0.1], [0.8, 0.42, 1.3, -0.62, -1, 0.06, -0.06, 0, 0.26, 0.1], hend(1.3)] };
/* and if you were not there for it, two long steps back with the point down between you, for room to use it. With the shields behind him there is no room */
const BACKS = { ...two, name: 'cp_hback', hit: NEVER, dur: 0.75, link: 0.55, turn: 4, lunge: [0.04, 0.42, -3.1], keys: [[0, ...HELD], [0.2, 0.3, 1.06, 0.02, -0.08, -0.25, -0.97, -0.5, 0.16, 0.2], [0.5, 0.34, 1.1, 0.1, -0.1, -0.1, -1, -0.62, 0.06, 0.16], hend(0.75)] };
const INSIDE = 2.2, HELPLESS = 1.1;
const hakon = man({
  kind: { hp: 540, power: 28, posture: 280, scale: 1.3, height: 2.35, radius: 0.46, mass: 1.6, run: 4.6, fight: 2.6, hurry: 4.6, turn: 5.5, keep: 3, staggerDur: 2.2, name: 'Hakon, Captain of the Ring' },
  moves: [THRUST, JAB, SHINS, LONG], wait: [0.5, 1.1], parked: { within: 2.0, swung: 1.6, secs: 99, cools: 1, again: 9 },
  wears(f, T) {
    f.rig = person({ ...LIKE, skin: 0xd2a88a, hair: 0x2c2622, hairStyle: 'long', beard: 0x2c2622, beardFull: false, tunic: 0x8a6126, sleeve: 0x3c352c, armour: 0x3a3128, bulk: 1.0, shoulders: 1.1, limb: 0.94, brawn: 0.3, mass: 1, neck: 1.02, headScale: 0.96, eyes: 0x4e5c50 }, { who: f }); wear(f.rig, 0, false);
    f.anim = new HumanAnim(f.rig, { scale: f.scale, r: T }); f.anim.hold(spear(), null); if (f.anim.case) f.anim.case.visible = false; f.shielded = false; f.voice = ['outlaw2', 0.86];
  },
  /* levelled at you in the fight, and stood on its foot before it */
  stands(f, s) { s.armed = true; const on = f.ai === 'fight' && !f.eased; s.gesture = on ? (P) => { P.rw = 1; P.rh.set(HELD[0], HELD[1], HELD[2]); P.rd.set(HELD[3], HELD[4], HELD[5]); P.lw = 1; P.lh.copy(P.rh).addScaledVector(P.rd, 0.6); P.twist = HELD[6]; P.lean = HELD[7]; P.crouch = Math.max(P.crouch || 0, HELD[8]); } : (P) => { P.rw = 1; P.rh.set(0.4, 1.02, -0.2); P.rd.set(0.02, 1, -0.03); P.lw = 0; }; },
  acting(f, a, dt, tg, m) { const d = a.def; if (d === HEAVE) { heaves(f, a, d, { fling: 8.5, up: 2.6, lie: 0.25, rise: 0.9 }); const g = ring(); if (a.did || (g && Math.hypot(f.pos.x - g.x, f.pos.z - g.z) > g.r - 2.4 && (f.pos.x - g.x) * f.fx + (f.pos.z - g.z) * f.fz < 0)) m.seq.length = 0; m.inside = 0; } else reaches(f, a, d); },
  runs(f, m, tg, d, reach, off, R, dt) {
    if (f.hp < m.was - 1) m.inside += 0.32; m.was = f.hp; m.inside = d < INSIDE + 0.3 ? m.inside + dt : Math.max(0, m.inside - dt * 1.5); if (off > 0.5) return null; if (m.inside > HELPLESS) { m.inside = 0; return [HEAVE, BACKS, R('after')() < 0.65 ? THRUST : SHINS]; }
    if (d < INSIDE + 0.6 || (m.wait > 0 && !pressed(f, { knocks: 99 }))) return null; if (reach <= THRUST.range - 0.3) return pickOf(R('run'), [[[THRUST], 2], [[THRUST, JAB], 2], [[JAB, JAB], 1.4], [[SHINS], 1.6]]); if (d >= LONG.minRange && reach <= LONG.range && R('far')() < 0.03) return [LONG]; return null;
  },
  goes(f, m, tg, d, reach, off, dt) {
    const g = ring(), want = 3.5, v = d < INSIDE + 0.3 ? -3 : d < want - 0.5 ? -1.6 : d > want + 0.5 ? (d > 7 ? 4 : 2.4) : 0; f.yaw = dampAngle(f.yaw, f.yawTo(tg), 6, dt); let x = f.fx * v, z = f.fz * v; if (v <= 0) { const s = f.strafe * (d < INSIDE + 0.3 ? 0.5 : 0.8); x += -f.fz * s; z += f.fx * s; }
    /* driven back on to the shields he goes round by them, the way that is longer */
    if (g && v < 0 && Math.hypot(f.pos.x - g.x, f.pos.z - g.z) > g.r - 2.1 && !m.turnT) { m.turnT = 1.2; f.strafe = -f.strafe; } m.turnT = Math.max(0, (m.turnT || 0) - dt); f.vel.x = damp(f.vel.x, x, 6, dt); f.vel.z = damp(f.vel.z, z, 6, dt); return true;
  },
  soft: (f) => (G.player && f.dist(G.player) < INSIDE ? 1.05 : 1),
});
Object.assign(FIGHTS, { osk, inga, hakon });
export const MEN = { osk, inga, hakon }, BLOWS = { O1, O2, O3, RUN, TRIP, PUSH, SWEEP, AGAIN, CRUSH, BOARD, ABOUT, THRUST, JAB, SHINS, LONG, HEAVE, BACKS };
void RING;
