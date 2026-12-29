/* global THREE */
// The count (Session 3958). Michael, 28 Dec 2026, of the man at the toll: "Perkins is hilarious and a great addition." So he is met once more, on a later day, further along the
// Deepwood's road, with one new idea: he is counting the people for the Crown. He has chosen the emptiest stretch of the whole road to do it on, because it is quick there.
//   - From the second day after he was met at the toll, and every other day until you have come by (`counts`), he stands here and not there, by day. It happens once.
//   - A board, a ring of stones in the road to stand in, and a hazel stick with a notch for everybody so far, of whom there are three. He stops you as he did (game/waylay.js).
//   - It costs one gold to be counted, or nothing not to be. It pays nothing, and the Crown's people do not know of it.
// Every line is a draft for Michael, eight of them, none over twenty words; the list is in docs/devlog/3958.md. Its flags are 'rs:count:met' and ':day'.
import { G } from '../game/ctx.js';
import { S, flag, pay } from '../game/state.js';
import { TALK, Talk } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { waylay } from '../game/waylay.js';
import { Folk, LOOKS } from '../actors/folk.js';
import { SURF } from './kit.js';
import { angDelta, clamp, damp, dampAngle, rng } from '../core/util.js';
import { road, stretch, toward } from './roadside.js';
import { HAND, board, dress } from './roadside-toll.js';

const T = (k) => flag('rs:toll:' + k), C = (k) => flag('rs:count:' + k), DAYS = { from: 6.4, to: 20 };
/* whether this is a day he is counting: asked by the toll too, where he then is not */
export const counts = () => { const n = S.w.day - T('day'); return !!T('how') && (C('met') ? C('day') === S.w.day : n >= 2 && n % 2 === 0); };

export const COUNT = {
  halt: ['I am counting the people for the Crown. You are number four.', [['Who are the other three?', 'three'], ['Does the Crown know that you are?', 'crown'], ['Then I am number four. Good day.', 'fee']], null, 'He cuts a notch in a stick and holds it up. There are three in it already.'],
  three: ['Myself. My mother. Then myself again, on the way back. I had the pot off.', [['That is you twice.', 'twice'], ['Is there a charge?', 'fee']]],
  twice: ['The notch is cut now. There will have to be two of me.', [['The Crown will be glad of it.', 'crown'], ['Is there a charge?', 'fee']], null, 'He looks at the stick for some time. He tries to rub a notch out with his thumb.'],
  crown: ['Not yet. I thought I would surprise them with the number.', [['Four is not many.', 'fee'], ['Who are the other three?', 'three']]],
  fee: ['It is one gold, to be counted.', [['Count me. (1 gold)', 'done', () => S.c.gold >= 1, () => pay(1)], ['And if I am not counted?', 'not']]],
  not: ['Then you are not here, and I have been talking to a road. It would not be the first.', [['Count me, then. (1 gold)', 'done', () => S.c.gold >= 1, () => pay(1)], ['I was never here.', null]]],
  done: ['Four. You may go. If anybody asks you, you are number four.', [['I will tell them.', null]], null, 'He bites the gold, as he has seen it done, and holds his jaw.'],
  again: ['I have you already. Are you still number four? Good.', [['Still four.', null]]],
};
const show = (P) => { P.lw = 1; P.lh.set(-0.16, 1.42, -0.42); P.rw = 1; P.rh.set(0.12, 1.34, -0.36); P.rd.set(-0.7, 0.3, -0.6); P.head = -0.05; }, cut = (P, t) => { const k = Math.sin(t * 5); P.lw = 1; P.lh.set(-0.06, 1.16, -0.33); P.rw = 1; P.rh.set(0.12, 1.17 + 0.012 * k, -0.33 + 0.03 * k); P.rd.set(-0.9, 0.1, -0.2); P.head = -0.35; P.lean = 0.05; };
const AS = { halt: show, three: 'proud', twice: cut, crown: 'proud', fee: 'offer', not: 'proud', done: 'wrong', again: show };

