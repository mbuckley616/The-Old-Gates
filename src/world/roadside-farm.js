/* global THREE */
// Two things in the fields between Ashenmoor and the burnt farm (Session 3872; world/roadside.js). Bram's first errand is five hundred metres of grass, walked there and back in the
// first quarter of an hour, and nothing stood in it. Each of these says something of what is ahead to one who looks, and neither says it in words:
//   the load     a hand cart on its side with a wheel off it, a third of the way out, and a sack dropped here and there in the grass from it on toward the smoke. What they missed is under it
//   the butt     a scarecrow in the last field, stuck with arrows, every one of them come from the farm: somebody down there has a bow, and has been passing the time
// Every place and number is a first guess.
import { G } from '../game/ctx.js';
import { SURF } from './kit.js';
import { rng } from '../core/util.js';
import { road, toward } from './roadside.js';

export const LOAD = { x: -196, z: 238 }, BUTT = { x: -404, z: 322 }, FARM = { x: -513, z: 350 };
const WOOD = 0x6d5a41, DARK = 0x3a2f24, SACK = 0x9c8a62;

road({ id: 'load', region: 'vale', at: [LOAD.x, LOAD.z], build(K) {
  const { x, z } = LOAD, y = K.y(x, z), M = K.M(21), R = rng('rs:load'), on = toward(x, z, FARM.x, FARM.z), yaw = on + 0.7;
  /* the cart on its side: its bed stands up as a wall, one wheel in the air, the other flat in the grass, a shaft snapped */
  M.at(x, y, z, yaw).ink(WOOD, SURF.wood, 0.12).box(0, 0.5, 0, 0.95, 0.52, 0.05); for (const s of [-1, 1]) M.box(s * 0.92, 0.5, 0.2, 0.04, 0.5, 0.2);
  M.ink(DARK, SURF.wood, 0.1).box(0, 1.03, 0.2, 0.95, 0.04, 0.2).box(0, 0.05, 0.2, 0.95, 0.05, 0.2).box(1.55, 0.3, 0.02, 0.75, 0.035, 0.035).box(1.3, 0.93, 0.02, 0.4, 0.035, 0.035);
  const wheel = (put) => { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put(Math.cos(a) * 0.46, Math.sin(a) * 0.46, a, 0.05, 0.125); } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put(Math.cos(a) * 0.23, Math.sin(a) * 0.23, a, 0.22, 0.025); } };
  const wx = x + Math.cos(yaw) * -1.7 + 0.4, wz = z + 1.5, wy = K.y(wx, wz); M.ink(DARK, SURF.wood, 0.12); M.at(wx, wy + 0.09, wz, 0.4); wheel((u, v, a, r, t) => M.box(u, 0, v, r, 0.04, t, -a, 1)); M.drum(0, -0.08, 0, 0.09, 0.08, 0.2, 8);
  /* sacks that fell out of it */
  M.ink(SACK, SURF.cloth, 0.12); for (const [u, v, h, t] of [[-0.5, 0.95, 0.2, 0.3], [0.25, 1.15, 0.17, 1.2], [0.9, 0.8, 0.21, 2.1]]) M.at(x, y, z, yaw).box(u, h, v, 0.34, h, 0.22, t, 0.7);
  /* what was in it went on, and not all of it got there: a sack every so often in the grass, in a line toward the smoke */
  const ux = -Math.sin(on), uz = -Math.cos(on); for (const d of [9, 21, 38, 61, 93]) { const px = x + ux * d + R.range(-1.6, 1.6), pz = z + uz * d + R.range(-1.6, 1.6); if (K.clear(px, pz, 0.7)) M.at(px, K.y(px, pz), pz, R.range(0, 6)).ink(SACK, SURF.cloth, 0.12).box(0, 0.17, 0, 0.36, 0.2, 0.23, 0, 0.72).ink(0x7d6a45, SURF.cloth, 0.1).box(0.4, 0.17, 0, 0.07, 0.07, 0.08); }
  K.still(M); K.Z.box(x, z, 0.98, 0.3, yaw, y - 1, y + 1.08);
  const ax = x + Math.sin(yaw) * 0.8, az = z + Math.cos(yaw) * 0.8;
  K.spot({ id: 'under', x: ax, z: az, r: 1.9, label: 'Look under the cart', when: () => !K.is(), act() { K.set(); K.say('timber_groan', x, y, z, 0.4); K.pay(ax, y + 0.3, az, 0, { yaw: toward(ax, az, G.player.pos.x, G.player.pos.z) }); } });
  return { at: [ax, az] };
} });

