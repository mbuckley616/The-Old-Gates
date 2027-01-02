/* The Gilded Coast, piece 20 (Session 4057): the armourer's on the Avenue, inside. Michael, 29 Dec 2026: "A bit surprised that we do
   not have a weapons/armor shop in the capital at all." It is two houses side by side (`arms` and `forge`, coast-rooms-houses.js):
     the shop    a wall of blades behind the counter, bows and staves down one side, the best of it lying on cloth in the middle
     over it     armour stood on figures, the finest alone in the middle; a dais before three tall glasses, to see oneself in it
     the forge   through the wall: a fire one sees from the shop, two anvils, a stone, the quench; a loft round over the street's
                 arcade, with a stair down to the floor and a door through to the armour, so that one goes round
   Everything hung up or stood on a figure is the thing itself, as it is held or worn (`Rack`): a steel sword on the wall is the steel
   sword one is handed. Iron and steel are for sale; the two finer metals are for show only (docs/design/metals.md: found, never bought), behind glass or a
   rope with a card that says so (`cased`, `roped`, `Rack.card`). Everything is in the shop house's own metres; the forge's lie 10.725 to its left */
import { SURF } from './kit.js';
import { HOUSES, spot } from './coast-rooms-houses.js';
import { Port, C, W, rowOf, planOf, LIGHT, roll } from './coast-rooms-kit.js';
import { A, dado, cornice, parquet, chequer, seat, round, glass } from './coast-rooms-suite.js';
import { shelter } from './shelter.js';
import { mergeGeos } from '../render/shared.js';
import { heldItem, bodyMaterial } from '../actors/rig.js';
import { figurePiece } from '../actors/figure.js';
import { ITEMS } from '../game/state.js';
import { G, say } from '../game/ctx.js';
/* global THREE */

const H = HOUSES.arms, Y = HOUSES.forge, [, F1, F2] = H.sy, hx = 5.65, hz = 5.6, G0 = 2.9, SA = 4.15, ID = 'coast-coeur-armourer';
/* the forge: its middle, half its width, its back and its two fronts (the lower stands back over the arcade) */
const V = { x: H.x - Y.x, z: Y.z < H.z ? H.z - Y.z : 0, hx: 4.325, hz: 5.4, top: 8.3 }, X0 = V.x - V.hx, X1 = V.x + V.hx, Z0 = V.z - V.hz, ZF = V.z + 2.7, Z1 = V.z + V.hz;
const ARCH = { z: -3.0, w: 2.4, h: 2.75 }, DOOR = { z: 4.3, w: 1.3, h: 2.4 }, FIRE = -2.9, KINDS = ['iron', 'steel', 'mithril', 'orichalcum'];
const SOOT = 0x6a5c4d, IRONS = 0x3f4349, OX = 0x54382e;

/* ---------------- the things themselves ---------------- */
/* what is hung up is written down as the room is laid out, each where it hangs, and made afterwards a thing at a time (`done`), because a suit of
   armour is slow to shape; then it is all drawn as one mesh */
