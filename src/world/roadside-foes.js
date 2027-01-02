/* global THREE */
// A little more to meet on the first valley's roads (Session 4180; world/roadside.js). Michael, 30 Dec 2026: "There is a lot of empty space between locations you can run to. I think we need slightly more
// enemy / encounter density, especially since you have to run to everything at the start". Slightly: a thing or two to each stretch that had forty seconds of nothing, and a road is still a road.
//   enemies   off the road and in plain sight of it, one or two together (`STANDS`): far enough that one who only wants to get home runs by
//   the spade a hole begun beside the road and left, with the spade still standing in it and the lantern burnt out. Somebody was in a hurry. It is a minute's work to finish
//   the hat   a hat in the grass on the way to the burnt farm. It gets up and moves. There is a frog in it
// Who walks here by night is world/roadside-night.js. Every place and number is a first guess.
import { G } from '../game/ctx.js';
import { SURF } from './kit.js';
import { rng, damp } from '../core/util.js';
import { near, road, toward } from './roadside.js';
import { mown } from './roadside-night.js';

/* who stands where, [kind, metres east, metres south, more]: their ids are of the place and the number in it. A beast can outrun a man, so it stands out of its own `sight` of the road and is left alone by whoever
   leaves it alone; an outlaw cannot, and comes for whoever goes by */
const EYES = 13;
export const STANDS = [
  { id: 'hill', x: 1, z: 404,  who: [['wolf', 0, 0]] },                                                        /* in the open beside the road down from the crypt hill */
  { id: 'rise', x: 135, z: -213, who: [['bandit', 0, 0, { weapon: 'axe' }], ['bandit', 3.4, 2.2]] },            /* the road north, past the turn to the east */
  { id: 'moor', x: -655, z: 88, who: [['boar', 0, 0], ['boar', 4.5, 3]] },                                      /* the west road, and the foot of the pass */
  { id: 'pass', x: -850, z: 58, who: [['wolf', 0, 0], ['wolf', -5, 3]] },
  { id: 'reach', x: -712, z: -18, who: [['wolf', 0, 0], ['wolf', 3, 5]] },                                      /* and the long way from that road to the old ring fort, which had nothing on it at all */
  { id: 'glen', x: -732, z: -200, who: [['bandit', 0, 0, { shield: true }], ['archer', 4, -3]] },
];
/* (the spade by the road, a stone's throw short of the bridge; the hat in the fields, two thirds of the way to the burnt farm) */
export const SPADE = { x: 62, z: 54 }, HAT = { x: -286, z: 280, hops: 4, hop: 2.3, near: 5.5, lies: 0.34 };

/* (the hat lies on the tops of the grass, `lies` metres up) */
/* the nearest place to (x, z) with nothing in it, so that nobody is made inside a tree */
const open = (K, x, z, r) => { for (let d = 0; d < 9; d += 0.75) for (let a = 0; a < (d ? 8 : 1); a++) { const px = x + Math.cos(a * 0.785) * d, pz = z + Math.sin(a * 0.785) * d; if (K.clear(px, pz, r)) return [px, pz]; } return [x, z]; };
for (const s of STANDS) road({ id: 'stand:' + s.id, region: 'vale', at: [s.x, s.z], build(K) {
  const at = s.who.map(([, dx, dz]) => open(K, s.x + dx, s.z + dz, 2.2)), R = rng('rs:stand:' + s.id), yaw = s.who.map(() => R.range(0, 6.28));
  return { foes: () => s.who.map(([kind, , , more], n) => ({ id: 'rs:stand:' + s.id + ':' + n, kind, x: at[n][0], z: at[n][1], yaw: yaw[n], strays: 4, ...(kind === 'bandit' ? {} : { sight: EYES }), ...more })) };
} });

