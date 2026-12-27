/* global THREE */
/* The Crypt of Embers' rules (Session 3618): what a hearth's light does, how its dead stand up again, and the torch in moving
   air. It knows no room by name: it reads the rows the dungeon's pieces hand over (world/embers.js, whose head is the rule),
   and does nothing at all outside their zone.
   A HEARTH is lit by a torch held to it, for as long as it takes to catch (`HEARTH.take`), by a blow of a warm blade, or by the word caor. It is a flag of the
     world's (`flagOf`), so it burns until something puts it out; its light runs out over the room as a front (`room.front`, metres).
     PUT OUT (`douse`; Session 3624) it is cold again and the world says so: the light draws back to it, and as the dark comes to
     each of its dead, that one is ash that will stand, even one laid for good on another day. What was paid stays paid.
   ONE OF THE DEAD struck down where the hearth is cold comes apart into a heap, which stirs, and in eight seconds it is on its
     feet as it was. Nothing in Foe is changed: four of its methods are this file's own on these few (`rouse`).
     It pays once: gold, what it carried, the kill, by a flag of the world's. What it teaches falls off by `RISE.teach`.
   THE TORCH (`G.torch`, only in this zone) gutters where a room says air or water gets at it, and dies in two seconds of it.
     A walk is safe in a draught and nothing is safe under a drip. Any fire that burns lights it again; the last fire's stand
     always has another. It is not saved: whoever goes out, dies or loads has a burning one */
import { G, say } from './ctx.js';
import { Input } from '../core/input.js';
import { Foe } from '../actors/foes.js';
import { S, give, equip, count, setFlag, flag } from './state.js';
import { Shots } from './shots.js';
import { MOVES } from './moves.js';
import { Mesher, SURF } from '../world/kit.js';
import { reach } from '../world/embers-push.js';
import { ID, E, RISE, HEARTH, FLAME, PIECES, ROOMSOF, ground, roof, stone, flagOf, deadId, lightOver } from '../world/embers.js';
import { outfit } from '../world/embers-fire.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), rooms = () => Object.values(ROOMSOF), rnd = (k) => (Math.random() - 0.5) * 2 * k;
/* air and water are at a height too, where a room lies over another (`y`: from, to) */
const level = (d, p) => !d.y || (p.pos.y >= d.y[0] && p.pos.y < d.y[1]);
const isLit = (r) => !!r.hearth && (r.hearth.always || !!flag(flagOf(r)));
/* whoever was laid here, and the ash they have lain in: cold greys, greyer by torchlight than the floor; a gaunt face far
   back in a hood, and in it two coals (`eyes`, below) that are seen before the rest of them is */
