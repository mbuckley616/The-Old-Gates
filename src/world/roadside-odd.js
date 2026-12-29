/* global THREE */
// Three of the six met on the open roads by walking (Session 3900; world/roadside.js; Michael, 28 Dec 2026: "a mixture of fun and lighthearted encounters with some
// mysterious, ominous, or contemplative ones"). The other three are roadside-snail.js and roadside-quiet.js.
//   the game     in the meadow by Ashenmoor three children play at the Old Gate: a hoop between two poles is the gate, and whoever has the bucket on is the Warden. Come
//                near with your weapon away and they look you up and down. You are bigger. Put the bucket on and they have at you with sticks until you fall down dead
//   the bells    a cord with small bells and rags along the wood road. After dark they ring one after another, as if somebody walked along it with a hand out. There is
//                nobody. It comes up to you: stand still and it stops beside you, and then goes on its way. Move, and it goes where you go.
//                Touch the cord, at any hour, and one other bell answers, and goes on answering until you come to it. Touch that one and another does, further on, and the notes
//                begin to be a tune. The last hangs by itself among the trees, over something that was left there (Session 3998). What it is, is said nowhere, nor to be said
//   the owl      an eagle owl on an old milepost on the heath, from dusk. It takes no notice of you at all. It is looking at whoever is looking at you: its head comes
//                round after the view, all the way. Look it in the eye and hold it
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { take, fling } from '../actors/taken.js';
import { angDelta, damp, dampAngle, lerp, rng, sat, smooth, TAU } from '../core/util.js';
import { SURF } from './kit.js';
import { near, night, road, stretch } from './roadside.js';
import { Wayfarer } from './roadside-person.js';
import { S } from '../game/state.js';
import { eagleOwl } from '../actors/eagleowl.js';
import { smoothSkin } from './roadside-snail.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), _v = v3(), _w = v3();

