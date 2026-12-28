/* global THREE */
// Two places on the open roads to stop and be quiet at (Session 3900; world/roadside.js).
//   the bench    alone in a meadow west of Ashenmoor, its back to the village, with two hollows worn in the seat. Sit in one of them as the sun goes and somebody old
//                comes over the grass and sits in the other. They say nothing. They break a loaf, put half of it down between you, and you both look at the hills until
//                it is dark. They come every dry evening whether you do or not, and leave the half
//   the names    a tall stone by the road out of Hearthwick, and before it a low wall with five slates on it. On each is a name in chalk, and under it a drawing of
//                the one thing somebody remembers. Rain takes them. There is enough chalk left for one: write over one name, whichever it is, and that one stays
//                white when the others have gone. Another day somebody has left another stub
import { G, say } from '../game/ctx.js';
import { S, give } from '../game/state.js';
import { Input } from '../core/input.js';
import { weatherAt } from '../render/weather.js';
import { lambert } from '../render/shared.js';
import { damp, rng, sat, smooth, TAU } from '../core/util.js';
import { SURF } from './kit.js';
import { road, stretch, toward } from './roadside.js';
import { REST } from './ironhaven-roomfolk-poses.js';
import { HANDS } from '../actors/sitting.js';
import { Wayfarer } from './roadside-person.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z), _v = v3();

