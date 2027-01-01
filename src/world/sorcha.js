/* global THREE */
// Sorcha, the inn's girl, and the wall of tags (Session 3962; docs/story/the-deepwood-lines.md, section 3, chosen by Michael on 28 Dec 2026, #3444). Every word she says is
// in game/wick-folk-words.js. Tag Nine, the errand that begins with her, is game/tagnine.js.
//   the wall     a board of hooks in the inn's front room: by the yard door as you first come; empty once the horses are sold, and the halves in a box on her knee; moved to
//                the wall that faces the door once they are kept. Each half can be read (the page's section 11). It changes when the town does.
//   her day      on the stool by the wall from seven until half past eight, and then up the inn's stair
//   your half    a tag with your name on it, if you leave one: she is up off the stool the next time you come in after Ironhaven
import { G } from '../game/ctx.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { give, has, sat, sit, sitter, take } from '../game/sitters.js';
import { rider, town } from '../game/wick.js';
import { SORCHA } from '../game/wick-folk-words.js';
import { began, handed } from '../game/tagnine.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { INN } from './hearthwick.js';
import { Mesher, SURF } from './kit.js';
import { between, box, drum, floorAt, resident, thing } from './wickprops.js';

const met = () => sit('sorcha:met'), once = (k) => () => { met(); sit('sorcha:' + k); }, owes = () => !!sat('sorcha:left') && !!sat('sorcha:north') && !sat('sorcha:fits');
G.on('region', (id) => { if (id === 'ironhaven' && sat('sorcha:left')) sit('sorcha:north'); });
export const Sorcha = sitter('sorcha', { words: SORCHA, when: {
  'The first time': () => true,
  'Any other time': () => !!sat('sorcha:met'),
  'You told Wat to sell: once': () => town() === 'sell' && !sat('sorcha:sold'),
  'You told Wat to keep them: once': () => town() === 'keep' && !sat('sorcha:kept'),
  'You said sell, and the quiet rider has come: once': () => town() === 'sell' && !!rider() && !sat('sorcha:ridersold'),
  'You said keep, and the quiet rider has come: once': () => town() === 'keep' && !!rider() && !sat('sorcha:riderkept'),
  'You left your name with her, and have been to Ironhaven since: once': owes,
  'you have not asked': () => !sat('sorcha:whose') /* and until you know: a question stays (Session 4165) */,
  'you have the other half of nine, and have not given it to her': () => has('half_tag_nine') && !sat('sorcha:whose'),
  'you have not left your name': () => !sat('sorcha:left'),
  'you have not told Aoife': () => !sat('aoife:told'),
}, does: {
  first: met, sold: once('sold'), kept: once('kept'), ridersold: once('ridersold'), riderkept: once('riderkept'),
  nine: () => { sit('sorcha:nine'); began(); },
  week: () => { if (!sat('sorcha:left')) { sit('sorcha:left'); give('half_tag'); } },
  mine: met, fits: () => { if (!sat('sorcha:fits')) { sit('sorcha:fits'); take('half_tag'); give('whole_tag'); } },
  whose: () => { sit('sorcha:whose'); take('half_tag_nine'); }, alive: handed, floury: handed,
} });

