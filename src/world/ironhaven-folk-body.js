/* global THREE */
/* Ironhaven's townsfolk, their bodies (Session 3566): what each trade looks like, what is worn over the game's own figure
   (hats, caps, shawls, long aprons: made on the same bones and laid into the same mesh, so that a person dressed is still one
   draw), what is carried, and the far figure that stands for all of them beyond forty metres or so.
   People are `person` (actors/people.js) and nothing else: when everyone's body is changed there, these change with it.
   The dress is the north's: grey, brown, rust, undyed wool. The Crown's crimson is on nobody here */
import { Builder, HUMAN_BONES } from '../actors/rig.js';
import { person } from '../actors/people.js';   /* which body a person has (Session 3610); what is worn here goes onto either (Session 3612) */
import { kidOf, kidSize, kidTall, wideOf } from '../actors/figure-child.js';
import { lambert, RIM } from '../render/shared.js';
import { SHW, massed, yoked } from '../actors/figure-shape.js';
import { rng, smooth } from '../core/util.js';

const SKIN = [0xc9966f, 0xb88660, 0xd0a482, 0xa8784f, 0xc49470, 0xbf8f6e], HAIR = [0x2a1c14, 0x4a3220, 0x6a4a2c, 0x3a2a1a, 0x7a5434, 0x1e1712, 0x84542e], FAIR = [0x7a5434, 0x9a7444, 0x6a4a2c, 0xa8824c, 0x84542e, 0x5a3c26] /* (children's hair) */;
const WOOL = [0x5c554a, 0x6b5a44, 0x4d5150, 0x6e4a34, 0x574536, 0x70654f, 0x47505a, 0x54484a], LINEN = [0x9a8f7a, 0xa89c84, 0x8c826e, 0xb4a890], HOSE = [0x3a3228, 0x2e2b28, 0x453a2c, 0x35363a], RUST = [0x7a4630, 0x864f33, 0x6e4434];
const LEATHER = 0x3a2a1a, UNDYED = 0xb9ae96;
const NATURAL = [0xc4b99f, 0xb4a890, 0x9a8f7a, 0x8a7a62, 0xa89878], COIFS = [0xd9d3c2, 0xc6bca4, UNDYED, 0xa89c84, 0x8f9a8a, 0xb09a7c], KERCHIEFS = [0x864f33, 0x55504c, 0x6b5a44, 0x47505a, 0xa89c84];   /* (the new body's: sleeves' linen, coifs, kerchiefs) */
/* `wear`: cap (a soft felt one), coif (a linen cap that ties), kerchief, straw (a wide straw hat), felt (a brimmed one), hood; shawl; bib
   (a long apron), smock */
