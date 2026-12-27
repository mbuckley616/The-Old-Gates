/* What Portclare's houses, shops and inn share inside (Session 3730): two floors and a pitched roof with a stair up one wall
   (`house`), a hearth with a fire in it, beds, a shop's counter, a dust sheet. All in the room's own metres, the front at +z */
import { SURF, W, P, G, say } from './coast-rooms-port-kit.js';
import { count, take, setFlag, S } from '../game/state.js';

/* walls, floors, roof and stair. `h` the upper floor's height, `eave` and `ridge` the roof's; `foot`, `head` where along z the stair begins
   and ends, `e` the wall it is on (-1 west, 1 east), `wide` its width; `win`, `winUp` the windows; `door` x of the front door; `flat`:
   one floor and a ceiling, no stair */
export function house(K, { X, Z, h, eave, ridge, e = -1, foot = 2.2, head = -2.2, wide = 0.95, win = {}, winUp = {}, door = 0, ink = P.blue, floor = 'boards', damp = 1.0, flat = false, sky = 1, lime = P.lime, n = 13 }) {
  K.shellOf(() => {
    K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y1: h, win, damp, ink: lime }); if (flat) { K.over(-X, X, -Z, Z, h); return; }
    K.walls({ x0: -X, x1: X, z0: -Z, z1: Z, y0: h, y1: eave, win: winUp, damp: 0, ink: lime }); for (const f of [1, -1]) { K.on(0, 0, 0); K.M.ink(lime, SURF.plaster, 0); K.T([-X, eave, -f * Z], [X, eave, -f * Z], [0, ridge, -f * Z], [0, 0, f]); } K.rafters(X, -Z, Z, eave, ridge, { gap: 1.2, sky, seed: 2 });
  });
  if (floor === 'boards') K.deckBoards(-X, X, -Z, Z, 0, 'z'); else K.flags(-X, X, -Z, Z, 0); K.side('s', Z).way(-door, Math.min(2.15, h - 0.4), 0.52, ink); K.on(0, 0, 0); if (flat) return;
  const a = e < 0 ? -X : X - wide, b = a + wide, inner = e < 0 ? b : a; for (const [x0, x1, z0, z1] of [e < 0 ? [b, X, -Z, Z] : [-X, a, -Z, Z], [a, b, -Z, head], [a, b, foot, Z]]) { K.deckBoards(x0, x1, z0, z1, h, 'x', 0.22); K.over(x0, x1, z0, z1, h - 0.05, { d: 0.16 }); K.on(0, 0, 0).deck(x0, x1, z0, z1, h, 0.22); }
  K.well(a, b, head, foot, h); K.on(0, 0, 0).flight(a + 0.02, b - 0.02, foot, head, 0, h, n, { ink: P.grey3, riser: P.grey2, string: P.grey2 }); const r = inner - e * 0.05, o = { gap: 0.5, ink: P.grey3, cap: P.grey2 }; K.rail([r, h, head + 0.1], [r, h, foot + 0.05], o); K.rail([r, h, foot + 0.05], [e < 0 ? -X + 0.06 : X - 0.06, h, foot + 0.05], o); K.on(0, 0, 0);
}
/* a hearth on a wall, burning small */
export function hearth(K, side, at, x, { hw = 0.95, top = 2.7, fire = true, r = 0.5 } = {}) { const y = K.side(side, at).chimney(x, hw, 0.5, top, hw * 0.62, 1.15, r, { fire }); if (fire) { K.lick(x, 0.2, 0.2, 0.5, 0.45); K.M.ink(W.iron2, SURF.plain, 0.03).drum(x + 0.05, 0.62, 0.25, 0.1, 0.17, 0.2, 9, false); K.strand([x + 0.05, 0.82, 0.25], [x + 0.05, 1.15, 0.25], 0.008); } return y; }
/* a bed: planks, a straw tick, what covers it; `box` boards round it */
export function cot(K, x, z, y, yaw, cover = P.blue, hx = 0.48) {
  K.on(0, 0, 0); return K.sub(x, y, z, yaw, () => { K.ink(P.grey2, SURF.wood, 0.08); for (const e of [-1, 1]) { K.b(e * hx - 0.04, e * hx + 0.04, 0, 0.95, -1.02, -0.94); K.b(e * hx - 0.04, e * hx + 0.04, 0, 0.6, 0.94, 1.02); K.b(e * hx - 0.03, e * hx + 0.03, 0.22, 0.4, -0.95, 0.95); } K.b(-hx, hx, 0.3, 0.85, -1.01, -0.95); K.b(-hx, hx, 0.22, 0.52, 0.95, 1.01); K.M.ink(P.sail, SURF.cloth, 0.04); K.b(-hx + 0.03, hx - 0.03, 0.34, 0.54, -0.94, 0.94, 0.9); K.b(-hx + 0.08, hx - 0.08, 0.54, 0.64, -0.9, -0.52, 0.95); K.M.ink(cover, SURF.cloth, 0.05); K.b(-hx - 0.03, hx + 0.03, 0.4, 0.58, -0.45, 0.93, 0.9); K.top(-hx, hx, 0.58, -0.98, 0.98); });
}
/* a counter with a plank top, along x of the frame it is called in */
export function counter(K, x0, x1, z, d = 0.6, h = 0.95) { const n = Math.max(2, Math.round((x1 - x0) / 0.24)); for (let i = 0; i < n; i++) { K.ink(i % 4 === 1 ? P.patch : P.grey2, SURF.wood, 0.1); const a = x0 + (x1 - x0) * i / n; K.b(a + 0.004, a + (x1 - x0) / n - 0.004, 0, h - 0.06, z - d / 2 + 0.05, z + d / 2 - 0.05); } K.ink(P.grey3, SURF.wood, 0.05); for (const [a, b] of [[z - d / 2 - 0.03, z], [z, z + d / 2 + 0.03]]) K.b(x0 - 0.05, x1 + 0.05, h - 0.06, h, a + 0.004, b - 0.004); K.top(x0 - 0.05, x1 + 0.05, h, z - d / 2 - 0.03, z + d / 2 + 0.03); return K; }
/* something under a dust sheet */
export function sheeted(K, x, z, y, hx, hz, h, yaw = 0, peak = 0) { K.on(0, 0, 0); return K.sub(x, y, z, yaw, () => { const n = 14, Pt = (i, q) => { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), k = Math.min(hx / Math.max(1e-3, Math.abs(c)), hz / Math.max(1e-3, Math.abs(s)), Math.hypot(hx, hz) * 0.93), f = q === 0 ? 1.12 + 0.07 * (i % 2) : q === 1 ? 1 : 0.75; return [c * k * f, q === 0 ? 0.02 : q === 1 ? h * 0.9 : h, s * k * f]; }; K.M.ink(P.salt, SURF.cloth, 0.04); for (let i = 0; i < n; i++) { const m = (i + 0.5) / n * 6.2832, nn = [Math.cos(m), 0.3, Math.sin(m)]; K.Q(Pt(i, 0), Pt(i + 1, 0), Pt(i + 1, 1), Pt(i, 1), nn); K.Q(Pt(i, 1), Pt(i + 1, 1), Pt(i + 1, 2), Pt(i, 2), [nn[0], 1.5, nn[2]]); K.T(Pt(i, 2), Pt(i + 1, 2), [0, h + peak, 0], [0, 1, 0]); } K.solid(-hx, hx, 0, h, -hz, hz); }); }
/* a street door that is locked until it is picked; the world remembers it */
export const locked = (id) => !S.w.flags['picked:' + id];
export function pick(id, tier) { G.Panels.open('lock', { id: 'door:' + id, tier, picks: count('lockpick'), snap() { take('lockpick'); }, done(ok) { if (ok) { setFlag('picked:' + id); say('iron_pawl', { x: G.player.pos.x, y: G.player.pos.y + 1, z: G.player.pos.z }); } G.emit('save'); } }); }
/* a second way out of a room, on to a roof: the four spots of a room that has one. `up`: { x, z, y, yaw } outside, `hatch`: [x, z, y] in the room */
export function twoWays(row, { up, hatch, out, back }) {
  const s = row.stand, d = row.door, h = row.pt(hatch[0], hatch[1]), n = row.name;
  return [
    { id: row.id + ':in', zone: 'coast', x: d.x, z: d.z, y: d.y, r: 1.9, label: 'Go in: ' + n, door: true, act: (q, play) => play.enterZone(row.id, { x: s[0], z: s[1], yaw: s[2], y: s[3], name: n }) },
    { id: row.id + ':out', zone: row.id, x: s[0], z: s[1], y: 0, r: 1.3, label: 'Go out to the street', door: true, act: (q, play) => play.enterZone('coast', { x: d.x, z: d.z, yaw: d.yaw, y: d.y, name: row.street }) },
    { id: row.id + ':roof', zone: row.id, x: h[0], z: h[1], y: hatch[2], r: 1.2, label: out, door: true, act: (q, play) => play.enterZone('coast', { x: up.x, z: up.z, yaw: up.yaw, y: up.y, name: row.street }) },
    { id: row.id + ':back', zone: 'coast', x: up.x, z: up.z, y: up.y, r: 1.2, label: back || 'Go in: ' + n, door: true, act: (q, play) => play.enterZone(row.id, { x: h[0], z: h[1], yaw: hatch[3] || 0, y: hatch[2], name: n }) },
  ];
}
