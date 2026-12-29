/* global THREE */
// Something to use a gate's cast on that is not a fight (Session 3912; game/gatecast.js): on the links `gate-cast-wind` and `gate-cast-water` alone,
// where the world's flag `gatecast_wind` or `gatecast_water` is set. One small stone house on the practice field with something lying in it, and one way
// in. On the wind's link a wheel of three boards turns in the doorway and lets nobody by until the air stops. On the water's its floor is a bed of
// glowing coals (world/hotground.js), until a spring rises by it. On the stone's (`gatecast_stone`; Session 4071) an iron gate falls in the doorway before whoever comes to it, and is held up by a standing stone that is under it, and jams there. It is a test's furniture, to be moved or thrown away freely, and saves nothing.
import { G, say } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { heightAt } from './land.js';
import { Zones } from './collide.js';
import { hotPatch } from './hotground.js';
import { Mesher, SURF } from './kit.js';
import { GUESTS, KINDS } from '../actors/foes.js';
import { GateCast } from '../game/gatecast.js';
import { damp } from '../core/util.js';
import { RingCast } from '../game/ringcast.js';

/* the house's middle, half its inside, its walls' thickness and height; the doorway is in its east wall, `door` half as wide */
export const HOUSE = { x: 586, z: 597, half: 2.6, wall: 0.45, h: 4.3, door: 1.7, lintel: 3.9 };
const WHEEL = { hub: 2.45, r: 1.62, speed: 3.1 }, TAU = Math.PI * 2, X1 = HOUSE.x + HOUSE.half + HOUSE.wall / 2;
let gate = null, fell = 0, dropV = 0, jam = 0, made = null, kind = null, wheel = null, stop = null, bed = null, spin = WHEEL.speed, open = false; const solids = [], fires = [];