class Rack {
  constructor(K) { this.K = K; this.list = []; this.made = new Map(); this.cards = []; this.panes = []; }
  /* a painted card, *Not for sale*, and a sheet of glass, each in the frame one is drawing in and facing its +z */
  flat(to, x, y, z, w, h) { const { K } = this, a = K.w(x, z); to.push(new THREE.PlaneGeometry(w, h).rotateY(K.o[3]).translate(a[0], K.o[1] + y, a[1])); return this; }
  card(x, y, z, w = 0.5) { this.K.ink(A.gilt, SURF.plain, 0.03); this.K.b(x - w / 2 - 0.02, x + w / 2 + 0.02, y - w * 0.2 - 0.02, y + w * 0.2 + 0.02, z - 0.012, z - 0.002, 1); return this.flat(this.cards, x, y, z + 0.002, w, w * 0.4); }
  /* a thing's own shape, once however often it hangs here */
  shape(key, make) { let g = this.made.get(key); if (!g) { g = make(); if (g && g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } this.made.set(key, g); } return g; }
  put(make, x, y, z, rx = 0, ry = 0, rz = 0) {
    const { K } = this, q = K.w(x, z), m = new THREE.Matrix4().compose(new THREE.Vector3(q[0], K.o[1] + y, q[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, K.o[3], 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'ZYX'))), new THREE.Vector3(1, 1, 1));
    this.list.push([make, m]); return this;
  }
  /* on a wall, in its frame: flat to it. `a` how it is turned from standing point up, `z` how far out its grip is */
  hang(id, x, y, a = 0, z = 0.07) {
    const it = ITEMS[id], m = heldItem(it.mesh), M = new THREE.Matrix4(); if (it.type === 'shield') M.makeRotationY(-Math.PI / 2); else if (m.userData.bow) M.makeRotationY(Math.PI / 2); else M.makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    M.premultiply(new THREE.Matrix4().makeRotationZ(a)); this.put(() => m.geometry.clone().applyMatrix4(M), x, y, z);
    if (m.userData.bow) { const u = m.userData, s = Math.sin(a), c = Math.cos(a), P = (px, py) => [x + px * c - py * s, y + px * s + py * c, z]; this.K.M.ink(0xd8cdb4, SURF.plain, 0); this.K.beam(P(u.back, u.tip), P(u.back, -u.tip), 0.006, 0.006); }
    return this;
  }
  /* laid flat on what is `y` high, its point along `yaw` */
  lay(id, x, y, z, yaw = 0) { return this.put(() => heldItem(ITEMS[id].mesh).geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), x, y, z, 0, yaw); }
  /* stood on its butt, leant back by `lean` */
  stand(id, x, y, z, lean = 0, yaw = 0) { return this.put(() => { const g = heldItem(ITEMS[id].mesh).geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)); g.computeBoundingBox(); return g.translate(0, -g.boundingBox.min.y, 0); }, x, y, z, lean, yaw); }
  worn(id, x, y, z, yaw = 0, spread = 0) {
    return this.put(() => { const it = ITEMS[id], w = this.shape(id, () => figurePiece({ ...it.look }, it.type)); if (!w) return null; const g = w.clone();
      if (spread) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * spread); } return g; }, x, y, z, 0, yaw);
  }
  *done(g, name) {
    const got = []; for (const [make, m] of this.list) { let q = make(); if (!q) continue; if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') q.deleteAttribute(k); got.push(q.applyMatrix4(m)); yield; }
    /* laid end to end by hand, a few to a step: all at once was a tenth of a second */
    const n = got.reduce((a, q) => a + q.attributes.position.count, 0), geo = new THREE.BufferGeometry(), A3 = {}; for (const k of ['position', 'normal', 'color']) A3[k] = new Float32Array(n * 3); let at = 0;
    for (const q of got) { for (const k of ['position', 'normal', 'color']) A3[k].set(q.attributes[k].array, at); at += q.attributes.position.count * 3; q.dispose(); } yield; for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.BufferAttribute(A3[k], 3)); geo.computeBoundingSphere(); for (const q of this.made.values()) if (q) q.dispose();
    const mat = bodyMaterial(); mat.side = THREE.DoubleSide; const mesh = new THREE.Mesh(geo, mat); mesh.name = name; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); yield;
    const c = document.createElement('canvas'); c.width = 512; c.height = 205; const q = c.getContext('2d'); q.fillStyle = '#efe6cf'; q.fillRect(0, 0, 512, 205); q.strokeStyle = '#7a2a2a'; q.lineWidth = 6; q.strokeRect(14, 14, 484, 177); q.fillStyle = '#2b2119'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 70px Cinzel, Georgia, serif'; q.fillText('Not for sale', 256, 108, 456);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const words = new THREE.Mesh(mergeGeos(this.cards), new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.22, side: THREE.DoubleSide })); words.name = name + ':cards'; g.add(words);
    const glass = new THREE.Mesh(mergeGeos(this.panes), new THREE.MeshBasicMaterial({ color: 0xcfe6ee, transparent: true, opacity: 0.018, depthWrite: false, side: THREE.DoubleSide })); glass.name = name + ':glass'; g.add(glass);
  }
}
/* a figure of wood and linen, and a whole suit on it. It faces the way `yaw` faces, as a body does; `h` the plinth's height */
function figure(K, R, x, z, yaw, set, { h = 0.2, r = 0.5, ink = A.walnut, arm = null, off = null } = {}) {
  K.sub(x, 0, z, yaw, () => {
    const { M } = K; M.ink(ink, SURF.wood, 0.04).drum(0, 0, 0, r, r, h, 24, true); M.ink(A.gilt, SURF.plain, 0.03).drum(0, h - 0.07, 0, r + 0.02, r + 0.02, 0.035, 24, false); K.round(0, 0, r, 0, h, true); K.round(0, 0, 0.27, h, h + 1.8);
    K.sub(0, h, 0, 0, () => {
      M.ink(0x6d5f49, SURF.cloth, 0.03); for (const s of [-1, 1]) { M.drum(s * 0.1, 0.02, 0.005, 0.036, 0.045, 0.45, 9, false).drum(s * 0.1, 0.47, 0.005, 0.045, 0.06, 0.35, 9, false); K.beam([s * 0.17, 1.36, 0.01], [s * 0.3, 1.0, -0.02], 0.055, 0.055); }
      M.drum(0, 0.78, 0.01, 0.085, 0.08, 0.26, 12, false).drum(0, 1.04, 0.01, 0.08, 0.105, 0.22, 12, false).drum(0, 1.26, 0.01, 0.105, 0.05, 0.18, 12, false).drum(0, 1.42, 0, 0.045, 0.045, 0.16, 9, false); K.ball(0, 1.67, 0.0, 0.082, 0x8a7250, SURF.wood, 10);
      for (const id of set) { const t = ITEMS[id].type; R.worn(id, 0, 0, 0, 0, t === 'hands' ? 0.215 : 0); }
      if (off) /* (its face is its +x, and it hangs on the left arm, so it is turned about: out and to the front; Session 4089, his note of 29 Dec) */ R.put(() => heldItem(ITEMS[off].mesh).geometry.clone(), -0.4, 1.02, -0.08, 0, Math.PI - 0.9); if (arm) R.put(() => { const g = heldItem(ITEMS[arm].mesh).geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)); g.computeBoundingBox(); return g.translate(0, -g.boundingBox.min.y, 0); }, 0.34, 0, -0.2);
    });
  });
}
/* a case on a wall, in its frame: a gilt box `d` deep with glazed doors, and its card on the lowest rail */
function cased(K, R, u0, u1, y0, y1, d, doors = 3, card = y0 + 0.22) {
  K.ink(A.walnut, SURF.wood, 0.04); for (const u of [u0, u1]) K.b(u - 0.04, u + 0.04, y0, y1, 0, d); K.b(u0 - 0.06, u1 + 0.06, y1 - 0.02, y1 + 0.07, 0, d + 0.03); K.b(u0 - 0.06, u1 + 0.06, y0 - 0.06, y0 + 0.02, 0, d + 0.03);
  K.thin(() => { K.ink(A.gilt, SURF.plain, 0.03); for (let i = 0; i <= doors; i++) { const u = u0 + (u1 - u0) * i / doors; K.b(u - 0.022, u + 0.022, y0, y1, d - 0.012, d + 0.012, 1); } for (const y of [y0 + 0.04, y1 - 0.04]) K.b(u0, u1, y - 0.02, y + 0.02, d - 0.01, d + 0.01, 1); });
  R.flat(R.panes, (u0 + u1) / 2, (y0 + y1) / 2, d, u1 - u0, y1 - y0); R.card((u0 + u1) / 2, card, d + 0.03, 0.8);
}
/* brass posts `h` high and a red cord from one to the next */
function roped(K, pts, h, shut = false) {
  const n = pts.length; pts.forEach(([x, y, z]) => { K.M.ink(W.brass, SURF.plain, 0.03).drum(x, y, z, 0.07 * Math.min(1, h * 1.4), 0.05 * Math.min(1, h * 1.4), 0.03, 12).drum(x, y + 0.03, z, 0.016, 0.014, h - 0.05, 8, false); K.ball(x, y + h, z, 0.03, W.brass, SURF.plain, 8); });
  K.M.ink(0x8a1f2c, SURF.cloth, 0.03); for (let i = 0; i + (shut ? 0 : 1) < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[2] - a[2]), P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + h - 0.05 - Math.min(0.13, L * 0.12) * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let k = 0; k < 6; k++) K.beam(P(k / 6), P((k + 1) / 6), 0.028, 0.028); }
}
const suit = (k) => [{ iron: 'iron_mail' }[k] || k + '_plate', { iron: 'kettle_hat' }[k] || k + '_helm', k + '_gauntlets', k + '_greaves'];
/* a counter of walnut panels under a marble top, its front to +z in its own frame */
function counter(K, x0, x1, z0, z1, h = 1.02) { const w = x1 - x0; K.ink(A.walnut, SURF.wood, 0.04); K.b(x0 + 0.06, x1 - 0.06, 0.1, h - 0.06, z0 + 0.06, z1 - 0.06); K.M.ink(W.dark, SURF.plain, 0); K.b(x0 + 0.1, x1 - 0.1, 0, 0.1, z0 + 0.1, z1 - 0.1); const n = Math.max(1, Math.round(w / 0.8)); K.ink(A.gilt, SURF.plain, 0.03); for (let i = 0; i < n; i++) { const a = x0 + 0.06 + (w - 0.12) * (i + 0.5) / n, q = (w - 0.12) / n / 2 - 0.08; for (const s of [-1, 1]) { K.b(a - q, a + q, 0.52 + s * 0.3 - 0.012, 0.52 + s * 0.3 + 0.012, z1 - 0.06, z1 - 0.045); K.b(a + s * q - 0.012, a + s * q + 0.012, 0.22, 0.82, z1 - 0.06, z1 - 0.045); } } K.M.ink(A.marble, SURF.slab, 0.03); K.b(x0, x1, h - 0.06, h, z0, z1, 1); K.top(x0, x1, h, z0, z1); K.dark(x0 + 0.1, x1 - 0.1, 0.1, h - 0.1, z0 + 0.1, z1 - 0.1); return K; }
/* a panel of green cloth in a gilt frame, for things to hang on: on a wall, in its frame */
function board(K, u0, u1, y0, y1, ink = A.green) { K.M.ink(ink, SURF.cloth, 0.02); K.b(u0, u1, y0, y1, 0, 0.03, 1); K.ink(A.gilt, SURF.plain, 0.03); for (const y of [y0, y1]) K.b(u0 - 0.05, u1 + 0.05, y - 0.04, y + 0.04, 0, 0.07); for (const u of [u0, u1]) K.b(u - 0.04, u + 0.04, y0, y1, 0, 0.07); return K; }
/* two pegs that a thing hangs from */
const pegs = (K, x, y, w = 0.05) => { K.M.ink(W.brass, SURF.plain, 0.03); for (const s of [-1, 1]) K.b(x + s * w - 0.009, x + s * w + 0.009, y - 0.009, y + 0.009, 0.03, 0.1); };

/* a board of cream up each corner of a room, from `y0` to `y1`; its front wall at `zf` */
const corners = (K, y0, y1, zf) => { K.ink(A.cream, SURF.plain, 0.02); for (const x of [-1, 1]) for (const z of [-hz, zf]) K.b(x > 0 ? hx - 0.13 : -hx, x > 0 ? hx : -hx + 0.13, y0, y1, z < 0 ? z : z - 0.13, z < 0 ? z + 0.13 : z); };
/* a long banner on a wall, a helm and two blades worked on it, its foot cut to a tail */
function banner(K, u, y1, h, ink) { const { M } = K, w = 0.46; K.M.ink(W.brass, SURF.plain, 0.03); K.b(u - w - 0.08, u + w + 0.08, y1, y1 + 0.03, 0.03, 0.06); M.ink(ink, SURF.cloth, 0.03); K.b(u - w, u + w, y1 - h, y1, 0.02, 0.045, 0.85); for (const e of [-1, 1]) K.T([u + e * w, y1 - h, 0.045], [u, y1 - h, 0.045], [u + e * w, y1 - h - 0.32, 0.045], [0, 0, 1]); K.ink(A.gilt, SURF.cloth, 0.03); for (const e of [-1, 1]) { K.b(u + e * (w - 0.06) - 0.012, u + e * (w - 0.06) + 0.012, y1 - h, y1 - 0.06, 0.045, 0.05); K.beam([u - e * 0.24, y1 - h * 0.72, 0.05], [u + e * 0.24, y1 - h * 0.3, 0.05], 0.04, 0.012); K.beam([u - e * 0.24, y1 - h * 0.62, 0.052], [u - e * 0.1, y1 - h * 0.7, 0.052], 0.03, 0.012); } M.ink(A.gilt, SURF.cloth, 0.03); K.b(u - 0.13, u + 0.13, y1 - h * 0.6, y1 - h * 0.42, 0.05, 0.062); K.b(u - 0.09, u + 0.09, y1 - h * 0.42, y1 - h * 0.36, 0.05, 0.062); K.M.ink(ink, SURF.plain, 0); K.b(u - 0.1, u + 0.1, y1 - h * 0.5, y1 - h * 0.48, 0.062, 0.066); }

