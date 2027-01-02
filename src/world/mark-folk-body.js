/* The Mark's people, what they wear and what they do with their hands (Session 4044). The bodies, hats and aprons are Ironhaven's own makers
   (ironhaven-folk-body.js); this file adds names to their tables, and the two things a cold place wants that theirs has none of: a fur over the
   shoulders and a cap of fur, by the hook `WORE` there. Wool as it comes off the sheep, sealskin and hide; and among it what has been brought home
   from other people's coasts, a wine-red gown of Aurenne under a fishwife's apron, a sash of silk round a rope maker, worn as if it had always been
   theirs. No one people of the real world is meant by any of it.
     Nothing here is taken from the Coast's file: a gesture it also has is named again here only where it has not been loaded (`own`) */
import { LOOKS, MORE, WORE } from './ironhaven-folk-body.js';
import { bare, joined, onKnees } from '../actors/emptyhand.js';
import { POSE, CARRY, BUSY, PAIRED, PROPS, SEATED } from './ironhaven-folk-crowd.js';
import { markman } from './markmen.js';
import { G } from '../game/ctx.js';
import { rng, smooth } from '../core/util.js';

/* ---------------- fur ---------------- drawn as rows of a skin's edge, each corner pushed in or out and lighter or darker by a roll of its own */
const tint = (c, f) => new THREE.Color(c).multiplyScalar(f).getHex();
function pelt(B, rows, n, hex, wt, R, rough) {
  const first = B.pos.length / 3; rows.forEach(([y, a, b, x = 0, z = 0], r) => { for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, end = r === 0 || r === rows.length - 1, k = 1 + (R() - 0.4) * rough * (i % 2 ? 1.5 : 0.6), d = end ? (i % 2 ? -0.022 : 0.006) * (r ? 1 : -0.6) : 0, X = x + Math.cos(t) * a * k, Z = z + Math.sin(t) * b * k; B.vert(X, y + d, Z, tint(hex, (i % 2 ? 0.72 : 1.12) * (0.86 + R() * 0.28)), wt(X, y)); } });
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < n; i++) { const a = first + r * n + i, b = first + r * n + (i + 1) % n, c = a + n, d = b + n; B.ind.push(a, b, c, b, d, c); }
}
const arms = (x, y) => (Math.abs(x) > 0.15 && y < 1.47 ? ['chest', 0.55, x > 0 ? 'armR' : 'armL', 0.45] : ['chest', 1]);
/* over the shoulders, and thick at the neck */
WORE.fur = (B, hex, { L }) => { const R = rng('mark:fur:' + hex), k = L.bulk * (L.woman ? 0.9 : 1) * (L.shoulders > 0.98 ? 1.02 : 1); pelt(B, [[1.548, 0.082, 0.086], [1.53, 0.118, 0.116], [1.49, 0.165 * k, 0.142 * k], [1.44, 0.216 * k, 0.16 * k], [1.375, 0.252 * k, 0.172 * k], [1.3, 0.268 * k, 0.178 * k]], 26, hex, arms, R, 0.075); };
/* a collar only, for a coat of somebody else's making */
WORE.ruff = (B, hex, { L }) => { const R = rng('mark:ruff:' + hex), k = L.bulk; pelt(B, [[1.556, 0.084, 0.088], [1.545, 0.118, 0.116], [1.51, 0.142 * k, 0.132 * k], [1.47, 0.15 * k, 0.136 * k]], 22, hex, () => ['chest', 1], R, 0.09); };
/* a cap's rim of fur, over the cap that `cap` draws, and its two flaps down before the ears */
WORE.rim = (B, hex, { head }) => { const R = rng('mark:rim:' + hex), on = B.xf; B.xf = head; pelt(B, [[1.808, 0.098, 0.116, 0, 0.012], [1.8, 0.122, 0.14, 0, 0.012], [1.765, 0.128, 0.147, 0, 0.012], [1.735, 0.12, 0.139, 0, 0.012], [1.728, 0.098, 0.117, 0, 0.012]], 20, hex, () => ['head', 1], R, 0.06); for (const s of [-1, 1]) B.ellipsoid([s * 0.098, 1.685, 0.022], [0.014, 0.055, 0.034], tint(hex, 0.8), ['head', 1], { ws: 6, hs: 5 }); B.xf = on; };

/* the throat of a bathing shift: cut down in a V with a rolled edge, and a cord through it whose two ends hang */
WORE.shift = (B, hex, { L }) => { const k = L.bulk, H = ['chest', 1], e = 0xb3aa94, z = (y) => -(0.098 + (1.52 - y) * 0.29) * k - 0.012, bar = (a, b, r, c) => B.tube([{ p: a, ru: r, rv: r, w: H, c }, { p: b, ru: r, rv: r, w: H, c }], { seg: 5 });
  const n = B.pos.length / 3; for (const [x, y] of [[-0.058, 1.505], [0.058, 1.505], [0, 1.385]]) B.vert(x, y, z(y), L.skin, H); B.ind.push(n, n + 2, n + 1, n, n + 1, n + 2);
  for (const s of [-1, 1]) { bar([s * 0.06, 1.51, z(1.51) - 0.003], [0, 1.38, z(1.38) - 0.004], 0.008, e); bar([0, 1.4, z(1.4) - 0.01], [s * 0.028, 1.32, z(1.32) - 0.012], 0.0045, e); } bar([-0.03, 1.445, z(1.445) - 0.008], [0.03, 1.445, z(1.445) - 0.008], 0.0045, e); };

