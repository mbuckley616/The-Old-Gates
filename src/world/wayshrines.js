/* global THREE */
// The wayshrines of the world (Session 3487; Michael's word of 23 Dec 2026: you sit at a wayshrine or sleep in an inn's
// bed, and may travel between the ones you have found). The crypt hill's (world/build.js, `crypt`) is the model and is
// left where it is; these are its kin: the same eight-sided foot, square shaft, slab and pointed cap, the same ember
// under the slab, dark until your first rest there lights it for good. They differ a little by place, so that the
// shape is learned and looked for: the stone's colour, how much lichen is on it, a lean, the ribbon tied round the
// shaft and what somebody has left on the foot.
//
// Each stands on level ground the land already had (nothing here changes a height, a mask or a wood), 40 m and more
// from any enemy's post, pack's round or place a Duelist waits, and gives its rest point to the game from here
// (`addPoint`, game/rest.js): its id is of its place and survives a reload (`shrine:<place>`), and it is found only by
// resting at it. Where each stands, its name on screen (a plain draft, his to change) and its look are first guesses.
//
// A ROW: `x`, `z` where it stands; `to` [dx, dz], the side one comes to it from (where one wakes there, 2.3 m off);
// `name`; and its look: `stone` and `cap` colours, `lichen` 0 to 1, `lean` [about x, about z] in radians, `turn` added
// to the way it faces, `ribbon` a colour or none, `gift` what lies on its foot (`GIFTS`).
import * as Land from './land.js';
import { Mesher, SURF } from './kit.js';
import { G } from '../game/ctx.js';
import { mapMark } from './mapmarks.js';   /* the map's marks (Session 3492), on a line of its own */
import { S } from '../game/state.js';
import { addPoint } from '../game/rest.js';
import { spotOf } from '../game/play.js';
import { giveBeds } from './beds.js';   /* the towns' beds, given with these (Session 3502) */