/* ---- the game */
export const GAME = { at: [-72, 72], yaw: 2.5, from: 8, to: 18.7, sees: 9.5, leaves: 24, reach: 1.45, every: 0.95, lies: 7 };
const KIDS = [
  { id: 'wat', look: { skin: 0xcf9f7c, hair: 0x6a4424, hairStyle: 'short', tunic: 0x6f7f4a, sleeve: 0x6f7f4a, trousers: 0x4a3c2a, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x4c5832, headScale: 1.3, child: 9, kid: 1, bulk: 0.88, shoulders: 0.84, skirt: 'tunic' }, scale: 0.68 },
  { id: 'min', she: true, look: { woman: true, skin: 0xd8ac8a, hair: 0x9a4f22, hairStyle: 'tail', tunic: 0xb04a38, sleeve: 0xcfc3a6, trousers: 0x3c3630, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x7c3226, headScale: 1.32, child: 8, kid: 0, bulk: 0.86, shoulders: 0.82, skirt: 'tunic' }, scale: 0.63 },
  { id: 'dob', look: { skin: 0xb98662, hair: 0x2a1e16, hairStyle: 'short', tunic: 0x4a6a88, sleeve: 0x4a6a88, trousers: 0x5a4a34, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x33495e, headScale: 1.36, child: 6, kid: 2, bulk: 0.9, shoulders: 0.82, skirt: 'tunic' }, scale: 0.55 },
];
road({ id: 'game', region: 'vale', at: GAME.at, far: 110, build(K) {
  const [gx, gz] = GAME.at, c = Math.cos(GAME.yaw), s = Math.sin(GAME.yaw), out = (r, f) => [gx + r * c - f * s, gz - r * s - f * c], gy = K.y(gx, gz), M = K.M(41);   /* f: before their gate, r: to its right */
  /* their gate: two crooked poles, a cask's hoop tied between them, and marks scratched on a board, which is the script */
  for (const k of [-1, 1]) { const [x, z] = out(k * 0.8, 0), y = K.y(x, z); M.at(x, y, z, GAME.yaw).ink(0x6e5638, SURF.wood, 0.12).box(0, 0.8, 0, 0.032, 1.0, 0.032, k * 0.06).box(k * 0.035, 1.92, 0, 0.026, 0.2, 0.026); K.Z.circle(x, z, 0.06, y - 1, y + 2.1); }
  M.at(gx, gy, gz, GAME.yaw); const N = 18, P = (a, r, z) => [Math.cos(a) * r, 1.16 + Math.sin(a) * r, z];
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; M.ink(0x4d4a46, SURF.plain, 0.05).quad(P(a, 0.72, 0.03), P(b, 0.72, 0.03), P(b, 0.72, -0.03), P(a, 0.72, -0.03)).quad(P(b, 0.7, 0.03), P(a, 0.7, 0.03), P(a, 0.7, -0.03), P(b, 0.7, -0.03), 0.7, 0.7, 0.7, 0.7); for (const [z, f] of [[-0.03, 1], [0.03, 0]]) { const q = [P(a, 0.7, z), P(b, 0.7, z), P(b, 0.72, z), P(a, 0.72, z)]; if (f) q.reverse(); M.quad(...q); } }
  for (const [x, h] of [[-0.74, 1.16], [0.74, 1.16]]) { M.ink(0xb7a67c, SURF.cloth).box(x * 1.01, h, 0, 0.055, 0.045, 0.05); }
  M.ink(0x83684a, SURF.wood).box(0, 2.0, 0, 0.92, 0.1, 0.02); M.ink(0xe4ddca, SURF.plain, 0.03); for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.18, a = (i * 7) % 4; M.box(x, 2.0, -0.023, 0.009, 0.06, 0.004); if (a & 1) M.box(x + 0.035, 2.03, -0.023, 0.035, 0.009, 0.004); if (a & 2) M.box(x - 0.03, 1.97, -0.023, 0.03, 0.009, 0.004); }
  /* a heap of what they brought: a coat, an apple and the dog's rope with no dog */
  { const [x, z] = out(2.5, -1.2), y = K.y(x, z); M.at(x, y, z, 0.7).ink(0x7a4a3c, SURF.cloth).box(0, 0.05, 0, 0.3, 0.08, 0.22).box(0.12, 0.14, 0.03, 0.16, 0.05, 0.15, 0.5).ink(0xb8a06a, SURF.cloth).box(-0.05, 0.21, 0.02, 0.09, 0.05, 0.07, 0.3).ink(0xa83a26, SURF.plain).drum(-0.03, 0.26, 0.02, 0.03, 0.036, 0.055, 7); }
  K.still(M);
  /* the bucket, about its own mouth's middle, bottom up: two holes knocked in it to see by */
  const B = K.M(42); B.at(0, 0, 0); { const n = 10, R = (i, r, h, z = 0) => [Math.cos(i / n * TAU + TAU / n / 2) * r, h, Math.sin(i / n * TAU + TAU / n / 2) * r + z]; for (let i = 0; i < n; i++) { B.ink(i % 2 ? 0x8a6a42 : 0x7a5c38, SURF.wood, 0.08); B.quad(R(i + 1, 0.185, 0), R(i, 0.185, 0), R(i, 0.15, 0.33), R(i + 1, 0.15, 0.33)); B.quad(R(i, 0.17, 0), R(i + 1, 0.17, 0), R(i + 1, 0.138, 0.31), R(i, 0.138, 0.31), 0.4, 0.4, 0.4, 0.4); B.tri(R(i, 0.15, 0.32), [0, 0.32, 0], R(i + 1, 0.15, 0.32)); B.tri(R(i + 1, 0.138, 0.31), [0, 0.31, 0], R(i, 0.138, 0.31)); for (const h of [0.05, 0.25]) { const r = 0.187 - h * 0.106; B.ink(0x3c3e42, SURF.plain, 0.04).quad(R(i + 1, r, h), R(i, r, h), R(i, r - 0.002, h + 0.035), R(i + 1, r - 0.002, h + 0.035)); } }
    B.ink(0x0b0908, SURF.plain, 0); for (const x of [-0.055, 0.055]) B.box(x, 0.165, -0.163, 0.026, 0.017, 0.008); B.ink(0xd8d0bc, SURF.plain, 0.03).box(0, 0.1, -0.17, 0.05, 0.007, 0.004).box(-0.03, 0.115, -0.17, 0.006, 0.02, 0.004).box(0.03, 0.115, -0.17, 0.006, 0.02, 0.004); }
  const bucket = K.live(B, gx, gy, gz), wore = { on: null };
  const wear = (who, bone, y, k) => { if (wore.on === bone) return; wore.on = bone; bone.add(bucket); bucket.position.set(0, y, 0.005); bucket.rotation.set(0.06, 0, 0); bucket.scale.setScalar(k); };
  const drop = (x, y, z, rx = 0, ry = 0) => { if (wore.on !== K.group) { K.group.add(bucket); wore.on = K.group; bucket.scale.setScalar(1); } bucket.position.set(x, y, z); bucket.rotation.set(rx, ry, 0); };
  /* the sticks: a sword is two of them tied across */
  const stick = (n) => { const S = K.M(43 + n); S.at(0, 0, 0).ink([0x8a7048, 0x75603c, 0x94784a][n], SURF.wood, 0.1).box(0, 0, -0.42, 0.014, 0.014, 0.52); S.box(0, 0, -0.04, 0.1, 0.012, 0.012).ink(0xb7a67c, SURF.cloth).box(0, 0, -0.04, 0.022, 0.02, 0.022); const m = S.mesh('road:stick'); m.matrixAutoUpdate = true; return m; };
  const R = rng('rs:game'), kids = KIDS.map((q, i) => { const [x, z] = out((i - 1) * 1.4, 2 + i * 0.5), w = new Wayfarer(K, q.id, q.look, { scale: q.scale, child: true, she: q.she, x, z, yaw: GAME.yaw, wide: 0.45 }); const st = stick(i); w.anim.b.handR.add(st); st.position.set(0, -0.075, -0.005); w.i = i; w.k = -1; w.hop = 0; w.ph = i * 2.1; w.does = 'chat'; return w; });
  let mode = 'play', t = 0, n = 0, turn = 0, ring0 = 0, spin0 = 0, spin = 0, cool = 0, lay = null, home = true; const st = { get mode() { return mode; }, get hits() { return n; }, kids };
  const go = (m) => { mode = m; t = 0; }, line = (s2) => G.emit('note', s2), mouthOf = (w) => w.anim.b.head.getWorldPosition(_v);
  /* a blow with a stick: `w.k` runs from 0 to 1 over it, and it lands at half */
  const hold = (P) => { P.rw = 1; P.rh.set(0.24, 1.12, -0.3); P.rd.set(0, 0.75, -0.65); };
  const pose = (w) => (P, tt) => {
    if (w.away) { P.rw = P.lw = 1; P.rh.set(0.2, 1.05, -0.2); P.rd.set(0, -0.9, -0.3); P.lh.set(-0.16, 1.1, -0.24); P.lean = 0.1; return; }
    if (w.hop > 0) { const u = Math.abs(Math.sin(tt * 6 + w.ph)); P.rw = P.lw = 1; P.rh.set(0.3, 1.72 + 0.14 * u, -0.05); P.lh.set(-0.3, 1.72 + 0.14 * u, -0.05); P.rd.set(0.2, 0.95, 0); P.head = 0.12; return; }
    if (w.gives) { P.rw = P.lw = 1; P.rh.set(0.17, 1.16, -0.5); P.lh.set(-0.17, 1.16, -0.5); P.rd.set(0.9, 0.1, -0.1); P.head = 0.16; return; }
    if (w.pokes) { const u = 0.5 + 0.5 * Math.sin(tt * 3.1); P.rw = 1; P.rh.set(0.12, 1.0, -0.36 - 0.12 * u); P.rd.set(0, -0.55, -0.85); P.lean = 0.3; P.crouch = 0.12; return; }
    if (w.k >= 0) { const u = w.k, up = smooth(0, 0.34, u) * (1 - smooth(0.36, 0.52, u)), dn = smooth(0.36, 0.5, u) * (1 - smooth(0.7, 1, u)); P.rw = 1; P.rh.set(0.2 - 0.1 * dn, 1.14 + 0.58 * up + 0.04 * dn, -0.3 + 0.2 * up - 0.26 * dn); P.rd.set(0, 0.75 + 0.2 * up - 0.75 * dn, -0.65 + 1.0 * up - 0.35 * dn); P.lean = 0.22 * dn; P.head = 0.1; return; }
    if (w === kids[0] && mode === 'play') { P.rw = P.lw = 1; P.rh.set(0.34, 1.3 + 0.05 * Math.sin(tt * 3), -0.24); P.rd.set(0.35, 0.8, -0.3); P.lh.set(-0.42, 1.42 + 0.06 * Math.sin(tt * 2.3), -0.2); P.lean = 0.12; return; }
    hold(P);
  };
  for (const w of kids) w.pose = pose(w);
  const strikes = (w, tx, tz, reach, hit) => { if (w.k < 0) return; const was = w.k; w.k += w.step / 0.62; if (was < 0.5 && w.k >= 0.5 && Math.hypot(tx - w.pos.x, tz - w.pos.z) < reach) hit(); if (w.k >= 1) w.k = -1; };
  const clack = (w, snd, vol) => K.say(snd, w.pos.x, w.pos.y + 1, w.pos.z, vol);
  /* nobody plays with one who has a blade out, or who swings */
  const rough = (p) => p.armed || !!p.act || p.block, free = (p) => p.mode === 'move' && !p.dead && p.grounded;
  const invite = K.spot({ id: 'bucket', x: gx, z: gz, y: gy, r: 2.7, label: 'Put the bucket on', when: () => mode === 'meet' && kids[0].gives && !rough(G.player), act() { n = 0; turn = 0; spin0 = spin; ring0 = Math.atan2(kids[0].pos.x - G.player.pos.x, kids[0].pos.z - G.player.pos.z); go('fight'); K.say('road_clonk', G.player.pos.x, G.player.pos.y + 1.7, G.player.pos.z, 0.5); } });
  const die = K.spot({ id: 'die', x: gx, z: gz, y: gy, r: 3, label: 'Fall down dead', when: () => mode === 'fight' && n > 0, act() {
    const p = G.player, w = kids.reduce((a, b) => (Math.hypot(a.pos.x - p.pos.x, a.pos.z - p.pos.z) < Math.hypot(b.pos.x - p.pos.x, b.pos.z - p.pos.z) ? a : b)), dx = p.pos.x - w.pos.x, dz = p.pos.z - w.pos.z, l = Math.hypot(dx, dz) || 1;
    const by = { pos: w.pos, zone: K.zone, dead: false, team: 'none' }, d = take(p, by, 'pinned'); if (!d) return; d.lieFor = GAME.lies; d.rise = 1.1; p.armed = false; p.combatT = -99; lay = d; fling(p, by, dx / l * 1.1, 1.6, dz / l * 1.1); say('hurt', p.pos, 0.7); go('dead');
  } });
  K.spot({ id: 'look', x: gx, z: gz, y: gy, r: 1.5, label: 'Look at the gate', when: () => !home, act() { line('A cask’s hoop, tied between two poles. Somebody has scratched letters on the board that are not letters.'); } });
  const over = (note) => { go('play'); cool = 7; if (note) line(note); };
  return {
    st, spots: [invite, die],
    sync() { go('play'); cool = 0; for (const w of kids) { w.k = -1; w.hop = 0; w.gives = w.pokes = w.away = false; } },
    tick(dt, d) {
      const p = G.player, h = G.sky.hour, day = h >= GAME.from && h < GAME.to && !(G.weather && G.weather.now && G.weather.now.rain > 0.4); t += dt; cool -= dt; spin += dt;
      if (home !== day && (d > 45 || !kids[0].rig.root.visible)) home = day; if (!day && home && mode !== 'play') over();   /* they go in with nobody looking, or walk off toward the village */
      if (!home || G.burned) { for (const w of kids) { w.on = false; w.does = null; w.update(dt, d); } drop(...(([x, z]) => [x, K.y(x, z), z])(out(-0.8, 0.35))); if (mode !== 'play') go('play'); return; }
      const dist = (w) => Math.hypot(p.pos.x - w.pos.x, p.pos.z - w.pos.z), gd = Math.hypot(p.pos.x - gx, p.pos.z - gz), head = p.headPos(_w).clone(); for (const w of kids) { w.on = true; w.does = 'chat'; w.step = dt; w.look = d < 30 || mode !== 'play' ? head : null; w.lift = 0; w.gives = w.pokes = w.away = false; if (w.hop > 0) { w.hop -= dt; w.lift = Math.abs(Math.sin(w.t * 6 + w.ph)) * 0.16; } }
      if (mode !== 'play' && mode !== 'shy' && mode !== 'dead' && rough(p)) { go('shy'); n = 0; line('They have gone behind their gate.'); }
      if (mode === 'play') {
        /* the one with the bucket before the gate, and the other two at them, by turns */
        const a = kids[0], sway = Math.sin(spin * 0.8) * 0.9, [ax, az] = out(sway, 0.95); if (d >= 30 || gd > 6 || rough(p)) a.look = null; a.steer(ax, az, 1.6, dt); a.face(GAME.yaw + Math.sin(spin * 1.7) * 0.5, dt); wear(a, a.anim.b.head, -0.05, 1.2);
        for (const w of kids.slice(1)) { const u = ((spin + w.i * 1.65) % 3.3) / 3.3, r = 2.7 - 1.35 * smooth(0.28, 0.42, u) * (1 - smooth(0.62, 0.8, u)), [x, z] = out(sway * 0.5 + (w.i === 1 ? -1 : 1) * (0.55 + r * 0.35), 0.95 + r); w.steer(x, z, 3.2, dt, { acc: 16 }); w.at(a.pos.x, a.pos.z, dt, 8); if (u > 0.4 && u < 0.45 && w.k < 0) w.k = 0; strikes(w, a.pos.x, a.pos.z, 1.7, () => clack(a, R() < 0.35 ? 'road_clonk' : 'road_stick', 0.5)); w.look = null; }
        if (gd < GAME.sees && cool <= 0 && free(p) && !rough(p)) { go('meet'); for (const w of kids) w.k = -1; if (!K.is('met')) K.set('met'); }
        if (gd < 3.2 && rough(p)) go('shy');
      } else if (mode === 'meet') {
        /* they come round you, and the bucket is held out */
        const ang = Math.atan2(kids[0].pos.x - p.pos.x, kids[0].pos.z - p.pos.z); let all = true;
        for (const w of kids) { const a = ang + [0, -0.62, 0.62][w.i], r = [1.75, 2.1, 2.0][w.i], l = dist(w); if (Math.abs(l - r) > 0.45 || t < 1.2 || w.speed > 0.3) w.steer(p.pos.x + Math.sin(a) * r, p.pos.z + Math.cos(a) * r, 3, dt, { run: 1.5 }); if (w.i === 0 && l > r + 0.6) all = false; if (w.speed <= 1.5) w.at(p.pos.x, p.pos.z, dt, 7); }
        const a = kids[0]; if (t > 0.9 && all) { a.gives = true; if (t - dt <= 0.9 || !st.said) { st.said = true; line('“You’re bigger. You be the Warden.”'); } }
        if (a.gives) { const y = a.yaw, hx = a.pos.x - Math.sin(y) * 0.36, hz = a.pos.z - Math.cos(y) * 0.36; drop(hx, a.pos.y + 0.66 * a.scale / 0.68, hz, 0, y); } else wear(a, a.anim.b.head, -0.05, 1.2);
        invite.x = a.pos.x; invite.z = a.pos.z; invite.y = a.pos.y; if (gd > GAME.leaves || p.dead || t > 45) over();
      } else if (mode === 'fight') {
        wear(p, p.anim.b.head, -0.06, 1); die.x = p.pos.x; die.z = p.pos.z; die.y = p.pos.y; const beat = Math.floor(t / GAME.every), who = beat % 3;
        for (const w of kids) { const a = ring0 + (spin - spin0) * 1.05 + [0, -1, 1][w.i] * TAU / 3, on = w.i === who && t > 0.8, r = on ? 0.95 : 2.1, x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r; w.steer(x, z, 4.4, dt, { acc: 15, run: on ? 9 : 1.1 }); if (on || w.speed <= 1.1) w.at(p.pos.x, p.pos.z, dt, 9); if (on && turn !== beat && dist(w) < GAME.reach) { turn = beat; w.k = 0; } strikes(w, p.pos.x, p.pos.z, GAME.reach + 0.25, () => { n++; const hi = R() < 0.4; K.say(hi ? 'road_clonk' : 'road_stick', p.pos.x, p.pos.y + (hi ? 1.7 : 0.9), p.pos.z, 0.8); if (n === 1) line('“Take that! And that!”'); if (n === 14) line('“You’re meant to fall down.”'); }); }
        if (gd > GAME.leaves || p.dead || G.zone !== K.zone) { const [x, z] = [p.pos.x, p.pos.z]; drop(x, K.y(x, z), z); over('“That’s not how it goes!”'); }
      } else if (mode === 'dead') {
        /* down: the bucket rolls off, they cheer, and the smallest comes to see whether it is true */
        const down = p.down === lay; if (t < 0.35) wear(p, p.anim.b.head, -0.06, 1); else if (!st.roll) { p.anim.b.head.getWorldPosition(_v); const a = Math.atan2(_v.x - p.pos.x, _v.z - p.pos.z); st.roll = [_v.x, _v.z, a]; if (Math.random() < 2) K.say('road_clonk', _v.x, _v.y, _v.z, 0.5); }
        if (st.roll) { const [x, z, a] = st.roll, q = 1 - Math.exp(-2.2 * (t - 0.35)), bx = x + Math.sin(a) * (0.25 + 0.7 * q), bz = z + Math.cos(a) * (0.25 + 0.7 * q); drop(bx, K.y(bx, bz) + 0.17, bz, 0, 0); bucket.rotation.set(Math.PI / 2, a + Math.PI / 2 + 0.3, q * 4); bucket.rotation.order = 'YXZ'; }
        const ang = [0.4, 2.5, 4.4]; for (const w of kids) { const pk = w.i === 2 && t > 2.7, r = pk ? 0.85 : 1.75; w.steer(p.pos.x + Math.sin(ang[w.i]) * r, p.pos.z + Math.cos(ang[w.i]) * r, pk ? 1.0 : 3, dt, { run: 1.5 }); if (w.speed <= 1.5) w.at(p.pos.x, p.pos.z, dt, 7); if (t > 0.5 && t < (w.i === 2 ? 2.4 : 4.2)) w.hop = 0.1; if (pk && t > 3.6) w.pokes = true; }
        if (t - dt < 0.55 && t >= 0.55) { line('“The Warden’s dead!”'); K.say('court_child', p.pos.x + 1, p.pos.y + 1, p.pos.z, 0.9); } if (t - dt < 4.3 && t >= 4.3) line('“Are you, though?”');
        if (down && t > 1.6 && lay.phase === 'lying' && (Input.pressed('interact') || Input.pressed('jump') || Input.pressed('dodge') || Input.move([0, 0]))) lay.lie = 0;
        if (!down) { st.roll = null; lay = null; if (!K.is()) { K.set(); const a = kids[1]; K.pay(a.pos.x, a.pos.y + 0.7, a.pos.z, 0, { loot: [['apple', 1]], gold: 0, up: 0.3 }); line('“That was good. You can have my apple.”'); } go('play'); cool = 14; for (const w of kids) w.hop = 0; st.said = false; }
      } else if (mode === 'shy') {
        for (const w of kids) { const [x, z] = out((w.i - 1) * 0.7, -1.3 - (w.i % 2) * 0.4); if (w.steer(x, z, 4.2, dt, { run: 0.6 })) w.at(p.pos.x, p.pos.z, dt, 6); w.away = true; w.k = -1; w.does = null; } wear(kids[0], kids[0].anim.b.head, -0.05, 1.2);
        if (!rough(p) && t > 3.5) { st.said = false; go('play'); cool = 2; }
      }
      for (const w of kids) w.update(dt, d);
    },
  };
} });

