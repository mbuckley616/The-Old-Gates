/* global THREE */
// Hearthwick after Ashenmoor has burned (Session 3929; docs/story/after-ashenmoor.md, passed by Michael on 28 Dec 2026, #3468). Nessa, Barnaby, Mira and Tom went
// "together up the Ironhaven road", which is this one. Every word they say is in game/wick-after-words.js; which visit it is, is `after()` of game/wick.js.
//   told to sell   'ready': new straw in the six empty stalls and a folded blanket on each manger. From 'come' on Mira is at a stall's door, Tom in the straw of the
//                  next, Nessa behind the bar and Barnaby at the long table: every time.
//   told to keep   'ready': eight of the nine horses roped down the yard, their tags on. 'come': the same eight on the north road below the inn, the four with
//                  them. 'gone': neither.
// The horses are the stable's own (`LENT`, world/wickstable.js), stood somewhere else, so each is the horse it was in its stall. The four have the faces and the
// builds they have in Ashenmoor (`LOOKS`, actors/folk.js: a face is worked out from the skin, the hair and the bulk, so those are never changed here). Each is
// two bodies by two names, one for each answer, because what they wear differs; only the one that is wanted is ever made.
// WHO IS WHICH (Session 3948; his note of 28 Dec 2026). Tom cannot get past it: he says a thing twice, answers what nobody asked, and starts when a horse stamps (`JOLT`).
// Barnaby is glad to be alive, and ashamed of it. Nessa cannot look at a fire and Mira's hands shake, and both go on working. Each may be told that the thing in the square is
// dead, once you have killed it; told, they stay told (`S.c.sit`, 'after:<name>': 1 on that visit, 2 from the next), and nobody is mended by it.
// Every place and number is a first guess.
import { G, say } from '../game/ctx.js';
import { feel } from '../actors/mood.js';
import { S, note } from '../game/state.js';
import { Talk, stage } from '../game/quests.js';
import { LINE_MOOD } from '../game/talkmood.js';
import { sat, sit, sitter } from '../game/sitters.js';
import { after, said, town, washed } from '../game/wick.js';
import { BARNABY, MIRA, NESSA, TOM } from '../game/wick-after-words.js';
import { Ride } from '../game/ride.js';
import { LOOKS, SCALE } from '../actors/folk.js';
import { clutched, folded } from '../actors/anim.js';
import { redress } from '../actors/people.js';
import { sitting } from '../actors/sitting.js';
import { lambert, mergeGeos } from '../render/shared.js';
import { rng } from '../core/util.js';
import { AT, STALLS } from './hearthwick.js';
import { Mesher, SURF } from './kit.js';
import { heightAt } from './land.js';
import { TAKEN } from './wat.js';
import { LENT } from './wickstable.js';

const PI = Math.PI, T = { mode: null, w: undefined, folk: {}, made: null, moved: false, rope: null };
/* what is to be seen: null, 'straw', 'here', 'yard', 'road' or 'gone' */
export function mode() { const a = after(), w = said(); if (!a || town() !== w) return null; return w === 'sell' ? (a === 'ready' ? 'straw' : 'here') : a === 'ready' ? 'yard' : a === 'come' ? 'road' : 'gone'; }

/* ---- the eight on their rope: [x, z, yaw] of each, first to last. Down the yard, making for its gateway; and on the north side of the road where it goes down to
   the ford, so that the rest of its width is open to whoever else is on it */
const PITCH = 2.78, WAY = [[314.5, 382.45], [320, 383.15], [326, 384], [336, 384.75], [340, 384.8]];
const onWay = (x) => { let i = 0; while (i < WAY.length - 2 && x > WAY[i + 1][0]) i++; const [a, b] = [WAY[i], WAY[i + 1]], u = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * u; };
const LINE = {
  yard: LENT.map((id, i) => [357.9, 377.3 - i * PITCH, PI]),
  road: LENT.map((id, i) => { const x = 317.4 + i * PITCH, z = onWay(x), q = onWay(x - 1); return [x, z, Math.atan2(1, z - q)]; }),
};
const horse = (id) => G.horses.list.find((h) => h.id === id);
function stand() {
  const at = LINE[T.mode];
  if (!at && !T.moved) return;
  LENT.forEach((id, i) => {
    const h = horse(id); if (!h) return; if (!h.kept) h.kept = { keep: h.keep, habit: h.habit, x: h.home.x, z: h.home.z, y: h.pos.y, yaw: h.home.yaw, tack: h.tack };
    const q = at && at[i], k = h.kept;
    if (q) { h.put({ keep: { box: [q[0], q[1], 0.05, 0.05, q[2]] }, x: q[0], z: q[1], y: heightAt(q[0], q[1]), yaw: q[2], led: true }); h.tack = k.tack || (T.mode === 'road' && i === 1); }
    else { h.put(k); h.tack = k.tack; }
  });
  T.moved = !!at;
}