const W = (o) => ({ woman: true, dress: true, skirt: 'long', hairStyle: 'bun', bulk: 0.95, shoulders: 0.9, h: 0.955, ...o }), M = (o) => ({ skirt: 'tunic', hairStyle: 'short', ...o });
export const LOOKS = {
  trader: M({ tunic: 0x6e4a34, wear: { felt: 0x3e342a, bib: 0x8a7f69 }, beard: true, bulk: 1.16 }), trader2: M({ tunic: 0x4d5150, wear: { cap: 0x6e4434, bib: 0x6b5a44 }, bulk: 1.05 }), trader3: M({ tunic: 0x70654f, wear: { straw: 0xa88f58, scarf: 0x7a4630 }, beard: true }),
  trader4: M({ tunic: 0x47505a, wear: { cap: 0x3a3630, bib: 0xa89c84 }, bulk: 1.1 }), trader5: M({ tunic: 0x574536, wear: { hood: 0x4a4036 } }), baker: M({ tunic: 0xa89c84, wear: { cap: UNDYED, bib: 0xc4b99f }, bulk: 1.22, bald: true }),
  goodwife: W({ tunic: 0x6e4a34, wear: { coif: 0xc6bca4, bib: 0xb4a890 }, bulk: 1.04 }), goodwife2: W({ tunic: 0x4d5150, wear: { kerchief: 0x864f33, shawl: 0x6b5a44 } }), goodwife3: W({ tunic: 0x54484a, wear: { coif: 0xb9ae96, bib: 0x9a8f7a }, bulk: 1.0 }),
  woman: W({ tunic: 0x5c554a, wear: { kerchief: 0xa89c84, bib: 0x6b5a44 } }), woman2: W({ tunic: 0x7a4630, wear: { shawl: 0x5c554a }, hairStyle: 'tail' }), woman3: W({ tunic: 0x47505a, wear: { straw: 0xa88f58, bib: 0xb4a890 } }),
  oldwoman: W({ tunic: 0x4a4540, grey: true, old: true, wear: { coif: 0xb9ae96, shawl: 0x57504a } }), oldwoman2: W({ tunic: 0x57504a, grey: true, old: true, wear: { kerchief: 0x55504c, shawl: 0x6b5a44 } }),
  oldman: M({ tunic: 0x57504a, grey: true, old: true, beard: true, full: true, wear: { felt: 0x4a4036 } }), oldman2: M({ tunic: 0x6b5a44, grey: true, old: true, beard: true, full: true, wear: { cap: 0x47505a } }),
  man: M({ tunic: 0x5c554a, wear: { cap: 0x574536 } }), man2: M({ tunic: 0x6e4a34, beard: true }), townsman: M({ tunic: 0x47505a, wear: { felt: 0x2e2b28, scarf: 0x8c826e }, beard: true }), townsman2: M({ tunic: 0x574536, wear: { hood: 0x57504a } }),
  porter: M({ tunic: 0x8c826e, wear: { hood: 0x6e4434 }, bulk: 1.1 }), porter2: M({ tunic: 0x6b5a44, wear: { cap: 0x4a4540 }, bulk: 1.08, beard: true }),
  docker: M({ tunic: 0x47505a, wear: { cap: 0x864f33 }, bulk: 1.14, beard: true }), docker2: M({ tunic: 0x8c826e, wear: { scarf: 0x47505a }, bulk: 1.1 }), docker3: M({ tunic: 0x4a4036, wear: { cap: 0x3a3630 }, bulk: 1.12, bald: true, beard: true }), docker4: M({ tunic: 0x57504a, wear: { hood: 0x47505a }, bulk: 1.04 }),
  smith: M({ tunic: 0x57504a, wear: { bib: 0x33261a }, bulk: 1.2, shoulders: 1.08, beard: true, bare: true }), smith2: M({ tunic: 0x6b5a44, wear: { bib: 0x3a2c1e, cap: 0x2e2b28 }, bulk: 1.16, shoulders: 1.08, bare: true }), smith3: M({ tunic: 0x4a4540, wear: { bib: 0x2e2218 }, bulk: 1.14, shoulders: 1.06, bald: true, bare: true, beard: true }),
  collier: M({ tunic: 0x35332f, wear: { cap: 0x26241f }, soot: true }), collier2: M({ tunic: 0x5e3f2e, wear: { hood: 0x3a3630 }, soot: true }), founder: M({ tunic: 0x4a4036, wear: { bib: 0x33261a, felt: 0x33302b }, bulk: 1.12, beard: true }), founder2: M({ tunic: 0x574536, wear: { cap: 0x57504a }, bulk: 1.1 }),
  scholar: M({ robe: true, tunic: 0x3a4048, wear: { shawl: 0x2c3138, cap: 0x2c3138 }, grey: true, beard: true, full: true }), scholar2: M({ robe: true, tunic: 0x43403a, wear: { hood: 0x35332f } }), clerk: M({ robe: true, tunic: 0x57504a, wear: { cap: 0x2e2b28, scarf: UNDYED } }), clerk2: M({ robe: true, tunic: 0x4a4540, wear: { cap: 0x3a3630 }, beard: true }),
  brother: M({ robe: true, tunic: 0x6b6152, wear: { hood: 0x5c5346 }, bald: true }), widow: W({ tunic: 0x2e2d2f, grey: true, wear: { kerchief: 0x35343a, shawl: 0x2a2a2e } }),
  gardener: M({ tunic: 0x5e6048, wear: { straw: 0xa88f58 }, beard: true }), gardener2: W({ tunic: 0x6b5a44, wear: { straw: 0x9c8450, bib: 0x8c826e } }),
  washer: W({ tunic: 0x5c6468, wear: { coif: 0xc6bca4, bib: 0xb4a890 }, rolled: true }), washer2: W({ tunic: 0x6e5a4a, wear: { kerchief: 0x9a8f7a, bib: 0xa89c84 }, rolled: true, bulk: 1.05 }), washer3: W({ tunic: 0x574536, wear: { coif: 0xb4a890, bib: 0x9a8f7a }, rolled: true, hairStyle: 'tail' }),
  roper: M({ tunic: 0x70654f, wear: { bib: 0x4a4036 }, beard: true }), roper2: M({ tunic: 0x4d5150, wear: { cap: 0x70654f } }), swineherd: M({ tunic: 0x57504a, wear: { hood: 0x6b5a44 }, beard: true }),
  lady: W({ tunic: 0x3f5450, wear: { shawl: 0x6a5a48, coif: 0xcdc4ae }, trim: 0x8a7446 }), gentleman: M({ robe: true, tunic: 0x4b4139, wear: { felt: 0x2b2826, shawl: 0x352e2a }, trim: 0x8a7446, beard: true, bulk: 1.12 }), messenger: M({ tunic: 0x5c554a, wear: { cap: 0x47505a, satchel: LEATHER } }),
  groom: M({ tunic: 0x6b5a44, wear: { cap: 0x574536 } }), groom2: M({ tunic: 0x57504a, wear: { bib: 0x4a3a28 }, beard: true }), watcher: M({ tunic: 0x3e4246, grey: true, wear: { hood: 0x35383c }, beard: true, bulk: 1.05 }),
  /* children: `child` is the age and `kid` which of three faces (actors/figure-child.js; Session 3707) */
  boy: M({ tunic: 0x6b5a44, child: 10, kid: 1, wear: { cap: 0x574536 } }), boy2: M({ tunic: 0x5e6048, child: 7, kid: 0 }), girl: W({ tunic: 0x7a4630, child: 7, kid: 0, wear: { coif: 0xb9ae96 }, hairStyle: 'tail' }), girl2: W({ tunic: 0x5c6468, child: 9, kid: 2, hairStyle: 'long' }),
};
export function lookOf(id, name) {
  const o = LOOKS[name] || LOOKS.man, R = rng('iron:look:' + id), pick = (a) => a[Math.floor(R() * a.length)], w = o.wear || {};
  const skin = o.soot ? 0x7a5a46 : pick(o.skins || SKIN), hair = o.grey ? [0xb4b2ac, 0x8c8a86, 0xcac6bc][Math.floor(R() * 3)] : pick(o.hairs || (o.child ? FAIR : HAIR)), sleeve = o.bare ? skin : o.robe ? o.tunic : pick(LINEN);
  const L = { skin, hair, hairStyle: o.bald || w.coif || w.kerchief ? 'bald' : o.hairStyle, tunic: o.tunic, sleeve, trousers: o.legs ? skin : pick(o.hose || HOSE), boots: o.boots || 0x2a1d13, leather: LEATHER, trim: o.trim || new THREE.Color(o.tunic).multiplyScalar(0.72).getHex(), skirt: o.robe ? 'long' : o.skirt, bulk: (o.bulk || 1) * (0.96 + R() * 0.08), shoulders: o.shoulders || (o.old ? 0.92 : 0.97 + R() * 0.06) };
  if (o.linen && !o.child) L.linen = true;   /* (down to their linen, for the bath or to swim: actors/figure-bare.js; never a child; Session 4095) */
  if (o.wool) L.sleeve = o.wool;   /* (a sleeve of its own cloth, chosen by the look: a cold country's; Session 4044) */
  if (o.rolled) L.bracer = skin; if (o.dress || o.robe) L.dress = o.tunic; if (o.beard) L.beard = hair; if (o.full) L.beardFull = true; if (w.hood) L.hood = w.hood;
  if (w.shawl) { L.mantle = w.shawl; if (!o.trim) L.trim = new THREE.Color(w.shawl).multiplyScalar(0.75).getHex(); }
  if (o.woman && !o.child) L.woman = true;   /* (a girl keeps a child's build: unmarked) */
  if (o.child) { L.headScale = 1.3; L.bulk = 0.88; L.shoulders = 0.84; L.child = o.child; L.kid = o.kid; }
  const h = o.child ? kidTall(o.child) * (0.98 + R() * 0.04) : (o.h || 1) * (o.old ? 0.95 : 0.97 + R() * 0.07);
  return o.born ? o.born(id, { L, w, h, o }) : { L, w, h, o };   /* (`born`: another people's build and colouring, laid over the row's; world/markmen.js, Session 4063) */
}

/* the hollow of a hat, for the hair under it (actors/figure-shape.js, `tuck`): its middle at the brim, in the hat's own numbers */
const CROWN = { cap: [[0.012, 1.735, 0.014], [0.086, 0.076, 0.103]], felt: [[0, 1.744, 0.012], [0.091, 0.096, 0.107]], straw: [[0, 1.748, 0.012], [0.094, 0.072, 0.109]] };   /* (inside the hat's flat faces, not its round) */
function crown(w, big = 1, kid = null) {
  if (kid) { const u = crown(w, big), hug = !!(w.coif || w.kerchief); return u && ((hs) => ({ ...u(hs), HS: hs * big, kid, hug })); }
  const k = ['cap', 'felt', 'straw'].find((n) => w[n]);
  if (k) { const [c, r] = CROWN[k]; return (hs) => { const HS = hs * big; return ({ c: [c[0] * HS, 1.548 + (c[1] - 1.56) * HS, c[2] * HS], r: r.map((v) => v * HS) }); }; }
  if (!w.coif && !w.kerchief) return undefined;
  /* a coif or a kerchief wraps the whole head (`wrap`, actors/figure-shape.js) */
  return (hs) => { const HS = hs * big; return { c: [0, 1.548 + (1.71 - 1.56) * HS, 0.02 * HS], r: [0.092 * HS, 0.111 * HS, 0.113 * HS], HS, wrap: true }; };
}

