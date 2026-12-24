/* global THREE */
// A great tree of the Deepwood (Session 3426; backlog 4.4), after the four the hunters' lookout stands in
// (world/lookout.js): thirty to forty-five metres tall, a metre and a half to three through at the breast, the foot
// flared into buttresses with a root run out from each, moss up the foot and in patches higher, dead stubs, the first
// living limb half way up, and a crown wide enough to meet its neighbours'. One shape is three meshes, as every tree's
// is (render/flora.js): the trunk with its roots and limbs, the crown's leaf cards, and a far shape of a pole and four
// blobs. About 500 triangles of timber and 470 of leaf near to, 92 far off. The flora makes four of them and stands
// each many times, turned, scaled and tinted, so that no two beside each other are the same. Where they stand is
// world/greatwood.js. Every number is a first guess.
import { mergeGeos } from './shared.js';
import { TAU, lerp, sat, smooth, fbm } from '../core/util.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const BARK = [0x564432, 0x4e3f2e, 0x5c4a35, 0x524232], MOSS = [0x4a5a26, 0x435220, 0x56622c], LICHEN = 0x6d7252;
/* leaf colours, linear: an old wood's, darker than an oak's */
export const GREAT_LEAVES = [[0.085, 0.165, 0.04], [0.07, 0.145, 0.036], [0.105, 0.185, 0.042], [0.06, 0.125, 0.04], [0.09, 0.15, 0.034]];
/* how one is scaled where it stands, and how steep the ground may be under it */
export const GREAT = { s: [0.9, 0.18], sy: [0.97, 0.08], tilt: 0.05, steep: 0.34, flareTop: 1.1 };

