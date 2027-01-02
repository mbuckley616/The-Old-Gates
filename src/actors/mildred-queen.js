/* global THREE */
// Mildred as a raider queen (Session 4141; Michael, 29 Dec 2026, of the coat: "I would prefer Mildred look more like a viking raider queen if we can. Keep her hair red, but maybe she has
// chainmail and a wolf pelt / bear pelt as a shoulder cover instead of this coat"). Two of her: mail to the thigh over her dark red, short in the sleeve, a broad belt of bronze with Wilf's bell
// on it, silver at her neck and arms; and over the shoulders the pelt of a wolf, grey and close, its tail to her knee, or of a bear, brown, longer in the hair, broader and down to her
// knee. On the link `mildred-two` alone (mildred-two.js) until he has picked. It is hung on her as the coat is (`hang`, mildred-wear.js), and asked for the same way: `queen(kind)` is a `wear`.
import { Builder, mix, norm, shade } from './builder.js';
import { figureGeometry } from './figure.js';
import { lambert, RIM } from '../render/shared.js';
import { rng } from '../core/util.js';
import { at, bell, cut, DEFS, four, girth, hang, hides, lay, NECK, sheet, skin, wA, wT } from './mildred-wear.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const STEEL = 0x85817a, BRONZE = 0x9a6a2c, GOLD = 0xb98a3a, SILVER = 0xb9bec4, HIDE = 0x3a2416, WOOL = 0x5a1712, BONE = 0xd8ccae;
const CUFF = 1.215, HEM = 0.70, WOOL_HEM = 0.615, BELT = 1.035;
/* what is hers under it: her arms bare, no shirt's skirt (it came through the mail's), a band of leather on each, the hem of her shirt in gold thread. Her face, her hair and her build are as they were */
export const queenLook = (look) => ({ ...look, skirt: '', sleeve: look.skin, bracer: 0x4a2f1c, trim: 0x8a6428 });

/* ---- mail: rings in rows, each row laid the other way, by where they are on her (`aMail`, in metres round her and up her). From far off it is one grey with a glint in it */
const PITCH = 0.0112;
function mailMaterial(body) {
  const u = body.userData, m = lambert({ vertexColors: true }, {
    key: 'queenmail', uniforms: { uFlash: u.flash, uTint: u.tint, uGlow: u.glow },
    vpars: 'attribute vec2 aMail; varying vec2 vMail;', vmain: 'vMail = aMail;',
    fpars: '#define RIM_K 0.3\nuniform float uFlash; uniform vec3 uTint; uniform vec3 uGlow; varying vec2 vMail; float ring_; float row_; float fine_;',
    fcolor: /* glsl */`{ vec2 q = vMail / ${PITCH.toFixed(4)}; q.y *= 1.25; row_ = mod(floor(q.y), 2.0) * 2.0 - 1.0; q.x += 0.25 * row_; vec2 f = fract(q) - 0.5; float w = max(fwidth(q.x), fwidth(q.y)); fine_ = smoothstep(0.75, 0.3, w);
      float r = length(f * vec2(0.92, 0.84)); ring_ = smoothstep(0.17, 0.08, abs(r - 0.33)); float over = 0.72 + 0.5 * smoothstep(-0.4, 0.4, f.x * row_);
      if (vMail.y < -1.0) { fine_ = 0.0; ring_ = 0.0; diffuseColor.rgb *= uTint; } else { diffuseColor.rgb *= uTint * mix(0.62, mix(0.16, 1.1 * over, ring_), fine_); ring_ = mix(0.5, ring_, fine_); } if (!gl_FrontFacing) { diffuseColor.rgb *= 0.3; ring_ = 0.0; } }`,
    fnormal: '{ vec3 up_ = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), si_ = normalize(cross(up_, normal) + 1e-4); normal = normalize(normal + si_ * row_ * 0.33 * fine_ - up_ * 0.1 * fine_); }',
    flight: RIM + /* glsl */`if (!gl_FrontFacing) outgoingLight *= 0.14; /* (the inside of her skirts is in their shade) */ { vec3 V = normalize(vViewPosition), L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), H = normalize(V + L); float lit = smoothstep(0.02, 0.3, dot(outgoingLight, vec3(0.4))), s = pow(max(dot(normal, H), 0.0), 18.0);
      float sky = max(dot(reflect(-V, normal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)), 0.0); outgoingLight += ring_ * vColor * (uSunColor * s * 0.55 * lit + uSkyColor * sky * 0.05 * (1.0 - gloomAt(vWPos, 0.0)));
      outgoingLight = mix(outgoingLight, vec3(1.6, 1.25, 0.9), uFlash) + uGlow; }`,
  });
  m.userData = u; return m;
}
/* `put` lays something in and says, for each corner of it, where in the rings it is */
function ringed(B, where, put) { const f = B.pos.length / 3; put(); for (let i = f; i < B.pos.length / 3; i++) B.uv[i] = where(B.pos[i * 3], B.pos[i * 3 + 1], B.pos[i * 3 + 2]); }
const round = (r) => Math.round(TAU * r / PITCH) * PITCH;   /* as many whole rings as go round her, so that they meet */