/* what is made of plain shapes: [geometry, colour] in one mesh */
const thing = (parts) => { const m = new THREE.Mesh(mergeGeos(parts.map(([g, hex]) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; })), lambert({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; return m; };
const box = (x, y, z, a = 0, b = 0, c = 0) => new THREE.BoxGeometry(x, y, z).translate(a, b, c), drum = (r0, r1, h, y, n = 12, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open).translate(0, y, 0);
const HEMP = 0x9a8258, PAPER = 0xcfc4a4;

/* each has a loop of the rope at the foot of the neck, and its tag on the loop */
function loops() {
  for (const id of LENT) {
    const h = horse(id); if (!h || h.loop) continue;
    h.loop = thing([[new THREE.TorusGeometry(1, 0.07, 5, 18).scale(0.225, 0.37, 0.22).rotateX(PI / 4).translate(0, 1.37, -0.77), HEMP], [box(0.006, 0.07, 0.006, -0.235, 1.3, -0.72), HEMP], [box(0.012, 0.085, 0.14, -0.245, 1.23, -0.72), PAPER]]);
    h.root.add(h.loop);
  }
}
/* and the rope between them: a tube through points, laid again each frame it is looked at, so that it stays on what it is tied to */
const VIA = [[-0.245, 1.3, -0.72], [-0.45, 1.16, -0.25], [-0.47, 1.1, 0.35], [-0.38, 1.04, 0.95]], SIDES = 5, R = 0.016;
const POINTS = LENT.length * VIA.length + 5;
function ropeMesh() {
  const g = new THREE.BufferGeometry(), n = POINTS * SIDES, I = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const c = new THREE.Color(HEMP), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) C.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  for (let i = 0; i < POINTS - 1; i++) for (let k = 0; k < SIDES; k++) { const a = i * SIDES + k, b = i * SIDES + (k + 1) % SIDES; I.push(a, a + SIDES, b, b, a + SIDES, b + SIDES); } g.setIndex(I);
  const m = new THREE.Mesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide })); m.frustumCulled = false; m.name = 'hearthwick:rope'; return m;
}
const _v = new THREE.Vector3(), _u = new THREE.Vector3(), _s = new THREE.Vector3(), _t = new THREE.Vector3(), PTS = Array.from({ length: POINTS }, () => new THREE.Vector3());
/* somebody's right hand, if they are standing within reach of it */
function hand(f, to) { if (!f || !f.rig.root.visible) return false; f.rig.bones.handR.getWorldPosition(_v); return _v.distanceTo(to) < 2.2 && !!to.copy(_v); }
function layRope() {
  const m = T.rope, first = horse(LENT[0]); m.visible = !!LINE[T.mode] && !!first && first.root.visible; if (!m.visible || Math.hypot(G.player.pos.x - 332, G.player.pos.z - 376) > 110) return;
  let n = 0; /* the rope runs along the side they are come up to from: the off side in the yard, the near side on the road */
  X = T.mode === 'yard' ? -1 : 1; const at = (h, v, x, y, z) => h.root.localToWorld(v.set(x * X, y, z)), put = (h, a) => at(h, PTS[n++], a[0], a[1], a[2]);
  /* before the first: to Wat's hand in the yard; on the road there is nobody before it, and the end is tied back on its own loop */
  const lead = put(first, [-0.24, 1.25, -0.8]); if (T.mode !== 'yard') at(first, lead, -0.245, 1.12, -0.78); else if (!hand(G.wat && G.wat.folk, lead)) at(first, lead, -0.3, 0.02, -1.1);
  _u.copy(VIA3(first)); PTS[n++].copy(lead).lerp(_u, 0.5).y -= T.mode === 'yard' ? 0.16 : 0;
  LENT.forEach((id, i) => { const h = horse(id), last = i === LENT.length - 1; for (const a of last ? VIA.slice(0, 1) : VIA) put(h, a); });
  /* and after the last: to Tom's hand; in the yard it is tied off there */
  const tail = horse(LENT[LENT.length - 1]), end = _u.copy(VIA3(tail)); if (T.mode !== 'road' || !hand(T.folk.wick_tom_road, end)) at(tail, end, -0.245, 1.05, -0.74);
  const from = PTS[n - 1].clone(); while (n < POINTS) { const k = (n - (POINTS - 4)) / 3; PTS[n].copy(from).lerp(end, Math.max(0, Math.min(1, k))); PTS[n].y -= 0.1 * Math.sin(PI * Math.max(0, Math.min(1, k))); n++; }
  const P = m.geometry.attributes.position, N = m.geometry.attributes.normal;
  for (let i = 0; i < POINTS; i++) {
    _t.copy(PTS[Math.min(POINTS - 1, i + 1)]).sub(PTS[Math.max(0, i - 1)]); if (_t.lengthSq() < 1e-8) _t.set(1, 0, 0); _t.normalize(); _s.set(-_t.z, 0, _t.x); if (_s.lengthSq() < 1e-6) _s.set(1, 0, 0); _s.normalize(); _v.crossVectors(_s, _t);
    for (let k = 0; k < SIDES; k++) { const a = k / SIDES * PI * 2, c = Math.cos(a), s = Math.sin(a), j = i * SIDES + k, x = _s.x * c + _v.x * s, y = _s.y * c + _v.y * s, z = _s.z * c + _v.z * s; N.setXYZ(j, x, y, z); P.setXYZ(j, PTS[i].x + x * R, PTS[i].y + y * R, PTS[i].z + z * R); }
  }
  P.needsUpdate = N.needsUpdate = true;
}
let X = 1; const _w = new THREE.Vector3(), VIA3 = (h) => h.root.localToWorld(_w.set(VIA[0][0] * X, VIA[0][1], VIA[0][2]));