/* `kit`: the flora's own makers (`tube`, `cardGeo`, `puffCards`, `blobGeo`), so that a crown is the wood's own leaf */
export function makeGreat(r, kit) {
  const H = 34 + r() * 6, R = 0.64 + r() * 0.44, top = H * 0.8, nb = 5 + Math.floor(r() * 2), N = nb * 2;
  const ph = r() * TAU, ph2 = r() * TAU, th0 = r() * TAU, lean = [(r() - 0.5) * 2.2, (r() - 0.5) * 2.2];
  const bark = new THREE.Color(BARK[Math.floor(r() * BARK.length)]), moss = new THREE.Color(MOSS[Math.floor(r() * MOSS.length)]), lichen = new THREE.Color(LICHEN);
  const hex = (c, k = 1) => new THREE.Color(c.r * k, c.g * k, c.b * k).getHex();   /* as the flora's `tube` takes a colour */
  /* the trunk's radius `h` over its foot, flared at the ground and tapering all the way up; its middle, which leans
     and wanders; and its skin, drawn out into `nb` buttresses at the foot */
  const rad = (h) => R * (1 + 0.85 * Math.exp(-Math.max(h, 0) / 1.5)) * (1 - 0.42 * Math.max(h, 0) / H);
  const ctr = (h) => { const u = Math.max(h, 0), w = Math.min(1, u / 8); return V3(lean[0] * (u / H) ** 1.5 + Math.sin(u * 0.17 + ph) * 0.24 * w, h, lean[1] * (u / H) ** 1.5 + Math.cos(u * 0.21 + ph2) * 0.24 * w); };
  const rr = (h, th) => rad(h) * (1 + 0.46 * Math.exp(-Math.max(h, 0) / 1.25) * Math.cos((th - th0) * nb / 2) ** 2 + 0.05 * Math.sin(3 * th + ph2));
  const hs = [-2.4, 0, 0.45, 1.1, 2.2, 4, 7, 11, 16, 21, 26].filter((h) => h < top - 3); hs.push(top);
  const pos = [], nor = [], col = [], idx = [];
  hs.forEach((h, i) => {
    const c = ctr(h);
    for (let j = 0; j <= N; j++) {
      const th = th0 + (j % N) / N * TAU, rad0 = rr(h, th), out = Math.max(0, (rr(h - 0.15, th) - rr(h + 0.15, th)) / 0.3), nl = Math.hypot(1, out);
      pos.push(c.x + Math.cos(th) * rad0, c.y, c.z + Math.sin(th) * rad0); nor.push(Math.cos(th) / nl, out / nl, Math.sin(th) / nl);
      /* dark at the foot; moss thickest low and on one side, and in patches to a dozen metres; lichen above */
      /* (the bark is furrowed: every other corner of the skin is darker, the whole height, and the furrows wander) */
      const n = fbm(Math.cos(th) * 1.7 + ph, h * 0.3 + Math.sin(th) * 1.7, 2, 7) * 0.5 + 0.5, fur = j % 2 ? 0.8 : 1.06, k = (0.58 + 0.42 * smooth(-1, 5, h)) * (0.86 + 0.28 * n) * (h > 0.3 ? fur : 1);
      const m = Math.max(sat(1.05 - h * 0.15) * (0.6 + 0.4 * (0.5 - 0.5 * Math.sin(th + ph))), h < 17 ? smooth(0.44, 0.62, n) * 0.8 : 0), l = h >= 9 ? smooth(0.5, 0.72, 1 - n) * 0.5 : 0;
      col.push(lerp(lerp(bark.r, lichen.r, l), moss.r, m) * k, lerp(lerp(bark.g, lichen.g, l), moss.g, m) * k, lerp(lerp(bark.b, lichen.b, l), moss.b, m) * k);
    }
    if (i) for (let j = 0; j < N; j++) { const a = (i - 1) * (N + 1) + j, b = i * (N + 1) + j; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const shaft = new THREE.BufferGeometry();
  shaft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); shaft.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); shaft.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); shaft.setIndex(idx);
  const parts = [shaft], puffs = [];
  const at = (c, a, d, y = 0) => V3(c.x + Math.cos(a) * d, c.y + y, c.z + Math.sin(a) * d);
  /* a root down each buttress but one or two, out along the ground and into it (deep, for the ground may fall away) */
  for (let k = 0; k < nb; k++) {
    if (r() < 0.2) continue;
    const th = th0 + k / nb * TAU, len = 1.7 + r() * 1.6, bend = (r() - 0.5) * 0.7, r0 = rr(0.3, th), o = V3();
    const a = at(o, th, r0 * 0.72, 0.8 + r() * 0.4), m = at(o, th + bend * 0.4, r0 + len * 0.5, -0.3), e = at(o, th + bend, r0 + len, -1.7), c = r() < 0.65 ? moss : bark, w = 0.3 + R * 0.16;
    parts.push(kit.tube(a, m, w, w * 0.56, 5, hex(c, 0.92)), kit.tube(m, e, w * 0.56, 0.07, 5, hex(c, 0.78)));
  }
  /* dead stubs below the living limbs */
  const base = H * 0.52;
  for (let i = 0; i < 3; i++) { const h = 6 + r() * (base - 9), a = r() * TAU, p = ctr(h), l = 0.8 + r() * 1.1; parts.push(kit.tube(at(p, a, rad(h) * 0.8), at(p, a, rad(h) + l, l * 0.45), 0.13, 0.03, 4, hex(bark, 0.8))); }
  /* the limbs, each kinked once, and the leaders the trunk ends in; a mass of leaf at each one's end and one along it */
  const ends = [];
  const puff = (p, pr) => puffs.push({ c: p.clone(), r: V3(pr, pr * (0.68 + r() * 0.14), pr), dense: 2.3 });
  const n = 8, a0 = r() * TAU, tip = ctr(top);
  let wide = 0;
  for (let i = 0; i < n; i++) {
    const h = lerp(base, top - 1, (i + r() * 0.6) / n), a = a0 + i * 2.4 + (r() - 0.5) * 0.6, out = (7.5 + r() * 3.5) * (1 - 0.3 * (h - base) / (top - base)), p = ctr(h);
    const m = at(p, a, out * 0.5, out * 0.14 + 0.4), e = at(p, a + 0.25, out, out * (0.3 + r() * 0.2));
    parts.push(kit.tube(p, m, rad(h) * 0.42, 0.24, 5, hex(bark, 0.86)), kit.tube(m, e, 0.24, 0.08, 4, hex(bark, 0.95)));
    puff(e, 4.4 + r() * 1.2); puff(V3(lerp(m.x, e.x, 0.3), m.y + 1.2, lerp(m.z, e.z, 0.3)), 3.4 + r() * 0.8); ends.push([e, 6.2]);
    wide = Math.max(wide, out + 4);
  }
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.1 + 1, l = 6 + r() * 2.5, e = at(tip, a, l * 0.42, l);
    parts.push(kit.tube(tip, e, rad(top) * 0.55, 0.08, 5, hex(bark, 0.95)));
    puff(e, 3.8 + r() * 0.8); puff(tip.clone().lerp(e, 0.5), 3.2 + r() * 0.6); ends.push([at(tip, a, 3.4, -2 - i), 5.4]);
  }
  puff(V3(tip.x, tip.y + 1.5, tip.z), 4.6);
  /* the leaf: big cards, so the picture on each is laid twice across it (the texture repeats), and the leaves stay leaves */
  /* and the roof: under each limb's end and about the trunk's top one great card lying nearly flat, dark, which from
     the ground closes the crown and from above is hidden by it (a canopy as a few large shapes) */
  const cards = kit.puffCards(puffs, r, 0.62), round = cards.length;
  for (const [p, sz] of ends) {
    const a = r() * TAU, tl = (r() - 0.5) * 0.3, t = V3(Math.cos(a), tl, Math.sin(a)).normalize(), b = V3(-Math.sin(a), (r() - 0.5) * 0.3, Math.cos(a)).normalize(), s = sz * (0.9 + r() * 0.3);
    cards.push({ p: V3(p.x, p.y - 1.4, p.z), t, b, n: V3(0, 1, 0), sx: s, sy: s, k: 0.5 + r() * 0.12 });
  }
  const leaf = kit.cardGeo(cards), uv = leaf.attributes.uv.array; for (let i = 0; i < uv.length; i++) uv[i] *= i < round * 8 ? 2 : 4;
  /* far off: a pole, and the crown as one mass with three about it */
  const far = [{ c: V3(tip.x, (base + top + 7) / 2 + 1, tip.z), r: V3(wide * 0.7, (top + 7 - base) * 0.46, wide * 0.7) }];
  for (let i = 0; i < 3; i++) { const a = a0 + i * TAU / 3 + 0.4, y = base + 3 + r() * 6; far.push({ c: V3(tip.x + Math.cos(a) * wide * 0.55, y, tip.z + Math.sin(a) * wide * 0.55), r: V3(wide * 0.48, 4.6, wide * 0.48) }); }
  const lo = mergeGeos([kit.tube(V3(0, -2, 0), ctr(base + 6), R * 1.45, R * 0.7, 6, hex(bark, 0.8)), ...kit.blobGeo(far, 4, 0.8)]);
  return { trunk: mergeGeos(parts), leaf, lo, rad: rad(1.5), flare: rad(0.4) * 1.16, tall: top, tex: 'great', great: true, ctr, radAt: rad, base /* its middle and its radius at a height, and where its first living limb is: for what climbs it (Session 3449) */ };
}
