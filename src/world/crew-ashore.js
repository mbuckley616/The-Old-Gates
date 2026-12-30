/* global THREE */
// What the three want, at Portclare (Session 3953; docs/story/the-crew.md), as things done with the hands. The rules are game/crew.js's and the words game/crew-words.js's.
//   the round     Gervase aboard, and four floats to be gone round in their order without touching anything; it ends when she is tied up at her quay with you both on her,
//                 however that is done (`tiedAt`)
//   the watch     Sera's post is by the plank's foot and her bed is sailcloth by the wall. The night goes by in three pieces, a dark screen between them, and in each there is one
//                 thing to do: a lamp the wind has put out, the harbour master walking in his sleep, and Finn. None of it is a fight, and nothing goes wrong if it takes you an hour.
//                 It is not saved until it is done: leave the quay and there is another night
//   the soups     three pots on a fire on the harbour's arm. A spoon of each, and one answer; a wrong one costs tasting them again
//   Finn          is on the quay when you come in by day, and shouts your name as she is tied up. (He, Sera and the other children are here only where Ashenmoor has burned)
// The Coast's own files are not imported: the arm's measures are written out below. In its own numbers, as world/gangway.js has the berth.
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Talk } from '../game/quests.js';
import { addSpot, after, fadeTo, startTalk } from '../game/play.js';
import { FLOATS, POTS, afloat, begin, burned, cameHome, float, hers, moveOn, onDeck, round, scraped, tasted, tiedAt } from '../game/crew.js';
import { SAID } from '../game/crew-words.js';
import { sat } from '../game/sitters.js';
import { Mesher, SURF } from './kit.js';
import { smooth } from '../core/util.js'; import { addSellers } from '../game/sellers.js'; import { MORNING, ROWS, shopRow, trades } from '../game/trade.js';

const V3 = THREE.Vector3, E = -Math.PI / 2, W = Math.PI / 2;
export const ROUND = [[668, 692], [762, 690], [792, 798], [704, 832]], REACH = 26;
export const POST = { x: 600.4, z: 764.4, yaw: E }, BED = { x: 599.5, z: 768.6 }, LAMP = { x: 596.1, z: 759.2 }, EDGE = { x: 594.0, z: 767.2 };
/* the fire: its middle, and the way he faces over it, away from the parapet. `spot(x, z)`: x along it, z before it (under nought) */
export const FIRE = { x: 592.9, z: 776.2, yaw: 0.67 }, fire = (x, z) => [FIRE.x + x * Math.cos(FIRE.yaw) + z * Math.sin(FIRE.yaw), FIRE.z - x * Math.sin(FIRE.yaw) + z * Math.cos(FIRE.yaw)];
const POTX = [-0.8, 0, 0.8], hour = () => G.sky.hour, day = () => hour() > 6.8 && hour() < 20;
export const said = (w) => w && G.emit('note', `${w[0]}: “${w[1]}”`, 'said');