/* ---------------- what they wear ---------------- */
const SKINS = [0xd3a583, 0xc9966f, 0xdab091, 0xb88660, 0xcf9c78, 0x8a5d3c, 0xc49470, 0x6e4830, 0xd8a98a], HAIRS = [0x1c130e, 0x34231a, 0x4a2416, 0x6e5230, 0x15100d, 0x46301e, 0x7a5e38, 0x3e1f14], HOSE = [0x3a3228, 0x2e2b28, 0x453a2c, 0x4a4238], BOOT = 0x2c2019;
const SEAL = 0x4a4540, WOLF = 0x7d766c, BEAR = 0x4a3222, FOX = 0x9a5228, HARE = 0xcfc8ba, OTTER = 0x5a3e2a;
const base = { skins: SKINS, hairs: HAIRS, hose: HOSE, boots: BOOT, born: markman };   /* (`skins` and `hairs` are the few incomers'; everybody else's are a Markman's: markmen.js) */
const W = (o) => ({ woman: true, dress: true, skirt: 'long', hairStyle: 'bun', bulk: 0.96, shoulders: 0.92, h: 0.965, ...base, ...o }), M = (o) => ({ skirt: 'tunic', hairStyle: 'short', bulk: 1.05, ...base, ...o });
/* a woman of the ships, in a tunic and breeches like the rest of the crew */
const S = (o) => ({ woman: true, skirt: 'tunic', hairStyle: 'tail', bulk: 0.98, shoulders: 0.95, h: 0.985, ...base, ...o });
const NEW = {
  /* fish: sealskin aprons, sleeves up; one in a wine-red gown that was made for a ballroom */
  fish1: W({ tunic: 0x6b2438, trim: 0xb99a52, rolled: true, wear: { bib: SEAL, kerchief: 0xa89c84, ruff: SEAL }, bulk: 1.08 }), fish2: W({ tunic: 0x5c554a, rolled: true, wear: { bib: 0x5a4a3a, kerchief: 0x7a4630 } }), fish3: W({ tunic: 0x3f5562, rolled: true, wear: { bib: SEAL, coif: 0x9a8f7a, fur: WOLF }, grey: true }),
  fish4: M({ tunic: 0x57504a, rolled: true, wear: { bib: SEAL, cap: 0x3f4a50, rim: SEAL }, beard: true, full: true }), fish5: M({ tunic: 0x6b5a44, rolled: true, wear: { bib: 0x4a3a2c, scarf: 0x7a2f26 }, bald: true, beard: true, bulk: 1.16 }), fish6: S({ tunic: 0x4d5a52, rolled: true, wear: { bib: 0x5a4a3a } }),
  /* rope and sail: tar on everything */
  rope1: M({ tunic: 0x4a4036, rolled: true, wear: { bib: 0x3a2c20, sash: 0xb98636 }, beard: true }), rope2: S({ tunic: 0x6e4a34, rolled: true, wear: { bib: 0x3a2c20 } }), rope3: M({ tunic: 0x70654f, rolled: true, grey: true, beard: true, full: true, wear: { cap: 0x4a3a2a, rim: OTTER } }), rope4: W({ tunic: 0x4f4a58, wear: { bib: 0x8c826e, kerchief: 0x864f33 } }), sail1: W({ tunic: 0x7a2f26, wear: { shawl: 0x5c554a, bib: 0xa89c84 }, hairStyle: 'long' }), sail2: M({ tunic: 0x9a8f7a, wear: { cap: 0x7a2f26, bib: 0x57504a } }),
  /* who hauls and carries */
  haul1: M({ tunic: 0x57504a, bare: true, wear: { fur: BEAR }, bulk: 1.2, beard: true, full: true, h: 1.04 }), haul2: M({ tunic: 0x7a4630, rolled: true, bulk: 1.14, bald: true, beard: true }), haul3: S({ tunic: 0x47505a, rolled: true, bulk: 1.1, h: 1.02, wear: { scarf: 0x9a8f7a } }), haul4: M({ tunic: 0x8c826e, rolled: true, bulk: 1.12, wear: { cap: 0x5a3e2a, rim: WOLF } }),
  port1: M({ tunic: 0x5c554a, wear: { hood: 0x4a4036 }, bulk: 1.1, beard: true }), port2: M({ tunic: 0x6b5a44, wear: { cap: 0x47505a, fur: WOLF }, bulk: 1.06 }), port3: W({ tunic: 0x5a4a3c, wear: { hood: 0x6e4434, bib: 0x8c826e } }), port4: S({ tunic: 0x6e6048, wear: { hood: 0x47505a } }),
  /* iron: soot, hide, bare arms in the frost */
  smith1: M({ tunic: 0x3a332c, soot: true, rolled: true, bare: true, bulk: 1.22, beard: true, wear: { bib: 0x4a3322 } }), smith2: M({ tunic: 0x4a4540, soot: true, rolled: true, bulk: 1.14, bald: true, beard: true, full: true, wear: { bib: 0x3e2c1e } }), smith3: S({ tunic: 0x574536, soot: true, rolled: true, bulk: 1.12, wear: { bib: 0x4a3322, kerchief: 0x3a3630 } }), smith4: M({ tunic: 0x45403c, soot: true, rolled: true, bulk: 1.05, wear: { bib: 0x3e2c1e, cap: 0x3a3028 } }),
  tan1: M({ tunic: 0x6e5438, rolled: true, wear: { bib: 0x4a3322, fur: BEAR }, grey: true, beard: true, full: true }), tan2: W({ tunic: 0x6b5a44, rolled: true, wear: { bib: 0x4a3322, kerchief: 0x57504a } }),
  /* cloth: the only ones here in bright colours, and their hands are blue */
  dye1: W({ tunic: 0x2c5a86, rolled: true, wear: { bib: 0x57504a, kerchief: 0xb5322a } }), dye2: M({ tunic: 0x8f2f2a, rolled: true, wear: { bib: 0x4a4540, sash: 0xd0a040 }, beard: true }), dye3: W({ tunic: 0x9a6a24, wear: { bib: 0x6d2f63, shawl: 0x3f5f74 }, hairStyle: 'long', grey: true }), dye4: S({ tunic: 0x2f6a5c, rolled: true, wear: { bib: 0x57504a } }),
  /* the top: sheep, sledges, the road north */
  shep1: M({ tunic: 0x8a7a62, wear: { fur: HARE, cap: 0x6b5a44, rim: HARE }, beard: true }), shep2: W({ tunic: 0x70654f, wear: { fur: WOLF, hood: 0x57504a } }), shep3: M({ tunic: 0x6b5a44, wear: { cap: 0x4a3a2a, rim: FOX, satchel: 0x5c4028 }, grey: true, beard: true, full: true }),
  /* the crews, home between voyages: some of everybody's coast on them */
  hand1: M({ tunic: 0x7a2f26, bare: true, wear: { fur: WOLF, sash: 0xc09a40 }, beard: true, bulk: 1.16, h: 1.03 }), hand2: M({ tunic: 0x3f4a50, wear: { fur: BEAR }, beard: true, full: true, bulk: 1.18, h: 1.04 }), hand3: M({ tunic: 0x9a8f7a, trim: 0x7a2f26, wear: { cap: 0x3a3028, rim: FOX, sash: 0x7a2f26 }, bulk: 1.04 }), hand4: M({ tunic: 0x4a4036, wear: { scarf: 0xa83a2c, ruff: OTTER }, bald: true, beard: true, full: true, bulk: 1.14 }), hand5: M({ tunic: 0x2f4f6a, trim: 0xc09a40, wear: { fur: SEAL }, beard: true }), hand6: M({ tunic: 0x6e5438, wear: { hood: 0x3a3a34 }, bulk: 1.0 }),
  handw1: S({ tunic: 0x7a3028, wear: { fur: WOLF } }), handw2: S({ tunic: 0x3f4a44, wear: { sash: 0xb98636, ruff: FOX }, hairStyle: 'long' }), handw3: S({ tunic: 0x57504a, wear: { cap: 0x3a3028, rim: HARE }, grey: true }), handw4: S({ tunic: 0x34485c, trim: 0xb99a52, wear: { fur: BEAR }, bulk: 1.08, h: 1.03 }),
  /* coats of Aurenne and Caldmoor on people who gut cod; a purse or two */
  fine1: W({ tunic: 0x2f5a4a, trim: 0xc9a040, wear: { fur: HARE, sash: 0xc9a040 }, hairStyle: 'long' }), fine2: M({ robe: true, tunic: 0x5a2a4a, trim: 0xc9a040, wear: { fur: OTTER }, beard: true, bulk: 1.16 }), fine3: W({ tunic: 0x9a4a3a, trim: 0xe2d5b4, wear: { ruff: FOX, sash: 0x3f6a74 } }),
  /* at home and at the wash */
  wife1: W({ tunic: 0x5c4a3c, wear: { shawl: 0x7a6a54, bib: 0xa89c84 } }), wife2: W({ tunic: 0x4d5150, wear: { kerchief: 0xa84f3a, bib: 0x8c826e } }), wife3: W({ tunic: 0x7a5a34, wear: { fur: WOLF }, hairStyle: 'tail' }), wife4: W({ tunic: 0x54484a, wear: { hood: 0x6b5a44, bib: 0x9a8f7a }, bulk: 1.06 }), man1: M({ tunic: 0x6b5a44, wear: { cap: 0x574536, scarf: 0x47505a } }), man2: M({ tunic: 0x47505a, wear: { hood: 0x5a4a3a }, beard: true }), man3: M({ tunic: 0x8a7a62, wear: { shawl: 0x5c554a }, beard: true }),
  sell1: M({ tunic: 0x6e4a34, wear: { felt: 0x3e342a, bib: 0x8a7f69, ruff: OTTER }, beard: true, bulk: 1.18 }), sell2: W({ tunic: 0x7a4630, wear: { kerchief: 0x9a8f7a, bib: 0xb4a890 }, bulk: 1.1 }), sell3: M({ tunic: 0x47505a, wear: { cap: 0x6e4434, rim: WOLF, bib: 0x6b5a44 }, grey: true, beard: true, full: true }), sell4: W({ tunic: 0x3f5a4a, wear: { fur: SEAL, bib: 0x8c826e } }), sell5: M({ tunic: 0x9a7a4a, wear: { sash: 0x7a2f26, hood: 0x4a4036 }, bulk: 1.12, beard: true }),
  /* the old, who have the seats by the fire, and the young */
  old1: M({ tunic: 0x57504a, grey: true, old: true, beard: true, full: true, wear: { fur: WOLF } }), old2: M({ tunic: 0x6b5a44, grey: true, old: true, beard: true, full: true, wear: { cap: 0x4a3a2a, rim: SEAL } }), old3: M({ tunic: 0x5c4a3c, grey: true, old: true, bald: true, beard: true, full: true, wear: { shawl: 0x7a6a54 } }), old4: M({ tunic: 0x3f4a50, grey: true, old: true, beard: true, wear: { hood: 0x57504a } }),
  oldw1: W({ tunic: 0x4a4540, grey: true, old: true, wear: { coif: 0xb9ae96, fur: HARE } }), oldw2: W({ tunic: 0x5c3a34, grey: true, old: true, wear: { kerchief: 0x57504a, shawl: 0x7a6a54 } }), oldw3: W({ tunic: 0x57504a, grey: true, old: true, wear: { hood: 0x6b5a44 } }),
  boy1: M({ tunic: 0x6b5a44, child: 9, kid: 1, wear: { cap: 0x574536 }, hairs: null }), boy2: M({ tunic: 0x7a4630, child: 7, kid: 0, hairs: null }), boy3: M({ tunic: 0x4d5a62, child: 10, kid: 1, wear: { scarf: 0xa89c84 }, hairs: null }), boy4: M({ tunic: 0x8a7a62, child: 8, kid: 0, wear: { hood: 0x5a4a3a }, hairs: null }),
  girl1: W({ tunic: 0x7a3a2c, child: 8, kid: 2, hairStyle: 'long', hairs: null }), girl2: W({ tunic: 0x5c6468, child: 7, kid: 0, hairStyle: 'tail', hairs: null }), girl3: W({ tunic: 0x6b5a34, child: 10, kid: 2, hairStyle: 'tail', wear: { hood: 0x6e4434 }, hairs: null }),
  watchman: M({ tunic: 0x3a3a34, wear: { hood: 0x2e2b28, fur: WOLF }, beard: true, bulk: 1.08 }),
};
/* wool dyed in one's own yard, and worn: the snow's light makes a bright colour twice as bright, so each is taken down towards grey and darker. The dyers' own and what was taken keep more of theirs */
const worn = (c, bright) => { const q = new THREE.Color(c), g = (q.r + q.g + q.b) / 3, k = bright ? 0.12 : 0.34, f = bright ? 0.66 : 0.62; return q.setRGB((q.r + (g - q.r) * k) * f, (q.g + (g - q.g) * k) * f, (q.b + (g - q.b) * k) * f).getHex(); };
const BRIGHT = new Set(['fish1', 'dye1', 'dye2', 'dye3', 'dye4', 'fine1', 'fine2', 'fine3', 'hand1', 'hand5']), FURS = new Set(['fur', 'ruff', 'rim']);
for (const k in NEW) { const o = NEW[k], b = BRIGHT.has(k); o.tunic = worn(o.tunic, b); if (o.trim) o.trim = worn(o.trim, b); for (const w in o.wear) if (typeof o.wear[w] === 'number') o.wear[w] = FURS.has(w) ? tint(o.wear[w], 0.62) : worn(o.wear[w], b); }
/* one with a fur has a short cape of the same colour under it, so that no shoulder comes through */
for (const k in NEW) { const w = NEW[k].wear; if (w && w.fur && !w.shawl) w.shawl = tint(w.fur, 0.62); LOOKS['mark:' + k] = NEW[k]; }
/* What they put on over that is a matter of where they are (`where`), and no list of people. `cold`, out of doors: sleeves of wool to the wrist on everybody, a hood, a cap or a kerchief on seven in eight, and a fur over the shoulders
   on half; `still`, one who stands or sits at what they do out there: a fur on every one of them. `sat`, one who has a seat anywhere in their day: a coat and breeches, for a gown on a lap ends in a point and shows the hip behind it.
   `bath`: a shift of grey or brown linen, open at the throat with a tie, its sleeves to the elbow, and nothing on the head: the men, the women and the children alike. With none of them, indoors or at a furnace's mouth, they are as the table has them, sleeves up */
