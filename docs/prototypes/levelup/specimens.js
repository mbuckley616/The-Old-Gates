// The rare specimens and the field guide's plates (the concept artist, 29 Nov 2026; backlog L8, "Rare specimens and the field guide",
// owed: "the bodies builder's nine, the look builder's plates"; OG-097, sheet H2; Michael's B on #1463). The game has the nine since
// Sessions 2157–2166 (SPEC_DEF in js/50-travel.js), drawn as a kin herb's mesh, whole when open and small when shut, and the guide is
// words only (fieldGuidePages). This kit draws each of the nine as itself, open and as its bud, in metres, in the plant kit's idiom
// (herbs.js: parts baked to one vertex-coloured mesh, darker toward the ground, a second emissive mesh for the parts that light
// themselves, never a point light; and here a third, glass, for the three that are not plants), and lays them in the approved open
// book (Michael's A on #116) three ways:
//   A, as built: fieldGuidePages' own words for the page, no picture.
//   B, a plate in ink and wash: the specimen's own mesh drawn once in a flat light, its colour washed and its edges inked from the
//      depth and the silhouette, with a 10 cm bar; an entry seen shut shows its bud; the frames still to find stay empty.
//   C, OG-097 as drawn: the plate in full colour in a vignette of its own ground and sky at its hour (dusk, a clear night, rain, snow,
//      dawn, noon, after a storm, a dry shore), the bud sketched in ink beside it, the numbered head and the study's three marks.
// specimen(key, state) -> { group, tris, draws, top, spread }, state 'open' | 'bud'. platePicture(key, state, style) -> { url, barPx,
// tris, ms }, style 'ink' | 'colour'. guideSpread(isle, level, known) -> the tome's HTML (the books kit's CSS, GUIDE_CSS).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ── the nine, with the game's own words and numbers (SPEC_DEF, SPEC_WHEN, SPEC_CAT, GUIDE_BIOME in js/50-travel.js) ──
const BIOME = { plains: 'grassland', forest: 'forest', autumn: 'the autumn woods', fen: 'fen', swamp: 'swamp', moor: 'moor', tundra: 'tundra', coast: 'coast', dunes: 'dunes', wastes: 'the wastes', wasteland: 'the wasteland' };
export const WHEN = { dusk: 'It opens at dusk.', clearNight: 'It opens at night under a clear sky.', rain: 'It opens in the rain, and for a while after.', snow: 'It opens under snow.',
  dawn: 'It opens at dawn.', noonClear: 'It opens at noon under a clear sky.', afterStorm: 'It opens after a storm.', dry: 'It opens after two dry days.' };
// the hour sign C draws for each condition (an SVG line on the kit's 24-unit grid)
const HOUR = { dusk: 'M3 16h18M7 16a5 5 0 0 1 10 0M12 7v2M5.5 10l1.4 1.4M18.5 10l-1.4 1.4', clearNight: 'M15 4a7 7 0 1 0 5 11a6 6 0 0 1-5-11zM5 5v2M4 6h2M19 19v2M18 20h2',
  rain: 'M6 11a5 5 0 0 1 10-1a3.5 3.5 0 0 1 2 7H7a3 3 0 0 1-1-6zM8 19l-1 2M12 19l-1 2M16 19l-1 2', snow: 'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M10 4l2 2l2-2M10 20l2-2l2 2',
  dawn: 'M3 17h18M7 17a5 5 0 0 1 10 0M12 12V6M9.5 8.5L12 6l2.5 2.5', noonClear: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
  afterStorm: 'M6 10a5 5 0 0 1 10-1a3.5 3.5 0 0 1 2 7H7a3 3 0 0 1-1-6zM12 16l-2 4h3l-2 3', dry: 'M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12zM9 15h6' };
const CAT = { revealing: ['Revealing', 'the brew teaches every effect of every herb in it'], steeping: ['Steeping', 'strength ×1.25'], venom: ['Venom', 'a poison coats a blade for 6 blows, not 3'],
  lasting: ['Lasting', 'a tincture’s time ×2'], clean: ['Clean', 'a harmful effect is left out, and the rest is a tincture'], steeping2: ['Steeping', 'strength ×1.4'],
  binding: ['Binding', 'herbs with nothing shared make a brew of each one’s first effect'] };
const S = (name, island, o) => ({ name, island, ...o });
export const SPECS = {
  whispercap: S('Whispercap', 'gatelands', { biomes: ['forest', 'autumn'], open: 'dusk', cat: 'revealing', price: 45, desc: 'A grey fungus of the old woods.', ground: 'litter' }),
  moonfenorchid: S('Moonfen Orchid', 'gatelands', { biomes: ['moor', 'swamp', 'fen'], water: 'wet', open: 'clearNight', cat: 'steeping', price: 70, desc: 'A pale orchid of the moor pools.', ground: 'fen' }),
  bloodreed: S('Bloodreed', 'gatelands', { biomes: ['plains', 'forest', 'autumn', 'moor', 'fen', 'swamp'], water: 'bank', open: 'rain', cat: 'venom', price: 50, desc: 'A red-stemmed reed of the river margins.', ground: 'bank' }),
  ironleaf: S('Ironleaf', 'mark', { biomes: ['tundra'], open: 'snow', cat: 'lasting', price: 55, desc: 'A dark leaf that unrolls under snow.', ground: 'snow' }),
  snowshroom: S('Snowshroom', 'mark', { biomes: ['forest'], open: 'dawn', cat: 'clean', price: 45, desc: 'A white fungus of the spruce woods.', ground: 'needles' }),
  skyshard: S('Skyshard', 'mark', { place: 'the high fells, above 60 m', open: 'afterStorm', cat: 'steeping2', price: 90, desc: 'A clear crystal of the high fells, bared by the storm’s rain.', ground: 'scree' }),
  miragebloom: S('Miragebloom', 'aurenne', { biomes: ['dunes'], open: 'noonClear', cat: 'lasting', price: 70, desc: 'A flower of the dunes that opens in the noon glare.', ground: 'dune' }),
  sunglass: S('Sunglass', 'aurenne', { biomes: ['dunes', 'wastes', 'wasteland'], open: 'afterStorm', cat: 'revealing', price: 90, desc: 'Sand fused to glass where lightning struck.', ground: 'dune' }),
  saltcrystal: S('Saltcrystal', 'aurenne', { place: 'coast sand by the sea', open: 'dry', cat: 'binding', price: 60, desc: 'Salt grown into clear cubes where the shore has dried.', ground: 'shore' }),
};
export const ISLE_NAME = { gatelands: 'the Gatelands', mark: 'the Mark', aurenne: 'Aurenne' };
export const byIsle = isl => Object.keys(SPECS).filter(k => SPECS[k].island === isl);
const cap = s => s[0].toUpperCase() + s.slice(1);
// the line the game writes for where it grows (fieldGuidePages' rare row)
export function whereLine(k) { const D = SPECS[k]; return cap(ISLE_NAME[D.island]) + ': ' + (D.place || D.biomes.map(b => BIOME[b] || b).join(', ')) + (D.water === 'bank' ? ', on river banks' : D.water ? ', by water' : '') + '.'; }
export const catLine = k => CAT[SPECS[k].cat].join(': ');
// C's short habitat, as OG-097 heads its plates (Rare • Deep Forests)
const HABITAT = { whispercap: 'Old Woods', moonfenorchid: 'Moor Pools', bloodreed: 'River Margins', ironleaf: 'Tundra, under Snow', snowshroom: 'Spruce Woods', skyshard: 'High Fells',
  miragebloom: 'Dunes', sunglass: 'Dunes and Wastes', saltcrystal: 'Shore Sand' };

