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
import { yokeAt } from './figure-shape.js';
import { halfway } from './figure-lay.js';
export const yokeMaterial = () => lambert({ vertexColors: true, side: THREE.DoubleSide }, { key: 'cloak-yoke' });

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

/* the five rings of the cloak that is named for them, as they stand over the sea: rising and turning, [across, down, how wide], m */
const RINGS = [[-0.1, 0.85, 0.085], [0.09, 0.72, 0.078], [-0.06, 0.55, 0.07], [0.055, 0.395, 0.06], [0, 0.25, 0.05]];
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
  /* a shipmaster's of Aurenne: long and full, broad white and blue down its length, a gold edge (Session 3910) */
  sea: { len: 1.02, hem: 'round', cloth: FINE, cowl: 0xe0d8c4, paint: (x, y, u, v) => (v > 0.94 ? hx(0xc99a3a) : Math.abs(u - 0.5) < 0.09 || (Math.abs(u - 0.5) > 0.24 && Math.abs(u - 0.5) < 0.38) ? hx(0x2f5c88) : hx(0xe0d8c4)) },
  /* (the three that hold a charge) moth-grey and fine, to the ankle, its hem gone to threads */
  moth: { len: 1.22, hem: 'ragged', cloth: FINE, cowl: 0x55525c, paint: (x, y, u, v, last, w) => mixc(hx(0x77756f), hx(0x2e2d2b), Math.pow(v, 1.6)).multiplyScalar((0.92 + 0.16 * hash(Math.round(u * 18))) * (v > 0.8 ? 1 + 0.5 * w : 1)) },
  /* storm grey and fine, below the knee, five pale rings down the back that shine a little while it is warm (Session 3859) */
  rings: { len: 1.04, rings: RINGS, hem: 'round', cloth: FINE, cowl: 0x4b5154, paint: (x, y, u, v, last, w = 1) => (RINGS.some(([rx, ry, r]) => { const d = Math.hypot(x - rx * (0.62 + 0.38 * v), y - ry); return d < r && d > r - 0.022; }) ? mixc(hx(0x87909a), hx(0xe9dfc0), w) : v > 0.955 ? hx(0xb6ab8a) : mixc(hx(0x62686a), hx(0x33383c), v)) },
  /* pale and short, to the hip, round, a woven band above the hem */
  feather: { len: 0.56, hem: 'round', cloth: FINE, cowl: 0xcfc8b4, paint: (x, y, u, v, last, w) => (v > 0.7 && v < 0.84 ? (frac(u * 9 + (v > 0.77 ? 0.5 : 0)) < 0.5 ? mixc(hx(0x5c5f63), hx(0x35506e), w) : mixc(hx(0x8a8273), hx(0xc4923f), w)) : hx(0xd6cfbb)) },
  /* black wool split up the back, a border all round it that is dull ember red, and a very little brighter, while it holds a charge, and a dead grey-red when it is cold (the other two show theirs as quietly) */
  ember: { len: 0.86, hem: 'split', cloth: WOOL, cowl: 0x1d1a1a, paint: (x, y, u, v, last, w) => (last || v > 0.9 || Math.abs(u - 0.5) > 0.44 ? mixc(hx(0x4a3431), hx(0x8e3115), w).multiplyScalar(1 + 0.12 * w) : hx(0x1d1a1a)) },
};
const PICS = {}, _white = new THREE.Color();
/* ---- a cloak's pattern: a picture drawn in code with the canvas's own fills and paths (smooth edges), 512 by 768, one a
   kind and made the first time somebody wears it (and, for the three that show a charge, one for each of five steps of
   warmth). 2 MB each on the card with its smaller copies, so 20 MB if all ten kinds are on screen at once. His note on
   the first build, 26 Dec 2026: "the emblems/patterns on the back of some of the capes look blurry": they were coloured
   point by point on 19 by 29, then on 128 by 192.
   `g` is the canvas; u runs across (0 to 1) and v down (0 at the yoke, 1 at the hem). The cloth is narrower at the top
   than at the hem, so a shape that must look true (a ring) is laid out in metres through `X`, which undoes that. */
