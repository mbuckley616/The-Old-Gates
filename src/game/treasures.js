/* global THREE */
// What the eight treasures do (Session 3859). Michael, 28 Dec 2026, of a chest at the end of a fine place: "i don't really feel like a
// single chest is worth it? … it feels somewhat wasted on a single standard chest." What each is and says is a row of ITEMS (state.js),
// where it lies is `TREASURE` (loot.js), and how it looks is actors/treasure-shapes.js. Each does one small thing, and none does more harm:
//   the Captain's Needle     at sea, lights run out over the water toward the nearest place whose treasure is not yet taken
//   the Cloak of Five Rings  a glide sinks SOAR.sink of what it did, for SOAR.cost of the magicka, and leaves a pale line on the air
//   the Lightkeeper's Lantern  a light at the belt, both hands free; cold, it only glimmers
//   the Swallowtail Bow      an arrow that is done comes back to the hand, and the draw costs no stamina (`p.easy`)
//   the Stillwater Shield    an arrow or a dart that is guarded goes back to who sent it, for the harm it would have done you, and costs no stamina (`p.mirror`)
//   the Cragsman's Gloves    a ledge is taken quicker and for no stamina, and out of a fall of any speed; never a higher one
//   the Otterskin Boots      a faster swim, a hard one for no stamina, and shallows hold you less
//   the Dawn Circlet         nothing: it is worth a great deal
// The first five run down and are fed by embers (state.js, "embers"); the gloves and the boots are only well made. Nothing here is on
// a link's flag: it is the game's. All numbers are first guesses. Nothing is saved but what the chests and the charge already are.
import { G, say } from './ctx.js';
import { ITEMS, S, blowsLeft, cool, give, warmth } from './state.js';
import { Shots } from './shots.js';
import { TREASURE, treasureLeft } from './loot.js';
import { SEA } from '../world/sea.js';
import { THINGS } from '../world/seachart.js';
import { Swell } from '../world/swell.js';
import { GLOWS } from '../world/cavedark.js';
import { isOpen } from '../world/collide.js';
import { heldItem } from '../actors/rig.js';
import { thing } from '../actors/things.js';
import { U } from '../render/shared.js';
import '../actors/treasure-shapes.js';

const V3 = THREE.Vector3, _a = new V3(), _b = new V3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _e = new THREE.Euler();
/* `every`: seconds of use to a charge */
export const SOAR = { sink: 0.5, cost: 0.67, every: 4 }, LAMP = { every: 24, r: 0.42, cold: 0.09, reach: 20, dark: 0.35 }, NEEDLE = { every: 30, near: 130, gap: 0.022, far: 62 }, GRIP = 0.34, HOME = { speed: 17, more: 26 };
/* each place at sea, and the chest that is what one came for */
export const LEFT = { light: ['sea-light'], perch: ['sea-perch'], rings: ['sea-rings'], town: ['sea-town-deep'], fog: ['sea-fog-last'] /* (the axe's: world/fogtie.js; Session 3851) */, ice: ['sea:ice'] };

const on = (slot, id) => S.c.equip[slot] === id, warm = (id) => blowsLeft(id) > 0;
const used = {};   /* seconds used of the charge now running, by the thing: not worth saving */
const burn = (id, dt, every) => { used[id] = (used[id] || 0) + dt; if (used[id] >= every) { used[id] = 0; cool(id); } };

