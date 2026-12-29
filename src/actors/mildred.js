/* global THREE */
// How Mildred fights (Session 4061; Michael, 29 Dec 2026, of the raid she comes back with: "she could be more Duelist-esque in her combat prowess to be more of a challenge (more
// blocking/parrying, more attack combos"). She is the raiders' captain, met twice: at the quay (world/quayraid.js), and at sea if Wilf was given the bunk (game/raidyield.js). Both are
// this one mind, laid on her by her row in world/raidcaptains.js, and the first is the second with less of it (`FIRST`, `AGAIN`): what is learnt at the quay is good at sea.
//   The Duelist (actors/duelist.js) is patient and correct. She is having a good time:
//  - HER GUARD. The haft is held across, and turned to you. A plain blow or a shot from the front is met by it for nothing; one with weight in it beats it down, once.
//  - SHE READS YOU. The same button again and again, and the next is waited for: it is knocked off its line, she laughs, and what follows is quick (`ANSWER`). Change the button and she
//    has lost the count. A shot the same, from the third of a run: until then an arrow from across the deck goes in.
//  - RUNS of two, three and four (`RUNS`). Every swing has its own whole wind-up, 0.43 s at the least, and the light on the edge before it lands. Wilf's bell rings at her belt with her
//    steps, and is still for the moment before a run begins. The last of each is thrown with all of her behind it, and leaves her bent over an axe that is down in the planks: that is when to hit her (`SPENT`).
//  - DIRTY. A boot in the middle, which no guard stops and which throws you: into a rail, and you are winded against it. It is told by her knee. She kicks one who only stands behind a guard.
//  - THE DECK. At sea, on a ship with yards over it, she takes hold of a hanging line and comes at you by it with both feet. She steps back out of a blow she sees gathered, and comes in again.
//  - SHE LAUGHS: with her face, her head thrown back and an arm held out to you, and nothing in her hand between you and her. (No sound of it: "none of them", core/voicelist.js.)
// Her rolls come off streams keyed by her id and a count; she finds her mark by what actors/foes.js hands her; nothing is timed under 150 ms. Every number is a first guess that was measured.
import { G, say } from '../game/ctx.js';
import { MOVES } from '../game/moves.js';
import { pressed, answered, sated, isOpen } from './clearing.js';
import { feel } from './mood.js';
import { rng, angDelta, smooth } from '../core/util.js';
import { Zones } from '../world/collide.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), NEVER = [9, 9];
const slow = (keys, wind, extra, k = 1) => keys.map((q) => { const c = q.slice(); c[0] = (q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra) * k; return c; });
const L1 = MOVES.light1.keys, L2 = MOVES.light2.keys, L3 = MOVES.light3.keys, TH = MOVES.thrust.keys, RP = MOVES.riposte.keys, HV = MOVES.heavy.keys;