const PW = 512, PH = 768, TOP = 0.62;
const css = (h, m = 1) => { const c = new THREE.Color(h); if (m !== 1) c.multiplyScalar(m); return c.getStyle(); };
const mixCss = (a, b, t, m = 1) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).multiplyScalar(m).getStyle();
const ART = {
  blue: (g, T) => { T.fill(0x34485c); T.band(1 - 0.1 / T.len, 1, 0x2a3a4a); },
  sack: (g, T) => { T.fill(0x8a7a58); g.globalAlpha = 0.2; g.fillStyle = css(0x4a3f2a); for (let y = 0; y < PH; y += 7) g.fillRect(0, y, PW, 2); g.globalAlpha = 0.12; for (let x = 0; x < PW; x += 7) g.fillRect(x, 0, 2, PH); g.globalAlpha = 1; T.grain = 0.3; },
  hide: (g, T) => { T.fill(0x3c2d1e); T.band(0.93, 1, 0x6a5236); g.fillStyle = css(0x1e160e); g.fillRect(PW / 2 - 5, 0, 10, PH); T.grain = 0.14; },
  striped: (g, T) => { T.fill(0xa39274); for (const [a, b] of [[0.5, 0.56], [0.64, 0.78], [0.86, 0.9]]) T.band(a, b, 0x6d4f38); T.grain = 0.05; },
  check: (g, T) => { T.fill(0x8c9272); const cw = PW / 8, chh = 0.13 / T.len * PH; g.fillStyle = css(0x3f5a40); for (let x = 0; x < PW; x += cw) g.fillRect(x, 0, cw / 2, PH); g.fillStyle = css(0x3f5a40); for (let y = 0; y < PH; y += chh) g.fillRect(0, y, PW, chh / 2); g.fillStyle = css(0x23331f); for (let x = 0; x < PW; x += cw) for (let y = 0; y < PH; y += chh) g.fillRect(x, y, cw / 2, chh / 2); T.grain = 0.04; },
  fur: (g, T) => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, css(0x6a6763)); gr.addColorStop(1, mixCss(0x6a6763, 0x3c3a38, 0.9)); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); T.grain = 0.1; },
  sea: (g, T) => { T.fill(0xe0d8c4); g.fillStyle = css(0x2f5c88); for (const [a, b] of [[0.41, 0.59], [0.12, 0.26], [0.74, 0.88]]) g.fillRect(a * PW, 0, (b - a) * PW, PH); g.fillStyle = css(0xc99a3a); for (const u of [0.41, 0.59, 0.12, 0.26, 0.74, 0.88]) g.fillRect(u * PW - 3, 0, 6, PH); T.band(0.94, 1, 0xc99a3a); T.grain = 0.04; },
  crimson: (g, T) => { T.fill(0x8a1c1c); T.band(0.93, 1, 0xb89a4a); g.fillStyle = css(0xd9c489); g.beginPath(); for (const [r, dir] of [[0.125, 1], [0.075, -1]]) { for (let n = 0; n <= 72; n++) { const a = dir * n / 72 * Math.PI * 2, y = 0.3 + Math.sin(a) * r, x = T.X(Math.cos(a) * r, y / T.len); n ? g.lineTo(x, y / T.len * PH) : g.moveTo(x, y / T.len * PH); } g.closePath(); } g.fill('evenodd'); },
  moth: (g, T) => { const gr = g.createLinearGradient(0, 0, 0, PH); for (let n = 0; n <= 8; n++) gr.addColorStop(n / 8, mixCss(0x77756f, 0x2e2d2b, Math.pow(n / 8, 1.6))); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    for (let n = 0; n < 18; n++) { const s = hash(n) - 0.5; g.globalAlpha = Math.abs(s) * 0.3; g.fillStyle = s > 0 ? '#fff' : '#000'; g.fillRect(n * PW / 18, 0, PW / 18 + 1, PH); } g.globalAlpha = 1;
    if (T.w > 0) { const hm = g.createLinearGradient(0, PH * 0.78, 0, PH); hm.addColorStop(0, 'rgba(210,205,225,0)'); hm.addColorStop(1, 'rgba(210,205,225,' + (0.3 * T.w).toFixed(3) + ')'); g.fillStyle = hm; g.fillRect(0, PH * 0.78, PW, PH * 0.22); } },
  rings: (g, T) => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, css(0x62686a)); gr.addColorStop(1, css(0x33383c)); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); T.band(0.955, 1, 0xb6ab8a);
    for (const [rx, ry, r] of RINGS) for (const [out, inn, c, al] of [[r + 0.022, r - 0.03, mixCss(0x62686a, 0xe9dfc0, T.w), 0.22 * T.w], [r, r - 0.02, mixCss(0x87909a, 0xf4ecd2, T.w), 1], [r - 0.028, r - 0.033, mixCss(0x87909a, 0xd9b866, T.w), 0.9]]) {
      g.globalAlpha = al; g.fillStyle = c; g.beginPath(); for (const [q, dir] of [[out, 1], [inn, -1]]) { for (let n = 0; n <= 60; n++) { const a = dir * n / 60 * Math.PI * 2, y = ry + Math.sin(a) * q, x = T.X(rx + Math.cos(a) * q, ry / T.len), yy = y / T.len * PH; n ? g.lineTo(x, yy) : g.moveTo(x, yy); } g.closePath(); } g.fill('evenodd'); }
    g.globalAlpha = 1; T.grain = 0.04; },
  feather: (g, T) => { T.fill(0xd6cfbb); const a = mixCss(0x5c5f63, 0x35506e, T.w), b = mixCss(0x8a8273, 0xc4923f, T.w), y0 = 0.7 * PH, hh = 0.07 * PH, cw = PW / 9;
    for (let r = 0; r < 2; r++) for (let n = -1; n < 19; n++) { g.fillStyle = (n + 40) % 2 ? b : a; g.fillRect((n - r) * cw / 2 + r * cw / 4, y0 + r * hh, cw / 2 + 0.5, hh + 0.5); } g.fillStyle = css(0x6f6a58); g.fillRect(0, y0 - 3, PW, 3); g.fillRect(0, y0 + 2 * hh, PW, 3); },
  ember: (g, T) => { T.fill(0x1d1a1a); const c = mixCss(0x4a3431, 0x8e3115, T.w, 1 + 0.12 * T.w); g.fillStyle = c; g.fillRect(0, 0, PW * 0.06, PH); g.fillRect(PW * 0.94, 0, PW * 0.06, PH); g.fillRect(0, PH * 0.9, PW, PH * 0.1);
    g.beginPath(); g.moveTo(PW / 2, PH * 0.44); g.lineTo(PW / 2 + 22, PH); g.lineTo(PW / 2 - 22, PH); g.closePath(); g.fill(); },
};
function picture(kind, k, w) {
  const key = kind + ':' + w; if (PICS[key]) return PICS[key];
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d', { willReadFrequently: true }), F = k.flare || 1.75;
  const T = { len: k.len, w, grain: 0, fill: (h) => { g.fillStyle = css(h); g.fillRect(0, 0, PW, PH); }, band: (a, b, h) => { g.fillStyle = css(h); g.fillRect(0, a * PH, PW, (b - a) * PH); }, X: (x, v) => (0.5 + x / (TOP * (1 + (F - 1) * v))) * PW };
  (ART[kind] || ((g2, T2) => T2.fill(k.cowl || 0x555555)))(g, T);
  if (T.grain) { const im = g.getImageData(0, 0, PW, PH), d = im.data; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const s = Math.sin((x >> 1) * 127.1 + (y >> 1) * 311.7) * 43758.5453, m = 1 + T.grain * ((s - Math.floor(s)) - 0.5), o = (y * PW + x) * 4; d[o] *= m; d[o + 1] *= m; d[o + 2] *= m; } g.putImageData(im, 0, 0); }
  /* a split hem is cut out of the picture: open from half way down, closing to a point at its top */
  if (k.hem === 'split') { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(PW / 2, PH * 0.5); g.lineTo(PW / 2 + 13, PH); g.lineTo(PW / 2 - 13, PH); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 16; return (PICS[key] = tx);
}
export const cloakOf = (spec) => (spec && typeof spec.cloak === 'string' && CLOAKS[spec.cloak]) || null;
/* ---- the yoke (his word through the parent session, 26 Dec 2026: "they hang between the shoulder blades like a towel on
   a line ... A cloak goes over the shoulders and widens as it falls"). The part of a cloak that lies on the body is a
   drawn piece, not cloth: a mantle from the neck out over both shoulder caps and a hand down the upper arm, round to a
   fastening at the throat, skinned to the chest and the upper arms so it goes with an arm that is raised. The cloth
   hangs from under its back edge (`pins`), from behind one shoulder round to behind the other, and widens as it falls
   (`flare`). All of it in the body's rest space: x across, y up, the back +z. */