/* ---- the bench */
/* hours: they set out at `out`, break the loaf at `bread`, and get up at `up`; the bread is there until `gone`. It looks due west */
export const BENCH = { at: [-384, 72], yaw: Math.PI / 2, seat: 0.45, apart: 0.42, out: 17.2, bread: 17.68, up: 18.45, gone: 21, from: [23, 4], pace: 0.95 };
road({ id: 'bench', region: 'vale', at: BENCH.at, far: 110, build(K) {
  const B = BENCH, [bx, bz] = B.at, c = Math.cos(B.yaw), s = Math.sin(B.yaw), w = (r, f) => [bx + r * c - f * s, bz - r * s - f * c], y = Math.max(K.y(...w(-0.8, 0)), K.y(...w(0.8, 0))), M = K.M(81), h = B.seat;
  /* one thick plank, grey and split, on two stones, and a rail behind it mended once with newer wood */
  M.at(bx, y, bz, B.yaw); const G1 = 0x8d8474, G2 = 0x9d9484; for (const k of [-1, 1]) M.ink(0x6f7068, SURF.ruin).box(k * 0.72, h / 2 - 0.25, 0.02, 0.13, h / 2 + 0.2, 0.19);
  const N = 22, W = 1.04, dip = (x) => h - 0.034 * (Math.exp(-(((x - B.apart) / 0.2) ** 2)) + Math.exp(-(((x + B.apart) / 0.2) ** 2))); for (let i = 0; i < N; i++) { const a = -W + i / N * 2 * W, b = a + 2 * W / N, ya = dip(a), yb = dip(b), deep = (h - (ya + yb) / 2) / 0.034; M.ink(deep > 0.45 ? 0xb3a88f : i % 2 ? G1 : G2, SURF.wood, 0.05); M.quad([a, ya, 0.2], [b, yb, 0.2], [b, yb, -0.2], [a, ya, -0.2]); M.ink(G1, SURF.wood, 0.06).quad([b, yb, -0.2], [b, h - 0.09, -0.2], [a, h - 0.09, -0.2], [a, ya, -0.2]).quad([a, ya, 0.2], [a, h - 0.09, 0.2], [b, h - 0.09, 0.2], [b, yb, 0.2]).quad([a, h - 0.09, -0.2], [b, h - 0.09, -0.2], [b, h - 0.09, 0.2], [a, h - 0.09, 0.2], 0.6, 0.6, 0.6, 0.6); } for (const k of [-1, 1]) M.box(k * W, h - 0.045, 0, 0.004, 0.044, 0.2);
  for (const k of [-1, 1]) M.ink(0x7c7262, SURF.wood).box(k * 0.86, h + 0.12, 0.24, 0.035, 0.36, 0.03); M.ink(G2, SURF.wood).box(-0.3, h + 0.36, 0.215, 0.66, 0.07, 0.018).ink(0xa08c6a, SURF.wood).box(0.66, h + 0.36, 0.214, 0.32, 0.066, 0.018).ink(0x9b8a68, SURF.cloth).box(0.35, h + 0.36, 0.215, 0.03, 0.082, 0.028);
  /* the grass is gone where two pair of boots have been */
  for (const k of [-1, 1]) for (const f of [0.36, 0.5]) { const [x, z] = w(k * B.apart, f); M.at(x, K.y(x, z) + 0.012, z, B.yaw + k * 0.1).ink(0x6b5a40, SURF.stone, 0.06).drum(0, -0.05, 0, 0.17, 0.15, 0.056, 9); }
  K.Z.box(bx, bz, W, 0.2, B.yaw, y - 1, y + h); { const [x, z] = w(0, 0.23); K.Z.box(x, z, W, 0.04, B.yaw, y - 1, y + h + 0.45); } K.still(M);
  /* the loaf: a whole one, and two halves with the crumb showing */
  const loaf = (half) => { const L = K.M(82 + half), n = 10; L.at(0, 0, 0); const R = half ? [[-0.1, 0.02], [-0.085, 0.05], [-0.045, 0.075], [0, 0.082]] : [[-0.1, 0.02], [-0.085, 0.05], [-0.045, 0.075], [0, 0.082], [0.045, 0.075], [0.085, 0.05], [0.1, 0.02]]; const P = ([x, r], a) => [x, 0.045 + Math.sin(a) * r * (Math.sin(a) < 0 ? 0.55 : 0.85), Math.cos(a) * r]; for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU; L.ink(j < 5 && (i + j) % 3 ? 0xa86f34 : 0x8d5826, SURF.plaster, 0.08).quad(P(R[i], a), P(R[i], b), P(R[i + 1], b), P(R[i + 1], a)); }
    if (half) for (let j = 0; j < n; j++) { const a = j / n * TAU, b = (j + 1) / n * TAU; L.ink(0xe0cda0, SURF.plaster, 0.1).tri(P(R.at(-1), a), P(R.at(-1), b), [0.004, 0.05, 0]); } return K.live(L, 0, 0, 0); };
  const whole = loaf(0), left = loaf(1), kept = loaf(1), show = (m, on) => { m.visible = !!on; };
  const old = new Wayfarer(K, 'evening', { skin: 0xb88d6c, hair: 0xcfcac0, hairStyle: 'short', beard: 0xcfcac0, tunic: 0x5c5646, sleeve: 0x7c745e, mantle: 0x6a4a3a, trousers: 0x3c3830, boots: 0x2e2218, leather: 0x3a2a1a, trim: 0x484234, skirt: 'tunic', bulk: 0.92 }, { scale: 0.95, wide: 0.55 });
  const seatOf = (k) => w(k * B.apart, 0.0), mineAt = seatOf(1), theirs = seatOf(-1), stand = w(-B.apart, 0.62), corner = w(-1.75, 0.45), start = w(-B.from[0] * 0.75, -B.from[0] * 0.75), before = [start, corner, stand];
  let sat_ = 0, mode = 'away', leg = 0, you = 0, ate = 0, day = -1, together = 0, nod = 0, from = null, t = 0; const st = { get mode() { return mode; }, get you() { return you; }, get ate() { return ate; }, old, mineAt, left, get together() { return together; } };
  const dry = () => !(G.weather && G.weather.now && G.weather.now.rain > 0.25), took = () => K.is('took:' + S.w.day);
  /* how the hands are: walking, the loaf under an arm; seated, nothing is asked of them and they lie on the thighs (actors/anim.js, `_onThigh`); the breaking; and eating a piece at a time */
  old.pose = (P, tt) => { P.head = -0.04; if (mode === 'comes' || mode === 'goes') { P.lean = 0.1; if (mode === 'comes') { P.lw = 1; P.lh.set(-0.2, 1.08, -0.2); } if (nod > 0) P.head = -0.34 * Math.sin(Math.PI * sat(nod)); return; } const a = ate; if (a <= 0) return;
    if (a < 2.2) { const u = smooth(0.3, 1.5, a), k = Math.sin(a * 9) * 0.01; P.rw = P.lw = 1; P.rh.set(0.05 + 0.1 * u + k, 0.82, -0.32); P.lh.set(-0.05 - 0.1 * u, 0.82, -0.32); P.rd.set(-1, 0.2, -0.1); P.head = -0.4; return; }
    if (a < 4.4) { const u = smooth(2.3, 3.1, a) * (1 - smooth(3.6, 4.3, a)); P.rw = P.lw = 1; P.rh.set(0.15 + 0.2 * u, 0.82 - 0.2 * u, -0.32 + 0.16 * u); P.lh.set(-0.1, 0.8, -0.3); P.rd.set(-1, -0.1, -0.15); P.head = -0.26; P.twist = -0.22 * u; return; }
    HANDS.chew(P, tt * 0.7, {}); P.lw = 0; { const k = (P.rh.y - 1.16) / 0.27; P.rh.y -= 0.37; P.rw = smooth(0, 0.45, k); } P.head += 0.02; };
  const handOf = (n, on = 0.075) => { const b = old.anim.b[n]; b.updateWorldMatrix(true, false); return _v.set(0, -on, 0).applyMatrix4(b.matrixWorld); } /* the palm, not the wrist */, sits = () => { you = 1; const p = G.player; from = [p.pos.x, p.pos.z, p.yaw]; p.act = null; p.armed = false; p.block = false; p.sneak = false; p.target = null; p.vel.set(0, 0, 0); p.mode = 'rest'; p.restKind = 'sit'; p.restUp = false; p.restH = y + B.seat - 0.03 - p.pos.y; p.rst.pose = REST.chair; t = 0; };
  const rises = () => { const p = G.player; you = 2; t = 0; if (p.mode === 'rest') { p.restUp = true; } };
  K.spot({ id: 'sit', x: w(B.apart, 0.35)[0], z: w(B.apart, 0.35)[1], y, r: 1.25, label: 'Sit down', when: () => !you && !(left.visible && !took()) && (!G.rest || !G.rest.on), act: sits });
  K.spot({ id: 'bread', x: w(0, 0.35)[0], z: w(0, 0.35)[1], y, r: 1.35, label: 'Take the bread', when: () => !you && left.visible && !took(), act() { K.set('took:' + S.w.day); show(left, false); give('bread', 1); say('road_bread', G.player.pos, 0.5); } });
  const home = () => { mode = 'away'; leg = 0; ate = 0; old.on = false; old.rest = null; sat_ = 0; };
  return {
    st, sync() { home(); show(whole, false); show(kept, false); show(left, false); if (you) { you = 0; const p = G.player; if (p) p.rst.pose = undefined; } day = -1; },
    tick(dt, d) {
      const p = G.player, hr = G.sky.hour, on = !G.burned && dry(); t += dt;
      /* ---- you */
      if (you) {
        if (p.mode !== 'rest' && you === 1) { you = 0; p.rst.pose = undefined; p.restK = 0; }   /* struck, or taken up by something else */
        else if (you === 1) { const k = smooth(0.1, 0.75, p.restK), [mx, mz] = mineAt, a = Math.atan2(Math.sin(B.yaw - from[2]), Math.cos(B.yaw - from[2])); p.pos.x = from[0] + (mx - from[0]) * k; p.pos.z = from[1] + (mz - from[1]) * k; p.yaw = from[2] + a * Math.min(1, k * 1.6); p.restH = y + B.seat - 0.03 - p.pos.y; if (p.restK >= 0.99 && (Input.pressed('interact') || Input.pressed('jump') || Input.pressed('dodge') || Input.pressed('attack') || (t > 1.4 && Input.move([0, 0])))) rises(); }
        else { const [fx, fz] = w(B.apart, 0.62), k = 1 - p.restK; p.pos.x = mineAt[0] + (fx - mineAt[0]) * k; p.pos.z = mineAt[1] + (fz - mineAt[1]) * k; if (p.restK <= 0.02) { you = 0; p.restUp = false; if (p.mode === 'rest') p.mode = 'move'; p.restK = 0; p.rst.pose = undefined; } }
      }
      /* ---- them: where the hour has them, if nobody saw them come */
      const due = on && hr >= B.out && hr < B.up; if (mode === 'away') { if (due && day !== S.w.day) { day = S.w.day; const secs = (hr - B.out) * 100; old.on = true; together = 0; if (secs > 40) { mode = 'sits'; sat_ = 1; old.put(...theirs, B.yaw); ate = hr > B.bread ? (hr - B.bread) * 100 : 0; } else { mode = 'comes'; leg = 1; old.put(...start, toward(...start, ...corner)); } } }
      if (mode === 'comes') { if (old.go(...before[leg], B.pace, dt)) { leg++; if (leg >= before.length) { mode = 'sits'; } } }
      else if (mode === 'sits') {
        old.face(B.yaw, dt, 4); if (sat_ < 1 && Math.abs(Math.sin((old.yaw - B.yaw) / 2)) < 0.12) { sat_ = Math.min(1, sat_ + dt / 1.5); const k = smooth(0, 0.8, sat_); old.pos.x = stand[0] + (theirs[0] - stand[0]) * k; old.pos.z = stand[1] + (theirs[1] - stand[1]) * k; if (sat_ >= 1) K.say('bench_scrape', bx, y + 0.5, bz, 0.25); }
        if (sat_ >= 1 && hr >= B.bread) { const was = ate; ate += dt; if (was < 1.4 && ate >= 1.4) K.say('road_bread', bx, y + 0.8, bz, 0.7); }
        if (you === 1) together += dt; if (!on || hr >= B.up || hr < B.out) { mode = 'rises'; }
      } else if (mode === 'rises') { sat_ = Math.max(0, sat_ - dt / 1.6); const k = smooth(0, 0.8, sat_); old.pos.x = stand[0] + (theirs[0] - stand[0]) * k; old.pos.z = stand[1] + (theirs[1] - stand[1]) * k; if (sat_ <= 0) { mode = 'nods'; nod = 0; } }
      else if (mode === 'nods') { mode = 'nods'; nod += dt / 1.8; if (you) old.at(p.pos.x, p.pos.z, dt, 3); if (nod >= 1 || !you) { nod = 0; mode = 'goes'; leg = 1; if (you && together > 20) K.set('sat'); } }
      else if (mode === 'goes') { if (old.go(...before[leg], B.pace, dt)) { leg--; if (leg < 0) home(); } }
      old.rest = sat_ > 0 ? { kind: 'sit', k: sat_, h: B.seat - 0.03 + y - old.pos.y, pose: REST.chair } : null; old.look = mode === 'sits' && ate > 2 && ate < 4.2 && you ? p.headPos(_v).clone() : mode === 'nods' && you ? p.headPos(_v).clone() : null;
      old.fixed = sat_ > 0.01; if (old.fixed) old.pos.y = K.y(...stand); old.update(dt, d);
      /* ---- and the bread */
      const eats = mode === 'sits' && old.rig.root.visible; show(whole, (mode === 'comes' || (mode === 'sits' && ate < 1.4)) && old.rig.root.visible); if (whole.visible) { if (mode === 'comes' || ate <= 0) { if (mode === 'sits' && sat_ >= 1) { const [x, z] = w(-0.02, 0.02); whole.position.set(x, y + h - 0.005, z); whole.rotation.y = B.yaw + 0.3; } else { handOf('handL'); whole.position.set(_v.x, _v.y - 0.02, _v.z); whole.rotation.y = old.yaw + 0.5; } } else { handOf('handR'); const rx = _v.x, ry = _v.y, rz = _v.z; handOf('handL'); whole.position.set((rx + _v.x) / 2, (ry + _v.y) / 2 - 0.05, (rz + _v.z) / 2); whole.rotation.y = B.yaw; } }
      show(kept, eats && ate >= 1.4 && ate < 48); old.anim.upL = kept.visible && ate > 4.4 ? 0.045 : 0; if (kept.visible) { handOf('handL'); kept.position.set(_v.x, _v.y - (ate > 4.4 ? 0.055 : 0.01), _v.z); kept.rotation.y = B.yaw + 0.2; const q = 1 - 0.6 * sat((ate - 5) / 45); kept.scale.setScalar(q); }
      const laid = on && !took() && hr >= B.bread + 0.03 && hr < B.gone && (mode !== 'sits' || ate >= 1.4) && mode !== 'comes'; show(left, laid); if (laid) { if (mode === 'sits' && ate < 3.3) { handOf('handR'); left.position.set(_v.x, _v.y - 0.03, _v.z); left.rotation.y = B.yaw + Math.PI; } else { const [x, z] = w(0.02, 0.02); left.position.set(x, y + h - 0.006, z); left.rotation.y = B.yaw + Math.PI + 0.35; } }
    },
  };
} });