/* ---- what is laid out: straw and blankets, the pots, the scales, Mira's box, Tom's boots and his bag */
const EMPTY = [2, 3, 4, 5, 6, 8], BLANKET = [0x6d5a44, 0x55606a, 0x7a3a30, 0x8a7a58, 0x4c5a48, 0x6a5068], F = () => STALLS[2].y;
const inn = (lx, lz) => { const q = AT.inn.P(lx, lz); return { x: q[0], z: q[1] }; };
const BAR = [1.6, 4.82], SEAT = [-5.75, -4.02], TABLE = -3.2;   /* the bar's far end, where there is room to stand; and the bench under the front window */
const MIRA_AT = [367.45, STALLS_Z(TAKEN[0]) - 0.1], TOM_AT = [370.35, STALLS_Z(TAKEN[1]) + 0.55] /* at the back of it, his face to the way out */;
function STALLS_Z(i) { return 377.4 - 3.1 * i; }   /* (as world/hearthwick.js lays them: this is read before the town is built) */
/* the stable's own light under its roof, as it is laid on the rest of it (world/hearthwick.js) */
const lit = () => ({ x: 367.1, y: F() + 2.3, z: 365, r: 9, base: 0.36 });
function straw() {
  const M = new Mesher(39291), y = F(), RR = rng('wick:straw'); M.lit = lit();
  for (const i of EMPTY) { const s = STALLS[i], nx = 9, nz = 8, H = []; M.at(369.62, y, s.z).ink(0xa98c44, SURF.thatch, 0.16);
    for (let a = 0; a <= nx; a++) { H.push([]); for (let b = 0; b <= nz; b++) { const e = Math.min(a, nx - a, b, nz - b); H[a].push(0.035 + (e ? 0.05 + 0.075 * RR() : 0)); } }
    const at = (a, b) => [-1.78 + 3.5 * a / nx, H[a][b], -1.44 + 2.88 * b / nz]; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) M.quad(at(a, b), at(a, b + 1), at(a + 1, b + 1), at(a + 1, b), 0.86 + 0.14 * RR(), 0.86 + 0.14 * RR(), 0.86 + 0.14 * RR(), 0.86 + 0.14 * RR());
    M.ink(0xc0a058, SURF.thatch, 0.2); for (let k = 0; k < 26; k++) M.box(RR() * 3.1 - 1.6, 0.11 + 0.04 * RR(), RR() * 2.4 - 1.2, 0.12 + 0.1 * RR(), 0.006, 0.008, RR() * 3); }
  return M.mesh('hearthwick:straw');
}
/* (`all`: a blanket on every manger; or not on Tom's, who has his under him) */
function blankets(all) {
  const M = new Mesher(39292), y = F(); M.lit = lit();
  EMPTY.forEach((i, k) => { const s = STALLS[i], mine = !all && i === TAKEN[1]; M.at(371.06, y + 1.04, s.z, 0.06 * (k % 3 - 1)); if (mine) return;
    M.ink(BLANKET[k], SURF.cloth, 0.06); for (let j = 0; j < 4; j++) M.box(0.004 * (j % 2), 0.022 + j * 0.04, 0.01 * (j % 3), 0.2, 0.018, 0.33 - 0.006 * j); M.ink(0xb8a888, SURF.cloth, 0.04).box(0.0, 0.165, 0.2, 0.2, 0.003, 0.03); });
  if (!all) { M.at(TOM_AT[0], y, TOM_AT[1] - 0.12).ink(BLANKET[3], SURF.cloth, 0.08).box(0, 0.135, 0, 0.42, 0.012, 0.36, 0.05); }
  return M.mesh('hearthwick:blankets');
}
/* a pot by its mouth, its foot at y */
const pot = (r, h, hex, x, y, z, up = 1) => [[new THREE.CylinderGeometry(up > 0 ? r : r * 0.72, up > 0 ? r * 0.72 : r, h, 14, 1, true).translate(x, y + h / 2, z), hex], [new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.012, 14).translate(x, up > 0 ? y + 0.006 : y + h, z), hex], [new THREE.TorusGeometry(r, 0.012, 5, 16).rotateX(PI / 2).translate(x, up > 0 ? y + h : y + 0.012, z), hex]];
function atInn() {
  const g = new THREE.Group(), y = AT.inn.F, b = inn(BAR[0], BAR[1] - 0.62), bar = thing([
    /* washed, and stood on their mouths to drain; one small one in hand is hers */
    ...pot(0.15, 0.2, 0x3c3a38, 0.12, 0, 0.55, -1), ...pot(0.12, 0.16, 0x7a4a30, -0.16, 0, 0.6, -1), ...pot(0.13, 0.17, 0x7a4a30, -0.12, 0, 0.92, -1), ...pot(0.1, 0.14, 0x3c3a38, 0.17, 0, 0.88, -1), ...pot(0.085, 0.12, 0x8a5a3a, 0.12, 0.215, 0.55, -1), ...pot(0.1, 0.12, 0x7a4a30, 0.02, 0, 0.12)]);
  bar.position.set(b.x, y + 1.106, b.z); g.add(bar);
  const t = inn(SEAT[0], TABLE), brass = 0xb58a3a, dark = 0x8a6426, pan = (x) => [[new THREE.SphereGeometry(0.075, 12, 5, 0, PI * 2, PI * 0.62, PI * 0.38).scale(1, 0.55, 1).translate(x, 0.115, 0), brass], ...[0, 1, 2].map((k) => { const a = k * 2.094, l = new THREE.CylinderGeometry(0.0022, 0.0022, 0.19, 4); const v = new THREE.Vector3(-Math.cos(a) * 0.068, 0.178, -Math.sin(a) * 0.068), u = v.clone().normalize(); l.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u)).translate(x + Math.cos(a) * 0.034, 0.188, Math.sin(a) * 0.034); return [l, dark]; })];
  const scales = thing([[drum(0.07, 0.085, 0.022, 0.011), brass], [drum(0.008, 0.012, 0.3, 0.17, 8), brass], [new THREE.SphereGeometry(0.016, 8, 6).translate(0, 0.325, 0), brass], [box(0.33, 0.012, 0.012, 0, 0.283, 0), brass], ...pan(-0.16), ...pan(0.16)]);
  scales.position.set(t.x, y + 0.821, t.z + 0.03); g.add(scales); return g;
}
/* Mira's box: open, its lid back, and what is in it; beside it a pile of strips torn off a sheet */
const chest = (lid) => [[box(0.42, 0.02, 0.26, 0, 0.01, 0), 0x5a3a22], [box(0.42, 0.18, 0.018, 0, 0.1, -0.121), 0x6b4528], [box(0.42, 0.18, 0.018, 0, 0.1, 0.121), 0x6b4528], [box(0.018, 0.18, 0.26, -0.201, 0.1, 0), 0x6b4528], [box(0.018, 0.18, 0.26, 0.201, 0.1, 0), 0x6b4528], [lid ? box(0.43, 0.27, 0.02, 0, 0.32, 0.15).rotateX(0) : box(0.43, 0.025, 0.27, 0, 0.2, 0), 0x5a3a22], [box(0.05, 0.05, 0.008, 0, lid ? 0.42 : 0.16, lid ? 0.138 : -0.134), 0x8a6a34]];
function boxOf() {
  const w = [0.055, 0.05, 0.045]; return thing([...chest(true), ...[[-0.15, -0.05, 0x5a7a5a], [-0.06, 0.03, 0x7a5a3a], [0.03, -0.05, 0x8a8a7a], [0.11, 0.04, 0x4a5a6a], [0.16, -0.06, 0x7a5a3a]].flatMap(([x, z, hex], i) => { const r = w[i % 3] * 0.62; return [[new THREE.CylinderGeometry(r, r, 0.15, 9).translate(x, 0.1, z), hex], [new THREE.CylinderGeometry(r * 0.5, r * 0.6, 0.03, 8).translate(x, 0.19, z), 0xb09a70]]; }),
    ...[0, 1, 2, 3].map((k) => [box(0.24, 0.016, 0.075, -0.42 + 0.01 * k, 0.12 + k * 0.017, 0.02 * (k % 2)).rotateY(0.03 * k), 0xd8d0bc])]);
}
/* one boot: its sole on the ground, the toe toward −z */
const boot = (x, z, yaw, over) => [[0.2, 0.075, 0.085, 0.03, 0.035, 0.02], [0.24]].slice(0, 1).flatMap(() => [[new THREE.CylinderGeometry(0.066, 0.055, 0.26, 9, 1, true).translate(0, 0.2, 0.05), 0x2a1c12], [box(0.092, 0.075, 0.25, 0, 0.05, -0.02), 0x2a1c12], [box(0.1, 0.018, 0.27, 0, 0.009, -0.02), 0x1a120c], [new THREE.CylinderGeometry(0.058, 0.058, 0.006, 9).translate(0, 0.27, 0.05), 0x120c08]]).map(([g, hex]) => [(over ? g.rotateZ(PI / 2).translate(0.05, 0.05, 0) : g).rotateY(yaw).translate(x, 0, z), hex]);
const bag = () => [[new THREE.SphereGeometry(0.2, 12, 8).scale(1.0, 0.85, 0.75).translate(0, 0.165, 0), 0x7a6a48], [new THREE.CylinderGeometry(0.05, 0.1, 0.1, 9).translate(0, 0.36, 0), 0x7a6a48], [new THREE.TorusGeometry(0.056, 0.012, 5, 10).rotateX(PI / 2).translate(0, 0.33, 0), HEMP]];
function atStable() {
  const g = new THREE.Group(), y = F(), b = boxOf(); b.position.set(MIRA_AT[0] + 0.12, y + 0.04, MIRA_AT[1] - 0.62); b.rotation.y = PI / 2 + 0.25; g.add(b); T.solid = [G.Zones.deepwood.circle(b.position.x, b.position.z, 0.24, y - 1, y + 0.3)];
  const m = thing([...boot(0, 0, 0.3), ...boot(0.17, 0.06, 0.05, true)]); m.position.set(TOM_AT[0] - 0.5, y + 0.12, TOM_AT[1] - 1.25); g.add(m); const s = thing(bag()); s.position.set(TOM_AT[0] + 0.1, y + 0.03, TOM_AT[1] + 0.68); g.add(s); return g;
}
/* on the horses' backs: Tom's bag on the last, tied across, and Mira's box on the third */
function burdens() {
  const last = horse(LENT[7]), third = horse(LENT[2]), girth = (z) => [new THREE.TorusGeometry(1, 0.05, 4, 20).scale(0.34, 0.43, 0.34).translate(0, 1.17, z), 0x5a4630];
  const a = thing([...bag().map(([g, h]) => [g.scale(1, 1, 1.25).rotateZ(PI / 2).translate(0.12, 1.66, 0.02), h]), [box(0.5, 0.02, 0.52, 0, 1.56, 0.02), 0x55606a], girth(0.0)]), b = thing([...chest(false).map(([g, h]) => [g.rotateY(PI / 2).translate(0, 1.585, 0), h]), [box(0.46, 0.02, 0.5, 0, 1.57, 0), 0x7a3a30], girth(0.0)]);
  last.root.add(a); third.root.add(b); return [a, b];
}
function things() {
  const g = new THREE.Group(); g.name = 'hearthwick:after'; const M = (T.made = { g, straw: straw(), all: blankets(true), some: blankets(false), inn: atInn(), stable: atStable(), burdens: burdens() });
  for (const k of ['straw', 'all', 'some', 'inn', 'stable']) g.add(M[k]); T.rope = ropeMesh(); g.add(T.rope); loops(); (G.builtOf.deepwood.group || G.scene).add(g);
}