// ── the kit's primitives (as herbs.js's, in metres) ──
const v2 = (x, y) => new THREE.Vector2(x, y);
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(q => v2(Math.max(1e-4, q[0]), q[1])), seg);
const ball = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
const cyl = (r0, r1, h, s = 6, hs = 1) => new THREE.CylinderGeometry(r1, r0, h, s, hs).translate(0, h / 2, 0);
function bumpy(geo, amp, freq, k) { const p = geo.attributes.position, v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.copy(v).normalize(); const b = Math.sin(n.x * freq + k) * Math.sin(n.y * freq * 1.27 + k * .7) * Math.sin(n.z * freq * .91 + k * 1.3);
    v.addScaledVector(n, amp * Math.pow(Math.abs(b), .55)); p.setXYZ(i, v.x, v.y, v.z); } return geo; }
function rng(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; }; }
// a leaf blade along +z: n rows, its width by `prof(t)`, cupped by `cup`, falling by `droop`, rolled about its midrib by `roll` (1 a tube)
function blade(len, wid, n = 6, o = {}) { const { cup = .2, droop = 0, roll = 0, rise = 0, prof = t => Math.sin(Math.PI * Math.min(1, t * 1.05 + .02)) * (1 - .25 * t), serr = 0 } = o; const pos = [], idx = []; const C = 4;
  for (let k = 0; k <= n; k++) { const t = k / n, w = wid * .5 * prof(t) * (serr ? 1 + serr * (k % 2 ? 1 : -.4) : 1), z = len * t, y = rise * t - droop * t * t;
    for (let c = 0; c <= C; c++) { const u = c / C * 2 - 1; let x = u * w, yy = y + Math.abs(u) * w * cup;
      if (roll) { const a = u * Math.PI * roll, r = w / (Math.PI * roll * .5 + 1e-4) * .5; x = Math.sin(a) * r; yy = y + (1 - Math.cos(a)) * r; }
      pos.push(x, yy, z); } }
  for (let k = 0; k < n; k++) for (let c = 0; c < C; c++) { const a = k * (C + 1) + c, b = a + C + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g; }
// a stalk bent along a curve: from the origin up y, leaning toward +z by `lean` at the top
function stalk(h, r0, r1, lean = 0, seg = 5, hs = 6) { const g = new THREE.CylinderGeometry(r1, r0, h, seg, hs); g.translate(0, h / 2, 0); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; p.setZ(i, p.getZ(i) + lean * t * t); } return g; }
const stalkTip = (h, lean) => new THREE.Vector3(0, h, lean);

class Parts {
  constructor() { this.list = []; this.layer = 'body'; }
  add(geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], col = 0xffffff) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ'));
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(...(typeof s === 'number' ? [s, s, s] : s))); this.list.push([geo, m, new THREE.Color(col), this.layer]); return this; }
  // a part already placed by a matrix
  addM(geo, m, col) { this.list.push([geo, m, new THREE.Color(col), this.layer]); return this; }
}
// bake: one geometry per layer with vertex colours shaded darker toward the ground
function bake(list) { const L = { body: [], glow: [], glass: [] }; let top = .001;
  for (const [g, m, c, layer] of list) { let gg = g.index ? g.toNonIndexed() : g.clone(); g.dispose(); if (gg.attributes.uv) gg.deleteAttribute('uv'); gg.deleteAttribute('normal'); gg.applyMatrix4(m); gg.computeVertexNormals();
    const p = gg.attributes.position; for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i)); L[layer].push([gg, c]); }
  const out = { top };
  for (const k in L) { if (!L[k].length) { out[k] = null; continue; }
    for (const [gg, c] of L[k]) { const p = gg.attributes.position, col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = k === 'body' ? .6 + .4 * Math.min(1, Math.max(0, p.getY(i) / top)) : 1; col[i * 3] = c.r * s; col[i * 3 + 1] = c.g * s; col[i * 3 + 2] = c.b * s; }
      gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    out[k] = mergeGeometries(L[k].map(x => x[0])); }
  return out; }
export const MATS = {
  body: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .78, metalness: 0 }),
  glow: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .45, metalness: 0, emissive: 0xffffff, emissiveIntensity: .9 }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .12, metalness: .15, transparent: true, opacity: .78, emissive: 0xffffff, emissiveIntensity: .12 }),
};
for (const k of ['glow', 'glass']) MATS[k].onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;'); };
// how bright the self-lit parts are: by day a hint, at the hour it opens in the dark the glow the design asks (read at 40 m)
export function glowLevel(k) { MATS.glow.emissiveIntensity = k; MATS.glass.emissiveIntensity = .12 + k * .35; }