/* ---- the bells */
export const BELLS = { from: [95, -687], to: [159, -719], off: 2.5, gap: 6.4, pace: 1.35, comes: 9, waits: 3.4, still: 1.1, back: 1.3, again: 2.8, tune: [2, 0, 4, 3, 1], home: 2, quiet: 40, left: ['silver_charm', 'amber_charm', 'wolf_charm'] };
road({ id: 'bells', region: 'deepwood', at: [126, -703.5], far: 75, build(K) {
  const way = stretch('deepwood', 'main', ...BELLS.from, ...BELLS.to), M = K.M(51), n = Math.floor((way.len - 1) / BELLS.gap) + 1, posts = [], R = rng('rs:bells');
  for (let i = 0; i < n; i++) { const s = i * BELLS.gap + 0.5, q = way.at(s), k = BELLS.off + (R() - 0.5) * 0.3, x = q.x - q.rx * k, z = q.z - q.rz * k, y = K.y(x, z), yaw = Math.atan2(-q.ux, -q.uz), h = 1.5 + R() * 0.1; posts.push({ s, x, y, z, yaw, h, lean: (R() - 0.5) * 0.1, ux: q.ux, uz: q.uz }); }
  for (const p of posts) { M.at(p.x, p.y, p.z, p.yaw).ink(0x5e5040, SURF.wood, 0.12).box(0, p.h / 2 - 0.25, 0, 0.036, p.h / 2 + 0.27, 0.036, p.lean * 3); M.box(0, p.h - 0.02, 0, 0.022, 0.05, 0.07, p.lean * 3).ink(0x9b8a68, SURF.cloth).box(0, p.h - 0.09, 0, 0.044, 0.028, 0.044); K.Z.circle(p.x, p.z, 0.07, p.y - 1, p.y + p.h); }
  /* the cord hangs between them; a rag to each half of a span, no two of a colour together */
  const RAG = [0xa8503c, 0xd8cfb6, 0x6b8296, 0xd0c4a4, 0xc79a48, 0xd8cfb6], cord = (a, b, u) => { const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; return [x, a.y + a.h - 0.09 + (b.y + b.h - a.y - a.h) * u - 0.3 * 4 * u * (1 - u), z]; };
  M.at(0, 0, 0); for (let i = 0; i + 1 < n; i++) { const a = posts[i], b = posts[i + 1]; M.ink(0x8d7c5c, SURF.plain, 0.05); for (let j = 0; j < 8; j++) { const p = cord(a, b, j / 8), q = cord(a, b, (j + 1) / 8), w = 0.013; M.quad([p[0], p[1] - w, p[2]], [q[0], q[1] - w, q[2]], [q[0], q[1] + w, q[2]], [p[0], p[1] + w, p[2]]); M.quad([p[0], p[1] + w, p[2]], [q[0], q[1] + w, q[2]], [q[0], q[1] - w, q[2]], [p[0], p[1] - w, p[2]]); }
    for (const [u, k] of [[0.27, 0], [0.74, 1]]) { const p = cord(a, b, u), l = 0.32 + R() * 0.16, w = 0.07, c = RAG[(i * 2 + k) % 6]; M.ink(c, SURF.cloth); M.cloth([p[0] - a.ux * w, p[1], p[2] - a.uz * w], [p[0] + a.ux * w, p[1], p[2] + a.uz * w], [p[0] + a.ux * w * 1.3, p[1] - l, p[2] + a.uz * w * 1.3], [p[0] - a.ux * w * 0.7, p[1] - l * 0.86, p[2] - a.uz * w * 0.7], 0.6); } }
  /* a flat stone at the far end with a dish cut in it, for whoever it is */
  const E = way.at(way.len - 1.2), sx = E.x - E.rx * 2.4, sz = E.z - E.rz * 2.4, last = posts[n - 1], ex = last.x + last.ux * 1.2, ez = last.z + last.uz * 1.2, ey = K.y(ex, ez); void sx; void sz;
  M.at(ex, ey, ez, 0.4).ink(0x6d7068, SURF.ruin).box(0, 0.08, 0, 0.36, 0.2, 0.3).ink(0x3a3c38, SURF.stone).drum(0, 0.281, 0, 0.17, 0.17, 0.004, 10); K.Z.box(ex, ez, 0.36, 0.3, 0.4, ey - 1, ey + 0.28); K.still(M);
  /* a bell in the middle of each span, hung so that it swings */
  const bells = []; for (let i = 0; i + 1 < n; i++) { const B = K.M(52 + i); B.at(0, 0, 0).ink(0x9a8248, SURF.gilt, 0.05).drum(0, -0.17, 0, 0.062, 0.05, 0.03, 9, false).drum(0, -0.14, 0, 0.05, 0.034, 0.07, 9).ink(0x5a4a2c, SURF.plain).box(0, -0.035, 0, 0.007, 0.04, 0.007).box(0, -0.185, 0, 0.013, 0.02, 0.013); const p = cord(posts[i], posts[i + 1], 0.5), m = K.live(B, p[0], p[1], p[2], posts[i].yaw); m.scale.setScalar(1.35); bells.push({ m, a: 0, v: 0, s: (posts[i].s + posts[i + 1].s) / 2, x: p[0], y: p[1], z: p[2], n: i % 5, q: 0 }); }
  /* a rag by each bell, that jumps when it does: what is seen of it from twenty metres */
  const ragOf = (B, hex, l = 0.44) => { B.at(0, 0, 0).ink(hex, SURF.cloth); B.cloth([0, 0, -0.075], [0, 0, 0.075], [0, -l, 0.1], [0, -l * 0.86, -0.06], 0.25); };
  bells.forEach((b, i) => { const B = K.M(82 + i), a = posts[i], c = cord(a, posts[i + 1], 0.545); ragOf(B, i % 2 ? 0xe9e0c8 : 0xb8452f); b.rag = K.live(B, c[0], c[1], c[2], a.yaw); b.r = b.rv = 0; });
  /* the last bell, off the cord and by itself: nine to thirteen metres into the trees from the cord's eighth, with nothing standing between the two; on a bent pole of its own, over a flat stone and what was left on it */
  const door = bells[Math.min(8, bells.length - 1)], F = (() => {
    const q = way.at(door.s), out = Math.atan2(-q.rx, -q.rz); let best = null;
    for (let i = -7; i <= 7; i++) for (let l = 9; l <= 13; l++) { const a = out + i * 0.16, x = door.x + Math.sin(a) * l, z = door.z + Math.cos(a) * l, dy = Math.abs(K.y(x, z) - K.y(door.x, door.z)); if (dy > 2 || !K.clear(x, z, 1)) continue; let shut = 0, wood = 0;
      for (const t of G.flora.trees) { const u = Math.max(0, Math.min(1, ((t.x - door.x) * (x - door.x) + (t.z - door.z) * (z - door.z)) / (l * l))); if (Math.hypot(t.x - door.x - (x - door.x) * u, t.z - door.z - (z - door.z) * u) < t.r + 0.3) shut++; const w = Math.hypot(t.x - x, t.z - z); if (w < 5) wood++; }
      const v = Math.min(wood, 3) - shut * 4 - dy * 0.7 - Math.abs(l - 10) * 0.25 - Math.abs(i) * 0.08; if (!best || v > best.v) best = { v, x, z, shut, wood }; }
    return best || { x: door.x + Math.sin(out) * 10, z: door.z + Math.cos(out) * 10, shut: 9, wood: 0 }; })();
  const fy = K.y(F.x, F.z), fyaw = Math.atan2(-(door.x - F.x), -(door.z - F.z)), L = { x: F.x, y: fy + 1.72, z: F.z, a: 0, v: 0, r: 0, rv: 0, n: BELLS.home, q: 0, last: true }; {
    const P = K.M(98), B = K.M(99), C = K.M(100); P.at(F.x, fy, F.z, fyaw).ink(0x5e5040, SURF.wood, 0.12); let a = [0.62, -0.4, 0.1]; for (const b of [[0.6, 0.6, 0.1], [0.5, 1.3, 0.07], [0.3, 1.78, 0.03], [0, 1.9, 0]]) { const w = 0.032, d = 0.032; for (const [e, f, g, h] of [[-w, -d, w, -d], [w, -d, w, d], [w, d, -w, d], [-w, d, -w, -d]]) P.quad([a[0] + g, a[1], a[2] + h], [a[0] + e, a[1], a[2] + f], [b[0] + e, b[1], b[2] + f], [b[0] + g, b[1], b[2] + h]); a = b; }
    P.ink(0x8d7c5c, SURF.cloth).box(0, 1.81, 0, 0.008, 0.1, 0.008).ink(0x6d7068, SURF.ruin).box(0, 0.0, 0, 0.3, 0.1, 0.24, 0.2); K.still(P, 'bells-last'); K.Z.circle(F.x + Math.cos(fyaw) * 0.6, F.z - Math.sin(fyaw) * 0.6, 0.06, fy - 1, fy + 1.3); K.Z.box(F.x, F.z, 0.3, 0.24, fyaw + 0.2, fy - 1, fy + 0.1);
    B.at(0, 0, 0).ink(0x9a8248, SURF.gilt, 0.05).drum(0, -0.17, 0, 0.062, 0.05, 0.03, 9, false).drum(0, -0.14, 0, 0.05, 0.034, 0.07, 9).ink(0x5a4a2c, SURF.plain).box(0, -0.035, 0, 0.007, 0.04, 0.007).box(0, -0.185, 0, 0.013, 0.02, 0.013); L.m = K.live(B, F.x, L.y, F.z, fyaw + Math.PI / 2); L.m.scale.setScalar(1.6);
    const G_ = K.M(97); ragOf(G_, 0xb8452f, 0.5); const ax = Math.cos(fyaw) * 0.16, az = -Math.sin(fyaw) * 0.16; L.rag = K.live(G_, F.x + ax, L.y + 0.1, F.z + az, fyaw + Math.PI / 2);
    /* what was left: something tied up in a cloth */
    C.at(0, 0, 0).ink(0x7c6a4e, SURF.cloth, 0.12).drum(0, 0, 0, 0.13, 0.17, 0.08, 9).drum(0, 0.08, 0, 0.17, 0.05, 0.09, 9, false).ink(0xa8432e, SURF.cloth).drum(0, 0.165, 0, 0.055, 0.05, 0.025, 8, false).ink(0x7c6a4e, SURF.cloth).drum(0, 0.185, 0, 0.045, 0.1, 0.07, 7, true); L.left = K.live(C, F.x, fy + 0.1, F.z, 0.5); }
  /* between the cord and it, two rags on stakes: what runs along the cord runs on by them, or one who only looks would not know to look in among the trees */
  const stakes = [0.36, 0.68].map((u, i) => { const x = door.x + (F.x - door.x) * u, z = door.z + (F.z - door.z) * u, y = K.y(x, z), P = K.M(101 + i), B = K.M(103 + i); P.at(x, y, z, fyaw + i).ink(0x5e5040, SURF.wood, 0.12).box(0, 0.6, 0, 0.022, 0.75, 0.022, 0.3); K.still(P, 'bells-stake' + i); K.Z.circle(x, z, 0.05, y - 1, y + 1.3); ragOf(B, i ? 0xb8452f : 0xe9e0c8, 0.36); return { x, y: y + 1.3, z, a: 0, v: 0, r: 0, rv: 0, rag: K.live(B, x, y + 1.33, z, fyaw + Math.PI / 2) }; });
  /* `n`: the note it is given to say; `lit`: it catches the light as it goes, which is what tells the one that answers from the ones that were only touched */
  const glint = (b, k = 1) => { for (const [q, z, l] of [[1, 0.5, 0.5], [2.6, 0.16, 0.34]]) G.fx.glow.emit(b.x, b.y - 0.13, b.z, 0, 0, 0, l, z * k, 1.5 * q, 1.2 * q, 0.65 * q, 0.9); };
  const sound = (b, vol, n = b.n, lit = 0) => { b.q = G.t; b.v += 5.5 * vol + lit * 2.5; b.rv += (lit ? 10 : 4 * vol) * (b.r > 0 ? 0.6 : 1); K.say('road_bell_' + n, b.x, b.y, b.z, vol); if (lit) glint(b); };
  const ring = (b, vol = 0.8) => { if (G.t - b.q >= 0.35) sound(b, vol); };
  const near2 = (b, p) => Math.hypot(p.x - b.x, p.z - b.z), dist = (b, c) => Math.hypot(b.x - c.x, b.z - c.z);
  /* the way from a bell to the last: three more on the cord (four where three will not do), each two or three spans on, which is 13 to 19 metres, none twice, and the last of them the one the lone bell is seen from */
  const chain = (i) => { const D = bells.indexOf(door), all = []; const step = (c, left) => { const e = c.at(-1); if (!left) { if (e === D) all.push(c.slice(1)); return; } for (const h of [3, 2, -2, -3]) { const k = e + h; if (k >= 0 && k < bells.length && (k === D ? left === 1 : !c.includes(k))) step([...c, k], left - 1); } }; for (const m of [3, 4, 5]) { step([i], m); if (all.length) break; } const back = (c) => { let v = 0, was_ = i, d = 0; for (const k of c) { const e = Math.sign(k - was_); if (d && e !== d) v++; d = e; was_ = k; } return v; }; all.sort((a, b) => back(a) - back(b)); return [...(all[0] || [D]).map((k) => bells[k]), L]; };
  let s = -1, mode = 'none', t = 0, wait = 3, still = 0, was = 0, dir = 1, near_ = 0, touched = null, hush = 0, act = null, call = null, quiet = -99, lag = 0; const due = [], st = { answered: 0, right: 0, ended: 0, get call() { return call; }, get want() { return call ? call.to[call.k] : null; }, last: L, door, stakes, place: F, get s() { return s; }, get mode() { return mode; }, bells, chain, len: way.len };
  const after = (secs, f) => due.push({ at: G.t + secs, f }), left = () => !K.is('end');
  const begin = (b) => { call = { to: chain(bells.indexOf(b)), k: 0, next: G.t + BELLS.back, n: 0, far: 0 }; };
  /* one that you came to: the notes so far, each from the bell that had it, and then the next has the one after */
  const right = () => { const c = call, k = c.k; st.right++; for (let j = 0; j <= k; j++) after(0.5 + j * 0.3, () => sound(c.to[j], 0.7, BELLS.tune[j % 5])); c.k++; c.n = 0; c.next = G.t + 0.5 + (k + 1) * 0.3 + 0.9; };
  /* the last. What was left comes undone; the whole cord rings, from the end near you to the far one; and then none of it stirs */
  const end = () => { call = null; st.ended++; sound(L, 1, BELLS.home, 1); quiet = G.t + BELLS.quiet; mode = 'none'; wait = BELLS.quiet + 10;
    if (left()) { K.set('end'); K.set(); L.left.visible = false; K.burst(L.x, fy + 0.3, L.z, 0xb09a70, 10, 1.2, 0.05); const id = rng('rs:bells:' + (S.w.seed || 0)).pick(BELLS.left); K.pay(L.x, fy + 0.35, L.z, 0, { key: ':end', loot: [[id, 1], ['ember', 1]], gold: 0, yaw: fyaw, up: 0.3 }); }
    const n_ = bells.length, up = bells.indexOf(door) >= n_ / 2; for (let i = 0; i < n_; i++) { const b = bells[up ? n_ - 1 - i : i]; after(1.6 + i * 0.24, () => sound(b, 0.85 - 0.35 * i / n_, BELLS.tune[i % 5], 0.4)); } after(1.6 + n_ * 0.24 + 1.4, () => { hold = 1; }); };
  let hold = 0;
  /* how far along it you are, and how far off it */
  const along = (p) => { let best = 1e9, at = 0, off = 1e9; for (let i = 0; i + 1 < n; i++) { const a = posts[i], b = posts[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)), d = Math.hypot(p.x - a.x - dx * u, p.z - a.z - dz * u); if (d < best) { best = d; at = a.s + (b.s - a.s) * u; off = d; } } return [at, off]; };
  const passed = (a, b, vol) => { for (const q of bells) if ((q.s - a) * (q.s - b) <= 0 && a !== b) ring(q, vol); };
  return {
    st, sync() { mode = 'none'; s = -1; wait = 3; t = 0; hush = 0; call = null; quiet = -99; hold = 0; due.length = 0; L.left.visible = left(); },
    tick(dt, d) {
      const p = G.player, [ps, off] = along(p.pos), pace = Math.hypot(p.vel.x, p.vel.z), calm = p.grounded && pace < 0.25 && !p.act; still = calm ? still + dt : 0; t += dt;
      if (hold > 0) hold = Math.max(0, hold - dt / 7); const calmed = hold > 0 ? 9 : 1.5, h = Math.min(dt, 0.05);
      for (const b of [...bells, ...stakes, L]) { b.v += (-b.a * 34 - b.v * calmed) * h; b.a += b.v * h; if (b.m) b.m.rotation.x = b.a * 0.5 + Math.sin(G.t * 1.1 + b.n) * 0.02 * (hold > 0 ? 0 : 1); b.rv += (-b.r * 17 - b.rv * (calmed + 0.9)) * h; b.r += b.rv * h; if (b.r > 2.3) { b.r = 2.3; b.rv = 0; } b.rag.rotation.z = b.r + Math.sin(G.t * 1.7 + b.x) * 0.05; }
      for (let i = due.length - 1; i >= 0; i--) if (G.t >= due[i].at) due.splice(i, 1)[0].f();
      /* Something to work out (Session 3998; Michael, twice of the bells: "still not figuring out the bells"). A shoulder against the cord rings the bell of that span, and so does a blow beside it.
         One other answers: by its note, and to be seen, for it swings, flashes, and its rag flies up; and before it does a shiver runs along the cord to it from where you are. It is
         always 13 to 19 metres off, and it goes on until you come to it. A wrong one loses nothing: the right one answers again */
      { const pp = p.pos, want = st.want; let c = null; if (off < 0.42 && pace > 0.4 && pp.y < bells[0].y + 1.2) c = bells[Math.max(0, Math.min(bells.length - 1, Math.floor((ps - 0.5) / BELLS.gap)))];
        for (const b of [want, L]) if (b && pace > 0.3 && near2(b, pp) < 1.3 && Math.abs(pp.y + 1.2 - b.y) < 1.6) c = b;
        const struck = p.act && p.act !== act; act = p.act || null; let hit = c && c !== touched ? c : null; touched = c;
        if (struck) { let b = null, m = 2.1; for (const q of [...bells, L]) { const l = near2(q, pp); if (l < m) { m = l; b = q; } } if (b) hit = b; }
        if (hit) { hold = 0;
          if (hit === L) { if (G.t > quiet && (left() || (call && want === L))) end(); else sound(L, 0.6); }
          else { sound(hit, 0.7, call && hit === want ? BELLS.tune[call.k % 5] : hit.n); if (G.t > quiet) { if (mode !== 'none') { mode = 'none'; } wait = 25; if (!call) begin(hit); else if (hit === want) right(); else call.next = Math.min(call.next, G.t + 1.1); } } }
        if (call) {
          const b = call.to[call.k]; call.far = d > 45 ? call.far + dt : 0; if (call.far > 20 || d > 72 || call.n > 60) { call = null; wait = 20; }
          else if (G.t >= call.next) { call.n++; const n_ = b === L ? BELLS.home : BELLS.tune[call.k % 5], from_ = bells.indexOf(b === L ? door : b); let i = bells.reduce((m, q, k) => (near2(q, pp) < near2(bells[m], pp) ? k : m), 0), w = 0; const e = Math.sign(from_ - i);
            if (off < 9) while (e && i !== from_) { const q = bells[i]; after(w, () => { q.v += 1.1; q.rv += 3.2; }); w += 0.09; i += e; }
            if (b === L) for (const q of [door, ...stakes]) { after(w, () => { q.v += 1.6; q.rv += 7; glint(q, 0.8); }); w += 0.24; }   /* the light goes there by steps: off the end of the cord, from stake to stake */ after(w, () => { sound(b, 1, n_, 1); st.answered++; }); call.next = G.t + w + (call.n > 24 ? 6 : b === L ? BELLS.again - 0.9 : BELLS.again); } } }
      if (!night()) { if (mode !== 'none') { mode = 'none'; wait = 3; } return; }
      if (call) { hush = damp(hush, 0, 0.7, dt); return; }
      const prev = s;
      if (mode === 'none') { if (d < 46 && (wait -= dt) <= 0) { dir = ps > way.len / 2 ? -1 : 1; if (off > 14) { wait = 1; return; } s = dir > 0 ? 0 : way.len; mode = 'comes'; t = 0; near_ = 0; } return; }
      if (d > 72) { mode = 'none'; wait = 6; return; }
      if (mode === 'comes') { s += dir * BELLS.pace * dt; if (off < 6 && (ps - s) * dir < 1.2 && (ps - s) * dir > -1.5) { mode = 'by'; t = 0; still = Math.min(still, 0.4); s = ps - dir * 1.0; was = ps; } if (s < -1 || s > way.len + 1) { mode = 'none'; wait = 14; } }
      else if (mode === 'by') {
        /* beside you. Nothing rings, and nothing else in the wood is heard. Move and it moves */
        if (!calm && Math.abs(ps - was) > 0.4) { const go = Math.sign(ps - was) || dir; const w = ps - go * 1.6, step = Math.max(-1, Math.min(1, w - s)) * Math.min(1, dt * 3); s += step; was += (ps - was) * Math.min(1, dt * 2); t = 0; if (off > 9) { mode = 'comes'; dir = Math.sign(way.len / 2 - s) || 1; dir = ps > way.len / 2 ? 1 : -1; } }
        else if (still > BELLS.still && t > BELLS.waits) { let b = bells[0]; for (const q of bells) if (Math.abs(q.s - ps) < Math.abs(b.s - ps)) b = q; ring(b, 0.35); G.fx.soft && G.fx.soft.emit(p.pos.x, p.pos.y + 1.6, p.pos.z, 0, 0.12, 0, 2.2, 0.25, 0.55, 0.6, 0.66, 0.16, 0, 0.6); mode = 'goes'; t = 0; lag = 0; }
      } else if (mode === 'goes') {
        /* and by itself it goes the same way: to the cord's eighth bell, and from there to the one among the trees, where it rings until you come. It waits for one who is slow */
        if (t > 2.2) { const to = door.s - s, e = Math.sign(to); if (Math.abs(ps - s) > 13 || off > 13) { lag += dt; if (lag > 26) { mode = 'none'; wait = 30; } else if (Math.floor(lag / 3.4) !== Math.floor((lag - dt) / 3.4)) sound(bells.reduce((m, q) => (Math.abs(q.s - s) < Math.abs(m.s - s) ? q : m)), 0.8, undefined, 1); }
          else { lag = 0; s += e * Math.min(Math.abs(to), BELLS.pace * dt); if (Math.abs(to) < 0.05) { mode = 'none'; wait = 40; call = { to: [L], k: 0, next: G.t + 1.6, n: 0, far: 0 }; sound(door, 0.7, undefined, 1); } } } }
      passed(prev, s, mode === 'by' ? 0.45 : mode === 'goes' ? 0.6 : 0.8);
      const q = mode === 'by' ? 1 : 0; hush = damp(hush, q, q ? 1.6 : 0.7, dt); st.hush = hush; if (hush > 0.02) G.still = Math.max(G.still || 0, hush);
    },
  };
} });

