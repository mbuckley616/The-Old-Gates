/* global THREE */
// The old lime kiln (Session 3934), in the farmland a hundred metres west of the Deepwood's road, between Hearthwick and the river.
// Michael, 28 Dec 2026 (#3471), giving the lesser gate's last room to the Warden: "the fire elemental there moves into the open
// world." This is where it went: a round stone kiln, broken open, that has been alight ever since, and forty metres of ground round it
// burnt black. The gate's own forge is cold (world/gate2.js): it is that fire. By night it is seen from the road for as long as one walks
// from the town to the river; by day it is a black patch and a dark smoke. Nothing marks it on the map. It stands on level ground laid
// for its fight (actors/ember.js, `YARD`), keeps to it, and sees no further than its edge, so that whoever stays on the road is let be.
// Beaten, it does not come back, and the kiln goes out. Its name is a draft, and every number a first guess.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Mesher, SURF } from './kit.js';
import { YARD } from '../actors/ember.js';
import { hotPatch } from './hotground.js';
import { heightAt } from './land.js';
import { rng, smooth } from '../core/util.js';

const TAU = Math.PI * 2;
/* `y`: the height its ground is laid at. `R`: how far it is dead level, and `out`: where the land is its own again. `burnt`: how far out it is
   black. `oven`: the kiln, from the middle; `from`: where one stands who comes from the road */
export const KILN = { x: 66, z: 214, y: 41.7, R: 21, out: 36, burnt: 25, half: 18, oven: [-20.4, -3.5], id: 'kiln:0', name: 'The Old Kiln', from: [166, 226], near: [92, 217] };
const K = KILN, OX = K.x + K.oven[0], OZ = K.z + K.oven[1], FACE = Math.atan2(K.oven[0], K.oven[1]);   /* the oven's mouth looks at the middle */
const off = (x, z) => Math.hypot(x - K.x, z - K.z);
/* its middle and half its width, for the one that fights on it: said as the file is read, before anyone is stood there */
YARD[K.id] = { x: K.x, z: K.z, half: K.half };
/* looking along the road's side of it */
export const kilnLook = ([x, z]) => [x, z, Math.atan2(-(K.x - x), -(K.z - z))];
export const kilnOut = () => !!(S.w && S.w.dead && S.w.dead[K.id]);