// ── the nine builders: (P, R, open) ──
const BUILD = {
  // OG-097's #2: translucent caps that release spores; grey (SPEC_DEF) with a lilac rim that glows at dusk. 7 caps, 4–12 cm.
  whispercap(P, R, open) { const n = 7;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .6, r = i ? .025 + R() * .05 : 0, h = (open ? .045 : .02) + R() * (open ? .07 : .02), x = Math.sin(a) * r, z = Math.cos(a) * r, lean = (R() - .5) * .3;
      P.add(stalk(h, .007, .005, 0, 6, 3), [x, 0, z], [0, a, lean], 1, 0xd8d2d8);
      const cr = open ? .028 + R() * .028 : .012 + R() * .006;
      if (open) { P.add(lathe([[cr, -.002], [cr * .96, .005], [cr * .75, cr * .35], [cr * .4, cr * .52], [0, cr * .56]]), [x, h, z], [0, 0, lean], 1, 0xa8a2c4);
        P.add(lathe([[cr * .92, 0], [cr * .2, -.003], [0, -.003]], 14), [x, h - .001, z], [0, 0, lean], 1, 0x5a5070);
        P.layer = 'glow'; P.add(new THREE.TorusGeometry(cr * .95, .0025, 4, 18).rotateX(Math.PI / 2), [x, h + .002, z], [0, 0, lean], 1, 0xb8a0e8); P.layer = 'body'; }
      else P.add(ball(1, 10, 7), [x, h + cr * .6, z], [0, 0, lean], [cr, cr * 1.4, cr], 0x9e98a8); }
    if (open) { P.layer = 'glow'; for (let i = 0; i < 34; i++) { const a = R() * 6.283, r = R() * .09, y = .08 + R() * .16; P.add(ball(.0018 + R() * .0015, 4, 3), [Math.sin(a) * r, y, Math.cos(a) * r], 0, 1, 0xd8c8ff); } P.layer = 'body'; }
    for (let i = 0; i < 6; i++) { const a = R() * 6.283; P.add(blade(.05, .03, 3, { cup: .1 }), [Math.sin(a) * .06, .002, Math.cos(a) * .06], [-.05, a, 0], 1, 0x5a4428); } },
  // OG-097's #4: a pale orchid over still water; three spikes of 4–5 flowers, 0.34–0.46 m; the lip violet; it lights at night.
  moonfenorchid(P, R, open) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + R() * .4; P.add(blade(.2 + R() * .06, .05, 6, { cup: .35, rise: .06, droop: .12 }), [0, .005, 0], [0, a, 0], 1, 0x3e6030); }
    for (let s = 0; s < 3; s++) { const a = s * 2.1 + R() * .5, h = .34 + R() * .12, lean = .06 + R() * .05, M0 = new THREE.Matrix4().makeRotationY(a);
      P.addM(stalk(h, .004, .0028, lean, 5, 6), M0, 0x4a6a3a); const nf = 4 + (s % 2);
      for (let f = 0; f < nf; f++) { const t = .55 + f / nf * .45, y = h * t, z = lean * t * t, side = f % 2 ? 1 : -1;
        const base = new THREE.Matrix4().makeTranslation(side * .012, y, z); const M = M0.clone().multiply(base).multiply(new THREE.Matrix4().makeRotationY(side * .9)).multiply(new THREE.Matrix4().makeRotationX(open ? -.25 : .55));
        if (!open) { P.addM(ball(1, 8, 6).scale(.011, .024, .011).translate(0, -.016, .006), M, f > nf - 2 ? 0x9ab07a : 0xc8d0b0); continue; }
        P.layer = 'glow'; const sc = 1.55 + R() * .25;
        for (let k = 0; k < 3; k++) { const ang = k * 2.094 + 1.571; P.addM(blade(.026 * sc, .011 * sc, 4, { cup: .25, droop: .006 }), M.clone().multiply(new THREE.Matrix4().makeRotationZ(ang)).multiply(new THREE.Matrix4().makeRotationX(-1.45)), 0xe8e2f4); }
        for (const k of [-1, 1]) P.addM(blade(.024 * sc, .017 * sc, 4, { cup: .3 }), M.clone().multiply(new THREE.Matrix4().makeRotationZ(k * .75)).multiply(new THREE.Matrix4().makeRotationX(-1.4)), 0xf2eefa);
        P.addM(blade(.022 * sc, .02 * sc, 4, { cup: .9, droop: .008 }), M.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI)).multiply(new THREE.Matrix4().makeRotationX(-1.2)), 0x9a6ac8);
        P.layer = 'body'; P.addM(ball(.003, 5, 4), M.clone().multiply(new THREE.Matrix4().makeTranslation(0, .002, .004)), 0xe8c860); }
      P.addM(ball(1, 6, 5).scale(.005, .011, .005), M0.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + .006, lean)), 0x8aa070); } },
  // OG-097's #5: deep red stalks filled with a viscous sap; 14 stalks 0.7–1.1 m; in the rain the plumes open and the sap beads glow.
  bloodreed(P, R, open) { const n = 14;
    for (let i = 0; i < n; i++) { const a = R() * 6.283, r = R() * .07, h = .7 + R() * .4, lean = (R() - .3) * .16, x = Math.sin(a) * r, z = Math.cos(a) * r, M0 = new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(R() * 6.283));
      P.addM(stalk(h, .0065, .004, lean, 5, 8), M0, open ? 0x9a1418 : 0x5a2018);
      const tip = M0.clone().multiply(new THREE.Matrix4().makeTranslation(0, h, lean));
      if (open) { for (let k = 0; k < 7; k++) { const ang = k / 7 * 6.283; P.addM(blade(.14 + R() * .06, .018, 5, { cup: .2, droop: .09, roll: 0 }), tip.clone().multiply(new THREE.Matrix4().makeRotationY(ang)).multiply(new THREE.Matrix4().makeRotationX(-1.15)), 0xb02428); }
        P.layer = 'glow'; for (let k = 0; k < 4; k++) { const y = h * (.35 + R() * .5), t = y / h; P.addM(ball(.0055, 6, 5), M0.clone().multiply(new THREE.Matrix4().makeTranslation(.006, y, lean * t * t)), 0xc8101a); } P.layer = 'body'; }
      else P.addM(new THREE.ConeGeometry(.009, .12, 6).translate(0, .06, 0), tip, 0x4a1410); }
    for (let i = 0; i < 9; i++) { const a = R() * 6.283; P.add(blade(.45 + R() * .25, .018, 7, { cup: .3, rise: .4, droop: .32 }), [Math.sin(a) * .03, 0, Math.cos(a) * .03], [0, a, 0], 1, open ? 0x6a3020 : 0x4a3a20); } },
  // OG-097's #12: leaves with metallic veins; a rosette 0.4 m across; shut, each leaf rolled into a dark crozier.
  ironleaf(P, R, open) { const n = 9;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R() * .3, len = .15 + R() * .07;
      if (open) { const M = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(-.75 - R() * .3));
        P.addM(blade(len, .095, 8, { cup: .45, droop: .1, serr: .08 }), M, i % 2 ? 0x6a1c14 : 0x7a2416);
        P.layer = 'glow'; P.addM(blade(len * .92, .006, 6, { cup: 0, droop: .1 }).translate(0, .004, 0), M, 0xc87a3a);
        for (const s of [-1, 1]) for (let v = 1; v <= 3; v++) P.addM(blade(.032, .003, 2, { cup: 0 }).translate(0, .002, 0), M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, len * v / 4.2)).multiply(new THREE.Matrix4().makeRotationY(s * .9)), 0xb86a30);
        P.layer = 'body'; }
      else { const r = .022, M = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0, r)).multiply(new THREE.Matrix4().makeRotationX(.12)); const h = .045 + R() * .03;
        P.addM(cyl(.007, .006, h, 6, 2), M, 0x3a1410); P.addM(new THREE.TorusGeometry(.011, .006, 6, 10, 4.6).rotateY(Math.PI / 2).translate(0, h + .008, .004), M, 0x4a1a12); } }
    P.add(ball(.02, 8, 5), [0, 0, 0], 0, [1, .4, 1], 0x3a1a10); },
  // OG-097's #24: white caps on tall stems in the spruce litter; 5, 0.08–0.17 m; at dawn the caps spread and frost lights their gills.
  snowshroom(P, R, open) { const n = 5;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(), r = i ? .04 + R() * .05 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r, lean = (R() - .5) * .25, h = open ? .07 + R() * .1 : .02 + R() * .02;
      P.add(lathe([[.012, 0], [.016, .004], [.01, h * .5], [.009, h]], 10), [x, 0, z], [0, a, lean], 1, 0xe8e4dc);
      const cr = open ? .042 + R() * .035 : .02 + R() * .006;
      if (open) { P.add(lathe([[cr, -.004], [cr * .98, .004], [cr * .8, cr * .3], [cr * .45, cr * .42], [0, cr * .45]], 16), [x, h, z], [0, 0, lean], 1, 0xf2f4f6);
        P.layer = 'glow'; P.add(lathe([[cr * .95, -.003], [cr * .25, -.006], [0, -.006]], 16), [x, h - .001, z], [0, 0, lean], 1, 0xa8bcd8); P.layer = 'body'; }
      else P.add(ball(1, 10, 7), [x, h + cr * .3, z], [0, 0, lean], [cr, cr * .8, cr], 0xeeeeea); }
    for (let i = 0; i < 40; i++) { const a = R() * 6.283, r = R() * .14; P.add(cyl(.0008, .0008, .02, 3, 1), [Math.sin(a) * r, .002, Math.cos(a) * r], [1.5, R() * 6, 0], 1, 0x6a4a2a); } },
  // OG-097's #28: crystalline growths that hold a storm's charge; seven hexagonal prisms 0.07–0.28 m from a rock; shut, under grit.
  skyshard(P, R, open) { P.add(bumpy(ball(1, 14, 10), .25, 6, 3), [0, -.02, 0], 0, [.11, .06, .1], 0x7a7a80);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + R() * .5, tilt = i ? .25 + R() * .45 : .05, L = (i ? .08 + R() * .14 : .24) * (open ? 1 : .55), r = .012 + R() * .016, M = new THREE.Matrix4().makeTranslation(Math.sin(a) * .03 * (i ? 1 : 0), open ? .015 : -.02, Math.cos(a) * .03 * (i ? 1 : 0)).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeRotationX(tilt));
      P.layer = 'glass'; P.addM(new THREE.CylinderGeometry(r, r, L, 6).translate(0, L / 2, 0), M, open ? 0x8ac8ff : 0x7a8a98); P.addM(new THREE.ConeGeometry(r, r * 2.2, 6).translate(0, L + r * 1.1, 0), M, open ? 0xb8e0ff : 0x8a9aa8);
      if (open) { P.layer = 'glow'; P.addM(new THREE.CylinderGeometry(r * .3, r * .3, L * .85, 4).translate(0, L * .5, 0), M, 0x9ad8ff); }
      P.layer = 'body'; }
    if (!open) P.add(bumpy(ball(1, 14, 8), .3, 9, 5), [0, .0, 0], 0, [.17, .075, .15], 0x6a6258); },
  // OG-097's #14: a flower that shimmers with shifting colours; a grey rosette and one stalk 0.3 m; at noon two rings of narrow petals.
  miragebloom(P, R, open) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + R() * .3; P.add(blade(.09 + R() * .03, .035, 5, { cup: .6, rise: .03, droop: .03 }), [0, .004, 0], [0, a, 0], 1, 0x8a9a7a); }
    const h = .28 + R() * .05, lean = .03; P.add(stalk(h, .005, .0035, lean, 5, 6), [0, 0, 0], 0, 1, 0x7a8a62);
    const T = new THREE.Matrix4().makeTranslation(0, h, lean).multiply(new THREE.Matrix4().makeRotationX(.25));
    if (open) { P.layer = 'glow';
      for (const [n, len, w, tilt, r0] of [[14, .095, .016, -1.2, .006], [9, .07, .017, -.7, .004]]) for (let k = 0; k < n; k++) { const ang = k / n * 6.283 + r0 * 40, t = k / n,
          c = new THREE.Color().setHSL(.78 - .22 * Math.sin(t * 6.283 + (n > 10 ? 0 : 1.5)) * .5 - .05, .55, .7);
        P.addM(blade(len, w, 5, { cup: .35, prof: u => Math.sin(Math.PI * Math.min(1, u * .9 + .1)) * (1 - .6 * u) }), T.clone().multiply(new THREE.Matrix4().makeRotationY(ang)).multiply(new THREE.Matrix4().makeRotationX(tilt)), c); }
      P.layer = 'body'; P.addM(ball(.014, 8, 6).scale(1, .6, 1), T, 0xe8b830); for (let k = 0; k < 10; k++) { const ang = k / 10 * 6.283; P.addM(cyl(.0007, .0007, .014, 3, 1), T.clone().multiply(new THREE.Matrix4().makeRotationY(ang)).multiply(new THREE.Matrix4().makeRotationX(-.6)), 0xf0d050); } }
    else P.addM(new THREE.ConeGeometry(.009, .06, 7).translate(0, .03, 0), T, 0xb89a9a); },
  // OG-097's #29: sand fused to glass where the lightning went in; branching amber lumps 0.2 m across; shut, drifted over.
  sunglass(P, R, open) { const tw = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = bumpy(new THREE.CylinderGeometry(r * .7, r, L, 7, 4), r * .4, 11, R() * 9);
      g.translate(0, L / 2, 0); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return [g, new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1))]; };
    const pts = [[0, -.01, 0]]; for (let i = 0; i < 9; i++) { const p = pts[Math.floor(R() * pts.length)], a = R() * 6.283, l = .04 + R() * .05; pts.push([p[0] + Math.sin(a) * l, Math.max(-.01, p[1] + (R() - .1) * .04), p[2] + Math.cos(a) * l]);
      const [g, m] = tw(new THREE.Vector3(...p), new THREE.Vector3(...pts[pts.length - 1]), .016 + R() * .012); P.layer = 'glass'; P.addM(g, m, open ? (i % 3 ? 0xf0a030 : 0xe88a20) : 0xa88a58); }
    for (let i = 0; i < 6; i++) { const p = pts[1 + Math.floor(R() * (pts.length - 1))]; P.add(bumpy(ball(1, 9, 6), .3, 8, i), [p[0], p[1] + .005, p[2]], 0, .016 + R() * .012, open ? 0xffc050 : 0xb89a68); }
    if (open) { P.layer = 'glow'; for (let i = 0; i < 6; i++) { const p = pts[1 + i]; P.add(ball(.006, 5, 4), [p[0], p[1] + .008, p[2]], 0, 1, 0xffb040); } }
    P.layer = 'body'; P.add(bumpy(ball(1, 12, 8), .35, 7, 2), [0, -.03, 0], 0, [.075, .03, .075], 0xd0aa78);
    if (!open) P.add(bumpy(ball(1, 14, 8), .25, 6, 8), [.02, -.01, 0], 0, [.17, .05, .15], 0xd8b884); },
  // OG-097's #27: salt in clear cubes, hopper-faced; a crust 0.3 m across with cubes 1–5 cm; shut, a damp grey crust.
  saltcrystal(P, R, open) { P.add(new THREE.CylinderGeometry(.15, .16, .006, 18).translate(0, .003, 0), [0, 0, 0], 0, 1, open ? 0xe8e6de : 0x9a968a);
    const n = open ? 26 : 9; for (let i = 0; i < n; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * .11, s = (open ? .01 + R() * .035 : .006 + R() * .008) * (1 - r * 3), M = new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(a) * r, .006 + s * .35, Math.cos(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(R() * .6, R() * 6, R() * .6)), new THREE.Vector3(1, 1, 1));
      P.layer = 'glass'; P.addM(new THREE.BoxGeometry(s, s, s), M, open ? 0xf4f8fa : 0xa8aaa4);
      if (open && s > .02) { P.addM(new THREE.BoxGeometry(s * .7, s * .7, s * .7).translate(0, s * .42, 0), M, 0xe8f0f4); P.layer = 'glow'; P.addM(new THREE.BoxGeometry(s * .3, s * .3, s * .3), M, 0xd8e8f0); } P.layer = 'body'; } },
};