/* ---- the inn's own frame (world/hearthwick.js, `inn`): turned half round, so its front is toward +z */
const P = (lx, lz) => [INN.x - lx, INN.z - lz], yaw = (dx, dz) => Math.atan2(dx, dz) /* faces a direction given in the inn's frame */;
const STOOL = [-7.62, -1.05], HIGH = 0.46, UP = [-6.7, -0.75];
/* the two walls: where the board's middle is, and which way it faces */
const WALLS = { side: { at: [-8.57, -1.12], out: [1, 0] }, door: { at: [-0.98, 5.07], out: [0, -1] } };
const TAGS = ['Two nights.', 'Till Stoneday.', 'Don’t unsaddle him.', 'A week.', 'A week.', 'A week.'];
/* what hangs there. [along, what] */
function board(M, F, w, full) {
  const [ox, oz] = w.out, [bx, bz] = w.at, tx = -oz, tz = ox, q = (a, o) => P(bx + tx * a + ox * o, bz + tz * a + oz * o), put = (a, y, o, ha, hy, ho, tilt = 0) => { const [x, z] = q(a, o); const t = tx !== 0; M.box(x, F + y, z, t ? ha : ho, hy, t ? ho : ha, tilt); };
  M.ink(0x4e3724, SURF.wood, 0.1); put(0, 1.72, 0.02, 0.98, 0.075, 0.02); put(0, 1.36, 0.02, 0.98, 0.06, 0.02);
  for (const [y, n, off] of [[1.72, 6, 0], [1.36, 6, 0.15]]) for (let i = 0; i < n; i++) {
    const a = -0.8 + i * 0.3 + off, k = (y > 1.5 ? 0 : 6) + i; M.ink(0x2a2826, SURF.plain, 0.05); put(a, y, 0.07, 0.008, 0.008, 0.035); put(a, y + 0.014, 0.105, 0.008, 0.02, 0.007); if (!full || k > 9) continue;
    /* half a tag on a loop of string: its lower edge is where it was torn */
    M.ink(0xa89a78, SURF.plain, 0.04); put(a, y - 0.05, 0.1, 0.003, 0.06, 0.003); M.ink(k === 8 ? 0xe6dcc4 : 0xd8caa4, SURF.plain, 0.05); put(a, y - 0.155, 0.1, 0.044, 0.045, 0.004); put(a - 0.022, y - 0.21, 0.1, 0.02, 0.014, 0.004); put(a + 0.03, y - 0.205, 0.1, 0.01, 0.008, 0.004);
    if (k !== 8) { M.ink(0x4a4034, SURF.plain, 0); put(a, y - 0.142, 0.106, 0.028, 0.004, 0.001); put(a - 0.006, y - 0.164, 0.106, 0.021, 0.004, 0.001); }
  }
  if (!full) return;
  /* what they were torn for: packs, a rolled blanket, a hat on a case, under the board along the wall's foot */
  const pack = (a, h, r, hex) => { M.ink(hex, SURF.cloth, 0.12); put(a, h / 2, 0.24, r, h / 2, 0.13); put(a, h + 0.03, 0.24, r * 0.72, 0.04, 0.1); M.ink(0x3a2a1a, SURF.wood, 0.05); put(a - r * 0.5, h / 2, 0.375, 0.016, h / 2, 0.006); put(a + r * 0.5, h / 2, 0.375, 0.016, h / 2, 0.006); };
  pack(-0.74, 0.46, 0.18, 0x6a5538); pack(-0.3, 0.38, 0.17, 0x4f5a4a); pack(0.66, 0.42, 0.17, 0x75614a); M.ink(0x5a3a24, SURF.wood, 0.08); put(0.18, 0.14, 0.22, 0.2, 0.14, 0.14); { const [x, z] = q(0.18, 0.22); M.ink(0x3c3a36, SURF.cloth, 0.06).drum(x, F + 0.28, z, 0.17, 0.16, 0.02, 12, true).drum(x, F + 0.3, z, 0.09, 0.08, 0.1, 12, true); }
}
function make(T) {
  const F = T.F = floorAt(...P(...STOOL)), wp = (lx, y, lz) => { const q = P(lx, lz); return { x: q[0], y: F + y, z: q[1] }; }, zone = G.Zones.deepwood;
  /* lit as the room is: its hearth and its three lanterns */
  const lit = { ...wp(-3.5, 0.9, 4.2), r: 4.6, base: 0.22, also: [[-5.8, -2.6, 2.2, 3.0], [-0.8, 0.9, 2.2, 3.0], [1.0, -3.6, 2.2, 2.2]].map(([x, z, y, r]) => ({ ...wp(x, y, z), r, base: 0.22 })) };
  T.wall = {}; for (const [k, w, full] of [['before', WALLS.side, true], ['sell', WALLS.side, false], ['keep', WALLS.door, true]]) { const M = new Mesher(3962); M.lit = lit; M.at(0, 0, 0); board(M, F, w, full); T.wall[k] = T.add(M.mesh('hearthwick:tags:' + k)); }
  { const M = new Mesher(3963), [x, z] = P(...STOOL); M.lit = lit; M.at(x, F, z); M.ink(0x5a4028, SURF.wood).drum(0, HIGH - 0.05, 0, 0.18, 0.18, 0.05, 10, true); M.ink(0x3e2c1c, SURF.wood); for (let i = 0; i < 3; i++) M.box(Math.cos(i * 2.1) * 0.12, (HIGH - 0.05) / 2, Math.sin(i * 2.1) * 0.12, 0.022, (HIGH - 0.05) / 2, 0.022); T.add(M.mesh('hearthwick:tagstool')); zone.circle(x, z, 0.18, F - 1, F + HIGH); }
  /* on her knee: a hatbox with its string and its tag, or the box of halves */
  T.hat = T.add(thing([[drum(0.145, 0.145, 0.17, 0, 0, 0, 18), 0x8a5a4a], [drum(0.153, 0.153, 0.045, 0, 0.085, 0, 18), 0x74483a], [box(0.012, 0.2, 0.312, 0, 0.005, 0), 0xd8caa4], [box(0.31, 0.012, 0.012, 0, 0.112, 0), 0xd8caa4], [box(0.06, 0.004, 0.09, 0.05, 0.115, -0.07, 0.4), 0xe6dcc4]]));
  T.halves = T.add(thing([[box(0.29, 0.012, 0.2, 0, -0.06, 0), 0x6a4a2e], ...[[0.29, 0.012, 0, 0.1], [0.29, 0.012, 0, -0.1]].map(([a, , , z]) => [box(a, 0.13, 0.012, 0, 0, z), 0x6a4a2e]), ...[-0.14, 0.14].map((x) => [box(0.012, 0.13, 0.2, x, 0, 0), 0x5e4028]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [box(0.075, 0.004, 0.05, -0.08 + (i % 3) * 0.08, 0.01 + i * 0.005, -0.045 + Math.floor(i / 3) * 0.045, i * 1.3), i % 2 ? 0xd8caa4 : 0xe6dcc4])]));
  const half = (s) => [[box(0.05, 0.075, 0.004, s * 0.026, 0, 0), 0xe6dcc4], [box(0.03, 0.004, 0.0052, s * 0.028, 0.012, 0), 0x4a4034], [box(0.024, 0.004, 0.0052, s * 0.028, -0.008, 0), 0x4a4034]];
  T.one = T.add(thing(half(1))); T.two = T.add(thing([...half(1), ...half(-1)])); T.pen = T.add(thing([[box(0.007, 0.15, 0.007, 0, 0.05, 0, 0, 0.3), 0xe8e4da]])); T.slip = T.add(thing([[box(0.09, 0.004, 0.13), 0xe6dcc4]]));
  T.show = town(); face(T);
}
const face = (T) => { T.show = town(); for (const k in T.wall) T.wall[k].visible = k === T.show; };