/* ---- her blows. `link`: when the next of a run begins; `range`: from how near she begins it */
export const CUT = { name: 'mi_cut', keys: slow(L1, 0.12, 0.36), dur: 1.02, hit: [0.53, 0.67], link: 0.74, dmg: 1.0, post: 1.0, lunge: [0.44, 0.64, 1.9], sfx: 'swing_light', stop: 0.05, tell: 0.53, range: 2.8 };
export const BACK = { name: 'mi_back', keys: slow(L2, 0.11, 0.33), dur: 1.0, hit: [0.49, 0.62], link: 0.69, dmg: 1.0, post: 1.0, lunge: [0.41, 0.59, 1.9], sfx: 'swing_light', stop: 0.05, tell: 0.49, range: 2.8 };
/* the last of a run: over the head, held there while she looks at you, and down into the planks */
export const CHOP = { name: 'mi_chop', keys: slow(L3, 0.17, 0.42), dur: 1.15, hit: [0.67, 0.79], dmg: 1.6, post: 2.0, lunge: [0.58, 0.76, 2.2], sfx: 'swing_heavy', stop: 0.09, tell: 0.67, range: 3.0, big: true, heavy: true, last: true };
/* the last of the four: round from as far back as she can reach, both hands to it */
export const REAP = { name: 'mi_reap', keys: slow(HV, 0.3, 0.32), dur: 1.35, hit: [0.68, 0.86], dmg: 1.5, post: 2.0, lunge: [0.58, 0.84, 2.4], sfx: 'swing_heavy', stop: 0.09, tell: 0.68, range: 3.0, big: true, last: true };
export const LEAP = { name: 'mi_leap', keys: slow(L3, 0.17, 0.44), dur: 1.3, hit: [0.7, 0.84], link: 0.95, dmg: 1.4, post: 1.6, lunge: [0.44, 0.78, 4.4], sfx: 'swing_heavy', stop: 0.08, tell: 0.7, range: 6, minRange: 2.8, last: true };
export const ANSWER = { name: 'mi_answer', keys: slow(RP, 0.2, 0.17), dur: 1.05, hit: [0.44, 0.59], link: 0.7, dmg: 1.1, post: 1.0, lunge: [0.35, 0.55, 1.4], sfx: 'swing_light', stop: 0.06, tell: 0.44, range: 3.4 };
const HAFT = [[0, 0.34, 1.02, -0.12, -0.7, 0.5, -0.3, 0, 0, 0], [0.3, 0.42, 1.14, 0.02, -0.5, 0.75, 0.1, -0.35, -0.12, 0], [0.5, 0.44, 1.08, 0.06, -0.3, 0.8, 0.2, -0.45, -0.16, 0], [1.1, 0.34, 1.02, -0.12, -0.7, 0.5, -0.3, 0, 0, 0]];
/* the boot. `reach`: an arc before her and not her axe; no guard is any use against it, and it is told by the knee */
export const KICK = { name: 'mi_kick', keys: HAFT, dur: 1.0, hit: [0.5, 0.6], dmg: 0.55, post: 1.2, lunge: [0.36, 0.54, 1.3], reach: 1.75, arc: 0.75, sfx: 'swing_heavy', stop: 0.08, tell: 0.5, range: 2.3, big: true, unblockable: true, parry: false, shove: 7.5, boot: true };
/* both feet, off a line that hangs from the yard */
export const SWING = { name: 'mi_swing', keys: HAFT.map((q) => [q[0] * 1.35, ...q.slice(1)]), dur: 1.4, hit: [0.86, 1.06], link: 1.16, dmg: 1.1, post: 1.6, lunge: [0.6, 1.04, 5.6], reach: 1.7, arc: 0.8, sfx: 'swing_heavy', stop: 0.1, tell: 0.86, range: 7, minRange: 3.4, big: true, shove: 8, rope: true, last: true };
export const SLIP = { name: 'mi_slip', keys: [[0, 0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, -0.08, 0.06], [0.2, 0.36, 1.12, 0.0, -0.04, 0.3, -1, -0.3, -0.14, 0.1], [0.4, 0.34, 1.05, -0.1, -0.3, 0.6, -0.6, -0.1, 0, 0.05]], dur: 0.4, hit: NEVER, noHit: true, lunge: [0.02, 0.32, -2.5], slip: true };

/* ---- how much of it she has. The quay, and the sea
   `runs`: what she chooses from, close in and from further off, and the chance of each; `wait`: seconds between them; `spent`: how long the last blow of a run leaves her open;
   `reads`: at which blow of the same kind running she is ready for the next; `slip`: the chance she steps out of a blow she sees gathered; `laugh`: that she stops to laugh at you; `aloof`: for how long one may stand off and strike nothing before she comes at them (at sea she needs no asking, and it only made the fight long);
   `rope`: the chance of a line when there is one over the way (at the quay only for one who stands off) */