const lit = { fires: [], smokes: [], lamps: [], glow: null, was: null };
function* build(g, zone) {
  const M = new Mesher(3934), H = new Mesher(3935), R = rng('kiln'), y = K.y;
  /* the burnt ground: cinder, blackest under the fight, broken up at its edge into tongues; laid on the level, and over the land past it */
  const at = (a, r) => { const x = K.x + Math.cos(a) * r, z = K.z + Math.sin(a) * r; return [x, Math.max(y, heightAt(x, z)) + 0.035, z]; }, N = 112, RINGS = [0, 6, 12, 17, 20, 21.6, 23.2];
  /* a tongue is a smooth thing: slow waves of the way round, and none of it sharper than two metres */
  const edge = (i) => { const a = i / N * TAU; return 1 + 0.045 * Math.sin(a * 5 + 1) + 0.04 * Math.sin(a * 11 + 2.2) + 0.03 * Math.sin(a * 19); }; M.at(0, 0, 0);
  const INK = [0x2b2824, 0x282420, 0x26211d, 0x28231d, 0x31291f, 0x3d3327];
  for (let k = 0; k < RINGS.length - 1; k++) for (let i = 0; i < N; i++) {
    const a = i / N * TAU, b = (i + 1) / N * TAU, w = (n, r) => (r > 18 ? r * edge(n) : r);
    M.ink(INK[k], SURF.plain, 0.12); const p = at(a, w(i, RINGS[k])), q = at(b, w(i + 1, RINGS[k])), r = at(b, w(i + 1, RINGS[k + 1])), s = at(a, w(i, RINGS[k + 1])); if (k) M.quad(s, r, q, p); else M.quad(s, r, p, p);
  }
  for (let i = 0; i < 34; i++) { const a = R.range(0, TAU), r = R.range(22.5, 25.5), p = at(a, r); M.ink(0x2c261e, SURF.plain, 0.2).drum(p[0], p[1] - 0.13, p[2], R.range(0.6, 1.5), R.range(0.4, 1.1), 0.12, 11, true); }
  yield;
  /* cracks in it that still glow, short, and well out from where one fights */
  for (let i = 0; i < 13; i++) {
    let a = R.range(0, TAU), r = R.range(17.8, 20.5), x = K.x + Math.cos(a) * r, z = K.z + Math.sin(a) * r, h = R.range(0, TAU), w = R.range(0.02, 0.035);
    for (let n = 3 + Math.floor(R.range(0, 3)); n > 0; n--) { const l = R.range(0.1, 0.24); h += R.range(-0.9, 0.9); H.ink(0x7a1c04, SURF.ember, 0.4).box(x + Math.cos(h) * l, y + 0.045, z - Math.sin(h) * l, l * 1.05, 0.01, w, h, 1); x += Math.cos(h) * l * 2; z -= Math.sin(h) * l * 2; w *= 0.8; }
  }
  /* the kiln: a round tower of rough stone, wider at its foot, its top broken off aslant, its mouth an arch that looks at the middle */
  {
    const n = 14, r0 = 3.5, r1 = 2.75, top = (i) => 5.3 + 1.0 * Math.sin(i / n * TAU + 0.7) + (i % 3) * 0.22, D = 0.75;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + FACE, b = (i + 1) / n * TAU + FACE, mouth = i === 0 || i === n - 1, h0 = mouth ? 2.5 : -0.4, ha = top(i), hb = top(i + 1);
      /* a = 0 is local -z turned by FACE: the way a body would face */
      const P = (t, h, r) => { const q = r0 + (r1 - r0) * Math.max(0, h) / 6 - r; return [OX - Math.sin(t) * q, y + h, OZ - Math.cos(t) * q]; };
      const shade = 0.75 + 0.25 * R(), c = new THREE.Color(i % 2 ? 0x5a5249 : 0x524b43).multiplyScalar(shade).getHex();
      M.ink(c, SURF.ruin, 0.12).quad(P(a, h0, 0), P(b, h0, 0), P(b, hb, 0), P(a, ha, 0), 0.55, 0.55, 1, 1); M.ink(0x1a1512, SURF.ruin, 0.1).quad(P(b, h0, D), P(a, h0, D), P(a, ha, D), P(b, hb, D));
      M.ink(0x3a332c, SURF.ruin, 0.12).quad(P(a, ha, 0), P(b, hb, 0), P(b, hb, D), P(a, ha, D));
      if (mouth) M.ink(0x2a2420, SURF.ruin, 0.1).quad(P(b, h0, 0), P(a, h0, 0), P(a, h0, D), P(b, h0, D));
      if (i === 1) M.ink(0x2a2420, SURF.ruin, 0.1).quad(P(a, -0.4, 0), P(a, 2.5, 0), P(a, 2.5, D), P(a, -0.4, D)); if (i === n - 2) M.ink(0x2a2420, SURF.ruin, 0.1).quad(P(b, 2.5, 0), P(b, -0.4, 0), P(b, -0.4, D), P(b, 2.5, D));
      const m = (a + b) / 2, q = 3.0; if (!mouth) zone.box(OX - Math.sin(m) * q, OZ - Math.cos(m) * q, 0.78, 0.46, m, y - 1, y + Math.min(ha, hb));
    }
    /* what burns in it: a bed of coals filling its foot, the coals' light up its throat */
    H.ink(0xff6a18, SURF.ember, 0.25).drum(OX, y + 0.02, OZ, 2.72, 2.5, 0.42, 14, true); for (let i = 0; i < 18; i++) { const a = R.range(0, TAU), r = R.range(0.3, 2.2); (i % 3 ? H.ink(0xff8a30, SURF.ember, 0.3) : M.ink(0x15110f, SURF.plain, 0.2)).box(OX + Math.cos(a) * r, y + 0.45, OZ + Math.sin(a) * r, R.range(0.14, 0.3), R.range(0.08, 0.16), R.range(0.14, 0.3), R.range(0, 3), 0.7); }
    zone.floor(OX, OZ, 1.9, 1.9, FACE, y + 0.44); hotPatch(zone, { x: OX, z: OZ, r: 2.6, y: y + 0.44 });
    const fx = OX - Math.sin(FACE) * 3.6, fz = OZ - Math.cos(FACE) * 3.6; H.ink(0xff6a18, SURF.ember, 0.25).drum(fx, y - 0.02, fz, 0.95, 0.8, 0.09, 10, true); hotPatch(zone, { x: fx, z: fz, r: 0.95, y: y + 0.06 });
    /* stone that came down from it */
    for (let i = 0; i < 11; i++) { const a = FACE + Math.PI + R.range(-1.9, 1.9), r = R.range(4.2, 6.4), x = OX - Math.sin(a) * r, z = OZ - Math.cos(a) * r, s = R.range(0.3, 0.75), gy = Math.max(y, heightAt(x, z)); M.ink(0x4e473f, SURF.ruin, 0.2).box(x, gy + s * 0.4, z, s, s * 0.55, s * 0.8, R.range(0, 3), 0.8); if (s > 0.45) zone.circle(x, z, s * 0.9, gy - 1, gy + s * 0.9); }
    const f = (x, h, z, r) => lit.fires.push({ x, y: h, z, r, amber: true, zone: 'deepwood' }); f(OX, y + 0.7, OZ, 2.3); f(OX - 0.6, y + 5.4, OZ + 0.4, 1.7);
    lit.smokes.push({ x: OX, y: y + 5.8, z: OZ, k: 1.5, k0: 1.5, dark: 0.9, tall: 46, wide: 6.5, zone: 'deepwood' });
  }
  /* seen from the road: the light over its broken head, and at its mouth, as a lamp's halo is (fx/fx.js) */
    for (const [x, h, z, size] of [[OX, 7.2, OZ, 9], [OX - Math.sin(FACE) * 3.2, 1.4, OZ - Math.cos(FACE) * 3.2, 5]]) lit.lamps.push({ x, y: y + h, z, size, lit: 0.6, zone: 'deepwood' });
  yield;
  /* an orchard it stood in: what is left of the trees, black, most of them standing. None on the side the road is on */
  const trees = []; for (let i = 0; i < 15; i++) { const a = -Math.PI * 0.24 + 0.5 + (i + 0.5) / 15 * (TAU - 1.7) + R.range(-0.08, 0.08), r = R.range(22.5, 31), x = K.x + Math.cos(a) * r, z = K.z + Math.sin(a) * r; if (Math.hypot(x - OX, z - OZ) > 7) trees.push([x, z, i]); }
  for (const [x, z, i] of trees) {
    const gy = Math.max(heightAt(x, z), off(x, z) < K.R ? y : -1e9), h = R.range(2.6, 5.2), r = R.range(0.2, 0.32), ink = [0x15120f, 0x1b1713, 0x100e0c][i % 3];
    if (i % 5 === 3) { const a = R.range(0, 3); M.ink(ink, SURF.wood, 0.2).log(x, gy + r * 0.8, z, r, h * 0.5, 7, a).drum(x + Math.cos(a) * (h * 0.5 + 0.9), gy - 0.2, z - Math.sin(a) * (h * 0.5 + 0.9), r * 1.5, r, 0.75, 7, true); zone.wall(x - Math.cos(a) * h * 0.5, z + Math.sin(a) * h * 0.5, x + Math.cos(a) * h * 0.5, z - Math.sin(a) * h * 0.5, r, gy - 1, gy + r * 1.7); continue; }
    M.ink(ink, SURF.wood, 0.2).drum(x, gy - 0.3, z, r * 1.5, r, 0.8, 7, false).drum(x, gy + 0.5, z, r, r * 0.55, h - 0.5, 7, true); zone.circle(x, z, r * 1.1, gy - 1, gy + h);
    for (let b = 0; b < 4; b++) { const t = R.range(0.45, 0.95), a = R.range(0, TAU), l = R.range(0.5, 1.3) * (1.3 - t), s = 0.05 + 0.05 * (1 - t), x1 = Math.cos(a) * l, z1 = Math.sin(a) * l, y0 = gy + h * t, up = l * R.range(0.5, 1.1); M.beam ? M.beam([x, y0, z], [x + x1, y0 + up, z + z1], s) : limb(M, [x, y0, z], [x + x1 * 1.6, y0 + up * 1.4, z + z1 * 1.6], s); }
  }
  const mesh = M.mesh('deepwood:kiln'), hot = H.mesh('deepwood:kiln-fire'); hot.castShadow = false; g.add(mesh); g.add(hot); lit.glow = hot;
  return { fires: lit.fires, smokes: lit.smokes, lamps: lit.lamps };
}
/* a bare limb: a three-sided spike from `a` to `b` */
function limb(M, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = Math.hypot(d[0], d[2]) || 1, s = [-d[2] / u, 0, d[0] / u], t = [d[1] * s[2] / l, (d[2] * s[0] - d[0] * s[2]) / l, -d[1] * s[0] / l];
  const P = (k) => { const c = Math.cos(k * TAU / 3) * r, n = Math.sin(k * TAU / 3) * r; return [a[0] + s[0] * c + t[0] * n, a[1] + s[1] * c + t[1] * n, a[2] + s[2] * c + t[2] * n]; };
  for (let k = 0; k < 3; k++) M.quad(P(k), P(k + 1), b, b);
}
/* beaten, the fire that was in it is out: no flame, a thread of smoke, and the coals grey */
function sync(fell) {
  const out = fell === true || kilnOut(); if (!lit.glow || lit.was === out) return; lit.was = out;
  for (const f of [...lit.fires, ...lit.lamps]) { f.zone = out ? '' : 'deepwood'; } for (const s of lit.smokes) s.k = out ? 0.25 : s.k0; lit.glow.visible = !out;
  const Z = G.Zones && G.Zones.deepwood; if (Z && Z.hot) for (const q of Z.hot) if (Math.hypot(q.x - OX, q.z - OZ) < 5) q.out = out ? Infinity : 0;
}