const NECK = [0, 1.5, 0.012], RIN = 0.074;
function yokeShape(spec, rig) {
  const pk = spec.pauldron && !spec.mantle ? (spec.pauldronK || 1) : 0, bulk = (spec.bulk || 1), made = !!(rig.person || rig.defs), mass = spec.mass || 0;   /* (`made`: a body of figure-shape.js under it. What lies on its shoulders goes where they went (`yokeAt`) and is as broad as they are; the old build of rig.js keeps the one shape; Session 4116) */
  const RX = (pk ? 0.2 + 0.09 * bulk * pk + 0.03 : 0.302) + (spec.metal ? 0.008 : 0) + (made ? Math.max(0, 0.2 * ((spec.shoulders || 1) * (spec.span || 1) - 1)) + 0.03 * mass : 0), deep = Math.max(1, bulk) * (1 + 0.12 * mass) /* (a broad one's chest came through at the throat; Session 4102) */, RB = 0.168 * (1 + 0.12 * mass), RF = 0.142 * deep, hump = pk ? 0.04 + 0.04 * pk : 0.022;
  /* a point of it: a round the neck from the front (0) by the left side to the back (PI) and on, t from the neck (0) to its edge (1) */
  const at = (a, t) => {
    const s = Math.sin(a), c = -Math.cos(a), side = s * s, R = Math.hypot(RX * s, (c > 0 ? RB : RF) * c), over = Math.max(0, Math.min(1, (t - 0.68) / 0.32)), r = RIN + (R - RIN) * (side > 0 ? Math.min(1, t / (1 - 0.32 * side)) : t);
    const drop = (0.1 + 0.06 * side) * Math.pow(t, 1.5 + 1.2 * side) + (c < 0 ? 0.02 * t * (1 - side) : 0) + 0.1 * side * over * over * (3 - 2 * over), lift = hump * side * Math.sin(Math.min(1, t * 1.25) * Math.PI) ;
    const p = [NECK[0] + s * r, NECK[1] + 0.012 - drop + lift, NECK[2] + c * r]; if (!made) return p; const q = yokeAt(p, { child: spec.child, woman: spec.woman, shoulders: spec.shoulders || 1, span: spec.span }); if (q[1] < p[1]) q[1] = p[1]; return q;   /* (up with the shoulder; where the trapezius came down it stays over it) */
  };
  /* how much of a point is the upper arm's: none by the neck, three quarters at the shoulder's point */
  const armW = (x) => { const k = Math.min(1, Math.max(0, (Math.abs(x) - 0.14) / 0.12)); return 0.75 * k * k * (3 - 2 * k); };
  return { at, armW, RX };
}
/* The cloak's own two shoulders (Session 4163). It went with the upper arm itself, and on a downswing, when the arm is thrown back and out, its edge was thrown up over the shoulder and the cloth opened behind the
   arm. `HALF` of what went with the arm goes with a bone that stands where the arm's joint is and turns half as far, as the body's own shoulder does (`half`, figure.js). They are the cloak's and go with it */
