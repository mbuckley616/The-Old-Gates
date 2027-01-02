/* global THREE */
// What Mildred wears, wherever she is (Session 4186; drawn in 4141). Michael, 29 Dec 2026: "I would prefer Mildred look more like a viking raider queen if we can. Keep her hair red, but maybe she has
// chainmail and a wolf pelt / bear pelt as a shoulder cover instead of this coat"; and of the two he was shown, on 2 Jan 2027, the wolf. Mail to the thigh over her dark red, short in the sleeve, a broad belt of
// bronze with Wilf's bell on it, silver at her neck and arms; and over the shoulders the pelt of a wolf, grey and close, its tail to her knee. At supper and in bed the pelt hangs on its peg (`hung`).
//   `wear(rig, look)`   hangs it on the body she has (`hang`, mildred-wear.js). What is handed back has `pelt`, true while she has the wolf on
//   THREE OF IT (`LV`), by how far off the eye is: whole, as he picked it, for a talk; a third of that from some three metres, which is where you fight her and beside her; and a tenth, without a ring or a tooth,
//   further off. All three are one shape on the card and one draw, and the shadow is the last one's, so that she costs a raid no more than her old coat did. They are cut together from the same hairs: a lock
//   that is left out is made up for by the breadth of the one beside it, and so nothing is seen when one takes the other's place.
import { Builder, mix, norm, shade } from './builder.js';
import { figureGeometry } from './figure.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';
import { rng } from '../core/util.js';
import { G as GAME } from '../game/ctx.js';
import { at, bell, cut, DEFS, four, girth, hang, hides, lay, NECK, sheet, skin, wA, wT } from './mildred-wear.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const STEEL = 0x85817a, BRONZE = 0x9a6a2c, GOLD = 0xb98a3a, SILVER = 0xb9bec4, HIDE = 0x3a2416, WOOL = 0x5a1712, BONE = 0xd8ccae;
const CUFF = 1.215, HEM = 0.70, WOOL_HEM = 0.615, BELT = 1.035;
/* what is hers under it: her arms bare, no shirt's skirt (it came through the mail's), a band of leather on each, the hem of her shirt in gold thread. Her face, her hair and her build are as they were */
export const queenLook = (look) => ({ ...look, skirt: '', sleeve: look.skin, bracer: 0x4a2f1c, trim: 0x8a6428 });

/* how finely each of the three is made, the one for far off first. `of`: one hair in so many, and `wide` how much broader it is; `n`: what a round thing has of sides, of every ten */
const LV = [
  { far: true, of: 9, wide: 3.3, n: 0.6, skirt: [17, [0, 0.45, 0.88, 1]], wool: 2, belt: [17, 3], back: [7, 7], ring: [9, 4], torc: 12 },
  { of: 3, wide: 1.9, n: 0.7, skirt: [41, [0, 0.25, 0.5, 0.75, 0.86, 0.93, 1]], wool: 4, belt: [31, 5], back: [11, 10], ring: [13, 4], torc: 20 },
  { of: 1, wide: 1, n: 1, skirt: [41, Array.from({ length: 15 }, (_, i) => i / 14)], wool: 8, belt: [61, 7], back: [15, 16], ring: [21, 6], torc: 34 },
], few = (V, n) => Math.max(4, Math.round(n * V.n));