/* ---- what hangs at the belt: the lantern on the right, the needle on the left, each upright whatever the hips do, and swinging a little */
const Belt = {
  id: null, m: null, rig: null, flame: null, vx: 0, vz: 0,
  hang(p, id) {
    if (this.id === id && this.rig === p.rig) return;
    if (this.m) { this.m.parent?.remove(this.m); this.m.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); } this.m = this.flame = null; this.id = id; this.rig = p.rig;
    if (!id || !p.rig?.bones?.hips) return;
    const m = thing(id), g = new THREE.Group(); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, k = (id === 'keepers_lantern' ? 0.2 : 0.1) / (b.max.y - b.min.y);
    m.scale.setScalar(k); m.position.y = -b.max.y * k; m.matrixAutoUpdate = true; m.castShadow = true; g.add(m); g.name = 'belt-treasure';
    if (id === 'keepers_lantern') { this.flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.flame.scale.y = 1.7; this.flame.position.y = -0.125; g.add(this.flame); }
    const r = p.rig.rest?.hips; g.position.set(id === 'keepers_lantern' ? 0.125 : -0.125, (r ? 0.995 - r.y : 0), id === 'keepers_lantern' ? -0.15 : -0.13); p.rig.bones.hips.add(g); this.m = g;
  },
  update(p, dt, k) {
    if (!this.m) return; const g = this.m, h = Math.min(dt, 0.1);
    this.vx += (p.vel.x - this.vx) * (1 - Math.exp(-5 * h)); this.vz += (p.vel.z - this.vz) * (1 - Math.exp(-5 * h));
    /* in the body's own frame: it hangs back from a start and on from a stop, and rocks with the stride */
    const ax = p.vel.x - this.vx, az = p.vel.z - this.vz, sp = Math.hypot(p.vel.x, p.vel.z), ahead = ax * p.fx + az * p.fz, side = ax * -p.fz + az * p.fx, rock = Math.min(1, sp / 5) * 0.13 * Math.sin(G.t * 11);
    g.parent.getWorldQuaternion(_q).invert(); _r.setFromEuler(_e.set(Math.max(-0.6, Math.min(0.6, -ahead * 0.12 - sp * 0.02 + rock)), p.yaw, Math.max(-0.5, Math.min(0.5, side * 0.1)), 'YXZ')); g.quaternion.copy(_q).multiply(_r);
    if (this.flame) { const f = k * (0.92 + 0.08 * Math.sin(G.t * 13) * Math.sin(G.t * 7.3)); this.flame.material.color.setRGB(0.3 + 2.4 * f, 0.18 + 1.5 * f, 0.08 + 0.6 * f); }
  },
};
/* ---- the lantern's light: one of the lights that are no fire (world/cavedark.js), wherever the belt is */
const lamp = { zone: '', x: 0, y: 0, z: 0, glow: true, dark: 1, r: LAMP.r, reach: LAMP.reach, color: [1.0, 0.72, 0.4], own: null, took(l) { this.own = l; } };
function lantern(p, dt) {
  const worn = on('charm', 'keepers_lantern') && !p.dead, i = GLOWS.indexOf(lamp), dark = isOpen(G.zone) ? Math.max(U.uNight.value, G.gloom || 0) : 1, w = warm('keepers_lantern');
  if (worn && i < 0) GLOWS.push(lamp); else if (!worn && i >= 0) { GLOWS.splice(i, 1); lamp.own = null; }
  if (!worn) return 0;
  lamp.zone = p.zone; lamp.r = w ? LAMP.r : LAMP.cold; lamp.x = p.pos.x + p.fx * 0.15 - p.fz * 0.75; lamp.z = p.pos.z + p.fz * 0.15 + p.fx * 0.75; lamp.y = p.pos.y + 0.75;
  if (lamp.own) lamp.own.position.set(lamp.x, lamp.y + 0.5, lamp.z);
  if (w && dark > LAMP.dark) burn('keepers_lantern', dt, LAMP.every);
  return w ? 0.35 + 0.65 * dark : 0.12;
}
/* ---- the needle: which of the sea's places still holds what one came for, and the lights that go out toward it */
export function bearing(p) {
  if (p.zone !== 'sea') return null; const X = p.pos.x + SEA.origin[0], Z = p.pos.z + SEA.origin[1]; let best = null, bd = 1e9;
  for (const k in LEFT) { if (LEFT[k].every((id) => S.w.taken['chest:' + id] && !(TREASURE[id] && treasureLeft({ id, treasure: true }, S.w.taken)))) continue; const d = Math.hypot(THINGS[k].x - X, THINGS[k].z - Z); if (d < bd) { bd = d; best = k; } }
  return best && bd > NEEDLE.near ? { id: best, d: bd, x: (THINGS[best].x - X) / bd, z: (THINGS[best].z - Z) / bd } : null;
}
let needleT = 0; const from = new V3(), going = new V3();
function needle(p, dt) {
  /* they go with whoever stands on a ship under way, or the line would trail away behind her */
  going.copy(p.pos).sub(from).multiplyScalar(1 / Math.max(dt, 1e-3)); if (going.length() > 45) going.set(0, 0, 0); from.copy(p.pos);
  if (!on('charm', 'captains_needle') || !warm('captains_needle') || p.dead) return; const b = bearing(p); if (!b) return;
  burn('captains_needle', dt, NEEDLE.every); needleT -= dt; if (needleT < -0.5) needleT = 0;
  /* from the chest down to the water, the further off the higher one stands */
  const up = Math.max(0, p.pos.y), down = 34 + up * 1.8, far = Math.max(NEEDLE.far, down + 24);
  while (needleT <= 0) {
    needleT += NEEDLE.gap; const d = 1.5 + Math.pow(Math.random(), 1.2) * far, x = p.pos.x + b.x * d, z = p.pos.z + b.z * d, k = Math.min(1, d / down), y = (p.pos.y + 1.15) * (1 - k) + (Swell.at(x, z) + 0.7) * k, w = 0.12 + d * 0.004, l = 1 - U.uNight.value, s = 1 + 1.1 * l, c = 1 + 1.6 * l;   /* by day the sea behind them is as bright as they are, so they are larger then and shine the harder (Session 3874) */
    G.fx?.glow.emit(x + (Math.random() - 0.5) * w, y, z + (Math.random() - 0.5) * w, going.x + b.x * 7, 0.1, going.z + b.z * 7, 1.3, (0.1 + d * 0.008) * s, 0.8 * c, 1.9 * c, 2.6 * c, 1, 0, 0);
  }
}
/* ---- the cloak: how it is with a glider in it */
function soaring(p, dt) {
  const w = on('cloak', 'rings_cloak') && warm('rings_cloak'); p.soar = w ? SOAR.sink : 1; p.buoy = w ? SOAR.cost : 1; if (!w || !p.gliding) return;
  burn('rings_cloak', dt, SOAR.every);
  if (Math.random() < dt * 40) for (const s of [1, -1]) G.fx?.glow.emit(p.pos.x - p.fz * s * 0.55 - p.fx * 0.3, p.pos.y + 1.0 + Math.random() * 0.1, p.pos.z + p.fx * s * 0.55 - p.fz * 0.3, 0, 0.05, 0, 1.3, 0.05, 1.5, 1.35, 0.9, 0.55, 0, 0.5);
}
/* ---- the bow: an arrow on its way home, through whatever stands between */
const homing = [];
function fetch(s) {
  const m = heldItem('arrow'); m.position.copy(s.p); G.scene.add(m); homing.push({ m, p: s.p.clone(), zone: s.zone, t: 0, c: S.c }); return true;
}
function comeHome(p, dt) {
  for (let i = homing.length - 1; i >= 0; i--) {
    const h = homing[i]; h.t += dt; let had = h.c === S.c && (p.dead || h.zone !== p.zone || h.t > 4);
    if (h.c === S.c && !had) {
      if (!p.anim.hand(-1, _a)) _a.set(p.pos.x, p.pos.y + 1.2, p.pos.z); _b.copy(_a).sub(h.p); const d = _b.length(), step = (HOME.speed + HOME.more * h.t) * dt;
      if (d <= step + 0.25) had = true; else { _b.multiplyScalar(1 / d); h.p.addScaledVector(_b, step); h.m.position.copy(h.p); h.m.quaternion.setFromUnitVectors(_e2, _b); if (Math.random() < 0.8) G.fx?.glow.emit(h.p.x, h.p.y, h.p.z, 0, 0, 0, 0.45, 0.045, 0.5, 0.9, 1.7, 0.7); }
    }
    if (had || h.c !== S.c) { h.m.parent?.remove(h.m); homing.splice(i, 1); if (had) { give('arrow', 1, true); if (!p.dead && h.zone === p.zone) say('pickup', p.pos, 0.35); } }
  }
}
const _e2 = new V3(0, 0, -1);
/* what the loosed arrow is told (game/play.js): one charge an arrow, and nothing when it is cold */
function arrow() { if (!on('weapon', 'swallow_bow') || !warm('swallow_bow')) return null; cool('swallow_bow'); return { fetch }; }
/* ---- the shield: true if the shot was sent back (game/shots.js asks it of one who has just guarded it) */
function returns(s) {
  const p = G.player, f = s.att; if (!on('shield', 'still_shield') || !p.shield || !warm('still_shield') || !f || f === p) return false;
  cool('still_shield'); _a.copy(s.p).addScaledVector(_b.set(p.fx, 0, p.fz), 0.35); const to = new V3();
  if (f.centre) f.centre(to); else to.set(f.pos.x, f.pos.y + 1, f.pos.z);
  const v = Math.max(26, s.v.length()), vel = s.def.dart ? to.sub(_a).setLength(v) : Shots.aim(_a, to, v, new V3());
  Shots.loose(p, _a, vel, { name: s.def.name, shot: true, dart: s.def.dart, word: s.def.word, color: s.def.color, skill: 'guard', dmg: (f.power || 10) * s.def.dmg * (s.charge || 1) / Math.max(1, p.power), post: s.def.post, stop: 0.04 }, 1);
  G.fx?.ring(_a.x, _a.y - 0.4, _a.z, 0.9, 0xbfe6f2, 0.35); G.fx?.burst(_a, 0xcfeefa, 10, 2.4, 0.05); say('parry', _a, 0.5); return true;
}

export const Treasures = {
  Belt, homing, lamp, bearing,
  arrow,
  update(dt) {
    const p = G.player; if (!p || !p.anim || !S.c) return;
    const h = ITEMS[S.c.equip.hands], l = ITEMS[S.c.equip.legs], ch = S.c.equip.charm;
    p.grip = h && h.grip ? GRIP : 0; p.swims = l && l.swims || 0; p.returns = on('shield', 'still_shield') ? returns : null;
    p.mirror = !!p.returns && !!p.shield && warm('still_shield'); p.easy = on('weapon', 'swallow_bow') && warm('swallow_bow');
    soaring(p, dt); needle(p, dt); comeHome(p, dt);
    Belt.hang(p, ch === 'keepers_lantern' || ch === 'captains_needle' ? ch : null); Belt.update(p, dt, lantern(p, dt));
  },
};
G.treasures = Treasures;
