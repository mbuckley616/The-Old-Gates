/* global THREE */
// How the eight treasures look (Session 3859): what each is by itself, in the pack and lying on the ground, and the two that are held.
// It is fetched after the start (game/late-all.js) and hangs its rows in the tables of things.js and gear.js. The cloak's cloth is
// a row of cloaks.js, and the circlet, the gloves and the boots as they are worn are in figure-wear.js, by `circlet`, `gauntletHorn`
// and `bootFur`. Colours and shapes are first guesses.
import { THINGS } from './things.js';
import { HELD } from './gear.js';

const PI = Math.PI, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t;
const ring = (r, y, z, n = 24) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; });
const BRASS = 0xb98a3c, SOOT = 0x2b2a2c, GOLD = 0xe8b64c, HORN = 0xe2d3a8;

/* the pilot's needle: a brass case with its lid up, a pale dial with a wind-rose and no letters on it, the needle alight at its point */
THINGS.captains_needle = { size: 0.11, up: 0.3, yaw: 0.3, sway: 0.8, draw(M) {
  M.put([0, -0.12, 0], [PI / 2, 0, 0], 1, () => {
    M.metal(BRASS, { gloss: 0.6 }).lathe([[0.001, -0.09], [0.3, -0.09], [0.37, -0.06], [0.385, 0], [0.385, 0.05], [0.36, 0.075], [0.33, 0.075], [0.325, 0.03]], 44);
    M.ink(0xe9dfc2, { gloss: 0.3, jit: 0 }).lathe([[0.326, 0.03], [0.2, 0.031], [0.001, 0.032]], 36);
  });
  const Z = 0.036;
  M.ink(0x274a5c, { jit: 0 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, l = i % 2 ? 0.14 : 0.24, w = 0.032; M.stroke([[0, -0.12, Z], [Math.cos(a) * l * 0.5 - Math.sin(a) * w * 0.2, -0.12 + Math.sin(a) * l * 0.5, Z], [Math.cos(a) * l, -0.12 + Math.sin(a) * l, Z]], i % 2 ? 0.008 : 0.013); }
  M.ink(0x6d5a3a, { jit: 0 }); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r = i % 4 ? 0.29 : 0.272; M.stroke([[Math.cos(a) * r, -0.12 + Math.sin(a) * r, Z], [Math.cos(a) * 0.312, -0.12 + Math.sin(a) * 0.312, Z]], 0.004); }
  M.put([0, -0.12, 0.062], [0, 0, 0.7], 1, () => { M.metal(0xdfe8ee, { gloss: 0.8 }).plate([[0, 0.26], [0.034, 0], [-0.034, 0]], 0.012, [0, 0, 0], 0.003); M.metal(0x3b4a56).plate([[0, -0.2], [0.034, 0], [-0.034, 0]].reverse(), 0.012, [0, 0, 0], 0.003); M.ink(0x9fe6ff, { glow: 1, jit: 0 }).ball(0.026, [0, 0.245, 0.006], { seg: 10 }); M.metal(BRASS).ball(0.028, [0, 0, 0.008], { seg: 10 }); });
  /* the lid, thrown back on its hinge, a ship scratched inside it */
  M.put([0, 0.285, -0.02], [-0.42, 0, 0], 1, () => {
    M.put([0, 0.37, 0], [PI / 2, 0, 0], 1, () => M.metal(BRASS, { gloss: 0.6 }).lathe([[0.001, -0.07], [0.25, -0.055], [0.35, -0.02], [0.385, 0.01], [0.37, 0.025], [0.345, 0.0], [0.24, -0.034], [0.001, -0.045]], 44));
    M.ink(0x5a3d14, { jit: 0 }).stroke([[-0.17, 0.27, -0.022], [-0.1, 0.23, -0.028], [0.08, 0.23, -0.028], [0.17, 0.29, -0.02]], 0.008).stroke([[-0.02, 0.24, -0.026], [-0.02, 0.53, -0.02]], 0.007).stroke([[0.0, 0.51, -0.02], [0.13, 0.36, -0.022], [0.0, 0.3, -0.026], [0.0, 0.51, -0.02]], 0.006).stroke([[-0.04, 0.46, -0.022], [-0.13, 0.33, -0.022], [-0.04, 0.3, -0.026], [-0.04, 0.46, -0.022]], 0.006);
  });
  M.metal(BRASS).box(0.18, 0.05, 0.06, [0, 0.275, -0.03], 0.012); M.tube(ring(0.055, -0.565, 0, 16), 0.013, { shut: true, n: 20, seg: 6 }).ball(0.03, [0, -0.508, 0], { seg: 8 });
} };

