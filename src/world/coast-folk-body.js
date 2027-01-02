/* The Gilded Coast's people, what they wear and what they do with their hands (Session 3736). The bodies, hats, aprons and what
   is carried are Ironhaven's own makers (ironhaven-folk-body.js): this file adds names to their tables. It is a hot place by the
   sea: undyed and dyed linen, straw, arms and shins bare, a sash at the waist, sandals. Colour is the owner's purse: the working
   people wear ochre, olive and faded blue, the Avenue white and clear colours */
import { LOOKS, MORE } from './ironhaven-folk-body.js';
import { bare, joined, onKnees } from '../actors/emptyhand.js';
import { POSE, CARRY, BUSY, PAIRED, PROPS } from './ironhaven-folk-crowd.js';
import { G } from '../game/ctx.js';
const HIP = [[-1, -0.1, 0.25], [1, -0.1, 0.25]];   /* (a palm on each hip) */
import { smooth } from '../core/util.js';

/* ---------------- what they wear ---------------- */
const SKINS = [0xc08a62, 0xa97850, 0x8a5d3c, 0xc99a74, 0x9a6a46, 0x6e4830, 0xb98058], SANDAL = 0x7a5634, STRAW = 0xcdb47a, STRAW2 = 0xb99c5e, WHITE = 0xd9cfb8, BONE = 0xcabd9e;
const HOSE = [0x8a7c62, 0x6f6450, 0x9a8c70], base = { skins: SKINS, boots: SANDAL, hose: HOSE };
const W = (o) => ({ woman: true, dress: true, skirt: 'long', hairStyle: 'bun', bulk: 0.93, shoulders: 0.9, h: 0.955, bare: true, ...base, ...o }), M = (o) => ({ skirt: 'tunic', hairStyle: 'short', bare: true, ...base, ...o });
/* bare shins, and those of the Avenue in sleeves */
const S = (o) => M({ legs: true, ...o, wear: { breech: HOSE[(o.tunic >> 4) % 3], ...o.wear } }), Q = (o) => M({ bare: false, boots: 0x4a3222, ...o });
const NEW = {
  lady1: W({ tunic: 0xe3cd52, wear: { sash: 0x5f8f9c }, trim: 0xb99a52 }), lady2: W({ tunic: 0xd9694a, wear: { straw: STRAW, sash: WHITE }, trim: 0xe2d5b4 }), lady3: W({ tunic: 0x86a8a6, wear: { sash: 0xd8c48a }, trim: 0xe2d5b4, hairStyle: 'tail' }), lady4: W({ tunic: 0xe0c238, wear: { straw: 0xd8c594, sash: 0x9c4a3c } }),
  lady5: W({ tunic: 0xcfc6ae, wear: { sash: 0xa85a4a }, hairStyle: 'long', trim: 0xa85a4a }), lady6: W({ tunic: 0xe07f63, wear: { sash: WHITE }, trim: 0xb99a52 }), lady7: W({ tunic: 0xb9a3b4, wear: { straw: STRAW, sash: 0x6a5a78 } }), lady8: W({ tunic: 0x2f6b4a, wear: { sash: 0xe2d5b4 }, hairStyle: 'tail' }),
  gent1: Q({ tunic: 0x5f7f92, wear: { felt: 0xb8a070, sash: 0xb98636 }, beard: true, trim: 0xb99a52 }), gent2: Q({ tunic: 0xcdbf9c, wear: { straw: STRAW, sash: 0x9c4a3c }, grey: true, beard: true }), gent3: Q({ tunic: 0xc8553c, wear: { sash: 0xe2d5b4 }, trim: 0xb99a52 }), gent4: Q({ tunic: 0x3f6e44, wear: { felt: 0x6a5238, sash: 0xd8c48a }, beard: true }),
  gent5: Q({ tunic: 0xd6ccb4, wear: { felt: 0x8a5a3a, sash: 0x3f6a74 }, bulk: 1.08 }), gent6: Q({ tunic: 0x2c6652, wear: { straw: STRAW, sash: WHITE } }), suitor: Q({ tunic: 0xe0d7c0, wear: { sash: 0xb4553e }, trim: 0xb4553e }), envoy: Q({ robe: true, tunic: 0xb98a3e, wear: { sash: 0x7a2f26 }, beard: true, bulk: 1.1, trim: 0x7a2f26 }),
  merchant1: Q({ robe: true, tunic: 0x6f8f96, wear: { cap: 0xb4553e, sash: 0xd8c48a }, beard: true, bulk: 1.16 }), footman1: Q({ tunic: 0x9e2b26, wear: { sash: 0xd0a040 }, trim: 0xd0a040 }), footman2: Q({ tunic: 0x9e2b26, wear: { sash: 0xd0a040 }, trim: 0xd0a040, beard: true }),
  clerk1: Q({ robe: true, tunic: 0xb8ab8c, wear: { cap: 0x6a4a34, satchel: 0x5c4028 } }), clerk2: Q({ robe: true, tunic: 0xa8a08a, wear: { straw: STRAW2, satchel: 0x4a3222 }, grey: true }), priest: Q({ robe: true, tunic: 0xd8cfba, wear: { sash: 0xb98636 }, bald: true, full: true, beard: true, grey: true }),
  mage1: Q({ robe: true, tunic: 0x2f4f7a, wear: { cap: 0x2a4468, sash: 0xc9a040 }, grey: true, old: true, beard: true, full: true, trim: 0xc9a040 }), scholar1: Q({ robe: true, tunic: 0x4c6680, wear: { cap: 0x34485c }, grey: true, beard: true, full: true }), student1: Q({ robe: true, tunic: 0x5f7a92, wear: { sash: 0xd9cfb8 } }), student2: W({ tunic: 0x5f7a92, wear: { sash: 0xd9cfb8 }, hairStyle: 'tail' }), student3: Q({ robe: true, tunic: 0x546e88, wear: { sash: 0xd9cfb8 }, beard: true }),
  nurse1: W({ tunic: 0x9aa79a, wear: { kerchief: WHITE, bib: WHITE } }), mother1: W({ tunic: 0xc08a4a, wear: { straw: STRAW, bib: BONE } }), mother2: W({ tunic: 0xa9685a, wear: { kerchief: 0xe0d4b8, sash: 0xd3b46c } }), mother3: W({ tunic: 0x8a9160, wear: { kerchief: 0xc9a35a, bib: BONE } }),
  maid1: W({ tunic: 0x7f95a0, wear: { kerchief: WHITE, bib: WHITE } }), maid2: W({ tunic: 0xb9a888, wear: { straw: STRAW, bib: 0xa8b0a0 } }), woman1: W({ tunic: 0xb87450, wear: { straw: STRAW, bib: BONE } }), woman2: W({ tunic: 0x6f93a0, wear: { kerchief: 0xcf9a3a, sash: BONE } }), woman3: W({ tunic: 0xcdb98c, wear: { kerchief: 0xa84f3a, sash: 0x6f7f4a } }), woman4: W({ tunic: 0x8c8472, wear: { kerchief: 0x6f8088 }, grey: true }),
  watergirl: W({ tunic: 0xd2c6a6, wear: { kerchief: 0x5f8f9c, sash: 0x5f8f9c } }), watergirl2: W({ tunic: 0xb98a6a, wear: { sash: 0xe0d4b8 }, hairStyle: 'tail' }), fishwife1: W({ tunic: 0x7a8a8c, wear: { kerchief: 0xb4553e, bib: 0xb8b09a }, bulk: 1.06 }),
  washer1: W({ tunic: 0xa8b2ae, wear: { kerchief: 0xd9cfb8, bib: 0xcfc6ae } }), washer2: W({ tunic: 0xc79a78, wear: { straw: STRAW2, bib: 0xcfc6ae }, bulk: 1.05 }), washer3: W({ tunic: 0x8f9a72, wear: { kerchief: 0xcf9a3a } }),
  man1: S({ tunic: 0xc9a35a, wear: { straw: STRAW2, sash: 0x7a4630 }, beard: true }), man2: M({ tunic: 0x8a9160, wear: { cap: 0xb99c5e } }), porter1: S({ tunic: 0xb8a888, wear: { sash: 0x4f7d8a }, bulk: 1.12, bald: true }), porter2: S({ tunic: 0xa9745a, wear: { cap: 0xd2c6a6, sash: 0xcdbf9c }, bulk: 1.08, beard: true }), baker1: S({ tunic: WHITE, wear: { cap: WHITE, bib: 0xcfc3a6 }, bulk: 1.2 }), sweeper: S({ tunic: 0x9a9276, wear: { straw: STRAW2 }, grey: true, beard: true }),
  gardener1: S({ tunic: 0x7f8f58, wear: { straw: STRAW, bib: 0x9a8a66 }, beard: true }), gardener2: W({ tunic: 0xa8a070, wear: { straw: STRAW, bib: 0x8f9a68 } }),
  /* the quays: striped by a sash and a scarf, shins bare, a cap or nothing */
  sailor1: S({ tunic: 0xd9cfb8, wear: { sash: 0xa83a2c, cap: 0x3f5f74 }, beard: true }), sailor2: S({ tunic: 0x5f88a0, wear: { sash: 0xd8c48a, scarf: 0xa83a2c } }), sailor3: S({ tunic: 0xcfc3a4, wear: { sash: 0x3f5f74, scarf: 0x3f5f74 }, bald: true }), sailor4: S({ tunic: 0x7f9aa6, wear: { sash: 0xa83a2c, cap: 0xa83a2c }, bulk: 1.08, beard: true }), sailor5: S({ tunic: 0xe0d6bc, wear: { sash: 0x6a7d3c } }),
  docker1: S({ tunic: 0xa89472, wear: { sash: 0xa85a3a }, bulk: 1.16, beard: true }), docker2: S({ tunic: 0x7f8a80, wear: { sash: 0xcdb47a, cap: 0xcdb98c }, bulk: 1.12 }), boatman1: S({ tunic: 0xc7b58c, wear: { straw: STRAW2, sash: 0x3f6a74 }, beard: true }), boatman2: S({ tunic: 0x86a0a0, wear: { straw: STRAW } }), angler1: S({ tunic: 0xb9ae94, wear: { straw: STRAW }, grey: true, beard: true }), angler2: S({ tunic: 0x9a6a4a, wear: { straw: STRAW2, sash: 0xcdbf9c } }),
  /* who sells in the market */
  stall1: M({ tunic: 0xb4553e, wear: { straw: STRAW, bib: BONE }, beard: true, bulk: 1.14 }), stall2: W({ tunic: 0xcf9a3a, wear: { kerchief: 0x3f6a74, bib: BONE }, bulk: 1.05 }), stall3: M({ tunic: 0x4f7d8a, wear: { cap: 0xd9cfb8, bib: 0xb9a888 } }), stall4: W({ tunic: 0x8f9a5c, wear: { straw: STRAW2, bib: 0xd2c6a6 } }), stall5: M({ tunic: 0xd6cbb0, wear: { sash: 0xb98636, scarf: 0x7a2f26 }, bald: true, beard: true, bulk: 1.18 }), stall6: W({ tunic: 0xa9685a, wear: { kerchief: 0xe0d4b8, sash: 0x3f6a74 }, grey: true }),
  /* the fields, the mills, the flock */
  hand1: S({ tunic: 0xc7b995, wear: { straw: STRAW } , beard: true }), hand2: W({ tunic: 0xa8916a, wear: { straw: STRAW, bib: BONE } }), hand3: S({ tunic: 0x9a9a78, wear: { straw: STRAW2, sash: 0x8a5238 } }), hand4: S({ tunic: 0xb08a62, wear: { straw: STRAW } }), hand5: W({ tunic: 0x8f8a6a, wear: { kerchief: 0xd2c6a6, bib: 0xb9ae94 } }), hand6: S({ tunic: 0xb7a27c, wear: { straw: STRAW, sash: 0x6f7f4a }, bald: true, beard: true }),
  miller1: M({ tunic: 0xdad2be, wear: { cap: 0xe0d8c4, bib: 0xcfc6ae }, bulk: 1.18, beard: true }), miller2: M({ tunic: 0xcfc6ae, wear: { straw: STRAW, bib: 0xdad2be }, bulk: 1.1 }), shepherd: M({ tunic: 0xa8987a, wear: { straw: STRAW2, satchel: 0x5c4028 }, grey: true, beard: true }),
  /* the old, the night, the children */
  old1: M({ tunic: 0xb0a68c, grey: true, old: true, beard: true, full: true, wear: { straw: STRAW, sash: 0x6f7f8a } }), old2: M({ tunic: 0x8f9890, grey: true, old: true, beard: true, wear: { cap: 0x6a5238 } }), old3: M({ tunic: 0xa39878, grey: true, old: true, beard: true, full: true, wear: { straw: STRAW2 } }), old4: M({ tunic: 0x7f8a90, grey: true, old: true, bald: true, beard: true, full: true, wear: { sash: 0xa07a4a } }),
  oldsailor1: M({ tunic: 0x6f8794, grey: true, old: true, beard: true, full: true, wear: { cap: 0xa83a2c } }), oldsailor2: M({ tunic: 0xb5ab90, grey: true, old: true, beard: true, wear: { cap: 0x3f5f74, sash: 0x7a4630 } }), watchman: Q({ tunic: 0x4f5a62, wear: { felt: 0x3a322a, sash: 0x8a7446 }, beard: true, bulk: 1.06 }), drunk: Q({ tunic: 0xb98a4a, wear: { sash: 0x7a2f26 }, bulk: 1.12, beard: true }),
  boy1: M({ tunic: 0xd2c6a6, child: 9, kid: 1, legs: true, wear: { straw: STRAW } }), boy2: M({ tunic: 0x6f93a0, child: 8, kid: 0, legs: true }), boy3: M({ tunic: 0xb87450, child: 10, kid: 1, legs: true }), boy4: M({ tunic: 0xc9b88e, child: 7, kid: 0, legs: true }), boyfish: M({ tunic: 0x9a9a78, child: 10, kid: 1, legs: true, wear: { straw: STRAW2 } }),
  girl1: W({ tunic: 0xe0d7c0, child: 8, kid: 2, hairStyle: 'long' }), girl2: W({ tunic: 0xc9917c, child: 7, kid: 0, hairStyle: 'tail' }), girl3: W({ tunic: 0xcfb45c, child: 9, kid: 2, hairStyle: 'tail' }), girl4: W({ tunic: 0x9ab0a6, child: 7, kid: 0, hairStyle: 'long' }),
};
/* the rest of the Avenue: eight cuts each way, the cloth of each from this list */
const CLOTH = [0xd9cfb8, 0x6fa3a0, 0xdb7155, 0xdfc040, 0x7f93ae, 0x3a7050, 0x96677a, 0xd9cfb8], TIE = [0x9c4a3c, 0xe0d4b8, 0x3f6a74, 0xe0d4b8, 0xc09a48, 0x7a5a3c, 0xe0d4b8, 0x4f7a88];
for (let i = 0; i < 8; i++) {
  NEW['walkw' + i] = W({ tunic: CLOTH[i], hairStyle: ['bun', 'tail', 'long', 'bun'][i % 4], trim: TIE[i], wear: { sash: TIE[i], ...(i % 3 === 1 ? { straw: STRAW } : i % 4 === 2 ? { kerchief: BONE } : {}) }, bulk: 0.9 + (i % 3) * 0.06 });
  NEW['walkm' + i] = (i % 3 === 0 ? Q : M)({ tunic: CLOTH[(i + 3) % 8], trim: TIE[(i + 5) % 8], wear: { sash: TIE[(i + 5) % 8], ...(i % 3 === 1 ? { straw: STRAW2 } : i % 4 === 2 ? { felt: 0x9a7a52 } : i === 3 ? { cap: 0x7a4630 } : {}) }, beard: i % 2 === 1, grey: i === 6, robe: i === 6, bulk: 0.98 + (i % 3) * 0.06 });
}
/* bare arms come out of a wide sleeve: linen for most, for the rest the gown's own cloth. Porters, dockers and washers go without */
{ let i = 0; for (const k in NEW) { const o = NEW[k]; if (o.bare && !o.child && !/^(porter|docker|washer|sailor3|baker)/.test(k)) o.wear = { ...o.wear, puff: i++ % 3 === 1 ? o.tunic : [WHITE, BONE][i % 2] }; } }
/* as cloth that has been in the sun: a little greyer and darker than the names above */
const FINE = /^(lady|gent|suitor|walk|envoy|merchant)/, sun = (c, m = 0.3) => { const r = c >> 16, g = (c >> 8) & 255, b = c & 255, l = r * 0.3 + g * 0.59 + b * 0.11, f = (v) => Math.round((v + (l - v) * m) * (m < 0.2 ? 0.96 : 0.9)); return (f(r) << 16) | (f(g) << 8) | f(b); };
for (const k in NEW) { const o = NEW[k]; if (!k.startsWith('footman')) { const m = FINE.test(k) ? 0.08 : 0.3; o.tunic = sun(o.tunic, m); for (const w in o.wear) if (w !== 'straw') o.wear[w] = sun(o.wear[w], m); } }
for (const k in NEW) LOOKS['coast:' + k] = NEW[k];
export const lookName = (k) => { if (!NEW[k]) throw new Error('no look ' + k); return 'coast:' + k; };