/* ---- where each of them is, ashore. The same object for the same place (actors/shipmate.js) */
const wave = (P, t) => { const k = smooth(-0.4, 0.4, Math.sin(t * 5)); P.rw = 1; P.rh.set(0.3, 1.75 + 0.1 * k, -0.16 - 0.1 * k); P.rd.set(0, 1, -0.1); P.lw = 1; P.lh.set(-0.26, 1.35, -0.4); P.head = 0.12; };
const taste = (P, t) => { P.rw = 1; const k = smooth(-0.2, 0.6, Math.sin(t * 0.9)); P.rh.set(0.13, 0.95 + 0.42 * k, -0.42 + 0.14 * k); P.rd.set(-0.3, 0.6, -0.7); P.lw = 1; P.lh.set(-0.24, 0.98, -0.3); P.head = 0.1 - 0.16 * k; };
const Z = 'coast', [ix, iz] = fire(0, 0.78);
const at = {
  post: { zone: Z, ...POST, does: 'back' }, bed: { zone: Z, x: BED.x, z: BED.z, yaw: Math.PI, lie: 0.12, feet: 0, there: true }, sat: { zone: Z, x: BED.x, z: BED.z + 0.1, yaw: W, does: 'stand' },
  wilf: { zone: Z, x: ix, z: iz, yaw: FIRE.yaw, does: 'back' },
  cook: { zone: Z, x: ix, z: iz, yaw: FIRE.yaw, does: taste, tall: 0.8 }, cookNight: { zone: Z, x: ix, z: iz, yaw: FIRE.yaw, does: 'warm' },
  finnDay: { zone: Z, x: 599.6, z: 760.8, yaw: E + 0.5, does: wave, there: true }, finnNear: { zone: Z, x: 599.6, z: 760.8, yaw: E + 0.5 },
  finnFrom: { zone: Z, x: 588.5, z: 776.4, yaw: E, there: true }, finnCome: { zone: Z, x: 597.9, z: 766.9, yaw: E, pace: 1.5, by: [[594.6, 771.6]] }, finnGo: { zone: Z, x: 581.5, z: 781.4, yaw: W, pace: 2.1, by: [[594.6, 771.6], [588.5, 776.4]] },
  renFrom: { zone: Z, x: 590.2, z: 775.0, yaw: E, there: true }, renEdge: { zone: Z, x: EDGE.x, z: EDGE.z, yaw: W, pace: 0.5, by: [[594.6, 772]], does: 'stand' }, renHome: { zone: Z, x: 583, z: 780.2, yaw: W, pace: 0.6, by: [[594.6, 772], [590.2, 775]] },
};

/* ---- Sera's watch */
const w = { step: '', t: 0, lit: true, last: 0 };
export const watching = () => !!w.step;
/* the dark between two pieces: `h` is the hour it is after it */
function cut(h, next) { w.busy = true; fadeTo(1, 0.9); after(1.3, () => { if (h !== null) G.sky.hour = h; w.busy = false; next(); if (G.crewmates) G.crewmates.settle(); fadeTo(0, 1.4); }); }
export function takeWatch() { if (w.step) return; const h = hour(), dark = h >= 21 || h < 1; w.step = 'wait'; w.lit = true; w.t = 0; cut(dark ? null : 21.6, () => { w.step = 'lamp'; w.t = 0; w.lit = true; }); moveOn(); }
function stop() { w.step = ''; w.lit = true; moveOn(); }
/* Finn sent back: and then it is morning */
export function sent() { if (w.step === 'finn') { w.step = 'gone'; w.t = 0; } }
function watch(dt) {
  if (!w.step || w.busy) return; const p = G.player; w.t += dt;
  if (p.dead || G.zone !== 'coast' || Math.hypot(p.pos.x - POST.x, p.pos.z - POST.z) > 60) { stop(); G.emit('note', 'You left the quay. She is up again.', 'quest'); return; }
  if (w.step === 'lamp') { if (w.lit && !w.last && w.t > 5) { w.lit = false; w.last = 1; say('air_go', LAMP3, 0.7); moveOn(); } if (w.last && w.lit && w.t > 3.5) cut(1.2, () => { w.step = 'renaud'; w.t = 0; w.last = 0; w.turned = false; w.heard = false; }); }
  else if (w.step === 'renaud') { const f = G.crewmates && G.crewmates.F.renaud; if (f && !w.heard && Math.hypot(f.pos.x - p.pos.x, f.pos.z - p.pos.z) < 7) { w.heard = true; said(SAID.renaud); } if (w.turned && w.t > 6) cut(3.7, () => { w.step = 'finn'; w.t = 0; }); }
  else if (w.step === 'gone' && w.t > 4.5) cut(6.1, () => { setFlag('crew:watch'); stop(); w.last = 0; G.emit('save'); });
}
const LAMP3 = new V3(LAMP.x, 5.6, LAMP.z);
const hands = (fn, secs, then) => { const p = G.player; p.act = null; p.armed = false; p.block = false; p.vel.set(0, 0, 0); let t = 0; const pose = (P) => fn(P, t); p.pose = pose; doing = { tick(dt) { t += dt; p.vel.x = p.vel.z = 0; if (t < secs && p.pose === pose && !p.dead) return; if (p.pose === pose) p.pose = null; doing = null; if (t >= secs) then(); } }; }; let doing = null;
const face = (x, z) => { const p = G.player; p.yaw = Math.atan2(-(x - p.pos.x), -(z - p.pos.z)); };