export const WAYSHRINES = {
  vale: [
    { id: 'shrine:hamlet', x: 285, z: 321, to: [0.3, -1], name: 'The Wayshrine at the Hamlet', stone: 0x86837a, cap: 0x6f6d66, lichen: 0.3, lean: [0, 0.02], turn: 0.2, ribbon: 0x3f6f8a, gift: 'float' },
    { id: 'shrine:falls', x: -119, z: -386, to: [1, 0.55], name: 'The Wayshrine at the Falls', stone: 0x6f7069, cap: 0x5c5e58, lichen: 0.9, lean: [0.03, 0], turn: -0.25, ribbon: 0, gift: 'pebbles' },
    { id: 'shrine:tall', x: 715, z: 151, to: [-0.4, 1], name: 'The Wayshrine under the Tall Ruin', stone: 0x8a857a, cap: 0x7f7a70, lichen: 0.5, lean: [-0.045, 0.03], turn: 0.4, ribbon: 0, gift: 'block' },
    { id: 'shrine:farm', x: -482, z: 270, to: [0.8, -1], name: 'The Wayshrine by the Burnt Farm', stone: 0x77726a, cap: 0x4a4641, lichen: 0.15, lean: [0.02, -0.04], turn: -0.1, ribbon: 0x8a3b2c, gift: 'sheaf' },
    { id: 'shrine:mill', x: -119, z: 295, to: [1, -0.7], name: 'The Wayshrine by the Old Windmill', stone: 0x8b877c, cap: 0x74716a, lichen: 0.4, lean: [0, 0], turn: 0.15, ribbon: 0xc9a84e, gift: 'sheaf' },
    { id: 'shrine:camp', x: 70, z: -362, to: [-1, 0.25], name: 'The Wayshrine below the North Door', stone: 0x7c786e, cap: 0x66635c, lichen: 0.1, lean: [0, 0], turn: -0.3, ribbon: 0x8a2f2a, gift: 'helm' },
    { id: 'shrine:spit', x: 646, z: 544, to: [-1, -0.3], name: 'The Wayshrine on the South Spit', stone: 0x8d8b84, cap: 0x76756f, lichen: 0.7, lean: [0.04, 0.035], turn: 0.5, ribbon: 0, gift: 'shell' },
  ],
  deepwood: [
    { id: 'shrine:passfoot', x: 728, z: 387, to: [0, 1], name: 'The Wayshrine at the Pass’s Foot', stone: 0x85827a, cap: 0x6e6c66, lichen: 0.25, lean: [0, 0.015], turn: 0.2, ribbon: 0x3f6f8a, gift: 'candles' },
    { id: 'shrine:meadow', x: 462, z: 214, to: [-1, 0.2], name: 'The Wayshrine in the Greenmeadow', stone: 0x7b7d70, cap: 0x64685b, lichen: 0.8, lean: [-0.03, 0.02], turn: -0.2, ribbon: 0x7a5aa0, gift: 'flowers' },
    { id: 'shrine:scarp', x: 60, z: -44, to: [-1, -0.2], name: 'The Wayshrine on the Scarp', stone: 0x74736c, cap: 0x5f5f59, lichen: 0.6, lean: [0.035, -0.02], turn: 0.35, ribbon: 0, gift: 'pebbles' },
    { id: 'shrine:droichead', x: -28, z: -120, to: [-1, 0.35], name: 'The Wayshrine by the Bridge', stone: 0x7f7c74, cap: 0x696761, lichen: 0.45, lean: [0, -0.02], turn: -0.15, ribbon: 0x8a3b2c, gift: 'bowl' },
  ],
};
/* each of the Deepwood's is a sign on its map and a square on the small one (world/mapmarks.js; Session 3492). The vale's sheet is left as it was */
for (const s of WAYSHRINES.deepwood) mapMark('deepwood', '', s.x, s.z, 'shrine');
export const SHRINE = { seat: 1.55, wake: 2.3, r: 0.8, top: 2.4, reach: 2.6, ember: 1.95, rest: 'Rest at the wayshrine', dark: 'Light the wayshrine' };
/* every one of them, with its region: [{ ...row, region }] */
export const allShrines = () => Object.keys(WAYSHRINES).flatMap((region) => WAYSHRINES[region].map((w) => ({ ...w, region })));
/* where one wakes at a shrine, or arrives by travel: `wake` metres off it on the side one comes from, facing it */
export function wakeOf(w) { const n = Math.hypot(w.to[0], w.to[1]) || 1, x = w.x + w.to[0] / n * SHRINE.wake, z = w.z + w.to[1] / n * SHRINE.wake; return [x, z, Math.atan2(-(w.x - x), -(w.z - z))]; }

const found = (id) => !!(S.c && S.c.found && S.c.found[id]);
const LIT = {};   /* by id, once built: { ember, lamp } */
function light(w, lit) {
  const l = LIT[w.id]; if (!l) return;
  l.ember.visible = lit;
  const lamps = G.fx && G.fx.lamps; if (lamps) { const i = lamps.indexOf(l.lamp); if (lit && i < 0) lamps.push(l.lamp); else if (!lit && i >= 0) lamps.splice(i, 1); }
  const sp = spotOf(w.id); if (sp) sp.label = lit ? SHRINE.rest : SHRINE.dark;
}
/* every shrine's rest point, of both regions, given once as the vale is built: one who rested in the Deepwood and fell
   in the vale wakes at a shrine whose region has not been built since the page loaded */
let given = false;
function give() {
  if (given) return; given = true; giveBeds();
  for (const w of allShrines()) addPoint(w.id, { region: w.region, zone: w.region, kind: 'shrine', name: w.name, travel: true, seat: SHRINE.seat, back: true, at: () => w, wake: wakeOf(w), light: (lit) => light(w, lit) });
}