road({ id: 'spade', region: 'vale', far: 200, at: [SPADE.x, SPADE.z], build(K) {
  const [x, z] = open(K, SPADE.x, SPADE.z, 1.6), M = K.M(51), R = rng('rs:spade'), EARTH = [0x3f3122, 0x4a3a28, 0x362a1d];
  const pit = (m, deep) => { for (let u = -0.8; u <= 0.81; u += 0.2) for (let v = -0.4; v <= 0.41; v += 0.2) m.at(x + u, K.y(x + u, z + v) + 0.05, z + v).ink(deep ? 0x0e0b08 : R.pick(EARTH), SURF.plain, 0.1).box(0, 0, 0, 0.11, 0.05, 0.11, 0, 1); };
  /* the turf cut and laid in a row, as one does who means to put it back; the earth in a heap on the other side */
  pit(M, false); for (let i = 0; i < 5; i++) { const px = x - 0.75 + i * 0.37, pz = z - 0.92; M.at(px, K.y(px, pz), pz, R.range(-0.15, 0.15)).ink(EARTH[1], SURF.plain, 0.12).box(0, 0.05, 0, 0.16, 0.05, 0.17, 0, 0.95).ink(0x4c5a2a, SURF.plain, 0.14).box(0, 0.115, 0, 0.165, 0.018, 0.175, 0, 1); }
  for (let i = 0; i < 26; i++) { const a = R.range(0, 6.283), l = Math.sqrt(R()), px = x + 0.1 + Math.cos(a) * 0.72 * l, pz = z + 0.98 + Math.sin(a) * 0.36 * l, h = 0.05 + 0.15 * (1 - l); M.at(px, K.y(px, pz), pz, R.range(0, 3)).ink(R.pick(EARTH), SURF.plain, 0.16).box(0, h, 0, R.range(0.1, 0.17), h + 0.04, R.range(0.09, 0.15), 0, 0.72); }
  /* a lantern on its side, out */
  { const px = x + 1.35, pz = z + 0.35; M.at(px, K.y(px, pz) + 0.11, pz, 0.7); M.m.multiply(new THREE.Matrix4().makeRotationZ(1.5)); M.ink(0x2c2a28, SURF.plain, 0.08).drum(0, -0.16, 0, 0.11, 0.1, 0.04, 8).drum(0, 0.13, 0, 0.1, 0.05, 0.08, 8); for (let i = 0; i < 4; i++) M.box(Math.cos(i * 1.571) * 0.085, 0, Math.sin(i * 1.571) * 0.085, 0.012, 0.14, 0.012); }
  K.still(M); const S = K.M(52), D = K.M(53); S.at(0, 0, 0).ink(0x7a6444, SURF.wood, 0.1).drum(0, 0.16, 0, 0.022, 0.02, 0.86, 7).box(0, 1.04, 0, 0.1, 0.022, 0.022).ink(0x4a4a4c, SURF.plain, 0.08).box(0, 0.06, 0, 0.1, 0.15, 0.012, 0, 1);
  const spade = K.live(S, x + 0.5, K.y(x + 0.5, z) - 0.04, z + 0.05, 0.5); spade.rotation.x = 0.16; pit(D, true); const deep = K.still(D, 'spade:deep');
  const show = () => { deep.visible = K.is(); deep.position.y = 0.02; deep.updateMatrix(); if (K.is()) { spade.position.set(x + 0.9, K.y(x + 0.9, z - 0.5) + 0.05, z - 0.5); spade.rotation.x = 1.5; } else { spade.position.set(x + 0.5, K.y(x + 0.5, z) - 0.04, z + 0.05); spade.rotation.x = 0.16; } };
  K.spot({ id: 'dig', x, z, r: 2.1, label: 'Dig', when: () => !K.is(), act() { K.set(); show(); const y = K.y(x, z); K.burst(x, y + 0.2, z, [0.16, 0.12, 0.08], 22, 2, 0.09); K.say('step_dirt', x, y, z, 1); K.say('step_dirt', x, y, z, 0.8); const t = toward(x, z, G.player.pos.x, G.player.pos.z); K.pay(x - Math.sin(t) * 0.3, y + 0.3, z - Math.cos(t) * 0.3, 0, { yaw: t }); } });
  let cut = 0; return { at: [x, z], sync: show, tick(dt) { if ((cut -= dt) <= 0) { cut = 3; mown(x, z); } } };
} });