/* ---- the round */
let hit = 0, off = false, close = false;
function sailing() {
  const n = round(), s = G.sail; if (!n || !s || !s.on) { hit = s ? s.hitAt || 0 : 0; return; } const g = G.crewmates && G.crewmates.F.gervase; if (!g || !g.aboard) return;
  if (s.zone !== 'coast' || G.zone !== 'coast') return; const you = onDeck();
  if (n === 1 && you && s.set && !off) { off = true; said(SAID.start); } if (!s.set && tiedAt()) off = false;
  if ((s.hitAt || 0) > hit + 1.5) { hit = s.hitAt; const home = Math.hypot(s.x - 613, s.z - 755) < 34; if (!home && !flag('crew:home')) { const to = scraped(); if (to) { said(to > 1 ? SAID.scrapeHome : SAID.scrape); say('court_drop', g.pos, 0.6); } } } else if ((s.hitAt || 0) > hit) hit = s.hitAt;
  const m = round(); if (m <= FLOATS) { const [x, z] = ROUND[m - 1]; if (Math.hypot(s.x - x, s.z - z) < REACH && float(m)) { said(SAID.floats[m - 1]); say('seaship_bell', new V3(x, 2, z), 0.45); close = false; } }
  else if (!flag('crew:home')) { if (!close && Math.hypot(s.x - 613, s.z - 755) < 60) { close = true; said(SAID.near); } if (you && tiedAt() === 'portclare') cameHome(); }
}