const tris = g => g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0;
export function specimen(key, state = 'open', seed = 0) {
  const D = SPECS[key]; if (!D) throw new Error('no specimen ' + key); const P = new Parts(), R = rng(key + (seed ? ':' + seed : ''));
  BUILD[key](P, R, state === 'open'); const B = bake(P.list), group = new THREE.Group(); group.name = 'spec:' + key + ':' + state; let draws = 0, t = 0;
  for (const k of ['body', 'glow', 'glass']) if (B[k]) { const m = new THREE.Mesh(B[k], MATS[k]); m.castShadow = k !== 'glow'; m.receiveShadow = true; m.userData.layer = k; group.add(m); draws++; t += tris(B[k]); }
  const bb = new THREE.Box3().setFromObject(group), sz = bb.getSize(new THREE.Vector3());
  return { key, state, name: D.name, group, tris: t, draws, top: +bb.max.y.toFixed(3), spread: +Math.max(sz.x, sz.z).toFixed(3) };
}

// ── the plates ──
// each drawn once into an opaque canvas (software GL gives back black for a cleared alpha): white ground keyed to alpha, as cards.js
function stage(W, H, clear) { const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; R.setClearColor(clear, 1); return R; }
let _R = null; const renderer = (W, H) => { if (!_R) _R = stage(W, H, 0xffffff); _R.setSize(W, H, false); return _R; };
// the framing: square-on in x, from a little above, the thing filling `fill` of the plate's height
function frame(group, W, H, fill = .82, elev = .55) { const bb = new THREE.Box3().setFromObject(group), c = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  const hh = Math.max(sz.y * (1 - elev * .4) + sz.z * elev * .5, sz.x * H / W, .05) / fill / 2, hw = hh * W / H, cam = new THREE.OrthographicCamera(-hw, hw, hh, -hh, .01, 20);
  const dir = new THREE.Vector3(0, elev, 1).normalize(); cam.position.copy(c).addScaledVector(dir, 3); cam.lookAt(c); cam.updateMatrixWorld(true); return { cam, hw, c }; }
