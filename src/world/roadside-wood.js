/* global THREE */
// The four small things on the Deepwood's road (Session 3870; world/roadside.js). In the order one meets them from the vale:
//   the toll        a bar across the road in an open field, with nothing on either side of it. Pay the box and the bar goes up. The box has no back: the coin falls
//                   out of it onto the grass with everybody else's, as whoever looks behind them sees. What is there may be taken; the bar comes down again.
//                   The Crown's patrol walks this road and does not pay. It never did (docs/lore_canon.md: the Crown's roads, the Crown's tolls)
//   the goat        on a rock, with three wolves sitting under it. Rid of them it comes down, goes where it was going, and stands on what was dropped there
//   the lamps       nine on posts, down six hundred metres of wood with nothing else in it; dead, because the first is off its hook. Hung up and lit after dark it
//                   lights the next, and that the next, to the end. They are lit every night from then on
//   the purse       in the middle of the road, on a thread. Whoever looks up sees what the thread is tied to
import { G, say } from '../game/ctx.js';
import { S, earn, pay } from '../game/state.js';
import { SURF } from './kit.js';
import { GLOWS } from './cavedark.js';
import { patrolAt } from './patrol.js';
import { buildGoat, GoatAnim, LOOKS } from '../actors/goat.js';
import { strike } from '../game/combat.js';
import { rng } from '../core/util.js';
import { near, night, road, stretch, toward } from './roadside.js';

const WOOD = 0x5f4c36, DARK = 0x43362a, IRON = 0x3a3c40, ROPE = 0x9a8460, STONE = 0x77736a;

