/* The Mark, piece 17: its people and their day, and the watch (Session 4044). What a piece is: the head of world/mark-parts.js. Who they are and where they go is `mark-folk-plan.js`; what they wear, hold and
   do, `-body.js`; what steps them, `-crowd.js`, which is Ironhaven's crowd with this plan; and the watch, `-watch.js`. The crowd is loaded after the region is built, because a person is an actor and the
   land's modules are read before the actors'. They nod, let you by and start if you draw a weapon beside them; none has a line, none can be hurt, and nothing of them is saved: where each is comes
   off the hour. `G.markfolk` is the crowd; `G.markfolk.on = false` puts them all away */
import { G } from '../game/ctx.js';
import { lambert, mergeGeos, RIM } from '../render/shared.js';
import { front, level, on } from './mark-plan.js';
import { at as street } from './mark-street-draw.js';
import { FX, FZ } from './mark-street-fires.js';
import { BOARDS, LOGS } from './mark-folk-plan.js';
import { rng } from '../core/util.js';

/* the few things they work at that no other piece had put there: the splitting boards on the fish terrace, with what lies on them, and a log to sit on where nets and sails are mended */
function boards(g, zone) {
  const L = [], R = rng('mark:folk:boards'), [ox, oz] = on(0, 0), [sx, sz] = on(1, 0), yaw = Math.atan2(-(sz - oz), sx - ox), c = new THREE.Color();
  const put = (k, s, u) => { const [x, z] = on(s, front(k) - 34 + u), y = level(k) + 0.12, m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z); return { x, y, z, add(geo, hex) { let q = geo.index ? geo.toNonIndexed() : geo; q.deleteAttribute('uv'); q.applyMatrix4(m); const n = q.attributes.position.count, C = new Float32Array(n * 3); c.set(hex).multiplyScalar(0.86 + 0.28 * R()); for (let i = 0; i < n; i++) c.toArray(C, i * 3); q.setAttribute('color', new THREE.BufferAttribute(C, 3)); L.push(q); } }; };
  const box = (hx, hy, hz, x, y, z, ry = 0) => { const b = new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2); b.rotateY(ry); b.translate(x, y, z); return b; }, cod = (x, y, z, ry, s) => { const e = new THREE.SphereGeometry(1, 7, 5); e.scale(0.05 * s, 0.035 * s, 0.24 * s); const t = new THREE.BoxGeometry(0.09 * s, 0.012, 0.09 * s); t.translate(0, 0, 0.27 * s); const G2 = mergeGeos([e.toNonIndexed(), t.toNonIndexed()].map((q) => { q.deleteAttribute('uv'); return q; })); G2.rotateY(ry); G2.translate(x, y, z); return G2; };
  for (const [s, u] of BOARDS) {
    const T = put(0, s, u); for (let i = 0; i < 3; i++) T.add(box(1.35, 0.03, 0.145, 0, 0.92, -0.3 + i * 0.3), 0x7a6248); for (const x of [-1.05, 1.05]) for (const z of [-0.3, 0.3]) T.add(box(0.05, 0.45, 0.05, x, 0.45, z), 0x4a372a); T.add(box(1.05, 0.035, 0.035, 0, 0.42, 0), 0x4a372a);
    for (let i = 0; i < 9; i++) T.add(cod(-1.15 + i * 0.29, 0.985, (R() - 0.5) * 0.34, (R() - 0.5) * 0.9, 0.9 + R() * 0.3), i % 3 ? 0x8d989a : 0xb9b09a); T.add(box(0.42, 0.24, 0.34, -1.95, 0.24, 0.05), 0x5c4630); for (let i = 0; i < 9; i++) T.add(cod(-1.95 + (R() - 0.5) * 0.5, 0.5 + R() * 0.12, 0.05 + (R() - 0.5) * 0.3, R() * 6, 1), i % 2 ? 0x8d989a : 0x6f7c82);
    zone.box(T.x, T.z, 1.38, 0.46, yaw, T.y - 0.1, T.y + 0.96); zone.floor(T.x, T.z, 1.38, 0.46, yaw, T.y + 0.96); const [bx, bz] = on(s - 1.95, front(0) - 34 + u + 0.05); void bx; const q = new THREE.Vector3(-1.95, 0, 0.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); void bz; zone.box(T.x + q.x, T.z + q.z, 0.44, 0.36, yaw, T.y - 0.1, T.y + 0.52); zone.floor(T.x + q.x, T.z + q.z, 0.44, 0.36, yaw, T.y + 0.52);
  }
  for (const [k, s, u, l] of LOGS) { const T = put(k, s, u), a = new THREE.CylinderGeometry(0.23, 0.25, l, 9); a.rotateZ(Math.PI / 2); a.translate(0, 0.27, 0); T.add(a, 0x5c4630); T.add(box(l / 2 - 0.05, 0.012, 0.16, 0, 0.488, 0), 0x8d7355); zone.box(T.x, T.z, l / 2, 0.24, yaw, T.y - 0.1, T.y + 0.46); zone.floor(T.x, T.z, l / 2, 0.24, yaw, T.y + 0.5); }
  const geo = mergeGeos(L); geo.computeVertexNormals(); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, lambert({ vertexColors: true }, { key: 'mark:folk:things', fpars: '#define RIM_K 0.2', flight: RIM })); m.name = 'mark:folk:things'; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; g.add(m);
}

