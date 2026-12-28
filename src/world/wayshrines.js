/* global THREE */
// The wayshrines of the world (Session 3487; Michael's word of 23 Dec 2026: you sit at a wayshrine or sleep in an inn's
// bed, and may travel between the ones you have found). The crypt hill's (world/build.js, `crypt`) was the model and
// stands where it stood, raised since Session 3512 by `raiseShrine` here as the rest are; these are its kin: the same eight-sided foot, square shaft, slab and pointed cap, the same ember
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
import { U, HEAD, FOG } from '../render/shared.js';
import { KIT } from '../core/audio.js';
import { giveBeds } from './beds.js';   /* the towns' beds, given with these (Session 3502) */

export const WAYSHRINES = {
  vale: [
    { id: 'shrine:hamlet', x: 285, z: 321, to: [0.3, -1], name: 'The Wayshrine at the Hamlet', stone: 0x86837a, cap: 0x6f6d66, lichen: 0.3, lean: [0, 0.02], turn: 0.2, ribbon: 0x3f6f8a, gift: 'float' },
    { id: 'shrine:falls', x: -119, z: -386, to: [1, 0.55], name: 'The Wayshrine at the Falls', stone: 0x6f7069, cap: 0x5c5e58, lichen: 0.9, lean: [0.03, 0], turn: -0.25, ribbon: 0, gift: 'pebbles' },
    { id: 'shrine:tall', x: 715, z: 151, to: [-0.4, 1], name: 'The Wayshrine under the Tall Ruin', stone: 0x8a857a, cap: 0x7f7a70, lichen: 0.5, lean: [-0.045, 0.03], turn: 0.4, ribbon: 0, gift: 'block' },
    { id: 'shrine:farm', x: -482, z: 270, to: [0.8, -1], name: 'The Wayshrine by the Burnt Farm', stone: 0x77726a, cap: 0x4a4641, lichen: 0.15, lean: [0.02, -0.04], turn: -0.1, ribbon: 0x8a3b2c, gift: 'sheaf' },
    { id: 'shrine:mill', x: -119, z: 295, to: [1, -0.7], name: 'The Wayshrine by the Old Windmill', stone: 0x8b877c, cap: 0x74716a, lichen: 0.4, lean: [0, 0], turn: 0.15, ribbon: 0xc9a84e, gift: 'sheaf' },
    { id: 'shrine:camp', x: 70, z: -362, to: [-1, 0.25], name: 'The Wayshrine below the North Door', stone: 0x7c786e, cap: 0x66635c, lichen: 0.1, lean: [0, 0], turn: -0.3, ribbon: 0x8a2f2a, gift: 'helm' },
    /* the ring fort's (Session 3827): where one coming up from the east first has the fort's bank before them, 45 m off, and clear of the pen the hare is penned in. There is no other within half a mile of it, and the first act has a fight under it */
    { id: 'shrine:rath', x: -825, z: -292, to: [1, 0.1], name: 'The Wayshrine by the Ring Fort', stone: 0x7a786f, cap: 0x625f58, lichen: 0.75, lean: [-0.03, -0.025], turn: 0.25, ribbon: 0x8a3b2c, gift: 'candles' },
    { id: 'shrine:spit', x: 646, z: 544, to: [-1, -0.3], name: 'The Wayshrine on the South Spit', stone: 0x8d8b84, cap: 0x76756f, lichen: 0.7, lean: [0.04, 0.035], turn: 0.5, ribbon: 0, gift: 'shell' },
  ],
  deepwood: [
    { id: 'shrine:passfoot', x: 728, z: 387, to: [0, 1], name: 'The Wayshrine at the Pass’s Foot', stone: 0x85827a, cap: 0x6e6c66, lichen: 0.25, lean: [0, 0.015], turn: 0.2, ribbon: 0x3f6f8a, gift: 'candles' },
    { id: 'shrine:meadow', x: 462, z: 214, to: [-1, 0.2], name: 'The Wayshrine in the Greenmeadow', stone: 0x7b7d70, cap: 0x64685b, lichen: 0.8, lean: [-0.03, 0.02], turn: -0.2, ribbon: 0x7a5aa0, gift: 'flowers' },
    { id: 'shrine:scarp', x: 60, z: -44, to: [-1, -0.2], name: 'The Wayshrine on the Scarp', stone: 0x74736c, cap: 0x5f5f59, lichen: 0.6, lean: [0.035, -0.02], turn: 0.35, ribbon: 0, gift: 'pebbles' },
    { id: 'shrine:droichead', x: -28, z: -120, to: [-1, 0.35], name: 'The Wayshrine by the Bridge', stone: 0x7f7c74, cap: 0x696761, lichen: 0.45, lean: [0, -0.02], turn: -0.15, ribbon: 0x8a3b2c, gift: 'bowl' },
  ],
  /* the first act's way back from the Crypt (Session 3708): where the cart track leaves the last good grass for the grey fields, ahead of one
     who comes out of the iron door and beside one who climbs out of the chimney. Built by the Crypt's own piece (world/ironhaven-outside.js) */
  ironhaven: [
    { id: 'shrine:embers', x: 433, z: 653, to: [0.45, -1], name: 'The Wayshrine by the Grey Fields', stone: 0x74736e, cap: 0x5a5a57, lichen: 0.35, lean: [0.02, 0.025], turn: -0.15, ribbon: 0, gift: 'sheaf' },
  ],
};
/* the first of them anybody meets, inside the Crypt of First Light (world/cryptways.js; Session 3785). It is not among the land's: no
   map has it, travel does not go to it, and its ribbons hang, there being no wind under rock (`still`). `y`, the floor it stands on; `lit`, what is said the
   first time it is rested at, in the place of the land's line (a draft) */