/* the lantern from the lighthouse: soot-black iron, four panes, a pale flame, a hooded lid and a ring to hang it by */
THINGS.keepers_lantern = { size: 0.2, up: 0.12, yaw: 0.4, draw(M) {
  const iron = { gloss: 0.3, jit: 0.06 };
  M.ink(SOOT, iron).lathe([[0.001, -0.5], [0.25, -0.5], [0.27, -0.47], [0.27, -0.42], [0.21, -0.38], [0.205, -0.33], [0.001, -0.33]], 8);
  M.ink(0xffd890, { glow: 0.75, jit: 0, tint: (c, x, y) => { const k = Math.max(0, 1 - Math.abs(y + 0.1) / 0.28); c.multiplyScalar(0.42 + 0.58 * k); return 0.35 + 0.55 * k; } }).lathe([[0.165, -0.33], [0.175, -0.1], [0.165, 0.13]], 8);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU, c = Math.cos(a) * 0.196, s = Math.sin(a) * 0.196; M.ink(SOOT, iron).tube([[c, -0.36, s], [c, 0.16, s]], 0.019, { seg: 6, n: 2 }); }
  M.metal(BRASS, { gloss: 0.5 }); for (const y of [-0.31, -0.1, 0.12]) M.tube(Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [Math.cos(a) * 0.207, y, Math.sin(a) * 0.207]; }), 0.011, { shut: true, n: 24, seg: 6 });
  M.ink(SOOT, iron).lathe([[0.001, 0.14], [0.255, 0.14], [0.262, 0.165], [0.2, 0.25], [0.12, 0.31], [0.1, 0.33], [0.1, 0.38], [0.125, 0.385], [0.115, 0.415], [0.04, 0.45], [0.001, 0.455]], 8);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M.ink(0xffc46a, { glow: 0.7, jit: 0 }).box(0.03, 0.03, 0.012, [Math.sin(a) * 0.098, 0.355, Math.cos(a) * 0.098], 0.002, [0, a, 0]); }
  M.metal(BRASS).tube(ring(0.1, 0.545, 0, 18), 0.015, { shut: true, n: 26, seg: 6 });
} };

/* thirteen thin leaves of gold on a band, the tallest over the brow, and a row of dew-drops of pale stone */
THINGS.dawn_circlet = { size: 0.2, up: 0.16, yaw: 0.25, draw(M) {
  const R = 0.42, RZ = 0.48, at = (a, y, o = 0) => [Math.sin(a) * (R + o), y, Math.cos(a) * (RZ + o)];
  M.metal(GOLD, { gloss: 0.7 }).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, q = v * TAU, p = at(a, 0.02 * Math.cos(a) - 0.1 + 0.03 * Math.cos(q), 0.012 * Math.sin(q)); return p; }, 60, 8);
  for (let i = -6; i <= 6; i++) {
    const a0 = i * 0.27, k = 1 - 0.5 * Math.abs(i) / 6, h = 0.32 * k + 0.06, w = 0.085 * (0.6 + 0.4 * k), y0 = 0.02 * Math.cos(a0) - 0.08;
    M.metal(i % 2 ? GOLD : 0xf2cd78, { gloss: 0.8, crease: 1.2 }).sheet((u, v) => { const e = u * 2 - 1, ww = w * Math.sin(PI * Math.min(0.985, 0.1 + 0.89 * v)), a = a0 + e * ww / R + i * 0.02 * v; return at(a, y0 + h * v + 0.012 * (1 - e * e), 0.02 + 0.05 * Math.sin(v * 2.6) + 0.018 * (1 - Math.abs(e))); }, 8, 14);
    M.metal(0xa9771f, { gloss: 0.4 }).tube(Array.from({ length: 6 }, (_, j) => at(a0 + i * 0.02 * j / 5, y0 + h * 0.92 * j / 5 + 0.012, 0.044 + 0.05 * Math.sin(j / 5 * 0.92 * 2.6))), (t) => 0.007 * (1 - t) + 0.002, { seg: 5, n: 8 });
    if (i < 6) M.ink(0xfff1dc, { gloss: 1, jit: 0 }).ball(0.017, at(a0 + 0.135, 0.02 * Math.cos(a0) - 0.052, 0.03), { seg: 10 });
  }
} };

