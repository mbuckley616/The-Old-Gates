/* global THREE */
// The post, on the vale's west road (Session 3964; Michael, 28 Dec 2026: "Canonically are the hares meant to be the mounts for the postmen? I don't hate that if so." They
// are). By day another of Hodge's trade comes down the road on a slate hare, letters behind the saddle and the horn at its side, faster than any horse goes, and lifts a hand to
// you as they go by. One pass to a meeting: they run the whole stretch and are gone, and the road is empty for a while after. They keep to their own side, go wide of you, and
// go over your head if you will not get out of the way. Not solid, not talked to, not an enemy, nothing saved. Every number is a first guess.
import { G } from '../game/ctx.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { buildHare } from '../actors/hare-body.js';
import { HareAnim } from '../actors/hare.js';
import { dressPost } from './postmark.js';
import { ROADS } from './land.js';
import { near, road } from './roadside.js';
import { clamp, damp, rng } from '../core/util.js';

/* the stretch, by how far east (x); how fast, metres a second; the side of the road kept; seconds the road is empty after; from when to when; how near you must be to be met */
export const POST = { from: -350, to: -930, v: 17.5, side: 1.7, wide: 3.4, rest: 150, hours: [7, 19], meet: 170 };
const LOOK = { tunic: 0x465877, pants: 0x4a3b2c, skin: 0xb98a66, hair: 0x3a2a1e, hairStyle: 'short', belt: 0x43260f, boots: 0x3c281a, hood: 0x3c4a62 }, SEAT = { y: 1.68, z: -0.1 };
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _h = new THREE.Vector3();

