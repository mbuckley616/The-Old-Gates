/* global THREE */
// The purse in the road (Session 3870; made again by Session 3899 as Michael asked, 28 Dec 2026: "I would like to see it disguised a bit better. It's a bit too obvious. Also the
// outlaws standing near it are plainly visible. The log should also ragdoll you, not just stagger"). An oak leans over the Deepwood's road, and somebody's purse lies in its shade,
// half in the grass by the rut. Whoever picks it up is taken off their feet by a log and thrown down the bank, and two outlaws come out of the thickets.
//   - What is up there is in the leaves: a log drawn back and up on two ropes. What can be seen by one who looks: a rope down the trunk, too straight to be a creeper; a thread
//     from its peg through the grass; a stump by the road, cut this week; and the bough creaks as one comes under it.
//   - The rope can be loosed from beside the trunk. The log goes by with nobody in its way, and the two who hung it come out to see about it.
//   - The log hurts a fifth of what you have at most, never kills, and one who rolls as it comes is missed. There is most of a second between the peg's snap and the blow.
//   - The two lie in thickets, open only to the wood behind. Until it is sprung, or one walks in on them, they are no enemies of anybody's: not on the map, nor for the lock,
//     nor for an aimed blow. They are bodies this file keeps, and are handed to the enemies' list as they get up.
// The old one's flags ('rs:purse:sprung', ':got') are read by nobody, so whoever had sprung that one may meet this.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Foe } from '../actors/foes.js';
import { take, fling, canTake } from '../actors/taken.js';
import { theirs } from '../game/challenge.js';
import { crownGeo } from '../render/flora.js';
import { SURF } from './kit.js';
import { rng } from '../core/util.js';
import { near, road, stretch, toward } from './roadside.js';

const BARK = 0x66543f, DARK = 0x43362a, ROPE = 0x6e6046, CUT = 0xc2a06a, V = (x, y, z) => new THREE.Vector3(x, y, z);
const GREEN = [[0.085, 0.165, 0.04], [0.07, 0.145, 0.036], [0.105, 0.185, 0.042], [0.06, 0.125, 0.04]], BRUSH = [[0.06, 0.12, 0.03], [0.08, 0.14, 0.035], [0.05, 0.1, 0.03]];
/* across the road (`r`, the right hand of one who goes east, where the ground falls away) and along it (`u`), from the road's middle. `hang`: what the log swings from; `back`: how
   far it is drawn up; `lost`: the share of a whole body's health it takes; `fly`: how it throws, across and up */
export const TRAP = { s: 170, hang: [2.4, 0], high: 6.75, L: 5.45, back: 1.36, pull: 21, half: 1.35, purse: [3.05, 0.1], trunk: [-4.7, 3.5], stump: [5.4, -4.2], lost: 0.2, fly: [8.2, 4.6], swing: 9, come: 1.5, lie: [[12.5, -7], [-11.5, 6.5]], find: 3.1 };