/* two gloves of goatskin laid with their backs up, claws of horn over the knuckles, laced up the wrist */
THINGS.crag_gloves = { size: 0.36, up: 0.18, yaw: 0.2, sway: 0.7, draw(M) {
  const one = () => {
    M.ink(0x7a5634, { gloss: 0.12, jit: 0.06 }).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, w = [0.15, 0.135, 0.11, 0.1, 0.135, 0.145, 0.13, 0.07][Math.min(7, Math.round(v * 7))], t = v * 7, i = Math.min(6, Math.floor(t)), W = [0.15, 0.135, 0.11, 0.1, 0.135, 0.145, 0.13, 0.07], r = mix(W[i], W[i + 1], t - i); return [Math.cos(a) * (v === 1 ? 0 : r || w), mix(-0.46, 0.2, v), Math.sin(a) * (v === 1 ? 0 : r * 0.6)]; }, 24, 28);
    for (const [x, y, l, a] of [[-0.1, 0.13, 0.17, -0.1], [-0.034, 0.16, 0.22, -0.03], [0.034, 0.155, 0.205, 0.04], [0.098, 0.12, 0.15, 0.12]]) {
      M.ink(0x6b4a2c, { gloss: 0.12, jit: 0.05 }).tube([[x, y - 0.06, 0], [x + a * l * 0.5, y + l * 0.55, 0.02], [x + a * l, y + l, -0.02]], (t) => 0.04 * (t > 0.8 ? Math.sqrt(1.001 - ((t - 0.8) / 0.2) ** 2) : 1), { n: 12, seg: 9 });
      M.ink(HORN, { gloss: 0.6, jit: 0.03, tint: (c, p, q) => { if (q > y + l * 0.5) c.multiplyScalar(0.72); } }).tube([[x, y - 0.05, 0.075], [x + a * l * 0.5, y + l * 0.35, 0.125], [x + a * l, y + l * 0.85, 0.1], [x + a * l * 1.1, y + l * 1.12, 0.045]], (t) => 0.036 * (1 - t) ** 0.7 + 0.003, { n: 14, seg: 8 });
    }
    M.ink(0x6b4a2c, { gloss: 0.12 }).tube([[0.09, -0.06, 0.02], [0.18, 0.02, 0.04], [0.215, 0.13, 0.03]], (t) => 0.043 * (t > 0.8 ? Math.sqrt(1.001 - ((t - 0.8) / 0.2) ** 2) : 1), { n: 12, seg: 9 });
    M.ink(0x3d2816, { jit: 0.05 }).tube([[-0.14, 0.07, 0.075], [0, 0.085, 0.1], [0.14, 0.06, 0.075]], 0.017, { n: 12, seg: 6 });
    M.ink(HORN, { jit: 0.05 }); for (let i = 0; i < 4; i++) { const y = -0.4 + i * 0.075, w = 0.05; M.tube([[-w, y, 0.09], [w, y + 0.055, 0.086]], 0.01, { n: 3, seg: 5 }).tube([[w, y, 0.09], [-w, y + 0.055, 0.086]], 0.01, { n: 3, seg: 5 }); }
    M.ink(0x18110b).sheet((u, v) => { const a = (u === 1 ? 0 : u) * TAU, r = 0.145 * (1 - v); return [Math.cos(a) * r, -0.45 + 0.03 * v, Math.sin(a) * r * 0.6]; }, 18, 2);
  };
  M.put([-0.2, -0.02, 0], [0, 0, 0.14], 1, one); M.put([0.2, 0.02, 0.05], [0, 0, -0.16], [-1, 1, 1], one);
} };