/* ---- what is drawn */
const A = { made: false, floats: [], fire: null, lampFire: null, bed: null, stall: null };
const lay = (m, name) => { const q = m.mesh(name); q.castShadow = true; (G.builtOf.coast.group || G.scene).add(q); return q; };
function make() {
  A.made = true; const C = G.Zones.coast, y = C.groundAt(598, 768, 4.2);
  { const m = new Mesher(39535); m.at(0, 0, 0); m.ink(0x7a5836, SURF.wood, 0.08).drum(0, -0.45, 0, 0.3, 0.42, 0.45, 12, false).drum(0, 0, 0, 0.42, 0.3, 0.45, 12); m.ink(0x2c2c30).drum(0, -0.2, 0, 0.395, 0.4, 0.05, 12, false).drum(0, 0.15, 0, 0.395, 0.385, 0.05, 12, false); m.ink(0x6a563c, SURF.wood).drum(0, 0.4, 0, 0.03, 0.022, 2.3, 7); m.ink(0xb8452c, SURF.cloth, 0.04); m.quad([0.02, 2.65, 0], [0.02, 2.05, 0], [0.75, 2.2, 0.1], [0.75, 2.55, 0.1]); const g = m.mesh('coast:float'); for (const [x, z] of ROUND) { const q = new THREE.Mesh(g.geometry, g.material); q.position.set(x, 0.1, z); q.castShadow = true; (G.builtOf.coast.group || G.scene).add(q); A.floats.push(q); } }
  { /* the lamp by the plank */ const m = new Mesher(39536); m.at(LAMP.x, y, LAMP.z).ink(0x2c2c30).drum(0, 0, 0, 0.11, 0.05, 0.3, 8).drum(0, 0.3, 0, 0.035, 0.03, 1.55, 7).drum(0, 1.85, 0, 0.05, 0.12, 0.06, 8); for (let i = 0; i < 4; i++) { const a = i * W + 0.78; m.box(Math.cos(a) * 0.1, 2.06, Math.sin(a) * 0.1, 0.009, 0.16, 0.009); } m.drum(0, 2.22, 0, 0.16, 0.02, 0.14, 8); lay(m, 'coast:watchlamp'); C.circle(LAMP.x, LAMP.z, 0.12, y - 0.2, y + 2.2); LAMP3.y = y + 2.0; A.lampFire = { x: LAMP.x, y: y + 1.93, z: LAMP.z, r: 0.07, zone: Z }; }
  { /* her bed: a sail folded on a pallet of dunnage, and her coat for a pillow */ const m = new Mesher(39537); m.at(BED.x, y, BED.z).ink(0x6a563c, SURF.wood, 0.1); for (const x of [-0.25, 0, 0.25]) m.box(x, 0.03, 0, 0.09, 0.03, 0.95); m.ink(0xc8bb98, SURF.cloth, 0.05).box(0, 0.095, 0, 0.37, 0.035, 0.97).box(0.03, 0.135, 0.1, 0.33, 0.012, 0.75, 0.03); m.ink(0x3a4a5a, SURF.cloth, 0.04).box(0, 0.17, -0.8, 0.2, 0.045, 0.12, 0.1); m.ink(0x54606c, SURF.cloth, 0.06).box(-0.02, 0.15, 0.86, 0.32, 0.03, 0.12, 0.05); A.bed = lay(m, 'coast:watchbed'); A.bedAt = C.box(BED.x, BED.z, 0.36, 0.96, 0, y - 0.2, y + 0.15); }
  { /* the fire and its three pots */ const m = new Mesher(39538); m.at(FIRE.x, y, FIRE.z, FIRE.yaw).ink(0x6e6a60, SURF.stone, 0.12); for (const s of [-1, 1]) m.box(0, 0.12, s * 0.27, 1.2, 0.12, 0.07); for (const s of [-1, 1]) m.box(s * 1.2, 0.12, 0, 0.07, 0.12, 0.34); m.ink(0x1a1512, SURF.ember, 0.2).box(0, 0.08, 0, 1.1, 0.05, 0.2); m.ink(0x2c2c30); for (const s of [-1, 1]) m.box(0, 0.255, s * 0.12, 1.25, 0.012, 0.015);
    POTX.forEach((x, i) => { m.ink([0x34302c, 0x3a2c26, 0x2e3032][i], 0, 0.06).drum(x, 0.27, 0, 0.17, 0.23, 0.12, 14, false).drum(x, 0.39, 0, 0.23, 0.2, 0.14, 14, false).drum(x, 0.53, 0, 0.21, 0.2, 0.02, 14, false); m.ink([0xb8522c, 0xa8301c, 0xc06a34][i], 0, 0.02).drum(x, 0.48, 0, 0.19, 0.19, 0.004, 14); m.ink(0x9a8a6a, SURF.wood); m.box(x + 0.12, 0.62, 0.02, 0.012, 0.16, 0.012, 0.3); });
    /* what he lives out of, against the parapet: a crate of limes, a sack, a roll of bedding */ m.ink(0x7c5a37, SURF.wood, 0.12).box(-1.05, 0.16, 1.35, 0.3, 0.16, 0.2); m.ink(0x7a9a3a, 0, 0.1); for (let i = 0; i < 14; i++) m.drum(-1.28 + (i % 7) * 0.077, 0.32, 1.28 + (i > 6 ? 0.13 : 0), 0.02, 0.034, 0.035, 8, false).drum(-1.28 + (i % 7) * 0.077, 0.355, 1.28 + (i > 6 ? 0.13 : 0), 0.034, 0.012, 0.03, 8); m.ink(0xa8906a, SURF.cloth, 0.08).drum(0.95, 0, 1.3, 0.2, 0.25, 0.28, 10, false).drum(0.95, 0.28, 1.3, 0.25, 0.08, 0.2, 10); m.ink(0x8a4a2c, SURF.cloth, 0.05).box(0.35, 0.12, 1.4, 0.3, 0.12, 0.12);
    A.stall = lay(m, 'coast:soups'); A.stallAt = C.box(FIRE.x, FIRE.z, 1.28, 0.34, FIRE.yaw, y - 0.2, y + 0.55); A.fires = [-0.8, 0, 0.8].map((x) => { const [a, b] = fire(x, 0); return { x: a, y: y + 0.13, z: b, r: 0.06, bare: true, zone: Z }; }); }
  { /* and a trestle in the same place, for one who begins again with very little: candles, pots, a roll of cloth, and a bell he has bought back */ const m = new Mesher(39541); m.at(FIRE.x, y, FIRE.z, FIRE.yaw); m.ink(0x7a5836, SURF.wood, 0.1); for (const z of [-0.2, 0, 0.2]) m.box(0, 0.78, z, 1.15, 0.022, 0.095); for (const s of [-1, 1]) for (const e of [-1, 1]) m.box(s * 0.85, 0.38, e * 0.2, 0.03, 0.38, 0.03); for (const s of [-1, 1]) m.box(s * 0.85, 0.3, 0, 0.022, 0.022, 0.2); m.ink(0x7a4a34, SURF.cloth, 0.06).box(0, 0.806, 0, 0.62, 0.006, 0.305).box(0, 0.7, -0.306, 0.62, 0.11, 0.006);
    m.ink(0xe8dcb8, SURF.plain, 0.04); for (let i = 0; i < 12; i++) m.drum(-0.5 + (i % 6) * 0.055, 0.812, -0.12 + (i > 5 ? 0.1 : 0) + (i % 2) * 0.02, 0.019, 0.017, 0.15 + (i * 7 % 5) * 0.012, 8); [[0.02, 0.05, 0.1], [0.27, -0.1, 0.085], [0.3, 0.14, 0.075]].forEach(([x, z, r]) => { m.ink(0xa8583a, SURF.plain, 0.06).drum(x, 0.812, z, r * 0.7, r, r * 1.1, 14, false).drum(x, 0.812 + r * 1.1, z, r, r * 0.72, r * 0.7, 14, false); m.ink(0x3a5a78, SURF.plain, 0.03).drum(x, 0.812 + r * 1.02, z, r * 1.012, r * 1.012, r * 0.18, 14, false); m.ink(0x2a1a14).drum(x, 0.812 + r * 1.78, z, r * 0.66, r * 0.66, 0.003, 14); });
    m.ink(0x3a4f74, SURF.cloth, 0.05).box(0.82, 0.85, 0.02, 0.16, 0.045, 0.2, 0.1); m.ink(0x8a3a30, SURF.cloth, 0.05).box(0.84, 0.925, 0.0, 0.14, 0.03, 0.18, -0.1); m.ink(0xb89040, SURF.gilt).drum(-0.86, 0.812, -0.05, 0.05, 0.022, 0.07, 10).drum(-0.86, 0.88, -0.05, 0.008, 0.008, 0.05, 6); m.ink(0x7c5a37, SURF.wood, 0.12).box(-0.5, 0.2, 0.05, 0.3, 0.2, 0.2).box(0.4, 0.17, 0.05, 0.36, 0.17, 0.2);
    A.trestle = lay(m, 'coast:wilf-stall'); }
  spots(y);
}
const lit = (f, on) => { const i = G.fx.fires.indexOf(f); if (on && i < 0) G.fx.fires.push(f); else if (!on && i >= 0) G.fx.fires.splice(i, 1); };
/* Wilf, if Mildred has the bunk: from the next morning, where Idir's pots stood */
export const selling = () => afloat() && hers('mildred') && S.w.day > (Number(flag('crew:refused')) || 0) && hour() > 7 && hour() < 19;
addSellers('crew-quay', [{ id: 'wilf-stall', name: 'Wilf', title: 'Candles, pots and cloth', sells: ['candles', 'clay_pot', 'cloth', 'basket', 'rope'], talked: true }], (add) => { const f = G.crewmates && G.crewmates.F.wilf; if (selling() && f && f.zone === Z) add('wilf-stall', f.pos, 2.6); });
trades('wilf_crew', shopRow('wilf-stall', () => (selling() ? '' : MORNING))); ROWS.wilf_crew.when = () => afloat() && hers('mildred');
const stall = () => afloat() && !hers('idir'), mayTaste = () => stall() && !!sat('idir:asked') && !flag('crew:soup');
let here = false;
function spots(y) {
  if (here) return; here = true;
  POTX.forEach((x, i) => { const [a, b] = fire(x, -0.85), [c, d] = fire(x, 0); addSpot({ id: 'crew:pot:' + i, zone: Z, x: a, y, z: b, r: 0.75, label: 'Taste the ' + ['first', 'second', 'third'][i] + ' soup', when: () => mayTaste() && !sat('idir:' + POTS[i]) && !doing && !Talk.id, act: () => { face(c, d); say('potion', new V3(c, y + 0.6, d), 0.5);
    hands((P, t) => { const u = smooth(0.2, 1.0, t) * (1 - smooth(1.2, 1.35, t)) + smooth(1.35, 1.9, t); P.rw = 1; P.rh.set(0.12 * (1 - 0.7 * smooth(1.2, 1.9, t)), t < 1.2 ? 0.9 - 0.2 * u : 0.75 + 0.78 * smooth(1.2, 1.95, t), t < 1.2 ? -0.35 - 0.3 * u : -0.6 + 0.42 * smooth(1.2, 1.95, t)); P.rd.set(-0.5, 0.2, -0.8); P.lean = t < 1.2 ? 0.26 * u : 0.16 * (1 - smooth(1.2, 1.9, t)); P.head = t < 1.2 ? -0.2 * u : 0.06; }, 2.5, () => { const f = G.crewmates && G.crewmates.F.idir; if (!f || sat('idir:' + POTS[i])) return; startTalk('idir_crew', f); Talk.go(POTS[i]); }); } }); });
  addSpot({ id: 'crew:lamp', zone: Z, x: LAMP.x + 0.5, y, z: LAMP.z, r: 1.5, label: 'Light the lamp again', when: () => w.step === 'lamp' && !w.lit && !w.busy && !doing, act: () => { face(LAMP.x, LAMP.z); hands((P, t) => { const u = smooth(0, 0.5, t) * (1 - smooth(1.5, 1.8, t)); P.rw = u; P.rh.set(0.05, 1.93, -0.42); P.rd.set(0, 0.9, -0.4); P.lw = u; P.lh.set(-0.14, 1.75, -0.4); P.head = 0.3 * u; }, 1.8, () => { w.lit = true; w.t = 0; say('light_catch', LAMP3, 0.8); }); } });
  addSpot({ id: 'crew:renaud', zone: Z, x: EDGE.x + 0.9, y, z: EDGE.z, r: 1.9, label: 'Turn him round', when: () => { const f = G.crewmates && G.crewmates.F.renaud; return w.step === 'renaud' && !w.turned && !w.busy && !doing && f && f.rig.root.visible && Math.hypot(f.pos.x - EDGE.x, f.pos.z - EDGE.z) < 0.6; }, act: () => { face(EDGE.x, EDGE.z); hands((P, t) => { const u = smooth(0, 0.35, t) * (1 - smooth(0.9, 1.2, t)); P.rw = P.lw = u; P.rh.set(0.18, 1.4, -0.52); P.lh.set(-0.18, 1.4, -0.52); P.rd.set(0, 0.3, -1); }, 1.2, () => { w.turned = true; w.t = 0; }); } });
}

