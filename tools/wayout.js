/* The way out of a place, asked of its floors and walls and then walked (Session 3786). A cellar on the Coast had a stair nobody could climb, and no
   check had caught it: `links` stands a body at a door and never goes further, and `solid.mjs` asks whether a thing can be passed through, not whether
   it can be got off. This runs in the page: the `links` suite imports it for its own check, and any script may.
     survey(id)            everywhere a body can come to from the door by walking, falling or swimming, as the water stands at this hour; and of those
                           places the ones it could not come back from (`stuck`) and the ones only a jump or a fall gets it out of (`leap`), in lumps,
                           each with its size in cells a quarter of a metre wide and a point in it
     await walk(S, from)   the player is set down at `from`, a place of the survey S, and walked to the door with the keys: `short` is 0 if they got there */
import { G } from '../src/game/ctx.js';
import { Zones } from '../src/world/collide.js';

const _q = { x: 0, z: 0 }, C = 0.25, R = 0.35, H = 1.8, STEP = 0.62;
/* where a body whose feet are at y comes to stand if it moves to x, z: null for a wall. It slides as a body slides, up to most of a cell */
function stand(Z, x, z, y, clear) {
  const q = { x, z }; if (!clear) { Z.resolve(q, R, y, H); if (Math.abs(q.x - x) > 0.22 || Math.abs(q.z - z) > 0.22) return null; const x1 = q.x, z1 = q.z; Z.resolve(q, R, y, H); if (Math.hypot(q.x - x1, q.z - z1) > 0.05) return null; }
  if (Z.solid !== undefined && Z.ground(q.x, q.z) >= Z.solid) return null;
  let g = Z.groundAt(q.x, q.z, y); if (Z.water) { const w = Z.water(q.x, q.z); if (g < w - 1.25) g = w - 1.25; } if (g > y + 0.66 || g < y - 60) return null;
  return { x: q.x, z: q.z, y: g };
}
/* one step of the net, taken as a body takes it: a hand's breadth at a time, since a steep stair's solid is over the knees half a metre on */
function step(Z, a, x, z) {
  /* (nothing touched where it ends, and the floor there level with this one: nothing thinner than a body can stand between) */
  _q.x = x; _q.z = z; if (!Z.resolve(_q, R, a.y, H)) { const o = stand(Z, x, z, a.y, true); if (o && Math.abs(o.y - a.y) < 0.3) return o; }
  let n = a; for (let k = 1; k < 5; k++) { const dx = x - n.x, dz = z - n.z, d = Math.hypot(dx, dz), l = Math.min(d, 0.1), m = d < 1e-4 ? n : stand(Z, n.x + dx / d * l, n.z + dz / d * l, n.y); if (!m || Math.hypot(m.x - n.x, m.z - n.z) > 0.16) return null; n = m; if (n.y < a.y - 0.6) break; } return Math.hypot(x - n.x, z - n.z) < 0.2 || n.y < a.y - 0.6 ? n : null;
}
export function survey(id, { most = 250000, at = null } = {}) {
  const Z = Zones[id], M = G.rooms[id], s = at || M.stand, nodes = new Map(), list = [], key = (i, j, y) => i + ',' + j + ',' + Math.round(y * 3);
  const put = (i, j, n) => { const k = key(i, j, n.y); let o = nodes.get(k); if (!o) { o = nodes.get(key(i, j, n.y + 0.1)) || nodes.get(key(i, j, n.y - 0.1)); if (o && Math.abs(o.y - n.y) > 0.3) o = null; } if (!o) { o = { ...n, i, j, back: [], to: null, d: 1e9 }; nodes.set(k, o); list.push(o); } return o; };
  const first = stand(Z, s[0], s[1], (s[3] || 0) + 0.1) || { x: s[0], z: s[1], y: s[3] || 0 }, door = put(Math.round(s[0] / C), Math.round(s[1] / C), first);
  for (let h = 0; h < list.length && list.length < most; h++) { const a = list[h]; a.edge = 0; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { if (!u && !v) continue; let i = a.i + u, j = a.j + v; const n = step(Z, a, i * C, j * C); if (!n) { a.edge++; continue; } if (n.y < a.y - 0.6) a.edge++; i = Math.round(n.x / C); j = Math.round(n.z / C); const o = put(i, j, n); if (o === a) continue; o.back.push(a); if (o.from === undefined) o.from = a; } }
  /* and back from the door along the same steps, the least way first: a step by an edge or a wall is dearer, so that the way keeps to the middle of a stair */
  const Q = []; const push = (n) => { const d = n.d; (Q[d] || (Q[d] = [])).push(n); }, run = () => { for (let d = 0; d < Q.length; d++) for (let h = 0; Q[d] && h < Q[d].length; h++) { const b = Q[d][h]; if (b.d !== d) continue; for (const a of b.back) { const c = d + 2 + (b.edge || 0) + (b.y < a.y - 0.6 ? 20000 : 0); if (c < a.d) { a.d = c; a.to = b; push(a); } } } Q.length = 0; };
  for (const n of list) if (Math.hypot(n.x - door.x, n.z - door.z) < 0.55 && Math.abs(n.y - door.y) < 0.4) { n.d = 0; n.to = door; push(n); } run(); let hops = 0;
  /* whoever cannot walk out may be able to jump: a metre up, onto what is within a metre; and never out of deep water */
  for (let again = true; again;) { again = false; for (const n of list) { if (n.d < 1e8 || (Z.water && Z.water(n.x, n.z) - n.y > 0.6)) continue; let best = null; for (let k = 0; k < 16; k++) { const w = k * Math.PI / 8; for (const r of [0.45, 0.75, 1.05]) { const x = n.x + Math.cos(w) * r, z = n.z + Math.sin(w) * r, q = stand(Z, x, z, n.y + 0.45); if (!q) continue; for (const y of [q.y, q.y + 0.1, q.y - 0.1]) { const o = nodes.get(key(Math.round(q.x / C), Math.round(q.z / C), y)); if (o && o.d < 1e8 && Math.abs(o.y - q.y) < 0.3 && (!best || o.d < best.d)) best = o; } } } if (best) { n.d = best.d + 20000; n.to = best; n.hop = true; hops++; push(n); again = true; } } if (again) run(); }
  /* what cannot be got out of at all, and what only a jump or a fall gets one out of, in lumps, the biggest first */
  const lumps = (is) => { const at = new Map(), out = [], seen = new Set(); for (const n of list) if (is(n)) { const k = n.i + ',' + n.j; if (at.has(k)) at.get(k).push(n); else at.set(k, [n]); }
    for (const [, A] of at) for (const n of A) { if (seen.has(n)) continue; const L = [n]; seen.add(n); for (let h = 0; h < L.length; h++) for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const o of at.get((L[h].i + u) + ',' + (L[h].j + v)) || []) if (!seen.has(o) && Math.abs(o.y - L[h].y) < 0.7) { seen.add(o); L.push(o); } const m = L[L.length >> 1]; out.push({ n: L.length, wet: !!Z.water && Z.water(m.x, m.z) - m.y > 0.6, x: +m.x.toFixed(2), y: +m.y.toFixed(2), z: +m.z.toFixed(2) }); }
    return out.sort((p, q) => q.n - p.n); };
  /* the farthest from the door on each level, two metres to a level */
  const far = new Map(); for (const n of list) if (n.d < 1e8) { const k = Math.round(n.y / 2), o = far.get(k); if (!o || o.d < n.d) far.set(k, n); }
  return { cells: list.length, list, nodes, hops, whole: list.length < most, stuck: lumps((n) => n.d > 1e8), leap: lumps((n) => n.d >= 20000 && n.d < 1e8), door, far: [...far.values()].sort((a, b) => b.d - a.d) };
}
/* the way is asked again at every step from wherever the body has come to, so one who slips off a stair's side goes on from where they landed */
export async function walk(S, from, { secs = 240, dt = 1 / 30, keep = null } = {}) {
  const p = G.player, end = S.door, near = () => { const i = Math.round(p.pos.x / C), j = Math.round(p.pos.z / C); let b = null, bd = 9; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let k = -2; k < 3; k++) { const o = S.nodes.get((i + u) + ',' + (j + v) + ',' + (Math.round(p.pos.y * 3) + k)); if (!o || o.d > 1e8 || Math.abs(o.y - p.pos.y) > 0.45) continue; const d = Math.hypot(o.x - p.pos.x, o.z - p.pos.z) + Math.abs(o.y - p.pos.y) * 0.5; if (d < bd) { bd = d; b = o; } } return b; };
  p.vel.set(0, 0, 0); p.pos.set(from.x, from.y, from.z); p.grounded = true; let at = from, best = 1e9, since = 0, i = 0; const free = () => { G.hold('forward', false); p.walk = false; };
  for (; i < secs / dt; i++) {
    if (keep) keep(); { const q = near(); if (q && (q.d <= at.d || Math.hypot(at.x - p.pos.x, at.z - p.pos.z) > 0.6 || Math.abs(at.y - p.pos.y) > 0.7)) at = q; else if (at.to && Math.hypot(at.to.x - p.pos.x, at.to.z - p.pos.z) < 0.12) at = at.to; } if (at.d === 0 || (Math.hypot(end.x - p.pos.x, end.z - p.pos.z) < 0.6 && Math.abs(end.y - p.pos.y) < 0.8)) { free(); return { short: 0, secs: +(i * dt).toFixed(1) }; }
    const n = at.to, t = !at.hop && !n.hop && n.to && Math.abs(n.to.y - at.y) < 0.3 && !n.edge ? n.to : n; G.cam.yaw = Math.atan2(-(t.x - p.pos.x), -(t.z - p.pos.z)); G.hold('forward', true); p.walk = !at.hop && n.y > at.y - 0.6; if (at.hop && p.grounded) G.tap('jump'); G.step(dt); if (i % 60 === 59) await 0;
    if (at.d < best) { best = at.d; since = i; } else if ((i - since) * dt > 6) break;
  }
  free(); return { short: best, at: [p.pos.x, p.pos.y, p.pos.z].map((v) => +v.toFixed(2)), node: [at.x, at.y, at.z].map((v) => +v.toFixed(2)), next: [at.to.x, at.to.y, at.to.z].map((v) => +v.toFixed(2)) };
}
