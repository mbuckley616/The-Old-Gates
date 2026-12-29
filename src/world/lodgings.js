/* global THREE */
/* The two rooms let in the towns outside Ironhaven (Session 3603; backlog 3.2, 5.4). Whose a room is, and what lies in its
   chest, is game/lodging.js's; this is what stands in the world of it, for a room that is not behind a door of its own zone:

     vale-room   the chamber on the upper landing of Ashenmoor's inn (world/build.js, `out.chamber`). Its bed is still anybody's
                 for a night at 5 gold, so its door is never locked: the CHEST is what is locked when the week is not paid
     wick-room   the snug of Hearthwick's inn (world/hearthwick.js). Its DOOR is locked when the week is not paid. The bed for one
                 night is out in the common room

   `lodge(g, zone, row)` stands the chest (hollow, its lid on a hinge, a heap in it while it holds anything), the pegs over it
   that show the best of what it holds (`ironhaven-rooms-loft-kept.js`), and the paper that lets the room; and answers the
   spots for them. Everything in a row is in the house's own frame. `Lodgings.tick` (game/play.js) moves lids and the door.
   THE DOOR never traps anybody: it opens for whoever is inside, paid or not, and it does not shut on one who stands in it */
import { G, say } from '../game/ctx.js';
import { Mesher, SURF } from './kit.js';
import { buildChest, HINGE } from './chests.js';
import { Kept } from './ironhaven-rooms-loft-kept.js';
import { earn, give } from '../game/state.js';
import { paid, lapsed, daysLine } from '../game/lodging.js';

