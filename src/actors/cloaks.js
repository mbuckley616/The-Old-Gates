/* global THREE */
// Cloaks as things worn (Session 3640; his answer on #3144, 26 Dec 2026: "there should be different patterns, textures,
// lengths, etc of cloaks in the game, and you should be able to equip / unequip them"). A cloak is an item of the slot
// `cloak` (game/state.js) whose `look` is `{ cloak: '<a key of CLOAKS>' }`; a body with none in its look wears none.
// Each row here is how one is cut, painted and moves, and `cloakFor` makes it for a body. They are told apart from
// behind, at the distance the game is played from: by length, by the cut of the hem, by pattern and by how the stuff hangs.
//   len     metres from the shoulders (0.34 a shoulder cape, 0.56 the hip, 0.78 the knee, 1.1 the ankle)
//   hem     'straight', 'round', 'ragged' or 'split'
//   paint   the colour at a place on it: (x, y, u, v, last) with x across and y down in metres, u and v 0 to 1
//   cloth   how it moves (actors/cape.js): fall, keep, blow, stiff
//   collar  the colour of a fur collar laid on the shoulders, if it has one
//   cowl    the colour of the roll of cloth at the neck on the new body (actors/figure.js)
import { Cape } from './cape.js';
import { lambert, mergeGeos } from '../render/shared.js';

const hx = (h) => new THREE.Color(h), mixc = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const frac = (v) => v - Math.floor(v), hash = (n) => frac(Math.sin(n * 127.1 + 31.7) * 43758.5453);
const grain = (x, y, k = 1) => 1 + k * (hash(Math.round(x * 90) * 7 + Math.round(y * 90) * 13) - 0.5);
const WOOL = { fall: 1, keep: 0, blow: 0.35, stiff: 0 }, HIDE = { fall: 1.35, keep: 0.05, blow: 0.25, stiff: 0.9 }, FINE = { fall: 0.86, keep: -0.008, blow: 0.7, stiff: 0 }, SACK = { fall: 1.1, keep: 0.03, blow: 0.6, stiff: 0.35 }, FUR = { fall: 1.3, keep: 0.035, blow: 0.4, stiff: 0.5 };
export const CUT = {
  straight: () => 1,
  round: (u) => 1 - 0.3 * Math.pow(Math.abs(u * 2 - 1), 2.2),
  ragged: (u) => 1 - 0.3 * hash(Math.round(u * 18) + 3) - 0.1 * hash(Math.round(u * 9) + 40),
  split: (u) => 1 - 0.05 * Math.pow(Math.abs(u * 2 - 1), 2),
};
/* a plain cloth with a band of another colour along the hem, `deep` metres of it */
const hemmed = (body, band, deep, len) => { const a = hx(body), b = hx(band); return (x, y) => (y > len - deep ? b : a); };

