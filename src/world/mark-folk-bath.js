/* global THREE */
/* Who is in the Mark's hot baths, and how one bathes there (Session 4089; Michael, 29 Dec 2026: "people in the hot bath are seated facing the wrong way, plus they're fully clothed which seems odd").
   What is worn in the water: a man linen breeches to under the knee, a woman a shift of linen with no sleeves over the same; hair tied up, feet bare (`bathe`, actors/figure-shape.js). All of them are grown.
   They sit with their backs to the pool's edge, on the ledge along either side of it, and face each other over the water. Whoever comes out of it goes about in a sheet of linen (`Sheet`), and
   one after another goes round the screen to the cold plunge, on purpose, in with a shout and out again shivering, and back to the hot. Nobody is seen to undress: one comes and goes from behind
   the screen, and only while you are not there to see it (`o.from`, ironhaven-roomfolk.js).
     The room is kept as the others of mark-folk-rooms.js are; `SAUNTER` below is the round between the two waters */
import { G, say } from '../game/ctx.js';
import { ITEMS, S } from '../game/state.js';
import { ready, utter } from '../core/voicelist.js';
import { Zones } from './collide.js';
import { CAST } from './ironhaven-roomfolk-cast.js';
import { doorOf, named, seatOf } from './mark-folk-rooms.js';
import { BATHS } from './mark-rooms-baths.js';
import { LOOKS } from './ironhaven-folk-body.js';
import { POSES, REST, TALKS } from './ironhaven-roomfolk-poses.js';
import { markman } from './markmen.js';
import { lambert } from '../render/shared.js';
import { rng, smooth } from '../core/util.js';

const LINEN = [0x9a917d, 0x8d8674, 0xa39a86, 0x857f70], any = (L, x) => L[Math.floor(x * L.length) % L.length];
/* a Markman, as they are in the water */
const bather = (id, q) => {
  const m = markman(id, q), L = m.L, R = rng('mark:bath:' + id), cloth = any(LINEN, R()), man = !m.o.woman; const w = { ...m.w }; delete w.braids;
  L.bathe = man ? 'bare' : 'shift'; L.tunic = man ? L.skin : cloth; L.sleeve = L.skin; L.trim = cloth; L.trousers = cloth; L.boots = L.skin; L.skirt = man ? null : 'tunic'; for (const k of ['dress', 'bracer', 'mantle', 'hood', 'cloak']) delete L[k];
  if (L.hairStyle !== 'bald' && (!man || L.hairStyle !== 'short')) L.hairStyle = 'bun'; return { ...m, L, w };
};
const row = (o) => ({ skins: [0xddb69c], hairs: [0xb3a386], tunic: 0x9a917d, bare: true, wear: {}, h: 1, bulk: 1.05, born: bather, ...o }), M = (o = {}) => row({ hairStyle: 'short', skirt: 'tunic', ...o }), W = (o = {}) => row({ woman: true, hairStyle: 'bun', skirt: 'tunic', bulk: 0.97, shoulders: 0.93, ...o });
LOOKS['man:bath1'] = M({ beard: true, full: true, bulk: 1.16 }); LOOKS['man:bath2'] = M({ hairStyle: 'tail', bulk: 1.02 }); LOOKS['man:bath3'] = M({ beard: true, bulk: 1.1 }); LOOKS['man:bathold'] = M({ old: true, grey: true, beard: true, full: true });
LOOKS['woman:bath1'] = W(); LOOKS['woman:bath2'] = W({ bulk: 1.06 }); LOOKS['woman:bath3'] = W({ hairStyle: 'tail' }); LOOKS['woman:bathold'] = W({ old: true, grey: true });

