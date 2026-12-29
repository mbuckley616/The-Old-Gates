// What moves under the decks of your own ship (Session 3861; world/ship-below.js is the rooms): the cabin's door, the lamps and what else hangs, the light and the
// dark in her as she goes, the bed (a rest, game/rest.js), the two chests (one store, `S.w.stores.ship`, by game/lodging.js's rules) and the chart on the table.
// She goes on sailing while you are below, so nothing here may stand still in the world: every place is kept in her own numbers and handed on each step.
//   The bed and the chests are hers and not a harbour's: what is in the chests is there wherever she lies. Every word on the screen is a plain draft.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { addPoint, Rest } from '../game/rest.js';
import { addSpot, after } from '../game/play.js';
import { GLOWS } from './cavedark.js';
import { under } from './under.js';
import { buildChest, HINGE } from './chests.js';

import { Mesher, SURF } from './kit.js';
import { line } from './hamlet.js';
import { SHIP_U, ABOARD } from '../render/gloom.js';
import { SHIP, HOLES, wide } from './ship.js';
import { berthSolids, drawBerths } from './crew-berths.js';
import { AT, BELOW, CF, LF, SKIN, drawBelow, drawLeaf, drawPanes, drawPipe, drawShade, drawSheet, onChart } from './ship-below.js';
import { clamp, smooth } from '../core/util.js';
import { U } from '../render/shared.js';

const at2 = (d, p, q) => { const l = d.local(p.pos, _a); return Math.hypot(l.x - q.x, l.z - q.z); };
const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), L = SHIP.len / 2, W = SHIP.waist, Q = SHIP.quarter, ZQ = SHIP.tq * L, ID = 'ship', CEIL = Q - 0.24, LOW = W - 0.22;
/* what hangs: where from, how long, how bright (a lamp's `r`, `reach`), and what it is */
const HANG = [
  { k: 'lamp', x: 0, y: CEIL, z: 11.2, len: 0.52, r: 0.15, reach: 9 }, { k: 'lamp', x: -0.9, y: CEIL, z: 7.4, len: 0.4, r: 0.18, reach: 9 },
  { k: 'lamp', x: 1.1, y: LOW, z: 3.05, len: 0.4, r: 0.24, reach: 11 }, { k: 'lamp', x: -1.35, y: LOW, z: 2.35, len: 0.36, r: 0.17, reach: 8 }, { k: 'lamp', x: 0.75, y: LOW, z: -1.95, len: 0.42, r: 0.26, reach: 14 }, { k: 'lamp', x: -0.8, y: LOW, z: -6.3, len: 0.36, r: 0.2, reach: 10 },
  { k: 'herbs', x: 1.55, y: LOW, z: 1.15, len: 0.12 }, { k: 'ham', x: 2.0, y: LOW, z: 1.15, len: 0.16 }, { k: 'rope', x: 1.5, y: LOW, z: -5.7, len: 0.1 }, { k: 'fish', x: -0.95, y: CEIL, z: 10.25, len: 0.1 },
];
/* `off`: how much of her lean a lamp shows: a string hangs truly down, and a little over is what an eye believes */
const SWING = { off: 1.7, damp: 0.1 };
const BED = AT.bed, WARM = [1.0, 0.7, 0.42];

