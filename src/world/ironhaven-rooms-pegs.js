/* global THREE */
/* Ironhaven: the hall under the mages' tower, and Bartle, who keeps it (Session 3830; docs/story/the-sitters.md; every word he says is in
   game/sitters-words.js). The row is `ironhaven-rooms.js`'s. The outside is `ironhaven-garrison-guild.js`'s lower wing, the one the round tower stands
   on, and the door is the small one at the foot of the stair up to its terrace. The room's own metres: the wing's middle at the origin, x east, z south,
   the floor at 0; the tall windows are where the wing has them.

     the middle     the tower is hollow. It comes down through the roof onto a ring of eight pillars, and one looks up it from the floor. The great book
                    (Inquiries into the Old Stones) stands under it
     the west wall  forty pegs on one rail, a name over each. Six names out of the book can be read, and one board has been scraped; the rest have been dusted until they cannot
     the rest       one long table with one place used; a press of folded blankets; a fire, and somebody's sheet airing before it; a chair by the door,
                    where he sleeps

   He opens to a knock, as far as his foot, until he has once let you in (`T.leaf`: a porch is drawn on the street here, for the door there is a flat one).
   After that, or when Orla has been told or has not, the door is a door like the others. Every number is a first guess but the wing's own. */
import { G, say } from '../game/ctx.js';
import { stage, setStage, Talk } from '../game/quests.js';
import { S, setFlag } from '../game/state.js';
import { after, enterZone, startTalk } from '../game/play.js';
import { give, sat, sit, sitter, told } from '../game/sitters.js';
import { home, seaway, soup } from '../game/sitters-errands.js';
import { BARTLE } from '../game/sitters-words.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { Mesher, SURF } from './kit.js';
import { whenBuilt } from './roomwork.js';
import { Joiner, W } from './ironhaven-rooms-joinery.js';
import { OPENINGS, TITLE, TORN_AT, face, opening, said, told as rows } from '../story/register.js';

const ID = 'iron-pegs', Q = 'everyones_out', PI = Math.PI, TAU = PI * 2;
export const PEG = { x: 8.25, z: 11, h: 8.5, cx: 0.25, cz: -0.5, ring: 4.55, bore: 4.3, top: 35 };
const X = PEG.x, Z = PEG.z, H = PEG.h, CX = PEG.cx, CZ = PEG.cz;
const STEP = 248.06, DOOR = { x: -111.4, z: -467.2, out: 1.12, hw: 0.72, h: 2.45 };
const PILLARS = Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * TAU; return [CX + Math.cos(a) * PEG.ring, CZ + Math.sin(a) * PEG.ring]; });
const T = { leaf: 0, open: false, coat: null, owed: null, let: false, read: false, book: false };

/* ---- the talk */
const inside = () => !!sat('bartle:in');
/* one who knocks: not yet let in, and nothing has happened that would have him open wide */
const knocks = () => !inside() && !home() && !soup();
export const Bartle = sitter('bartle', { words: BARTLE, when: {
  'The first time': () => true,
  'You have his things and have not taken them to Orla': () => stage(Q) === 10,
  'You have taken them': () => stage(Q) === 20,
  'You said nothing to Orla': () => soup() && stage(Q) !== 10 && stage(Q) !== 20 && !sat('bartle:spare'),
  /* once: after it the other thirty-nine are still out */
  'You told Orla': () => home() && !sat('bartle:one'),
  'Any other time': () => inside() && stage(Q) !== 10 && stage(Q) !== 20 && !(soup() && !sat('bartle:spare')) && !(home() && !sat('bartle:one')),
  'you have not taken his things to Orla, and she is still out there': () => stage(Q) === 0 && !home() && seaway(),
  'you have seen where a page is torn out': () => !!sat('bartle:torn'),
  'a stone has woken for you': () => !!(S.c.swift || (S.c.moves && Object.keys(S.c.moves).length)),
}, does: {
  in: () => sit('bartle:in'),
  carry: () => { if (!stage(Q)) { give('wool_blanket', 2); give('orla_oil'); setStage(Q, 10); } },
  back: () => { sit('bartle:in'); setStage(Q, 100); },
  more: () => sit('bartle:in'),
  take: () => { if (!sat('bartle:spare')) { sit('bartle:spare'); give('wool_blanket'); } },
  one: () => { sit('bartle:in'); sit('bartle:one'); if (stage(Q) === 20) setStage(Q, 100); },
} });
LINE_MOOD.bartle = { '*': 'calm', first: 'wary', wait: 'wary', out: 'calm', in: 'heed', torn: 'heed', need: 'sad', carry: 'pleased', carrying: 'sad', back: 'heed', floor: 'pleased', no: 'sad', warm: 'afraid', more: 'sad', take: 'sad', one: 'pleased', where: 'pleased', after: 'calm' };
/* two of his answers are doors: let in from the street, one goes in; and the register is read before he asks how it was */
for (const n in Bartle.nodes) for (const o of Bartle.nodes[n][1]) {
  if (o[1] === 'in') o[1] = () => { if (G.zone !== 'ironhaven') return 'in'; go('in'); return null; };
  if (o[1] === 'read') o[1] = () => { T.read = true; after(0.05, register); return null; };
}
/* the book is seen, and nothing says what is in it (story/register.js; Sessions 3922 and 3951). It is read from its title on, though it lies open on the stand at the last page written. `text` is only for a browser whose later files have not come */
const REGISTER = { name: TITLE.join(' '), text: rows(), pages: { count: () => OPENINGS, draw: opening, said, at: 0, seen: (i) => { if (i === TORN_AT) sit('bartle:torn'); } } };
function register() { T.book = true; G.Panels.open('book', REGISTER); }
G.on('panel', (name) => { if (name === null && T.book) { T.book = false; if (T.read) { T.read = false; if (G.zone === ID) after(0.05, () => { startTalk('bartle', T.folk); Talk.go('read'); }); } } });
/* in at the door; and, let in by him, his talk goes on inside */
function go(node) {
  T.let = !!node; enterZone(ID, { x: PEGS.stand[0], z: PEGS.stand[1], yaw: PEGS.stand[2], y: 0, name: PEGS.name, then: () => { T.folk.settle(); if (node) after(1.3, () => { if (G.zone === ID && !Talk.id) { startTalk('bartle', T.folk); Talk.go(node); } }); } });
}
function knock() { if (T.open) return; T.open = true; T.at = G.t; say('door', G.player.pos, 0.6); T.porter.settle(); after(0.75, () => { if (T.open && G.zone === 'ironhaven' && !Talk.id) startTalk('bartle', T.porter); }); }
G.on('talkClose', () => { if (T.open) { T.open = false; say('door', T.porter.pos, 0.5); } });