/* ---- the toll */
export const TOLL = { x: 161.9, z: 199.8, half: 2.7, high: 1.02, took: 9 };
road({ id: 'toll', region: 'deepwood', at: [TOLL.x, TOLL.z], build(K) {
  const q = stretch('deepwood', 'main', 167.9, 223.9, 157.1, 173.7).at(25), T = TOLL, yaw = Math.atan2(-q.rz, q.rx), M = K.M(2);
  const side = (k, on = 0) => [q.x + q.rx * k + q.ux * on, q.z + q.rz * k + q.uz * on], [ax, az] = side(-T.half), [bx, bz] = side(T.half), ay = K.y(ax, az), by = K.y(bx, bz), top = Math.max(ay, by, K.y(q.x, q.z)) + T.high;
  /* the post it turns on, the post it rests on, a stone hung on its short end */
  M.at(ax, ay, az, yaw).ink(WOOD, SURF.wood).box(0, 0.55, -0.16, 0.09, 0.95, 0.07).box(0, 0.55, 0.16, 0.09, 0.95, 0.07);
  M.at(bx, by, bz, yaw).ink(WOOD, SURF.wood).box(0, 0.3, 0, 0.1, top - by - 0.36, 0.1).box(0, top - by, -0.13, 0.05, 0.14, 0.04).box(0, top - by, 0.13, 0.05, 0.14, 0.04);
  K.Z.circle(ax, az, 0.24, ay - 1, ay + 1.5); K.Z.circle(bx, bz, 0.16, by - 1, top);
  /* the box, on a post of its own by the way in: iron-bound, a crown on its face and a slot in its lid, and at its back nothing at all */
  const [cx, cz] = side(T.half + 0.2, -1.15), cy = K.y(cx, cz), face = Math.atan2(-q.rx * 0.35 - q.ux, -q.rz * 0.35 - q.uz); K.Z.box(cx, cz, 0.3, 0.24, face, cy - 1, cy + 1.45);
  M.at(cx, cy, cz, face).ink(WOOD, SURF.wood).box(0, 0.35, 0, 0.09, 0.5, 0.09).box(0, 0.86, 0, 0.28, 0.025, 0.2).box(-0.26, 1.1, 0, 0.025, 0.24, 0.2).box(0.26, 1.1, 0, 0.025, 0.24, 0.2).box(0, 1.1, 0.19, 0.28, 0.24, 0.02);
  M.box(-0.16, 1.36, 0, 0.13, 0.025, 0.22).box(0.16, 1.36, 0, 0.13, 0.025, 0.22).box(0, 1.36, 0.14, 0.05, 0.025, 0.08).box(0, 1.36, -0.14, 0.05, 0.025, 0.08);
  M.ink(IRON, SURF.plain).box(-0.2, 1.1, 0.215, 0.025, 0.25, 0.008).box(0.2, 1.1, 0.215, 0.025, 0.25, 0.008);
  M.ink(0xc9a03a, SURF.plain).box(0, 1.04, 0.216, 0.1, 0.022, 0.008); for (const i of [-1, 0, 1]) M.box(i * 0.08, 1.11, 0.216, 0.014, i ? 0.05 : 0.075, 0.008);
  K.still(M);
  /* the bar: from its hinge out over the road, barred red and white */
  const B = K.M(3), N = 9, len = T.half * 2 + 0.25; for (let i = 0; i < N; i++) B.ink(i % 2 ? 0xd8d2c0 : 0x9c2f26, SURF.wood).box((i + 0.5) * len / N, 0, 0, len / N / 2 + 0.002, 0.055 - i * 0.002, 0.05);
  B.ink(WOOD, SURF.wood).box(-0.42, 0, 0, 0.42, 0.075, 0.065).ink(STONE, SURF.stone).box(-0.72, -0.2, 0, 0.19, 0.17, 0.14);
  const bar = K.live(B, ax, top, az, yaw), solid = K.Z.box((ax + bx) / 2, (az + bz) / 2, T.half, 0.1, yaw, Math.min(ay, by) - 0.4, top + 0.1);
  /* what has been paid, behind the box, where it fell */
  const [hx, hz] = [cx - Math.sin(face) * 0.62, cz - Math.cos(face) * 0.62], hy = K.y(hx, hz), H = K.M(4), R = rng('rs:toll'), heap = [];
  for (let i = 0; i < 64; i++) { const a = R.range(0, 6.28), r = Math.sqrt(R()) * 0.42, k = 1 - r / 0.42; H.at(Math.cos(a) * r, 0.02 + k * 0.17 * R(), Math.sin(a) * r, R.range(0, 6)).ink([0xc9a03a, 0xb48a2c, 0xd9b95a][i % 3], SURF.plain).drum(0, 0, 0, 0.032, 0.032, 0.009, 7); }
  H.at(0, 0, 0).ink(0xb48a2c, SURF.plain).drum(0, -0.05, 0, 0.36, 0.05, 0.17, 9);
  heap.push(K.live(H, hx, hy, hz)); const few = K.M(5); few.ink(0xd9b95a, SURF.plain); for (let i = 0; i < 3; i++) few.at(R.range(-0.15, 0.15), 0.01, R.range(-0.15, 0.15)).drum(0, 0, 0, 0.034, 0.034, 0.01, 7); heap.push(K.live(few, hx, hy, hz)); 
  const C = K.M(6); C.ink(0xe2bf55, SURF.plain).drum(0, 0, 0, 0.035, 0.035, 0.01, 8); const coin = K.live(C, hx, hy, hz); coin.visible = false; let fall = -9, k = 0, v = 0;
  const open = () => !!K.is('up'), show = () => { heap[0].visible = !K.is('took'); heap[1].visible = !!K.is('took') && !!K.is('up'); };
  K.spot({ id: 'pay', x: cx, z: cz, y: cy, r: 2.3, label: 'Pay the toll (1 gold)', when: () => !open(), act() {
    if (!pay(1)) { G.emit('note', 'You have no gold.'); say('deny'); return; }
    fall = G.t; K.set('up'); } });
  K.spot({ id: 'heap', x: hx, z: hz, y: hy, r: 1.5, label: 'Take the coins', when: () => !K.is('took') && G.t - fall > 1.2, act() { K.set('took'); earn(TOLL.took); K.set('up', false); show(); } });
  return {
    bar, solid, open, box: [cx, cz], heap: [hx, hz],
    sync() { fall = -9; k = open() ? 1 : 0; v = 0; show(); coin.visible = false; },
    tick(dt) {
      /* the coin: out of the open back and down onto the rest; and only then the bar */
      const u = G.t - fall; coin.visible = u < 0.75 && u > 0; if (coin.visible) { const w = Math.min(1, u / 0.5); coin.position.set(hx + Math.sin(face) * 0.5 * (1 - w), hy + 0.06 + 0.9 * (1 - w * w), hz + Math.cos(face) * 0.5 * (1 - w)); coin.rotation.x = u * 19; }
      if (u > 0.5 && u - dt <= 0.5) { K.say('coin', hx, hy, hz, 0.9); K.burst(hx, hy + 0.15, hz, [1.6, 1.25, 0.5], 7, 1.3, 0.035); show(); }
      const P = patrolAt('deepwood', S.w.day, G.sky.hour), crown = !G.patrolOff && Math.hypot(P.x - q.x, P.z - q.z) < 6, want = (open() && u > 1) || crown ? 1 : 0;
      if (want ? k < 1 : k > 0) { if (v === 0) K.say('timber_groan', ax, top, az, 0.5); v = want ? Math.min(0.75, v + dt * 1.2) : v - dt * 2.4; k += v * dt; if (k >= 1) { k = 1; v = 0; } if (k <= 0) { k = 0; v = 0; K.say('bar_drawn', bx, top, bz, 0.8); } }
      bar.rotation.z = k * 1.24; solid.dead = k > 0.25;
    },
  };
} });

