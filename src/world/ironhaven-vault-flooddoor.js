/* global THREE */
/* The Vault of the Tide: the flood door half way up the well (Session 3678). Michael, 26 Dec 2026, of the side room there: "It's pretty
   cool - the side room that has the chest doesn't make sense though - how would that not fill with water?" A writing round its doorway
   held the water off, and nothing showed it. Now a round door of bronze does, and the water shuts it itself.

   THE ENGINE. The door hangs on a post cut like a screw, on the well's side of its frame, so that the water's weight holds it on its seat. A
   float rides that post on an arm. The rising water lifts the float, the float turns the post, and the post swings the door: it begins as the
   water passes `LOW`, and is home with the water a hand and a half over the sill. Going out, the float's weight opens it again.

   WHERE IT STANDS (`k`, 0 open to 1 shut) is read off the water's height, as everything of the tide is, so a save, a death or a night's
   rest finds it right. Two things are kept, both with the tide's own row, and so gone at the next bell: `S.w.tide.wheel`, that the wheel has
   been turned (whoever is within when the water goes finds the door bolted, and lets themselves out), and `S.w.tide.flood`, that the room has
   been let fill. `on('tide')` hands the second on to the ebb.

   THE WAY OUT, with the water over the sill, is a valve: the room fills to `BRIM`, where the air under its roof holds it, and with water on
   both its sides the door swings free. One passes out under the lintel and is borne up as any swimmer in the well.

   Nobody is caught in it. One it finds before the doorway is helped through (`reach`), and it leans and waits for them; whoever is behind it
   is put aside by its own face, and one who floats beneath it is moved out from under. The room is dry because the door is shut: `top`. */
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Input } from '../core/input.js';
import { wayOf } from '../actors/climb.js';
import { T, curve } from './ironhaven-vault-plan.js';
import { ID, level, isIn, coming } from './ironhaven-vault-tide.js';
import { K, NACRE, Carver, salmon, nacreMaterial } from './ironhaven-vault-nacre.js';
import { lights } from './ironhaven-vault-lamplight.js';
import { VAULT_U } from './ironhaven-vault-stone.js';
import { U, HEAD, FOG } from '../render/shared.js';
import { clamp, lerp } from '../core/util.js';

const PI = Math.PI, TAU = PI * 2, W = T.well, N = T.niche;
/* the round of it: its middle, the hole it shuts, itself, the recess it lies in; the frame's two faces; the sill */
export const D = { x: (N.x0 + N.x1) / 2, y: 32.55, hole: 1.9, r: 2.3, cut: 2.5, seat: 111.42, in: 112.0, sill: 30.85 };
const PX = D.x - 2.6, PZ = 110.1, OPEN = 2.27, PLANE = 111.2, HZ = 0.3;     /* the post; how far it swings; where the room begins; half its thickness, for a body */
const LOW = 23.2, HOME = 31.45, FREE = 30.5, REST = 23, BRIM = 32.9, STEP = 30.42;
export const arc = (x) => W.z + Math.sqrt(W.r ** 2 - (x - W.x) ** 2);
const ease = (k) => k * k * (3 - 2 * k), turn = (q) => OPEN * (1 - ease(q));   /* the angle from shut */
const inRoom = (x, z) => z > PLANE && z <= N.z1 && x >= N.x0 && x <= N.x1;
const within = (p) => inRoom(p.pos.x, p.pos.z) && p.pos.y > N.y - 0.5 && p.pos.y < N.y + N.high;

let k = 0, fill = -99, latch = false, world = null, last = 0, spill = 0, seepT = 0, valveT = 0, wheelA = 0, groan = 0, pulling = false, leaf = null, wheel = null, float = null, film = null, pond = null, glass = null, slabs = [], buoy = null, shoal = [];
const flood = () => !!(S.w.tide && S.w.tide.flood), wheeled = () => !!(S.w.tide && S.w.tide.wheel);
const even = (L) => flood() && fill >= Math.min(L, BRIM) - 0.06;             /* as much water within as without */
const wetIn = () => (world !== S.w ? (flood() ? Math.min(level(), BRIM) : -99) : fill);
G.on('tide', (into) => { if (!into && fill > -90 && S.w.tide) S.w.tide.flood = 1; latch = false; });
/* where it is making for, with the water so high */
function aim(L, inside) {
  if (even(L) || wheeled()) return 0; if (flood()) return 1;
  const up = clamp((L - LOW) / (HOME - LOW), 0, 1); if (isIn()) return latch && inside ? 1 : up;
  return latch && inside ? 1 : L > FREE ? 1 : clamp((L - REST) / (FREE - REST), 0, 1);
}
export const shut = () => k > 0.97;
/* how much less is heard of the well by one within, and the door shut */
export const hush = () => (G.player && within(G.player) ? 1 - 0.8 * clamp((k - 0.6) / 0.4, 0, 1) : 1);