const y = (c, h) => h + c.dy;
const tie = (P, t, c) => { const k = Math.sin(t * 1.9), j = Math.sin(t * 0.43) > 0.2 ? 1 : 0; P.rw = P.lw = 1; P.rh.set(0.165 + 0.004 * k * j, y(c, 1.09 + 0.006 * k * j), -0.33); P.lh.set(-0.165 - 0.004 * k * j, y(c, 1.09 - 0.004 * k * j), -0.33); P.rd.set(-0.3, 0.1, -0.9); P.lean = 0.05; P.head = -0.3; };
const listens = (P, t, c) => { tie(P, 0, c); P.head = -0.02; };
const writes = (P, t, c) => { P.rw = P.lw = 1; P.lh.set(-0.08, y(c, 1.2), -0.33); P.rh.set(0.04 + 0.03 * Math.sin(t * 1.4), y(c, 1.245 + 0.006 * Math.sin(t * 7)), -0.35); P.rd.set(-0.5, -0.3, -0.7); P.lean = 0.12; P.head = -0.42; };
const holds = (P, t) => { P.rw = 1; P.rh.set(0.13, 1.18 + 0.01 * Math.sin(t * 2.4), -0.36); P.rd.set(-0.1, 0.5, -0.85); P.lean = 0.02; P.head = 0.03; };
const joins = (P, t) => { P.rw = P.lw = 1; P.rh.set(0.055, 1.2, -0.34); P.lh.set(-0.055, 1.2, -0.34); P.rd.set(-0.6, 0.4, -0.6); P.lean = 0.06; P.head = -0.34; };
let PL = null;
const places = (T) => { const at = ([lx, lz]) => { const [x, z] = P(lx, lz); return { x, z, y: T.F }; }, via = (a) => a.map(([lx, lz]) => P(lx, lz)); return (PL = {
  stool: { ...at(STOOL), yaw: yaw(1, 0.35), seat: HIGH, rest: 'stool', does: tie, by: via([[-7.5, 0.4]]) },
  up: { ...at(UP), yaw: yaw(1, 0.1), does: holds },
  stair: { ...at([-8.1, 1.75]), yaw: yaw(0, 1), in: true, by: via([[-7.5, 0.4]]) },
}); };
LOOKS.sorcha = { woman: true, fair: 0.5, faceSeed: 3, skin: 0xd6a684, hair: 0x9a4a22, hairStyle: 'tail', tunic: 0x4f6a5a, sleeve: 0xd0c4a4, apron: 0xc8bc9c, trim: 0x3a4e44, boots: 0x3a2818, leather: 0x3a2a1a, trousers: 0x5a4a3c, skirt: 'tunic', headScale: 1.34, child: 11, kid: 1, bulk: 0.92 };
SCALE.sorcha = 0.78;
LINE_MOOD.sorcha = { '*': 'calm', first: 'pleased', half: 'pleased', nine: 'noticing', look: 'noticing', leave: 'pleased', week: 'pleased', hook: 'calm', any: 'wary', sold: 'sad', kept: 'pleased', ridersold: 'pleased', asked: 'sad', riderkept: 'strain', mine: 'noticing', fits: 'pleased', whose: 'noticing', alive: 'pleased', floury: 'sad', secret: 'wary' };
export const T = resident('sorcha', {
  name: 'Sorcha', title: 'The inn’s girl', start: P(...STOOL), make,
  where(T) { const W = PL || places(T), h = G.sky.hour; if (T.talks() ? T.line === 'mine' || T.line === 'fits' : owes() && T.near < 9) return W.up; return !T.talks() && (h < 7 || h >= 20.5) ? W.stair : W.stool; },
  during: (n) => ({ mine: holds, fits: joins, leave: writes, week: writes, alive: writes, whose: listens, floury: listens, secret: listens, ridersold: listens, asked: listens }[n] || tie),
  after(T) {
    const n = T.line, f = T.folk, sits = T.vis && T.at === PL.stool && f.c.dy < -0.1, w = n && ['leave', 'week', 'alive'].includes(n); for (const k of ['hat', 'halves', 'one', 'two', 'pen', 'slip']) T[k].visible = false; if (!T.vis) return;
    if (T.at === PL.up) { if (n === 'fits') between(f, T.two); else { f.rig.bones.handR.getWorldPosition(T.one.position); T.one.position.y += 0.05; T.one.rotation.set(0, f.yaw, 0); T.one.visible = true; } } else if (sits && w) { f.rig.bones.handL.getWorldPosition(T.slip.position); T.slip.position.y += 0.03; T.slip.rotation.set(0, f.yaw, 0); T.slip.visible = true; f.rig.bones.handR.getWorldPosition(T.pen.position); T.pen.rotation.set(0, f.yaw, 0); T.pen.visible = true; } else if (sits) between(f, T.show === 'sell' ? T.halves : T.hat, 0.01);
  },
  away: (T) => { if (T.wall) face(T); },
});
/* each half may be read where it hangs */
export const tagSpots = (add) => { for (const [k, w] of [['before', WALLS.side], ['keep', WALLS.door]]) { const [ox, oz] = w.out, [x, z] = P(w.at[0] + ox * 0.8, w.at[1] + oz * 0.8); let i = 0; add({ id: 'wick:tags:' + k, zone: 'deepwood', x, z, get y() { return T.F; }, r: 1.3, label: 'Read a tag', when: () => !!T.wall && T.show === k, act: () => { G.emit('note', '“' + TAGS[i++ % TAGS.length] + '”'); } }); } };
G.sorcha = { T, PLACES: () => PL };