// ink and wash: the render's colour washed toward the paper and its edges (alpha and depth steps) inked in sepia, then keyed to alpha
function inkWash(R, scene, cam, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { depthBuffer: true }); rt.depthTexture = new THREE.DepthTexture(W, H); const px = new Uint8Array(W * H * 4);
  R.setClearColor(0xffffff, 1); R.setRenderTarget(rt); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, px);
  // a second pass for depth, as a grey ramp (MeshDepthMaterial), to ink the inner edges where one part lies over another
  const dm = new THREE.MeshDepthMaterial(), keep = new Map(); scene.traverse(o => { if (o.isMesh) { keep.set(o, o.material); o.material = dm; } });
  const dz = new Uint8Array(W * H * 4), tm = R.toneMapping; R.toneMapping = THREE.NoToneMapping; R.setClearColor(0x000000, 1); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, W, H, dz); R.toneMapping = tm;
  keep.forEach((m, o) => o.material = m); R.setRenderTarget(null); rt.dispose(); R.setClearColor(0xffffff, 1);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  const at = (i, j) => ((H - 1 - j) * W + i) * 4, cov = (i, j) => { const k = at(i, j); return dz[k] > 0 ? 1 : 0; }, dep = (i, j) => dz[at(i, j)] / 255;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = at(i, j), o = (j * W + i) * 4; let r = px[k] / 255, g = px[k + 1] / 255, b = px[k + 2] / 255;
    const on = cov(i, j); if (!on) { d[o + 3] = 0; continue; }
    // the edge: any neighbour off the shape, or a step in depth
    let edge = 0; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const ii = Math.min(W - 1, Math.max(0, i + di)), jj = Math.min(H - 1, Math.max(0, j + dj)); if (!cov(ii, jj)) edge = 1; else if (Math.abs(dep(ii, jj) - dep(i, j)) > .018) edge = Math.max(edge, .75); }
    const L = .3 * r + .59 * g + .11 * b, s = .8; r = L + (r - L) * s; g = L + (g - L) * s; b = L + (b - L) * s;
    // the wash: lightened toward the paper, the shade kept in a sepia hatch of tone
    const w = .16; r = r * (1 - w) + w; g = g * (1 - w) + w * .95; b = b * (1 - w) + w * .84;
    const a = .86; if (edge) { const e = edge; r = r * (1 - e) + .23 * e; g = g * (1 - e) + .14 * e; b = b * (1 - e) + .06 * e; }
    d[o] = r * 255; d[o + 1] = g * 255; d[o + 2] = b * 255; d[o + 3] = 255 * (edge ? .95 : a); }
  x.putImageData(im, 0, 0); return c.toDataURL('image/png'); }