/* ---- how one sits in it ---- the ledge is low, and the legs go out before one. `lounge`: both arms along the stone behind; `soak`: asleep, or as good as, the head back and the eyes shut; `wade`: hands on the water */
const R = (P, c, x, y, z) => { P.rw = 1; P.rh.set(x, y + c.dy, z); }, L = (P, c, x, y, z) => { P.lw = 1; P.lh.set(x, y + c.dy, z); };
REST.ledge = (P, A, e, h, hy) => { const y = h + 0.115; A.f0.set(0.12, 0.085, -0.62); A.f1.set(-0.12, 0.085, -0.52); P.lean = -0.13 * e; P.crouch = 0; return hy + (y - hy) * e; };
POSES.lounge = (P, t, c) => { R(P, c, 0.7, 1.335, 0.2); L(P, c, -0.71, 1.335, 0.19); P.rd.set(1, 0, 0.1); P.head = -0.03 + Math.sin(t * 0.23 + c.ph) * 0.05; };
POSES.soak = (P, t, c) => { R(P, c, 0.2, 0.98, -0.3); L(P, c, -0.2, 0.98, -0.3); P.rd.set(0, -0.2, -1); P.head = 0.2 + Math.sin(t * 0.8) * 0.012; P.lean -= 0.03; };
POSES.steep = (P, t, c) => { const k = Math.sin(t * 0.7 + c.ph); R(P, c, 0.27, 1.06 + 0.015 * k, -0.36 - 0.04 * k); L(P, c, -0.27, 1.06 - 0.015 * k, -0.36 + 0.04 * k); P.rd.set(-0.4, 0, -1); P.head = -0.05 + Math.sin(t * 0.3 + c.ph) * 0.05; };
POSES.gossip = (P, t, c) => { const on = c.with && Math.sin(G.t * 0.37 + (c.pair || 0)) * (c.turn || 1) > -0.2; POSES.steep(P, t, c); if (!on) return; const k = Math.sin(t * 2.1) * 0.5 + 0.5, q = Math.sin(t * 1.3 + 1) * 0.5 + 0.5; R(P, c, 0.26 - q * 0.08, 1.24 + k * 0.12, -0.34 - k * 0.05); P.rd.set(0, 0.3, -1); P.twist = Math.sin(t * 0.7) * 0.05; P.head = Math.sin(t * 2.9) * 0.05; };
TALKS.add('gossip');
/* in a sheet: both fists hold it closed at the breast */
POSES.sheet = (P, t, c) => { R(P, c, 0.045, 1.28, -0.21); L(P, c, -0.05, 1.23, -0.215); P.rd.set(-1, 0.2, -0.1); P.head = -0.06 + Math.sin(t * 0.31 + c.ph) * 0.05; if (c.chill > 0) { const a = Math.min(1, c.chill / 4), n = Math.sin(t * 58) * 0.6 + Math.sin(t * 44 + 2) * 0.4; P.lean += 0.12 * a; P.head -= 0.12 * a; P.rh.y += 0.012 * n * a; P.lh.y -= 0.012 * n * a; P.twist = 0.012 * n * a; } };
/* in the ice: arms hugged, up to the neck and down again, and out of there */
POSES.plunge = (P, t, c) => { const n = Math.sin(t * 58) * 0.6 + Math.sin(t * 44 + 2) * 0.4, down = smooth(0.2, 0.7, c.here) * (1 - smooth(1.7, 2.5, c.here)); R(P, c, -0.1, 1.3 + 0.01 * n, -0.2); L(P, c, 0.1, 1.24 - 0.01 * n, -0.21); P.rd.set(-1, 0.3, 0); P.crouch = 0.46 * down; P.lean = 0.12 + 0.12 * down; P.head = -0.1 + 0.3 * down; P.twist = 0.015 * n; };