/* ---- himself: seventy, small and very clean; a grey smock, a linen apron, felt on his feet for the floor's sake */
LOOKS.bartle = { fair: 0.75, skin: 0xc79a7c, hair: 0xc9c4b8, hairStyle: 'bald', tunic: 0x6e675c, sleeve: 0x6e675c, trousers: 0x4a4844, boots: 0x8d8778, leather: 0x5a4a38, trim: 0x868c8e, skirt: 'long', dress: 0x6e675c, apron: 0xcfc6ae, bulk: 0.9, shoulders: 0.88 };
SCALE.bartle = 0.94;
const at = (x, z, yaw, o) => ({ x, z, yaw, ...o }), CHAIR = [-4.6, 9.9], HEARTH = 2.6, SEAT = [HEARTH - 1.75, 8.35], PLACE = [6.55, 5.0];
const DAY = [
  [5, at(-6.1, -6.5, PI / 2, { does: 'sweep' })], [6.5, at(PLACE[0], PLACE[1], PI / 2, { seat: 0.46, rest: 'chair', does: 'eat', tall: 0.78 })],
  [7.5, at(-6.0, 1.5, PI / 2, { does: 'sweep' })], [9.5, at(CX + 2.4, CZ + 2.4, PI + 0.5, { does: 'sweep' })], [11, at(CX, CZ + 0.72, 0, { does: 'wipe', tall: 1.08 })],
  [12, at(PLACE[0], PLACE[1], PI / 2, { seat: 0.46, rest: 'chair', does: 'eat', tall: 0.78 })], [13, at(4.0, -9.95, 0, { does: 'wipe', tall: 1.12 })], [15, at(-6.1, 6.0, PI / 2, { does: 'sweep' })],
  [17, at(HEARTH + 0.2, 8.0, PI, { does: 'warm' })], [18.5, at(PLACE[0], PLACE[1], PI / 2, { seat: 0.46, rest: 'chair', does: 'eat', tall: 0.78 })],
  [19.5, at(...SEAT, -PI / 2 - 0.5, { seat: 0.45, rest: 'chair', does: 'mend' })], [21.5, at(...CHAIR, 0.9, { seat: 0.45, rest: 'chair', does: 'doze', away: true })],
];
const LET = at(-5.35, 7.9, PI, { does: 'stand' });
const byHour = (h) => { let q = DAY[DAY.length - 1][1]; for (const [t, w] of DAY) if (h >= t) q = w; return q; };
const THERE = at(DOOR.x + 0.4, DOOR.z + 0.3, PI + 0.12, { y: STEP, does: 'stand', turns: false });
function people() {
  if (T.folk) return;
  T.folk = sitting('bartle', { ...LET, zone: ID, name: 'Bartle', title: 'keeper of the mages’ hall', where: () => { if (G.zone !== ID) T.let = false; return T.let ? LET : byHour(G.sky.hour); }, shown: () => G.zone === ID, round: [...PILLARS.map(([x, z]) => [x, z, 0.6]), [CX, CZ, 0.85]] });
  T.porter = sitting('bartle', { ...THERE, zone: 'ironhaven', name: 'Bartle', title: 'keeper of the mages’ hall', where: () => THERE, shown: () => G.zone === 'ironhaven' && T.leaf > 0.02 }); T.porter.silent = true;
}