export const CLOAKS = {
  /* the cloak every character wore before cloaks were things: knee length, a straight hem a shade darker */
  blue: { len: 0.78, hem: 'straight', cloth: WOOL, cowl: 0x34485c, paint: hemmed(0x34485c, 0x2a3a4a, 0.1, 0.78) },
  /* a shoulder cape of sacking: short, torn, the weave showing */
  sack: { len: 0.36, hem: 'ragged', cloth: SACK, cowl: 0x8a7a58, paint: (x, y) => hx(0x8a7a58).multiplyScalar(grain(x, y, 0.34) * (0.9 + 0.1 * Math.sin(y * 150))) },
  /* oiled hide to the hip: stiff, dark, a seam down the back and a pale edge where the oil has worn */
  hide: { len: 0.58, hem: 'straight', cloth: HIDE, cowl: 0x3c2d1e, paint: (x, y, u, v) => (Math.abs(x) < 0.012 ? hx(0x1e160e) : v > 0.93 ? hx(0x6a5236) : hx(0x3c2d1e).multiplyScalar(grain(x * 0.3, y * 0.3, 0.16))) },
  /* striped wool to the knee: broad bands of ochre and brown across it */
  striped: { len: 0.8, hem: 'straight', cloth: WOOL, cowl: 0xa39274, paint: (x, y, u, v) => hx((v > 0.5 && v < 0.56) || (v > 0.64 && v < 0.78) || (v > 0.86 && v < 0.9) ? 0x6d4f38 : 0xa39274).multiplyScalar(grain(x, y, 0.06)) },
  /* a drover's check, a round hem between hip and knee */
  check: { len: 0.72, hem: 'round', cloth: WOOL, cowl: 0x3f5a40, paint: (x, y) => { const a = frac((x + 1) / 0.13) < 0.5, b = frac(y / 0.13) < 0.5; return hx(a && b ? 0x23331f : a || b ? 0x3f5a40 : 0x8c9272); } },
  /* a heavy grey cloak to the ankle with a wolf's fur on the shoulders */
  fur: { len: 1.22, wide: 0.22, hem: 'round', cloth: FUR, cowl: 0x5d5a55, collar: 0x9d968a, paint: (x, y, u, v) => mixc(hx(0x6a6763), hx(0x3c3a38), v * 0.9).multiplyScalar(grain(x * 0.4, y * 0.4, 0.1)) },
  /* fine crimson cloth, split up the back, with one great pale ring on it */
  crimson: { len: 0.95, hem: 'split', cloth: FINE, cowl: 0x8a1c1c, paint: (x, y, u, v) => { const d = Math.hypot((u - 0.5) * 0.8, y - 0.29); return d > 0.07 && d < 0.14 ? hx(0xd9c489) : v > 0.93 ? hx(0xb89a4a) : hx(0x8a1c1c); } },
  /* (the three that hold a charge) moth-grey and fine, to the ankle, its hem gone to threads */
  moth: { len: 1.22, hem: 'ragged', cloth: FINE, cowl: 0x55525c, paint: (x, y, u, v, last, w) => mixc(hx(0x77756f), hx(0x2e2d2b), Math.pow(v, 1.6)).multiplyScalar((0.92 + 0.16 * hash(Math.round(u * 18))) * (v > 0.8 ? 1 + 0.5 * w : 1)) },
  /* pale and short, to the hip, round, a woven band above the hem */
  feather: { len: 0.56, hem: 'round', cloth: FINE, cowl: 0xcfc8b4, paint: (x, y, u, v, last, w) => (v > 0.7 && v < 0.84 ? (frac(u * 9 + (v > 0.77 ? 0.5 : 0)) < 0.5 ? mixc(hx(0x5c5f63), hx(0x35506e), w) : mixc(hx(0x8a8273), hx(0xc4923f), w)) : hx(0xd6cfbb)) },
  /* black wool split up the back, a border all round it that is dull ember red, and a very little brighter, while it holds a charge, and a dead grey-red when it is cold (the other two show theirs as quietly) */
  ember: { len: 0.86, hem: 'split', cloth: WOOL, cowl: 0x1d1a1a, paint: (x, y, u, v, last, w) => (last || v > 0.9 || Math.abs(u - 0.5) > 0.44 ? mixc(hx(0x4a3431), hx(0x8e3115), w).multiplyScalar(1 + 0.12 * w) : hx(0x1d1a1a)) },
};
const PICS = {}, _white = new THREE.Color();
export const cloakOf = (spec) => (spec && typeof spec.cloak === 'string' && CLOAKS[spec.cloak]) || null;
/* ---- the yoke (his word through the parent session, 26 Dec 2026: "they hang between the shoulder blades like a towel on
   a line ... A cloak goes over the shoulders and widens as it falls"). The part of a cloak that lies on the body is a
   drawn piece, not cloth: a mantle from the neck out over both shoulder caps and a hand down the upper arm, round to a
   fastening at the throat, skinned to the chest and the upper arms so it goes with an arm that is raised. The cloth
   hangs from under its back edge (`pins`), from behind one shoulder round to behind the other, and widens as it falls
   (`flare`). All of it in the body's rest space: x across, y up, the back +z. */