/* ------- what is drawn. `Q(r, a, z)`: a place on the round, a from its top */
const Q = (r, a, z, x = D.x, y = D.y) => [x + r * Math.sin(a), y + r * Math.cos(a), z];
const ring = (C, kind, r0, r1, z0, z1 = z0, n = 0, light = 1) => C.of(kind).lay(48, 1, (u, v) => Q(r0 + (r1 - r0) * v, u * TAU, z0 + (z1 - z0) * v), (u, v) => [light, u * n, v], true);
function rod(C, a, b, r, seg = 8, light = 1) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), w = d.map((q) => q / l), s = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], u = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]], m = Math.hypot(...u), e = u.map((q) => q / m), f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
  C.lay(seg, 1, (p, v) => { const c = Math.cos(p * TAU) * r, q = Math.sin(p * TAU) * r; return [0, 1, 2].map((i) => a[i] + d[i] * v + e[i] * c + f[i] * q); }, () => [light, 0, 0], true);
  for (const o of [a, b]) for (let i = 0; i < seg; i++) { const g = i / seg * TAU, h = (i + 1) / seg * TAU, c = (t) => [0, 1, 2].map((j) => o[j] + e[j] * Math.cos(t) * r + f[j] * Math.sin(t) * r); C.tri(o, c(g), c(h), light); } return C;
}
const stud = (C, r, a, z, s, out) => { const c = Q(r, a, z), n = 6; for (let i = 0; i < n; i++) { const g = i / n * TAU, h = (i + 1) / n * TAU, p = (t, q, o) => [c[0] + q * Math.cos(t), c[1] + q * Math.sin(t), z + o]; C.quad(p(g, s, 0), p(h, s, 0), p(h, s * 0.7, out), p(g, s * 0.7, out)); C.tri(p(g, s * 0.7, out), p(h, s * 0.7, out), p(0, 0, out * 1.25)); } };
/* the frame: a round cut in the wall, ringed; the seat at the back of it; the hole through; the room's side of that wall; the sill, its step, the rungs up to it */
function frame(C) {
  const on = (r, a, o) => { const q = Q(r, a, 0); return [q[0], q[1], arc(q[0]) - o]; }, order = (kind, r0, r1, o0, o1 = o0, n = 0) => C.of(kind).lay(56, 1, (u, v) => on(r0 + (r1 - r0) * v, u * TAU, o0 + (o1 - o0) * v), (u, v) => [1, u * n, v], true);
  for (const top of [1, 0]) C.of(K.DARK, 1).lay(28, 1, (u, v) => { const x = D.x - Math.cos(u * PI) * D.cut, y = v ? (top ? N.y + N.high + 0.02 : N.y - 0.02) : D.y + (top ? 1 : -1) * Math.sin(u * PI) * D.cut; return [x, y, arc(x)]; });
  order(K.PALE, D.cut, 2.72, 0.08); order(K.BRONZE, 2.72, 2.8, 0.08, 0.13); order(K.WAVE, 2.8, 3.2, 0.07, 0.07, 22); order(K.BRONZE, 3.2, 3.28, 0.13, 0.08); order(K.PALE, 3.28, 3.46, 0.08); order(K.PALE, 3.46, 3.5, 0.08, 0);
  C.of(K.PALE).lay(56, 1, (u, v) => { const q = on(D.cut, u * TAU, 0.08); return [q[0], q[1], lerp(q[2], D.seat, v)]; }, (u, v) => [1 - 0.45 * v, 0, 0], true);
  ring(C, K.BRONZE, 2.32, D.cut, D.seat, D.seat, 0, 0.55); ring(C, K.DARK, 2.22, 2.32, D.seat + 0.03, D.seat + 0.03, 0, 0.35); ring(C, K.BRONZE, 2.0, 2.22, D.seat - 0.03); ring(C, K.BRONZE, D.hole, 2.0, D.seat + 0.02, D.seat - 0.03);
  C.of(K.BRONZE).lay(48, 1, (u, v) => Q(D.hole, u * TAU, lerp(D.seat + 0.02, D.in, v)), (u, v) => [1, 0, 0], true);
  /* the room's side of it, out to its walls and its round roof */
  const spr = N.y + 3.5, edge = (a) => { const s = Math.sin(a), c = Math.cos(a), side = Math.abs(s) > 1e-6 ? 2.5 / Math.abs(s) : 1e9, down = c < -1e-6 ? (N.y - D.y) / c : 1e9; let r = Math.min(side, down); if (c * r > spr - D.y) { const h = spr - D.y; r = h * c + Math.sqrt(h * h * c * c - h * h + 6.25); } return r; };
  const as = Array.from({ length: 57 }, (_, i) => i / 56 * TAU), low = Math.atan2(2.5, N.y - D.y); as.push(low, TAU - low); as.sort((a, b) => a - b);
  C.of(K.DARK, 1); for (let i = 1; i < as.length; i++) { const a = as[i - 1], b = as[i]; if (b - a > 1e-4) C.quad(Q(2.2, a, D.in), Q(2.2, b, D.in), Q(edge(b), b, D.in), Q(edge(a), a, D.in)); }
  ring(C, K.BRONZE, D.hole, 2.2, D.in + 0.05); ring(C, K.BRONZE, 2.2, 2.26, D.in + 0.05, D.in); C.of(K.BRONZE); for (let i = 0; i < 24; i++) stud(C, 2.06, (i + 0.5) / 24 * TAU, D.in + 0.05, 0.05, 0.04);
  C.of(K.BRONZE).box(D.x, (D.sill + 30.62) / 2, (D.seat + D.in) / 2, 1.02, (D.sill - 30.62) / 2, (D.in - D.seat) / 2 - 0.02); C.of(K.PALE).box(D.x, (N.y + STEP) / 2, D.in + 0.24, 1.15, (STEP - N.y) / 2, 0.24);
  C.of(K.BRONZE); for (let y = 28.75; y > 25.5; y -= 0.42) { for (const s of [-1, 1]) rod(C, [D.x + s * 0.3, y, arc(D.x + 0.3) + 0.05], [D.x + s * 0.3, y, arc(D.x) - 0.2], 0.03, 6); rod(C, [D.x - 0.33, y, arc(D.x) - 0.2], [D.x + 0.33, y, arc(D.x) - 0.2], 0.035, 6); }
  /* where what comes in runs away: a grating in the floor before the step */
  const g = 113.45; C.of(K.DARK).quad([D.x - 0.7, N.y + 0.014, g - 0.4], [D.x + 0.7, N.y + 0.014, g - 0.4], [D.x + 0.7, N.y + 0.014, g + 0.4], [D.x - 0.7, N.y + 0.014, g + 0.4], 0.04); C.of(K.BRONZE); for (let i = 0; i < 9; i++) C.box(D.x - 0.64 + i * 0.16, N.y + 0.018, g, 0.035, 0.012, 0.4); for (const s of [-1, 1]) C.box(D.x, N.y + 0.02, g + s * 0.42, 0.76, 0.016, 0.05).box(D.x + s * 0.73, N.y + 0.02, g, 0.04, 0.016, 0.44);
  /* the valve: a pipe out of the frame with a small wheel on it, and its mouth over the floor */
  const vx = D.x + 2.12; rod(C, [vx, 31.15, D.in - 0.02], [vx, 31.15, D.in + 0.34], 0.1); rod(C, [vx, 31.24, D.in + 0.32], [vx, 30.72, D.in + 0.32], 0.1); hoop(C, vx, 31.15, D.in + 0.5, 0.17, 0.025, 14); rod(C, [vx - 0.16, 31.15, D.in + 0.5], [vx + 0.16, 31.15, D.in + 0.5], 0.018, 5); rod(C, [vx, 30.99, D.in + 0.5], [vx, 31.31, D.in + 0.5], 0.018, 5); rod(C, [vx, 31.15, D.in + 0.34], [vx, 31.15, D.in + 0.52], 0.03, 6);
  /* the post, its thread, and what holds it to the wall */
  C.of(K.BRONZE).lay(16, 110, (u, v) => { const a = u * TAU, y = lerp(22.3, 35.3, v), r = 0.125 + 0.03 * Math.cos(2 * (a + y * 3.1)); return [PX + r * Math.sin(a), y, PZ + r * Math.cos(a)]; }, (u, v) => [0.75 + 0.35 * Math.cos(2 * (u * TAU + lerp(22.3, 35.3, v) * 3.1)), 0, 0], true);
  for (const y of [22.3, 28.4, 35.3]) { C.box(PX - 0.06, y, PZ + 0.16, 0.24, 0.12, 0.34, 0.5, 0.8, true); C.turned(PX, PZ, y - 0.2, [[0.03, 0], [0.19, 0.1], [0.19, 0.3], [0.03, 0.4]], 10); }
}
function hoop(C, x, y, z, r, t, n = 28) { C.lay(n, 8, (u, v) => { const a = u * TAU, b = v * TAU, q = r + t * Math.cos(b); return [x + q * Math.sin(a), y + q * Math.cos(a), z + t * Math.sin(b)]; }, null, true); }
/* the door, as it lies shut, and measured from its post */
const WIN = { y: D.y + 0.42, r: 0.44 }, HUB = D.y - 0.88;
function door() {
  const C = new Carver(), out = 110.88, back = 111.4, plug = 111.56, w = (a, r, z) => Q(r, a, z, D.x, WIN.y), sheet = (kind, r, z0, z1, light = 1, laid = 0) => C.of(kind, laid).lay(48, 3, (u, v) => { const p = w(u * TAU, WIN.r + 0.1, z0), q = Q(r, u * TAU, z1); return [0, 1, 2].map((i) => lerp(p[i], q[i], v)); }, () => [light, 0, 0], true);
  /* outside: a shallow dome, a band of waves, a heavy rim with its bolts' heads */
  sheet(K.BRONZE, 1.42, out - 0.1, out - 0.02); ring(C, K.PALE, 1.42, 1.48, out - 0.05); ring(C, K.WAVE, 1.48, 1.84, out - 0.02, out - 0.02, 14); ring(C, K.PALE, 1.84, 1.9, out - 0.05); ring(C, K.BRONZE, 1.9, 1.96, out - 0.02, out - 0.12); ring(C, K.BRONZE, 1.96, D.r - 0.05, out - 0.12); ring(C, K.BRONZE, D.r - 0.05, D.r, out - 0.12, out - 0.05); ring(C, K.BRONZE, D.r, D.r, out - 0.05, back - 0.04, 0, 0.8); ring(C, K.BRONZE, D.r, D.r - 0.06, back - 0.04, back);
  C.of(K.BRONZE); for (let i = 0; i < 20; i++) stud(C, 2.1, (i + 0.5) / 20 * TAU, out - 0.12, 0.085, -0.08);
  /* inside: the rim that meets the seat, with a dark gasket in it, and the plug that goes into the hole */
  ring(C, K.BRONZE, 2.14, D.r - 0.06, back); ring(C, K.DARK, 2.0, 2.14, back + 0.012, back + 0.012, 0, 0.3); ring(C, K.BRONZE, 1.84, 2.0, back); ring(C, K.BRONZE, 1.84, 1.78, back, plug, 0, 0.75); ring(C, K.BRONZE, 1.62, 1.78, plug); ring(C, K.BRONZE, 1.62, 1.6, plug, plug - 0.07, 0, 0.6); sheet(K.BRONZE, 1.6, plug - 0.07, plug - 0.07, 0.72);
  /* the bolts: eight bars from the wheel's hub to the rim, through a collar each */
  C.of(K.PALE); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, e = Q(1.72, a, plug), h = [D.x, HUB, plug], l = Math.hypot(e[0] - h[0], e[1] - h[1]), s = 0.3 / l; if (Math.abs(e[0] - h[0]) < 0.9 && e[1] > HUB) continue; rod(C.of(K.PALE), [lerp(h[0], e[0], s), lerp(h[1], e[1], s), plug], [e[0], e[1], plug], 0.055, 8); C.of(K.BRONZE); const m = Q(1.62, a, plug); C.box(m[0], m[1], plug, 0.13, 0.13, 0.09, 0, 0.8, true); }
  C.of(K.BRONZE); { const n = 20, c = (r, a, z) => [D.x + r * Math.sin(a), HUB + r * Math.cos(a), z]; C.lay(n, 1, (u, v) => c(0.34, u * TAU, lerp(plug - 0.07, plug + 0.1, v)), null, true); C.lay(n, 1, (u, v) => c(0.34 - 0.3 * v, u * TAU, plug + 0.1), null, true); }
  /* the window: a thick ring each side, and its throat */
  for (const [z, s] of [[out - 0.1, -1], [plug - 0.07, 1]]) { C.of(K.BRONZE).lay(28, 8, (u, v) => { const b = v * PI; return w(u * TAU, WIN.r + 0.08 + 0.09 * Math.cos(b), z + s * 0.1 * Math.sin(b)); }, null, true); } C.of(K.BRONZE).lay(28, 1, (u, v) => w(u * TAU, WIN.r, lerp(out - 0.1, plug - 0.07, v)), () => [0.6, 0, 0], true);
  for (let i = 0; i < 8; i++) { const p = w((i + 0.5) / 8 * TAU, WIN.r + 0.2, plug - 0.07); C.of(K.PALE).box(p[0], p[1], p[2], 0.035, 0.035, 0.03); }
  /* two straps from the post, bent round the edge of the cut, and out over its face */
  C.of(K.BRONZE); for (const y of [D.y - 1.12, D.y + 1.12]) { const f = out - 0.2, x1 = D.x + 1.35; C.turned(PX, PZ, y - 0.26, [[0.05, 0], [0.24, 0.02], [0.27, 0.1], [0.27, 0.42], [0.24, 0.5], [0.05, 0.52]], 14); for (const s of [-0.13, 0.13]) rod(C, [PX, y + s, PZ], [PX + 0.62, y + s, f], 0.1); C.box((PX + 0.55 + x1) / 2, y, f, (x1 - PX - 0.55) / 2, 0.17, 0.1, 0, 0.8, true); for (let i = 0; i < 5; i++) { const a = PX + 0.85 + i * 0.7; rod(C, [a, y, f - 0.14], [a, y, f], 0.07, 6); } }
  const m = place(C, 'flood-door', PX, 0, PZ); m.material = nacreMaterial(POSE);
  const H = new Carver(); H.of(K.PALE); hoop(H, 0, 0, 0.26, 0.5, 0.05); H.of(K.BRONZE); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; rod(H, [0, 0, 0.2], [0.5 * Math.sin(a), 0.5 * Math.cos(a), 0.26], 0.032, 6); rod(H, [0.52 * Math.sin(a), 0.52 * Math.cos(a), 0.26], [0.66 * Math.sin(a), 0.66 * Math.cos(a), 0.26], 0.035, 6); } rod(H, [0, 0, 0], [0, 0, 0.34], 0.09, 10);
  wheel = H.mesh('flood-wheel', false); wheel.matrixAutoUpdate = true; wheel.position.set(D.x - PX, HUB, plug + 0.08 - PZ); m.add(wheel);
  glass = pane(); glass.position.set(D.x - PX, WIN.y, out - PZ + 0.05); m.add(glass); return m;
}
/* a mesh made where it stands, and hung from a place of its own */
function place(C, name, x, y, z) { for (let i = 0; i < C.p.length; i += 3) { C.p[i] -= x; C.p[i + 1] -= y; C.p[i + 2] -= z; } const m = C.mesh(name, true); m.matrixAutoUpdate = true; m.position.set(x, y, z); return m; }
/* the glass: from within, the water stands behind it as high as it has come; from without, the lamp is */
const VERT = 'varying vec3 vW; varying vec2 vQ; void main(){ vQ = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const mat = (body, more = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...VAULT_U, ...more }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT, fragmentShader: `${HEAD}\n${FOG}\nuniform sampler2D noiseTex; uniform float uTide; uniform vec4 uEye; uniform float uK; varying vec3 vW; varying vec2 vQ; void main(){ ${body} }` });
function pane() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(WIN.r + 0.02, 28), mat(`float r = length(vQ - 0.5) * 2.0, edge = smoothstep(0.6, 1.0, r); vec2 q = vW.xy; float a = texture2D(noiseTex, q * 0.31 + uTime * vec2(0.01, 0.03)).r, b = texture2D(noiseTex, q * 0.5 - uTime * vec2(0.02, 0.01)).g, c = pow(max(1.0 - abs(a - b) * 1.7, 0.0), 5.0);
    if (dot(cameraPosition - vW, vec3(0.0, 0.0, 1.0)) < 0.0 || uK < 0.5) { float lit = smoothstep(0.7, 1.0, uK); gl_FragColor = vec4(applyFog(mix(vec3(0.05, 0.11, 0.11), vec3(1.0, 0.58, 0.22), lit) * (0.95 - 0.45 * r) * exp(-max(uTide - vW.y, 0.0) * 0.03), vW), mix(0.2, 0.72, lit)); return; }
    float under = step(vW.y, uTide), line = exp(-abs(uTide + 0.02 * sin(q.x * 9.0 + uTime * 3.0) - vW.y) * 26.0); vec3 col = mix(vec3(0.02, 0.035, 0.035), vec3(0.012, 0.10, 0.105) + vec3(0.05, 0.22, 0.20) * c, under) + vec3(0.3, 0.6, 0.55) * line + vec3(0.12, 0.09, 0.05) * edge; gl_FragColor = vec4(col, mix(0.10, 0.46, under) + 0.4 * line + 0.25 * edge);`, { uK: KU })); m.name = 'vault:flood-glass'; m.renderOrder = 4; return m;
}
const POSE = new THREE.Vector4(PX, PZ, 1, 0), KU = { value: 0 }, WET = { value: 0 };
/* the wet on the floor by the sill, running to the grating; and the top of the water, when the room has been let fill */
function waters(g) {
  const plane = (x0, x1, z0, z1) => { const b = new THREE.PlaneGeometry(x1 - x0, z1 - z0); b.rotateX(-PI / 2); b.translate((x0 + x1) / 2, 0, (z0 + z1) / 2); return b; };
  film = new THREE.Mesh(plane(D.x - 2.4, D.x + 2.4, D.in, 115.2), mat(`vec2 q = vW.xz; float a = texture2D(noiseTex, q * vec2(0.42, 0.2) - uTime * vec2(0.0, 0.10)).r, b = texture2D(noiseTex, q * 0.9 - uTime * vec2(0.01, 0.17)).g, n = texture2D(noiseTex, q * 0.33).b, far = length((q - vec2(${D.x.toFixed(2)}, 112.7)) * vec2(0.62, 0.62)); float in_ = smoothstep(0.75 + 0.75 * uK, 0.5 + 0.45 * uK, far + (n - 0.5) * 0.7), run = pow(max(1.0 - abs(a - b) * 2.0, 0.0), 6.0);
    vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - max(V.y, 0.0), 3.0); gl_FragColor = vec4(applyFog(vec3(0.02, 0.035, 0.032) + vec3(1.0, 0.66, 0.34) * (0.05 + 0.34 * run * (0.25 + uK)) * (0.3 + fr) + vec3(0.25, 0.36, 0.33) * run * uK * 0.5, vW), in_ * (0.34 + 0.3 * uK + 0.3 * run * (0.3 + uK))); `, { uK: WET })); film.position.y = N.y + 0.034; film.name = 'vault:flood-wet'; film.renderOrder = 2;
  pond = new THREE.Mesh(plane(N.x0, N.x1, PLANE, N.z1), mat(`vec2 q = vW.xz; float a = texture2D(noiseTex, q * 0.16 + uTime * vec2(0.012, 0.02)).r, b = texture2D(noiseTex, q * 0.27 - uTime * vec2(0.02, 0.008)).g, c = pow(max(1.0 - abs(a - b) * 1.7, 0.0), 6.0); vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - abs(V.y), 3.0); gl_FragColor = vec4(applyFog(vec3(0.008, 0.034, 0.036) + vec3(0.8, 0.55, 0.3) * (0.1 * c + 0.2 * fr * a) + vec3(0.05, 0.14, 0.13) * c, vW), 0.72 + 0.25 * fr);`, { uK: WET })); pond.name = 'vault:flood-pond'; pond.renderOrder = 2; pond.visible = false; g.add(film, pond);
}

