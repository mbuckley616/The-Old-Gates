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
const WOOL = { fall: 1, keep: 0, blow: 1, stiff: 0 }, HIDE = { fall: 1.35, keep: 0.05, blow: 0.25, stiff: 0.9 }, FINE = { fall: 0.86, keep: -0.008, blow: 1.0, stiff: 0 }, SACK = { fall: 1.1, keep: 0.03, blow: 0.6, stiff: 0.35 }, FUR = { fall: 1.3, keep: 0.035, blow: 0.4, stiff: 0.5 };
export const CUT = {
  straight: () => 1,
  round: (u) => 1 - 0.3 * Math.pow(Math.abs(u * 2 - 1), 2.2),
  ragged: (u) => 1 - 0.3 * hash(Math.round(u * 18) + 3) - 0.1 * hash(Math.round(u * 9) + 40),
  split: (u) => 1 - 0.62 * Math.max(0, 1 - Math.abs(u - 0.5) / 0.2) - 0.06 * Math.pow(Math.abs(u * 2 - 1), 2),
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
  striped: { len: 0.8, hem: 'straight', cloth: WOOL, cowl: 0x6b3d22, paint: (x, y) => (frac(y / 0.2) < 0.5 ? hx(0xb98a3a) : hx(0x5a3320)) },
  /* a drover's check, a round hem between hip and knee */
  check: { len: 0.72, hem: 'round', cloth: WOOL, cowl: 0x3f5a40, paint: (x, y) => { const a = frac((x + 1) / 0.13) < 0.5, b = frac(y / 0.13) < 0.5; return hx(a && b ? 0x23331f : a || b ? 0x3f5a40 : 0x8c9272); } },
  /* a heavy grey cloak to the ankle with a wolf's fur on the shoulders */
  fur: { len: 1.22, wide: 0.22, hem: 'round', cloth: FUR, cowl: 0x5d5a55, collar: 0xb4ad9f, paint: (x, y, u, v) => mixc(hx(0x6a6763), hx(0x3c3a38), v * 0.9).multiplyScalar(grain(x * 0.4, y * 0.4, 0.1)) },
  /* fine crimson cloth, split up the back, with one great pale ring on it */
  crimson: { len: 0.95, hem: 'split', cloth: FINE, cowl: 0x8a1c1c, paint: (x, y, u, v) => { const d = Math.hypot(x, (y - 0.36) * 0.9); return d > 0.085 && d < 0.125 ? hx(0xd9c489) : v > 0.94 ? hx(0xb89a4a) : hx(0x8a1c1c); } },
  /* (the three that hold a charge) moth-grey and fine, to the ankle, its hem gone to threads */
  moth: { len: 1.22, hem: 'ragged', cloth: FINE, cowl: 0x55525c, paint: (x, y, u, v) => mixc(hx(0x77756f), hx(0x2e2d2b), Math.pow(v, 1.6)).multiplyScalar(0.92 + 0.16 * hash(Math.round(u * 18))) },
  /* pale and short, to the hip, round, a woven band above the hem */
  feather: { len: 0.56, hem: 'round', cloth: FINE, cowl: 0xcfc8b4, paint: (x, y, u, v) => (v > 0.7 && v < 0.84 ? (frac(u * 9 + (v > 0.77 ? 0.5 : 0)) < 0.5 ? hx(0x35506e) : hx(0xb5894a)) : hx(0xd6cfbb)) },
  /* black wool split up the back, an ember-red border all round it */
  ember: { len: 0.86, hem: 'split', cloth: WOOL, cowl: 0x1d1a1a, paint: (x, y, u, v, last) => (last || v > 0.9 || Math.abs(u - 0.5) > 0.44 ? hx(0xc4541c) : hx(0x1d1a1a)) },
};
export const cloakOf = (spec) => (spec && typeof spec.cloak === 'string' && CLOAKS[spec.cloak]) || null;
/* a fur collar: lumps of it laid along the shoulders behind the neck, on the chest's bone */
function collar(rig, hex) {
  const geos = [], c = new THREE.Color(hex);
  for (let i = 0; i < 9; i++) {
    const u = i / 8 * 2 - 1, g = new THREE.SphereGeometry(0.078 - 0.014 * Math.abs(u), 7, 5); g.scale(1.15, 0.7, 1.05); g.translate(u * 0.235, 0.212 - 0.075 * u * u, 0.11 - 0.1 * u * u);
    const sh = 0.75 + 0.4 * hash(i + 5), n = g.attributes.position.count, col = new Float32Array(n * 3); for (let k = 0; k < n; k++) { const d = sh * (0.85 + 0.3 * hash(i * 31 + k)); col[k * 3] = c.r * d; col[k * 3 + 1] = c.g * d; col[k * 3 + 2] = c.b * d; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); geos.push(g);
  }
  const m = new THREE.Mesh(mergeGeos(geos), lambert({ vertexColors: true, flatShading: true }, { key: 'cape' })); m.castShadow = true; for (const g of geos) g.dispose();
  rig.bones.chest.add(m); return m;
}
/* the cloak a body's look asks for, or null for a body that wears none */
export function cloakFor(rig, spec) {
  const k = cloakOf(spec); if (!k) return null;
  const cut = CUT[k.hem] || CUT.straight, cape = new Cape(rig, { length: k.len, width: k.wide || 0.205, cut, cloth: k.cloth, paint: (u, v, x, y, last) => k.paint(x, y, u, v, last) });
  if (k.collar) cape.collar = collar(rig, k.collar);
  cape.kind = spec.cloak; return cape;
}