/* ---- the skirts of it: with the leg before her and at her sides, and a little swung behind, as the shirt under it goes */
const wS = (x, y, z) => { const h = Math.max(lerp(1, 0.06, sm(1.02, 0.8, y)), 0.1 * sm(0.72, 0.5, y)), r = sm(-0.045, 0.045, x), t = 0.35 * (1 - h) * sm(0.02, 0.12, z) * sm(0.9, 0.62, y), e = 1 - h - t; return ['hips', h, 'thighR', e * r, 'thighL', e * (1 - r), 'tail', t]; };
/* how far round her from the front, on either hand: 0 before, pi behind */
const turn = (p) => Math.atan2(Math.abs(p[0]), -p[2]);

function mail(B, G, her) {
  const { body, arms } = skin(her), worn = (p) => shade(STEEL, (0.86 + 0.14 * Math.sin(p[0] * 31 + p[1] * 23) * Math.sin(p[2] * 27 + p[1] * 11)) * (1 - 0.18 * sm(1.0, 0.72, p[1])));
  const trunkR = round(0.155), up = (k) => (x, y, z) => [Math.atan2(k ? k * Math.abs(x) : x, -z) / TAU * trunkR, y];
  for (const T of body) { const P0 = cut(cut(T, (p) => p[1] - 1.02), (p) => NECK(p[2]) - 0.006 - p[1] + 0.1 * sm(0.1, 0.14, Math.abs(p[0]))); for (const s of [1, -1]) { const H = cut(P0, (p) => s * p[0]); if (H.length > 2) ringed(B, up(s), () => lay(B, H, 0.0105, worn)); } }
  /* its sleeves, to above the elbow, a little wider than the arm */
  const armR = round(0.056);
  for (const T of arms) { const s = T[0].p[0] > 0 ? 1 : -1, mid = (p) => { const q = G.arm(s, Math.min(1.4, p[1])); return p[0] - q[0]; }, P0 = cut(T, (p) => p[1] - CUFF);
    for (const e of [1, -1]) { const H = cut(P0, (p) => e * mid(p)); if (H.length > 2) ringed(B, (x, y, z) => { const q = G.arm(s, Math.min(1.4, y)); return [e * Math.atan2(Math.abs(x - q[0]), -(z - q[1])) / TAU * armR, y]; }, () => lay(B, H, (p) => 0.0105 + 0.007 * sm(1.34, CUFF, p[1]), worn)); } }
  /* the skirt: close over the hip, cut up a little before and behind so that she can stride, its edge in points */
  const R = (a, y) => { const Y = Math.max(y, 0.84), b = Math.max(G.trunk(a, Y), G.trunk(a + 0.13, Y), G.trunk(a - 0.13, Y)) + 0.016; return b * (1 + 0.07 * sm(0.9, 0.6, y)) + 0.008 * sm(0.95, 0.65, y) * Math.sin(a * 6 + 0.5); };
  const slit = (y) => 0.16 * sm(0.84, HEM, y), N = 41, ROWS = 15;
  for (const s of [1, -1]) ringed(B, up(s), () => sheet(B, N, ROWS, (U, v) => { const u = s > 0 ? 1 - U : U, i = Math.round(u * (N - 1)), y = lerp(1.05, HEM, v) - (v > 0.97 ? (i & 1 ? 0.022 : 0) : 0), a = s * lerp(slit(y), Math.PI - slit(y), u); return at(a, R(a, y), y); }, (U, v) => (v > 0.9 ? shade(BRONZE, 1.05) : worn([U * 0.3 * s, lerp(1.05, HEM, v), U * 0.2])), wS));
  /* her dark red below the mail, a band woven in its hem: cut in the same strips as the mail and as far in from it all the way, so that neither comes through the other. Of the same stuff to the shader, but no rings in it */
  for (const s of [1, -1]) { const gap = (y) => 0.1 * sm(0.72, WOOL_HEM, y); ringed(B, () => [0, -9], () => sheet(B, N, 8, (U, v) => { const u = s > 0 ? 1 - U : U, y = lerp(0.775, WOOL_HEM, v), a = s * lerp(gap(y), Math.PI - gap(y), u); return at(a, R(a, y) - 0.013 + 0.012 * sm(HEM - 0.025, WOOL_HEM, y), y); }, (u, v) => (v > 0.84 ? (Math.round(u * (N - 1)) >> 1 & 1 ? 0x8a6428 : 0x3a1410) : shade(WOOL, 0.75 + 0.12 * Math.sin(u * 40))), wS)); }
  return R;
}

