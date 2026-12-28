/* global THREE */
// Two of the four small things on the Deepwood's road (Session 3870; world/roadside.js). The toll before them is roadside-toll.js, and the purse after
// them roadside-purse.js (Session 3899). In the order one meets them from the vale:
//   the goat        on a rock, with three wolves sitting under it. Rid of them it comes down, goes where it was going, and stands on what was dropped there
//   the lamps       nine on posts, down six hundred metres of wood with nothing else in it; dead, because the first is off its hook. Hung up and lit after dark it
//                   lights the next, and that the next, to the end. They are lit every night from then on
import { G, say } from '../game/ctx.js';
import { SURF } from './kit.js';
import { GLOWS } from './cavedark.js';
import { buildGoat, GoatAnim, LOOKS } from '../actors/goat.js';
import { rng } from '../core/util.js';
import { near, night, road, stretch, toward } from './roadside.js';

const WOOD = 0x5f4c36, DARK = 0x43362a, IRON = 0x3a3c40;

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
  const g = LOOKS.pied, rig = buildGoat(g, 'rs:goat:body'), e = { loose: true, pos: new THREE.Vector3(), goat: { mode: 'graze', look: null, graze: false, bleat: -9, kid: false } }, anim = new GoatAnim(rig, g.size, rng('rs:goat:anim'), e); K.group.add(rig.root);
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