/* ---------------- what they hold ---------------- */
const parasol = (hex, rib) => (B, w, bar) => {
  bar([0, -0.18, 0], [0, 1.02, 0], 0.011, 0x6b4a2c); B.ellipsoid([0, 1.05, 0], [0.02, 0.05, 0.02], 0xc09a48, w, { ws: 6, hs: 4 });
  const N = 16, r = 0.62, first = B.pos.length / 3; const dark = (c) => new THREE.Color(c).multiplyScalar(0.62).getHex();
  /* sixteen gores, dipping a little between the ribs; and the same again seen from under, in its own shade */
  for (const under of [0, 1]) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, c = i % 4 === 0 ? rib : hex, m = under ? dark(c) : c, q = (t, k, y) => [Math.cos(t) * k, y - under * 0.012, Math.sin(t) * k], f = B.pos.length / 3; for (const p of [[0, 1.02, 0], q(a, r * 0.6, 0.9), q(b, r * 0.6, 0.9), q(a, r, 0.73), q(b, r, 0.73)]) B.vert(p[0], p[1] - (under && p[0] === 0 ? 0.012 : 0), p[2], m, w); if (under) B.ind.push(f, f + 1, f + 2, f + 1, f + 3, f + 2, f + 2, f + 3, f + 4); else B.ind.push(f, f + 2, f + 1, f + 1, f + 2, f + 3, f + 2, f + 4, f + 3); }
  void first;
};
MORE.parasol = parasol(0xe6dcc4, 0xcfb98a); MORE.parasol2 = parasol(0xc97a62, 0xe6dcc4); MORE.parasol3 = parasol(0x7fa6ac, 0xe6dcc4);
MORE.jar = (B, w, bar, drum) => { const c = 0xb0643a, d = 0x8a4a2a; drum(0, -0.2, 0.0, 0, 0.07, 0.135, c, 10, 'start'); drum(0, 0.0, 0.12, 0, 0.135, 0.12, c, 10, false); drum(0, 0.12, 0.2, 0, 0.12, 0.05, c, 10, false); drum(0, 0.2, 0.27, 0, 0.05, 0.065, d, 10); for (const s of [-1, 1]) { bar([s * 0.05, 0.24, 0], [s * 0.125, 0.18, 0], 0.012, d, 5); bar([s * 0.125, 0.18, 0], [s * 0.122, 0.08, 0], 0.012, d, 5); } };
MORE.crook = (B, w, bar) => { bar([0, 0, 0], [0, 1.45, 0], 0.016, 0x6b4f32); const P = []; for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 1.25; P.push([0, 1.45 + Math.sin(a) * 0.09, -0.09 + Math.cos(a) * 0.09]); } for (let i = 0; i < 6; i++) bar(P[i], P[i + 1], 0.014, 0x6b4f32, 5); };
MORE.rod = (B, w, bar) => { bar([0, -0.35, 0.28], [0, 0.6, -1.3], 0.014, 0x8a6a3c); bar([0, 0.6, -1.3], [0, 1.15, -2.6], 0.007, 0x7a5a30, 5); bar([0, 1.15, -2.6], [0, -3.35, -2.75], 0.0035, 0xd8d2c0, 3); B.ellipsoid([0, -3.3, -2.75], [0.03, 0.04, 0.03], 0xa83a2c, w, { ws: 6, hs: 4 }); };
/* its length is along y, its head down; hung between the two hands */
MORE.scythe = (B, w, bar) => { bar([0, 0.42, 0], [0, -0.92, 0], 0.017, 0x7a5a36); const P = []; for (let i = 0; i <= 6; i++) { const a = i / 6; P.push([-0.78 * a, -0.92 - 0.02 * a, -0.2 * Math.sin(a * 2.2)]); } for (let i = 0; i < 6; i++) bar(P[i], P[i + 1], 0.02 - i * 0.0025, 0xa9adab, 4); };