/* ---- the porch on the street: two jambs, a head, the dark behind, and a leaf that opens a foot's width */
function porch(g, zone) {
  const M = new Mesher(38301), D = DOOR, y = STEP, z1 = D.z + D.out, box = (x0, x1, y0, y1, a, b, f = 0.9) => M.box((x0 + x1) / 2, (y0 + y1) / 2, (a + b) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (b - a) / 2, 0, f), jamb = 0.34;
  M.at(0, 0, 0, 0); for (const s of [-1, 1]) { const a = D.x + s * D.hw, b = a + s * jamb; for (let i = 0; i < 5; i++) { M.ink(i % 2 ? 0x8b8475 : 0x9a9384, SURF.slab, 0.06); box(Math.min(a, b), Math.max(a, b), y - 0.4 + i * 0.58, y + 0.18 + i * 0.58, D.z - 0.1, z1 + (i % 2 ? 0 : 0.03)); } zone.box((a + b) / 2, D.z + D.out / 2 - 0.05, jamb / 2, D.out / 2 + 0.05, 0, y - 0.5, y + 2.9); }
  M.ink(0x8b8475, SURF.slab, 0.05); box(D.x - D.hw - jamb - 0.08, D.x + D.hw + jamb + 0.08, y + D.h, y + D.h + 0.34, D.z - 0.1, z1 + 0.08); M.ink(0x59636b, SURF.slate, 0.08); box(D.x - D.hw - jamb - 0.16, D.x + D.hw + jamb + 0.16, y + D.h + 0.34, y + D.h + 0.44, D.z - 0.1, z1 + 0.2);
  M.ink(0x0b0a09, SURF.plain, 0); M.quad([D.x - D.hw, y, D.z + 0.06], [D.x + D.hw, y, D.z + 0.06], [D.x + D.hw, y + D.h, D.z + 0.06], [D.x - D.hw, y + D.h, D.z + 0.06]);   /* the hall behind him, which is dark from the street */
  M.ink(0x8f8878, SURF.slab, 0.05); box(D.x - D.hw - jamb, D.x + D.hw + jamb, y - 0.4, y, D.z - 0.1, z1 + 0.45); zone.floor(D.x, D.z + D.out / 2 + 0.2, D.hw + jamb, D.out / 2 + 0.3, 0, y); g.add(M.mesh('pegs:porch'));
  /* the leaf, on its hinge: scrubbed until the grain stands up, and an iron ring for the hand */
  const L = new Mesher(38302), w = D.hw * 2; for (let i = 0; i < 6; i++) { L.ink([0x8a7452, 0x7f6a4a, 0x927c58][i % 3], SURF.wood, 0.08); L.box((i + 0.5) * w / 6, D.h / 2, 0, w / 12 - 0.004, D.h / 2, 0.035); }
  L.ink(0x24262a, SURF.plain, 0.04); for (const h of [0.42, 1.95]) L.box(w * 0.42, h, 0.045, w * 0.4, 0.04, 0.014); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; L.box(w - 0.17 + Math.cos(a) * 0.075, 1.12 + Math.sin(a) * 0.075, 0.07, 0.022, 0.014, 0.014, 0); }
  T.door = L.mesh('pegs:leaf'); T.door.matrixAutoUpdate = true; T.door.position.set(D.x - D.hw, y, z1 - 0.12); g.add(T.door); zone.box(D.x, z1 - 0.12, D.hw, 0.08, 0, y - 0.3, y + D.h);
}

/* ---- the hall */
const EAST = [-8.625, -2.875, 2.875, 8.625].map((u) => [u - 0.95, u + 0.95, 3.05, 7.6]), NORTH = [-6, -2, 2, 6].map((u) => [u - 0.58, u + 0.58, 3.25, 6.4]);
function* build(g, zone) {
  const K = new Joiner(zone, 3830);
  K.lit([{ x: CX, y: 6, z: CZ, r: 6.4 }, { x: HEARTH, y: 1.1, z: 8.6, r: 3.8 }, { x: 5.4, y: 3.2, z: 0, r: 4.2 }, { x: -6.6, y: 3, z: -6, r: 4 }, { x: -6.6, y: 3, z: 2, r: 4 }, { x: -6.2, y: 3, z: 9, r: 3 }, { x: 4, y: 2.6, z: -9, r: 3.6 }], 0.42);
  shell(K); yield; tower(K); pegs(K, g); stand(K); yield; table(K); press(K); hearth(K); byDoor(K);
  const out = K.done(g, ID); yield; names(g); whenBuilt(pages(g)); T.coat = coat(g); T.owed = owed(g); people();
  out.spots = [{ id: 'iron-pegs:register', x: CX, z: CZ + 0.85, y: 0, r: 1.15, label: 'Read the great book', act: () => { say('ui_page'); register(); } }];
  return out;
}

