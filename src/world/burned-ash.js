/* What the wolf-thing leaves (Session 3790; Michael, 27 Dec 2026: "some details around 'the body' in the quest log don't make a lot of
   sense considering the wolf disintegrates when killed"): a long low heap of ash where it went, and in the middle of it the one thing it
   carried, its Mark (game/drops.js lays that and draws the light on it). The place is the Mark's own, kept in the world's flag `wolf_ash`,
   so the heap is still there when the Mark has been taken; on a link that begins after the fight it is by the well's side of the square. */
import { G } from '../game/ctx.js';
import { S, flag, setFlag } from '../game/state.js';
import { Mesher, SURF } from './kit.js';
import { heightAt as H } from './land.js';
import { noise } from './burned-bits.js';
import { smooth } from '../core/util.js';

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