/* ---- the four */
/* as they came out of it (Session 3983; Michael: "They do not look as though they've barely survived a horrific attack"): each by what happened to them, in what their lines say; `fire` is
   actors/figure-burnt.js's. Nessa went up to the window and saw the light in its back, and ran in a gown: its hem is burned to the knee, her hair is down, the soot has run under her eyes, and Oda's
   apron over it all is clean. Barnaby was at every door on his side of the square: blackest of them, his brow bound, a sleeve gone from his bad arm, and one boot, for he never went back for the other.
   Mira has torn her own sleeve off, and the foot of her gown, for bandages, and her hands are the dirtiest thing about her. Tom was out on the grass shouting at it, and came through the brook: more mud
   than soot, his sleeve burned to the elbow and that hand and arm bound.
   Told to sell they stay, and are not left so: two days on, and only while you are well away, they have washed, and wear what the town has lent (Oda a gown each to Nessa and Mira; Wat a
   shirt and coat each to the men, and Barnaby a pair of boots). Told to keep, they are met on the road the once, as they are */
const FROM = { nessa: LOOKS.nessa, barnaby: LOOKS.barnaby, mira: LOOKS.mira, tom: LOOKS.tom }, plain = ({ apron, ...l }) => l;
const FIRE = {
  nessa: { n: 1, soot: 0.9, hem: 0.3, wept: true, bare: { R: 1.12 } },
  barnaby: { n: 2.4, soot: 1, hem: 0.1, brow: true, bare: { L: 1.136 } },
  mira: { n: 4.1, soot: 0.75, hem: 0.22, loose: true, bare: { L: 1.335 } },
  tom: { n: 7.4, soot: 0.65, mud: 1, hem: 0.11, bare: { L: 1.15 }, bind: { L: [1.06, 0.915] } },
};
const WORN = {
  nessa: { ...plain(FROM.nessa), hairStyle: 'long', tunic: 0x6a3830, dress: 0x6a3830, fire: FIRE.nessa }, barnaby: { ...FROM.barnaby, tunic: 0x6a5230, trim: 0x5a4630, oneBoot: 'R', sock: 0x8c8068, fire: FIRE.barnaby },
  mira: { ...plain(FROM.mira), tunic: 0x36544a, dress: 0x36544a, fire: FIRE.mira }, tom: { ...FROM.tom, fire: FIRE.tom },
};
const WEAR = {
  wick_nessa: { ...WORN.nessa, apron: 0xb0a68c, fire: { ...FIRE.nessa, spare: true } }, wick_nessa_road: { ...WORN.nessa, mantle: 0x4a4038 }, wick_barnaby: WORN.barnaby, wick_barnaby_road: { ...WORN.barnaby, mantle: 0x4a3a2a },
  wick_mira: WORN.mira, wick_mira_road: WORN.mira, wick_tom: { ...WORN.tom, oneBoot: 'none', sock: 0x8c8068 }, wick_tom_road: { ...WORN.tom, mantle: 0x4e4a34 },
};
const LOAN = {
  wick_nessa: { ...FROM.nessa, apron: 0xb0a68c, tunic: 0x4c5868, dress: 0x4c5868, trim: 0x3a4450, sleeve: 0xb8ae98 }, wick_barnaby: { ...FROM.barnaby, tunic: 0x5a5a48, trim: 0x44442f, sleeve: 0xa89c84, boots: 0x3a2a1c },
  wick_mira: { ...plain(FROM.mira), tunic: 0x7a6a4a, dress: 0x7a6a4a, trim: 0x5a4c34, sleeve: 0xc8bea6 }, wick_tom: { ...FROM.tom, tunic: 0x54483c, trim: 0x3c3228, sleeve: 0xa09480, oneBoot: 'none', sock: 0xa89c84 },
};
/* which of the two each has on: asked as they are made and whenever you have been away */
const clothe = () => { for (const id in LOAN) if (T.folk[id]) redress(T.folk[id].rig, washed() ? LOAN[id] : WEAR[id]); };
G.on('wicktown', clothe);
for (const id in WEAR) { LOOKS[id] = WEAR[id]; const n = id.split('_')[1]; if (SCALE[n]) SCALE[id] = SCALE[n]; }