road({ id: 'count', region: 'deepwood', at: [-153, -514], far: 130, build(K) {
  const q = stretch('deepwood', 'main', -162, -495, -141, -532).at(20), at = (r, u) => [q.x + q.rx * r + q.ux * u, q.z + q.rz * r + q.uz * u], rel = (p) => { const x = p.x - q.x, z = p.z - q.z; return [x * q.rx + z * q.rz, x * q.ux + z * q.uz]; }, R = rng('rs:count'), post = [1.5, 0.9], away = [70, 24];
  /* the ring to stand in, of stones off the bank, and his board by it. It is all taken away with him, and comes with him */
  const M = K.M(31); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, [x, z] = at(Math.cos(a) * 0.72, Math.sin(a) * 0.72 - 1.4), s = R.range(0.06, 0.1); M.at(x, K.y(x, z), z, R.range(0, 6)).ink([0x8c8a82, 0x7a776e, 0x99958a][i % 3], SURF.stone, 0.1).drum(0, -0.03, 0, s * 1.2, s * 0.6, s + 0.03, 6); }
  const [bx, bz] = at(2.7, -0.4), by = K.y(bx, bz), yaw = Math.atan2(-q.ux - q.rx * 0.3, -q.uz - q.rz * 0.3), things = []; M.at(bx, by, bz, yaw).ink(0x43362a, SURF.wood).box(0, 0.6, -0.02, 0.045, 0.95, 0.04).ink(0x5f4c36, SURF.wood).box(0, 1.27, 0, 0.47, 0.33, 0.016); things.push(K.still(M, 'count:post')); const n = K.group.children.length;
  board(K, bx, by + 1.27, bz, yaw, [['STAND', 34, 70, 56, 1], ['HERE', 34, 134, 56, 1], ['TO BE PEOPLE', 14, 196, 32, 0.92]]); things.push(...K.group.children.slice(n)); const solid = K.Z.circle(bx, bz, 0.13, by - 1, by + 1.6);

  const f = new Folk('toll:man', { x: q.x, z: q.z, yaw: 0, name: 'The Crown’s Counter', title: 'Of the Crown, he says' }); f.id = 'toll:count'; f.K = K; f.zone = null; f.rig.root.visible = false; f.talkId = 'count'; G.folk.push(f); G.actors.push(f); dress(f);
  /* the stick: hazel, as long as a forearm, with three notches and, once he has stopped you, a fourth */
  const wand = (k) => { const W = K.M(32); W.at(0, 0, 0).ink(0x9a7a4c, SURF.wood).box(0, 0, 0, 0.013, 0.19, 0.013).ink(0xe0c48e, SURF.wood); for (let i = 0; i < k; i++) W.box(0, 0.13 - i * 0.045, -0.013, 0.0145, 0.008, 0.004); const m = W.mesh('count:stick'); m.matrixAutoUpdate = true; m.position.set(0, -0.09, -0.02); m.rotation.x = 0.2; f.rig.bones.handL.add(m); return m; }, sticks = [wand(3), wand(4)];
  const known = () => T('perkin'), hour = () => G.sky.hour >= DAYS.from && G.sky.hour < DAYS.to, on = () => counts() && hour(), put = (r, u) => { const [x, z] = at(r, u); f.pos.set(x, K.y(x, z), z); f.vel.set(0, 0, 0); f.yaw = Math.atan2(q.ux, q.uz); };
  const bark = (s, v = 0.8) => { G.emit('note', '“' + s + '”'); K.say('seaship_hail', f.pos.x, f.pos.y + 1.6, f.pos.z, v); };
  TALK.count = { name: 'The Crown’s Counter', title: 'Of the Crown, he says', root: () => (C('met') ? 'again' : 'halt'), nodes: { ...COUNT, halt: [COUNT.halt[0], COUNT.halt[1], () => { K.set('met'); K.set('day', S.w.day); }, COUNT.halt[3]] } };
  const stop = waylay({ npc: f, talk: 'count', when: () => { if (C('met') || !f.zone || !on()) return false; const [r, u] = rel(G.player.pos); return Math.abs(r) < 6 && Math.abs(u) < 12; }, call() { bark('Stand still, please!'); } });
  let hands = 0, armedT = 0; const _h = new THREE.Vector3(), walk = (x, z, v, dt) => { const dx = x - f.pos.x, dz = z - f.pos.z, l = Math.hypot(dx, dz); if (l < 0.18) { f.vel.x = damp(f.vel.x, 0, 14, dt); f.vel.z = damp(f.vel.z, 0, 14, dt); return true; } f.yaw = dampAngle(f.yaw, Math.atan2(-dx, -dz), 8, dt); const k = Math.min(v, l * 4 + 0.3); f.vel.x = damp(f.vel.x, dx / l * k, 9, dt); f.vel.z = damp(f.vel.z, dz / l * k, 9, dt); return false; };
  f.sits = (dt, d) => {
    const p = G.player, talking = Talk.id === 'count' && Talk.npc === f, [pr, pu] = rel(p.pos), s = f.st; let g = cut, look = d < 14 && !p.dead ? p.headPos(_h) : null, back = 0;
    if (hands > 0) { hands -= dt; g = HAND.up; f.yaw = dampAngle(f.yaw, f.yawTo(p), 8, dt); }
    else if (talking) { const h = AS[Talk.nid]; g = typeof h === 'function' ? h : HAND[h] || 'talk'; f.yaw = dampAngle(f.yaw, f.yawTo(p), 6, dt); back = d < 1.75 ? 1.1 : 0; if (g === cut) look = null; }
    else if (stop.called()) { if (walk(...at(clamp(pr, -1.6, 1.6), clamp(pu + (pu < 0 ? 2.3 : -2.3), -7, 7)), 2.6, dt)) f.yaw = dampAngle(f.yaw, f.yawTo(p), 8, dt); g = d < 5 ? HAND.halt : null; }
    else if (!on()) { g = null; if (walk(...at(...away), 1.5, dt) || d > 70) f.zone = null; }
    else if (walk(...at(...post), 1.5, dt)) f.yaw = d < 9 ? dampAngle(f.yaw, f.yawTo(p), 3, dt) : dampAngle(f.yaw, Math.atan2(q.ux, q.uz), 2, dt); else g = null;
    f.mute = hands > 0 || stop.called() || !on();
    if (hands > 0 || talking) { const l = d || 1; f.vel.x = damp(f.vel.x, (f.pos.x - p.pos.x) / l * back, 8, dt); f.vel.z = damp(f.vel.z, (f.pos.z - p.pos.z) / l * back, 8, dt); } f.physics(dt);
    if (d < 0.75 && !p.dead) { const k = (0.75 - d) / (d || 1); p.pos.x += (p.pos.x - f.pos.x) * k; p.pos.z += (p.pos.z - f.pos.z) * k; }
    Object.assign(s, { x: f.pos.x, y: f.pos.y, z: f.pos.z, yaw: f.yaw, vx: f.vel.x, vz: f.vel.z, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, sneak: false, gesture: g, look }); f.anim.update(dt, s);
  };
  const lay = () => { const h = counts(); for (const m of things) m.visible = h; solid.dead = !h; sticks[0].visible = !C('met'); sticks[1].visible = !!C('met'); f.name = known() ? 'Perkin' : 'The Crown’s Counter'; f.title = known() ? 'Not of the Crown at all' : 'Of the Crown, he says'; };
  return {
    q, f, at, stop, on,
    sync() { stop.reset(); hands = armedT = 0; f.zone = on() ? 'deepwood' : null; if (!f.zone) f.rig.root.visible = false; put(...post); lay(); },
    tick(dt, d) {
      lay(); if (!f.zone && on()) { f.zone = 'deepwood'; if (d > 60) put(...post); else put(...away); } if (!f.zone) { f.rig.root.visible = false; return; }
      if (Talk.id) return; const p = G.player, fd = f.dist(p);
      /* a blade drawn on him: his hands go up, and he says what he said before */
      const threat = on() && fd < 9 && p.armed && G.control && !p.dead && !G.foes.some((e) => !e.dead && e.ai === 'fight' && e.dist(p) < 22) && Math.abs(angDelta(p.yaw, toward(p.pos.x, p.pos.z, f.pos.x, f.pos.z))) < 0.7;
      armedT = threat ? armedT + dt : 0; if (armedT > 0.35 && hands <= 0) { hands = 1.8; armedT = -5; stop.reset(); bark('It is a pot! It is only a pot!'); }
      if (hands <= 0) stop.tick(dt); else stop.reset();
    },
  };
} });
LINE_MOOD.count = { halt: 'pleased', three: 'pleased', twice: 'sad', crown: 'pleased', fee: 'calm', not: 'tired', done: 'pleased', again: 'noticing' };