/* ---- the names */
/* each name, and what somebody drew under it, in strokes on a slate one unit square. Drafts, all of it */
export const NAMES = { road: [217, 324], off: 5.4, hours: 9, full: 2.2, dry: 0.72, washed: 0.2, writes: 3.4, rows: ['OSK', 'HANNA', 'TAM', 'PERRIN', 'WEN'] };
const LET = {   /* the letters there are, on a square of 4 by 6 with its foot at 0 */
  O: [[[2, 0], [0.5, 1], [0.2, 3], [0.7, 5.2], [2, 6], [3.4, 5], [3.8, 3], [3.4, 0.9], [2, 0]]], S: [[[3.6, 5.2], [2.4, 6], [0.8, 5.4], [0.5, 4.2], [1.6, 3.2], [3, 2.6], [3.6, 1.4], [2.6, 0.2], [1, 0.1], [0.2, 1]]], K: [[[0.5, 6], [0.5, 0]], [[3.6, 6], [0.5, 2.7]], [[1.5, 3.6], [3.8, 0]]], H: [[[0.4, 6], [0.4, 0]], [[3.6, 6], [3.6, 0]], [[0.4, 3.1], [3.6, 3.2]]], A: [[[0, 0], [2, 6], [4, 0]], [[0.8, 2.1], [3.2, 2.2]]], N: [[[0.4, 0], [0.4, 6], [3.6, 0], [3.6, 6]]], T: [[[0, 6], [4, 5.9]], [[2, 6], [2, 0]]], M: [[[0.1, 0], [0.5, 6], [2, 2.4], [3.6, 6], [4, 0]]], P: [[[0.6, 0], [0.6, 6], [2.8, 5.8], [3.6, 4.6], [2.8, 3.2], [0.6, 3]]], E: [[[3.6, 6], [0.5, 6], [0.5, 0], [3.7, 0]], [[0.5, 3.1], [2.8, 3.1]]], R: [[[0.6, 0], [0.6, 6], [2.8, 5.8], [3.5, 4.6], [2.7, 3.3], [0.6, 3.1]], [[1.8, 3.1], [3.7, 0]]], I: [[[2, 6], [2, 0]]], W: [[[0, 6], [0.9, 0], [2, 4], [3.1, 0], [4, 6]]],
};
const arc = (cx, cy, rx, ry, a, b, n = 12) => [...Array(n + 1)].map((_, i) => { const t = (a + (b - a) * i / n) * TAU; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const DRAWN = [   /* y goes up; 0 to 1 each way */
  /* a goose, walking, very sure of itself */
  [[[0.2, 0.3], [0.12, 0.42], [0.25, 0.38], [0.42, 0.44], [0.58, 0.4], [0.66, 0.5], [0.67, 0.68], [0.72, 0.76], [0.79, 0.73], [0.9, 0.7], [0.79, 0.67], [0.75, 0.66], [0.76, 0.48], [0.7, 0.28], [0.56, 0.18], [0.36, 0.18], [0.2, 0.3]], [[0.32, 0.32], [0.45, 0.26], [0.56, 0.32]], [[0.44, 0.18], [0.42, 0.05], [0.5, 0.05]], [[0.56, 0.18], [0.6, 0.06], [0.68, 0.06]], [[0.745, 0.715], [0.75, 0.715]]],
  /* a loaf with three cuts in it, and steam */
  [[[0.14, 0.2], [0.12, 0.36], [0.25, 0.5], [0.5, 0.55], [0.75, 0.5], [0.88, 0.36], [0.86, 0.2], [0.14, 0.2]], [[0.3, 0.44], [0.38, 0.3]], [[0.48, 0.47], [0.54, 0.31]], [[0.66, 0.44], [0.7, 0.3]], [[0.36, 0.64], [0.32, 0.72], [0.39, 0.79], [0.35, 0.87]], [[0.58, 0.64], [0.54, 0.72], [0.61, 0.79], [0.57, 0.87]]],
  /* a boat, too small for whoever is in it */
  [[[0.14, 0.36], [0.86, 0.36], [0.72, 0.18], [0.28, 0.18], [0.14, 0.36]], arc(0.44, 0.76, 0.09, 0.1, 0, 1), [[0.44, 0.66], [0.44, 0.37]], [[0.44, 0.58], [0.64, 0.48], [0.44, 0.52]], [[0.56, 0.56], [0.9, 0.12]], [[0.02, 0.14], [0.14, 0.09], [0.26, 0.14], [0.38, 0.09], [0.5, 0.14], [0.62, 0.09]]],
  /* a fiddle */
  [arc(0.36, 0.3, 0.17, 0.17, 0.12, 0.88, 14).concat([[0.5, 0.42]]), arc(0.53, 0.46, 0.12, 0.12, -0.13, 0.42, 9), [[0.6, 0.54], [0.86, 0.8]], [[0.82, 0.84], [0.92, 0.76]], [[0.3, 0.26], [0.84, 0.8]], [[0.12, 0.62], [0.66, 0.1]], [[0.14, 0.65], [0.12, 0.62]]],
  /* a small dog with one ear up */
  [[[0.2, 0.08], [0.24, 0.4], [0.16, 0.56], [0.1, 0.66]], [[0.24, 0.42], [0.6, 0.42], [0.64, 0.58], [0.6, 0.66], [0.62, 0.84], [0.7, 0.7], [0.8, 0.68], [0.92, 0.58], [0.86, 0.5], [0.72, 0.48], [0.68, 0.36], [0.68, 0.08]], [[0.7, 0.7], [0.72, 0.58]], [[0.3, 0.08], [0.32, 0.26], [0.58, 0.28], [0.58, 0.08]], [[0.76, 0.61], [0.77, 0.61]]],
];
/* what a slate has on it, as one list of strokes with y down, 0 to 1: the name along the top and the drawing under it */
function strokesOf(i) { const n = NAMES.rows[i], r = rng('rs:names:' + i), wide = Math.min(0.15, 0.78 / n.length), out = []; [...n].forEach((ch, k) => { const x0 = 0.5 + (k - n.length / 2) * wide, tip = (r() - 0.5) * 0.016; for (const l of LET[ch]) out.push(l.map(([x, y]) => [x0 + (x / 4) * wide * 0.74 + (r() - 0.5) * 0.007, 0.27 + tip - y / 6 * 0.17 + (r() - 0.5) * 0.007])); }); for (const l of DRAWN[i]) out.push(l.map(([x, y]) => [0.18 + x * 0.64 + (r() - 0.5) * 0.007, 0.93 - y * 0.58 + (r() - 0.5) * 0.007])); return out; }
/* what the last hours of rain have done, 0 to 1 */
export function washed(day, hour) { let sum = 0; for (let i = 0; i < NAMES.hours * 4; i++) { let h = hour - i / 4, d = day; if (h < 0) { h += 24; d--; } if (d < 1) break; sum += weatherAt(d, h).rain * 0.25; } return sat(sum / NAMES.full); }
class Slate {   /* a picture of chalk, laid over a slate's face: `k` how much of it there is, `upto` how far along it is written */
  constructor(i, seed) { this.i = i; this.lines = strokesOf(i); this.len = this.lines.map((l) => { let s = 0.02; for (let j = 1; j < l.length; j++) s += Math.hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]); return s; }); this.long = this.len.reduce((a, b) => a + b, 0); this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 256; this.tex = new THREE.CanvasTexture(this.cv); this.tex.anisotropy = 4; this.seed = seed; this.was = ''; }
  draw(k, own) { const key = k.toFixed(2) + ',' + own.toFixed(3); if (key === this.was) return; this.was = key; const g = this.cv.getContext('2d'), r = rng('rs:slate:' + this.seed); g.clearRect(0, 0, 256, 256); g.lineCap = g.lineJoin = 'round';
    const pass = (a, w, upto) => { let s = 0; g.strokeStyle = `rgba(238,236,226,${a})`; g.lineWidth = w; for (let i = 0; i < this.lines.length; i++) { if (s >= upto) break; const l = this.lines[i]; g.beginPath(); g.moveTo(l[0][0] * 256, l[0][1] * 256); let q = s; for (let j = 1; j < l.length; j++) { const m = Math.hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]), u = Math.min(1, (upto - q) / (m || 1)); if (u <= 0) break; g.lineTo((l[j - 1][0] + (l[j][0] - l[j - 1][0]) * u) * 256, (l[j - 1][1] + (l[j][1] - l[j - 1][1]) * u) * 256); q += m; } g.stroke(); s += this.len[i]; } };
    if (k > 0.01) { /* run: what the wet has pulled down the slate, and over it what is left of the line itself */ g.save(); for (let i = 1; i < 6; i++) { g.translate(0, 3.4); pass(0.11 * Math.min(1, k * 1.6) * (1 - i / 7), 6, 99); } g.restore(); pass(0.95 * k * k + 0.12 * k, 6, 99); } if (own > 0) { pass(1, 8.5, own * this.long); pass(1, 5, own * this.long); }
    /* the grain of it: chalk takes only on what stands up */
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.5})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 1.6); } g.globalCompositeOperation = 'source-over'; this.tex.needsUpdate = true; }
}
road({ id: 'names', region: 'deepwood', at: [220, 328], far: 60, build(K) {
  const N = NAMES, near0 = stretch('deepwood', 'main', N.road[0] - 12, N.road[1] - 12, N.road[0] + 12, N.road[1] + 12), q = near0.at(near0.len / 2), k = N.side || 1, wx = q.x + q.rx * k * N.off, wz = q.z + q.rz * k * N.off, out = [-q.rx * k, -q.rz * k], face = Math.atan2(-out[0], -out[1]), c = Math.cos(face), s = Math.sin(face), at = (r, f) => [wx + r * c - f * s, wz - r * s - f * c], y = K.y(wx, wz), M = K.M(86), R = rng('rs:names');
  /* the tall stone, behind: older than the road, leaning, and with the ghosts of a great deal of chalk on it */
  { const [x, z] = at(0.35, -1.75), gy = K.y(x, z), H = 3.1, P = [[-0.62, -0.26], [0.1, -0.34], [0.66, -0.2], [0.6, 0.22], [-0.05, 0.32], [-0.64, 0.2]], ring = (h, w, lx) => P.map(([a, b]) => [a * w + lx, h, b * w]), rows = [[-0.5, 1.04, 0], [0.9, 1.0, 0.03], [2.1, 0.86, 0.1], [2.8, 0.62, 0.17], [H, 0.24, 0.24]]; M.at(x, gy, z, face); M.ink(0x72766f, SURF.ruin, 0.08); for (let i = 0; i + 1 < rows.length; i++) { const a = ring(...rows[i]), b = ring(...rows[i + 1]); for (let j = 0; j < 6; j++) { const e = (j + 1) % 6; M.quad(a[e], a[j], b[j], b[e]); } if (i === rows.length - 2) for (let j = 1; j < 5; j++) M.tri(b[0], b[j + 1], b[j]); } K.Z.prism(P.map(([a, b]) => [x + (a + 0.03) * c + b * s, z - (a + 0.03) * s + b * c]), gy - 1, gy + 2.7); }
  /* the wall before it, dry stone, as high as a hand hangs, that the slates lean back against */
  const LEN = 5.4, top = 0.62; for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { const r = -LEN / 2 + (i + 0.5 + (j % 2 ? 0.25 : -0.12)) * LEN / 11, [x, z] = at(r, 0), gy = K.y(x, z); M.at(x, gy, z, face + (R() - 0.5) * 0.08).ink([0x7c7f78, 0x6d706a, 0x878578][(i * 3 + j) % 3], SURF.stone, 0.08).box(0, 0.02 + j * 0.2, (R() - 0.5) * 0.04, LEN / 22 - 0.006 + R() * 0.012, 0.11, 0.19 - j * 0.012); } for (let i = 0; i < 6; i++) { const [x, z] = at(-LEN / 2 + (i + 0.5) * LEN / 6, 0.0), gy = K.y(x, z); M.at(x, gy, z, face + (R() - 0.5) * 0.04).ink(0x83867e, SURF.slab).box(0, top - 0.05, 0, LEN / 12 - 0.008, 0.05, 0.24); }
  for (let i = 0; i < 6; i++) { const [x, z] = at(-LEN / 2 + (i + 0.5) * LEN / 6, 0), gy = K.y(x, z); K.Z.box(x, z, LEN / 12, 0.24, face, gy - 1, gy + top); K.Z.floor(x, z, LEN / 12, 0.24, face, gy + top); }
  const slates = [], lean = 0.24, HS = 0.33; for (let i = 0; i < 5; i++) { const r = (i - 2) * 1.05, [x, z] = at(r, 0.04), gy = K.y(x, z) + top, yaw = face + (R() - 0.5) * 0.1, o = K.M(87 + i); o.at(0, 0, 0).ink([0x565d63, 0x5e6266, 0x50585e][i % 3], SURF.plain, 0.05).box(0, HS, 0.013, HS, HS, 0.012); const m = K.live(o, x, gy, z, yaw); m.rotation.x = -lean; m.rotation.order = 'YXZ'; const sl = new Slate(i, i), f = new THREE.Mesh(new THREE.PlaneGeometry(HS * 1.94, HS * 1.94), lambert({ map: sl.tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }, { key: 'rs:chalk' })); f.position.set(0, HS, -0.004); f.rotation.y = Math.PI; f.renderOrder = 1; m.add(f); M.at(x, gy, z, yaw).ink(0x777a73, SURF.stone).box(0, 0.05, 0.17, 0.12, 0.08, 0.05); const [px, pz] = at(r, 0.95); slates.push({ i, sl, m, x, z, y: gy, px, pz, own: 0, k: 1 }); }
  /* a saucer for the chalk, and what is left of it */
  const [cx, cz] = at(LEN / 2 - 0.02, 0.02), cy = K.y(cx, cz) + top; M.at(cx, cy, cz).ink(0x9a6a48, SURF.plaster).drum(0, -0.005, 0, 0.07, 0.1, 0.03, 12, false).drum(0, -0.004, 0, 0.068, 0.068, 0.008, 12); K.still(M); const C = K.M(93); C.at(0, 0, 0).ink(0xf2efe6, SURF.plain, 0.03).log(0, 0.018, 0, 0.013, 0.032, 7); const stub = K.live(C, cx, cy + 0.004, cz, 0.7);
  let writing = null, look = 0; const st = { slates, get writing() { return writing; }, stub, at }, spent = () => K.is('day') === S.w.day;
  const level = () => N.washed + (N.dry - N.washed) * (1 - washed(S.w.day, G.sky ? G.sky.hour : S.w.hour));
  for (const o of slates) K.spot({ id: 'name' + o.i, x: o.px, z: o.pz, y: o.y - top, r: 0.62, label: 'Write over ' + N.rows[o.i][0] + N.rows[o.i].slice(1).toLowerCase(), when: () => !writing && !spent() && !K.is('n' + o.i), act() { const p = G.player; K.set('day', S.w.day); writing = { o, t: 0, from: [p.pos.x, p.pos.z] }; p.rapt = true; p.armed = false; } });
  K.spot({ id: 'none', x: slates[2].px, z: slates[2].pz, y: slates[2].y - top, r: 2.9, label: 'Look for more chalk', when: () => !writing && spent() && slates.some((o) => !K.is('n' + o.i)), act() { G.emit('note', 'There is none left. Somebody will leave another stub.'); } });
  const quit = () => { const p = G.player; if (writing) { writing = null; p.rapt = false; p.pose = null; p.curl = undefined; } };
  return {
    st, sync() { if (writing) quit(); const l = level(); for (const o of slates) { o.own = K.is('n' + o.i) ? 1 : 0; o.k = l; o.sl.draw(l, o.own); } stub.visible = !spent(); },
    tick(dt) {
      const p = G.player; stub.visible = !spent() && !writing; if ((look -= dt) <= 0) { look = 2; const l = level(); for (const o of slates) { o.k += (l - o.k) * 0.5; o.sl.draw(Math.abs(o.k - l) < 0.02 ? l : o.k, o.own); } }
      if (!writing) return; const w = writing, o = w.o; w.t += dt; if (p.dead || p.down || p.mode !== 'move') { quit(); return; }
      /* you stand to it, and your hand goes where the line is going */
      const near_ = smooth(0, 0.5, w.t); p.yaw = damp(p.yaw, p.yaw + Math.atan2(Math.sin(toward(p.pos.x, p.pos.z, o.x, o.z) - p.yaw), Math.cos(toward(p.pos.x, p.pos.z, o.x, o.z) - p.yaw)), 8, dt); p.vel.x = p.vel.z = 0; void near_;
      const u = sat((w.t - 0.7) / N.writes); let L = u * o.sl.long, pt = o.sl.lines[0][0]; for (let i = 0; i < o.sl.lines.length; i++) { if (L <= o.sl.len[i]) { const l = o.sl.lines[i], f = L / o.sl.len[i] * (l.length - 1), j = Math.min(l.length - 2, Math.floor(f)), v = f - j; pt = [l[j][0] + (l[j + 1][0] - l[j][0]) * v, l[j][1] + (l[j + 1][1] - l[j][1]) * v]; break; } L -= o.sl.len[i]; }
      const hx = -(pt[0] - 0.5) * HS * 1.94, hy = (1 - pt[1]) * HS * 1.94; _v.set(-hx, hy, -0.03).applyMatrix4(o.m.matrixWorld); const dx = _v.x - p.pos.x, dz = _v.z - p.pos.z, cs = Math.cos(p.yaw), sn = Math.sin(p.yaw), lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, ly = _v.y - p.pos.y, en = smooth(0, 0.6, w.t) * (1 - smooth(N.writes + 0.8, N.writes + 1.3, w.t));
      p.pose = (P) => { P.rw = en; P.rh.set(lx + 0.02, ly + 0.05, Math.min(lz + 0.08, -0.25)); P.rd.set(-0.1, -0.2, -1); P.lean = 0.3 * en; P.crouch = 0.16 * en; P.head = -0.3 * en; };
      if (u > 0) { o.own = Math.max(o.own, u); if ((w.dr = (w.dr || 0) + dt) > 0.05 || u >= 1) { w.dr = 0; o.sl.draw(o.k, o.own); } if (u < 1 && (w.s = (w.s || 0) - dt) <= 0) { w.s = 0.24 + Math.random() * 0.12; K.say('road_chalk', o.x, o.y + 0.3, o.z, 0.7); } if (Math.random() < dt * 9 && u < 1) G.fx.soft.emit(_v.x, _v.y, _v.z, 0, -0.1, 0, 0.8, 0.012, 0.9, 0.9, 0.86, 0.25, 0.2, 0.5); }
      if (w.t > N.writes + 1.4) { K.set('n' + o.i); o.own = 1; o.sl.draw(o.k, 1); quit(); }
    },
  };
} });