const LETS = [], NEAR = 30;
/* what `buildChest` makes is lit as the open air is; indoors it takes the room's own light, as the walls round it do (`lit`, world/kit.js) */
function indoors(mesh, k) { const s = mesh.geometry.attributes.aSurf, c = mesh.geometry.attributes.color; for (let i = 0; i < s.count; i++) { s.setX(i, s.getX(i) + 16); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return mesh; }

/* `row`: { id, zone: its name, at: [x, y, z, yaw] the house's frame, y: the room's floor in it, chest: [x, z, turn] (its front is
   at -z before the turn), kind, pegs: { lay: [[x, y, z] …], wall: x, face: 1 or -1 the way that wall looks }, paper: [x, y, z, turn],
   door: null or { x, z0, z1, h, in: 1 or -1 the side the room is on, room: [x0, z0, x1, z1], leaf: Mesh }, bed: [x, z] } */
export function lodge(g, zone, row) {
  const { id, y } = row, root = new THREE.Group(), [hx, hy, hz, yaw] = row.at, c = Math.cos(yaw), s = Math.sin(yaw), W = (x, z) => [hx + x * c + z * s, hz - x * s + z * c];
  root.name = id; root.position.set(hx, hy, hz); root.rotation.y = yaw; g.add(root);
  const [cx, cz, turn] = row.chest, box = new THREE.Group(), [body, lid] = buildChest(row.kind); box.position.set(cx, y, cz); box.rotation.y = turn; lid.position.set(...HINGE); indoors(body, 0.8); indoors(lid, 0.8); box.add(body, lid); root.add(box);
  const H = new Mesher(41); for (let i = 0; i < 9; i++) H.ink([0x6a1816, 0x243a5c, 0x7a6040, 0x5a5a52, 0x8a7a5a][i % 5], SURF.cloth, 0.08).drum(-0.34 + (i % 5) * 0.17, 0.06, i < 5 ? -0.1 : 0.11, 0.1, 0.05, 0.1 + 0.05 * (i % 3), 7);
  const heap = indoors(H.mesh(id + ':heap'), 0.8); box.add(heap);
  /* the pegs, and the paper on its board */
  const M = new Mesher(43), P = row.pegs; M.lit = { x: P.wall, y: y + 1.4, z: P.lay[0][2], r: 3, base: 0.4, also: [{ x: row.paper[0], y: row.paper[1], z: row.paper[2], r: 2, base: 0.4 }] };
  M.at(0, 0, 0).ink(0x3e2c1c, SURF.wood, 0.06); const ys = P.lay.map((q) => q[1]), top = Math.max(...ys) + 0.1, low = Math.min(...ys) - 0.16, pz = P.lay[0][2];
  for (const e of [-0.42, 0.42]) { M.ink(0x3e2c1c, SURF.wood, 0.06).box(P.wall + P.face * 0.025, (top + low) / 2, pz + e, 0.025, (top - low) / 2, 0.05); for (const q of P.lay) M.ink(0x8a7038, SURF.plain, 0.02).box(P.wall + P.face * 0.12, q[1] - 0.05, pz + e, 0.08, 0.014, 0.014); }
  { const [px, py, pzz, t] = row.paper; M.at(px, py, pzz, t); M.ink(0x3e2c1c, SURF.wood, 0.05).box(0, 0, -0.02, 0.25, 0.32, 0.02); M.ink(0xe0d6bc, SURF.plain, 0.02).box(0, 0, -0.045, 0.17, 0.24, 0.004); M.ink(0x5a4c3a, SURF.plain, 0).box(0, 0.16, -0.051, 0.12, 0.014, 0.002); for (let i = 0; i < 5; i++) M.box(-0.02 + (i % 2) * 0.02, 0.09 - i * 0.045, -0.051, 0.1, 0.004, 0.002); M.ink(0x7a2018, SURF.plain, 0).box(0.09, -0.17, -0.052, 0.02, 0.02, 0.003);
    /* and the room's key by it, on its nail */
    M.ink(0xb08a34, SURF.plain, 0.03).box(0.31, 0.03, -0.02, 0.008, 0.075, 0.008).box(0.31, 0.11, -0.02, 0.026, 0.026, 0.006).box(0.33, -0.03, -0.02, 0.018, 0.012, 0.006); }
  root.add(M.mesh(id + ':pegs'));
  const kept = new Kept(root, id, { lay: P.lay, stand: P.stand || [], shields: [], post: null }, heap);
  const L = { id, zone: row.zone, root, lid, kept, open: 0, want: 0, asked: false, t: 0, x: 0, z: 0, door: null }; [L.x, L.z] = W(cx, cz); LETS.push(L);
  const rent = () => G.Panels.open('rent', { id }), spots = [], spot = (name, x, z, more) => { const q = W(x, z); spots.push({ id: id + ':' + name, x: q[0], z: q[1], y: hy + y, ...more }); };
  /* the chest. A room whose door is what is locked opens its chest to whoever has had it: one who is inside when the rent runs out may still take their things */
  const mine = () => paid(id) || (!!row.door && lapsed(id));
  spot('chest', cx - Math.sin(turn) * 0.75, cz - Math.cos(turn) * 0.75, { r: 1.25, label: '', when() { this.label = mine() ? 'Open your chest' : lapsed(id) ? 'Locked. The rent has run out' : 'Locked. It goes with the room, by the week'; return true; },
    act: (q, play) => {
      if (!mine()) { say('deny'); rent(); return; } if (L.asked) return; L.asked = true; L.want = 1; say('chest', G.player.pos);
      play.after(0.45, () => { L.asked = false; if (G.zone === L.zone && !G.player.dead && Math.hypot(G.player.pos.x - L.x, G.player.pos.z - L.z) < 3) G.Panels.open('store', { id }); else L.want = 0; });
    } });
  { const [px, , pzz, t] = row.paper; spot('board', px - Math.sin(t) * 0.7, pzz - Math.cos(t) * 0.7, { r: 1.15, trade: { only: true }, label: '', when() { this.label = paid(id) ? 'Your room: ' + daysLine(id) : lapsed(id) ? 'Your room: the rent has run out' : 'Rent this room by the week'; return true; }, act: rent }); }
  if (row.door) {
    const D = row.door, mid = (D.z0 + D.z1) / 2, at = W(D.x, mid), solid = zone.box(at[0], at[1], 0.07, (D.z1 - D.z0) / 2, yaw, hy + y - 0.5, hy + y + D.h);
    const local = (p) => { const dx = p.pos.x - hx, dz = p.pos.z - hz; return [dx * c - dz * s, dx * s + dz * c]; };
    const level = (p) => p && !p.dead && p.zone === row.zone && p.pos.y > hy + y - 0.6 && p.pos.y < hy + y + 2.4;
    const within = (p) => { if (!level(p)) return false; const [x, z] = local(p); return x > D.room[0] && x < D.room[2] && z > D.room[1] && z < D.room[3]; };
    const inWay = (p) => { if (!level(p)) return false; const [x, z] = local(p); return Math.abs(x - D.x) < 0.62 && z > D.z0 - 0.3 && z < D.z1 + 0.3; };
    const beside = (p) => { if (!level(p)) return false; const [x, z] = local(p); return Math.hypot(x - D.x, z - mid) < 2.6; };
    root.add(D.leaf); D.leaf.matrixAutoUpdate = true; D.leaf.position.set(D.x, y + 0.02, D.z0 + 0.03);
    L.door = { leaf: D.leaf, solid, side: D.in, k: 0, within, inWay, beside };
    spot('door', D.x - D.in * 0.75, mid, { r: 1.2, label: '', when() { this.label = lapsed(id) ? 'Locked. The rent has run out' : 'Locked. This room is to rent'; return !paid(id) && !within(G.player); }, act: () => { say('deny'); rent(); } });
    if (row.bed) spot('unpaid', row.bed[0], row.bed[1], { r: 1.4, label: 'Pay the rent to sleep here', when: () => !paid(id), act: rent });
  }
  return spots;
}

G.on('panel', (name) => { if (name !== 'store') for (const L of LETS) if (!L.asked) L.want = 0; });
/* who a door asks about: you, one who fights beside you, and for its shutting anybody at all */
const WHO = [null, null];
function swing(L, dt) {
  const D = L.door, yours = paid(L.id); WHO[0] = G.player; WHO[1] = G.ally; let want = 0;
  for (const p of WHO) if (p && D.beside(p) && (yours || D.within(p))) want = 1;
  if (!want && D.k > 0.02) { for (const p of WHO) if (p && D.inWay(p)) want = 1; if (!want) for (const p of G.actors) if (D.inWay(p)) { want = 1; break; } }
  D.k += (want - D.k) * Math.min(1, dt * (want ? 5 : 2.4)); if (!want && D.k < 0.01) D.k = 0;
  /* it stops a body until it is a third open, and again once it is nearly shut with nobody in it */
  D.solid.dead = D.k > (want ? 0.3 : 0.12); D.leaf.rotation.y = D.side * 1.45 * D.k;
}
export const Lodgings = {
  LETS,
  tick(p, dt) {
    for (const L of LETS) {
      if (G.zone !== L.zone || Math.hypot(p.pos.x - L.x, p.pos.z - L.z) > NEAR) { if (L.door && L.door.k) { L.door.k = 0; swing(L, 0); } L.want = 0; continue; }
      const was = L.open; L.open += (L.want - L.open) * (1 - Math.exp(-9 * Math.max(dt, 0))); if (L.open !== was) L.lid.rotation.x = 1.75 * L.open;
      if (L.door) swing(L, dt); L.t -= dt; if (L.t <= 0) { L.t = 0.5; L.kept.hang(); }   /* (a game loaded or begun has another chest: read again, and hung again only if it has changed) */
    }
  },
};

/* what the two jump-ins, `inn-rent` and `wick-rent`, are tried with: gold, and gear to put by */
export function lodger(gold) {
  earn(gold, true); for (const [k, n] of [['iron_sword', 1], ['iron_axe', 1], ['iron_mace', 1], ['hunting_bow', 1], ['round_shield', 1], ['kettle_hat', 1], ['wolf_pelt', 6], ['deer_hide', 2], ['bread', 4], ['apple', 7], ['yarrow', 8], ['lockpick', 5]]) give(k, n, true);
}