/* ---- mail: rings in rows, each row laid the other way, by where they are on her (`aMail`, in metres round her and up her). From far off it is one grey with a glint in it */
const PITCH = 0.0112;
function mailMaterial(body) {
  const u = body.userData, m = lambert({ vertexColors: true }, {
    key: 'queenmail', uniforms: { uFlash: u.flash, uTint: u.tint, uGlow: u.glow },
    vpars: 'attribute vec2 aMail; varying vec2 vMail;', vmain: 'vMail = aMail;',
    fpars: '#define RIM_K 0.3\nuniform float uNear; uniform float uFlash; uniform vec3 uTint; uniform vec3 uGlow; varying vec2 vMail; float ring_; float row_; float fine_;',
    fcolor: /* glsl */`{ float nd_ = length(vViewPosition); if (nd_ < uNear) { /* (and it goes from before the lens as her body does: nearCut, render/shared.js) */ if (!gl_FrontFacing) discard; if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > 1.0 - 0.7 * (1.0 - smoothstep(uNear * 0.8, uNear, nd_))) discard; } }
      { vec2 q = vMail / ${PITCH.toFixed(4)}; q.y *= 1.25; row_ = mod(floor(q.y), 2.0) * 2.0 - 1.0; q.x += 0.25 * row_; vec2 f = fract(q) - 0.5; float w = max(fwidth(q.x), fwidth(q.y)); fine_ = smoothstep(0.75, 0.3, w);
      float r = length(f * vec2(0.92, 0.84)); ring_ = smoothstep(0.17, 0.08, abs(r - 0.33)); float over = 0.72 + 0.5 * smoothstep(-0.4, 0.4, f.x * row_);
      if (vMail.y < -1.0) { fine_ = 0.0; ring_ = 0.0; diffuseColor.rgb *= uTint; } else { diffuseColor.rgb *= uTint * mix(0.62, mix(0.16, 1.1 * over, ring_), fine_); ring_ = mix(0.5, ring_, fine_); } if (!gl_FrontFacing && vMail.y > -20.0) { diffuseColor.rgb *= 0.3; ring_ = 0.0; } }`,
    fnormal: '{ vec3 up_ = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), si_ = normalize(cross(up_, normal) + 1e-4); normal = normalize(normal + si_ * row_ * 0.33 * fine_ - up_ * 0.1 * fine_); }',
    flight: RIM + /* glsl */`if (!gl_FrontFacing && vMail.y > -20.0) outgoingLight *= 0.14; /* (the inside of her skirts is in their shade) */ { vec3 V = normalize(vViewPosition), L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz), H = normalize(V + L); float lit = smoothstep(0.02, 0.3, dot(outgoingLight, vec3(0.4))), s = pow(max(dot(normal, H), 0.0), 18.0);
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

function* mail(B, G, { body, arms }, V) {
  const worn = (p) => shade(STEEL, (0.86 + 0.14 * Math.sin(p[0] * 31 + p[1] * 23) * Math.sin(p[2] * 27 + p[1] * 11)) * (1 - 0.18 * sm(1.0, 0.72, p[1])));
  const trunkR = round(0.155), up = (k) => (x, y, z) => [Math.atan2(k ? k * Math.abs(x) : x, -z) / TAU * trunkR, y];
  for (const T of body) { const P0 = cut(cut(T, (p) => p[1] - 1.02), (p) => NECK(p[2]) - 0.006 - p[1] + 0.1 * sm(0.1, 0.14, Math.abs(p[0]))); for (const s of [1, -1]) { const H = cut(P0, (p) => s * p[0]); if (H.length > 2) ringed(B, up(s), () => lay(B, H, 0.0105, worn)); } }
  yield;   /* its sleeves, to above the elbow, a little wider than the arm */
  const armR = round(0.056);
  for (const T of arms) { const s = T[0].p[0] > 0 ? 1 : -1, mid = (p) => { const q = G.arm(s, Math.min(1.4, p[1])); return p[0] - q[0]; }, P0 = cut(T, (p) => p[1] - CUFF);
    for (const e of [1, -1]) { const H = cut(P0, (p) => e * mid(p)); if (H.length > 2) ringed(B, (x, y, z) => { const q = G.arm(s, Math.min(1.4, y)); return [e * Math.atan2(Math.abs(x - q[0]), -(z - q[1])) / TAU * armR, y]; }, () => lay(B, H, (p) => 0.0105 + 0.007 * sm(1.34, CUFF, p[1]), worn)); } }
  yield;   /* the skirt: close over the hip, cut up a little before and behind so that she can stride, its edge in points */
  const R = (a, y) => { const Y = Math.max(y, 0.84), b = Math.max(G.trunk(a, Y), G.trunk(a + 0.13, Y), G.trunk(a - 0.13, Y)) + 0.016; return b * (1 + 0.07 * sm(0.9, 0.6, y)) + 0.008 * sm(0.95, 0.65, y) * Math.sin(a * 6 + 0.5); };
  const slit = (y) => 0.16 * sm(0.84, HEM, y), [N, down] = V.skirt, row = (v) => down[Math.round(v * (down.length - 1))];
  for (const s of [1, -1]) ringed(B, up(s), () => sheet(B, N, down.length, (U, j) => { const v = row(j), u = s > 0 ? 1 - U : U, i = Math.round(u * (N - 1)), y = lerp(1.05, HEM, v) - (v > 0.97 ? (V.far ? 0.011 : i & 1 ? 0.022 : 0) : 0), a = s * lerp(slit(y), Math.PI - slit(y), u); return at(a, R(a, y), y); }, (U, j) => (row(j) > 0.9 ? shade(BRONZE, 1.05) : worn([U * 0.3 * s, lerp(1.05, HEM, row(j)), U * 0.2])), wS));
  /* her dark red below the mail, a band woven in its hem: cut in the same strips as the mail and as far in from it all the way, so that neither comes through the other. Of the same stuff to the shader, but no rings in it */
  for (const s of [1, -1]) { const gap = (y) => 0.1 * sm(0.72, WOOL_HEM, y); ringed(B, () => [0, -9], () => sheet(B, N, V.wool, (U, v) => { const u = s > 0 ? 1 - U : U, y = lerp(0.775, WOOL_HEM, v), a = s * lerp(gap(y), Math.PI - gap(y), u); return at(a, R(a, y) - 0.013 + 0.012 * sm(HEM - 0.025, WOOL_HEM, y), y); }, (u, v) => (v > 0.84 ? (V.far ? 0x5c2a15 : Math.round(u * (N - 1)) >> 1 & 1 ? 0x8a6428 : 0x3a1410) : shade(WOOL, 0.75 + 0.12 * Math.sin(u * 40))), wS)); }
  return R;
}

/* ---- hair: one lock, wide at its root and bent to a point; all of it goes with the place it grows from */
const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function lock(B, lv, p, n, dir, len, wid, c0, c1, w, sag, side) {
  if (lv.of > 1) { fewer(B, lv, p, n, dir, len, wid * lv.wide, c0, c1, w, sag, side); return; } const s = norm(X(dir, n)), q = (a, b, c) => [0, 1, 2].map((i) => p[i] + n[i] * a + s[i] * b + dir[i] * c), h = len * 0.5;
  const V = [q(-0.005, wid, 0), q(-0.005, -wid, 0), q(0.002, wid * 0.8 + side * 0.4, h), q(wid * 0.6 + len * 0.04, side * 0.4, h * 0.92), q(0.002, -wid * 0.8 + side * 0.4, h), q(-sag * len, side, len)];
  const cm = mix(c0, c1, 0.5), C = [c0, c0, cm, shade(cm, 1.15), cm, c1], e = [0.55, -0.55, 0.6, 0, -0.6, 0], f = B.pos.length / 3;
  V.forEach((v, i) => { B.own.push([f + i, norm(n.map((m, k) => m + s[k] * e[i] + (i === 5 ? dir[k] * 0.5 : 0)))]); B.vert(v[0], v[1], v[2], C[i], w); });
  const ok = (a, b, c) => { const m = X(V[b].map((v, i) => v - V[a][i]), V[c].map((v, i) => v - V[a][i])); return m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0; };
  for (const [a, b, c] of [[0, 3, 2], [0, 1, 3], [1, 4, 3], [2, 3, 5], [3, 4, 5]]) { if (ok(a, b, c)) B.ind.push(f + a, f + b, f + c); else B.ind.push(f + a, f + c, f + b); }
}
/* one that stands for several: its two roots, its ridge and its tip; and from far off a root and a tip */
function fewer(B, V, p, n, dir, len, wid, c0, c1, w, sag, side) {
  const s = norm(X(dir, n)), q = (a, b, c) => [0, 1, 2].map((i) => p[i] + n[i] * a + s[i] * b + dir[i] * c), cm = mix(c0, c1, 0.5), f = B.pos.length / 3;
  const P = V.far ? [q(0, wid, 0), q(0, -wid, 0), q(-sag * len, side, len)] : [q(-0.004, wid, 0), q(-0.004, -wid, 0), q(wid * 0.45 + len * 0.04, side * 0.4, len * 0.42), q(-sag * len, side, len)], C = V.far ? [cm, cm, c1] : [c0, c0, shade(cm, 1.1), c1], e = V.far ? [0.3, -0.3, 0] : [0.55, -0.55, 0, 0];
  P.forEach((v, i) => { B.own.push([f + i, norm(n.map((m, k) => m + s[k] * e[i] + (i === P.length - 1 ? dir[k] * 0.5 : 0)))]); B.vert(v[0], v[1], v[2], C[i], w); });
  const m = X(P[1].map((v, i) => v - P[0][i]), P[2].map((v, i) => v - P[0][i])), up = m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0; for (const [a, b, c] of V.far ? [[0, 1, 2]] : [[0, 1, 2], [1, 3, 2], [3, 0, 2]]) { if (up) B.ind.push(f + a, f + b, f + c); else B.ind.push(f + a, f + c, f + b); }
}
/* which way a hair lies on a place that faces `n`, if it would go `d` */
const lies = (n, d, lift) => { const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; return norm(d.map((v, i) => v - n[i] * (k - lift))); };

const HEAD = [-0.185, 1.512, -0.055];   /* where the beast's head lies */
/* the wolf. `low`: how far down the arm; `hem`, `half`: how far down her back and how far round it, from the middle; `n`: how many locks to the square metre */
const K = { low: 1.35, thick: 0.024, len: 0.082, wid: 0.0098, n: 5400, hem: 0.88, half: 0.86, hang: 0.03, base: 0x4c4b4a,
  fur: (p, R) => { const back = sm(-0.02, 0.1, p[2]), dark = back * sm(0.15, 0.04, Math.abs(p[0]) + 0.03 * R()), g = mix(mix(0x8a8a88, 0xb5ada0, 0.7 * (1 - back) * R()), 0x26272b, 0.9 * dark), k = 0.72 + 0.5 * R(); return [shade(g, 0.45 * k), shade(mix(g, 0xd8d2c4, 0.28 * (1 - dark) * R()), k)]; } };
/* what the hairs of a place come to, seen from far off: what lies under them is that there, where there are too few to hide it */
const tone = (p) => { const [a, b] = K.fur(p, () => 0.5); return mix(a, b, 0.5); };
/* `Bs`: a builder for each of the three; `near` and `far`: her surface, as it is close by and far off */
function* pelt(Bs, G, near, far) {
  const R = rng('queen:wolf'), top = []; let total = 0, count = 0;
  /* on the shoulders it is her own surface, a finger and more out, so it goes with every bone she has: from the neck to below the cap of the arm, open before */
  const edge = (p) => { const a = turn(p); return lerp(1.5, 1.375, sm(0.25, 0.95, a)) - 0.09 * sm(1.4, 2.2, a); };
  const out = (e) => K.thick * sm(-0.004, 0.05, e);
  const over = (Q, T, f) => { const H = cut(cut(T, (p) => NECK(p[2]) - 0.012 - p[1] + 0.1 * sm(0.1, 0.14, Math.abs(p[0]))), f); if (H.length < 3) return; for (const B of Q) lay(B, H, (p) => 0.014 + out(f(p)), Q.length > 1 ? () => K.base : tone); if (Q.length > 1) for (let i = 1; i < H.length - 1; i++) { const t = [H[0], H[i], H[i + 1]], x = X(t[1].p.map((v, k) => v - t[0].p[k]), t[2].p.map((v, k) => v - t[0].p[k])), l = Math.hypot(...x) / 2; if (l > 1e-8) { top.push([total += l, t, f]); } } };
  for (const [Q, S] of [[Bs.slice(1), near], [Bs.slice(0, 1), far]]) { for (const T of S.body) over(Q, T, (p) => p[1] - edge(p)); for (const T of S.arms) over(Q, T, (p) => p[1] - K.low - 0.02 * Math.sin(p[2] * 40)); }
  const hair = (p, n, d, w, k = 1, f = 1) => { const [c0, c1] = K.fur(p, R), L = K.len * k * [0.65, 1, 1, 1.4][Math.floor(R() * 4)] * (0.8 + 0.4 * R()), r = () => (R() - 0.5) * 0.5, D = lies(n, [d[0] + r(), d[1] + r() * 0.5, d[2] + r()], 0.22 * f), wid = f * K.wid * (0.75 + 0.5 * R()), side = (R() - 0.5) * L * 0.35; count++; Bs.forEach((B, i) => { if (count % LV[i].of === 0) lock(B, LV[i], p, n, D, L, wid, c0, c1, w, 0.16, side); }); };
  yield; for (let i = 0, n = Math.round(total * K.n); i < n; i++) { if (i % 300 === 299) yield;
    const q = R() * total; let lo = 0, hi = top.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (top[m][0] < q) lo = m + 1; else hi = m; } const [, T, f] = top[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const W = [1 - u - v, u, v], m = (k) => [0, 1, 2].map((j) => T[0][k][j] * W[0] + T[1][k][j] * W[1] + T[2][k][j] * W[2]), p = m('p'), nn = norm(m('n')), w = {}; T.forEach((c, j) => { for (const b in c.w) w[b] = (w[b] || 0) + c.w[b] * W[j]; });
    if (Math.hypot(p[0] - HEAD[0], (p[1] - HEAD[1]) * 0.8, p[2] - HEAD[2] + 0.03) < 0.085) continue; const o = 0.012 + out(f(p)), P = p.map((c, j) => c + nn[j] * o), l = Math.hypot(p[0], p[2]) || 1; hair(P, nn, [p[0] / l * 0.5, -1, p[2] / l * 0.5], four(w), lerp(1, 0.75, sm(1.44, 1.5, p[1])));
  }
  /* and down her back it hangs, from the blades of the shoulders, straight, clear of the belt: in legs and a tail at the end */
  const hem = (u) => K.hem + 0.1 * sm(0.25, 0.5, Math.abs(u)) * sm(1, 0.8, Math.abs(u)) - 0.07 * sm(0.55, 0.85, Math.abs(u)), half = (y) => K.half * lerp(1, 0.72, sm(1.35, 1.0, y));
  const back = (a, y) => { let r = 0; for (const Y of [y, y + 0.06, y + 0.12, y + 0.2, 1.3]) if (Y <= 1.34) r = Math.max(r, G.trunk(a, Math.max(0.86, Y)) - 0.1 * Math.max(0, Y - y)); return r + K.hang + (y < 1.1 ? 0.006 : 0); };
  const wB = (x, y, z) => { if (y > 1.02) return wT(x, y, z); const t = 0.9 * sm(1.02, 0.78, y); return ['hips', 1 - t, 'tail', t]; };
  const fall = (u, v) => { const y = lerp(1.4, hem(u), v), a = Math.PI + u * half(y); return at(a, back(a, y) - 0.02 * sm(0.8, 1, Math.abs(u)), y); };
  Bs.forEach((B, i) => sheet(B, ...LV[i].back, fall, LV[i].far ? (u, v) => tone(fall(u, v)) : () => K.base, wB));
  for (let i = 0, n = Math.round(K.n * 0.36 * (1.42 - K.hem) * K.half / 0.9); i < n; i++) { if (i % 300 === 299) yield; const u = R() * 2 - 1, v = Math.pow(R(), 0.85), p = fall(u, v), a = Math.PI + u * half(p[1]); hair(p, norm([Math.sin(a), 0.12, -Math.cos(a)]), [0.25 * u, -1, 0.05], wB(...p), 1.05); }
  /* its edges, so that nobody sees it is a sheet */
  for (let i = 0; i < 70; i++) { const s = i & 1 ? 1 : -1, p = fall(s * 0.98, (i + R()) / 70), a = Math.PI + s * half(p[1]); hair(p, norm([Math.sin(a + s * 0.5), 0, -Math.cos(a + s * 0.5)]), [s * 0.3, -1, 0], wB(...p)); }
  { const z = (y) => back(Math.PI, Math.max(0.86, y)) + 0.012, q = [0.98, 0.86, 0.74, 0.62, 0.53], rr = [0.022, 0.036, 0.042, 0.034, 0.006], ring = q.map((y, i) => ({ p: [0.01 * Math.sin(i * 1.3), y, z(y)], ru: rr[i], rv: rr[i], w: wB(0, y, 0.2), c: K.base })); Bs.forEach((B, i) => B.tube(LV[i].far ? ring.map((r) => ({ ...r, c: tone(r.p) })) : ring, { seg: few(LV[i], 7) }));
    for (let i = 0; i < 90; i++) { const t = R() * 3.9, j = Math.floor(t), e = t - j, a = R() * TAU, r = lerp(rr[j], rr[j + 1], e), y = lerp(q[j], q[j + 1], e), n = norm([Math.cos(a), 0.1, Math.sin(a)]); hair([n[0] * r, y, z(y) + n[2] * r], n, [0, -1, 0], wB(0, y, 0.2), 0.9); } }
  return hair;
}

/* ---- the beast's own face, flat as a hide's is, looking out over her left shoulder's front; and its two forelegs, down to where they are pinned */
function beast(Bs, hair, front) {
  const w = ['chest', 0.62, 'armL', 0.38], k = 0.92, c = [0x6f6f6e, 0xa39c90, 0x35353a];
  /* in its own numbers: its nose to -z and its crown up, a tenth of a metre to its skull */
  const o = HEAD, yaw = 0.5, dip = 0.62, cy = Math.cos(yaw), sy = Math.sin(yaw), cd = Math.cos(dip), sd = Math.sin(dip);
  const put = (x, y, z) => { x *= k; y *= k; z *= k; const Y = y * cd + z * sd, Z = -y * sd + z * cd; return [o[0] + x * cy + Z * sy, o[1] + Y, o[2] - x * sy + Z * cy]; };
  const spin = (d) => { const a = put(...d), b = put(0, 0, 0); return norm(a.map((v, i) => v - b[i])); };
  Bs.forEach((B, i) => { B.xf = put; face(B, LV[i], w, c); B.xf = null; });
  /* hair on its cheeks and crown, longest behind the jaw */
  for (let i = 0; i < 170; i++) { const a = i * 2.399, t = (i + 0.5) / 170, z = lerp(0.085, 0.0, t), rx = 0.08 * (1 - 0.15 * t), ry = 0.05; if (Math.sin(a) < -0.55) continue; if (z < -0.02 && Math.abs(Math.cos(a)) > 0.3 && Math.abs(Math.cos(a)) < 0.8) continue; const n = spin([Math.cos(a), Math.sin(a), 0.1]); hair(put(Math.cos(a) * rx, 0.008 + Math.sin(a) * ry, z), n, spin([Math.cos(a) * 0.35, 0, 1]), w, 0.42 - 0.12 * t, 0.7); }
  /* the forelegs: over the collar bones and in to the brooch, a paw on the end of each with its claws */
  for (const s of [1, -1]) {
    const L = 0.024, P = [[0.135, 1.43], [0.105, 1.39], [0.072, 1.345], [0.046, 1.3], [0.05, 1.255], [0.054, 1.222]], rr = [1.35, 1.2, 1, 0.92, 1.15, 0.7], pl = (x, y) => [s * x, y, front(s * x, y) - 0.014 - L * 0.55], ww = (y) => wT(0, Math.max(1.2, y));
    Bs.forEach((B, i) => B.tube(P.map(([x, y], i) => ({ p: pl(x, y), ru: L * rr[i], rv: L * 0.62 * rr[i], w: ww(y), c: c[1] })), { seg: few(LV[i], 8) }));
    for (let i = 0; i < 44; i++) { const t = (i + 0.5) / 44 * 3.1, j = Math.floor(t), e = t - j, x = lerp(P[j][0], P[j + 1][0], e), y = lerp(P[j][1], P[j + 1][1], e), q = pl(x, y), a = -Math.PI / 2 + Math.sin(i * 2.4) * 1.35, n = norm([Math.cos(a), 0.1, Math.sin(a)]), r = L * lerp(rr[j], rr[j + 1], e); hair([q[0] + n[0] * r, q[1], q[2] + n[2] * r * 0.62], n, [-s * 0.5, -1, 0], ww(y), 0.42); }
    const [px, py, pz] = pl(...P[5]); Bs.forEach((B, l) => { const V = LV[l]; for (let i = -1.5; i <= 1.5; i++) { if (V.far && Math.abs(i) > 1) continue; const x = px + i * L * 0.48 * (V.far ? 1.6 : 1); B.ellipsoid([x, py + 0.004, pz - L * 0.2], [L * (V.far ? 0.5 : 0.3), L * 0.55, L * 0.42], c[1], ww(py), { ws: few(V, 6), hs: few(V, 4) - (V.far ? 1 : 0) }); if (V.of === 1) B.tube([{ p: [x, py - L * 0.3, pz - L * 0.4], ru: L * 0.11, rv: L * 0.11, w: ww(py), c: 0x2a2420 }, { p: [x, py - L * 0.75, pz - L * 0.3], ru: 0.0012, rv: 0.0012, w: ww(py), c: 0x15110f }], { seg: 5 }); } });
  }
  /* the brooch that holds them, as broad as a palm, bronze round a red stone */
  const y = 1.298, z = front(0, y) - 0.045, W = wT(0, y); Bs.forEach((B, l) => { const V = LV[l], disc = (r, d, h, col) => B.tube([{ p: [0, y, z - d], ru: r, rv: r, w: W, c: shade(col, 0.7) }, { p: [0, y, z - d - h * 0.7], ru: r, rv: r, w: W, c: col }, { p: [0, y, z - d - h], ru: r * 0.82, rv: r * 0.82, w: W, c: shade(col, 1.15), capC: col }].slice(V.far ? 1 : 0), { u: [1, 0, 0], v: [0, 1, 0], seg: V.far ? 8 : V.of > 1 ? 12 : 18 });
    disc(0.041, 0, 0.011, BRONZE); if (V.far) { B.ellipsoid([0, y, z - 0.013], [0.017, 0.017, 0.008], 0x7a1410, W, { ws: 5, hs: 3 }); return; } disc(0.029, 0.009, 0.006, 0x3a2410); B.ellipsoid([0, y, z - 0.015], [0.015, 0.015, 0.008], 0x7a1410, W, { ws: few(V, 9), hs: few(V, 6) }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.ellipsoid([Math.cos(a) * 0.022, y + Math.sin(a) * 0.022, z - 0.016], [0.0046, 0.0046, 0.004], GOLD, W, { ws: few(V, 5), hs: V.of > 1 ? 3 : 4 }); } });
}
/* the face itself: the skull and the snout, a nose, and on either side an ear, the slit where an eye was with the brow over it, and the teeth of the upper jaw */
function face(B, V, w, c) {
  const vv = [0, 1, 0], U = [1, 0, 0], T = (r) => B.tube(r.map(([y, z, ru, rv, col]) => ({ p: [0, y, z], ru, rv, rvF: rv * 0.7, w, c: col })), { u: U, v: vv, seg: few(V, 10) });
  T([[0, 0.07, 0.05, 0.03, c[0]], [0.008, 0.03, 0.082, 0.05, c[0]], [0.01, -0.02, 0.078, 0.052, c[0]], [0, -0.062, 0.05, 0.036, c[1]], [-0.006, -0.11, 0.034, 0.028, c[1]], [-0.01, -0.15, 0.028, 0.022, c[0]], [-0.012, -0.168, 0.016, 0.012, c[2]]]);
  B.ellipsoid([0, -0.002, -0.168], [0.015, 0.011, 0.011], 0x0a0908, w, { ws: few(V, 8), hs: few(V, 5) - (V.far ? 1 : 0) });
  for (const s of [1, -1]) {
    B.tube([{ p: [0.05 * s, 0.038, 0.012], ru: 0.027, rv: 0.011, w, c: c[0] }, { p: [0.06 * s, 0.072, 0.018], ru: 0.02, rv: 0.008, w, c: c[2] }, { p: [0.066 * s, 0.108, 0.024], ru: 0.002, rv: 0.002, w, c: c[2] }], { seg: few(V, 7) }); if (!V.far) B.tube([{ p: [0.051 * s, 0.045, 0.002], ru: 0.016, rv: 0.003, w, c: 0x1a1414 }, { p: [0.063 * s, 0.088, 0.013], ru: 0.004, rv: 0.002, w, c: 0x1a1414 }], { seg: few(V, 6) });
    B.ellipsoid([0.04 * s, 0.032, -0.052], [0.013, 0.0045, 0.008], 0x080606, w, { ws: few(V, 7), hs: V.far ? 2 : 4 }); if (V.far) continue; B.ellipsoid([0.04 * s * 1.02, 0.032 + 0.009, -0.052 + 0.006], [0.02, 0.008, 0.012], c[2], w, { ws: few(V, 7), hs: 4 });
    for (let i = 0; i < 4; i++) { const z = -0.15 + i * 0.02, x = 0.022 + i * 0.003, l = i ? 0.012 : 0.028; B.tube([{ p: [x * s, -0.016, z], ru: 0.0055, rv: 0.0055, w, c: BONE }, { p: [x * s, -0.02 - l, z - 0.004], ru: 0.001, rv: 0.001, w, c: BONE }], { seg: V.of > 1 ? 3 : 5 }); }
  }
}

/* ---- what is neither mail nor beast: the wool under it, the belt, the silver */
function goods(B, G, R, V) {
  /* the belt: broad, of thick hide, edged; seven plates of bronze on it and a great round buckle; its end hangs */
  const Rb = (a, y) => Math.max(G.trunk(a, y), G.trunk(a + 0.1, y), G.trunk(a - 0.1, y)) + 0.0175, H = 0.033, slope = (a) => BELT - 0.012 * Math.cos(a);
  sheet(B, ...V.belt, (u, v) => { const a = u * TAU, q = (v - 0.5) * 2, y = slope(a) - q * H; return at(a, Rb(a, BELT) + 0.007 * (1 - q * q * q * q), y); }, (u, v) => shade(HIDE, v < 0.16 || v > 0.84 ? (V.far ? 0.8 : 0.6) : 1.05), wT);
  for (const a of [0.55, 1.0, 1.5, 2.1, -0.55, -1.0, -1.5, -2.1]) { const r = Rb(a, BELT) + 0.006, y = slope(a), F = (da, dy, o) => at(a + da, r + o, y + dy), w = wT(Math.sin(a) * r, y), f = B.pos.length / 3, q = 0.021, h = 0.024, e = q / r; for (const [x, v, o, c] of [[-e, -h, 0, 0.6], [e, -h, 0, 0.6], [e, h, 0, 0.8], [-e, h, 0, 0.8], [-e * 0.72, -h * 0.74, 0.007, 1], [e * 0.72, -h * 0.74, 0.007, 1], [e * 0.72, h * 0.74, 0.007, 1.2], [-e * 0.72, h * 0.74, 0.007, 1.2]]) B.vert(...F(x, v, o), shade(BRONZE, c), w); for (const t of [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7]]) B.ind.push(...t.map((i) => f + i)); if (!V.far) B.ellipsoid(F(0, 0, 0.008), [0.0085, 0.0085, 0.0085], GOLD, w, { ws: few(V, 7), hs: few(V, 5) }); }
  { const y = slope(0), r = Rb(0, BELT), w = wT(0, y), z = -(r + 0.014); const ring = (r0, t, c) => sheet(B, ...V.ring, (u, v) => { const a = u * TAU, q = v * TAU; return [Math.cos(a) * (r0 + t * Math.cos(q)), y + Math.sin(a) * (r0 + t * Math.cos(q)), z - t * Math.sin(q)]; }, c, w ? () => w : null); ring(0.036, 0.0075, BRONZE); if (!V.far) ring(0.02, 0.0045, GOLD); B.ellipsoid([0, y, z - 0.002], V.far ? [0.024, 0.024, 0.009] : [0.012, 0.012, 0.009], V.far ? GOLD : BRONZE, w, { ws: few(V, 8), hs: few(V, 5) - (V.far ? 1 : 0) }); if (!V.far) for (const s of [1, -1]) B.box([0, y + s * 0.027, z - 0.002], [0.0035, 0.008, 0.004], GOLD, w);
    /* the end of it, tucked through and hanging over the mail */
    sheet(B, 3, few(V, 10), (u, v) => { const Y = lerp(y - 0.02, 0.77, v), a = 0.2 + 0.1 * v + (u - 0.5) * 0.17 * (v > 0.95 ? 0.7 : 1); return at(a, Math.max(Rb(a, Math.max(0.86, Y)), R(a, Y)) + 0.007, Y); }, (u, v) => (v > 0.86 ? BRONZE : shade(HIDE, u === 0.5 ? 1.1 : 0.75)), (x, Y, zz) => (Y > 0.98 ? wT(x, Y) : wS(x, Y, zz))); }
  bell(B, (a, y) => R(a, y) + 0.004, few(V, 12));
  /* silver, twisted: round her neck, open before with a knob on each end, and about each arm over the leather */
  const twist = (i) => shade(SILVER, i % 2 ? 1.1 : 0.55), M = V.torc;
  B.tube(Array.from({ length: M }, (_, i) => { const a = lerp(0.3, TAU - 0.3, i / (M - 1)), r = 0.083 + 0.01 * Math.abs(Math.sin(a)) + 0.005, y = 1.505 - 0.02 * Math.cos(a); return { p: at(a, r, y), ru: 0.0085, rv: 0.0085, w: ['chest', 0.75, 'neck', 0.25], c: V.far ? shade(SILVER, 0.85) : twist(i) }; }), { u: [0, 1, 0], v: [1, 0, 0], seg: V.far ? 4 : few(V, 6) });
  for (const s of [1, -1]) B.ellipsoid(at(s * 0.3, 0.09, 1.486), [0.014, 0.014, 0.014], SILVER, ['chest', 0.75, 'neck', 0.25], { ws: few(V, 8), hs: few(V, 6) });
  for (const s of [1, -1]) { const S = s > 0 ? 'R' : 'L', band = (y, t, c, o = 0.003) => { const q = G.arm(s, y); sheet(B, V.far ? 9 : V.of > 1 ? 13 : 19, V.far ? 4 : few(V, 6), (u, v) => { const a = u * TAU, e = v * TAU, r = t * Math.cos(e); return [q[0] + Math.sin(a) * (q[2] + o + t + r), y + t * 1.1 * Math.sin(e), q[1] - Math.cos(a) * (q[3] + o + t + r)]; }, (u) => (V.far && c === twist ? shade(SILVER, 0.85) : c(Math.round(u * 18))), () => (y < 1.14 ? ['fore' + S, 1] : wA(S, y))); }; band(CUFF, 0.0055, () => BRONZE, 0.014); for (const y of s > 0 ? [1.05, 0.965] : [1.056, 1.041, 0.965]) band(y, 0.005, twist, -0.003); }
}

/* all of it as one shape: for each of the three, far off first, what stays on her and then the wolf; where each begins, and how long it is (`parts`). It is a few tenths of a second's work on a slow machine, so it is
   done in pieces, ahead of her, in the time the frames leave over (`ahead`; core/idle.js); and whoever wants it sooner does what is left of it */
let MADE = null, FLAT = null, job = null;
function* cutting(look) {
  const her = figureGeometry(look, 'A'); yield; const G = girth(her), near = skin(her); yield; const small = figureGeometry(look, 'far'), far = skin(small); her.dispose(); small.dispose(); yield;
  const M = [], P = []; for (const V of LV) { const B = new Builder(DEFS), H = new Builder(DEFS); B.own = []; B.uv = []; H.own = []; const R = yield* mail(B, G, V.far ? far : near, V); yield; goods(B, G, R, V); M.push(B); P.push(H); yield; }
  /* where her front is, straight before a place on her breast */
  const F = near.body.filter((T) => T.every((v) => v.p[2] < 0.03) && T.some((v) => v.p[1] < 1.47) && T.some((v) => v.p[1] > 1.17) && T.some((v) => Math.abs(v.p[0]) < 0.19)), front = (x, y) => { let z = 0; for (const [a, b, c] of F) { const d = (b.p[1] - c.p[1]) * (a.p[0] - c.p[0]) + (c.p[0] - b.p[0]) * (a.p[1] - c.p[1]); if (Math.abs(d) < 1e-9) continue; const u = ((b.p[1] - c.p[1]) * (x - c.p[0]) + (c.p[0] - b.p[0]) * (y - c.p[1])) / d, v = ((c.p[1] - a.p[1]) * (x - c.p[0]) + (a.p[0] - c.p[0]) * (y - c.p[1])) / d; if (u > -0.02 && v > -0.02 && u + v < 1.02) z = Math.min(z, u * a.p[2] + v * b.p[2] + (1 - u - v) * c.p[2]); } return z; };
  const hair = yield* pelt(P, G, near, far); yield; beast(P, hair, front); yield;
  const L = []; for (const B of LV.flatMap((_, i) => [M[i], P[i]])) { const g = B.geometry(), N = g.attributes.normal, n = N.count, a = new Float32Array(n * 2); for (const [k, v] of B.own) N.setXYZ(k, v[0], v[1], v[2]); for (let i = 0; i < n; i++) { const q = (B.uv && B.uv[i]) || PLAIN; a[i * 2] = q[0]; a[i * 2 + 1] = q[1]; } g.setAttribute('aMail', new THREE.BufferAttribute(a, 2)); L.push(g); yield; }
  const n = L.map((g) => g.index.count); MADE = { geo: mergeGeos(L), parts: LV.map((_, i) => [n.slice(0, i * 2).reduce((a, b) => a + b, 0), n[i * 2], n[i * 2 + 1]]) }; for (const g of L) g.dispose();
}
export function* ahead(look) { held(); while (!MADE) { (job = job || cutting(look)).next(); yield; } job = null; }
function made(look) { for (const _ of ahead(look)); return MADE; }
/* and its shader, asked of the card before she is in sight, and kept: three lets one go with the last thing drawn in it */
let kept = null;
function held() { if (kept || !GAME.post || GAME.noDraw) return; kept = new THREE.SkinnedMesh(new THREE.BufferGeometry(), mailMaterial({ userData: { flash: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, glow: { value: new THREE.Color(0, 0, 0) } } })); kept.receiveShadow = true; GAME.post.soon(kept, GAME.camera, GAME.scene); }
/* (what is neither ring nor wool, and has the light of her body on it) */
const PLAIN = [0, -30];
/* under the mail her shirt is not drawn, trunk or arm, or a lifted arm folds it up through the rings; nor what hung at her old belt */
const under = hides((x, y, z, arm) => (y > 0.93 && y < 1.1 && x < 0.2 && z < -0.05) || (y > 1.09 && y < 1.5 && (x < 0.16 && !arm || y > CUFF + 0.03)) || (y > 0.885 && y <= 1.12 && x < 0.174 && !arm));
/* metres from the eye, as through a lens of fifty-eight degrees: nearer than the second it is whole, and further than the first it is the least of it */
export const AT = [9, 3];
/* put on her: `rig` is whatever body she is given */
export const wear = (rig, look) => { const m = hang(rig, made(look), mailMaterial(rig.mesh.material), under, AT); m.name = 'wolf:mildred'; return m; };
/* the wolf off her, on its peg: hung by the neck, its head before it and its legs down the wall; the peg at the origin and the wall behind it at +z */
export function hung(look) {
  if (FLAT) return FLAT; const { geo, parts: [, [a, n, p]] } = made(look), I = geo.index.array.subarray(a + n, a + n + p), no = new Map(), ind = [], pos = [], col = [], P = geo.attributes.position, C = geo.attributes.color, W = geo.attributes.skinWeight;
  for (const i of I) { if (!no.has(i)) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), head = Math.abs(W.getX(i) - 0.62) < 1e-3; no.set(i, pos.length / 3); col.push(C.getX(i), C.getY(i), C.getZ(i));
    if (head) pos.push(x - HEAD[0], y - 1.56, z - 0.02); else { const k = sm(1.5, 1.25, y); pos.push(x * lerp(0.5, 0.82, k), y - 1.56 - 0.35 * Math.abs(x) * sm(1.3, 1.45, y), z * 0.3 - 0.05); } } ind.push(no.get(i)); }
  FLAT = new THREE.BufferGeometry(); FLAT.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); FLAT.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); FLAT.setIndex(ind); FLAT.computeVertexNormals(); return FLAT;
}