/* ---- the goat on the rock */
export const ROCK = { x: 123.5, z: 90.8, high: 2.55, wolves: [[-3.6, 1.6], [1.2, 4.1], [3.9, -1.2]], to: [135.5, 99.5] };
road({ id: 'goat', region: 'deepwood', at: [ROCK.x, ROCK.z], build(K) {
  const Q = ROCK, y0 = K.y(Q.x, Q.z), M = K.M(7), R = rng('rs:goat'), n = 11, lean = [...Array(n)].map(() => R.range(0.8, 1.18)), ring = (r, y, dx = 0) => lean.map((w, i) => { const a = i / n * Math.PI * 2; return [Q.x + dx + Math.cos(a) * r * w, y, Q.z + Math.sin(a) * r * (0.9 + 0.1 * w)]; });
  const tiers = [[2.25, -1.2], [2.3, 0.35], [1.95, 1.25], [1.5, 2.1], [1.12, Q.high]].map(([r, y], i) => ring(r, y0 + y, i * 0.1).map((p, j) => (i && i < 4 ? [p[0], p[1] + ((j * 7 + i * 3) % 5 - 2) * 0.09, p[2]] : p))); M.ink(0x7b766b, SURF.plaster);
  for (let i = 1; i < tiers.length; i++) for (let j = 0; j < n; j++) { const j2 = (j + 1) % n; M.quad(tiers[i - 1][j2], tiers[i - 1][j], tiers[i][j], tiers[i][j2], 0.85, 0.85, 1, 1); }
  for (let j = 0; j < n; j++) M.tri(tiers[4][(j + 1) % n], tiers[4][j], [Q.x + 0.4, y0 + Q.high + 0.05, Q.z], 1, 1, 1);
  const flat = (t) => t.map(([x, , z]) => [x, z]); K.Z.prism(flat(tiers[1]), y0 - 2, y0 + 1.25); K.Z.prism(flat(tiers[2]), y0 + 1.25, y0 + 2.1); K.Z.prism(flat(tiers[4]), y0 + 2.1, y0 + Q.high); K.Z.prism(flat(tiers[4]), y0 + 2.1, y0 + Q.high, y0 + Q.high);
  K.still(M);
  /* what it goes to: a pack somebody let fall, running from the same three */
  const [tx, tz] = Q.to, ty = K.y(tx, tz), B = K.M(8); B.at(0, 0, 0).ink(0x6a4b2e, SURF.cloth).box(0, 0.16, 0, 0.26, 0.17, 0.16).ink(0x4d3521, SURF.cloth).box(0, 0.32, 0.02, 0.27, 0.04, 0.17).box(0, 0.2, 0.17, 0.05, 0.12, 0.015).ink(0x8a7a56, SURF.cloth).log(0, 0.4, 0, 0.09, 0.29, 8);
  const pack = K.live(B, tx + 0.7, ty, tz + 0.3, 0.7); pack.rotation.z = 0.16;
  const g = LOOKS.pied, rig = buildGoat(g, rng('rs:goat:body')), e = { loose: true, pos: new THREE.Vector3(), goat: { mode: 'graze', look: null, graze: false, bleat: -9, kid: false } }, anim = new GoatAnim(rig, g.size, rng('rs:goat:anim'), e); K.group.add(rig.root);
  const s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, zone: 'deepwood', mode: 'move', alert: false }; let hop = -1, cry = 0, won = 0;
  const wolves = () => G.foes.filter((f) => f.id.startsWith('rs:goat:')), top = y0 + Q.high + 0.03, foot = [Q.x + 3.3, Q.z + 2.4], ids = Q.wolves.map((_, i) => 'rs:goat:' + i);
  K.spot({ id: 'pack', x: tx + 0.7, z: tz + 0.3, y: ty, r: 1.9, label: 'Look in the pack', when: () => K.is() && !K.is('got'), act() { K.set('got'); K.pay(tx + 0.7, ty + 0.3, tz + 0.3, 1); K.say('equip_leather', tx, ty, tz, 0.8); } });
  return {
    e,
    foes: () => (K.is() ? [] : Q.wolves.map(([dx, dz], i) => ({ id: ids[i], kind: 'wolf', x: Q.x + dx, z: Q.z + dz, yaw: toward(dx, dz, 0, 0), sight: 11, lead: !i, stay: true }))),
    sync() { const d = K.is(); hop = -1; won = 0; if (d) { s.x = tx; s.z = tz; s.y = ty; s.yaw = 2; } else { s.x = Q.x + 0.35; s.z = Q.z; s.y = top; s.yaw = 0.6; } e.pos.set(s.x, s.y, s.z); s.vx = s.vz = 0; },
    tick(dt) {
      const p = G.player, done = K.is(), W = wolves(), live = W.filter((f) => !f.dead); let to = null; e.goat.look = null; e.goat.graze = false; e.goat.mode = 'graze';
      if (!done) {
        const f = live.sort((a, b) => a.dist({ pos: e.pos }) - b.dist({ pos: e.pos }))[0]; if (f) { e.goat.look = f.pos; const w = toward(s.x, s.z, f.pos.x, f.pos.z); s.yaw += Math.atan2(Math.sin(w - s.yaw), Math.cos(w - s.yaw)) * Math.min(1, dt * 1.6); e.goat.mode = Math.hypot(f.pos.x - s.x, f.pos.z - s.z) < 5 ? 'bay' : 'wary'; }
        if (W.length === ids.length && !live.length && (won += dt) > 1.4) { K.set(); hop = 0; }
      }
      if ((cry -= dt) <= 0) { cry = done ? 9 + 6 * Math.random() : 2.6 + 2.5 * Math.random(); e.goat.bleat = G.t; K.say('goat_bleat', s.x, s.y, s.z, done ? 0.5 : 0.85); }
      s.vx = s.vz = 0;
      if (hop >= 0) { hop += dt / 0.8; const u = Math.min(1, hop), gy = K.y(...foot); s.x = Q.x + 0.35 + (foot[0] - Q.x - 0.35) * u; s.z = Q.z + (foot[1] - Q.z) * u; s.y = top + (gy - top) * u * u + Math.sin(u * Math.PI) * 0.7; s.yaw = toward(Q.x, Q.z, ...foot); if (u >= 1) { hop = -1; K.say('step_dirt', s.x, s.y, s.z, 0.8); } } else if (done) {
        const d = Math.hypot(tx - s.x, tz - s.z); if (d > 0.4) { to = toward(s.x, s.z, tx, tz); s.yaw += Math.atan2(Math.sin(to - s.yaw), Math.cos(to - s.yaw)) * Math.min(1, dt * 4); const v = 1.9; s.vx = -Math.sin(s.yaw) * v; s.vz = -Math.cos(s.yaw) * v; s.x += s.vx * dt; s.z += s.vz * dt; } else { e.goat.graze = near(s.x, s.z) > 3; if (!e.goat.graze) e.goat.look = p.pos; }
        s.y = K.y(s.x, s.z);
      }
      e.pos.set(s.x, s.y, s.z); anim.update(dt, s);
    },
  };
} });

