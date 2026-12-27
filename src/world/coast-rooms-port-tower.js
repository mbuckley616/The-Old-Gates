/* Portclare's chain tower (Session 3730): the north one of the two at the harbour's mouth, from within. The great chain comes in
   at a slot and goes round a windlass eight men turned. It still turns. A stair winds up the wall to a gap; turning the windlass
   lets down the bridge that lies across it, and over the bridge is the watch's floor.
   Front (+z) is the door. A round room of radius R; the frame is round its middle, angles from +x toward +z */
import { SURF, W, P, room, inside, Mesher, G, say } from './coast-rooms-port-kit.js';
import { S, setFlag } from '../game/state.js';

const R = 6, IN = 4.35, N = 24, HIGH = 13.4, FLAG = 'coast:rooms-port:tower-bridge', TAU = Math.PI * 2, D = Math.PI / 180;
/* the stair: from beside the door round by the west and the back to the gap; the bridge over it; the stair on; the watch's floor */
export const WAY = { a0: 118 * D, a1: 262 * D, gap: 322 * D, a2: 352 * D, y1: 5.2, y2: 6.4, end: 440 * D };
const SECS = 3.2, st = { k: 0, want: 0, wheel: null, bridge: null, last: 0 };
const pos = (a, r) => [Math.cos(a) * r, Math.sin(a) * r], down = () => !!S.w.flags[FLAG];

function ring(K, y0, y1, holes = []) {   /* the wall, in courses; `holes`: slits [angle, half, y0, y1] */
  for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, m = (a + b) / 2, half = R * Math.tan(Math.PI / N) + 0.02, h = holes.filter((q) => Math.abs(((q[0] - m + Math.PI * 3) % TAU) - Math.PI) < Math.PI / N); K.on(Math.cos(m) * R * Math.cos(Math.PI / N), 0, Math.sin(m) * R * Math.cos(Math.PI / N), -Math.PI / 2 - m); K.M.ink(P.stone, SURF.stone, 0); K.wall(-half, half, y0, y1, 0, 1, h.map((q) => [-q[1], q[1], q[2], q[3]]), 0.7, 1.3); for (const q of h) K.shutter([-q[1], q[1], q[2], q[3], 'slit'], 0.7); if (y0 === 0) K.damp(-half, half, 0, 1.6, [], P.stone, SURF.stone); for (const q of h) K.sunny(-q[1], q[1], q[2], q[3], q[2] > 7 ? WAY.y2 : 0, [-4.4, -4.4, 4.4, 4.4], 0); K.solid(-half - 0.3, half + 0.3, y0 - 0.5, y1, -1.1, 0); }
}
/* a stretch of the way round: blocks of stone out of the wall, `n` of them, from angle a to b, rising y0 to y1. `wood`: planks on brackets */
function round(K, a, b, y0, y1, n, r0, wood) {
  for (let i = 0; i < n; i++) { const m = a + (b - a) * (i + 0.5) / n, h = (b - a) / n / 2, y = y0 + (y1 - y0) * (i + 1) / n, half = Math.tan(h) * R + 0.02, mid = (R + r0) / 2, hr = (R - r0) / 2; K.on(Math.cos(m) * mid, 0, Math.sin(m) * mid, -Math.PI / 2 - m); /* here +z is in toward the middle */
    if (wood) { K.ink([P.grey, P.grey2, P.grey3, P.patch][i % 4], SURF.wood, 0.08); K.b(-half, half, y - 0.1, y, -hr, hr); K.ink(P.grey2, SURF.wood, 0.05); if (i % 2) K.beam([0, y - 1.1, -hr + 0.05], [0, y - 0.12, hr - 0.15], 0.14, 0.14); K.tread(-half, half, -hr, hr, y, 0.16); }
    else { K.M.ink(i % 5 === 3 ? P.stone2 : 0x958c7c, SURF.stone, 0.12); K.b(-half, half, y - 0.42, y, -hr, hr, 0.8); K.tread(-half, half, -hr, hr, y, 0.42); } }
}
function links(M, a, b, n, sag) {   /* the great chain: links turned crosswise by turns */
  const q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) M.link(q(i / n), q((i + 1) / n), i % 2);
}
function linker(K) { return { link(a, b, turn) { const m = [0, 1, 2].map((i) => (a[i] + b[i]) / 2), d = [0, 1, 2].map((i) => (b[i] - a[i]) * 0.68), w = turn ? [0.13, 0, 0] : [0, 0.13, 0]; K.M.ink(P.rust, SURF.plain, 0.12); const p = (s, t) => [0, 1, 2].map((i) => m[i] + d[i] * s + w[i] * t); K.beam(p(-1, 1), p(1, 1), 0.08, 0.08); K.beam(p(-1, -1), p(1, -1), 0.08, 0.08); K.beam(p(-1, -1.3), p(-1, 1.3), 0.08, 0.08); K.beam(p(1, -1.3), p(1, 1.3), 0.08, 0.08); } }; }