/* ---------------- the shop ---------------- */
function* shop(K, R) {
  const { M } = K; chequer(K, -hx, hx, -hz, G0, 0.004, 0.62, A.marble, 0x4a5450); K.face('F_', hx, G0, () => { K.leafDoor(K.openings.find((o) => o.door && !o.way && o.side === 'F_'), { ink: 0x3a4d55 }); });
  /* the wall behind the counter: a kind to a column, a metal to a place, the best of each nearest the middle; the four great blades fanned over the shield */
  K.face('B', hx, hz, () => {
    board(K, -3.5, 3.5, 1.02, 3.86); K.ink(A.walnut, SURF.wood, 0.04); K.b(-3.55, 3.55, 0, 0.94, 0, 0.32); K.b(-3.6, 3.6, 0.94, 1.0, 0, 0.38); K.solid(-3.6, 3.6, 0, 1.0, 0, 0.38); K.ink(A.gilt, SURF.plain, 0.03); for (let i = 0; i < 9; i++) { const u = -3.55 + 7.1 * (i + 0.5) / 9; K.b(u - 0.33, u + 0.33, 0.42, 0.435, 0.32, 0.33); K.M.ink(W.brass, SURF.plain, 0.03).box(u, 0.68, 0.335, 0.04, 0.012, 0.012); K.ink(A.gilt, SURF.plain, 0.03); }
    R.hang('orichalcum_greatsword', 0, 1.86, 0, 0.1).hang('mithril_greatsword', -0.12, 1.88, 0.62, 0.08).hang('mithril_greatsword', 0.12, 1.88, -0.62, 0.11).hang('orichalcum_shield', 0, 1.94, 0, 0.18);
    ['iron', 'steel'].forEach((k, i) => { const a = 3.22 - i * 0.3, b = 2.6 - i * 0.32, c = 3.12 - i * 0.62; R.hang(k + '_greatsword', -a, 3.4, Math.PI, 0.075).hang(k + '_sword', -b, 3.54, Math.PI, 0.075).hang(k + '_dagger', -b, 2.12, Math.PI, 0.07).hang(k + '_axe', c, 2.76, 0, 0.075).hang(k + '_mace', c, 1.46, 0, 0.15); pegs(K, -a, 3.32, 0.07); pegs(K, -b, 3.48, 0.07); pegs(K, -b, 2.06); pegs(K, c, 3.3, 0.035); pegs(K, c, 2.04, 0.035); });
    ['mithril', 'orichalcum'].forEach((k, i) => { const u = 1.72 - i * 0.38; R.hang(k + '_sword', -u, 3.5, Math.PI, 0.075).hang(k + '_dagger', -u, 2.1, Math.PI, 0.07).hang(k + '_axe', u + 0.04, 2.74, 0, 0.075).hang(k + '_mace', u, 1.62, 0, 0.13); pegs(K, -u, 3.44, 0.07); pegs(K, -u, 2.04); pegs(K, u + 0.04, 3.28, 0.035); pegs(K, u, 2.2, 0.035); });
    cased(K, R, -2.0, 2.0, 1.08, 3.8, 0.3, 4);
    cornice(K, -hx, hx, F1 - 0.13);
  });
  yield; counter(K, -2.3, 2.3, -3.72, -3.1); M.ink(0x2c3b34, SURF.cloth, 0.02); K.b(-0.5, 0.75, 1.02, 1.03, -3.62, -3.2, 1); R.lay('steel_sword', 0.42, 1.05, -3.42, Math.PI / 2 + 0.06); K.open(-1.5, 1.02, -3.45, 0.2); K.mug(1.25, 1.02, -3.5); K.candle(-2.05, 1.02, -3.4, 0.16);
  /* a pair of scales, with a small lump of red gold in the one pan */
  K.M.ink(W.brass, SURF.plain, 0.03).drum(1.8, 1.02, -3.42, 0.09, 0.05, 0.03, 10); K.b(1.79, 1.81, 1.05, 1.42, -3.43, -3.41); K.beam([1.55, 1.4, -3.42], [2.05, 1.43, -3.42], 0.014, 0.02); for (const [x, y] of [[1.55, 1.4], [2.05, 1.43]]) { for (const e of [-1, 1]) K.beam([x, y, -3.42], [x + e * 0.07, y - 0.24, -3.42], 0.004, 0.004); K.M.ink(W.brass, SURF.plain, 0.03).drum(x, y - 0.26, -3.42, 0.05, 0.09, 0.03, 10); } K.M.ink(0xa8542a, SURF.plain, 0.03).box(1.55, 1.185, -3.42, 0.03, 0.02, 0.025, 0.4);
  /* bows, staves and wands down the left side, between the street door and the arch */
  K.face('L', hx, hz, () => {   /* here u runs toward the back: u = -z */
    board(K, -2.1, 1.35, 1.5, 3.86, 0x3b3f52); [['yew_bow', -1.52], ['war_bow', -1.06], ['mithril_bow', -0.42], ['orichalcum_bow', 0.18]].forEach(([id, u]) => { R.hang(id, u - 0.06, 2.72, 0, 0.07); pegs(K, u + 0.01, 2.86, 0.06); });
    R.hang('mithril_staff', 0.72, 2.62, 0, 0.09).hang('orichalcum_staff', 1.08, 2.62, 0, 0.09).hang('mithril_wand', -0.12, 1.98, 0, 0.07).hang('orichalcum_wand', 0.42, 1.98, 0, 0.07); for (const u of [0.72, 1.08]) pegs(K, u, 2.5, 0.035); cased(K, R, -0.72, 1.35, 1.52, 3.84, 0.24, 2, 1.68);
    K.ink(A.walnut, SURF.wood, 0.04); K.b(-2.1, 1.35, 0, 0.3, 0, 0.42); K.b(-2.1, 1.35, 1.02, 1.08, 0.02, 0.4); for (const u of [-2.07, -0.38, 1.32]) K.b(u - 0.03, u + 0.03, 0.3, 1.02, 0.02, 0.4); K.solid(-2.12, 1.37, 0, 1.08, 0, 0.44); K.dark(-2.1, 1.35, 0, 0.3, 0, 0.4);
    ['iron_staff', 'steel_staff'].forEach((id, i) => R.stand(id, -2.0 + i * 0.2, 1.08, 0.16, -0.05, i)); 
    M.ink(0x3b3f52, SURF.cloth, 0.02); K.b(-1.25, 0.25, 1.08, 1.12, 0.06, 0.36, 1); ['iron_wand', 'steel_wand'].forEach((id, i) => R.lay(id, -0.95 + i * 0.6, 1.15, 0.12, Math.PI + 0.25)); for (let i = 0; i < 5; i++) { K.ink(0xb89a6a, SURF.wood, 0.04); K.b(-1.95 + i * 0.32, -1.72 + i * 0.32, 0.34, 0.6 + 0.12 * (i % 2), 0.1, 0.34); M.ink(0x8a2f3c, SURF.plain, 0); }
    K.ink(A.cream, SURF.plain, 0.02); for (const s of [-1, 1]) K.b(-ARCH.z + s * (ARCH.w / 2 + 0.11) - 0.11, -ARCH.z + s * (ARCH.w / 2 + 0.11) + 0.11, 0, ARCH.h + 0.05, 0, 0.06); K.b(-ARCH.z - ARCH.w / 2 - 0.28, -ARCH.z + ARCH.w / 2 + 0.28, ARCH.h + 0.02, ARCH.h + 0.3, 0, 0.1); K.b(-ARCH.z - 0.16, -ARCH.z + 0.16, ARCH.h - 0.02, ARCH.h + 0.42, 0, 0.14); cornice(K, -hz, hz, F1 - 0.13);
  });
  yield;
  /* a quiver's worth of arrows in two tubs by the door */
  for (const [x, z] of [[-5.25, 2.45], [2.75, -2.0]]) { K.bucket(x, 0, z, 0.2, 0.5); K.round(x, z, 0.2, 0, 0.6); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i / 13), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, t = [px + Math.cos(a) * r * 0.5, 0.92 + 0.05 * roll(i, 3), pz + Math.sin(a) * r * 0.5]; K.ink(0xa9875a, SURF.wood, 0.05); K.beam([px, 0.05, pz], t, 0.01, 0.01); M.ink([0xd8d0bc, 0x8a2f3c, 0xd8d0bc][i % 3], SURF.cloth, 0.04); for (const q of [0, Math.PI / 2]) K.sub(t[0], t[1] - 0.12, t[2], q + a, () => K.b(-0.022, 0.022, 0, 0.1, -0.002, 0.002, 1)); } }
  /* the island: what is worth most, on cloth, with a rail of brass to say so */
  K.ink(A.walnut, SURF.wood, 0.04); K.b(-1.9, 1.9, 0.1, 0.78, -1.15, -0.25); M.ink(W.dark, SURF.plain, 0); K.b(-1.8, 1.8, 0, 0.1, -1.05, -0.35); M.ink(0x5b1f24, SURF.cloth, 0.02); K.b(-1.9, 1.9, 0.78, 0.86, -1.15, -0.25, 1); K.b(-1.5, 1.5, 0.86, 1.0, -0.88, -0.52, 1); K.top(-1.9, 1.9, 0.86, -1.15, -0.25); K.dark(-1.9, 1.9, 0.1, 0.8, -1.1, -0.3); K.ink(A.gilt, SURF.plain, 0.03); for (const z of [-1.16, -0.24]) K.b(-1.92, 1.92, 0.74, 0.79, z - 0.012, z + 0.012); for (const x of [-1.91, 1.91]) K.b(x - 0.012, x + 0.012, 0.74, 0.79, -1.16, -0.24);
  for (const x of [-0.4, 0.42]) { M.ink(W.brass, SURF.plain, 0.03); for (const e of [-0.16, 0.16]) K.b(x - 0.012, x + 0.012, 1.0, 1.07, -0.7 + e * 0.35 - 0.012, -0.7 + e * 0.35 + 0.012); } R.lay('orichalcum_sword', 0.62, 1.085, -0.7, Math.PI / 2); R.lay('mithril_dagger', -1.5, 0.885, -0.42, -Math.PI / 2 + 0.2).lay('orichalcum_dagger', 1.2, 0.885, -0.4, -Math.PI / 2 - 0.15).lay('mithril_axe', 0.6, 0.885, -1.02, Math.PI / 2).lay('orichalcum_mace', -0.7, 0.97, -1.01, Math.PI / 2);
  yield;
  roped(K, [[-1.84, 0.86, -0.31], [0, 0.86, -0.31], [1.84, 0.86, -0.31], [1.84, 0.86, -1.09], [0, 0.86, -1.09], [-1.84, 0.86, -1.09]], 0.36, true); R.card(0.92, 0.6, -0.225, 0.74); R.card(-0.92, 0.6, -0.225, 0.74); K.sub(0, 0, -0.7, Math.PI, () => R.card(0, 0.6, 0.475, 0.74));
  /* two figures in the window, and the round shields between them */
  figure(K, R, 0.1, 2.15, Math.PI * 0 + 0.25, suit('iron'), { off: 'iron_shield', arm: 'iron_sword' }); figure(K, R, 2.7, 2.15, -0.3, suit('steel'), { off: 'steel_shield', arm: 'steel_sword' });
  K.ink(A.walnut, SURF.wood, 0.04); K.b(0.85, 1.95, 0, 0.42, 2.0, 2.6); K.top(0.85, 1.95, 0.42, 2.0, 2.6); M.ink(A.indigo, SURF.cloth, 0.02); K.b(0.85, 1.95, 0.42, 0.45, 2.0, 2.6, 1); R.put(() => heldItem(ITEMS.steel_shield.mesh).geometry.clone().rotateZ(0.2), 1.4, 0.915, 2.27, 0, Math.PI / 2); K.ink(A.walnut, SURF.wood, 0.04); K.beam([1.4, 0.45, 2.54], [1.4, 1.02, 2.33], 0.035, 0.035); K.rug(-3.9, 1.2, 0.95, 0.75, A.wine, A.gilt);
  for (const x of [-1.9, 3.3]) { K.ink(A.cream, SURF.plain, 0.02); K.b(x - 0.1, x + 0.1, 0, F1 - 0.42, 0.55, 0.75, 0.92); K.b(x - 0.15, x + 0.15, F1 - 0.62, F1 - 0.42, 0.5, 0.8, 1); K.b(x - 0.15, x + 0.15, 0, 0.22, 0.5, 0.8, 1); K.solid(x - 0.12, x + 0.12, 0, F1, 0.53, 0.77); } K.ink(A.cream, SURF.plain, 0.02); K.b(-hx, SA, F1 - 0.46, F1 - 0.1, 0.54, 0.76, 0.95); corners(K, 0, F1 - 0.1, G0);
  K.face('R', hx, hz, () => { banner(K, -3.6, 3.5, 1.7, A.indigo); banner(K, 2.05, 3.7, 2.2, A.wine); });
  K.tread(SA, hx, 1.2, -4.0, 0, F1, 26, { tiled: false, ink: 0x7f6141, riser: C.tile, string: A.walnut }); K.rail([SA, 0, 1.15], [SA, F1, -3.95], { ink: W.iron2, cap: A.walnut, ends: 1 });
  for (const [x, z] of [[-3.9, 0.2], [0, 0.9], [2.9, -2.1], [-1.2, -2.1]]) { K.lantern(x, F1 - 1.3, z, 0.9, 1.05); K.lamp(x, F1 - 1.35, z, 1.15, 7); } K.lamp(0, 3.4, -4.7, 1.2, 4.5, false);
}