/* what somebody left on the foot, at (gx, gz) on its top (0.6 m up), in the shrine's own frame */
const GIFTS = {
  bowl(M, gx, gz) { M.ink(0x6b4a36, SURF.plain, 0.05).drum(gx, 0.6, gz, 0.07, 0.13, 0.07, 8, true); M.ink(0xb99a4a, SURF.gilt, 0.05).box(gx + 0.02, 0.675, gz, 0.03, 0.008, 0.03, 0.5, 1).box(gx - 0.04, 0.675, gz + 0.03, 0.025, 0.008, 0.025, 0.2, 1); },
  candles(M, gx, gz) { for (const [dx, dz, h] of [[0, 0, 0.07], [0.09, 0.04, 0.045], [-0.07, 0.07, 0.03]]) M.ink(0xd8cfae, SURF.plain, 0.03).box(gx + dx, 0.6 + h, gz + dz, 0.022, h, 0.022, dx * 9, 1); },
  /* a net's glass float and a coil of line */
  float(M, gx, gz) { M.ink(0x4f7a6a, SURF.plain, 0.04).drum(gx, 0.6, gz, 0.05, 0.12, 0.1, 8, false).drum(gx, 0.7, gz, 0.12, 0.05, 0.1, 8, true); M.ink(0xa58f66, SURF.wood, 0.1).drum(gx + 0.02, 0.6, gz + 0.24, 0.13, 0.12, 0.05, 8, true); },
  sheaf(M, gx, gz) { M.ink(0xc9a84e, SURF.thatch, 0.12).drum(gx, 0.6, gz, 0.05, 0.035, 0.2, 6, false).drum(gx, 0.8, gz, 0.035, 0.11, 0.16, 6, true); M.ink(0x7a5a30, SURF.plain, 0.05).drum(gx, 0.77, gz, 0.045, 0.045, 0.03, 6, false); },
  helm(M, gx, gz) { M.ink(0x6c7078, SURF.plain, 0.05).drum(gx, 0.6, gz, 0.125, 0.115, 0.09, 8, false).drum(gx, 0.69, gz, 0.115, 0.03, 0.08, 8, true).box(gx, 0.66, gz - 0.13, 0.012, 0.07, 0.012, 0, 1); },
  pebbles(M, gx, gz) { for (const [dy, r, a] of [[0, 0.1, 0.2], [0.07, 0.075, 1.1], [0.125, 0.05, 0.5]]) M.ink(dy > 0.1 ? 0x9a978c : 0x7a7b76, SURF.stone, 0.12).box(gx, 0.635 + dy, gz, r, 0.035, r * 0.8, a); },
  shell(M, gx, gz) { M.ink(0xe6dccb, SURF.plain, 0.05).drum(gx, 0.6, gz, 0.1, 0.03, 0.05, 7, true).drum(gx + 0.16, 0.6, gz + 0.1, 0.06, 0.02, 0.035, 7, true); M.ink(0x8d6f52, SURF.wood, 0.1).box(gx - 0.1, 0.62, gz + 0.16, 0.14, 0.018, 0.02, 0.7); },
  /* a piece of the ruin's carving, set down */
  block(M, gx, gz) { M.ink(0x938d80, SURF.carved, 0.1).box(gx, 0.69, gz, 0.13, 0.09, 0.1, 0.3); },
  flowers(M, gx, gz) { for (const [dx, dz, h, c] of [[0, 0, 0.22, 0x8e6bb5], [0.08, 0.05, 0.16, 0xd9c75a], [-0.07, 0.06, 0.19, 0x8e6bb5], [0.03, -0.08, 0.13, 0xe8e4d8]]) { M.ink(0x4f7a3a, SURF.plain, 0.1).box(gx + dx, 0.6 + h / 2, gz + dz, 0.008, h / 2, 0.008, 0, 1); M.ink(c, SURF.plain, 0.05).box(gx + dx, 0.6 + h, gz + dz, 0.028, 0.022, 0.028, dx * 7, 1); } },
};