/* a few of the lit fish, come to the lamp in the window: they go round the shaft before it, as high as the water lets them */
function fishes(g) {
  const C = new Carver(); for (const s of [1, -1]) salmon(C, (u, v, o) => [u, v, s * o], 0, 0, 0.62, 0, 0.05); const b = new THREE.BufferGeometry(), n = C.p.length / 3, uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { uv[i * 2] = C.p[i * 3 + 1]; uv[i * 2 + 1] = C.b[i * 2] < 0 ? 0 : 1; } b.setAttribute('position', new THREE.Float32BufferAttribute(C.p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); b.setIndex(C.i);
  const m = mat(`float a = texture2D(noiseTex, vW.xy * 0.9).r; vec3 col = mix(vec3(0.10, 0.42, 0.40), vec3(0.42, 0.95, 0.82), clamp(0.5 + vQ.x * 6.0 + (a - 0.5) * 0.8, 0.0, 1.0)) * (0.5 + 0.3 * vQ.y); gl_FragColor = vec4(applyFog(col, vW), 1.0);`, { uK: WET }); m.transparent = false; m.depthWrite = true;
  for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(b, m); q.name = 'vault:flood-fish'; q.visible = false; g.add(q); shoal.push(q); }
}
function swim(L) {
  const show = L > 31.2 && L < 52; for (let i = 0; i < shoal.length; i++) { const q = shoal[i]; q.visible = show; if (!show) continue; const w = i % 2 ? 1 : -1, r = 2.5 + (i * 0.37 % 1) * 0.9, a = G.t * (0.42 + 0.05 * (i % 3)) * w + i * 1.9; q.position.set(D.x + r * Math.cos(a) * 1.1, Math.min(L - 0.35 - 0.1 * i, 32.2 + i * 0.36 + 0.25 * Math.sin(G.t * 0.7 + i)), 107.6 + r * 0.62 * Math.sin(a)); q.rotation.y = Math.atan2(-0.62 * Math.cos(a) * w, -1.1 * Math.sin(a) * w) + 0.16 * Math.sin(G.t * 5 + i * 2); }
}