const PARKED = { within: 2.4, swung: 1.6, secs: 9, cools: 1, knocks: 3, knock: 0.6, keeps: 0.4, earned: 1, missed: 0.8, steady: 5, trade: 2 };
export const AGAIN = {
  runs: { near: [[[CUT, KICK], 2], [[BACK, CHOP], 2], [[CUT, BACK, CHOP], 3], [[CUT, BACK, KICK], 1], [[CUT, BACK, CUT, REAP], 3], [[KICK, CHOP], 1]], far: [[[LEAP], 2], [[LEAP, BACK, CHOP], 2]], rope: [[SWING, CHOP], [SWING]] },
  wait: [0.8, 1.5], spent: 1.3, reads: 2, shots: 4, slip: 0.45, laugh: 0.3, aloof: 1e9, rope: 0.5, twice: 0.5,
};
export const FIRST = {
  runs: { near: [[[CUT, KICK], 2], [[BACK, CHOP], 3], [[CUT, BACK, CHOP], 2]], far: [[[LEAP], 1]], rope: [[SWING], [SWING]] },
  wait: [1.4, 2.4], spent: 1.5, reads: 2, shots: 5, slip: 0.2, laugh: 0.45, aloof: 2.2, rope: 0, twice: 0.3,
};
/* what goes in her captain's row */
export const row = (T) => ({ mind: (e, targetOf) => mind(e, targetOf, T), poise: 1, parked: PARKED, turn: 9, keep: 1.4, run: 4.8, hurry: 5.6, fight: 2.8 });

export const GUARD = { weight: 1.08, down: 0.8, back: 1.2, after: 0.5, near: 5.2, cone: 0.75 }, READ = { still: 0.4, stands: 2.6, keep: 2, up: 0.75, shot: 1.2, late: 0.22, off: 0.32, sees: 0.16 }, TURNED = 1.4, WINDED = 1.0;

const weighted = (R, list) => { let n = 0; for (const q of list) n += q[1]; let u = R() * n; for (const q of list) { u -= q[1]; if (u < 0) return q[0]; } return list[0][0]; };

/* ---- the body of a boot, a swing and an axe that is stuck: the feet and the hands, over whatever the blow asks (actors/anim.js, `s.rest`) */
const BOOT = { kind: 'boot', k: 1, h: 0, u: 0, pose(P, an, e, h, hy) {
  const t = this.u, up = smooth(0.08, 0.34, t), out = smooth(0.42, 0.52, t) * (1 - smooth(0.62, 0.78, t)), dn = smooth(0.66, 0.92, t), k = up * (1 - dn);
  an.f0.set(0.1, 0.05 + 0.55 * k + 0.3 * out, -0.16 * k - 0.62 * out + 0.12 * (1 - k)); an.f1.set(-0.1, 0.02, 0.1); P.lean = -0.1 * k - 0.26 * out; P.twist = -0.3 * k; P.lw = 0.8; P.lh.set(-0.42, 1.2 + 0.1 * k, -0.1); return hy - 0.03 * k; } };
const LINE = { kind: 'line', k: 1, h: 0, u: 0, pose(P, an, e, h, hy) {
  const t = this.u, take = smooth(0.05, 0.4, t), fly = smooth(0.58, 0.76, t) * (1 - smooth(1.06, 1.22, t)), kick = smooth(0.78, 0.9, t) * (1 - smooth(1.04, 1.2, t));
  an.f0.set(0.12, 0.05 + 0.62 * fly, 0.1 - 0.2 * fly - 0.72 * kick); an.f1.set(-0.1, 0.03 + 0.55 * fly, -0.1 - 0.05 * fly - 0.72 * kick); P.lw = take * (1 - smooth(1.05, 1.2, t)); P.lh.set(-0.12, 1.98 + 0.12 * fly, -0.2); P.lean = 0.1 * take * (1 - fly) - 0.55 * fly; P.head = 0.25 * fly; return hy - 0.12 * take * (1 - fly) + 0.42 * fly; } };