/* ---- the sheet ---- wound round the shoulders and the arms, open in front where it is held, to the knee. Made for each, on the body's own bones */
let CLOTH = null; const cloth = () => CLOTH || (CLOTH = lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'mark-bath:sheet' }));
/* [height, half its breadth, half its depth, where its middle stands] */
const ROWS = [[1.535, 0.1, 0.092, 0.012], [1.522, 0.165, 0.118, 0.008], [1.492, 0.246, 0.14, 0.004], [1.45, 0.278, 0.158, 0], [1.38, 0.294, 0.174, -0.006], [1.28, 0.3, 0.196, -0.02], [1.15, 0.3, 0.205, -0.024], [1.02, 0.282, 0.196, -0.014], [0.88, 0.262, 0.192, 0], [0.74, 0.252, 0.196, 0], [0.6, 0.25, 0.2, 0]];
export function sheet(rig, bulk, wide, hex, seed) {
  const find = (n) => rig.mesh.skeleton.bones.indexOf(rig.bones[n]);
  const n = 34, P = [], C = [], SI = [], SW = [], I = [], col = new THREE.Color(), Rr = rng('sheet:' + seed), f1 = Rr() * 6, f2 = Rr() * 6; const gap = 0.16;
  ROWS.forEach(([y, a, b, z0], r) => { const low = smooth(1.2, 0.7, y); for (let i = 0; i <= n; i++) {
    const t = -Math.PI / 2 + gap * (0.35 + low) + (Math.PI * 2 - 2 * gap * (0.35 + low)) * i / n, cs = Math.cos(t), sn = Math.sin(t), fold = (Math.sin(i * 1.7 + f1 + r * 0.25) * 0.011 + Math.sin(i * 0.9 + f2) * 0.012) * smooth(1.48, 1.1, y), k = (y > 1.2 ? wide : (wide + bulk) / 2), x = cs * (a * k + fold), z = z0 + sn * (b * bulk + fold);
    P.push(x, y - 0.02 * low * Math.sin(i * 0.8 + f1), z); col.set(hex).multiplyScalar(0.92 + 22 * fold * 0.6 + (r === ROWS.length - 1 || i === 0 || i === n ? -0.12 : 0)); C.push(col.r, col.g, col.b);
    /* over the arm it goes with the arm, half; under the waist with the hips and the thigh on its side */
    const s = Math.abs(cs), arm = y > 1.0 && y < 1.47 ? 0.45 * smooth(0.45, 0.9, s) * smooth(1.0, 1.12, y) : 0, side = x > 0 ? 'R' : 'L', leg = 0.62 * smooth(0.98, 0.72, y) * smooth(0.02, 0.35, s), up = smooth(1.1, 1.3, y), mid = smooth(0.95, 1.08, y) * (1 - up), hip = 1 - up - mid;
    const w = [['arm' + side, arm], ['chest', up * (1 - arm)], ['spine', mid * (1 - arm)], ['hips', hip * (1 - arm) * (1 - leg)], ['thigh' + side, hip * (1 - arm) * leg]].filter((q) => q[1] > 0.001).sort((p, q) => q[1] - p[1]).slice(0, 4), all = w.reduce((v, q) => v + q[1], 0) || 1; for (let j = 0; j < 4; j++) { SI.push(w[j] ? find(w[j][0]) : 0); SW.push(w[j] ? w[j][1] / all : 0); } } });
  for (let r = 0; r < ROWS.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.SkinnedMesh(g, cloth()); m.name = 'mark-bath:sheet'; m.castShadow = true; m.frustumCulled = false; rig.mesh.parent.add(m); m.position.copy(rig.mesh.position); m.quaternion.copy(rig.mesh.quaternion); m.scale.copy(rig.mesh.scale); m.bind(rig.mesh.skeleton, rig.mesh.bindMatrix); return m;
}

/* ---------------- the room ---------------- */
const BODY = { bulk: (c) => (c.rig.spec && c.rig.spec.bulk) || 1.05, wide: (c) => ((c.rig.spec && c.rig.spec.shoulders) || 1) * (((c.rig.spec && c.rig.spec.bulk) || 1.05) * 0.5 + 0.5) };
let stared = -99; const WET = -0.12;
/* once a frame for each of them, after they are drawn: the sheet on whoever is out of the water, and what the cold does */
function each(c, dt, p) {
  if (!c.sheet || c.sheet.parent !== c.rig.mesh.parent) { c.sheet = sheet(c.rig, BODY.bulk(c), BODY.wide(c), any([0xb9b09c, 0xa89f8b, 0xc2baa8], rng('mark:sheet:' + c.id)()), c.id); ready(c.look.startsWith('woman') ? 'woman' : 'outlaw'); }
  const to = c.path && c.to && c.to.id, in_ = c.at && !c.path && c.at.id === 'plunge', from = c.path && c.at && c.at.id === 'plunge'; c.sheet.visible = c.pos.y > WET && to !== 'plunge' && !in_ && !(from && c.seg === 0);
  if (in_) { if (!c.dunked && c.here > 0.3) { c.dunked = true; say('cold_plunge', c.pos, 0.7); if (!utter(c, c.look.startsWith('woman') ? 'woman' : 'outlaw', c.look.startsWith('woman') ? 'heavy' : 'shout', { vol: 0.6, pitch: 1.04 })) say('cold_breath', c.pos, 0.8); splash(c.pos); } c.chill = 16; }
  else { c.dunked = false; c.chill = Math.max(0, (c.chill || 0) - dt); }
  if (c.chill > 0 && G.fx && !G.noDraw) { c.puff = (c.puff || 0) - dt; if (c.puff <= 0) { c.puff = 1.3; const s = -Math.sin(c.yaw), k = -Math.cos(c.yaw), y = c.pos.y + (in_ ? 1.35 : 1.62) * c.sc; for (let i = 0; i < 4; i++) G.fx.soft.emit(c.pos.x + s * 0.2, y, c.pos.z + k * 0.2, s * (0.4 + 0.2 * i), 0.12, k * (0.4 + 0.2 * i), 0.8, 0.03 + i * 0.01, 0.9, 0.94, 1, 0.08, -0.05, 1.7, 0.2); } }
}
function splash(q) { if (!G.fx || G.noDraw) return; for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, v = 0.5 + Math.random() * 1.3; G.fx.soft.emit(q.x + Math.cos(a) * 0.2, 0, q.z + Math.sin(a) * 0.2, Math.cos(a) * v, 1.4 + Math.random() * 1.8, Math.sin(a) * v, 0.55, 0.02 + Math.random() * 0.02, 0.75, 0.86, 0.92, 0.5, 6, 0.4, 0.05); } }
/* one who wades in among them with half a smithy on their back is looked at, by all who are awake, once a visit or so */
const stare = (p) => { const it = ITEMS[S.c.equip.body]; if (it && it.heavy && p.wet > 0.4 && Zones[BATHS.id].bath(p.pos.x, p.pos.z) === 'hot') { if (G.t - stared > 60) stared = G.t; } return G.t - stared < 6; };