/* a pair of tall boots, the fur outside and lying one way, dark with oil */
THINGS.otter_boots = { size: 0.5, up: 0.16, yaw: -0.35, sway: 0.8, draw(M) {
  const one = () => {
    const wet = { gloss: 0.4, jit: 0.1 };
    M.ink(0x33261d, wet).tube([[-0.1, 0.4, 0], [-0.11, 0.1, 0], [-0.1, -0.2, 0], [-0.08, -0.36, 0]], (t) => mix(0.14, 0.1, t), { n: 16, seg: 16 });
    /* laps of fur down the shin, each a skirt of points */
    const pts = []; for (let r = 0; r < 9; r++) { const y = 0.38 - r * 0.078, t = r / 9, R0 = mix(0.146, 0.112, t); for (let i = 0; i < 30; i++) { const a = (i + (r % 2) * 0.5) / 30 * TAU, l = 0.105 + 0.03 * M.R(), o = R0 + 0.035; pts.push([[-0.105 + Math.cos(a) * R0, y, Math.sin(a) * R0], [-0.105 + Math.cos(a) * o, y - l, Math.sin(a) * o], 0.021]); } }
    M.ink(0x5d4330, { gloss: 0.45, jit: 0.35, crease: 0.3 }).points(pts);
    M.ink(0x7d6046, { gloss: 0.3, jit: 0.3 }).points(Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return [[-0.1 + Math.cos(a) * 0.13, 0.38, Math.sin(a) * 0.13], [-0.1 + Math.cos(a) * 0.17, 0.44 + 0.02 * M.R(), Math.sin(a) * 0.17], 0.02]; }));
    /* the foot, smooth hide, and a sole */
    M.ink(0x2c2018, { gloss: 0.6, jit: 0.05 }).sheet((u, v) => { const k = v, x = mix(-0.215, 0.4, k), round = Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 0.7) / 0.3) ** 2)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (0.16 - k) / 0.16) ** 2 * 0.75)), w = mix(0.03, 0.112, round), h = mix(0.21, 0.1, Math.min(1, Math.max(0, (k - 0.3) / 0.5))) * mix(0.35, 1, round), a = u * PI; return [x, -0.47 + Math.sin(a) * h, Math.cos(a) * w]; }, 20, 26);
    M.ink(0x15100c, { jit: 0.04 }).sheet((u, v) => { const k = v, x = mix(-0.225, 0.412, k), round = Math.sqrt(Math.max(0, 1 - (Math.max(0, (k - 0.7) / 0.3)) ** 2)), w = mix(0.035, 0.122, round); return [x, -0.474, (u * 2 - 1) * w]; }, 2, 20);
    M.ink(0xc7ad7a, { jit: 0.05 }).tube([[-0.02, -0.28, 0.115], [0.06, -0.26, 0.06], [0.075, -0.25, 0], [0.06, -0.26, -0.06], [-0.02, -0.28, -0.115]], 0.012, { n: 14, seg: 5 });
  };
  M.put([0, 0.03, -0.17], [0, 0.12, 0], 1, one); M.put([0.05, 0.03, 0.17], [0, -0.1, 0], 1, one);
} };