const STUCK = (P, t) => { const j = Math.sin(t * 9) * 0.5 + 0.5; P.rw = P.lw = 1; P.rh.set(0.06, 0.62 + 0.05 * j, -0.52 + 0.05 * j); P.rd.set(0.05, -0.62, -0.8); P.lh.set(0.02, 0.74 + 0.05 * j, -0.36 + 0.05 * j); P.lean = 0.62 - 0.1 * j; P.crouch = 0.16; P.head = -0.5; };
const LAUGH = (P, t) => { const j = Math.abs(Math.sin(t * 7)); P.rw = 1; P.rh.set(0.44, 0.94, 0.02); P.rd.set(0.35, -0.75, -0.3); P.lw = 1; P.lh.set(-0.52, 1.16 + 0.03 * j, -0.3); P.lean = -0.16 - 0.03 * j; P.head = 0.3 + 0.05 * j; P.twist = 0.12; };
STUCK.armed = LAUGH.armed = true;   /* (the axe stays in her hand: world/raidcrew.js) */

/* a line, from her hand to the yard it hangs from: one for whoever swings */
let rope = null;
function line(e, u) {
  if (u === null) { if (rope) rope.visible = false; return; }
  if (!rope) { rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x8a7650, side: THREE.DoubleSide })); rope.name = 'line:mildred'; rope.frustumCulled = false; }
  if (rope.parent !== G.scene) G.scene.add(rope); const h = e.anim.hand(-1, _a), y = e.deck && e.mm.hung ? e.deck.world(e.mm.hung.x, e.mm.hung.y, e.mm.hung.z, _b) : _b.copy(h).setY(h.y + 6), d = y.sub(h), l = d.length(); rope.visible = true; rope.position.copy(h).addScaledVector(d, -0.5 / l); rope.scale.set(1, l + 0.5, 1); rope.quaternion.setFromUnitVectors(rope.up, d.multiplyScalar(1 / l));
}
/* a yard over the way between them, on the deck they are both on: a place on it, in that deck's own space, or null */
function yardOver(e, tg) {
  const D = e.deck; if (!D || !D.yards || !D.yards.length || tg.deck !== D) return null; const a = D.local(e.pos, _a), x = a.x, z = a.z, y = a.y, b = D.local(tg.pos, _b), mx = (x + b.x) / 2, mz = (z + b.z) / 2; if (Math.abs(b.y - y) > 0.5) return null; let best = null;
  for (const f of D.yards) { const fy = typeof f.y === 'number' ? f.y : 0; if (fy < y + 4 || Math.abs(f.z - mz) > 3.2) continue; if (!best || fy < best.y) best = { x: Math.max(-f.hx * 0.9, Math.min(f.hx * 0.9, mx)), y: fy, z: f.z }; } return best;
}