/* ---- hair: one lock, wide at its root and bent to a point; all of it goes with the place it grows from */
const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function lock(B, p, n, dir, len, wid, c0, c1, w, sag, side) {
  const s = norm(X(dir, n)), q = (a, b, c) => [0, 1, 2].map((i) => p[i] + n[i] * a + s[i] * b + dir[i] * c), h = len * 0.5;
  const V = [q(-0.005, wid, 0), q(-0.005, -wid, 0), q(0.002, wid * 0.8 + side * 0.4, h), q(wid * 0.6 + len * 0.04, side * 0.4, h * 0.92), q(0.002, -wid * 0.8 + side * 0.4, h), q(-sag * len, side, len)];
  const cm = mix(c0, c1, 0.5), C = [c0, c0, cm, shade(cm, 1.15), cm, c1], e = [0.55, -0.55, 0.6, 0, -0.6, 0], f = B.pos.length / 3;
  V.forEach((v, i) => { B.own.push([f + i, norm(n.map((m, k) => m + s[k] * e[i] + (i === 5 ? dir[k] * 0.5 : 0)))]); B.vert(v[0], v[1], v[2], C[i], w); });
  const ok = (a, b, c) => { const m = X(V[b].map((v, i) => v - V[a][i]), V[c].map((v, i) => v - V[a][i])); return m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0; };
  for (const [a, b, c] of [[0, 3, 2], [0, 1, 3], [1, 4, 3], [2, 3, 5], [3, 4, 5]]) { if (ok(a, b, c)) B.ind.push(f + a, f + b, f + c); else B.ind.push(f + a, f + c, f + b); }
}
/* which way a hair lies on a place that faces `n`, if it would go `d` */
const lies = (n, d, lift) => { const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; return norm(d.map((v, i) => v - n[i] * (k - lift))); };