function shell(K) {
  const lime = () => K.ink(0xa39c8c, SURF.plaster, 0), th = 0.5;
  /* the floor: great flags, two shades, and every one of them scrubbed */
  K.M.ink(0x3a3833, SURF.plain, 0); K.sheet([-X, -0.012, -Z], [2 * X, 0, 0], [0, 0, 2 * Z], [0, 1, 0], 4);
  const n = 15, m = 20; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const a = -X + 2 * X * i / n, c = -Z + 2 * Z * k / m; K.M.ink((i + k) % 2 ? 0xb9b1a0 : 0x8f897d, SURF.slab, 0.06); K.sheet([a + 0.008, 0, c + 0.008], [2 * X / n - 0.016, 0, 0], [0, 0, 2 * Z / m - 0.016], [0, 1, 0], 2); }
  for (const e of [-1, 1]) { K.solid(-X - 1, X + 1, -1, 12, e * (Z - 0.06), e * (Z + 1)); K.solid(e * (X - 0.06), e * (X + 1), -1, 12, -Z - 1, Z + 1); }
  lime(); K.wall(-X, X, 0, H, -Z, 1, NORTH, th); lime(); K.wall(-X, X, 0, H, Z, -1, [], th); for (const w of NORTH) K.window(w, -Z, 1, { lights: 2, th });
  for (const e of [-1, 1]) K.sub(e * X, 0, 0, -e * PI / 2, () => { lime(); K.wall(-Z, Z, 0, H, 0, 1, e > 0 ? EAST : [], th); if (e > 0) for (const w of EAST) K.window(w, 0, 1, { lights: 3, th }); });
  /* a dado of dark stone, and piers between the windows on the east */
  for (const e of [-1, 1]) { K.ink(0x5d5a52, SURF.slab, 0.05); K.b(-X, X, 0, 0.5, e * Z, e * (Z - 0.07)); if (e > 0) K.b(X - 0.07, X, 0, 0.5, -Z, Z); else K.b(-X, -X + 0.07, 0, 0.5, -Z, Z); }
  for (const z of [-5.75, 0, 5.75]) { K.ink(0x8b8475, SURF.slab, 0.05); K.b(X - 0.3, X, 0, H, z - 0.34, z + 0.34); K.solid(X - 0.3, X, 0, H, z - 0.34, z + 0.34); }
  /* the ceiling: boards, with the tower's round let into them, and beams that stop at its ring */
  const R = PEG.ring + 0.42, S = R + 0.25, boards = (x0, x1, z0, z1) => { K.ink(W.board2, SURF.wood, 0.06); K.sheet([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 1.6); };
  boards(-X, X, -Z, CZ - S); boards(-X, X, CZ + S, Z); boards(-X, CX - S, CZ - S, CZ + S); boards(CX + S, X, CZ - S, CZ + S);
  const seg = 32; for (let i = 0; i < seg; i++) { const P = (a) => { const c = Math.cos(a), s = Math.sin(a), q = S / Math.max(Math.abs(c), Math.abs(s)); return [[CX + c * R, H, CZ + s * R], [CX + c * q, H, CZ + s * q]]; }, a = P(i / seg * TAU), b = P((i + 1) / seg * TAU); K.Q(a[0], a[1], b[1], b[0], [0, -1, 0]); }
  K.ink(W.oak, SURF.wood, 0.07); for (let z = -Z + 1.2; z < Z; z += 2.15) { const d = Math.abs(z - CZ), w = d < R ? Math.sqrt(R * R - d * d) : 0; for (const [a, b] of w ? [[-X, CX - w], [CX + w, X]] : [[-X, X]]) { K.b(a, b, H - 0.34, H, z - 0.15, z + 0.15); } }
  /* the way in */
  K.sub(PEGS.stand[0], 0, Z, PI, () => { K.door(0, 0, 0, 0.72, 2.45); K.ink(W.iron, SURF.plain, 0).b(0.34, 0.5, 1.05, 1.1, 0.05, 0.12); });
  /* and the door to the beds, which is shut: they are aired */
  K.sub(-6.9, 0, -Z, 0, () => K.door(0, 0, 0, 0.6, 2.25));
}

/* the ring of pillars, what they carry, and up the tower: its windows climb as they do on the outside */
function tower(K) {
  const { M } = K, r0 = PEG.bore, r1 = PEG.ring + 0.42, seg = 32, y0 = H - 1.0, P = (r, i, y) => { const a = i / seg * TAU; return [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r]; };
  for (const [x, z] of PILLARS) K.pillar(x, z, 0.3, y0);
  for (let i = 0; i < seg; i++) { const m = (i + 0.5) / seg * TAU, out = [Math.cos(m), 0, Math.sin(m)], inn = out.map((q) => -q); M.ink(i % 2 ? 0x9a9384 : 0x8f8878, SURF.slab, 0.04);
    K.Q(P(r1, i, y0), P(r1, i + 1, y0), P(r1, i + 1, H), P(r1, i, H), out); K.Q(P(r0, i, y0), P(r1, i, y0), P(r1, i + 1, y0), P(r0, i + 1, y0), [0, -1, 0]);
    const n = 13; for (let k = 0; k < n; k++) { const a = y0 + (PEG.top - y0) * k / n, b = y0 + (PEG.top - y0) * (k + 1) / n, f = 1 - 0.5 * k / n; M.ink((i + k) % 2 ? 0x57544d : 0x4d4a44, SURF.stone, 0.05); K.Q(P(r0, i, a), P(r0, i + 1, a), P(r0, i + 1, b), P(r0, i, b), inn, f, f, f, f); } }
  M.ink(0x1a1917, SURF.plain, 0); for (let i = 0; i < seg; i++) K.T(P(r0, i, PEG.top), P(r0, i + 1, PEG.top), [CX, PEG.top, CZ], [0, -1, 0]);
  K.P.ink(0xffffff, 0, 0); for (let k = 0; k < 9; k++) { const a = 0.6 + k * 1.19, y = 10.6 + k * 2.6, c = Math.cos(a), s = Math.sin(a), q = r0 - 0.03, w = 0.42, e = (u, h) => [CX + c * q - s * u, h, CZ + s * q + c * u]; K.P.quad(e(-w, y), e(w, y), e(w, y + 2.1), e(-w, y + 2.1)); M.ink(0x8b8475, SURF.slab, 0.03); for (const u of [-w - 0.06, w + 0.06]) M.box(CX + c * (r0 - 0.08) - s * u, y + 1.05, CZ + s * (r0 - 0.08) + c * u, 0.07, 1.15, 0.07, -a); }
  /* a wheel for forty candles, let down out of the tower on its chain: six are lit */
  K.wheel(CX, 5.6, CZ, 1.5, PEG.top, 6); K.glows.push({ x: CX, y: 5.7, z: CZ });
}