/* what their hands do */
const strip = (P, t, c) => { const u = (t / 5.5) % 1, k = u < 0.55 ? u / 0.55 : 1 - (u - 0.55) / 0.45; P.rw = P.lw = 1; P.rh.set(0.05 + 0.03 * k, 1.42 - 0.24 * k + c.dy, -0.3 - 0.05 * k); P.lh.set(-0.06 - 0.12 * k, 1.36 - 0.2 * k + c.dy, -0.32); P.rd.set(-0.4, 0.5, -0.7); P.lean = 0.1; P.head = -0.12; };
const taken = (P, t, c) => { P.rw = P.lw = 1; P.rh.set(0.16, 1.16 + c.dy, -0.34); P.lh.set(-0.15, 1.12 + c.dy, -0.33); P.rd.set(-0.5, 0.3, -0.7); P.lean = 0.05; P.head = -0.02; };
const atScales = (P, t, c) => { const u = (t / 14) % 1, k = u < 0.5 ? 0 : Math.sin((u - 0.5) * 2 * PI) ** 2; P.rw = P.lw = 1; P.rh.set(0.26 - 0.08 * k, c.T + 0.055 + 0.1 * k, -0.34 - 0.24 * k); P.lh.set(-0.27, c.T + 0.055, -0.36); P.rd.set(-0.9, 0.1, -0.4); P.lean = 0.17; P.head = -0.3; };
const scrub = (P, t, c) => { const a = t * 3.1; P.rw = P.lw = 1; P.rh.set(0.05 + 0.05 * Math.cos(a), c.T + 0.15, -0.45 + 0.05 * Math.sin(a)); P.lh.set(-0.13, c.T + 0.08, -0.44); P.rd.set(-0.5, -0.6, -0.5); P.lean = 0.14; P.head = -0.34; c.rag = 1; };
const reins = (y, z) => (P, t) => { P.rw = P.lw = 1; P.rh.set(0.09, y + 0.006 * Math.sin(t * 0.8), z); P.lh.set(-0.09, y + 0.006 * Math.sin(t * 0.8 + 1), z); P.rd.set(0, 0.2, -1); };
const held = (P) => { P.rw = 1; P.rh.set(0.34, 1.12, -0.06); P.rd.set(0.6, 0.4, -0.5); P.lw = 0.8; P.lh.set(-0.16, 1.0, -0.2); P.head = -0.02; };
/* a hand put to a boot in a stirrup, and taken away */
const touch = (P, t) => { const u = (t / 4) % 1, k = u < 0.2 ? u / 0.2 : u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4; P.rw = P.lw = 1; P.rh.set(0.14, 1.0 + 0.02 * k, -0.24 - 0.2 * k); P.rd.set(-0.1, 0.2, -1); P.lh.set(-0.16, 1.02, -0.2); P.lean = 0.07 * k; P.head = -0.06 + 0.16 * k; };