// the vignette's ground and sky at the hour it opens (C)
const HOURSKY = { dusk: ['#5a4a7a', '#d88a68', '#f4c890', 1.4, 0xffa878, 1.0], clearNight: ['#1a2448', '#3a4a7a', '#6a7aa0', 1.1, 0xa8b8e8, .7], rain: ['#6a727a', '#9aa2a8', '#c0c4c4', 1.4, 0xd8dee4, .9],
  snow: ['#8a98aa', '#c8d0da', '#eef2f6', 1, 0xe8f0ff, .9], dawn: ['#5a6a9a', '#e8a8a0', '#f8d8a8', .95, 0xffc8a0, .8], noonClear: ['#3a70c0', '#8ab8e8', '#f0ecdc', 1.4, 0xfff4e0, 1.2],
  afterStorm: ['#3a4a6a', '#8a9ab8', '#e8d8b0', 1.05, 0xffe8c0, .9], dry: ['#5a8ac8', '#a8c8e8', '#f4ecd8', 1.3, 0xfff0d8, 1.1] };
const GROUND = { litter: [0x7a6040, 0x5a6a38], fen: [0x4a6040, 0x3a5048], bank: [0x5a7040, 0x4a6050], snow: [0xe8eef4, 0xc8d4e0], needles: [0x7a5a3a, 0x6a4a30], scree: [0x8a8a90, 0x6a6a72],
  dune: [0xd8b080, 0xc89a68], shore: [0xd8c8a8, 0x8a9a98] };
function skyTex(stops) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, stops[0]); g.addColorStop(.6, stops[1]); g.addColorStop(1, stops[2]); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function habitat(scene, key, spread) { const D = SPECS[key], g = GROUND[D.ground], R = rng('hab:' + key), N = 64, geo = new THREE.CircleGeometry(spread * 14, N, 0, Math.PI * 2); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(g[0]), b = new THREE.Color(g[1]), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const n = Math.sin(p.getX(i) * 31) * Math.sin(p.getZ(i) * 27 + 1) * .5 + .5; t.copy(a).lerp(b, n * .7); col.set([t.r, t.g, t.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); m.position.y = -.004; m.receiveShadow = true; scene.add(m);
  // water for the orchid's pool and the reed's bank, the sea's edge for the salt
  if (D.ground === 'fen' || D.ground === 'bank' || D.ground === 'shore') { const w = new THREE.Mesh(new THREE.CircleGeometry(spread * 1.4, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: D.ground === 'shore' ? 0x5a8a98 : 0x2a3a48, roughness: .08, metalness: .3 }));
    w.position.set(-spread * .9, -.001, -spread * 1.2); scene.add(w); }
  // a few of the place's own things: stones, needles, tufts, snow lumps
  for (let i = 0; i < 9; i++) { const ang = R() * 6.283, r = spread * (.8 + R() * 1.6), s = spread * (.06 + R() * .1), kind = D.ground;
    const c = kind === 'snow' ? 0xf4f8fc : kind === 'dune' || kind === 'shore' ? 0xc8a878 : kind === 'scree' ? 0x7a7a80 : 0x5a5a4a;
    const st = new THREE.Mesh(bumpy(ball(1, 8, 6), .3, 7, i), new THREE.MeshStandardMaterial({ color: c, roughness: .9 })); st.scale.set(s * 1.3, s * .6, s); st.position.set(Math.sin(ang) * r, 0, -Math.abs(Math.cos(ang)) * r * .8); st.castShadow = st.receiveShadow = true; scene.add(st); } }
// key: the specimen, state: 'open' | 'bud', style: 'ink' (B) | 'colour' (C, in its vignette). W×H in pixels; returns the PNG and the 10 cm bar's length
const PLATES = new Map();
export function platePicture(key, state = 'open', style = 'ink', W = 480, H = 360) {
  const id = [key, state, style, W, H].join(':'); if (PLATES.has(id)) return PLATES.get(id); const t0 = performance.now();
  const R = renderer(W, H), scene = new THREE.Scene(), o = specimen(key, state), D = SPECS[key]; scene.add(o.group);
  const { cam, hw } = frame(o.group, W, H, style === 'colour' ? .6 : .84, style === 'colour' ? .22 : .5); let url;
  if (style === 'ink') { glowLevel(.15); scene.add(new THREE.HemisphereLight(0xfff6e8, 0xb8a68a, 3.0)); const k = new THREE.DirectionalLight(0xfff0d8, 2.6); k.position.set(-1, 2, 1.4); scene.add(k);
    url = inkWash(R, scene, cam, W, H); }
  else { const hs = HOURSKY[D.open]; scene.background = skyTex(hs.slice(0, 3)); scene.fog = new THREE.Fog(new THREE.Color(hs[2]), 3 + Math.max(.12, o.spread) * 1.6, 3 + Math.max(.12, o.spread) * 9); habitat(scene, key, Math.max(.12, o.spread));
    // the hour's light: its sun or moon low and warm or cold, and the self-lit parts as bright as they are at that hour
    const dark = D.open === 'clearNight' || D.open === 'dusk' || D.open === 'rain'; glowLevel(D.open === 'clearNight' ? 1.6 : dark ? 1.0 : .25);
    scene.add(new THREE.HemisphereLight(new THREE.Color(hs[1]), new THREE.Color(hs[2]).multiplyScalar(.4), hs[3]));
    const s = new THREE.DirectionalLight(hs[4], hs[5] * 2.4); s.position.set(-1.2, D.open === 'noonClear' || D.open === 'dry' ? 2.6 : .9, -1.4); s.castShadow = true; s.shadow.mapSize.set(1024, 1024);
    Object.assign(s.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: .05, far: 8 }); scene.add(s); R.shadowMap.enabled = true;
    const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(1, 1, 2); scene.add(fill);
    cam.position.y -= o.spread * .05; cam.updateMatrixWorld(true); R.setClearColor(0xffffff, 1); R.render(scene, cam);
    // the watercolour edge: the picture faded into the paper by a ragged ellipse
    const src = R.domElement, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const im = x.getImageData(0, 0, W, H), d = im.data, rr = rng('edge:' + key); const wob = []; for (let k = 0; k < 24; k++) wob.push(rr());
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i / W - .5) * 2, v = (j / H - .5) * 2, ang = Math.atan2(v, u), wb = .9 + .07 * Math.sin(ang * 5 + wob[0] * 6) + .04 * Math.sin(ang * 11 + wob[1] * 6);
      const e = Math.hypot(u, v * 1.05) / wb, a = Math.min(1, Math.max(0, (1 - e) / .16)); d[(j * W + i) * 4 + 3] = 255 * a; }
    x.putImageData(im, 0, 0); url = c.toDataURL('image/png'); }
  glowLevel(.9); R.shadowMap.enabled = false;
  const res = { url, tris: o.tris, draws: o.draws, top: o.top, spread: o.spread, barPx: .1 / (2 * hw) * W, ms: Math.round(performance.now() - t0) }; PLATES.set(id, res);
  o.group.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); return res; }