road({ id: 'post', region: 'vale', at: [-640, 66], far: 420, build(K) {
  const L = []; let len = 0; for (const p of ROADS.west) if (p.x <= POST.from && p.x >= POST.to) { if (L.length) len += Math.hypot(p.x - L[L.length - 1].x, p.z - L[L.length - 1].z); L.push({ x: p.x, z: p.z, s: len }); }
  const on = (s) => { let i = 1; while (i < L.length - 1 && L[i].s < s) i++; const a = L[i - 1], b = L[i], k = (s - a.s) / (b.s - a.s), l = b.s - a.s; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, tx: (b.x - a.x) / l, tz: (b.z - a.z) / l }; };
  const hare = buildHare({ coat: 'slate', seed: 'post:other', tack: true }), ha = new HareAnim(hare, rng('post:hare')), man = person(LOOK), anim = new HumanAnim(man, { r: rng('post:man') }), st = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0 }, hs = { zone: 'vale', v: 0, turn: 0 };
  dressPost(hare); K.group.add(hare.root, man.root); for (const r of [hare.root, man.root]) r.visible = false;
  const R = { on: false, s: 0, dir: 1, off: POST.side, x: 0, y: 0, z: 0, yaw: 0, y0: 0, vy: 0, air: false, wait: 0, hand: 0, greeted: false, thud: 0, passes: 0 };
  /* the reins in the left hand, low before the saddle; the right with them, or up over the head and across once, to you */
  const hands = (P, t) => { const k = R.hand; P.rw = P.lw = 1; P.lh.set(-0.09, 1.06, -0.42); P.rh.set(0.1 + 0.3 * k + 0.09 * k * Math.sin(t * 7), 1.06 + 0.78 * k, -0.42 + 0.3 * k); if (k > 0.1) P.rd.set(0.1, 1, 0.1); };
  /* seated, as one who rides (game/ride.js, `settle`): the saddle's place and half its tilt, knees up and round her */
  const seat = () => {
    const b = man.bones, o = man.root, by = b.hips.position.y; hare.root.updateMatrixWorld(true); ha.saddle(_m).decompose(_p, _q, _s); _q2.copy(hare.root.quaternion).slerp(_q, 0.45); _p.set(0, SEAT.y, SEAT.z).applyMatrix4(_m); o.quaternion.copy(_q2); o.position.copy(_p).sub(_h.set(0, by - 0.08, 0).applyQuaternion(_q2));
    for (const [th, sh, ft, s] of [[b.thighR, b.shinR, b.footR, 1], [b.thighL, b.shinL, b.footL, -1]]) { th.quaternion.setFromEuler(_e.set(0.48, 0, s * 0.5)); sh.quaternion.setFromEuler(_e.set(-1.1, 0, 0)); ft.quaternion.setFromEuler(_e.set(0.25, 0, 0)); }
    b.spine.rotation.x -= 0.2; b.chest.rotation.x -= 0.16; b.neck.rotation.x += 0.24; o.updateMatrixWorld(true);
  };
  const away = () => { R.on = false; R.wait = POST.rest; hare.root.visible = man.root.visible = false; };
  const set = (dir) => { R.on = true; R.dir = dir; R.s = dir > 0 ? 0 : len; R.off = POST.side; R.greeted = false; R.hand = 0; R.air = false; R.passes++; const q = on(R.s); R.x = q.x; R.z = q.z; R.y = K.Z.groundAt(R.x, R.z, 1e9); R.yaw = Math.atan2(-q.tx * dir, -q.tz * dir); hare.root.visible = man.root.visible = true; };
  const T = {
    R, L, len, on, set,
    sync() { away(); R.wait = 0; },
    tick(dt) {
      const p = G.player, h = G.sky.hour; if (!R.on) {
        if ((R.wait -= dt) > 0 || h < POST.hours[0] || h > POST.hours[1]) return; let best = 1e9, bs = 0; for (const q of L) { const d = near(q.x, q.z); if (d < best) { best = d; bs = q.s; } }
        if (best > 45) return; const a = bs, b = len - bs; if (Math.max(a, b) < 90) return; set(a > b ? 1 : -1); return;   /* from the farther end, so that they are heard and seen a good way off */
      }
      R.s += R.dir * POST.v * dt; if (R.s < 0 || R.s > len) { away(); return; }
      const q = on(R.s), tx = q.tx * R.dir, tz = q.tz * R.dir, rx = -tz, rz = tx, dx = p.pos.x - q.x, dz = p.pos.z - q.z, ahead = dx * tx + dz * tz, side = dx * rx + dz * rz, met = Math.abs(ahead) < 30;
      /* to their right as a rule, and wide of you on the side with most room */
      const want = met && Math.abs(side - POST.side) < 2.2 && ahead > -3 ? (side > 0.4 ? side - POST.wide : side + POST.wide) : POST.side; R.off = damp(R.off, clamp(want, -4.2, 4.2), 3.2, dt); const ox = R.x, oz = R.z; R.x = q.x + rx * R.off; R.z = q.z + rz * R.off;
      const g = K.Z.groundAt(R.x, R.z, R.y + 1.5); if (!R.air && ahead > 0 && ahead < 5.5 && Math.abs(side - R.off) < 1.2) { R.air = true; R.vy = 11.5; K.say('hare_jink', R.x, R.y, R.z, 0.8); }
      if (R.air) { R.vy -= 24 * dt; R.y += R.vy * dt; if (R.y <= g) { R.y = g; R.air = false; K.say('hare_land', R.x, R.y, R.z, 0.8); } } else R.y = g;
      const yaw = Math.atan2(-(R.x - ox), -(R.z - oz)), was = R.yaw; if (dt > 0) R.yaw = yaw; const d = near(R.x, R.z);
      if (d < 38 && ahead > -6 && !p.dead) { if (!R.greeted) { R.greeted = true; R.at = G.t; } } R.hand = damp(R.hand, R.greeted && G.t - R.at < 2.6 ? 1 : 0, 7, dt);
      hs.x = R.x; hs.y = R.y; hs.z = R.z; hs.yaw = R.yaw; hs.v = POST.v; hs.turn = clamp((((R.yaw - was + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.max(dt, 1e-3), -2, 2); hs.air = R.air; hs.vy = R.vy; ha.update(dt, hs);
      const far = Math.hypot(G.camera.position.x - R.x, G.camera.position.z - R.z); hare.root.visible = man.root.visible = far < 380;
      if (far < 140) { st.x = R.x; st.y = R.y; st.z = R.z; st.yaw = R.yaw; st.gesture = hands; st.look = d < 40 && ahead > -4 ? p.headPos(_h.clone()) : null; anim.update(dt, st); seat(); }
      if (d < 70 && !R.air && (R.thud -= dt) <= 0) { R.thud = 0.4; K.say('hare_dirt', R.x, R.y, R.z, 0.85); }
    },
  };
  return T;
} });