const CLOTH = [0x2e2a26, 0x33302e, 0x3a3027, 0x2b3034, 0x35302a, 0x3b2a22, 0x2a302b], PELTS = [WOLF, OTTER, SEAL, BEAR, FOX, HARE].map((c) => tint(c, 0.62)), SHIFT = [0x3f4448, 0x4a3c30, 0x4c4f4e, 0x3a3230];
export const lookName = (k, { cold, still, sat, bath } = {}) => {
  const o = NEW[k]; if (!o) throw new Error('no look ' + k); const name = 'mark:' + k + (bath ? '+bath' : (cold ? (still ? '+still' : '+cold') : '') + (sat && (o.dress || o.robe || o.wear?.bib) ? '+sat' : '')); if (LOOKS[name]) return name;
  const R = rng('mark:wear:' + k), a = R(), b = R(), c = R(), any = (L, x) => L[Math.floor(x * L.length)], q = { ...o, wear: { ...o.wear } }, w = q.wear;
  if (bath) { Object.assign(q, { tunic: any(SHIFT, a), wool: any(SHIFT, a), trim: tint(any(SHIFT, a), 0.8), dress: false, robe: false, skirt: 'tunic', rolled: true, bare: false, wear: { shift: any(SHIFT, a) } }); LOOKS[name] = q; return name; }
  if (sat) { q.dress = q.robe = false; q.skirt = 'tunic'; w.bib = 0; }
  if (cold) {
    q.rolled = q.bare = false; q.wool = c < 0.6 ? o.tunic : any(CLOTH, b); if (w.coif) { w.kerchief = w.coif; w.coif = 0; }
    if (!w.hood && !w.cap && !w.felt && !w.kerchief && a > 0.12) { if (o.woman && a > 0.72) w.kerchief = any(CLOTH, b); else if (a > 0.45 || o.child) w.hood = any(CLOTH, b); else { w.cap = any(CLOTH, b); if (!o.child) w.rim = any(PELTS, c); } q.bald = o.bald; }
    if (o.child) w.shawl = w.shawl || any(CLOTH, c); else if (!w.fur && (still || b < 0.5)) { w.fur = any(PELTS, c); w.shawl = tint(w.fur, 0.62); w.ruff = 0; }
  }
  LOOKS[name] = q; return name;
};

