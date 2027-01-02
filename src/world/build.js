/* global THREE */
// What stands in the vale: Ashenmoor's lime-and-thatch houses, the forge, the oratory and its round tower, field walls,
// the bridge over An Dearg, the crypt on the hill, the ruined watchtower, the Crown's camp and the North Door itself.
import { topSteps } from './tops.js';
import * as Land from './land.js';
import { Zones } from './collide.js';
import { Mesher, SURF } from './kit.js';
import { glowMesher, glowMesh } from './glow.js';   /* the North Door's cuts, in the gate's own light (Session 3514) */
import { buildHamlet } from './hamlet.js';
import { lodge } from './lodgings.js';   /* the inn's chamber let by the week (Session 3603), on a line of its own */
import { buildAqueduct } from './aqueduct.js';
import { buildFarmstead } from './farmstead.js';
import { buildHarbour } from './harbour.js';
import { buildWreck } from './wreck.js';
import { buildShrine } from './shrine.js';
import { buildBarrowSteps } from './barrow.js';
import { herbRows } from './herbs.js';   /* where yarrow and bluecap grow (Session 3495) */
import { buildHermitage } from './hermitage.js';   /* the hermit's garden in the glen behind the crypt hill (Session 3417) */
import { buildMill } from './mill.js';   /* the old windmill over the pasture south-west of the village (Session 3440) */
import { buildWoodcut } from './woodcut.js';   /* the woodcutters' clearing south of the farm (Session 3505), on a line of its own */
import { buildQuarry } from './quarry.js';   /* the old quarry in the south ridge (Session 3506), on a line of its own */
import { buildRath } from './rath.js';   /* the ring fort under the west scarp (Session 3551), on a line of its own */
import { buildWhale } from './whale.js';   /* the whale's bones on the south-east strand (Session 3557), on a line of its own */
import { buildSwallowSteps } from './sinkhole.js';   /* the swallow hole in the south meadow (Session 3559), on a line of its own */
import { dressStage } from './towerstage.js';   /* and what is left about at the round tower and the old theatre (Session 3666), on a line of its own */
import { dressChapel } from './chapelkeep.js';   /* what the chapel's grave robbers have left about (Session 3590), on a line of its own */
import { dressFour } from './valefour.js';   /* what the enemies of the four newest places have about them (Session 3565), on a line of its own */
import { buildOakSteps } from './oldoak.js';   /* the old oak in the south-west wood (Session 3560), on a line of its own */
import { buildChapel } from './chapel.js';   /* the chapel in the wood south of the bay (Session 3581), on a line of its own */
import { buildEngine } from './engine.js';   /* the old war engine in the wood north of the west road (Session 3608), on a line of its own */
import { buildColumnsSteps } from './columns.js';   /* the basalt columns in the dale south of the crypt hill (Session 3631), on a line of its own */
import { buildTower } from './roundtower.js';   /* the round tower at the foot of the south wood (Session 3637), on a line of its own */
import { buildTheatre } from './theatre.js';   /* the old theatre at the wood's edge south of the pasture (Session 3639), on a line of its own */
import { buildCaravan } from './caravan.js';   /* the broken caravan below the west road (Session 3692), on a line of its own */
import { buildBoulders } from './boulders.js';   /* the rockfall under the west mountain (Session 3695), on a line of its own */
import { buildMinehead } from './minehead.js';   /* the old mine head in the south wood (Session 3713), on a line of its own */
import { buildCrannog } from './crannog.js';   /* the crannog off the south-east shore (Session 3752), on a line of its own */
import { buildBarn } from './barn.js';   /* the old tithe barn in the west meadow (Session 3772), on a line of its own */
import { buildHuntLodge } from './huntlodge.js';   /* the old hunting lodge in the west wood (Session 3820), on a line of its own */
import { buildTiltyard } from './tiltyard.js';   /* the old tiltyard in the west meadow (Session 3865), on a line of its own */
import { buildCliffStair } from './cliffstair.js';   /* the cliff stair in the north-east wood (Session 3883), on a line of its own */
import { buildKeepworks } from './keepworks.js';   /* the unfinished keep on the far west heights (Session 3889), on a line of its own */
import { buildDovecote } from './dovecote.js';   /* the old dovecote under the west rock face (Session 4109), on a line of its own */
import { buildAshenWalls } from './ashenmoor-walls.js';   /* the village's garden walls and gates (Session 4193), on a line of its own */
import { buildAshenGreen } from './ashenmoor-green.js';
import { buildWayshrines, raiseShrine } from './wayshrines.js';   /* the vale's wayshrines (Session 3487), on a line of its own */
import { under } from './under.js';   /* what is heard in the wolves' den (Session 3404, second follow-up), on a line of its own */
import { buildStack } from './updraft.js';
import { buildStones } from './stones.js';
import { buildOldRoad } from './oldroad.js';   /* the old road over the bay (Session 3421), on a line of its own */
import { buildRedmouth } from './redmouth.js';   /* Redmouth's lift, big boat, rope and people (Session 3486), on a line of its own */
import { buildHollowSteps } from './hollow.js';
import { darkVale } from './cavedark.js';   /* the vale's caves gone dark (Session 3488), on a line of its own */
import { HOUSES, SITES, TORS, CELLAR, DEN, denLine, torParts, torWorld, torFoot, TALL, tallRoute, tallAt } from './layout.js';
import { buildCryptClimb } from './cryptclimb.js';
import { rng, fbm, drain } from '../core/util.js';
import { lambert } from '../render/shared.js';
import { stones as passStones } from './pass.js';
import { fallsMaterial } from './cascade.js';
import { buildValeCave } from './valecave.js';   /* the cave behind the falls (Session 3428), on a line of its own */

const Z = Zones.vale, H = (x, z) => Land.heightAt(x, z);
const C = { plaster: 0xd6cbb5, plaster2: 0xc9bc9e, plaster3: 0xe0d8c8, timber: 0x35271b, thatch: 0x8f7a4c, thatchEnd: 0x5f5030, stone: 0x8b867a, stoneD: 0x5d5b56, wood: 0x6a4a2e, woodD: 0x4a3320, door: 0x4b3420, slate: 0x4c4e55, crimson: 0x8c1d19, gilt: 0xb38d30, gate: 0x45434c, gateD: 0x33313a, iron: 0x2c2c30, hay: 0xc2a04a, canvas: 0xb9ab8c, dirt: 0x5a4a36 };
/* what of the village's mesh, solids and floors is whose, from and to: read by the burned village alone (world/burned.js; Session 3687) */
const mark = (M) => [M ? M.p.length / 3 : 0, Z.n, Z.floors.length];
const out = { parts: {}, smokes: [], fires: [], lamps: [], spots: [], herbs: [], chests: [], doors: [], chamber: null, fronts: {} };
const loc = (h, lx, lz) => [h.x + lx * Math.cos(h.yaw) + lz * Math.sin(h.yaw), h.z - lx * Math.sin(h.yaw) + lz * Math.cos(h.yaw)];

function windowAt(M, x, y, z, side) {
  M.ink(0x2a2218, SURF.window, 0);
  if (side) M.box(x, y, z, 0.035, 0.4, 0.36, 0, 1); else M.box(x, y, z, 0.36, 0.4, 0.035, 0, 1);
  M.ink(C.timber, SURF.wood);
  if (side) { M.box(x, y + 0.44, z, 0.06, 0.05, 0.44).box(x, y - 0.44, z, 0.07, 0.05, 0.46).box(x, y, z - 0.4, 0.06, 0.44, 0.045).box(x, y, z + 0.4, 0.06, 0.44, 0.045).box(x, y, z, 0.045, 0.4, 0.025); }
  else { M.box(x, y + 0.44, z, 0.44, 0.05, 0.06).box(x, y - 0.44, z, 0.46, 0.05, 0.07).box(x - 0.4, y, z, 0.045, 0.44, 0.06).box(x + 0.4, y, z, 0.045, 0.44, 0.06).box(x, y, z, 0.025, 0.4, 0.045); }
}
function barrel(M, x, z, s = 1) { const y = H(x, z); M.at(x, y, z).ink(C.wood, SURF.wood).drum(0, 0, 0, 0.34 * s, 0.38 * s, 0.45 * s, 9, false).drum(0, 0.45 * s, 0, 0.38 * s, 0.33 * s, 0.45 * s, 9, true); M.ink(C.iron).drum(0, 0.2 * s, 0, 0.385 * s, 0.39 * s, 0.05, 9, false).drum(0, 0.66 * s, 0, 0.385 * s, 0.375 * s, 0.05, 9, false); Z.circle(x, z, 0.4 * s, y - 1, y + 0.95 * s); }
function crate(M, x, z, s = 0.42, yaw = 0, up = 0) { const y = H(x, z) + up; M.at(x, y, z, yaw).ink(C.wood, SURF.wood).box(0, s, 0, s, s, s); M.ink(C.woodD, SURF.wood).box(0, s * 2, 0, s * 1.03, 0.03, s * 1.03).box(0, s, s, s * 1.02, 0.05, 0.02).box(0, s, -s, s * 1.02, 0.05, 0.02); if (!up) Z.box(x, z, s, s, yaw, y - 1, y + s * 2); }
function fence(M, ax, az, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.9)), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, y = H(x, z); M.at(x, y, z, yaw).ink(C.woodD, SURF.wood).box(0, 0.5, 0, 0.055, 0.6, 0.055); if (i < n) { const x2 = ax + (bx - ax) * (i + 1) / n, z2 = az + (bz - az) * (i + 1) / n, y2 = H(x2, z2), l = L / n / 2, dy = (y2 - y) / 2; M.at((x + x2) / 2, y + dy, (z + z2) / 2, yaw).ink(C.wood, SURF.wood).box(0, 0.82, 0, l, 0.04, 0.03).box(0, 0.45, 0, l, 0.04, 0.03); } }
  Z.wall(ax, az, bx, bz, 0.2, H((ax + bx) / 2, (az + bz) / 2) - 2, H((ax + bx) / 2, (az + bz) / 2) + 0.95);
}
function stoneWall(M, ax, az, bx, bz, R, hgt = 0.95, gap = null) {   /* `gap`: from and to, as shares of its length: a piece whose middle lies between them is left out */
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)), yaw = Math.atan2(-(bz - az), bx - ax);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = H(x, z), hh = hgt * R.range(0.85, 1.1), stone = R.chance(0.5); if (gap && t > gap[0] && t < gap[1]) continue;
    M.at(x, y, z, yaw).ink(stone ? C.stone : 0x7d7a70, SURF.stone, 0.12).box(0, hh / 2 - 0.3, 0, L / n / 2 + 0.03, hh / 2 + 0.3, 0.27);
    Z.box(x, z, L / n / 2, 0.3, yaw, y - 2, y + hh);
  }
}
function lampPost(M, x, z) { const y = H(x, z); M.at(x, y, z).ink(C.woodD, SURF.wood).box(0, 1.4, 0, 0.06, 1.4, 0.06).box(0.25, 2.7, 0, 0.3, 0.04, 0.04); M.ink(C.iron).box(0.5, 2.44, 0, 0.1, 0.02, 0.1).box(0.5, 2.7, 0, 0.02, 0.04, 0.02); M.ink(0xffb060, SURF.ember, 0).box(0.5, 2.54, 0, 0.07, 0.09, 0.07, 0, 1); out.lamps.push({ x: x + 0.5, y: y + 2.54, z }); Z.circle(x, z, 0.12); }
function bench(M, x, z, yaw) { const y = H(x, z); M.at(x, y, z, yaw).ink(C.wood, SURF.wood).box(0, 0.44, 0, 0.8, 0.035, 0.2).box(-0.65, 0.2, 0, 0.05, 0.22, 0.17).box(0.65, 0.2, 0, 0.05, 0.22, 0.17); Z.box(x, z, 0.8, 0.22, yaw, y - 1, y + 0.5); }
function hay(M, x, z, yaw) { const y = H(x, z); M.at(x, y, z, yaw).ink(C.hay, SURF.thatch).log(0, 0.6, 0, 0.6, 0.55, 10); Z.circle(x, z, 0.65, y - 1, y + 1.2); }
function banner(M, x, z, hgt, yaw, col = C.crimson) {
  const y = H(x, z); M.at(x, y, z, yaw).ink(C.woodD, SURF.wood).drum(0, 0, 0, 0.07, 0.05, hgt, 6).box(0, hgt - 0.25, 0, 0.75, 0.035, 0.035);
  const w = 0.62, t = hgt - 0.3, b = hgt - 0.3 - hgt * 0.42;
  M.ink(col, SURF.cloth).cloth([-w, t, 0.02], [w, t, 0.02], [w, b, 0.02], [-w, b, 0.02], 1);
  M.ink(C.gilt, SURF.cloth).cloth([-0.16, t - 0.2, 0.05], [0.16, t - 0.2, 0.05], [0.16, b + 0.3, 0.05], [-0.16, b + 0.3, 0.05], 1.02);
  Z.circle(x, z, 0.12);
}
function tent(M, x, z, yaw, col, s = 1) { const y = H(x, z); M.at(x, y, z, yaw).ink(col, SURF.cloth, 0.1).roof(0, 0.02, 0, 2.1 * s, 1.5 * s, 1.9 * s, 0, 0x1a1512, 0.02); M.ink(C.woodD, SURF.wood).box(-2.1 * s, 1.0 * s, 0, 0.04, 1.0 * s, 0.04).box(2.1 * s, 1.0 * s, 0, 0.04, 1.0 * s, 0.04); Z.box(x, z, 2.0 * s, 1.3 * s, yaw, y - 1, y + 2); }
function campfire(M, x, z) { const y = H(x, z); M.at(x, y, z); M.ink(C.stoneD, SURF.stone); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.box(Math.cos(a) * 0.62, 0.08, Math.sin(a) * 0.62, 0.14, 0.12, 0.11, a); } M.ink(0x2a1a10, SURF.wood).log(0, 0.16, 0, 0.07, 0.45, 6, 0.5).log(0, 0.2, 0, 0.07, 0.45, 6, 2.1).log(0, 0.24, 0, 0.06, 0.4, 6, 3.6); M.ink(0xff8030, SURF.ember, 0).box(0, 0.1, 0, 0.3, 0.06, 0.3, 0.4, 1); out.fires.push({ x, y: y + 0.25, z, r: 1 }); Z.circle(x, z, 0.6, y - 1, y + 0.5); }

/* A house you can go into (backlog 3.1; Session 3210): the walls are a shell with a lining, the door a leaf of its own on
   a hinge that swings in as you come near, and the room is furnished and lit from within, open to the rafters under the
   thatch as OG-115's cottages are. Drawn in the house's own frame: x along its length, -z out of its door. The room's
   own light is laid on in the shader (`Mesher.lit`), so it is warm by day as well as by night; at night its hearth is one
   of the vale's fires besides. One house has one so far, Edna's: a healer's, after OG-115 and OG-141's cottage. */
const t = 0.22;
function* roomSteps(M, h, o) {
  const { gy, w, d, base, top, rise, dx, dw, dh } = o, F = base, ix = w - t, iz = d - t, R = rng('room:' + h.id);
  const P = (lx, lz) => loc(h, lx, lz), home = () => M.at(h.x, gy, h.z, h.yaw);
  // the faces of a wall, upright: across x at z (s, the way it faces, -1 or 1), or across z at x
  const zF = (x0, x1, y0, y1, z, s, f = 0.8) => s < 0 ? M.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], f, f, 1, 1) : M.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], f, f, 1, 1);
  const xF = (z0, z1, y0, y1, x, s, f = 0.8) => s < 0 ? M.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], f, f, 1, 1) : M.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], f, f, 1, 1);
  const dL = dx - dw, dR = dx + dw, dT = F + dh * 2, inn = h.kind === 'inn', forge = h.kind === 'forge', U = F + 2.7;
  home();
  // the shell, seen from outside: the door's side round its opening, and the other three whole
  M.ink(o.plaster, SURF.plaster, 0.04);
  zF(-w, dL, F, top, -d, -1, 0.78); zF(dR, w, F, top, -d, -1, 0.78); zF(dL, dR, dT, top, -d, -1, 1);
  zF(-w, w, F, top, d, 1, 0.78); xF(-d, d, F, top, -w, -1, 0.78); xF(-d, d, F, top, w, 1, 0.78);
  // the lining, seen from within, and the reveal of the doorway through the wall's thickness
  const hearth = { x: ix - 0.36, y: F + 0.5, z: d * 0.15 }, hw = P(hearth.x, hearth.z);
  const LIT = { x: hw[0], y: gy + hearth.y + 0.4, z: hw[1], r: h.kind === 'forge' ? 4.2 : inn ? 4.4 : 3.0, base: h.kind === 'forge' ? 0.4 : inn ? 0.24 : 0.35 }; M.lit = LIT;
  // the inn is lit in pools (OG-108's Gatelander inn): its hearth, a lantern over the bar, one over the long table, one on the landing
  // the forge is lit by its fire in the room (OG-043's smithy), and in pools by two lanterns and the candles on the bench and the table
  if (forge) { const q = P(ix - 0.72, hearth.z); Object.assign(LIT, { x: q[0], y: gy + F + 1.0, z: q[1], r: 3.6, base: 0.2 });
    LIT.also = [[-1.9, -1.0, top - 0.74, 2.4], [1.5, 1.4, top - 0.74, 2.4], [-ix + 0.63, -0.7, F + 1.07, 1.3], [-ix + 0.63, 0.8, F + 1.07, 1.3], [1.12, 1.2, F + 0.9, 1.2]].map(([x, z, y, r]) => { const q2 = P(x, z); return { x: q2[0], y: gy + y, z: q2[1], r, base: 0.2 }; }); }
  if (inn) LIT.also = [[-3.9, 0.6, U - 0.8, 3.0], [1.95, -0.6, U - 0.8, 3.2], [4.4, 3.0, U + 1.6, 2.6], [0.9, -3.75, U - 0.85, 1.7], [-5.2, -3.75, U - 0.85, 1.7], [-1.6, 3.75, U - 0.85, 1.7], [4.6, 3.75, U - 0.85, 1.7], [-5.9, 0.05, U + 0.95, 1.4], [-4.55, -3.72, U + 0.72, 1.2]].map(([x, z, y, r]) => { const q = P(x, z); return { x: q[0], y: gy + y, z: q[1], r, base: 0.24 }; });
  M.ink(forge ? 0x8a7c66 : 0xd9cfb9, SURF.plaster, 0.05); /* the forge's is darkened by its smoke */
  if (inn || forge) { // in pieces of a metre or so, so that its pools of light fall on the walls too
    const ys = inn ? [F, F + 1.2, U, top] : [F, F + 0.9, F + 1.8, top], cut = (a, b) => { const n = Math.max(1, Math.round((b - a) / 1.0)), o = []; for (let i = 0; i < n; i++) o.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); return o; };
    const zS = (x0, x1, y0, y1, z, s) => { for (const [a, b] of cut(x0, x1)) for (let j = 0; j < 3; j++) { const p0 = Math.max(y0, ys[j]), p1 = Math.min(y1, ys[j + 1]); if (p1 > p0) zF(a, b, p0, p1, z, s); } };
    const xS = (z0, z1, y0, y1, x, s) => { for (const [a, b] of cut(z0, z1)) for (let j = 0; j < 3; j++) { const p0 = Math.max(y0, ys[j]), p1 = Math.min(y1, ys[j + 1]); if (p1 > p0) xF(a, b, p0, p1, x, s); } };
    zS(-ix, dL, F, top, -iz, 1); zS(dR, ix, F, top, -iz, 1); zF(dL, dR, dT, top, -iz, 1, 1);
    zS(-ix, ix, F, top, iz, -1); xS(-iz, iz, F, top, -ix, 1); xS(-iz, iz, F, top, ix, -1);
  } else {
  zF(-ix, dL, F, top, -iz, 1); zF(dR, ix, F, top, -iz, 1); zF(dL, dR, dT, top, -iz, 1, 1);
  zF(-ix, ix, F, top, iz, -1); xF(-iz, iz, F, top, -ix, 1); xF(-iz, iz, F, top, ix, -1);
  }
  const slope = (rise + 0.45) / (d + 0.62), iR = slope * iz;
  M.gable(-ix, top, 0, iz, iR, 0, 1).gable(ix, top, 0, iz, iR, 0, -1);
  M.ink(C.timber, SURF.wood, 0.05);
  xF(-d, -iz, F, dT, dL, 1, 1); xF(-d, -iz, F, dT, dR, -1, 1); M.quad([dL, dT, -d], [dR, dT, -d], [dR, dT, -iz], [dL, dT, -iz]);
  // the floor: flags, worn darker toward the walls
  if (!inn && !forge) M.ink(0x7a7366, SURF.stone, 0.1).quad([-ix, F + 0.01, iz], [ix, F + 0.01, iz], [ix, F + 0.01, -iz], [-ix, F + 0.01, -iz], 0.8, 0.8, 0.8, 0.8);
  M.ink(0x6e6457, SURF.stone, 0.1).quad([dL, F + 0.01, -iz], [dR, F + 0.01, -iz], [dR, F + 0.01, -d], [dL, F + 0.01, -d]);
  // the underside of the thatch, its rafters, the ridge and two tie beams
  M.ink(0x6a5a3a, SURF.thatch, 0.1);
  M.quad([-ix, top, -iz], [ix, top, -iz], [ix, top + iR, 0], [-ix, top + iR, 0], 0.7, 0.7, 1, 1).quad([ix, top, iz], [-ix, top, iz], [-ix, top + iR, 0], [ix, top + iR, 0], 0.7, 0.7, 1, 1);
  M.ink(C.timber, SURF.wood, 0.08);
  const nR = Math.round(ix * 2 / 0.85);
  for (let i = 0; i <= nR; i++) {
    const x = -ix + 0.06 + i * (ix * 2 - 0.12) / nR, a = x - 0.06, b = x + 0.06, k = 0.05;
    M.quad([a, top - k, -iz], [b, top - k, -iz], [b, top + iR - k, 0], [a, top + iR - k, 0]).quad([b, top - k, iz], [a, top - k, iz], [a, top + iR - k, 0], [b, top + iR - k, 0]);
    M.quad([b, top - k, -iz], [b, top + iR - k, 0], [b, top + iR, 0], [b, top, -iz]).quad([a, top - k, iz], [a, top + iR - k, 0], [a, top + iR, 0], [a, top, iz]);
  }
  M.box(0, top + iR - 0.12, 0, ix, 0.1, 0.1);
  const ties = h.kind === 'forge' ? [-1.9, 1.5] : [-1.55, 1.25]; for (const x of ties) M.box(x, top - 0.08, 0, 0.1, 0.1, iz);
  M.box(0, top - 0.06, -iz + 0.06, ix, 0.07, 0.06).box(0, top - 0.06, iz - 0.06, ix, 0.07, 0.06);
  // the windows from within: the pane (bright by day, dark at night), a deep sill and a frame
  const pane = (x, z, side, s, y = F) => {
    M.ink(0xffffff, SURF.pane, 0);
    if (side) xF(z - 0.36, z + 0.36, y + 1.0, y + 1.8, x + s * 0.01, s, 1); else zF(x - 0.36, x + 0.36, y + 1.0, y + 1.8, z + s * 0.01, s, 1);
    M.ink(C.timber, SURF.wood, 0.05);
    if (side) M.box(x + s * 0.06, y + 0.98, z, 0.08, 0.04, 0.46).box(x + s * 0.03, y + 1.82, z, 0.04, 0.04, 0.44).box(x + s * 0.03, y + 1.4, z, 0.03, 0.4, 0.025);
    else M.box(x, y + 0.98, z + s * 0.06, 0.46, 0.04, 0.08).box(x, y + 1.82, z + s * 0.03, 0.44, 0.04, 0.04).box(x, y + 1.4, z + s * 0.03, 0.025, 0.4, 0.03);
  };
  for (const wx of [-1, 1]) { const x = wx * w * 0.62; if (Math.abs(x - dx) > dw + 0.7) pane(x, -iz, 0, 1); pane(wx * w * 0.5, iz, 0, -1); if (inn) pane(wx * w * 0.5, iz, 0, -1, U - 0.2); }
  if (!inn) pane(-ix, 0, 1, 1); /* the inn's end window is upstairs, in a room of its own */
  // what stops a body, in the room's own frame
  const B = (lx, lz, ax, az, y0, y1) => { const q = P(lx, lz); Z.box(q[0], q[1], ax, az, h.yaw, gy + y0, gy + y1); };
  // the hearth at the chimney's end: jambs, a mantel beam, a hood up into the roof, a pot over the fire
  const hx = hearth.x, hz = hearth.z;
  if (!inn && !forge) { /* the inn's is its great hearth, in `innRoom`; the forge's is a smith's, in `forgeRoom` */
  M.ink(C.stone, SURF.stone, 0.12).box(hx, F + 0.55, hz - 0.66, 0.36, 0.55, 0.15).box(hx, F + 0.55, hz + 0.66, 0.36, 0.55, 0.15);
  M.ink(0x6f6a5f, SURF.stone, 0.12).box(hx + 0.08, F + 1.95, hz, 0.3, 0.72, 0.62).box(hx - 0.4, F + 0.025, hz, 0.42, 0.025, 0.95);
  M.ink(0x1b1714, 0, 0.05).box(ix - 0.04, F + 0.55, hz, 0.04, 0.55, 0.52).box(hx, F + 1.12, hz, 0.36, 0.02, 0.52);
  M.ink(C.timber, SURF.wood).box(hx - 0.08, F + 1.17, hz, 0.42, 0.07, 0.84);
  M.ink(0x2a1a10, SURF.wood).log(hx, F + 0.1, hz, 0.07, 0.34, 6, 0.4).log(hx, F + 0.14, hz, 0.06, 0.3, 6, 2.3);
  M.ink(C.iron).drum(hx, F + 0.45, hz, 0.14, 0.19, 0.24, 9).box(hx, F + 0.82, hz, 0.01, 0.28, 0.01);
  for (const [k, v] of [[0.1, 0x8a6a3a], [0.32, 0x6a7a8a], [-0.25, 0x9a8a6a], [-0.45, 0x5a6a4a]]) M.ink(v, SURF.plain, 0.1).drum(hx - 0.12, F + 1.24, hz + k, 0.05, 0.04, 0.12 + Math.abs(k) * 0.1, 7);
  M.lit = null; M.ink(0xff7020, SURF.ember, 0).box(hx, F + 0.06, hz, 0.24, 0.05, 0.3, 0.3, 1); M.lit = LIT;
  out.fires.push({ x: hw[0], y: gy + F + 0.15, z: hw[1], r: 0.55 });
  }
  yield; if (forge) yield* forgeRoomSteps(M, { h, gy, F, ix, iz, top, iR, dx, dw, dL, dR, hx: hearth.x, hz: hearth.z, lit: LIT, B, R, P });
  else if (inn) yield* innRoomSteps(M, { h, gy, F, U, ix, iz, top, iR, dx, dL, dR, hx: hearth.x, hz: hearth.z, lit: LIT, B, R, P, zF, xF, pane });
  else if (h.fit) homeRoom(M, { h, gy, F, ix, iz, top, dx, dw, hx: hearth.x, hz: hearth.z, lit: LIT, B, R, P });
  else {
  // a rug before it
  M.ink(0x7a3328, SURF.cloth, 0.06).box(hx - 1.35, F + 0.02, hz, 0.6, 0.012, 0.85); M.ink(0xa58a4a, SURF.cloth).box(hx - 1.35, F + 0.025, hz, 0.45, 0.01, 0.7, 0, 1); M.ink(0x7a3328, SURF.cloth, 0.06).box(hx - 1.35, F + 0.03, hz, 0.4, 0.01, 0.62, 0, 1);
  // the bed in the far corner, under a blue blanket, its head to the back wall
  const bx = -ix + 0.55, bz = iz - 1.06;
  M.ink(C.wood, SURF.wood).box(bx, F + 0.28, bz, 0.5, 0.1, 1.02);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(bx + sx * 0.46, F + 0.2, bz + sz * 0.98, 0.04, 0.2, 0.04);
  M.box(bx, F + 0.5, iz - 0.05, 0.5, 0.5, 0.04).box(bx, F + 0.36, bz - 1.02, 0.5, 0.18, 0.035);
  M.ink(0xcbbf9f, SURF.cloth, 0.04).box(bx, F + 0.43, bz, 0.46, 0.06, 0.98);
  M.ink(0xdcd2bc, SURF.cloth, 0.04).box(bx, F + 0.53, iz - 0.3, 0.34, 0.06, 0.17);
  M.ink(0x34507a, SURF.cloth, 0.06).box(bx + 0.02, F + 0.5, bz - 0.28, 0.5, 0.05, 0.72); M.ink(0x5a6e8e, SURF.cloth).box(bx + 0.02, F + 0.555, bz + 0.38, 0.5, 0.012, 0.07);
  // the table, its stools, and her work on it: a mortar, bowls, jars, a candle and a bundle of herbs
  const tx = -0.95, tz = -0.35;
  M.ink(C.wood, SURF.wood).box(tx, F + 0.74, tz, 0.78, 0.035, 0.44);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(tx + sx * 0.68, F + 0.36, tz + sz * 0.35, 0.04, 0.36, 0.04);
  M.ink(C.woodD, SURF.wood).box(tx, F + 0.16, tz, 0.66, 0.025, 0.03);
  for (const [sx, sz] of [[tx - 0.4, tz - 0.78], [tx + 0.45, tz + 0.8]]) { M.ink(C.wood, SURF.wood).drum(sx, F + 0.42, sz, 0.2, 0.2, 0.05, 8); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.09; M.box(sx + Math.cos(a) * 0.13, F + 0.21, sz + Math.sin(a) * 0.13, 0.025, 0.21, 0.025); } }
  M.ink(0x8a8478, SURF.stone, 0.1).drum(tx + 0.35, F + 0.775, tz - 0.05, 0.1, 0.12, 0.1, 9, false).drum(tx + 0.35, F + 0.83, tz - 0.05, 0.08, 0.08, 0.02, 9); M.ink(0x6a5a40, SURF.wood).box(tx + 0.39, F + 0.92, tz - 0.05, 0.015, 0.1, 0.015, 0.4);
  M.ink(0x8a5a3a, SURF.plain, 0.08).drum(tx - 0.2, F + 0.775, tz + 0.1, 0.07, 0.12, 0.06, 9, false).drum(tx - 0.45, F + 0.775, tz - 0.15, 0.06, 0.1, 0.05, 9, false);
  for (const [k, v] of [[-0.6, 0x4a6a5a], [-0.5, 0x7a5a3a], [0.05, 0x5a4a6a]]) M.ink(v, SURF.plain, 0.1).drum(tx + k, F + 0.775, tz + 0.28, 0.05, 0.035, 0.16, 7);
  M.ink(0x5a6a3a, SURF.thatch, 0.2).log(tx + 0.1, F + 0.81, tz + 0.2, 0.04, 0.2, 5, 0.6);
  M.ink(0xe8dcc0, SURF.plain).drum(tx + 0.62, F + 0.775, tz + 0.25, 0.025, 0.025, 0.1, 6);
  M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(tx + 0.62, F + 0.9, tz + 0.25, 0.012, 0.025, 0.012, 0, 1); M.lit = LIT;
  // shelves on the back wall by the hearth, crowded with jars and pots
  const sx0 = -0.95, sx1 = 1.2, sxc = (sx0 + sx1) / 2, shw = (sx1 - sx0) / 2;
  M.ink(C.wood, SURF.wood);
  for (const y of [0.85, 1.32, 1.79]) M.box(sxc, F + y, iz - 0.16, shw, 0.02, 0.15);
  M.ink(C.woodD, SURF.wood).box(sx0, F + 0.95, iz - 0.16, 0.025, 0.95, 0.15).box(sx1, F + 0.95, iz - 0.16, 0.025, 0.95, 0.15);
  const JAR = [0x6a7a5a, 0x8a6a4a, 0x4a5a6a, 0xa08a5a, 0x7a4a3a, 0x5a6a4a, 0xb0a080, 0x3a4a3a];
  for (const y of [0.87, 1.34, 1.81]) for (let x = sx0 + 0.12; x < sx1 - 0.08;) { const r = R.range(0.04, 0.085), hgt = R.range(0.09, 0.24); M.ink(R.pick(JAR), SURF.plain, 0.12).drum(x + r, F + y, iz - 0.17 + R.range(-0.04, 0.04), r, r * R.range(0.55, 1), hgt, 7); x += r * 2 + R.range(0.02, 0.09); }
  // a dresser of baskets and a barrel by the door, a broom against the wall
  M.ink(0x8a6a3a, SURF.thatch, 0.1).drum(ix - 0.4, F, -iz + 0.45, 0.26, 0.3, 0.32, 10, false).drum(ix - 0.95, F, -iz + 0.35, 0.2, 0.24, 0.26, 10, false);
  M.ink(C.wood, SURF.wood).drum(-ix + 0.45, F, -iz + 0.45, 0.3, 0.33, 0.42, 9, false).drum(-ix + 0.45, F + 0.42, -iz + 0.45, 0.33, 0.3, 0.42, 9);
  M.ink(C.iron).drum(-ix + 0.45, F + 0.2, -iz + 0.45, 0.315, 0.32, 0.04, 9, false).drum(-ix + 0.45, F + 0.64, -iz + 0.45, 0.32, 0.315, 0.04, 9, false);
  M.ink(0x6a5a40, SURF.wood).box(-ix + 0.06, F + 0.7, -0.9, 0.015, 0.7, 0.015, 0); M.ink(0x9a8050, SURF.thatch).drum(-ix + 0.07, F, -0.9, 0.12, 0.02, 0.38, 6, false);
  // herbs drying from the tie beams, a bundle every hand's breadth or so, tied at the stalk
  const HERB = [0x5a6a3a, 0x6a7040, 0x7a6a4a, 0x4a5a3a, 0x8a7a5a, 0x6a5a6a];
  for (const x of [-1.55, 1.25]) for (let z = -iz + 0.5; z < iz - 0.4; z += R.range(0.22, 0.42)) {
    const L = R.range(0.16, 0.3), y = top - 0.18, c = R.pick(HERB); M.ink(0x6a5a40, 0).box(x, y - 0.07, z, 0.006, 0.07, 0.006);
    M.ink(c, SURF.thatch, 0.25).drum(x, y - 0.14 - L, z, R.range(0.035, 0.06), 0.018, L, 5, false).drum(x + R.range(-0.03, 0.03), y - 0.14 - L * 0.8, z + R.range(-0.03, 0.03), R.range(0.03, 0.05), 0.015, L * 0.8, 5, false);
  }
  B(bx, bz, 0.52, 1.04, -1, F + 0.6); B(tx, tz, 0.8, 0.46, -1, F + 0.8);
  B(sxc, iz - 0.16, shw, 0.16, -1, F + 1.9); B(ix - 0.6, -iz + 0.4, 0.55, 0.32, -1, F + 0.35); B(-ix + 0.45, -iz + 0.45, 0.33, 0.33, -1, F + 0.86);
  }
  M.lit = null;
  // what stops a body: the walls either side of the door and over it, the other three, the hearth, a cap over the room so
  // the camera stays under the rafters, and the floor (with the step) laid over the land
  B((-w + dL) / 2, -d + t / 2, (dL + w) / 2, t / 2, -1, top); B((w + dR) / 2, -d + t / 2, (w - dR) / 2, t / 2, -1, top); B(dx, -d + t / 2, dw, t / 2, dT, top);
  B(0, d - t / 2, w, t / 2, -1, top); B(-w + t / 2, 0, t / 2, d, -1, top); B(w - t / 2, 0, t / 2, d, -1, top);
  { const q = P(0, 0); Z.box(q[0], q[1], w + 0.5, d + 0.62, h.yaw, gy + top + 0.05, 1e9).cam = true; } /* the camera's, not a body's: a jump on the inn's landing reaches it */
  B(hx - 0.05, hz, 0.42, 0.82, -1, top);
  if (h.id === CELLAR.house) { /* the floor round the cellar's well (Session 3304): before the well, and beside it to the door */
    const W = CELLAR.well, a = P(0, (W.z1 + d) / 2), b = P((W.x1 + w) / 2, (-d - 0.86 + W.z1) / 2);
    Z.floor(a[0], a[1], w, (d - W.z1) / 2, h.yaw, gy + F); Z.floor(b[0], b[1], (w - W.x1) / 2, (W.z1 + d + 0.86) / 2, h.yaw, gy + F);
  } else { const fc = P(0, -0.43); Z.floor(fc[0], fc[1], w, d + 0.43, h.yaw, gy + F); }
  // the door, on a hinge of its own: swung in when you are near it, shut behind you when you are not
  home();
  const D = new Mesher(31), lw = dw * 2 - 0.04, lh = dh * 2 - 0.03;
  D.ink(C.door, SURF.wood, 0.1); for (let i = 0; i < 4; i++) D.box(0.02 + lw * (i + 0.5) / 4, lh / 2, 0, lw / 8 - 0.006, lh / 2, 0.025, 0, 0.85);
  D.ink(C.woodD, SURF.wood).box(lw / 2, 0.35, 0.04, lw / 2 - 0.04, 0.06, 0.018).box(lw / 2, lh - 0.35, 0.04, lw / 2 - 0.04, 0.06, 0.018).box(lw / 2, lh / 2, -0.04, lw / 2 - 0.04, 0.06, 0.018);
  D.ink(C.iron).box(lw * 0.85, lh * 0.5, -0.045, 0.03, 0.03, 0.02).box(lw * 0.85, lh * 0.5, 0.045, 0.03, 0.03, 0.02).box(0.12, 0.35, -0.035, 0.12, 0.025, 0.008).box(0.12, lh - 0.35, -0.035, 0.12, 0.025, 0.008);
  const leaf = D.mesh('door:' + h.id), hinge = P(dL + 0.02, -d + 0.09), mid = P(dx, -d);
  leaf.position.set(hinge[0], gy + F + 0.01, hinge[1]); leaf.rotation.y = h.yaw; leaf.matrixAutoUpdate = true; leaf.userData.k = 0;
  out.doors.push({ id: h.id, mesh: leaf, yaw: h.yaw, x: mid[0], z: mid[1], open: 0 });
}
/* Two houses more you can go into (backlog 3.1; Session 3303), after OG-115's Gatelands rural cottage and village home:
   `fit: 'farm'`, Tom's farmhouse, a farm kitchen (a long table and its benches, a box bed shut in by boards and a curtain,
   a dresser of plates, a churn and a pail at the hearth, sacks of meal, the yard's tools by the door); `fit: 'home'`, a
   family's (the parents' bed and the children's bunks either side of the end window, a table for four, a spinning wheel,
   a cradle, crockery on the back wall, a toy horse on the rug). Both have the cottage's own hearth, from `room`. In the
   room's own frame: x along it, -z the door's wall; `c.B` adds what stops a body. */
function homeRoom(M, c) {
  const { h, gy, F, ix, iz, top, dx, dw, hx, hz, B, R, P } = c, farmK = h.fit === 'farm', oak = 0x5a3e26, pine = 0x7a5a38;
  const glow = (x, y, z, s = 0.012) => { M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(x, y, z, s, s * 2, s, 0, 1); M.lit = c.lit; };
  const candle = (x, y, z) => { M.ink(C.iron).drum(x, y, z, 0.045, 0.04, 0.02, 7); M.ink(0xe8dcc0, SURF.plain).drum(x, y + 0.02, z, 0.02, 0.02, 0.09, 6); glow(x, y + 0.13, z); };
  const legs = (x, z, hx2, hz2, y, r = 0.035) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(x + sx * hx2, F + y / 2, z + sz * hz2, r, y / 2, r); };
  const table = (x, z, hx2, hz2) => { M.ink(oak, SURF.wood).box(x, F + 0.74, z, hx2, 0.035, hz2); legs(x, z, hx2 - 0.1, hz2 - 0.08, 0.72, 0.04); M.ink(C.woodD, SURF.wood).box(x, F + 0.16, z, hx2 - 0.12, 0.025, 0.03); B(x, z, hx2 + 0.02, hz2 + 0.02, -1, F + 0.78); };
  const stool = (x, z) => { M.ink(pine, SURF.wood).drum(x, F + 0.42, z, 0.19, 0.19, 0.05, 8); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.09; M.box(x + Math.cos(a) * 0.12, F + 0.21, z + Math.sin(a) * 0.12, 0.025, 0.21, 0.025); } };
  const bench = (x, z, hl) => { M.ink(pine, SURF.wood).box(x, F + 0.44, z, hl, 0.03, 0.15); M.ink(C.woodD, SURF.wood).box(x - hl + 0.12, F + 0.21, z, 0.03, 0.21, 0.13).box(x + hl - 0.12, F + 0.21, z, 0.03, 0.21, 0.13); B(x, z, hl, 0.16, -1, F + 0.47); };
  const bowl = (x, y, z, r = 0.07, col = 0x8a6a4a) => M.ink(col, SURF.plain, 0.08).drum(x, y, z, r * 0.6, r, r * 0.7, 9, false);
  const blanket = (x, y, z, hx2, hz2, col, stripe) => { M.ink(col, SURF.cloth, 0.06).box(x, y, z, hx2, 0.05, hz2); M.ink(stripe, SURF.cloth).box(x, y + 0.052, z, hx2, 0.006, 0.06, 0, 1); };
  // a bed along the end wall (-x), its head at `zh` toward `s`: a frame on four posts, a tick of straw, a bolster, a blanket
  const bed = (z0, s, y = 0.28, wide = 0.5, col = 0x34507a, stripe = 0x8a7a5a) => {
    const x = -ix + wide + 0.04, zc = z0 + s * 0.98;
    M.ink(C.wood, SURF.wood).box(x, F + y, zc, wide, 0.08, 0.98); legs(x, zc, wide - 0.04, 0.94, y + 0.02);
    M.box(x, F + y + 0.25, z0 + s * 0.02, wide, 0.25, 0.035);
    M.ink(0xcbbf9f, SURF.cloth, 0.04).box(x, F + y + 0.14, zc, wide - 0.04, 0.06, 0.94);
    M.ink(0xdcd2bc, SURF.cloth, 0.04).box(x, F + y + 0.24, z0 + s * 0.26, wide - 0.12, 0.06, 0.15);
    blanket(x + 0.02, F + y + 0.22, zc + s * 0.28, wide, 0.68, col, stripe);
    return { x, zc };
  };
  // the floor: the farm's kitchen is boarded, each board its own shade; at home the cottage's flags
  if (farmK) { const n = Math.round(iz * 2 / 0.3); for (let i = 0; i < n; i++) { const z0 = -iz + i * 2 * iz / n, z1 = z0 + 2 * iz / n - 0.01; M.ink(R.pick([0x5e4630, 0x6a5038, 0x56402c, 0x644a32]), SURF.wood, 0.06).quad([-ix, F + 0.015, z1], [ix, F + 0.015, z1], [ix, F + 0.015, z0], [-ix, F + 0.015, z0], 0.9, 0.9, 0.9, 0.9); } }
  // strings of onions and garlic on the wall plates, out of the camera's way
  const hang = (x, z) => { const L = R.range(0.35, 0.6); M.ink(0x8a7a5a, 0).box(x, top - 0.12 - L / 2, z, 0.008, L / 2, 0.008); for (let k = 0; k < L / 0.09; k++) M.ink(R.pick([0xb08040, 0xc09050, 0xd8c8a8, 0x9a6a3a]), SURF.plain, 0.1).drum(x + R.range(-0.03, 0.03), top - 0.2 - k * 0.09, z + R.range(-0.03, 0.03), 0.045, 0.03, 0.07, 6); };
  if (farmK) {
    // the long table down the room, its benches, and supper laid: bowls, a loaf on its board, a jug, a candle
    const tx = -0.75, tz = 0.25; table(tx, tz, 1.15, 0.44); bench(tx, tz - 0.78, 1.0); bench(tx, tz + 0.78, 1.0);
    for (const k of [-0.75, -0.05, 0.65]) for (const s of [-1, 1]) bowl(tx + k + s * 0.08, F + 0.775, tz + s * 0.26, 0.075, 0x7a5a3a);
    M.ink(oak, SURF.wood).box(tx + 0.3, F + 0.785, tz, 0.2, 0.012, 0.13); M.ink(0xa87a40, SURF.plain, 0.06).log(tx + 0.3, F + 0.84, tz, 0.07, 0.13, 8, 0);
    M.ink(0x8a7058, SURF.plain, 0.08).drum(tx - 0.4, F + 0.775, tz + 0.02, 0.06, 0.07, 0.18, 8).drum(tx - 0.4, F + 0.955, tz + 0.02, 0.05, 0.035, 0.03, 8);
    candle(tx - 0.95, F + 0.775, tz); c.lit.also = [P(tx - 0.95, tz), P(-ix + 0.2, 0.9)].map((q, i) => ({ x: q[0], y: gy + F + (i ? 1.7 : 1.0), z: q[1], r: i ? 2.0 : 2.4, base: 0.3 }));
    // the box bed in the front corner of the end wall: a bed shut in by boards to the rafters' foot, a curtain half drawn
    const bx = -ix + 0.56, bz0 = -iz, bz1 = -iz + 2.0, bzc = (bz0 + bz1) / 2;
    M.ink(oak, SURF.wood, 0.06).box(bx + 0.53, F + 1.0, bz1 - 0.03, 0.03, 1.0, 0.03).box(bx + 0.53, F + 1.97, bzc, 0.04, 0.05, 1.0).box(bx, F + 2.0, bzc, 0.56, 0.02, 1.0);
    M.box(bx, F + 1.0, bz1, 0.56, 1.0, 0.03); for (let k = 0; k < 4; k++) M.ink(k % 2 ? oak : 0x4e3622, SURF.wood).box(bx + 0.53, F + 0.28, bz0 + 0.25 + k * 0.5, 0.035, 0.28, 0.24);
    M.ink(oak, SURF.wood).box(bx, F + 0.3, bzc, 0.52, 0.06, 0.98);
    M.ink(0xcbbf9f, SURF.cloth, 0.04).box(bx, F + 0.42, bzc, 0.5, 0.06, 0.96); M.ink(0xdcd2bc, SURF.cloth).box(bx, F + 0.52, bz0 + 0.3, 0.38, 0.06, 0.16);
    blanket(bx, F + 0.5, bzc + 0.25, 0.52, 0.7, 0x6a2e24, 0xa58a4a);
    M.ink(0x7a3328, SURF.cloth, 0.06).cloth([bx + 0.56, F + 1.92, bz1 - 0.1], [bx + 0.56, F + 1.92, bz1 - 0.75], [bx + 0.6, F + 0.6, bz1 - 0.8], [bx + 0.6, F + 0.6, bz1 - 0.12], 1);
    M.ink(C.iron).box(bx + 0.56, F + 1.93, bzc, 0.01, 0.01, 0.96);
    B(bx, bzc, 0.58, 1.02, -1, F + 2.05);
    // a lantern on its hook on the end wall, the far side of the window from the box bed
    M.ink(C.iron).box(-ix + 0.06, F + 2.0, 0.9, 0.05, 0.1, 0.012).box(-ix + 0.2, F + 1.72, 0.9, 0.07, 0.11, 0.07); glow(-ix + 0.2, F + 1.72, 0.9, 0.04);
    // the dresser on the back wall: a cupboard and three shelves of plates on their edges, jugs hung on hooks
    const sx = -0.6, sw = 0.95, sz = iz - 0.24;
    M.ink(oak, SURF.wood).box(sx, F + 0.45, sz, sw, 0.45, 0.24); M.ink(0x4e3622, SURF.wood).box(sx - sw / 2, F + 0.48, sz - 0.245, sw / 2 - 0.05, 0.36, 0.01).box(sx + sw / 2, F + 0.48, sz - 0.245, sw / 2 - 0.05, 0.36, 0.01);
    M.ink(oak, SURF.wood).box(sx - sw + 0.03, F + 1.45, iz - 0.12, 0.03, 0.55, 0.12).box(sx + sw - 0.03, F + 1.45, iz - 0.12, 0.03, 0.55, 0.12).box(sx, F + 1.98, iz - 0.13, sw, 0.03, 0.14);
    for (const y of [1.2, 1.58]) { M.ink(oak, SURF.wood).box(sx, F + y, iz - 0.12, sw, 0.02, 0.12); for (let x = sx - sw + 0.17; x < sx + sw - 0.1; x += 0.24) M.ink(R.pick([0xd8d0bc, 0xc8b898, 0x6a7a9a, 0xd8d0bc]), SURF.plain, 0.05).drum(x, F + y + 0.02, iz - 0.13, 0.1, 0.11, 0.012 * R.int(2, 6), 10); }
    for (let x = sx - sw + 0.25; x < sx + sw - 0.1; x += 0.36) { M.ink(C.iron).box(x, F + 1.0, iz - 0.05, 0.01, 0.01, 0.05); M.ink(R.pick([0x8a6a4a, 0xb8a888, 0x6a5a4a]), SURF.plain, 0.08).drum(x, F + 0.93, iz - 0.1, 0.045, 0.04, 0.09, 7); }
    for (let x = sx - sw + 0.2; x < sx + sw - 0.1; x += R.range(0.25, 0.35)) bowl(x, F + 0.9, sz, 0.08, R.pick([0x8a6a4a, 0x7a5a3a, 0xb8a888]));
    B(sx, sz, sw + 0.02, 0.25, -1, F + 2.0);
    // the churn and the pail at the hearth, a stool, and a basket of potatoes
    const cx = hx - 0.75, cz = hz - 1.25;
    M.ink(pine, SURF.wood).drum(cx, F, cz, 0.2, 0.15, 0.72, 10); M.ink(C.iron).drum(cx, F + 0.12, cz, 0.205, 0.2, 0.03, 10, false).drum(cx, F + 0.55, cz, 0.17, 0.165, 0.03, 10, false); M.ink(pine, SURF.wood).drum(cx, F + 0.72, cz, 0.1, 0.1, 0.02, 8).box(cx, F + 0.95, cz, 0.015, 0.25, 0.015);
    M.ink(pine, SURF.wood).drum(cx + 0.45, F, cz - 0.1, 0.14, 0.17, 0.24, 9, false); M.ink(0xe8e0d0, SURF.plain).drum(cx + 0.45, F + 0.2, cz - 0.1, 0.15, 0.15, 0.005, 9); stool(cx - 0.55, cz + 0.15);
    M.ink(0x8a6a3a, SURF.thatch, 0.1).drum(hx - 0.55, F, hz + 1.25, 0.26, 0.3, 0.28, 10, false); for (let k = 0; k < 7; k++) M.ink(0x9a7a4a, SURF.plain, 0.1).drum(hx - 0.55 + R.range(-0.16, 0.16), F + 0.22, hz + 1.25 + R.range(-0.16, 0.16), 0.06, 0.05, 0.07, 6);
    B(cx + 0.2, cz, 0.45, 0.22, -1, F + 0.75);
    // sacks of meal against the back wall by the hearth
    for (const [x, z, s] of [[2.85, iz - 0.3, 1], [2.3, iz - 0.28, 0.9], [2.6, iz - 0.55, 0.8]]) { M.ink(0xb8a678, SURF.cloth, 0.06).drum(x, F, z, 0.2 * s, 0.24 * s, 0.42 * s, 8).drum(x, F + 0.42 * s, z, 0.24 * s, 0.08 * s, 0.14 * s, 8); }
    B(2.6, iz - 0.4, 0.5, 0.35, -1, F + 0.6);
    // the yard's tools on pegs by the door: a pitchfork, a rake, a flail; a pair of boots under them
    const tw = dx - dw - 0.55;
    for (const [k, head] of [[0, 'fork'], [0.3, 'rake'], [0.6, 'flail']]) {
      const x = tw - k; M.ink(0x7a6040, SURF.wood).box(x, F + 1.0, -iz + 0.07, 0.016, 0.8, 0.016);
      M.ink(head === 'flail' ? 0x6a5030 : C.iron); if (head === 'fork') M.box(x, F + 1.82, -iz + 0.07, 0.09, 0.012, 0.012).box(x - 0.08, F + 1.98, -iz + 0.07, 0.008, 0.16, 0.008).box(x, F + 1.98, -iz + 0.07, 0.008, 0.16, 0.008).box(x + 0.08, F + 1.98, -iz + 0.07, 0.008, 0.16, 0.008);
      else if (head === 'rake') M.box(x, F + 1.82, -iz + 0.07, 0.18, 0.02, 0.015); else M.box(x, F + 2.0, -iz + 0.09, 0.025, 0.25, 0.025);
    }
    M.ink(0x3a2a1a, SURF.cloth, 0.06).box(tw - 0.25, F + 0.12, -iz + 0.2, 0.05, 0.12, 0.11).box(tw - 0.4, F + 0.12, -iz + 0.2, 0.05, 0.12, 0.11);
    for (const x of [0.75, 1.15, 1.6, 3.05, 3.45]) hang(x, iz - 0.12); /* between the dresser and the windows */
  } else {
    // the parents' bed in the front corner of the end wall, the children's bunks in the back one, the window between
    const p = bed(-iz, 1, 0.28, 0.52, 0x34507a, 0x8a7a5a);
    M.ink(pine, SURF.wood).box(p.x + 0.85, F + 0.24, -iz + 0.5, 0.3, 0.24, 0.24); M.ink(C.iron).box(p.x + 0.85, F + 0.3, -iz + 0.74, 0.31, 0.02, 0.005).box(p.x + 0.85, F + 0.48, -iz + 0.5, 0.31, 0.02, 0.25);
    B(p.x, p.zc, 0.54, 1.0, -1, F + 0.6); B(p.x + 0.85, -iz + 0.5, 0.32, 0.26, -1, F + 0.5);
    const lo = bed(iz, -1, 0.22, 0.45, 0x5a6e3a, 0xb09a5a), hi = bed(iz, -1, 1.3, 0.45, 0x7a3328, 0xa58a4a);
    M.ink(C.wood, SURF.wood); for (const z of [iz - 0.05, iz - 1.94]) M.box(lo.x + 0.42, F + 0.9, z, 0.04, 0.9, 0.04);
    M.box(lo.x + 0.42, F + 1.62, lo.zc, 0.02, 0.03, 0.95); for (let k = 0; k < 4; k++) M.box(lo.x + 0.47, F + 0.35 + k * 0.3, iz - 1.75, 0.02, 0.02, 0.2); /* the rail of the top bunk, and the rungs up its end */
    M.box(lo.x + 0.47, F + 0.75, iz - 1.55, 0.02, 0.75, 0.02).box(lo.x + 0.47, F + 0.75, iz - 1.95, 0.02, 0.75, 0.02);
    B(lo.x, lo.zc, 0.47, 1.0, -1, F + 1.8);
    // the table for four by the hearth, with a candle and the bread, a jug and four bowls
    const tx = 0.15, tz = 0.35; table(tx, tz, 0.72, 0.42); for (const [x, z] of [[-0.95, 0], [0.95, 0], [0, -0.82], [0, 0.82]]) stool(tx + x, tz + z);
    for (const [x, z] of [[-0.42, 0], [0.42, 0], [0, -0.24], [0, 0.24]]) bowl(tx + x, F + 0.775, tz + z, 0.07, 0x7a5a3a);
    M.ink(0xa87a40, SURF.plain, 0.06).drum(tx - 0.15, F + 0.775, tz + 0.05, 0.11, 0.08, 0.09, 9); M.ink(0x8a7058, SURF.plain, 0.08).drum(tx + 0.2, F + 0.775, tz - 0.05, 0.055, 0.065, 0.16, 8);
    candle(tx + 0.15, F + 0.775, tz + 0.15); { const q = P(tx + 0.15, tz + 0.15); c.lit.also = [{ x: q[0], y: gy + F + 1.0, z: q[1], r: 2.3, base: 0.3 }]; }
    // crockery on shelves on the back wall between its windows
    const sx0 = -1.15, sx1 = 1.15;
    for (const y of [1.0, 1.45]) { M.ink(C.wood, SURF.wood).box(0, F + y, iz - 0.14, sx1, 0.02, 0.13); for (let x = sx0 + 0.14; x < sx1 - 0.1; x += R.range(0.18, 0.3)) { if (R.chance(0.5)) M.ink(R.pick([0xd8d0bc, 0x6a7a9a, 0xc8b898]), SURF.plain, 0.05).drum(x, F + y + 0.13, iz - 0.22, 0.11, 0.11, 0.015, 10); else bowl(x, F + y + 0.02, iz - 0.14, R.range(0.05, 0.08), R.pick([0x8a6a4a, 0x7a4a3a, 0xb8a888, 0x4a5a6a])); } }
    M.ink(C.woodD, SURF.wood).box(sx0, F + 1.22, iz - 0.14, 0.02, 0.3, 0.13).box(sx1, F + 1.22, iz - 0.14, 0.02, 0.3, 0.13);
    B(0, iz - 0.14, sx1, 0.14, F + 0.9, F + 1.6);
    // the spinning wheel under the front window by the hearth, a basket of wool at its foot
    const wx = Math.max(dx + dw + 0.7, ix - 1.35), wz = -iz + 0.55;
    M.ink(pine, SURF.wood).box(wx, F + 0.42, wz, 0.42, 0.04, 0.1, 0, 0.9); legs(wx, wz, 0.36, 0.08, 0.42, 0.025);
    M.ink(oak, SURF.wood).box(wx - 0.18, F + 0.72, wz, 0.025, 0.3, 0.025);
    M.ink(oak, SURF.wood).log(wx - 0.18, F + 1.0, wz, 0.33, 0.025, 16, Math.PI / 2); M.ink(C.woodD, SURF.wood).log(wx - 0.18, F + 1.0, wz, 0.06, 0.06, 8, Math.PI / 2);
    M.ink(0xe8e0d0, SURF.cloth, 0.06).drum(wx + 0.28, F + 0.47, wz, 0.05, 0.03, 0.22, 7);
    M.ink(0x8a6a3a, SURF.thatch, 0.1).drum(wx + 0.25, F, wz + 0.45, 0.2, 0.24, 0.22, 10, false); M.ink(0xdcd4c0, SURF.cloth, 0.1).drum(wx + 0.25, F + 0.16, wz + 0.45, 0.2, 0.08, 0.1, 8);
    B(wx, wz, 0.45, 0.14, -1, F + 1.3);
    // the cradle at the foot of the parents' bed, on its rockers
    const kx = p.x + 0.95, kz = -iz + 1.55;
    M.ink(pine, SURF.wood).box(kx, F + 0.32, kz, 0.24, 0.12, 0.42).box(kx, F + 0.08, kz - 0.32, 0.26, 0.04, 0.03).box(kx, F + 0.08, kz + 0.32, 0.26, 0.04, 0.03).box(kx, F + 0.52, kz + 0.4, 0.24, 0.1, 0.02);
    M.ink(0xdcd2bc, SURF.cloth).box(kx, F + 0.43, kz, 0.2, 0.03, 0.36); M.ink(0x6a7a9a, SURF.cloth).box(kx, F + 0.45, kz - 0.08, 0.21, 0.02, 0.22);
    B(kx, kz, 0.26, 0.44, -1, F + 0.62);
    // a toy horse and a ball on the hearth rug, and a washing tub by the door
    const rx = hx - 1.35, rz = hz; M.ink(0x7a3328, SURF.cloth, 0.06).box(rx, F + 0.02, rz, 0.6, 0.012, 0.85); M.ink(0xa58a4a, SURF.cloth).box(rx, F + 0.025, rz, 0.45, 0.01, 0.7, 0, 1);
    M.ink(pine, SURF.wood).box(rx - 0.2, F + 0.15, rz - 0.3, 0.09, 0.035, 0.03).box(rx - 0.28, F + 0.2, rz - 0.3, 0.025, 0.05, 0.025).box(rx - 0.32, F + 0.25, rz - 0.3, 0.04, 0.025, 0.02); legs(rx - 0.2, rz - 0.3, 0.07, 0.02, 0.12, 0.01);
    M.ink(0xa04a2a, SURF.cloth).drum(rx + 0.15, F + 0.03, rz + 0.35, 0.04, 0.04, 0.07, 7);
    const ux = dx - dw - 0.55; M.ink(pine, SURF.wood).drum(ux, F, -iz + 0.42, 0.3, 0.34, 0.3, 11, false); M.ink(C.iron).drum(ux, F + 0.24, -iz + 0.42, 0.345, 0.345, 0.03, 11, false); M.ink(0x8aa0b0, SURF.plain).drum(ux, F + 0.22, -iz + 0.42, 0.32, 0.32, 0.005, 11);
    B(ux, -iz + 0.42, 0.34, 0.34, -1, F + 0.32);
    for (const x of [-0.95, -0.5, 0.05, 0.5, 0.95]) hang(x, iz - 0.12); /* over the crockery */
  }
}
// the smith's room behind the forge (Bram's): his stock of arms on the back wall and shields over it, a bench under the
// end window with tools hung either side, an anvil for cold work and its tub, a grindstone, bar iron, armour on stands
// by the door, his cot by the hearth with a chest at its foot, a table with the ledger, a coal bin and two lanterns.
// After OG-043's Gatelands blacksmith and OG-114's forge. In the room's own frame; `c.B` adds what stops a body.
function* forgeRoomSteps(M, c) {
  const { F, ix, iz, top, hx, B, R } = c, steel = 0xa9adb3, dark = 0x3a3a3e, grip = 0x3a2a1a;
  const glow = (x, y, z, hx2, hy, hz) => { M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(x, y, z, hx2, hy, hz, 0, 1); M.lit = c.lit; };
  const { hz, dx, dw, iR, P } = c, oak = 0x3e2c1c, soot = 0x1a1614;
  const BR = [0x6e3e2c, 0x623628, 0x7a4a34, 0x5a3226, 0x744632, 0x664032, 0x5a4036];
  // a square timber from a to b (for the braces)
  const beam = (a, b, r) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u0 = Math.abs(d[1]) / L > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nrm = (p) => { const l = Math.hypot(...p); return p.map((v) => v / l * r); };
    const u = nrm(cr(d, u0)), v = nrm(cr(d, u)), k = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [u[0] * s + v[0] * t, u[1] * s + v[1] * t, u[2] * s + v[2] * t]);
    for (let i = 0; i < 4; i++) { const p = k[i], q = k[(i + 1) % 4]; M.quad([a[0] + p[0], a[1] + p[1], a[2] + p[2]], [a[0] + q[0], a[1] + q[1], a[2] + q[2]], [b[0] + q[0], b[1] + q[1], b[2] + q[2]], [b[0] + p[0], b[1] + p[1], b[2] + p[2]]); }
  };
  // the floor: flags in rows, each its own grey-brown, dark with the smithy's grime
  const FL = [0x5e574c, 0x6a6256, 0x554e44, 0x625a4e, 0x4e483f];
  yield; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const x0 = -ix + i * 2 * ix / 12, x1 = x0 + 2 * ix / 12, z0 = -iz + j * 2 * iz / 8, z1 = z0 + 2 * iz / 8; M.ink(R.pick(FL), SURF.stone, 0.08).quad([x0, F + 0.01, z1], [x1, F + 0.01, z1], [x1, F + 0.01, z0], [x0, F + 0.01, z0]); }
  // the smith's forge (OG-043's smithy has its fire in the room): a hearth of brick waist-high, its firepot of coals under
  // a hood of brick that narrows into the chimney, the hood's iron lip hung with tongs, hammers and a poker; the great
  // bellows beside it on their frame, worked by a pole on a post
  const fx = ix - 1.3, fz = 0.75, fy = F + 0.8, hy = F + 1.85, cx0 = ix - 0.8, chz = 0.4; /* the hood's lip at 1.85 m, over the eye: at 1.55 a body walked up to the fire saw only the hood's brick (critic, 15 Dec) */
  const inForge = (z, y) => Math.abs(z - hz) < fz + 0.02 && (y < fy + 0.05 || y > hy - 0.05);
  // the end wall behind it, brick in courses on dark mortar
  M.ink(soot, SURF.stone, 0.05).quad([ix - 0.005, F, iz], [ix - 0.005, F, -iz], [ix - 0.005, top, -iz], [ix - 0.005, top, iz]);
  yield; for (let y = F, row = 0; y < top - 0.03; row++) { yield;
    const ch = Math.min(top - y, 0.085);
    for (let z = -iz + (row % 2 ? 0.12 : 0); z < iz - 0.02;) { const L = Math.min(iz - z, 0.24); if (L > 0.05 && !inForge(z + L / 2, y + ch / 2)) M.ink(R.pick(BR), SURF.stone, 0.12).box(ix - 0.025, y + ch / 2, z + L / 2, 0.025, ch / 2 - 0.008, L / 2 - 0.01, 0, 0.92); z += L; }
    y += ch;
  }
  // the hearth: a dark core faced with brick, a stone kerb round its top, the coals in the firepot
  M.ink(soot, SURF.stone, 0.05).box((fx + ix) / 2, (F + fy) / 2, hz, (ix - fx) / 2 - 0.02, (fy - F) / 2, fz - 0.02);
  yield; for (let y = F, row = 0; y < fy - 0.02; row++) { yield;
    const ch = 0.08;
    for (let z = hz - fz + (row % 2 ? 0.12 : 0); z < hz + fz - 0.02;) { const L = Math.min(hz + fz - z, 0.24); M.ink(R.pick(BR), SURF.stone, 0.12).box(fx + 0.02, y + ch / 2, z + L / 2, 0.025, ch / 2 - 0.008, L / 2 - 0.01, 0, 0.9); z += L; }
    for (const s of [-1, 1]) for (let x = fx + (row % 2 ? 0 : 0.12); x < ix - 0.03;) { const L = Math.min(ix - x, 0.24); M.ink(R.pick(BR), SURF.stone, 0.12).box(x + L / 2, y + ch / 2, hz + s * (fz - 0.02), L / 2 - 0.01, ch / 2 - 0.008, 0.025, 0, 0.9); x += L; }
    y += ch;
  }
  M.ink(0x6a6458, SURF.stone, 0.1).box(fx + 0.03, fy + 0.03, hz, 0.1, 0.03, fz + 0.03).box(ix - 0.08, fy + 0.03, hz, 0.08, 0.03, fz + 0.03);
  yield; for (const s of [-1, 1]) M.box((fx + ix) / 2, fy + 0.03, hz + s * (fz - 0.07), (ix - fx) / 2, 0.03, 0.1);
  M.ink(0x141210, SURF.stone, 0.3).box((fx + ix) / 2, fy + 0.02, hz, (ix - fx) / 2 - 0.12, 0.02, fz - 0.16);
  yield; for (let i = 0; i < 26; i++) { const a = R.range(0, 6.283), r = R.range(0.12, 0.5); M.ink(R.pick([0x161412, 0x221e1a, 0x2a2420]), SURF.stone, 0.3).box(fx + 0.6 + Math.cos(a) * r * 0.9, fy + 0.05 + R.range(0, 0.03), hz + Math.sin(a) * r, R.range(0.03, 0.06), 0.025, R.range(0.03, 0.06), a); }
  M.lit = null;
  M.ink(0xff5a18, SURF.ember, 0).box(fx + 0.6, fy + 0.05, hz, 0.2, 0.03, 0.24, 0.3, 1);
  yield; for (let i = 0; i < 9; i++) M.ink(R.pick([0xff7a28, 0xffa040, 0xff5214]), SURF.ember, 0).box(fx + 0.6 + R.range(-0.14, 0.14), fy + 0.08, hz + R.range(-0.18, 0.18), R.range(0.025, 0.05), 0.02, R.range(0.025, 0.05), R.range(0, 3), 1);
  yield; for (let i = 0; i < 4; i++) { const x = fx + 0.6 + R.range(-0.08, 0.08), z = hz + R.range(-0.12, 0.12), hh = R.range(0.12, 0.24); M.ink(0xff6a1c, SURF.ember, 0).drum(x, fy + 0.08, z, R.range(0.05, 0.07), 0, hh, 5, false); M.ink(0xffb050, SURF.ember, 0).drum(x, fy + 0.08, z, 0.03, 0, hh * 0.6, 5, false); }
  M.lit = c.lit;
  M.ink(0x7a3a1c, SURF.plain, 0.1).box(fx + 0.5, fy + 0.09, hz + 0.05, 0.16, 0.006, 0.012, 0.4); /* a bar in the fire, its end red */
  M.ink(0x2a2a2e).box(fx + 0.1, fy + 0.1, hz + 0.24, 0.26, 0.006, 0.012, 0.4);
  // the hood: an iron lip, then brick in courses, narrowing to the chimney; black beneath with soot
  M.ink(0x2a2a2e, 0, 0.05).box(fx - 0.04, hy + 0.04, hz, 0.04, 0.05, fz + 0.06).box((fx + ix) / 2, hy + 0.04, hz - fz - 0.04, (ix - fx) / 2, 0.05, 0.04).box((fx + ix) / 2, hy + 0.04, hz + fz + 0.04, (ix - fx) / 2, 0.05, 0.04);
  M.ink(soot, 0, 0.04).box((fx + ix) / 2, hy - 0.005, hz, (ix - fx) / 2, 0.006, fz);
  yield; for (let y = hy + 0.09, row = 0; y < top - 0.02; row++) { yield;
    const ch = Math.min(top - y, 0.085), k = (y - hy) / (top - hy), x0 = fx + (cx0 - fx) * k, hw = fz + (chz - fz) * k;
    M.ink(soot, SURF.stone, 0.05).box((x0 + ix) / 2 + 0.02, y + ch / 2, hz, (ix - x0) / 2 - 0.02, ch / 2, hw - 0.02);
    for (let z = hz - hw + (row % 2 ? 0.12 : 0); z < hz + hw - 0.02;) { const L = Math.min(hz + hw - z, 0.24); M.ink(R.pick(BR), SURF.stone, 0.12).box(x0 + 0.02, y + ch / 2, z + L / 2, 0.025, ch / 2 - 0.008, L / 2 - 0.01, 0, 0.9); z += L; }
    for (const s of [-1, 1]) for (let x = x0 + (row % 2 ? 0 : 0.12); x < ix - 0.03;) { const L = Math.min(ix - x, 0.24); M.ink(R.pick(BR), SURF.stone, 0.12).box(x + L / 2, y + ch / 2, hz + s * (hw - 0.02), L / 2 - 0.01, ch / 2 - 0.008, 0.025, 0, 0.9); x += L; }
    y += ch;
  }
  // the lip's rail and what hangs on it: tongs, hammers, a poker, a fuller
  M.ink(0x2a2a2e).box(fx - 0.11, hy - 0.04, hz, 0.012, 0.012, fz - 0.05); for (const s of [-1, 1]) M.box(fx - 0.07, hy - 0.04, hz + s * (fz - 0.05), 0.04, 0.008, 0.008);
  yield; for (let i = 0; i < 7; i++) { yield;
    const z = hz - fz + 0.17 + i * (2 * fz - 0.34) / 6, k = i % 3, L = R.range(0.28, 0.4), x = fx - 0.11, y = hy - 0.06;
    M.ink(0x2a2a2e).box(x, y - 0.02, z, 0.008, 0.02, 0.008);
    if (k === 0) M.box(x, y - 0.04 - L, z - 0.015, 0.008, L, 0.008, 0.08).box(x, y - 0.04 - L, z + 0.015, 0.008, L, 0.008, -0.08).box(x, y - 0.06 - L * 2, z, 0.012, 0.03, 0.025);
    else if (k === 1) M.ink(grip, SURF.wood).box(x, y - 0.04 - L * 0.8, z, 0.012, L * 0.8, 0.012).ink(dark).box(x, y - 0.06 - L * 1.6, z, 0.03, 0.03, 0.06);
    else M.box(x, y - 0.04 - L * 1.1, z, 0.007, L * 1.1, 0.007).box(x, y - 0.03, z, 0.008, 0.02, 0.035);
  }
  B((fx + ix) / 2, hz, (ix - fx) / 2 + 0.05, fz + 0.05, -1, top);
  yield; { const q = P(fx + 0.6, hz); out.fires.push({ x: q[0], y: c.gy + fy + 0.12, z: q[1], r: 0.6, forge: true }); }
  // the bellows on their frame by the hearth's side, the nozzle into it; the pole on its post works them
  yield; {
    const bx = ix - 0.72, bz = hz + fz + 0.75, by = F + 0.56;
    M.ink(C.woodD, SURF.wood, 0.06); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(bx + sx * 0.3, (F + by) / 2, bz + sz * 0.45, 0.035, (by - F) / 2, 0.035);
    for (const sz of [-1, 1]) M.box(bx, by - 0.03, bz + sz * 0.45, 0.33, 0.03, 0.035);
    for (const [y, t2] of [[by + 0.02, 0.025], [by + 0.3, 0.025]]) M.ink(oak, SURF.wood, 0.06).box(bx, y, bz + 0.12, 0.36, t2, 0.42).box(bx, y, bz - 0.4, 0.22, t2, 0.14);
    M.ink(0x4a3020, SURF.cloth, 0.1).box(bx, by + 0.16, bz + 0.1, 0.33, 0.12, 0.4).box(bx, by + 0.16, bz - 0.38, 0.19, 0.12, 0.13);
    M.ink(0x3a2418, SURF.cloth, 0.08); for (const y of [0.1, 0.16, 0.22]) M.box(bx, by + y, bz + 0.1, 0.345, 0.008, 0.41);
    M.ink(0x2a2a2e).log(bx, by + 0.12, bz - 0.62, 0.04, 0.12, 7, Math.PI / 2).box(bx, by + 0.31, bz + 0.12, 0.3, 0.006, 0.012);
    const px = ix - 0.15, pz = bz + 0.2, ty = F + 1.78, hx2 = fx - 0.55;
    M.ink(C.woodD, SURF.wood, 0.06).box(px, (F + ty) / 2, pz, 0.06, (ty - F) / 2, 0.06); beam([px + 0.05, ty + 0.04, pz], [hx2, ty - 0.12, pz], 0.035);
    M.ink(0x2a2a2e); M.box(bx, (ty + by + 0.33) / 2, pz, 0.006, (ty - by - 0.33) / 2 - 0.02, 0.006); M.box(hx2 + 0.02, ty - 0.3, pz, 0.006, 0.16, 0.006); M.ink(grip, SURF.wood).box(hx2 + 0.02, ty - 0.48, pz, 0.12, 0.018, 0.018);
    B(bx, bz, 0.38, 0.55, -1, F + 0.95); B(px, pz, 0.08, 0.08, -1, ty);
  }
  // timber framing on the plaster: posts with braces up to the wall plate (OG-043's smithy is a frame of dark timber)
  yield; {
    const pt = (x, z, s, alongX) => {
      M.ink(oak, SURF.wood, 0.06);
      if (alongX) { M.box(x, (F + top) / 2, z + s * 0.06, 0.08, (top - F) / 2, 0.06); for (const e of [-1, 1]) beam([x + e * 0.06, F + 1.9, z + s * 0.05], [x + e * 0.5, top - 0.1, z + s * 0.05], 0.035); }
      else { M.box(x + s * 0.06, (F + top) / 2, z, 0.06, (top - F) / 2, 0.08); for (const e of [-1, 1]) beam([x + s * 0.05, F + 1.9, z + e * 0.06], [x + s * 0.05, top - 0.1, z + e * 0.5], 0.035); }
    };
    const fw = [-1, 1] /* the front windows stand at ±0.62 of the half-length, where the door is not */.map((s) => s * (ix + 0.22) * 0.62).filter((x) => Math.abs(x - dx) > dw + 0.7);
    for (const x of [-3.6, -2.2, -0.9, 0.9, 2.2, 3.9]) if (Math.abs(x - dx) > dw + 0.4 && fw.every((q) => Math.abs(x - q) > 0.95)) pt(x, -iz, 1, true);
    pt(-3.5, iz, -1, true);
    for (const z of [-1.8, 1.8]) pt(-ix, z, 1, false);
  }
  // horseshoes on a board over the cot, a board of hammers and tongs on the back wall, chains and hooks from the ties
  M.ink(oak, SURF.wood).box(3.05, F + 2.12, -iz + 0.03, 0.85, 0.05, 0.02);
  yield; for (let i = 0; i < 8; i++) { const x = 2.35 + i * 0.2, y = F + 1.98; M.ink(0x2a2a2e).box(x, y + 0.1, -iz + 0.07, 0.006, 0.03, 0.006); M.ink(R.pick([0x3a3a3e, 0x4a4648, 0x2e2c2c]), SURF.plain, 0.1).box(x - 0.05, y, -iz + 0.07, 0.012, 0.06, 0.01).box(x + 0.05, y, -iz + 0.07, 0.012, 0.06, 0.01).box(x, y - 0.06, -iz + 0.07, 0.055, 0.012, 0.01); }
  M.ink(C.wood, SURF.wood).box(3.2, F + 1.55, iz - 0.03, 0.38, 0.38, 0.02);
  yield; for (let i = 0; i < 5; i++) { const x = 2.92 + i * 0.14, L = R.range(0.12, 0.2); M.ink(0x2a2a2e).box(x, F + 1.86, iz - 0.06, 0.01, 0.01, 0.02); if (i % 2) M.ink(grip, SURF.wood).box(x, F + 1.84 - L, iz - 0.07, 0.012, L, 0.012).ink(dark).box(x, F + 1.82 - L * 2, iz - 0.07, 0.04, 0.025, 0.025); else M.ink(dark).box(x - 0.012, F + 1.84 - L * 1.2, iz - 0.07, 0.006, L * 1.2, 0.006).box(x + 0.012, F + 1.84 - L * 1.2, iz - 0.07, 0.006, L * 1.2, 0.006); }
  yield; for (const [x, z, L] of [[-1.9, 2.3, 0.5], [-1.9, -2.4, 0.35], [1.5, -2.0, 0.45]]) { M.ink(dark); for (let i = 0; i < Math.round(L / 0.05); i++) M.box(x, top - 0.15 - i * 0.05, z, i % 2 ? 0.004 : 0.014, 0.022, i % 2 ? 0.014 : 0.004); M.box(x, top - 0.2 - L, z, 0.05, 0.006, 0.006).box(x + 0.045, top - 0.17 - L, z, 0.006, 0.03, 0.006); }
  // candles in iron holders on the bench
  yield; for (const z of [-0.7, 0.8]) { M.ink(dark).drum(-ix + 0.63, F + 0.905, z, 0.05, 0.05, 0.012, 7).box(-ix + 0.63, F + 0.94, z, 0.006, 0.03, 0.006); M.ink(0xe8dcc0, SURF.plain).drum(-ix + 0.63, F + 0.96, z, 0.022, 0.022, 0.09, 6); glow(-ix + 0.63, F + 1.075, z, 0.012, 0.025, 0.012); }
  // the rack on the back wall: swords stood point down in the foot rail, then axes, a mace and a spear; shields above
  const rz = iz - 0.2;
  M.ink(C.woodD, SURF.wood, 0.06);
  yield; for (const x of [-1.75, 0, 1.75]) M.box(x, F + 0.85, rz, 0.05, 0.85, 0.05);
  M.box(0, F + 0.26, rz, 1.8, 0.05, 0.12).box(0, F + 1.16, rz, 1.8, 0.035, 0.06).box(0, F + 1.66, rz, 1.8, 0.04, 0.05);
  yield; for (let i = 0; i < 5; i++) { yield;
    const x = -1.5 + i * 0.3, L = R.range(0.36, 0.44);
    M.ink(0xc8ccd2, SURF.plain, 0.05).box(x, F + 1.12 - L, rz - 0.03, 0.032, L, 0.006);
    M.ink(dark).box(x, F + 1.14, rz - 0.02, R.range(0.08, 0.11), 0.014, 0.02);
    M.ink(grip, SURF.wood).box(x, F + 1.27, rz - 0.02, 0.015, 0.11, 0.015); M.ink(dark).drum(x, F + 1.38, rz - 0.02, 0.022, 0.018, 0.035, 6);
  }
  yield; for (const [x, k] of [[0.3, 'axe'], [0.62, 'axe'], [0.95, 'mace'], [1.25, 'axe'], [1.52, 'spear']]) { yield;
    const hl = k === 'spear' ? 0.85 : 0.5;
    M.ink(C.wood, SURF.wood).box(x, F + 0.31 + hl, rz - 0.03, 0.018, hl, 0.018);
    if (k === 'axe') M.ink(dark).box(x + 0.06, F + 0.25 + hl * 2, rz - 0.03, 0.07, 0.06, 0.01).ink(steel, SURF.plain).box(x + 0.135, F + 0.25 + hl * 2, rz - 0.03, 0.012, 0.075, 0.011);
    else if (k === 'mace') M.ink(dark).drum(x, F + 0.2 + hl * 2, rz - 0.03, 0.06, 0.05, 0.13, 7);
    else M.ink(steel, SURF.plain).drum(x, F + 0.31 + hl * 2, rz - 0.03, 0.03, 0, 0.24, 4);
  }
  yield; for (const [x, col] of [[-1.25, 0x6a4a2e], [0, 0x8c1d19], [1.25, 0x3a5a3a]]) { yield;
    M.ink(col, SURF.wood, 0.08).log(x, F + 2.12, iz - 0.04, 0.36, 0.025, 14, Math.PI / 2);
    M.ink(dark).log(x, F + 2.12, iz - 0.08, 0.08, 0.02, 9, Math.PI / 2);
  }
  B(0, rz, 1.85, 0.2, -1, F + 1.7);
  // the bench under the end window, a vise at its corner and the work on it; the tools hung on boards either side
  const wx = -ix + 0.38;
  M.ink(C.wood, SURF.wood, 0.06).box(wx, F + 0.86, 0, 0.36, 0.045, 1.5).box(wx, F + 0.2, 0, 0.32, 0.02, 1.4);
  yield; for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(wx + sx * 0.3, F + 0.41, sz * 1.4, 0.045, 0.41, 0.045);
  M.ink(dark).box(wx + 0.28, F + 0.96, -1.1, 0.06, 0.06, 0.12).box(wx + 0.28, F + 1.04, -1.1, 0.05, 0.02, 0.16).box(wx + 0.38, F + 0.98, -1.1, 0.06, 0.006, 0.006);
  M.ink(grip, SURF.wood).box(wx + 0.05, F + 0.92, -0.4, 0.13, 0.014, 0.014, 0.3); M.ink(dark).box(wx + 0.17, F + 0.93, -0.44, 0.03, 0.025, 0.05, 0.3);
  M.ink(dark).box(wx - 0.05, F + 0.915, 0.35, 0.2, 0.006, 0.01, -0.12).box(wx - 0.05, F + 0.915, 0.39, 0.2, 0.006, 0.01, 0.12);
  M.ink(steel, SURF.plain).box(wx + 0.02, F + 0.915, 0.95, 0.3, 0.006, 0.02, 0.1); M.ink(0x7a7670, SURF.stone).box(wx - 0.12, F + 0.93, 1.25, 0.1, 0.025, 0.035);
  yield; for (let i = 0; i < 4; i++) M.ink(dark).log(wx + 0.12, F + 0.915 + i * 0.012, 0.65 + R.range(-0.03, 0.03), 0.06, 0.006, 8, Math.PI / 2 + R.range(-0.3, 0.3));
  yield; for (const z0 of [-0.95, 0.95]) { yield;
    M.ink(C.wood, SURF.wood).box(-ix + 0.03, F + 1.75, z0, 0.02, 0.42, 0.4);
    for (let i = 0; i < 4; i++) {
      const z = z0 - 0.28 + i * 0.19, L = R.range(0.14, 0.24), k = (i + (z0 > 0 ? 1 : 0)) % 3;
      M.ink(dark).box(-ix + 0.06, F + 2.05, z, 0.02, 0.01, 0.01);
      if (k === 0) M.ink(grip, SURF.wood).box(-ix + 0.07, F + 1.98 - L, z, 0.012, L, 0.012).ink(dark).box(-ix + 0.07, F + 1.96 - L * 2, z, 0.03, 0.025, 0.055);
      else if (k === 1) M.ink(dark).box(-ix + 0.07, F + 1.98 - L, z - 0.015, 0.008, L, 0.008).box(-ix + 0.07, F + 1.98 - L, z + 0.015, 0.008, L, 0.008);
      else M.ink(steel, SURF.plain).box(-ix + 0.06, F + 1.9 - L, z, 0.004, L * 0.9, 0.05).ink(grip, SURF.wood).box(-ix + 0.07, F + 1.96, z, 0.02, 0.04, 0.05);
    }
  }
  B(wx, 0, 0.38, 1.5, -1, F + 0.92);
  // the anvil on its stump for the cold work, the hammer laid on it, the tub beside
  const ax = -1.5, az = 0.4;
  M.ink(0x4a3a2a, SURF.wood, 0.08).drum(ax, F, az, 0.3, 0.27, 0.5, 9);
  M.ink(dark, 0, 0.05).box(ax, F + 0.53, az, 0.15, 0.03, 0.26).box(ax, F + 0.63, az, 0.09, 0.08, 0.19).box(ax, F + 0.75, az + 0.04, 0.13, 0.05, 0.27).box(ax, F + 0.765, az - 0.33, 0.07, 0.035, 0.07).box(ax, F + 0.77, az - 0.43, 0.035, 0.025, 0.035);
  M.ink(grip, SURF.wood).box(ax + 0.02, F + 0.815, az + 0.12, 0.014, 0.014, 0.15, 0.4); M.ink(dark).box(ax - 0.04, F + 0.83, az + 0.26, 0.05, 0.03, 0.03, 0.4);
  M.ink(C.wood, SURF.wood).drum(ax + 0.8, F, az - 0.45, 0.28, 0.31, 0.42, 10, false); M.ink(C.iron).drum(ax + 0.8, F + 0.08, az - 0.45, 0.29, 0.295, 0.04, 10, false).drum(ax + 0.8, F + 0.34, az - 0.45, 0.305, 0.31, 0.04, 10, false);
  M.ink(0x1a2a30, SURF.plain, 0).drum(ax + 0.8, F + 0.37, az - 0.45, 0.29, 0.29, 0.005, 10);
  B(ax, az, 0.3, 0.32, -1, F + 0.8); B(ax + 0.8, az - 0.45, 0.32, 0.32, -1, F + 0.45);
  // the grindstone by the bench: a wheel on a frame, a crank, a trough under it
  const gx = -3.0, gz = 2.1;
  M.ink(C.woodD, SURF.wood); for (const sx of [-1, 1]) M.box(gx + sx * 0.12, F + 0.33, gz, 0.03, 0.33, 0.32);
  M.ink(0x8a8478, SURF.stone, 0.06).log(gx, F + 0.62, gz, 0.3, 0.06, 14); M.ink(dark).log(gx, F + 0.62, gz, 0.025, 0.22, 6).box(gx + 0.22, F + 0.54, gz, 0.012, 0.09, 0.012);
  M.ink(C.wood, SURF.wood).box(gx, F + 0.16, gz, 0.1, 0.06, 0.28);
  B(gx, gz, 0.28, 0.34, -1, F + 0.9);
  // bar iron: a barrel of it stood on end in the corner, and bars laid by the rack
  const bx = -ix + 0.45, bz = iz - 0.45;
  M.ink(C.wood, SURF.wood).drum(bx, F, bz, 0.3, 0.33, 0.4, 9, false).drum(bx, F + 0.4, bz, 0.33, 0.3, 0.38, 9, false); M.ink(C.iron).drum(bx, F + 0.18, bz, 0.315, 0.32, 0.04, 9, false).drum(bx, F + 0.6, bz, 0.32, 0.315, 0.04, 9, false);
  M.ink(dark, 0, 0.12); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.07; M.box(bx + Math.cos(a) * r, F + 0.95 + R.range(0, 0.12), bz + Math.sin(a) * r, 0.014, 0.4, 0.014, a); }
  yield; for (let y = 0; y < 3; y++) for (let i = 0; i < 5 - y; i++) M.box(-2.35, F + 0.025 + y * 0.04, iz - 0.25 - (i + y * 0.5) * 0.045, 0.5, 0.02, 0.02);
  B(bx, bz, 0.34, 0.34, -1, F + 1.3); B(-2.35, iz - 0.35, 0.5, 0.15, -1, F + 0.12);
  // armour on stands by the door: a mail shirt under a nasal helm, a jerkin under a cap
  const stand = (x, z, mail) => {
    M.ink(C.woodD, SURF.wood).box(x, F + 0.72, z, 0.03, 0.72, 0.03).box(x, F + 0.03, z, 0.22, 0.03, 0.03).box(x, F + 0.03, z, 0.03, 0.03, 0.22).box(x, F + 1.42, z, 0.21, 0.025, 0.03);
    M.ink(mail ? 0x6a6e74 : 0x6a4a2e, mail ? SURF.plain : SURF.cloth, mail ? 0.16 : 0.06).box(x, F + 1.12, z, 0.2, 0.28, 0.12).box(x, F + 0.78, z, 0.22, 0.07, 0.13);
    for (const sx of [-1, 1]) M.box(x + sx * 0.25, F + 1.25, z, 0.05, 0.15, 0.07);
    if (mail) M.ink(dark).drum(x, F + 1.46, z, 0.13, 0.08, 0.17, 9).box(x, F + 1.5, z - 0.13, 0.012, 0.07, 0.01);
    else M.ink(0x5a3e26, SURF.cloth).drum(x, F + 1.46, z, 0.12, 0.09, 0.11, 9);
    B(x, z, 0.26, 0.2, -1, F + 1.6);
  };
  stand(-3.95, -iz + 0.55, true); stand(-1.55, -iz + 0.5, false);
  // Bram's cot along the front wall by the hearth, a chest at its foot
  const cx = 3.1, cz = -iz + 0.5;
  M.ink(C.wood, SURF.wood).box(cx, F + 0.28, cz, 1.0, 0.08, 0.46);
  yield; for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(cx + sx * 0.96, F + 0.2, cz + sz * 0.42, 0.04, 0.2, 0.04);
  M.box(cx + 1.0, F + 0.45, cz, 0.035, 0.25, 0.46);
  M.ink(0xb8a878, SURF.cloth, 0.05).box(cx, F + 0.41, cz, 0.96, 0.06, 0.42); M.ink(0xcfc3a3, SURF.cloth).box(cx + 0.78, F + 0.5, cz, 0.15, 0.05, 0.3);
  M.ink(0x5a4a32, SURF.cloth, 0.06).box(cx - 0.25, F + 0.48, cz + 0.02, 0.7, 0.04, 0.46);
  M.ink(C.wood, SURF.wood).box(1.85, F + 0.24, -iz + 0.36, 0.32, 0.24, 0.2); M.ink(C.iron).box(1.85, F + 0.49, -iz + 0.36, 0.33, 0.015, 0.21).box(1.65, F + 0.24, -iz + 0.36, 0.02, 0.245, 0.205).box(2.05, F + 0.24, -iz + 0.36, 0.02, 0.245, 0.205);
  B(cx, cz, 1.04, 0.48, -1, F + 0.6); B(1.85, -iz + 0.36, 0.33, 0.22, -1, F + 0.5);
  // a table with the ledger, a candle, a mug and a blade at its hilt, two stools
  const tx = 1.7, tz = 0.95;
  M.ink(C.wood, SURF.wood).box(tx, F + 0.74, tz, 0.7, 0.035, 0.42);
  yield; for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(tx + sx * 0.6, F + 0.36, tz + sz * 0.33, 0.04, 0.36, 0.04);
  yield; for (const [sx, sz] of [[tx - 0.3, tz - 0.72], [tx + 0.5, tz + 0.72]]) { M.ink(C.wood, SURF.wood).drum(sx, F + 0.42, sz, 0.19, 0.19, 0.05, 8); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.09; M.box(sx + Math.cos(a) * 0.12, F + 0.21, sz + Math.sin(a) * 0.12, 0.025, 0.21, 0.025); } }
  M.ink(0x5a3a22, SURF.cloth).box(tx - 0.3, F + 0.79, tz - 0.05, 0.16, 0.02, 0.12); M.ink(0xe0d4b4, SURF.plain).box(tx - 0.3, F + 0.805, tz - 0.05, 0.15, 0.006, 0.11);
  M.ink(0xe8dcc0, SURF.plain).drum(tx - 0.58, F + 0.775, tz + 0.25, 0.025, 0.025, 0.1, 6); glow(tx - 0.58, F + 0.9, tz + 0.25, 0.012, 0.025, 0.012);
  M.ink(0x7a5a3a, SURF.plain, 0.08).drum(tx + 0.05, F + 0.775, tz + 0.22, 0.045, 0.05, 0.11, 8, false);
  M.ink(steel, SURF.plain).box(tx + 0.25, F + 0.785, tz - 0.08, 0.38, 0.006, 0.024, 0.15); M.ink(dark).box(tx + 0.25 - Math.cos(0.15) * 0.4, F + 0.79, tz - 0.08 + Math.sin(0.15) * 0.4, 0.015, 0.012, 0.09, 0.15);
  B(tx, tz, 0.72, 0.44, -1, F + 0.8);
  // the coal bin by the hearth
  const kx = hx - 0.2, kz = hz - 1.12; /* against the hearth's side, so that no body stands in a slot between them facing the end wall's bare brick (critic, 16 Dec) */
  M.ink(C.woodD, SURF.wood).box(kx, F + 0.24, kz - 0.3, 0.3, 0.24, 0.025).box(kx, F + 0.24, kz + 0.3, 0.3, 0.24, 0.025).box(kx - 0.3, F + 0.24, kz, 0.025, 0.24, 0.3).box(kx + 0.3, F + 0.24, kz, 0.025, 0.24, 0.3);
  M.ink(0x161412, SURF.stone, 0.3); for (let i = 0; i < 10; i++) M.box(kx + R.range(-0.22, 0.22), F + 0.4 + R.range(0, 0.06), kz + R.range(-0.22, 0.22), R.range(0.05, 0.09), 0.04, R.range(0.05, 0.09), R.range(0, 3));
  M.box(kx, F + 0.22, kz, 0.28, 0.2, 0.28);
  B(kx, kz, 0.32, 0.32, -1, F + 0.5);
  // a lantern hung from each tie beam
  yield; for (const [x, z] of [[-1.9, -1.0], [1.5, 1.4]]) { yield;
    M.ink(dark).box(x, top - 0.33, z, 0.006, 0.25, 0.006).box(x, top - 0.6, z, 0.07, 0.015, 0.07).box(x, top - 0.86, z, 0.075, 0.015, 0.075);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(x + sx * 0.065, top - 0.73, z + sz * 0.065, 0.008, 0.12, 0.008);
    glow(x, top - 0.74, z, 0.035, 0.07, 0.035);
  }
}
/* The cellar under the Hammer and Sheaf (backlog 3.1; Session 3304), after OG-108's inn: down a steep stair in the floor by
   the door, a stone room 5.6 by 8 m and 3.2 m below the bar room's floor, under its west half, on oak joists and a girder on
   one post. Nessa's stock: four great casks on a cradle along the back wall, a rack of bottles, a shelf of cheeses with hams
   and onions hung over it, crocks on a shelf by the stair, barrels, sacks and a crate, and an upturned barrel with a
   candle and a tally slate on it. Lit by two lanterns on the walls and the candle, darker than the room above. The land is
   not drawn over it (Land.HOLES), its ground is a pit (world/collide.js), and its walls and the stair hold a body */
function* cellarSteps(M, c) {
  const { h, gy, F, R, P, xF, zF, B } = c, { x0, x1, z0, z1 } = CELLAR, WL = CELLAR.well, Fc = F - CELLAR.deep, oak = 0x3e2c1c, dark = 0x3a3a3e;
  const W = (lx, ly, lz) => { const q = P(lx, lz); return { x: q[0], y: gy + ly, z: q[1] }; };
  const CL = { ...W(x0 + 0.26, Fc + 2.05, -2.3), r: 3.1, base: 0.16, also: [{ ...W(x1 - 0.26, Fc + 2.05, 0.62), r: 3.1, base: 0.16 }, { ...W(-2.3, Fc + 0.98, -0.85), r: 1.6, base: 0.16 }, { ...W(-3.9, Fc + 1.6, 2.2), r: 1.8, base: 0.16 }] };
  const was = M.lit; M.lit = CL;
  const glow = (x, y, z, a, b, d) => { M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(x, y, z, a, b, d, 0, 1); M.lit = CL; };
  const up = (a, b, p, q, y) => M.quad([a, y, q], [b, y, q], [b, y, p], [a, y, p]);
  const down = (a, b, p, q, y) => M.quad([a, y, p], [b, y, p], [b, y, q], [a, y, q]);
  // its ground, and the walls that hold a body in it
  yield; { const m = P((x0 + x1) / 2, (z0 + z1) / 2); Z.pit(m[0], m[1], (x1 - x0) / 2, (z1 - z0) / 2, h.yaw, gy + Fc); }
  const T = 0.3, mz = (z0 + z1) / 2, mx = (x0 + x1) / 2;
  B(x0 - T / 2, mz, T / 2, (z1 - z0) / 2 + T, Fc - 1, F); B(x1 + T / 2, mz, T / 2, (z1 - z0) / 2 + T, Fc - 1, F);
  B(mx, z0 - T / 2, (x1 - x0) / 2 + T, T / 2, Fc - 1, F); B(mx, z1 + T / 2, (x1 - x0) / 2 + T, T / 2, Fc - 1, F);
  // the walls: rubble in rough courses on a black backing
  M.ink(0x16130f, SURF.stone, 0.04); xF(z0, z1, Fc, F, x0 + 0.005, 1, 0.7); xF(z0, z1, Fc, F, x1 - 0.005, -1, 0.7); zF(x0, x1, Fc, F, z0 + 0.005, 1, 0.7); zF(x0, x1, Fc, F, z1 - 0.005, -1, 0.7);
  const ST = [0x6a6152, 0x5e5649, 0x736a5a, 0x575046, 0x655c4e, 0x7a705e];
  const course = (a0, a1, fixed, alongX, s) => { for (let y = Fc, row = 0; y < F - 0.03; row++) { const ch = Math.min(F - y, R.range(0.2, 0.34)); let first = row % 2 === 1;
    for (let a = a0; a < a1 - 0.03;) { const L = Math.min(a1 - a, first ? R.range(0.12, 0.28) : R.range(0.3, 0.6)), m = a + L / 2, dp = R.range(0.02, 0.05); first = false;
      if (L > 0.06) { M.ink(R.pick(ST), SURF.stone, 0.12); if (alongX) M.box(m, y + ch / 2, fixed + s * dp, L / 2 - 0.015, ch / 2 - 0.015, dp, 0, 0.9); else M.box(fixed + s * dp, y + ch / 2, m, dp, ch / 2 - 0.015, L / 2 - 0.015, 0, 0.9); }
      a += L; } y += ch; } };
  course(z0, z1, x0, false, 1); course(z0, z1, x1, false, -1); course(x0, x1, z0, true, 1); course(x0, x1, z1, true, -1);
  // the floor: dark flags, damp toward the walls
  const FLc = [0x4e483f, 0x585146, 0x4a443b, 0x534c41, 0x5c5548];
  M.ink(0x1e1a16, SURF.stone, 0.04); up(x0, x1, z0, z1, Fc);
  yield; for (let a = x0; a < x1 - 0.05; a += 0.62) for (let p = z0; p < z1 - 0.05; p += 0.67) { const b = Math.min(x1, a + 0.62), q = Math.min(z1, p + 0.67), k = Math.min(a - x0, x1 - b, p - z0, z1 - q) < 0.3 ? 0.8 : 1; M.ink(R.pick(FLc), SURF.stone, 0.1); M.quad([a + 0.012, Fc + 0.01, q - 0.012], [b - 0.012, Fc + 0.01, q - 0.012], [b - 0.012, Fc + 0.01, p + 0.012], [a + 0.012, Fc + 0.01, p + 0.012], k, k, k, k); }
  // the ceiling: the bar room's boards from beneath (none over the well), the joists, a trimmer along the well, a girder on its post
  yield; for (let i = 0; z0 + i * 0.2 < z1 - 0.01; i++) { const p = z0 + i * 0.2, q = Math.min(z1, p + 0.2); M.ink(R.pick([0x3e2c1e, 0x463222, 0x3a2a1c]), SURF.wood, 0.06); down(i < 5 ? WL.x1 : x0, x1, p, q, F - 0.02); }
  M.ink(oak, SURF.wood, 0.06);
  yield; for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.6) { const a = x < WL.x1 ? WL.z1 + 0.12 : z0; M.box(x, F - 0.1, (a + z1) / 2, 0.06, 0.08, (z1 - a) / 2); }
  M.box((x0 + WL.x1) / 2, F - 0.11, WL.z1 + 0.06, (WL.x1 - x0) / 2, 0.11, 0.06).box(mx, F - 0.3, 0.4, (x1 - x0) / 2, 0.12, 0.12);
  M.box(-3.5, (Fc + F - 0.42) / 2, 0.4, 0.12, (F - 0.42 - Fc) / 2, 0.12).box(-3.5, F - 0.45, 0.4, 0.16, 0.04, 0.3).box(-3.5, Fc + 0.04, 0.4, 0.18, 0.04, 0.18);
  B(-3.5, 0.4, 0.14, 0.14, Fc - 1, F);
  // the stair: twelve steep treads down along the front wall from the well's head by the door, boarded underneath, open at
  // its foot; a rail round the well above, and one down the stair's open side
  const n = 13, rise = CELLAR.deep / n, tread = (WL.x1 - WL.x0) / (n - 1), zc = (z0 + WL.z1) / 2, hz2 = (WL.z1 - z0) / 2;
  yield; for (let i = 0; i < n - 1; i++) { yield;
    const a = WL.x1 - (i + 1) * tread, yT = F - (i + 1) * rise;
    M.ink(R.pick([0x5a4430, 0x553d29]), SURF.wood, 0.05).box(a + tread / 2, yT - 0.03, zc, tread / 2 + 0.01, 0.03, hz2 - 0.02);
    M.ink(0x4e3826, SURF.wood, 0.05).box(a + tread - 0.012, yT + rise / 2 - 0.03, zc, 0.012, rise / 2 - 0.03, hz2 - 0.03);
    B(a + tread / 2, zc, tread / 2, hz2, Fc - 1, yT - 0.4);
    if (yT > Fc + 0.8) B(a + tread / 2, WL.z1, tread / 2, 0.05, yT + 0.1, Math.min(yT + 1.0, F + 1.0));
  }
  M.ink(0x4e3826, SURF.wood, 0.06);
  const sY = (x) => Fc + rise - 0.06 + (x - WL.x0) / (WL.x1 - WL.x0) * (F - Fc - rise);
  yield; for (let i = 0; i < 6; i++) { const a = WL.x0 + (WL.x1 - WL.x0) * i / 6, b = WL.x0 + (WL.x1 - WL.x0) * (i + 1) / 6; M.quad([a, Fc, WL.z1], [b, Fc, WL.z1], [b, sY(b), WL.z1], [a, sY(a), WL.z1], 0.85, 0.85, 1, 1); }
  yield; { const m = P((WL.x0 + WL.x1) / 2, zc), Lh = (WL.x1 - WL.x0) / 2; Z.floor(m[0], m[1], Lh, hz2, h.yaw, (lx) => gy + F - rise * Math.min(n - 1, Math.max(1, Math.floor((Lh - lx) / tread) + 1))); }
  M.ink(oak, SURF.wood, 0.05).box(WL.x1 - 0.04, F - 0.11, zc, 0.04, 0.11, hz2);
  M.box((x0 + WL.x1) / 2, F + 0.95, WL.z1, (WL.x1 - x0) / 2, 0.035, 0.035);
  yield; for (let x = x0 + 0.16; x < WL.x1 - 0.05; x += 0.165) M.box(x, F + 0.47, WL.z1, 0.016, 0.47, 0.016);
  M.box(WL.x1 - 0.04, (Fc + F + 1.0) / 2, WL.z1, 0.05, (F + 1.0 - Fc) / 2, 0.05).drum(WL.x1 - 0.04, F + 1.0, WL.z1, 0.06, 0.03, 0.06, 6);
  B(WL.x1 - 0.04, WL.z1, 0.06, 0.06, Fc - 1, F + 1.05); B((x0 + WL.x1) / 2, WL.z1, (WL.x1 - x0) / 2, 0.05, F + 0.05, F + 1.0);
  yield; { const xb = WL.x0 + 3 * tread, ya = sY(WL.x1 - 0.1) + 0.9, yb = sY(xb) + 0.9, z = WL.z1 + 0.03, xa = WL.x1 - 0.1;
    M.quad([xb, yb + 0.03, z - 0.03], [xa, ya + 0.03, z - 0.03], [xa, ya + 0.03, z + 0.03], [xb, yb + 0.03, z + 0.03]).quad([xa, ya - 0.03, z + 0.03], [xb, yb - 0.03, z + 0.03], [xb, yb + 0.03, z + 0.03], [xa, ya + 0.03, z + 0.03]).quad([xb, yb - 0.03, z - 0.03], [xa, ya - 0.03, z - 0.03], [xa, ya + 0.03, z - 0.03], [xb, yb + 0.03, z - 0.03]);
    M.box(xb, (Fc + yb + 0.04) / 2, z, 0.04, (yb + 0.04 - Fc) / 2, 0.04); B(xb, z, 0.05, 0.05, Fc - 1, yb);
    for (let x = xb + 0.4; x < xa - 0.2; x += 0.4) { const y = sY(x); M.box(x, (y + y + 0.9) / 2, z, 0.016, 0.45, 0.016); } }
  // a lantern on an iron bracket, out from a wall that runs along z (s: the way out from it)
  const lamp = (xw, z, s) => { const x = xw + s * 0.26, y = Fc + 2.05;
    M.ink(dark).box(xw + s * 0.13, Fc + 2.38, z, 0.13, 0.015, 0.015).box(xw + s * 0.02, Fc + 2.3, z, 0.02, 0.1, 0.04).box(x, (Fc + 2.38 + y + 0.14) / 2, z, 0.006, (Fc + 2.38 - y - 0.14) / 2, 0.006);
    M.box(x, y + 0.13, z, 0.07, 0.015, 0.07).box(x, y - 0.13, z, 0.075, 0.015, 0.075); for (const a of [-1, 1]) for (const b of [-1, 1]) M.box(x + a * 0.065, y, z + b * 0.065, 0.008, 0.12, 0.008);
    glow(x, y, z, 0.035, 0.07, 0.035); };
  lamp(x0, -2.3, 1); lamp(x1, 0.62, -1);
  // four great casks on a cradle along the back wall, their heads to the room, each with its tap; a bucket under one
  M.ink(oak, SURF.wood, 0.06).box(-3.9, Fc + 0.08, 3.0, 2.2, 0.08, 0.07).box(-3.9, Fc + 0.08, 3.75, 2.2, 0.08, 0.07);
  yield; for (const x of [-5.55, -4.45, -3.35, -2.25]) { yield;
    M.ink(C.wood, SURF.wood).log(x, Fc + 0.6, 3.38, 0.45, 0.55, 14, Math.PI / 2);
    M.ink(C.iron); for (const k of [-0.47, -0.22, 0.22, 0.47]) M.log(x, Fc + 0.6, 3.38 + k, 0.462, 0.025, 14, Math.PI / 2);
    { M.ink(0x6a4a2c, SURF.wood, 0.08); const zh = 2.825, yc = Fc + 0.6; for (let k = 0; k < 14; k++) { const a0 = k / 14 * 6.283, a1 = (k + 1) / 14 * 6.283; M.tri([x, yc, zh], [x + Math.cos(a1) * 0.44, yc + Math.sin(a1) * 0.44, zh], [x + Math.cos(a0) * 0.44, yc + Math.sin(a0) * 0.44, zh]); }
      M.ink(0x4a3420, SURF.wood); for (const dx of [-0.15, 0.15]) M.box(x + dx, yc, zh - 0.006, 0.012, 0.4, 0.004); } /* the head, toward the room: its staves' end, and two battens */
    M.ink(0x2e2418, SURF.wood).drum(x, Fc + 0.66, 2.81, 0.08, 0.08, 0.02, 8); M.ink(0x8a6a3a, SURF.plain).box(x, Fc + 0.36, 2.8, 0.02, 0.02, 0.06).box(x, Fc + 0.32, 2.75, 0.015, 0.04, 0.015);
  }
  M.ink(0x8a6a4a, SURF.plain, 0.08).drum(-3.9, Fc + 1.08, 3.4, 0.07, 0.08, 0.02, 8); M.ink(0xe8dcc0, SURF.plain).drum(-3.9, Fc + 1.1, 3.4, 0.025, 0.025, 0.12, 6); glow(-3.9, Fc + 1.245, 3.4, 0.012, 0.025, 0.012);
  M.ink(0x4a3a28, SURF.wood).drum(-4.45, Fc, 2.55, 0.16, 0.18, 0.24, 9, false); M.ink(C.iron).drum(-4.45, Fc + 0.18, 2.55, 0.185, 0.185, 0.025, 9, false);
  B(-3.9, 3.38, 2.15, 0.62, Fc - 1, Fc + 1.08); B(-4.45, 2.55, 0.2, 0.2, Fc - 1, Fc + 0.25);
  // the rack of bottles on the east wall, lying in rows
  yield; { const rx = -0.92, ra = -2.7, rb = 0.3;
    M.ink(oak, SURF.wood, 0.06); for (const z of [ra, (ra + rb) / 2, rb]) M.box(rx, Fc + 1.0, z, 0.2, 1.0, 0.03);
    for (const y of [0.3, 0.75, 1.2, 1.65]) { M.ink(oak, SURF.wood, 0.06).box(rx, Fc + y, (ra + rb) / 2, 0.2, 0.015, (rb - ra) / 2);
      for (let z = ra + 0.08; z < rb - 0.06; z += 0.1) { if (Math.abs(z - (ra + rb) / 2) < 0.06 || R.chance(0.12)) continue; M.ink(R.pick([0x1e3a24, 0x2a3a1a, 0x3a2414, 0x1a2a30, 0x4a3a1e]), SURF.plain, 0.08).log(rx - 0.02, Fc + y + 0.055, z, 0.04, 0.13, 6, 0); M.ink(0x2a2a22, SURF.plain).log(rx - 0.19, Fc + y + 0.055, z, 0.016, 0.05, 5, 0); } }
    B(rx, (ra + rb) / 2, 0.22, (rb - ra) / 2 + 0.04, Fc - 1, Fc + 2.0); }
  // on the east wall by the casks, a shelf of cheeses, and over it hams, a string of onions and sausages on pegs
  yield; { const sx = -0.98, za = 0.95, zb = 2.6;
    M.ink(oak, SURF.wood, 0.06); for (const y of [0.5, 1.0]) M.box(sx, Fc + y, (za + zb) / 2, 0.26, 0.02, (zb - za) / 2); for (const z of [za, zb]) M.box(sx, Fc + 0.55, z, 0.25, 0.55, 0.025);
    for (const y of [0.52, 1.02]) for (let z = za + 0.22; z < zb - 0.15; z += R.range(0.38, 0.46)) { M.ink(R.pick([0xd8b860, 0xc8a850, 0xe0c878, 0xb89040]), SURF.plain, 0.08).drum(sx + R.range(-0.04, 0.04), Fc + y, z, 0.17, 0.17, R.range(0.09, 0.13), 12); }
    B(sx, (za + zb) / 2, 0.28, (zb - za) / 2 + 0.03, Fc - 1, Fc + 1.15);
    M.ink(oak, SURF.wood).box(-0.76, Fc + 2.55, (za + zb) / 2, 0.06, 0.04, (zb - za) / 2);
    for (const [z, k] of [[1.05, 0], [1.6, 2], [2.15, 0], [2.5, 1]]) { M.ink(0x8a7a5a, 0).box(-0.8, Fc + 2.42, z, 0.005, 0.12, 0.005);
      if (k === 0) M.ink(0x6e4630, SURF.plain, 0.1).drum(-0.84, Fc + 1.82, z, 0.16, 0.07, 0.48, 9);
      else if (k === 1) { M.ink(0xb08a5a, SURF.thatch, 0.15); for (let i = 0; i < 7; i++) M.drum(-0.84 + R.range(-0.03, 0.03), Fc + 2.28 - i * 0.075, z + R.range(-0.05, 0.05), 0.045, 0.02, 0.07, 6); }
      else if (k === 2) M.ink(0x6a3020, SURF.plain, 0.1).log(-0.84, Fc + 2.0, z, 0.035, 0.3, 6, 0).log(-0.84, Fc + 2.0, z + 0.1, 0.035, 0.28, 6, 0); }
    }
  // crocks and jars on a shelf by the stair's head, under the floor
  yield; { const za = -3.8, xa = -2.9, xb = -1.2;
    M.ink(oak, SURF.wood, 0.06); for (const y of [0.4, 0.9, 1.4]) M.box((xa + xb) / 2, Fc + y, za, (xb - xa) / 2, 0.02, 0.2); for (const x of [xa, xb]) M.box(x, Fc + 0.75, za, 0.025, 0.75, 0.2);
    for (const y of [0.42, 0.92, 1.42]) for (let x = xa + 0.1; x < xb - 0.1;) { const r = R.range(0.07, 0.13), hgt = R.range(0.14, 0.3); M.ink(R.pick([0x8a6a4a, 0x6a5a40, 0xa08a5a, 0x7a4a2a, 0x5a5a50]), SURF.plain, 0.1).drum(x + r, Fc + y, za + R.range(-0.04, 0.04), r, r * R.range(0.6, 0.9), hgt, 8); x += r * 2 + R.range(0.03, 0.1); }
    B((xa + xb) / 2, za, (xb - xa) / 2 + 0.03, 0.22, Fc - 1, Fc + 1.6); }
  // on the west wall: barrels, sacks of meal, a crate and a bin of apples
  const barrel = (x, z, k = 1) => { M.ink(C.wood, SURF.wood).drum(x, Fc, z, 0.3 * k, 0.33 * k, 0.42 * k, 10, false).drum(x, Fc + 0.42 * k, z, 0.33 * k, 0.3 * k, 0.42 * k, 10); M.ink(C.iron).drum(x, Fc + 0.2 * k, z, 0.315 * k, 0.32 * k, 0.04, 10, false).drum(x, Fc + 0.64 * k, z, 0.32 * k, 0.315 * k, 0.04, 10, false); B(x, z, 0.34 * k, 0.34 * k, Fc - 1, Fc + 0.86 * k); };
  barrel(x0 + 0.42, -1.15); barrel(x0 + 0.42, -0.42); barrel(x0 + 1.12, -0.8, 0.85);
  M.ink(0xb0a078, SURF.cloth, 0.1).drum(x0 + 0.38, Fc, 0.45, 0.24, 0.15, 0.62, 9).drum(x0 + 0.38, Fc, 1.0, 0.23, 0.14, 0.58, 9).drum(x0 + 0.9, Fc, 0.72, 0.22, 0.14, 0.55, 9);
  B(x0 + 0.6, 0.72, 0.55, 0.55, Fc - 1, Fc + 0.62);
  M.ink(C.wood, SURF.wood).box(x0 + 0.45, Fc + 0.3, 1.82, 0.32, 0.3, 0.32).box(x0 + 0.45, Fc + 0.62, 1.82, 0.34, 0.02, 0.34); M.ink(C.woodD, SURF.wood).box(x0 + 0.45, Fc + 0.3, 1.82 - 0.325, 0.32, 0.04, 0.008);
  M.ink(C.wood, SURF.wood).box(x0 + 1.25, Fc + 0.22, 2.15, 0.36, 0.22, 0.3, 0, 0.86, 1); M.ink(0x7a2a1c, SURF.plain, 0.12); for (let i = 0; i < 22; i++) M.drum(x0 + 1.25 + R.range(-0.3, 0.3), Fc + 0.36 + R.range(0, 0.06), 2.15 + R.range(-0.24, 0.24), 0.05, 0.05, 0.07, 6);
  B(x0 + 0.85, 1.98, 0.8, 0.4, Fc - 1, Fc + 0.66);
  // in the middle, an upturned barrel for a table: a candle, a tally slate and chalk, a jug and a tankard
  yield; { const tx = -2.3, tz = -0.85; M.ink(C.wood, SURF.wood).drum(tx, Fc, tz, 0.3, 0.33, 0.42, 10, false).drum(tx, Fc + 0.42, tz, 0.33, 0.3, 0.4, 10); M.ink(C.iron).drum(tx, Fc + 0.2, tz, 0.315, 0.32, 0.04, 10, false);
    M.ink(0x2a2a2e, SURF.plain, 0.05).box(tx - 0.1, Fc + 0.83, tz + 0.08, 0.14, 0.01, 0.1, 0.3); M.ink(0xe8e4d8, SURF.plain).box(tx - 0.05, Fc + 0.845, tz + 0.12, 0.03, 0.006, 0.006, 0.8);
    M.ink(0x8a6a4a, SURF.plain, 0.08).drum(tx + 0.14, Fc + 0.82, tz - 0.12, 0.07, 0.05, 0.2, 9); M.ink(0x6a6e74, SURF.plain, 0.08).drum(tx - 0.16, Fc + 0.82, tz - 0.14, 0.045, 0.05, 0.11, 8, false);
    M.ink(0xe8dcc0, SURF.plain).drum(tx, Fc + 0.82, tz + 0.05, 0.025, 0.025, 0.1, 6); glow(tx, Fc + 0.945, tz + 0.05, 0.012, 0.025, 0.012);
    B(tx, tz, 0.34, 0.34, Fc - 1, Fc + 0.86); }
  M.lit = was;
}
// the common room of the Hammer and Sheaf (Nessa's inn), after OG-108's Gatelander inn: a low ceiling on dark joists, boards
// to the height of a hand on the walls, a bar at the far end with its casks and shelves, a long table under a lantern, a
// small table by the door and a round one by the fire with a settle, and the stair up to a landing where three doors stand
// shut (the rooms are 3.2's: "up the stair, on the left"). In the room's own frame; `c.B` adds what stops a body.
function* innRoomSteps(M, c) {
  const { h, gy, F, U, ix, iz, top, iR, dL, dR, hx, hz, R, P, zF, xF } = c, dark = 0x3a3a3e, oak = 0x3e2c1c, board = 0x4e3826, pew = 0x8a8478;
  /* what stands on the floor stops a body from the floor up, not from under the land: the cellar is below (Session 3304) */
  const B = (lx, lz, ax, az, y0, y1) => c.B(lx, lz, ax, az, Math.max(y0, F - 0.25), y1);
  const glow = (x, y, z, a, b, d) => { M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(x, y, z, a, b, d, 0, 1); M.lit = c.lit; };
  const up = (x0, x1, z0, z1, y) => M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  const down = (x0, x1, z0, z1, y) => M.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
  const strips = (x0, x1, z0, z1, y, f, k = 1.0) => { const n = Math.max(1, Math.round((x1 - x0) / k)); for (let i = 0; i < n; i++) { M.ink(R.pick([board, 0x553d29, 0x4a3524]), SURF.wood, 0.08); f(x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, z0, z1, y); } };
  // the floor: flags in rows, each its own grey-brown
  const FL = [0x6e665a, 0x7a7264, 0x645c50, 0x716a5c, 0x5e574c], nx = 16, nz = 10;
  /* (none over the cellar's well: a flag it cuts is laid in the pieces left of it) */
  const WL = CELLAR.well, flag = (a, b, p, q) => { if (b <= a || q <= p) return; if (a >= WL.x1 || p >= WL.z1) { up(a, b, p, q, F + 0.01); return; } flag(WL.x1, b, p, Math.min(q, WL.z1)); flag(a, b, WL.z1, q); };
  yield; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { M.ink(R.pick(FL), SURF.stone, 0.08); flag(-ix + i * 2 * ix / nx, -ix + (i + 1) * 2 * ix / nx, -iz + j * 2 * iz / nz, -iz + (j + 1) * 2 * iz / nz); }
  yield* cellarSteps(M, c);
  // the stair's well: along the back wall from x0 to x1, a body's width out from it
  const x0 = -0.6, x1 = 2.7, wz = iz - 0.95, n = 14, rise = (U - F) / n, tread = (x1 - x0) / n, zc = (wz + iz) / 2;
  // the upper floor: its boards seen from below and above, the well left open; joists across, a spine beam and its post
  yield; for (const [a, b, p, q] of [[-ix, ix, -iz, wz], [-ix, x0, wz, iz], [x1, ix, wz, iz]]) { strips(a, b, p, q, U - 0.14, down); strips(a, b, p, q, U, up, 0.8); }
  M.ink(oak, SURF.wood, 0.06);
  yield; for (let x = -ix + 0.45; x < ix - 0.2; x += 0.9) { const inW = x > x0 && x < x1; M.box(x, U - 0.22, inW ? (-iz + wz) / 2 : 0, 0.06, 0.08, inW ? (iz + wz) / 2 : iz); }
  M.box(0, U - 0.33, 0, ix, 0.13, 0.12).box((x0 + x1) / 2, U - 0.2, wz, (x1 - x0) / 2 + 0.06, 0.13, 0.07).box(x0, U - 0.2, zc, 0.07, 0.13, 0.48);
  yield; for (const sz of [-1, 1]) M.box(0, U - 0.24, sz * (iz - 0.08), ix, 0.1, 0.08);
  M.box(-0.4, (F + U - 0.46) / 2, 0, 0.11, (U - 0.46 - F) / 2, 0.11).box(-0.4, F + 0.04, 0, 0.17, 0.04, 0.17);
  yield; for (const s of [-1, 1]) M.box(-0.4 + s * 0.32, U - 0.62, 0, 0.32, 0.04, 0.05, -s * 0.75);
  B(-0.4, 0, 0.13, 0.13, -1, U);
  // a lantern hung on a chain
  const lantern = (x, z, yT, y) => {
    M.ink(dark).box(x, (yT + y + 0.14) / 2, z, 0.006, (yT - y - 0.14) / 2, 0.006).box(x, y + 0.13, z, 0.07, 0.015, 0.07).box(x, y - 0.13, z, 0.075, 0.015, 0.075);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(x + sx * 0.065, y, z + sz * 0.065, 0.008, 0.12, 0.008);
    glow(x, y, z, 0.035, 0.07, 0.035);
  };
  const candle = (x, y, z) => { M.ink(0xe8dcc0, SURF.plain).drum(x, y, z, 0.025, 0.025, 0.1, 6); glow(x, y + 0.125, z, 0.012, 0.025, 0.012); };
  const mug = (x, y, z) => { M.ink(R.pick([0x7a5a3a, 0x6a6e74, 0x8a6a4a]), SURF.plain, 0.08).drum(x, y, z, 0.045, 0.05, 0.11, 8, false); };
  const stool = (x, z) => { M.ink(C.wood, SURF.wood).drum(x, F + 0.42, z, 0.19, 0.19, 0.05, 8); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.09; M.box(x + Math.cos(a) * 0.12, F + 0.21, z + Math.sin(a) * 0.12, 0.025, 0.21, 0.025); } B(x, z, 0.2, 0.2, -1, F + 0.47); };
  const table = (x, z, hx2, hz2) => { M.ink(C.wood, SURF.wood).box(x, F + 0.74, z, hx2, 0.035, hz2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(x + sx * (hx2 - 0.08), F + 0.36, z + sz * (hz2 - 0.08), 0.04, 0.36, 0.04); B(x, z, hx2 + 0.02, hz2 + 0.02, -1, F + 0.8); };
  // posts on the walls under the plates, and boards to 1.1 m all round (none where the door is, none at the hearth)
  yield; for (const x of [-5.3, -0.4, 5.3]) M.box(x, (F + U) / 2, -iz + 0.07, 0.09, (U - F) / 2, 0.07);
  yield; for (const x of [-5.3, -1.6, 4.6]) M.box(x, (F + U) / 2, iz - 0.07, 0.09, (U - F) / 2, 0.07);
  const wain = (a, b, fixed, alongX, s) => { const k = Math.max(1, Math.round((b - a) / 0.5)); for (let i = 0; i < k; i++) { const m = a + (b - a) * (i + 0.5) / k, hw = (b - a) / k / 2 - 0.004; M.ink(R.pick([board, 0x553d29, 0x4a3524]), SURF.wood, 0.06); if (alongX) M.box(m, F + 0.55, fixed + s * 0.02, hw, 0.55, 0.02); else M.box(fixed + s * 0.02, F + 0.55, m, 0.02, 0.55, hw); } M.ink(oak, SURF.wood, 0.05); if (alongX) M.box((a + b) / 2, F + 1.12, fixed + s * 0.035, (b - a) / 2, 0.03, 0.035); else M.box(fixed + s * 0.035, F + 1.12, (a + b) / 2, 0.035, 0.03, (b - a) / 2); };
  wain(-ix, dL, -iz, true, 1); wain(dR, ix, -iz, true, 1); wain(-ix, x0, iz, true, -1); wain(x0, ix, iz, true, -1);
  wain(-iz, iz, -ix, false, 1);
  // the hearth's end wall, all of it stone in courses (OG-108: the Gatelander inn is stone and timber about its fire)
  const ST = [0x8a7f6c, 0x7c7262, 0x968a74, 0x6f6658, 0x857a66, 0x9a8f7a];
  M.ink(0x1e1a16, SURF.stone, 0.05); xF(-iz, iz, F, U, ix - 0.005, -1, 0.7);
  yield; for (let y = F, row = 0; y < U - 0.05; row++) { yield;
    const ch = Math.min(U - y, R.range(0.24, 0.36));
    for (let z = -iz + (row % 2 ? R.range(0.1, 0.35) : 0); z < iz - 0.02;) { const L = Math.min(iz - z, R.range(0.32, 0.62)); if (L > 0.06) { M.ink(R.pick(ST), SURF.stone, 0.1).box(ix - 0.03, y + ch / 2, z + L / 2, 0.03, ch / 2 - 0.012, L / 2 - 0.012, 0, 0.92); } z += L; }
    y += ch;
  }
  // the great hearth (OG-108), out from that wall: two jambs of dressed stone, a flat arch of voussoirs with its keystone,
  // an oak mantel on corbels, the breast in courses up to the joists, a raised hearthstone, the firebox black with soot;
  // in it andirons, a fire of five logs on a bed of embers with its flames, a crane and a pot; on the mantel plates and a
  // jug between two candles, a stag's antlers over it; pans on the breast, the poker and the bellows by the jamb
  yield; {
    const fx = ix - 0.73, oz = 0.95, jz = 1.55, oy = F + 1.35, my = F + 1.8;
    const course = (x0, x1, z0, z1, y0, y1, k = 0.3) => { for (let y = y0, r = 0; y < y1 - 0.02; r++) { const ch = Math.min(y1 - y, R.range(k * 0.8, k * 1.2)); for (let z = z0 + (r % 2 ? R.range(0.05, 0.2) : 0) * (z1 - z0 > 0.8 ? 1 : 0); z < z1 - 0.01;) { const L = Math.min(z1 - z, R.range(0.3, 0.55)); M.ink(R.pick(ST), SURF.stone, 0.1).box((x0 + x1) / 2, y + ch / 2, z + L / 2, (x1 - x0) / 2, ch / 2 - 0.01, L / 2 - 0.01, 0, 0.9); z += L; } y += ch; } };
    M.ink(0x15110e, 0, 0.04).box(ix - 0.06, (F + oy) / 2, hz, 0.04, (oy - F) / 2, oz).box((fx + ix) / 2, oy - 0.02, hz, (ix - fx) / 2, 0.02, oz);
    for (const s of [-1, 1]) { M.ink(0x1d1814, 0, 0.04).box((fx + ix) / 2, (F + oy) / 2, hz + s * (oz - 0.01), (ix - fx) / 2 - 0.02, (oy - F) / 2, 0.01); course(fx, ix, s < 0 ? hz - jz : hz + oz, s < 0 ? hz - oz : hz + jz, F, oy, 0.28); }
    for (let i = 0; i < 7; i++) { const z0 = hz - oz - 0.05 + i * (2 * oz + 0.1) / 7, z1 = z0 + (2 * oz + 0.1) / 7, k = i === 3; M.ink(k ? 0x9e927c : R.pick(ST), SURF.stone, 0.08).box(fx + (k ? -0.03 : 0) + 0.3, oy + 0.21 + (k ? 0.02 : 0), (z0 + z1) / 2, 0.33, 0.2 + (k ? 0.03 : 0), (z1 - z0) / 2 - 0.012, 0, 0.92); }
    course(fx, ix, hz - jz, hz - oz - 0.05, oy, my - 0.1, 0.22); course(fx, ix, hz + oz + 0.05, hz + jz, oy, my - 0.1, 0.22);
    M.ink(oak, SURF.wood, 0.06).box(fx - 0.06, my, hz, 0.17, 0.09, jz + 0.15);
    for (const s of [-1, 1]) M.ink(R.pick(ST), SURF.stone, 0.08).box(fx - 0.08, my - 0.19, hz + s * (jz - 0.1), 0.12, 0.1, 0.1);
    course(fx + 0.08, ix, hz - jz + 0.12, hz + jz - 0.12, my + 0.09, U - 0.14, 0.3);
    M.ink(0x6a6458, SURF.stone, 0.1).box(fx - 0.35, F + 0.03, hz, 0.4, 0.03, jz - 0.1); M.ink(0x5a5448, SURF.stone, 0.12).box((fx + ix) / 2, F + 0.07, hz, (ix - fx) / 2, 0.06, oz - 0.02);
    // the fire: andirons, logs, embers and flames
    for (const s of [-1, 1]) M.ink(0x1e1e22, 0, 0.05).box(fx + 0.15, F + 0.2, hz + s * 0.5, 0.025, 0.07, 0.025).box(fx + 0.35, F + 0.15, hz + s * 0.5, 0.24, 0.018, 0.018).drum(fx + 0.12, F + 0.27, hz + s * 0.5, 0.035, 0.035, 0.06, 6);
    M.ink(0x2a1a10, SURF.wood); for (const [y, z, r, yaw] of [[0.2, -0.15, 0.08, Math.PI / 2], [0.2, 0.18, 0.075, Math.PI / 2], [0.3, 0.02, 0.07, Math.PI / 2 + 0.15], [0.17, 0.42, 0.06, 0.6], [0.17, -0.45, 0.06, -0.5]]) M.log(fx + 0.4, F + y, hz + z, r, 0.42, 7, yaw);
    M.lit = null; M.ink(0xff5a18, SURF.ember, 0).box(fx + 0.4, F + 0.14, hz, 0.24, 0.03, 0.55, 0, 1); M.lit = c.lit;
    M.lit = null; for (let i = 0; i < 7; i++) { const z = hz - 0.45 + i * 0.15 + R.range(-0.04, 0.04), k = 1 - Math.abs(i - 3) / 5, x = fx + 0.42 + R.range(-0.08, 0.08), hh = R.range(0.3, 0.55) * k;
      M.ink(0xff5214, SURF.ember, 0).drum(x, F + 0.22, z, R.range(0.07, 0.1), 0, hh, 6, false); M.ink(0xffa040, SURF.ember, 0).drum(x - 0.03, F + 0.22, z, 0.045, 0, hh * 0.6, 5, false); } M.lit = c.lit;
    M.ink(0x1e1e22, 0, 0.05).box(fx + 0.1, F + 1.0, hz - oz + 0.05, 0.02, 0.3, 0.02).box(fx + 0.35, F + 1.22, hz - oz + 0.3, 0.012, 0.012, 0.3, 0).box(fx + 0.35, F + 0.98, hz - 0.3, 0.006, 0.24, 0.006);
    M.ink(0x26262a, 0, 0.06).drum(fx + 0.35, F + 0.55, hz - 0.3, 0.15, 0.2, 0.24, 10).drum(fx + 0.35, F + 0.79, hz - 0.3, 0.16, 0.16, 0.02, 10);
    // on the mantel; over it, antlers; pans and tools
    for (let i = 0; i < 5; i++) { const z = hz - 1.15 + i * 0.32; if (i === 2) continue; M.ink(R.pick([0x9a9a98, 0xb0aaa0, 0x8a6a4a]), SURF.plain, 0.06).log(fx - 0.08, my + 0.21, z, 0.12, 0.012, 12, 0).box(fx - 0.1, my + 0.1, z, 0.01, 0.01, 0.1); }
    M.ink(0x8a6a4a, SURF.plain, 0.08).drum(fx - 0.05, my + 0.09, hz, 0.09, 0.06, 0.26, 9); candle(fx - 0.06, my + 0.09, hz - 1.45); candle(fx - 0.06, my + 0.09, hz + 1.45);
    M.ink(0x5a4632, SURF.wood, 0.06).log(fx + 0.06, F + 2.28, hz, 0.15, 0.03, 10, 0);
    for (const s of [-1, 1]) { M.ink(0xcbbd9e, SURF.plain, 0.1); let x = fx + 0.05, y = F + 2.3, z = hz + s * 0.08; for (let i = 0; i < 5; i++) { const nz = z + s * 0.11, ny = y + 0.07; M.box(x - 0.01, (y + ny) / 2, (z + nz) / 2, 0.015, 0.05, 0.065, 0); if (i === 1 || i === 3) M.box(x - 0.02, ny + 0.06, nz - s * 0.02, 0.012, 0.07, 0.012); z = nz; y = ny; } }
    for (const [z, r] of [[hz - jz + 0.25, 0.12], [hz + jz - 0.25, 0.1], [hz + jz - 0.5, 0.08]]) { M.ink(0x1e1e22).box(fx - 0.02, F + 1.6 + r, z, 0.02, 0.01, 0.01); M.ink(0xb06a3a, SURF.plain, 0.08).log(fx - 0.03, F + 1.45 - r * 0.5, z, r, 0.015, 12, 0).box(fx - 0.03, F + 1.5 + r * 0.6, z, 0.012, 0.12, 0.012); }
    M.ink(0x1e1e22).box(fx - 0.12, F + 0.42, hz - jz - 0.05, 0.012, 0.42, 0.012, 0).box(fx - 0.2, F + 0.4, hz - jz - 0.05, 0.012, 0.4, 0.012);
    M.ink(0x5a3e26, SURF.cloth, 0.08).box(fx - 0.15, F + 0.6, hz + jz + 0.12, 0.03, 0.18, 0.11).ink(oak, SURF.wood).box(fx - 0.15, F + 0.32, hz + jz + 0.12, 0.012, 0.1, 0.012);
    B((fx + ix) / 2 - 0.1, hz, (ix - fx) / 2 + 0.1, jz, -1, U);
    const fp = P(fx + 0.4, hz); out.fires.push({ x: fp[0], y: gy + F + 0.3, z: fp[1], r: 1.1 });
  }
  // the bar across the far end: a counter, the casks on their cradle behind it, shelves of jugs and bottles, tankards hung
  const bx = -4.0, bz0 = -1.4, bz1 = 3.0, bc = (bz0 + bz1) / 2, bh = (bz1 - bz0) / 2;
  M.ink(oak, SURF.wood, 0.06).box(bx, F + 0.5, bc, 0.25, 0.5, bh);
  M.ink(0x5a4430, SURF.wood, 0.05).box(bx, F + 1.03, bc, 0.34, 0.03, bh + 0.06);
  M.ink(board, SURF.wood); for (let z = bz0 + 0.2; z < bz1 - 0.1; z += 0.4) M.box(bx + 0.26, F + 0.5, z, 0.015, 0.44, 0.03);
  M.ink(dark).box(bx + 0.33, F + 0.14, bc, 0.02, 0.02, bh - 0.05);
  yield; for (const z of [-0.9, -0.55, 0.9, 1.25, 2.4]) mug(bx + R.range(-0.12, 0.12), F + 1.06, z);
  M.ink(0x8a6a4a, SURF.plain, 0.08).drum(bx - 0.05, F + 1.06, 0.2, 0.08, 0.05, 0.24, 9); candle(bx + 0.1, F + 1.06, 2.75);
  M.ink(0xcfc6ae, SURF.cloth).box(bx, F + 1.065, 1.7, 0.2, 0.006, 0.15, 0.2);
  B(bx, bc, 0.36, bh + 0.08, -1, F + 1.08);
  const kx = -ix + 0.5;
  M.ink(oak, SURF.wood).box(kx - 0.2, F + 0.1, 0.4, 0.05, 0.1, 1.55).box(kx + 0.2, F + 0.1, 0.4, 0.05, 0.1, 1.55);
  yield; for (const z of [-0.6, 0.2, 1.0, 1.8]) { yield;
    M.ink(C.wood, SURF.wood).log(kx, F + 0.52, z, 0.34, 0.4, 12); M.ink(C.iron).log(kx - 0.28, F + 0.52, z, 0.352, 0.022, 12).log(kx + 0.28, F + 0.52, z, 0.352, 0.022, 12);
    M.ink(dark).box(kx + 0.43, F + 0.38, z, 0.03, 0.02, 0.02).box(kx + 0.45, F + 0.33, z, 0.012, 0.04, 0.012);
  }
  B(kx, 0.6, 0.45, 1.6, -1, F + 0.9);
  M.ink(C.wood, SURF.wood); for (const y of [1.45, 1.9, 2.32]) M.box(-ix + 0.15, F + y, 0.6, 0.15, 0.02, 2.0);
  M.ink(oak, SURF.wood).box(-ix + 0.15, F + 1.9, -1.42, 0.15, 0.47, 0.02).box(-ix + 0.15, F + 1.9, 2.62, 0.15, 0.47, 0.02);
  const POT = [0x6a5a40, 0x8a6a4a, 0x3a4a3a, 0x5a3a2a, 0xa08a5a, 0x2e3a2c, 0x7a7266];
  yield; for (const y of [1.47, 1.92, 2.34]) for (let z = -1.3; z < 2.5;) { const r = R.range(0.035, 0.08), hgt = R.range(0.1, 0.28); M.ink(R.pick(POT), SURF.plain, 0.12).drum(-ix + 0.15 + R.range(-0.04, 0.04), F + y + 0.02, z + r, r, r * R.range(0.35, 1), hgt, 7); z += r * 2 + R.range(0.02, 0.1); }
  M.ink(dark).box(bx, U - 0.48, bc, 0.02, 0.02, bh - 0.1); for (const z of [bz0 + 0.3, bz1 - 0.3]) M.box(bx, U - 0.33, z, 0.01, 0.15, 0.01);
  yield; for (let z = bz0 + 0.45; z < bz1 - 0.3; z += 0.34) { M.ink(dark).box(bx, U - 0.53, z, 0.005, 0.04, 0.005); M.ink(R.pick([0x7a5a3a, 0x6a6e74, 0x5a4030]), SURF.plain, 0.08).drum(bx, U - 0.72, z, 0.045, 0.05, 0.12, 8, true); }
  // in the corner behind the bar, sacks and a crate
  M.ink(C.wood, SURF.wood).box(-ix + 0.4, F + 0.25, iz - 0.4, 0.25, 0.25, 0.25); M.ink(0xb0a078, SURF.cloth, 0.1).drum(-ix + 0.95, F, iz - 0.35, 0.22, 0.14, 0.55, 9).drum(-ix + 0.4, F + 0.5, iz - 0.4, 0.2, 0.12, 0.42, 9);
  B(-ix + 0.65, iz - 0.4, 0.55, 0.3, -1, F + 0.95);
  lantern(bx + 0.1, 0.6, U - 0.2, U - 0.8);
  // the long table under its lantern, with a bench each side and supper on it
  const tx = 1.95, tz = -0.6, th = 1.65;
  M.ink(C.wood, SURF.wood).box(tx, F + 0.75, tz, th, 0.04, 0.42);
  M.ink(C.woodD, SURF.wood); for (const s of [-1, 1]) { M.box(tx + s * (th - 0.3), F + 0.37, tz, 0.05, 0.37, 0.05).box(tx + s * (th - 0.3), F + 0.04, tz, 0.06, 0.04, 0.36).box(tx + s * (th - 0.3), F + 0.68, tz, 0.05, 0.03, 0.34); }
  M.box(tx, F + 0.3, tz, th - 0.3, 0.03, 0.03);
  yield; for (const s of [-1, 1]) { const z = tz + s * 0.85; M.ink(C.wood, SURF.wood).box(tx, F + 0.45, z, th - 0.05, 0.035, 0.17); M.ink(C.woodD, SURF.wood); for (const e of [-1, 1]) M.box(tx + e * (th - 0.3), F + 0.21, z, 0.04, 0.21, 0.14); B(tx, z, th - 0.03, 0.19, -1, F + 0.48); }
  B(tx, tz, th + 0.02, 0.44, -1, F + 0.8);
  yield; for (let i = 0; i < 5; i++) { const x = tx - th + 0.35 + i * 0.7, s = i % 2 ? 1 : -1; M.ink(0x7a7266, SURF.plain, 0.06).drum(x, F + 0.79, tz + s * 0.22, 0.12, 0.13, 0.015, 10); M.ink(0x6a4a2a, SURF.plain, 0.08).drum(x, F + 0.8, tz + s * 0.22, 0.08, 0.1, 0.05, 9, false); M.ink(0x7a4a24, SURF.plain, 0.1).drum(x, F + 0.84, tz + s * 0.22, 0.08, 0.08, 0.005, 9); mug(x + 0.18, F + 0.79, tz + s * 0.12); }
  M.ink(0xb08850, SURF.plain, 0.1).log(tx - 0.3, F + 0.84, tz - 0.02, 0.07, 0.14, 8, 0.4).log(tx + 0.75, F + 0.84, tz + 0.03, 0.065, 0.12, 8, -0.3);
  M.ink(0x8a6a4a, SURF.plain, 0.08).drum(tx + 0.2, F + 0.79, tz, 0.07, 0.045, 0.2, 9); candle(tx - 0.9, F + 0.79, tz + 0.02); candle(tx + 1.2, F + 0.79, tz - 0.04);
  // over it, a cartwheel of candles on three short chains (OG-108's iron rings of light) in place of a lantern; hung high,
  // 2.2 m up, clear of the spine beam and above the camera's own height (2.16 m at its longest arm), so that turning in the
  // room never puts it across the frame (the critic's report of 15 Dec: at 1.75 m the camera passed through it)
  yield; { const wy = U - 0.5, wr = 0.5, tz = -0.72;
    M.ink(oak, SURF.wood, 0.06); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, b = (i + 1) / 12 * 6.283, mx = (Math.cos(a) + Math.cos(b)) / 2 * wr, mz = (Math.sin(a) + Math.sin(b)) / 2 * wr; M.box(tx + mx, wy, tz + mz, 0.035, 0.035, wr * 0.27, -(a + b) / 2 + Math.PI / 2 + Math.PI / 2); }
    for (let i = 0; i < 3; i++) M.box(tx, wy, tz, wr, 0.02, 0.02, i * 1.047);
    M.drum(tx, wy - 0.06, tz, 0.07, 0.07, 0.12, 8);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, x = tx + Math.cos(a) * wr * 0.95, z = tz + Math.sin(a) * wr * 0.95; M.ink(dark).quad([x, wy, z], [x + 0.01, wy, z], [tx + 0.01, U - 0.3, tz], [tx, U - 0.3, tz]).quad([x + 0.01, wy, z], [x, wy, z], [tx, U - 0.3, tz], [tx + 0.01, U - 0.3, tz]); }
    M.ink(dark).box(tx, U - 0.26, tz, 0.012, 0.05, 0.012);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; candle(tx + Math.cos(a) * wr, wy + 0.035, tz + Math.sin(a) * wr); } }
  // candles in iron sconces on the walls, each its own small pool
  const sconce = (x, z, s) => { M.ink(dark).box(x, F + 1.7, z + s * 0.03, 0.04, 0.09, 0.012).box(x, F + 1.66, z + s * 0.12, 0.01, 0.01, 0.09).drum(x, F + 1.64, z + s * 0.2, 0.05, 0.06, 0.03, 8); candle(x, F + 1.67, z + s * 0.2); };
  sconce(0.9, -iz, 1); sconce(-5.2, -iz, 1); sconce(-1.6, iz, -1); sconce(4.6, iz, -1);
  // a dresser against the front wall: a cupboard below, a rack of plates stood on its rails above, jugs and a crock
  yield; { const dx0 = 1.9, dz = -iz + 0.24, dwh = 0.8;
    M.ink(oak, SURF.wood, 0.06).box(dx0, F + 0.45, dz, dwh, 0.45, 0.24).box(dx0, F + 0.93, dz - 0.02, dwh + 0.04, 0.03, 0.27);
    M.ink(0x4a3424, SURF.wood, 0.05).box(dx0 - 0.4, F + 0.45, dz + 0.245, 0.36, 0.36, 0.01).box(dx0 + 0.4, F + 0.45, dz + 0.245, 0.36, 0.36, 0.01); M.ink(dark).box(dx0 - 0.08, F + 0.5, dz + 0.26, 0.015, 0.04, 0.01).box(dx0 + 0.08, F + 0.5, dz + 0.26, 0.015, 0.04, 0.01);
    M.ink(oak, SURF.wood, 0.06).box(dx0 - dwh, F + 1.5, dz - 0.12, 0.03, 0.55, 0.12).box(dx0 + dwh, F + 1.5, dz - 0.12, 0.03, 0.55, 0.12).box(dx0, F + 2.07, dz - 0.1, dwh + 0.06, 0.04, 0.14).box(dx0, F + 1.5, -iz + 0.015, dwh, 0.55, 0.012);
    for (const y of [1.3, 1.72]) { M.ink(oak, SURF.wood).box(dx0, F + y, dz - 0.12, dwh, 0.018, 0.12).box(dx0, F + y + 0.05, dz - 0.04, dwh, 0.012, 0.01);
      for (let x = dx0 - dwh + 0.13; x < dx0 + dwh - 0.1; x += 0.235) M.ink(R.pick([0xd8d0bc, 0x9a9a98, 0x3a5a7a, 0xc8b898, 0x8a5a3a]), SURF.plain, 0.06).log(x, F + y + 0.13, dz - 0.1, 0.11, 0.008, 12, Math.PI / 2 + 0.0); }
    for (const [x, col] of [[dx0 - 0.55, 0x8a6a4a], [dx0 - 0.1, 0x6a7a8a], [dx0 + 0.35, 0x9a8a6a], [dx0 + 0.62, 0x5a3a2a]]) M.ink(col, SURF.plain, 0.1).drum(x, F + 0.96, dz + 0.02, 0.07, 0.05, R.range(0.14, 0.24), 8);
    B(dx0, dz, dwh + 0.05, 0.26, -1, F + 2.1); }
  // two high-backed chairs drawn up to the fire, each with a cushion
  const chair = (x, z, yaw) => { M.ink(oak, SURF.wood, 0.06); const c2 = Math.cos(yaw), s2 = Math.sin(yaw), Q = (a, b) => [x + a * c2 + b * s2, z - a * s2 + b * c2];
    let q = Q(0, 0); M.box(q[0], F + 0.45, q[1], 0.26, 0.03, 0.25, yaw); for (const [a, b] of [[-0.22, -0.21], [0.22, -0.21]]) { q = Q(a, b); M.box(q[0], F + 0.22, q[1], 0.025, 0.22, 0.025, yaw); }
    for (const a of [-0.22, 0.22]) { q = Q(a, 0.22); M.box(q[0], F + 0.62, q[1], 0.03, 0.62, 0.03, yaw); q = Q(a, 0); M.box(q[0], F + 0.68, q[1], 0.025, 0.025, 0.22, yaw).box(Q(a, -0.21)[0], F + 0.57, Q(a, -0.21)[1], 0.022, 0.11, 0.022, yaw); }
    for (const y of [0.75, 0.95, 1.15]) { q = Q(0, 0.22); M.box(q[0], F + y, q[1], 0.22, 0.035, 0.015, yaw); }
    q = Q(0, 0.22); M.box(q[0], F + 1.27, q[1], 0.26, 0.04, 0.03, yaw);
    q = Q(0, 0.02); M.ink(0x7a3328, SURF.cloth, 0.08).box(q[0], F + 0.5, q[1], 0.22, 0.025, 0.2, yaw); q = Q(0, 0); B(q[0], q[1], 0.28, 0.28, -1, F + 1.3); };
  chair(4.3, hz - 1.15, -2.1); chair(4.3, hz + 1.2, -1.0);
  // hops dried on the bine, looped along the wall plates in swags, kept to the walls and above 2.2 m: on the spine beam they
  // hung at the camera's height down the middle of the room and filled the frame when you turned (critic, 15 Dec)
  const hops = (a, b, z, s) => { for (let x = a; x < b; x += 0.13) { const t2 = ((x - a) / 1.3) % 1, y = U - 0.4 - 0.12 * Math.sin(t2 * Math.PI), zz = z + s * R.range(0.06, 0.14); M.ink(R.pick([0x8a8a4a, 0x9a9050, 0x7a7a3e, 0xa89a5a]), SURF.thatch, 0.2).drum(x, y - 0.05, zz, R.range(0.035, 0.05), 0.015, R.range(0.06, 0.1), 5, false); if (R.chance(0.5)) M.ink(0x5a6a3a, SURF.thatch, 0.2).box(x, y + 0.02, zz, 0.045, 0.006, 0.03, R.range(0, 3)); } };
  hops(-ix + 0.6, dL - 0.2, -iz + 0.16, 1); hops(dR + 0.2, ix - 1.9, -iz + 0.16, 1); hops(-ix + 0.6, x0 - 0.3, iz - 0.16, -1);
  // the windows leaded in diamonds (OG-108's leaded panes)
  const lead = (x, z, s, b = F) => { const y0 = b + 1.0, y1 = b + 1.8, h2 = 0.36, st = 0.16, pts = [];
    for (let k = -6; k <= 6; k++) for (const dir of [1, -1]) { const p = []; for (const t2 of [-h2, h2]) { const y = (y0 + y1) / 2 + dir * t2 + k * st; if (y >= y0 && y <= y1) p.push([t2, y]); } for (const y of [y0, y1]) { const t2 = dir * (y - (y0 + y1) / 2 - k * st); if (Math.abs(t2) <= h2) p.push([t2, y]); } if (p.length >= 2) pts.push([p[0], p[1]]); }
    M.ink(0x2a2a2c, 0, 0.03); for (const [[a, ya], [b, yb]] of pts) { const za = z + s * 0.02; M.quad([x + a, ya - 0.008, za], [x + b, yb - 0.008, za], [x + b, yb + 0.008, za], [x + a, ya + 0.008, za]).quad([x + b, yb - 0.008, za], [x + a, ya - 0.008, za], [x + a, ya + 0.008, za], [x + b, yb + 0.008, za]); } };
  lead(4.03, -iz, 1); lead(-4.03, -iz, 1); lead(3.25, iz, -1); lead(-3.25, iz, -1);
  // the small table by the door, four stools
  table(-1.6, 1.9, 0.5, 0.5); for (const [a, b] of [[-0.78, 0], [0.78, 0], [0, -0.78], [0, 0.78]]) stool(-1.6 + a, 1.9 + b);
  mug(-1.75, F + 0.775, 1.8); mug(-1.4, F + 0.775, 2.05); candle(-1.55, F + 0.775, 1.6);
  // by the fire: a round table and three stools, a settle against the back wall, a hide on the flags, logs stacked
  const rx = 4.1, rz = -2.5;
  M.ink(C.wood, SURF.wood).drum(rx, F + 0.72, rz, 0.55, 0.55, 0.05, 14); M.ink(C.woodD, SURF.wood).drum(rx, F, rz, 0.06, 0.06, 0.72, 8).drum(rx, F, rz, 0.32, 0.06, 0.06, 8);
  B(rx, rz, 0.56, 0.56, -1, F + 0.78); for (const a of [0.6, 2.5, 4.4]) stool(rx + Math.cos(a) * 0.85, rz + Math.sin(a) * 0.85);
  mug(rx + 0.15, F + 0.77, rz - 0.1); mug(rx - 0.2, F + 0.77, rz + 0.15);
  const sx = 4.95, sz = iz - 0.32;
  M.ink(oak, SURF.wood, 0.05).box(sx, F + 0.44, sz, 0.85, 0.04, 0.24).box(sx, F + 0.85, sz + 0.2, 0.85, 0.45, 0.03);
  yield; for (const e of [-1, 1]) M.box(sx + e * 0.85, F + 0.5, sz, 0.035, 0.5, 0.25);
  M.ink(0x7a3328, SURF.cloth, 0.06).box(sx - 0.3, F + 0.5, sz - 0.02, 0.3, 0.03, 0.18);
  B(sx, sz, 0.9, 0.28, -1, F + 1.3);
  M.ink(0x6a5034, SURF.cloth, 0.12).box(hx - 1.95, F + 0.018, hz, 0.55, 0.01, 0.8, 0.15); M.ink(0x7a6040, SURF.cloth, 0.1).box(hx - 1.95, F + 0.024, hz, 0.4, 0.01, 0.62, 0.15);
  M.ink(0x4a3424, SURF.wood, 0.12); for (let i = 0; i < 9; i++) M.log(ix - 0.3 + (i % 3 - 1) * 0.15, F + 0.08 + Math.floor(i / 3) * 0.13, hz - 2.25, 0.065, 0.36, 6, Math.PI / 2);
  B(ix - 0.3, hz - 2.25, 0.25, 0.38, -1, F + 0.5);
  // by the door: pegs with two cloaks and a hat, and a barrel
  /* (on the end wall behind the bar since Session 3304: the cellar's stair runs along the front wall where they hung) */
  M.ink(oak, SURF.wood).box(-ix + 0.05, F + 1.7, -2.3, 0.03, 0.04, 0.4);
  yield; for (const [z, col] of [[-2.55, 0x3a4a32], [-2.1, 0x5a3e2a]]) { M.ink(dark).box(-ix + 0.1, F + 1.72, z, 0.05, 0.01, 0.01); M.ink(col, SURF.cloth, 0.06).cloth([-ix + 0.12, F + 1.7, z + 0.2], [-ix + 0.12, F + 1.7, z - 0.2], [-ix + 0.2, F + 0.6, z - 0.26], [-ix + 0.2, F + 0.6, z + 0.26], 0.1); }
  M.ink(0x4a3a28, SURF.cloth).drum(-ix + 0.14, F + 1.6, -1.95, 0.16, 0.08, 0.1, 9);
  M.ink(C.wood, SURF.wood).drum(-0.85, F, -iz + 0.45, 0.3, 0.33, 0.42, 9, false).drum(-0.85, F + 0.42, -iz + 0.45, 0.33, 0.3, 0.42, 9); M.ink(C.iron).drum(-0.85, F + 0.2, -iz + 0.45, 0.315, 0.32, 0.04, 9, false).drum(-0.85, F + 0.64, -iz + 0.45, 0.32, 0.315, 0.04, 9, false);
  B(-0.85, -iz + 0.45, 0.34, 0.34, -1, F + 0.86);
  // the stair: treads and risers up the back wall, boarded underneath with a cupboard door, a rail on its open side
  yield; for (let i = 0; i < n; i++) { yield;
    const a = x0 + i * tread, yT = F + (i + 1) * rise;
    M.ink(R.pick([0x5a4430, 0x553d29]), SURF.wood, 0.05).box(a + tread / 2, yT - 0.025, zc, tread / 2 + 0.01, 0.025, (iz - wz) / 2 - 0.02);
    M.ink(board, SURF.wood, 0.05).box(a + 0.012, yT - rise / 2 - 0.02, zc, 0.012, rise / 2 - 0.02, (iz - wz) / 2 - 0.03);
    B(a + tread / 2, zc, tread / 2, (iz - wz) / 2, -1, yT - 0.4);
    if (i >= 2) B(a + tread / 2, wz, tread / 2, 0.05, yT + 0.1, yT + 1.0);
  }
  M.ink(board, SURF.wood, 0.06); const sn = 6;
  yield; for (let i = 0; i < sn; i++) { const a = x0 + (x1 - x0) * i / sn, b = x0 + (x1 - x0) * (i + 1) / sn, ya = F + (a - x0) / tread * rise, yb = F + (b - x0) / tread * rise; M.quad([b, F, wz], [a, F, wz], [a, ya, wz], [b, yb, wz], 0.85, 0.85, 1, 1); }
  M.ink(oak, SURF.wood).box(1.95, F + 0.8, wz - 0.02, 0.36, 0.8, 0.02); M.ink(dark).box(1.68, F + 0.85, wz - 0.05, 0.02, 0.03, 0.015);
  M.ink(oak, SURF.wood, 0.05).box(x0 + 0.06, F + 0.55, wz, 0.05, 0.55, 0.05).drum(x0 + 0.06, F + 1.1, wz, 0.06, 0.03, 0.06, 6);
  const rail = (ax, ay, bx2, by, z) => { M.quad([bx2, by - 0.03, z - 0.03], [ax, ay - 0.03, z - 0.03], [ax, ay + 0.03, z - 0.03], [bx2, by + 0.03, z - 0.03]).quad([ax, ay + 0.03, z - 0.03], [ax, ay + 0.03, z + 0.03], [bx2, by + 0.03, z + 0.03], [bx2, by + 0.03, z - 0.03]).quad([ax, ay - 0.03, z + 0.03], [bx2, by - 0.03, z + 0.03], [bx2, by + 0.03, z + 0.03], [ax, ay + 0.03, z + 0.03]); };
  M.ink(oak, SURF.wood); rail(x0 + 0.06, F + 1.05, x1, U + 0.95, wz);
  yield; for (let i = 1; i < n; i++) { const x = x0 + (i + 0.5) * tread, yT = F + (i + 1) * rise, yR = F + 1.05 + (x - x0 - 0.06) / (x1 - x0 - 0.06) * (U - 0.1 - F); M.box(x, (yT + yR) / 2, wz, 0.016, (yR - yT) / 2, 0.016); }
  Z.floor(...P((x0 + x1) / 2, zc), (x1 - x0) / 2, (iz - wz) / 2, h.yaw, (lx) => gy + F + rise * Math.min(n, Math.max(1, Math.floor((lx + (x1 - x0) / 2) / tread) + 1)));
  // upstairs: the floor round the well, a rail along it, the wall of the rooms with their three doors shut, a lantern
  /* the rooms' wall stands 2.25 out from the back wall, so that 1.15 is clear between a door's frame and the well's rail (Session 4147) */
  const pz = iz - 2.25, yR = top + iR * (1 - pz / iz);
  yield; for (const [a, b, p, q] of [[-ix, ix, -iz, wz], [-ix, x0, wz, iz], [x1, ix, wz, iz]]) { const m = P((a + b) / 2, (Math.max(p, pz) + q) / 2); Z.floor(m[0], m[1], (b - a) / 2, (q - Math.max(p, pz)) / 2, h.yaw, gy + U, true); B((a + b) / 2, (p + q) / 2, (b - a) / 2, (q - p) / 2, U - 0.4, U); }
  M.ink(oak, SURF.wood).box((x0 + x1) / 2, U + 0.95, wz, (x1 - x0) / 2, 0.035, 0.035).box(x0, U + 0.95, zc, 0.035, 0.035, (iz - wz) / 2);
  yield; for (let x = x0; x < x1 + 0.01; x += 0.165) M.box(x, U + 0.47, wz, 0.016, 0.47, 0.016);
  yield; for (let z = wz + 0.16; z < iz - 0.05; z += 0.165) M.box(x0, U + 0.47, z, 0.016, 0.47, 0.016);
  M.box(x0, U + 0.5, wz, 0.045, 0.5, 0.045);
  B((x0 + x1) / 2, wz, (x1 - x0) / 2 + 0.05, 0.05, U + 0.05, U + 1.0); B(x0, zc, 0.05, (iz - wz) / 2, U + 0.05, U + 1.0);
  // the wall of the rooms: plaster in pieces, with the left door's opening cut through it (3.2: "Up the stair, on the left").
  // The other two stand shut; behind the left one is the room you rent, `chamber` below
  const ox0 = -4.7, ox1 = -3.7, oT = U + 2.05, xp = -2.35, roofY = (z) => top + iR * (1 - Math.abs(z) / iz);
  const holed = (a, b, y0, y1, z, s) => { if (y0 >= oT || b <= ox0 || a >= ox1) return zF(a, b, y0, y1, z, s); if (a < ox0) zF(a, ox0, y0, y1, z, s); if (b > ox1) zF(ox1, b, y0, y1, z, s); };
  M.ink(0xd9cfb9, SURF.plaster, 0.05); for (let i = 0; i < 12; i++) { const a = -ix + i * 2 * ix / 12, b = a + 2 * ix / 12; holed(a, b, U, U + 1.2, pz, 1); holed(a, b, U + 1.2, oT, pz, 1); zF(a, b, oT, yR, pz, 1); }
  M.ink(oak, SURF.wood).box(0, U + 0.04, pz + 0.03, ix, 0.04, 0.03).box(0, yR - 0.06, pz + 0.04, ix, 0.06, 0.04);
  yield; for (const x of [-4.2, 1.05, 4.7]) { yield;
    if (x !== -4.2) { M.ink(C.door, SURF.wood, 0.1); for (let i = 0; i < 4; i++) M.box(x - 0.33 + i * 0.22, U + 0.98, pz + 0.035, 0.105, 0.97, 0.025, 0, 0.85); }
    M.ink(C.timber, SURF.wood).box(x - 0.5, U + 1.02, pz + 0.05, 0.06, 1.02, 0.05).box(x + 0.5, U + 1.02, pz + 0.05, 0.06, 1.02, 0.05).box(x, U + 2.07, pz + 0.05, 0.56, 0.06, 0.05);
    if (x !== -4.2) { M.ink(C.woodD, SURF.wood).box(x, U + 0.4, pz + 0.07, 0.4, 0.05, 0.015).box(x, U + 1.6, pz + 0.07, 0.4, 0.05, 0.015); M.ink(dark).drum(x + 0.3, U + 0.95, pz + 0.08, 0.04, 0.04, 0.01, 8); }
  }
  B((-ix + ox0) / 2, pz, (ox0 + ix) / 2, 0.07, U + 0.1, top + 2); B((ox1 + ix) / 2, pz, (ix - ox1) / 2, 0.07, U + 0.1, top + 2); B((ox0 + ox1) / 2, pz, (ox1 - ox0) / 2, 0.07, oT, top + 2);
  // the room behind the left door (backlog 3.2, owed by places; Session 3264): 3.9 by 6 m under the slope of the thatch,
  // lit by the front window and the end one, a candle at each and one by the bed. A plank bed for two with a straw tick,
  // linen and a madder-red blanket, its head to the front wall; a chest with iron bands at its foot, its hasp toward the
  // door, for "a chest that keeps things"; a washstand with a basin and ewer, a table and a chair at the end window, a rug,
  // pegs. Its door is a leaf on a hinge that swings in as you come to it, as the doors below do. `out.chamber` is where
  // the bed and the chest stand, for the rules of 3.2 to find them.
  yield; {
    const iw = pz - 0.07, ex = xp - 0.07, cutZ = (z0, z1, k = 0.9) => { const n = Math.max(1, Math.round((z1 - z0) / k)), o = []; for (let i = 0; i <= n; i++) o.push(z0 + (z1 - z0) * i / n); if (z0 < 0 && z1 > 0) o.push(0); return [...new Set(o)].sort((a, b) => a - b); };
    // its walls from within: the partition up to the thatch, and the room's side of the wall with the door
    M.ink(0xd4c9b1, SURF.plaster, 0.05); const zs = cutZ(-iz, iw);
    for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1]; for (const [y0, y1] of [[U, U + 1.2], [U + 1.2, top]]) xF(a, b, y0, y1, ex, -1); M.quad([ex, top, b], [ex, roofY(b), b], [ex, roofY(a), a], [ex, top, a], 0.8, 1, 1, 0.8); } /* begun at b: at the eaves the corner at a is a point, and a face's normal is taken from its first corner */
    for (const [a, b] of [[-ix, -5.5], [-5.5, ox0], [ox0, ox1], [ox1, ex]]) for (const [y0, y1] of [[U, U + 1.2], [U + 1.2, oT], [oT, roofY(iw)]]) if (!(a === ox0 && y1 <= oT)) zF(a, b, y0, y1, iw, -1);
    M.ink(oak, SURF.wood).box((ex - ix) / 2, U + 0.04, iw - 0.03, (ex + ix) / 2, 0.04, 0.03).box(ex - 0.03, U + 0.04, (iw - iz) / 2, 0.03, 0.04, (iw + iz) / 2);
    M.ink(C.timber, SURF.wood).box(ox0, U + 1.02, iw - 0.04, 0.06, 1.02, 0.04).box(ox1, U + 1.02, iw - 0.04, 0.06, 1.02, 0.04).box(-4.2, U + 2.07, iw - 0.04, 0.56, 0.06, 0.04);
    M.ink(0x2e2216, SURF.wood, 0.05); M.quad([ox0, oT, pz + 0.07], [ox1, oT, pz + 0.07], [ox1, oT, iw], [ox0, oT, iw]); xF(iw, pz + 0.07, U, oT, ox0 + 0.06, 1, 1); xF(iw, pz + 0.07, U, oT, ox1 - 0.06, -1, 1);
    M.ink(0x5a4430, SURF.wood, 0.05).box(-4.2, U + 0.015, pz, 0.5, 0.015, 0.08);
    // a post at the partition's head under the ridge, and a brace
    M.ink(oak, SURF.wood, 0.06).box(ex - 0.06, (U + top + iR) / 2, 0, 0.07, (top + iR - U) / 2, 0.08).box(ex - 0.06, top - 0.2, -0.7, 0.05, 0.05, 0.6, 0);
    B(xp, (iw - iz) / 2, 0.07, (iw + iz) / 2, U + 0.1, top + 2);
    { const m = P((-ix + xp) / 2, (-iz + pz) / 2); Z.floor(m[0], m[1], (xp + ix) / 2, (pz + iz) / 2, h.yaw, gy + U, true); }
    // the two windows, the front one leaded as below
    c.pane(-4.03, -iz, 0, 1, U - 0.2); c.pane(-ix, 0, 1, 1, U - 0.2); lead(-4.03, -iz, 1, U - 0.2);
    // the bed
    const bx = -5.45, bz = -2.98, bw = 0.62, bl = 1.0, by = U + 0.36;
    M.ink(oak, SURF.wood, 0.06).box(bx, by, bz, bw, 0.07, bl);
    for (const sx of [-1, 1]) { M.box(bx + sx * bw, U + 0.55, -iz + 0.06, 0.05, 0.55, 0.05).box(bx + sx * bw, U + 0.32, bz + bl, 0.045, 0.32, 0.045).box(bx + sx * bw, by - 0.02, bz, 0.035, 0.09, bl); M.drum(bx + sx * bw, U + 1.1, -iz + 0.06, 0.05, 0.03, 0.07, 6).drum(bx + sx * bw, U + 0.64, bz + bl, 0.045, 0.025, 0.06, 6); }
    for (let i = 0; i < 4; i++) { M.ink(R.pick([board, 0x553d29, 0x4a3524]), SURF.wood, 0.06).box(bx - bw + 0.05 + (i + 0.5) * (2 * bw - 0.1) / 4, U + 0.78, -iz + 0.07, (2 * bw - 0.1) / 8 - 0.006, 0.28, 0.02); }
    M.ink(oak, SURF.wood).box(bx, U + 1.07, -iz + 0.07, bw, 0.03, 0.035).box(bx, U + 0.5, bz + bl, bw, 0.11, 0.025);
    M.ink(0xb8a77e, SURF.cloth, 0.06).box(bx, by + 0.12, bz, bw - 0.04, 0.06, bl - 0.03);
    M.ink(0xe2dac6, SURF.cloth, 0.04).box(bx, by + 0.19, bz - 0.15, bw - 0.05, 0.015, bl - 0.2).box(bx, by + 0.25, -iz + 0.32, bw - 0.12, 0.07, 0.16);
    M.ink(0x7e2e22, SURF.cloth, 0.06).box(bx, by + 0.215, bz + 0.18, bw - 0.02, 0.025, bl - 0.32); M.ink(0x7e2e22, SURF.cloth, 0.06).box(bx - bw + 0.02, by + 0.08, bz + 0.18, 0.012, 0.14, bl - 0.32).box(bx + bw - 0.02, by + 0.08, bz + 0.18, 0.012, 0.14, bl - 0.32);
    M.ink(0xc09a4a, SURF.cloth).box(bx, by + 0.242, bz + 0.62, bw - 0.01, 0.004, 0.05).box(bx, by + 0.242, bz - 0.2, bw - 0.01, 0.004, 0.05);
    B(bx, bz, bw + 0.06, bl + 0.02, U - 0.25, U + 0.65);
    // the chest at its foot
    const cx = bx, cz = bz + bl + 0.42, cw = 0.46, cd = 0.27, ch = 0.25;
    /* (the chest itself is world/lodgings.js's since Session 3603: hollow, and kept by the week. The three rolls its front's planks
       took are still taken, so nothing raised after it has changed) */
    for (let i = 0; i < 3; i++) R.pick([0x5e4128, 0x553a22, 0x634529]);
    B(cx, cz, cw + 0.03, cd + 0.03, U - 0.25, U + 0.6);
    // a stool by the bed's head with a candle on it; a rug beside the bed
    M.ink(C.wood, SURF.wood).drum(-4.55, U + 0.42, -3.72, 0.17, 0.17, 0.05, 8); M.ink(C.woodD, SURF.wood); for (let i = 0; i < 3; i++) { const a = i * 2.09; M.box(-4.55 + Math.cos(a) * 0.1, U + 0.21, -3.72 + Math.sin(a) * 0.1, 0.022, 0.21, 0.022); }
    M.ink(0x8a6a4a, SURF.plain, 0.08).drum(-4.55, U + 0.47, -3.72, 0.06, 0.07, 0.015, 8); candle(-4.55, U + 0.485, -3.72); B(-4.55, -3.72, 0.18, 0.18, U - 0.25, U + 0.6);
    M.ink(0x3e4e62, SURF.cloth, 0.08).box(-4.1, U + 0.012, -2.5, 0.5, 0.008, 0.85); M.ink(0xb89a5a, SURF.cloth, 0.06).box(-4.1, U + 0.018, -2.5, 0.38, 0.006, 0.72); M.ink(0x3e4e62, SURF.cloth, 0.08).box(-4.1, U + 0.022, -2.5, 0.3, 0.006, 0.63);
    // the washstand against the partition: a basin, the ewer in it, a towel on its rail
    const wx = ex - 0.28, wz2 = -3.3;
    M.ink(oak, SURF.wood, 0.06).box(wx, U + 0.78, wz2, 0.24, 0.025, 0.36); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(wx + sx * 0.2, U + 0.39, wz2 + sz * 0.32, 0.025, 0.39, 0.025); M.box(wx, U + 0.15, wz2, 0.2, 0.015, 0.32);
    M.ink(0xcdc6b4, SURF.plain, 0.05).drum(wx, U + 0.805, wz2 - 0.05, 0.12, 0.17, 0.08, 12, false); M.ink(0x5a6a74, SURF.plain, 0.06).drum(wx, U + 0.815, wz2 - 0.05, 0.13, 0.13, 0.002, 12);
    M.ink(0xcdc6b4, SURF.plain, 0.05).drum(wx + 0.02, U + 0.81, wz2 + 0.22, 0.07, 0.05, 0.2, 9).drum(wx + 0.02, U + 1.01, wz2 + 0.22, 0.05, 0.06, 0.05, 9);
    M.ink(0xe6dfcc, SURF.cloth, 0.04).box(wx - 0.245, U + 0.62, wz2 - 0.05, 0.012, 0.16, 0.2); M.ink(oak, SURF.wood).box(wx - 0.24, U + 0.74, wz2 - 0.05, 0.015, 0.015, 0.26);
    M.ink(0x6a6458, SURF.plain, 0.05).box(ex - 0.012, U + 1.35, wz2, 0.008, 0.2, 0.15); M.ink(0x9aa4a8, SURF.pane, 0).box(ex - 0.022, U + 1.35, wz2, 0.004, 0.17, 0.12);
    B(wx, wz2, 0.26, 0.38, U - 0.25, U + 1.05);
    // the table under the end window, a candle and a book on it; a chair at it, its back to the room
    const tx = -ix + 0.36, tz = 0.05;
    M.ink(oak, SURF.wood, 0.06).box(tx, U + 0.74, tz, 0.3, 0.03, 0.52); for (const sz of [-1, 1]) for (const sx of [-1, 1]) M.box(tx + sx * 0.24, U + 0.36, tz + sz * 0.46, 0.025, 0.36, 0.025);
    candle(tx + 0.1, U + 0.77, tz + 0.3); M.ink(0x5a2e22, SURF.cloth, 0.06).box(tx + 0.05, U + 0.79, tz - 0.15, 0.1, 0.02, 0.14, 0.2); M.ink(0xe2dac6, SURF.plain).box(tx + 0.05, U + 0.795, tz - 0.15, 0.09, 0.012, 0.13, 0.2);
    B(tx, tz, 0.32, 0.54, U - 0.25, U + 0.8);
    { const qx = tx + 0.72, qz = tz - 0.1; M.ink(oak, SURF.wood, 0.06).box(qx, U + 0.45, qz, 0.22, 0.03, 0.21); for (const [a, b] of [[-0.18, -0.17], [-0.18, 0.17]]) M.box(qx + a, U + 0.22, qz + b, 0.022, 0.22, 0.022);
      for (const b of [-0.17, 0.17]) M.box(qx + 0.19, U + 0.55, qz + b, 0.025, 0.55, 0.025); for (const y of [0.8, 1.0]) M.box(qx + 0.19, U + y, qz, 0.015, 0.04, 0.17); M.box(qx + 0.19, U + 1.1, qz, 0.025, 0.03, 0.2);
      B(qx, qz, 0.24, 0.23, U - 0.25, U + 1.1); }
    // pegs by the door, a cloak left on one
    M.ink(oak, SURF.wood).box(-5.6, U + 1.65, iw - 0.04, 0.45, 0.035, 0.025); for (const x of [-5.95, -5.6, -5.25]) M.ink(dark).box(x, U + 1.67, iw - 0.08, 0.01, 0.01, 0.04);
    M.ink(0x4a4e3a, SURF.cloth, 0.06).cloth([-5.43, U + 1.66, iw - 0.1], [-5.77, U + 1.66, iw - 0.1], [-5.85, U + 0.7, iw - 0.18], [-5.35, U + 0.7, iw - 0.18], 0.1);
    // the door: four boards, two ledges and a latch, on a hinge at the end wall's side
    const D = new Mesher(37), lw = ox1 - ox0 - 0.14, lh = 1.98; D.lit = { x: lw / 2, y: 1.2, z: -2.2, r: 2.4, base: 0.24 }; /* lit as indoors, in its own frame: the room's candles, from within */
    D.ink(C.door, SURF.wood, 0.1); for (let i = 0; i < 4; i++) D.box(0.01 + lw * (i + 0.5) / 4, lh / 2, 0, lw / 8 - 0.006, lh / 2, 0.022, 0, 0.85);
    D.ink(C.woodD, SURF.wood).box(lw / 2, 0.38, -0.035, lw / 2 - 0.04, 0.05, 0.015).box(lw / 2, lh - 0.38, -0.035, lw / 2 - 0.04, 0.05, 0.015);
    D.ink(dark).drum(lw - 0.12, lh * 0.48, 0.03, 0.04, 0.04, 0.01, 8).box(lw - 0.12, lh * 0.48, -0.035, 0.06, 0.012, 0.01);
    const leaf = D.mesh('door:inn:chamber'), hinge = P(ox0 + 0.07, pz), mid = P(-4.2, pz);
    leaf.position.set(hinge[0], gy + U + 0.02, hinge[1]); leaf.rotation.y = h.yaw; leaf.matrixAutoUpdate = true; leaf.userData.k = 0;
    out.doors.push({ id: 'inn:chamber', mesh: leaf, yaw: h.yaw, x: mid[0], z: mid[1], y: gy + U, dir: -1, open: 0 });
    const W = (x, z, y) => { const q = P(x, z); return { x: q[0], y: gy + y, z: q[1] }; };
    out.chamber = { bed: W(bx, bz, by + 0.25), chest: W(cx, cz, U + 2 * ch), door: W(-4.2, pz, U), head: W(bx, bz - bl, by + 0.25), side: W(bx + bw + 0.6, bz + 0.1, U) /* its head's end, and where one who gets out of it stands (game/rest.js; Session 3459) */ };
    /* let by the week (world/lodgings.js; Session 3603): the chest its front to the door, pegs on the partition over the bed's foot, and the paper on the landing by the door */
    out.lodging = { id: 'vale-room', zone: 'vale', at: [h.x, gy, h.z, h.yaw], y: U, kind: 'bound', chest: [cx, cz, Math.PI], pegs: { lay: [[ex - 0.13, U + 1.65, -1.75], [ex - 0.13, U + 1.35, -1.75]], wall: ex, face: -1 }, paper: [-3.1, U + 1.45, pz + 0.07, Math.PI], door: null };
    { const q = P(-3.1, pz + 0.85); out.lodging.stand = { x: q[0], z: q[1], y: gy + U, yaw: h.yaw }; }   /* where one reads it: the jump `inn-rent` */
  }
  M.ink(C.wood, SURF.wood).box(-ix + 0.55, U + 0.25, iz - 0.4, 0.4, 0.25, 0.26); M.ink(C.iron).box(-ix + 0.55, U + 0.51, iz - 0.4, 0.41, 0.015, 0.27);
  B(-ix + 0.55, iz - 0.4, 0.42, 0.28, U - 0.1, U + 0.55);
  M.ink(0x7a3328, SURF.cloth, 0.06).box(-2.5, U + 0.012, (pz + wz) / 2 + 0.2, 1.6, 0.01, 0.35);
  lantern(4.4, 3.0, top + iR * (1 - 3.0 / iz), U + 1.6);
}
// each frame: a door swings in, easing over about half a second, while you are within reach of it, and shuts slower
export function tickDoors(dt, p) {
  for (const o of out.doors) {
    let want = !o.barred && p.zone === 'vale' && Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < 2.6 && (o.y == null || Math.abs(p.pos.y - o.y) < 1.6) ? 1 : 0;
    if (o.pass > 0) { o.pass -= dt; want = 1; } /* held open a moment by one of the townsfolk going through (actors/folk.js) */ /* `y`: a door upstairs answers only the storey it is on */
    o.open += (want - o.open) * Math.min(1, dt * (want ? 5 : 2.4));
    o.mesh.rotation.y = o.yaw - (o.dir || 1) * 1.45 * o.open;
  }
}

function house(M, h, R) { return drain(houseSteps(M, h, R)); }
function* houseSteps(M, h, R) {
  const gy = H(h.x, h.z), w = h.w / 2, d = h.d / 2, two = h.kind === 'inn', barn = h.kind === 'barn', wallH = two ? 5.1 : barn ? 3.4 : 2.5, base = 0.42, top = base + wallH;
  const rise = d * (barn ? 0.85 : 1.1);
  M.at(h.x, gy, h.z, h.yaw);
  M.ink(C.stone, SURF.stone, 0.1).box(0, base / 2 - 0.9, 0, w + 0.1, base / 2 + 0.9, d + 0.1, 0, 0.86, h.id === CELLAR.house ? 3 : 0); /* over a cellar, its sides only: the room's floor is its top */
  const wallC = barn ? C.wood : R.pick([C.plaster, C.plaster2, C.plaster3]); M.ink(wallC, barn ? SURF.wood : SURF.plaster, 0.04);
  if (!h.room) M.box(0, base + wallH / 2, 0, w, wallH / 2, d, 0, 0.78, 1);
  M.gable(-w, top, 0, d, rise, 0, -1).gable(w, top, 0, d, rise, 0, 1);
  if (!barn) {
    M.ink(C.timber, SURF.wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * (w - 0.03), base + wallH / 2, sz * (d - 0.03), 0.1, wallH / 2, 0.1);
    for (const sz of [-1, 1]) M.box(0, top - 0.1, sz * (d + 0.02), w, 0.1, 0.05);
    if (two) { for (const sz of [-1, 1]) M.box(0, base + 2.55, sz * (d + 0.04), w + 0.06, 0.12, 0.07); for (const sx of [-1, 1]) M.box(sx * (w + 0.04), base + 2.55, 0, 0.07, 0.12, d + 0.06); for (let i = -2; i <= 2; i++) M.box(i * w * 0.42, base + 3.85, -d - 0.02, 0.07, 1.2, 0.05); }
    for (const sx of [-1, 1]) { M.box(sx * (w + 0.02), top + rise * 0.5 - 0.1, 0, 0.05, rise * 0.5, 0.07); M.box(sx * (w + 0.02), top + 0.02, 0, 0.05, 0.08, d); }
  }
  // door and its step
  const dx = two ? -w * 0.3 : barn ? 0 : R.range(-w * 0.25, w * 0.25), dw = barn ? 1.3 : 0.52, dh = barn ? 1.45 : 1.0;
  out.fronts[h.id] = { out: loc(h, dx, -d - 1.6), at: loc(h, dx, h.room ? -d + 0.1 : -d - 0.45), in: loc(h, dx, -d + 1.2), yaw: h.yaw }; /* where the townsfolk go in and out (actors/folk.js) */
  if (h.room) yield* roomSteps(M, h, { gy, w, d, base, top, rise, dx, dw, dh, plaster: wallC }); else M.ink(C.door, SURF.wood).box(dx, base + dh, -d - 0.04, dw, dh, 0.05, 0, 0.8);
  M.ink(C.timber, SURF.wood).box(dx - dw - 0.08, base + dh + 0.04, -d - 0.05, 0.08, dh + 0.04, 0.08).box(dx + dw + 0.08, base + dh + 0.04, -d - 0.05, 0.08, dh + 0.04, 0.08).box(dx, base + dh * 2 + 0.12, -d - 0.05, dw + 0.2, 0.09, 0.09);
  if (!h.room) M.ink(C.iron).box(dx + dw * 0.7, base + dh, -d - 0.1, 0.03, 0.03, 0.02);
  M.ink(C.stone, SURF.stone).box(dx, base * 0.5 - 0.2, -d - 0.45, dw + 0.3, base * 0.5 + 0.2, 0.4);
  /* it is stood on, as drawn; a house with a room lays its own floor over it (`roomSteps`; Session 4147) */
  if (!h.room) { const q = loc(h, dx, -d - 0.45); Z.floor(q[0], q[1], dw + 0.3, 0.4, h.yaw, gy + base); }
  if (!barn) {
    if (!h.shut) { M.ink(0xffb060, SURF.ember, 0).box(dx + dw + 0.4, base + 1.85, -d - 0.16, 0.06, 0.08, 0.06, 0, 1); M.ink(C.iron).box(dx + dw + 0.4, base + 1.98, -d - 0.1, 0.02, 0.02, 0.1);
    const wl = loc(h, dx + dw + 0.4, -d - 0.16); out.lamps.push({ x: wl[0], y: gy + base + 1.85, z: wl[1] }); }   /* `shut`: nobody lives there yet, so no lamp by the door */
    for (const wx of [-1, 1]) { const x = wx * w * 0.62; if (Math.abs(x - dx) > dw + 0.7) windowAt(M, x, base + 1.4, -d - 0.02, 0); windowAt(M, wx * w * 0.5, base + 1.4, d + 0.02, 0); if (two) { windowAt(M, x, base + 3.9, -d - 0.02, 0); windowAt(M, wx * w * 0.5, base + 3.9, d + 0.02, 0); } }
    if (two) windowAt(M, 0, base + 3.9, -d - 0.02, 0);
    windowAt(M, -w - 0.02, base + (two ? 3.9 : 1.4), 0, 1);
  }
  // roof, ridge and chimney
  const thatch = R.pick([C.thatch, 0x87703f, 0x9a8456]);
  if (barn) M.ink(0x5a4630, SURF.wood, 0.12).roof(0, top - 0.1, 0, w + 0.5, d + 0.6, rise + 0.4, 0, 0x3a2c1e);
  else { M.ink(thatch, SURF.thatch, 0.1).roof(0, top - 0.12, 0, w + 0.5, d + 0.62, rise + 0.45, 0, C.thatchEnd, 0.28, h.room ? [w, d] : null); M.ink(C.thatchEnd, SURF.thatch).box(0, top + rise + 0.33, 0, w + 0.42, 0.1, 0.26); }
  if (!barn) {
    const cx = w - 0.55, ctop = top + rise + 1.0;
    const cb = h.room ? base + 2.4 : base; /* a room's chimney stands on its hearth's hood */
    M.ink(C.stone, SURF.stone, 0.12).box(cx, (ctop + cb) / 2, d * 0.15, 0.4, (ctop - cb) / 2, 0.4).box(cx, ctop + 0.05, d * 0.15, 0.47, 0.08, 0.47);
    const s = loc(h, cx, d * 0.15); if (!h.shut) out.smokes.push({ x: s[0], y: gy + ctop + 0.2, z: s[1], k: h.kind === 'forge' ? 1.6 : 1, dark: h.kind === 'forge' ? 0.7 : 0 });
  }
  if (!h.room) Z.box(h.x, h.z, w + 0.15, d + 0.15, h.yaw);
  /* a house you can walk into has a roof to its room: one who came down on its thatch fell through it onto the floor inside, and a great jump indoors went out through it (Session 3520). Its two slopes as they are drawn, for one at their height only */
  else if (!barn) Z.floor(h.x, h.z, w + 0.5, d + 0.62, h.yaw, (lx, lz) => gy + top - 0.12 + (rise + 0.45) * (1 - Math.min(1, Math.abs(lz) / (d + 0.62))), true);
  // what each kind has about it
  const P = (lx, lz) => loc(h, lx, lz);
  if (h.kind === 'forge') {
    M.at(h.x, gy, h.z, h.yaw).ink(C.woodD, SURF.wood);
    for (const sx of [-1, 1]) { M.box(sx * (w - 0.3), 1.25, -d - 3.6, 0.1, 1.25, 0.1); const q = P(sx * (w - 0.3), -d - 3.6); Z.circle(q[0], q[1], 0.15); }
    M.box(0, 2.5, -d - 3.6, w - 0.1, 0.09, 0.09);
    M.ink(0x5a4630, SURF.wood, 0.12).quad([-w, 2.62, -d - 4.1], [w, 2.62, -d - 4.1], [w, 3.3, -d], [-w, 3.3, -d]).quad([w, 2.55, -d - 4.1], [-w, 2.55, -d - 4.1], [-w, 3.22, -d], [w, 3.22, -d], 0.6, 0.6, 0.6, 0.6);
    { const q = P(0, -d - 2.05); Z.floor(q[0], q[1], w, 2.05, h.yaw, (lx, lz) => gy + 2.62 + 0.68 * (lz + 2.05) / 4.1, true); }   /* the lean-to's boards hold one who lands on them (Session 3520) */
    M.ink(C.stoneD, SURF.stone).box(w - 1.6, 0.5, -d - 1.1, 1.0, 0.5, 0.75).box(w - 1.6, 1.9, -d - 0.5, 0.8, 1.4, 0.3);
    M.ink(0xff7020, SURF.ember, 0).box(w - 1.6, 1.02, -d - 1.1, 0.7, 0.04, 0.5, 0, 1);
    let q = P(w - 1.6, -d - 1.1); Z.box(q[0], q[1], 1.05, 0.8, h.yaw, gy - 1, gy + 1.1); out.fires.push({ x: q[0], y: gy + 1.2, z: q[1], r: 0.7, forge: true });
    M.ink(C.wood, SURF.wood).box(-w + 1.2, 0.3, -d - 2.4, 0.9, 0.3, 0.32); M.ink(0x1a2a30).box(-w + 1.2, 0.56, -d - 2.4, 0.8, 0.02, 0.24);
    q = P(-w + 1.2, -d - 2.4); Z.box(q[0], q[1], 0.9, 0.35, h.yaw, gy - 1, gy + 0.6);
    q = P(-w + 0.5, -d - 0.6); barrel(M, q[0], q[1]); q = P(-w + 1.3, -d - 0.5); barrel(M, q[0], q[1], 0.85);
    M.at(h.x, gy, h.z, h.yaw).ink(C.wood, SURF.wood).box(2.2, 1.0, -d - 0.12, 0.9, 0.04, 0.05).box(2.2, 1.5, -d - 0.12, 0.9, 0.04, 0.05); M.ink(0xa9adb3).box(1.7, 1.05, -d - 0.2, 0.025, 0.5, 0.012).box(2.1, 1.05, -d - 0.2, 0.025, 0.5, 0.012).box(2.6, 1.0, -d - 0.2, 0.03, 0.55, 0.012);
    // the anvil Bram works at (and his father said the name over), on its stump at its site
    { const k = SITES.anvil, y = H(k.x, k.z); M.at(k.x, y, k.z, h.yaw + 0.35).ink(0x4a3a2a, SURF.wood, 0.08).drum(0, -0.3, 0, 0.32, 0.29, 0.82, 9);
      M.ink(0x3a3a3e, 0, 0.05).box(0, 0.55, 0, 0.16, 0.03, 0.28).box(0, 0.65, 0, 0.1, 0.08, 0.2).box(0, 0.77, 0.04, 0.14, 0.05, 0.29).box(0, 0.785, -0.36, 0.075, 0.035, 0.08).box(0, 0.79, -0.47, 0.04, 0.025, 0.04);
      Z.circle(k.x, k.z, 0.34, y - 1, y + 0.82); }
  } else if (h.kind === 'inn') {
    M.at(h.x, gy, h.z, h.yaw).ink(C.woodD, SURF.wood).box(dx - 1.6, base + 3.1, -d - 0.5, 0.04, 0.04, 0.5); M.ink(0x6a2a1c, SURF.wood).box(dx - 1.6, base + 2.6, -d - 0.85, 0.5, 0.36, 0.03); M.ink(C.gilt).box(dx - 1.6, base + 2.6, -d - 0.89, 0.2, 0.2, 0.01, 0.78);
    let q = P(w * 0.45, -d - 1.2); bench(M, q[0], q[1], h.yaw); q = P(w * 0.82, -d - 0.6); barrel(M, q[0], q[1]); q = P(-w * 0.85, -d - 0.6); barrel(M, q[0], q[1], 0.9);
  } else if (h.kind === 'shop') {
    M.at(h.x, gy, h.z, h.yaw).ink(C.wood, SURF.wood).box(-w * 0.55, base + 0.95, -d - 0.3, 0.9, 0.04, 0.3).box(-w * 0.55 - 0.8, base + 0.45, -d - 0.5, 0.05, 0.5, 0.05).box(-w * 0.55 + 0.8, base + 0.45, -d - 0.5, 0.05, 0.5, 0.05);
    M.ink(0x4a6a3a, SURF.cloth).cloth([-w * 0.55 - 1.0, base + 2.3, -d], [-w * 0.55 + 1.0, base + 2.3, -d], [-w * 0.55 + 1.0, base + 2.0, -d - 1.0], [-w * 0.55 - 1.0, base + 2.0, -d - 1.0], 0.25);
    for (let i = 0; i < 5; i++) M.ink(R.pick([0x5a7a3a, 0x8a7a3a, 0x6a4a6a]), 0).box(-w * 0.55 - 0.7 + i * 0.35, base + 1.75, -d - 0.12, 0.07, 0.18, 0.05);
    for (let i = 0; i < 4; i++) M.ink(R.pick([0x7a3a2a, 0x3a5a6a, 0x8a8a5a]), 0).box(-w * 0.55 - 0.6 + i * 0.4, base + 1.08, -d - 0.34, 0.07, 0.1, 0.07);
  } else if (barn) { let q = P(-w - 1.2, -1); hay(M, q[0], q[1], h.yaw + 0.3); q = P(-w - 1.1, 1.3); hay(M, q[0], q[1], h.yaw + 1.2); q = P(w * 0.7, -d - 1); crate(M, q[0], q[1], 0.45, 0.3); }
  if (h.garden || (h.kind === 'cottage' && R.chance(0.6))) {
    const a = P(-w - 0.4, d + 0.4), b = P(-w - 0.4, d + 5), c = P(w + 0.4, d + 5), e = P(w + 0.4, d + 0.4);
    fence(M, a[0], a[1], b[0], b[1]); fence(M, b[0], b[1], c[0], c[1]); fence(M, c[0], c[1], e[0], e[1]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const q = P(-w + 0.8 + i * (h.w - 1.6) / 5, d + 1.4 + r * 1.2), y = H(q[0], q[1]); M.at(q[0], y, q[1], R.range(0, 3)).ink(R.pick([0x4a6a2a, 0x5a7a34, 0x6a7a2a]), 0, 0.2).box(0, 0.16, 0, 0.16, 0.18, 0.16, 0, 0.6); }
  }
  if (h.kind === 'cottage' && R.chance(0.7)) { const q = P(w + 0.7, -d + 0.8); barrel(M, q[0], q[1], R.range(0.8, 1)); }
  if (h.kind === 'cottage' && R.chance(0.5)) { const q = P(-w * 0.5, -d - 0.9); bench(M, q[0], q[1], h.yaw); }
}

function* villageSteps(scene) {
  const M = new Mesher(11), R = rng('ashenmoor');
  for (const h of HOUSES) if (h.kind !== 'barn' && h.id !== 'farm' && !h.at) { const a = mark(M); yield* houseSteps(M, h, R); out.parts[h.id] = [a, mark(M)]; yield; }   /* `at`: one raised where it stands (the hamlet's) */
  for (const o of out.doors) scene.add(o.mesh);
  out.spots.push(...lodge(scene, Z, out.lodging));   /* the inn's chamber, by the week (Session 3603) */
  const about = mark(M);
  // the well
  let s = SITES.well, y = H(s.x, s.z);
  M.at(s.x, y, s.z).ink(C.stone, SURF.stone, 0.12).drum(0, -0.5, 0, 1.15, 1.1, 1.35, 12, false); M.ink(0x15181c).drum(0, 0.78, 0, 0.82, 0.82, 0.02, 12, true); M.ink(C.stoneD, SURF.stone).drum(0, 0.8, 0, 1.18, 1.12, 0.08, 12, false);
  /* the rim's top and the shaft's lip down to the water: without them the grass inside was seen between the water and the wall (Session 4147). The seed is put back, so nothing raised after it is tinted otherwise */
  { const was = M.seed, at = (i, r, y) => [Math.cos(i / 6 * Math.PI) * r, y, Math.sin(i / 6 * Math.PI) * r];
    for (let i = 0; i < 12; i++) { M.quad(at(i, 1.12, 0.88), at(i, 0.82, 0.88), at(i + 1, 0.82, 0.88), at(i + 1, 1.12, 0.88)); M.quad(at(i, 0.82, 0.78), at(i + 1, 0.82, 0.78), at(i + 1, 0.82, 0.88), at(i, 0.82, 0.88), 0.7, 0.7, 1, 1); }
    M.seed = was; }
  M.ink(C.woodD, SURF.wood).box(-1.05, 1.5, 0, 0.08, 1.5, 0.08).box(1.05, 1.5, 0, 0.08, 1.5, 0.08).log(0, 2.3, 0, 0.07, 1.1, 6); M.ink(C.thatch, SURF.thatch).roof(0, 2.85, 0, 1.5, 0.9, 0.7, 0, C.thatchEnd);
  M.ink(C.wood, SURF.wood).drum(0.2, 0.86, 0.3, 0.16, 0.19, 0.3, 8, false); Z.circle(s.x, s.z, 1.25);
  out.spots.push({ id: 'well', x: s.x, z: s.z, r: 2.4, label: 'Drink from the well', act: 'well' });
  // the notice board
  s = SITES.board; y = H(s.x, s.z);
  M.at(s.x, y, s.z, 0.5).ink(C.woodD, SURF.wood).box(-0.7, 1.0, 0, 0.06, 1.0, 0.06).box(0.7, 1.0, 0, 0.06, 1.0, 0.06); M.ink(C.wood, SURF.wood).box(0, 1.45, 0, 0.78, 0.5, 0.03); M.ink(C.thatchEnd, SURF.thatch).roof(0, 2.0, 0, 0.95, 0.25, 0.18);
  for (const p of [[-0.4, 1.55, 0xe6dcc0], [0.1, 1.4, 0xd9cdaa], [0.42, 1.62, 0xe0d6b8]]) M.ink(p[2], 0, 0).box(p[0], p[1], -0.04, 0.16, 0.2, 0.005, R.range(-0.08, 0.08), 1);
  Z.box(s.x, s.z, 0.8, 0.12, 0.5); out.spots.push({ id: 'board', x: s.x, z: s.z, r: 2.2, label: 'Read the notices', act: 'board' });
  // Barnaby's stall
  s = SITES.stall; y = H(s.x, s.z);
  M.at(s.x, y, s.z, s.yaw).ink(C.woodD, SURF.wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) M.box(sx * 1.6, 1.15, sz * 0.9, 0.05, 1.15, 0.05);
  M.ink(C.wood, SURF.wood).box(0, 0.9, -0.9, 1.7, 0.04, 0.35).box(0, 0.45, -1.2, 1.7, 0.45, 0.03);
  M.ink(0x8a3a24, SURF.cloth).cloth([-1.8, 2.45, 1.0], [1.8, 2.45, 1.0], [1.8, 2.15, -1.5], [-1.8, 2.15, -1.5], 0.15);
  for (let i = 0; i < 7; i++) M.ink(R.pick([0xb09050, 0x9a4a30, 0x6a7a44, 0xc8b48a, 0x5a4a3a]), 0, 0.15).box(-1.4 + i * 0.46, 1.02, -0.9, R.range(0.1, 0.17), R.range(0.07, 0.14), 0.14, R.range(0, 1));
  Z.box(s.x, s.z, 1.75, 1.25, s.yaw, y - 1, y + 1.2); crate(M, s.x + 2.4, s.z - 0.2, 0.42, 0.3); crate(M, s.x + 2.5, s.z + 0.8, 0.36, 1.1); barrel(M, s.x - 2.4, s.z + 0.2);
  // Sera's post
  s = SITES.post; y = H(s.x, s.z);
  M.at(s.x, y, s.z, 0.5).ink(C.woodD, SURF.wood); for (let i = -3; i <= 3; i++) M.drum(i * 0.36, 0, 1.4, 0.13, 0.05, 2.0 + (i & 1) * 0.2, 5, false);
  Z.box(s.x + 0.67, s.z + 1.23, 1.4, 0.2, 0.5, y - 1, y + 2);
  M.ink(C.iron).drum(-1.4, 0, -0.3, 0.06, 0.06, 0.9, 5, false).drum(-1.4, 0.9, -0.3, 0.2, 0.34, 0.25, 8, false); M.ink(0xff7a28, SURF.ember, 0).drum(-1.4, 1.12, -0.3, 0.3, 0.3, 0.02, 8, true);
  { const q = [s.x - 1.4 * Math.cos(0.5) - 0.3 * Math.sin(0.5), s.z + 1.4 * Math.sin(0.5) - 0.3 * Math.cos(0.5)]; out.fires.push({ x: q[0], y: y + 1.3, z: q[1], r: 0.5 }); Z.circle(q[0], q[1], 0.3); }
  banner(M, s.x + 2.6, s.z - 0.6, 5.2, 0.5);
  // lamps, benches and clutter along the street
  for (const p of [[-47.5, 163], [-36, 132], [-49, 200], [-27, 110], [-66, 152], [-98, 160], [-18, 172], [4, 184]]) lampPost(M, p[0], p[1]);
  bench(M, -36.5, 162.5, 0.6); bench(M, -30.5, 169.5, -0.5); hay(M, -72, 198, 0.3); crate(M, -48, 172.4, 0.4, 0.2); barrel(M, -47.2, 173.6); crate(M, -22, 134.2, 0.42, 0.7); barrel(M, -8.5, 133.4);
  // a cart by the green
  y = H(-41, 172); M.at(-41, y, 172.2, 0.9).ink(C.wood, SURF.wood).box(0, 0.75, 0, 1.3, 0.06, 0.62).box(0, 0.98, 0.6, 1.3, 0.2, 0.03).box(0, 0.98, -0.6, 1.3, 0.2, 0.03).box(1.9, 0.62, 0.3, 0.75, 0.03, 0.03).box(1.9, 0.62, -0.3, 0.75, 0.03, 0.03);
  M.ink(C.woodD, SURF.wood).log(0, 0.5, 0.72, 0.5, 0.04, 10, Math.PI / 2).log(0, 0.5, -0.72, 0.5, 0.04, 10, Math.PI / 2); Z.box(-41, 172.2, 1.4, 0.8, 0.9, y - 1, y + 1.2);
  M.ink(C.hay, SURF.thatch).box(0, 0.98, 0, 1.1, 0.2, 0.5);
  out.parts.about = [about, mark(M)]; yield; scene.add(yield* M.meshSteps('village'));
}

/* The oratory you can go into (backlog 3.1; Session 3241): Brother Oswin's, after OG-043's Gatelands temple and OG-113's
   village oratory. Stone walls 0.45 m thick and open to its timbers under the slate. Down the long walls the six old
   shrines stand in niches, whitewashed and ribboned as the Gatelands keep them, each with its figure, its candle and its
   offerings; beside the altar is the seventh, the Guest's, its figure chiselled away. Pews either side of an aisle face a
   step up to the altar, under lancets of coloured glass, a woven hanging and a ring cross. A ring of candles hangs from
   the ridge, and a stand of candles and the font are by the door. Lit in pools by its candles, at any hour.
   In its own frame: x across, -z out of its door (north, toward Oswin). */
function oratory(scene) {
  const M = new Mesher(23), R = rng('oratory'), s = SITES.oratory, gy = H(s.x, s.z), w = 3.6, d = 6.2, wallH = 4.2, rise = 4.6;
  const Q = rng('oratory:room'), T = 0.45, ix = w - T, iz = d - T, F = 0.4, Fc = F + 0.18, zc = 3.0, dw = 0.75, dT = F + 2.5, yR = wallH + rise - 0.12;
  const h = { x: s.x, z: s.z, yaw: s.yaw }, P = (lx, lz) => loc(h, lx, lz), home = () => M.at(s.x, gy, s.z, s.yaw);
  const B = (lx, lz, ax, az, y0, y1) => { const q = P(lx, lz); Z.box(q[0], q[1], ax, az, s.yaw, gy + y0, gy + y1); };
  const frame = (lx, lz, a) => { const q = P(lx, lz); M.at(q[0], gy, q[1], s.yaw + a); }; /* a thing's own frame on a wall, its -z into the room */
  const zF = (x0, x1, y0, y1, z, sg, f = 0.8) => sg < 0 ? M.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], f, f, 1, 1) : M.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], f, f, 1, 1);
  const xF = (z0, z1, y0, y1, x, sg, f = 0.8) => sg < 0 ? M.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], f, f, 1, 1) : M.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], f, f, 1, 1);
  // a beam of square section from a to b, any way it runs
  const bar = (a, b, hw, hh) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...u); u[0] /= L; u[1] /= L; u[2] /= L;
    let sv = Math.abs(u[1]) > 0.95 ? [1, 0, 0] : [-u[2], 0, u[0]]; const sl = Math.hypot(...sv); sv = sv.map((v) => v / sl);
    const vv = [sv[1] * u[2] - sv[2] * u[1], sv[2] * u[0] - sv[0] * u[2], sv[0] * u[1] - sv[1] * u[0]];
    const c = (p, i, j) => [p[0] + sv[0] * hw * i + vv[0] * hh * j, p[1] + sv[1] * hw * i + vv[1] * hh * j, p[2] + sv[2] * hw * i + vv[2] * hh * j];
    M.quad(c(a, 1, -1), c(b, 1, -1), c(b, 1, 1), c(a, 1, 1)).quad(c(a, 1, 1), c(b, 1, 1), c(b, -1, 1), c(a, -1, 1));
    M.quad(c(a, -1, 1), c(b, -1, 1), c(b, -1, -1), c(a, -1, -1)).quad(c(a, -1, -1), c(b, -1, -1), c(b, 1, -1), c(a, 1, -1));
  };
  const cut = (a, b, k = 1.0) => { const n = Math.max(1, Math.round((b - a) / k)), o = []; for (let i = 0; i < n; i++) o.push([a + (b - a) * i / n, a + (b - a) * (i + 1) / n]); return o; };
  const ys = [F, F + 1.3, F + 2.6, wallH];
  const zS = (x0, x1, y0, y1, z, sg) => { for (const [a, b] of cut(x0, x1)) for (let j = 0; j < 3; j++) { const p0 = Math.max(y0, ys[j]), p1 = Math.min(y1, ys[j + 1]); if (p1 > p0) zF(a, b, p0, p1, z, sg); } };
  const xS = (z0, z1, y0, y1, x, sg) => { for (const [a, b] of cut(z0, z1)) for (let j = 0; j < 3; j++) { const p0 = Math.max(y0, ys[j]), p1 = Math.min(y1, ys[j + 1]); if (p1 > p0) xF(a, b, p0, p1, x, sg); } };

  // the shell, seen from outside: a plinth, the door's wall round its opening, the other three whole
  home().ink(C.stone, SURF.stone, 0.12).box(0, F / 2 - 0.67, 0, w + 0.04, 0.65 + F / 2, d + 0.04, 0, 0.78, 1); /* its floor is laid level over the slope, 0.4 m up */
  /* (from a little under the plinth's top: a line of daylight ran round the wall between them; Session 3885) */
  zF(-w, -dw, F - 0.06, wallH, -d, -1, 0.78); zF(dw, w, F - 0.06, wallH, -d, -1, 0.78); zF(-dw, dw, dT, wallH, -d, -1, 1);
  zF(-w, w, F - 0.06, wallH, d, 1, 0.78); xF(-d, d, F - 0.06, wallH, -w, -1, 0.78); xF(-d, d, F - 0.06, wallH, w, 1, 0.78);
  // the reveal of the doorway through the wall's thickness, and its threshold
  M.ink(C.stoneD, SURF.stone, 0.1); xF(-d, -iz, F, dT, -dw, 1, 1); xF(-d, -iz, F, dT, dw, -1, 1); M.quad([-dw, dT, -d], [dw, dT, -d], [dw, dT, -iz], [-dw, dT, -iz]);
  M.ink(0x6e6457, SURF.stone, 0.1).quad([-dw, F + 0.01, -iz], [dw, F + 0.01, -iz], [dw, F + 0.01, -d], [-dw, F + 0.01, -d]);
  // the ridge runs front to back here: turn the roof a quarter; its underside is left open over the room
  M.at(s.x, gy, s.z, s.yaw + Math.PI / 2).ink(C.stone, SURF.stone).gable(-d, wallH, 0, w, rise, 0, -1).gable(d, wallH, 0, w, rise, 0, 1);
  M.ink(C.slate, SURF.stone, 0.14).roof(0, wallH - 0.05, 0, d + 0.3, w + 0.35, rise + 0.3, 0, 0x3a3c42, 0.18, [iz, ix]);
  Z.floor(s.x, s.z, d + 0.3, w + 0.35, s.yaw + Math.PI / 2, (lx, lz) => gy + wallH - 0.05 + (rise + 0.3) * (1 - Math.min(1, Math.abs(lz) / (w + 0.35))), true);   /* and its slates hold one who lands on them (Session 3520) */
  M.ink(C.stone, SURF.stone).box(d - 0.2, wallH + rise + 0.8, 0, 0.25, 0.9, 0.7).box(d - 0.2, wallH + rise + 1.9, 0, 0.28, 0.22, 0.85); M.ink(0x8a7a40).drum(d - 0.2, wallH + rise + 0.9, 0, 0.2, 0.12, 0.3, 6, true);
  M.at(s.x, gy, s.z, s.yaw); M.ink(C.stoneD, SURF.stone).box(-0.95, (dT + 0.1) / 2 - 0.1, -d - 0.1, 0.2, (dT + 0.1) / 2 + 0.1, 0.16).box(0.95, (dT + 0.1) / 2 - 0.1, -d - 0.1, 0.2, (dT + 0.1) / 2 + 0.1, 0.16).box(0, dT + 0.23, -d - 0.1, 1.2, 0.22, 0.16);
  M.ink(C.stone, SURF.stone).box(0, F / 2 - 0.2, -d - 0.32, 1.3, F / 2 + 0.2, 0.32).box(0, F / 4 - 0.2, -d - 0.95, 1.4, F / 4 + 0.2, 0.32);
  for (const z of [-3, 0, 3]) for (const sx of [-1, 1]) { M.ink(0x2a2218, SURF.window, 0).box(sx * (w + 0.01), 2.3, z, 0.03, 0.7, 0.18, 0, 1); }
  M.ink(0x2a2218, SURF.window, 0).box(0, 3.4, d + 0.01, 0.3, 0.9, 0.03, 0, 1);

  // within: lit in pools. The altar's candles first; the ring over the nave, each shrine's candle, the stand by the door
  const NICHES = [[-1, -4.5], [-1, -1.5], [-1, 1.5], [1, -4.5], [1, -1.5], [1, 1.5]], rz = -1.0, ry = F + 3.0;
  const at = (x, z, y, r, base = 0.16) => { const q = P(x, z); return { x: q[0], y: gy + y, z: q[1], r, base }; };
  const LIT = at(0, 4.7, Fc + 1.45, 3.2);
  LIT.also = [at(0, rz, ry, 3.0), ...NICHES.map(([sx, z]) => at(sx * (ix - 0.25), z, F + 1.15, 1.1)), at(2.15, iz - 0.3, F + 1.1, 1.0), at(2.2, -4.95, F + 1.1, 1.4), at(-1.45, 3.55, Fc + 1.3, 1.0)];
  home(); M.lit = LIT;
  const dark = 0x2e2e32, oak = 0x45311f, glow = (x, y, z, a, b, c) => { const k = M.lit; M.lit = null; M.ink(0xffb060, SURF.ember, 0).box(x, y, z, a, b, c, 0, 1); M.lit = k; };
  const candle = (x, y, z, hgt = 0.1, r = 0.025) => { M.ink(0xe8dcc0, SURF.plain).drum(x, y, z, r, r, hgt, 6); glow(x, y + hgt + 0.025, z, 0.012, 0.025, 0.012); };
  // the lining: dressed stone, cut so the pools fall on it; the gables within; the boards under the slates
  M.ink(0x9c9486, SURF.stone, 0.06);
  zS(-ix, -dw, F, wallH, -iz, 1); zS(dw, ix, F, wallH, -iz, 1); zF(-dw, dw, dT, wallH, -iz, 1, 1);
  zS(-ix, ix, F, wallH, iz, -1); xS(-iz, iz, F, wallH, -ix, 1); xS(-iz, iz, F, wallH, ix, -1);
  M.tri([-ix, wallH, -iz], [ix, wallH, -iz], [0, yR, -iz]).tri([ix, wallH, iz], [-ix, wallH, iz], [0, yR, iz]);
  for (const [a, b] of cut(-iz, iz)) { M.ink(Q.pick([0x4a3a2a, 0x433426, 0x50402e]), SURF.wood, 0.06); M.quad([ix, wallH, a], [ix, wallH, b], [0, yR, b], [0, yR, a], 0.7, 0.7, 1, 1).quad([-ix, wallH, a], [0, yR, a], [0, yR, b], [-ix, wallH, b], 0.7, 1, 1, 0.7); }
  // the timbers: four trusses on posts and stone corbels, arch-braced to a collar; purlins and the ridge
  M.ink(oak, SURF.wood, 0.06);
  const at_x = (y) => ix * (1 - (y - wallH) / (yR - wallH)), yC = wallH + 2.3, xC = at_x(yC);
  for (const z of [-4.5, -1.5, 1.5, 4.5]) for (const sx of [-1, 1]) {
    const px = sx * (ix - 0.12);
    bar([px, F + 2.42, z], [px, wallH + 0.05, z], 0.09, 0.09); bar([px, wallH, z], [sx * 0.08, yR - 0.1, z], 0.08, 0.1);
    bar([px, wallH - 0.55, z], [sx * (ix - 0.62), wallH + 0.85, z], 0.07, 0.07); bar([sx * (ix - 0.62), wallH + 0.85, z], [sx * (xC - 0.1), yC - 0.08, z], 0.07, 0.07);
    if (sx > 0) bar([-xC, yC, z], [xC, yC, z], 0.08, 0.1);
    M.ink(0x8f887a, SURF.stone, 0.06).box(px, F + 2.33, z, 0.15, 0.09, 0.15); M.ink(oak, SURF.wood, 0.06);
  }
  for (const sx of [-1, 1]) { const y = wallH + 1.5; bar([sx * at_x(y) * 0.97, y, -iz], [sx * at_x(y) * 0.97, y, iz], 0.07, 0.09); bar([sx * (ix - 0.05), wallH - 0.05, -iz], [sx * (ix - 0.05), wallH - 0.05, iz], 0.08, 0.08); }
  bar([0, yR - 0.14, -iz], [0, yR - 0.14, iz], 0.08, 0.1);
  // the floor: flags in rows, the step up to the altar, a rush runner down the aisle
  const FL = [0x6e665a, 0x7a7264, 0x645c50, 0x716a5c, 0x5e574c], up = (x0, x1, z0, z1, y) => M.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) { M.ink(Q.pick(FL), SURF.stone, 0.08); up(-ix + i * 2 * ix / 8, -ix + (i + 1) * 2 * ix / 8, -iz + j * (zc + iz) / 12, -iz + (j + 1) * (zc + iz) / 12, F + 0.012); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { M.ink(Q.pick([0x8a8274, 0x7e776a, 0x938b7c]), SURF.stone, 0.08); up(-ix + i * 2 * ix / 6, -ix + (i + 1) * 2 * ix / 6, zc + j * (iz - zc) / 3, zc + (j + 1) * (iz - zc) / 3, Fc); }
  M.ink(0x7e776a, SURF.stone, 0.08); zF(-ix, ix, F, Fc, zc, -1, 0.7);
  M.ink(0x8a7a50, SURF.thatch, 0.1).box(0, F + 0.02, (-iz + 0.4 + zc - 0.15) / 2, 0.36, 0.012, (zc - 0.15 + iz - 0.4) / 2); M.ink(0x6a5a38, SURF.thatch).box(0, F + 0.025, (-iz + 0.4 + zc - 0.15) / 2, 0.3, 0.01, (zc - 0.15 + iz - 0.4) / 2 - 0.05);
  // lancets of coloured glass: lead between the panes, a stone splay round them, a pointed head
  const GLASS = [0xc8d8f0, 0xc8d8f0, 0xb8cce8, 0xe8e0c8, 0xe8e0c8, 0x3a5aa8, 0x3a5aa8, 0xb83a2a, 0xd8a838, 0x5a9a5a];
  const lancet = (hw, y0, y1, yP) => { /* in a wall's frame: the glass at z = -0.012 */
    const k = M.lit; M.lit = null; const nr = Math.max(3, Math.round((y1 - y0) / 0.15)), nc = Math.max(2, Math.round(hw * 2 / 0.12));
    for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) { M.ink(Q.pick(GLASS), SURF.pane, 0); const a = -hw + i * 2 * hw / nc, b = a + 2 * hw / nc, c0 = y0 + j * (y1 - y0) / nr; M.quad([b, c0, -0.012], [a, c0, -0.012], [a, c0 + (y1 - y0) / nr, -0.012], [b, c0 + (y1 - y0) / nr, -0.012]); }
    M.ink(0xe8d8a8, SURF.pane, 0).tri([hw, y1, -0.012], [-hw, y1, -0.012], [0, yP, -0.012]); M.lit = k;
    M.ink(dark, SURF.plain, 0.05); for (let i = 1; i < nc; i++) M.box(-hw + i * 2 * hw / nc, (y0 + y1) / 2, -0.02, 0.011, (y1 - y0) / 2, 0.008);
    for (let j = 1; j <= nr; j++) M.box(0, y0 + j * (y1 - y0) / nr, -0.02, hw, 0.011, 0.008);
    M.ink(0xa69e8e, SURF.stone, 0.06).box(-hw - 0.07, (y0 + y1) / 2, -0.05, 0.07, (y1 - y0) / 2 + 0.05, 0.05).box(hw + 0.07, (y0 + y1) / 2, -0.05, 0.07, (y1 - y0) / 2 + 0.05, 0.05).box(0, y0 - 0.05, -0.08, hw + 0.14, 0.05, 0.08);
    bar([-hw - 0.12, y1, -0.05], [0, yP + 0.08, -0.05], 0.05, 0.06); bar([hw + 0.12, y1, -0.05], [0, yP + 0.08, -0.05], 0.05, 0.06);
  };
  for (const z of [-3, 0, 3]) for (const sx of [-1, 1]) { frame(sx * ix, z, sx * Math.PI / 2); lancet(0.18, F + 1.55, F + 2.75, F + 3.05); }
  frame(0, iz, 0); lancet(0.42, F + 2.45, F + 3.85, F + 4.3); for (const sx of [-1, 1]) { frame(sx * 0.98, iz, 0); lancet(0.2, F + 2.55, F + 3.5, F + 3.75); }
  // a niche of the old shrines (OG-113): its blue back, a whitewashed surround with a pointed hood, a ledge on a corbel;
  // the figure on it with its sign, a candle, flowers and ribbons. `god`: which of the six, or -1 for the Guest's, empty
  const RIB = [0xb83a2a, 0x3a5aa8, 0xd8b848, 0x4a8a4a, 0xe8e0d0];
  const niche = (god) => {
    M.ink(0x2e3f68, SURF.plaster, 0.05).box(0, F + 1.6, -0.015, 0.3, 0.62, 0.015);
    M.ink(0xe6dfcf, SURF.plaster, 0.05).box(-0.36, F + 1.55, -0.06, 0.06, 0.66, 0.06).box(0.36, F + 1.55, -0.06, 0.06, 0.66, 0.06);
    bar([-0.44, F + 2.18, -0.06], [0.03, F + 2.52, -0.06], 0.06, 0.06); bar([0.44, F + 2.18, -0.06], [-0.03, F + 2.52, -0.06], 0.06, 0.06);
    M.box(0, F + 0.93, -0.14, 0.42, 0.035, 0.14).box(0, F + 0.8, -0.07, 0.2, 0.1, 0.07);
    const fy = F + 0.965, fz = -0.12, stoneF = 0xbab2a2;
    if (god < 0) { M.ink(0x8a8478, SURF.stone, 0.15).box(0, fy + 0.07, fz, 0.1, 0.07, 0.07).box(0.02, fy + 0.17, fz, 0.07, 0.04, 0.05); /* chiselled to the stump */ }
    else if (god === 2) { /* Na Beithígh: a wolf, sitting */ M.ink(0x9a9284, SURF.stone, 0.08).box(0, fy + 0.14, fz + 0.02, 0.08, 0.14, 0.1).box(0, fy + 0.04, fz - 0.06, 0.09, 0.04, 0.1).box(0, fy + 0.34, fz - 0.05, 0.06, 0.07, 0.08).box(0, fy + 0.31, fz - 0.15, 0.035, 0.03, 0.05).box(-0.035, fy + 0.43, fz - 0.03, 0.015, 0.03, 0.015).box(0.035, fy + 0.43, fz - 0.03, 0.015, 0.03, 0.015); }
    else {
      M.ink(stoneF, SURF.stone, 0.06).drum(0, fy, fz, 0.14, 0.085, 0.62, 9).drum(0, fy + 0.6, fz, 0.06, 0.06, 0.12, 8).drum(0, fy + 0.62, fz, 0.09, 0.0, 0.2, 8);
      // its sign in its hands: a hull, a sundial, a gate, a lamp, a shuttle
      M.ink([0x7a5a3a, 0xc8b07a, 0x8a8478, 0, 0x8a6a3a, 0x7a5a3a][god], SURF.plain, 0.05);
      if (god === 0) M.box(0, fy + 0.42, fz - 0.12, 0.1, 0.03, 0.035);
      else if (god === 1) M.drum(0, fy + 0.4, fz - 0.12, 0.07, 0.07, 0.015, 10).box(0, fy + 0.44, fz - 0.12, 0.005, 0.03, 0.03);
      else if (god === 3) M.box(-0.05, fy + 0.42, fz - 0.12, 0.015, 0.06, 0.015).box(0.05, fy + 0.42, fz - 0.12, 0.015, 0.06, 0.015).box(0, fy + 0.485, fz - 0.12, 0.07, 0.015, 0.015);
      else if (god === 4) { M.ink(0xb08a40, SURF.plain).drum(0, fy + 0.38, fz - 0.13, 0.04, 0.025, 0.04, 8); glow(0, fy + 0.44, fz - 0.13, 0.01, 0.02, 0.01); }
      else M.box(0, fy + 0.42, fz - 0.12, 0.11, 0.015, 0.025);
    }
    candle(0.27, fy, -0.2, 0.12); if (god < 0) candle(-0.24, fy, -0.2, 0.07);
    if (god >= 0) {
      for (let i = 0; i < 3; i++) M.ink(Q.pick([0xd84a5a, 0xe8d050, 0xf0f0e0, 0x8a5ac8]), SURF.plain, 0.1).box(-0.3 + i * 0.07, fy + 0.04, -0.22 + (i % 2) * 0.05, 0.035, 0.03, 0.035);
      for (let i = 0; i < 3; i++) { const x = -0.3 + i * 0.25 + Q.range(-0.04, 0.04), L = Q.range(0.25, 0.45); M.ink(Q.pick(RIB), SURF.cloth, 0.05).cloth([x - 0.022, F + 0.9, -0.285], [x + 0.022, F + 0.9, -0.285], [x + 0.022, F + 0.9 - L, -0.29], [x - 0.022, F + 0.9 - L, -0.29], 0.15); }
    }
  };
  NICHES.forEach(([sx, z], i) => { frame(sx * ix, z, sx * Math.PI / 2); niche(i); });
  frame(2.15, iz, 0); niche(-1);
  home();
  for (const [sx, z] of NICHES) B(sx * (ix - 0.14), z, 0.15, 0.42, F + 0.7, F + 2.6);
  B(2.15, iz - 0.14, 0.42, 0.15, F + 0.7, F + 2.6);
  // the altar, a step up: a stone block, a cloth and a green frontal, two tall candles and a ring cross between them
  const az = 4.95;
  M.ink(0x8f887a, SURF.stone, 0.08).box(0, Fc + 0.48, az, 0.95, 0.48, 0.4); M.ink(0x7d776b, SURF.stone, 0.06).box(0, Fc + 0.99, az, 1.04, 0.04, 0.47);
  M.ink(0xe6e0d0, SURF.cloth, 0.04).box(0, Fc + 1.035, az, 1.0, 0.008, 0.46).box(0, Fc + 0.86, az - 0.465, 1.0, 0.18, 0.006);
  M.ink(0x3e5a36, SURF.cloth, 0.05).box(0, Fc + 0.66, az - 0.415, 0.62, 0.3, 0.006); M.ink(0xb38d30, SURF.plain, 0.05).box(0, Fc + 0.37, az - 0.418, 0.62, 0.025, 0.006).box(0, Fc + 0.62, az - 0.42, 0.025, 0.22, 0.006);
  for (const sx of [-1, 1]) { const x = sx * 0.78; M.ink(0xb08a40, SURF.plain, 0.05).drum(x, Fc + 1.04, az, 0.08, 0.05, 0.03, 8).drum(x, Fc + 1.07, az, 0.02, 0.018, 0.32, 6).drum(x, Fc + 1.39, az, 0.06, 0.05, 0.025, 8); candle(x, Fc + 1.415, az, 0.26, 0.03); }
  { const cy = Fc + 1.04, k = 0xb38d30; M.ink(k, SURF.plain, 0.05).box(0, cy + 0.05, az + 0.1, 0.13, 0.05, 0.08).box(0, cy + 0.42, az + 0.1, 0.03, 0.36, 0.025).box(0, cy + 0.6, az + 0.1, 0.17, 0.03, 0.025);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; M.box(Math.cos(a) * 0.12, cy + 0.6 + Math.sin(a) * 0.12, az + 0.1, 0.04, 0.012, 0.02, 0, 0.9); M.box(Math.cos(a) * 0.12, cy + 0.6 + Math.sin(a) * 0.12, az + 0.1, 0.012, 0.04, 0.02); } }
  B(0, az, 1.06, 0.49, -1, Fc + 1.1);
  // behind it, a woven hanging under the glass: the Weaver's, in bands
  { const z = iz - 0.025, y0 = Fc + 1.05, y1 = F + 2.3, BANDS = [0x6a2a24, 0xc8a050, 0x6a2a24, 0x34507a, 0x6a2a24, 0xc8a050, 0x6a2a24, 0x34507a, 0x6a2a24];
    BANDS.forEach((c, i) => { const a = y0 + (y1 - y0) * i / BANDS.length, b = y0 + (y1 - y0) * (i + 1) / BANDS.length; M.ink(c, SURF.cloth, 0.05); zF(-0.95, 0.95, a, b, z, -1, 1); });
    M.ink(oak, SURF.wood).box(0, y1 + 0.03, z - 0.03, 1.05, 0.03, 0.03); }
  // Oswin's lectern on the step, his day-book open on it; on the far wall a shelf of the old ones (vol. I to X), a candle
  { const lx = -1.45, lz = 3.55; M.ink(oak, SURF.wood, 0.06).box(lx, Fc + 0.03, lz, 0.22, 0.03, 0.2).box(lx, Fc + 0.55, lz, 0.05, 0.52, 0.05);
    M.quad([lx - 0.3, Fc + 1.0, lz + 0.2], [lx + 0.3, Fc + 1.0, lz + 0.2], [lx + 0.3, Fc + 1.18, lz - 0.08], [lx - 0.3, Fc + 1.18, lz - 0.08]).quad([lx + 0.3, Fc + 0.97, lz + 0.2], [lx - 0.3, Fc + 0.97, lz + 0.2], [lx - 0.3, Fc + 1.15, lz - 0.08], [lx + 0.3, Fc + 1.15, lz - 0.08]);
    M.ink(0xe4dac0, SURF.plain, 0.04).quad([lx - 0.25, Fc + 1.02, lz + 0.15], [lx, Fc + 1.03, lz + 0.15], [lx, Fc + 1.2, lz - 0.05], [lx - 0.25, Fc + 1.19, lz - 0.05]).quad([lx, Fc + 1.03, lz + 0.15], [lx + 0.25, Fc + 1.02, lz + 0.15], [lx + 0.25, Fc + 1.19, lz - 0.05], [lx, Fc + 1.2, lz - 0.05]);
    candle(lx + 0.4, Fc, lz - 0.15, 0.9, 0.035); M.ink(dark).drum(lx + 0.4, Fc, lz - 0.15, 0.1, 0.06, 0.04, 8);
    B(lx, lz, 0.3, 0.25, -1, Fc + 1.2);
    const sx0 = -2.75, sx1 = -1.25, sz = iz - 0.15; M.ink(oak, SURF.wood, 0.06); for (const y of [F + 1.1, F + 1.55]) M.box((sx0 + sx1) / 2, Fc + y - F, sz, (sx1 - sx0) / 2, 0.02, 0.14);
    for (const y of [F + 1.12, F + 1.57]) for (let x = sx0 + 0.06; x < sx1 - 0.08;) { const bw = Q.range(0.035, 0.06), bh = Q.range(0.18, 0.26); M.ink(Q.pick([0x5a2a20, 0x3a3020, 0x4a3a28, 0x2a3a4a, 0x6a4a2a]), SURF.plain, 0.08).box(x + bw, Fc + y - F + bh / 2, sz + Q.range(-0.02, 0.02), bw, bh / 2, 0.11); x += bw * 2 + 0.008; }
    B((sx0 + sx1) / 2, sz, (sx1 - sx0) / 2, 0.16, -1, Fc + 1.8); }
  // the pews, either side of the aisle, facing the altar
  for (let r = 0; r < 7; r++) for (const sx of [-1, 1]) {
    const z = -3.9 + r * 0.95, x0 = 0.65, x1 = ix - 0.33, cx = sx * (x0 + x1) / 2, hl = (x1 - x0) / 2;
    M.ink(Q.pick([0x4a3424, 0x503826, 0x463120]), SURF.wood, 0.06).box(cx, F + 0.44, z, hl, 0.03, 0.19).box(cx, F + 0.72, z - 0.2, hl, 0.25, 0.025).box(cx, F + 0.26, z - 0.08, hl - 0.04, 0.015, 0.02);
    M.ink(0x3e2a1a, SURF.wood, 0.06).box(cx - hl, F + 0.49, z - 0.04, 0.03, 0.49, 0.23).box(cx + hl, F + 0.49, z - 0.04, 0.03, 0.49, 0.23);
    B(cx, z - 0.04, hl + 0.03, 0.25, -1, F + 1.0);
  }
  // by the door: the font, and a stand of candles for the dead
  { const fx = -2.2, fz = -4.95; M.ink(0x948c7e, SURF.stone, 0.08).drum(fx, F, fz, 0.2, 0.15, 0.62, 8).drum(fx, F + 0.62, fz, 0.2, 0.36, 0.24, 10); M.ink(0x1e2a34, SURF.plain, 0.02).drum(fx, F + 0.84, fz, 0.32, 0.32, 0.005, 10); Z.circle(...P(fx, fz), 0.38, gy - 1, gy + F + 0.9); }
  { const vx = 2.2, vz = -4.95; M.ink(dark, SURF.plain, 0.05).drum(vx, F, vz, 0.22, 0.04, 0.05, 8).box(vx, F + 0.45, vz, 0.025, 0.42, 0.025);
    for (const [y, r, n] of [[F + 0.85, 0.32, 9], [F + 1.0, 0.2, 6], [F + 1.13, 0.08, 1]]) { M.ink(dark, SURF.plain, 0.05).drum(vx, y - 0.02, vz, r, r, 0.02, 10); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + y; if (Q.chance(0.8)) candle(vx + Math.cos(a) * r * 0.82, y, vz + Math.sin(a) * r * 0.82, Q.range(0.04, 0.1), 0.018); } }
    Z.circle(...P(vx, vz), 0.34, gy - 1, gy + F + 1.2); }
  // a ring of candles hung from the ridge over the nave
  { const wr = 0.7; M.ink(dark, SURF.plain, 0.05); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283; bar([Math.cos(a) * wr, ry, rz + Math.sin(a) * wr], [Math.cos(b) * wr, ry, rz + Math.sin(b) * wr], 0.02, 0.02); }
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; bar([Math.cos(a) * wr, ry, rz + Math.sin(a) * wr], [0, ry + 0.9, rz], 0.006, 0.006); }
    bar([0, ry + 0.9, rz], [0, yR - 0.2, rz], 0.008, 0.008);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; candle(Math.cos(a) * wr, ry + 0.02, rz + Math.sin(a) * wr, 0.1); } }
  M.lit = null;
  // what stops a body: the walls either side of the door and over it, the other three, a cap so the camera stays under
  // the wall's top; the floor and the step up to the altar
  B((-w - dw) / 2, -d + T / 2, (w - dw) / 2, T / 2, -1, wallH); B((w + dw) / 2, -d + T / 2, (w - dw) / 2, T / 2, -1, wallH); B(0, -d + T / 2, dw, T / 2, dT, wallH);
  B(0, d - T / 2, w, T / 2, -1, wallH); B(-w + T / 2, 0, T / 2, d, -1, wallH); B(w - T / 2, 0, T / 2, d, -1, wallH);
  { const q = P(0, 0); Z.box(q[0], q[1], w + 0.4, d + 0.35, s.yaw, gy + wallH + 0.05, 1e9).cam = true; }
  { const q = P(0, -0.25); Z.floor(q[0], q[1], w, d + 0.25, s.yaw, gy + F); const c2 = P(0, (zc + iz) / 2); Z.floor(c2[0], c2[1], ix, (iz - zc) / 2, s.yaw, gy + Fc); }
  // the door, on a hinge of its own at the wall's inner face: swung in when you are near it
  { const D = new Mesher(37), lw = dw * 2 - 0.04, lh = dT - F - 0.03;
    /* of stone, as his text has it: two slabs bound in iron (Session 3790; it was boards) */ D.ink(0x5f5b53, SURF.slab, 0.03).box(0.02 + lw / 2, lh / 2, 0, lw / 2 - 0.004, lh / 2, 0.03, 0, 0.9); D.ink(C.iron); for (const y of [0.4, lh - 0.4]) D.box(lw / 2, y, -0.036, lw / 2 - 0.04, 0.05, 0.008);
    D.ink(C.iron).box(lw / 2, 0.4, 0.045, lw / 2 - 0.04, 0.05, 0.012).box(lw / 2, lh - 0.4, 0.045, lw / 2 - 0.04, 0.05, 0.012).box(lw / 2, lh / 2, -0.045, lw / 2 - 0.04, 0.05, 0.012).box(lw * 0.86, lh * 0.5, 0.06, 0.05, 0.05, 0.015);
    const leaf = D.mesh('door:oratory'), hinge = P(-dw + 0.02, -iz - 0.05), mid = P(0, -d + T / 2);
    leaf.position.set(hinge[0], gy + F + 0.01, hinge[1]); leaf.rotation.y = s.yaw; leaf.matrixAutoUpdate = true; leaf.userData.k = 0;
    out.doors.push({ id: 'oratory', mesh: leaf, yaw: s.yaw, x: mid[0], z: mid[1], open: 0 }); scene.add(leaf); out.fronts.oratory = { out: P(0, -d - 1.6), at: P(0, -d + T / 2), in: P(0, -d + 1.4), yaw: s.yaw }; }
  // the round tower
  const t = SITES.tower, ty = H(t.x, t.z);
  M.at(t.x, ty, t.z).ink(0x8f8a7c, SURF.stone, 0.12).drum(0, -1, 0, 2.7, 2.15, 25, 14, false, 0.8); M.ink(C.slate, SURF.stone).drum(0, 24, 0, 2.5, 0, 4.4, 14, false, 0.9);
  M.ink(0x1a1612).box(0, 3.6, -2.5, 0.45, 0.9, 0.2); for (const [a, yy] of [[0.7, 9], [2.6, 14], [4.4, 19], [0, 22.4], [1.57, 22.4], [3.14, 22.4], [4.71, 22.4]]) M.box(Math.cos(a) * 2.3, yy, Math.sin(a) * 2.3, 0.22, 0.5, 0.22, -a);
  Z.circle(t.x, t.z, 2.75);
  // the graveyard: crosses and a low wall
  const cross = (x, z, sc, yaw) => { const y = H(x, z); M.at(x, y, z, yaw).ink(R.pick([C.stone, 0x7a776c, 0x96917f]), SURF.stone, 0.1).box(0, 0.15 * sc, 0, 0.3 * sc, 0.15 * sc, 0.22 * sc).box(0, 1.0 * sc, 0, 0.11 * sc, 0.9 * sc, 0.08 * sc).box(0, 1.45 * sc, 0, 0.36 * sc, 0.09 * sc, 0.075 * sc); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; M.box(Math.cos(a) * 0.24 * sc, 1.45 * sc + Math.sin(a) * 0.24 * sc, 0, 0.1 * sc, 0.035 * sc, 0.05 * sc, 0); } Z.circle(x, z, 0.3 * sc, y - 1, y + 2 * sc); };
  cross(s.x - 7, s.z + 1.5, 1.7, 0.2);
  for (let i = 0; i < 9; i++) { const x = s.x + 6 + (i % 3) * 2.6 + R.range(-0.4, 0.4), z = s.z - 3 + Math.floor(i / 3) * 3.2 + R.range(-0.4, 0.4), y = H(x, z); if (i % 4 === 0) cross(x, z, 0.8, R.range(-0.2, 0.2)); else { M.at(x, y, z, R.range(-0.25, 0.25)).ink(R.pick([C.stone, 0x7a776c]), SURF.stone, 0.12).box(0, 0.4, 0, 0.3, 0.5, 0.07); Z.circle(x, z, 0.3, y - 1, y + 0.9); } }
  const gw = [[s.x - 12, s.z - 9], [s.x + 15, s.z - 9], [s.x + 15, s.z + 10], [s.x - 12, s.z + 10]];
  for (let i = 0; i < 4; i++) { const a = gw[i], b = gw[(i + 1) % 4]; if (i === 0) { stoneWall(M, a[0], a[1], s.x - 2.2, a[1], R, 0.8); stoneWall(M, s.x + 2.2, a[1], b[0], b[1], R, 0.8); } else if (i === 3) { stoneWall(M, a[0], a[1], t.x + 2, a[1] - 4, R, 0.8); } else stoneWall(M, a[0], a[1], b[0], b[1], R, 0.8); }
  scene.add(M.mesh('oratory'));
}

/* a field's gate standing open (Session 4198): a post at each side of the gap from `a` to `b`, and on each a leaf of five bars folded back along the wall's inner face.
   `inx, inz` is the way into the field. Nothing of it reaches into the gap but the posts */
function fieldGate(M, a, b, inx, inz) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, yaw = Math.atan2(-uz, ux), leaf = Math.min(L / 2, 2.6);
  for (const [p, d] of [[a, -1], [b, 1]]) {
    const px = p[0] + inx * 0.12, pz = p[1] + inz * 0.12, y = H(px, pz); M.at(px, y, pz, yaw).ink(C.woodD, SURF.wood, 0.1).box(0, 0.45, 0, 0.13, 0.95, 0.13).box(0, 1.43, 0, 0.16, 0.04, 0.16); Z.box(px, pz, 0.14, 0.14, yaw, y - 1, y + 1.47);
    const at = (k) => [p[0] + ux * d * k + inx * 0.5, p[1] + uz * d * k + inz * 0.5], q0 = at(0.15), q1 = at(0.15 + leaf), y0 = H(q0[0], q0[1]), y1 = H(q1[0], q1[1]), up = 0.12;   /* it hangs from its post and its bars lie along the ground's fall */
    M.at(0, 0, 0).ink(C.wood, SURF.wood, 0.12); const bar = (A, ya, B, yb, h) => M.quad([A[0], ya + h, A[1]], [B[0], yb + h, B[1]], [B[0], yb - h, B[1]], [A[0], ya - h, A[1]]).quad([A[0], ya + h, A[1]], [A[0] + inx * 0.05, ya + h, A[1] + inz * 0.05], [B[0] + inx * 0.05, yb + h, B[1] + inz * 0.05], [B[0], yb + h, B[1]]).quad([B[0] + inx * 0.05, yb + h, B[1] + inz * 0.05], [A[0] + inx * 0.05, ya + h, A[1] + inz * 0.05], [A[0] + inx * 0.05, ya - h, A[1] + inz * 0.05], [B[0] + inx * 0.05, yb - h, B[1] + inz * 0.05]);
    for (let i = 0; i < 5; i++) bar(q0, y0 + up + 0.1 + i * 0.24, q1, y1 + up + 0.1 + i * 0.24, 0.045);
    bar(q0, y0 + up + 0.1, q1, y1 + up + 1.06, 0.04);
    for (const q of [q0, q1]) { const yy = H(q[0], q[1]); M.at(q[0], yy, q[1], yaw).ink(C.woodD, SURF.wood, 0.1).box(0, up + 0.58, 0, 0.05, 0.6, 0.05); }
    Z.box((q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2, leaf / 2, 0.08, yaw, Math.min(y0, y1) - 1, Math.max(y0, y1) + 1.25);
  }
}

function farm(scene) {
  const M = new Mesher(31), R = rng('farm');
  for (const h of HOUSES) if (h.kind === 'barn' || h.id === 'farm') house(M, h, R);
  for (const o of out.doors) if (o.id === 'farm') scene.add(o.mesh); /* its door (Session 3303), drawn after the village's */
  for (const f of Land.FIELDS) {
    const c = Math.cos(f.rot), s = Math.sin(f.rot), P = (lx, lz) => [f.x + lx * c + lz * s, f.z - lx * s + lz * c];
    const k = [P(-f.hx, -f.hz), P(f.hx, -f.hz), P(f.hx, f.hz), P(-f.hx, f.hz)];
    for (let i = 0; i < 4; i++) {
      const a = k[i], b = k[(i + 1) % 4];
      if (i === 0) { const m1 = [a[0] + (b[0] - a[0]) * 0.42, a[1] + (b[1] - a[1]) * 0.42], m2 = [a[0] + (b[0] - a[0]) * 0.5, a[1] + (b[1] - a[1]) * 0.5]; stoneWall(M, a[0], a[1], m1[0], m1[1], R); stoneWall(M, m2[0], m2[1], b[0], b[1], R); fieldGate(M, m1, m2, s, c); }
      /* the windmill's cart track comes into the pasture through its south wall: two lengths of it left out (Session 4198; the track: `millPaint`, world/mill.js) */
      else if (i === 2 && f.kind === 'pasture') { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3), at = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; stoneWall(M, a[0], a[1], b[0], b[1], R, 0.95, [10 / n, 12 / n]); fieldGate(M, at(10), at(12), -s, -c); }
      else stoneWall(M, a[0], a[1], b[0], b[1], R);
    }
    if (f.kind === 'wheat') for (let i = 0; i < 3; i++) { const q = P(R.range(-f.hx * 0.7, f.hx * 0.7), R.range(-f.hz * 0.7, f.hz * 0.7)); hay(M, q[0], q[1], R.range(0, 3)); }
  }
  // Corwin's wagon, a mesh of its own: he drives it away (`G.wagon`; world/act-one-people.js; Session 3799)
  { const M = new Mesher(3802), s = SITES.wagon, y = H(s.x, s.z);
  M.at(s.x, y, s.z, s.yaw).ink(C.wood, SURF.wood).box(0, 0.95, 0, 1.7, 0.08, 0.85).box(0, 1.3, 0.82, 1.7, 0.3, 0.04).box(0, 1.3, -0.82, 1.7, 0.3, 0.04).box(-1.68, 1.3, 0, 0.04, 0.3, 0.85).box(2.6, 0.8, 0.35, 0.95, 0.04, 0.04).box(2.6, 0.8, -0.35, 0.95, 0.04, 0.04);
  M.ink(C.woodD, SURF.wood); for (const sx of [-1.0, 1.0]) for (const sz of [-1, 1]) M.log(sx, 0.62, sz * 0.98, 0.62, 0.05, 12, Math.PI / 2);
  M.ink(C.canvas, SURF.cloth, 0.08); const hoop = 7; for (let i = 0; i < hoop; i++) { const a0 = i / hoop * Math.PI, a1 = (i + 1) / hoop * Math.PI, p = (a) => [0.86 * Math.cos(a), 1.55 + 1.05 * Math.sin(a)]; const A = p(a0), B = p(a1); M.quad([-1.65, A[1], A[0]], [1.65, A[1], A[0]], [1.65, B[1], B[0]], [-1.65, B[1], B[0]]); }
  const solid = Z.box(s.x, s.z, 1.85, 1.1, s.yaw, y - 1, y + 2.7);
  const W = (lx, lz) => [s.x + lx * Math.cos(s.yaw) + lz * Math.sin(s.yaw), s.z - lx * Math.sin(s.yaw) + lz * Math.cos(s.yaw)];
  let q = W(-0.5, 2.2); crate(M, q[0], q[1], 0.45, s.yaw + 0.2); q = W(0.5, 2.3); crate(M, q[0], q[1], 0.36, s.yaw - 0.4); q = W(-1.6, 2.0); barrel(M, q[0], q[1]); q = W(1.6, 2.6); lampPost(M, q[0], q[1]);
  M.at(s.x, y, s.z, s.yaw).ink(0x7a5a2a, SURF.cloth).cloth([-1.6, 2.5, 0.9], [1.6, 2.5, 0.9], [1.6, 2.0, 2.9], [-1.6, 2.0, 2.9], 0.2); M.ink(C.woodD, SURF.wood).box(-1.55, 1.0, 2.9, 0.04, 1.0, 0.04).box(1.55, 1.0, 2.9, 0.04, 1.0, 0.04);
  const m = M.mesh('wagon'); scene.add(m); G.wagon = { m, solid }; }
  fence(M, 92, 252, 92, 262); fence(M, 92, 262, 102.4, 265.5);   /* it ends against the oak there, which grew up through its last post */
  scene.add(M.mesh('farm'));
}

function bridge(scene) {
  const M = new Mesher(41), b = SITES.bridge, yaw = 0.311, hl = 19, hw = 2.9, c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
  const e0 = P(-hl, 0), e1 = P(hl, 0), y0 = H(e0[0], e0[1]) + 0.05, y1 = H(e1[0], e1[1]) + 0.05;
  const top = (lx) => { const t = (lx + hl) / (2 * hl); return y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * 1.5; };
  const under = (lx) => { const span = 12, u = ((lx + hl + span * 100 + 1) % span) / span * 2 - 1; return Math.min(-0.9 + 4.2 * Math.sqrt(Math.max(1 - u * u, 0)), top(lx) - 0.55); };
  M.at(b.x, 0, b.z, yaw); const n = 26;
  for (let i = 0; i < n; i++) {
    const a = -hl + (i / n) * 2 * hl, d = -hl + ((i + 1) / n) * 2 * hl, ta = top(a), td = top(d), ua = under(a), ud = under(d);
    M.ink(i % 2 ? 0x8a8478 : 0x7f7a6e, SURF.stone, 0.1).quad([a, ta, hw], [d, td, hw], [d, td, -hw], [a, ta, -hw]);
    M.ink(C.stone, SURF.stone, 0.1).quad([d, td, hw], [a, ta, hw], [a, ua, hw], [d, ud, hw], 1, 1, 0.7, 0.7).quad([a, ta, -hw], [d, td, -hw], [d, ud, -hw], [a, ua, -hw], 1, 1, 0.7, 0.7).quad([a, ua, hw], [a, ua, -hw], [d, ud, -hw], [d, ud, hw], 0.55, 0.55, 0.55, 0.55);
    const m = (a + d) / 2, tm = (ta + td) / 2;
    for (const sz of [-1, 1]) M.ink(C.stoneD, SURF.stone, 0.12).box(m, tm + 0.42, sz * (hw - 0.2), (d - a) / 2 + 0.02, 0.5, 0.22, Math.atan2(-(td - ta), d - a) * 0);
  }
  for (const px of [-6, 6]) M.ink(C.stoneD, SURF.stone).box(px + 0.0, -1.5, 0, 1.0, 2.6, hw + 0.5);
  Z.floor(b.x, b.z, hl, hw, yaw, (lx) => top(lx));
  for (const sz of [-1, 1]) { const a = P(-hl, sz * (hw - 0.2)), d = P(hl, sz * (hw - 0.2)); Z.wall(a[0], a[1], d[0], d[1], 0.5, -5, Math.max(y0, y1) + 2.6); }
  scene.add(M.mesh('bridge'));
}

function crypt(scene) {
  const M = new Mesher(51), R = rng('crypt'), s = SITES.crypt, gy = H(s.x, s.z - 5.5) - 0.1;
  M.at(s.x, gy, s.z, 0).ink(0x7c786e, SURF.stone, 0.14).box(0, 1.4, 0, 3.6, 2.6, 4.6).box(0, 2.95, -4.9, 2.2, 0.35, 0.5);
  M.ink(0x6a675f, SURF.stone, 0.14).roof(0, 3.2, 0, 4.9, 4.0, 1.5, Math.PI / 2, 0x58564f);
  M.ink(0x050505, 0, 0).box(0, 1.25, -4.55, 0.95, 1.3, 0.2, 0, 1); M.ink(0x6f6b62, SURF.stone).box(-1.35, 1.3, -4.8, 0.4, 1.4, 0.4).box(1.35, 1.3, -4.8, 0.4, 1.4, 0.4);
  M.ink(0xffa040, SURF.script, 0).quad([-0.9, 2.72, -5.42], [0.9, 2.72, -5.42], [0.9, 3.2, -5.42], [-0.9, 3.2, -5.42]);
  for (let i = 0; i < 3; i++) M.ink(0x76726a, SURF.stone, 0.1).box(0, -0.12 - i * 0.2, -5.7 - i * 0.6, 1.8, 0.14, 0.4);
  Z.box(s.x, s.z, 3.7, 4.7, 0);
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * 6.283 + 0.25; if (Math.abs(angle(a, -Math.PI / 2)) < 0.42) continue;
    const x = 5 + Math.cos(a) * 14, z = 550 + Math.sin(a) * 14, y = H(x, z), hh = R.range(2.2, 3.8);
    M.at(x, y, z, R.range(0, 3)).ink(R.pick([0x77736a, 0x6b685f, 0x858074]), SURF.stone, 0.16).box(0, hh / 2 - 0.4, 0, R.range(0.45, 0.7), hh / 2 + 0.4, R.range(0.25, 0.4), R.range(-0.1, 0.1));
    Z.circle(x, z, 0.6);
  }
  const sh = SITES.shrine, sy = H(sh.x, sh.z);
  /* raised as every wayshrine is (world/wayshrines.js; Session 3512): the same stone, ring, streamers and light. Its ember and its lamp are still the rest's to show (game/rest.js) */
  { const rs = raiseShrine(scene, Z, { id: 'crypt', x: sh.x, z: sh.z, to: [-Math.sin(0.3), -Math.cos(0.3)], stone: 0x7c786e, cap: 0x6a665e, lichen: 0.55 }, 'vale', 19, false, sy); out.restLights = { crypt: rs.ember }; out.lamps.push({ x: rs.lamp.x, y: rs.lamp.y, z: rs.lamp.z, big: true, rest: 'crypt' }); }
  out.spots.push({ id: 'shrine', x: sh.x, z: sh.z, r: 2.6, label: 'Rest at the wayshrine', act: 'rest', arg: 'crypt' });
  scene.add(M.mesh('crypt'));
}
const angle = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function ruin(scene) {
  const M = new Mesher(61), R = rng('ruin'), s = SITES.ruin, gy = H(s.x, s.z) - 0.2, r = 4.6;
  M.at(s.x, gy, s.z, 0.3);
  const walls = [[0, -r, r, 0.6, [10.5, 9, 11.5]], [r, 0, 0.6, r, [9, 6.5, 3.2]], [0, r, r, 0.6, [2.2, 0, 3.4]], [-r, 0, 0.6, r, [7.5, 8.6, 5]]];
  for (const w of walls) for (let i = 0; i < 3; i++) {
    const hh = w[4][i]; if (hh <= 0) continue; const along = w[2] > w[3], seg = (along ? w[2] : w[3]) * 2 / 3, o = -(along ? w[2] : w[3]) + seg * (i + 0.5);
    const lx = w[0] + (along ? o : 0), lz = w[1] + (along ? 0 : o), hx = along ? seg / 2 : 0.6, hz = along ? 0.6 : seg / 2;
    M.ink(R.pick([0x7d796e, 0x716d63, 0x868175]), SURF.stone, 0.14).box(lx, hh / 2 - 0.5, lz, hx, hh / 2 + 0.5, hz);
    const wx = s.x + lx * Math.cos(0.3) + lz * Math.sin(0.3), wz = s.z - lx * Math.sin(0.3) + lz * Math.cos(0.3); Z.box(wx, wz, hx, hz, 0.3, gy - 2, gy + hh);
    /* a wall's top is ground (Session 3249, the plan's 2.7): the systems builder's plain stand-in for a route here. The
       south wall's stump, two metres up, is taken by its edge (actors/player.js, MANTLE), and the breach beside it is
       leapt to the wall beyond. The places builder's to make a route of */
    Z.floor(wx, wz, hx, hz, 0.3, gy + hh);
  }
  for (let i = 0; i < 16; i++) { const a = R.range(1.2, 3.2), d = R.range(4, 9), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d + 2, y = H(x, z), k = R.range(0.3, 0.8); M.at(x, y, z, R.range(0, 3)).ink(R.pick([0x7d796e, 0x716d63]), SURF.stone, 0.15).box(0, k * 0.3, 0, k, k * 0.5, k * 0.7, R.range(0, 1)); if (k > 0.55) Z.circle(x, z, k * 0.8, y - 1, y + k * 0.8); }
  tent(M, s.x - 9, s.z + 6, 0.5, 0x6a5a40, 0.9); tent(M, s.x + 8.5, s.z + 8, -0.7, 0x5c5240, 0.9); campfire(M, s.x - 0.5, s.z + 9.5);
  crate(M, s.x - 6, s.z + 9, 0.42, 0.3); barrel(M, s.x - 5, s.z + 10.2); barrel(M, s.x + 5.4, s.z + 11, 0.9);
  for (let i = 0; i < 12; i++) { const a = 0.55 + i * 0.19, x = s.x + Math.cos(a) * 16, z = s.z + Math.sin(a) * 16, y = H(x, z); if (i === 5 || i === 6) continue; M.at(x, y, z, R.range(0, 3)).ink(C.woodD, SURF.wood).drum(0, -0.3, 0, 0.14, 0.04, R.range(2, 2.5), 5, false); Z.circle(x, z, 0.2, y - 1, y + 2); }
  banner(M, s.x + 2.2, s.z + 5.2, 4.2, 0.3, 0x3a3a34);
  lookout(M, s, gy);
  /* the lookout's chest on the tower's floor; the outlaws' own, with Corwin's box in it, is up on their loft (lookout, below) */
  out.chests.push({ id: 'loft', x: s.x - 1.2, z: s.z - 1.6, yaw: 0.3 + Math.PI, reach: 2 });   /* its front to the floor and its back to the wall (Session 3583) */
  scene.add(M.mesh('ruin'));
}

/* The outlaws' lookout (Session 3288; the plan's 2.7, "routes at the watchtower that pay"). From the south wall's top, which
   the stump and the leap over the breach reach (Session 3249), a climb goes on up inside the tower: two stages of rough
   timber on posts, each a jump and a pull above the last (1.5 m up, a metre across), to a loft of planks laid across the
   north-east corner on beams in the walls, and from it the north wall's tops: 9 m, and the tallest piece, 11.5 m, with the
   outlaws' pennant on it, seen from the road. The loft and the tops are a view over the east of the vale, a launch for
   the glide, and a ledge to fall from (a fall from the top hurts; the roll saves some of it). In the tower's own frame
   (turned 0.3, as its walls): x east, z south, heights over `gy`. First guesses, all of them */
export const LOOKOUT = { stages: [[2.6, 2.4, 0.75, 0.6, 4.9], [2.4, 0.2, 0.75, 0.6, 6.4]], loft: [2.3, -2.7, 1.7, 1.3, 7.9], top: [3.07, -4.6, 11.5] };
function lookout(M, s, gy) {
  const R = rng('lookout'), c = Math.cos(0.3), sn = Math.sin(0.3), W = (lx, lz) => [s.x + lx * c + lz * sn, s.z - lx * sn + lz * c];
  const post = (lx, lz, top) => { M.ink(C.woodD, SURF.wood, 0.1).box(lx, (top - 0.6) / 2, lz, 0.1, (top + 0.6) / 2, 0.1, R.range(-0.2, 0.2)); const [x, z] = W(lx, lz); Z.circle(x, z, 0.12, gy - 1, gy + top - 0.12); };
  const deck = (lx, lz, hx, hz, top, posts) => {
    M.at(s.x, gy, s.z, 0.3);
    /* bearers along x under the planks, the planks across them along z, a little uneven in length and shade */
    for (const o of [-hz * 0.7, hz * 0.7]) M.ink(C.woodD, SURF.wood, 0.1).box(lx, top - 0.2, lz + o, hx + 0.08, 0.08, 0.09);
    const n = Math.round(hx * 2 / 0.3);
    for (let i = 0; i < n; i++) { const w = hx * 2 / n, px = lx - hx + w * (i + 0.5); M.ink(R.pick([C.wood, 0x5e4229, 0x735236]), SURF.wood, 0.12).box(px, top - 0.05, lz + R.range(-0.04, 0.04), w / 2 - 0.012, 0.05, hz + R.range(-0.05, 0.03)); }
    if (posts) for (const [a, b] of posts) post(lx + a * (hx - 0.12), lz + b * (hz - 0.12), top - 0.1);
    const [x, z] = W(lx, lz); Z.floor(x, z, hx, hz, 0.3, gy + top); Z.box(x, z, hx, hz, 0.3, gy + top - 0.28, gy + top);
  };
  const corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  for (const [lx, lz, hx, hz, top] of LOOKOUT.stages) {
    deck(lx, lz, hx, hz, top, corners);
    /* a rail between the posts at about half height, on the two sides, so a stage reads as built and not stacked */
    M.ink(C.woodD, SURF.wood, 0.1).box(lx, top * 0.45, lz - hz + 0.12, hx, 0.05, 0.05).box(lx, top * 0.45, lz + hz - 0.12, hx, 0.05, 0.05);
  }
  /* the loft: its beams run into the east wall and rest on one post at its open corner */
  const [lx, lz, hx, hz, top] = LOOKOUT.loft;
  deck(lx, lz, hx, hz, top, [[-1, 1]]);
  M.ink(C.woodD, SURF.wood, 0.1).box(lx + 0.3, top - 0.34, lz - hz * 0.7, hx + 0.3, 0.1, 0.11).box(lx + 0.3, top - 0.34, lz + hz * 0.7, hx + 0.3, 0.1, 0.11);
  /* on it, what a lookout keeps: a cask, a crate, a coil of rope, a blanket; in the corners, out of the way up */
  const on = (ax, az) => [lx + ax, lz + az];
  { const [a, b] = on(1.25, -0.9); M.ink(C.wood, SURF.wood).drum(a, top, b, 0.28, 0.3, 0.7, 9, true); M.ink(C.iron).drum(a, top + 0.15, b, 0.305, 0.305, 0.04, 9, false).drum(a, top + 0.55, b, 0.3, 0.3, 0.04, 9, false); const [x, z] = W(a, b); Z.circle(x, z, 0.32, gy + top - 0.5, gy + top + 0.75); }
  { const [a, b] = on(1.2, 0.75); M.ink(C.wood, SURF.wood).box(a, top + 0.3, b, 0.3, 0.3, 0.3, 0.2); M.ink(C.woodD, SURF.wood).box(a, top + 0.61, b, 0.31, 0.02, 0.31, 0.2); const [x, z] = W(a, b); Z.box(x, z, 0.3, 0.3, 0.5, gy + top - 0.5, gy + top + 0.62); }
  { const [a, b] = on(-1.1, -0.85); M.ink(0x8a7a58, SURF.cloth).drum(a, top, b, 0.26, 0.22, 0.09, 10, true).drum(a, top + 0.09, b, 0.22, 0.2, 0.07, 10, true); }
  { const [a, b] = on(-1.0, 0.5); M.ink(0x6b5f4a, SURF.cloth).box(a, top + 0.04, b, 0.55, 0.04, 0.3, 0.5); }
  /* the outlaws' store under their loft (Session 3300): its corner boarded in from the floor to a plank roof at 3.4 m, a
     door barred on its south face, so the loft's chest (below) is offered only to one who has climbed to it, never to one
     walking the tower's floor beneath (the scan that offers a chest reads across the ground, not up). Too tall to pull
     onto from the floor. In the tower's frame, x 0.5 to 4 and z -4 to -1.4: the loft's own corner, its post at the join */
  { const x0 = 0.5, x1 = 4.0, z0 = -4.0, z1 = -1.4, h = 3.4;
    const board = (bx, bz, hx, hz) => M.ink(R.pick([C.woodD, 0x4e3824, 0x5a4029]), SURF.wood, 0.12).box(bx, (h - 0.5) / 2, bz, hx, (h + 0.5) / 2, hz, R.range(-0.01, 0.01));
    for (let z = z0 + 0.12; z < z1; z += 0.24) board(x0, z, 0.04, 0.115);
    for (let x = x0 + 0.12; x < x1; x += 0.24) if (Math.abs(x - 2.4) > 0.55) board(x, z1, 0.115, 0.04);
    /* the door: boards on a Z of battens, an iron bar across in two hasps */
    M.ink(C.wood, SURF.wood, 0.12); for (let i = 0; i < 4; i++) M.box(2.04 + i * 0.24, 0.95, z1 + 0.01, 0.115, 1.0, 0.035);
    M.ink(C.woodD, SURF.wood, 0.1).box(2.4, 0.45, z1 + 0.06, 0.5, 0.06, 0.03).box(2.4, 1.6, z1 + 0.06, 0.5, 0.06, 0.03);
    M.ink(C.woodD, SURF.wood, 0.1).box(2.4, 2.7, z1, 0.6, 0.72, 0.04).box(1.86, 0.97, z1, 0.05, 1.02, 0.06).box(2.94, 0.97, z1, 0.05, 1.02, 0.06);
    M.ink(C.iron).box(2.4, 1.1, z1 + 0.11, 0.66, 0.04, 0.025).box(1.85, 1.1, z1 + 0.08, 0.03, 0.08, 0.05).box(2.95, 1.1, z1 + 0.08, 0.03, 0.08, 0.05);
    /* the corner post, a top plate round the two open sides, and the roof's planks laid east and west over them */
    M.ink(C.woodD, SURF.wood, 0.1).box(x0, (h - 0.5) / 2, z1, 0.09, (h + 0.5) / 2, 0.09).box(x0, h - 0.08, (z0 + z1) / 2, 0.07, 0.08, (z1 - z0) / 2).box((x0 + x1) / 2, h - 0.08, z1, (x1 - x0) / 2, 0.08, 0.07);
    for (let z = z0 + 0.15; z < z1 + 0.1; z += 0.3) M.ink(R.pick([C.wood, 0x5e4229, 0x735236]), SURF.wood, 0.12).box((x0 + x1) / 2 - 0.1, h + 0.04, z, (x1 - x0) / 2 + 0.1 + R.range(-0.04, 0.04), 0.04, 0.14);
    const [x, z] = W((x0 + x1) / 2, (z0 + z1) / 2); Z.box(x, z, (x1 - x0) / 2 + 0.05, (z1 - z0) / 2 + 0.05, 0.3, gy - 1, gy + h + 0.08); Z.floor(x, z, (x1 - x0) / 2, (z1 - z0) / 2, 0.3, gy + h + 0.08);
  }
  /* and the outlaws' own chest, against the north wall in the loft's middle, its front to the climb (his note on 3288's
     card, 17 Dec 2026: "there should be a chest up there!"). It stands on the loft's floor: `groundAt` finds that first.
     It is the strongbox's chest, the best of the tower's two, and the plain one is on the floor below: his note on 3300's
     card, 18 Dec 2026, "Chest at top should swap with chest on bottom - reward player for climbing up there" (Session
     3308). Each id keeps what it holds, so a save that opened either is still right */
  { const [a, b] = on(0.15, -0.75), [x, z] = W(a, b); out.chests.push({ id: 'ruin', x, z, yaw: 0.3 + Math.PI, loot: [['strongbox', 1]], gold: 34 }); }
  /* the pennant on the tallest piece of wall: grey cloth on a pole lashed to its outer face, out of the way of the top */
  const [px, pz, py] = LOOKOUT.top, qx = px + 0.9, qz = pz - 0.7;
  M.ink(C.woodD, SURF.wood).drum(qx, py - 1.6, qz, 0.06, 0.045, 4.2, 6); M.ink(0x8a7a58, SURF.cloth).box(qx, py - 0.9, qz + 0.04, 0.08, 0.06, 0.08).box(qx, py - 0.2, qz + 0.04, 0.08, 0.06, 0.08);
  M.ink(0x3a3a34, SURF.cloth).cloth([qx, py + 2.5, qz - 0.02], [qx - 1.2, py + 2.32, qz - 0.02], [qx - 1.05, py + 1.95, qz - 0.02], [qx, py + 1.8, qz - 0.02], 1);
}

function camp(scene) {
  const M = new Mesher(71), s = SITES.camp, gy = 6.2;
  tent(M, s.x - 13, s.z + 3, 0.4, C.crimson); tent(M, s.x - 14, s.z - 6, -0.2, C.crimson); tent(M, s.x + 13, s.z - 5, 0.25, C.crimson, 1.15); tent(M, s.x + 14.5, s.z + 4.5, -0.5, C.crimson);
  for (const t of [[-13, 3, 0.4], [-14, -6, -0.2], [13, -5, 0.25], [14.5, 4.5, -0.5]]) { M.at(s.x + t[0], H(s.x + t[0], s.z + t[1]), s.z + t[1], t[2]).ink(C.gilt, SURF.cloth).box(0, 1.93, 0, 2.15, 0.03, 0.05); }
  campfire(M, s.x + 6, s.z + 2.2); out.spots.push({ id: 'campfire', x: s.x + 6, z: s.z + 2.2, r: 2.4, label: 'Rest by the fire', act: 'rest', arg: 'camp', need: 'camp_ok' });
  bench(M, s.x + 8.2, s.z + 2.6, Math.PI / 2 + 0.2); bench(M, s.x + 5.6, s.z + 4.6, 0.1);
  for (const sx of [-1, 1]) { banner(M, s.x + sx * 6.5, s.z + 16, 6.5, 0); banner(M, s.x + sx * 9.5, -428, 9, 0); }
  crate(M, s.x - 7, s.z - 3, 0.45, 0.2); crate(M, s.x - 7.9, s.z - 2.2, 0.38, 0.9); crate(M, s.x - 7.2, s.z - 2.9, 0.3, 0.5, 0.9); barrel(M, s.x - 6, s.z - 4.2); barrel(M, s.x + 10.5, s.z + 7.5);
  // a spear rack and a palisade either side of the road
  let y = H(s.x - 5, s.z + 5); M.at(s.x - 5, y, s.z + 5.5, 0.3).ink(C.woodD, SURF.wood).box(-0.8, 0.7, 0, 0.05, 0.7, 0.05).box(0.8, 0.7, 0, 0.05, 0.7, 0.05).box(0, 1.3, 0, 0.9, 0.04, 0.04); for (let i = 0; i < 4; i++) { M.ink(C.wood, SURF.wood).box(-0.6 + i * 0.4, 1.1, 0.12, 0.02, 1.15, 0.02); M.ink(0xa9adb3).box(-0.6 + i * 0.4, 2.35, 0.12, 0.03, 0.14, 0.01); } Z.box(s.x - 5, s.z + 5.5, 0.9, 0.2, 0.3, y - 1, y + 2.4);
  for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const x = s.x + sx * (5 + i * 1.3), z = s.z + 21 + i * 0.5, yy = H(x, z); M.at(x, yy, z, i).ink(C.woodD, SURF.wood).drum(0, -0.3, 0, 0.16, 0.05, 2.5 + (i % 3) * 0.2, 5, false); if (i % 2 === 0) Z.circle(x, z, 0.75, yy - 1, yy + 2.4); }
  scene.add(M.mesh('camp'));
}

/* the North Door's stone, ring by ring from the outermost: pale and weathered at the front, a little darker as the rings
   step in towards the door (Michael's note of 14 Dec 2026: "Too Black/Dark. Needs to look like it was carved out of
   stone, with glowing script / 'code' etched into it"; OG-037) */
const STONE = [[0x8d8f85, 0x868980], [0x85877d, 0x7f8178], [0x7d7f76, 0x777970], [0x75776e, 0x707269], [0x6e7067, 0x696b62]];
const TAU = Math.PI * 2;
// what the cuts are inked: the script's channel a stone darker than the face, a line gold
const CUT = { [SURF.etched]: 0x5c5e56, [SURF.gilt]: 0xb38d30 };
/* since Session 3514 the cuts glow with the gate's own magic, wind's white, and are drawn into the glow's mesh (world/glow.js):
   the script as signs, a line as a plain thread of light where the gold was */
const cutInk = (W, surf) => (surf === SURF.gilt ? W.glow(0.45, false, 0.45) : W.glow(0.9, true, 0.1, 0.07));
/* one strip cut into a ring's face at z, r0 to r1 out from the opening's edge: up each side from y0 to the springing ys,
   then round the pointed arch (each half a circle of radius 2a about the far side's springing point) to the apex. A piece
   is laid only where foot(x), the bottom of the block behind it, lies under it. */
function carve(M, gx, y0, ys, a, z, r0, r1, surf, foot) {
  cutInk(M, surf);
  const quad = (A, B, C, D) => { if (Math.min(A[1], B[1], C[1], D[1]) < Math.max(foot(A[0]), foot(B[0]), foot(C[0]), foot(D[0])) + 0.05) return;
    M.quad([gx + A[0], A[1], z], [gx + B[0], B[1], z], [gx + C[0], C[1], z], [gx + D[0], D[1], z]); };
  const N = 28, top = Math.acos(-a / (2 * a + r0));
  for (const sx of [-1, 1]) {
    const o = (x, y) => [sx * x, y], put = (A, B, C, D) => (sx > 0 ? quad(A, B, C, D) : quad(B, A, D, C));
    // up the side, from a + r0 to a + r1 out (o() mirrors the right side's numbers onto the left)
    put(o(-(a + r1), y0), o(-(a + r0), y0), o(-(a + r0), ys), o(-(a + r1), ys));
    for (let j = 0; j < N; j++) {
      const t0 = Math.PI - (Math.PI - top) * j / N, t1 = Math.PI - (Math.PI - top) * (j + 1) / N;
      const P = (r, t) => { const R = 2 * a + r, x = a + R * Math.cos(t); return o(Math.min(x, 0), ys + R * Math.sin(t)); };
      put(P(r1, t0), P(r0, t0), P(r0, t1), P(r1, t1));
    }
  }
}

function gate(scene) {
  const M = new Mesher(81), GW = glowMesher(82), gx = SITES.gate.x, gz = -436, gy = 6.2, TOP = 122;
  M.at(0, 0, 0);
  const as = [], Hs = [];
  for (let i = 0; i < 5; i++) {
    const a = 30 - i * 5.2, HH = 100 - i * 14, sp = HH - 1.732 * a, z1 = gz - i * 6, zc = z1 - 3, span = i === 0 ? 41 : 30 - (i - 1) * 5.2 + 0.4, dx = i === 0 ? 2.05 : 1.3;
    as.push(a); Hs.push(sp);
    const n = Math.ceil(span * 2 / dx), w = span * 2 / n;
    for (let k = 0; k < n; k++) {
      const x0 = -span + k * w, xm = Math.abs(x0 + w / 2); let yb = gy - 4;
      if (xm < a) yb = gy + sp + Math.sqrt(Math.max(4 * a * a - (xm + a) ** 2, 0));
      M.ink(STONE[i][k % 2], SURF.carved, 0.1).box(gx + x0 + w / 2, (yb + TOP) / 2, zc, w / 2, (TOP - yb) / 2, 3, 0, xm < a ? 0.55 : 0.5, 1);
    }
    for (const sx of [-1, 1]) Z.box(gx + sx * (a + span) / 2, zc, (span - a) / 2, 3, 0);
    /* what is cut into its face, following the opening up each side and round the arch: a gilt line near the edge, a
       band of script, a second line outside it. The opening's edge is stepped (each block's foot is set at its middle),
       so a piece is laid only where the block behind it stands below it. */
    const foot = (x) => { const kk = Math.max(0, Math.min(n - 1, Math.floor((x + span) / w))), m = Math.abs(-span + (kk + 0.5) * w); return m < a ? gy + sp + Math.sqrt(Math.max(4 * a * a - (m + a) ** 2, 0)) : gy - 4; };
    for (const [r0, r1, surf] of [[1.15, 1.3, SURF.gilt], [1.7, 3.0, SURF.etched], [3.4, 3.52, SURF.gilt]]) carve(GW, gx, gy + 1.5, gy + sp, a, z1 + 0.06, r0, r1, surf, foot);
  }
  // the back wall, and the slit that is the door
  const zb = gz - 30, a4 = as[4] + 0.4, n = 14, w = a4 * 2 / n;
  for (let k = 0; k < n; k++) { const x0 = -a4 + k * w, xm = Math.abs(x0 + w / 2), yb = xm < 2.0 ? gy + 24 : gy - 4; M.ink(k % 2 ? 0x6c6e65 : 0x676960, SURF.carved, 0.1).box(gx + x0 + w / 2, (yb + TOP) / 2, zb - 3, w / 2, (TOP - yb) / 2, 3, 0, 0.5, 1); }
  M.ink(0x000000, 0, 0).box(gx, gy + 12, zb - 3.4, 2.1, 12.2, 2.5, 0, 1);
  /* the back wall: script up both sides of the slit between two gilt lines, a ring of script over it (the art's round
     sigil), and a column of script from the ring to the arch */
  const zf = zb + 0.07, rect = (x0, x1, y0, y1, surf) => cutInk(GW, surf).quad([gx + x0, y0, zf], [gx + x1, y0, zf], [gx + x1, y1, zf], [gx + x0, y1, zf]);
  for (const sx of [-1, 1]) { const e = (u) => sx * u, lo = (p, q) => [Math.min(e(p), e(q)), Math.max(e(p), e(q))];
    rect(...lo(1.5, 1.62), gy + 0.6, gy + 24.4, SURF.gilt); rect(...lo(2.0, 3.3), gy + 0.6, gy + 24.4, SURF.etched); rect(...lo(3.7, 3.82), gy + 0.6, gy + 24.4, SURF.gilt); }
  rect(-1.62, 1.62, gy + 24.4, gy + 24.52, SURF.gilt);
  const SY = gy + 31, ring = (r0, r1, surf, seg = 40) => { cutInk(GW, surf); for (let j = 0; j < seg; j++) { const t0 = j / seg * TAU, t1 = (j + 1) / seg * TAU, P = (r, t) => [gx + Math.cos(t) * r, SY + Math.sin(t) * r, zf + 0.01];
    GW.quad(P(r0, t0), P(r1, t0), P(r1, t1), P(r0, t1)); } };
  ring(4.6, 4.75, SURF.gilt); ring(3.35, 4.35, SURF.etched); ring(2.95, 3.08, SURF.gilt); ring(0.8, 2.3, SURF.etched, 32); ring(0.55, 0.66, SURF.gilt, 20); ring(0.1, 0.26, SURF.gilt, 12);
  rect(-0.65, 0.65, SY + 4.9, gy + 43, SURF.etched); rect(-1.0, -0.88, SY + 4.9, gy + 43, SURF.gilt); rect(0.88, 1.0, SY + 4.9, gy + 43, SURF.gilt);
  Z.box(gx, zb - 3, a4 + 1, 3.2, 0);
  /* and its top, from the front back to the cliff behind (Session 4085): the front was stone with nothing laid over it, and behind the last step two pits a hundred metres deep that a glider could drop into and not come out of */
  M.ink(0x5c5f58, SURF.slab, 0.1).box(gx, TOP - 0.6, (gz - 0.3 + zb - 18) / 2, 41, 0.5, (30 + 18 - 0.3) / 2, 0, 0.8); Z.box(gx, (gz - 0.3 + zb - 18) / 2, 41, (30 + 18 - 0.3) / 2, 0, TOP - 1.1, TOP - 0.1);
  // the paved approach, in slabs the height of a man's knee
  M.ink(0x75736b, SURF.slab, 0.1).box(gx, gy - 0.45, gz - 7.25, 12, 0.5, 23.25, 0, 0.8).box(gx, gy - 0.6, gz + 20, 14, 0.5, 4.5, 0, 0.8);
  Z.floor(gx, gz - 7.25, 12, 23.25, 0, gy + 0.05);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const x = gx + sx * (7 + i * 0.2), z = gz - 4 - i * 9; M.ink(0x6e7067, SURF.carved, 0.1).box(x, gy + 1.6, z, 0.7, 1.7, 0.7).drum(x, gy + 3.3, z, 0.5, 0.75, 0.5, 8, false); M.ink(0xff8a30, SURF.ember, 0).drum(x, gy + 3.78, z, 0.66, 0.66, 0.03, 8, true); out.fires.push({ x, y: gy + 4.0, z, r: 1.2, amber: true }); Z.box(x, z, 0.75, 0.75, 0); }
  out.spots.push({ id: 'door', x: gx, z: zb + 2.4, r: 3.4, label: 'Enter the North Door', act: 'enter' });
  scene.add(M.mesh('gate')); scene.add(glowMesh(GW, 'gate:glow'));
}

/* The wolves' den (backlog 3.6; Session 3321), after OG-121's limestone caves: a hump of pale rock in the Greywood behind
   where the pack lies, a dark mouth in its south face, a passage and a chamber with a low back (`DEN` in world/layout.js).
   Both skins are swept along the den's middle line: the cave's own, facing in, and the hump's, facing out, joined at the
   mouth by the face round it. The floor is the land's, bare earth in the masks, with a skin of earth laid on it that darkens
   as the daylight from the mouth gives out, as the walls do. Bones in the mouth and before it, the pack's bed of bracken
   at the back and a few drips of stone from the chamber's roof; the den's chest at the back of the chamber */
function* denSteps(scene) {
  const M = new Mesher(91), R = rng('den'), L = denLine(), n = L.length, END = L[n - 1].s, A = 18;
  /* what is heard in it (world/under.js; Session 3404, second follow-up): a cave, from the mouth's ring in, on its own
     floor and under its own roof. The open air is gone three metres down the passage; before the mouth and on the hump
     overhead you are in the open */
  yield; { const xs = L.map((q) => q.x), zs = L.map((q) => q.z), m = 6;
    under({ id: 'den', zone: 'vale', kind: 'cave', size: END, box: [Math.min(...xs) - m, Math.max(...xs) + m, Math.min(...zs) - m, Math.max(...zs) + m],
      at(x, y, z) {
        let q = null, bd = 1e9; for (const c of L) { const d = Math.hypot(x - c.x, z - c.z); if (d < bd) { bd = d; q = c; } }
        if (bd > q.w * 1.05 || (q === L[0] && (x - q.x) * q.tx + (z - q.z) * q.tz < 0) || y > Land.heightAt(q.x, q.z) + q.h + 0.3) return null;
        const t = Math.min(1, q.s / 3); return { k: t * t * (3 - 2 * t) };
      } }); }
  const nz = (x, y, z, f, sd) => fbm(x * f + y * 0.37 * f, z * f - y * 0.41 * f, 3, sd);
  /* how much of the day reaches a point so far in: full at the mouth, a fifth in the chamber */
  const day = (s) => 0.27 + 0.73 * Math.exp(-s / 3.6);
  /* the stone's tone, smooth across faces: a corner's own, from the noise where it stands */
  const tone = (p) => 0.86 + 0.2 * nz(p[0], p[1], p[2], 0.25, 31) + 0.08 * nz(p[0], p[1], p[2], 1.3, 37);
  /* a point of a ring: j of A round the arch from the right foot (0) to the left (A); `out` the hump's skin */
  const at = (q, j, out) => {
    const th = (j / A) * Math.PI, c = Math.cos(th), sn = Math.sin(th), fy = H(q.x, q.z);
    const w = out ? q.w + DEN.thick + 1.4 * nz(q.x, 0, q.z, 0.08, 7) : q.w, h = out ? q.h + 1.5 + 1.4 * Math.max(0, nz(q.x, 3, q.z, 0.1, 9)) : q.h;
    let X = w * Math.sign(c) * Math.pow(Math.abs(c), out ? 0.7 : 0.42), Y = h * sn;
    /* outside, the limestone lies in beds about a metre thick, each leaning out a little toward its top and stepping back
       at the next, as such rock weathers; and lumps over that */
    const r = Math.max(1.5, Math.hypot(X, Y)), bed = out ? (((fy + Y) / 1.05 + 0.35 * nz(q.x, 0, q.z, 0.2, 5)) % 1 + 1) % 1 : 0;
    const off = out ? 0.9 * nz(q.x + X * 0.3, Y, q.z, 0.3, 11) + 0.4 * nz(q.x, Y, q.z, 0.9, 13) + 0.42 * (bed - 0.5) * Math.min(1, Y / 1.2) : (q.s < 1.5 ? 0.36 : 0.26) * nz(q.x + X * 0.2, Y, q.z, 0.7, 17);
    X *= 1 + off / r; Y *= 1 + off / r;
    /* the face round the mouth leans back as it rises */
    const lean = out && q.s < 2 ? (2 - q.s) * 0.9 * Math.max(0, Y / h) : 0;
    const x = q.x - q.tz * X + q.tx * lean, z = q.z + q.tx * X + q.tz * lean;
    const y = (j === 0 || j === A) ? H(x, z) - (out ? 1.2 : 0.35) : fy + Y;
    return [x, y, z, sn];
  };
  /* a face of four corners turned to look toward (or away from) a point */
  const face = (a, b, c, d, ref, toward, k = [1, 1, 1, 1]) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    const dot = nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz);
    if ((dot > 0) === toward) M.quad(a, b, c, d, k[0], k[1], k[2], k[3]); else M.quad(a, d, c, b, k[0], k[3], k[2], k[1]);
  };
  const IN = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j, false)); return o; });
  const OUT = L.map((q) => { const o = []; for (let j = 0; j <= A; j++) o.push(at(q, j, true)); return o; });
  const mid = (q, f = 0.45) => [q.x, H(q.x, q.z) + q.h * f, q.z];
  const damp = [0x8a8376, 0x857e70, 0x736d61, 0x8b8476], pale = [0x8e887a, 0x979081, 0x857f71, 0x9d9686, 0x7f7a6d], moss = [0x737a52, 0x6b744a, 0x7d8358], turf = [0x435b26, 0x4c6429];
  // the cave's skin, facing in, darker the deeper it goes
  yield; for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) { yield;
    const a = IN[i][j], b = IN[i + 1][j], c = IN[i + 1][j + 1], d = IN[i][j + 1], ki = day(L[i].s), kj = day(L[i + 1].s), low = (jj) => (jj === 0 || jj === A ? 0.7 : 1);
    M.ink(damp[0], SURF.plaster, 0.04); face(a, b, c, d, mid(L[i]), true, [ki * low(j) * tone(a), kj * low(j) * tone(b), kj * low(j + 1) * tone(c), ki * low(j + 1) * tone(d)]);
  }
  // its back, closed round a point a little beyond the last ring
  yield; { const q = L[n - 1], k = day(q.s), back = [q.x + q.tx * 1.3, H(q.x, q.z) + q.h * 0.42, q.z + q.tz * 1.3];
    for (let j = 0; j < A; j++) { M.ink(damp[0], SURF.plaster, 0.04); const a = IN[n - 1][j], b = IN[n - 1][j + 1]; face(a, b, back, back, mid(q), true, [k * tone(a), k * tone(b), k * 0.8, k * 0.8]); }
    face(IN[n - 1][A], IN[n - 1][0], back, back, mid(q), true, [k * 0.7, k * 0.7, k * 0.8, k * 0.8]); }
  // the hump's skin, facing out: turf over its top where it lies flat enough to hold soil, moss at the turf's edge, and
  // bare rock on the flanks and the face, each corner its own colour so that they run into each other
  const RGB = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, ROCK = RGB(pale[0]), MOSS = RGB(moss[0]), TURF = RGB(turf[0]);
  const skin = (p) => {
    const t = Math.min(1, Math.max(0, (p[3] - 0.8 + 0.12 * nz(p[0], p[1], p[2], 0.2, 23)) / 0.1)), m = Math.min(1, Math.max(0, (p[3] - 0.66 + 0.1 * nz(p[0], p[1], p[2], 0.5, 41)) / 0.12));
    const k = tone(p), c = ROCK.map((v, i) => v + (MOSS[i] - v) * m * 0.8);
    return c.map((v, i) => (v + (TURF[i] - v) * t) * (k + (1 - k) * t * 0.5));
  };
  const faceRGB = (a, b, c, d, ref) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx, mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, mz = (a[2] + c[2]) / 2;
    M.surf = SURF.plaster;
    if (nx * (ref[0] - mx) + ny * (ref[1] - my) + nzz * (ref[2] - mz) < 0) M.quadRGB(a, b, c, d, skin(a), skin(b), skin(c), skin(d)); else M.quadRGB(a, d, c, b, skin(a), skin(d), skin(c), skin(b));
  };
  yield; for (let i = 0; i < n - 1; i++) for (let j = 0; j < A; j++) faceRGB(OUT[i][j], OUT[i + 1][j], OUT[i + 1][j + 1], OUT[i][j + 1], mid(L[i], 0.2));
  // the hump's far end, rounded down to the ground
  yield; { const q = L[n - 1], back = [q.x + q.tx * (DEN.thick + 3.5), H(q.x + q.tx * (DEN.thick + 3.5), q.z + q.tz * (DEN.thick + 3.5)) + 0.4, q.z + q.tz * (DEN.thick + 3.5)];
    back.push(0.3); for (let j = 0; j < A; j++) faceRGB(OUT[n - 1][j], OUT[n - 1][j + 1], back, back, mid(q, 0.2)); faceRGB(OUT[n - 1][A], OUT[n - 1][0], back, back, mid(q, 0.2)); }
  // the face round the mouth, in three bands from the cave's rim to the hump's, each a little proud or tucked
  yield; { const q = L[0], ref = [q.x - q.tx * 6, H(q.x, q.z) + 1, q.z - q.tz * 6], B = 3;
    const ring = (u) => IN[0].map((a, j) => { const b = OUT[0][j], m = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], d = u > 0 && u < 1 ? 0.45 * nz(m[0], m[1], m[2], 0.8, 29) : 0; return [m[0] - q.tx * d, m[1], m[2] - q.tz * d]; });
    const rings = []; for (let b = 0; b <= B; b++) rings.push(ring(b / B));
    for (let b = 0; b < B; b++) for (let j = 0; j < A; j++) { M.ink(pale[0], SURF.plaster, 0.04); const v = [rings[b][j], rings[b][j + 1], rings[b + 1][j + 1], rings[b + 1][j]], e = b ? 1 : 0.75; face(v[0], v[1], v[2], v[3], ref, true, [e * tone(v[0]), e * tone(v[1]), tone(v[2]), tone(v[3])]); } }
  /* blocks fallen from the beds, about the hump's foot and by the mouth, and scree */
  yield; for (let i = 0; i < 14; i++) { yield;
    const q = L[Math.floor(R.range(0, n - 1))], sd = R.chance(0.5) ? 1 : -1, X = sd * (q.w + DEN.thick + R.range(0.6, 2.6)), x = q.x - q.tz * X, z = q.z + q.tx * X, y = H(x, z);
    const w = R.range(0.5, 1.2), d = R.range(0.4, 0.9), hh = R.range(0.22, 0.5);
    M.at(x, y, z, R.range(0, 3.14)).ink(R.pick(pale), SURF.plaster, 0.15).box(0, hh - 0.3, 0, w, hh, d, 0, 0.8).box(R.range(-0.15, 0.15), hh * 2 - 0.3 + 0.06, R.range(-0.15, 0.15), w * 0.82, 0.07, d * 0.82, 0, 1);
    if (R.chance(0.5)) M.ink(R.pick(moss), SURF.plaster, 0.15).box(R.range(-0.2, 0.2), hh * 2 - 0.3 + 0.14, R.range(-0.2, 0.2), w * 0.5, 0.012, d * 0.5);
    Z.circle(x, z, Math.min(w, d) * 0.9 + 0.1, -1e9, y + hh * 2 - 0.2);
  }
  yield; for (let i = 0; i < 70; i++) { yield;
    const q = L[Math.floor(R.range(0, n - 1))], sd = R.chance(0.5) ? 1 : -1, X = sd * (q.w + DEN.thick + R.range(0.2, 3.5)), x = q.x - q.tz * X, z = q.z + q.tx * X, y = H(x, z), e = R.range(0.06, 0.22);
    M.at(x, y, z, R.range(0, 3.14)).ink(R.pick(pale), SURF.plaster, 0.2).box(0, e * 0.4, 0, e * R.range(1, 1.8), e, e * R.range(0.8, 1.4), R.range(-0.3, 0.3), 0.8);
  }
  M.at(0, 0, 0, 0);
  /* the floor: a skin of earth on the land, darker the deeper; out under the walls' lumpy foot and on under the back, which
     closes beyond the last ring (Session 3322: the land showed there, first as grass and then, the grass gone, as a pale
     strip of daylit dirt) */
  const FL = [0x4a3e30, 0x524435, 0x453a2d, 0x56493a], Lf = [...L, { ...L[n - 1], x: L[n - 1].x + L[n - 1].tx * 1.6, z: L[n - 1].z + L[n - 1].tz * 1.6, s: END + 1.6 }];
  yield; for (let i = 0; i < n; i++) { yield;
    const p = Lf[i], q = Lf[i + 1], ki = day(p.s), kj = day(q.s), m = 6;
    for (let u = 0; u < m; u++) {
      const P = (o, t) => { const X = o.w * 1.2 * (t * 2 - 1), x = o.x - o.tz * X, z = o.z + o.tx * X; return [x, H(x, z) + 0.04, z]; };
      const a = P(p, u / m), b = P(p, (u + 1) / m), c = P(q, (u + 1) / m), d = P(q, u / m);
      M.ink(R.pick(FL), SURF.plain, 0.12); face(a, b, c, d, [a[0], a[1] + 5, a[2]], true, [ki, ki, kj, kj]);
    }
  }
  // what stops a body: the rock either side, from the cave's wall at head height out to the hump's skin; the roof; the back
  yield; for (let i = 0; i < n - 1; i += 2) { yield;
    const p = L[i], q = L[Math.min(n - 1, i + 2)], mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, tx = (q.x - p.x) / l, tz = (q.z - p.z) / l, len = l / 2 + 0.15, yaw = Math.atan2(tx, tz);
    const wi = Math.min(p.w, q.w) * 0.84, wo = Math.max(p.w, q.w) + DEN.thick + 0.4, fy = H(mx, mz), hh = Math.min(p.h, q.h);
    for (const sd of [-1, 1]) { const off = sd * (wi + wo) / 2; Z.box(mx - tz * off, mz + tx * off, (wo - wi) / 2, len, yaw); }
    Z.box(mx, mz, wi, len, yaw, fy + hh * 0.9, 1e9);
    /* and for the camera alone, which rides over the shoulder: the rock nearer in, from a body's chest up, and the roof
       lower, so that it never looks out through the cave's skin from inside it. None of it may hold the head of one standing
       anywhere on the floor, or the arm, which grows only from a clear shoulder, stays at its shortest for good (Session
       3322: walked straight in, the camera came to half a metre at the chest and never let out). So it comes in two:
       beside the head, a band that begins just outside where a body's middle can go (its wall less its radius); and from
       above any head on that side of the floor, which slopes, the band nearer in. The roof likewise clears every head */
    const gr = (X) => H(mx - tz * X, mz + tx * X), hi = (a, b) => { let m = -1e9; for (let k = 0; k <= 4; k++) m = Math.max(m, gr(a + (b - a) * k / 4)); return m; };
    for (const sd of [-1, 1]) {
      const lo = wi - 0.15, off = sd * (lo + wo) / 2; Z.box(mx - tz * off, mz + tx * off, (wo - lo) / 2, len, yaw, gr(sd * lo) + 1.2, 1e9).cam = true;
      const ci = Math.min(p.w, q.w) * 0.6, o2 = sd * (ci + lo) / 2; Z.box(mx - tz * o2, mz + tx * o2, (lo - ci) / 2, len, yaw, hi(sd * ci, sd * lo) + 2.0, 1e9).cam = true;
    }
    Z.box(mx, mz, wi, len, yaw, Math.max(fy + hh * 0.8, hi(-wi, wi) + 2.0), 1e9).cam = true;
  }
  yield; { const q = L[n - 1]; Z.box(q.x + q.tx * 1.2, q.z + q.tz * 1.2, q.w + 0.5, 0.8, Math.atan2(q.tx, q.tz)); }
  // the pack's bed of bracken and moss at the back, bones in the mouth and out before it, stone dripping from the roof
  const ch = L.find((q) => q.s > END - 6);
  yield; { for (let i = 0; i < 120; i++) { const r = Math.sqrt(R()) * 2.3, a = R.range(0, 6.283), x = ch.x + Math.cos(a) * r * 1.25, z = ch.z + Math.sin(a) * r * 0.85, y = H(x, z) + 0.05 + (2.3 - r) * 0.06 + R.range(0, 0.06);
      M.at(x, y, z, R.range(0, 3.14)).ink(R.pick([0x5e4a2a, 0x6e5630, 0x4e4024, 0x58542c]), SURF.thatch, 0.25).box(0, 0, 0, R.range(0.25, 0.5), 0.018, R.range(0.025, 0.06), R.range(-0.4, 0.4), 0.8); } }
  yield; for (let i = 0; i < 26; i++) { yield;
    const q = i < 16 ? L[Math.floor(R.range(0, n - 1))] : { x: SITES.den.x + R.range(-4, 6), z: SITES.den.z + R.range(-19, -10), w: 1, s: 0 }, X = R.range(-0.8, 0.8) * q.w, x = q.x - (q.tz || 0) * X, z = q.z + (q.tx || 0) * X, y = H(x, z) + 0.05, k = day(q.s);
    M.at(x, y, z, R.range(0, 3)).ink(0xd8d0bc, 0, 0.1).box(0, 0.04, 0, R.range(0.15, 0.4), 0.035, 0.035, 0, k).box(0.1, 0.05, 0.1, 0.05, 0.05, R.range(0.1, 0.25), 0, k);
  }
  yield; { const sk = L.find((q) => q.s > 4), x = sk.x + 0.5, z = sk.z, y = H(x, z); M.at(x, y, z, 0.6).ink(0xcfc6b0, 0, 0.08).box(0, 0.12, 0, 0.11, 0.1, 0.16, 0, 0.6).box(0, 0.07, -0.19, 0.06, 0.05, 0.09, 0, 0.6).box(0.12, 0.06, 0.18, 0.025, 0.06, 0.12, 0.3).box(-0.12, 0.06, 0.18, 0.025, 0.06, 0.12, -0.3); }
  M.at(0, 0, 0, 0);
  yield; for (let i = 0; i < 9; i++) { const q = L[Math.floor(R.range(n * 0.45, n - 2))], X = R.range(-0.6, 0.6) * q.w, x = q.x - q.tz * X, z = q.z + q.tx * X, top = H(q.x, q.z) + q.h * Math.sqrt(1 - Math.pow(Math.abs(X / q.w), 2.4)) * 0.96, l = R.range(0.25, 0.8);
    M.ink(R.pick(damp), SURF.plaster, 0.1).drum(x, top - l, z, 0.01, R.range(0.07, 0.16), l + 0.15, 6, false, day(q.s) * 0.8); }
  yield; scene.add(yield* M.meshSteps('den'));
  const q = L[n - 3]; out.chests.push({ id: 'den', x: q.x + q.tz * 1.12, z: q.z - q.tx * 1.12, yaw: Math.atan2(q.tx, q.tz), reach: 2 });   /* its front to the way in (Session 3413: it was turned to the rock at the den's end) */
}

// An Dearg comes off the north wall in two leaps (Session 3221, after OG-099's Riverlands): a thin sheet laid down the rock and
// four strands over it, each its own width, wandering and breaking as it falls; foam where each leap lands, and spray.
// One mesh: a strand is a ribbon of three columns, and the two pools of foam are discs draped on the water and the ledge.
// aSteep carries the strand (its whole part over four: 0 the sheet, 1 to 4 the strands, 9 the foam) and the slope beside it.
function falls(scene) {
  const x0 = Land.PLACES.falls.x, R = rng('falls'), pos = [], uv = [], steep = [], kick = [], idx = [];
  const width = (z) => z < -466 ? 2.4 + (z + 483) * 0.13 : z < -441 ? 4.2 : 3.4 + (z + 441) * 0.17;
  for (let k = 0; k < 6; k++) {
    const sheet = k === 0, off = sheet ? 0 : (k - 3) / 2 + R.range(-0.1, 0.1), hw = sheet ? 1.0 : R.range(0.2, 0.32), ph = R.range(0, 6.28), lift = sheet ? 0 : R.range(0.15, 0.55), v0 = R.range(0, 400);
    let run = 0, py = null, n = 0, psl = 0;
    for (let z = -483; z <= -420.5; z += 1, n++) {
      const w = width(z), cx = x0 + off * w * 0.55 + (sheet ? 0 : Math.sin(z * 0.11 + ph) * 0.45 + Math.sin(z * 0.37 + ph * 3) * 0.2), half = hw * w * (sheet ? 1 : 0.7 + 0.45 * Math.sin(z * 0.17 + ph * 2) ** 2);
      const h = Math.max(H(cx - half, z), H(cx, z), H(cx + half, z)), sl = Math.min(Math.abs(H(cx, z - 1.2) - H(cx, z + 1.2)) / 2.4, 4);
      const y = Math.max(h, 0) + 0.35 + lift + sl * (sheet ? 0.5 : 0.75);
      if (py !== null) run += Math.hypot(1, y - py); py = y;
      pos.push(cx - half, y, z, cx, y + 0.05, z, cx + half, y, z); uv.push(k, run + v0, k + 0.5, run + v0, k + 1, run + v0);
      const st = Math.min(sl / 1.6, 1) * 0.999 + k * 4, kc = n ? Math.min(Math.abs(sl - psl) * 0.9, 1) : 0; psl = sl; steep.push(st, st, st); kick.push(kc, kc, kc);
      if (n > 0) { const b0 = pos.length / 3 - 3, a = b0 - 3, b = b0; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2); }
    }
  }
  // the foam: a disc draped on what it lies on, wider out from the fall than across it
  const foam = (cx, cz, rx, rz, up) => {
    const c = pos.length / 3, RINGS = 6, SEG = 24; pos.push(cx, Math.max(H(cx, cz), 0) + up, cz); uv.push(0, 0); steep.push(36); kick.push(0);
    for (let i = 1; i <= RINGS; i++) for (let j = 0; j <= SEG; j++) {
      const a = j / SEG * Math.PI * 2, r = i / RINGS, x = cx + Math.sin(a) * rx * r, z = cz + Math.cos(a) * rz * r * (Math.cos(a) > 0 ? 1 : 0.55);
      pos.push(x, Math.max(H(x, z), 0) + up, z); uv.push(j / SEG * 3, r); steep.push(36); kick.push(0);
      if (j > 0) { const p = c + 1 + (i - 1) * (SEG + 1) + j; if (i === 1) idx.push(c, p - 1, p); else { const q = p - (SEG + 1); idx.push(q - 1, p - 1, p, q - 1, p, q); } }
    }
  };
  foam(x0, -419.5, 8.5, 9, 0.06); foam(x0, -457.5, 4.2, 4.5, 0.12);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aSteep', new THREE.Float32BufferAttribute(steep, 1)); geo.setAttribute('aKick', new THREE.Float32BufferAttribute(kick, 1)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = fallsMaterial();
  const m = new THREE.Mesh(geo, mat); m.name = 'falls'; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.matrixAutoUpdate = false;
  scene.add(m);
  // spray: thick where each leap lands, and a little off the face part way down the high one
  for (const q of [[0, -422, 3, 2.2], [-3, -423.5, 2, 1.7], [3, -423.5, 2, 1.7], [0, -418, 1.5, 2.4], [0, -459.5, 2, 1.5], [0, -470, 1, 1.1]])
    out.smokes.push({ x: x0 + q[0], y: Math.max(H(x0 + q[0], q[1]), 0) + 0.6, z: q[1], k: q[2], s: q[3], mist: true });
}

/* The rockfall across the track at the falls (Session 3289; the track is `Land.TRACK`). Where the face has come down on
   the second leg, two blocks lie jammed across it, each 1.6 m over the last and two metres deep: a jump and a pull, twice,
   and the track goes on from the top of the second. Each block is a few stones drawn as one, its top level and ground
   (a floor), its sides solid; loose stones lie before it. The ledge it leads to keeps a chest, by the high fall's pool */
export const ROCKFALL = { w: 3.2, deep: 2, rise: 1.6, ledge: { x: -126.5, z: -452.5, yaw: -Math.PI / 2 }, cairns: [[-55, -445.2], [-86, -446.6], [-113, -448.2]] };
/* a boulder (Session 3310): a twice-cut icosahedron stretched to half sizes hx, hy, hz about (cx, cy, cz) in the mesher's
   frame and turned by yaw, each corner pushed in or out by a few waves of its own so the stone is broken, not round;
   cut level at `top` (a floor stood on) if one is given; darker toward its foot */
const ICO = (() => { const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position.array, v = []; for (let i = 0; i < a.length; i += 3) v.push([a[i], a[i + 1], a[i + 2]]); g.dispose(); return v; })();
function boulder(M, R, cx, cy, cz, hx, hy, hz, yaw, top, col) {
  const p = [R.range(0, 6.28), R.range(0, 6.28), R.range(0, 6.28)], c = Math.cos(yaw), sn = Math.sin(yaw);
  const P = ([x, y, z]) => {
    const k = 1 + 0.16 * Math.sin(x * 3.1 + p[0]) * Math.sin(y * 2.7 + p[1]) + 0.12 * Math.sin(z * 3.7 + p[2] + x * 1.3) + 0.06 * Math.sin((x + y + z) * 6.1 + p[0]);
    const lx = x * hx * k, lz = z * hz * k; let ly = cy + y * hy * k; if (top !== null && ly > top) ly = top;
    return [cx + lx * c + lz * sn, ly, cz - lx * sn + lz * c];
  };
  const sh = (y) => 0.8 + 0.2 * (y + 1) / 2;
  M.ink(col, SURF.plaster, 0.14);
  for (let i = 0; i < ICO.length; i += 3) M.tri(P(ICO[i]), P(ICO[i + 1]), P(ICO[i + 2]), sh(ICO[i][1]), sh(ICO[i + 1][1]), sh(ICO[i + 2][1]));
}
function rockfall(scene) {
  const T = Land.TRACK, st = T.step, [a, b] = [T.pts[st.leg], T.pts[st.leg + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, yaw = Math.atan2(-uz, ux), y0 = Land.trackY(st.leg, st.at), R = rng('rockfall');
  const M = new Mesher(89), P = (s, d) => [a[0] + ux * s + uz * d, a[1] + uz * s - ux * d];   /* d: metres across, + to the face (north) */
  const greys = [0x9d998e, 0x8f8b80, 0xa6a196, 0x86827a];   /* the wall's own rock, not dressed stone: no courses */
  for (let k = 0; k < 2; k++) {
    const s = st.at + ROCKFALL.deep * (k + 0.5), top = y0 + ROCKFALL.rise * (k + 1), [x, z] = P(s, 0), foot = Land.trackY(st.leg, s - ROCKFALL.deep / 2) - 0.6;
    /* three stones side by side across the track, their tops within a hand of the block's, their faces a little proud.
       Since Session 3310 each is a boulder, broken and rounded, its top cut level where you stand (they were boxes) */
    M.at(x, 0, z, yaw);
    for (let j = 0; j < 3; j++) {
      const c = (j - 1) * ROCKFALL.w * 2 / 3, hw = ROCKFALL.w / 3 + R.range(0.15, 0.35), hd = ROCKFALL.deep / 2 + R.range(0.12, 0.3), lift = j === 1 ? 0 : R.range(-0.12, 0.02), t = top + lift;
      boulder(M, R, R.range(-0.1, 0.1), (t + foot) / 2, -c, hd * 1.12, (t - foot) / 2 * 1.3, hw * 1.12, R.range(-0.25, 0.25), t, R.pick(greys));
      /* a lesser stone wedged against its face, and moss on its top */
      const sh = (top - foot) * R.range(0.22, 0.32);
      boulder(M, R, -hd - R.range(0.1, 0.3), foot + (top - foot) * R.range(0.25, 0.45), -c + R.range(-0.4, 0.4), R.range(0.3, 0.45), sh, R.range(0.35, 0.6), R.range(-0.5, 0.5), null, R.pick(greys));
      M.ink(0x6f7d4a, SURF.plaster, 0.2).box(R.range(-0.3, 0.3), t + 0.015, -c + R.range(-0.3, 0.3), hd * R.range(0.3, 0.5), 0.02, hw * R.range(0.3, 0.5), R.range(-0.4, 0.4));
    }
    Z.floor(x, z, ROCKFALL.deep / 2, ROCKFALL.w, yaw, top); Z.box(x, z, ROCKFALL.deep / 2, ROCKFALL.w, yaw, foot - 1, top);
  }
  /* loose stones on the track before it and under its outer edge, kicked down off the pile */
  for (let i = 0; i < 9; i++) {
    const s = st.at - R.range(0.4, 3.5), d = R.range(-2.6, 2.2), [x, z] = P(s, d), r = R.range(0.12, 0.3), y = Land.trackY(st.leg, s);
    M.at(x, y, z, R.range(0, 6.28)); boulder(M, R, 0, r * 0.35, 0, r * 1.2, r * 0.7, r, 0, null, R.pick(greys));
  }
  /* scree (Session 3310): stones come off the face and lie half sunk where the bank meets the track, and a few at the
     outer lip, so neither edge is a ruled line. Drawn only: none is in the way of the track's middle */
  for (let i = 0; i < T.pts.length - 1; i++) {
    if (T.open.includes(i)) continue;
    const [a, b] = [T.pts[i], T.pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    let nx = uz, nz = -ux; if (nz > 0) { nx = -nx; nz = -nz; }
    for (let k = 0, n = Math.round(L * 0.9); k < n; k++) {
      const s = R.range(1, L - 1);
      if (i === st.leg && s > st.at - 1.5 && s < st.at + st.len + 0.5) continue;
      const w = Land.trackWide(i, s, L), m = Land.trackBend(i, s, L), outer = R.chance(0.25), d = m + (outer ? -(w + R.range(-0.2, 0.3)) : w + R.range(-0.1, 0.35));
      /* seated on the lowest ground under it, so it never hangs off the slope */
      const x = a[0] + ux * s + nx * d, z = a[1] + uz * s + nz * d, r = outer ? R.range(0.12, 0.3) : R.range(0.15, 0.5);
      const y = Math.min(Land.heightAt(x, z), Land.heightAt(x + r, z), Land.heightAt(x - r, z), Land.heightAt(x, z + r), Land.heightAt(x, z - r)) - 0.05;
      M.at(x, y, z, R.range(0, 6.28)); boulder(M, R, 0, r * 0.25, 0, r * R.range(1, 1.5), r * 0.75, r, 0, null, R.pick(greys));
    }
  }
  /* cairns (Session 3296): at the track's top, where it turns back west, and along the tier to the pool, so that the way
     on is seen from the end of the climb. Each is flat stones of the wall's grey piled smaller to the top, about 1.3 m */
  for (const [cx, cz] of ROCKFALL.cairns) {
    const y = Land.heightAt(cx, cz) - 0.08; let h = 0, r = 0.5;
    M.at(cx, y, cz, R.range(0, 6.28));
    for (let i = 0; i < 6; i++) {
      const t = r * R.range(0.38, 0.5);
      M.ink(R.pick(greys), SURF.plaster, 0.16).box(R.range(-0.05, 0.05) * r, h + t, R.range(-0.05, 0.05) * r, r * R.range(0.9, 1.1), t, r * R.range(0.75, 0.95), R.range(-0.6, 0.6));
      h += t * 1.85; r *= 0.8;
    }
    M.ink(0x6f7d4a, SURF.plaster, 0.2).box(0.1, 0.05, 0.12, 0.3, 0.05, 0.22, 0.4);
    Z.circle(cx, cz, 0.5, y - 1, y + h);
  }
  scene.add(M.mesh('rockfall'));
  out.chests.push({ id: 'ledge', ...ROCKFALL.ledge, reach: 2 });
}

/* The tor on the crypt hill (Session 3290; the plan's 2.7, "routes at the crypt hill that pay"). The hill's crown is
   broad grass ringed by trees, and from it you saw the trees. South of the crypt, on the crown, the hill's granite comes
   through: a tor of weathered slabs stacked like pillows, a core and five lesser stacks round it on its north, east and
   south. Each stack is 1.7 m over the last (a jump and a pull, the pull of 3249), so the way up winds round it clockwise
   from the side that faces the crypt; the core's top, 9.8 m over the grass, looks over the crown's trees to the whole
   vale and the gate, and down the far side to the southern hills. A chest lies in the hollow of its top, more than
   2.1 m from anywhere lower that a body can stand, so it is offered only up there. Each stack's top is a floor and its
   sides are solid; boulders fallen off it lie round its foot. `at` is the tor's centre and `yaw` its turn; each stack is
   [x, z (local: + east, + south), half width, half depth, top over `at`'s ground]. First guesses, all of them. The
   shape and where each tor stands are `TOR_SHAPE` and `TORS` in world/layout.js since Session 3302, which dotted four
   more about the vale; `TOR` is still the first */
export const TOR = { at: { x: TORS[0].x, z: TORS[0].z }, yaw: TORS[0].yaw, ...torParts(TORS[0]) };
function tor(scene, T) {
  const at = { x: T.x, z: T.z }, yaw = T.yaw, gy = T.foot ? H(...torFoot(T).at) : H(at.x, at.z), R = rng(T.id), M = new Mesher(T.seed), { stacks, core, m } = torParts(T);
  const W = (lx, lz) => torWorld(T, lx, lz);
  const greys = [0x8e887a, 0x979081, 0x857f71, 0x9d9686, 0x7f7a6d];   /* granite, warmer than the north wall's grey */
  const foot = (lx, lz, hx, hz) => { let m = 1e9; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) { const [x, z] = W(lx + a * hx, lz + b * hz); m = Math.min(m, H(x, z)); } return m - gy - 0.6; };
  /* one weathered block between b and y: a body with its edges taken off, a thinner slab inset over and under it, so
     each joint reads as a groove and each block as a pillow */
  const block = (lx, lz, w, d, b, y, tw, col) => {
    const e = Math.min(0.16, (y - b) * 0.2);
    M.ink(col, SURF.plaster, 0.2).box(lx, (y + b) / 2, lz, w, (y - b) / 2 - e, d, tw);
    M.ink(col, SURF.plaster, 0.2).box(lx, y - e / 2, lz, w - e, e / 2, d - e, tw).box(lx, b + e / 2, lz, w - e, e / 2, d - e, tw);
  };
  /* one stack: blocks from its foot to its top, the top one 0.7 to 1 m thick and exactly the floor, those under it thicker,
     each a little proud or tucked and turned, the lowest spreading a little into the hill */
  const stack = ([lx, lz, hx, hz, top], last) => {
    const f = foot(lx, lz, hx, hz); let y = top; M.at(at.x, gy, at.z, yaw);
    for (let k = 0; y > f; k++) {
      const t = k === 0 ? R.range(0.7, 1.0) : R.range(0.8, 1.7), b = y - t < f + 0.5 ? f : y - t, down = top - b;
      const g = k === 0 ? 0 : R.range(-0.25, 0.08) + Math.min(last ? 0.45 : 0.18, down * (last ? 0.07 : 0.03)), ox = k === 0 ? 0 : R.range(-0.25, 0.25), oz = k === 0 ? 0 : R.range(-0.25, 0.25);
      const w = hx + g, d = hz + g * R.range(0.7, 1.2), tw = k === 0 ? 0 : R.range(-0.14, 0.14);
      /* under the top, a wide block is split by a joint that runs down the stone, each half its own height and lean */
      if (k > 0 && Math.max(w, d) > 1.3) {
        const a = R.range(0.35, 0.65), along = w > d, L = along ? w : d, c0 = -L + a * L, c1 = L - (1 - a) * L, h0 = R.range(-0.12, 0.04), h1 = R.range(-0.12, 0.04);
        const P = (o) => along ? [lx + ox + o, lz + oz] : [lx + ox, lz + oz + o];
        { const [x0, z0] = P(c0 - 0.03); block(x0, z0, along ? a * L - 0.03 : w, along ? d : a * L - 0.03, b, y + h0, tw + R.range(-0.05, 0.05), R.pick(greys)); }
        { const [x1, z1] = P(c1 + 0.03); block(x1, z1, along ? (1 - a) * L - 0.03 : w + R.range(-0.1, 0.05), along ? d + R.range(-0.1, 0.05) : (1 - a) * L - 0.03, b, y + h1, tw + R.range(-0.05, 0.05), R.pick(greys)); }
      } else block(lx + ox, lz + oz, w, d, b, y, tw, R.pick(greys));
      y = b;
    }
    /* moss and lichen on the top, kept off the edges you pull over */
    for (let i = 0; i < 2 + (last ? 3 : 0); i++) M.ink(R.pick([0x6f7d4a, 0x7c8a52, 0xa3a274]), SURF.plaster, 0.2).box(lx + R.range(-hx, hx) * 0.55, top + 0.012, lz + R.range(-hz, hz) * 0.55, R.range(0.2, 0.5), 0.015, R.range(0.15, 0.4), R.range(-0.5, 0.5));
    const [x, z] = W(lx, lz); Z.floor(x, z, hx, hz, yaw, gy + top); Z.box(x, z, hx, hz, yaw, gy + f - 1, gy + top);
    /* the core spreads toward its foot, and what it spreads is solid too */
    if (last) Z.box(x, z, hx + 0.35, hz + 0.35, yaw, gy + f - 1, gy + top - 3);
  };
  for (const s of stacks) stack(s, false);
  stack(core, true);
  /* the clitter: blocks that have come off it, lying about its foot on its west and south, where no stack stands */
  for (let i = 0; i < 11; i++) {
    const a = R.range(1.9, 4.5), r = R.range(4.4, 7.5), lx = Math.cos(a) * r * m, lz = Math.sin(a) * r, [x, z] = W(lx, lz), s = R.range(0.3, 0.75), y = H(x, z);
    M.at(x, y, z, R.range(0, 6.28)); block(0, 0, s * R.range(1, 1.5), s, -0.2, s * 1.1, R.range(-0.2, 0.2), R.pick(greys));
    if (s > 0.55) Z.circle(x, z, s, y - 1, y + s * 1.1);
  }
  /* on the top: a little cairn of stones at the west edge, out of the way of the last pull, and the chest in the hollow at its middle */
  const [cl, cz, , , ct] = core; M.at(at.x, gy, at.z, yaw);
  for (let i = 0, y = ct; i < 6; i++) { const r = 0.3 - i * 0.04, h = R.range(0.05, 0.08); M.ink(R.pick(greys), SURF.plaster, 0.18).box(cl - 1.8 * m + R.range(-0.06, 0.06), y + h, cz - 0.9 + R.range(-0.06, 0.06), r * R.range(0.8, 1.1), h, r * R.range(0.6, 0.85), R.range(0, 3)); y += h * 2 - 0.01; }
  { const [x, z] = W(cl - 1.8 * m, cz - 0.9); Z.circle(x, z, 0.4, gy + ct - 0.5, gy + ct + 1.2); }
  scene.add(M.mesh(T.id));
  const [x, z] = W(cl + 0.3 * m, cz - 0.2);
  out.chests.push({ id: T.id, x, z, yaw: yaw + Math.PI, reach: 2 });
}

/* The tall ruin on the bay's north shore (Session 3354; `TALL` and `tallRoute` in world/layout.js; backlog 2.5): the
   glide's tower. A twelve-sided shaft of grey stone, coursed in bands, its faces slit for arrows here and there and
   pitted where stones have gone; round its outside, what is left of a stair winding up four and a half turns, every
   piece of it a slab or a step let into the wall on brackets, and where a piece has fallen only its stubs. At the top
   a crown stands out over the shaft on corbels, with a parapet, except over the three faces the stair ends on, where it
   has fallen and lies in blocks at the foot on the bay side. On the roof, the great jump's stone, a piece of the
   gates (world/oldstones.js). Each step and slab is a floor; a ledge pulled onto is solid under its top, so
   it is a ledge from below and not a thing walked through; the shaft and the crown are solid. One mesh */
function* tallSteps(scene) {
  const T = TALL, R = rng('tall'), Q = rng('tall-face'), M = new Mesher(3354), g0 = H(T.x, T.z), ap = T.ap, tan = Math.tan(Math.PI / 12), hw = ap * tan, dp = T.deep, ov = 0.55;
  const yawOf = (k) => -(k * Math.PI / 6 + Math.PI / 2), face = (k) => M.at(T.x, g0, T.z, yawOf(k));
  const greys = [0x8a857a, 0x938d80, 0x7f7a70, 0x8f897b, 0x858072], dark = 0x3e3a33, breach = new Set(T.breach);
  let low = 1e9; for (let k = 0; k < 12; k++) for (const t of [-hw, 0]) { const [x, z] = tallAt(k, ap + 0.5, t); low = Math.min(low, H(x, z)); }
  const base = low - g0 - 1.2, RH = 0.58, course = (y) => (Math.floor((g0 + y) / RH) + 0.5) * RH - g0;
  /* the stone is damp at the foot, drying over the first ten metres (the shader's moss and dark joints; world/kit.js) */
  const wet = (y) => Math.pow(Math.max(0, Math.min(1, 1 - (y - low - 0.3) / 10)), 1.5);
  M.surfAt = (v, s) => (s === SURF.ruin ? 14 + 0.9 * wet(v.y) : s === SURF.block ? 15 + 0.45 * wet(v.y) : s);
  /* the shaft: each face in courses a few metres tall, each its own shade; the faces under the breach run up to the roof
     and end ragged, the rest stop under the crown */
  yield; for (let k = 0; k < 12; k++) { yield;
    const hi = breach.has(k) ? T.top : T.crown + 0.2; face(k);
    for (let y = base; y < hi - 0.01;) {
      const h = Math.min(hi - y, R.range(2.6, 4.6)), y1 = y + h, w = hw + 0.012, a = -ap;
      M.ink(R.pick(greys), SURF.ruin, 0.12).quad([w, y, a], [-w, y, a], [-w, y1, a], [w, y1, a], 0.92, 0.92, 1, 1);
      y = y1;
    }
    /* string courses at a third and two thirds of the height, and a footing */
    M.ink(0x7a766c, SURF.ruin, 0.1).box(0, base + 1.3, -ap - 0.15, hw + 0.06, 1.5, 0.18);
    for (const y of [29, 57]) M.ink(0x8d887c, SURF.ruin, 0.1).box(0, y, -ap - 0.07, hw + 0.03, 0.16, 0.09);
    /* arrow slits, and pits where stones have come away */
    for (let i = 0; i < 3; i++) { const y = R.range(6, 80); M.ink(0x16130f, SURF.plain, 0).box(R.range(-0.8, 0.8), y, -ap - 0.02, 0.08, R.range(0.55, 0.8), 0.03, 0, 1); }
    /* blocks that have come away, one to three in a course, each with the sill of the block under it catching the light;
       a row of putlog holes every nine courses where the builders' scaffold went in; and blocks that stand proud of the
       face or have shifted in it. All on the shader's courses (`RH`), so a block's edges are its joints */
    const hi2 = breach.has(k) ? T.top - 1 : T.crown - 1.5;
    for (let i = 0; i < 2; i++) {
      const y = course(Q.range(4, hi2)), n = 1 + Math.floor(Q() * 3), x0 = Q.range(-hw + 0.9, hw - 0.9 - n * 0.5);
      for (let j = 0; j < n; j++) {
        const yy = y + (j === 2 ? RH : 0), bx = x0 + (j === 2 ? 0.3 : j * 0.95), w2 = Q.range(0.36, 0.5);
        M.ink(0x37312a, SURF.plain, 0).box(bx, yy, -ap - 0.012, w2, RH / 2 - 0.02, 0.012, 0, 1);
        M.ink(Q.pick(greys), SURF.ruin, 0.1).box(bx, yy - RH / 2 + 0.03, -ap - 0.05, w2, 0.035, 0.05);
      }
    }
    for (let y = course(5.5); y < hi2; y += RH * 9) for (const t of [-hw * 0.5, hw * 0.45]) if (Q() < 0.3) M.ink(0x2e2923, SURF.plain, 0).box(t, y, -ap - 0.01, 0.12, 0.12, 0.012, 0, 1);
    for (let i = 0; i < 26; i++) {
      const y = course(Q.range(0.8, hi2)), d = Q.range(0.04, 0.13), w2 = Q.range(0.32, 0.62);
      M.ink(Q.pick(greys), SURF.block, 0.14).box(Q.range(-hw + w2 + 0.1, hw - w2 - 0.1), y, -ap - d / 2 + 0.02, w2, RH / 2 - 0.012, d / 2 + 0.02, Q.range(-0.04, 0.04), 0.92, 2);
    }
    /* the roof: flags out to the parapet, or to the broken edge over the breach */
    const rr = breach.has(k) ? ap : T.over - 0.5, hr = rr * tan + 0.01;
    M.ink(0x77736a, SURF.ruin, 0.12).tri([0, T.top + 0.012, 0], [hr, T.top + 0.012, -rr], [-hr, T.top + 0.012, -rr]);   /* a finger over the crown's top, whose plane it shared (Session 3885) */
    if (breach.has(k)) {
      /* the breach's ragged top: a few blocks left standing on the edge */
      for (let i = 0; i < 3; i++) { const s = R.range(0.3, 0.55); M.ink(R.pick(greys), SURF.ruin, 0.14).box(R.range(-hw + 0.4, hw - 0.4), T.top + s * 0.7, -ap + 0.45, s * R.range(1, 1.6), s * 0.7, 0.4, R.range(-0.2, 0.2)); }
      continue;
    }
    /* the crown: corbels stepping out under it, the overhang, and a parapet of merlons with gaps between, some broken */
    for (const t of [-1.15, -0.38, 0.38, 1.15]) M.ink(R.pick(greys), SURF.ruin, 0.12).box(t, T.crown - 0.4, -ap - 0.35, 0.2, 0.45, 0.4).box(t, T.crown - 1.1, -ap - 0.15, 0.16, 0.3, 0.2);
    const ho = T.over * tan + 0.04, mid = (ap - 0.3 + T.over) / 2, hz = (T.over - ap + 0.3) / 2;
    M.ink(R.pick(greys), SURF.ruin, 0.12).box(0, (T.crown + T.top) / 2, -mid, ho, (T.top - T.crown) / 2, hz);
    for (const t of [-ho * 0.62, 0, ho * 0.62]) {
      const lost = R() < (k === 9 || k === 1 ? 0.6 : 0.2), mh = lost ? R.range(0.2, 0.6) : R.range(1.15, 1.4);
      M.ink(R.pick(greys), SURF.ruin, 0.12).box(t, T.top + mh / 2, -(T.over - 0.27), ho * 0.2, mh / 2, 0.27);
    }
    M.ink(R.pick(greys), SURF.ruin, 0.12).box(0, T.top + 0.22, -(T.over - 0.27), ho, 0.22, 0.28);
    { const [x, z] = tallAt(k, mid, 0); Z.box(x, z, ho, hz, yawOf(k), g0 + T.crown, g0 + T.top); }
    { const [x, z] = tallAt(k, T.over - 0.27, 0); Z.box(x, z, ho, 0.27, yawOf(k), g0 + T.top, g0 + T.top + 1.2); }
  }
  Z.circle(T.x, T.z, ap + 0.1, g0 + base, g0 + T.top);
  Z.floor(T.x, T.z, T.over + 0.5, T.over + 0.5, 0, (lx, lz) => {
    const k = ((Math.round(Math.atan2(lz, lx) / (Math.PI / 6)) % 12) + 12) % 12, th = k * Math.PI / 6, a = lx * Math.cos(th) + lz * Math.sin(th);
    return a <= (breach.has(k) ? ap : T.over - 0.5) ? g0 + T.top : -1e9;
  });
  /* the stair. Each piece in its face's frame: x along the face the way the climb goes, z in toward the middle */
  const zc = -(ap + dp / 2), hz = dp / 2;
  const slab = (x0, x1, top, th = 0.5) => M.ink(R.pick(greys), SURF.ruin, 0.14).box((x0 + x1) / 2, top - th / 2, zc, (x1 - x0) / 2, th / 2, hz - R.range(0, 0.08));
  const bracket = (t, top) => M.ink(R.pick(greys), SURF.ruin, 0.12).box(t, top - 0.95, -ap - 0.45, 0.17, 0.45, 0.45).box(t, top - 1.6, -ap - 0.2, 0.14, 0.3, 0.2);
  const stub = (t, y) => M.ink(R.pick(greys), SURF.ruin, 0.14).box(t, y, -ap - 0.22, R.range(0.2, 0.3), 0.22, 0.22);
  /* a piece reaches round its corners to meet the next, except beside a lone stone, whose gaps are a jump and not a step
     (a body walking keeps its feet over a gap of less than a few tenths of a metre: actors/actor.js) */
  const route = tallRoute();
  route.forEach((p, j) => {
    const { k, kind, ys, ye } = p, [x, z] = tallAt(k, ap + dp / 2, 0), yw = yawOf(k), tr = 2 * hw / 5; face(k);
    const lo = -hw - (route[j - 1]?.kind === 'C' ? 0 : ov), hi = hw + (route[j + 1]?.kind === 'C' ? 0 : ov), within = (lx, y) => (lx < lo || lx > hi ? -1e9 : y);
    if (kind === 'S' || kind === 'B') {
      const have = (i) => kind === 'S' || i < 2 || i > 3, at = (i) => ys + (ye - ys) * (i + 1) / 5;
      for (let i = 0; i < 5; i++) {
        const x0 = i === 0 ? lo : -hw + i * tr, x1 = i === 4 ? hi : -hw + (i + 1) * tr;
        if (have(i)) slab(x0, x1, at(i)); else stub((x0 + x1) / 2, at(i) - 0.3);
      }
      bracket(-hw * 0.55, at(1)); bracket(hw * 0.55, at(3));
      Z.floor(x, z, hw + ov, hz, yw, (lx) => { const i = Math.max(0, Math.min(4, Math.floor((lx + hw) / tr))); return within(lx, have(i) ? g0 + at(i) : -1e9); });
    } else if (kind === 'C') {
      /* one stone left standing out, its neighbours' stubs either side */
      slab(-0.6, 0.6, ys, 0.7); bracket(0, ys); stub(-hw + 0.2, ys - 0.9); stub(hw - 0.2, ys - 0.7);
      Z.floor(x, z, 0.6, hz, yw, g0 + ys);
    } else {
      slab(lo, hi, ys, kind === 'P' ? 0.6 : 0.5); bracket(-hw * 0.55, ys); bracket(hw * 0.55, ys);
      Z.floor(x, z, hw + ov, hz, yw, (lx) => within(lx, g0 + ys));
      if (kind === 'P') { const [bx, bz] = tallAt(k, ap + dp / 2, (lo + hi) / 2); Z.box(bx, bz, (hi - lo) / 2, hz, yw, g0 + ys - 0.6, g0 + ys); }
      /* a landing is before a door into the shaft, long since walled up */
      if (kind === 'L') { M.ink(0x1d1915, SURF.plain, 0).box(0, ys + 1.15, -ap - 0.02, 0.62, 1.15, 0.03, 0, 1); M.ink(0x9a9486, SURF.ruin, 0.1).box(0, ys + 2.45, -ap - 0.12, 0.85, 0.16, 0.14).box(-0.74, ys + 1.15, -ap - 0.1, 0.12, 1.15, 0.12).box(0.74, ys + 1.15, -ap - 0.1, 0.12, 1.15, 0.12); }
    }
  });
  /* weather: darker streaks run down the stone under each ledge, where the rain comes off it */
  yield; for (const p of route) { face(p.k); const y = Math.max(p.ys, p.ye); M.ink(0x6c675d, SURF.ruin, 0.1).box(R.range(-1, 1), y - 3.2, -T.ap - 0.008, R.range(0.5, 1.1), 2.4, 0.01, 0, 1); }
  /* the fallen crown, in blocks at the foot on the bay side, and a few more round about */
  yield; for (let i = 0; i < 26; i++) { yield;
    const k = i < 18 ? R.pick([11, 0, 1, 10]) : R.range(0, 12), a = ap + R.range(2.6, i < 18 ? 16 : 9), [x, z] = tallAt(k, a, R.range(-3, 3)), y = H(x, z), s = R.range(0.35, i < 6 ? 1.1 : 0.7);
    const yw = R.range(0, 6.28), grey = R.pick(greys), hx = s * R.range(1, 1.7), tw = R.range(-0.25, 0.25);
    M.at(x, y, z, yw).ink(grey, SURF.ruin, 0.14).box(0, s * 0.55, 0, hx, s * 0.75, s, tw);
    /* each block is solid as it is drawn and its top is stood on (Session 3489: only the bigger were solid at all, as a
       circle that left a long block's ends to be walked through, and one who came down on a block sank into it) */
    Z.box(x, z, hx, s, yw + tw, y - 1, y + s * 1.3); Z.floor(x, z, hx, s, yw + tw, y + s * 1.3, true);
  }
  /* what grows on it. Ivy up the faces that look north and west, out of the sun, from the foot to twenty or thirty
     metres: runners that wander up the face, each a cloud of leaves held a hand off the stone, thicker low down. Tufts
     of grass and fern on the stair's ledges against the wall, round the foot, on the string courses and in the breach */
  const leaf = (x, y, z, s, r, tip) => {
    const c = Math.cos(r) * s, d = Math.sin(r) * s, P = (u, v, o) => [x + u * c - v * d, y + u * d + v * c, z - o];
    M.quad(P(1, -1, 0), P(-1, -1, 0), P(-1, 1, tip), P(1, 1, tip), 0.8, 0.8, 1.05, 1.05, 0, 0, 0.08, 0.08);
  };
  const ivy = [0x24391a, 0x2c4519, 0x1f3315, 0x355222, 0x2a4220, 0x3e5a24];
  yield; for (const [k, runs, top] of [[8, 4, 24], [9, 5, 31], [10, 3, 19], [7, 2, 11], [4, 1, 7]]) { yield;
    face(k);
    for (let v = 0; v < runs; v++) {
      const h = top * Q.range(0.55, 1.05); let x = Q.range(-hw + 0.5, hw - 0.5);
      for (let y = base + 1.2; y < h; y += Q.range(0.13, 0.2)) {
        x = Math.max(-hw + 0.25, Math.min(hw - 0.25, x + Q.range(-0.28, 0.28)));
        const spread = 0.18 + 0.7 * Math.max(0, 1 - (y - base) / h) ** 2, n = y < 3 ? 6 : 3 + (Q() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const lx = Math.max(-hw + 0.1, Math.min(hw - 0.1, x + Q.range(-spread, spread)));
          M.ink(Q.pick(ivy), SURF.plain, 0.22); leaf(lx, y + Q.range(-0.15, 0.15), -ap - Q.range(0.03, 0.14), Q.range(0.05, 0.085), Q.range(-0.7, 0.7), Q.range(0.02, 0.08));
        }
      }
    }
  }
  /* a tuft is a clump of thin blades in the land's own greens (`grassTint`, render/shared.js, written as sRGB), each
     narrowing to a point and bent outward at its middle, dark at the root (Session 3402: it was four broad cards a
     tuft, a lime brighter than any grass in the vale, the critic's of 22 Dec at `tall-top`) */
  const greens = [0x3c542e, 0x445a2c, 0x4a5c30, 0x4f5e33, 0x56603a, 0x69653f];
  const tuft = (x, y, z, s) => {
    const blades = 10 + Math.floor(s * 22), base = Q.pick(greens);
    for (let i = 0; i < blades; i++) {
      const r = Q.range(0, Math.PI * 2), ox = Math.cos(r), oz = Math.sin(r), px = -oz, pz = ox, at = Q.range(0, 0.22) * s;
      const h = s * Q.range(0.6, 1.25), out = Q.range(0.1, 0.35) * h, w = Q.range(0.016, 0.028), bx = x + ox * at, bz = z + oz * at;
      const P = (k, wk) => [bx + ox * out * k * k + px * wk, y + h * (k - 0.12 * k * k), bz + oz * out * k * k + pz * wk];
      const a = P(0, w), b = P(0, -w), c = P(0.55, -w * 0.6), d = P(0.55, w * 0.6), t1 = P(1, 0.002), t2 = P(1, -0.002);
      M.ink(Q() < 0.3 ? Q.pick(greens) : base, SURF.plain, 0.18);
      M.quad(a, b, c, d, 0.5, 0.5, 0.8, 0.8, 0, 0, 0.15, 0.15).quad(b, a, d, c, 0.5, 0.5, 0.8, 0.8, 0, 0, 0.15, 0.15);
      M.quad(d, c, t2, t1, 0.8, 0.8, 0.95, 0.95, 0.15, 0.15, 0.35, 0.35).quad(c, d, t1, t2, 0.8, 0.8, 0.95, 0.95, 0.15, 0.15, 0.35, 0.35);
    }
  };
  yield; for (const p of route) { yield;
    face(p.k); const n = p.kind === 'C' ? 1 : Q() < 0.6 ? 2 : 1;
    for (let i = 0; i < n; i++) { const lx = p.kind === 'C' ? Q.range(-0.4, 0.4) : Q.range(-hw + 0.3, hw - 0.3), f = (lx + hw) / (2 * hw), y = p.kind === 'S' || p.kind === 'B' ? p.ys + (p.ye - p.ys) * Math.min(1, Math.floor(f * 5) + 1) / 5 : p.ys; tuft(lx, y, -ap - Q.range(0.12, 0.3), Q.range(0.2, 0.42)); }
  }
  yield; for (let k = 0; k < 12; k++) { yield;
    face(k);
    for (let i = 0; i < 4; i++) { const lx = Q.range(-hw, hw), lz = -ap - Q.range(0.4, 1.4); M.m.makeRotationY(yawOf(k)); const v = new THREE.Vector3(lx, 0, lz).applyMatrix4(M.m); face(k); tuft(lx, H(T.x + v.x, T.z + v.z) - g0 - 0.05, lz, Q.range(0.3, 0.55)); }
    for (const y of [29, 57]) if (Q() < 0.5) tuft(Q.range(-hw + 0.3, hw - 0.3), y + 0.16, -ap - 0.08, Q.range(0.14, 0.24));
    if (breach.has(k)) for (let i = 0; i < 3; i++) tuft(Q.range(-hw + 0.3, hw - 0.3), T.top, -ap + Q.range(0.3, 1.5), Q.range(0.2, 0.4));
  }
  M.surfAt = null;
  yield; scene.add(yield* M.meshSteps('tall'));
}

/* the two stones at the crest of the west road's pass, either side of the road where it leaves the vale; the Deepwood
   road makes the same two on its side (world/pass.js; Session 3337) */
function pass(g) {
  const M = new Mesher(3337); passStones(M, rng('pass-stones'), H, Z, [0, 0]); g.add(M.mesh('vale:pass-stones'));
}
/* All of it, a step at a time, for a game begun in another region (main.js, `raiseVale`; Session 3886): one who is walking to the vale has it made
   on the way. A place whose making is under ten milliseconds is one step; the longer ones are cut in their own modules (`<name>Steps`) */
const TOPS = { not: /^(valefour|rockfall)$/ };
export function* valeSteps(scene, unseen) {
  const g = new THREE.Group(); g.name = 'vale-built';
  yield* villageSteps(g); yield; { const a = mark(); oratory(g); out.parts.oratory = [a, mark()]; } yield; farm(g); yield; bridge(g); yield; crypt(g); yield; ruin(g); yield; camp(g); yield; gate(g); yield; yield* denSteps(g); yield; yield* buildHollowSteps(g, out); yield; falls(g); yield; rockfall(g); yield; for (const t of TORS) { tor(g, t); yield; } buildAqueduct(g, out); yield; pass(g); yield; yield; yield* tallSteps(g); yield; out.shrine = buildShrine(g); out.chests.push(out.shrine.chest); out.stack = buildStack(g, Z, Land); /* the sea stack the rising air takes you to (world/updraft.js; Session 3395); its chest is added last, below */ yield; buildWreck(g, out); yield; out.boats = buildHamlet(g, house); yield; out.chests.push(...buildHarbour(g)); yield; buildFarmstead(g, out); yield;   /* what the hamlet holds to find, and the skerry off it (world/harbour.js) */
  yield; out.stones = buildStones(g); out.chests.push(out.stones.chest);   /* the sinking stones on An Dearg, and the chest on their crag (world/stones.js; Session 3390) */
  yield; out.oldroad = buildOldRoad(g, out);   /* the old road that hangs over the bay's mouth, its falling slabs and the glide's stone; its goats are actors/goat.js (world/oldroad.js; Session 3421) */
  yield; out.redmouth = buildRedmouth(g, out);   /* Redmouth: the broken lift, the big boat ashore, the rope in the wreck's hold and the hamlet's five (world/redmouth.js; Session 3486) */
  g.visible = !unseen; scene.add(g); out.group = g;
  // moonwort in the river meadows; a few chests for those who look
  const R = rng('herbs');
  yield; darkVale();   /* the den, the hollow, the falls' cave and the barrow are dark inside (world/cavedark.js; Session 3488) */
  yield; out.barrow = yield* buildBarrowSteps(g); out.chests.push(out.barrow.chest);   /* (set apart from the line above, which every new place edits) the barrow over the bay's south shore (world/barrow.js; Session 3389) */
  for (let i = 0, n = 0; i < 400 && n < 14; i++) {
    const p = Land.RIVER[Math.floor(R.range(0.18, 0.9) * Land.RIVER.length)], x = p.x + R.range(-26, 26), z = p.z + R.range(-26, 26), y = H(x, z);
    if (y < 0.5 || y > 3.6 || Land.maskAt(x, z, 0) > 0.2 || Math.abs(x - 112) < 24 && Math.abs(z - 30) < 14) continue;
    out.herbs.push({ id: 'mw' + n, x, z, y }); n++;
  }
  out.chests.push({ id: 'crypt', x: 10.5, z: 557.5, yaw: -0.6, reach: 0 });
  yield; out.chests.push(...buildCryptClimb(g).chests);   /* the broken walk on the hill's east brow (world/cryptclimb.js; Session 3392) */
  yield; out.chests.push(buildValeCave(g, out).chest);   /* the chest `falls`, on the beach in the cave behind the low fall (world/valecave.js; Session 3428). It stood on a shelf of rock at the fall's foot (Session 3415), which is taken away, and before that half in the rock at (−128, −425.7) */
  out.herbs.push(...herbRows('vale'));   /* yarrow in four places and bluecap in two (world/herbs.js; Session 3495); the rows before and after are moonwort, as they stood */
  yield; out.hermit = buildHermitage(g); out.herbs.push(...out.hermit.herbs);   /* the hermit's garden in the glen behind the crypt hill (world/hermitage.js; Session 3417): its moonwort, and its chest after the stack's, below */
  out.chests.push(out.stack.chest);   /* the sea stack's, after the rest: a chest is filled in this order and no two hold the same (game/loot.js), so a new one goes last and changes none before it */
  out.chests.push(out.hermit.chest);   /* the hermit's garden's, last of all for the same reason (Session 3417) */
  yield; out.mill = buildMill(g); out.chests.push(out.mill.chest);   /* the old windmill over the pasture (world/mill.js; Session 3440): its chest after the garden's, for the same reason */
  yield; out.woodcut = buildWoodcut(g); out.chests.push(out.woodcut.chest);   /* the woodcutters' clearing south of the farm (world/woodcut.js; Session 3505): its chest after the mill's, for the same reason */
  yield; out.quarry = buildQuarry(g); out.chests.push(out.quarry.chest);   /* the old quarry in the south ridge (world/quarry.js; Session 3506): its chest after the woodcutters', for the same reason */
  yield; out.rath = buildRath(g); out.chests.push(out.rath.chest);   /* the ring fort under the west scarp (world/rath.js; Session 3551): its chest in the souterrain's chamber, after the quarry's, for the same reason */
  yield; out.whale = buildWhale(g); out.chests.push(out.whale.chest);   /* the whale's bones on the south-east strand (world/whale.js; Session 3557): its chest in the ribcage, after the ring fort's, for the same reason */
  yield; out.swallow = yield* buildSwallowSteps(g); out.chests.push(out.swallow.chest);   /* the swallow hole in the south meadow (world/sinkhole.js; Session 3559): its chest in the ash's roots on the floor, after the whale's, for the same reason */
  yield; dressFour(g, out);   /* the outlaws' fire in the whale's ribs and what lies about (world/valefour.js; Session 3565) */
  yield; out.oak = yield* buildOakSteps(g); out.chests.push(out.oak.chest);   /* the old oak in the south-west wood (world/oldoak.js; Session 3560): its chest in the bowl among the limbs, after the swallow hole's, for the same reason */
  yield; out.chapel = buildChapel(g); out.chests.push(out.chapel.chest);   /* the chapel in the wood south of the bay (world/chapel.js; Session 3581): its chest on the belfry's floor, after the oak's, for the same reason */
  yield; dressChapel(g, out);   /* its graves dug open and the robbers' cart (world/chapelkeep.js; Session 3590) */
  yield; out.engine = buildEngine(g); out.chests.push(out.engine.chest);   /* the old war engine in the wood north of the west road (world/engine.js; Session 3608): its chest in the counterweight's box, after the chapel's, for the same reason */
  yield; out.columns = yield* buildColumnsSteps(g); out.chests.push(out.columns.chest);   /* the basalt columns south of the crypt hill (world/columns.js; Session 3631): its chest on the crown, after the engine's, for the same reason */
  yield; out.roundtower = buildTower(g); out.chests.push(out.roundtower.chest);   /* the round tower at the foot of the south wood (world/roundtower.js; Session 3637): its chest on the last landing, after the columns', for the same reason */
  yield; out.theatre = buildTheatre(g); out.chests.push(out.theatre.chest);   /* the old theatre at the wood's edge south of the pasture (world/theatre.js; Session 3639): its chest on the stage wall's tallest pier, after the tower's, for the same reason */
  yield; out.caravan = buildCaravan(g); out.chests.push(out.caravan.chest);   /* the broken caravan on the shelf below the west road (world/caravan.js; Session 3692): its chest on the wool wain's load, after the theatre's, for the same reason */
  yield; out.boulders = buildBoulders(g); out.chests.push(out.boulders.chest);   /* the rockfall in the meadow under the west mountain (world/boulders.js; Session 3695): its chest on the great block, after the caravan's, for the same reason */
  yield; out.minehead = buildMinehead(g); out.chests.push(out.minehead.chest);   /* the old mine head in the south wood (world/minehead.js; Session 3713): its chest on the deck under the wheel, after the rockfall's, for the same reason */
  yield; out.crannog = buildCrannog(g); out.chests.push(out.crannog.chest);   /* the crannog off the south-east shore (world/crannog.js; Session 3752): its chest in the round house, after the mine head's, for the same reason */
  yield; out.barn = buildBarn(g); out.chests.push(out.barn.chest);   /* the old tithe barn in the west meadow (world/barn.js; Session 3772): its chest on the loft under the north bay's slates, after the crannog's, for the same reason */
  yield; out.huntlodge = buildHuntLodge(g); out.chests.push(out.huntlodge.chest);   /* the old hunting lodge in the west wood (world/huntlodge.js; Session 3820): its chest in the west chamber, the one room left under its roof, after the barn's, for the same reason */
  yield; out.tiltyard = buildTiltyard(g); out.chests.push(out.tiltyard.chest);   /* the old tiltyard in the west meadow (world/tiltyard.js; Session 3865): its chest in the lord's box behind the stand's top tier, after the lodge's, for the same reason */
  yield; out.keepworks = buildKeepworks(g); out.chests.push(out.keepworks.chest);   /* the unfinished keep on the far west heights (world/keepworks.js; Session 3889): its chest on the working floor by the crane, after the cliff stair's, for the same reason */
  yield; out.cliffstair = buildCliffStair(g); out.chests.push(out.cliffstair.chest);   /* the cliff stair in the north-east wood (world/cliffstair.js; Session 3883): its chest in the watchers' hut on the ledge, after the tiltyard's, for the same reason */
  yield; out.dovecote = buildDovecote(g); out.chests.push(out.dovecote.chest);   /* the old dovecote under the west rock face (world/dovecote.js; Session 4109): its chest on the keeper's floor at the top of the potence, after the cliff stair's, for the order of the chests before it */
  yield; dressStage(g, out);   /* the marks of the theatre's audience and its lamp, and the tower archer's bed and arrows (world/towerstage.js; Session 3666) */
  yield; out.spots.push(...buildWayshrines(g, Z, 'vale').spots);   /* seven wayshrines to find, rest at and travel between (world/wayshrines.js; Session 3487) */
  yield; out.walls = yield* buildAshenWalls(g, Z);   /* the walls, gates, fold and paddock of Ashenmoor (world/ashenmoor-walls.js; Session 4193) */
  yield; out.spots.push(...(yield* buildAshenGreen(g, Z)).spots);   /* the green and its oak, the orchards, and what stands in the gardens (world/ashenmoor-green.js; Session 4194) */
  yield; yield* topSteps(g, Z, TOPS);   /* and whatever of it is drawn and held nobody holds (world/tops.js; Session 4085): last of all */
  return out;
}