/* ---- Finn, by day */
const F = { shout: false, on: false };
function finn(dt) {
  if (!burned() || !afloat() || G.zone !== 'coast' || !G.sail || !G.sail.on) { F.on = false; return; } const s = G.sail, d = Math.hypot(s.x - 613, s.z - 755), away = Math.hypot(G.player.pos.x - 599.6, G.player.pos.z - 760.8), aboard = s.zone === 'coast' && onDeck();
  if (!F.on) { if (day() && !w.step && aboard && d > 14 && d < 260) { F.on = true; F.shout = false; F.t = 0; } return; }
  if (d > 280 || (!day() && away > 25) || (F.shout && away > 45)) { F.on = false; return; }
  if (!F.shout && d < 7 && tiedAt() === 'portclare') { F.shout = true; F.t = 0; G.emit('note', `Finn: “${(S.c.name || 'Wanderer').toUpperCase()}!”`, 'said'); say('court_child', new V3(599.6, 5, 760.8), 1.4); } F.t += dt;
}

/* ---- where they are, for the bodies (world/crew-aboard.js makes them, and asks this of those who are not aboard) */
export const ashore = {
  sera: () => (!afloat() || !burned() ? null : w.step ? at.bed : flag('crew:watch') && !sat('sera:dawn') ? (Talk.id === 'sera_crew' ? at.sat : at.bed) : at.post),
  idir: () => (!afloat() ? null : day() ? at.cook : at.cookNight),
  wilf: () => (selling() ? at.wilf : null),
  finn: () => (w.step === 'finn' ? (w.busy ? at.finnFrom : at.finnCome) : w.step === 'gone' ? at.finnGo : F.on ? (F.shout && F.t > 6 ? at.finnNear : at.finnDay) : null),
  renaud: () => (w.step === 'renaud' && !w.busy ? (w.turned ? at.renHome : w.t < 0.3 ? at.renFrom : at.renEdge) : null),
};
/* one asleep who is spoken to all the same, and one who is not to be spoken to over a pot you have come to taste */
export const wakes = () => (watching() && !w.busy) || (!!flag('crew:watch') && !sat('sera:dawn'));
export const atPot = () => { if (!mayTaste()) return false; const p = G.player.pos; return POTX.some((x, i) => { const [a, b] = fire(x, -0.85); return !sat('idir:' + POTS[i]) && Math.hypot(p.x - a, p.z - b) < 0.75; }); };