const PITCH = 0.51, zOf = (i) => (i - 19.5) * PITCH, OF = { 0: 'Muirne', 6: 'Gautier', 11: null, 19: 'Ranulf', 27: 'Joan', 34: 'Orla', 38: 'Hodge' }, HERS = 34;
function pegs(K) {
  K.sub(-X, 0, 0, PI / 2, () => { const { M } = K; K.ink(W.oak3, SURF.wood, 0.05); for (let i = 0; i < 10; i++) K.b(-10.3 + i * 2.06, -10.3 + (i + 1) * 2.06 - 0.01, 1.6, 1.8, 0, 0.045); K.ink(W.oak, SURF.wood, 0.05); K.b(-10.34, 10.34, 1.8, 1.835, 0, 0.075); K.b(-10.34, 10.34, 1.575, 1.6, 0, 0.06);
    for (let i = 0; i < 40; i++) { const u = -zOf(i); M.ink(0x7a5b38, SURF.wood, 0.05); K.beam([u, 1.685, 0.03], [u, 1.72, 0.15], 0.03, 0.03); M.box(u, 1.724, 0.162, 0.026, 0.026, 0.016); }
    /* a long bench under them, for boots to come off on */
    for (const u of [-6.6, -2.2, 2.2, 6.6]) K.bench(u, 0.24, 1.95, 0.17); });
}
/* the names, one to a peg, painted on boards by whoever was keeper then: seven that can be read, less the one somebody has scraped */
function names(g) {
  const cv = document.createElement('canvas'), w = 128, h = 40; cv.width = w * 8; cv.height = h * 5; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) { const x = (i % 8) * w, y = ((i / 8) | 0) * h, t = 176 + r() * 24; c.fillStyle = `rgb(${t | 0},${(t * 0.93) | 0},${(t * 0.79) | 0})`; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(70,52,34,0.8)'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    if (OF[i]) { c.fillStyle = '#2b2119'; c.font = '27px Cinzel, Georgia, serif'; c.fillText(OF[i], x + w / 2, y + h / 2 + 1, w - 14); }
    else if (i in OF) { c.strokeStyle = 'rgba(96,66,38,0.75)'; for (let k = 0; k < 26; k++) { const a = x + 20 + r() * 80, b = y + 9 + r() * 22; c.lineWidth = 1 + r() * 2.4; c.beginPath(); c.moveTo(a, b); c.lineTo(a + 8 + r() * 16, b + (r() - 0.5) * 5); c.stroke(); } }
    else { /* dusted until there is a shadow of it */ const n = 4 + ((r() * 5) | 0), v = 0.1 + 0.13 * r(); for (let k = 0; k < n; k++) { const a = x + w / 2 + (k - (n - 1) / 2) * 13; c.fillStyle = `rgba(60,46,32,${v})`; c.fillRect(a - 4, y + 11 + r() * 4, 2.5 + r() * 2, 15 + r() * 4); if (r() < 0.7) c.fillRect(a - 3, y + 11 + r() * 15, 8, 2.6); } } }
  const P = [], U = [], N = [], I = []; for (let i = 0; i < 40; i++) { const z = zOf(i), b = P.length / 3, hw = 0.2, y = 1.95, hh = 0.0625; for (const [a, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(-X + 0.03, y + (v ? hh : -hh), z - a * hw); U.push(((i % 8) + (a + 1) / 2) / 8, 1 - (((i / 8) | 0) + 1 - v) / 5); N.push(1, 0, 0); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); m.name = 'pegs:names'; m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m);
}
/* her blue coat, on hers: sea-stained to the pocket, one shoulder higher than the other as a coat hangs from its loop */
function coat(g) {
  const M = new Mesher(38303), z = zOf(HERS), x = -X + 0.17, n = 14, rows = [[1.7, 0.05, 0.05], [1.64, 0.13, 0.075], [1.5, 0.215, 0.1], [1.2, 0.2, 0.1], [0.95, 0.205, 0.115], [0.66, 0.245, 0.14], [0.42, 0.27, 0.15]];
  const P = (k, i) => { const [y, w, d] = rows[k], a = i / n * TAU, f = 1 + (k > 2 ? 0.16 : 0.05) * Math.sin(a * 5 + k * 0.4); return [x + Math.max(-0.1, Math.cos(a) * d * f), y + (k === rows.length - 1 ? 0.02 * Math.sin(a * 3) : 0), z + Math.sin(a) * w * f]; };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) { M.ink(k >= rows.length - 2 ? 0x2f4a68 : 0x35557a, SURF.cloth, 0.05); M.quad(P(k + 1, i + 1), P(k + 1, i), P(k, i), P(k, i + 1), 0.8, 0.8, 1, 1); }
  for (const s of [-1, 1]) { const A = [x + 0.02, 1.53, z + s * 0.19], B = [x + 0.05, 1.18, z + s * 0.27], C = [x + 0.09, 0.9, z + s * 0.25]; M.ink(0x33527a, SURF.cloth, 0.05); for (const [a, b, r, q] of [[A, B, 0.075, 0.068], [B, C, 0.068, 0.06]]) for (let i = 0; i < 8; i++) { const c = (p, w, j) => [p[0] + Math.cos(j / 8 * TAU) * w, p[1], p[2] + Math.sin(j / 8 * TAU) * w]; M.quad(c(b, q, i + 1), c(b, q, i), c(a, r, i), c(a, r, i + 1), 0.8, 0.8, 1, 1); } M.ink(0x243a56, SURF.cloth, 0.04).drum(C[0], C[1] - 0.05, C[2], 0.066, 0.064, 0.07, 8, false); }
  M.ink(0x243a56, SURF.cloth, 0.04).drum(x, 1.63, z, 0.1, 0.07, 0.09, 10, false); M.ink(0xb89a54, SURF.plain, 0.04); for (let i = 0; i < 5; i++) M.box(x + 0.105 + i * 0.006, 1.42 - i * 0.15, z - 0.03, 0.012, 0.016, 0.016);
  const m = M.mesh('pegs:coat'); m.visible = false; g.add(m); return m;
}