/* ---- the lamps of the wood road */
export const LAMPS = { n: 9, gap: 25, from: 24, off: 3.4, high: 2.75, first: 0.9, step: 0.5, dark: 0.35 };
road({ id: 'lamps', region: 'deepwood', at: [-15, -628], far: 210, build(K) {
  const L = LAMPS, way = stretch('deepwood', 'main', -124.3, -550, 131.9, -706.3), M = K.M(9), list = [], glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 1.9, 0.62) });
  const lantern = (W) => { W.ink(IRON, SURF.plain).box(0, 0.16, 0, 0.13, 0.015, 0.13).box(0, -0.17, 0, 0.12, 0.02, 0.12).drum(0, 0.17, 0, 0.12, 0.02, 0.1, 4); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) W.box(x * 0.1, 0, z * 0.1, 0.012, 0.16, 0.012); return W; };
  for (let i = 0; i < L.n; i++) {
    let at = null; for (const ds of [0, 3, -3, 6, -6, 9, -9]) { for (const sd of i % 2 ? [-1, 1] : [1, -1]) { const q = way.at(L.from + i * L.gap + ds), x = q.x + q.rx * L.off * sd, z = q.z + q.rz * L.off * sd; if (K.clear(x, z, 0.8) && K.clear(q.x + q.rx * 1.9 * sd, q.z + q.rz * 1.9 * sd, 0.4)) { at = { x, z, sd, q }; break; } } if (at) break; }
    if (!at) { const q = way.at(L.from + i * L.gap); at = { x: q.x + q.rx * L.off, z: q.z + q.rz * L.off, sd: 1, q }; }
    const { x, z, sd, q } = at, y = K.y(x, z), yaw = Math.atan2(q.rz * sd, -q.rx * sd);   /* its arm, along its own x, over the road */
    M.at(x, y, z, yaw).ink(DARK, SURF.wood).box(0, L.high / 2 - 0.3, 0, 0.085, L.high / 2 + 0.3, 0.085).box(0.42, L.high - 0.08, 0, 0.5, 0.05, 0.05).ink(IRON, SURF.plain).box(0.84, L.high - 0.17, 0, 0.012, 0.06, 0.012); for (const k of [0, 1, 2]) M.ink(DARK, SURF.wood).box(0.12 + k * 0.1, L.high - 0.42 + k * 0.1, 0, 0.06, 0.06, 0.035);
    K.Z.circle(x, z, 0.12, y - 1, y + L.high);
    const hx = x + Math.cos(yaw) * 0.84, hz = z - Math.sin(yaw) * 0.84, hy = y + L.high - 0.42; if (i) lantern(M.at(hx, hy, hz, yaw));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), glass); f.scale.y = 1.5; f.position.set(hx, hy, hz); f.visible = false; K.group.add(f);
    const lamp = { x: hx, y: hy, z: hz, zone: 'deepwood', size: 1.7, lit: 0 }, glow = { zone: 'deepwood', x: hx, y: hy - 0.6, z: hz, glow: true, r: 0.55, reach: 17, color: [1, 0.6, 0.26], dim: 0 }; G.fx.lamps.push(lamp); GLOWS.push(glow);
    list.push({ x, y, z, hx, hy, hz, f, lamp, glow, yaw, on: false });
  }
  /* the first has blown down: it lies in the grass at its post's foot until it is hung up */
  const a = list[0], first = K.live(lantern(K.M(11)), a.hx, a.hy, a.hz, a.yaw), gx = a.x + Math.cos(a.yaw) * 0.75, gz = a.z - Math.sin(a.yaw) * 0.75, gy = K.y(gx, gz);
  /* and the last has a box on its post, for whoever keeps them */
  const e = list.at(-1), E = [e.x + Math.cos(e.yaw) * 0.2, e.z - Math.sin(e.yaw) * 0.2], box = K.M(12); box.at(0, 0, 0).ink(WOOD, SURF.wood).box(0, 0, 0.012, 0.15, 0.2, 0.012).ink(IRON, SURF.plain).box(0, 0, 0.03, 0.03, 0.03, 0.012);
  M.at(E[0], e.y + 1.2, E[1], e.yaw - Math.PI / 2).ink(WOOD, SURF.wood).box(0, 0, -0.13, 0.16, 0.21, 0.01).box(-0.15, 0, -0.06, 0.012, 0.21, 0.08).box(0.15, 0, -0.06, 0.012, 0.21, 0.08).box(0, 0.21, -0.06, 0.17, 0.012, 0.09).box(0, -0.21, -0.06, 0.17, 0.012, 0.09);
  K.still(M); let lit = -1e9, door = 0; const lid = K.live(box, E[0], e.y + 1.2, E[1], e.yaw + Math.PI / 2); lid.geometry.translate(0.15, 0, 0); const back = new THREE.Vector3(-0.15, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.yaw + Math.PI / 2); lid.position.add(back);
  const hang = () => { const h = K.is('hung'); first.position.set(h ? a.hx : gx, h ? a.hy : gy + 0.13, h ? a.hz : gz); first.rotation.z = h ? 0 : 1.45; const p = first.position; a.f.position.copy(p); a.lamp.x = p.x; a.lamp.y = p.y; a.lamp.z = p.z; a.glow.x = p.x; a.glow.z = p.z; a.glow.y = h ? p.y - 0.6 : p.y + 0.5; };
  K.spot({ id: 'hang', x: gx, z: gz, y: gy, r: 2.1, label: 'Hang the lamp back up', when: () => !K.is('hung'), act() { K.set('hung'); hang(); K.say('iron_pawl', a.hx, a.hy, a.hz, 0.6); } });
  K.spot({ id: 'light', x: gx, z: gz, y: gy, r: 2.1, label: 'Turn up the flame', when: () => K.is('hung') && !K.is(), act() {
    if (!night()) { G.emit('note', 'It is daylight. It will keep until dark.'); return; } lit = G.t; K.set(); } });
  return {
    list,
    sync() { lit = -1e9; hang(); door = K.is() ? 1 : 0; for (const q of list) q.on = false; },
    tick(dt) {
      const done = K.is(), dark = night(); let all = true;
      for (const [i, q] of list.entries()) {
        const on = !!done && dark && G.t - lit >= (i ? L.first + (i - 1) * L.step : 0.15); if (!on) all = false;
        if (on && !q.on && G.t - lit < 12) { K.say('torch_light', q.hx, q.hy, q.hz, 1); K.burst(q.hx, q.hy, q.hz, [2.4, 1.3, 0.4], 14, 1.4, 0.05); }
        q.on = on; const low = !i && !done;   /* the fallen one has not quite gone out: it is how it is found */
        q.f.visible = on || low; q.f.scale.set(low ? 0.6 : 1, low ? 0.7 : 1.5, low ? 0.6 : 1); q.lamp.lit = on ? 1 : low ? 0.4 : 0; const want = on ? 1 : low && dark ? 0.32 + 0.07 * Math.sin(G.t * 9) * Math.sin(G.t * 2.3) : 0; q.glow.dim += (want - q.glow.dim) * Math.min(1, dt * 5);
      }
      if (all && !K.is('paid')) { K.set('paid'); K.say('lock_open', E[0], e.y + 1.2, E[1], 1); K.pay(E[0] + Math.cos(e.yaw) * 0.3, e.y + 0.9, E[1] - Math.sin(e.yaw) * 0.3, 1, { yaw: e.yaw - Math.PI / 2 }); }
      door += ((K.is('paid') ? 1 : 0) - door) * Math.min(1, dt * 4); lid.rotation.y = e.yaw + Math.PI / 2 - door * 1.9;
    },
  };
} });