// ── the guide's spread, in the books kit (docs/prototypes/books/src.html: .tome .block .leaf .run .fol .ribbon2 .turn) ──
export const GUIDE_CSS = `
.leaf.guide{padding:40px 44px 40px 46px;font:15.5px/1.42 var(--body)}.leaf.guide.r{padding-left:58px;text-align:left}.leaf.guide.l{padding-right:58px}
.leaf.guide .gh{font:24px/1.1 var(--display);color:var(--rubric);text-align:center;margin:10px 0 2px;letter-spacing:.02em}
.leaf.guide .gsub{font:italic 15px/1.35 var(--fell);color:var(--ink-soft);text-align:center;margin:0 0 6px}
.leaf.guide .txt{white-space:pre-line;margin:0 0 14px;text-indent:0;text-align:left}
.leaf.guide .txt b{font:16px var(--display);font-weight:400;color:var(--ink)}
.ent{display:grid;grid-template-columns:var(--pw,200px) 1fr;gap:14px;margin:10px 0 12px;align-items:start;position:relative}
.ent .pl{position:relative;height:var(--ph,150px);border:1px solid rgba(90,65,40,.4);background:radial-gradient(ellipse at 50% 46%,rgba(255,250,232,.55),rgba(225,205,160,.15) 75%);box-shadow:inset 0 0 0 3px rgba(240,226,190,.5),inset 0 0 0 4px rgba(90,65,40,.25)}
.ent .pl img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.ent .pl .bar{position:absolute;left:8px;bottom:7px;height:4px;border:1px solid var(--ink-soft);border-top:0;background:linear-gradient(90deg,var(--ink-soft) 50%,transparent 50%)}
.ent .pl .bar i{position:absolute;left:0;top:-15px;font:italic 11px var(--fell);color:var(--ink-soft);white-space:nowrap}
.ent .pl .no{position:absolute;right:6px;top:3px;font:14px var(--display);color:var(--ink-faint)}
.ent .pl.empty{display:grid;place-items:center;font:italic 14px var(--fell);color:var(--ink-faint);background:repeating-linear-gradient(135deg,transparent 0 9px,rgba(90,65,40,.06) 9px 10px)}
.ent .pl.bud img{opacity:.92}
.ent .nm{font:19px/1.05 var(--display);color:var(--rubric);letter-spacing:.02em}
.ent .rar{font:12.5px var(--display);letter-spacing:.08em;color:var(--ink-soft);margin:2px 0 4px}
.ent .ds{font:italic 15px/1.3 var(--fell);color:var(--ink);margin-bottom:4px}
.ent .ln{font:14px/1.3 var(--body);color:var(--ink-soft);display:flex;gap:6px;align-items:flex-start;margin-top:2px}
.ent .ln svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--ink-soft);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;margin-top:1px}
.ent .ln.cat{color:#6a2a5a}.ent .ln.cat svg{stroke:#6a2a5a}.ent .ln.unk{color:var(--ink-faint);font-style:italic}.ent .ln.unk svg{stroke:var(--ink-faint)}
.ent .shut{font:italic 13px var(--fell);color:var(--rubric)}
.ent.c{grid-template-columns:1fr;gap:4px}.ent.c .pl{border:0;background:none;box-shadow:none}.ent.c .pl.empty{border:1px dashed rgba(90,65,40,.4)}
.ent.c .hd{display:flex;align-items:baseline;gap:8px}.ent.c .hd .n{font:18px var(--display);color:var(--ink-faint)}
.ent.c .sk{position:absolute;right:-4px;top:30px;width:92px;height:78px;opacity:.95}.ent.c .sk img{width:100%;height:100%;object-fit:contain}.ent.c .sk i{position:absolute;left:0;right:0;bottom:-10px;text-align:center;font:italic 11px var(--fell);color:var(--ink-faint)}
.ent.c .hour{position:absolute;left:8px;top:8px;width:34px;height:34px;border-radius:50%;background:rgba(240,226,190,.85);border:1px solid rgba(90,65,40,.5);display:grid;place-items:center}
.ent.c .hour svg{width:22px;height:22px;fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.cb{border-top:1px solid rgba(90,65,40,.25);border-bottom:1px solid rgba(90,65,40,.25);padding:2px 0 8px;margin-top:6px}.cb .ln{font:14.5px/1.35 var(--body);color:var(--ink-soft);display:flex;gap:6px;align-items:flex-start;margin:3px 18px}.cb .ln svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--ink-soft);stroke-width:1.5}
.ent.cc{grid-template-columns:210px 1fr;gap:12px}.ent.cc .pl{height:154px;border:0;background:none;box-shadow:none}
.ent.cc .hd{display:flex;align-items:baseline;gap:6px}.ent.cc .hd .n{font:16px var(--display);color:var(--ink-faint)}
.ent.cc .sk{position:absolute;right:-6px;bottom:-4px;width:66px;height:54px}.ent.cc .sk img{width:100%;height:100%;object-fit:contain}.ent.cc .sk i{position:absolute;left:0;right:0;bottom:-11px;text-align:center;font:italic 10.5px var(--fell);color:var(--ink-faint)}
.ent.cc .hour{position:absolute;left:2px;top:2px;width:30px;height:30px;border-radius:50%;background:rgba(240,226,190,.88);border:1px solid rgba(90,65,40,.5);display:grid;place-items:center}
.ent.cc .hour svg{width:19px;height:19px;fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.ent.cc .bar{left:10px;bottom:6px}.ent.cc .study{justify-content:flex-start;font-size:10.5px;letter-spacing:.03em;gap:4px 9px;margin-top:5px;flex-wrap:wrap}.ent.cc>div{min-width:0}.ent.cc .study i{width:9px;height:9px}
.study{display:flex;gap:14px;align-items:center;justify-content:center;font:13px var(--display);letter-spacing:.06em;color:var(--ink-soft);margin:4px 0}
.study span{display:flex;align-items:center;gap:5px}.study i{width:11px;height:11px;border-radius:50%;border:1.3px solid var(--ink-soft);display:inline-block}.study i.on{background:#6a2a5a;border-color:#6a2a5a}
.gfoot{position:absolute;left:46px;right:58px;bottom:44px;border-top:1px solid rgba(122,31,16,.3);padding-top:6px;text-align:center;font:italic 15px var(--fell);color:var(--rubric)}
`;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const I = { where: 'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 0 4a2 2 0 1 0 0-4', mortar: 'M4 11h16l-2 7a3 3 0 0 1-3 2H9a3 3 0 0 1-3-2zM14 11l5-8' };
// known: { <key>: 'picked' | 'shut' } (a key not named is an empty frame); picks: { <key>: n } for the study's marks
function entry(k, n, level, state, picks) { const D = SPECS[k], open = state === 'picked';
  if (!state) return `<div class="ent"><div class="pl empty">${n}</div><div style="text-align:left"><div class="nm" style="color:var(--ink-faint);font-size:17px">— an empty frame —</div><div class="ds" style="color:var(--ink-faint)">Not yet found.</div></div></div>`;
  const when = `<div class="ln">${svg(HOUR[D.open])}<span>${esc(WHEN[D.open])}</span></div>`, where = `<div class="ln">${svg(I.where)}<span>${esc(whereLine(k))}</span></div>`;
  const cat = open ? `<div class="ln cat">${svg(I.mortar)}<span><i>In the mortar:</i> ${esc(catLine(k))}</span></div>` : `<div class="ln unk">${svg(I.mortar)}<span>In the mortar: not yet tried</span></div>`;
  if (level === 'b') { const P = platePicture(k, open ? 'open' : 'bud', 'ink', 400, 300);
    return `<div class="ent"><div class="pl${open ? '' : ' bud'}"><img src="${P.url}"><div class="bar" style="width:${(P.barPx * 200 / 400).toFixed(1)}px"><i>10 cm</i></div><span class="no">${n}</span></div>
      <div><div class="nm">${esc(D.name)}</div><div class="rar">RARE${open ? '' : ' · <span class="shut">seen shut</span>'}</div><div class="ds">${esc(D.desc)}</div>${where}${when}${cat}</div></div>`; }
  const P = platePicture(k, open ? 'open' : 'bud', 'colour', 440, 320), Sk = platePicture(k, open ? 'bud' : 'open', 'ink', 160, 130), p = picks[k] || 0;
  return `<div class="ent cc"><div class="pl"><img src="${P.url}"><div class="hour">${svg(HOUR[D.open])}</div>${open ? `<div class="sk"><img src="${Sk.url}"><i>shut</i></div>` : ''}<div class="bar" style="width:${(P.barPx * 210 / 440).toFixed(1)}px"><i>10 cm</i></div></div>
    <div><div class="hd"><span class="n">${n}.</span><span class="nm">${esc(D.name)}</span></div><div class="rar">RARE · ${esc(HABITAT[k].toUpperCase())}${open ? '' : ' · <span class="shut">seen shut</span>'}</div>
    <div class="ds">${esc(D.desc)}</div>${where}${when}${cat}
    <div class="study"><span><i class="${p >= 1 ? 'on' : ''}"></i><i class="${p >= 2 ? 'on' : ''}"></i><i class="${p >= 3 ? 'on' : ''}"></i> OBSERVE</span><span><i class="${picks[k + ':study'] ? 'on' : ''}"></i> STUDY</span><span><i class="${picks[k + ':exp'] ? 'on' : ''}"></i> EXPERIMENT</span></div></div></div>`; }