let heard = false;
function mind(e, targetOf, T) {
  const m = e.mm = { T, wait: 1, seq: [], n: 0, len: 0, busy: false, kind: '', run: 0, runT: -9, upT: -9, read: -1, seen: -1, drank: -1, guardT: -9, spentT: -9, laughT: -9, owe: 0, post0: 0, live: -9, hung: null, roped: -99, rung: -9, aloof: 0 };
  const R = (what) => rng('mi:' + e.id + ':' + what + ':' + (m.n++));
  const start = (mv, tg) => { if (!e.token()) return false; const a = e.begin(mv, tg, e.dist(tg)); if (mv.slip) a.lungeK = 1; if (mv.boot) { BOOT.u = 0; e.knee = BOOT; } if (mv.rope) { LINE.u = 0; e.knee = LINE; m.roped = G.t; } return true; };
  const off = () => { if (e.knee === BOOT || e.knee === LINE) e.knee = null; line(e, null); };
  const laugh = (secs) => { feel(e, 'amused', secs + 0.4); };
  const begin = (run) => { m.seq = run.slice(); m.len = run.length; };
  /* what she makes of the blows she sees you begin */
  const reads = (tg, d) => {
    const pa = tg.act; if (!pa || pa.n === m.read) return; const shot = !!(pa.def.shot || pa.def.spell); if (shot ? !(pa.fired || pa.t > (pa.def.loose || 0)) || d > 30 : pa.def.noHit || !pa.def.hit || pa.t < READ.sees || d > 4) return;
    m.read = pa.n; const kind = shot ? 'shot' : pa.def.hold ? 'held' : 'quick'; m.run = kind === m.kind && G.t - m.runT < (shot ? 4 : READ.keep) ? m.run + 1 : 1; m.kind = kind; m.runT = G.t; if (m.run === 1) m.turned = 0;
    if (isOpen(e) || G.t < m.spentT || e.mode !== 'move') { m.run = 0; return; } if (kind === 'held' || m.run < (shot ? T.shots - 1 : T.reads)) return;
    const a = e.act; if (a && (shot || a.def.slip || a.def.boot || a.def.rope || a.def === ANSWER || a.t > a.def.hit[0] - READ.late)) return;
    if (a) { e.act = null; off(); e.release(); m.seq.length = 0; m.busy = false; m.wait = Math.max(m.wait, 0.5); } m.upT = G.t + (shot ? READ.shot : READ.up); m.guardT = Math.min(m.guardT, G.t); m.laughT = -9;
  };
  /* each frame of a blow of hers, before the body takes its turn (she may break it off): the next of the run, and the line in her hand */
  const during = (a, tg) => {
    m.live = G.t; m.post0 = e.post; const df = a.def; if (tg) reads(tg, e.dist(tg)); if (!e.act) return; if (df.boot) BOOT.u = a.t; if (df.rope) { LINE.u = a.t; }
    if (a.hit.size && !m.fed) { m.fed = true; laugh(0.9);
      /* thrown by her boot into something that does not give: winded against it */
      if (df.shove) for (const o of a.hit) if (!o.dead && o.mode === 'hurt' && !o.down) { const kx = o.pos.x - e.pos.x, kz = o.pos.z - e.pos.z, l = Math.hypot(kx, kz) || 1; if (solid(o, _a.set(o.pos.x + kx / l * 1.3, o.pos.y, o.pos.z + kz / l * 1.3))) { o.onStagger(WINDED); say('body_slam', o.pos, 0.5); } } }
    if (tg && m.seq.length && df.link && a.t >= df.link && !tg.down && !tg.dead) { const mv = m.seq.shift(); off(); e.release(); if (!start(mv, tg)) m.seq.length = 0; }
  };
  /* and each frame she is free: true, and she has seen to herself */
  e.k.fights = (_, dt, tg, d) => {
    m.live = G.t; m.post0 = e.post; e.cool = 9; m.wait -= dt; off(); m.fed = false; reads(tg, d);
    /* Wilf's bell rings at her hip with each step, and is still for the moment before she begins: she has set her feet */
    if (Math.hypot(e.vel.x, e.vel.z) > 1.1 && m.wait > READ.still && !m.seq.length && G.t > m.rung) { m.rung = G.t + 0.52; say('road_bell_0', e.pos, 0.3); }
    const last = m.last; if (tg.down || tg.dead) { m.seq.length = 0; if (!m.down) { m.down = true; m.laughT = G.t + 1.4; laugh(1.4); } return false; } m.down = false;
    if (m.seq.length) { const mv = m.seq.shift(); if (!start(mv, tg)) m.seq.length = 0; else { m.busy = true; m.last = mv; } return false; }
    if (m.busy) { m.busy = false; const w = T.wait; m.wait = R('wait').range(w[0], w[1]); m.guardT = G.t + GUARD.after; if (m.len > 1 || (last && last.last)) { m.spentT = G.t + T.spent; m.wait += T.spent; } m.last = null; }
    const spent = G.t < m.spentT; if (spent || G.t < m.laughT) { const h = Math.exp(-8 * dt); e.vel.x *= h; e.vel.z *= h; return true; }
    if (Math.abs(angDelta(e.yaw, e.yawTo(tg))) > 0.6) return false; const pa = tg.act;
    if (m.owe && G.t >= m.owe) { m.owe = 0; if (d < ANSWER.range + 0.6) { begin(R('answer').chance(T.twice) ? [ANSWER, BACK] : [ANSWER]); m.len = 1; return false; } }
    /* a flask drunk in front of her */
    if (pa && pa.def === MOVES.drink && pa.n !== m.drank && pa.t >= READ.sees && d < 6 && d > LEAP.minRange) { m.drank = pa.n; begin([LEAP]); return false; }
    if (pa && pa.def.hold && !pa.def.noHit && pa.n !== m.seen && pa.t >= READ.sees && d < 3.6 && !isOpen(e)) { m.seen = pa.n; if (R('slip').chance(Math.min(0.85, T.slip + (m.run > 1 ? 0.3 : 0)))) { begin(clear(e, 2.2) ? [SLIP, LEAP] : [SLIP]); return false; } }
    if (G.t < m.upT && m.run >= T.reads && m.kind !== 'shot') return false; if (d > 6 && G.t - m.runT < 3 && m.kind === 'shot') e.hurryT = G.t;   /* (one who stands off and shoots is run at) */
    /* one who stands off and strikes nothing for some seconds is come at, by a line if there is one */
    m.aloof = d > READ.stands && !pa ? m.aloof + dt : Math.max(0, m.aloof - dt * 0.5); const cold = m.aloof > T.aloof && d > LEAP.minRange;
    if (m.wait > 0 && !cold && !pressed(e, e.k.parked)) { if (m.wait < 0.9 && !m.asked && d > 3.2) { m.asked = true; if (R('laugh').chance(T.laugh)) { m.laughT = G.t + 1.2; m.wait += 1.0; laugh(1.2); } } return false; }
    m.asked = false; answered(e); if (cold) m.aloof = 0; const reach = d - tg.radius, y = (T.rope || cold) && d > (cold ? LEAP.minRange : SWING.minRange) && d < SWING.range && G.t - m.roped > (cold ? 5 : 9) ? yardOver(e, tg) : null;
    if (y && R('rope').chance(cold ? 0.7 : T.rope)) { m.hung = y; begin(T.runs.rope[R('off').chance(0.6) ? 0 : 1]); }
    else if (cold) begin(weighted(R('far'), T.runs.far));
    else if (reach <= CUT.range) begin(tg.block && reach < KICK.range && R('boot').chance(0.6) ? (T.reads < 3 ? [KICK, CHOP] : [KICK]) : weighted(R('run'), T.runs.near));
    else if (reach <= LEAP.range && d >= LEAP.minRange) begin(weighted(R('far'), T.runs.far));
    return false;
  };
  const draw = e.anim.update.bind(e.anim); e.anim.update = (dt, s) => { const on = !e.dead && !e.act && e.mode === 'move' && G.t - m.live < 0.1; if (on) { if (G.t < m.spentT && !sated(e)) e.doing = STUCK; else if (G.t < m.laughT) e.doing = LAUGH; else if (e.doing === STUCK || e.doing === LAUGH) e.doing = null; } draw(dt, s); if (e.act && e.act.def.rope && e.act.t > 0.12 && e.act.t < 1.12) line(e, 0); else if (rope && rope.visible) line(e, null); };
  const parried = e.onParried.bind(e), hurt = e.onHurt.bind(e), pose = e.pose.bind(e), dispose = e.dispose.bind(e), update = e.update.bind(e);
  e.update = (dt) => { if (e.act && !e.dead && e.mode === 'move' && e.ai === 'fight') during(e.act, targetOf(e)); update(dt); };
  /* her blow turned: open for longer than anybody's but the Duelist's, and her footing shaken by less */
  e.onParried = (by) => { e.post -= e.postMax * 0.2; parried(by); e.post = Math.max(0, e.post); off(); m.seq.length = 0; m.busy = false; m.owe = 0; m.post0 = e.post; m.guardT = G.t + TURNED + 0.3; m.wait = TURNED + R('turned').range(0.4, 0.9); if (e.mode === 'hurt') { e.mt = TURNED; e.openT = e.reelT = G.t + TURNED; } };
  e.wide = () => (G.t < m.spentT || G.t < m.laughT) && !sated(e);
  e.onHurt = (from, def, kx, kz) => { const left = e.mode === 'hurt' ? e.mt : 0; hurt(from, def, kx, kz); if (e.mode === 'hurt') { e.mt = Math.max(e.mt, left); off(); m.seq.length = 0; m.busy = false; } if (G.t < m.laughT) { m.laughT = -9; m.wait = Math.min(m.wait, 0.4); } };
  e.pose = (dt, tg) => {
    e.block = G.t - m.live < 0.1 && G.t >= m.spentT && G.t >= m.laughT && !isOpen(e) && !e.dead && !e.act && e.mode === 'move' && G.t > m.guardT && !!tg && (e.dist(tg) < GUARD.near || G.t < m.upT) && Math.abs(angDelta(e.yaw, e.yawTo(tg))) < GUARD.cone;
    pose(dt, tg);
  };
  e.dispose = () => { off(); dispose(); };
  if (!heard) { heard = true; listen(); }
}
/* whether there is room behind her to step back into */
const clear = (e, l) => { const q = _a.set(e.pos.x - e.fx * l, e.pos.y, e.pos.z - e.fz * l); return !solid(e, q); };
const solid = (o, q) => Zones[o.zone].resolve(q, o.radius, o.pos.y, o.height) || !!(o.deck && o.deck.push(q, o.radius, o.pos.y, o.height));