/* Tell the Deepwood of it: the one call at the foot of world/deepwood.js, as the places before it */
export function limeKiln(def) {
  const raw0 = def.raw, build0 = def.build, paint0 = def.paint, forest0 = def.forest, swept0 = def.flora && def.flora.swept, town0 = def.flora && def.flora.town;
  def.raw = (x, z, far) => { const h = raw0(x, z, far); if (Math.abs(x - K.x) > K.out || Math.abs(z - K.z) > K.out) return h; const d = off(x, z); return d >= K.out ? h : K.y + (h - K.y) * smooth(K.R + 2, K.out, d); };
  def.build = function* (g, zone) { const out = yield* build0(g, zone); yield; const kiln = yield* build(g, zone); for (const k of ['fires', 'smokes', 'lamps']) out[k] = [...(out[k] || []), ...kiln[k]]; lit.was = null; sync(); return out; };
  def.paint = function* (g, T) { yield* paint0(g, T); yield; T.disc(K.x, K.z, K.burnt + 3, '#003800', 4); T.disc(K.x, K.z, K.burnt + 1, '#700000', 5); };                 /* no grass, no bush, and bare earth at the edge of the black */
  def.forest = (x, z, h) => forest0(x, z, h) * (Math.abs(x - K.x) > 42 || Math.abs(z - K.z) > 42 ? 1 : smooth(33, 40, off(x, z)));
  if (def.flora) { def.flora.swept = (x, z) => (swept0 && swept0(x, z)) || off(x, z) < 32; def.flora.town = (x, z) => (off(x, z) < 33 ? 0 : town0 ? town0(x, z) : 1e9); }
  def.names = [...(def.names || []), [K.x, K.z, 30, K.name]];
  def.foes.push({ id: K.id, kind: 'ember', zone: 'deepwood', x: K.x, z: K.z, y: K.y, yaw: -Math.PI / 2 });   /* it looks at the road */
  G.on('foes', () => sync()); G.on('death', (a) => { if (a.id === K.id) sync(true); /* (told before the world's row has it) */ });
  return def;
}