const HEAD = { wolf: [-0.185, 1.512, -0.055], bear: [-0.188, 1.545, -0.06] };   /* where the beast's head lies */
/* the two of them. `low`: how far down the arm; `hem`, `half`: how far down her back and how far round it, from the middle; `n`: how many locks to the square metre */
const KIND = {
  wolf: { low: 1.35, thick: 0.024, len: 0.082, wid: 0.0098, n: 5400, hem: 0.88, half: 0.86, hang: 0.03,
    fur: (p, R) => { const back = sm(-0.02, 0.1, p[2]), dark = back * sm(0.15, 0.04, Math.abs(p[0]) + 0.03 * R()), g = mix(mix(0x8a8a88, 0xb5ada0, 0.7 * (1 - back) * R()), 0x26272b, 0.9 * dark), k = 0.72 + 0.5 * R(); return [shade(g, 0.45 * k), shade(mix(g, 0xd8d2c4, 0.28 * (1 - dark) * R()), k)]; }, base: 0x4c4b4a },
  bear: { low: 1.285, thick: 0.04, len: 0.118, wid: 0.0135, n: 4200, hem: 0.60, half: 0.98, hang: 0.046,
    fur: (p, R) => { const k = 0.7 + 0.55 * R(), g = mix(0x3b2415, 0x2a1a10, sm(1.1, 0.6, p[1])); return [shade(g, 0.42 * k), shade(mix(g, 0x8a6038, 0.55 * R() * R() + 0.15), k)]; }, base: 0x20140c },
};
function pelt(B, G, her, kind) {
  const K = KIND[kind], R = rng('queen:' + kind), { body, arms } = skin(her), top = []; let total = 0;
  /* on the shoulders it is her own surface, a finger and more out, so it goes with every bone she has: from the neck to below the cap of the arm, open before */
  const edge = (p) => { const a = turn(p); return lerp(1.5, 1.375, sm(0.25, 0.95, a)) - 0.09 * sm(1.4, 2.2, a); };
  const out = (e) => K.thick * sm(-0.004, 0.05, e);
  const over = (T, f) => { const H = cut(cut(T, (p) => NECK(p[2]) - 0.012 - p[1] + 0.1 * sm(0.1, 0.14, Math.abs(p[0]))), f); if (H.length < 3) return; lay(B, H, (p) => 0.014 + out(f(p)), () => K.base); for (let i = 1; i < H.length - 1; i++) { const t = [H[0], H[i], H[i + 1]], x = X(t[1].p.map((v, k) => v - t[0].p[k]), t[2].p.map((v, k) => v - t[0].p[k])), l = Math.hypot(...x) / 2; if (l > 1e-8) { top.push([total += l, t, f]); } } };
  for (const T of body) over(T, (p) => p[1] - edge(p)); for (const T of arms) over(T, (p) => p[1] - K.low - 0.02 * Math.sin(p[2] * 40));
  const hair = (p, n, d, w, k = 1, f = 1) => { const [c0, c1] = K.fur(p, R), L = K.len * k * [0.65, 1, 1, 1.4][Math.floor(R() * 4)] * (0.8 + 0.4 * R()), r = () => (R() - 0.5) * 0.5; lock(B, p, n, lies(n, [d[0] + r(), d[1] + r() * 0.5, d[2] + r()], 0.22 * f), L, f * K.wid * (0.75 + 0.5 * R()), c0, c1, w, 0.16, (R() - 0.5) * L * 0.35); };
  for (let i = 0, n = Math.round(total * K.n); i < n; i++) {
    const q = R() * total; let lo = 0, hi = top.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (top[m][0] < q) lo = m + 1; else hi = m; } const [, T, f] = top[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const W = [1 - u - v, u, v], m = (k) => [0, 1, 2].map((j) => T[0][k][j] * W[0] + T[1][k][j] * W[1] + T[2][k][j] * W[2]), p = m('p'), nn = norm(m('n')), w = {}; T.forEach((c, j) => { for (const b in c.w) w[b] = (w[b] || 0) + c.w[b] * W[j]; });
    if (Math.hypot(p[0] - HEAD[kind][0], (p[1] - HEAD[kind][1]) * 0.8, p[2] - HEAD[kind][2] + 0.03) < (kind === 'wolf' ? 0.085 : 0.1)) continue; const o = 0.012 + out(f(p)), P = p.map((c, j) => c + nn[j] * o), l = Math.hypot(p[0], p[2]) || 1; hair(P, nn, [p[0] / l * 0.5, -1, p[2] / l * 0.5], four(w), lerp(1, 0.75, sm(1.44, 1.5, p[1])));
  }
  /* and down her back it hangs, from the blades of the shoulders, straight, clear of the belt: in legs and a tail at the end if it is the wolf's, and ragged if the bear's */
  const hem = (u) => (kind === 'wolf' ? K.hem + 0.1 * sm(0.25, 0.5, Math.abs(u)) * sm(1, 0.8, Math.abs(u)) - 0.07 * sm(0.55, 0.85, Math.abs(u)) : K.hem + 0.05 * u * u + 0.018 * Math.sin(u * 9 + 1)), half = (y) => K.half * (kind === 'wolf' ? lerp(1, 0.72, sm(1.35, 1.0, y)) : lerp(1, 0.9, sm(1.35, 0.7, y)));
  const back = (a, y) => { let r = 0; for (const Y of [y, y + 0.06, y + 0.12, y + 0.2, 1.3]) if (Y <= 1.34) r = Math.max(r, G.trunk(a, Math.max(0.86, Y)) - 0.1 * Math.max(0, Y - y)); return r + K.hang + (y < 1.1 ? 0.006 : 0); };
  const wB = (x, y, z) => { if (y > 1.02) return wT(x, y, z); const t = 0.9 * sm(1.02, 0.78, y); return ['hips', 1 - t, 'tail', t]; };
  const fall = (u, v) => { const y = lerp(1.4, hem(u), v), a = Math.PI + u * half(y); return at(a, back(a, y) - 0.02 * sm(0.8, 1, Math.abs(u)), y); };
  sheet(B, 15, 16, fall, () => K.base, wB);
  for (let i = 0, n = Math.round(K.n * 0.36 * (1.42 - K.hem) * K.half / 0.9); i < n; i++) { const u = R() * 2 - 1, v = Math.pow(R(), 0.85), p = fall(u, v), a = Math.PI + u * half(p[1]); hair(p, norm([Math.sin(a), 0.12, -Math.cos(a)]), [0.25 * u, -1, 0.05], wB(...p), 1.05); }
  /* its edges, so that nobody sees it is a sheet */
  for (let i = 0; i < 70; i++) { const s = i & 1 ? 1 : -1, p = fall(s * 0.98, (i + R()) / 70), a = Math.PI + s * half(p[1]); hair(p, norm([Math.sin(a + s * 0.5), 0, -Math.cos(a + s * 0.5)]), [s * 0.3, -1, 0], wB(...p)); }
  if (kind === 'wolf') { const z = (y) => back(Math.PI, Math.max(0.86, y)) + 0.012, q = [0.98, 0.86, 0.74, 0.62, 0.53], rr = [0.022, 0.036, 0.042, 0.034, 0.006], ring = q.map((y, i) => ({ p: [0.01 * Math.sin(i * 1.3), y, z(y)], ru: rr[i], rv: rr[i], w: wB(0, y, 0.2), c: K.base })); B.tube(ring, { seg: 7 });
    for (let i = 0; i < 90; i++) { const t = R() * 3.9, j = Math.floor(t), e = t - j, a = R() * TAU, r = lerp(rr[j], rr[j + 1], e), y = lerp(q[j], q[j + 1], e), n = norm([Math.cos(a), 0.1, Math.sin(a)]); hair([n[0] * r, y, z(y) + n[2] * r], n, [0, -1, 0], wB(0, y, 0.2), 0.9); } }
  return { K, R, hair, body };
}