/* ---------------- over it: the armour ---------------- */
function armour(K, R) {
  const o = { ink: W.iron2, cap: A.walnut }; K.storey(F1, [[-hx, SA, -hz, hz], [SA, hx, 0.1, hz], [SA, hx, -hz, -4.0]], { along: 'z', paint: C.tile, beams: A.cream, inks: [0x8d6a44, 0x7d5b39, 0x9a7750] }); K.ceiling(-hx, hx, -hz, hz, F2 - 0.13, { paint: C.tile, beams: A.cream }); K.solid(-hx, hx, F2 - 0.13, F2 + 0.4, -hz, hz);
  K.rail([SA, F1, 0.1], [SA, F1, -3.95], { ...o, ends: 3 }); K.rail([hx - 0.05, F1, 0.1], [SA, F1, 0.1], { ...o, ends: 0 });
  K.sub(0, F1, 0, 0, () => {
    const { M } = K, top = F2 - F1 - 0.13;
    /* the finest alone in the middle, on a round dais under its own light */
    M.ink(A.marble, SURF.slab, 0.03).drum(-0.4, 0, 0.2, 1.25, 1.2, 0.14, 28, true); M.ink(0x4a5450, SURF.slab, 0.03).drum(-0.4, 0.14, 0.2, 0.95, 0.92, 0.14, 28, true); K.round(-0.4, 0.2, 1.2, 0, 2.3); roped(K, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [-0.4 + Math.sin((i + 0.5) * Math.PI / 4) * 1.11, 0.14, 0.2 + Math.cos((i + 0.5) * Math.PI / 4) * 1.11]), 0.8, true); K.sub(-0.4, 0, 0.2, 0, () => { R.card(0, 0.66, 1.06, 0.72); K.sub(0, 0, 0, Math.PI, () => R.card(0, 0.66, 1.06, 0.72)); }); K.sub(-0.4, 0.28, 0.2, 0, () => figure(K, R, 0, 0, Math.PI, suit('orichalcum'), { h: 0.14, off: 'orichalcum_shield', arm: 'orichalcum_greatsword' }));
    corners(K, 0, top, hz); K.face('R', hx, hz, () => { cornice(K, -hz, hz, top); dado(K, -hz, hz, 0.95, A.dove, A.gilt, []); banner(K, -4.6, 3.3, 1.5, A.green); banner(K, 0.55, 3.3, 1.5, A.wine); [['iron_shield', -3.5], ['steel_shield', -2.6], ['iron_shield', -1.7], ['steel_shield', -0.8]].forEach(([id, u]) => R.hang(id, u, 2.35, 0, 0.08)); });
    K.face('F', hx, hz, () => { cornice(K, -hx, hx, top); });
    /* the rest along the back wall, by what they are made of */
    K.face('B', hx, hz, () => { dado(K, -hx, hx, 0.95, A.dove, A.gilt, K.openings.filter((q) => q.side === 'B' && q.k === 1 && q.sill < F1 + 0.9).map((q) => [q.u - q.w / 2 - 0.1, q.u + q.w / 2 + 0.1])); cornice(K, -hx, hx, top); });
    figure(K, R, 2.97, -4.75, Math.PI, suit('iron'), { off: 'iron_shield' }); figure(K, R, 0, -4.75, Math.PI, suit('steel'), { off: 'steel_shield' }); figure(K, R, -2.97, -4.75, Math.PI, suit('mithril'), { off: 'mithril_shield' }); roped(K, [[-3.72, 0, -5.3], [-3.72, 0, -4.05], [-2.22, 0, -4.05], [-2.22, 0, -5.3]], 0.9); R.card(-2.97, 0.62, -4.03, 0.72); K.solid(-3.76, -2.18, 0, 2.3, -hz, -4.0);
    /* helms, gauntlets and greaves on shelves behind the second counter, shields over them */
    K.face('L', hx, hz, () => {
      const u0 = -1.9, u1 = 3.7; K.ink(A.walnut, SURF.wood, 0.04); K.b(u0, u1, 0, 2.12, 0, 0.02); for (const y of [0.32, 0.95, 1.5, 2.1]) K.b(u0, u1, y - 0.025, y + 0.015, 0, 0.4); for (let i = 0; i <= 4; i++) { const u = u0 + (u1 - u0) * i / 4; K.b(u - 0.02, u + 0.02, 0, 2.1, 0, 0.4); } K.b(u0 - 0.05, u1 + 0.05, 2.1, 2.18, 0, 0.45); K.solid(u0, u1, 0, 2.15, 0, 0.42); K.dark(u0, u1, 0, 2.1, 0, 0.36);
      KINDS.forEach((k, i) => { const c = u0 + (u1 - u0) * (i + 0.5) / 4, [, helm, hand, leg] = suit(k); for (const e of [-0.36, 0.36]) R.worn(helm, c + e, 0.965 - 1.57 + 0.0 + (k === 'iron' ? -0.1 : 0), 0.2, Math.PI + e * 0.4); for (const e of [-0.36, 0.36]) R.worn(hand, c + e, 1.515 - 0.72, 0.2, Math.PI, -0.03); for (const e of [-0.36, 0.36]) R.worn(leg, c + e, 0.335 - 0.0, 0.24, Math.PI, -0.03); R.hang(k + '_shield', c, 2.8, 0, 0.08); }); cased(K, R, u0 + (u1 - u0) / 2, u1, 0.28, 3.42, 0.44, 4, 2.14);
      K.ink(A.cream, SURF.plain, 0.02); for (const s of [-1, 1]) K.b(-DOOR.z + s * (DOOR.w / 2 + 0.07) - 0.07, -DOOR.z + s * (DOOR.w / 2 + 0.07) + 0.07, 0, DOOR.h + 0.04, 0, 0.05); K.b(-DOOR.z - DOOR.w / 2 - 0.2, -DOOR.z + DOOR.w / 2 + 0.2, DOOR.h + 0.02, DOOR.h + 0.2, 0, 0.09); cornice(K, -hz, hz, top);
    });
    K.sub(-3.65, 0, -0.9, Math.PI / 2, () => { counter(K, -1.5, 1.5, -0.3, 0.3); K.M.ink(0x2c3b34, SURF.cloth, 0.02); K.b(-0.6, 0.5, 1.02, 1.03, -0.2, 0.2, 1); R.worn('deerhide_gloves', -0.05, 1.035 - 0.72, 0, 0.5, -0.02); K.open(0.95, 1.02, 0, 0.1); K.candle(-1.25, 1.02, 0.05, 0.15); });
    /* the dais, and the three glasses round it; a screen to change behind */
    K.ink(A.walnut, SURF.wood, 0.04); K.b(2.5, 4.3, 0, 0.16, 2.6, 4.4); K.top(2.5, 4.3, 0.16, 2.6, 4.4); M.ink(A.wine, SURF.cloth, 0.02); K.b(2.6, 4.2, 0.16, 0.172, 2.7, 4.3, 1);
    for (const [x, z, a] of [[5.2, 3.5, -Math.PI / 2], [4.72, 4.72, -Math.PI / 2 - 0.72], [4.72, 2.28, -Math.PI / 2 + 0.72]]) K.sub(x, 0, z, a, () => { K.ink(A.walnut, SURF.wood, 0.04); K.b(-0.62, 0.62, 0, 2.62, -0.06, -0.01); for (const s of [-1, 1]) K.b(s * 0.6 - 0.05, s * 0.6 + 0.05, 0, 0.09, -0.3, 0.2); K.sub(0, 1.36, 0, 0, () => glass(K, 0, 0, 0.5, 1.14)); K.solid(-0.62, 0.62, 0, 2.5, -0.1, 0.05); });
    for (let i = 0; i < 4; i++) K.sub(1.0 + i * 0.44, 0, 5.18, i % 2 ? 0.32 : -0.32, () => { K.ink(A.walnut, SURF.wood, 0.04); for (const y of [0.08, 1.78]) K.b(-0.23, 0.23, y - 0.03, y + 0.03, -0.015, 0.015); for (const s of [-1, 1]) K.b(s * 0.22 - 0.02, s * 0.22 + 0.02, 0, 1.82, -0.018, 0.018); K.M.ink(i % 2 ? 0x8a8f74 : 0x9a9c80, SURF.cloth, 0.03); K.b(-0.2, 0.2, 0.1, 1.76, -0.008, 0.008, 1); K.solid(-0.23, 0.23, 0, 1.8, -0.04, 0.04); });
    seat(K, -1.6, 4.5, -2.6, A.green); seat(K, -0.1, 4.5, 2.6, A.green); round(K, -0.85, 4.75, 0.34, 0.66, null); K.jug(-0.95, 0.66, 4.8, W.pewter); K.mug(-0.72, 0.66, 4.65); K.rug(-0.85, 3.7, 1.5, 1.05, A.indigo, A.gilt);
    /* the light coat and what goes with it: not everybody walks in plate */
    figure(K, R, 3.45, 0.85, Math.PI + 0.5, ['studded_coat', 'deerhide_hood', 'deerhide_gloves', 'deerhide_boots'], { h: 0.16, r: 0.42 });
    for (const [x, z] of [[-4.4, -1.0], [-1.6, 3.6], [2.4, 3.0], [1.6, -3.4], [-1.8, -3.6]]) { K.lantern(x, 2.6, z, 0.9, 1.05); K.lamp(x, 2.5, z, 1.05, 6.5); } K.lamp(-0.4, 3.3, 1.3, 1.5, 4.5, false);
  });
}