function build() {
  const H = HOUSE, Z = Zones.vale, o = H.half + H.wall, M = new Mesher(3912), STONE = 0x9a917e, PALE = 0xb4aa92, inn = () => !!kind;
  let lo = 1e9, y = -1e9; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const g = heightAt(H.x + a * o, H.z + b * o); lo = Math.min(lo, g); y = Math.max(y, g); } y += 0.6 /* over the grass */; lo -= 1; H.y = y;
  const wall = (x, z, hx, hz, y0, y1) => { M.at(x, 0, z).ink(STONE, SURF.stone, 0.05).box(0, (y0 + y1) / 2, 0, hx, (y1 - y0) / 2, hz); const s = Z.box(x, z, hx, hz, 0, y0, y1); solids.push(s); return s; }, t = H.wall / 2, m = H.half + t, side = (o - H.door) / 2;
  wall(H.x - m, H.z, t, o, lo, y + H.h); wall(H.x, H.z - m, H.half, t, lo, y + H.h); wall(H.x, H.z + m, H.half, t, lo, y + H.h);
  wall(H.x + m, H.z - H.door - side, t, side, lo, y + H.h); wall(H.x + m, H.z + H.door + side, t, side, lo, y + H.h); wall(H.x + m, H.z, t, H.door, y + H.lintel, y + H.h);
  M.at(H.x, 0, H.z).ink(PALE, SURF.stone, 0.05).box(0, y + H.h + 0.14, 0, o + 0.2, 0.14, o + 0.2); solids.push(Z.box(H.x, H.z, o + 0.2, o + 0.2, 0, y + H.h, y + H.h + 0.28)); Z.floor(H.x, H.z, o + 0.2, o + 0.2, 0, y + H.h + 0.28, true).in = inn;
  M.ink(PALE, SURF.stone, 0.06).box(0, (lo + y) / 2, 0, o, (y - lo) / 2, o); Z.floor(H.x, H.z, o, o, 0, y).in = inn;
  for (let i = 0; i < 2; i++) { const h = y - 0.21 * (i + 1); M.box(o + 0.22 + i * 0.44, (lo + h) / 2, 0, 0.22, (h - lo) / 2, H.door + 0.25); Z.floor(H.x + o + 0.22 + i * 0.44, H.z, 0.22, H.door + 0.25, 0, h).in = inn; }
  made = new THREE.Group(); made.name = 'gatecast-yard'; made.add(M.mesh('gatecast-yard')); G.scene.add(made);
  /* the wheel: three boards on a hub, that turn across the way in. It comes to rest with a gap under the hub, and one who is in has the way out for good */
  { const W = new Mesher(3913); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = Math.cos(a), s = Math.sin(a), q = (r, w, x) => [x, c * r - s * w, s * r + c * w]; W.at(0, 0, 0).ink(0x6b563f, SURF.wood, 0.1); for (const x of [-0.05, 0.05]) { const f = [q(0.1, -0.2, x), q(WHEEL.r, -0.36, x), q(WHEEL.r, 0.36, x), q(0.1, 0.2, x)]; if (x > 0) W.quad(...f); else W.quad(f[3], f[2], f[1], f[0]); } W.ink(0x3a3d40, SURF.plain, 0.05); const tip = q(WHEEL.r - 0.08, 0, 0); W.box(tip[0], tip[1], tip[2], 0.075, 0.09, 0.09); }
    W.ink(0x3a3d40, SURF.plain, 0.05).box(0, 0, 0, 0.16, 0.16, 0.16); wheel = new THREE.Group(); wheel.add(W.mesh('gatecast-wheel')); wheel.position.set(X1, y + WHEEL.hub, H.z); made.add(wheel);
    const B = new Mesher(3914); B.at(X1, y + WHEEL.hub, H.z).ink(0x3a3d40, SURF.plain, 0.05).box(0.2, 0, 0, 0.03, 0.05, H.door); wheel.bar = B.mesh('gatecast-bar'); made.add(wheel.bar); stop = Z.box(X1, H.z, 0.16, H.door, 0, y - 1, y + H.lintel); }
  /* the falling gate: bars in a frame, hung in the head of the door */
  { const B = new Mesher(3917), D = H.door; B.at(0, 0, 0).ink(0x34363a, SURF.plain, 0.08); for (let i = 0; i <= 8; i++) { const z = -D + 0.08 + i * (2 * D - 0.16) / 8; B.box(0, H.lintel / 2, z, 0.035, H.lintel / 2, 0.035); B.box(0, 0.02, z, 0.02, 0.1, 0.02); } for (const h of [0.4, 1.4, 2.4, 3.4]) B.box(0.03, h, 0, 0.03, 0.05, D - 0.02); gate = B.mesh('gatecast-gate'); gate.matrixAutoUpdate = true; gate.position.set(X1, y, H.z); gate.y0 = y; made.add(gate); gate.stop = Z.box(X1, H.z, 0.12, D, 0, y - 1, y + H.lintel); }
  /* the coals: what glows says so, and burns (Session 3685) */
  { const C = new Mesher(3915), n = 22; bed = new THREE.Group(); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const s = H.half / n; C.at(H.x - H.half + (i * 2 + 1) * s, y, H.z - H.half + (j * 2 + 1) * s, C.rnd() * 3); const u = C.rnd(); C.ink(u < 0.07 ? 0xff5a18 : u < 0.55 ? 0x9c2408 : 0x1c1512, u < 0.07 ? SURF.ember : SURF.plain, 0.25).box(0, 0.03 + C.rnd() * 0.05, 0, s * 0.95, 0.07, s * 0.95, C.rnd()); }
    bed.add(bed.hot = C.mesh('gatecast-coals')); const D = new Mesher(3916); for (let i = 0; i < 90; i++) { D.at(H.x + (D.rnd() * 2 - 1) * H.half * 0.94, y, H.z + (D.rnd() * 2 - 1) * H.half * 0.94, D.rnd() * 3); D.ink(D.rnd() < 0.5 ? 0x24211f : 0x3b3735, SURF.stone, 0.12).box(0, 0.03, 0, 0.2, 0.05, 0.17); } bed.add(bed.cold = D.mesh('gatecast-cinders')); made.add(bed);
    hotPatch(Z, { x: H.x, z: H.z, hx: H.half, hz: H.half, y: y + 0.08, quenched: () => { bed.patch.out = Infinity; lit(false); } }); bed.patch = Z.hot[Z.hot.length - 1];
    for (const [a, b] of [[-1.5, -1.5], [1.5, -1.3], [-1.3, 1.5], [1.6, 1.5]]) fires.push({ x: H.x + a, y: y + 0.15, z: H.z + b, r: 0.8, zone: 'vale', amber: false }); }
}
/* the coals burning or out, with the fires over them */
function lit(on) { bed.hot.visible = on; bed.cold.visible = !on; for (const f of fires) { const L = G.fx.fires, i = L.indexOf(f); if (on && i < 0) L.push(f); else if (!on && i >= 0) L.splice(i, 1); } }
function show(k) {
  kind = k; if (k && !made) build(); if (!made) return; made.visible = !!k; for (const s of solids) s.dead = !k;
  gate.visible = k === 'stone'; gate.stop.dead = true; fell = 1; dropV = jam = 0;
  const w = k === 'wind'; wheel.visible = wheel.bar.visible = w; stop.dead = !w; spin = WHEEL.speed; open = false;
  bed.visible = k === 'water'; bed.patch.out = k === 'water' ? 0 : Infinity; lit(k === 'water');
}
let telling = null;
/* it hangs with its foot in the head of the door, falls as one comes within three metres (a ring called up four from it has a stone in the door), and goes slowly up again when they have gone; what stands under it holds it, and after a second it is jammed there for good */
function falling(dt) {
  const p = G.player, H = HOUSE, up = H.lintel - 0.35, d = Math.hypot(p.pos.x - X1, p.pos.z - H.z), within = Math.abs(p.pos.x - H.x) < H.half + 0.1 && Math.abs(p.pos.z - H.z) < H.half + 0.1; let low = 0; for (const z of [-1.2, -0.6, 0, 0.6, 1.2]) { const t = RingCast.stands('vale', X1, H.z + z, 1.1); if (t !== null) low = Math.max(low, t - gate.y0); }
  let h = fell * up; if (within) open = true; if (open || jam > 1) h = Math.max(h, Math.min(up, h + dt * 1.2)); else if (d < 3 || dropV < 0) { const was = h; dropV = Math.min(dropV, -4) - 26 * dt; h += dropV * dt; const foot = Math.min(up, low); if (h <= foot) { if (was > foot) { say(low ? 'rock_hit' : 'door', gate.position); G.cam?.shake(0.25); } h = Math.max(foot, 0); dropV = d < 3 ? -0.01 : 0; if (low > 1) jam += dt; } } else h = Math.min(up, h + dt * 0.8);
  fell = h / up; gate.position.y = gate.y0 + h; gate.scale.y = (H.lintel - h) / H.lintel; /* (drawn up into the head of the door, and never out through its roof) */ gate.stop.y0 = gate.y0 + h - 0.1; gate.stop.dead = h > 1.9;
}
export const Yard = {
  get open() { return open; },
  update(dt) {
    const k = G.region !== 'vale' || !G.built ? null : flag('gatecast_wind') ? 'wind' : flag('gatecast_water') ? 'water' : flag('gatecast_stone') ? 'stone' : null; if (k !== kind || (k && telling !== S.w)) { telling = S.w; show(k); }
    if (made) made.visible = !!kind && G.zone === 'vale'; if (kind === 'stone' && dt > 0) falling(dt); if (kind !== 'wind' || !(dt > 0)) return;
    const p = G.player, H = HOUSE, L = GateCast.live, still = !!L && L.id === 'still' && Math.hypot(L.x - X1, L.z - H.z) < L.r, within = Math.abs(p.pos.x - H.x) < H.half + 0.1 && Math.abs(p.pos.z - H.z) < H.half + 0.1, by = Math.abs(p.pos.x - X1) < 0.85 && Math.abs(p.pos.z - H.z) < H.door + 0.2;
    if (within && !open) { open = true; say('door', wheel.position); }   /* nobody is ever shut in */
    if (still || open || (by && stop.dead)) {
      /* it runs down and settles where there is a gap at the bottom: a board straight up */
      spin = damp(spin, 0, 7, dt); let a = wheel.rotation.x + spin * dt; if (spin < 0.6) { const to = Math.round(a / (TAU / 3)) * (TAU / 3); a = damp(a, to, 8, dt); if (Math.abs(a - to) < 0.06) stop.dead = true; } wheel.rotation.x = a;
    } else { stop.dead = false; spin = damp(spin, WHEEL.speed, 1.6, dt); wheel.rotation.x = (wheel.rotation.x + spin * dt) % TAU; }
  },
};
GateCast.props.push(Yard);
G.gatecastYard = Yard;

