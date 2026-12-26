/* global THREE */
/* The Vault of the Tide: what is touched in it (Session 3619). The three bells, the two gates that open from one side, and the lamps
   over the water. A bell is struck by a blade, a bow, a staff, a wand, or a hand on it (`E`), and moves the water if it is still. */
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { T, plates } from './ironhaven-vault-plan.js';
import { ID, ringTide, moving, isIn } from './ironhaven-vault-tide.js';
import { PIECES, gone } from './ironhaven-vault-parts.js';
import { mesher, meshOf, VAULT_U, PALE2, DARK, BRONZE } from './ironhaven-vault-stone.js';
import { SURF } from './kit.js';

const V3 = THREE.Vector3, PI = Math.PI, _a = new V3(), _b = new V3();
export const bells = [], gates = [];
const heard = (name, at, vol, pitch) => { if (G.sound) G.sound.play(name, at ? { at, vol, pitch } : { vol, pitch }); };

/* every blow on a bell comes here, by its id. It sounds; and if the water is still, it goes or it comes */
export function ring(id) {
  const b = bells.find((q) => q.id === id); if (!b || G.t - b.last < 0.5) return false; b.last = G.t; b.swing = 1; for (const p of PIECES) if (p.struck) p.struck(b.row);
  if (moving()) { heard('vault_dull', b.at, 1, b.row.pitch < 0.8 ? 0.6 : 1); return false; }   /* it goes on to its end: a dull note says so */
  ringTide(); b.rung = G.t; heard(b.row.pitch < 0.8 ? 'vault_bell_great' : 'vault_bell', null, 1, b.row.pitch < 0.8 ? 1 : b.row.pitch); VAULT_U.uRing.value = 1; G.cam.shake(b.row.pitch < 0.8 ? 0.4 : 0.15);
  for (const p of PIECES) if (p.strikes) p.strikes(b.row, isIn()); return true;
}
/* a round of bronze at the back of a high recess (the plan's `plates`): the one within reach of a place, or none; and a hand or a blade on it */
export const plateBy = (p) => { for (const q of plates()) if (Math.abs(p.y - q.y) < 0.8 && Math.abs((p.x - q.x) * Math.cos(q.a) + (p.z - q.z) * Math.sin(q.a)) < q.hw && Math.hypot(p.x - q.x, p.z - q.z) < q.hw + 1.4 && Math.hypot(p.x, p.z) > T.R - 0.4) return q; return null; };
let rung = -9;
export function plate(q) { if (!q || G.t - rung < 0.5) return false; rung = G.t; const at = { x: q.bx, y: q.y + 1.5, z: q.bz }; if (moving()) { heard('vault_dull', at, 1, 1.4); return false; } ringTide(); heard('vault_bell', at, 0.8, 1.5); return true; }
/* did a line from a to b pass the bronze? */
const meets = (b, p, q, fat) => { const l = Math.max(1, Math.ceil(p.distanceTo(q) / 0.15)); for (let i = 0; i <= l; i++) { const k = i / l, x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k, z = p.z + (q.z - p.z) * k, r = b.row.r + fat; if (Math.abs(y - b.at.y) < b.row.r * 1.2 + fat && (x - b.at.x) ** 2 + (z - b.at.z) ** 2 < r * r) return true; } return false; };
/* a blow of yours, asked by `sweep` (game/combat.js) each frame it may land: the blade where there is one, else what stands before you */
export function blow(att, act) {
  if (act.belled || !act.def) return; const has = !act.def.reach && att.anim && att.anim.blade && att.anim.blade(_a, _b); if (!has) { _a.set(att.pos.x, att.pos.y + 1.2, att.pos.z); _b.set(att.pos.x + att.fx * 1.6, att.pos.y + 1.4, att.pos.z + att.fz * 1.6); }
  for (const b of bells) if (meets(b, _a, _b, 0.3)) { act.belled = true; ring(b.id); return; }
  const q = plateBy(att.pos); if (q && Math.hypot(att.pos.x + att.fx * 1.2 - q.bx, att.pos.z + att.fz * 1.2 - q.bz) < 1.6) { act.belled = true; plate(q); }
}
/* and whatever you have in the air (game/shots.js). The bronze is solid, so what struck it stops there */
export function shot(s) { if (s.att.team !== 'player' || s.belled) return; for (const b of bells) if (meets(b, s.p, s.p, 0.22)) { s.belled = true; ring(b.id); return; } }