/* ---------------- the forge ---------------- */
function anvil(K, x, y, z, s) { const { M } = K; M.ink(0x3a3d43, SURF.plain, 0.05); const b = (a, c, d, e, f) => K.b(x + a * s, x + c * s, y + d * s, y + e * s, z - f * s, z + f * s); b(-0.28, 0.28, 0, 0.08, 0.17); b(-0.17, 0.17, 0.08, 0.2, 0.1); b(-0.3, 0.44, 0.2, 0.36, 0.13); M.ink(0x7d828a, SURF.plain, 0.03); b(-0.3, 0.44, 0.355, 0.37, 0.125); M.ink(0x3a3d43, SURF.plain, 0.05); const P = (u, v, w) => [x + u * s, y + v * s, z + w * s], t = P(-0.72, 0.33, 0); K.T(P(-0.3, 0.36, -0.12), P(-0.3, 0.36, 0.12), t, [0, 1, 0]); for (const e of [-1, 1]) K.T(P(-0.3, 0.36, e * 0.12), P(-0.3, 0.2, e * 0.05), t, [0, 0, e]); K.T(P(-0.3, 0.2, 0.05), P(-0.3, 0.2, -0.05), t, [0, -1, 0]); }
function hammer(K, a, b, r) { K.ink(W.board3, SURF.wood, 0.05); K.beam(a, b, 0.035, 0.035); const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, u = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d, 0]; K.M.ink(W.iron2, SURF.plain, 0.05); K.beam([b[0] - u[0] * r * 1.5, b[1] - u[1] * r * 1.5, b[2]], [b[0] + u[0] * r * 1.5, b[1] + u[1] * r * 1.5, b[2]], r, r); }
function tongs(K, x, y, z, l) { K.M.ink(W.iron, SURF.plain, 0.03); for (const e of [-1, 1]) { K.beam([x + e * 0.05, y, z - l], [x - e * 0.02, y + 0.015, z + 0.1], 0.018, 0.018); K.beam([x - e * 0.02, y + 0.015, z + 0.1], [x + e * 0.02, y, z + 0.32], 0.018, 0.018); } }
const ANVILS = [[-10.4, -4.1], [-11.2, 0.6]];
function forge(K, R) {
  const { M } = K, xm = (X0 + X1) / 2; K.pavers(X0, X1, Z0, ZF, 0.004, 0.62, [0x5d5852, 0x524e49, 0x67615a], SURF.slab);
  /* the way through from the shop: a stone sill in the thickness of the wall, and the wall's own faces trimmed on this side too */
  K.sub(X1, 0, 0, -Math.PI / 2, () => { K.ink(0x8d8371, SURF.plain, 0.05); for (const [z, w, y, h] of [[ARCH.z, ARCH.w, 0, ARCH.h], [DOOR.z, DOOR.w, F1, DOOR.h]]) { for (const s of [-1, 1]) K.b(z + s * (w / 2 + 0.12) - 0.12, z + s * (w / 2 + 0.12) + 0.12, y, y + h, 0, 0.05); K.b(z - w / 2 - 0.3, z + w / 2 + 0.3, y + h, y + h + 0.28, 0, 0.09); } });
  M.ink(0x8d8371, SURF.slab, 0.04); K.b(X1 - 0.02, -hx + 0.02, -0.1, 0.012, ARCH.z - ARCH.w / 2, ARCH.z + ARCH.w / 2, 1); K.b(X1 - 0.02, -hx + 0.02, F1 - 0.1, F1 + 0.008, DOOR.z - DOOR.w / 2, DOOR.z + DOOR.w / 2, 1); K.deck(X1 - 0.1, -hx + 0.1, DOOR.z - DOOR.w / 2, DOOR.z + DOOR.w / 2, F1);
  /* the fire: a bed of brick against the far wall, its hood of iron drawn up through the roof */
  K.sub(X0, 0, FIRE, Math.PI / 2, () => {
    const hw = 1.45, d = 1.45, y = 0.9; M.ink(OX, SURF.stone, 0.05); K.sheet([-hw, 0, d], [2 * hw, 0, 0], [0, y, 0], [0, 0, 1], 0.6); for (const e of [-1, 1]) K.sheet([e * hw, 0, 0], [0, 0, d], [0, y, 0], [e, 0, 0], 0.6); M.ink(0x8d8371, SURF.slab, 0.05); K.b(-hw - 0.06, hw + 0.06, y, y + 0.1, d - 0.24, d + 0.06); for (const e of [-1, 1]) K.b(e > 0 ? hw - 0.24 : -hw - 0.06, e > 0 ? hw + 0.06 : -hw + 0.24, y, y + 0.1, 0, d - 0.24); M.ink(0x1d1511, SURF.stone, 0); K.sheet([-hw, y, 0.02], [2 * hw, 0, 0], [0, 1.9, 0], [0, 0, 1], 0.7); K.sheet([-hw + 0.2, y + 0.01, 0], [2 * hw - 0.4, 0, 0], [0, 0, d - 0.2], [0, 1, 0], 0.7);
    K.embers(-hw + 0.3, hw - 0.3, d - 0.3, 0.16, y + 0.03, y + 0.27, 1.35); for (const x of [-0.7, 0.05, 0.75]) K.lick(x, y + 0.14, 0.6, 0.75, 0.62); K.fires.push({ ...(([a, b]) => ({ x: a, z: b }))(K.w(0, 0.75)), y: K.o[1] + y + 0.4, r: 1.1, forge: true });
    M.ink(0x120b08, SURF.plain, 0); K.b(-0.32, 0.32, 0.06, 0.5, d + 0.002, d + 0.01, 1); K.embers(-0.29, 0.29, d + 0.026, d + 0.013, 0.05, 0.3, 1.0); M.ink(W.iron, SURF.plain, 0); for (let i = 0; i < 5; i++) K.b(-0.27 + i * 0.128, -0.245 + i * 0.128, 0.06, 0.5, d + 0.02, d + 0.035);
    const a = [1.65, 1.6], b = [0.5, 0.7], y0 = 2.55, y1 = 4.7; M.ink(W.iron2, SURF.plain, 0.04); const S = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y0 + (y1 - y0) * t]; for (let i = 0; i < 3; i++) { const p = S(i / 3), q = S((i + 1) / 3); for (let k = 0; k < 4; k++) { const u = (w, j) => -w + 2 * w * j / 4; K.Q([u(p[0], k), p[2], p[1]], [u(p[0], k + 1), p[2], p[1]], [u(q[0], k + 1), q[2], q[1]], [u(q[0], k), q[2], q[1]], [0, 0.3, 1]); } for (const e of [-1, 1]) K.Q([e * p[0], p[2], 0], [e * p[0], p[2], p[1]], [e * q[0], q[2], q[1]], [e * q[0], q[2], 0], [e, 0.3, 0]); }
    M.ink(0x1c1410, SURF.plain, 0); K.Q([-a[0] + 0.02, y0 + 0.02, 0], [a[0] - 0.02, y0 + 0.02, 0], [b[0], y0 + 1.1, 0.5], [-b[0], y0 + 1.1, 0.5], [0, -1, 0.3]); K.Q([-a[0] + 0.02, y0 + 0.02, a[1] - 0.02], [a[0] - 0.02, y0 + 0.02, a[1] - 0.02], [b[0], y0 + 1.1, 0.5], [-b[0], y0 + 1.1, 0.5], [0, -0.3, -1]); for (const e of [-1, 1]) K.T([e * (a[0] - 0.02), y0 + 0.02, 0], [e * (a[0] - 0.02), y0 + 0.02, a[1] - 0.02], [e * b[0], y0 + 1.1, 0.5], [-e, -0.3, 0]);
    M.ink(W.iron, SURF.plain, 0.03); K.b(-a[0] - 0.04, a[0] + 0.04, y0 - 0.16, y0 + 0.02, a[1] - 0.05, a[1] + 0.05); for (const e of [-1, 1]) K.b(e * a[0] - 0.04, e * a[0] + 0.04, y0 - 0.16, y0 + 0.02, 0, a[1] - 0.05); M.ink(W.iron2, SURF.plain, 0.04); K.b(-b[0], b[0], y1, V.top, 0, b[1]); M.ink(W.iron, SURF.plain, 0.02); for (const q of [4.75, 6.4, 7.9]) K.b(-b[0] - 0.04, b[0] + 0.04, q - 0.07, q + 0.07, 0, b[1] + 0.04); M.ink(A.gilt, SURF.plain, 0.03); for (let i = 0; i <= 10; i++) M.box(-a[0] + 0.1 + (2 * a[0] - 0.2) * i / 10, y0 - 0.07, a[1] + 0.055, 0.025, 0.025, 0.012, 0.785);
    K.top(-hw, hw, y + 0.1, 0, d); K.solid(-a[0], a[0], y0 - 0.16, y1, 0, a[1] - 0.15); K.solid(-b[0], b[0], y1, V.top, 0, b[1]); K.dark(-hw, hw, 0, y, 0, d); K.lamp(0, 1.75, 1.9, 2.6, 11); K.lamp(0, 1.35, 0.7, 1.6, 4, false);
    /* the bellows at its side, as long as a man, and the beam that works it */
    K.sub(1.82, 0, 0.9, 0, () => { K.ink(W.oak, SURF.wood, 0.05); for (const z of [-0.5, 0.55]) for (const e of [-1, 1]) K.b(e * 0.3 - 0.04, e * 0.3 + 0.04, 0, 0.8, z - 0.04, z + 0.04); K.b(-0.34, 0.34, 0.74, 0.8, -0.6, 0.65); M.ink(W.leather, SURF.cloth, 0.05); for (let i = 0; i < 4; i++) { const h0 = 0.8 + i * 0.09, w = 0.29 - (i % 2) * 0.05; K.b(-w, w, h0, h0 + 0.09, -0.55 + i * 0.02, 0.6 - (i % 2) * 0.05, 0.9); } K.ink(W.board3, SURF.wood, 0.05); K.b(-0.32, 0.32, 1.16, 1.21, -0.58, 0.63); K.solid(-0.35, 0.35, 0, 1.2, -0.6, 0.66); K.dark(-0.3, 0.3, 0.7, 1.15, -0.55, 0.6); });
  });
  /* two anvils on their blocks; what they stand to the smith is what his hammer is told (`mark`, coast-roomfolk-arms.js) */
  ANVILS.forEach(([x, z], i) => K.sub(x, 0, z, 0, () => { M.ink(W.board3, SURF.wood, 0.1).drum(0, 0, 0, 0.5, 0.46, 0.52, 12); M.ink(W.iron, SURF.plain, 0.02).drum(0, 0.1, 0, 0.505, 0.5, 0.06, 12, false).drum(0, 0.38, 0, 0.48, 0.475, 0.06, 12, false); anvil(K, 0, 0.52, 0, 1.35); K.solid(-0.42, 0.42, 0, 0.52, -0.42, 0.42); K.top(-0.62, 0.62, 1.02, -0.22, 0.22); if (i) hammer(K, [0.72, 0.03, -0.1], [0.5, 0.85, -0.25], 0.08); else hammer(K, [0.75, 0.03, 0.2], [0.55, 0.92, 0.1], 0.1); }));
  /* the quench, along the wall beyond the bellows; the bars for tomorrow; the stone; the coal */
  K.sub(-14.58, 0, -0.3, Math.PI / 2, () => { M.ink(0x4e4b47, SURF.stone, 0.05); for (const e of [-1, 1]) { K.b(-0.85, 0.85, 0, 0.72, e * 0.34 - 0.08, e * 0.34 + 0.08); K.b(e * 0.77 - 0.08, e * 0.77 + 0.08, 0, 0.72, -0.26, 0.26); } M.ink(0x141c22, SURF.plain, 0); K.Q([-0.7, 0.6, -0.27], [0.7, 0.6, -0.27], [0.7, 0.6, 0.27], [-0.7, 0.6, 0.27], [0, 1, 0]); tongs(K, 0.35, 0.74, 0, 0.3); K.top(-0.85, 0.85, 0.72, -0.42, 0.42); K.dark(-0.85, 0.85, 0, 0.6, -0.4, 0.4); });
  K.sub(-8.7, 0, 0.9, Math.PI / 2, () => { K.ink(W.oak, SURF.wood, 0.05); for (const z of [-0.26, 0.26]) { K.b(-0.6, 0.6, 0.62, 0.72, z - 0.05, z + 0.05); for (const x of [-0.52, 0.52]) K.beam([x * 1.2, 0, z], [x * 0.9, 0.65, z], 0.08, 0.08); } M.ink(0x8a8478, SURF.plain, 0.04); const n = 20; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, r = 0.44, P = (t, q, z) => [Math.cos(t) * q, 0.8 + Math.sin(t) * q, z]; K.Q(P(a, r, -0.09), P(b, r, -0.09), P(b, r, 0.09), P(a, r, 0.09), [Math.cos(a + 0.16), Math.sin(a + 0.16), 0]); for (const e of [-1, 1]) K.T(P(a, r, e * 0.09), P(b, r, e * 0.09), [0, 0.8, e * 0.09], [0, 0, e]); } M.ink(W.iron, SURF.plain, 0.02); K.beam([0, 0.8, -0.36], [0, 0.8, 0.36], 0.04, 0.04); K.solid(-0.62, 0.62, 0, 1.2, -0.34, 0.34); });
  K.sub(-12.6, 0, Z0 + 0.35, 0, () => { for (let i = 0; i < 12; i++) { M.ink([0x4a4d52, 0x5a4a40, 0x7a3f28][i % 3], SURF.plain, 0.1); K.beam([-0.6 + i * 0.11, 0, 0.2 + 0.03 * (i % 3)], [-0.6 + i * 0.11 + 0.05 * (roll(i, 2) - 0.5), 2.1 + 0.5 * roll(i, 5), -0.28], 0.04, 0.04); } K.ink(W.oak, SURF.wood); K.b(-0.75, 0.8, 1.3, 1.4, -0.12, -0.04); K.solid(-0.75, 0.8, 0, 1.8, -0.35, 0.28); });
  K.sub(-14.38, 0, 2.2, 0, () => { K.ink(W.oak2, SURF.wood, 0.08); K.b(-0.7, 0.68, 0, 0.62, -0.62, -0.56); K.b(0.66, 0.72, 0, 0.62, -0.62, 0.66); const n = 6; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (a, b) => [-0.66 + 1.34 * a / n, 0.42 + 0.5 * Math.sin(Math.PI * (0.1 + 0.5 * a / n)) * Math.sin(Math.PI * (0.1 + 0.5 * b / n)) + 0.05 * Math.sin(a * 2.3 + b * 3.7), -0.56 + 1.22 * b / n]; M.ink(W.coal, SURF.plain, 0.5); K.Q(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [0, 1, 0]); } K.solid(-0.72, 0.7, 0, 0.75, -0.62, 0.68); });
  /* the bench under the back window: blades that have no hilts yet, files, a helm half drawn, and what is done with hung over it */
  K.table(-8.3, Z0 + 0.42, 0.95, 0.36, 0.9); M.ink(0x8f959c, SURF.plain, 0.05); for (let i = 0; i < 4; i++) { K.sub(-8.9 + i * 0.13, 0.905, Z0 + 0.4, 0.04 * (i - 1), () => { K.b(-0.022, 0.022, 0, 0.012, -0.3, 0.3, 1); K.b(-0.008, 0.008, 0, 0.01, 0.3, 0.44, 1); }); } K.helm(-8.05, 0.9, Z0 + 0.45, 0.7); hammer(K, [-7.75, 0.92, Z0 + 0.6], [-7.55, 0.93, Z0 + 0.35], 0.05); K.sub(0, 0, Z0, 0, () => { K.ink(W.oak, SURF.wood, 0.05); K.b(-10.2, -7.5, 1.96, 2.04, 0, 0.05); }); for (let i = 0; i < 6; i++) K.sub(-10.1 + i * 0.2, 1.95, Z0 + 0.09, 0, () => { M.ink(W.iron, SURF.plain, 0.03); for (const e of [-1, 1]) K.beam([e * 0.02, 0, 0], [e * 0.045, -0.55 - 0.05 * (i % 3), 0], 0.014, 0.014); });
  K.face('F_', hx, hz, () => {}); K.sub(-9.53, 0, ZF, Math.PI, () => K.door(0, 0, 0.0, 0.84, 2.95, { leaves: 2, ink: W.oak2, frame: W.oak }));
  /* up to the loft: over the arcade, and through to the armour */
  K.storey(F1, [[X0, X1, ZF, Z1]], { along: 'x', paint: SOOT, beams: W.oak2, inks: [0x6b573c, 0x5f4d36, 0x7a6547] }); K.tread(X1 - 0.95, X1, -1.4, ZF, 0, F1, 25, { tiled: false, ink: 0x6b573c, riser: W.oak3, string: W.oak }); K.rail([X1 - 0.95, 0, -1.4], [X1 - 0.95, F1, ZF], { ends: 1 }); K.rail([X0, F1, ZF], [X1 - 0.95, F1, ZF], { ends: 2 });
  K.sub(0, F1, 0, 0, () => {
    K.kist(-8.0, 5.25, 0.5, 0.26, 0.5, W.oak3); K.barrel(-7.1, 5.25, 0.3, 0.8); K.table(-11.4, 5.05, 0.9, 0.38, 0.8); K.open(-11.5, 0.8, 5.05, 0.1); M.ink(0xd9cba2, SURF.plain, 0.03); K.b(-11.1, -10.75, 0.8, 0.806, 4.85, 5.25, 1); K.candle(-12.1, 0.8, 5.2, 0.13); K.stool(-11.4, 4.35, 0.46);
    /* suits that wait for their buyers, wrapped */
    for (let i = 0; i < 3; i++) K.sub(-9.7 + i * 0.62, 0, 5.2, 0, () => { K.M.ink(0xb8a47c, SURF.cloth, 0.05).drum(0, 0, 0, 0.2, 0.26, 0.9, 10, false, 0.8).drum(0, 0.9, 0, 0.26, 0.12, 0.4, 10, false).drum(0, 1.3, 0, 0.12, 0.13, 0.25, 9, true); K.M.ink(C.rope, SURF.thatch, 0.05).drum(0, 0.75, 0, 0.255, 0.255, 0.04, 10, false).drum(0, 1.25, 0, 0.135, 0.135, 0.03, 10, false); K.round(0, 0, 0.27, 0, 1.5); }); K.lantern(-11.4, 2.3, 4.3, 0.9, 1); K.lamp(-11.4, 2.2, 4.3, 0.9, 6); K.lantern(-8.0, 2.3, 4.2, 0.9, 1); K.lamp(-8.0, 2.2, 4.2, 0.8, 5);
  });
  /* the roof: tied beams, and the sky's light from the loft's windows */
  K.ceiling(X0, X1, Z0, Z1, V.top, { paint: SOOT, beams: W.oak2, gap: 1.1 }); K.solid(X0, X1, V.top, V.top + 0.4, Z0, Z1); K.ink(W.oak2, SURF.wood, 0.05); for (const z of [-2.2, 0.9]) { K.beam([X0, 6.2, z], [X1, 6.2, z], 0.24, 0.28); K.beam([xm, 6.2, z], [xm, V.top, z], 0.18, 0.18); for (const e of [-1, 1]) K.beam([xm, 6.4, z], [xm + e * 2.6, V.top - 0.1, z], 0.14, 0.16); }
  for (const [x, z] of [[-7.9, -2.4], [-9.6, 1.6]]) { K.M.ink(W.iron, SURF.plain, 0); K.b(x - 0.012, x + 0.012, 3.4, V.top, z - 0.012, z + 0.012); K.lantern(x, 2.95, z, 0.4, 1.05); K.lamp(x, 2.9, z, 1.0, 6.5); }
}