/* ---- how each is standing it */
/* arms folded, across her (actors/anim.js) */
const HOLDS = (P, t, c) => { folded(P); P.lean = 0.04; P.head = -0.1 + 0.02 * Math.sin(t * 0.7); };
/* a strip rolled by hands that shake; and the one time they do not */
const shaking = (c, t) => (Talk.id && Talk.id.startsWith('wick_mira') && Talk.nid === 'mira_dead' ? 0 : 0.009 * (0.55 + 0.45 * Math.sin(t * 0.9)));
const shakes = (pose) => (P, t, c) => { pose(P, t, c); const a = shaking(c, t); P.rh.x += a * Math.sin(t * 57); P.rh.y += a * Math.sin(t * 49 + 1); P.lh.y += a * Math.sin(t * 53 + 2); };
/* both hands thrown open as he talks; on the horse one of them only, to show the bruise on the other arm */
const glad = (P, t, c) => { const k = 0.5 + 0.5 * Math.sin(t * 2.3), j = 0.5 + 0.5 * Math.sin(t * 1.7 + 1); P.rw = P.lw = 1; P.rh.set(0.3 + 0.08 * k, 1.2 + 0.12 * k + c.dy, -0.36); P.lh.set(-0.3 - 0.08 * j, 1.18 + 0.12 * j + c.dy, -0.36); P.rd.set(0.2, 0.7, -0.6); P.lean = 0.02; P.head = 0.05 * Math.sin(t * 1.9); };
const bruise = (P, t) => { P.rw = P.lw = 1; P.lh.set(-0.06, 1.24 + 0.01 * Math.sin(t * 1.3), -0.34); P.rh.set(0.04, 1.3 + 0.015 * Math.sin(t * 2.1), -0.3); P.rd.set(-0.9, 0.1, -0.3); P.head = -0.22; };
/* sat on the ground, the knees drawn up, and holding himself: a hand on each arm (he had his arms round his knees, which came out as arms crossed on nothing; his note, Session 3983) */
const huddle = (P, A, e, h, hy) => { const y = h + 0.13; A.f0.set(0.1, 0.125, -0.4); A.f1.set(-0.1, 0.125, -0.36); /* (on the straw as it is drawn: his feet were in it) */ P.lean = 0.2 * e; P.crouch = 0; return hy + (y - hy) * e; };
const knees = (P, t, c) => { const k = jolt(); clutched(P, c.dy + 0.075 + 0.02 * k); P.rh.z += 0.005; P.lh.z += 0.005; P.lean = 0.17 - 0.2 * k + 0.012 * Math.sin(t * 1.6); P.head = -0.12 + 0.2 * k; };
const roped = (P, t, c) => { const k = jolt(); held(P, t, c); clutched(P, 0.04 * k, true); P.lean = 0.05 - 0.13 * k; P.head = -0.05 + 0.1 * k; };

/* what makes Tom start: a forefoot stamped, by any horse that is near him (they do it of themselves, now and then), and what he hears at a line of his own */
const JOLT = { at: -99, by: null, r: 11, secs: 2.4 }, jolt = () => { const u = G.t - JOLT.at; return u < 0 || u > JOLT.secs ? 0 : u < 0.1 ? u / 0.1 : u < 1.3 ? 1 : 1 - (u - 1.3) / (JOLT.secs - 1.3); };
const tomNow = () => T.folk[T.mode === 'road' ? 'wick_tom_road' : 'wick_tom'];
function start(h) { const f = tomNow(); if (!f || G.t - JOLT.at < 3) return; JOLT.at = G.t; JOLT.by = h || null; feel(f, 'afraid', 1.7); }
const near = (f) => { let b = null, bd = JOLT.r; for (const h of G.horses.list) { const d = h.root.visible ? Math.hypot(h.pos.x - f.pos.x, h.pos.z - f.pos.z) : 99; if (d < bd) { bd = d; b = h; } } return b; };
function stamps() {
  const f = tomNow(); if (!f || !f.rig.root.visible) return;
  if (JOLT.owed && G.t > JOLT.owed) { JOLT.owed = 0; const h = near(f); if (h) h.anim.stampT = 0; else start(null); }
  for (const h of G.horses.list) { const on = h.anim.stamp > 0; if (on && !h.stamped && Math.hypot(h.pos.x - f.pos.x, h.pos.z - f.pos.z) < JOLT.r) { say('hoof_stone', h.pos, 0.55); start(h); } h.stamped = on; }
}
/* his fingers shut on his own sleeves: `both`, or the left alone (the other has the rope) */
const grips = (both) => (c) => { const F = c.rig.person && c.rig.person.fig && c.rig.person.fig.F; if (!F || !F.curl) return; F.curl.Lx = 0.52; if (both) F.curl.Rx = 0.52; };
/* where he looks: at the way out, or at what he heard */
const LOOK = new THREE.Vector3(), listens = (out) => ({ get away() { return jolt() > 0.05; }, get look() { const h = JOLT.by; return jolt() > 0.05 ? (h ? LOOK.set(h.pos.x, h.pos.y + 0.9, h.pos.z) : LOOK.copy(out).setZ(out.z - 6)) : out; } });
const G_ = (o, more) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(more));
/* Nessa on the road, who looks behind her */
const behind = (q) => { const back = new THREE.Vector3(q.x + 14, F0() + 1.6, q.z + 2.5); return { get away() { return (G.t % 9) > 6.4 && !(Talk.id === 'wick_nessa_road'); }, look: back }; }, F0 = () => heightAt(330, 384);