function listen() {
  G.on('blocked', (tgt, att) => {
    const m = tgt.mm; if (!m || tgt.dead) return; if (tgt.mode === 'stagger') { m.post0 = 0; return; } const a = att && att.act, hand = a && !a.def.noHit && !a.def.shot;
    if ((tgt.post - m.post0) / 13 < GUARD.weight && !(a && a.def.hold && !a.def.shot)) {
      tgt.post = m.post0; if (a ? a.def.shot || a.def.spell : true) { if (m.kind === 'shot' && ++m.turned >= 2) { m.turned = 0; m.run = 0; m.upT = -9; } }   /* two turned, and she has lost the count of them */
      if (G.t < m.upT && hand) { const kx = att.pos.x - tgt.pos.x, kz = att.pos.z - tgt.pos.z, l = Math.hypot(kx, kz) || 1; att.act = null; att.mode = 'hurt'; att.mt = READ.off; att.vel.x = kx / l * 2.6; att.vel.z = kz / l * 2.6; if (att.anim.flinch) att.anim.flinch(kx / l, kz / l, 0.8); feel(tgt, 'amused', 1.2); say('parry', tgt.pos, 0.6); m.run = 0; m.upT = -9; m.owe = G.t + 0.06; }
      else if (hand && tgt.dist(att) < ANSWER.range + 1) m.wait = Math.min(m.wait, 0.25);
      return;
    }
    m.post0 = tgt.post; m.seq.length = 0; m.owe = 0; m.upT = -9; m.guardT = G.t + GUARD.back; tgt.mode = 'hurt'; tgt.mt = GUARD.down; tgt.reelT = G.t + GUARD.down; tgt.block = false; say('stagger', tgt.pos, 0.6);
  });
  G.on('hit', (att, tgt, dmg, def) => {
    const m = tgt.mm; if (m) { if (def && (def.big || def.crit)) m.post0 = tgt.post; else if (tgt.mode !== 'stagger') tgt.post = Math.min(tgt.post, m.post0); }
  });
}