const ASH = { hollow: 0xff6a1e, hollowK: 1, gaunt: 0x59606a, skin: 0x59606a, skull: true, hairStyle: 'bald', leather: 0x2b2f36, boots: 0x2b2f36, glove: 0x59606a };
const LOOKS = [
  { ...ASH, hood: 0x3c424b, tunic: 0x424852, armour: 0x525963, sleeve: 0x3d434c, trousers: 0x343941, trim: 0x6a6f74, pauldron: 0x666d77, bracer: 0x4a505a, greaves: 0x555c66 },
  { ...ASH, hood: 0x474d57, tunic: 0x4c525c, armour: 0x444a54, sleeve: 0x434953, trousers: 0x373c45, trim: 0x5d6268, tatters: 0x3f454e, skirt: 'long' },
  { ...ASH, hood: 0x353a43, tunic: 0x3b4049, armour: 0x5f6670, sleeve: 0x474d57, trousers: 0x343941, trim: 0x70757a, pauldron: 0x6f7680, bracer: 0x565d67, gauntlet: 0x626973, mantle: 0x3f454e },
];
/* ---------------- the heap one of them is, lying ---------------- */
let heapG = null, coreG = null; const coreM = new THREE.MeshBasicMaterial({ color: 0x000000, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
function heapOf(room) {
  if (!heapG) {
    const dome = (seed, w, d, h, n = 18, m = 6) => { const M = new Mesher(seed), P = []; for (let j = 0; j <= m; j++) { const r = 1 - j / m; P.push(Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832, k = r * (1 + (0.1 * Math.sin(a * 3 + seed + r * 2) + 0.05 * Math.sin(a * 5 + 1)) * r); return [Math.cos(a) * w * k, h * (1 - r * r) * (1 + 0.16 * Math.sin(a * 2 + j * 1.3) * r) - 0.05, Math.sin(a) * d * k]; })); } M.ink(0x97948f, SURF.plain, 0.07); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; M.quad(P[j][k], P[j][i], P[j + 1][i], P[j + 1][k], j ? 1 : 0.7, j ? 1 : 0.7, 1, 1); } return M; };
    const M = dome(3, 0.78, 0.52, 0.34); M.ink(0x57544f, SURF.plain, 0.06).box(0.34, 0.2, 0.08, 0.13, 0.09, 0.1, 0.6).box(-0.3, 0.2, -0.05, 0.05, 0.16, 0.03, 0.9); M.ink(0xa49c86, SURF.plain, 0.08).log(-0.1, 0.24, 0.3, 0.025, 0.2, 5, 0.7).log(0.25, 0.14, -0.38, 0.022, 0.18, 5, 2.2);
    heapG = M.mesh('heap').geometry; heapG.setAttribute('aLamp', new THREE.BufferAttribute(new Float32Array(heapG.attributes.position.count * 2).fill(0.12), 2));
    /* what glows in it: coals, thick at its heart and few at its foot */
    const p = []; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.72 * (i / 46) ** 0.8, w = 0.016 + 0.02 * Math.abs(Math.sin(i * 5.3)) * (1.2 - r), q = (u, v) => { const x = Math.cos(a) * r + u * w, z = Math.sin(a) * r + v * w; return [x * 0.78, 0.34 * (1 - x * x - z * z) + 0.0, z * 0.52]; }, A = q(-1.6, -0.5), B = q(0.6, -1), C = q(1.5, 0.7), D = q(-0.7, 1); p.push(...A, ...B, ...C, ...A, ...C, ...D); } coreG = new THREE.BufferGeometry(); coreG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); coreM.side = THREE.DoubleSide;
  }
  const g = new THREE.Group(), m = new THREE.Mesh(heapG, stone(room)), c = new THREE.Mesh(coreG, coreM.clone()); m.receiveShadow = true; g.add(m, c); g.core = c.material; g.name = ID + ':heap'; return g;
}
/* ---------------- one of the dead ---------------- */
function rouse(f, room, row, i) {
  const proto = Object.getPrototypeOf(f), paid = 'embers:paid:' + f.id, R = f.ember = { up: () => heap(), room, row, at: -1, still: false, falls: flag(paid) ? 1 : 0, heap: null, seen: false, reeled: isLit(room) };
  const teach = () => { f.practice = RISE.teach[Math.min(R.falls, RISE.teach.length - 1)]; }; teach();
  R.wake = (at) => { f.update = R.update; f.gone = false; f.sink = 0; f.u = Math.min(f.u, 1.5); R.at = at; R.still = false; R.reeled = false; if (at >= RISE.lie) heap(); };   /* the dark has come back to it */
  const heap = () => { if (!R.heap) { R.heap = heapOf(room); G.scene.add(R.heap); } R.heap.visible = true; R.heap.position.set(f.pos.x, f.pos.y, f.pos.z); R.heap.rotation.y = f.yaw + 1; return R.heap; };
  const lie = () => { f.dead = true; f.mode = 'dead'; f.act = null; f.hp = 0; f.block = false; };
  if (row.heap && !isLit(room)) { lie(); R.at = RISE.lie; R.still = true; }
  let coals = null; f.rig.bones.head.traverse((o) => { if (o.isMesh && o.material && o.material.isMeshBasicMaterial) coals = o; });
  /* (one mesh holds both; each is made a little larger about its own middle) */
  const at = [new V3(), new V3()]; if (coals) { const P = coals.geometry.attributes.position, n = P.count / 2; for (let e = 0; e < 2; e++) { for (let v = 0; v < n; v++) at[e].add(_b.fromBufferAttribute(P, e * n + v)); at[e].divideScalar(n); for (let v = 0; v < n; v++) { _b.fromBufferAttribute(P, e * n + v).sub(at[e]).multiplyScalar(1.7).add(at[e]); P.setXYZ(e * n + v, _b.x, _b.y, _b.z); } } }
  /* how bright its eyes are: dull while it knows of nobody, brighter as it rises, bright while it fights. Each has a small glow about it, so that they can be counted across the hall */
  const eyes = (k) => {
    if (!coals) return; coals.material.color.setRGB(3.4 * k, 1.0 * k, 0.2 * k); if (!f.rig.root.visible || k < 0.05) return; coals.updateWorldMatrix(true, false);
    for (const c of at) { _b.copy(c).applyMatrix4(coals.matrixWorld); G.fx.glow.emit(_b.x + f.fx * 0.02, _b.y, _b.z + f.fz * 0.02, f.vel.x, 0, f.vel.z, 0.05, 0.05 + 0.02 * k, 0.9 * k, 0.24 * k, 0.04 * k, 0.5, 0, 0); }
  };
  f.aggro = (quiet, hand) => proto.aggro.call(f, true, hand);   /* no shout: each is woken by you, so there is a first and then a second */
  f.onDie = (from, kx, kz) => {
    const first = !flag(paid), stays = isLit(room);
    if (first) { setFlag(paid); f.unique = stays; proto.onDie.call(f, from, kx, kz); }   /* all it will ever pay */
    else { f.release(); lie(); f.u = 0; f.deadT = 0; f.fallDir = f.fx * kx + f.fz * kz < 0 ? 1 : -1; f.vel.x = kx * 2.5; f.vel.z = kz * 2.5; Shots.back(f); say('undead_groan', f.pos); if (stays) S.w.dead[f.id] = true; if (G.player.target === f) G.player.target = null; }
    R.falls++; teach(); if (!stays) { R.at = 0; R.still = false; }
  };
  /* one that throws (`throws`): the wraith's ember, from where it stands; it keeps its post */
  if (row.throws) { f.k = { ...f.k, ranged: { ring: 10, far: 30, shy: 0 }, tellAt: 'hand', hurry: 0 }; f.moves = [{ ...MOVES.wr_ember, range: 24, minRange: 0 }]; f.heavies = false; f.posted = true; }
  f.update = (dt) => {
    proto.update.call(f, dt); if (!f.dead) { if (f.calm > 0) { f.calm -= dt; f.cool = Math.max(f.cool, 0.2); } eyes((f.ai === 'fight' ? 1 : 0.42) * (0.88 + 0.12 * Math.sin(G.t * 3.1 + i * 2))); return; }
    if (R.at < 0) { eyes(0); return; } if (f.deadT > 2) f.deadT = 2;
    const was = R.at, p = G.player, near = Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z);
    if (R.still) { if (near < row.heap && G.zone === ID && !p.dead) { R.still = false; R.at = RISE.stir; say('ash_stir', f.pos); } }
    else R.at += dt;
    if (was < RISE.up && R.at >= RISE.up && (near < RISE.foot || (G.ally && !G.ally.dead && G.ally.dist(f) < RISE.foot))) R.at = was;   /* not under your feet: it waits until you are off it */
    const u = R.at, up = Math.min(1, Math.max(0, (u - RISE.up) / (RISE.stand - RISE.up))), glow = Math.max(0, Math.min(1, (u - RISE.stir) / (RISE.up - RISE.stir)));
    if (was < RISE.stir && u >= RISE.stir) say('ash_stir', f.pos); if (was < RISE.up && u >= RISE.up) say('ash_rise', f.pos);
    if (was < RISE.lie * 0.75 && u >= RISE.lie * 0.75) { say('ash_fall', f.pos); for (let k = 0; k < 26; k++) G.fx.soft.emit(f.pos.x + rnd(0.6), f.pos.y + 0.15 + Math.random() * 0.4, f.pos.z + rnd(0.5), rnd(0.5), Math.random() * 0.7, rnd(0.5), 1 + Math.random() * 1.2, 0.3, 0.42, 0.41, 0.4, 0.4, 0.25, 1.2, 0.35); }
    if (u >= RISE.lie * 0.6) { const h = heap(), k = Math.min(1, (u - RISE.lie * 0.6) / (RISE.lie * 0.4)) * (1 - 0.75 * up); h.scale.set(0.6 + 0.4 * k, Math.max(0.05, k) * (1 + 0.1 * glow * Math.sin(u * 9)), 0.6 + 0.4 * k); const b = glow * (1 - 0.6 * up) * (0.75 + 0.25 * Math.sin(u * 7.3)) + 0.05 * (0.7 + 0.3 * Math.sin(G.t * 1.7 + i)); h.core.color.setRGB(2.6 * b, 0.85 * b, 0.16 * b);
      if (glow > 0 && Math.random() < dt * 26 * glow) G.fx.glow.emit(f.pos.x + rnd(0.5), f.pos.y + 0.2, f.pos.z + rnd(0.4), rnd(0.25), 0.5 + Math.random() * 0.9, rnd(0.25), 0.9 + Math.random() * 0.8, 0.045, 2.6, 1.0, 0.25, 0.9, -0.3, 0.5);
      if (glow > 0 && Math.random() < dt * 20) G.fx.glow.emit(f.pos.x + rnd(0.1), f.pos.y + 0.3, f.pos.z + rnd(0.08), 0, 0.1, 0, 0.35, 0.55 + 0.35 * glow, 0.9 * b, 0.28 * b, 0.05 * b, 0.5, 0, 0);
      if (glow > 0 && Math.random() < dt * 14) G.fx.soft.emit(f.pos.x + rnd(0.6), f.pos.y + 0.1, f.pos.z + rnd(0.5), rnd(0.3), 0.3 + 0.8 * up, rnd(0.3), 1.4, 0.24, 0.4, 0.39, 0.38, 0.3, 0.3, 1, 0.4); }
    f.rig.root.visible = f.rig.root.visible && (u < RISE.lie || u >= RISE.up);
    eyes(u < RISE.lie ? 0.5 * (1 - u / RISE.lie) : up > 0 ? 0.15 + 1.1 * up : 0);
    if (u >= RISE.stand) { if (!warned) { warned = true; G.emit('note', 'They rise again until the fire in this room is lit.'); } f.dead = false; f.mode = 'move'; f.hp = f.hpMax; f.post = 0; f.sink = 0; f.deadT = 0; f.u = 0; f.act = null; f.ai = 'idle'; f.woke = true; f.vel.set(0, 0, 0); f.notice = 0; f.lost = null; f.off = false; f.calm = RISE.calm; f.cool = RISE.calm; R.at = -1; R.heap.visible = false; f.rig.root.visible = true; if (near < 14 && !p.dead) f.aggro(true); f.calm = f.cool = RISE.calm; G.emit('risen', f); }
  };
  R.update = f.update;
  f.pose = (dt, tg) => {
    if (!f.dead || R.at < 0 || R.at < RISE.lie) return proto.pose.call(f, dt, tg);
    if (R.at < RISE.up) return;   /* a heap has no body to move */
    /* rising: up out of the ash on one knee, then to its feet. `dead` still, so nothing can strike it and it strikes nothing */
    const k = (R.at - RISE.up) / (RISE.stand - RISE.up); if (f.anim.rag) { f.anim.rag = null; f.anim.lastMode = null; f.anim.started = false; }
    f.yaw = Math.atan2(-(G.player.pos.x - f.pos.x), -(G.player.pos.z - f.pos.z)); f.dead = false; f.mode = k < 0.72 ? 'stagger' : 'move'; f.sink = 1.15 * (1 - Math.min(1, k / 0.7)) ** 1.5; proto.pose.call(f, dt, null); f.dead = true; f.mode = 'dead';
  };
  f.dispose = () => { if (R.heap) { G.scene.remove(R.heap); R.heap.traverse((o) => { if (o.isMesh && o.material !== room.mat) o.material.dispose(); }); R.heap = null; } proto.dispose.call(f); };
}
const mine = (room) => G.foes.filter((f) => f.ember && f.ember.room === room);