const mesh = (m, name, mat, moves) => { const o = m.mesh(name); o.material = mat; o.castShadow = false; o.receiveShadow = true; o.matrixAutoUpdate = !!moves; return o; };
function hung(h, mat) {
  const m = new Mesher(3862 + h.z * 10 | 0), rope = 0x8a7a58; m.at(0, 0, 0).ink(h.k === 'lamp' ? 0x2c2c30 : rope).drum(0, -h.len, 0, 0.006, 0.006, h.len, 4, false).box(0, 0, 0, 0.03, 0.02, 0.03); const y = -h.len;
  if (h.k === 'lamp') {
    m.ink(0x5e4a28, SURF.plain).drum(0, y - 0.05, 0, 0.1, 0.02, 0.07, 8).drum(0, y - 0.31, 0, 0.09, 0.1, 0.035, 8, true, 0.8, true); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; m.box(Math.cos(a) * 0.082, y - 0.165, Math.sin(a) * 0.082, 0.008, 0.12, 0.008); } m.drum(0, y - 0.17, 0, 0.094, 0.094, 0.012, 8, false);
    m.ink(0xd8ccaa, SURF.plain).drum(0, y - 0.275, 0, 0.035, 0.03, 0.07, 8); m.ink(0xffb050, SURF.ember, 0).drum(0, y - 0.205, 0, 0.024, 0.002, 0.08, 6);
  } else if (h.k === 'herbs') { for (let j = 0; j < 3; j++) { m.ink([0x3a4228, 0x4e4628, 0x453c46][j], SURF.cloth, 0.15); for (let i = 0; i < 9; i++) { const a = i * 0.7 + j, r = 0.05 + (i % 3) * 0.02, x = (j - 1) * 0.13; m.quad([x - 0.012, y, 0], [x + 0.012, y, 0], [x + Math.cos(a) * r + 0.02, y - 0.3 - (i % 4) * 0.03, Math.sin(a) * r], [x + Math.cos(a) * r - 0.02, y - 0.3 - (i % 4) * 0.03, Math.sin(a) * r]); } } m.ink(rope).box(0, y, 0, 0.17, 0.008, 0.008); }
  else if (h.k === 'ham') m.ink(0x58362a, SURF.plain, 0.05).drum(0, y - 0.4, 0, 0.045, 0.1, 0.07, 14, true, 0.8, true).drum(0, y - 0.33, 0, 0.1, 0.105, 0.08, 14, false).drum(0, y - 0.25, 0, 0.105, 0.05, 0.13, 14, false).drum(0, y - 0.12, 0, 0.05, 0.022, 0.12, 10);
  else if (h.k === 'rope') { m.ink(0x7a6a48, SURF.cloth, 0.1); for (let k = 0; k < 5; k++) for (let i = 0; i < 18; i++) { const r = 0.2 + (k % 3) * 0.012, z = (k - 2) * 0.026, p = (a) => [Math.sin(a) * r * 0.8, y - r * 1.35 + Math.cos(a) * r * 1.35, z]; line(m, p(i / 18 * 6.2832), p((i + 1) / 18 * 6.2832), 0.014); } m.box(0, y - 0.02, 0, 0.035, 0.05, 0.075); }
  else { /* a fish cut out of wood, for luck */ m.ink(0x6a563a, SURF.wood, 0.03); const P = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push([-0.2 + t * 0.34, 0.075 * Math.sin(Math.pow(t, 0.8) * Math.PI)]); } for (let i = 0; i < 10; i++) m.quad([P[i][0], y - 0.12 - P[i][1], 0], [P[i + 1][0], y - 0.12 - P[i + 1][1], 0], [P[i + 1][0], y - 0.12 + P[i + 1][1], 0], [P[i][0], y - 0.12 + P[i][1], 0]); m.quad([0.12, y - 0.12, 0], [0.22, y - 0.19, 0], [0.18, y - 0.12, 0], [0.22, y - 0.05, 0]); }
  const o = mesh(m, 'ship:hang:' + h.k, mat, true); o.position.set(h.x, h.y, h.z); return o;
}

/* a rib or the foot of a chest that stood a finger's breadth out through her planks is brought in to them (Session 3973): what goes out further, a window's frame, is meant to */
function tuck(o) { const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (y < 2.9 && Math.abs(z) < 13.5) { const w = Math.max(0.05, wide(z, y) - 0.075), over = Math.abs(x) - w; if (over > 0 && over < 0.45) P.setX(i, Math.sign(x) * w); } } P.needsUpdate = true; }