road({ id: 'butt', region: 'vale', at: [BUTT.x, BUTT.z], build(K) {
  const { x, z } = BUTT, y = K.y(x, z), M = K.M(22), A = K.M(23), yaw = toward(x, z, FARM.x, FARM.z), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  M.at(x, y, z, yaw).ink(DARK, SURF.wood, 0.12).box(0, 1.0, 0, 0.055, 1.05, 0.055, 0.1).box(0, 1.42, 0, 0.78, 0.04, 0.04, 0, 0.95);
  M.ink(0x7d6a45, SURF.cloth, 0.14).box(0, 1.17, 0, 0.27, 0.36, 0.15, 0, 0.8); for (const s of [-1, 1]) M.box(s * 0.48, 1.41, 0, 0.24, 0.085, 0.08, 0, 1);
  M.ink(0xb39a58, SURF.thatch, 0.16).drum(0, 1.62, 0, 0.13, 0.16, 0.27, 9).drum(0, 1.86, 0, 0.34, 0.3, 0.03, 12).drum(0, 1.89, 0, 0.17, 0.12, 0.16, 9); for (const s of [-1, 1]) M.box(s * 0.76, 1.39, 0, 0.09, 0.05, 0.05); M.box(0, 0.76, 0, 0.2, 0.08, 0.1);
  /* the arrows: five in it, three in the ground behind, that went by */
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), stuck = (px, py, pz, pitch, off) => { A.m.makeRotationFromEuler(E.set(pitch, yaw + off, 0)).setPosition(px, py, pz); A.ink(0x8a734c, SURF.plain, 0.05).box(0, 0, -0.28, 0.011, 0.011, 0.28, 0, 1).ink(0xd8d2c0, SURF.plain, 0.05).box(0, 0, -0.49, 0.005, 0.04, 0.07, 0, 1).box(0, 0, -0.49, 0.04, 0.005, 0.07, 0, 1); };
  for (const [u, h, p, o] of [[-0.12, 1.28, 0.1, 0.05], [0.09, 1.05, 0.16, -0.08], [0.16, 1.36, 0.06, 0.1], [-0.03, 1.74, 0.12, 0], [-0.46, 1.42, 0.14, 0.04]]) stuck(x + fz * -u + fx * 0.1, y + h, z + fx * u + fz * 0.1, p, o);
  for (const [u, d] of [[0.9, 1.6], [-0.7, 2.6], [0.2, 3.8]]) { const px = x - fx * d - fz * u, pz = z - fz * d + fx * u; stuck(px, K.y(px, pz) + 0.02, pz, 0.75, u * 0.1); }
  K.still(M); const arrows = K.still(A, 'butt:arrows'); K.Z.circle(x, z, 0.24, y - 1, y + 2);
  const show = () => { arrows.visible = !K.is(); };
  K.spot({ id: 'pull', x, z, r: 2, label: 'Pull out the arrows', when: () => !K.is(), act() { K.set(); show(); K.say('timber_groan', x, y, z, 0.25); const t = toward(x, z, G.player.pos.x, G.player.pos.z); K.pay(x - Math.sin(t) * 0.5, y + 0.9, z - Math.cos(t) * 0.5, 0, { loot: [['arrow', 8]], yaw: t }); } });
  return { arrows, sync: show };
} });