function tick(dt) {
  if (!G.started || !S.w) return; if (doing) doing.tick(dt); if (!afloat() || G.region !== 'coast' || !G.builtOf || !G.builtOf.coast) { if (w.step) stop(); return; }
  if (!A.made) make(); if (onDeck() && !G.player.dead) begin();
  const p = G.player.pos, t = G.t, sera = burned() && !hers('sera'); A.floats.forEach((q, i) => { q.position.y = 0.05 + 0.09 * Math.sin(t * 1.1 + i * 2); q.rotation.set(0.07 * Math.sin(t * 0.8 + i), 0.3 * i + 0.1 * Math.sin(t * 0.3 + i), 0.08 * Math.sin(t * 0.95 + i * 1.7)); q.visible = Math.hypot(p.x - q.position.x, p.z - q.position.z) < 700; });
  A.bed.visible = sera; A.bedAt.dead = !sera; A.stall.visible = stall(); A.trestle.visible = selling(); A.stallAt.dead = !stall() && !selling(); for (const f of A.fires) lit(f, stall());
  const h = hour(); lit(A.lampFire, w.step ? w.lit : h > 19 || h < 6); watch(dt); sailing(); finn(dt);
}
G.actors.push({ id: 'crew:ashore', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });

G.crewAshore = {
  w, A, F, at: (k) => (k === 'float' ? { x: ROUND[Math.min(FLOATS, Math.max(1, round())) - 1][0], z: ROUND[Math.min(FLOATS, Math.max(1, round())) - 1][1] } : k === 'idir' ? { x: ix, z: iz } : k === 'sera' ? (w.step ? (w.step === 'lamp' && !w.lit ? LAMP : w.step === 'renaud' && !w.turned ? EDGE : BED) : POST) : POST),
  watching, takeWatch, sent, stop, busy: () => !!doing,
};