const NECK = [0, 1.5, 0.012], RIN = 0.074;
function yokeShape(spec) {
  const pk = spec.pauldron && !spec.mantle ? (spec.pauldronK || 1) : 0, bulk = (spec.bulk || 1);
  const RX = (pk ? 0.2 + 0.09 * bulk * pk + 0.03 : 0.302) + (spec.metal ? 0.008 : 0), RB = 0.168, RF = 0.142, hump = pk ? 0.04 + 0.04 * pk : 0.022;
  /* a point of it: a round the neck from the front (0) by the left side to the back (PI) and on, t from the neck (0) to its edge (1) */
  const at = (a, t) => {
    const s = Math.sin(a), c = -Math.cos(a), side = s * s, R = Math.hypot(RX * s, (c > 0 ? RB : RF) * c), over = Math.max(0, Math.min(1, (t - 0.68) / 0.32)), r = RIN + (R - RIN) * (side > 0 ? Math.min(1, t / (1 - 0.32 * side)) : t);
    const drop = (0.1 + 0.06 * side) * Math.pow(t, 1.5 + 1.2 * side) + (c < 0 ? 0.02 * t * (1 - side) : 0) + 0.1 * side * over * over * (3 - 2 * over), lift = hump * side * Math.sin(Math.min(1, t * 1.25) * Math.PI) ;
    return [NECK[0] + s * r, NECK[1] + 0.012 - drop + lift, NECK[2] + c * r];
  };
  /* how much of a point is the upper arm's: none by the neck, three quarters at the shoulder's point */
  const armW = (x) => { const k = Math.min(1, Math.max(0, (Math.abs(x) - 0.14) / 0.12)); return 0.75 * k * k * (3 - 2 * k); };
  return { at, armW, RX };
}
/* what holds it shut at the throat, by the cloak: a round pin, a cord, two toggles or a knot of its own cloth */
const CLASP = { blue: 'pin', sack: 'knot', hide: 'toggles', striped: 'cord', check: 'pin', fur: 'toggles', crimson: 'pin', moth: 'cord', feather: 'cord', ember: 'pin' };
function yoke(rig, spec, k, colourAt) {
  const { at, armW } = yokeShape(spec), NA = 40, NT = 7, pos = [], col = [], idx = [], si = [], sw = [], sk = rig.mesh.skeleton, B = (n) => sk.bones.indexOf(rig.bones[n]);
  const bc = B('chest'), bl = B('armL'), br = B('armR'), c = new THREE.Color();
  const put = (p, hex, w) => { pos.push(p[0], p[1], p[2]); c.set(hex); col.push(c.r, c.g, c.b); const wa = w === undefined ? armW(p[0]) : w; si.push(bc, p[0] < 0 ? bl : br, 0, 0); sw.push(1 - wa, wa, 0, 0); return pos.length / 3 - 1; };
  for (let j = 0; j <= NT; j++) for (let i = 0; i <= NA; i++) {
    const a = i / NA * Math.PI * 2, t = j / NT, p = at(a, t), shade = (0.86 + 0.14 * Math.cos(a * 9 + 1) * t) * (j === NT && Math.cos(a) > 0.2 ? 0.8 : 1) * (0.9 + 0.1 * t);
    c.copy(colourAt(a, t)).multiplyScalar(shade); put(p, c.getHex());
    if (j < NT && i < NA) { const q = j * (NA + 1) + i; idx.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); }
  }
  /* small solid things on it, of the chest's: boxes turned a little, each a few triangles */
  const box = (p, h, hex, turn = 0) => { const cs = Math.cos(turn), sn = Math.sin(turn), v = []; for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) { const X = x * h[0] * cs - y * h[1] * sn, Y = x * h[0] * sn + y * h[1] * cs; v.push(put([p[0] + X, p[1] + Y, p[2] + z * h[2]], hex, 0)); }
    for (const f of [[0, 2, 1, 1, 2, 3], [4, 5, 6, 5, 7, 6], [0, 1, 4, 1, 5, 4], [2, 6, 3, 3, 6, 7], [0, 4, 2, 2, 4, 6], [1, 3, 5, 3, 7, 5]]) idx.push(...f.map((q) => v[q])); };
  const f0 = at(0, 1), kind = CLASP[spec.cloak] || 'pin', metal = 0xb09a5a;
  if (kind === 'pin') { box([0, f0[1] + 0.012, f0[2] - 0.012], [0.026, 0.026, 0.008], metal, Math.PI / 4); box([0, f0[1] + 0.012, f0[2] - 0.02], [0.034, 0.005, 0.004], 0x6d6040, 0.5); }
  else if (kind === 'toggles') { for (const y of [0.03, -0.012]) { box([0, f0[1] + y, f0[2] - 0.012], [0.03, 0.008, 0.008], 0x2a1d12); box([0, f0[1] + y, f0[2] - 0.018], [0.007, 0.016, 0.007], 0xc9b48a); } }
  else if (kind === 'cord') { box([0, f0[1] + 0.015, f0[2] - 0.012], [0.014, 0.012, 0.008], 0x9a8556); for (const s of [-1, 1]) box([s * 0.014, f0[1] - 0.045, f0[2] - 0.012], [0.005, 0.05, 0.005], 0x9a8556, s * 0.16); }
  else { box([0, f0[1] + 0.012, f0[2] - 0.014], [0.03, 0.022, 0.014], colourAt(0, 1).getHex(), 0.3); for (const s of [-1, 1]) box([s * 0.026, f0[1] - 0.03, f0[2] - 0.012], [0.012, 0.03, 0.006], colourAt(0, 0.6).getHex(), s * 0.3); }
  /* a fur collar: lumps of it along the shoulders and round behind the neck */
  if (k.collar) { const NS = 30, NR = 7, first = pos.length / 3; for (let i = 0; i <= NS; i++) { const a = (0.12 + 1.76 * i / NS) * Math.PI, m = at(a, 0.5), end = Math.min(1, Math.min(i, NS - i) / 3), R = (0.05 + 0.012 * hash(i * 3 + 1)) * (0.45 + 0.55 * end), s = Math.sin(a), cz = -Math.cos(a);
      for (let q = 0; q < NR; q++) { const b = q / NR * Math.PI * 2, out = Math.cos(b) * R, up = Math.sin(b) * R * 0.72 + 0.03; c.set(k.collar).multiplyScalar((0.62 + 0.3 * Math.sin(b) + 0.22 * hash(i * 7 + q * 3)) * (hash(i * 5 + q) > 0.8 ? 0.7 : 1)); put([m[0] + s * out, m[1] + up, m[2] + cz * out], c.getHex());
        if (i < NS) { const A = first + i * NR + q, Bq = first + i * NR + (q + 1) % NR; idx.push(A, A + NR, Bq, Bq, A + NR, Bq + NR); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.SkinnedMesh(g, lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cloak-yoke' })); m.bind(sk, rig.mesh.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.name = 'cloak-yoke';
  (rig.mesh.parent || rig.root).add(m); return m;
}
/* the cloak a body's look asks for, or null for a body that wears none */
export function cloakFor(rig, spec) {
  const k = cloakOf(spec); if (!k) return null;
  const cut = CUT[k.hem] || CUT.straight, { at, armW } = yokeShape(spec), A0 = 0.6 * Math.PI, A1 = 1.4 * Math.PI, pins = [];
  /* six columns of cloth, from behind the left shoulder round the back to behind the right, each hung just under the yoke's edge */
  for (let i = 0; i < 6; i++) { const a = A0 + (A1 - A0) * i / 5, p = at(a, 0.96); p[1] -= 0.004; pins.push({ p, w: armW(p[0]), arm: p[0] < 0 ? 'armL' : 'armR' }); }
  const heat = { w: 1 }, kind = spec.cloak;
  /* its pattern is a small picture drawn in code, one a kind (and one a step of warmth for the three that show a
     charge), shared by everyone who wears it: point by point on 19 by 29 a ring was a torn blob */
  const pic = (w) => { const key = kind + ':' + w; if (PICS[key]) return PICS[key]; const PW = 128, PH = 192, cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const x2 = cv.getContext('2d'), im = x2.createImageData(PW, PH), c = new THREE.Color();
    for (let py = 0; py < PH; py++) for (let px = 0; px < PW; px++) { const u = (px + 0.5) / PW, v = (py + 0.5) / PH, got = k.paint((u - 0.5) * 0.6, v * k.len, u, v, false, w); c.copy(got.isColor ? got : hx(got)).convertLinearToSRGB(); const o = (py * PW + px) * 4; im.data[o] = Math.min(255, c.r * 255); im.data[o + 1] = Math.min(255, c.g * 255); im.data[o + 2] = Math.min(255, c.b * 255); im.data[o + 3] = 255; }
    x2.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = true; tx.anisotropy = 4; return (PICS[key] = tx); };
  const paint = (u, v, x, y, last) => { return _white.setRGB(1, 1, 1).multiplyScalar(1 - 0.3 * Math.sqrt(v) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2 * (k.folds || 4)))); };   /* (soft folds, in the shade: deeper toward the hem) */
  const cape = new Cape(rig, { length: k.len, width: 0.2, cut, cloth: k.cloth, paint, map: pic(1), pins, slit: k.hem === 'split' ? 0.5 : 0, folds: k.folds || 4, foldD: (k.cloth && k.cloth.stiff ? 0.008 : 0.024) * Math.min(1, k.len / 0.7), flare: ((k.flare || 1.75) - 1) / 7 });
  /* the yoke is the colour the cloth has at its top, there, and the front the same */
  cape.collar = yoke(rig, spec, k, (a, t) => { const u = Math.min(1, Math.max(0, (a - A0) / (A1 - A0))), c = k.paint((u - 0.5) * 0.57, 0.004, u, 0.005, false, 1); return c.isColor ? c.clone() : hx(c); });
  cape.kind = spec.cloak; cape.warmth = (w) => { w = Math.round(w * 8) / 8; if (w !== heat.w) { heat.w = w; cape.mesh.material.map = pic(w); } }; return cape;
}
