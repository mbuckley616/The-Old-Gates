/* global THREE */
/* The mages' round hall (Session 3731): one white room under a dome of night, and in the middle of its floor, three broad steps
   down, the three islands in relief in a sea of glazed stone. Over them hangs a sphere of gilt hoops with six lamps of clear
   glass on its middle one. None is lit, and nothing here lights them: `LIGHTS` says where each hangs and `islandAt` where a
   place on the map is, for whoever wakes them.
   The outside is one of the court's two domed houses (`HOUSES`, coast-hill-court.js), its walls 0.6 m through; the door is to
   the south. The dome's foot is a ledge one can walk, for those who can leap to it. No words, no names, nobody */
import { whenBuilt } from './roomwork.js';
import { Round, P, TAU, HUE, lerp, drum, leaves, domeAt, domeProf, yawOf, seaGlass, sconce, metal } from './coast-mages-rooms-kit.js';
import { RoomMesher, surface, finish, hour, SURF } from './ironhaven-rooms-light.js';
import { Drawings, hanging, framed, panel, cup, stubs, chalk, chair } from './coast-mages-kept.js';

export const HALL = { r: 7, eave: 9.7, ledge: 1.05, rise: 5.9, spring: 10.5, map: { r: 4.05, y: -0.84 }, sphere: { y: 3.9, r: 2.75 } };
const { r: R0, eave: E, spring: SP, rise: RI, map: MAP, sphere: S } = HALL, PI = Math.PI, DOOR = PI / 2, EYE = 1.25;
/* the six lamps, evenly round the sphere's middle hoop, the first to the north */
export const LIGHTS = Array.from({ length: 6 }, (_, i) => { const a = -PI / 2 + i / 6 * TAU, [x, , z] = P(a, S.r, 0); return { x, y: S.y - 0.5, z }; });

/* ---------------- the islands ----------------
   As docs/lore_canon.md, 1, has them: the home island to the south, the Mark north-west, Aurenne north-east; in degrees about
   the three, as `isle` (ironhaven-rooms-light.js) has them for the globes and charts elsewhere. North is north in the room */
