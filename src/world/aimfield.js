/* global THREE */
// A practice field for a staff, a wand and a bow (Session 3896), on the vale's south field and on the jump-in `aim-magic` alone: five painted butts from six
// metres to forty-six, one of them up on a post, and two walls with an outlaw behind each: one hides him whole, over the other his head and shoulders show.
// A test's furniture, as world/ridecourse.js is: put by when the link is left, and taken away freely.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { GUESTS, KINDS } from '../actors/foes.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';

/* where you stand; the butts: x, z and how high the middle is over the ground; the walls: x, z, half its width, how high */
export const AIM = { from: [600, 604], butts: [[597.6, 598, 1.4], [601.5, 592, 1.4], [597, 582, 4.6], [607.5, 570, 1.5], [598.5, 558, 1.6]], r: 0.7, walls: [[609, 588, 2.4, 2.7], [590, 588, 2.4, 1.2]], behind: 1.3 };
const man = (n, [x, z], more) => ({ k: KINDS.bandit, flag: 'aim_field', row: () => ({ id: 'aim:' + n, kind: 'bandit', x, z: z - AIM.behind, yaw: 0, sight: 4, stay: true, ...more }) });
Object.assign(GUESTS, { 'aim:hidden': man('hidden', AIM.walls[0], { weapon: 'sword' }), 'aim:low': man('low', AIM.walls[1], { weapon: 'axe' }) });

let group = null, on = false; const solids = [];
function build() {
  const Z = Zones.vale, M = new Mesher(3896), WOOD = 0x6b563f, STONE = 0x8b8475;
  for (const [x, z, up] of AIM.butts) {
    const y = heightAt(x, z), c = up; M.at(x, y, z, Math.PI / 2);
    for (const s of [-1, 1]) M.ink(WOOD, SURF.wood, 0.1).box(-0.16, (c - 0.3) / 2, s * 0.45, 0.06, (c + 0.5) / 2, 0.06);
    M.ink(0xb39a62, SURF.wood, 0.1).log(0, c, 0, AIM.r, 0.12, 20).ink(0x7d2117, SURF.wood, 0.05).log(0, c, 0, AIM.r * 0.66, 0.135, 20).ink(0xd9cda8, SURF.wood, 0.05).log(0, c, 0, AIM.r * 0.36, 0.15, 16).ink(0x2b211a, SURF.wood, 0.05).log(0, c, 0, AIM.r * 0.13, 0.165, 12);
    solids.push(Z.box(x, z, AIM.r * 0.95, 0.13, 0, y + c - AIM.r, y + c + AIM.r));
    for (const s of [-1, 1]) solids.push(Z.box(x + s * 0.45, z + 0.16, 0.07, 0.07, 0, y - 0.3, y + c));
  }
  for (const [x, z, w, h] of AIM.walls) {
    const y = heightAt(x, z); M.at(x, y, z).ink(STONE, SURF.stone, 0.1).box(0, h / 2 - 0.4, 0, w, h / 2 + 0.3, 0.28).ink(0x9d9684, SURF.stone, 0.08).box(0, h - 0.05, 0, w + 0.08, 0.05, 0.34);
    solids.push(Z.box(x, z, w, 0.28, 0, y - 1, y + h));
  }
  group = new THREE.Group(); group.name = 'aimfield'; group.add(M.mesh('aimfield')); G.scene.add(group);
}
function sync() { const v = !!(S.w && S.w.flags.aim_field) && G.zone === 'vale'; if (v && !group) build(); if (v !== on) { on = v; if (group) group.visible = v; } for (const s of solids) s.dead = !v; }
G.on('foes', sync);