/* who is on the field: outlaws thirty metres ahead, who have not seen you */
const who = (f, id, kind, x, z, more) => { GUESTS['gatecast:' + id] = { k: KINDS[kind], flag: f, row: () => ({ id: 'gatecast:' + id, kind, x, z, yaw: Math.PI, ...more }) }; };
who('gatecast_wind', 'a0', 'archer', 594, 570); who('gatecast_wind', 'a1', 'archer', 600, 567); who('gatecast_wind', 'a2', 'archer', 606, 570); who('gatecast_wind', 's', 'bandit', 601, 574, { weapon: 'sword' });
who('gatecast_water', 's0', 'bandit', 600, 572, { shield: true, weapon: 'sword' }); who('gatecast_water', 's1', 'bandit', 604, 570, { weapon: 'axe' }); who('gatecast_water', 's2', 'bandit', 596, 570, { weapon: 'sword' });
/* on the links with both spells, two more who come close: what is thrown down and what is frozen is seen on several at once (Session 3982) */
who('gatecast_both', 'c0', 'bandit', 597, 575, { weapon: 'axe' }); who('gatecast_both', 'c1', 'bandit', 604, 574, { shield: true, weapon: 'sword' });
/* and on the stone's: four with blades, and an archer behind them (Session 4071) */
who('gatecast_stone', 'r0', 'bandit', 599, 572, { weapon: 'axe' }); who('gatecast_stone', 'r1', 'bandit', 603, 571, { shield: true, weapon: 'sword' }); who('gatecast_stone', 'r2', 'bandit', 596, 571, { weapon: 'sword' }); who('gatecast_stone', 'r3', 'bandit', 606, 573, { weapon: 'sword' }); who('gatecast_stone', 'r4', 'archer', 601, 564);
