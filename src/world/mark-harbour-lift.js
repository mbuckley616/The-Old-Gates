/* global THREE */
/* The Mark's harbour, its two lifts: planks on ropes, up through the deck and down to the quay, one rising as the other sinks, worked by a tread wheel on the deck. They go by a clock of their own, kept nowhere, and
   carry whoever stands on one (world/deck.js). They stop for anybody under them or in their way, and a bar shuts the hole in the deck whenever the plank is not in it. */
import { smooth } from '../core/util.js';
import { Deck } from './deck.js';
import { SNOW, TIMBER, IRON, STONE, gable } from './mark-street-draw.js';
import { M, lerp, LIFT, HATCH, TOP, QY, at, WATER, loose, looseMesh, world } from './mark-harbour-plan.js';

export const RUN = { go: 24, wait: 8 };
const H = LIFT.h, FL = 0.2, HEAD = TOP + 4.9, HUB = { x: (LIFT.xs[0] + LIFT.xs[1]) / 2, y: TOP + 2.35, z: LIFT.z - 0.1 }, st = { t: 0, halt: 0, cars: [] };

export function seat(S) {
  const { b, t, K } = S;
  for (const [i, x] of LIFT.xs.entries()) { const [x0, x1, z0, z1] = HATCH[i];
    /* four guides, from the quay to the head */
    for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = x + u * (H + 0.12), Z = LIFT.z + v * (H + 0.12); b.ink(TIMBER[0], M.grain).box(X - 0.09, X + 0.09, QY, HEAD, Z - 0.09, Z + 0.09, 15); K.hard(X - 0.09, X + 0.09, QY, HEAD, Z - 0.09, Z + 0.09); }
    for (let y = QY + 5; y < TOP - 6; y += 5.4) for (const u of [-1, 1]) t.ink(TIMBER[1], M.grain).beam(x + u * (H + 0.12), y, LIFT.z - H, x + u * (H + 0.12), y + 2.4, LIFT.z + H, 0.06); for (let y = QY + 5; y < TOP - 4; y += 5.4) t.ink(TIMBER[1], M.grain).beam(x - H, y, LIFT.z - H - 0.12, x + H, y, LIFT.z - H - 0.12, 0.07);
    /* rails round the hole on three sides */
    for (const [a, c, d, e] of [[x0 - 0.1, x0 + 0.04, z0, z1], [x1 - 0.04, x1 + 0.1, z0, z1], [x0, x1, z0 - 0.1, z0 + 0.04]]) { for (const y of [0.55, 1.05]) b.ink(TIMBER[1], M.grain).box(a, c, TOP + y - 0.07, TOP + y + 0.07, d, e, 63); b.ink(SNOW, M.snow, 0).box(a, c, TOP + 1.12, TOP + 1.2, d, e, 63); K.hard(a, c, TOP - 0.2, TOP + 1.2, d, e); } }
  /* the head: two beams over all, a roof over them, and the wheel's bearings between the two */
  const X0 = LIFT.xs[0] - H - 0.5, X1 = LIFT.xs[1] + H + 0.5; for (const v of [-1, 1]) b.ink(TIMBER[0], M.grain).beam(X0, HEAD, LIFT.z + v * (H + 0.12), X1, HEAD, LIFT.z + v * (H + 0.12), 0.17); b.beam(X0, HEAD + 0.2, LIFT.z, X1, HEAD + 0.2, LIFT.z, 0.2); gable(S, HUB.x, LIFT.z, 0, (X1 - X0) / 2 + 0.5, H + 1.0, HEAD + 0.15, 2.0, { horns: false });
  for (const v of [-0.95, 0.95]) { b.ink(TIMBER[0], M.grain).beam(HUB.x - 0.55, TOP, HUB.z + v, HUB.x, HUB.y + 0.2, HUB.z + v, 0.11).beam(HUB.x + 0.55, TOP, HUB.z + v, HUB.x, HUB.y + 0.2, HUB.z + v, 0.11); } K.hard(HUB.x - 0.6, HUB.x + 0.6, TOP, TOP + 4.5, HUB.z - 1.1, HUB.z + 1.1);
  /* at the quay: a stone kerb behind, and what waits to go up */ b.ink(STONE[1], M.block); void IRON;
}
export function make(g, zone) {
  const spot = (x, z) => at(x, z);
  st.cars = LIFT.xs.map((x, i) => {
    const b = loose(31 + i); for (let q = 0; q < 8; q++) b.ink(TIMBER[4], M.grain, 0.12).box(-H, H, FL - 0.09, FL, -H + q * H / 4 + 0.015, -H + (q + 1) * H / 4 - 0.015, 63); for (const z of [-H + 0.2, H - 0.2]) b.ink(TIMBER[0], M.grain).box(-H, H, FL - 0.2, FL - 0.09, z - 0.12, z + 0.12, 63);
    /* rails on three sides, four ropes to a ring over one's head */
    for (const [ax, az, bx, bz] of [[-H, -H, -H, H], [H, -H, H, H], [-H, -H, H, -H]]) for (const y of [0.55, 1.0]) b.ink(TIMBER[1], M.grain).beam(ax * 0.97, FL + y, az * 0.97, bx * 0.97, FL + y, bz * 0.97, 0.05); for (const u of [-1, 1]) for (const v of [-1, 1]) b.ink(TIMBER[0], M.grain).box(u * H * 0.97 - 0.06, u * H * 0.97 + 0.06, FL - 0.1, FL + 1.1, v * H * 0.97 - 0.06, v * H * 0.97 + 0.06, 63).ink(0x8a7a5e, M.grain).beam(u * H * 0.95, FL + 1.1, v * H * 0.95, 0, FL + 3.4, 0, 0.03); b.ink(IRON, M.iron).box(-0.12, 0.12, FL + 3.3, FL + 3.6, -0.12, 0.12, 63);
    /* half its room is its load */
    const s = i ? 1 : -1; for (const [z, y] of [[-0.95, 0], [-0.2, 0], [-0.55, 0.62]]) b.ink(i ? TIMBER[1] : 0xa08a62, i ? M.board : M.hide, 0.05).drum(s * 0.95, FL + y, z, 0.33, 0.33, 0.62, 9);
    const c = { i, x, mesh: looseMesh(g, b, 'lift' + i) }; c.mesh.matrixAutoUpdate = false; const d = c.deck = new Deck('mark:harbour:lift:' + i, 'mark', { out: (px, pz) => Math.max(Math.abs(px), Math.abs(pz)) - H, reach: 6, low: FL });
    d.body.floor(0, 0, H, H, 0, FL); d.body.box(0, 0, H - 0.02, H - 0.02, 0, FL - 0.2, FL - 0.03); for (const q of [-1, 1]) d.body.box(q * H * 0.97, 0, 0.06, H, 0, FL, FL + 1.05); d.body.box(0, -H * 0.97, H, 0.06, 0, FL, FL + 1.05); d.body.box(s * 0.95, -0.55, 0.34, 0.75, 0, FL, FL + 0.95); d.lay();
    /* the rope, and the bar over the way on to it from the deck */
    const rope = loose(3); rope.ink(0x8a7a5e, M.grain).box(-0.04, 0.04, 0, 1, -0.04, 0.04, 15); c.rope = looseMesh(g, rope, 'liftrope'); { const [X, Z] = spot(x, LIFT.z); c.rope.position.set(X, 0, Z); }
    const bar = loose(4), w = H + 0.22; for (const y of [0.55, 1.0]) bar.ink(TIMBER[2], M.grain).beam(-w, y, 0, w, y, 0, 0.07); for (const u of [-0.9, 0, 0.9]) bar.beam(u, 0.5, 0, u, 1.05, 0, 0.05); c.bar = looseMesh(g, bar, 'liftbar'); { const [X, Z] = spot(x, HATCH[i][3] + 0.03); c.bar.position.set(X, TOP, Z); c.bar.rotation.y = WATER; c.gate = zone.box(X, Z, w, 0.08, WATER, TOP - 0.2, TOP + 1.15); }
    return c;
  });
  { const b = loose(8), n = 20, R = 2.15; for (const z of [-0.62, 0.62]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2; b.ink(TIMBER[0], M.grain, 0.06).beam(Math.cos(a) * R, Math.sin(a) * R, z, Math.cos(c) * R, Math.sin(c) * R, z, 0.06, 0.2); if (i % 4 === 0) b.beam(0, 0, z, Math.cos(a) * R, Math.sin(a) * R, z, 0.08); } for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 0.7) / n * Math.PI * 2, k = R - 0.12; b.ink(TIMBER[4], M.grain, 0.08).two(Math.cos(a) * k, Math.sin(a) * k, -0.6, Math.cos(a) * k, Math.sin(a) * k, 0.6, Math.cos(c) * k, Math.sin(c) * k, 0.6, Math.cos(c) * k, Math.sin(c) * k, -0.6); } b.beam(0, 0, -1.05, 0, 0, 1.05, 0.2); st.wheel = looseMesh(g, b, 'liftwheel'); const w = world(HUB.x, HUB.y, HUB.z); st.wheel.position.set(w.x, w.y, w.z); st.wheel.rotation.order = 'YXZ'; }
  put(true);
}
const share = (t) => { const { go, wait } = RUN, u = t % (2 * (go + wait)); return u < wait ? 0 : u < wait + go ? smooth(0, 1, (u - wait) / go) : u < 2 * wait + go ? 1 : 1 - smooth(0, 1, (u - 2 * wait - go) / go); };
function put(jump) {
  const k = share(st.t); st.k = k; for (const c of st.cars) { const q = c.i ? 1 - k : k, y = lerp(LIFT.y0, LIFT.y1 - FL, q), [X, Z] = at(c.x, LIFT.z), up = q > 0.985; c.y = y; c.deck.set(X, y, Z, WATER, 0, 0, jump); c.mesh.matrix.copy(c.deck.m); c.mesh.matrixWorldNeedsUpdate = true; c.rope.position.y = y + FL + 3.5; c.rope.scale.y = Math.max(0.05, HEAD + 0.2 - y - FL - 3.5); const o = c.open = Math.max(0, Math.min(1, (c.open || 0) + (up ? 0.04 : -1))); c.bar.position.y = TOP + (up ? 2.1 * o : 0); c.gate.y1 = up ? TOP - 0.19 : TOP + 1.15; }
  st.wheel.rotation.set(0, WATER, k * 58);
}
const _l = [0, 0];
/* one who stands where a plank is coming down, or leans out under one coming up, stops them both */
function fouled(p) {
  const [ox, oz] = at(0, 0), C = Math.cos(WATER), N = Math.sin(WATER), dx = p.pos.x - ox, dz = p.pos.z - oz; _l[0] = dx * C - dz * N; _l[1] = dx * N + dz * C; if (Math.abs(_l[1] - LIFT.z) > H + 0.45) return false;
  for (const c of st.cars) { if (Math.abs(_l[0] - c.x) > H + 0.45 || (p.deck === c.deck && p.deckK > 0.5)) continue; if (p.pos.y < c.y + FL - 0.1 && p.pos.y > QY - 1) return c.y > LIFT.y0 + 0.02 && c.y - p.pos.y < 4; } return false;
}
export function lifts(dt, p) {
  if (!st.cars.length) return; const [x, z] = at(HUB.x, LIFT.z), d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d > 240) return; const stop = fouled(p); st.halt = stop ? 0.8 : Math.max(0, st.halt - dt); if (!st.halt) st.t += dt; put(false); if (d < 60) for (const c of st.cars) c.deck.step(dt);
}
/* for a link and for a check: the first plank at the quay (0) or at the deck (1), just come */
export const set = (up) => { st.t = up ? RUN.wait + RUN.go : 0; put(true); };
export const state = st;
void THREE;