export const FIRST = { id: 'shrine:first', region: 'crypt', travel: false, x: 0, z: -75.6, y: 3.6, to: [0, 1], name: 'The Wayshrine in the Crypt', stone: 0x7a766d, cap: 0x625f58, lichen: 0, lean: [0, 0], turn: 0, ribbon: 0, gift: 'candles', still: true, lit: 'The wayshrine is lit, and the stone door gives way.' };
/* each of the Deepwood's, and Ironhaven's one, is a sign on its region's map and a square on the small one (world/mapmarks.js; Session 3492). The vale's sheet is left as it was */
for (const at of ['deepwood', 'ironhaven']) for (const s of WAYSHRINES[at]) mapMark(at, '', s.x, s.z, 'shrine');
export const SHRINE = { seat: 1.55, wake: 2.3, r: 0.8, top: 3.4, reach: 2.6, ember: 2.64, tall: 4.7, rest: 'Rest at the wayshrine', dark: 'Light the wayshrine' };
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
/* every shrine's rest point, of every region, given once as the vale is built: one who rested in the Deepwood and fell
   in the vale wakes at a shrine whose region has not been built since the page loaded */
let given = false;
export function give() {   /* (called by main.js too, for a start that does not make the vale: Session 3669) */
  if (given) return; given = true; giveBeds();
  for (const w of allShrines()) giveShrine(w); giveShrine(FIRST);
}
/* one shrine made a rest point, with its `region` in its row (the Gilded Coast's pieces give their own: world/coast-parts.js) */
export const giveShrine = (w) => addPoint(w.id, { region: w.region, zone: w.region, kind: 'shrine', name: w.name, travel: w.travel !== false, lit: w.lit, seat: SHRINE.seat, back: true, at: () => w, wake: wakeOf(w), light: (lit) => light(w, lit) });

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

/* ---- the look (Session 3512; his *Not right* of 24 Dec 2026: "we need to make them look more ornate and more
   eye-catching. They should be really eye-catching to the player") ----
   The kin are the same kin (the eight-sided foot, the square shaft, the ember under a slab, the pointed cap), grown to
   4.7 m and worked: steps and a kerb of small stones with two taller ones for a way in; a shaft that narrows, with the
   gates' writing cut down its front and back and a plait of dull gold down its sides; a carved basin for the ember;
   and over the cap an open ring of stone with a pale stone hung in it, which is the outline nothing else in the land
   has. Four ribbons of unequal length fly from the ring in a rose the land does not use. And it is lit (`beacon`, below): a glint
   in the ring before it is found, and after it a warm star there, a column of warm air over it and sparks going up. */
const ROSE = 0xf2459c, ROSE2 = 0xf7b4d6;
/* a face by its corners in any order round it, turned to show toward (nx, ny, nz) */
function face(M, a, b, c, d, nx, ny, nz, ka = 1, kb = 1, kc = 1, kd = 1) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz >= 0) M.quad(a, b, c, d, ka, kb, kc, kd); else M.quad(a, d, c, b, ka, kd, kc, kb);
}
/* a square block that narrows: half-width h0 at y0 and h1 at y1, its foot a little darker */
function taper(M, y0, y1, h0, h1, top = true) {
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), P = (h, u, y) => [s * h + c * u, y, c * h - s * u]; face(M, P(h0, -h0, y0), P(h0, h0, y0), P(h1, h1, y1), P(h1, -h1, y1), s, 0.2, c, 0.84, 0.84, 1, 1); }
  if (top) face(M, [-h1, y1, -h1], [h1, y1, -h1], [h1, y1, h1], [-h1, y1, h1], 0, 1, 0);
}
/* a rod of square section from p to q, r thick: a staff, an oar's loom, a spear */
function rod(M, p, q, r) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = Math.hypot(d[0], d[1], d[2]) || 1, up = Math.abs(d[1] / n) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let a = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const an = Math.hypot(a[0], a[1], a[2]); a = a.map((v) => v / an * r);
  let b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]]; const bn = Math.hypot(b[0], b[1], b[2]); b = b.map((v) => v / bn * r);
  const at = (o, sa, sb) => [o[0] + a[0] * sa + b[0] * sb, o[1] + a[1] * sa + b[1] * sb, o[2] + a[2] * sa + b[2] * sb];
  for (const [sa, sb, ta, tb, n3] of [[1, -1, 1, 1, a], [-1, 1, -1, -1, a.map((v) => -v)], [1, 1, -1, 1, b], [-1, -1, 1, -1, b.map((v) => -v)]]) face(M, at(p, sa, sb), at(p, ta, tb), at(q, ta, tb), at(q, sa, sb), n3[0], n3[1], n3[2], 0.85, 0.85, 1, 1);
  face(M, at(q, 1, 1), at(q, -1, 1), at(q, -1, -1), at(q, 1, -1), d[0], d[1], d[2]);
}
/* an open ring standing in the plane across z: inner and outer radius, half its thickness, how many stones */
function hoop(M, cx, cy, r0, r1, hz, n) {
  for (let i = 0; i < n; i++) {
    const a0 = i / n * 6.2832, a1 = (i + 1) / n * 6.2832, am = (a0 + a1) / 2, P = (r, a, z) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
    face(M, P(r0, a0, hz), P(r1, a0, hz), P(r1, a1, hz), P(r0, a1, hz), 0, 0, 1); face(M, P(r0, a0, -hz), P(r1, a0, -hz), P(r1, a1, -hz), P(r0, a1, -hz), 0, 0, -1);
    face(M, P(r1, a0, -hz), P(r1, a0, hz), P(r1, a1, hz), P(r1, a1, -hz), Math.cos(am), Math.sin(am), 0); face(M, P(r0, a0, -hz), P(r0, a0, hz), P(r0, a1, hz), P(r0, a1, -hz), -Math.cos(am), -Math.sin(am), 0, 0.7, 0.7, 0.7, 0.7);
  }
}
/* a ribbon: tied at `p`, `len` long, flying down the wind (wx, wz, in the shrine's own frame) and falling as it goes.
   It is cloth and not a band: it narrows to a point, it wanders from side to side along its length and it turns over
   as it goes, so that from no side is it a flat sheet seen edge-on; and it moves more toward its tail. Both of its
   faces are drawn */