/* ---------------- what they hold ---------------- */
const cod = (B, w, x, y, z, s = 1) => { B.ellipsoid([x, y, z], [0.032 * s, 0.17 * s, 0.05 * s], 0x9aa39a, w, { ws: 6, hs: 5 }); B.box([x, y - 0.19 * s, z], [0.006, 0.045 * s, 0.05 * s], 0x7f887f, w); };
MORE.codpole = (B, w, bar) => { bar([0, 0, -0.75], [0, 0, 0.75], 0.02, 0x6b5136); for (let i = 0; i < 9; i++) cod(B, w, 0, -0.2, -0.66 + i * 0.165, 1); };
MORE.coil = (B, w, bar) => { const P = (i, r, x) => { const a = i / 14 * Math.PI * 2; return [x, Math.sin(a) * r * 1.35, Math.cos(a) * r]; }; for (const [r, x] of [[0.2, -0.035], [0.22, 0], [0.2, 0.035]]) for (let i = 0; i < 14; i++) bar(P(i, r, x), P(i + 1, r, x), 0.022, i % 2 ? 0xa08a62 : 0x8a754e, 5); };
MORE.hides = (B, w) => { for (let i = 0; i < 4; i++) B.box([0, i * 0.045, 0], [0.24 - i * 0.01, 0.024, 0.19 - i * 0.012], [0x7a5a38, 0x5c4630, 0x8a7a62, 0x4a3222][i], w); };
MORE.logs = (B, w, bar) => { for (const [x, y] of [[-0.07, 0], [0.07, 0], [0, 0.11]]) bar([x, y, -0.5], [x, y, 0.5], 0.062, 0x5c4630, 7); };
MORE.bucket = (B, w, bar, drum) => { drum(0, -0.42, -0.14, 0, 0.115, 0.145, 0x7a6248, 10, 'start'); drum(0, -0.34, -0.32, 0, 0.13, 0.132, 0x35332f, 10, false); B.ellipsoid([0, -0.16, 0], [0.135, 0.02, 0.135], 0xdfe7ee, w, { ws: 9, hs: 3 }); bar([-0.14, -0.15, 0], [0, 0, 0], 0.007, 0x3a3630, 4); bar([0.14, -0.15, 0], [0, 0, 0], 0.007, 0x3a3630, 4); };
MORE.knife = (B, w, bar) => { bar([0, 0, 0.05], [0, 0, -0.05], 0.013, 0x5c4028); B.box([0, 0, -0.13], [0.004, 0.016, 0.085], 0xb9c0c6, w); };
MORE.mallet = (B, w, bar, drum) => { bar([0, 0, 0.12], [0, 0, -0.2], 0.014, 0x7a5a36); B.box([0, 0, -0.24], [0.045, 0.075, 0.045], 0x8d7355, w); };
MORE.paddle = (B, w, bar) => { bar([0, 0.75, 0], [0, -0.55, 0], 0.018, 0x7a5a36); B.box([0, -0.68, 0], [0.055, 0.14, 0.012], 0x6b4a34, w); };
MORE.shovel = (B, w, bar) => { bar([0, 0.42, 0], [0, -0.72, 0], 0.017, 0x7a5a36); B.box([0, -0.88, 0.02], [0.14, 0.17, 0.012], 0x8d7355, w); };
MORE.strand = (B, w, bar) => { bar([-0.02, 0, 0.02], [-0.02, 0.05, -1.5], 0.016, 0xa08a62, 5); bar([0.02, 0, 0.02], [0.02, 0.05, -1.5], 0.016, 0x8a754e, 5); };
MORE.line = (B, w, bar) => { bar([0, -0.45, 0.02], [0, 1.5, -0.12], 0.018, 0x9a855c, 5); };
MORE.knitting = (B, w, bar) => { B.box([0, -0.09, 0], [0.075, 0.1, 0.008], 0x8a3a30, w); for (const s of [-1, 1]) bar([s * 0.1, 0.03, 0.03], [-s * 0.03, 0.0, -0.05], 0.004, 0xcfc6b0, 4); };
MORE.carving = (B, w, bar) => { B.ellipsoid([-0.03, 0, 0], [0.026, 0.075, 0.03], 0xcfc6b0, w, { ws: 6, hs: 4 }); B.box([0.05, 0.02, -0.02], [0.05, 0.008, 0.004], 0xb9c0c6, w); };
MORE.bowl = (B, w, bar, drum) => { drum(0, -0.02, 0.05, 0, 0.055, 0.09, 0x7a5a38, 10, 'start'); B.ellipsoid([0, 0.045, 0], [0.082, 0.012, 0.082], 0x9a6a3a, w, { ws: 8, hs: 3 }); };
MORE.horn = (B, w, bar) => { let p = [0.02, -0.12, 0]; for (let i = 1; i < 6; i++) { const t = i / 5, q = [0.02 - 0.06 * t * t, -0.12 + 0.22 * t, -0.05 * t]; bar(p, q, 0.012 + 0.022 * t, i > 4 ? 0xb98636 : 0xcfc0a0, 7); p = q; } };
MORE.mesh = (B, w, bar) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x = -0.3 + i * 0.12, y = -j * 0.1, z = -0.05 - Math.abs(x) * 0.15; if (i < 5) bar([x, y, z], [x + 0.06, y - 0.1, z], 0.004, 0x9a855c, 3); bar([x, y, z], [x - 0.06, y - 0.1, z], 0.004, 0x9a855c, 3); } };