/* ---------------- the hearths ---------------- */
const Fires = {};   /* a room's fire as the effects have it, while it burns */
function burn(room) {
  if (room.flames) room.flames.visible = isLit(room); const h = room.hearth, on = isLit(room);
  if (on && !Fires[room.id]) { G.fx.fires.push(Fires[room.id] = { x: h.x, y: h.y + 0.15, z: h.z, r: h.r * 1.15, zone: ID, amber: false }); }
  if (!on && Fires[room.id]) { const i = G.fx.fires.indexOf(Fires[room.id]); if (i >= 0) G.fx.fires.splice(i, 1); delete Fires[room.id]; }
}
/* the room's light as the world has it, with nothing seen to happen (a load, a new game) */
const full = (room) => room.hearth.reach || 1e3;
function settle(room) { if (!room.hearth) return; room.ebb = false; room.front = isLit(room) ? full(room) : -1; room.u.uFront.value = room.front; room.u.uBand.value = 0; burn(room); }
export function light(room) {
  if (!room.hearth || isLit(room)) return false;
  if (room.ebb) (room.dead || []).forEach((d, i) => { const f = G.foes.find((q) => q.id === deadId(room, i)); if (!f || (f.dead && f.ember.at < 0)) S.w.dead[deadId(room, i)] = true; });   /* lit again before the dark had come to those already laid: they stay laid */
  setFlag(flagOf(room)); burn(room); room.front = room.ebb ? Math.max(room.front, 0.01) : 0.01; room.ebb = false; room.u.uBand.value = 1; say('hearth_take', _a.set(room.hearth.x, room.hearth.y, room.hearth.z)); G.fx.burst(_a, [2.8, 1.1, 0.25], 26, 3, 0.1); G.cam.shake(0.12);
  for (const f of mine(room)) f.ember.reeled = false; G.emit('hearth', room.id); G.emit('save'); return true;
}
/* a hearth put out. The world has it at once (the flag, and that its dead are not laid for good), so a save made while the light
   is still going is of a cold room; what is seen follows. One that always burns is never put out */