/* ---------------- what is worn over it ----------------
   Laid on the figure's own bones, in the numbers of `humanShape` (actors/rig.js): the head is drawn `headScale` times its size about the neck */
/* another region's own clothes, drawn after these: { key of `wear`: (B, its value, { L, HS, fig, head: onto the head's own size }) => draws it } (Session 4044) */
export const WORE = {};
/* An apron over a gown, from the belt (Session 4163). The figure's own (`apron`, actors/figure-wear.js) ends above the knee, so that one who sat with their knees up had it hidden behind them. This is that apron
   as long again as the bib it is cut from, a hand below the knee: it goes over the knee and down the shin, and is seen whoever sits. Its points are the gown's own, row for row and fold for fold (`hang` and
   `wLong`, there), a centimetre and more further out and on the same bones, or a lifted knee puts the gown through it: when the gown is cut otherwise, this is */
const GOWN = [[1.05, 0.146, 0.101], [0.99, 0.168, 0.118], [0.945, 0.179, 0.1245], [0.9, 0.19, 0.131], [0.83, 0.1965, 0.1327], [0.76, 0.202, 0.134], [0.68, 0.207, 0.137], [0.6, 0.212, 0.14], [0.525, 0.221, 0.148], [0.45, 0.23, 0.156], [0.375, 0.24, 0.167]];   /* [height, half width, depth before] */
function lap(B, hex, L, k) {
  const pw = (v) => Math.sign(v) * Math.abs(v) ** (2 / 2.3), bell = (x, s) => Math.exp(-0.5 * (x / s) * (x / s)), mix = (a, b, t) => a + (b - a) * t, wo = L.woman ? 1 : 0, first = B.pos.length / 3, m = 3, n = 2 * m + 1, rows = GOWN.length;
  const at = (j, a, out) => { const [y, hw, d] = GOWN[j], f = (1 + mix(0.02, 0.085, smooth(0.95, 0.2, y)) * Math.sin(a * 9 + 0.6 * Math.sin(a * 2)) + out) * (1 + wo * 0.07 * bell(y - 0.93, 0.1)) * k; return [pw(Math.sin(a)) * hw * f * (1 - wo * 0.14 * bell(y - 0.82, 0.08)), y, 0.004 - pw(Math.cos(a)) * d * f]; };
  const bones = ([x, y, z]) => { const front = smooth(0.03, -0.05, z), low = smooth(0.56, 0.38, y), h = smooth(0.8, 1.02, y) + mix(0.3, 0.04, front) * low, r = smooth(-0.035, 0.035, x), s = mix(0.6, 0.92, front) * low, leg = 1 - h; return [['hips', h], ['thighR', leg * (1 - s) * r], ['thighL', leg * (1 - s) * (1 - r)], ['shinR', leg * s * r], ['shinL', leg * s * (1 - r)]].sort((a, b) => b[1] - a[1]).slice(0, 4).flat(); };
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = (i - m) / 28 * Math.PI * 2, v = j / (rows - 1), p = at(j, a, 0.085 + 0.08 * v + (i === m ? 0.2 * v : 0)), /* (its middle fold furthest: in a stride the gown folds on itself between the legs) */ c = new THREE.Color(hex).multiplyScalar((j ? 0.93 + 0.07 * Math.sin((i - m) / m * 5 + v * 2) : 0.8) * (i === 0 || i === n - 1 || j === rows - 1 ? 0.84 : 1)); B.vert(...p, c, bones(at(j, a, 0))); }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < n - 1; i++) { const a = first + j * n + i, b = a + 1, c = a + n, d = c + 1; B.ind.push(a, b, c, b, d, c); }
}
/* (on a heavy body it is moved out as the body is; Session 4063) */
export function worn(L, w, HS, fig) { const B = wornOn(L, w, HS, fig); if (!fig) return B; fitted(B, L); if (L.hairStyle === 'long' && !L.child && w.fur) under(B, fitted(wornOn({ ...L, bulk: 0.85 * Math.min(1, L.bulk) }, w, HS, true), { ...L, mantle: 0 })); return B; }
const fitted = (B, L) => { yoked(B, L); return L.mass ? massed(B, L) : B; };
/* Long loose hair lies on a fur, and not in it (Session 4163). A fur over a shawl stands off the back to clear the shawl (`laidOver`, actors/figure-shape.js), and a big man's is cut full: both are further out than the hair hangs. Under
   the hair it is pressed down to where one cut closer would lie with no shawl, `A`, and `OVER` more for the shawl */