const DEG = 0.094, hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const fb = (x, y) => nz(x, y) * 0.55 + nz(x * 2.1 + 7, y * 2.1) * 0.28 + nz(x * 4.4, y * 4.4 + 3) * 0.17;
const ISLES = [{ x: 0, y: -14, a: 20, b: 14.5, high: 0.2, low: [0.1, 0.19, 0.07], top: [0.27, 0.27, 0.15] }, { x: -23, y: 20, a: 14.5, b: 11.5, high: 0.36, low: [0.2, 0.23, 0.22], top: [0.82, 0.84, 0.84] }, { x: 24, y: 17, a: 14, b: 11, high: 0.17, low: [0.44, 0.27, 0.11], top: [0.5, 0.36, 0.2] }];
export const islandAt = (lon, lat) => [lon * DEG, -lat * DEG];
/* how far out to sea a place is: under 1 is land, and whose */
function shore(x, z) { const lon = x / DEG, lat = -z / DEG, w = (fb(lon * 0.16 + 3, lat * 0.16) - 0.5) * 1.15 + (fb(lon * 0.5, lat * 0.5 + 9) - 0.5) * 0.3; let d = 9, I = ISLES[0]; for (const i of ISLES) { const q = Math.hypot((lon - i.x) / i.a, (lat - i.y) / i.b) + w; if (q < d) { d = q; I = i; } } return [d, I]; }
const calm = (x, z) => { const lon = x / DEG, lat = -z / DEG, w = (nz(lon * 0.09 + 3, lat * 0.09) - 0.5) * 0.3; return Math.min(...ISLES.map((i) => Math.hypot((lon - i.x) / i.a, (lat - i.y) / i.b))) + w; };   /* the same without its bays: for the lines of the sea */
function heightOf(x, z) { const [d, I] = shore(x, z); if (d >= 1) return 0; const k = 1 - d, m = 1 - Math.abs(fb(x * 2.6 + 5, z * 2.6) * 2 - 1); return 0.022 + I.high * Math.min(1, k * 1.7) ** 1.35 * (0.25 + 1.05 * m * m); }
function islands(group, Lk, zone) {
  const n = 88, w = MAP.r * 2 / n, M = new RoomMesher(1), uv = [], hs = new Map(), h = (i, j) => { const k = i * 1000 + j; if (!hs.has(k)) hs.set(k, heightOf(-MAP.r + i * w, -MAP.r + j * w)); return hs.get(k); };
  const put = (i, j) => { const x = -MAP.r + i * w, z = -MAP.r + j * w, nx = (h(i - 1, j) - h(i + 1, j)) / (2 * w), nzz = (h(i, j - 1) - h(i, j + 1)) / (2 * w), l = Math.hypot(nx, 1, nzz), f = Math.min(1, MAP.r / (Math.hypot(x, z) || 1)); M.p.push(x * f, MAP.y + h(i, j), z * f); M.n.push(nx / l, 1 / l, nzz / l); M.c.push(1, 1, 1); M.s.push(SURF.plain, 0); uv.push((x * f + MAP.r) / (2 * MAP.r), (z * f + MAP.r) / (2 * MAP.r)); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = Math.hypot((i + 0.5) * w - MAP.r, (j + 0.5) * w - MAP.r); if (c > MAP.r + w) continue; put(i, j); put(i, j + 1); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i + 1, j); }
  /* its colours, and the gilt drawn in it: the coasts, two lines of the sea round them, and the meridians */
  const N = 768, cv = document.createElement('canvas'); cv.width = cv.height = N; const cx = cv.getContext('2d'), im = cx.createImageData(N, N), D = im.data, g8 = (v) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2));
  const tex = new THREE.CanvasTexture(cv); whenBuilt((function* () { yield; for (let j = 0; j < N; j++) for (let i = (j % 2 || (yield), 0); i < N; i++) {
    const x = (i + 0.5) / N * 2 * MAP.r - MAP.r, z = (j + 0.5) / N * 2 * MAP.r - MAP.r, o = (j * N + i) * 4, r = Math.hypot(x, z); if (r > MAP.r + 0.05) { D[o + 3] = 255; continue; }
    const [d, I] = shore(x, z), v = nz(x * 14, z * 14), t = nz(x * 5 + 2, z * 5); let c, g = 0;
    if (d < 1) { const k = Math.min(1, heightOf(x, z) / I.high * 1.05), s = k * k * (3 - 2 * k); c = I.low.map((q, a) => lerp(q, I.top[a], s) * (0.8 + 0.4 * v)); if (d > 0.975) g = 1; }
    else { const q = Math.exp(-(d - 1) * 3.2), tile = (Math.abs(((Math.atan2(z, x) / TAU * 96) % 1 + 1) % 1 - 0.5) > 0.47 || (r / 0.2) % 1 < 0.05) && r > 0.6 ? 0.72 : 1; c = [lerp(0.018, 0.09, q), lerp(0.075, 0.27, q), lerp(0.125, 0.29, q)].map((e) => e * (0.8 + 0.35 * t) * tile); const e = calm(x, z); if (d > 1.12 && Math.min(Math.abs(e - 1.38), Math.abs(e - 1.62)) < 0.007) g = 0.55; const lon = x / DEG, lat = z / DEG; if (Math.min(Math.abs(lon - Math.round(lon / 15) * 15), Math.abs(lat - Math.round(lat / 15) * 15)) * DEG < 0.008) g = Math.max(g, 0.75); }
    if (r > MAP.r - 0.16 && r < MAP.r - 0.1) g = 1; const G = [0.62, 0.4, 0.12]; for (let a = 0; a < 3; a++) D[o + a] = g8(lerp(c[a], G[a], g)); D[o + 3] = 255;
  }
  cx.putImageData(im, 0, 0); tex.needsUpdate = true; })()); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = surface('mages-map'); mat.map = tex; const m = finish(M, 'coast-mages-hall:map', Lk, mat); m.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); m.receiveShadow = true; m.castShadow = false; group.add(m);
  const f = zone.floor(0, 0, MAP.r + 0.05, MAP.r + 0.05, 0, (x, z) => MAP.y + (Math.hypot(x, z) < MAP.r ? heightOf(x, z) : 0)); f.in = (x, z) => x * x + z * z < (MAP.r + 0.05) ** 2; return mat;
}