export function douse(room) {
  if (!room.hearth || room.hearth.always || !isLit(room)) return false;
  const h = room.hearth, b = room.box; setFlag(flagOf(room), false); (room.dead || []).forEach((d, i) => { delete S.w.dead[deadId(room, i)]; });
  room.front = Math.min(room.front, full(room), 3 + Math.max(...[b[0], b[1]].flatMap((x) => [b[2], b[3]].map((z) => Math.hypot(x - h.x, z - h.z))))); room.ebb = true; room.u.uBand.value = 1; room.dim = new Set(); burn(room);
  say('hearth_out', _a.set(h.x, h.y, h.z)); for (let i = 0; i < 30; i++) G.fx.soft.emit(h.x + rnd(h.r), h.y + 0.2, h.z + rnd(h.r), rnd(0.6), 0.6 + Math.random() * 1.1, rnd(0.6), 2 + Math.random() * 1.6, 0.3, 0.34, 0.32, 0.3, 0.45, 0, 0.7, 0.4);
  G.emit('hearthOut', room.id); G.emit('save'); return true;
}
/* the dark come back over one of a room's dead */
function darken(room, i) {
  const id = deadId(room, i), f = G.foes.find((q) => q.id === id);
  if (!f) { const o = Embers.rows().find((q) => q.id === id), n = new Foe(o); G.foes.push(n); G.actors.push(n); rouse(n, room, { ...room.dead[i], heap: 0 }, i); n.dead = true; n.mode = 'dead'; n.hp = 0; n.ember.wake(RISE.lie); return; }   /* laid on another day, or gone into the floor since */
  f.unique = false; if (!f.dead) f.ember.reeled = false; else if (f.ember.at < 0) f.ember.wake(f.sink > 0.05 ? RISE.lie : 0); else if (f.ember.still) f.ember.wake(RISE.lie);
}
let warned = false;   /* (once a visit to the page: the rule, told as it is first seen; Session 3762) */
const torch = { zone: ID, k: 1, gut: 0, out: false, lx: 0, lz: 0, seen: -9, was: false, low: 1 }, held = () => S.c.equip.shield === 'torch', carries = () => !!count('torch');
function relight(at) { if (at && at.x !== undefined) { G.player.yaw = Math.atan2(-(at.x - G.player.pos.x), -(at.z - G.player.pos.z)); reach((P, k) => { P.lw = 1; P.lh.x += 0.16 * k; P.lh.y -= 0.12 * k; P.lh.z -= 0.36 * k; P.lean += 0.26 * k; P.twist -= 0.2 * k; }); } if (!held()) equip('torch'); torch.out = false; torch.gut = 0; torch.k = 1; say('torch_light', G.player.pos); }
/* the torch held to a hearth: for as long as the key is, standing, and a blow that is felt breaks it. Nothing is kept of a try */
let take = null;
/* the torch is put to the bowl and seen to be: the body goes up to it and bends, the fist is at the rim (Session 3659) */
const hold = (P) => { if (!take) return; const h = take.room.hearth, p = G.player, e = Math.min(1, take.t / 0.25), y = Math.min(1.35, Math.max(0.55, h.y - p.pos.y - 0.06)); P.lw = 1; P.lh.set(-0.34 + 0.24 * e, 1.3 + (y - 1.3) * e, -0.3 - 0.3 * e + 0.015 * Math.sin(G.t * 5)); P.lean = 0.34 * e; P.crouch = 0.12 * e; P.head = -0.15 * e; P.twist = -0.22 * e; };
function letGo() { if (take && G.player.pose === hold) G.player.pose = null; if (take && take.fire) { const i = G.fx.fires.indexOf(take.fire); if (i >= 0) G.fx.fires.splice(i, 1); } take = null; }

