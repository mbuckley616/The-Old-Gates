/* global THREE */
/* The goods hoists of the great stair (Session 4024): between the stair and the river, up the flight behind each of the two mill wheels, two sledges on timber rails share one rope over a drum the wheel turns, so
   that as one goes up the other comes down. Whoever stands on one is carried (world/deck.js). They wait at each end, and they stop for anybody who is on the rails: nobody is ever caught by one.
   Where they stand is worked out from a clock of their own, kept nowhere. The frame is mark-street-draw.js's */
import { G } from '../game/ctx.js';
import { smooth } from '../core/util.js';
import { Deck } from './deck.js';
import { kitMaterial, Pen } from './mark-kit-mat.js';
import { M, SNOW, TIMBER, STONE, IRON, WATER, at, deck, edge, lerp, pick } from './mark-street-draw.js';

export const RUN = { go: 26, wait: 7 }, HX = 0.88, HZ = 1.35, FL = 0.34;
/* a hoist goes from terrace k up to k + 1; its two tracks; how far from the edge its sledge stands at the bottom and at the top */
export const HOISTS = [{ k: 2, wheel: 3 }, { k: 4, wheel: 5 }].map((h) => ({ ...h, xs: [-13.25, -11.2], z0: edge(h.k) - 12.6, z1: edge(h.k + 1) + 2.0, y0: deck(h.k), y1: deck(h.k + 1), t: 0, halt: 0 }));
/* the slope the rails lie on: a sledge's floor is level, its uphill end a foot over the rails and its downhill end on tall legs, so that it is a step up from the ground at the bottom and flush at the top */
const rail = (h) => ({ za: h.z0 - HZ, zb: h.z1 - HZ });