const OVER = (y) => 0.012 + 0.006 * smooth(1.49, 1.53, y);   /* (more at the nape, where a shawl stands up) */
function under(B, A) {
  const P = B.pos, Q = A.pos; if (P.length !== Q.length) return;
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], z = P[i + 2]; if (z < 0.02 || y < 1.4 || y > 1.6) continue; const k = smooth(0.13, 0.09, Math.abs(P[i])) * smooth(1.4, 1.44, y), o = 1 + OVER(y) / (Math.hypot(Q[i], Q[i + 2]) || 1), to = [Q[i] * o, Q[i + 1], Q[i + 2] * o]; if (k > 0 && Math.hypot(to[0], to[2]) < Math.hypot(P[i], z)) for (let a = 0; a < 3; a++) P[i + a] += (to[a] - P[i + a]) * k; }
}
function wornOn(L, w, HS, fig) {
  const B = new Builder(HUMAN_BONES), H = ['head', 1], k = L.bulk, sh = L.shoulders, dark = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
  const brow = fig ? 1.768 : 1.748, face = (x, y, z) => !(z < -0.03 && y < brow - Math.abs(x) * 0.12);   /* (on the new body it sits back from the brow, and the hairline shows) */
  const kid = fig && L.child ? kidOf(L) : null;
  B.xf = (x, y, z) => { if (kid) [x, y, z] = wideOf(kid, [x, y, z], w.coif || w.kerchief); return [x * HS, 1.548 + (y - 1.56) * HS, z * HS]; };
  if (w.cap) { if (kid) { const on = B.xf; B.xf = (x, y, z) => on(x, y - 0.004 + 0.06 * Math.max(0, z + 0.06), z); }   /* (a boy's sits down on his fringe) */ B.ellipsoid([0.012, 1.772, 0.018], [0.112, 0.058, 0.128], w.cap, H, { ws: 10, hs: 6 }); B.tube([{ p: [0, 1.735, 0.012], ru: 0.096, rv: 0.115, w: H, c: dark(w.cap, 0.7) }, { p: [0, 1.76, 0.012], ru: 0.1, rv: 0.119, w: H, c: dark(w.cap, 0.7) }], { seg: 10, cap: false }); }
  if (w.felt) { B.ellipsoid([0, 1.744, 0.012], [0.19, 0.012, 0.2], w.felt, H, { ws: 14, hs: 4 }); B.tube([{ p: [0, 1.744, 0.012], ru: 0.102, rv: 0.12, w: H, c: dark(w.felt, 0.6) }, { p: [0, 1.765, 0.012], ru: 0.101, rv: 0.118, w: H, c: dark(w.felt, 0.6) }, { p: [0, 1.768, 0.012], ru: 0.1, rv: 0.117, w: H, c: w.felt }, { p: [0, 1.84, 0.016], ru: 0.078, rv: 0.09, w: H, c: w.felt }, { p: [0, 1.855, 0.018], ru: 0.05, rv: 0.06, w: H, c: w.felt }], { seg: 10, cap: 'end' }); }
  if (w.straw) { B.ellipsoid([0, 1.748, 0.012], [0.25, 0.016, 0.255], (x, y, z) => (Math.hypot(x, z) > 0.15 ? w.straw : dark(w.straw, 0.86)), H, { ws: 16, hs: 4 }); B.tube([{ p: [0, 1.748, 0.012], ru: 0.106, rv: 0.122, w: H, c: 0x5c4024 }, { p: [0, 1.772, 0.012], ru: 0.104, rv: 0.12, w: H, c: 0x5c4024 }, { p: [0, 1.774, 0.012], ru: 0.103, rv: 0.119, w: H, c: w.straw }, { p: [0, 1.83, 0.012], ru: 0.092, rv: 0.105, w: H, c: w.straw }], { seg: 10, cap: 'end' }); }
  if (w.coif) { B.ellipsoid([0, 1.71, 0.02], [0.098, 0.118, 0.12], w.coif, H, { ws: 12, hs: 8, keep: face }); B.ellipsoid([0, 1.70, 0.098], [0.066, 0.07, 0.062], w.coif, H, { ws: 8, hs: 6 }); }
  /* (on the new body, Session 3612: a coif has a rolled rim round the face that stands off the brow, and a kerchief its knot) */
  if (fig && (w.coif || w.kerchief)) {
    const c = dark(w.coif || w.kerchief, 0.86), E = w.coif ? [0.098, 0.118, 0.12] : [0.1, 0.118, 0.124], cy = w.coif ? 1.71 : 1.712, bead = (x, y, z) => B.ellipsoid([x * 1.04, y + 0.003, z - 0.006], [0.0085, 0.0085, 0.0085], c, H, { ws: 5, hs: 3 });
    /* the rim's line: over the brow from temple to temple, then down each cheek; beads set along it by its length, close
       enough to read as one roll (they stood apart where the line turned, and skin showed between; Session 3626) */
    const line = [], top = (x) => { const y = brow - Math.abs(x) * 0.12; return [x, y, 0.02 - E[2] * Math.sqrt(Math.max(0.06, 1 - (x / E[0]) ** 2 - ((y - cy) / E[1]) ** 2))]; }, side = (sx, y) => [sx * E[0] * Math.sqrt(Math.max(0.05, 1 - ((y - cy) / E[1]) ** 2 - (0.05 / E[2]) ** 2)), y, -0.03];
    const y0 = brow - 0.01, y1 = brow - 0.125;
    for (let k = 40; k >= 0; k--) line.push(side(-1, y1 + (y0 - y1) * (1 - k / 40))); for (let k = -40; k <= 40; k++) line.push(top(k * 0.085 / 40)); for (let k = 0; k <= 40; k++) line.push(side(1, y0 + (y1 - y0) * k / 40));
    let left = 0; for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k], d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); left -= d; if (left <= 0) { bead(b[0], b[1], b[2]); left = 0.0062; } }
    if (w.kerchief) B.ellipsoid([0, 1.655, 0.128], [0.03, 0.022, 0.02], c, H, { ws: 6, hs: 4 });
  }
  if (w.kerchief) { B.ellipsoid([0, 1.712, 0.02], [0.1, 0.118, 0.124], w.kerchief, H, { ws: 12, hs: 8, keep: face }); B.tube([{ p: [0, 1.67, 0.105], ru: 0.07, rv: 0.035, w: H, c: w.kerchief }, { p: [0, 1.6, 0.12], ru: 0.055, rv: 0.028, w: ['head', 0.7, 'chest', 0.3], c: w.kerchief }, { p: [0, 1.5, 0.125], ru: 0.012, rv: 0.012, w: ['chest', 0.7, 'head', 0.3], c: dark(w.kerchief, 0.85) }], { seg: 8 }); }
  const head = B.xf; B.xf = null; for (const key in WORE) if (w[key]) WORE[key](B, w[key], { L, HS, fig, head });
  if (w.scarf) B.tube([{ p: [0, 1.475, -0.002], ru: 0.1, rv: 0.098, w: ['chest', 1], c: w.scarf }, { p: [0, 1.51, -0.004], ru: 0.108, rv: 0.106, w: ['chest', 0.7, 'neck', 0.3], c: w.scarf }, { p: [0, 1.548, -0.004], ru: 0.082, rv: 0.082, w: ['chest', 0.4, 'neck', 0.6], c: dark(w.scarf, 0.85) }], { seg: 10, cap: false });
  if (w.bib) {
    /* a long apron: over the breast by two straps, tied at the waist, and down over the skirt as far as it goes */
    const long = L.skirt === 'long', rows = [[1.36, 0.1, 0.136 * k, 0.075], [1.2, 0.125, 0.12 * k, 0.1], [1.07, 0.15, 0.124 * k, 0.12], [1.0, 0.17, 0.138 * k, 0.14], [0.86, 0.18, long ? 0.168 * k : 0.153 * k, 0.16], [long ? 0.6 : 0.66, 0.2, long ? 0.208 * k : 0.172 * k, 0.17], ...(long ? [[0.38, 0.215, 0.232 * k, 0.18]] : [])], n = 4, first = B.pos.length / 3;
    /* (over a tunic's short skirt it goes with the thighs just as the skirt does, figure-wear.js `wTunic`, or a lifted knee puts the skirt through it; Session 3959) */ const lap = (x, y) => { const e = smooth(1.02, 0.8, y), h = 1 - 0.92 * e, r = smooth(-0.03, 0.03, x); return ['hips', h, 'thighR', (1 - h) * r, 'thighL', (1 - h) * (1 - r)]; };
    const wt = (x, y) => (!long && y < 1.02 ? lap(x, y) : y > 1.25 ? ['chest', 1] : y > 1.1 ? ['spine', 1] : y > 0.95 ? ['hips', 1] : y > 0.62 ? (Math.abs(x) < 0.05 ? ['hips', 0.5, 'thighR', 0.25, 'thighL', 0.25] : ['hips', 0.4, x > 0 ? 'thighR' : 'thighL', 0.6]) : (Math.abs(x) < 0.05 ? ['thighR', 0.5, 'thighL', 0.5] : [x > 0 ? 'thighR' : 'thighL', 1]));
    for (const [y, rx, rz, half] of rows) for (let i = 0; i <= n; i++) { const x = (i / n * 2 - 1) * half, q = Math.min(0.96, Math.abs(x) / (rx * 1.18)); B.vert(x, y, -(rz + 0.024) * Math.sqrt(1 - q * q * 0.75), (i === 0 || i === n) ? dark(w.bib, 0.88) : w.bib, wt(x, y)); }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = first + r * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; B.ind.push(a, b, c, b, d, c); }
    B.tube([{ p: [0, 1.05, 0], ru: 0.166 * k, rv: 0.126 * k, w: ['hips', 0.8, 'spine', 0.2], c: dark(w.bib, 0.8) }, { p: [0, 1.075, 0], ru: 0.163 * k, rv: 0.123 * k, w: ['hips', 0.6, 'spine', 0.4], c: dark(w.bib, 0.8) }], { seg: 12, cap: false });
    for (const s of [-1, 1]) B.box([0.06 * s, 1.42, -0.118 * k], [0.012, 0.07, 0.006], dark(w.bib, 0.8), ['chest', 1]);
  }
  if (w.lap && fig) lap(B, w.lap, L, k);
  if (w.sash) { /* a length of cloth wound at the waist, its two ends hanging at the hip (the Coast's; Session 3736) */ const c = w.sash; B.tube([{ p: [0, 1.0, 0], ru: 0.178 * k, rv: 0.138 * k, w: ['hips', 1], c: dark(c, 0.8) }, { p: [0, 1.035, 0], ru: 0.18 * k, rv: 0.139 * k, w: ['hips', 0.8, 'spine', 0.2], c }, { p: [0, 1.075, 0], ru: 0.174 * k, rv: 0.134 * k, w: ['hips', 0.5, 'spine', 0.5], c: dark(c, 0.9) }, { p: [0, 1.115, 0], ru: 0.166 * k, rv: 0.127 * k, w: ['spine', 0.8, 'hips', 0.2], c }], { seg: 14, cap: false }); for (const [x, l] of [[0.1, 0.3], [0.135, 0.22]]) B.tube([{ p: [x * k, 1.05, -0.12 * k], ru: 0.021, rv: 0.012, w: ['hips', 1], c }, { p: [(x + 0.012) * k, 1.05 - l, -0.142 * k], ru: 0.025, rv: 0.008, w: ['hips', 0.6, 'thighR', 0.4], c: dark(c, 0.85) }], { seg: 6 }); }
  if (w.breech) for (const [s, T, K] of [[1, 'thighR', 'shinR'], [-1, 'thighL', 'shinL']]) { /* loose linen breeches to under the knee, the shin bare below (Session 3736). They begin under the tunic's skirt, narrower than it: from the belt down they were wider, and came through it in teeth (Session 3959) */ const c = w.breech, x = 0.097 * s; B.tube([{ p: [x, 0.84, 0], ru: 0.082 * k, rv: 0.112 * k, w: [T, 0.88, 'hips', 0.12], c }, { p: [x, 0.74, 0], ru: 0.091 * k, rv: 0.112 * k, w: [T, 0.94, 'hips', 0.06], c }, { p: [x, 0.53, 0.002], ru: 0.083 * k, rv: 0.088 * k, w: [T, 0.6, K, 0.4], c }, { p: [x, 0.4, 0.014], ru: 0.085 * k, rv: 0.096 * k, w: [K, 1], c }, { p: [x, 0.345, 0.02], ru: 0.07 * k, rv: 0.084 * k, w: [K, 1], c: dark(c, 0.75) }], { seg: 9, cap: false }); }
  /* a wide sleeve of thin linen (Session 3736). It comes out from under the armhole's rolled edge (`capC`, actors/figure-shape.js: 1.344 to 1.372, on the arm's own middle line), gathered there to the arm's
     width, and fills out in soft folds to its full width over the elbow, where it is open. Laid along the shoulder it broke through the coat in teeth, and came up through a short cape (Session 3959) */
  if (w.puff) for (const [s, A, F] of [[1, 'armR', 'foreR'], [-1, 'armL', 'foreL']]) {
    const c = w.puff, n = 20, first = B.pos.length / 3, lady = fig && L.woman, x0 = 0.2 * (sh || 1) * (lady ? 0.9 : 1), kw = k * (lady ? 0.94 * 0.93 : 1);
    const drawn = (x, y) => s * (fig ? x - x0 * (1 - SHW) * smooth(1.1, 1.4, y) * smooth(0.05, 0.16, x) : x);   /* (the figure's shoulders are drawn in, and a woman's more: the end of `shape` there) */
    /* y, half width, half depth, how deep the folds stand, the forearm's share, how light */
    const rows = [[1.366, 0.061, 0.062, 0, 0, 0.7], [1.35, 0.0655, 0.067, 0, 0, 0.74], [1.338, 0.069, 0.0715, 0.003, 0, 0.86], [1.308, 0.0765, 0.081, 0.0085, 0, 0.98], [1.27, 0.0815, 0.087, 0.008, 0, 1], [1.22, 0.085, 0.092, 0.0062, 0.08, 1], [1.17, 0.087, 0.098, 0.0048, 0.25, 1], [1.135, 0.09, 0.103, 0.004, 0.4, 0.72]];
    for (const [y, ru, rv, d, f, l] of rows) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, v = Math.cos(a * 5 + 0.7 * Math.sin(a * 2 + 1)), o = d * v; B.vert(drawn(x0 + Math.cos(a) * (ru * kw + o), y), y, -0.001 + (1.35 - y) * 0.055 + Math.sin(a) * ((rv - (a < Math.PI ? 0.0045 * smooth(1.27, 1.34, y) : 0)) * kw + o) /* (the arm is shallower behind, and the edge with it) */, dark(c, l * (1 - 0.26 * (d / 0.0085) * (0.5 - 0.5 * v))), f ? [A, 1 - f, F, f] : [A, 1]); }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = first + r * n + i, b = first + r * n + (i + 1) % n, e = a + n, g = b + n; if (s > 0) B.ind.push(a, b, e, b, g, e); else B.ind.push(a, e, b, b, e, g); }
  }
  if (w.satchel) { B.box([-0.2 * k, 0.9, -0.02], [0.045, 0.1, 0.13], w.satchel, ['hips', 1]); B.box([-0.225 * k, 0.95, -0.02], [0.028, 0.055, 0.135], dark(w.satchel, 0.75), ['hips', 1]);
    const st = [[0.13, 1.47, 0.0], [0.06, 1.38, -0.137], [-0.07, 1.2, -0.13], [-0.17, 1.0, -0.06]].map((p) => [p[0] * k, p[1], p[2] * k]); for (let i = 0; i < 3; i++) { const a = st[i], b = st[i + 1]; B.tube([{ p: a, ru: 0.02, rv: 0.008, w: [i ? 'spine' : 'chest', 1], c: w.satchel }, { p: b, ru: 0.02, rv: 0.008, w: [i === 2 ? 'hips' : 'spine', 1], c: w.satchel }], { seg: 5, cap: false }); } }
  return B;
}
/* What the new body alone wears of a look (Session 3612), by a seed of the person's own: asked by `dressed` for the
   near body and by `inks` for the far figure while the new bodies are on, so that the two agree */