/* ------- built. `C`: the well's own stone, `far`: the list of what is hidden from afar */
export function floodDoor(kit, C, far) {
  const Z = kit.zone; frame(C); leaf = door(); const B = new Carver(); /* the float: a ball of bronze on an arm, clasping the post */
  const ax = -0.5 * 0.86, az = -0.87 * 0.86; B.of(K.BRONZE).turned(0, 0, -0.16, [[0.13, 0], [0.24, 0.02], [0.24, 0.3], [0.13, 0.32]], 12); rod(B, [0, 0, 0], [ax * 0.7, 0, az * 0.7], 0.06); B.lay(20, 12, (u, v) => { const b = v * PI, r = 0.45 * Math.sin(b); return [ax + r * Math.sin(u * TAU), -0.45 * Math.cos(b), az + r * Math.cos(u * TAU)]; }, null, true); B.of(K.PALE).turned(ax, az, -0.07, [[0.452, 0], [0.475, 0.02], [0.475, 0.12], [0.452, 0.14]], 20);
  float = B.mesh('flood-float', true); float.matrixAutoUpdate = true; float.position.set(PX, LOW, PZ); const seen = (p) => p.z > 90 || p.y > 58; for (const m of [leaf, float]) { kit.group.add(m); far.push([m, seen]); } waters(kit.group); shoal = []; fishes(kit.group);
  /* solid: the frame, in courses that follow its round; the sill and its step */
  const zm = (D.seat + D.in) / 2, hz = (D.in - D.seat) / 2; for (const [y0, y1, h] of [[29, 31.2, 1.0], [31.2, 31.9, 1.34], [31.9, 33.2, 1.78], [33.2, 33.9, 1.33]]) for (const s of [-1, 1]) Z.box(D.x + s * (h + 2.7) / 2, zm, (2.7 - h) / 2, hz, 0, y0, y1); Z.box(D.x, zm, 2.7, hz, 0, 33.9, N.y + N.high + 1);
  for (const [y0, y1, h] of [[33.9, 34.6, 2.0], [34.6, 35.05, 1.2]]) for (const s of [-1, 1]) Z.box(D.x + s * (h + 2.7) / 2, 111.18, (2.7 - h) / 2, 0.24, 0, y0, y1); Z.box(D.x, 111.18, 2.7, 0.24, 0, 35.05, N.y + N.high + 1);
  Z.floor(D.x, zm, 1.05, hz + 0.01, 0, D.sill); Z.floor(D.x, D.in + 0.24, 1.15, 0.25, 0, STEP); Z.circle(PX, PZ, 0.17, 22.1, 35.5); Z.circle(D.x + 2.12, D.in + 0.3, 0.2, N.y - 1, 31.4);
  /* the door is five courses, each as wide as it is there, and moved with it: kept in every square it can come to */
  slabs = [[30.27, 30.95, 1.3], [30.95, 31.9, 2.0], [31.9, 33.2, 2.28], [33.2, 34.15, 2.0], [34.15, 34.83, 1.3]].map(([y0, y1, hx]) => Z._put({ t: 1, x: D.x, z: PLANE, hx, hz: HZ, c: 1, s: 0, y0, y1 }, PX - 5.4, PZ - 5.4, PX + 5.4, PZ + 2)); buoy = Z._put({ t: 0, x: PX + ax, z: PZ + az, r: 0.45, y0: LOW - 0.45, y1: LOW + 0.45 }, PX - 2, PZ - 2, PX + 1, PZ + 1);
  /* its light in the well, for as long as it is open */
  lights.push({ x: D.x, y: D.y, z: 110.75, warm: true, power: 13, reach: 11, open: true, live: () => 1 - ease(k) });
  wire(Z); world = null; set(0);
  const by = { x: D.x, z: 112.9, y: N.y, r: 1.75, door: true }, here = () => shut() && within(G.player) && !flood() && !wheeled();
  return [
    { id: 'vault:flood-wheel', ...by, label: 'Turn the wheel', when: () => here() && level() < D.sill, act() { if (!S.w.tide) return; S.w.tide.wheel = 1; latch = false; say('vault_wheel', at(), 1); G.emit('save'); } },
    { id: 'vault:flood-valve', ...by, label: 'Open the valve, and let the water in', when: () => here() && level() >= D.sill, act() { S.w.tide = { ...(S.w.tide || { in: true, at: -1e9 }), flood: 1 }; fill = N.y; latch = false; say('vault_valve', at(), 1); G.emit('save'); } },
  ];
}
const at = () => ({ x: D.x, y: D.y, z: PLANE });
/* the zone's own answers. Behind the door there is no water, or as much as has been let in; before it all is as it was */
function wire(Z) {
  const water = Z.water, top = Z.tide.top, flow = Z.tide.flow, V = { x: 0, z: 0 };
  Z.water = (x, z, b, dt) => {
    if (inRoom(x, z)) { const w = wetIn(); return b && b.sinks ? water(x, z, b, dt) : w; } const w = water(x, z, b, dt);
    /* one on the way out is not lifted till clear of the lintel */
    return b && dt && z > 110.0 && Math.abs(x - D.x) < 1.7 && b.pos.y > D.sill - 0.3 && b.pos.y < 32.4 && w - 1.25 > b.pos.y && even(level()) ? b.pos.y + 1.25 : w;
  };
  Z.tide.top = (x, z) => (inRoom(x, z) ? wetIn() : top(x, z));
  Z.tide.flow = (p) => {
    const { x, z } = p.pos, y = p.pos.y, L = level();
    if (z > 109.7 && Math.abs(x - D.x) < 2.6 && y > N.y - 0.4 && y < N.y + N.high && even(L) && L > D.sill) { if (p.wet < 0.5) return null; const go = k < 0.35 ? 1 : 0; V.x = clamp((D.x - x) * 2, -1.6, 1.6); V.z = -3 * go; return V; }   /* out with the water, by the middle */
    if (inRoom(x, z)) return null; let a = flow(p);
    /* what goes in at the doorway draws whoever is swimming for it */
    if (p.wet > 0.8 && isIn() && !flood() && k < 0.8 && L > 24 && L < 31 && z > W.z - 3) { const dx = D.x - x, dz = 111 - z, l = Math.hypot(dx, dz) || 1; if (p.vel.x * dx + p.vel.z * dz > l * 1.1) { V.x = dx / l * 1.3; V.z = dz / l * 1.3; a = V; } } if (p.wet < 0.8 || y + p.height < slabs[0].y0 - 0.25 || y > slabs[4].y1) return a;
    /* one who floats where the door is, or is coming, is moved from under it, to the side they are on */
    const q = side(x, z); if (Math.abs(q.d) > 0.95 || q.s < -0.3 || q.s > 5.2) return a; const g = (q.d < 0 ? -1 : 1) * 2.4 * (1 - Math.abs(q.d) / 1.2); V.x = (a ? a.x : 0) + q.nx * g; V.z = (a ? a.z : 0) + q.nz * g; return V;
  };
}
/* a place against the door: how far before its face (over 0: on the doorway's side), and how far along it from the post */
const O = { d: 0, s: 0, nx: 0, nz: 0 };
function side(x, z) { const g = turn(k), c = Math.cos(g), s = Math.sin(g), dx = x - PX, dz = z - PZ; O.nx = s; O.nz = c; O.d = dx * s + dz * c - (PLANE - PZ); O.s = dx * c - dz * s; return O; }
function set(q) {
  k = q; const g = turn(k), c = Math.cos(g), s = Math.sin(g), u = D.x - PX, v = PLANE - PZ; leaf.rotation.y = g; POSE.z = c; POSE.w = s; KU.value = k; for (const b of slabs) { b.x = PX + u * c + v * s; b.z = PZ - u * s + v * c; b.c = c; b.s = s; }
}

