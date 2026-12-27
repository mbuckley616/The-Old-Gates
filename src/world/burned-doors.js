/* The oratory's door in the burned village (Session 3790; Michael, 27 Dec 2026: "the door still being wide open feels odd"). His text has
   Brother Oswin hear a child through it and not open: so it is shut and barred from within, with claws in the stone and two small hands on
   it low down, and you knock. There is a wait, the bar is drawn, and it opens. From then it is the door it always was (the world's flag
   `oratory_door`). While the wolf-thing lives nobody would open, and there is no prompt. Who draws the bar is not shown: Oswin says he
   cannot stand, which is Michael's to settle. */
import { G, say } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { has } from '../game/act-one.js';
import { addSpot } from '../game/play.js';
import { SURF, Mesher } from './kit.js';
import { heightAt as H } from './land.js';
import { INK, beam, noise } from './burned-edna.js';
import { smooth } from '../core/util.js';

const F = 0.4, DW = 0.75, IZ = 5.75, WAIT = 2.1, DRAWN = 3.1;
export const Oratory = {
  on: false, t: -1, solid: null, marks: null, h: null, spot: false,
  /* who is within hears you only when what was out there is dead */
  quiet: () => !(flag('faolchu') && !S.w.dead['faolchu:0']),
  build({ M, Z, h, gy, out, door }) {
    this.h = h; this.door = door; this.at = out(0, -h.d / 2 + 0.23); this.solid = Z.box(this.at[0], this.at[1], DW + 0.05, 0.16, h.yaw, gy - 1, gy + 3);
    { const q = out(0, -h.d / 2 - 0.92); Z.floor(q[0], q[1], 1.34, 0.36, h.yaw, gy + 0.2); }   /* its lower step, which held nobody up */
    /* within: two iron hooks in the jambs, and the bar that was in them against the wall */
    M.at(h.x, gy, h.z, h.yaw).ink(INK.iron, SURF.plain, 0.05); for (const s of [-1, 1]) M.box(s * (DW + 0.16), F + 1.12, -IZ + 0.05, 0.05, 0.07, 0.05).box(s * (DW + 0.16), F + 1.2, -IZ + 0.12, 0.05, 0.1, 0.02);
    M.ink(0x3a3732, SURF.stone, 0.05); for (const s of [-1, 1]) M.box(s * (DW - 0.015), F + 1.25, -IZ - 0.125, 0.035, 1.25, 0.03);   /* the stops it shuts against: the lit room showed down its hinge side */
    beam(M, [DW + 0.62, F + 0.02, -IZ + 0.42], [DW + 0.4, F + 1.92, -IZ + 0.08], 0.055, 0x4a3828);
    /* on the leaf's outer face: claws have been at the stone and have only marked it, and lower down there are two hands in soot, a child's */
    const K = new Mesher(381); K.at(0, 0, 0); const z = -0.034;
    for (const [x, y, l, a, s] of [[0.62, 1.86, 0.66, 0.14, 0.085], [1.0, 1.98, 0.5, -0.2, 0.08], [0.42, 1.18, 0.42, 0.3, 0.075]]) for (let i = 0; i < 4; i++) { const x0 = x + (i - 1.5) * s, L = l * [0.7, 1, 0.92, 0.55][i], y0 = y - Math.abs(i - 1.4) * 0.05, w = 0.007;
      for (let k = 0; k < 4; k++) { const p = (t) => [x0 + a * L * t + 0.006 * Math.sin(t * 8 + i), y0 - L * t], A = p(k / 4), C = p((k + 1) / 4), e = k === 3 ? 0.3 : 1, b = k === 0 ? 0.5 : 1; K.ink(0xb4ab9a, SURF.plain, 0.1).quad([C[0] + w * e, C[1], z], [C[0] - w * e, C[1], z], [A[0] - w * b, A[1], z], [A[0] + w * b, A[1], z]); } }
    const hand = (x, y, s, a) => { const c = Math.cos(a), n = Math.sin(a), q = (u, v, hu, hv, b = 0) => { const cb = Math.cos(b), sb = Math.sin(b), P = (i, j) => { const p = u + i * hu * cb - j * hv * sb, r = v + i * hu * sb + j * hv * cb; return [x + s * (p * c - r * n), y + p * n + r * c, z - 0.001]; }; if (s > 0) K.quad(P(1, -1), P(-1, -1), P(-1, 1), P(1, 1)); else K.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)); };
      K.ink(0x16120f, SURF.plain, 0.1); q(0, 0, 0.026, 0.028); for (let i = 0; i < 4; i++) q(-0.021 + i * 0.014, 0.052 + [0, 0.006, 0.005, -0.004][i], 0.0052, 0.022, 0.12 - i * 0.08); q(0.036, 0.008, 0.017, 0.006, 0.7); };
    hand(0.92, 0.86, 1, 0.12); hand(1.13, 0.8, -1, 0.05);
    this.marks = K.mesh('burned:oratory-marks'); this.marks.matrixAutoUpdate = true; this.marks.castShadow = false; door.mesh.add(this.marks);
    if (!this.spot) { this.spot = true; const q = out(0, -h.d / 2 - 0.95); addSpot({ id: 'burned:oratory', zone: 'vale', x: q[0], z: q[1], r: 1.9, ruin: true, label: 'Knock', when: () => this.on && this.shut && this.t < 0 && this.quiet(), act: () => this.knock() }); }
  },
  shut: false,
  set(want) {
    this.on = want; this.t = -1; if (!this.door) return; const p = G.player && G.player.pos, c = Math.cos(this.h.yaw), s = Math.sin(this.h.yaw), dx = p ? p.x - this.h.x : 99, dz = p ? p.z - this.h.z : 99, within = G.zone === 'vale' && Math.abs(dx * c - dz * s) < this.h.w / 2 && Math.abs(dx * s + dz * c) < this.h.d / 2;
    this.shut = want && !flag('oratory_door') && !within && !has('oswin'); this.marks.visible = want; this.lay();
  },
  lay() { this.door.barred = this.shut; this.solid.dead = !this.shut; if (this.shut) this.door.open = 0; },
  knock() { if (this.t < 0 && this.shut) { this.t = 0; this.step = 0; say('door_knock', this.where(), 1); } },
  where() { return { x: this.at[0], y: this.door.mesh.position.y + 1.2, z: this.at[1] }; },
  tick(dt) {
    if (this.t < 0) return; this.t += dt;
    if (this.step === 0 && this.t >= WAIT) { this.step = 1; say('bar_drawn', this.where(), 1); }
    if (this.t >= DRAWN) { this.t = -1; this.shut = false; this.lay(); setFlag('oratory_door'); say('stone_door', this.where(), 1); G.emit('save'); }
  },
};