road({ id: 'purse', region: 'deepwood', at: [295, -790], build(K) {
  const A = TRAP, q = stretch('deepwood', 'main', 142.6, -711.5, 385.3, -841.6).at(A.s), at = (r, u) => [q.x + q.rx * r + q.ux * u, q.z + q.rz * r + q.uz * u], M = K.M(13), ry = Math.atan2(-q.rz, q.rx), gy = K.y(...at(...A.hang)), beam = gy + A.high, P = (r, h, u) => { const [x, z] = at(r, u); return [x, gy + h, z]; };
  /* ---- the oak: a trunk that leans, its boughs, and the one that goes over the road */
  const limb = (m, a, b, r0, r1, n = 8) => { const g = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = V(0.3, 0.1, 1).cross(g).normalize(), o = g.clone().cross(s).normalize(), c = (p, r, i) => { const w = i / n * Math.PI * 2, k = r * (1 + 0.1 * Math.sin(i * 2.6 + r * 9)); return [p[0] + (s.x * Math.cos(w) + o.x * Math.sin(w)) * k, p[1] + (s.y * Math.cos(w) + o.y * Math.sin(w)) * k, p[2] + (s.z * Math.cos(w) + o.z * Math.sin(w)) * k]; }; for (let i = 0; i < n; i++) m.quad(c(a, r0, i), c(a, r0, i + 1), c(b, r1, i + 1), c(b, r1, i)); };
  const [tx, tz] = at(...A.trunk), ty = K.y(tx, tz), t0 = ty - gy, [tr, tu] = A.trunk; M.at(0, 0, 0).ink(BARK, SURF.wood, 0.1);
  const run = (...p) => { for (let i = 1; i < p.length; i++) limb(M, P(...p[i - 1].slice(0, 3)), P(...p[i].slice(0, 3)), p[i - 1][3], p[i][3]); };
  run([tr, t0 - 0.6, tu, 0.82], [tr + 0.06, t0 + 0.7, tu - 0.03, 0.56], [tr + 0.3, 3.2, tu - 0.2, 0.46], [tr + 0.75, 5.6, tu - 0.5, 0.42], [tr + 0.9, 8.2, tu - 0.4, 0.27], [tr + 0.6, 10.4, tu, 0.1]);
  run([tr + 0.65, 5.2, tu - 0.45, 0.33], [-1.9, 6.75, 1.9, 0.26], [0.4, 7.1, 0.9, 0.22], [2.1, 6.95, 0, 0.17], [4.2, 7.5, -0.9, 0.06]); run([-0.6, 7.0, 1.4, 0.16], [0.9, 7.2, -1.4, 0.13], [2.2, 7.0, -1.9, 0.07]); run([tr + 0.7, 6.4, tu - 0.5, 0.24], [tr - 2.2, 8.0, tu + 1.4, 0.07]); run([tr + 0.8, 7.0, tu - 0.5, 0.22], [tr + 1.2, 8.6, tu + 3.2, 0.06]);
  for (const [a, l] of [[0.4, 1.1], [2.2, 0.9], [3.9, 1.2], [5.3, 0.9]]) limb(M, [tx + Math.cos(a) * 0.35, ty + 0.55, tz + Math.sin(a) * 0.35], [tx + Math.cos(a) * l, ty - 0.22, tz + Math.sin(a) * l], 0.24, 0.1, 6);
  K.Z.circle(tx, tz, 0.56, ty - 1, ty + 5);
  const leaves = (id, c, puffs, cols, size) => { const o = V(...c), g = crownGeo(puffs.map(([r, h, u, w, v, dense]) => { const p = P(r, h, u); return { c: V(p[0] - o.x, p[1] - o.y, p[2] - o.z), r: V(w, v, w), dense }; }), rng('rs:purse:' + id), cols, size), m = new THREE.Mesh(g, G.flora.made.leafMats.broad); m.position.copy(o); m.name = 'purse:' + id; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); K.group.add(m); return m; };
  leaves('oak', P(-3, 5.5, 2), [[-3.3, 6.0, 0, 2.2, 1.15, 9], [-3.4, 5.8, -1.9, 1.5, 1.0, 11], [-2.9, 5.7, 1.7, 1.3, 0.9, 11], [-4.6, 6.0, -0.6, 1.6, 1.1, 9], [-1.2, 7.6, 1.9, 2.5, 1.35], [1.8, 7.9, 0.4, 2.3, 1.15, 7], [3.9, 7.8, -0.9, 1.6, 0.95, 8], [1.5, 7.8, -2.4, 1.7, 1.0], [-3.3, 8.9, 1.6, 2.9, 1.8], [-5.9, 7.8, 4.6, 2.3, 1.5], [-3.6, 8.4, 6.0, 2.2, 1.5], [-3.9, 11.0, 3.3, 2.4, 1.5], [-0.6, 9.4, 0.4, 2.3, 1.3]], GREEN, 0.62);
  /* ---- the two thickets: each a horseshoe with its back to the road */
  const lie = A.lie.map(([r, u], i) => { const [x, z] = at(r, u), y = K.y(x, z), s = Math.sign(r); leaves('thicket' + i, [x, y, z], [[-1.05, 0.62, 0, 0.85, 0.86], [-0.8, 0.56, 1.0, 0.85, 0.8], [-0.8, 0.6, -1.0, 0.85, 0.82], [0.15, 0.5, 1.45, 0.8, 0.72], [0.15, 0.5, -1.45, 0.8, 0.74], [-1.75, 0.36, 0.7, 0.7, 0.55], [-1.7, 0.34, -0.8, 0.7, 0.5]].map(([a, h, b, w, v]) => [r + a * s, h + y - gy, u + b, w, v, 34]), BRUSH, 0.36); return { x, y, z }; });
  /* ---- what can be seen by one who looks: the peg and the rope down the trunk, and the stump the log was cut from */
  const side = [q.rx * 0.5 - q.ux * 0.42, q.rz * 0.5 - q.uz * 0.42], px = tx + side[0], pz = tz + side[1], py = ty + 0.95; M.at(px, py, pz, ry + 0.7).ink(DARK, SURF.wood).box(0, 0, 0, 0.05, 0.024, 0.13);
  { const [x, z] = at(...A.stump), y = K.y(x, z); M.at(x, y, z, 0.4).ink(BARK, SURF.wood).drum(0, -0.3, 0, 0.42, 0.33, 0.68, 10).ink(CUT, SURF.wood).drum(0, 0.38, 0, 0.29, 0.28, 0.015, 10); K.Z.circle(x, z, 0.36, y - 1, y + 0.4); const R = rng('rs:purse:chips'); for (let i = 0; i < 14; i++) { const a = R.range(0, 6.28), l = R.range(0.5, 1.2), cx = x + Math.cos(a) * l, cz = z + Math.sin(a) * l; M.at(cx, K.y(cx, cz) + 0.02, cz, a * 3).box(0, 0, 0, 0.05, 0.008, 0.025); } }
  K.still(M);
  /* ---- the log: hung by its ropes, its length along the road, and swung across it */
  const logOf = (m, y) => { const n = 10, r = 0.27, c = (i, z) => { const w = i / n * Math.PI * 2, k = r * (1 + 0.05 * Math.sin(i * 3.1)); return [Math.cos(w) * k, y + Math.sin(w) * k, z]; }; m.ink(0x54442f, SURF.wood, 0.1); for (let i = 0; i < n; i++) m.quad(c(i, -A.half), c(i + 1, -A.half), c(i + 1, A.half), c(i, A.half)); m.ink(0x5d4b34, SURF.wood); for (let i = 0; i < n; i++) { m.tri(c(i, A.half), c(i + 1, A.half), [0, y, A.half]); m.tri(c(i + 1, -A.half), c(i, -A.half), [0, y, -A.half]); } return m; };
  const L0 = logOf(K.M(14).at(0, 0, 0), -A.L).ink(ROPE, SURF.cloth); for (const k of [-1, 1]) { L0.box(0, -A.L / 2 + 0.13, k * 0.8, 0.018, A.L / 2 - 0.13, 0.018); for (const s of [-1, 1]) L0.box(s * 0.285, -A.L, k * 0.8, 0.012, 0.2, 0.025); L0.box(0, -A.L + 0.285, k * 0.8, 0.2, 0.012, 0.025).box(0, -A.L - 0.285, k * 0.8, 0.2, 0.012, 0.025); }
  const [hx, hz] = at(...A.hang), ram = K.live(L0, hx, beam, hz, ry); const zs = (() => { const v = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), ry); return v.x * q.rx + v.z * q.rz > 0 ? 1 : -1; })();
  /* and as it lies afterwards */
  const F = logOf(K.M(15).at(0, 0, 0), 0.27); F.ink(ROPE, SURF.cloth).box(0.4, 0.04, 0.5, 0.5, 0.018, 0.018, 0.6).box(-0.5, 0.04, -0.45, 0.4, 0.018, 0.018, -0.4); const [fx, fz] = at(4.4, 0.7), fy = K.y(fx, fz), fell = K.live(F, fx, fy, fz, ry + 0.25), lies = K.Z.box(fx, fz, 0.27, A.half, ry + 0.25, fy - 1, fy + 0.5); lies.dead = true;
  /* its rope: from the log up to the bough's crook, and straight down the trunk to the peg; and the thread from the peg to the purse, in the grass */
  const line = (r, hex) => { const m = K.M(16); m.at(0, 0, 0).ink(hex, SURF.cloth).box(0, 0, 0.5, r, r, 0.5); return K.live(m, 0, 0, 0); }, lay = (m, a, b) => { m.position.set(...a); m.lookAt(b[0], b[1], b[2]); m.scale.z = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }, rope = line(0.016, ROPE), down = line(0.016, 0x8a7a58), crook = P(tr + 1.25, 6.15, tu - 0.95);
  const [bx, bz] = at(...A.purse), by = K.y(bx, bz), threads = [...Array(6)].map(() => line(0.003, 0x6f6c48)); threads.forEach((m, i) => { const p = (k) => { const x = px + (bx - px) * k, z = pz + (bz - pz) * k; return [x, k === 0 ? py : K.y(x, z) + 0.05, z]; }; lay(m, p(i / 6), p((i + 1) / 6)); });
  /* the purse: brown, on its side, its neck come open, and one coin out of it */
  const B = K.M(17); B.at(0, 0, 0).ink(0x4c3422, SURF.cloth).drum(0, -0.02, 0, 0.06, 0.115, 0.045, 10).drum(0, 0.025, 0, 0.115, 0.12, 0.05, 10, false).drum(0, 0.075, 0, 0.12, 0.07, 0.06, 10, false).drum(0, 0.135, 0, 0.07, 0.03, 0.04, 10, false).drum(0, 0.175, 0, 0.03, 0.05, 0.03, 10).ink(0x8a7a58, SURF.cloth).drum(0, 0.163, 0, 0.05, 0.05, 0.014, 9); const bag = K.live(B, bx, by + 0.055, bz, 1.1); bag.rotation.z = 1.2; bag.scale.x = 0.72; const C = K.M(18); C.at(0, 0, 0).ink(0xb48a2c, SURF.plain).drum(0, 0, 0, 0.032, 0.032, 0.008, 8); const coin = K.live(C, bx - q.rx * 0.3, by + 0.012, bz - q.rz * 0.3);

  /* ---- the two in the thickets */
  const rows = lie.map((p, i) => ({ id: 'rs:purse:' + i, kind: 'bandit', zone: 'deepwood', x: p.x, z: p.z, yaw: toward(p.x, p.z, bx, bz), shield: !!i, weapon: i ? 'sword' : 'axe', sight: 14, stay: true, lead: !i })), done = () => !!(K.is('had') || K.is('beat')), out = () => !!(K.is('sprang') || K.is('found'));
  const low = (P) => { P.crouch += 0.16; P.lean += 0.3; P.head += 0.2; }; let pair = null, th = A.back, w = 0, go = -1, hit = false, came = true, warned = false, clear = 0; const st = {}, _h = V(0, 0, 0), mine = () => G.foes.filter((f) => f.id.startsWith('rs:purse:')), all = () => pair || mine();
  const drop = () => { if (pair) for (const f of pair) f.dispose(); pair = null; };
  const rise = (hot) => { if (pair) { for (const f of pair) { if (G.foes.some((o) => o.id === f.id)) { f.dispose(); continue; } G.foes.push(f); G.actors.push(f); } pair = null; } if (hot) for (const f of mine()) if (!f.dead && f.ai !== 'fight') f.aggro(true); };
  const bark = (s, f) => { G.emit('note', '“' + s + '”'); const p = (f || lie[0]).pos || lie[0]; K.say('seaship_hail', p.x, p.y + 1.4, p.z, 0.7); };
  const spring = (how) => { K.set('sprang', how); go = G.t; w = 0; hit = false; came = false; K.say('lock_snap', px, py, pz, 1); K.say('rope_creak', hx, beam, hz, 1); for (const m of [rope, down, ...threads]) m.visible = false; };
  const had = () => { K.set('had'); bag.visible = coin.visible = false; K.pay(bx, by + 0.1, bz, 1, { up: 0.2, key: ':2' }); };
  K.spot({ id: 'bag', x: bx, z: bz, y: by, r: 1.25, label: 'Pick up the purse', when: () => !K.is('had') && (go < 0 || G.t - go > A.swing), act() { if (K.is('sprang')) had(); else spring('taken'); } });
  K.spot({ id: 'rope', x: px, z: pz, y: ty, r: 1.5, label: 'Loose the rope', when: () => !K.is('sprang'), act() { spring('loose'); } });
  const pose = () => { const [cx, cz] = at(A.hang[0] - Math.sin(th) * A.L, 0), y = beam - Math.cos(th) * A.L; ram.rotation.z = -th * zs; if (rope.visible) { lay(rope, [cx, y + 0.27, cz], crook); lay(down, crook, [px, py, pz]); } return [cx, y, cz]; };
  /* who throws you: the log. (`take` wants somebody; it is nobody's blow) */
  const by_ = { id: 'rs:purse:log', name: 'A log', team: 'foe', zone: 'deepwood', dead: false, power: 1, swingN: 0, pos: V(hx, gy + 1.3, hz), scale: 1, yaw: 0 };
  return {
    q, at, ang: () => th, peg: [px, pz], purse: [bx, bz], lie, all, hidden: () => !!pair,
    foes: () => (out() && !done() ? rows : []),
    sync() { const sp = !!K.is('sprang'); go = -1; th = sp ? 0 : A.back; w = 0; came = true; ram.visible = !sp; fell.visible = sp; lies.dead = !sp; for (const m of [rope, down, ...threads]) m.visible = !sp; bag.visible = coin.visible = !K.is('had'); warned = false; clear = 0; pose(); drop(); if (!out() && !done()) pair = rows.map((r) => new Foe(r)); },
    tick(dt, d) {
      const p = G.player;
      if (pair) for (const [i, f] of pair.entries()) {
        const a = lie[i], n = near(a.x, a.z); f.rig.root.visible = d < 60; if (d < 60) f.anim.update(dt, Object.assign(st, { x: a.x, y: a.y, z: a.z, yaw: rows[i].yaw, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: low, sneak: true, look: n < 9 ? p.headPos(_h) : null }));
        if (n < A.find && !p.dead && G.control && go < 0) { K.set('found'); bark('We are seen. Get up. Get up!', f); rise(true); break; }
      }
      if (out() && !done() && (clear += dt) > 1) { clear = 0; const m = mine(); if (came && m.length === 2 && m.every((f) => f.dead)) K.set('beat'); }
      if (go < 0) { if (!K.is('sprang') && !warned && near(hx, hz) < 9) { warned = true; K.say('rope_creak', hx, beam, hz, 0.7); } return; }
      const t = G.t - go; for (let i = 0; i < 4; i++) { w += (-A.pull / A.L * Math.sin(th) - w * 0.28) * dt / 4; th += w * dt / 4; }
      const [cx, cy, cz] = pose(), across = (p.pos.x - cx) * q.rx + (p.pos.z - cz) * q.rz, along = (p.pos.x - cx) * q.ux + (p.pos.z - cz) * q.uz;
      const over = Math.abs(w) > 0.7 && Math.abs(across) < 0.62 && Math.abs(along) < A.half + 0.25 && cy - 0.3 < p.pos.y + 1.75 && cy + 0.3 > p.pos.y; if (!hit && over && p.iframe) hit = 'missed';   /* rolled under: it has had its one chance at you */
      else if (!hit && over && canTake(p)) {
        hit = true; const way = -Math.sign(w), k = Math.min(1, Math.abs(w) * A.L / 9); p.hp = Math.max(1, p.hp - Math.max(1, p.hpMax * A.lost * theirs())); G.emit('playerHurt');
        take(p, by_, 'held'); fling(p, by_, q.rx * way * A.fly[0] * k, A.fly[1], q.rz * way * A.fly[0] * k); K.say('body_slam', cx, cy, cz, 1); K.say('gasp', cx, cy, cz, 0.8); K.burst(p.pos.x, p.pos.y + 1.2, p.pos.z, [0.3, 0.24, 0.16], 14, 2.2, 0.08); if (G.cam.shake !== undefined && G.cam.kick) G.cam.kick(0.5);
      }
      if (t > 0.35 && t - dt <= 0.35) K.say('swing_heavy', cx, cy, cz, 1); if (Math.floor(t * 0.62) !== Math.floor((t - dt) * 0.62)) K.say('rope_creak', hx, beam, hz, 0.7);
      if (!came && t > A.come) { came = true; const f = all().find((o) => !o.dead); if (f) bark(K.is('sprang') === 'loose' ? 'That was my log! It took all morning!'   : hit === true ? 'It worked! It never works!' : 'It missed. You said it would not miss.', f); rise(true); }
      if (t > A.swing) { go = -1; ram.visible = false; fell.visible = true; lies.dead = false; K.say('rock_hit', fx, fy, fz, 0.8); K.burst(fx, fy + 0.3, fz, [0.25, 0.2, 0.14], 16, 1.6, 0.12); }
    },
  };
} });