/* what the great book lies open at: the two pages themselves, small (story/register.js), at the last that anybody wrote. Painted once the room is built */
function* pages(g) {
  const s = 0.34, P = (u, v) => [CX + u, 1.06 + v * s + 0.076 + 0.012 * Math.sin(Math.PI * Math.min(1, Math.abs(u) / 0.388)), CZ - v * 0.94], n = 12, X = [], U = [], I = [];
  for (let i = 0; i <= n; i++) for (const v of [0, 1]) { const u = -0.388 + 0.776 * i / n; X.push(...P(u, v ? 0.251 : -0.251)); U.push(i / n, v); if (i < n && !v) { const b = i * 2; I.push(b, b + 2, b + 3, b, b + 3, b + 1); } }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(X, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals();
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 656; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ map: tx, side: THREE.DoubleSide })); m.name = 'pegs:pages'; m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m);
  yield; cv.getContext('2d').drawImage(face(0.66), 0, 0, 1024, 656); tx.needsUpdate = true;
}
function stand(K) {
  const { M } = K; K.sub(CX, 0, CZ, 0, () => { M.ink(0x8b8475, SURF.slab, 0.04).drum(0, 0, 0, 0.86, 0.86, 0.12, 24, true).drum(0, 0.12, 0, 0.62, 0.62, 0.1, 24, true); K.ink(W.oak, SURF.wood, 0.06); M.drum(0, 0.22, 0, 0.17, 0.09, 0.2, 10, false).drum(0, 0.42, 0, 0.075, 0.075, 0.42, 10, false).drum(0, 0.84, 0, 0.09, 0.2, 0.12, 10);
    /* its slope faces south, to whoever stands before it; and the great book open on it, white down one side where it was never written on */
    const s = 0.34, P = (u, v, h) => [u, 1.06 + v * s + h, -v * 0.94], slab = (u0, u1, v0, v1, h0, h1) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; K.Q(...c.map(([u, v]) => P(u, v, h1)), [0, 1, 0.35]); K.Q(...c.map(([u, v]) => P(u, v, h0)), [0, -1, -0.35]); for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; K.Q(P(...a, h0), P(...b, h0), P(...b, h1), P(...a, h1), [(a[0] + b[0]) || 0, 0, -(a[1] + b[1] - v0 - v1)]); } };
    K.ink(W.oak3, SURF.wood, 0.05); slab(-0.48, 0.48, -0.3, 0.3, -0.04, 0); slab(-0.48, 0.48, -0.32, -0.29, -0.02, 0.05); M.ink(0x4a2f22, SURF.plain, 0.03); slab(-0.42, 0.42, -0.27, 0.27, 0.002, 0.02); for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { M.ink([0xc9bd98, 0xd6cba8, 0xe2d8b8][k], SURF.plain, 0.02); slab(Math.min(e * 0.005, e * (0.4 - k * 0.006)), Math.max(e * 0.005, e * (0.4 - k * 0.006)), -0.255, 0.255, 0.02 + k * 0.018, 0.036 + k * 0.018); }
    K.round(0, 0, 0.5, 0, 1.35); K.round(0, 0, 0.86, 0, 0.12, true); });
}
/* one table, long enough for all of them, and one place at it */
function table(K) {
  K.sub(5.75, 0, 0.6, PI / 2, () => { K.table(0, 0, 5.4, 0.48); K.bench(0, 0.82, 5.0); K.bench(1.6, -0.82, 3.3); const { M } = K, y = 0.78;
    K.sub(-4.4, 0, 0, 0, () => { K.plate(0, y, 0.24, 3); K.mug(0.24, y, 0.2); K.candle(-0.2, y, -0.02); });
    /* thirty-nine bowls, washed, upside down in stacks */
    for (let i = 0; i < 6; i++) for (let k = 0; k < (i < 3 ? 7 : 6); k++) M.ink([0xa89a80, 0x9c8e74, 0xb2a58c][(i + k) % 3], SURF.plain, 0.05).drum(3.1 + (i % 3) * 0.36, y + k * 0.045, (i < 3 ? -0.17 : 0.19), 0.14, 0.07, 0.07, 12, true); });
}
/* the press between the north windows: blankets folded all one way */
function press(K) {
  const { M } = K; for (const cx of [4, 0]) K.sub(cx, 0, -Z, 0, () => { K.ink(W.oak, SURF.wood, 0.06); for (const x of [-1.28, 0, 1.28]) K.b(x - 0.035, x + 0.035, 0, 2.7, 0.02, 0.52); K.b(-1.36, 1.36, 2.7, 2.8, 0, 0.58); K.ink(W.oak2, SURF.wood, 0.05); K.b(-1.28, 1.28, 0, 2.7, 0, 0.03); for (const y of [0.12, 0.76, 1.4, 2.04]) { K.ink(W.oak3, SURF.wood, 0.06); K.b(-1.28, 1.28, y - 0.035, y, 0.02, 0.5);
    for (const e of [-1, 1]) for (let j = 0; j < 2; j++) { const n = 3 + ((M.rnd() * 3) | 0); if (cx === 4 && y > 1 && y < 1.5 && e < 0 && j === 0) continue; for (let k = 0; k < n; k++) { M.ink([0x7c7f80, 0x8a8c8a, 0x9a958a, 0x6f7274, 0xb6ac96][(M.rnd() * 5) | 0], SURF.cloth, 0.06); K.b(e * 0.64 - 0.29 + j * 0.58 - 0.26, e * 0.64 - 0.29 + j * 0.58 + 0.26, y + k * 0.092, y + k * 0.092 + 0.084, 0.07, 0.47); } } } K.solid(-1.36, 1.36, 0, 2.8, 0, 0.55); });
}
function hearth(K) {
  K.sub(HEARTH, 0, Z, PI, () => { const y = K.chimney(0, 1.45, 0.7, H, 0.85, 1.35, 1.0, { shelf: 0.28 }); K.candle(-0.9, y, 0.82); K.jug(0.85, y, 0.8); });
  /* a frame before it with a sheet and a blanket over, for a bed nobody is in; his own chair */
  K.sub(HEARTH + 1.55, 0, 8.55, 0.35, () => { K.ink(W.oak3, SURF.wood, 0.06); for (const e of [-1, 1]) { K.b(e * 0.85 - 0.025, e * 0.85 + 0.025, 0, 1.45, -0.025, 0.025); K.b(e * 0.85 - 0.03, e * 0.85 + 0.03, 0, 0.05, -0.28, 0.28); } K.b(-0.85, 0.85, 1.42, 1.46, -0.02, 0.02); K.b(-0.85, 0.85, 0.7, 0.735, -0.015, 0.015); K.hung([-0.78, 1.47, 0.04], [0.2, 1.47, 0.04], 1.12, 0xd8d0bc, 5); K.hung([0.18, 1.47, 0.05], [0.8, 1.47, 0.05], 0.95, 0x7c7f80, 3); K.hung([-0.78, 1.47, -0.04], [0.2, 1.47, -0.04], 0.8, 0xd0c8b4, 5); K.hung([0.18, 1.47, -0.05], [0.8, 1.47, -0.05], 0.7, 0x747779, 3); K.solid(-0.88, 0.88, 0, 1.46, -0.08, 0.08); });
  K.sub(SEAT[0], 0, SEAT[1], 0, () => K.chair(0, 0, PI / 2 - 0.5)); K.basket(SEAT[0] - 0.6, 0, SEAT[1] + 0.25, 0.2, 0.2, 0x747779);
}
function byDoor(K) {
  K.sub(CHAIR[0], 0, CHAIR[1], 0, () => K.chair(0, 0, PI + 0.9)); K.lantern(CHAIR[0] + 0.05, 2.5, Z - 0.35, 0.5); K.rug(PEGS.stand[0], Z - 0.75, 0.62, 0.4, 0x6a6250, 0x4a4438); K.bucket(-3.4, 0, Z - 0.35, 0.17, 0.3, true);
  K.ink(0x8a6a42, SURF.wood, 0.06); K.beam([-3.05, 0.02, Z - 0.42], [-2.95, 1.62, Z - 0.08], 0.03, 0.03); K.M.ink(0xb5aa90, SURF.thatch, 0.1).drum(-3.05, 0, Z - 0.42, 0.13, 0.05, 0.22, 10);
}
/* two blankets and a flask, put ready by the door since spring: gone when you have them */
function owed(g) {
  const M = new Mesher(38304); M.ink(0x5c4129, SURF.wood, 0.06).box(-2.2, 0.24, Z - 0.42, 0.4, 0.24, 0.24); for (let k = 0; k < 2; k++) M.ink([0x7c7f80, 0x6f7274][k], SURF.cloth, 0.05).box(-2.3, 0.54 + k * 0.105, Z - 0.42, 0.24, 0.05, 0.18); M.ink(0x7d7f7c, SURF.plain, 0.05).drum(-1.93, 0.48, Z - 0.4, 0.07, 0.07, 0.17, 12, false).drum(-1.93, 0.65, Z - 0.4, 0.07, 0.025, 0.05, 12, false).drum(-1.93, 0.7, Z - 0.4, 0.025, 0.025, 0.05, 8);
  const m = M.mesh('pegs:owed'); g.add(m); return m;
}