/* What the wolf-thing leaves (Session 3790; Michael, 27 Dec 2026: "some details around 'the body' in the quest log don't make a lot of
   sense considering the wolf disintegrates when killed"): a long low heap of ash where it went, and in the middle of it the one thing it
   carried, its Mark (game/drops.js lays that and draws the light on it). The place is the Mark's own, kept in the world's flag `wolf_ash`,
   so the heap is still there when the Mark has been taken; on a link that begins after the fight it is by the well's side of the square. */
const ELSE = [-43.4, 157.4], ID = 'faolchu_mark';
function heap(x, z) {
  const M = new Mesher(382), n = 30, m = 20, hx = 1.75, hz = 1.0, yaw = 0.5, c = Math.cos(yaw), s = Math.sin(yaw); M.at(0, 0, 0);
  const lie = (u, v) => { const r = Math.hypot(u, v), k = smooth(1, 0.35, r + 0.42 * (noise(u * 2.6 + 9, v * 2.6) - 0.5)), a = u * hx, b = v * hz, X = x + a * c + b * s, Z = z - a * s + b * c; return { p: [X, H(X, Z) - 0.03 + k * (0.15 + 0.14 * noise(u * 3 + 4, v * 3)), Z], k }; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / m * 2 - 1, A = lie(i / n * 2 - 1, j / m * 2 - 1), B = lie((i + 1) / n * 2 - 1, j / m * 2 - 1), C = lie((i + 1) / n * 2 - 1, (j + 1) / m * 2 - 1), D = lie(i / n * 2 - 1, (j + 1) / m * 2 - 1); if (Math.max(A.k, B.k, C.k, D.k) <= 0.02) continue;
    const d = noise(u * 5, v * 5 + 7); M.ink(d > 0.72 ? 0x4a4743 : d > 0.45 ? 0x5e5b56 : 0x6c6964, SURF.plain, 0.03).quad(D.p, C.p, B.p, A.p); }
  const g = M.mesh('burned:wolf-ash'); g.castShadow = false; g.receiveShadow = true; return g;
}
export const Ashes = {
  mesh: null, at: '',
  tick(group) {
    let at = ''; if (flag('faolchu') && S.w.dead['faolchu:0']) { at = flag('wolf_ash') || ''; if (!at) { const d = (S.w.drops || []).find((q) => q.id === ID && q.zone === 'vale'); if (d) setFlag('wolf_ash', at = d.x + ',' + d.z); else if (!G.foes.some((f) => f.id === 'faolchu:0' && !f.gone)) at = ELSE.join(); } }
    if (at !== this.at) { this.at = at; if (this.mesh) { group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } if (at) { const [x, z] = at.split(',').map(Number); this.mesh = heap(x, z); group.add(this.mesh); } }
  },
};