export function hoistSeat(S, h) {
  const { b, t, K, r } = S, { xs, y0, y1 } = h, { za, zb } = rail(h), Y = (z) => lerp(y0, y1, (za - z) / (za - zb)), X0 = xs[0] - 1.15, X1 = xs[1] + 1.15, n = 11;
  /* the bed: planked over, on trestles, open under for the snow to blow through */
  for (let i = 0; i < 24; i++) { const a = lerp(za, zb, i / 24), c = lerp(za, zb, (i + 1) / 24) + 0.05; b.ink(TIMBER[i % 3 ? 1 : 4], M.grain, 0.1).quad(X0, Y(a), a, X1, Y(a), a, X1, Y(c), c, X0, Y(c), c).ink(TIMBER[0], M.grain).quad(X1, Y(a) - 0.16, a, X0, Y(a) - 0.16, a, X0, Y(c) - 0.16, c, X1, Y(c) - 0.16, c, 0.6, 0.6).quad(X0, Y(a) - 0.16, a, X1, Y(a) - 0.16, a, X1, Y(a), a, X0, Y(a), a); }
  for (const x of xs) for (const q of [-0.62, 0.62]) b.ink(IRON, M.iron).beam(x + q, Y(za) + 0.07, za, x + q, Y(zb) + 0.07, zb, 0.06); for (const x of [X0, X1]) b.ink(TIMBER[0], M.grain).beam(x, Y(za) - 0.1, za, x, Y(zb) - 0.1, zb, 0.15);
  for (let i = 1; i < n; i++) { const z = lerp(za, zb, i / n), y = Y(z) - 0.2; for (const x of [X0 + 0.15, X1 - 0.15]) { b.ink(TIMBER[0], M.grain).box(x - 0.14, x + 0.14, y0 - 0.1, y, z - 0.14, z + 0.14, 15); K.hard(x - 0.14, x + 0.14, y0 - 0.2, y, z - 0.14, z + 0.14); } if (i > 2) b.beam(X0 + 0.15, y0 + 0.2, z, X1 - 0.15, y - 0.3, z, 0.07).beam(X1 - 0.15, y0 + 0.2, z, X0 + 0.15, y - 0.3, z, 0.07); }
  K.hold(X0, X1, zb, za, (x, z) => Y(z) + 0.02); /* a level board from the head of the slope to the paving */ b.ink(TIMBER[4], M.grain, 0.05).box(X0, X1, y1 - 0.16, y1, edge(h.k + 1) - 0.1, zb, 63); K.hold(X0, X1, edge(h.k + 1) - 0.1, zb, y1 + 0.02); K.hard(X0, X1, y0 - 0.2, y0 + 3, zb, lerp(za, zb, 0.36)); K.hard(X0, X1, y0 + 3, y0 + 9, zb, lerp(za, zb, 0.68));
  /* a rail outside the outer track, and one between the bed and the stair's wall is the wall itself */
  for (let i = 0; i <= 8; i++) { const z = lerp(za - 0.4, zb, i / 8), y = Y(z); b.ink(TIMBER[0], M.grain).box(X0 - 0.12, X0 + 0.04, y - 0.4, y + 1.12, z - 0.08, z + 0.08, 63); if (i < 8) { const z1 = lerp(za - 0.4, zb, (i + 1) / 8), yy = Y(z1); b.ink(TIMBER[1], M.grain).beam(X0 - 0.04, y + 1.08, z, X0 - 0.04, yy + 1.08, z1, 0.06).ink(SNOW, M.snow, 0).beam(X0 - 0.04, y + 1.17, z, X0 - 0.04, yy + 1.17, z1, 0.045); K.hard(X0 - 0.12, X0 + 0.02, Math.min(y, yy) - 0.4, Math.max(y, yy) + 1.0, z1, z); } }
  /* the drum at the head, under a little roof, a walk of two metres clear before it */
  const zd = zb - 4.6, xm = (xs[0] + xs[1]) / 2; b.ink(TIMBER[0], M.grain); for (const x of [X0 + 0.1, X1 - 0.1]) { b.box(x - 0.16, x + 0.16, y1, y1 + 2.9, zd - 0.16, zd + 0.16, 63); K.hard(x - 0.16, x + 0.16, y1, y1 + 2.9, zd - 0.16, zd + 0.16); } b.beam(X0 - 0.4, y1 + 2.9, zd, X1 + 0.4, y1 + 2.9, zd, 0.14); for (const s of [-1, 1]) { b.ink(0x3b4048, M.shingle); const a = [X0 - 0.5, y1 + 2.7, zd + s * 1.3], c = [X1 + 0.5, y1 + 2.7, zd + s * 1.3], d = [X1 + 0.5, y1 + 3.6, zd], e = [X0 - 0.5, y1 + 3.6, zd]; b.two(...a, ...c, ...d, ...e); b.ink(SNOW, M.snow, 0); const u = (p) => [p[0], p[1] + 0.16, p[2]]; s > 0 ? b.quad(...u(a), ...u(c), ...u(d), ...u(e)) : b.quad(...u(c), ...u(a), ...u(e), ...u(d)); }
  /* what waits to go up and what has come */
  void t; void r; void STONE; void xm; h.drum = { x: xm, y: y1 + 1.9, z: zd }; h.rope = { zb };
}
/* the sledges, the drum and the two ropes */
export function hoistRise(g, zone, h) {
  const mat = kitMaterial(), home = { x: 0, z: 0, a: 0, cs: 1, sn: 0, F: 0, seed: 41 + h.k }, mesh = (b, name) => { const m = new THREE.Mesh(b.geometry(), mat); m.name = 'mark:street:' + name; m.castShadow = m.receiveShadow = true; g.add(m); return m; }, slope = (h.y1 - h.y0) / (h.z0 - h.z1);
  h.cars = h.xs.map((x, i) => {
    const b = new Pen(false, 1 << 11); b.home(home); b.frame(0, 0, 0); for (let q = 0; q < 6; q++) b.ink(TIMBER[4], M.grain, 0.1).box(-HX, HX, FL - 0.08, FL, -HZ + q * HZ / 3 + 0.02, -HZ + (q + 1) * HZ / 3 - 0.02, 63); const R = (z) => 0.13 - slope * (z + HZ); for (const q of [-0.62, 0.62]) { b.ink(TIMBER[0], M.grain).beam(q, R(HZ), HZ, q, R(-HZ), -HZ, 0.08).beam(q, FL - 0.14, HZ, q, FL - 0.14, -HZ, 0.07); for (const z of [HZ - 0.1, 0.4]) b.beam(q, R(z), z, q, FL - 0.14, z, 0.07); b.beam(q, R(HZ), HZ, q, FL - 0.14, 0.4, 0.05); } b.ink(TIMBER[0], M.grain).beam(-0.62, R(HZ) + 0.3, HZ - 0.1, 0.62, FL - 0.2, HZ - 0.1, 0.05);
    for (const q of [-1, 1]) { b.ink(TIMBER[0], M.grain); for (const z of [-HZ + 0.08, HZ - 0.08]) b.box(q * HX - 0.06, q * HX + 0.06, FL - 0.1, FL + 0.95, z - 0.06, z + 0.06, 63); b.beam(q * HX, FL + 0.9, -HZ + 0.08, q * HX, FL + 0.9, HZ - 0.08, 0.045).beam(q * HX, FL + 0.48, -HZ + 0.08, q * HX, FL + 0.48, HZ - 0.08, 0.035); }
    /* its load, against one side: barrels on the one, sacks and a cask of fish on the other; the other half is for whoever rides */
    const s = i ? 1 : -1; if (i) for (const z of [-0.85, -0.2]) b.ink(TIMBER[1], M.board).drum(s * 0.5, FL, z, 0.27, 0.32, 0.4, 9, false).drum(s * 0.5, FL + 0.4, z, 0.32, 0.27, 0.4, 9).ink(IRON, M.iron).drum(s * 0.5, FL + 0.16, z, 0.31, 0.31, 0.05, 9, false).drum(s * 0.5, FL + 0.6, z, 0.31, 0.31, 0.05, 9, false); else for (const [z, y] of [[-0.95, 0], [-0.35, 0], [-0.65, 0.36]]) b.ink(pick([0xa08a62, 0x8a7650], () => 0.3 + y), M.hide).drum(s * 0.5, FL + y, z, 0.3, 0.26, 0.3, 7, false).drum(s * 0.5, FL + y + 0.3, z, 0.26, 0.07, 0.12, 7);
    const c = { i, x, mesh: mesh(b, 'sledge') }; c.mesh.matrixAutoUpdate = false; const d = c.deck = new Deck(`mark:street:sledge:${h.k}:${i}`, 'mark', { out: (px, pz) => Math.max(Math.abs(px) - HX, Math.abs(pz) - HZ), reach: 6, low: FL });
    d.body.floor(0, 0, HX, HZ, 0, FL); d.body.box(0, 0, HX - 0.02, HZ - 0.02, 0, FL - 0.3, FL - 0.03); for (const q of [-1, 1]) d.body.box(q * HX, 0, 0.05, HZ - 0.02, 0, FL, FL + 0.95); d.body.box(s * 0.5, -0.55, 0.3, 0.65, 0, FL, FL + 0.75); d.lay(); return c;
  });
  { const b = new Pen(false, 1 << 10); b.home(home); b.frame(0, 0, 0); b.ink(TIMBER[4], M.board, 0.05); const w = (h.xs[1] - h.xs[0]) / 2 + 0.95, n = 10; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = (i + 1) / n * Math.PI * 2, R = 0.42; b.ink(i % 2 ? TIMBER[4] : 0x8a7a5e, M.grain).quad(-w, Math.sin(a) * R, Math.cos(a) * R, -w, Math.sin(c) * R, Math.cos(c) * R, w, Math.sin(c) * R, Math.cos(c) * R, w, Math.sin(a) * R, Math.cos(a) * R); } h.reel = mesh(b, 'drum'); const [x, z] = at(h.drum.x, h.drum.z); h.reel.position.set(x, h.drum.y, z); }
  h.lines = h.xs.map(() => { const b = new Pen(false, 1 << 7); b.home(home); b.frame(0, 0, 0); b.ink(0x8a7a5e, M.grain).box(-0.035, 0.035, -0.035, 0.035, 0, 1, 63); const m = mesh(b, 'rope'); m.castShadow = false; return m; });
  put(h, true);
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
/* where the first of the two is, 0 the bottom and 1 the top; the other is as far from the other end */
function share(t) { const { go, wait } = RUN, u = t % (2 * (go + wait)); return u < wait ? 0 : u < wait + go ? smooth(0, 1, (u - wait) / go) : u < 2 * wait + go ? 1 : 1 - smooth(0, 1, (u - 2 * wait - go) / go); }
function put(h, jump) {
  const k = share(h.t); h.k01 = k; for (const c of h.cars) { const q = c.i ? 1 - k : k, z = lerp(h.z0, h.z1, q), y = lerp(h.y0, h.y1, q) + 0.02, [X, Z] = at(c.x, z); c.y = y; c.z = z; c.deck.set(X, y, Z, WATER, 0, 0, jump); c.mesh.matrix.copy(c.deck.m); c.mesh.matrixWorldNeedsUpdate = true;
    const [ax, az] = at(c.x, z - HZ), [bx, bz] = at(h.drum.x + (c.i ? 1 : -1) * 0.9, h.drum.z + 0.42), L = h.lines[c.i]; _a.set(ax, y + FL + 0.1, az); _b.set(bx, h.drum.y, bz); L.position.copy(_a); L.lookAt(_b); L.scale.set(1, 1, _a.distanceTo(_b)); }
  h.reel.rotation.set(-k * (h.z0 - h.z1) / 0.42, WATER, 0, 'YXZ');
}
/* anybody on the rails who is not aboard stops them both */
const _l = [0, 0];
function fouled(h, p) {
  const C = Math.cos(WATER), N = Math.sin(WATER), [ox, oz] = at(0, 0), dx = p.pos.x - ox, dz = p.pos.z - oz; _l[0] = dx * C - dz * N; _l[1] = dx * N + dz * C; const x = _l[0], z = _l[1];
  if (h.cars.some((c) => p.deck === c.deck && p.deckK > 0.5)) return false; if (x < h.xs[0] - 1.25 || x > h.xs[1] + 1.2 || z > h.z0 + HZ + 0.7 || z < h.z1 - HZ - 0.4 || p.pos.y > h.y1 + 3 || p.pos.y < h.y0 - 1) return false; return true;
}
export function hoistTick(dt, p) {
  for (const h of HOISTS) { if (!h.cars) continue; const [x, z] = at(h.xs[0], (h.z0 + h.z1) / 2), d = Math.hypot(x - p.pos.x, z - p.pos.z); if (d > 260) continue; const stop = fouled(h, p); h.halt = stop ? 0.8 : Math.max(0, h.halt - dt); if (!h.halt) h.t += dt; h.moving = !h.halt && h.k01 > 0.002 && h.k01 < 0.998; put(h, false); if (d < 40) for (const c of h.cars) c.deck.step(dt); }
}
void G;