function ribbon(M, p, wx, wz, len, wide, drop, col, tip, ph) {
  const N = 10, at = (k) => { const s = k / N, side = 0.11 * len * s * Math.sin(s * 7.5 + ph), th = 1.1 * Math.sin(s * 5.5 + ph * 1.7), h = wide * (1 - s) ** 0.75 / 2;
    return { c: [p[0] + wx * len * 0.8 * s - wz * side, p[1] - drop * s ** 1.5 + 0.06 * len * Math.sin(s * 9 + ph), p[2] + wz * len * 0.8 * s + wx * side], e: [-wz * Math.sin(th) * h, Math.cos(th) * h, wx * Math.sin(th) * h], w: 2.0 * s ** 1.3 }; };
  for (let k = 0; k < N; k++) {
    const A = at(k), B = at(k + 1), a = [A.c[0] + A.e[0], A.c[1] + A.e[1], A.c[2] + A.e[2]], b = [A.c[0] - A.e[0], A.c[1] - A.e[1], A.c[2] - A.e[2]], c = [B.c[0] - B.e[0], B.c[1] - B.e[1], B.c[2] - B.e[2]], d = [B.c[0] + B.e[0], B.c[1] + B.e[1], B.c[2] + B.e[2]];
    M.ink(k >= N - 3 ? tip : col, SURF.cloth, 0.06); M.quad(a, b, c, d, 1, 0.85, 0.85, 1, A.w, A.w, B.w, B.w); M.quad(a, d, c, b, 0.8, 0.8, 0.7, 0.7, A.w, B.w, B.w, A.w);
  }
}
/* a small heap of flat stones, each left by somebody who passed */
function cairn(M, x, z, n, big = 1) { for (let i = 0; i < n; i++) { const r = (0.17 - i * 0.028) * big; M.ink(i % 2 ? 0x8f8c82 : 0x77766f, SURF.stone, 0.14).box(x + (M.rnd() - 0.5) * 0.04, 0.04 * big + i * 0.075 * big, z + (M.rnd() - 0.5) * 0.04, r, 0.037 * big, r * 0.8, M.rnd() * 3, 1); } }
/* a traveller's lantern set down on the step: its panes are lit by night */
function lantern(M, x, z) { M.ink(0x2c2a28, SURF.plain, 0.04).box(x, 0.2, z, 0.075, 0.015, 0.075, 0.4, 1).box(x, 0.43, z, 0.085, 0.015, 0.085, 0.4, 1).box(x, 0.47, z, 0.03, 0.03, 0.03, 0.4, 1); M.ink(0xffc070, SURF.window, 0).box(x, 0.315, z, 0.06, 0.1, 0.06, 0.4, 1); }
/* a hazel wand pushed into the ground with ribbons tied to it */
function wand(M, x, z, h, cols) { M.ink(0x6b5236, SURF.wood, 0.1); rod(M, [x, -0.1, z], [x + 0.06, h, z + 0.03], 0.014); cols.forEach((c, i) => { const y = h - 0.05 - i * 0.14; M.ink(c, SURF.cloth, 0.05).cloth([x + 0.05, y, z + 0.03], [x + 0.05, y - 0.05, z + 0.03], [x + 0.3, y - 0.2 - i * 0.03, z + 0.14], [x + 0.3, y - 0.13 - i * 0.03, z + 0.14], 0.9); }); }
/* one thing of its own place at each, at the kerb on the shrine's right hand */
const OWN = {
  /* an oar leaned on the shaft */
  'shrine:hamlet'(M) { M.ink(0x8a6f4c, SURF.wood, 0.1); rod(M, [0.62, 0.6, 0.3], [0.33, 2.25, 0.12], 0.022); M.ink(0x7b6242, SURF.wood, 0.1).box(0.3, 2.5, 0.105, 0.075, 0.27, 0.012, 0.3, 1); },
  /* river stones, wet and dark, in a second ring */
  'shrine:falls'(M) { for (let i = 0; i < 9; i++) { const a = 0.9 + i * 0.5; M.ink(0x4c5552, SURF.stone, 0.18).box(Math.cos(a) * 1.78, 0.05, Math.sin(a) * 1.78, 0.11, 0.06, 0.08, a, 1); } },
  /* two more pieces of the ruin's carving, carried down */
  'shrine:tall'(M) { M.ink(0x938d80, SURF.carved, 0.1).box(1.28, 0.14, -0.3, 0.2, 0.14, 0.15, 0.5).box(1.2, 0.36, -0.28, 0.13, 0.08, 0.11, 1.1); },
  /* a charred beam of the farm, stood against it */
  'shrine:farm'(M) { M.ink(0x211d1a, SURF.wood, 0.12); rod(M, [0.75, 0.55, 0.42], [0.3, 2.05, 0.2], 0.05); },
  /* a small millstone laid at the kerb */
  'shrine:mill'(M) { M.ink(0x9a958a, SURF.stone, 0.1).drum(1.22, 0, 0.5, 0.36, 0.36, 0.13, 10, true); M.ink(0x3a3733, SURF.plain, 0.05).box(1.22, 0.132, 0.5, 0.05, 0.004, 0.05, 0.3, 1); },
  /* a soldier's spear stood up, with a pennon */
  'shrine:camp'(M) { M.ink(0x6b5236, SURF.wood, 0.1); rod(M, [1.2, -0.1, 0.45], [1.24, 2.3, 0.47], 0.016); M.ink(0x9aa0a8, SURF.plain, 0.05); rod(M, [1.24, 2.3, 0.47], [1.245, 2.52, 0.472], 0.012); M.ink(0x8a2f2a, SURF.cloth, 0.05).cloth([1.25, 2.26, 0.47], [1.25, 2.06, 0.47], [1.62, 2.1, 0.55], [1.62, 2.16, 0.55], 1.1); },
  /* a bleached branch off the tide line, and a second shell */
  'shrine:spit'(M) { M.ink(0xb9b2a2, SURF.wood, 0.1); rod(M, [0.95, 0.08, 0.75], [1.55, 0.3, 0.1], 0.035); rod(M, [1.3, 0.2, 0.38], [1.42, 0.62, 0.52], 0.02); M.ink(0xe6dccb, SURF.plain, 0.05).drum(1.05, 0, 0.3, 0.08, 0.02, 0.04, 7, true); },
  /* two walking staffs left by ones who came over the pass */
  'shrine:passfoot'(M) { M.ink(0x7a5f3e, SURF.wood, 0.1); rod(M, [0.7, 0.58, 0.3], [0.31, 1.95, 0.14], 0.018); rod(M, [0.58, 0.6, 0.52], [0.2, 1.75, 0.3], 0.016); },
  /* the meadow's flowers, laid on every stone of the kerb */
  'shrine:meadow'(M) { for (let i = 0; i < 14; i++) { const a = i * 0.449 + 0.2; M.ink([0x8e6bb5, 0xd9c75a, 0xe8e4d8][i % 3], SURF.plain, 0.06).box(Math.cos(a) * 1.5, 0.17, Math.sin(a) * 1.5, 0.035, 0.02, 0.035, a, 1); } },
  /* the scarp's own stone, heaped high */
  'shrine:scarp'(M) { cairn(M, 1.3, -0.35, 6, 1.5); },
  /* a coil of the bridge's rope and a plank of its deck */
  'shrine:droichead'(M) { M.ink(0xa58f66, SURF.wood, 0.1).drum(1.25, 0, 0.45, 0.2, 0.19, 0.07, 9, true).drum(1.25, 0.07, 0.45, 0.16, 0.15, 0.06, 9, true); M.ink(0x6f5a40, SURF.wood, 0.12); rod(M, [0.8, 0.55, -0.4], [1.5, 0.06, -0.55], 0.06); },
  /* the crypt hill's, the first of them: a second cairn, old and mossed */
  crypt(M) { cairn(M, 1.25, -0.4, 5, 1.2); },
};
const LANTERN = { 'shrine:hamlet': 1, 'shrine:camp': 1, 'shrine:passfoot': 1, 'shrine:droichead': 1, crypt: 1 }, WAND = { 'shrine:falls': 1, 'shrine:mill': 1, 'shrine:spit': 1, 'shrine:meadow': 1, 'shrine:scarp': 1, 'shrine:tall': 1, 'shrine:farm': 1 };