export function newLook(id, q) {
  const wf = { ...q.w }, also = {}, R = rng('iron:new:' + id), r1 = R(), r2 = R(), r3 = R(), r4 = R();
  if (q.L.skirt === 'long' && wf.bib) { if (q.L.child) also.apron = wf.bib; else wf.lap = wf.bib; wf.bib = 0; }
  /* Sleeves (Session 3612; the new body alone, so that nobody's old body moves): half wear sleeves of the gown's or
     the tunic's own cloth, the rest the body's short sleeve over linen (actors/figure.js draws it wherever the two
     differ), the linen one of five natural shades. A smith's bare arm and a robe are left */
  if (q.o.wool) also.sleeve = q.o.wool; else if (!q.o.bare && !q.o.robe) also.sleeve = r1 < 0.5 ? (q.L.dress || q.L.tunic) : NATURAL[Math.floor(r2 * NATURAL.length)];
  /* Coifs: one woman in three who has one keeps it, in white, undyed or a dyed linen, with a little hair at the
     temples; the rest tie a kerchief, put up a hood, or go in their own hair */
  if (wf.coif) {
    const col = COIFS[Math.floor(r4 * COIFS.length)];
    if (r3 < 0.32) { wf.coif = col; also.hairStyle = q.o.hairStyle; }
    else if (r3 < 0.52) { wf.kerchief = r4 < 0.5 ? wf.coif : KERCHIEFS[Math.floor(r4 * 2 * KERCHIEFS.length) % KERCHIEFS.length]; wf.coif = 0; also.hairStyle = q.o.hairStyle; }
    else if (r3 < 0.66 && !q.L.mantle) { also.hood = WOOL[Math.floor(r4 * WOOL.length)]; wf.coif = 0; also.hairStyle = q.o.hairStyle; }
    else { wf.coif = 0; also.hairStyle = q.o.hairStyle; }
  } else if (wf.kerchief) also.hairStyle = q.o.hairStyle;
  return { wf, also };
}
/* the figure with its things on it, one skinned mesh still */
export function dressed(id, name) {
  const q = lookOf(id, name), own = Object.keys(q.w).some((k) => k !== 'hood' && k !== 'shawl');
  /* (on the new body the same things are made again for its smaller head, and laid into it there: actors/people.js) */
  const big = q.L.child ? kidSize(q.L.child) : (q.L.headScale || 1.14) / 1.14;   /* (a child's head is larger on the new body too) */
  /* (over a long dress the bib is drawn for the old body's straight skirt and hangs off the new one's: there the new
     body wears its own apron, from the belt, in the bib's cloth) */
  const { wf, also } = newLook(id, q);
  const ownF = Object.keys(wf).some((k) => wf[k] && k !== 'hood' && k !== 'shawl');
  const rig = person(q.L, own ? { id: 'iron:' + id, also, over: ownF ? (hs) => worn(rig.spec, wf, hs * big, true).geometry() : undefined, under: crown(wf, big, q.L.child ? kidOf(q.L) : null) } : { also: Object.keys(also).length ? also : undefined }), g = rig.mesh.geometry;
  if (own) {
    const e = worn(rig.spec, q.w, rig.spec.headScale || 1.14).geometry(), n = g.attributes.position.count, out = new THREE.BufferGeometry();
    for (const k of ['position', 'color', 'normal', 'skinWeight', 'skinIndex']) { const a = g.attributes[k], b = e.attributes[k], T = new a.array.constructor(a.array.length + b.array.length); T.set(a.array); T.set(b.array, a.array.length); out.setAttribute(k, new THREE.BufferAttribute(T, a.itemSize)); }
    const ai = g.index.array, bi = e.index.array, I = new Uint16Array(ai.length + bi.length); I.set(ai); for (let i = 0; i < bi.length; i++) I[ai.length + i] = bi[i] + n; out.setIndex(new THREE.BufferAttribute(I, 1));
    g.dispose(); e.dispose(); rig.mesh.geometry = out;
  }
  return { rig, look: q };
}