/* up on a horse that stands: the rider's body as game/ride.js seats yours, with nothing moving under it. Laid over the standing body each frame */
const _a = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), SADDLE = { y: 1.585, z: -0.1 }, LEG = { x: 0.6, out: 0.5, shin: -0.85, foot: 0.2 };
const mounted = (id, back) => (c) => {
  const h = horse(id), f = c.rig; if (!h || !f.root.visible) return; const b = f.bones, hr = h.root; hr.updateMatrixWorld(true); hr.localToWorld(f.root.position.set(0, h.anim.o ? h.anim.o.bob : 0, SADDLE.z)); f.root.quaternion.copy(hr.quaternion);
  b.hips.position.set(0, SADDLE.y * h.size / c.sc, 0);
  for (const [t, s, o, k] of [[b.thighR, b.shinR, b.footR, 1], [b.thighL, b.shinL, b.footL, -1]]) { t.quaternion.setFromEuler(_e.set(LEG.x, 0, k * LEG.out)); s.quaternion.setFromEuler(_e.set(LEG.shin, 0, 0)); o.quaternion.setFromEuler(_e.set(LEG.foot, 0, 0)); }
  b.spine.rotation.x += back; f.root.updateMatrixWorld(true);
};

const side = (i, off, on = 0) => { const [x, z, yaw] = LINE.road[i]; return { x: x - Math.cos(yaw) * off - Math.sin(yaw) * on, z: z + Math.sin(yaw) * off - Math.cos(yaw) * on, yaw }; };   /* `off` to the near side of the i-th, `on` ahead of its middle */
/* Mira goes along the line: beside each of the two who ride, the box, and Tom, and back */
const ROUND = [[0, 0.02], [1, 0.02], [2, 0], [6, 0.2], [2, 0], [1, 0.02]], STOP = 0.12;   /* hours of the world at each: twelve seconds */
function along(f) {
  const i = Math.floor(G.sky.hour / STOP) % ROUND.length, p = G.player, w = f.spot; let k = i;
  if (w !== undefined && w !== i && (Talk.id === f.id || Math.hypot(p.pos.x - f.pos.x, p.pos.z - f.pos.z) < 4)) k = w;
  f.spot = k; return MIRA_BY[k];
}
const MIRA_BY = ROUND.map(([i, on]) => { const s = side(i, 0.98, on); return { x: s.x, z: s.z, yaw: s.yaw - PI / 2, does: i < 2 ? touch : null, turns: true }; });