function* build(g, zone) {
  const A = new Round(zone, 3731, 0.9), B = new Round(zone, 3732, 0.7), D = new Round(zone, 3733, 0), panes = [], lamps = [], N = 24, white = [HUE.white, SURF.plain, 0.035], trim = [HUE.light, SURF.plain, 0.03];
  /* the wall: a window in every other face, as the court sees them; the door to the south */
  drum(A, { skin: true, r: R0, n: N, a0: DOOR, lo: -0.4, top: E + 0.9, ink: white, trim, panes, wins: (i) => (i === 0 ? [{ x: 0, y: -0.4, w: 1.62, h: 4.2, rise: 0.7, deep: 0.5, open: true }] : i % 2 ? [] : [{ x: 0, y: 2.65, w: 1.26, h: 4.8, rise: 0.62, deep: 0.5, gain: 1.2 }]) }); yield;
  leaves(B, DOOR, R0, 1.62, 3.9, 0.42);
  /* pilasters between them, a band under the windows, and the ledge the dome stands back from */
  for (let i = 0; i < 12; i++) { const a = DOOR + (i + 0.5) / 12 * TAU, p = P(a, R0, 0); A.K.in(p[0], 0, p[2], Math.atan2(-Math.cos(a), -Math.sin(a)), (K) => { A.ink(HUE.light, SURF.plain, 0.02); K.block(-0.34, 0.34, 0.42, E - 1.05, -0.1, 0.2); A.ink(HUE.light, SURF.plain, 0.02); K.block(-0.43, 0.43, 0, 0.42, -0.1, 0.3); A.ink(0x9c7430, SURF.plain, 0.04); K.B(-0.4, 0.4, E - 1.05, E - 0.95, -0.1, 0.27, 1); A.ink(HUE.light, SURF.plain, 0.02); K.B(-0.38, 0.38, E - 0.95, E - 0.6, -0.1, 0.24, 1); A.ink(0x9c7430, SURF.plain, 0.04); for (const u of [-0.24, 0, 0.24]) K.B(u - 0.05, u + 0.05, E - 0.9, E - 0.64, 0.24, 0.28, 1); K.B(-0.44, 0.44, E - 0.6, E - 0.5, -0.1, 0.32, 1); }); }
  /* a frieze over the windows: blue, with a gilt wave that runs right round, and a round between each two pilasters */
  A.ink(HUE.blue, SURF.plain, 0.03).skirt(R0 - 0.05, 7.85, 8.55, -1, 0, TAU, 72); A.ink(HUE.light, SURF.plain, 0.02); for (const y of [7.77, 8.55]) A.skirt(R0 - 0.09, y, y + 0.08, -1, 0, TAU, 72).ring(R0 - 0.09, R0, y + 0.08, 0, TAU, 72).ring(R0 - 0.09, R0, y, 0, TAU, 72, -1);
  A.ink(0x9c7430, SURF.plain, 0.03); { const W = 36, n = 12, q = (t, o) => P(t / W * TAU, R0 - 0.06, 8.2 + 0.19 * Math.sin(t * TAU) + o); for (let i = 0; i < W * n; i++) A.K.Q(q(i / n, -0.022), q((i + 1) / n, -0.022), q((i + 1) / n, 0.022), q(i / n, 0.022), [-Math.cos(i / n / W * TAU), 0, -Math.sin(i / n / W * TAU)]); }
  A.ink(...trim); const L = R0 - HALL.ledge; A.skirt(L + 0.3, E - 0.5, E - 0.2, -1).ring(L + 0.3, R0, E - 0.5, 0, TAU, 48, -1, 0.8).ring(L, L + 0.3, E - 0.2, 0, TAU, 48, -1, 0.85).skirt(L, E - 0.2, E, -1).ink(HUE.gilt, SURF.plain, 0.03).skirt(L - 0.004, E - 0.15, E - 0.08, -1); A.ink(HUE.stone, SURF.slab, 0.05).ring(L, R0, E, 0, TAU, 48);
  A.plates(0, TAU, 24, L, R0 + 0.1, E).blocks(0, TAU, 24, L + 0.05, R0 + 0.1, E - 0.5, E - 0.06);
  A.ink(HUE.blue, SURF.plain, 0.03).skirt(R0 - 0.03, E + 0.12, E + 0.68, -1, 0, TAU, 72); A.ink(0x9c7430, SURF.plain, 0.03); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, q = (t, y) => P(a + t, R0 - 0.045, E + 0.4 + y); A.K.Q(q(0, -0.17), q(0.026, 0), q(0, 0.17), q(-0.026, 0), [-Math.cos(a), 0, -Math.sin(a)]); }
  /* the dome: a night of enamel, its ribs gilt, and stars laid in it, thicker along one band; then the lantern's glass */
  const k1 = Math.acos(EYE / R0); A.ink(HUE.light).turn(0, 0, 0, [[R0 + 0.02, SP - 0.05], [R0 - 0.22, SP - 0.04], [R0 - 0.22, SP + 0.12], [R0 - 0.02, SP + 0.14]], 48, -1); A.ink(HUE.night, SURF.plain, 0).turn(0, 0, 0, domeProf(R0, RI, SP, 0, k1, 14), 48, -1);
  const top = SP + RI * Math.sin(k1), on = (a, k, d) => { const c = Math.cos(k) * (R0 - d), y = SP + Math.sin(k) * (RI - d); return [Math.cos(a) * c, y, Math.sin(a) * c]; };
  for (let i = 0; i < 12; i++) { const a = DOOR + (i + 0.5) / 12 * TAU; for (let j = 0; j < 14; j++) { const u = lerp(0.03, k1, j / 14), v = lerp(0.03, k1, (j + 1) / 14), w = (k) => lerp(0.13, 0.05, k / k1) / Math.max(0.2, Math.cos(k)) / R0; A.ink(HUE.gilt, SURF.plain, 0.02); A.K.Q(on(a - w(u), u, 0.1), on(a + w(u), u, 0.1), on(a + w(v), v, 0.1), on(a - w(v), v, 0.1), [-Math.cos(a), -0.4, -Math.sin(a)]); for (const s of [-1, 1]) A.K.Q(on(a + w(u) * s, u, 0.1), on(a + w(u) * s, u, 0), on(a + w(v) * s, v, 0), on(a + w(v) * s, v, 0.1), [-Math.sin(a) * s, 0, Math.cos(a) * s]); } }
  for (const k of [0.36, 0.78, 1.12]) { A.ink(HUE.gilt, SURF.plain, 0.02); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = (i + 1) / 60 * TAU; A.K.Q(on(a, k - 0.008, 0.05), on(b, k - 0.008, 0.05), on(b, k + 0.008, 0.05), on(a, k + 0.008, 0.05), [-Math.cos(a), -0.6, -Math.sin(a)]); } }
  let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); A.ink(0xf0dca0, SURF.plain, 0.1); yield;
  for (let i = 0; i < 520; i++) { let a = rnd() * TAU, k = 0.06 + rnd() * 1.26; if (rnd() > Math.cos(k) + 0.1) continue; if (i % 2) k = Math.min(1.3, Math.max(0.06, 0.7 + 0.42 * Math.sin(a) + (rnd() - 0.5) * 0.28)); const s = 0.018 + 0.05 * rnd() ** 5, c = on(a, k, 0.04), t = [-Math.sin(a), 0, Math.cos(a)], u = on(a, k + 0.01, 0.04).map((q, e) => q - c[e]), l = Math.hypot(...u); const q = (x, y) => c.map((v, e) => v + t[e] * x * s + u[e] / l * y * s); A.K.Q(q(0, -1.3), q(0.55, 0), q(0, 1.3), q(-0.55, 0), [-Math.cos(a), -1, -Math.sin(a)]); A.K.Q(q(-1.3, 0), q(0, 0.55), q(1.3, 0), q(0, -0.55), [-Math.cos(a), -1, -Math.sin(a)]); }
  A.ink(HUE.gilt).turn(0, top - 0.12, 0, [[EYE + 0.2, 0], [EYE - 0.04, 0.02], [EYE - 0.04, 0.3]], 32, -1); drum(A, { r: EYE, n: 12, a0: 0, lo: top, top: top + 2.1, ink: white, trim, panes, thick: 0.2, wins: () => [{ x: 0, y: top + 0.45, w: 0.4, h: 1.35, flat: true, deep: 0.12, gain: 2.4 }] }); A.ink(HUE.white).turn(0, top + 2.1, 0, [[EYE + 0.02, 0], [EYE * 0.8, 0.4], [EYE * 0.4, 0.62], [0, 0.7]], 24, -1);

  /* the floor: pale stone and dark, and the three steps down to the sea */
  const FL = [[5.35, 5.6, HUE.dark], [5.6, 6.7, HUE.light], [6.7, R0 + 0.5, HUE.dark]]; for (const [a, b, h] of FL) B.ink(h, SURF.slab, 0.05).ring(a, b, 0, 0, TAU, 72); B.plates(0, TAU, 24, 5.35, R0 + 0.6, 0);
  B.ink(HUE.dark, SURF.plain, 0.03); for (let i = 0; i < 24; i++) { const a = (i + 0.5) / 24 * TAU, q = (t, r) => P(t, r, 0.006); B.K.Q(q(a - 0.012, 5.66), q(a, 5.62), q(a + 0.012, 5.66), q(a, 6.66), [0, 1, 0]); }
  const ST = [[5.35, 4.88, -0.28], [4.88, 4.41, -0.56], [4.41, MAP.r, -0.84]]; ST.forEach(([o, i, y], n) => { const hi = y + 0.28; B.ink(HUE.white, SURF.plain, 0.03).skirt(o, y, hi - 0.05, -1, 0, TAU, 72); B.ink(HUE.light).ring(o - 0.03, o + 0.01, hi - 0.05, 0, TAU, 72, -1).skirt(o - 0.03, hi - 0.05, hi, -1, 0, TAU, 72).ring(o - 0.03, o + 0.01, hi, 0, TAU, 72); B.ink(n === 2 ? HUE.dark : HUE.light, SURF.slab, 0.05).ring(i - 0.01, o + 0.01, y, 0, TAU, 72); B.plates(0, TAU, 24, i - 0.03, o, y); });
  B.ink(HUE.gilt, SURF.plain, 0.03).skirt(MAP.r + 0.03, MAP.y, MAP.y + 0.05, -1, 0, TAU, 72).ring(MAP.r + 0.03, MAP.r + 0.12, MAP.y + 0.05, 0, TAU, 72).skirt(MAP.r + 0.12, MAP.y, MAP.y + 0.05, 1, 0, TAU, 72);

  /* the sphere of hoops over the sea: its middle, two through its poles and one leaning, hung from the lantern by a rod */
  D.ink(HUE.gilt, SURF.plain, 0.03); yield; D.hoop([0, S.y, 0], S.r, 0.06, [1, 0, 0], [0, 0, 1], 64); D.hoop([0, S.y, 0], S.r + 0.03, 0.035, [1, 0, 0], [0, 1, 0], 56); D.hoop([0, S.y, 0], S.r + 0.03, 0.035, [0, 0, 1], [0, 1, 0], 56); const l = 0.41; yield; D.hoop([0, S.y, 0], S.r - 0.1, 0.045, [1, 0, 0], [0, Math.sin(l), Math.cos(l)], 60);
  for (const s of [-1, 1]) { const y = S.y + S.r * 0.7 * s; D.hoop([0, y, 0], S.r * Math.sqrt(1 - 0.49), 0.022, [1, 0, 0], [0, 0, 1], 44); } D.tube([0, S.y + S.r, 0], [0, top + 2.4, 0], 0.045, 0.045, 8); D.ball(0, S.y + S.r + 0.12, 0, 0.16).ball(0, S.y - S.r - 0.05, 0, 0.12); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; D.tube(P(a, S.r, S.y), [0, S.y + S.r + 2.2, 0], 0.012, 0.012, 4); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = i % 4 ? 0.05 : 0.1; D.tube(P(a, S.r - 0.05, S.y), P(a, S.r - 0.05 - b, S.y), 0.01, 0.01, 4); }
  /* six lamps, dark: a cage, a cap and clear glass with nothing in it */
  const clear = new Round(null, 5, 0); for (const q of LIGHTS) { const { x, y, z } = q; D.ink(HUE.gilt, SURF.plain, 0.03); D.tube([x, S.y, z], [x, y + 0.3, z], 0.014, 0.014, 5); D.turn(x, y + 0.2, z, [[0.13, 0], [0.13, 0.03], [0.05, 0.1], [0.02, 0.14]], 10); D.turn(x, y - 0.26, z, [[0, -0.07], [0.03, -0.05], [0.07, 0], [0.09, 0.05]], 10); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, c = Math.cos(a), s = Math.sin(a); D.tube([x + c * 0.09, y - 0.2, z + s * 0.09], [x + c * 0.18, y, z + s * 0.18], 0.007, 0.007, 4); D.tube([x + c * 0.18, y, z + s * 0.18], [x + c * 0.12, y + 0.2, z + s * 0.12], 0.007, 0.007, 4); } clear.turn(x, y, z, [[0.085, -0.2], [0.15, -0.1], [0.17, 0], [0.15, 0.12], [0.11, 0.2]], 12); }
  /* it may be stood on by one who comes down on it */
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; D.block(a, b, S.r - 0.1, S.r + 0.1, S.y - 0.06, S.y + 0.05); D.plate(a, b, S.r - 0.14, S.r + 0.14, S.y + 0.06); } yield;

  /* round the wall, between the pilasters: long benches, two chests of charts, lamps */
  for (const [i, k] of [[1, 'bench'], [2, 'charts'], [3, 'bench'], [5, 'bench'], [6, 'charts'], [7, 'bench'], [9, 'bench'], [10, 'charts'], [11, 'bench']]) { const a = DOOR + i / 12 * TAU, p = P(a, R0, 0); B.K.in(p[0], 0, p[2], Math.atan2(-Math.cos(a), -Math.sin(a)), (K) => {
    if (k === 'bench') { B.ink(HUE.white, SURF.plain, 0.03); for (const u of [-1, 0, 1]) K.B(u - 0.09, u + 0.09, 0, 0.4, 0.05, 0.42, 0.85); K.B(-1.25, 1.25, 0.4, 0.47, 0, 0.5, 1); B.ink(HUE.cloth, SURF.cloth, 0.05); K.B(-1.18, 1.18, 0.47, 0.53, 0.04, 0.46, 1); K.solid(-1.25, 1.25, 0, 0.5, 0, 0.5); K.floor(-1.25, 1.25, 0, 0.5, 0.53); }
    else { B.ink(HUE.wood, SURF.wood, 0.06); K.B(-0.85, 0.85, 0, 1.02, 0.02, 0.6, 0.8); B.ink(HUE.wood2, SURF.wood, 0.04); K.B(-0.9, 0.9, 1.02, 1.08, 0, 0.66, 1); for (let r = 0; r < 6; r++) for (const s of [-1, 1]) { B.ink(HUE.wood, SURF.wood, 0.14); K.B(s > 0 ? 0.03 : -0.8, s > 0 ? 0.8 : -0.03, 0.08 + r * 0.155, 0.21 + r * 0.155, 0.6, 0.62, 1); B.ink(HUE.gilt); K.B(s * 0.415 - 0.06, s * 0.415 + 0.06, 0.13 + r * 0.155, 0.155 + r * 0.155, 0.62, 0.64, 1); }
      B.ink(0xd8c9a0, SURF.cloth, 0.05); K.B(-0.5, 0.35, 1.08, 1.088, 0.1, 0.55, 1); for (let r = 0; r < 3; r++) K.tube([-0.7 + r * 0.06, 1.13 + (r === 1 ? 0.07 : 0), 0.12], [-0.62 + r * 0.06, 1.13 + (r === 1 ? 0.07 : 0), 0.56], 0.045, 0.045, 7); B.ink(HUE.brass); K.tube([0.2, 1.1, 0.3], [0.45, 1.1, 0.42], 0.012, 0.012, 5); B.turn(0, 0, 0, [[0, 0]], 3); K.solid(-0.88, 0.88, 0, 1.06, 0, 0.64); K.floor(-0.88, 0.88, 0, 0.64, 1.08); } }); }
  for (let i = 0; i < 12; i++) sconce(B, DOOR + (i + 0.5) / 12 * TAU, R0 - 0.2, 2.5, lamps, 1);

  /* on the walls: a hanging and a slate by turns on the piers, a shallow panel under each window and a narrow one at each side,
     and what they have left about */
  const dr = new Drawings(); yield; for (let i = 0; i < 12; i++) { const a = DOOR + (i + 0.5) / 12 * TAU, w = DOOR + i / 12 * TAU, sp = R0 / Math.cos(PI / N); if (i % 2) hanging(B, dr, a, R0 - 0.2, 3.35, 7.3, 0.62, i >> 1); else { framed(B, dr, a, R0 - 0.2, 3.5, 4.32, 0.54, 'slate' + ((i >> 1) % 4)); panel(A, a, R0 - 0.2, 4.85, 7.25, 0.44); }
    if (i) panel(A, w, R0, 0.62, 2.35, 1.3, 0xbccac8); for (const s of [-1, 1]) if (i || s) panel(A, a + s * 0.0955, sp * Math.cos(PI / N - 0.0955 + 0.0) - 0.005, 2.7, 7.4, 0.3); }
  { const [x, , z] = P(DOOR + 1 / 12 * TAU, R0 - 0.28, 0); cup(B, x - 0.35, 0.53, z); B.K.in(...P(DOOR + 7 / 12 * TAU, R0, 0), yawOf(DOOR + 7 / 12 * TAU), (K) => { B.ink(0x5a4636, SURF.cloth, 0.06); K.B(0.35, 1.0, 0.53, 0.58, 0.08, 0.5, 1); K.B(0.4, 0.95, 0.58, 0.62, 0.12, 0.44, 1); K.B(0.42, 0.9, 0.16, 0.56, 0.5, 0.53, 0.8); }); const q = DOOR + 2 / 12 * TAU, y = 1.09; B.K.in(...P(q, R0, 0), yawOf(q), (K) => { B.ink(HUE.wood2, SURF.wood, 0.05); K.B(0.05, 0.78, 0.7, 0.82, 0.6, 0.86, 1); B.ink(0xd9cba4, SURF.cloth, 0.08); K.B(0.1, 0.6, 0.8, 0.835, 0.62, 0.83, 1); B.ink(HUE.gilt); K.B(0.36, 0.48, 0.745, 0.77, 0.86, 0.88, 1); }); const e = P(q + 0.09, R0 - 0.33, 0); stubs(B, e[0], y, e[2], 4); const f = P(DOOR + 6 / 12 * TAU - 0.07, R0 - 0.35, 0); stubs(B, f[0], y, f[2], 2); cup(B, f[0] + 0.24, y, f[2], 0x9a5a3c); }
  { const [x, , z] = P(DOOR + 0.86, 6.02, 0); chalk(B, x, 0, z, 0.42, 5, 0.4); const [u, , v] = P(DOOR + 9.6 / 12 * TAU, 6.05, 0); chair(B, u, 0, v, -PI / 2 + 0.5, 0x5a3f34); } yield;

  const mat = surface('mages-hall'), Lk = { lamps, panes, occ: [], base: [0.06, 0.05] }, shell = finish(A.M, 'coast-mages-hall:shell', Lk, mat); yield; const body = finish(B.M, 'coast-mages-hall', Lk, mat); yield; const gm = metal('mages-gilt'), gold = finish(D.M, 'coast-mages-hall:gilt', Lk, gm), gl = seaGlass(panes, 'coast-mages-hall:glass'), mm = islands(g, Lk, zone), dm = dr.done('coast-mages-hall:drawn', Lk); yield;
  const cg = clear.M.mesh('coast-mages-hall:lamps'); cg.material = new THREE.MeshPhongMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.22, shininess: 90, specular: 0xffffff, depthWrite: false }); cg.castShadow = false;
  shell.receiveShadow = body.receiveShadow = body.castShadow = gold.castShadow = true; g.add(shell, body, gold, gl, cg, dm);
  return { shell, tick() { for (const m of [mat, mm, gm, dm.material]) hour(m, { lamp: [0.3, 1.5], col: [1, 0.7, 0.42], sky: 1.75 }); gl.userData.tick(); }, glows: lamps.filter((_, i) => i % 2).map((l) => ({ x: l.x, y: l.y, z: l.z, r: 0.06 })),
    chests: [{ id: 'coast:mages:hall', x: 0, z: -(R0 - 0.52), up: 0, yaw: Math.PI, reach: 1 }] };
}