/* ------- each frame. A swimmer who makes for the lit doorway takes the rungs under it and is up and in; so is one the door has gathered up before it */
let RUNGS = null;
function reach(p, L) {
  if (p.mode !== 'move' || p.dead || p.wet < 0.8 || within(p) || k > 0.8 || flood() || L < 26.6 || L > 31.2) return false;
  const { x, z } = p.pos, d = Math.hypot(x - D.x, z - 110.7); if (z < 108.4 || d > 2.4) return false; const q = side(x, z); if (q.d < 0.2) return false;
  const caught = k > 0.45 && q.d < 0.95 && isIn(), v = Math.hypot(p.vel.x, p.vel.z), way = v > 0.5 && (p.vel.x * (D.x - x) + p.vel.z * (111.6 - z)) / v / Math.max(0.3, Math.hypot(D.x - x, 111.6 - z)) > 0.45, asked = d < 1.55 && G.control && way;
  if (!caught && !asked) return false;
  p.mantle({ x: D.x, y: STEP, z: 112.3 }, PI); p.man.secs = 0.45 + 0.15 * (STEP - p.pos.y); p.man.way = RUNGS || (RUNGS = wayOf({ p: [[D.x, 25.81, arc(D.x) - 0.2], [D.x, 28.75, arc(D.x) - 0.2], [D.x, D.sill, arc(D.x)]], out: [0, -1], y0: 25.85, step: 0.42, edge: [D.x, D.sill, arc(D.x)] })); /* the rungs as they are drawn (Session 3905) */ Input.clear?.('jump'); say('step_water', p.pos, 0.8); return true;
}
export function floodWet(L, was, dt) {
  if (!leaf) return; const p = G.player, inside = within(p), up = isIn() && coming();
  if (world !== S.w || Math.abs(L - last) > 1) { world = S.w; pulling = false; fill = flood() ? Math.min(L, BRIM) : -99; latch = inside && !flood() && !wheeled() && (!isIn() || L >= HOME); spill = 0; set(aim(L, inside)); groan = 0; }
  last = L; if (dt <= 0) return;
  if (!inside) latch = false; else if (shut() && !flood() && !wheeled()) latch = true;
  /* the room, let fill: by the valve at first, and with the well once the door is off its seat */
  if (flood()) { if (L < REST && !isIn()) { delete S.w.tide.flood; fill = -99; } else if (even(L)) fill = Math.min(L, BRIM); else fill = Math.min(L, BRIM, Math.max(N.y, fill) + 0.42 * dt); } else fill = -99;
  if (reach(p, L)) pulling = true; else if (p.mode !== 'mantle') pulling = false;
  let to = aim(L, inside); if (pulling && p.pos.z < 111.95) to = Math.min(to, Math.max(k, 0.8));   /* it leans, and waits for you */
  const from = k, rate = to > k ? 0.55 : up ? 0.5 : 0.3; if (to !== k) set(k + clamp(to - k, -rate * dt, rate * dt)); const v = (k - from) / dt;
  /* the float on the water, the wheel with the last of the door's way, and turned by hand */
  const fy = clamp(L, LOW, HOME); float.position.y = fy; buoy.y0 = fy - 0.45; buoy.y1 = fy + 0.45; const home = k > 0.9 ? (k - 0.9) / 0.1 : 0; wheelA += (home * 5.2 - wheelA) * Math.min(1, dt * (wheeled() ? 2.2 : 3.2)); wheel.rotation.z = -wheelA;
  swim(L); sounds(L, v, from, dt);
  /* what comes over the sill before it is home; and what seeps by the gasket while the water stands against it */
  const over = L > D.sill && k < 0.995 && isIn() && !flood(); if (over) spill = Math.min(1, spill + dt * 2.6); else spill = Math.max(0, spill - dt / 9); const press = shut() && L > D.sill && !flood(); WET.value = Math.max(spill, press ? 0.16 : 0.05); film.visible = fill < N.y + 0.03;
  pond.visible = fill > N.y + 0.03; pond.position.y = fill; NACRE.uRoom.value = fill;
  if (inside || Math.hypot(p.pos.x - D.x, p.pos.y - N.y) < 14) drops(L, over, press, dt);
}
function drops(L, over, press, dt) {
  const F = G.fx.soft, R = Math.random; if (over) for (let i = 0; i < 5; i++) F.emit(D.x + (R() - 0.5) * 1.9, D.sill + 0.06, D.in + R() * 0.2, (R() - 0.5) * 0.8, 0.5 + R(), 1.4 + R() * 1.6, 0.6, 0.14, 0.5, 0.6, 0.55, 0.34, 9, 0.6, 1.1);
  seepT -= dt; if (press && seepT <= 0) { seepT = 0.05; const hi = Math.min(1.75, L - D.y), a = PI + (R() - 0.5) * 2 * Math.acos(clamp(-hi / 1.86, -1, 1)), q = Q(1.86, a, 111.6); F.emit(q[0], q[1], q[2], -Math.sin(a) * 0.3, -0.1, 0.35 + R() * 0.5, 0.5, 0.045, 0.6, 0.72, 0.68, 0.55, 9, 0.2, 0.3); }
  valveT -= dt; if (flood() && !even(L) && valveT <= 0) { valveT = 0.03; F.emit(D.x + 2.12, 30.7, D.in + 0.32, (R() - 0.8) * 1.4, -2 - R(), R() * 1.2, 0.35, 0.13, 0.55, 0.66, 0.62, 0.5, 8, 0.4, 1.2); }
}
function sounds(L, v, from, dt) {
  const s = { x: D.x, y: D.y, z: 110 }, p = G.player, near = { x: s.x, y: lerp(s.y, p.pos.y, 0.6), z: s.z };   /* (it is a shaft: what sounds in it is heard the length of it) */
  if (Math.abs(v) > 0.02) { groan -= dt; if (groan <= 0) { groan = 1.5; say(from < 0.12 && v > 0 ? 'vault_door_go' : 'vault_door_groan', near, 1.5); } } else groan = Math.min(groan, 0.2);
  if (from < 0.985 && k >= 0.985) { say('vault_door_home', near, 1.5); say('vault_wheel', s, 1); if (Math.abs(p.pos.y - D.y) < 14) G.cam.shake(0.22); }
  if (from >= 0.985 && k < 0.985) say('vault_door_off', near, 1.2);
}
/* the second of the tide at which the water, coming, is so high */
export const tideAt = (y) => { let a = 0, b = T.SECS; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (curve(m, true) < y) a = m; else b = m; } return a; };
/* for a check */
export const doorState = () => ({ k: +k.toFixed(3), fill: +fill.toFixed(2), latch, flood: flood(), wheel: wheeled(), inside: within(G.player), pulling });
export { ID as DOORZONE };