const hold = (at, set, hand, rot) => ({ at, set, hand, rot }), shoulder = (P) => { P.rw = 1; P.rh.set(0.2, 1.4, -0.26); P.rd.set(0, 0.7, -0.7); };
CARRY.codpole = hold([0.2, 1.5, 0], [0.55, 0.42, 0], shoulder); CARRY.logs = hold([0.21, 1.5, 0], [0.5, 0.07, 0], shoulder); CARRY.coil = hold([0.2, 1.2, 0.02], [0.5, 0.06, -0.1], (P) => { P.rw = 1; P.rh.set(0.21, 1.3, -0.2); P.rd.set(0, 0.6, -0.8); }, [0, 0, 0.18]);
CARRY.hides = hold([0, 1.02, -0.32], [0.5, 0.03, -0.1], (P) => { P.rw = P.lw = 1; P.rh.set(0.22, 1.0, -0.34); P.lh.set(-0.22, 1.0, -0.34); P.rd.set(0, 0, -1); }); CARRY.bucket = hold([0.33, 0.78, -0.03], [0.5, 0.43, -0.12], (P) => { P.rw = 1; P.rh.set(0.33, 0.8, -0.04); P.rd.set(0, -1, -0.1); });

/* on the step in a hot pool, the legs out before them under the water */
SEATED.pool = (P, A, e, h, hy) => { A.f0.set(0.1, 0.06, -0.86); A.f1.set(-0.12, 0.05, -0.8); P.lean = -0.08 * e; P.crouch = 0; return hy + (h + 0.09 - hy) * e; };