// A: fieldGuidePages' rare page in the game's own words (the rows as it writes them, set by the books kit's layPage)
function rowA(k, state) { const D = SPECS[k]; if (!state) return '— an empty frame —';
  return D.name + ' — Rare' + (state === 'picked' ? '' : ' (seen shut)') + '\n' + whereLine(k) + '\n' + WHEN[D.open] + (state === 'picked' ? '\nIn the mortar: ' + catLine(k) : ''); }
// B's list of what to come back for: every specimen seen shut, with its place and its hour (the design's "a short list of things to come back for")
function comeBack(known) { const ks = Object.keys(SPECS).filter(k => known[k] === 'shut'); if (!ks.length) return '';
  return `<div class="cb"><div class="h2" style="text-align:center;margin:8px 0 6px">TO COME BACK FOR</div>${ks.map(k => { const D = SPECS[k]; return `<div class="ln">${svg(HOUR[D.open])}<span><b style="font:15px var(--display);font-weight:400">${esc(D.name)}</b>, ${esc(HABITAT[k].toLowerCase())}: ${esc(WHEN[D.open].replace('It opens ', 'open ').replace(/\.$/, ''))}.</span></div>`; }).join('')}</div>`; }
export function guideSpread(isle, level, known, picks = {}) {
  const ks = byIsle(isle), all = Object.keys(SPECS), seen = all.filter(k => known[k] === 'picked').length, num = k => all.indexOf(k) + 1;
  const head = `${cap(ISLE_NAME[isle])} — Rare Specimens`, run = 'A FIELD GUIDE TO THE THREE ISLANDS', sub = { gatelands: 'Old woods, moor pools and river margins keep them, each to its own hour.', mark: 'The fells, the spruce and the snow: what the Mark keeps, it keeps for the hard weather.', aurenne: 'The dunes and the dried shore: Aurenne’s three wait on the sun and the storm.' }[isle];
  let L, Rr;
  if (level === 'a') { const rows = all.map(k => rowA(k, known[k]));
    L = `<div class="leaf l guide"><div class="run">${run}</div><p class="txt" style="margin-top:14px"><b>RARE SPECIMENS</b>\n\n${esc(rows.slice(0, 5).join('\n\n'))}</p><div class="fol">vii</div></div>`;
    Rr = `<div class="leaf r guide"><div class="run">${run}</div><p class="txt" style="margin-top:14px">${esc(rows.slice(5).join('\n\n'))}</p><div class="fol">viii</div></div>`; }
  else { const E = ks.map(k => entry(k, num(k), level, known[k], picks));
    L = `<div class="leaf l guide"><div class="run">${run}</div><div class="gh">${esc(head)}</div><div class="gsub">${esc(sub)}</div>${E[0]}${E[1]}<div class="fol">vii</div></div>`;
    Rr = `<div class="leaf r guide"><div class="run">${run}</div>${E[2] + comeBack(known) + (level === 'c' ? '' : `<div class="gsub" style="margin-top:14px">Each has a gift in the mortar that is learnt by doing: pick three open, study one for an hour at a table, or grind with it once.</div>`)}<div class="gfoot">Rare specimens: ${seen} of ${all.length} found</div><div class="fol">viii</div></div>`; }
  return `<div class="tome"><div class="block"></div>${L}${Rr}<div class="dogear l"></div><div class="dogear r"></div><div class="ribbon2"></div></div>`; }