const by = {}; for (const q of BATHS.keep) by[q.id] = q;
const DOES = { 'west-1': 'lounge', 'west-2': 'gossip', 'west-3': 'gossip', 'west-4': 'soak', 'east-1': 'steep', 'east-2': 'lounge', brink: 'sheet', plunge: 'plunge', 'dress-1': 'sheet', 'dress-2': 'sheet', changing: 'sheet', 'bench-1': 'sheet', 'bench-2': 'sheet', talker: 'lap', keeper: 'stand', stove: 'doze' };
let places = null, door = null;
const B = (look, day, o = {}) => [look, day, { ...o, from: 'changing', each }];
/* about, from the one water to the other: seconds in each place. The two who do it are at opposite ends of the round, so the plunge is never wanted by both */
const SAUNTER = { man: ['west-1', 82, 'brink', 20, 'plunge', 9, 'dress-1', 22], woman: ['brink', 20, 'plunge', 9, 'dress-2', 22, 'east-1', 82] };
CAST[BATHS.id] = {
  talk: { half: 12, room: 0.4, hall: 0.5, vol: 0.85, merry: 19 }, stare, hid: BATHS.hid, get door() { return door || (door = doorOf(BATHS.id)); },
  get places() { if (places) return places; places = {}; for (const k in DOES) { const q = by[k], sit = q.does === 'sit', wet = sit && q.y < 0; places[k] = [q.x, q.z, q.yaw, DOES[k], wet ? { y: BATHS.deep, h: q.y - BATHS.deep, on: 'ledge' } : { ...(q.y ? { y: q.y } : {}), ...(sit ? { h: seatOf(BATHS.id, q), on: 'chair' } : {}) }]; } return places; },
  people: [
    B('man:bath1', [[6.5, 23.5, SAUNTER.man]]), B('woman:bath1', [[7, 23, SAUNTER.woman]]),
    B('woman:bath2', [[8, 22, 'west-2']]), B('man:bath2', [[8, 22.4, 'west-3']]), B('man:bathold', [[7, 22, 'west-4']], { old: 1 }), B('man:bath3', [[12, 23, 'east-2']]),
    B('woman:bath3', [[9, 14, 'bench-1'], [16, 22, 'bench-1']]), B('woman:bathold', [[9, 21, 'stove']], { old: 1 }),
    [named('man2'), [[10, 20, 'talker']], {}], [named('wife4'), [[6.4, 23.6, 'keeper']], {}]],
};