/* ---- its light, seen across a valley: one mesh a region, every shrine of it in the one draw ----
   glint   a small star in the ring: pale and slow before the shrine is found, warm and half as big again after;
   column  warm air standing 22 m over a lit one, faint, a ribbon turned to the eye;
   sparks  a dozen motes going up it.
   None is ever smaller on screen than a few pixels (`uPx`), which is what shows one from 150 m and from 300; and each is
   a little over the day's own light and no more, so that bloom takes it as a star and not as a blob (the Warden's
   embers, CLAUDE.md). Whether a shrine is lit is read each frame from its ember, which game/rest.js shows and hides. */
export const BEACON = { tall: 22, sparks: 12, max: 12 };
const BVERT = /* glsl */`
${HEAD}
attribute vec4 aC; attribute vec4 aP;
uniform float uPx; uniform float uLitv[${BEACON.max}];
varying vec2 vUV; varying float vKind; varying float vLit; varying float vA; varying vec3 vW;
void main(){
  vKind = position.z; vUV = position.xy; float lit = uLitv[int(aC.w + 0.5)]; vLit = lit;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 P = aC.xyz; float a = 1.0; float dist = distance(cameraPosition, aC.xyz), px = dist * uPx / projectionMatrix[1][1];
  if (position.z < 0.5) {
    /* the glint: small close to, where the stone itself is seen; never under a few pixels far off */
    float h = mix(0.16, 0.5, smoothstep(5.0, 40.0, dist)) * mix(1.0, 1.5, lit); h = max(h, px * mix(6.5, 10.0, lit));
    float tw = 0.5 + 0.5 * sin(uTime * mix(0.9, 2.3, lit) + aP.x * 40.0), tw2 = 0.5 + 0.5 * sin(uTime * 5.1 + aP.x * 17.0);
    a = mix(0.5 + 0.5 * tw * tw, 0.8 + 0.14 * tw + 0.06 * tw2, lit) * mix(0.55, 1.0, smoothstep(4.0, 30.0, dist));
    P += (R * position.x + Up * position.y) * h;
  } else if (position.z < 1.5) {
    /* the column: from the ember up, wider and fainter as it climbs */
    vec3 B = aC.xyz - vec3(0.0, aP.y, 0.0); float v = position.y; P = B + vec3(0.0, v * ${BEACON.tall.toFixed(1)}, 0.0);
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - P));
    float w = 0.12 + 0.5 * v, wd = max(w, px * 2.6); a = lit * max(w / wd, 0.45) * smoothstep(2.5, 9.0, dist);
    P += side * position.x * wd; P.x += 0.25 * v * sin(uTime * 0.6 + v * 3.0 + aP.x * 9.0);
  } else {
    /* a spark: aP = phase, drop to the ember, pace, angle */
    vec3 B = aC.xyz - vec3(0.0, aP.y, 0.0); float k = fract(aP.x + uTime * aP.z), hgt = k * ${BEACON.tall.toFixed(1)} * 0.8;
    float ang = aP.w + hgt * 0.7 + uTime * 0.4, rad = 0.1 + 0.05 * hgt;
    P = B + vec3(cos(ang) * rad, hgt, sin(ang) * rad);
    float h = max(0.035, px * 1.3); a = lit * smoothstep(0.0, 0.06, k) * (1.0 - k) * (1.0 - k) * min(1.0, 0.035 / h * 3.0 + 0.35);
    P += (R * position.x + Up * position.y) * h;
  }
  vA = a; vW = P;
  gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
}`;
const BFRAG = /* glsl */`
${HEAD}
${FOG}
uniform float uDay;
varying vec2 vUV; varying float vKind; varying float vLit; varying float vA; varying vec3 vW;
void main(){
  float a = vA; vec3 c; vec3 warm = mix(vec3(1.0, 0.6, 0.2), vec3(0.62, 0.3, 1.0), uCorrupt);
  if (vKind < 0.5) {
    float r = length(vUV), core = exp(-r * r * 11.0), edge = max(0.0, 1.0 - r);
    float rays = (exp(-abs(vUV.x) * 16.0) + exp(-abs(vUV.y) * 16.0)) * edge * edge;
    float halo = edge * edge * 0.22;
    a *= clamp(core + rays * mix(0.35, 0.6, vLit) + halo * vLit, 0.0, 1.0);
    c = mix(vec3(0.8, 0.9, 1.0) * (0.8 + 1.5 * uDay), warm * (1.7 + 1.3 * uDay) + vec3(0.5) * core, vLit);
  } else if (vKind < 1.5) {
    float e = 1.0 - vUV.x * vUV.x, v = vUV.y;
    a *= e * e * pow(max(1.0 - v, 0.0), 1.4) * smoothstep(0.0, 0.03, v) * (0.75 + 0.25 * sin(v * 23.0 - uTime * 2.2)) * 0.62;
    c = vec3(1.0, 0.5, 0.13) * (1.0 + 0.55 * uDay);
  } else {
    float r = length(vUV); a *= max(0.0, 1.0 - r * r);
    c = warm * (1.9 + 1.5 * uDay);
  }
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(c, applyFog(c, vW), vKind > 0.5 && vKind < 1.5 ? 0.3 : 0.5), a);
}`;
const _size = new THREE.Vector2();
const LIGHTS = {};   /* by region, as its shrines are raised: [{ at: [x, y, z] the ring's middle, drop to the ember, ember, id }] */
function beacon(region) {
  const L = LIGHTS[region] || [], pos = [], C = [], P = [], idx = [], rnd = M_rnd(3512 + region.length);
  const quad = (kind, c, p, x0 = -1, y0 = -1) => { const v0 = pos.length / 3; for (const q of [[x0, y0], [1, y0], [x0, 1], [1, 1]]) { pos.push(q[0], q[1], kind); C.push(...c); P.push(...p); } idx.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2); };
  L.slice(0, BEACON.max).forEach((l, i) => {
    const c = [l.at[0], l.at[1], l.at[2], i], ph = rnd();
    quad(1, c, [ph, l.drop, 0, 0], -1, 0);
    for (let k = 0; k < BEACON.sparks; k++) quad(2, c, [rnd(), l.drop, 0.05 + rnd() * 0.05, rnd() * 6.2832]);
    quad(0, c, [ph, l.drop, 0, 0]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 4)); g.setIndex(idx);
  const u = { ...U, uPx: { value: 2 / 720 }, uDay: { value: 1 }, uLitv: { value: new Array(BEACON.max).fill(0) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BVERT, fragmentShader: BFRAG, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.matrixAutoUpdate = false; mesh.name = 'wayshrines:' + region; mesh.castShadow = false;
  /* each frame it is drawn: which are lit, the hour's light, the picture's height; and the sound of the nearest */
  mesh.onBeforeRender = (renderer) => {
    const sun = U.uSunColor.value, sky = U.uSkyColor.value;
    u.uDay.value = Math.min(1.6, Math.max(0.25 * sun.r + 1.2 * sky.r, 0.25 * sun.g + 1.2 * sky.g, 0.25 * sun.b + 1.2 * sky.b));
    u.uPx.value = 2 / Math.max(renderer.getDrawingBufferSize(_size).y, 1);
    L.forEach((l, i) => { if (i < BEACON.max) u.uLitv.value[i] = l.ember.visible ? 1 : 0; });
    hum(L);
  };
  return mesh;
}
function M_rnd(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/* ---- heard, near one: a low hum from the stone, and from a lit one a small chime over it now and then. Quiet: it is
   under the wind at fifteen metres and gone at thirty. A sound's own rolls are cosmetic ---- */
const { def, tone } = KIT;
def('shrine_hum', 3.2, 0.3, (v, t, p) => { tone(v, t, { f: 98 * p, dur: 3.1, a: 1.2, hump: 1, vol: 0.1 }); tone(v, t, { f: 147.2 * p, dur: 3.0, a: 1.4, hump: 1, vol: 0.05 }); tone(v, t + 0.3, { f: 196.6 * p, dur: 2.4, a: 1.0, hump: 1, vol: 0.025 }); }, true);
def('shrine_chime', 1.8, 0.45, (v, t, p) => { tone(v, t, { type: 'triangle', f: 1174.7 * p, dur: 1.6, a: 0.004, vol: 0.05 }); tone(v, t, { f: 2349.3 * p, dur: 0.7, a: 0.003, vol: 0.02 }); tone(v, t + 0.42, { type: 'triangle', f: 1568 * p, dur: 1.3, a: 0.004, vol: 0.03 }); }, true);
export const HUM = { near: 26, every: 3.4, chime: [7, 13] };
let humAt = -1e9, chimeAt = 0;
function hum(L) {
  const p = G.player, s = G.sound; if (!p || !s || !G.started) return; const t = G.t;
  if (t < humAt) humAt = -1e9;   /* the clock was set back (a new game, a jump-in) */
  if (t - humAt < HUM.every) return;
  let best = null, bd = HUM.near; for (const l of L) { const d = Math.hypot(l.at[0] - p.pos.x, l.at[2] - p.pos.z); if (d < bd) { bd = d; best = l; } }
  if (!best) return; humAt = t; const at = { x: best.at[0], y: best.at[1] - best.drop, z: best.at[2] };
  s.play('shrine_hum', { at, vol: best.ember.visible ? 1 : 0.7, pitch: best.ember.visible ? 1 : 0.84 });
  if (best.ember.visible && t >= chimeAt) { chimeAt = t + HUM.chime[0] + Math.random() * (HUM.chime[1] - HUM.chime[0]); s.play('shrine_chime', { at, pitch: [1, 1.122, 0.841, 1.335][Math.floor(Math.random() * 4)] }); }
}

/* one shrine raised: its stone and cloth one mesh, its ember another (`rest:<id>`, which a rest shows and hides). With
   `mine` unset it is one of this module's and its light is kept here; the crypt hill's (world/build.js) is raised by the
   same hand and kept by game/rest.js as it always was. `y0`, if given, is the ground it is set on */
export function raiseShrine(g, zone, w, region, n, mine = true, y0) {
  const H = Land.heightAt; let y = y0; if (y === undefined) { y = H(w.x, w.z); for (let a = 0; a < 8; a++) y = Math.min(y, H(w.x + Math.cos(a * 0.785) * 0.75, w.z + Math.sin(a * 0.785) * 0.75)); }
  const yaw = Math.atan2(-w.to[0], -w.to[1]) + (w.turn || 0), M = new Mesher(34870 + n * 7), E = new Mesher(34871 + n * 7);
  /* the mesh builder turns only about y: a lean is set into its matrix by hand, for the stone and its ember alike */
  const lean = w.lean || [0, 0], set = (m) => m.m.makeRotationFromEuler(new THREE.Euler(lean[0], yaw, lean[1], 'YXZ')).setPosition(w.x, y, w.z);
  set(M); set(E);
  const cap = w.cap || w.stone;
  /* two steps and the eight-sided foot; nothing stands on the steps (the foot's solid keeps a body off them) */
  M.ink(w.stone, SURF.stone, 0.16).drum(0, -0.4, 0, 1.16, 1.12, 0.52, 8, true).drum(0, -0.3, 0, 0.97, 0.94, 0.58, 8, true);
  M.ink(w.stone, SURF.stone, 0.14).drum(0, -0.4, 0, 0.75, 0.6, 1.0, 8, true);
  /* a kerb of small stones round it, open on the side one comes from, with a taller stone at each side of the way in */
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i + 0.5) / 14 * 6.2832, gate = i === 0 || i === 13; if (!gate && Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < 0.5) continue;
    const r = 1.5 + (M.rnd() - 0.5) * 0.08, hgt = gate ? 0.3 : 0.07 + M.rnd() * 0.05;
    M.ink(gate ? cap : M.rnd() < 0.5 ? 0x8a877e : 0x74736c, SURF.stone, 0.16); if (gate) M.drum(Math.cos(a) * r, -0.2, Math.sin(a) * r, 0.12, 0.07, 0.62, 5, true); else { const q = 0.11 + M.rnd() * 0.06; M.drum(Math.cos(a) * r, -0.15, Math.sin(a) * r, q, q * 0.55, 0.15 + hgt * 2, 5 + (i % 2), true); }
  }
  /* the shaft: a moulding, then four faces that narrow as they rise, and a neck under the basin */
  M.ink(w.stone, SURF.stone, 0.12); taper(M, 0.6, 0.74, 0.37, 0.31); M.ink(w.stone, SURF.stone, 0.14); taper(M, 0.74, 2.3, 0.29, 0.225, false);
  M.ink(cap, SURF.stone, 0.1).box(0, 2.33, 0, 0.275, 0.035, 0.275, 0, 1);
  /* cut into it: the gates' writing down the front and the back, in a sunk panel, and down each side a plait of three
     strands (a knot of this game's own: each strand goes over one and under one, so every crossing is drawn broken) */
  const hw = (v) => 0.29 + (0.225 - 0.29) * (v - 0.74) / 1.56;
  for (const a of [0, Math.PI]) {
    const s = Math.sin(a), c = Math.cos(a), P = (u, v, e) => [s * (hw(v) + e) + c * u, v, c * (hw(v) + e) - s * u], bar = (u0, u1, v0, v1) => face(M, P(u0, v0, 0.009), P(u1, v0, 0.009), P(u1, v1, 0.009), P(u0, v1, 0.009), s, 0, c);
    M.ink(0x45423d, SURF.plain, 0.06); face(M, P(-0.13, 0.9, 0.005), P(0.13, 0.9, 0.005), P(0.115, 2.18, 0.005), P(-0.115, 2.18, 0.005), s, 0, c);
    /* the writing: seven signs down the panel, each a few short bars and sometimes an upright through them, as the gates' is */
    for (let i = 0; i < 7; i++) {
      const v = 2.0 - i * 0.165; M.ink(0xd8b25a, SURF.gilt, 0.05); let any = false;
      for (let r = 0; r < 4; r++) if (M.rnd() < 0.62 || (r === 3 && !any)) { any = true; const l = M.rnd() < 0.3 ? -0.02 : -0.07, rr = M.rnd() < 0.3 ? 0.02 : 0.07; bar(l, rr, v + r * 0.03, v + r * 0.03 + 0.014); }
      if (M.rnd() < 0.45) bar(-0.008, 0.008, v - 0.004, v + 0.108);
    }
  }
  for (const a of [Math.PI / 2, -Math.PI / 2]) {
    const s = Math.sin(a), c = Math.cos(a), P = (u, v, e) => [s * (hw(v) + e) + c * u, v, c * (hw(v) + e) - s * u], N = 18, v0 = 0.95, v1 = 2.14;
    for (let st = 0; st < 3; st++) for (let k = 0; k < N; k++) {
      const f = (q) => 0.105 * Math.sin(q / N * Math.PI * 3 + st * 2.0944), under = Math.cos(k / N * Math.PI * 3 + st * 2.0944 + 0.25) * (k % 2 ? 1 : -1) > 0.55; if (under) continue;
      const ya = v0 + (v1 - v0) * k / N, yb = v0 + (v1 - v0) * (k + 1) / N, ua = f(k), ub = f(k + 1), wd = 0.015;
      M.ink(st === 1 ? 0xd8b25a : 0x9a7f3c, SURF.gilt, 0.05); face(M, P(ua - wd, ya, 0.007), P(ua + wd, ya, 0.007), P(ub + wd, yb, 0.007), P(ub - wd, yb, 0.007), s, 0, c);
    }
    M.ink(0xb99a4a, SURF.gilt, 0.05); for (const v of [0.86, 2.2]) face(M, P(-0.17, v, 0.007), P(0.17, v, 0.007), P(0.17, v + 0.03, 0.007), P(-0.17, v + 0.03, 0.007), s, 0, c);
  }
  /* the basin the ember lies in, carved with a lip, sooted inside; four posts; the slab over them */
  M.ink(w.stone, SURF.stone, 0.12).drum(0, 2.365, 0, 0.2, 0.36, 0.15, 8, true); M.ink(cap, SURF.stone, 0.1).drum(0, 2.515, 0, 0.37, 0.33, 0.035, 8, false);
  M.ink(0x1c1a18, SURF.plain, 0.04).drum(0, 2.52, 0, 0.3, 0.3, 0.012, 8, true);
  for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.ink(w.stone, SURF.stone, 0.1).box(px * 0.25, 2.72, pz * 0.25, 0.042, 0.2, 0.042, 0, 1);
  M.ink(w.stone, SURF.stone, 0.12).box(0, 2.96, 0, 0.47, 0.045, 0.47); M.ink(0xb99a4a, SURF.gilt, 0.05).box(0, 2.96, 0, 0.474, 0.012, 0.474, 0, 1);
  /* the cap: steep, with an eave, and a neck; and on it the ring, which is what one learns to look for */
  M.ink(cap, SURF.stone, 0.12); taper(M, 3.005, 3.72, 0.43, 0.1); M.box(0, 3.78, 0, 0.085, 0.07, 0.085, 0, 1);
  M.ink(cap, SURF.stone, 0.1); hoop(M, 0, 4.27, 0.27, 0.43, 0.075, 12);
  M.ink(0xb99a4a, SURF.gilt, 0.05); hoop(M, 0, 4.27, 0.3, 0.318, 0.0765, 12);
  /* the pale stone hung in the ring, which the glint comes from */
  M.ink(0x3a3733, SURF.plain, 0.04); rod(M, [0, 4.36, 0], [0, 4.54, 0], 0.008);
  M.ink(0xdfe9f2, SURF.plain, 0.03).drum(0, 4.27, 0, 0.075, 0, 0.1, 4, false); for (let i = 0; i < 4; i++) { const a0 = i * 1.5708, a1 = a0 + 1.5708; M.tri([Math.cos(a0) * 0.075, 4.27, Math.sin(a0) * 0.075], [Math.cos(a1) * 0.075, 4.27, Math.sin(a1) * 0.075], [0, 4.17, 0], 0.8, 0.8, 0.65); }
  /* lichen: pale and ochre scabs on the shaft and the foot, more of them the longer nobody has come */
  const k = Math.round((w.lichen || 0) * 13);
  for (let i = 0; i < k; i++) {
    const side = Math.floor(M.rnd() * 4), u = (M.rnd() - 0.5) * 0.36, v = 0.8 + M.rnd() * 1.4, s = 0.03 + M.rnd() * 0.05, c = M.rnd() < 0.5 ? 0x8f9478 : M.rnd() < 0.5 ? 0xa39a66 : 0x7f8a72, a = side * Math.PI / 2;
    M.ink(c, SURF.plain, 0.1).box(Math.sin(a) * (hw(v) + 0.008) + Math.cos(a) * u, v, Math.cos(a) * (hw(v) + 0.008) - Math.sin(a) * u, s, s * (0.7 + M.rnd() * 0.8), 0.006, a, 1);
  }
  for (let i = 0; i < Math.round(k / 2); i++) { const a = M.rnd() * 6.283, r = 0.4 + M.rnd() * 0.16; M.ink(M.rnd() < 0.6 ? 0x5f7a45 : 0x8f9478, SURF.plain, 0.12).box(Math.cos(a) * r, 0.603, Math.sin(a) * r, 0.05 + M.rnd() * 0.06, 0.006, 0.04 + M.rnd() * 0.05, a, 1); }
  /* a ribbon tied round the shaft, its tail down one side */
  if (w.ribbon) { const h = hw(1.52) + 0.012; M.ink(w.ribbon, SURF.cloth, 0.05).box(0, 1.52, 0, h, 0.03, h, 0, 1); M.cloth([h + 0.01, 1.52, -0.05], [h + 0.01, 1.52, 0.05], [h + 0.04, 1.02, 0.07], [h + 0.04, 1.0, -0.03], 0.5); }
  /* the ribbons, flying down the wind from the ring's lee side, none longer than the shrine is tall: the rose is every shrine's, so it is learned */
  if (w.still) { M.ink(ROSE, SURF.cloth, 0.05); for (const [x, len, wd, c] of [[-0.42, 1.5, 0.075, ROSE], [0.42, 1.15, 0.07, ROSE2], [-0.36, 0.9, 0.055, ROSE2], [0.37, 1.7, 0.06, ROSE]]) { const y1 = 4.24, o = x * 0.32; M.ink(c, SURF.cloth, 0.05).cloth([x, y1, -wd], [x, y1, wd], [x + o, y1 - len, wd * 0.5], [x + o, y1 - len, -wd * 0.5], 0.12); } }
  else { const W = U.uWind.value, wn = Math.hypot(W.x, W.y) || 1, c = Math.cos(yaw), s = Math.sin(yaw), wx = (W.x * c - W.y * s) / wn, wz = (W.x * s + W.y * c) / wn;
    for (const [dy, len, wide, drop, c1, c2, ph] of [[0.19, 2.7, 0.2, 0.9, ROSE, ROSE2, 0.4], [0.05, 1.9, 0.16, 0.95, ROSE2, ROSE, 2.3], [-0.1, 2.2, 0.15, 1.25, ROSE, ROSE, 4.1], [-0.2, 1.3, 0.13, 0.95, ROSE2, ROSE2, 5.6]]) ribbon(M, [wx * 0.41, 4.27 + dy, wz * 0.41], wx, wz, len * (0.92 + 0.16 * M.rnd()), wide, drop, c1, c2, ph + n); }
  /* what travellers left: a thing on the foot at the shrine's left hand (clear of one who sits against its front), a
     cairn at the kerb, a lantern or a wand of ribbons, and the one thing of its own place */
  if (GIFTS[w.gift]) GIFTS[w.gift](M, -0.44, 0.02);
  cairn(M, -1.32, 0.5, 3 + Math.round((w.lichen || 0) * 2));
  if (LANTERN[w.id]) lantern(M, -0.85, -0.42); if (WAND[w.id]) wand(M, -1.25, -0.5, 1.25, [ROSE, w.ribbon || 0xe8e4d8, ROSE2]);
  if (OWN[w.id]) OWN[w.id](M);
  const mesh = M.mesh(w.id); g.add(mesh);
  E.ink(0xffb050, SURF.ember, 0).drum(0, SHRINE.ember - 0.1, 0, 0.2, 0.13, 0.13, 6, true).drum(0, SHRINE.ember + 0.03, 0, 0.11, 0, 0.2, 5, false); const ember = E.mesh('rest:' + w.id); ember.castShadow = false; g.add(ember);
  /* solid as drawn: a column of its foot's width to part way up the cap, with footing there for one who comes down on it */
  zone.circle(w.x, w.z, SHRINE.r, y - 1, y + SHRINE.top); zone.floor(w.x, w.z, 0.45, 0.45, yaw, y + SHRINE.top);
  const top = new THREE.Vector3(0, 4.27, 0).applyMatrix4(M.m);
  (LIGHTS[region] = LIGHTS[region] || []).push({ id: w.id, at: [top.x, top.y, top.z], drop: 4.27 - SHRINE.ember, ember });
  const lamp = { x: w.x, y: y + SHRINE.ember, z: w.z, big: true, zone: region, rest: w.id };
  if (!mine) return { ember, lamp, y };
  LIT[w.id] = { ember, lamp };
  const lit = found(w.id); light(w, lit);
  return { id: w.id, x: w.x, z: w.z, r: SHRINE.reach, label: lit ? SHRINE.rest : SHRINE.dark, act: 'rest', arg: w.id };
}

/* a region's shrines, built into `g` and made solid in `zone`: what it returns is the region's to hand on (`spots`) */
export function buildWayshrines(g, zone, region) {
  give();
  return raiseShrines(g, zone, WAYSHRINES[region] || [], region, region === 'vale' ? 0 : region === 'ironhaven' ? 40 : 20);
}
export function raiseShrines(g, zone, rows, region, n) {
  const spots = rows.map((w, i) => raiseShrine(g, zone, w, region, i + n, true, w.y));
  g.add(beacon(region));   /* the light of every one of the region's, the crypt hill's with the vale's */
  return { spots };
}