function build(K, g, zone) {
  K.pools([[0, 1.4, 3, 4], [0, 4.9, -5.6, 3.2], [3, 8.4, 2, 4], [-5.4, 3, -1, 2.6], [5, 8, 3.4, 3]], 0.42);
  const slit = [[180 * D, 0.16, 3.6, 5.2], [270 * D, 0.55, 4.2, 5.7], [20 * D, 0.16, 7.6, 9.2], [52.5 * D, 0.3, 7.5, 9.1], [300 * D, 0.16, 8.6, 10.2], [142.5 * D, 0.16, 7.4, 9]];
  K.shellOf(() => { ring(K, 0, HIGH, slit); K.on(0, 0, 0); K.M.ink(P.grey2, SURF.wood, 0); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, A = pos(a, R), B = pos(b, R); K.T([A[0], HIGH, A[1]], [B[0], HIGH, B[1]], [0, HIGH, 0], [0, -1, 0]); } });
  K.on(0, 0, 0); K.M.ink(P.flag, SURF.slab, 0.02); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; for (const [p, q] of [[0, 1.6], [1.6, 3.2], [3.2, 4.7], [4.7, R]]) { const u = pos(a, p), v = pos(b, p), w = pos(b, q), x = pos(a, q); K.Q([u[0], 0, u[1]], [v[0], 0, v[1]], [w[0], 0, w[1]], [x[0], 0, x[1]], [0, 1, 0]); } }
  K.ink(P.grey, SURF.wood, 0.1); for (const x of [-3.6, -1.2, 1.2, 3.6]) K.beam([x, HIGH - 0.2, -5], [x, HIGH - 0.2, 5], 0.24, 0.3);
  K.side('s', R - 0.06).way(0, 2.4, 0.7, P.green);
  round(K, WAY.a0, WAY.a1, 0, WAY.y1, 19, IN); round(K, WAY.gap, WAY.a2, WAY.y1, WAY.y2, 5, IN); round(K, WAY.a2, WAY.end, WAY.y2, WAY.y2, 11, 3.1, true);
  /* the windlass: two cheeks of oak bolted to the floor, the barrel between them with the chain round it, four long bars at each end */
  K.on(0, 0, -0.4); for (const e of [-1, 1]) { K.ink(W.oak, SURF.wood, 0.1); K.b(e * 1.9 - 0.2, e * 1.9 + 0.2, 0, 1.75, -0.5, 0.5); K.b(e * 1.9 - 0.26, e * 1.9 + 0.26, 0, 0.3, -1.3, 1.3); K.beam([e * 1.9, 0.25, 1.2], [e * 1.9, 1.5, 0.45], 0.24, 0.24); K.beam([e * 1.9, 0.25, -1.2], [e * 1.9, 1.5, -0.45], 0.24, 0.24); K.M.ink(W.iron2, SURF.plain, 0.05); K.b(e * 1.9 - 0.23, e * 1.9 + 0.23, 1.5, 1.6, -0.53, 0.53); K.solid(e * 1.9 - 0.26, e * 1.9 + 0.26, 0, 1.75, -0.6, 0.6); K.solid(e * 1.9 - 0.26, e * 1.9 + 0.26, 0, 0.5, -1.3, 1.3); } K.solid(-2.75, 2.75, 0.4, 1.7, -0.5, 0.5);
  st.wheel = K.part(g, 'coast-chain-tower:windlass', 0, 1.1, -0.4, 0, (Q) => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, A = [Math.cos(a) * 0.42, Math.sin(a) * 0.42], B = [Math.cos(b) * 0.42, Math.sin(b) * 0.42]; Q.ink(i % 2 ? W.oak3 : W.oak, SURF.wood, 0.1); Q.Q([-2.75, A[0], A[1]], [2.75, A[0], A[1]], [2.75, B[0], B[1]], [-2.75, B[0], B[1]], [0, Math.cos(m), Math.sin(m)]); for (const e of [-1, 1]) Q.T([e * 2.75, A[0], A[1]], [e * 2.75, B[0], B[1]], [e * 2.75, 0, 0], [e, 0, 0]); }
    const L = linker(Q); for (let k = 0; k < 128; k++) { const f = (t) => [-1.45 + t * 2.9 / 128, Math.cos(t * 0.52) * 0.55, Math.sin(t * 0.52) * 0.55]; L.link(f(k), f(k + 1), 0); } Q.ink(P.grey3, SURF.wood, 0.1); for (const e of [-1, 1]) for (let i = 0; i < 2; i++) { const a = i * Math.PI / 2 + 0.4 + e * 0.2, c = Math.cos(a) * 1.05, s = Math.sin(a) * 1.05; Q.beam([e * (2.4 + i * 0.18), c, s], [e * (2.4 + i * 0.18), -c, -s], 0.09, 0.09); } });
  /* the chain, up from the barrel and out through its slot over the harbour, and what is slack of it on the floor */
  K.on(0, 0, 0); links(linker(K), [0, 1.65, -0.4], [0, 4.85, -6.1], 17, 0.25); links(linker(K), [1.3, 0.9, 0.1], [1.7, 0.1, 1.9], 5, 0.1); { const L = linker(K); for (let k = 0; k < 26; k++) { const f = (t) => { const r = 0.95 - t * 0.02; return [1.9 + Math.cos(t * 0.62) * r, 0.08 + t * 0.006, 2.7 + Math.sin(t * 0.62) * r * 0.8]; }; L.link(f(k), f(k + 1), 1); } } K.solid(1.0, 2.8, 0, 0.2, 1.9, 3.5);
  /* the bridge, stood up against the wall on its hinge until the windlass lets it down */
  { const a = WAY.a1, b = WAY.gap, r = (R + IN) / 2 - 0.15, A = pos(a, r), B = pos(b, r), len = Math.hypot(B[0] - A[0], B[1] - A[1]), yaw = Math.atan2(-(B[1] - A[1]), B[0] - A[0]); st.len = len; st.pivot = K.part(g, 'coast-chain-tower:bridge', A[0], WAY.y1, A[1], yaw, (Q) => { for (let i = 0; i < 18; i++) { Q.ink([P.grey, P.grey3, P.patch, P.grey2][(i * 5) % 4], SURF.wood, 0.1); Q.b(len * i / 18 + 0.01, len * (i + 1) / 18 - 0.01, -0.09, -0.02, -0.55, 0.55); } Q.ink(P.grey2, SURF.wood, 0.05); for (const e of [-0.42, 0.42]) Q.b(0, len, -0.22, -0.09, e - 0.07, e + 0.07); Q.M.ink(W.iron2, SURF.plain, 0.03); for (const x of [0.3, len - 0.3]) Q.b(x - 0.04, x + 0.04, -0.23, 0, -0.58, 0.58); });
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], q = K.pt(m[0], m[1]); zone.floor(q[0], q[1], len / 2 + 0.25, 0.55, yaw + K.turn, () => (st.k > 0.98 ? WAY.y1 : -999), true); }
  /* the watch's floor: a rail, a brazier that is cold, a bench at the slit they looked out by, a horn on a peg */
  for (let i = 0; i < 9; i++) { const a = WAY.a2 + (WAY.end - WAY.a2) * i / 9 + 0.03, b = WAY.a2 + (WAY.end - WAY.a2) * (i + 1) / 9, A = pos(a, 3.22), B = pos(b, 3.22); if (i === 5) continue; K.on(0, 0, 0); K.ink(P.grey3, SURF.wood, 0.1); K.beam([A[0], WAY.y2, A[1]], [A[0], WAY.y2 + 1, A[1]], 0.1, 0.1); for (const h of [0.5, 0.96]) K.beam([A[0], WAY.y2 + h, A[1]], [B[0], WAY.y2 + h, B[1]], 0.07, 0.08); const m = pos((a + b) / 2, 3.22), l = Math.hypot(B[0] - A[0], B[1] - A[1]) / 2; K.on(m[0], WAY.y2, m[1], -Math.PI / 2 - (a + b) / 2); K.solid(-l, l, 0, 1, -0.06, 0.06); }
  { const p = pos(52.5 * D, 5.0); K.on(p[0], WAY.y2, p[1], -Math.PI / 2 - 52.5 * D).bench(0, 0.1, 0.7); const q = pos(30 * D, 4.9); K.on(q[0], WAY.y2, q[1]); K.M.ink(W.iron2, SURF.plain, 0.04).drum(0, 0.55, 0, 0.18, 0.34, 0.3, 10, false).drum(0, 0.6, 0, 0.24, 0.24, 0.04, 10); for (let i = 0; i < 3; i++) K.M.box(Math.cos(i * 2.1) * 0.2, 0.28, Math.sin(i * 2.1) * 0.2, 0.02, 0.28, 0.02); K.round(0, 0, 0.32, 0, 0.85); }
  { const p = pos(210 * D, 3.2); K.on(p[0], 0, p[1], 0.4).crate(0, 0, 0, 0.45, 0.8); K.barrel(0.2, 1.1, 0.32, 0.9); K.on(3.9, 0, -2.4, 0.5).crate(0, 0, 0, 0.4, 0.7, 0.2); K.on(3.6, 0, -3.5).coil(0, 0, 0, 0.45); const q = pos(75 * D, 4.6); K.on(q[0], 0, q[1]).bucket(0, 0, 0, 0.17, 0.3, true); K.on(-3.2, 0, 2.9).sack(0, 0, 0.28, 0.55); }
  K.on(0, 0, 0); K.lamp(-1.9, 2.6, -0.4, HIGH - 3.2, 9); K.lamp(3.6, WAY.y2 + 2.4, 2.6, HIGH - WAY.y2 - 3, 8);
  st.k = st.want = down() ? 1 : 0; const c = pos(429 * D, 4.6);
  return { chests: [K.chest('tower', c[0], c[1], WAY.y2, -429 * D, { reach: 1 })], spots: [K.spot('windlass', 0, 1.0, 0, { r: 1.7, label: '', when() { this.label = down() ? 'Wind the bridge up' : 'Turn the windlass'; return st.k === st.want; }, act() { setFlag(FLAG, !down()); st.want = down() ? 1 : 0; say('iron_pawl', K0()); say('timber_groan', K0()); G.emit('save'); } })] };
}
const K0 = () => { const p = G.player.pos; return { x: p.x, y: p.y + 1, z: p.z }; };
function tick(p, dt) {
  const was = st.k; if (st.k !== st.want) { st.k = st.want > st.k ? Math.min(1, st.k + dt / SECS) : Math.max(0, st.k - dt / SECS); if ((st.last -= dt) <= 0) { st.last = 0.32; say('iron_pawl', K0(), 0.7); } if (st.k === 1 && was < 1) { say('timber_groan', K0()); G.cam && G.cam.shake && G.cam.shake(0.25); } }
  if (st.wheel) st.wheel.rotation.x = -st.k * 7; if (st.pivot) st.pivot.rotation.z = (1 - st.k * st.k * (3 - 2 * st.k)) * 1.5;
}
export const TOWER = room(Math.PI, {
  id: 'coast-chain-tower', name: 'The Chain Tower', within: 'Within the chain tower at the harbour mouth', seed: 37302,
  door: { x: 600.5, z: 682.5, y: 3.5, yaw: 0.17 }, stand: [0, 5.0, 0, 0], leave: { x: 0, z: 5.1, r: 1.5 }, sun: true, air: 0.6,
  roof: () => HIGH - 0.35, step: (x, z, y) => (y > WAY.y1 - 0.05 && Math.hypot(x, z) < 6 && y !== 0 ? 'step_wood' : 'step_stone'), plan: [[-4.2, -5.6, 4.2, 5.6], [-5.8, -2.6, -4.2, 2.6], [4.2, -2.6, 5.8, 2.6]], build, tick,
  keep: [{ id: 'bars', x: -2.4, z: 1.2, yaw: 0, does: 'haul' }, { id: 'watch', x: 2.6, z: 3.9, y: WAY.y2, yaw: Math.PI - 0.6, does: 'look' }],
  jumps: () => ({ 'coast-chain-tower': { name: 'Portclare: the chain tower', what: 'inside one of the two towers that hold the great chain across the harbour mouth. Turn the windlass in the middle and a bridge comes down high on the wall. The stair on the left goes up to it, and there is a chest on the far side', hour: 16.2, zone: 'coast-chain-tower', say: 'Turn the windlass, then go up the stair and over the bridge.', at: inside(TOWER, 0.3, 4.2, 0), y: 0, setup() { setFlag(FLAG, false); st.k = st.want = 0; } } }),
});
void Mesher;