const HALF = 0.75, DOWN = new THREE.Vector3(0, -1, 0), _d = new THREE.Vector3(), _a = new THREE.Vector3(), _l = new THREE.Vector3();
function shoulder(arm, sx) {
  const b = new THREE.Bone(); b.name = 'cloak' + (sx > 0 ? 'R' : 'L');
  b.updateMatrix = function () { _d.copy(DOWN).applyQuaternion(arm.quaternion); const h = halfway(_d.x, _d.y, _d.z, sx); this.quaternion.setFromUnitVectors(DOWN, _d.fromArray(h)); this.position.copy(arm.position); this.matrix.compose(this.position, this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true; };
  arm.parent.add(b); b.updateWorldMatrix(true, false); return b;
}
function shouldered(rig) {
  const k = rig.mesh.skeleton, I = (n) => k.boneInverses[k.bones.indexOf(rig.bones[n])];
  return new THREE.Skeleton([...k.bones, shoulder(rig.bones.armR, 1), shoulder(rig.bones.armL, -1)], [...k.boneInverses, I('armR'), I('armL')]);
}
/* the sheet, hung from those shoulders and kept on the body's side of a shield that is on the arm */
class Cloak extends Cape {
  on(q, out) {
    super.on(q, out); if (!(q.w > 0) || !this.own) return out;
    const b = this.own[q.arm], ra = this.rig.rest[q.arm], a = this.rig.bones[q.arm], k = q.w * HALF; _a.set(q.p[0] - ra.x, q.p[1] - ra.y, q.p[2] - ra.z); _l.copy(_a).applyMatrix4(a.matrixWorld); _a.applyMatrix4(b.matrixWorld);
    return out.add(_a.sub(_l).multiplyScalar(k));
  }
  update(dt, t) {
    const L = this.rig.bones.foreL.children; let sh = null; for (let i = 0; i < L.length; i++) if (L[i].isMesh && /shield/.test(L[i].userData.kind || '')) sh = L[i];
    if (sh) { sh.updateWorldMatrix(false, false); const g = sh.geometry; if (!g.boundingBox) g.computeBoundingBox(); const e = sh.matrixWorld.elements, B = g.boundingBox; this.disc = { e, cy: (B.max.y + B.min.y) / 2, cz: (B.max.z + B.min.z) / 2, ry: (B.max.y - B.min.y) / 2, rz: (B.max.z - B.min.z) / 2, k: 1 / (e[0] * e[0] + e[1] * e[1] + e[2] * e[2]) }; const c = this.rig.bones.chest.matrixWorld.elements; if ((c[12] - e[12]) * e[0] + (c[13] - e[13]) * e[1] + (c[14] - e[14]) * e[2] > 0) this.disc = null;   /* (laid by on the ground, face up, it is nobody's) */ } else this.disc = null;
    super.update(dt, t);
  }
  shun(a, A, s, r0, r1) { super.shun(a, A, s, r0, r1); if (s === 12 && this.disc) this.inside(this.p, a, this.q); }
  /* a point that is in the shield, or has gone by it, is set back behind it: all the way within the rim, and less and less over a hand's breadth beyond it */
  inside(p, a, q) {
    const { e, cy, cz, ry, rz, k } = this.disc, x = p[a] - e[12], y = p[a + 1] - e[13], z = p[a + 2] - e[14], X = (x * e[0] + y * e[1] + z * e[2]) * k; if (X < -GAP || X > 0.32) return;
    const r = Math.hypot(((x * e[4] + y * e[5] + z * e[6]) * k - cy) / ry, ((x * e[8] + y * e[9] + z * e[10]) * k - cz) / rz); if (r > 1.3) return;
    const m = -(X + GAP) * (r < 1.1 ? 1 : (1.3 - r) / 0.2); p[a] += e[0] * m; p[a + 1] += e[1] * m; p[a + 2] += e[2] * m; if (q) { q[a] += e[0] * m * 0.9; q[a + 1] += e[1] * m * 0.9; q[a + 2] += e[2] * m * 0.9; }
  }
  lay() { super.lay(); if (this.disc) for (let a = this.RW * 3 * 2; a < this.rp.length; a += 3) this.inside(this.rp, a, null); }
  dispose() { super.dispose(); if (this.own) { for (const n in this.own) this.own[n].parent?.remove(this.own[n]); this.collar.skeleton.dispose(); } }
}
const GAP = 0.04;
/* what holds it shut at the throat, by the cloak: a round pin, a cord, two toggles or a knot of its own cloth */
const CLASP = { blue: 'pin', sack: 'knot', hide: 'toggles', striped: 'cord', check: 'pin', fur: 'toggles', crimson: 'pin', moth: 'cord', feather: 'cord', ember: 'pin', rings: 'pin' };
function yoke(rig, spec, k, colourAt) {
  const { at, armW } = yokeShape(spec, rig), NA = 40, NT = 7, pos = [], col = [], idx = [], si = [], sw = [], sk = shouldered(rig), B = (n) => sk.bones.indexOf(rig.bones[n]);
  const bc = B('chest'), bl = B('armL'), br = B('armR'), c = new THREE.Color();
  const put = (p, hex, w) => { pos.push(p[0], p[1], p[2]); c.set(hex); col.push(c.r, c.g, c.b); const wa = w === undefined ? armW(p[0]) : w; const N = sk.bones.length - 2; si.push(bc, p[0] < 0 ? bl : br, p[0] < 0 ? N + 1 : N, 0); sw.push(1 - wa, wa * (1 - HALF), wa * HALF, 0); return pos.length / 3 - 1; };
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
  const m = new THREE.SkinnedMesh(g, yokeMaterial()); m.bind(sk, rig.mesh.bindMatrix); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.name = 'cloak-yoke';
  (rig.mesh.parent || rig.root).add(m); return m;
}
/* the cloak a body's look asks for, or null for a body that wears none */
export function cloakFor(rig, spec) {
  const k = cloakOf(spec); if (!k) return null;
  const cut = CUT[k.hem] || CUT.straight, { at, armW } = yokeShape(spec, rig), A0 = 0.6 * Math.PI, A1 = 1.4 * Math.PI, pins = [];
  /* six columns of cloth, from behind the left shoulder round the back to behind the right, each hung just under the yoke's edge */
  for (let i = 0; i < 6; i++) { const a = A0 + (A1 - A0) * i / 5, p = at(a, 0.96); p[1] -= 0.004; pins.push({ p, w: armW(p[0]), arm: p[0] < 0 ? 'armL' : 'armR' }); }
  /* and it is sewn on under the yoke all along that edge, a finger in from it and a little below (cape.js, `lay`; Session 3701) */
  const seam = (u) => { const p = at(A0 + (A1 - A0) * u, 0.92), l = Math.hypot(p[0], p[2]) || 1; p[0] -= p[0] / l * 0.003; p[2] -= p[2] / l * 0.003; p[1] -= 0.004; return { p, w: armW(p[0]), arm: p[0] < 0 ? 'armL' : 'armR' }; };
  const heat = { w: 1 }, kind = spec.cloak;
  const pic = (w) => picture(kind, k, w);
  const paint = (u, v, x, y, last) => { return _white.setRGB(1, 1, 1).multiplyScalar(1 - 0.3 * Math.sqrt(v) * (0.5 - 0.5 * Math.cos(u * Math.PI * 2 * (k.folds || 4)))); };   /* (soft folds, in the shade: deeper toward the hem) */
  const cape = new Cloak(rig, { length: k.len, width: 0.2, girth: Math.max(1, spec.bulk || 1) - 1 + 0.3 * (spec.mass || 0), cut, cloth: k.cloth, paint, map: pic(1), pins, seam, cutout: k.hem === 'split', folds: k.folds || 4, foldD: (k.cloth && k.cloth.stiff ? 0.008 : 0.024) * Math.min(1, k.len / 0.7), flare: ((k.flare || 1.75) - 1) / 7 });
  /* the yoke is the colour the cloth has at its top, there, and the front the same */
  cape.collar = yoke(rig, spec, k, (a, t) => { const u = Math.min(1, Math.max(0, (a - A0) / (A1 - A0))), c = k.paint((u - 0.5) * 0.57, 0.004, u, 0.005, false, 1); return c.isColor ? c.clone() : hx(c); });
  { const B = cape.collar.skeleton.bones, n = B.length; cape.own = { armR: B[n - 2], armL: B[n - 1] }; }
  cape.kind = spec.cloak; cape.warmth = (w) => { w = Math.round(w * 4) / 4; if (w !== heat.w) { heat.w = w; cape.mesh.material.map = pic(w); } }; return cape;
}