/* ---- the beast's own face, flat as a hide's is, looking out over her left shoulder's front; and its two forelegs, down to where they are pinned */
function beast(B, kind, { K, hair }, front) {
  const w = ['chest', 0.62, 'armL', 0.38], wolf = kind === 'wolf', k = wolf ? 0.92 : 1.16, c = wolf ? [0x6f6f6e, 0xa39c90, 0x35353a] : [0x4a2f1a, 0x96704a, 0x2a190e];
  /* in its own numbers: its nose to -z and its crown up, a tenth of a metre to its skull */
  const o = HEAD[kind], yaw = 0.5, dip = 0.62, cy = Math.cos(yaw), sy = Math.sin(yaw), cd = Math.cos(dip), sd = Math.sin(dip);
  const put = (x, y, z) => { x *= k; y *= k; z *= k; const Y = y * cd + z * sd, Z = -y * sd + z * cd; return [o[0] + x * cy + Z * sy, o[1] + Y, o[2] - x * sy + Z * cy]; };
  const spin = (d) => { const a = put(...d), b = put(0, 0, 0); return norm(a.map((v, i) => v - b[i])); };
  B.xf = put; const V = [0, 1, 0], U = [1, 0, 0], T = (r) => B.tube(r.map(([y, z, ru, rv, col]) => ({ p: [0, y, z], ru, rv, rvF: rv * 0.7, w, c: col })), { u: U, v: V, seg: 10 });
  if (wolf) T([[0, 0.07, 0.05, 0.03, c[0]], [0.008, 0.03, 0.082, 0.05, c[0]], [0.01, -0.02, 0.078, 0.052, c[0]], [0, -0.062, 0.05, 0.036, c[1]], [-0.006, -0.11, 0.034, 0.028, c[1]], [-0.01, -0.15, 0.028, 0.022, c[0]], [-0.012, -0.168, 0.016, 0.012, c[2]]]);
  else T([[0, 0.07, 0.06, 0.04, c[0]], [0.008, 0.03, 0.094, 0.06, c[0]], [0.01, -0.02, 0.09, 0.062, c[0]], [-0.002, -0.06, 0.06, 0.042, c[1]], [-0.01, -0.1, 0.046, 0.034, c[1]], [-0.012, -0.132, 0.04, 0.029, c[1]], [-0.014, -0.148, 0.024, 0.018, c[2]]]);
  const nose = wolf ? -0.168 : -0.147; B.ellipsoid([0, -0.002, nose], wolf ? [0.015, 0.011, 0.011] : [0.023, 0.016, 0.013], 0x0a0908, w, { ws: 8, hs: 5 });
  for (const s of [1, -1]) {
    /* an ear; the slit where an eye was, and the brow over it; the teeth of the upper jaw */
    if (wolf) { B.tube([{ p: [0.05 * s, 0.038, 0.012], ru: 0.027, rv: 0.011, w, c: c[0] }, { p: [0.06 * s, 0.072, 0.018], ru: 0.02, rv: 0.008, w, c: c[2] }, { p: [0.066 * s, 0.108, 0.024], ru: 0.002, rv: 0.002, w, c: c[2] }], { seg: 7 }); B.tube([{ p: [0.051 * s, 0.045, 0.002], ru: 0.016, rv: 0.003, w, c: 0x1a1414 }, { p: [0.063 * s, 0.088, 0.013], ru: 0.004, rv: 0.002, w, c: 0x1a1414 }], { seg: 6 }); }
    else { B.ellipsoid([0.072 * s, 0.056, 0.022], [0.031, 0.031, 0.015], c[0], w, { ws: 9, hs: 6 }); B.ellipsoid([0.073 * s, 0.056, 0.01], [0.018, 0.019, 0.007], 0x140c08, w, { ws: 8, hs: 5 }); }
    const ex = wolf ? 0.04 : 0.043, ey = wolf ? 0.032 : 0.034, ez = wolf ? -0.052 : -0.058; B.ellipsoid([ex * s, ey, ez], [0.013, 0.0045, 0.008], 0x080606, w, { ws: 7, hs: 4 }); B.ellipsoid([ex * s * 1.02, ey + 0.009, ez + 0.006], [0.02, 0.008, 0.012], c[wolf ? 2 : 0], w, { ws: 7, hs: 4 });
    for (let i = 0; i < 4; i++) { const z = (wolf ? -0.15 : -0.13) + i * 0.02, x = (wolf ? 0.022 : 0.033) + i * 0.003, l = i ? 0.012 : wolf ? 0.028 : 0.032; B.tube([{ p: [x * s, -0.016, z], ru: 0.0055, rv: 0.0055, w, c: BONE }, { p: [x * s, -0.02 - l, z - 0.004], ru: 0.001, rv: 0.001, w, c: BONE }], { seg: 5 }); }
  }
  B.xf = null;
  /* hair on its cheeks and crown, longest behind the jaw */
  for (let i = 0; i < 170; i++) { const a = i * 2.399, t = (i + 0.5) / 170, z = lerp(0.085, 0.0, t), rx = (wolf ? 0.08 : 0.092) * (1 - 0.15 * t), ry = wolf ? 0.05 : 0.06; if (Math.sin(a) < -0.55) continue; if (z < -0.02 && Math.abs(Math.cos(a)) > 0.3 && Math.abs(Math.cos(a)) < 0.8) continue; const n = spin([Math.cos(a), Math.sin(a), 0.1]); hair(put(Math.cos(a) * rx, 0.008 + Math.sin(a) * ry, z), n, spin([Math.cos(a) * 0.35, 0, 1]), w, 0.42 - 0.12 * t, 0.7); }
  /* the forelegs: over the collar bones and in to the brooch, a paw on the end of each with its claws */
  for (const s of [1, -1]) {
    const L = wolf ? 0.024 : 0.034, P = [[0.135, 1.43], [0.105, 1.39], [0.072, 1.345], [0.046, 1.3], [0.05, 1.255], [0.054, wolf ? 1.222 : 1.2]], rr = [1.35, 1.2, 1, 0.92, 1.15, 0.7], pl = (x, y) => [s * x, y, front(s * x, y) - 0.014 - L * 0.55], ww = (y) => wT(0, Math.max(1.2, y));
    B.tube(P.map(([x, y], i) => ({ p: pl(x, y), ru: L * rr[i], rv: L * 0.62 * rr[i], w: ww(y), c: wolf ? c[1] : i > 3 ? 0x75502f : c[0] })), { seg: 8 });
    for (let i = 0; i < (wolf ? 44 : 56); i++) { const t = (i + 0.5) / (wolf ? 44 : 56) * 3.1, j = Math.floor(t), e = t - j, x = lerp(P[j][0], P[j + 1][0], e), y = lerp(P[j][1], P[j + 1][1], e), q = pl(x, y), a = -Math.PI / 2 + Math.sin(i * 2.4) * 1.35, n = norm([Math.cos(a), 0.1, Math.sin(a)]), r = L * lerp(rr[j], rr[j + 1], e); hair([q[0] + n[0] * r, q[1], q[2] + n[2] * r * 0.62], n, [-s * 0.5, -1, 0], ww(y), wolf ? 0.42 : 0.4); }
    const [px, py, pz] = pl(...P[5]); for (let i = -1.5; i <= 1.5; i++) { const x = px + i * L * 0.48; B.ellipsoid([x, py + 0.004, pz - L * 0.2], [L * 0.3, L * 0.55, L * 0.42], wolf ? c[1] : 0x75502f, ww(py), { ws: 6, hs: 4 }); B.tube([{ p: [x, py - L * 0.3, pz - L * 0.4], ru: L * 0.11, rv: L * 0.11, w: ww(py), c: wolf ? 0x2a2420 : 0xcbbd98 }, { p: [x, py - L * (wolf ? 0.75 : 1.15), pz - L * 0.3], ru: 0.0012, rv: 0.0012, w: ww(py), c: wolf ? 0x15110f : 0x8a7852 }], { seg: 5 }); }
  }
  /* the brooch that holds them, as broad as a palm, bronze round a red stone */
  const y = 1.298, z = front(0, y) - (wolf ? 0.045 : 0.056), W = wT(0, y), disc = (r, d, h, col) => B.tube([{ p: [0, y, z - d], ru: r, rv: r, w: W, c: shade(col, 0.7) }, { p: [0, y, z - d - h * 0.7], ru: r, rv: r, w: W, c: col }, { p: [0, y, z - d - h], ru: r * 0.82, rv: r * 0.82, w: W, c: shade(col, 1.15), capC: col }], { u: U, v: V, seg: 18 });
  disc(0.041, 0, 0.011, BRONZE); disc(0.029, 0.009, 0.006, 0x3a2410); B.ellipsoid([0, y, z - 0.015], [0.015, 0.015, 0.008], 0x7a1410, W, { ws: 9, hs: 6 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.ellipsoid([Math.cos(a) * 0.022, y + Math.sin(a) * 0.022, z - 0.016], [0.0046, 0.0046, 0.004], GOLD, W, { ws: 5, hs: 4 }); }
}

/* ---- what is neither mail nor beast: the wool under it, the belt, the silver */
function goods(B, G, R) {
  /* the belt: broad, of thick hide, edged; seven plates of bronze on it and a great round buckle; its end hangs */
  const Rb = (a, y) => Math.max(G.trunk(a, y), G.trunk(a + 0.1, y), G.trunk(a - 0.1, y)) + 0.0175, H = 0.033, slope = (a) => BELT - 0.012 * Math.cos(a);
  sheet(B, 61, 7, (u, v) => { const a = u * TAU, q = (v - 0.5) * 2, y = slope(a) - q * H; return at(a, Rb(a, BELT) + 0.007 * (1 - q * q * q * q), y); }, (u, v) => shade(HIDE, v < 0.16 || v > 0.84 ? 0.6 : 1.05), wT);
  for (const a of [0.55, 1.0, 1.5, 2.1, -0.55, -1.0, -1.5, -2.1]) { const r = Rb(a, BELT) + 0.006, y = slope(a), F = (da, dy, o) => at(a + da, r + o, y + dy), w = wT(Math.sin(a) * r, y), f = B.pos.length / 3, q = 0.021, h = 0.024, e = q / r; for (const [x, v, o, c] of [[-e, -h, 0, 0.6], [e, -h, 0, 0.6], [e, h, 0, 0.8], [-e, h, 0, 0.8], [-e * 0.72, -h * 0.74, 0.007, 1], [e * 0.72, -h * 0.74, 0.007, 1], [e * 0.72, h * 0.74, 0.007, 1.2], [-e * 0.72, h * 0.74, 0.007, 1.2]]) B.vert(...F(x, v, o), shade(BRONZE, c), w); for (const t of [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]]) B.ind.push(...t.map((i) => f + i)); B.ellipsoid(F(0, 0, 0.008), [0.0085, 0.0085, 0.0085], GOLD, w, { ws: 7, hs: 5 }); }
  { const y = slope(0), r = Rb(0, BELT), w = wT(0, y), z = -(r + 0.014); const ring = (r0, t, c) => sheet(B, 21, 6, (u, v) => { const a = u * TAU, q = v * TAU; return [Math.cos(a) * (r0 + t * Math.cos(q)), y + Math.sin(a) * (r0 + t * Math.cos(q)), z - t * Math.sin(q)]; }, c, w ? () => w : null); ring(0.036, 0.0075, BRONZE); ring(0.02, 0.0045, GOLD); B.ellipsoid([0, y, z - 0.002], [0.012, 0.012, 0.009], BRONZE, w, { ws: 8, hs: 5 }); for (const s of [1, -1]) B.box([0, y + s * 0.027, z - 0.002], [0.0035, 0.008, 0.004], GOLD, w);
    /* the end of it, tucked through and hanging over the mail */
    sheet(B, 3, 10, (u, v) => { const Y = lerp(y - 0.02, 0.77, v), a = 0.2 + 0.1 * v + (u - 0.5) * 0.17 * (v > 0.95 ? 0.7 : 1); return at(a, Math.max(Rb(a, Math.max(0.86, Y)), R(a, Y)) + 0.007, Y); }, (u, v) => (v > 0.86 ? BRONZE : shade(HIDE, u === 0.5 ? 1.1 : 0.75)), (x, Y, zz) => (Y > 0.98 ? wT(x, Y) : wS(x, Y, zz))); }
  bell(B, (a, y) => R(a, y) + 0.004);
  /* silver, twisted: round her neck, open before with a knob on each end, and about each arm over the leather */
  const twist = (i) => shade(SILVER, i % 2 ? 1.1 : 0.55), M = 34;
  B.tube(Array.from({ length: M }, (_, i) => { const a = lerp(0.3, TAU - 0.3, i / (M - 1)), r = 0.083 + 0.01 * Math.abs(Math.sin(a)) + 0.005, y = 1.505 - 0.02 * Math.cos(a); return { p: at(a, r, y), ru: 0.0085, rv: 0.0085, w: ['chest', 0.75, 'neck', 0.25], c: twist(i) }; }), { u: [0, 1, 0], v: [1, 0, 0], seg: 6 });
  for (const s of [1, -1]) B.ellipsoid(at(s * 0.3, 0.09, 1.486), [0.014, 0.014, 0.014], SILVER, ['chest', 0.75, 'neck', 0.25], { ws: 8, hs: 6 });
  for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L', band = (y, t, c, o = 0.003) => { const q = G.arm(s, y); sheet(B, 19, 6, (u, v) => { const a = u * TAU, e = v * TAU, r = t * Math.cos(e); return [q[0] + Math.sin(a) * (q[2] + o + t + r), y + t * 1.1 * Math.sin(e), q[1] - Math.cos(a) * (q[3] + o + t + r)]; }, (u) => c(Math.round(u * 18)), () => (y < 1.14 ? ['fore' + S, 1] : wA(S, y))); }; band(CUFF, 0.0055, () => BRONZE, 0.014); for (const y of s > 0 ? [1.05, 0.965] : [1.056, 1.041, 0.965]) band(y, 0.005, twist, -0.003); }
}