/* ---- the owl that looks at whoever is looking */
export const OWL = { road: [-582, -80], off: 3.3, sees: 60, eye: 12, aim: 0.17, holds: 5.5, flees: 2.4, h: 1.52, round: 4.6, crouch: 0.3 };
road({ id: 'owl', region: 'ironhaven', at: [-585, -83], far: 90, build(K) {
  const q = stretch('ironhaven', 'old', -603, -55, -558, -110), m = q.at(q.len * 0.5), x = m.x + m.rx * OWL.off, z = m.z + m.rz * OWL.off, y = K.y(x, z), face = Math.atan2(m.rx, m.rz), M = K.M(61);
  /* a milepost, leaning, with a cap that has lasted and a number that has not */
  M.at(x, y, z, face).ink(0x6f6660, SURF.ruin).box(0, 0.62, 0, 0.17, 0.92, 0.13).ink(0x7a5a4c, SURF.stone).box(0, OWL.h - 0.05, 0, 0.22, 0.05, 0.18).ink(0x4a4440, SURF.plain, 0.04); for (let i = 0; i < 3; i++) M.box(-0.06 + i * 0.06, 1.05, -0.131, 0.008, 0.07 - i * 0.015, 0.006); K.Z.box(x, z, 0.19, 0.15, face, y - 1, y + OWL.h); K.still(M);
  /* an eagle owl (actors/eagleowl.js; Session 3957: it was a smooth white thing with a painted heart, and Michael asked for it "a good bit more realistic"). It sits a quarter away from the road, so
     that its head is what comes round to you */
  const O = eagleOwl(K.M, (B, mat) => { const o = K.live(B, 0, 0, 0, 0, mat); K.group.remove(o); return o; }), bird = O.root, stand = face + 0.85, SIZE = 1.12, EYES = 0.53 * SIZE; bird.scale.setScalar(SIZE); K.group.add(bird);
  let mode = 'sits', held = 0, neck = 0, pitch = 0, roll = 0, t = 0, turn = null, blink = 3, lid = 0, shut = 0, owed = false, over = false, hush = false; const from = v3(), to = v3(), dirv = v3(), eye = v3(), st = { get mode() { return mode; }, get held() { return held; }, get yaw() { return stand + neck; }, get neck() { return neck; }, x, y, z, bird, owl: O };
  const sit = () => { mode = 'sits'; held = 0; roll = 0; neck = 0; turn = null; bird.position.set(x, y + OWL.h, z); bird.rotation.set(0, stand, 0); O.pose({}); };
  /* it lets itself down on its legs and is off, and there is nothing to hear: not the going, not the wings */
  const fly = (b, at) => { mode = 'down'; over = at; t = 0; hush = false; from.copy(bird.position); to.copy(b); };
  return {
    st, sync() { sit(); }, tick(dt, d) {
      const p = G.player, cam = G.camera, dark = G.sky.hour >= 18.4 || G.sky.hour < 6; if (!dark && mode === 'sits') { bird.visible = false; return; } if (mode === 'gone') { bird.visible = false; if (!dark) sit(); return; } bird.visible = d < 84; t += dt;
      blink -= dt; if (blink < 0) { blink = 3 + Math.random() * 7; shut = 0.16; } shut -= dt; lid = damp(lid, shut > 0 ? 1 : 0, shut > 0 ? 30 : 16, dt);
      if (mode === 'sits') {
        eye.set(x, y + OWL.h + EYES, z); const c = cam.position, seen = K.is(), at = seen ? p.headPos(_v) : c, dx = at.x - eye.x, dy = at.y - eye.y, dz = at.z - eye.z, far = Math.hypot(dx, dz), l = Math.hypot(far, dy);
        /* its eyes do not turn, so its head does: in one go, fast, and stopped dead, and only when what it looks at has gone some way from where its face is. It goes three quarters of the way
           round either way, as an owl's will; past that it comes all the way back round by the other side */
        const want = Math.atan2(-dx, -dz), away = angDelta(stand + neck, want), off = Math.abs(away);
        if (!turn && off > 0.12 && d < OWL.sees) { let b = neck + away; if (Math.abs(b) > OWL.round) b -= Math.sign(b) * TAU; turn = { a: neck, b, t: 0, s: 0.09 + 0.085 * Math.abs(b - neck) }; if (Math.abs(b - neck) > 0.7) shut = Math.max(shut, turn.s * 0.6); }
        if (turn) { turn.t += dt; const u = Math.min(1, turn.t / turn.s); neck = turn.a + (turn.b - turn.a) * u * u * (1.7 - 0.7 * u); if (u >= 1) turn = null; }
        pitch = damp(pitch, Math.max(-0.7, Math.min(0.7, Math.atan2(dy, far))), 9, dt);
        /* eye to eye: the middle of the view on it, and its face on you */
        cam.getWorldDirection(dirv); const on = !seen && l < OWL.eye && off < 0.2 && (dirv.x * -dx + dirv.y * -dy + dirv.z * -dz) / l > Math.cos(OWL.aim); held = Math.max(0, held + (on ? dt : -dt * 2)); roll = damp(roll, smooth(0.8, OWL.holds, held) * 0.6, 3, dt);
        O.pose({ yaw: neck, pitch, roll, lid }); if (held > 0.3) G.still = Math.max(G.still || 0, sat(held / 2));
        if (held >= OWL.holds) { K.set(); owed = true; fly(c, true); return; }
        const run = Math.hypot(p.vel.x, p.vel.z); if (Math.hypot(p.pos.x - x, p.pos.z - z) < (run > 4.5 || p.act ? OWL.flees + 3 : 0.95)) { const a = Math.atan2(x - p.pos.x, z - p.pos.z); fly(_w.set(x + Math.sin(a) * 40, y + 14, z + Math.cos(a) * 40), false); }
        return;
      }
      if (mode === 'down') {
        if (over) to.copy(cam.position); const go = Math.atan2(-(to.x - x), -(to.z - z)), k = sat(t / OWL.crouch); neck = damp(neck, angDelta(bird.rotation.y, go), 14, dt); bird.rotation.y = dampAngle(bird.rotation.y, go, 6, dt); O.pose({ yaw: neck, pitch, roll: roll *= 1 - Math.min(1, 6 * dt), lid, sink: Math.sin(k * Math.PI * 0.72), fold: 1 - smooth(0.62, 1, k) * 0.35, flap: 0.7 * k });
        if (k >= 1) { mode = over ? 'over' : 'off'; t = 0; from.copy(bird.position); } return;
      }
      /* at the eye itself, and a hand's breadth over it; then away behind, low */
      if (owed && t > 1.5) { owed = false; K.pay(x, y + OWL.h + 0.05, z, 0, { loot: [['moonwort', 1]], gold: 0, up: 0.05 }); } if (mode === 'over' && t < 0.95) { to.copy(cam.position); to.y += 0.2; } const T = mode === 'over' ? 1.05 : 3.4, u = t / T; _v.copy(bird.position);
      if (mode === 'over' && u <= 1) { const e = u * u * (1.6 - 0.6 * u); bird.position.lerpVectors(from, to, e); bird.position.y += Math.sin(e * Math.PI) * 0.06; dirv.copy(to).sub(from).setY(0).normalize(); }
      else if (mode === 'over') { if (!hush) { hush = true; K.say('road_owl', bird.position.x, bird.position.y, bird.position.z, 0.45); } bird.position.addScaledVector(dirv, 9 * dt); bird.position.y = damp(bird.position.y, K.y(bird.position.x, bird.position.z) + 4 + (t - T) * 1.5, 1, dt); if (t > T + 6) mode = 'gone'; }
      else { bird.position.lerpVectors(from, to, u * u * (3 - 2 * u)); if (u >= 1) mode = 'gone'; }
      _w.copy(bird.position).sub(_v); if (_w.lengthSq() > 1e-7) bird.rotation.y = dampAngle(bird.rotation.y, Math.atan2(-_w.x, -_w.z), 14, dt);
      /* four deep strokes to be up, and then long ones with a glide between them; as it comes over you the wings are held out and still */
      const still = mode === 'over' ? smooth(0.5, 0.7, u) * (1 - smooth(1.5, 2.2, u)) : smooth(1.1, 1.5, t) * (0.5 + 0.5 * Math.sin(t * 1.9)), beat = Math.cos(t * 14.5) * 0.85 + 0.12; neck = damp(neck, 0, 8, dt);
      O.pose({ yaw: neck, pitch: 0.05, fly: smooth(0, 0.42, t), lid, fold: 0.65 * (1 - smooth(0, 0.16, t)) + 0.1 * Math.max(0, Math.sin(t * 14.5)) * (1 - still), flap: lerp(beat, 0.14, still) });
    },
  };
} });