function raise(g, zone, w, region, n) {
  const H = Land.heightAt; let y = H(w.x, w.z); for (let a = 0; a < 8; a++) y = Math.min(y, H(w.x + Math.cos(a * 0.785) * 0.75, w.z + Math.sin(a * 0.785) * 0.75));
  const yaw = Math.atan2(-w.to[0], -w.to[1]) + (w.turn || 0), M = new Mesher(34870 + n * 7), E = new Mesher(34871 + n * 7);
  /* the mesh builder turns only about y: a lean is set into its matrix by hand, for the stone and its ember alike */
  const lean = w.lean || [0, 0], set = (m) => m.m.makeRotationFromEuler(new THREE.Euler(lean[0], yaw, lean[1], 'YXZ')).setPosition(w.x, y, w.z);
  set(M); set(E);
  M.ink(w.stone, SURF.stone, 0.14).drum(0, -0.4, 0, 0.75, 0.6, 1.0, 8, true).box(0, 1.2, 0, 0.28, 0.62, 0.28).box(0, 2.1, 0, 0.42, 0.06, 0.42);
  M.ink(w.cap || w.stone, SURF.stone, 0.12).drum(0, 2.15, 0, 0.45, 0, 0.5, 4, false);
  /* the lantern under the slab: four small posts and a sooted hearth between them, which the ember covers once it is lit
     (without them a dark shrine's slab hung in the air over its shaft) */
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.ink(w.stone, SURF.stone, 0.1).box(px * 0.22, 1.93, pz * 0.22, 0.045, 0.11, 0.045, 0, 1);
  M.ink(0x1c1a18, SURF.plain, 0.04).box(0, 1.9, 0, 0.12, 0.08, 0.12, 0, 1);
  /* lichen: pale and ochre scabs on the shaft, the slab's edge and the foot, more of them the longer nobody has come */
  const k = Math.round((w.lichen || 0) * 11);
  for (let i = 0; i < k; i++) {
    const side = Math.floor(M.rnd() * 4), u = (M.rnd() - 0.5) * 0.4, v = 0.7 + M.rnd() * 1.0, s = 0.03 + M.rnd() * 0.05, c = M.rnd() < 0.5 ? 0x8f9478 : M.rnd() < 0.5 ? 0xa39a66 : 0x7f8a72, a = side * Math.PI / 2;
    M.ink(c, SURF.plain, 0.1).box(Math.sin(a) * 0.283 + Math.cos(a) * u, v, Math.cos(a) * 0.283 - Math.sin(a) * u, s, s * (0.7 + M.rnd() * 0.8), 0.006, a, 1);
  }
  for (let i = 0; i < Math.round(k / 2); i++) { const a = M.rnd() * 6.283, r = 0.36 + M.rnd() * 0.2; M.ink(M.rnd() < 0.6 ? 0x5f7a45 : 0x8f9478, SURF.plain, 0.12).box(Math.cos(a) * r, 0.603, Math.sin(a) * r, 0.05 + M.rnd() * 0.06, 0.006, 0.04 + M.rnd() * 0.05, a, 1); }
  /* a ribbon tied round the shaft, its tail down one side */
  if (w.ribbon) { M.ink(w.ribbon, SURF.cloth, 0.05).box(0, 1.52, 0, 0.292, 0.03, 0.292, 0, 1); M.cloth([0.3, 1.52, -0.05], [0.3, 1.52, 0.05], [0.33, 1.02, 0.07], [0.33, 1.0, -0.03], 0.5); }
  /* what was left, on the foot at the shrine's left hand: clear of one who sits with their back to its front */
  if (GIFTS[w.gift]) GIFTS[w.gift](M, -0.44, 0.02);
  const mesh = M.mesh(w.id); g.add(mesh);
  E.ink(0xffb050, SURF.ember, 0).box(0, SHRINE.ember, 0, 0.14, 0.12, 0.14, 0, 1); const ember = E.mesh('rest:' + w.id); ember.castShadow = false; g.add(ember);
  /* solid as drawn: a column of its foot's width, and footing part way up the cap for one who comes down on it */
  zone.circle(w.x, w.z, SHRINE.r, y - 1, y + SHRINE.top); zone.floor(w.x, w.z, 0.45, 0.45, yaw, y + SHRINE.top);
  LIT[w.id] = { ember, lamp: { x: w.x, y: y + SHRINE.ember, z: w.z, big: true, zone: region, rest: w.id } };
  const lit = found(w.id); light(w, lit);
  return { id: w.id, x: w.x, z: w.z, r: SHRINE.reach, label: lit ? SHRINE.rest : SHRINE.dark, act: 'rest', arg: w.id };
}

/* a region's shrines, built into `g` and made solid in `zone`: what it returns is the region's to hand on (`spots`) */
export function buildWayshrines(g, zone, region) {
  give();
  return { spots: (WAYSHRINES[region] || []).map((w, i) => raise(g, zone, w, region, i + (region === 'vale' ? 0 : 20))) };
}