const CUT = {};
function made(look, kind) {
  if (CUT[kind]) return CUT[kind]; const her = figureGeometry(look, 'A'), G = girth(her), done = (B) => { const g = B.geometry(), N = g.attributes.normal; for (const [k, n] of B.own) N.setXYZ(k, n[0], n[1], n[2]); if (B.uv) { const a = new Float32Array(B.pos.length / 3 * 2); B.uv.forEach((q, i) => { a[i * 2] = q[0]; a[i * 2 + 1] = q[1]; }); g.setAttribute('aMail', new THREE.BufferAttribute(a, 2)); } g.computeBoundingSphere(); return g; };
  const M = new Builder(DEFS), B = new Builder(DEFS); M.own = []; M.uv = []; B.own = []; const R = mail(M, G, her);
  /* where her front is, straight before a place */
  const F = skin(her).body.filter((T) => T.every((v) => v.p[2] < 0.03)), front = (x, y) => { let z = 0; for (const [a, b, c] of F) { const d = (b.p[1] - c.p[1]) * (a.p[0] - c.p[0]) + (c.p[0] - b.p[0]) * (a.p[1] - c.p[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b.p[1] - c.p[1]) * (x - c.p[0]) + (c.p[0] - b.p[0]) * (y - c.p[1])) / d, v = ((c.p[1] - a.p[1]) * (x - c.p[0]) + (a.p[0] - c.p[0]) * (y - c.p[1])) / d; if (u > -0.02 && v > -0.02 && u + v < 1.02) z = Math.min(z, u * a.p[2] + v * b.p[2] + (1 - u - v) * c.p[2]); } return z; };
  goods(B, G, R); const P = pelt(B, G, her, kind); beast(B, kind, P, front); her.dispose(); return (CUT[kind] = [done(M), done(B)]);
}
/* under the mail her shirt is not drawn, trunk or arm, or a lifted arm folds it up through the rings; nor what hung at her old belt */
const under = hides((x, y, z) => (y > 0.93 && y < 1.1 && x < 0.2 && z < -0.05) || (y > 1.09 && y < 1.5 && (x < 0.16 || y > CUFF + 0.03)) || (y > 0.885 && y <= 1.12 && x < 0.174));
export const queen = (kind) => (rig, look) => { const [m, b] = made(look, kind); return hang(rig, [[m, mailMaterial(rig.mesh.material), 'mail:mildred'], [b, null, 'pelt:mildred']], under, true); };