/* a bell in its frame: two posts and a beam of stone, the bronze hung between them on a swing of its own */
export function buildBells(k) {
  bells.length = 0; const rows = T.bells.map((r) => { const own = PIECES.flatMap((p) => p.bells || []).find((q) => q.id === r.id); return own ? { ...r, ...own } : r; }); for (const q of PIECES.flatMap((p) => p.bells || [])) if (!rows.some((r) => r.id === q.id)) rows.push({ hang: 2, r: 0.6, pitch: 1, ...q });
  const spots = [];
  for (const r of rows) {
    const yaw = r.id === 'well' ? PI / 2 : 0, w = r.r * 1.75, top = r.y + r.hang + r.r * 0.95, own = r.mesh, h = new THREE.Group(); h.position.set(r.x, top, r.z); h.rotation.y = yaw; k.group.add(h); let hung = own;
    if (!own) {
      const M = mesher(20), c = Math.cos(yaw), s = Math.sin(yaw); M.ink(PALE2, 0, 0.05); for (const e of [-1, 1]) { const x = r.x + c * e * w, z = r.z - s * e * w; M.box(x, (r.y + top + 0.4) / 2, z, 0.2, (top + 0.4 - r.y) / 2, 0.24, yaw); M.box(x, r.y + 0.18, z, 0.34, 0.18, 0.4, yaw); k.zone.box(x, z, 0.26, 0.32, yaw, r.y - 1, top + 0.4); } M.box(r.x, top + 0.55, r.z, w + 0.5, 0.2, 0.3, yaw); k.zone.box(r.x, r.z, w + 0.5, 0.3, yaw, top + 0.35, top + 0.75);
      k.group.add(meshOf(M, 'bell:' + r.id, { cast: true }));
      const B = mesher(21), R = r.r, prof = [[1.1, -1.95], [1.0, -1.8], [0.8, -1.35], [0.68, -0.8], [0.6, -0.4], [0.38, -0.14], [0.0, -0.08]]; for (let i = 0; i < prof.length - 1; i++) { const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; B.ink(i === 0 ? 0x9fc4a4 : i === 2 ? 0x3d7060 : BRONZE, SURF.plain, 0.06); B.drum(0, y0 * R, 0, r0 * R, r1 * R, (y1 - y0) * R, 20, false, 0.85); } B.ink(0x2a4038, 0, 0.05); B.drum(0, -2.12 * R, 0, 0.16 * R, 0.16 * R, 0.4 * R, 8); B.drum(0, -1.8 * R, 0, 0.05 * R, 0.05 * R, 1.6 * R, 6, false); B.box(0, 0.08, 0, 0.09 * R + 0.03, 0.22, 0.12); hung = B.mesh('vault:bronze:' + r.id);
      hung.matrixAutoUpdate = true;
    }
    h.add(hung); const at = { x: r.x, y: top - r.r * 1.1, z: r.z }; if (r.solid !== false) k.zone.circle(r.x, r.z, r.r * 0.82, top - r.r * 1.95, top);
    bells.push({ id: r.id, row: r, at, hung, group: h, swing: 0, last: -9, rung: -99, ph: 0 });
    spots.push({ id: 'vault:bell:' + r.id, x: r.x, z: r.z, y: r.y, r: r.r + 2.3, label: 'Strike the bell', door: true, act: () => { ring(r.id); } });
  }
  /* one spot for all the rounds: it is wherever the one beside you is */
  spots.push({ id: 'vault:plate', x: 0, z: 0, y: -99, r: 0, label: 'Strike the bronze', door: true, when() { const q = plateBy(G.player.pos); if (q) { this.x = q.x; this.z = q.z; this.y = q.y; this.r = q.hw + 1.4; } return !!q; }, act: () => { plate(plateBy(G.player.pos)); } });
  return spots;
}
/* the two gates: a slab in a frame that goes up when its bar is lifted, from the side the bar is on, and stays up (a flag of the world's) */
const open = (g) => !!flag('vault_gate:' + g.id);
export function buildGates(k) {
  gates.length = 0; if (gone('gates')) return []; const spots = [];
  for (const g of T.gates) {
    const h = g.w / 2, X = g.along === 'x', M = mesher(30), box = (u, y, d, hu, hy, hd) => M.box(g.x + (X ? u : d), y, g.z + (X ? d : u), X ? hu : hd, hy, X ? hd : hu);
    M.ink(PALE2, 0, 0.05); for (const s of [-1, 1]) { box(s * (h + 0.05), g.y + 1.6, 0, 0.22, 1.6, 0.34); k.zone.box(g.x + (X ? s * (h + 0.05) : 0), g.z + (X ? 0 : s * (h + 0.05)), X ? 0.22 : 0.34, X ? 0.34 : 0.22, 0, g.y - 1, g.y + 3.6); } box(0, g.y + 3.4, 0, h + 0.27, 0.22, 0.36); k.group.add(meshOf(M, 'gate:' + g.id, { cast: true }));
    const D = mesher(31), dbox = (u, y, d, hu, hy, hd) => D.box(X ? u : d, y, X ? d : u, X ? hu : hd, hy, X ? hd : hu); D.ink(BRONZE, 0, 0.06); const n = 7; for (let i = 0; i < n; i++) dbox(-h + 0.2 + (g.w - 0.4) * i / (n - 1), 1.5, 0, 0.07, 1.5, 0.07); for (const y of [0.3, 1.5, 2.7]) dbox(0, y, 0, h - 0.16, 0.09, 0.05); D.ink(DARK, SURF.wood, 0.08); dbox(0, 1.1, (X ? g.from[1] : g.from[0]) * 0.2, h - 0.1, 0.12, 0.09);
    const m = D.mesh('vault:gate:' + g.id); m.matrixAutoUpdate = true; m.position.set(g.x, g.y, g.z); k.group.add(m); const wall = k.zone.box(g.x, g.z, X ? h : 0.14, X ? 0.14 : h, 0, g.y - 1, g.y + 3.2); wall.soft = false;
    const q = { g, m, wall, k: open(g) ? 1 : 0 }; gates.push(q); wall.dead = open(g);
    const side = (p) => (p.pos.x - g.x) * g.from[0] + (p.pos.z - g.z) * g.from[1] > 0;
    spots.push({ id: 'vault:bar:' + g.id, x: g.x, z: g.z, y: g.y, r: 2.9, label: 'Lift the bar', door: true, when: () => !open(g) && side(G.player), act: () => { setFlag('vault_gate:' + g.id); say('vault_bar', G.player.pos); G.emit('save'); } });
    spots.push({ id: 'vault:barred:' + g.id, x: g.x, z: g.z, y: g.y, r: 2.4, label: 'Try the gate', when: () => !open(g) && !side(G.player), act: () => { say('deny'); G.emit('note', 'It is barred from the other side.'); } });
  }
  return spots;
}
/* small warm lamps on the way, above the water. Below it they are out */
const LAMPS = [[-3.4, -152, 106], [3.4, -113, 86], [-3.4, -88, null], [3.2, -69, 60], [-8.6, -62.8, 60], [7.5, -56.1, 60], [1.7, -63.6, 74], [-9.2, -56.2, 74], [-17.4, 62.4, 60], [1.6, 62.6, 60], [-17.6, 54.4, 74], [1.7, 60, 74], [-16.4, 76, 60], [-10.6, 90, 60]];
export function buildLamps(k, wayY) {
  if (gone('lamps')) return []; const M = mesher(40), E = mesher(41), out = [];
  for (const [x, z, y0] of LAMPS) { const y = y0 === null ? wayY(z) : y0; M.ink(DARK, 0, 0.05); M.box(x, y + 0.1, z, 0.2, 0.1, 0.2); M.box(x, y + 0.75, z, 0.05, 0.65, 0.05); M.box(x, y + 1.42, z, 0.17, 0.03, 0.17); M.box(x, y + 1.86, z, 0.19, 0.04, 0.19); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.box(x + i * 0.14, y + 1.64, z + j * 0.14, 0.02, 0.2, 0.02); E.ink(0xffb860, SURF.ember, 0); E.box(x, y + 1.62, z, 0.09, 0.15, 0.09); k.zone.box(x, z, 0.2, 0.2, 0, y - 0.5, y + 1.9); out.push({ x, y: y + 1.65, z, glow: true, r: 0.05, reach: 12, color: [1.0, 0.62, 0.3] }); }
  k.group.add(meshOf(M, 'lamps')); k.group.add(E.mesh('vault:flames')); return out;
}
export function moveThings(dt) {
  for (const b of bells) { b.swing = Math.max(0, b.swing - dt / 7); b.ph += dt * (b.row.r > 1 ? 2.1 : 3.4); b.hung.rotation.x = Math.sin(b.ph) * 0.34 * b.swing * b.swing; if (b.swing > 0.98) b.ph = 0; }
  for (const q of gates) { const o = open(q.g); q.wall.dead = o; if ((o ? 1 : 0) !== q.k) q.k = o ? Math.min(1, q.k + dt / 1.6) : 0; q.m.position.y = q.g.y + 2.55 * q.k * q.k * (3 - 2 * q.k); }
}
export { ID };