/* ---------------- what is carried ----------------
   Each hangs in the body's own frame (its feet at the origin, forward -z), where the hand is asked to be: `hold` in the crowd's file.
   Made once a kind, one mesh each */
const _things = {}; let _mat = null;
export const MORE = {
  broom: (B, w, bar, drum) => { bar([0, 0.32, 0], [0, -0.75, 0], 0.013, 0x7a5a36); drum(0, -0.8, -0.7, 0, 0.05, 0.035, 0x6e5430, 8); drum(0, -1.1, -0.8, 0, 0.12, 0.05, 0xb89a58, 8); },
};   /* another region's own things: { kind: (B, w, bar, drum) => draws it } (Session 3736) */
export function thing(kind) {
  if (!_things[kind]) {
    const B = new Builder([['a']]), w = ['a', 1], straw = 0x8a6c3e, straw2 = 0x6e5430;
    const drum = (x, y0, y1, z, r0, r1, c, seg = 9, cap = 'end') => B.tube([{ p: [x, y0, z], ru: r0, rv: r0, w, c }, { p: [x, y1, z], ru: r1, rv: r1, w, c }], { seg, cap });
    const bar = (a, b, r, c, seg = 6) => { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(v.y) < 0.9 ? new THREE.Vector3(0, 1, 0).cross(v).normalize() : new THREE.Vector3(1, 0, 0), t = v.clone().cross(u); B.tube([{ p: a, ru: r, rv: r, w, c }, { p: b, ru: r, rv: r, w, c }], { seg, u: u.toArray(), v: t.toArray() }); };
    if (MORE[kind]) MORE[kind](B, w, bar, drum); else if (kind === 'basket') { drum(0, 0, 0.17, 0, 0.13, 0.18, straw, 10, 'start'); drum(0, 0.17, 0.2, 0, 0.19, 0.19, straw2, 10, false); B.ellipsoid([0, 0.17, 0], [0.16, 0.055, 0.16], (x, y, z) => (x > 0.05 ? 0x7a3a2a : z > 0.04 ? 0x5e6b3a : 0xb08a52), w, { ws: 8, hs: 4 });
      const h = []; for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; h.push([Math.cos(a) * 0.17, 0.19 + Math.sin(a) * 0.2, 0]); } for (let i = 0; i < 6; i++) bar(h[i], h[i + 1], 0.011, straw2, 5); }
    else if (kind === 'sack') { B.ellipsoid([0, 0, 0], [0.17, 0.3, 0.16], 0x9a8a68, w, { ws: 9, hs: 7 }); B.tube([{ p: [0, 0.24, -0.03], ru: 0.07, rv: 0.07, w, c: 0x86775a }, { p: [0, 0.32, -0.09], ru: 0.03, rv: 0.03, w, c: 0x5c4a30 }, { p: [0, 0.38, -0.13], ru: 0.06, rv: 0.05, w, c: 0x9a8a68 }], { seg: 7 }); }
    else if (kind === 'yoke') { bar([-0.62, 0, 0], [0.62, 0, 0], 0.028, 0x6b5136); B.ellipsoid([0, 0.005, 0], [0.24, 0.035, 0.06], 0x6b5136, w, { ws: 8, hs: 4 });
      for (const s of [-0.58, 0.58]) { bar([s, 0, 0], [s, -0.62, 0], 0.007, 0x3a3630, 4); for (const e of [-0.14, 0.14]) bar([s, -0.62, 0], [s + e, -0.76, 0], 0.006, 0x3a3630, 4); drum(s, -1.04, -0.76, 0, 0.12, 0.155, 0x6e5436, 10, 'start'); drum(s, -0.96, -0.935, 0, 0.134, 0.136, 0x35332f, 10, false); drum(s, -0.82, -0.795, 0, 0.152, 0.154, 0x35332f, 10, false); B.ellipsoid([s, -0.79, 0], [0.145, 0.006, 0.145], 0x35505a, w, { ws: 10, hs: 2 }); } }
    else if (kind === 'book') { B.box([0, 0, 0], [0.085, 0.115, 0.024], 0x4a2f22, w); B.box([0.004, 0, 0], [0.084, 0.107, 0.018], 0xc4b790, w); B.box([-0.084, 0, 0], [0.004, 0.115, 0.025], 0x3a241a, w); }
    else if (kind === 'stick') { bar([0, 0, 0], [0, 0.86, 0], 0.014, 0x4a3826); B.ellipsoid([0, 0.88, 0], [0.026, 0.024, 0.036], 0x5c4630, w, { ws: 6, hs: 4 }); }
    else if (kind === 'lantern') { bar([0, 0, 0], [0, -0.1, 0], 0.006, 0x26241f, 4); drum(0, -0.15, -0.09, 0, 0.075, 0.02, 0x26241f, 6); drum(0, -0.34, -0.31, 0, 0.075, 0.075, 0x26241f, 6); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bar([Math.cos(a) * 0.06, -0.31, Math.sin(a) * 0.06], [Math.cos(a) * 0.06, -0.15, Math.sin(a) * 0.06], 0.006, 0x26241f, 4); } }
    else if (kind === 'box') { B.box([0, 0, 0], [0.24, 0.14, 0.17], 0x6e5638, w); for (const s of [-0.15, 0.15]) B.box([s, 0, 0], [0.025, 0.145, 0.175], 0x4f3c26, w); }
    else if (kind === 'cloth') { B.box([0, 0, 0], [0.34, 0.24, 0.006], 0xcfc8b4, w); }
    const g = B.geometry(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); _things[kind] = g;
  }
  if (!_mat) _mat = lambert({ vertexColors: true }, { key: 'ironfolk:thing', fpars: '#define RIM_K 0.2', flight: RIM });
  const m = new THREE.Mesh(_things[kind], _mat); m.castShadow = true; m.receiveShadow = true;
  if (kind === 'lantern') { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.35, 0.42) })); f.position.y = -0.23; m.add(f); m.userData.flame = f; }
  return m;
}