/* ---------------- heard ---------------- */
/* each smith's hammer rings as it lands (the pose's own clock says when, as in Ironhaven's smithy: ironhaven-rooms-heard.js), the bellows
   breathe, the stone sings under a blade and iron goes into the water */
const STRIKE = 0.72; let breath = 1.5, inner = null;
function heard(dt) {
  const F = G.roomfolk; if (!G.sound || !G.sound.ready || !F || F.in !== ID) return; let fire = false; const at = (c, y = 1) => ({ x: c.pos.x, y: c.pos.y + y, z: c.pos.z });
  for (const c of F.people) {
    if (c.gone || !c.anim) continue; const does = c.path ? null : c.doing, was = c.swing, k = does === 'hammer' && c.anim.draw >= 1 ? (c.anim.t * 0.9) % 1 : null, id = c.path || !c.at ? null : c.at.id; c.swing = k;
    if (k !== null && was != null && (k >= was ? was < STRIKE && k >= STRIKE : was < STRIKE || k >= STRIKE)) G.sound.play('smith_blow', { at: at(c), vol: id === 'great' ? 0.8 : 0.6, pitch: id === 'great' ? 0.86 : 1.14 });
    if (does === 'grind' && !((c.grindT = (c.grindT ?? 0) - dt) > 0)) { c.grindT = 2.4 + Math.random() * 1.2; say('grind_stone', at(c), 0.6); }
    if (id !== c.stood) { if (id === 'quench') say('furnace_quench', at(c, 0.7), 0.7); c.stood = id; } if (id === 'fire' || id === 'fire2') fire = true;
  }
  if ((breath -= dt) <= 0) { breath = 3.5; const [x, z] = spot(H, X0 + 0.9, FIRE + 1.9); say('iron_bellows', { x, y: 1, z }, fire ? 1.0 : 0.45); }
}
/* and from the street, through the forge's shut doors, while they are at it */
let beat = 0;
export function armsHeard(dt, p, hour) {
  if (G.zone !== 'coast' || !((hour > 7 && hour < 12) || (hour > 13.2 && hour < 18.6)) || Math.hypot(p.pos.x - Y.at[0], p.pos.z - Y.at[1]) > 34) return; if ((beat += dt) < 1.111) return; beat = 0; if (Math.floor(G.t / 1.111) % 13 > 8) return; if (G.sound) G.sound.play('smith_blow', { at: { x: Y.x, y: Y.F + 1.4, z: Y.z - 2.8 }, vol: 0.24, pitch: 0.8 });
}