export const PEGS = {
  id: ID, name: 'The Mages’ Tower', within: 'Within the hall of the mages’ tower',
  door: { x: DOOR.x, z: DOOR.z + 2.3, y: STEP - 0.12, yaw: PI }, stand: [-7.1, 9.7, 0], leave: { x: -7.1, z: 10.1, r: 1.5 }, air: 0.3, step: 'step_stone',
  roof: (x, z) => (Math.hypot(x - CX, z - CZ) < PEG.bore - 0.2 ? PEG.top - 1 : H - 0.36), plan: [[-X, -Z, X, Z]],
  light: { day: { amb: [0.6, 0.64, 0.68], ambI: 1.2, gnd: [0.3, 0.27, 0.22], fogD: 0.004, key: [0.86, 0.92, 1.0], keyI: 0.75, dir: [0.12, 0.98, 0.16], fill: 0.3 }, night: { amb: [0.42, 0.42, 0.46], ambI: 0.75, gnd: [0.2, 0.14, 0.09], fogD: 0.006, keyI: 0.5, dir: [0.1, 0.98, 0.16], fill: 0.42 } },
  outside(g, zone) { porch(g, zone); people(); },
  build,
  doors: () => [
    { id: ID + ':in', zone: 'ironhaven', x: DOOR.x, z: DOOR.z + 2.0, y: STEP - 0.12, r: 1.7, get label() { return knocks() ? 'Knock' : 'Go in: The Mages’ Tower'; }, door: true, when: () => !T.open, act: () => (knocks() ? knock() : go(null)) },
    { id: ID + ':out', zone: ID, x: -7.1, z: 10.1, y: 0, r: 1.5, label: 'Go out to the street', door: true, act: () => enterZone('ironhaven', { x: PEGS.door.x, z: PEGS.door.z, yaw: PI, y: PEGS.door.y, name: 'The Close' }) },
  ],
  tick() { if (T.coat) T.coat.visible = home(); if (T.owed) T.owed.visible = !stage(Q) && !home(); },
  jumps: () => ({
    'ironhaven-bartle': { name: 'Bartle at the mages’ tower', what: 'The small door at the foot of the tower with the iron globe, in the quiet corner of Ironhaven. Knock. Bartle opens it a foot: talk him into letting you in. His hall has forty pegs, a book you may read, and something for you to carry.', hour: 10.2, zone: 'ironhaven', say: 'Knock at the door.', at: [DOOR.x + 0.2, DOOR.z + 5.4, 0], setup() {} },
    'ironhaven-register': { name: 'Inquiries into the Old Stones', what: 'Before the great book in Bartle’s hall, open on its stand. Read it, a page a person, and then ask Bartle about the page that is gone. Enter shows it in plain letters.', hour: 10.2, zone: ID, say: 'Read the great book.', at: [CX + 0.85, CZ + 1.3, 0], setup() { sit('bartle:in'); } },
    'ironhaven-bartle-back': { name: 'Bartle, when you have been to Orla', what: 'Inside the hall, with his blankets and oil delivered. He asks what she said about coming in: tell him, or do not.', hour: 9.8, zone: ID, say: 'Speak to Bartle.', at: [1.2, 3.3, -0.785], setup() { sit('bartle:in'); told('camp'); setStage(Q, 10); setStage(Q, 20); } },
    'ironhaven-bartle-coat': { name: 'Bartle, when Orla has gone home', what: 'Inside the hall after you told Orla about her stone. One of the forty pegs has a coat on it.', hour: 15.4, zone: ID, say: 'Speak to Bartle.', at: [-3.6, 3.6, 0.9], setup() { sit('bartle:in'); setFlag('orla', 'told'); } },
  }),
};
/* the leaf swings by the clock. One among `G.actors`, as the rooms' people are: nothing to fight, to lock on to or to draw */
function swing(dt) { if (!T.door) return; const to = T.open ? 0.66 : 0; if (T.leaf === to) return; T.leaf += Math.sign(to - T.leaf) * Math.min(Math.abs(to - T.leaf), dt * 1.5); T.door.rotation.y = T.leaf; }
G.actors.push({ id: 'pegs:leaf', team: 'folk', act: null, dead: true, zone: 'none', pos: new THREE.Vector3(0, -999, 0), hitting: () => false, update: swing });