road({ id: 'hat', region: 'vale', at: [HAT.x, HAT.z], build(K) {
  const M = K.M(54), F = K.M(55); M.at(0, 0, 0).ink(0x3b3226, SURF.cloth, 0.08).drum(0, 0, 0, 0.27, 0.25, 0.02, 14).drum(0, 0.02, 0, 0.135, 0.11, 0.15, 12).ink(0x8a3328, SURF.cloth, 0.06).drum(0, 0.025, 0, 0.139, 0.136, 0.035, 12);
  /* a long white feather in the band: what is seen of it from far off */
  for (let i = 0; i < 5; i++) M.ink(i % 2 ? 0xe9e2cf : 0xd8cfb8, SURF.cloth, 0.05).box(0.13 + i * 0.035 + i * i * 0.008, 0.1 + i * 0.085, 0.02, 0.016, 0.052, 0.05 - i * 0.006);
  /* the frog: a back, a head with its two eyes, and the legs folded beside it */
  F.at(0, 0, 0).ink(0x5d7a2e, SURF.plain, 0.1).box(0, 0.045, 0.01, 0.045, 0.035, 0.06, 0, 0.8).box(0, 0.06, -0.06, 0.04, 0.025, 0.03, 0, 0.9); for (const s of [-1, 1]) F.ink(0x4f6a28, SURF.plain, 0.1).box(s * 0.055, 0.03, 0.03, 0.018, 0.028, 0.045).ink(0xd9b94a, SURF.plain, 0).box(s * 0.026, 0.092, -0.06, 0.011, 0.011, 0.011);
  const hat = K.live(M, HAT.x, K.y(HAT.x, HAT.z), HAT.z, 0), frog = K.live(F, HAT.x, K.y(HAT.x, HAT.z), HAT.z, 0), T = { hat, frog, n: 0, t: 1, from: [HAT.x, HAT.z], to: [HAT.x, HAT.z], off: 0, rest: 0, x: HAT.x, z: HAT.z };
  const put = () => { const u = T.t, k = Math.min(1, u), x = T.from[0] + (T.to[0] - T.from[0]) * k, z = T.from[1] + (T.to[1] - T.from[1]) * k; spot.x = T.x = x; spot.z = T.z = z; hat.position.set(x, K.y(x, z) + HAT.lies + Math.sin(Math.PI * k) * 0.5, z); hat.rotation.x = Math.sin(Math.PI * k) * 0.28; };
  const hop = () => { const p = G.player.pos, a = toward(p.x, p.z, T.x, T.z), L = HAT.hop; for (const o of [0, 0.6, -0.6, 1.2, -1.2, 2]) { const x = T.x - Math.sin(a + o) * L, z = T.z - Math.cos(a + o) * L; if (!K.clear(x, z, 0.5)) continue; T.from = [T.x, T.z]; T.to = [x, z]; T.t = 0; T.n++; T.rest = 0.75; hat.rotation.y = a + o; K.say('step_grass', T.x, K.y(T.x, T.z), T.z, 0.9); return; } T.n = HAT.hops; };
  const spot = K.spot({ id: 'lift', x: HAT.x, z: HAT.z, r: 1.7, label: 'Pick up the hat', when: () => !K.is() && T.t >= 1, act() {
    K.set(); const y = K.y(T.x, T.z), t = toward(T.x, T.z, G.player.pos.x, G.player.pos.z); T.off = 0.01; T.a = t + Math.PI + 0.5; frog.position.set(T.x, y, T.z); frog.rotation.y = T.a; frog.visible = true; hat.visible = false; K.say('pickup', T.x, y, T.z, 0.7); K.pay(T.x - Math.sin(t) * 0.3, y + 0.2, T.z - Math.cos(t) * 0.3, 0, { yaw: t }); } });
  return {
    T, hop,
    sync() { T.n = 0; T.t = 1; T.off = 0; T.rest = 0; T.from = T.to = [HAT.x, HAT.z]; put(); frog.visible = false; hat.visible = !K.is(); },
    tick(dt) {
      if (T.off) { /* away over the grass in long hops, and gone in it */
        T.off += dt; const k = (T.off * 1.7) % 1, x = frog.position.x - Math.sin(T.a) * 2.6 * dt, z = frog.position.z - Math.cos(T.a) * 2.6 * dt; frog.position.set(x, K.y(x, z) + Math.sin(Math.PI * k) * 0.35, z); if (T.off > 5) { T.off = 0; frog.visible = false; } return; }
      if (K.is()) return; T.rest -= dt;
      if (T.t < 1) { T.t = Math.min(1, T.t + dt / 0.42); put(); if (T.t >= 1) K.say('step_grass', T.x, K.y(T.x, T.z), T.z, 0.6); }
      else if (T.n < HAT.hops && T.rest <= 0 && near(T.x, T.z) < HAT.near) hop();
      else { hat.position.y = damp(hat.position.y, K.y(T.x, T.z) + HAT.lies + (T.n >= HAT.hops && Math.sin(G.t * 3) > 0.94 ? 0.05 : 0), 18, dt); }
    },
  };
} });