/* ---------------- the row ---------------- */
export const ARMOURER = rowOf(H, {
  id: ID, name: 'The Armourer’s', within: 'Within the armourer’s on the Avenue', sign: 'smith', y: H.F, stand: [-3.9, 1.9, -0.35], leave: [-4.46, 2.3], light: LIGHT,
  roof: (x) => (x > 6 ? V.top : F2 - 0.13), step: 'step_stone', plan: [planOf(H, -hx, -hz, hx, G0), planOf(H, X0, Z0, X1, ZF)],
  *build(g, zone) {
    const K = new Port(zone, H, 4057, 'sun'), R = new Rack(K); K.paint = 0x4d6670; K.sash = 0xb9b09a;
    K.shell({ hx, hz, th: 0.4, front0: G0, top: F2, ink: (side, k) => [k === 0 ? A.cream : 0xcfc6ae, SURF.plaster], out: (side) => ({ out: side === 'F_' ? 27 : 16, low: 0 }), mode: (side, o, i) => (o.shop ? 'glass' : o.k ? ['open', 'half', 'open'][i % 3] : 'half'), skip: (side, o) => side === 'B' && Math.abs(o.u) < 4 && !o.k, more: (side) => (side === 'L' ? [{ u: -ARCH.z, w: ARCH.w, sill: 0, head: ARCH.h, k: 0, way: true, door: true }, { u: -DOOR.z, w: DOOR.w, sill: F1, head: F1 + DOOR.h, k: 1, way: true, door: true }] : []) }); yield;
    yield* shop(K, R); yield; armour(K, R); yield;
    /* the forge's own walls, by its own house's windows, in its own metres */
    { const open = K.openings; K.h = Y; K.sub(V.x, 0, V.z, 0, () => K.shell({ hx: V.hx, hz: V.hz, th: 0.4, front0: 2.7, top: V.top, ink: () => [SOOT, SURF.stone], out: (side) => ({ out: side === 'F_' ? 27 : 16, low: 0 }), mode: (side, o) => (o.k ? 'open' : 'bars'), skip: (side, o) => o.sill > V.top - 1, more: (side) => (side === 'R' ? [{ u: ARCH.z - V.z, w: ARCH.w + 0.01, sill: 0, head: ARCH.h + 0.005, k: 0, way: true, door: true }, { u: DOOR.z - V.z, w: DOOR.w + 0.01, sill: F1, head: F1 + DOOR.h + 0.005, k: 1, way: true, door: true }] : []) })); K.h = H; K.openings = open; K.hx = hx; K.hz = hz; } yield;
    forge(K, R); K.dark(X1, -hx, 0, F2, -hz, ARCH.z - ARCH.w / 2); K.dark(X1, -hx, 0, F2, ARCH.z + ARCH.w / 2, DOOR.z - DOOR.w / 2); K.dark(X1, -hx, ARCH.h, F2, ARCH.z - ARCH.w / 2, ARCH.z + ARCH.w / 2); yield;
    shelter({ id: ID, zone: ID, kind: 'slate', x: 0, z: 0, yaw: H.yaw, hx, hz, top: H.E, rise: 0, floor: F1 }); yield* R.done(g, ID + ':arms');
    const [cx, cz] = spot(H, -14.3, 5.1), out = K.close(g, ID, { sky: 2.3 }); yield; inner = out.tick;
    return { ...out, chests: [{ id: ID + ':loft', x: cx, z: cz, yaw: H.yaw + Math.PI / 2, y: F1, reach: 1 }] };
  },
  tick: (p, dt) => { if (inner) inner(p, dt); heard(dt); },
});
