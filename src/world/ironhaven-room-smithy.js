/* global THREE */
import { Mesher, SURF } from './kit.js';
export const SMITHY = {
  id: 'iron-smithy', name: 'Wulfric’s Armory', within: 'Within Wulfric’s Armory',
  door: { x: -86.0, z: -312.6, y: 243.53, yaw: Math.PI / 2 }, spot: { x: -85.7, z: -312.6, r: 1.5 },
  stand: [0, -1, 0], plan: [[-10, -14, 10, 0]],
  build(g, zone) {
    const M = new Mesher(3570); M.ink(0x55575c, SURF.slab).box(0, -0.1, -7, 10, 0.1, 7); M.ink(0x4c4e54, SURF.stone).box(0, 3, 0.1, 10, 3, 0.1).box(0, 3, -14.1, 10, 3, 0.1).box(-10.1, 3, -7, 0.1, 3, 7).box(10.1, 3, -7, 0.1, 3, 7);
    zone.box(0, 0.3, 10.5, 0.3); zone.box(0, -14.3, 10.5, 0.3); zone.box(-10.3, -7, 0.3, 7.5); zone.box(10.3, -7, 0.3, 7.5);
    g.add(M.mesh('iron-smithy')); return {};
  },
  /* its door, in the east end of the open forge: the street had none */
  outside(g) {
    const M = new Mesher(3571); M.at(-85.1, 243.53, -312.6, -Math.PI / 2);
    M.ink(0x74757a, SURF.slab, 0.04).box(-0.85, 1.35, 0.12, 0.17, 1.35, 0.14).box(0.85, 1.35, 0.12, 0.17, 1.35, 0.14).box(0, 2.82, 0.14, 1.2, 0.17, 0.18); M.ink(0x3f342b, SURF.wood, 0.1); for (let i = 0; i < 5; i++) M.box(-0.544 + i * 0.272, 1.32, 0.05, 0.132, 1.32, 0.04);
    M.ink(0x1d1f23, SURF.plain, 0.02); for (const y of [0.45, 1.35, 2.25]) M.box(0, y, 0.1, 0.66, 0.05, 0.015); M.box(0.48, 1.12, 0.13, 0.035, 0.13, 0.03);
    g.add(M.mesh('ironhaven:rooms:armory-door'));
  },
  jumps: () => ({ 'ironhaven-smithy': { name: 'Ironhaven: the smithy', what: 'inside Wulfric’s Armory, in the Hammers', hour: 15, zone: 'iron-smithy', say: 'Wulfric’s Armory, in the Hammers.', at: [0, -1.2, 0], y: 0, setup() {} } }),
};