/* ---------------- what they do ---------------- as `POSE` in Ironhaven's crowd: the hands in the body's own frame, for one standing; one who sits has them lowered by the crowd */
const once = (t, per, a, b, d, e) => { const u = (t / per) % 1; return smooth(a, b, u) * (1 - smooth(d, e, u)); }, two = (P, x, y, z) => { P.rw = P.lw = 1; P.rh.set(x, y, z); P.lh.set(-x, y, z); };
const own = (o) => { for (const k in o) if (!POSE[k]) POSE[k] = o[k]; };
own({
  chat(P, t, c) { POSE.talk(P, t * 0.8, c); },
  sell(P, t, c) { const on = Math.sin(G.t * 0.5 + c.pair) * c.turn > -0.15; if (!on) { POSE.arms(P, t); P.head = -0.05 + 0.05 * Math.sin(t * 1.1); return; } const k = Math.sin(t * 2.4) * 0.5 + 0.5; P.rw = 1; P.rh.set(0.24, 1.16 + 0.14 * k, -0.36); P.rd.set(0, 0.8, -0.8); bare(P, [-0.72, 0.4, -0.5], null, 0.24); P.lean = 0.07; P.twist = Math.sin(t * 0.8) * 0.08; },
  rail(P, t) { two(P, 0.17, 1.13, -0.36); P.rd.set(-1, 0, -0.2); bare(P, [0, -1, 0], [0, -1, 0], 0.34); P.lean = 0.2; P.head = -0.1 + Math.sin(t * 0.27) * 0.07; P.twist = Math.sin(t * 0.19) * 0.08; },
  bench(P, t, c) { onKnees(P); P.head = -0.03 + Math.sin(t * 0.31 + c.i) * 0.05; },
  doze(P, t) { P.rw = P.lw = 1; P.rh.set(0.07, 1.16, -0.22); P.lh.set(-0.08, 1.16, -0.21); P.rd.set(-1, 0.1, -0.1); bare(P, [0, -1, 0], [0, -1, 0]); joined(P, 3); P.head = -0.45 + Math.sin(t * 0.9) * 0.025; },
  meal(P, t, c) { const k = once(t + c.i * 1.7, 5.2, 0.3, 0.45, 0.6, 0.78); P.rw = P.lw = 1; P.rh.set(0.13 - 0.05 * k, 1.29 + 0.2 * k, -0.4 + 0.16 * k); P.rd.set(-0.6, 0.6, -0.1); P.lh.set(-0.18, 1.28, -0.38); P.lean = 0.14; P.head = -0.16 + 0.1 * k; },
  warm(P, t, c) { const r = 0.02 * Math.sin(t * 8) * Math.max(0, Math.sin(t * 0.5 + c.i)); two(P, 0.13, 1.03 + r, -0.4); P.rd.set(-0.4, 0.6, -0.8); bare(P, [0, -0.3, -1], [0, -0.3, -1], 0.12); P.lean = 0.15; P.head = -0.16; },
  play(P, t, c) { const k = Math.abs(Math.sin(t * 4 + c.i)); two(P, 0.3, 1.25 + 0.4 * k, -0.12); P.rd.set(0, 1, 0); bare(P, [-0.3, 0, -1], [0.3, 0, -1], 0.18); P.crouch = 0.12 * (1 - k); },
});
Object.assign(POSE, {
  /* sitting at a fire: hands out to it a while, then on the knees; the talk goes on over it */
  hearth(P, t, c) { const k = smooth(-0.2, 0.4, Math.sin(t * 0.23 + c.i * 2.1)), r = 0.018 * Math.sin(t * 9) * k; onKnees(P); P.rw = P.lw = k; P.rh.set(0.14, 1.265 + r, -0.46); P.lh.set(-0.14, 1.265 - r, -0.45); P.rd.set(-0.3, 0.6, -0.4); bare(P, [0, -0.35, -1], [0, -0.35, -1], 0.14); P.lean = 0.1 * k; P.head = -0.1 + Math.sin(t * 0.31 + c.i) * 0.06; P.twist = 0.12 * Math.sin(t * 0.17 + c.i); },
  /* standing at one with a horn of something hot */
  ale(P, t, c) { const k = once(t + c.i * 2.3, 7, 0.5, 0.6, 0.7, 0.8); P.rw = 1; P.rh.set(0.18 - 0.1 * k, 1.12 + 0.34 * k, -0.33 + 0.1 * k); P.rd.set(-0.5, 0.6, -0.3); P.lw = 0.8; P.lh.set(-0.2, 1.02, -0.05); bare(P, null, [1, -0.1, 0.25], 0.3); P.head = -0.04 + 0.18 * k; P.lean = -0.03 * k; P.twist = 0.08 * Math.sin(t * 0.4 + c.i); },
  /* a cod slit from the throat to the tail on the board, its back taken out, and thrown on the heap */
  split(P, t, c) { const u = ((t + c.i * 0.7) / 4.2) % 1, cut = smooth(0.12, 0.42, u) * (1 - smooth(0.5, 0.56, u)), toss = smooth(0.72, 0.82, u) * (1 - smooth(0.9, 1, u)); P.rw = P.lw = 1; P.lh.set(-0.1 - 0.22 * toss, 1.0 + 0.16 * toss, -0.42); P.rh.set(0.2 - 0.26 * cut, 1.03, -0.42 + 0.03 * Math.sin(cut * 9)); P.rd.set(-0.8, -0.35, -0.5); P.lean = 0.2; P.head = -0.34 + 0.12 * toss; P.twist = -0.16 * toss; },
  /* hung by the tails, two and two, over a pole as high as one can reach */
  peg(P, t, c) { const k = 0.5 - 0.5 * Math.cos(t * 0.9 + c.i); two(P, 0.12, 0.92 + 0.86 * k, -0.36); P.rd.set(0, 0.4 + 0.6 * k, -0.8); P.lean = 0.24 * (1 - k); P.head = -0.25 + 0.55 * k; P.crouch = 0.14 * (1 - k); },
  /* three strands laid into one: the right hand turns them over the left, and both draw back */
  twist(P, t, c) { const a = t * 5 + c.i; P.rw = P.lw = 1; P.rh.set(0.05 + 0.055 * Math.cos(a), 1.1 + 0.055 * Math.sin(a), -0.34); P.lh.set(-0.05, 1.08, -0.5 + 0.05 * Math.sin(t * 0.6)); P.rd.set(-0.2, 0, -1); P.lean = -0.04; P.head = -0.24; },
  /* a rope over a wheel: hand over hand, the weight thrown back at each */
  haul(P, t, c) { const u = (t * 0.62 + (c.o.beat ?? c.i * 0.13)) % 1, k = 0.5 - 0.5 * Math.cos(u * Math.PI * 2); P.rw = P.lw = 1; P.rh.set(0.05, 1.62 - 0.62 * k, -0.36 + 0.06 * k); P.lh.set(-0.05, 1.42 - 0.56 * k, -0.34 + 0.06 * k); P.rd.set(0, 1, -0.1); P.lean = 0.12 - 0.34 * k; P.crouch = 0.3 * k; P.head = 0.16 * (1 - k); },
  /* round and round in a vat */
  stir(P, t) { const a = t * 1.5; P.rw = P.lw = 1; P.rh.set(0.08 + 0.14 * Math.cos(a), 1.34, -0.42 + 0.1 * Math.sin(a)); P.lh.set(-0.04 + 0.14 * Math.cos(a), 1.08, -0.42 + 0.1 * Math.sin(a)); P.rd.set(0, 1, 0); P.lean = 0.14; P.twist = -0.14 * Math.cos(a); P.head = -0.28; },
  /* down a hide on its frame with a two-handled blade */
  scrape(P, t) { const u = (t * 0.5) % 1, k = u < 0.6 ? smooth(0, 0.6, u) : 1 - smooth(0.6, 1, u); two(P, 0.16, 1.45 - 0.62 * k, -0.42); P.rd.set(-1, 0, 0); P.lean = 0.1 + 0.2 * k; P.crouch = 0.18 * k; P.head = -0.16; },
  /* a mallet on a plank, at the height of the breast: three blows and a look at it */
  drive(P, t, c) { const u = ((t + c.i * 0.37) * 0.95) % 4, on = u < 3 ? 1 : 0, v = u % 1, back = on * (smooth(0, 0.55, v) * (1 - smooth(0.62, 0.78, v))); P.rw = P.lw = 1; P.rh.set(0.2 + 0.12 * back, 1.12 + 0.26 * back, -0.46 + 0.32 * back); P.rd.set(-0.2, 0.75 * back, -1); P.lh.set(-0.14, 1.1, -0.5); P.lean = 0.12 - 0.05 * back; P.twist = -0.22 * back; P.head = -0.12; },
  mend(P, t, c) { const k = Math.sin(t * 1.9 + c.i), j = Math.sin(t * 3.8 + c.i); P.rw = P.lw = 1; P.rh.set(0.1 + 0.06 * k, 1.2 + 0.04 * j, -0.32); P.lh.set(-0.12, 1.22, -0.33); P.rd.set(-0.8, 0.3, -0.3); P.lean = 0.12; P.head = -0.32; },
  knit(P, t, c) { const k = Math.sin(t * 5 + c.i); P.rw = P.lw = 1; P.rh.set(0.08, 1.21 + 0.016 * k, -0.29); P.lh.set(-0.08, 1.21 - 0.016 * k, -0.29); P.rd.set(-0.8, 0.4, -0.4); P.head = -0.2 + 0.14 * smooth(0.6, 0.9, Math.sin(t * 0.33 + c.i)); },
  carve(P, t, c) { const k = Math.abs(Math.sin(t * 1.6 + c.i)); P.rw = P.lw = 1; P.lh.set(-0.05, 1.18, -0.29); P.rh.set(0.07 + 0.03 * k, 1.21 - 0.05 * k, -0.32 - 0.04 * k); P.rd.set(-0.7, 0.2, -0.6); P.lean = 0.1; P.head = -0.3; },
  /* the city's snow, over the edge with it */
  dig(P, t) { const u = (t / 3) % 1, down = 1 - smooth(0.3, 0.5, u) + smooth(0.85, 1, u), th = smooth(0.42, 0.6, u) * (1 - smooth(0.72, 0.9, u)); P.rw = P.lw = 1; P.rh.set(0.12 + 0.16 * th, 1.1 - 0.12 * down, -0.2 - 0.05 * th); P.lh.set(-0.06 + 0.2 * th, 0.9 - 0.32 * down + 0.2 * th, -0.52); P.rd.set(-0.3, -0.5, -0.8); P.lean = 0.14 + 0.24 * down; P.twist = -0.5 * th; P.crouch = 0.2 * down; P.head = -0.2; },
  /* a crew's own boasting, and the ones who have heard it */
  boast(P, t, c) { const on = Math.sin(G.t * 0.45 + c.pair) * c.turn > -0.1; if (!on) { POSE.ale(P, t, c); return; } const k = Math.sin(t * 1.7) * 0.5 + 0.5; P.rw = P.lw = 1; P.rh.set(0.3 + 0.14 * k, 1.2 + 0.3 * k, -0.3); P.lh.set(-0.3 - 0.14 * k, 1.2 + 0.26 * k, -0.28); P.rd.set(0, 0.7, -0.7); P.lean = -0.05 + 0.1 * k; P.twist = 0.14 * Math.sin(t * 0.9); P.head = 0.06; },
  /* feet in the hot water */
  /* in the water to the waist: an arm along the stone behind, or both hands under */
  soak(P, t, c) { const k = c.i % 3; P.rw = P.lw = 1; if (k) { P.rh.set(0.5, 1.33, 0.2); P.rd.set(0.6, 0, 0.6); } else { P.rh.set(0.12, 1.0, -0.3); P.rd.set(0, 0, -1); } if (k === 2) { P.lh.set(-0.5, 1.33, 0.2); P.ld && P.ld.set(-0.6, 0, 0.6); } else P.lh.set(-0.12, 1.02, -0.28); P.lean = -0.1; P.head = 0.06 + 0.05 * Math.sin(t * 0.3 + c.i); },
});
for (const k of ['rail', 'bench', 'doze', 'meal', 'warm', 'hearth', 'ale', 'split', 'peg', 'twist', 'haul', 'stir', 'scrape', 'drive', 'mend', 'knit', 'carve', 'dig', 'boast', 'soak', 'play']) BUSY.add(k);
for (const k of ['sell', 'chat', 'boast']) PAIRED.add(k);
Object.assign(PROPS, { split: 'knife', drive: 'mallet', twist: 'strand', haul: 'line', stir: 'paddle', mend: 'mesh', knit: 'knitting', carve: 'carving', dig: 'shovel', ale: 'horn' });
PROPS.supper = 'bowl'; POSE.supper = (P, t, c) => { const k = once(t + c.i * 1.7, 5.2, 0.3, 0.45, 0.6, 0.78); P.rw = P.lw = 1; P.lh.set(-0.05, 1.2 + 0.1 * k, -0.3); P.rh.set(0.09 - 0.05 * k, 1.27 + 0.16 * k, -0.31 + 0.08 * k); P.rd.set(-0.6, 0.5, -0.3); P.lean = 0.1; P.head = -0.24 + 0.12 * k; }; BUSY.add('supper');