export const Below = {
  on: false, open: 0, want: 0, asked: false, lid: 0, near: true,
  build(sail) {
    const s = sail.ship, d = s.deck, root = (this.root = new THREE.Group()), moves = (this.moving = new THREE.Group()); root.name = 'ship:below'; this.deck = d;
    this.rooms = mesh(drawBelow(), 'ship:rooms', s.mat); tuck(this.rooms); this.panes = mesh(drawPanes(), 'ship:panes', s.mat); this.pipe = mesh(drawPipe(), 'ship:pipe', s.mat); this.pipe.castShadow = true;
    this.leaf = mesh(drawLeaf(), 'ship:leaf', s.mat, true); this.leaf.position.set(AT.door[0], W + 0.005, AT.door[1]); this.leaf.castShadow = true;
    this.hung = HANG.map((h) => ({ ...h, o: hung(h, s.mat), a: 0, b: 0, va: 0, vb: 0 })); for (const h of this.hung) moves.add(h.o);
    this.lids = AT.chests.map((q) => { const g = new THREE.Group(), [body, lid] = buildChest(q.kind); body.matrixAutoUpdate = lid.matrixAutoUpdate = true; body.castShadow = lid.castShadow = false; lid.position.set(...HINGE); g.position.set(q.x, CF, q.z); g.rotation.y = q.yaw; g.add(body, lid); moves.add(g); return lid; });
    { const m = new Mesher(3863); m.at(0, 0, 0).ink(0xb08a3a, SURF.gilt, 0).box(0, 0.012, 0, 0.008, 0.006, 0.024).drum(0, 0.018, 0.004, 0.0025, 0.002, 0.04, 5).tri([0, 0.055, 0.004], [0, 0.022, -0.018], [0, 0.022, 0.004]).tri([0, 0.045, 0.004], [0, 0.022, 0.022], [0, 0.022, 0.004]); this.mark = mesh(m, 'ship:mark', s.mat, true); moves.add(this.mark); }
    const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); none.shadowSide = THREE.DoubleSide; this.shade = mesh(drawShade(), 'ship:shade', none); this.shade.castShadow = true; this.shade.receiveShadow = false;
    root.add(this.rooms, mesh(drawBerths(), 'ship:berths', s.mat), moves, this.shade); berthSolids(d.body); /* four bunks and a table (world/crew-berths.js; Session 3953) */ s.root.add(root, this.panes, this.pipe, this.leaf);
    this.bar = d.body.box(0, AT.door[1], 0.5, 0.04, 0, W, W + 1.95);
    /* the lights of her: rows that go where she goes */
    this.lamps = this.hung.filter((h) => h.k === 'lamp').map((h) => ({ h, g: { zone: '', x: 0, y: 0, z: 0, glow: true, goes: true, dark: 1, r: h.r, reach: h.reach, color: WARM } })); this.fire = { zone: '', x: 0, y: 0, z: 0, glow: true, goes: true, dark: 1, r: 0.12, reach: 6, color: [1.0, 0.46, 0.16], flick: true };
    /* and on deck by night: the light over the compass at her wheel, and the lantern at her stern */
    this.deckLamps = [[0, Q + 1.75, SHIP.helm[2] - 1.15, 0.13, 9], [0, 7.0, L - 0.5, 0.2, 13]].map(([x, y, z, r, reach]) => ({ at: [x, y - 0.5, z], g: { zone: '', x: 0, y: 0, z: 0, glow: true, goes: true, r, reach, color: WARM } }));
    /* the bed is a rest like any other but that it goes somewhere: its places are asked for as they are now */
    const w = (x, y, z) => { const v = d.world(x, y, z, new V3()); return { x: v.x, y: v.y, z: v.z }; }, bed = () => ({ bed: w(BED.x, BED.y, BED.z), head: w(BED.x + BED.head[0], BED.y, BED.z + BED.head[1]), side: w(BED.side[0], CF + 0.01, BED.side[1]) });
    addSpot({ id: 'ship:bed', zone: '', x: 1e9, z: 1e9, r: 0, label: '', when: () => false, act() {} });   /* (its bedside is asked by `prompt`, where she is: game/rest.js need add none that stands still) */
    addPoint(ID, { region: 'sea', get zone() { return d.zone; }, kind: 'bed', name: 'Your Own Bunk', travel: false /* no road leads here */, cost: 0, at: () => bed().bed, bed, wake: [0, 0, 0] });
    d.along.push((q) => Rest.carry((v) => q.at2(v, 1), q.turn));
    G.on('panel', (name) => { if (name !== 'store') this.want = 0; });
  },
  begin(sail) {
    if (!this.root) this.build(sail); this.sail = sail; this.on = true; this.open = this.want = this.lid = 0; this.asked = false; this.gone = -1e9; for (const l of this.glows()) if (!GLOWS.includes(l)) GLOWS.push(l); for (const h of this.hung) h.a = h.b = h.va = h.vb = 0;
    ABOARD.at = (zone, x, y, z) => this.gloom(zone, x, y, z); this.update(0);
  },
  glows() { return [...this.lamps.map((q) => q.g), ...this.deckLamps.map((q) => q.g), this.fire]; },
  end() { this.on = false; SHIP_U.uShipK.value = 0; ABOARD.at = null; ABOARD.near = false; for (const l of this.glows()) { const i = GLOWS.indexOf(l); if (i >= 0) GLOWS.splice(i, 1); } under({ id: ID, zone: '', kind: 'hull', size: 4, box: [0, 0, 0, 0], at: () => null }); },
  /* whether a body is under her decks */
  has(p) { if (!this.on || !p || p.zone !== this.deck.zone) return false; const l = this.deck.local(p.pos, _a); return BELOW.inside(l.x, l.y + 0.3, l.z) && l.y < (l.z > ZQ + 0.1 ? W : W - 1); },
  /* the same sum the shaders do (`shipGloom`, render/gloom.js) */
  gloom(zone, x, y, z) {
    const d = this.deck; if (!this.on || zone !== d.zone || d.far(x, z)) return 0; const l = d.local(_b.set(x, y, z), _b); if (Math.abs(l.z) > L || l.y > (l.z > 5.37 ? 4.23 : 2.06) || l.y < -1.6 || wide(l.z, l.y) - Math.abs(l.x) < 0.03) return 0;
    const q = SHIP_U.uShipDay.value, sq = (a, b, c) => a * a + b * b + c * c, n = 0.62 * q.x * Math.exp(-sq(l.x, l.y - 3, l.z - 14) / 22) + 0.3 * q.y * Math.exp(-sq(Math.abs(l.x) - 3, l.y - 3.3, l.z - 10.7) / 3.2) + 0.5 * q.z * Math.exp(-sq(l.x, l.y - 2.9, l.z - 5.3) / 7) + (l.y < 2.1 && l.z < 5.3 ? 0.55 * q.w * Math.exp(-(l.x * l.x + (l.y - 0.6) * (l.y - 0.6) * 0.7 + (l.z + 2.7) * (l.z + 2.7)) / 5) : 0);
    return 0.955 - 0.8 * Math.min(n, 0.9);
  },
  /* called once everything aboard has been carried (game/sail.js), so that what is seen is where she is */
  update(dt) {
    if (!this.on) return; const s = this.sail, d = this.deck, p = G.player, e = d.m.elements;
    SHIP_U.uShipInv.value.copy(d.inv); const wreck = !!(G.hull && G.hull.sink.wreck); SHIP_U.uShipK.value = s.ship.root.visible && !wreck ? 1 : 0;   /* (the sea is in her: world/sinking.js; Session 3973) */
    /* the door: it opens for whoever comes to it, and shuts behind them */
    let by = false; for (const a of [p, G.ally, ...(p.deck === d ? G.foes : [])]) { if (!a || a.dead || a.zone !== d.zone || d.far(a.pos.x, a.pos.z)) continue; const l = d.local(a.pos, _a); if (l.y > CF - 0.4 && l.y < W + 1 && Math.abs(l.x) < 1.35 && l.z > ZQ - 1.7 && l.z < ZQ + 1.9) by = true; }
    if (by !== this.by) { if (dt && (by ? this.open < 0.1 : this.open > 0.9)) say('door', d.world(0, W + 1, ZQ, _a), 0.6); this.by = by; } this.open = clamp(this.open + (by ? dt / 0.42 : -dt / 0.7), 0, 1); this.leaf.rotation.y = -1.72 * smooth(0, 1, this.open); this.bar.dead = this.open > 0.12;
    /* from further off than one can see into her, her windows are lit glass and nothing else of her is drawn */
    const c = G.camera ? d.local(G.camera.position, _a) : null, see = !c || (Math.abs(c.x) < 14 && Math.abs(c.z) < 26 && c.y < 14); this.root.visible = see; this.panes.visible = !see; ABOARD.near = see; SHIP_U.uShipDay.value.z = this.open;
    /* what hangs: truly down, whichever way she leans, and past it and back */
    const gx = -e[1] * SWING.off, gz = -e[9] * SWING.off; for (const h of this.hung) { const w = Math.sqrt(9.8 / (h.len + 0.25)); for (let left = dt; left > 1e-6; left -= 1 / 90) { const t = Math.min(left, 1 / 90); h.va += (w * w * (gx - h.a) - 2 * SWING.damp * w * h.va) * t; h.a += h.va * t; h.vb += (w * w * (-gz - h.b) - 2 * SWING.damp * w * h.vb) * t; h.b += h.vb * t; } if (!dt) { h.a = gx; h.b = -gz; } h.o.rotation.set(h.b, 0, h.a); }
    for (const { h, g } of this.lamps) { d.world(h.x + Math.sin(h.a) * (h.len + 0.2), h.y - h.len - 0.2, h.z - Math.sin(h.b) * (h.len + 0.2), _a); g.x = _a.x; g.y = _a.y - 0.72; g.z = _a.z; g.zone = d.zone; g.r = h.r * (1 + 0.05 * Math.sin(G.t * 7.3 + h.z) + 0.04 * Math.sin(G.t * 13.1 + h.x)); }
    { const [x, z] = AT.stove, f = this.fire; d.world(x + 0.62, CF + 0.42, z, _a); f.x = _a.x; f.y = _a.y - 0.5; f.z = _a.z; f.zone = d.zone; f.r = 0.12 * (1 + 0.16 * Math.sin(G.t * 9.1) + 0.1 * Math.sin(G.t * 17.7)); }
    /* three lights burn for the eye at once (game/play.js): one at her wheel has those that are over the deck, and not the ones in the cabin under their feet */
    { const l = d.local(p.pos, _b), up = l.y > Q - 0.6 && l.z > ZQ, out = !this.has(p) && U.uNight.value > 0.03; for (const q of this.deckLamps) { d.world(...q.at, _a); q.g.x = _a.x; q.g.y = _a.y; q.g.z = _a.z; q.g.zone = out ? d.zone : ''; } if (up && out) { for (const q of this.lamps) q.g.zone = ''; this.fire.zone = ''; } }
    if (wreck) { for (const g of this.glows()) g.zone = ''; }
    if (G.follow) G.follow();   /* (the lamps that burn for the eye go with their rows: game/play.js) */
    /* the chests' lids, both at once: they are one store */
    this.lid = clamp(this.lid + (this.want ? dt : -dt) / 0.45, 0, 1); for (const l of this.lids) l.rotation.x = 1.75 * smooth(0, 1, this.lid);
    /* the chart is laid out for whoever is below, and again when something has been found: a sheet of paper under the book's own ink */
    if (this.has(p) && !G.noDraw && G.seachart && (G.seachart.ready || at2(d, p, AT.table) < 3.2)) { const cv = G.seachart.sheet(); if (cv !== this.inked) { this.inked = cv; const c = this.paper || (this.paper = document.createElement('canvas')); c.width = c.height = cv.width; const g = c.getContext('2d'); g.fillStyle = '#e2d1a2'; g.fillRect(0, 0, c.width, c.height); g.drawImage(cv, 0, 0); if (!this.tex) { this.tex = new THREE.CanvasTexture(c); this.tex.flipY = false; this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.root.add(drawSheet(this.tex)); } this.tex.needsUpdate = true; } }
    /* a small brass ship on the chart, where she is */
    { const C = G.crossing, [X, Z] = C && C.on ? C.at() : [s.x, s.z], [x, z] = onChart(X, Z); this.mark.position.set(clamp(x, -0.38, 0.42), AT.table.y + 0.016, clamp(z, 10.9, 11.7)); this.mark.rotation.y = s.yaw + Math.PI; }
    /* the smoke of the stove, left behind her */
    if (dt && !wreck && !G.noDraw && G.fx && see) { this.puff = (this.puff || 0) + dt * 6; while (this.puff >= 1) { this.puff--; d.world(...AT.pipe.slice(0, 1), AT.pipe[2], AT.pipe[1], _a); const w = s.wind(), k = 0.5 + Math.random() * 0.2; G.fx.soft.emit(_a.x, _a.y, _a.z, w[0] * 1.1 - s.fx * s.v * 0.35 + (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.4, w[1] * 1.1 - s.fz * s.v * 0.35 + (Math.random() - 0.5) * 0.3, 2 + Math.random(), 0.16 + Math.random() * 0.1, k, k, k * 1.03, 0.16, -0.3, 0.5, 1.6); } }
    under({ id: ID, zone: d.zone, kind: 'hull', size: 5, box: [d.pos.x - L, d.pos.x + L, d.pos.z - L, d.pos.z + L], at: (x, y, z) => { const l = d.local(_b.set(x, y, z), _b); if (!BELOW.inside(l.x, l.y + 0.3, l.z)) return null; return { k: l.y < CF - 0.3 ? 1 : clamp((l.z - ZQ) / 1.6, 0, 1) * (1 - 0.35 * this.open) }; } });
  },
  /* what interact would do, below (game/sail.js asks): the bed, a chest, the chart */
  prompt() {
    const p = G.player; if (!this.on || p.deck !== this.deck || !p.grounded) return null; const l = this.deck.local(p.pos, _a), at = (x, z, r) => Math.hypot(l.x - x, l.z - z) < r; if (Math.abs(l.y - CF) > 0.5) return null;
    for (const q of AT.chests) if (at(q.x - Math.sin(q.yaw) * 0.75, q.z - Math.cos(q.yaw) * 0.75, 0.85)) return { type: 'ship', label: 'Open your chest', go: () => this.look() };
    if (at(AT.table.x, AT.table.z - 0.95, 0.9)) return { type: 'ship', label: G.crossing && G.crossing.on && G.crossing.made().length ? 'Look at the chart, and choose a harbour' : 'Look at the chart', go: () => this.chart() };
    if (at(BED.side[0], BED.side[1], 1.15) && !(G.hull && G.hull.sink.down)) return { type: 'ship', label: 'Sleep', go: () => G.emit('rest', ID) };
    return null;
  },
  look() { if (this.asked) return; this.asked = true; this.want = 1; say('chest', G.player.pos); after(0.45, () => { this.asked = false; if (this.on && !G.player.dead && this.has(G.player)) G.Panels.open('store', { id: ID }); else this.want = 0; }); },
  chart() { const C = G.crossing; if (C && C.on && C.made().length) C.ask('Stay here', ['Open the chart', () => { C.shut(); G.openChart(); }]); else if (C && C.on && G.seachart) G.openChart(); else G.emit('note', 'A harbour you have put in at can be chosen here, once you have made one.'); },
};
G.Below = Below;