/* where people may be put (piece 22): x, z, the floor, the way they look; what each place is for */
const look = (x, z, tx, tz) => Math.atan2(-(tx - x), -(tz - z));
export const PLACES = [
  { id: 'hall:north', x: 0, z: -5.9, y: 0, yaw: look(0, -5.9, 0, 0), what: 'at the head of the map, facing the door' },
  { id: 'hall:step', x: 3.4, z: 3.1, y: -0.56, yaw: look(3.4, 3.1, 0, 0), what: 'on the second step, looking at the home island' },
  { id: 'hall:charts', x: -5.24, z: 3.02, y: 0, yaw: look(-5.24, 3.02, -6.06, 3.5), what: 'at a chest of charts' },
];
export const HALLROOM = {
  id: 'coast-mages-hall', name: 'The Mages’ Round Hall', within: 'Within the mages’ round hall', enter: 'Go in: the round hall', exit: 'Go out to the court', street: 'The Mages’ Court',
  stand: [0, 6.1, 0], leave: { x: 0, z: 6.5, r: 1.5 }, sun: true, air: 0.3, build, roof: (x, z) => (x * x + z * z < EYE * EYE ? SP + RI + 1.9 : domeAt(R0, RI, SP - 0.05)(x, z)),
  light: { day: { amb: [0.72, 0.78, 0.84], ambI: 0.42, gnd: [0.36, 0.33, 0.29], fog: [0.16, 0.18, 0.2], fogD: 0.003, keyI: 0.4, sunI: 6.5, fill: 0.2 }, night: { amb: [0.42, 0.42, 0.5], ambI: 0.5, gnd: [0.26, 0.2, 0.14], fog: [0.02, 0.02, 0.026], fogD: 0.004, keyI: 0.35, fill: 0.35 } },
  zone(Z) { Z.ground = (x, z) => (x * x + z * z < 5.36 * 5.36 ? MAP.y - 0.02 : 0); }, plan: [[-R0, -R0, R0, R0]], tick(p, dt, room) { if (room.out) room.out.tick(); },
};