const hold = (at, set, hand, rot) => ({ at, set, hand, rot });
for (const k of ['parasol', 'parasol2', 'parasol3']) CARRY[k] = hold([0.17, 1.16, -0.2], null, (P) => { P.rw = 1; P.rh.set(0.17, 1.12, -0.2); P.rd.set(0, 1, 0); }, [0.06, 0, -0.1]);
CARRY.jar = hold([0.24, 1.56, 0.02], [0.45, 0.2, -0.2], (P) => { P.rw = 1; P.rh.set(0.33, 1.6, -0.05); P.rd.set(-0.3, 0.9, 0); });
CARRY.tabor = { at: [0, 0, 0], hand() {} };
CARRY.crook = hold([0.33, 0, -0.26], [0.33, 0, -0.26], (P) => { P.rw = 1; P.rh.set(0.33, 1.16, -0.25); P.rd.set(0, 0, -1); });

/* ---------------- what they do ----------------
   As `POSE` in Ironhaven's crowd: the hands in the body's own frame, for one standing; one who sits has them lowered by the crowd */
const once = (t, per, a, b, d, e) => { const u = (t / per) % 1; return smooth(a, b, u) * (1 - smooth(d, e, u)); };
Object.assign(POSE, {
  /* over a price: one holds up fingers, one spreads both hands and shakes their head */
  sell(P, t, c) {
    const on = Math.sin(G.t * 0.5 + c.pair) * c.turn > -0.15; if (!on) { if (c.i % 2) POSE.arms(P, t); else { P.rw = 1; P.rh.set(0.22, 1.02, -0.02); P.rd.set(-0.6, -0.4, 0.4); P.lw = 1; P.lh.set(-0.22, 1.02, -0.02); bare(P, HIP[0], HIP[1], 0.3); } P.head = -0.05 + 0.05 * Math.sin(t * 1.1); return; }
    const k = Math.sin(t * 2.4) * 0.5 + 0.5, wide = c.i % 3 === 0; P.rw = 1; P.rh.set(0.24 + (wide ? 0.12 * k : 0), 1.16 + 0.14 * k, -0.36); P.rd.set(0, wide ? 0.2 : 1, -0.8); if (wide) { P.lw = 1; P.lh.set(-0.24 - 0.12 * k, 1.16 + 0.14 * k, -0.34); } bare(P, wide ? [-0.5, 0.75, -0.45] : [-0.72, 0.4, -0.5], wide ? [0.5, 0.75, -0.45] : null, 0.24); P.lean = 0.07; P.twist = Math.sin(t * 0.8) * 0.08; P.head = wide ? Math.sin(t * 5) * 0.03 : 0;
  },
  chat(P, t, c) { POSE.talk(P, t * 0.8, c); },
  rail(P, t) { P.rw = P.lw = 1; P.rh.set(0.17, 1.13, -0.36); P.lh.set(-0.17, 1.13, -0.36); P.rd.set(-1, 0, -0.2); bare(P, [0, -1, 0], [0, -1, 0], 0.34); P.lean = 0.24; P.head = -0.1 + Math.sin(t * 0.27) * 0.07; P.twist = Math.sin(t * 0.19) * 0.08; },
  bench(P, t, c) { onKnees(P); P.head = -0.03 + Math.sin(t * 0.31 + c.i) * 0.05; },
  doze(P, t) { P.rw = P.lw = 1; P.rh.set(0.07, 1.16, -0.22); P.lh.set(-0.08, 1.16, -0.21); P.rd.set(-1, 0.1, -0.1); bare(P, [0, -1, 0], [0, -1, 0]); joined(P, 3); P.head = -0.45 + Math.sin(t * 0.9) * 0.025; },
  meal(P, t, c) { const k = once(t + c.i * 1.7, 5.2, 0.3, 0.45, 0.6, 0.78); P.rw = P.lw = 1; P.rh.set(0.13 - 0.05 * k, 1.29 + 0.2 * k, -0.4 + 0.16 * k); P.rd.set(-0.6, 0.6, -0.1); P.lh.set(-0.18, 1.28, -0.38); P.lean = 0.14; P.head = -0.16 + 0.1 * k; },
  fish(P, t) { const k = once(t, 9, 0.5, 0.56, 0.6, 0.7); P.rw = P.lw = 1; P.rh.set(0.13, 1.2 + 0.05 * k, -0.34); P.lh.set(-0.05, 1.27 + 0.05 * k, -0.46); P.rd.set(0, 0.35, -0.9); P.head = -0.22; P.lean = 0.06; },
  wash(P, t) { const k = Math.sin(t * 4.2), k2 = Math.sin(t * 4.2 + 1.7); P.rw = P.lw = 1; P.rh.set(0.12, 0.78, -0.52 + k * 0.07); P.lh.set(-0.12, 0.78, -0.52 + k2 * 0.07); P.rd.set(0, -0.3, -1); P.lean = 0.34; P.head = -0.35; },
  /* a long slow swing from the right to the left and back, every reaper's at the same moment */
  reap(P) { const u = (G.t / 3.4) % 1, k = u < 0.45 ? 1 - 2 * smooth(0, 0.45, u) : -1 + 2 * smooth(0.5, 1, u); P.rw = P.lw = 1; P.rh.set(0.12 + 0.24 * k, 0.98, -0.34 + 0.05 * Math.abs(k)); P.lh.set(-0.2 + 0.2 * k, 1.16, -0.22); P.rd.set(-0.7, -0.4, -0.5); P.lean = 0.24; P.twist = -0.42 * k; P.head = -0.24; },
  /* crumbs out of the left hand's hollow, thrown low */
  feed(P, t) { const k = once(t, 3.8, 0.3, 0.42, 0.5, 0.75); P.lw = P.rw = 1; P.lh.set(-0.12, 1.08, -0.26); P.rh.set(-0.02 + 0.3 * k, 1.12 - 0.06 * k, -0.27 - 0.26 * k); P.rd.set(0.2 * k, -0.3, -1); P.lean = 0.12 + 0.06 * k; P.head = -0.28; },
  /* a jar dipped into the basin and lifted out */
  fill(P, t) { const k = 0.5 - 0.5 * Math.cos(t * 0.8); P.rw = P.lw = 1; P.rh.set(0.12, 1.1 - 0.22 * k, -0.42 - 0.08 * k); P.lh.set(-0.12, 1.1 - 0.22 * k, -0.42 - 0.08 * k); P.rd.set(0, 0, -1); P.lean = 0.18 + 0.26 * k; P.head = -0.25; },
  splash(P, t) { const k = Math.abs(Math.sin(t * 5)); P.rw = P.lw = 1; P.rh.set(0.18, 0.95 + 0.3 * k, -0.4); P.lh.set(-0.18, 0.95 + 0.3 * (1 - k), -0.4); P.rd.set(0, 0.2, -1); bare(P, [0, -1, -0.2], [0, -1, -0.2], 0.16); P.lean = 0.2; },
  play(P, t, c) { const k = Math.abs(Math.sin(t * 4 + c.i)); P.rw = P.lw = 1; P.rh.set(0.3, 1.25 + 0.4 * k, -0.12); P.lh.set(-0.3, 1.25 + 0.4 * k, -0.12); P.rd.set(0, 1, 0); bare(P, [-0.3, 0, -1], [0.3, 0, -1], 0.18); P.crouch = 0.12 * (1 - k); },
  sway(P, t) { P.lean = 0.1 + 0.1 * Math.sin(t * 0.7); P.twist = 0.18 * Math.sin(t * 0.9); P.head = -0.2 + 0.12 * Math.sin(t * 0.6); P.rw = 1; P.rh.set(0.32, 1.0 + 0.1 * Math.sin(t), -0.2); P.rd.set(0, 0, -1); },
});
/* the south court's (Session 3786). What is on there at this moment (the bar of the tune, where the bowl is, a cheer) is `G.coastfolk.court` (coast-court-life.js) */
const court = () => (G.coastfolk && G.coastfolk.court) || null, two = (P, x, y, z) => { P.rw = P.lw = 1; P.rh.set(x, y, z); P.lh.set(-x, y, z); };
Object.assign(POSE, {
  /* a quarrel over a price: one has the floor, points, throws up both hands; the other shakes their head with their arms folded, and then it is their turn */
  argue(P, t, c) {
    const on = Math.sin(G.t * 0.7 + c.pair) * c.turn > 0; if (!on) { POSE.arms(P, t); P.head = -0.02; P.twist = 0.1 * Math.sin(t * 3.4); P.lean = -0.05; return; }
    const u = (t * 0.42) % 1, up = smooth(0.55, 0.68, u) * (1 - smooth(0.9, 1, u)), jab = Math.max(0, Math.sin(t * 7)) * (1 - up); P.rw = 1; P.rh.set(0.16 + 0.24 * up, 1.22 + 0.32 * up, -0.42 - 0.13 * jab + 0.12 * up); P.rd.set(0, up, -1); P.lw = 1; P.lh.set(-0.24 - 0.16 * up, 1.06 + 0.46 * up, -0.2 - 0.1 * up); P.lean = 0.13 - 0.14 * up; P.twist = 0.1 * jab; P.head = 0.04;
  },
  /* hands together on the tune's beat, the knees giving a little with it */
  clap(P, t, c) { const k = court() ? court().beat : (t * 1.86) % 1, w = 0.03 + 0.15 * Math.sin(Math.PI * k), soft = c.i % 4 === 1; two(P, w, (soft ? 1.12 : 1.26) + (c.i % 3) * 0.03, -0.32); P.rd.set(0, 0.8, -0.6); P.crouch = 0.05 * (1 - Math.sin(Math.PI * k)); P.twist = 0.07 * Math.sin(G.t * 1.17 + (c.i % 2) * 0.4); P.lean = 0.03; },
  /* a pipe in the left hand and a stick in the right for the drum at the hip, and his foot going */
  pipe(P, t) { const k = court() ? court().beat : (t * 1.86) % 1, hit = Math.exp(-7 * k); P.lw = P.rw = 1; P.lh.set(-0.045, 1.345 + 0.008 * Math.sin(t * 17), -0.265); P.rh.set(0.1, 1.05 + 0.13 * (1 - hit), -0.33); P.rd.set(-0.4, -0.5, -0.8); P.lean = 0.03 + 0.03 * Math.sin(G.t * 1.17); P.twist = 0.09 * Math.sin(G.t * 1.17); P.head = -0.05; P.crouch = 0.04 * hit; },
  /* hand in hand with whoever is across from them */
  dance(P, t, c) { const k = court() ? court().beat : (t * 1.86) % 1, h = Math.abs(Math.sin(Math.PI * k)); two(P, 0.27, 1.2 + 0.06 * h, -0.33); P.rd.set(0, 0.2, -1); P.crouch = 0.09 * (1 - h); P.twist = 0.1 * Math.sin(G.t * 1.17 + c.i); P.lean = -0.04; },
  run(P, t, c) { const k = Math.sin(t * 9); P.rw = P.lw = 0.8; P.rh.set(0.24, 1.1 + 0.1 * k, -0.2 - 0.1 * k); P.lh.set(-0.24, 1.1 - 0.1 * k, -0.2 + 0.1 * k); if (c.spot && c.spot.n === 1) { P.rw = 1; P.rh.set(0.12, 1.24, -0.45); } P.lean = 0.16; },
  /* over a wide pan: stirred round, and now and then a ladleful handed across */
  ladle(P, t) { const u = (t / 7) % 1, k = smooth(0.6, 0.72, u) * (1 - smooth(0.86, 0.96, u)), a = t * 2.4; P.rw = P.lw = 1; P.rh.set(0.1 + 0.09 * Math.cos(a) * (1 - k) + 0.14 * k, 1.16 + 0.12 * k, -0.42 + 0.06 * Math.sin(a) * (1 - k) - 0.14 * k); P.rd.set(0, -0.5, -0.8); P.lh.set(-0.2, 1.05, -0.36); P.lean = 0.17; P.twist = -0.16 * k; P.head = -0.24 + 0.26 * k; },
  warm(P, t, c) { const r = 0.02 * Math.sin(t * 8) * Math.max(0, Math.sin(t * 0.5 + c.i)); two(P, 0.13, 1.03 + r, -0.4); P.rd.set(-0.4, 0.6, -0.8); bare(P, [0, -0.3, -1], [0, -0.3, -1], 0.12); P.lean = 0.15; P.head = -0.16; },
  /* at the strip: arms folded while it runs, a hand up when it lies well */
  watch(P, t, c) { const q = court(), k = q && q.cheer > 0 ? Math.min(1, q.cheer * 2.5) : 0; if (k <= 0) { if (c.i % 3 === 1) { P.rw = P.lw = 0.9; P.rh.set(0.23, 1.0, 0.02); P.lh.set(-0.23, 1.0, 0.02); P.rd.set(-0.5, -0.4, 0.5); bare(P, HIP[0], HIP[1], 0.3); } else POSE.arms(P, t); P.head = -0.16; P.lean = 0.05; return; } const w = 0.06 * Math.sin(t * 13); P.rw = 1; P.rh.set(0.3, 1.2 + 0.52 * k + w, -0.12); P.rd.set(0, 1, 0); if (c.i % 2) { P.lw = 1; P.lh.set(-0.3, 1.2 + 0.5 * k - w, -0.12); } P.crouch = 0.06 * Math.abs(Math.sin(t * 6.5)); P.head = 0.08; },
  /* the one who throws: he weighs it, swings, lets it go low, and stays bent watching it */
  bowl(P, t) {
    const u = court() ? court().bowl : 9, down = smooth(1.9, 2.7, u) * (1 - smooth(4.2, 5.2, u)), back = smooth(1.9, 2.4, u) * (1 - smooth(2.55, 2.85, u)), out = smooth(2.6, 2.95, u) * (1 - smooth(3.6, 4.6, u)), w = u < 1.9 ? 0.03 * Math.sin(t * 4) : 0;
    P.rw = 1; P.rh.set(0.22, 1.1 + w - 0.42 * down + 0.3 * out, -0.3 + 0.62 * back - 0.24 * out); P.rd.set(0, -0.3, -1); P.lw = 1; P.lh.set(-0.2, 1.02 - 0.3 * down, -0.18); P.crouch = 0.42 * down; P.lean = 0.06 + 0.36 * down; P.head = 0.1 * down - 0.1;
  },
});
for (const k of ['argue', 'clap', 'pipe', 'dance', 'run', 'ladle', 'warm', 'bowl']) BUSY.add(k); PAIRED.add('argue');
MORE.pipe = (B, w, bar, drum) => { bar([0, 0.13, 0.09], [0, -0.17, -0.1], 0.013, 0x6b4a2c); };
MORE.tabor = (B, w, bar, drum) => { drum(0.03, 0.8, 0.95, -0.27, 0.12, 0.12, 0x8a3a30, 14); drum(0.03, 0.95, 0.965, -0.27, 0.127, 0.127, 0xd8c9a0, 14); drum(0.03, 0.785, 0.8, -0.27, 0.127, 0.127, 0xb98a4a, 14); bar([0.1, 0.96, -0.24], [0.13, 1.36, -0.08], 0.008, 0x5c4028, 5); bar([-0.04, 0.96, -0.22], [-0.13, 1.36, -0.08], 0.008, 0x5c4028, 5); };
MORE.ladle = (B, w, bar) => { bar([0, 0.12, 0.06], [0, -0.22, -0.13], 0.011, 0x7a5a36); B.ellipsoid([0, -0.24, -0.15], [0.05, 0.03, 0.05], 0x5a4426, w, { ws: 7, hs: 4 }); };
Object.assign(PROPS, { pipe: 'pipe', ladle: 'ladle' });
for (const k of ['bench', 'doze', 'meal', 'fish', 'fill', 'rail', 'wash', 'reap', 'feed']) BUSY.add(k);
PAIRED.add('sell'); PAIRED.add('chat');
/* what is in their hands only while they are at it: drawn from where the hands have come to */
Object.assign(PROPS, { fish: 'rod', fill: 'jar', reap: 'scythe' });   /* (the broom and the book are everybody's: ironhaven-folk-crowd.js; Session 3768) */