export const Embers = {
  torch, light, douse, isLit,
  rows: () => rooms().flatMap((r) => (r.dead || []).map((d, i) => ({ id: deadId(r, i), kind: 'dead', zone: ID, x: d.x, z: d.z, yaw: d.yaw, y: d.y ?? 0, sight: d.sight, hp: d.hp ?? E.dead.hp, power: d.power ?? E.dead.power, look: LOOKS[i % LOOKS.length], glow: 0.35, band: 'embers:' + r.id + ':' + i }))),
  spots() {
    const out = []; for (const r of rooms()) if (r.hearth) {
      const h = r.hearth, at = { x: h.x, z: h.z, y: h.foot ?? ground(h.x - h.r - 0.8, h.z), r: h.r + 1.35, door: true };
      if (!h.always) out.push({ ...at, id: 'embers:light:' + r.id, label: 'Hold to light the fire', when: () => !isLit(r) && !take && carries() && !torch.out, act: () => { if (!held()) equip('torch'); take = { room: r, t: 0, x: G.player.pos.x, z: G.player.pos.z, said: -1, fire: null }; } });
      out.push({ ...at, id: 'embers:torch:' + r.id, label: 'Light your torch', when: () => isLit(r) && carries() && torch.out, act: () => relight(h) });
    }
    const s = E.fire.stand; out.push({ x: s.x, z: s.z, y: 0, r: 1.9, door: true, id: 'embers:stand', label: 'Take a torch', when: () => !carries() || !held() || torch.out, act: () => { if (!carries()) give('torch', 1); relight(s); } });
    return out;
  },
  raise(g) { void g; G.rooms[ID].wake = E.fire.wake; for (const r of rooms()) settle(r); },
  heard(p) {
    let e = 0, w = 0; for (const r of rooms()) if (isLit(r)) e = Math.max(e, 1 - Math.hypot(p.pos.x - r.hearth.x, p.pos.y - r.hearth.y, p.pos.z - r.hearth.z) / 26);
    for (const q of PIECES) { for (const d of q.draughts || []) if (level(d, p)) w = Math.max(w, 0.8 * (1 - Math.hypot(p.pos.x - d.x, p.pos.z - d.z - d.hz) / 13)); } if (G.scene) { const s = E.shut; w = Math.max(w, 1 - Math.hypot(p.pos.x - s.x0, p.pos.z) / 15); }
    return { embers: Math.max(0, e) ** 1.4, shutwind: Math.max(0, w), cave: 0.45 };
  },
  tick(p, dt, room) {
    const T = torch; if (G.t - T.seen > 0.6) { T.out = false; T.gut = 0; letGo(); } T.seen = G.t; G.torch = T;
    const inHand = !!p.anim.torch, burning = inHand && !T.out; room.fill = burning ? 0.1 : 0.26;
    /* held under a low arch its light is close over it, and burned the stone there white: it is held down as the roof comes near */
    { const over = p.anim.flame(_a) ? roof(_a.x, _a.z) - _a.y - 0.45 : 9, w = Math.min(1, Math.max(0.07, (over / 2.6) ** 2)); T.low += (w - T.low) * Math.min(1, dt * 8); }
    /* the air */
    let air = 0, drip = 0, to = null; for (const q of PIECES) { for (const d of q.draughts || []) { if (!level(d, p)) continue; const a = Math.abs(p.pos.x - d.x) / d.hx, b = Math.abs(p.pos.z - d.z) / d.hz; if (a < 1 && b < 1) { air = Math.min(1, 4 * (1 - Math.max(a, b))); to = d.to; } } for (const d of q.drips || []) if (level(d, p) && Math.hypot(p.pos.x - d.x, p.pos.z - d.z) < d.r) drip = Math.max(drip, d.k ?? 1); }
    const sp = Math.hypot(p.vel.x, p.vel.z), blown = burning && ((air > 0 && sp > FLAME.pace) || drip);
    if (blown) { if (!T.was) say('torch_gutter', p.pos); T.gut += dt * (drip || Math.max(1, sp / 4.9)); } else T.gut = Math.max(0, T.gut - dt * FLAME.mend); T.was = blown;
    if (T.gut >= FLAME.gutter && burning) { T.out = true; T.gut = 0; say('torch_out', p.pos); if (p.anim.flame(_a)) for (let i = 0; i < 14; i++) G.fx.soft.emit(_a.x + rnd(0.05), _a.y, _a.z + rnd(0.05), rnd(0.2), 0.5 + Math.random() * 0.6, rnd(0.2), 1.6, 0.14, 0.5, 0.5, 0.5, 0.45, -0.05, 0.6, 0.4); G.emit('torchOut'); }
    const g = T.gut / FLAME.gutter, want = T.out ? 0 : 1 - 0.68 * g - (g > 0.02 ? 0.22 * Math.abs(Math.sin(G.t * 17) * Math.sin(G.t * 7.1)) : 0); T.k += (want - T.k) * Math.min(1, dt * 14);
    const ln = to ? air * (0.7 + 0.3 * Math.sin(G.t * 5) + 1.2 * g) : 0; T.lx = (to ? to[0] : 0) * ln - p.vel.x * 0.12; T.lz = (to ? to[1] : 0) * ln - p.vel.z * 0.12;
    for (const q of PIECES) for (const d of q.draughts || []) if (level(d, p) && Math.random() < dt * 9) { const x = d.x + rnd(d.hx * 0.8), z = d.z - d.hz * 0.6 + Math.random() * d.hz; G.fx.soft.emit(x, ground(x, z) + 0.25 + Math.random() * 1.1, z, (d.x - x) * 0.35 + d.to[0] * 0.6, rnd(0.08), d.to[1] * 1.5, 1.5, 0.05, 0.62, 0.6, 0.57, 0.4, 0, 0.1, 0); }
    /* the hearths */
    for (const r of rooms()) {
      const h = r.hearth; if (!h) continue; const on = isLit(r); if (!r.ebb && on !== r.front >= 0) settle(r);
      if (r.ebb) {
        r.front -= dt * HEARTH.ebb; (r.dead || []).forEach((d, i) => { if (r.dim.has(i)) return; const f = G.foes.find((q) => q.id === deadId(r, i)), at = f ? f.pos : d; if (r.front <= 0 || lightOver(r, at.x, at.z) < 0.4) { r.dim.add(i); darken(r, i); } });
        if (r.front <= 0) settle(r); else r.u.uFront.value = r.front;
      }
      if (!on) {
        if (Math.random() < dt * 5) G.fx.glow.emit(h.x + rnd(h.r * 0.5), h.y + 0.06, h.z + rnd(h.r * 0.5), 0, 0.05, 0, 0.8, 0.13 + 0.07 * Math.random(), 1.5, 0.5, 0.1, 0.8, 0, 0);   /* a coal in it, not quite dead: what draws the eye down the hall */
        const br = Math.sin(G.t * 1.3) + 0.8 * Math.sin(G.t * 2.9 + 1) + 0.5 * Math.sin(G.t * 0.47);   /* its smoke: a thread that the draught breaks, and leans toward where the air goes */
        if (br > -0.35 && Math.random() < dt * 13) G.fx.soft.emit(h.x + rnd(0.05), h.y + 0.1, h.z + rnd(0.05), -0.07 + rnd(0.05), 0.55 + Math.random() * 0.25, 0.1 + 0.12 * br + rnd(0.05), 2.4 + Math.random() * 1.4, 0.09 + 0.05 * Math.random(), 0.34, 0.315, 0.29, 0.2, -0.01, 0.15, 0.13);
        for (const b of G.fx.bolts) if (b.p.distanceTo(_a.set(h.x, h.y + 0.2, h.z)) < 1.35) { light(r); break; }
        const a = p.act; if (p.wordPart > 0 && a && !a.def.noHit && a.def.hit && !a.def.shot && a.t >= a.def.hit[0] && a.t <= a.def.hit[1] + 0.05) { const dx = h.x - p.pos.x, dz = h.z - p.pos.z, d = Math.hypot(dx, dz); if (d < 2.1 && (dx * p.fx + dz * p.fz) / d > 0.6) light(r); }
      } else if (r.front < full(r)) {
        r.front += dt * HEARTH.run; r.u.uFront.value = r.front; if (r.front > Math.min(46, full(r))) r.front = r.u.uFront.value = full(r);
      } else if (r.u.uBand.value > 0) { r.u.uBand.value = Math.max(0, r.u.uBand.value - dt);
      }
      if (on) for (const f of mine(r)) { const e = f.ember; if (e.reeled || (r.front < full(r) && lightOver(r, f.pos.x, f.pos.z) < 0.4)) continue; e.reeled = true; if (f.dead) { if (e.at >= 0) { S.w.dead[f.id] = true; e.at = e.at >= RISE.up || e.at < RISE.lie ? RISE.lie : e.at; e.still = true; e.up().scale.setScalar(1); stay(f); } } else { f.release(); f.onStagger(RISE.reel); f.unique = true; } }
    }
    /* holding a torch to one */
    if (take) {
      const h = take.room.hearth, moved = Math.hypot(p.pos.x - take.x, p.pos.z - take.z);
      if (p.dead || p.mode !== 'move' || p.act || T.out || moved > HEARTH.stir || isLit(take.room) || !Input.down('interact')) { if (take.t > 0.25 && !isLit(take.room)) say('torch_out', _a.set(h.x, h.y, h.z), 0.5); letGo(); }
      else {
        take.t += dt; const long = h.take || HEARTH.take /* (one long cold takes longer: a hearth's own `take`; Session 3659) */, k = take.t / long, near = Math.hypot(h.x - p.pos.x, h.z - p.pos.z), step = Math.min(Math.max(0, near - h.r - 0.62), dt * 2.6); p.pos.x += (h.x - p.pos.x) / near * step; p.pos.z += (h.z - p.pos.z) / near * step; take.x = p.pos.x; take.z = p.pos.z; p.pose = hold; G.held = { label: 'Hold to light the fire', k: Math.min(1, k), t: G.t }; p.yaw = Math.atan2(-(h.x - p.pos.x), -(h.z - p.pos.z)); const beat = Math.floor(take.t / 0.5); if (beat > take.said) { take.said = beat; say('hearth_catch', _a.set(h.x, h.y, h.z), 0.45 + 0.4 * k); }
        if (!take.fire) G.fx.fires.push(take.fire = { x: h.x, y: h.y + 0.1, z: h.z, r: 0.12, dim: 0.05, zone: ID }); take.fire.r = 0.12 + 0.45 * k; take.fire.dim = 0.05 + 0.5 * k * k;
        for (let n = 0; n < 2; n++) if (Math.random() < dt * (15 + 45 * k)) G.fx.glow.emit(h.x + rnd(h.r * (0.2 + 0.7 * k)), h.y + 0.08, h.z + rnd(h.r * (0.2 + 0.7 * k)), rnd(0.15), 0.25 + 0.6 * k, rnd(0.15), 0.5, 0.12 + 0.3 * k, 2.6, 0.9, 0.18, 0.8, -0.4, 0.5, -0.2);
        if (take.t >= long) { const r = take.room; letGo(); light(r); }
      }
    }
  },
};
/* one that lay as the light came: ash, for good. Its heap stays while you are here */
function stay(f) { const e = f.ember; f.update = () => { f.rig.root.visible = false; if (e.heap) e.heap.core.color.setRGB(0, 0, 0); }; }

G.on('foes', () => { for (const f of G.foes) { if (f.zone !== ID || f.ember) continue; for (const r of rooms()) (r.dead || []).forEach((d, i) => { if (deadId(r, i) === f.id) rouse(f, r, d, i); }); } });
outfit((lit, rooms = []) => { for (const id of rooms) { setFlag(flagOf(ROOMSOF[id])); (ROOMSOF[id].dead || []).forEach((d, i) => { S.w.dead[deadId(ROOMSOF[id], i)] = true; }); } for (const id of ['torch', 'hunting_bow', 'old_staff']) if (!count(id)) give(id, 1, true); give('arrow', 30, true); if (lit && !held()) equip('torch'); });
