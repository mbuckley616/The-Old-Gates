// The part of a river crane that moves: its arm, the rope and the load, turning about the post that `crane` (coast-river-banks.js)
// draws and the quay holds. They were heard at work and stood still (Session 3770).
import { SURF as S } from './kit.js';
import { C } from './coast-palace-draw.js';
import { Bank, chord } from './coast-river-banks.js';
import { Q } from './coast-river-stairs.js';
import { craneWork } from './coast-crane-work.js';

const POST = -0.62, TIP = 6.35, TOP = Q + 9.42, LOW = Q + 0.9, HIGH = 1.1, FAR = 330;
const arms = [];
export function raiseArms(g, at) {
  const draw = (name, f) => { const B = new Bank(true, null); B.place(0, 0, 0); f(B); return B.mesh('coast:river:crane:' + name); };
  const arm = draw('arm', (B) => { const y = Q + 1, beam = (a, b, w) => { const l = Math.hypot(b[1] - a[1], b[2] - a[2]), ny = -(b[2] - a[2]) / l * w, nz = (b[1] - a[1]) / l * w, P = (p, x, k) => [x, p[1] + k * ny, p[2] + k * nz - POST];
    for (const s of [-1, 1]) { B.qn(P(a, s * w, -1), P(b, s * w, -1), P(b, s * w, 1), P(a, s * w, 1), [s, 0, 0]); B.qn(P(a, -w, s), P(a, w, s), P(b, w, s), P(b, -w, s), [0, s * ny, s * nz]); B.qn(P(s < 0 ? a : b, -w, -1), P(s < 0 ? a : b, w, -1), P(s < 0 ? a : b, w, 1), P(s < 0 ? a : b, -w, 1), [0, s * (b[1] - a[1]), s * (b[2] - a[2])]); } };
    B.ink(C.wood, S.wood, 0.1); beam([0, y + 6.4, -3.4], [0, y + 8.6, 6.6], 0.17); beam([0, y + 3.2, -0.5], [0, y + 7.6, 2.6], 0.13); B.ink(C.iron, S.plain).bx(-0.32, 0.32, y + 6.75, y + 6.95, -0.36, 0.36, 'tb'); });
  const rope = draw('rope', (B) => B.ink(0xb59b6b, S.cloth).bx(-0.03, 0.03, -1, 0, -0.03, 0.03));   /* a metre long, drawn out to what it hangs */
  const load = draw('load', (B) => { B.ink(0xcdbb94, S.cloth, 0.05).bx(-0.6, 0.6, 0, HIGH, -0.55, 0.55, 'b'); B.ink(0x8a6a3c, S.cloth); for (const x of [-0.3, 0.3]) B.bx(x - 0.03, x + 0.03, -0.02, HIGH + 0.03, -0.58, 0.58, 'b'); });
  for (const m of [rope, load]) m.matrixAutoUpdate = true;   /* a kit's mesh is made to stand still */
  arms.length = 0;
  for (const [x, dir] of at) { const F = chord(x - 4, x + 4, dir, 3.2), G = new THREE.Group(), r = rope.clone(), l = load.clone(); G.name = 'coast:river:crane'; G.add(arm.clone(), r, l);
    G.position.set(F.x + POST * Math.sin(F.yaw), 0, F.z + POST * Math.cos(F.yaw)); G.rotation.y = F.yaw; r.position.set(0, TOP, TIP - POST); l.position.set(0, LOW, TIP - POST); r.scale.y = TOP - LOW - HIGH; g.add(G); arms.push({ G, r, l, yaw: F.yaw }); }
}
export function workCranes(p, hour) {
  for (const [i, a] of arms.entries()) { a.G.visible = Math.hypot(a.G.position.x - p.pos.x, a.G.position.z - p.pos.z) < FAR; if (!a.G.visible) continue;
    const w = craneWork(i, hour), y = LOW + w.up; a.G.rotation.y = a.yaw + w.turn; a.l.position.y = y; a.r.scale.y = TOP - y - HIGH; }
}