/* ---------------- the far figure ----------------
   One shape for everyone, about two hundred triangles, drawn as one instanced mesh: seven colours, a height, a walk, and whether
   there is a skirt, a brim or a seat are each instance's own numbers. Its legs swing about the hip and its arms about the shoulder
   in the vertex shader. A corner's `aP` is [which colour, which part: 0 the trunk, 1 and 2 the legs, 3 and 4 the arms, 5 a long skirt, 6 a brim] */
export class FarFolk {
  constructor(max) {
    const V = [], N = [], P = [], I = [];
    const tube = (rings, seg, col, part) => { const f = V.length / 3; rings.forEach(([x, y, z, a, b, c]) => { for (let k = 0; k < seg; k++) { const t = k / seg * Math.PI * 2; V.push(x + Math.cos(t) * a, y, z + Math.sin(t) * b); N.push(Math.cos(t), 0.15, Math.sin(t)); P.push(c === undefined ? col : c, part); } });
      for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < seg; k++) { const a = f + r * seg + k, b = f + r * seg + (k + 1) % seg, c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
      for (const [r, up] of [[0, -1], [rings.length - 1, 1]]) { const c = V.length / 3; V.push(rings[r][0], rings[r][1], rings[r][2]); N.push(0, up, 0); P.push(rings[r][5] === undefined ? col : rings[r][5], part); for (let k = 0; k < seg; k++) { const a = f + r * seg + k, b = f + r * seg + (k + 1) % seg; if (up > 0) I.push(c, b, a); else I.push(c, a, b); } } };
    for (const s of [1, -1]) { tube([[0.1 * s, 0, -0.04, 0.05, 0.12, 5], [0.1 * s, 0.09, 0, 0.05, 0.07, 5], [0.1 * s, 0.42, 0, 0.066, 0.07, 5], [0.1 * s, 0.45, 0, 0.066, 0.072, 4], [0.1 * s, 0.9, 0, 0.09, 0.095, 4]], 5, 4, s > 0 ? 1 : 2);
      tube([[0.25 * s, 0.76, -0.03, 0.03, 0.045, 0], [0.25 * s, 0.9, -0.015, 0.04, 0.045, 3], [0.245 * s, 1.18, 0, 0.055, 0.055, 3], [0.2 * s, 1.46, 0, 0.066, 0.066, 3]], 5, 3, s > 0 ? 3 : 4); }
    tube([[0, 0.72, 0, 0.21, 0.158, 2], [0, 0.98, 0, 0.172, 0.125, 2], [0, 1.1, 0, 0.15, 0.11, 2], [0, 1.36, 0, 0.19, 0.13, 2], [0, 1.47, 0, 0.13, 0.095, 2]], 7, 2, 0);
    tube([[0, 0.985, 0, 0.182, 0.136, 7], [0, 1.075, 0, 0.17, 0.126, 7]], 7, 7, 0);   /* the belt or the sash (Session 3797) */
    tube([[0, 0.14, 0, 0.285, 0.25, 2], [0, 0.55, 0, 0.245, 0.205, 2], [0, 1.0, 0, 0.176, 0.13, 2]], 7, 2, 5);
    tube([[0, 1.47, 0, 0.055, 0.056, 0], [0, 1.58, -0.01, 0.07, 0.085, 0], [0, 1.72, -0.01, 0.088, 0.104, 0]], 6, 0, 0);
    tube([[0, 1.62, 0.035, 0.09, 0.09, 1], [0, 1.735, 0.016, 0.108, 0.122, 1], [0, 1.82, 0.012, 0.075, 0.085, 1]], 6, 1, 0);
    tube([[0, 1.745, 0.01, 0.23, 0.24, 1], [0, 1.78, 0.01, 0.15, 0.16, 1]], 8, 1, 6);
    { const f = V.length / 3; for (const [x, y, z] of [[-0.12, 1.3, -0.15], [0.12, 1.3, -0.15], [-0.15, 1.0, -0.15], [0.15, 1.0, -0.15], [-0.19, 0.66, -0.2], [0.19, 0.66, -0.2]]) { V.push(x, y, z); N.push(0, 0.1, -1); P.push(6, 7); } I.push(f, f + 1, f + 2, f + 1, f + 3, f + 2, f + 2, f + 3, f + 4, f + 3, f + 5, f + 4); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aP', new THREE.Float32BufferAttribute(P, 2)); g.setIndex(I);
    this.max = max; this.tris = I.length / 3; const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a.array; };
    this.a = at('iAt', 4); this.b = at('iGo', 4); this.c = at('iC0', 4); this.d = at('iC1', 4); this.g = g; g.instanceCount = 0;
    /* iAt: where, and which way it faces. iGo: the stride's phase, how wide the stride, the height, and a sum of flags (1 a skirt, 2 a brim, 4 an apron, 8 seated, 16 a child, 32 broad in the shoulder, 64 a fur over it, whose colour is then where the belt's was). iC0, iC1: colours, a whole number each */
    const mat = lambert({}, { key: 'ironfolk:far', fpars: '#define RIM_K 0.28\nvarying vec3 vFolk;', fcolor: 'diffuseColor.rgb = vFolk;', flight: RIM,
      vpars: `attribute vec2 aP; attribute vec4 iAt; attribute vec4 iGo; attribute vec4 iC0; attribute vec4 iC1; varying vec3 vFolk;
vec3 folkInk(float n) { vec3 c = vec3(floor(n / 65536.0), mod(floor(n / 256.0), 256.0), mod(n, 256.0)) / 255.0; return pow(c, vec3(2.2)); }`,
      vnormal: 'objectNormal = vec3(objectNormal.x * cos(iAt.w) + objectNormal.z * sin(iAt.w), objectNormal.y, objectNormal.z * cos(iAt.w) - objectNormal.x * sin(iAt.w));',
      vmain: `{ float f = iGo.w, hide = step(64.0, f); f -= hide * 64.0; float big = step(32.0, f); f -= big * 32.0; float kid = step(16.0, f); f -= kid * 16.0; float sit = step(8.0, f); f -= sit * 8.0; float apr = step(4.0, f); f -= apr * 4.0; float brim = step(2.0, f); f -= brim * 2.0; float sk = f;
  float c = aP.x, q = aP.y; vFolk = folkInk(c < 0.5 ? iC0.x : c < 1.5 ? iC0.y : c < 2.5 ? iC0.z : c < 3.5 ? iC0.w : c < 4.5 ? iC1.x : c < 5.5 ? iC1.y : c < 6.5 ? iC1.z : iC1.w) * (c < 0.5 ? 0.9 : 0.78);   /* (a body's cloth lies partly in its own shade, and this has no folds: Session 3797, so that the two are of one tone where one becomes the other) */
  if (hide > 0.5 && c > 1.5 && c < 3.5 && q < 4.5 && position.y > 1.3) vFolk = folkInk(iC1.w) * 0.85;
  vec3 p = transformed; float s = sin(iGo.x) * iGo.y;
  if (kid > 0.5) { if (p.y > 1.5) p = vec3(p.x * 1.42, 1.5 + (p.y - 1.5) * 1.38, p.z * 1.36); else if (q < 5.5) p.x *= 0.88; }   /* a child: a large head on narrow shoulders (Session 3707) */
  /* a Markman: powerful (Session 4063; an athlete's shape since Session 4116). The chest and the shoulders are broad, the middle is hardly wider than anybody's, the coat falls straight from there, the legs are strong and under him and the arms hang wide of it all. A woman's skirt is wide already */
  if (big > 0.5) { if (q < 0.5) { float up = 1.0 - smoothstep(1.47, 1.51, p.y), rib = smoothstep(1.08, 1.36, p.y); p.x *= 1.0 + up * (mix(0.08, 0.28, rib) + 0.1 * hide * smoothstep(1.2, 1.4, p.y)); p.z *= 1.0 + up * mix(0.1, 0.22, rib); }
    else if (q < 2.5) p.x = p.x * 1.12; else if (q < 4.5) p.x = p.x * 1.1 + sign(p.x) * mix(0.045, 0.005, smoothstep(1.2, 1.46, p.y)); if (q > 0.5 && q < 4.5) p.z *= 1.3; }
  if (q > 0.5 && q < 2.5) { float a = (q < 1.5 ? s : -s) * 0.55 * smoothstep(0.95, 0.2, p.y); a += sit * 1.35 * smoothstep(0.95, 0.75, p.y); float y = p.y - 0.92; p.z -= sin(a) * -y; p.y = 0.92 + y * cos(a); if (sit > 0.5 && position.y < 0.5) { p.z = -0.5 + position.z; p.y = position.y + 0.72; } }
  else if (q > 2.5 && q < 4.5) { float a = (q < 3.5 ? -s : s) * 0.5 + 0.12 + sit * 0.6, y = p.y - 1.44; p.z -= sin(a) * -y; p.y = 1.44 + y * cos(a); }
  else if (q > 4.5 && q < 5.5) { p *= sk * (1.0 - sit); if (kid > 0.5) p.y = 1.06 - (1.06 - p.y) * 0.77; } else if (q > 5.5 && q < 6.5) { if (brim < 0.5) p = vec3(0.0, 1.72, 0.0); } else if (q > 6.5 && apr < 0.5) p = vec3(0.0, 1.1, 0.0);
  p.y += abs(cos(iGo.x)) * iGo.y * 0.03 - sit * 0.76; p *= iGo.z;
  transformed = vec3(p.x * cos(iAt.w) + p.z * sin(iAt.w), p.y, p.z * cos(iAt.w) - p.x * sin(iAt.w)) + iAt.xyz; }` });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.name = 'ironhaven:folk:far'; this.n = 0;
  }
  begin() { this.n = 0; }
  /* `k`: what `inks` answered for this person */
  put(x, y, z, yaw, phase, stride, k, sit) { const i = this.n * 4; if (this.n >= this.max) return; this.n++; this.a[i] = x; this.a[i + 1] = y; this.a[i + 2] = z; this.a[i + 3] = yaw; this.b[i] = phase; this.b[i + 1] = stride; this.b[i + 2] = k.h; this.b[i + 3] = k.f + (sit ? 8 : 0); for (let j = 0; j < 4; j++) { this.c[i + j] = k.c0[j]; this.d[i + j] = k.c1[j]; } }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const k of ['iAt', 'iGo', 'iC0', 'iC1']) this.g.attributes[k].needsUpdate = true; }
}
export function inks({ L, w, h }, v) {
  /* (`v`, what `newLook` answered: the far figure of one in the new body takes its head-cloth, hair and sleeves; Session 3626) */
  if (v) { const W = v.wf, A = v.also, top = W.cap || W.felt || W.straw || W.coif || W.kerchief || A.hood || W.hood || L.hair, bald = (A.hairStyle || L.hairStyle) === 'bald';
    return { h, f: (L.skirt === 'long' ? 1 : 0) + (W.felt || W.straw ? 2 : 0) + (w.bib ? 4 : 0) + (L.child ? 16 : 0) + (L.broad ? 32 : 0) + (w.fur && L.broad ? 64 : 0), c0: [L.skin, bald && top === L.hair ? L.skin : top, L.dress || L.tunic, W.puff || A.sleeve || L.sleeve || L.tunic], c1: [W.breech || L.trousers, L.boots, w.bib || 0, (L.broad && w.fur) || W.sash || L.leather || 0x4a3524] }; }
  const top = w.cap || w.felt || w.straw || w.coif || w.kerchief || w.hood || L.hair;
  return { h, f: (L.skirt === 'long' ? 1 : 0) + (w.felt || w.straw ? 2 : 0) + (w.bib ? 4 : 0) + (L.child ? 16 : 0) + (L.broad ? 32 : 0) + (w.fur && L.broad ? 64 : 0), c0: [L.skin, L.hairStyle === 'bald' && top === L.hair ? L.skin : top, L.dress || L.tunic, L.mantle || L.sleeve || L.tunic], c1: [L.trousers, L.boots, w.bib || 0, (L.broad && w.fur) || w.sash || L.leather || 0x4a3524] };
}