const stripOf = () => thing([[box(0.045, 0.3, 0.004, 0, -0.15, 0), 0xd8d0bc]]);
const PLACE = {
  wick_nessa: () => { const q = inn(...BAR); return { at: { ...q, y: AT.inn.F, yaw: PI, does: scrub, tall: 1.106, turns: true }, during: () => HOLDS }; },
  wick_barnaby: () => { const q = inn(...SEAT); return { at: { ...q, y: AT.inn.F, yaw: 0, seat: 0.475, rest: 'chair', tall: 0.82, does: atScales }, during: (n) => (n === 'barnaby_sold' || n === 'barnaby_happened' || n === 'barnaby_back' ? atScales : glad) }; },
  /* in the stall's mouth, on her knees, her side to the aisle's light; "She takes it out" */
  wick_mira: () => ({ at: { x: MIRA_AT[0], z: MIRA_AT[1], y: F() + 0.04, yaw: PI / 2 - 0.35, seat: 0, rest: 'kneel', does: shakes(strip) }, during: () => shakes(taken), extra: { strip: stripOf },
    after(c) { const m = c.extra.strip, on = Talk.id === 'wick_mira'; m.visible = c.rig.root.visible; if (!m.visible) return; c.rig.bones[on ? 'handR' : 'head'].getWorldPosition(_a); _q.copy(c.rig.root.quaternion); m.quaternion.copy(_q);
      if (on) m.position.set(0, -0.09, -0.03).applyQuaternion(_q).add(_a); else { m.position.set(0.0, 0.035, -0.13).applyQuaternion(_q).add(_a); m.rotateX(0.42); } } }),
  wick_tom: () => ({ at: G_({ x: TOM_AT[0], z: TOM_AT[1], y: F() + 0.04, yaw: PI / 2 - 0.12, seat: 0.11, rest: huddle, does: knees }, listens(new THREE.Vector3(362, F() + 1.2, TOM_AT[1] - 1.5))), during: () => knees, after: grips(true) }),
  wick_nessa_road: () => ({ at: G_({ ...side(1, 0), does: reins(1.22, -0.2), turns: false }, behind(side(1, 0))), during: () => reins(1.22, -0.2), after: mounted(LENT[1], 0) }),
  /* very straight, and his hands well back */
  wick_barnaby_road: () => ({ at: { ...side(0, 0), does: reins(1.16, -0.2), turns: false }, during: (n) => (n === 'barnaby_kept' ? bruise : reins(1.16, -0.2)), after: mounted(LENT[0], 0.05) }),
  wick_mira_road: () => ({ where: along, x: MIRA_BY[0].x, z: MIRA_BY[0].z, during: () => null }),
  wick_tom_road: () => { const s = side(7, 0.92, 0.95); return { at: G_({ x: s.x, z: s.z, yaw: s.yaw + PI / 2 + 0.3, does: roped, turns: false }, listens(new THREE.Vector3(s.x - 6, heightAt(s.x, s.z) + 1.4, s.z + 9))), during: () => roped, after: grips(false) }; },
};
const WHO = { nessa: ['Nessa', NESSA], barnaby: ['Barnaby', BARNABY], mira: ['Mira', MIRA], tom: ['Tom', TOM] };
/* a face for each line */
const FACE = {
  nessa: { '*': 'tired', nessa_sold: 'strain', nessa_kept: 'wary', nessa_again: 'calm', nessa_out: 'sad', nessa_saw: 'afraid', nessa_inn: 'sad', nessa_dead: 'pleased' },
  barnaby: { '*': 'pleased', barnaby_happened: 'sad', barnaby_back: 'sad', barnaby_dead: 'pleased' },
  mira: { '*': 'firm', mira_sold: 'tired', mira_kept: 'strain', mira_again: 'tired', mira_hurt: 'tired', mira_saw: 'wary', mira_else: 'sad', mira_back: 'sad', mira_edna: 'strain', mira_dead: 'pleased' },
  tom: { '*': 'strain', tom_sold: 'wary', tom_kept: 'wary', tom_again: 'tired', tom_sheep: 'sad', tom_saw: 'afraid', tom_back: 'wary', tom_dead: 'strain', tom_nothing: 'sad' },
}, BEARS = { nessa: 'tired', barnaby: 'pleased', mira: 'tired', tom: 'wary' };
/* what was in the square is dead, by your hand: asked of the world, never guessed */
const killed = () => !!(S.w.dead && S.w.dead['faolchu:0']) || (!!(S.w.flags && S.w.flags.burned) && stage('the_rubbing') >= 30);
for (const n in WHO) for (const end of ['', '_road']) {
  const N = WHO[n][0], id = 'wick_' + n + end, K = 'after:' + n, when = {}, does = { [n + '_dead']: () => { sit(K, 1); if (n === 'tom') JOLT.owed = G.t + 2.2; } };
  when[N + ': you told Wat to sell, and it is the visit after he made ready'] = () => !end; when[N + ': you told Wat to keep, and it is the visit after he made ready'] = () => !!end;
  when[N + ': you told Wat to sell, and have said that it is dead: from the next visit on'] = () => !end && sat(K) === 2;
  when['you have killed what was in the square, and have not said so'] = () => killed() && !sat(K);
  if (n === 'mira') { when['you have found Edna alive, and have not said so'] = () => stage('the_rubbing') >= 45 && !sat('after:edna'); does.mira_edna = () => sit('after:edna'); }
  if (n === 'tom') does.tom_back = () => { JOLT.owed = G.t + 0.05; };
  sitter(id, { words: WHO[n][1], when, does }); LINE_MOOD[id] = FACE[n];
}
/* told on this visit; and from the next, which is once you have been well away */
const away = () => { const p = G.player; if (p && S.c.sit && Math.hypot(p.pos.x - 350, p.pos.z - 380) > 130) for (const n in WHO) if (sat('after:' + n) === 1) sit('after:' + n, 2); };
const now = () => !!G.started && !G.opening && G.zone === 'deepwood';
const wanted = (id) => now() && T.mode === (id.endsWith('_road') ? 'road' : 'here') && T.w === S.w;
function people() {
  if (T.mode !== 'here' && T.mode !== 'road') return;
  for (const id in PLACE) {
    if (id.endsWith('_road') !== (T.mode === 'road')) continue;
    if (T.folk[id]) { T.folk[id].settle(); continue; }
    const q = PLACE[id](), n = id.split('_')[1], f = T.folk[id] = sitting(id, { x: q.x ?? q.at.x, z: q.z ?? q.at.z, zone: 'deepwood', name: WHO[n][0], where: q.where || (() => q.at), during: q.during || null, shown: () => wanted(id), extra: q.extra || {} });
    f.bearing = BEARS[n]; if (q.after) f.after = q.after; f.settle();
  }
  clothe();
}

/* ---- once for each turn of the town, for each save taken up, and as the town is built */
function apply() {
  T.w = S.w; T.mode = mode(); if (!T.made) { if (!T.mode) return; things(); }
  const M = T.made, m = T.mode, lie = m === 'straw' || m === 'here'; M.straw.visible = lie; M.all.visible = m === 'straw'; M.some.visible = M.inn.visible = M.stable.visible = m === 'here'; for (const s of T.solid) s.dead = m !== 'here';
  stand(); for (const id of LENT) { const l = horse(id).loop; l.visible = !!LINE[m]; l.scale.x = m === 'yard' ? -1 : 1; } for (const b of M.burdens) b.visible = m === 'road'; people();
}
/* the journal's page of it, once, as you first come on what Wat has done (docs/story/the-deepwood-lines.md, 10: its words) */
const PAGE = { sell: 'Wat has made up the stalls with clean straw. Nobody asked him to.', keep: 'Wat is taking eight horses over the pass, to anybody who cannot walk. They have their tags on.' };
G.on('wickseen', () => { const w = S.w.wick, t = w && PAGE[w.said]; if (t && !S.c.journal.some((e) => e.text === t)) note(t, 'till_theyre_back'); });
function tick() { if (!now() || !G.builtOf || !G.builtOf.deepwood || !G.wat || !G.wat.folk) return; if (T.w !== S.w || T.mode !== mode()) apply(); if (T.rope) layRope(); if (T.mode === 'here' || T.mode === 'road') { stamps(); away(); } }
const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
G.wickafter = { T, LINE, mode, JOLT, jolt };
