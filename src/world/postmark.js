/* global THREE */
// The mark of the post (Session 3964; Michael, 28 Dec 2026: "Canonically are the hares meant to be the mounts for the postmen? I don't hate that if so." They are): a
// curled horn in brass on a board of the mages' guild's blue, for the guild pays for the oats. Over Hodge's door, on his letter box, and on the saddle of every hare that
// carries the post, with the horn itself hung by it. A drawing and nothing more.
import { SURF } from './kit.js';
import { AT } from '../actors/hare-body.js';
import { lambert, mergeGeos } from '../render/shared.js';

export const BLUE = 0x465877, BRASS = 0xb08d3e;
/* the horn's line: once round, and out to its bell. [across, up, how thick], for a mark one across */
const LINE = Array.from({ length: 19 }, (_, i) => { const t = i / 18, a = -2.4 + t * 7.4, r = 0.2 + 0.1 * t; return [Math.cos(a) * r - 0.04, Math.sin(a) * r, 0.03 + 0.035 * t]; }).concat([[0.17, -0.31, 0.075], [0.33, -0.3, 0.1], [0.46, -0.26, 0.15]]);
/* laid by a Mesher: its middle, the way it faces (radians, 0 is +z), half its size; `board` or bare brass */
export function postHorn(M, [x, y, z], yaw, r, board = true) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (a, b, o) => [x + a * c + o * s, y + b, z - a * s + o * c];
  if (board) M.ink(BLUE, SURF.wood, 0.05).box(x, y, z, r * 1.25, r * 0.92, 0.022, yaw); M.ink(BRASS, SURF.plain, 0.05); const o = board ? 0.026 : 0.004, k = r * 1.7;
  for (let i = 0; i < LINE.length - 1; i++) { const [a0, b0, t0] = LINE[i], [a1, b1, t1] = LINE[i + 1], l = Math.hypot(a1 - a0, b1 - b0) || 1, nx = -(b1 - b0) / l, ny = (a1 - a0) / l; M.quad(P((a0 - nx * t0) * k, (b0 - ny * t0) * k, o), P((a1 - nx * t1) * k, (b1 - ny * t1) * k, o), P((a1 + nx * t1) * k, (b1 + ny * t1) * k, o), P((a0 + nx * t0) * k, (b0 + ny * t0) * k, o)); }
}
/* on a hare: a badge on each flap of her saddle, and a horn on its strap at the near side. Hung on the bone the saddle is on */
let made = null;
export function dressPost(rig) {
  if (rig.post) return rig.post;
  if (!made) {
    const parts = [], paint = (g, hex) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, k = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); parts.push(q); };
    for (const sx of [1, -1]) { paint(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 14).rotateZ(Math.PI / 2).translate(sx * 0.47, 1.3, -0.03), BLUE); const V = LINE.map(([a, b]) => new THREE.Vector3(sx * 0.485, 1.3 + b * 0.2, -0.03 - a * 0.2)); paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V), 24, 0.008, 5), BRASS); }
    const H = LINE.map(([a, b]) => new THREE.Vector3(-0.53, 1.36 + b * 0.52, -0.42 - a * 0.52)); paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(H), 30, 0.021, 7), 0xc09a44); const e = H[H.length - 1]; paint(new THREE.CylinderGeometry(0.075, 0.024, 0.13, 12, 1, true).rotateX(-Math.PI / 2 - 0.2).translate(e.x, e.y, e.z - 0.05), 0xc09a44); paint(new THREE.BoxGeometry(0.012, 0.34, 0.03).translate(-0.47, 1.6, -0.3), 0x43260f);
    made = mergeGeos(parts); made.translate(-AT.back[0], -AT.back[1], -AT.back[2]);
  }
  const m = rig.post = new THREE.Mesh(made, lambert({ vertexColors: true })); m.name = 'post:mark'; m.castShadow = true; rig.bones.back.add(m); return m;
}