const oops = (e) => { console.error('mark folk', e); (G.errs || (G.errs = [])).push(String(e && e.stack || e)); };
const by = (k, x, z, x2, z2) => { const [ax, az] = street(FX + x, FZ(k) + z), [bx, bz] = street(FX + x2, FZ(k) + z2); return [ax, az, Math.atan2(-(bx - ax), -(bz - az))]; };
const on0 = (k, s, u, s2, u2) => { const [ax, az] = on(s, front(k) - 34 + u), [bx, bz] = on(s2, front(k) - 34 + u2); return [ax, az, Math.atan2(-(bx - ax), -(bz - az))]; };
const hb = (x, z, x2, z2) => { const [ax, az] = street(x, z), [bx, bz] = street(x2, z2); return [ax, az, Math.atan2(-(bx - ax), -(bz - az))]; };
export const FOLK = {
  id: 'folk', order: 17, replaces: [],
  *build(g, zone) {
    boards(g, zone); yield; const made = { crowd: null, ready: null };
    made.ready = Promise.resolve().then(() => import('./mark-folk-crowd.js')).then(async (m) => {
      /* made a few milliseconds between two frames while one is still on the way here; at once as soon as the Mark is where you are */
      const F = new m.Markfolk(G.builtOf.mark, zone, true); let t = performance.now(); for (const _ of F.making) if (G.region !== 'mark' && performance.now() - t > 3) { await new Promise((ok) => setTimeout(ok, 12)); t = performance.now(); }
      made.crowd = G.markfolk = F; G.actors.push(F); const W = await import('./mark-folk-watch.js'); W.raiseWatch(g); await import('./mark-folk-rooms.js'); await import('./mark-folk-bath.js');
    }).catch(oops);
    return made;
  },
  jumps(kit) {
    const setup = () => { kit.glider(200); }, y = (k) => level(k) + 0.14, zone = 'mark';
    return {
      'mark-people': { name: 'The Mark: the fire at noon', what: 'noon at a fire on the great stair of the snowy city, where the people of two streets have come to eat and get warm. The old sit there all day with their knitting. Everybody has work of their own to go back to. They nod and let you by, and none of them speaks or can be hurt', hour: 12.3, zone, say: 'Go round the fire, then up the stair to the next.', at: by(5, 0.5, 7.4, 0, 0), y: y(5), pitch: -0.05, setup },
      'mark-people-fish': { name: 'The Mark: the fish terrace in the morning', what: 'half past eight on the lowest street of the same city: cod split at the boards, carried off on poles and hung up to dry over your head', hour: 8.5, zone, say: 'Walk along the street.', at: on0(0, 129.4, 18.8, 146, 20.4), y: y(0), pitch: -0.02, setup },
      'mark-people-market': { name: 'The Mark: the market on the stair', what: 'ten in the morning on the same stair, at the fires where things are sold: hides, bread, iron, and cloth from other people’s ships', hour: 10.2, zone, say: 'Go in under the roof.', at: by(3, 1, 11, 0, 0), y: y(3), pitch: -0.04, setup },
      'mark-guards': { name: 'The Mark: the watch at the port’s gate', what: 'the gate of the port under the mountain, in the morning, and the two Markmen whose turn it is to stand at it. More of them keep the harbour, the stair and the keep, and some walk', hour: 9.2, zone, say: 'Walk past them and down to the great fire.', at: [483.4, 641.6, Math.atan2(-8.6, -8.4)], y: 19.4, pitch: -0.05, setup },
      'mark-people-harbour': { name: 'The Mark: the harbour at work', what: 'nine in the morning on the harbour’s deck: fish sold off the counters, sacks hauled up from the boats below, and a watch walking up and down in the middle of it', hour: 9, zone, say: 'Go through the fish market, then down the back stair to the water.', at: hb(4, -104, 21, -119), y: y(2), pitch: -0.03, setup },
      'mark-people-evening': { name: 'The Mark: the baths in the evening', what: 'half past seven at the hot pools of the same city. Work is over, and people sit in the water to the waist, in their linen', hour: 19.4, zone, say: 'Walk past the pools to the inn.', at: on0(3, 154, 19.6, 170, 24), y: y(3), pitch: -0.04, setup },
    };
  },
};