// ---- the two that are held
/* a bow forked like a swallow's tail at both tips: blue-black on its back, cream in its belly, rust at the throat where it is gripped */
HELD.swallowbow = (M) => {
  const o = { tip: 0.66, back: 0.21, top: 0.76, curl: 0.07 }, at = (y) => (y <= o.tip ? o.back * (y / o.tip) ** 2 : o.back - o.curl * ((y - o.tip) / (o.top - o.tip)) ** 1.4), N = 10;
  for (const sg of [1, -1]) {
    const pts = []; for (let i = 0; i <= N; i++) { const y = o.top * i / N; pts.push([y * sg, at(y), 1 - 0.5 * i / N]); }
    M.along(pts.map(([y, z, k]) => [0, y, z - 0.009 * k, 0.0205 * k]), 0x1f2c44); M.along(pts.map(([y, z, k]) => [0, y, z + 0.009 * k, 0.0185 * k]), 0xd8c69a);
    /* the fork: two long feathers of horn, one to each side, sweeping out and back */
    for (const x of [1, -1]) M.along([[0, (o.top - 0.05) * sg, at(o.top - 0.05), 0.012], [x * 0.022, (o.top + 0.035) * sg, at(o.top) + 0.0, 0.0105], [x * 0.05, (o.top + 0.105) * sg, at(o.top) + 0.03, 0.0075], [x * 0.066, (o.top + 0.17) * sg, at(o.top) + 0.075, 0.003]], 0x27364f);
    for (const y of [0.3, 0.325, 0.35]) M.box(0.046, 0.009, 0.05, 0, y * sg, at(y), 0xcfd8e2);
    M.box(0.044, 0.05, 0.052, 0, 0.095 * sg, 0.003, 0x8f3f24);
  }
  M.box(0.04, 0.14, 0.046, 0, 0, 0, 0x3a2418); for (const y of [0.068, -0.068]) M.box(0.045, 0.01, 0.05, 0, y, 0.001, 0xcfd8e2);
  return { len: 0, bow: true, tip: o.tip, back: o.back };
};
/* a round of polished silver, bowed like the top of a drop, with the rings a stone leaves in still water standing on it */
HELD.stillshield = (M) => {
  const R = 0.355, bow = 0.075, n = 36, X = (r) => bow * (1 - (r / R) ** 2), P = (r, a, off) => [X(r) + off, Math.cos(a) * r * 1.02, Math.sin(a) * r];
  /* the face shows what a mirror held up would: pale sky over the middle, a line of far hills, dark water under it; and on it five
     ripples, further apart as they go out, each a thin bright crest with its shade on the outer side */
  const hoops = [[0, 0.016, 0.7]]; for (const c of [0.042, 0.092, 0.152, 0.22, 0.294]) hoops.push([c - 0.017, 0, 0], [c, 0.0085, 0.75], [c + 0.007, 0.0085, 0.95], [c + 0.018, 0, -0.45]); hoops.push([R, 0, 0]);
  const DEEP = new THREE.Color(0x2c4048), HILL = new THREE.Color(0x4b5c60), SKY = new THREE.Color(0x9fb2bc), HIGH = new THREE.Color(0xc3d0d6), LIT = new THREE.Color(0xeef6f8), DIM = new THREE.Color(0x1c2a31);
  for (let j = 1; j < hoops.length; j++) for (let i = 0; i < n; i++) {
    const [r0, u0] = hoops[j - 1], [r1, u1, k] = hoops[j], a = i / n * TAU, b = (i + 1) / n * TAU, y = Math.cos((a + b) / 2) * (r0 + r1) / 2 / R + 0.05 * Math.sin((a + b) * 1.7), col = y > 0.1 ? SKY.clone().lerp(HIGH, Math.min(1, (y - 0.1) * 1.3)) : y > -0.04 ? HILL.clone() : DEEP.clone().lerp(HILL, Math.max(0, -y - 0.35)); col.lerp(k > 0 ? LIT : DIM, Math.abs(k) * 0.6);
    M.quad(P(r0, a, 0.018 + u0), P(r0, b, 0.018 + u0), P(r1, b, 0.018 + u1), P(r1, a, 0.018 + u1), col.getHex(), [-9, 0, 0]); M.quad(P(r0, a, 0), P(r0, b, 0), P(r1, b, 0), P(r1, a, 0), 0x2f3a42, [9, 0, 0]);
  }
  M.along(Array.from({ length: 28 }, (_, i) => { const a = i / 28 * TAU; return [0.012, Math.cos(a) * R * 1.02, Math.sin(a) * R, 0.0165]; }), 0x8d989f, true);
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; M.ball(0.0135, [0.026, Math.cos(a) * R, Math.sin(a) * R], 0xd5e2e8); }
  M.ball(0.026, [bow + 0.034, 0, 0], 0xf2fbff); M.box(0.022, 0.13, 0.03, -0.018, 0, 0, 0x4a3322); return { len: 0 };
};