/* ---- the purse in the road */
export const RAM = { s: 170, half: 3.7, high: 6.9, L: 5.35, back: 1.32, pull: 13, dmg: 1.9, swing: 9, drop: 1.6 };
road({ id: 'purse', region: 'deepwood', at: [295, -790], build(K) {
  const way = stretch('deepwood', 'main', 142.6, -711.5, 385.3, -841.6), A = RAM; let q = way.at(A.s); for (const ds of [0, 4, -4, 8, -8, 12, -12, 16, -16, 20]) { const w = way.at(A.s + ds); if ([-1, 1].every((k) => K.clear(w.x + w.rx * A.half * k, w.z + w.rz * A.half * k, 0.6)) && [2, 5].every((d) => K.clear(w.x + w.ux * d, w.z + w.uz * d, 1.2))) { q = w; break; } }
  const M = K.M(13), yaw = Math.atan2(-q.rz, q.rx), gy = K.y(q.x, q.z), at = (r, u) => [q.x + q.rx * r + q.ux * u, q.z + q.rz * r + q.uz * u], beam = gy + A.high;
  /* two dead trees and a third laid across them: a gate, to anyone who sees it. Nobody is looking at it: there is a purse in the road */
  for (const k of [-1, 1]) { const [x, z] = at(A.half * k, 0), y = K.y(x, z); M.at(x, y, z, k).ink(0x5b5044, SURF.wood).drum(0, -0.5, 0, 0.34, 0.2, beam - y + 0.9, 8); for (const [h, a, l] of [[3.4, 1.2, 0.8], [5.1, 3.9, 1.1], [6.3, 0.2, 0.7]]) M.at(x + Math.cos(a) * l * 0.5, y + h, z - Math.sin(a) * l * 0.5, a).log(0, 0, 0, 0.06, l / 2 + 0.1, 5); K.Z.circle(x, z, 0.32, y - 1, y + A.high); }
  M.at(q.x, beam, q.z, yaw).ink(0x54493d, SURF.wood).log(0, 0, 0, 0.17, A.half + 0.7, 8); for (const k of [-1, 1]) M.ink(ROPE, SURF.cloth).log(k * A.half, 0, 0, 0.23, 0.12, 7).log(k * 0.75, 0, 0, 0.21, 0.06, 7);
  /* the cleat its rope is made fast to, on the near tree */
  const [px, pz] = at(-A.half, 0.4), py = K.y(px, pz); M.at(px, py, pz, yaw).ink(DARK, SURF.wood).box(0, 0.95, 0.06, 0.16, 0.03, 0.03);
  K.still(M);
  const G0 = K.M(14); G0.at(0, 0, 0).ink(0x65523b, SURF.wood); { const c = [0, -A.L, 0]; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = (i + 1) / 9 * Math.PI * 2, r = 0.31, P = (t, z) => [Math.cos(t) * r + c[0], Math.sin(t) * r + c[1], z]; G0.quad(P(a, -1.35), P(b, -1.35), P(b, 1.35), P(a, 1.35)); G0.ink(0xb39465, SURF.wood).tri(P(b, 1.35), P(a, 1.35).map((v, j) => (j === 2 ? 1.62 : v * 1)), [0, c[1], 1.62]).tri(P(a, 1.35), P(b, 1.35), [0, c[1], 1.62]).tri(P(b, -1.35), P(a, -1.35), [0, c[1], -1.35]).ink(0x65523b, SURF.wood); } }
  G0.ink(ROPE, SURF.cloth); for (const k of [-1, 1]) G0.box(k * 0.75, -A.L / 2, 0, 0.022, A.L / 2, 0.022).box(k * 0.4, -A.L + 0.3, 0, 0.4, 0.03, 0.03);
  const ram = K.live(G0, q.x, beam, q.z, yaw);   /* hung by its ropes; its length lies along the road */
  /* and as it lies afterwards, off the road */
  const F = K.M(15); F.at(0, 0, 0).ink(0x65523b, SURF.wood).log(0, 0.28, 0, 0.31, 1.45, 9).ink(ROPE, SURF.cloth).box(0.4, 0.05, 0.5, 0.5, 0.03, 0.03, 0.6).box(-0.5, 0.05, 0.45, 0.4, 0.03, 0.03, -0.4); const [fx, fz] = at(A.half - 0.9, 3.4), fell = K.live(F, fx, K.y(fx, fz), fz, yaw + 1.2), lies = K.Z.box(fx, fz, 1.45, 0.3, yaw + 1.2, gy - 1, K.y(fx, fz) + 0.58); lies.dead = true;
  /* the rope it is held back by, from the log to the cleat on the near tree, and the thread from the cleat to the purse */
  const line = (r, hex) => { const m = K.M(16); m.at(0, 0, 0).ink(hex, SURF.cloth).box(0, 0, 0.5, r, r, 0.5); return K.live(m, 0, 0, 0); }, lay = (m, a, b) => { m.position.set(...a); m.lookAt(b[0], b[1], b[2]); m.scale.z = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); }, rope = line(0.02, ROPE), rope2 = line(0.02, ROPE), thread = line(0.005, 0xcfc4a4);
  const B = K.M(17); B.at(0, 0, 0).ink(0x7a4f2a, SURF.cloth).drum(0, 0, 0, 0.13, 0.15, 0.1, 9, false).drum(0, 0.1, 0, 0.15, 0.05, 0.09, 9, false).drum(0, 0.19, 0, 0.05, 0.085, 0.05, 9).ink(0xd9b95a, SURF.plain); for (const [x, z] of [[0.2, 0.07], [0.25, -0.05], [0.17, -0.13]]) B.drum(x, 0.004, z, 0.035, 0.035, 0.01, 8); const bag = K.live(B, q.x, gy + 0.02, q.z, 1);
  let th = A.back, w = 0, go = -1, hit = false, came = false, warned = false; const mine = () => G.foes.filter((f) => f.id.startsWith('rs:purse:'));
  const spring = (loose) => { K.set('sprung', loose ? 'loose' : 'taken'); go = G.t; w = 0; hit = false; came = false; K.say(loose ? 'rope_creak' : 'lock_snap', px, py + 1, pz, 1); K.say('rope_creak', q.x, beam, q.z, 1); rope.visible = rope2.visible = thread.visible = false; };
  const take = () => { K.set('got'); bag.visible = false; K.pay(q.x, gy + 0.1, q.z, 1, { up: 0.2 }); };
  K.spot({ id: 'bag', x: q.x, z: q.z, y: gy, r: 1.5, label: 'Take the purse', when: () => !K.is('got') && (go < 0 || G.t - go > A.swing), act() { if (!K.is('sprung')) spring(false); take(); } });
  K.spot({ id: 'rope', x: px, z: pz, y: py, r: 1.7, label: 'Loose the rope', when: () => !K.is('sprung'), act() { spring(true); } });
  const pose = () => { const [cx, cz] = at(0, Math.sin(th) * A.L), y = beam - Math.cos(th) * A.L; ram.rotation.x = th * Math.sign(G0sign); if (rope.visible) { const top = at(-A.half, 0); lay(rope, [cx, y, cz], [top[0], beam + 0.2, top[1]]); lay(rope2, [top[0] + q.ux * 0.3, beam + 0.2, top[1] + q.uz * 0.3], [px, py + 0.95, pz]); lay(thread, [px, py + 0.95, pz], [q.x, gy + 0.2, q.z]); } return [cx, y, cz]; };
  const G0sign = (() => { const v = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); return v.x * q.ux + v.z * q.uz > 0 ? -1 : 1; })();   /* which way about its beam is on along the road */
  return {
    q, cleat: [px, pz], ang: () => th,
    foes: () => (K.is('got') ? [] : [[-1, 13, 'axe'], [1, 15, 'sword']].map(([k, r, weapon], i) => { const [x, z] = at(r * k, 4 - i * 9); return { id: 'rs:purse:' + i, kind: 'bandit', x, z, yaw: toward(x, z, q.x, q.z), shield: !!i, weapon, sight: 6, stay: true, lead: !i }; })),
    sync() { const sp = !!K.is('sprung'); go = -1; th = sp ? 0 : A.back; w = 0; came = sp; ram.visible = !sp; fell.visible = sp; lies.dead = !sp; rope.visible = rope2.visible = thread.visible = !sp; bag.visible = !K.is('got'); warned = false; pose(); },
    tick(dt) {
      if (go < 0) { if (!K.is('sprung') && !warned && near(q.x, q.z) < 11) { warned = true; K.say('rope_creak', q.x, beam, q.z, 0.9); } return; }
      const t = G.t - go, p = G.player; for (let i = 0; i < 4; i++) { w += (-A.pull / A.L * Math.sin(th) * 1.6 - w * 0.28) * dt / 4; th += w * dt / 4; }
      const [cx, cy, cz] = pose();
      /* it is felt once, by one who stands in its way and is not rolling: a blow of theirs, that no guard stops */
      const along = (p.pos.x - cx) * q.ux + (p.pos.z - cz) * q.uz, across = (p.pos.x - cx) * q.rx + (p.pos.z - cz) * q.rz;
      if (!hit && Math.abs(w) > 0.6 && Math.abs(along) < 1.75 && Math.abs(across) < 0.62 && cy - 0.35 < p.pos.y + 1.75 && cy + 0.35 > p.pos.y) {
        const f = mine()[0]; if (f && strike(f, p, { dmg: A.dmg, post: 6, big: true, unblockable: true, parry: false, stop: 0.09 }, { hit: new Set(), n: Math.floor(go * 10) }, new THREE.Vector3(p.pos.x, p.pos.y + 1.2, p.pos.z), p.pos.x - Math.sign(w) * q.ux * 3, p.pos.z - Math.sign(w) * q.uz * 3) !== 'dodge') { hit = true; K.say('body_slam', cx, cy, cz, 0.9); } }
      if (Math.floor(t * 0.62) !== Math.floor((t - dt) * 0.62)) K.say('rope_creak', q.x, beam, q.z, 0.7); if (t > 0.7 && t - dt <= 0.7) K.say('swing_heavy', cx, cy, cz, 1);
      if (!came && t > A.drop) { came = true; for (const f of mine()) if (!f.dead && f.ai !== 'fight') f.aggro(true); }
      if (t > A.swing) { go = -1; ram.visible = false; fell.visible = true; lies.dead = false; K.say('rock_hit', fx, gy, fz, 0.8); K.burst(fx, gy + 0.3, fz, [0.25, 0.2, 0.14], 16, 1.6, 0.12); }
    },
  };
} });
