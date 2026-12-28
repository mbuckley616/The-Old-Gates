// The lighthouse as something that goes on (Session 3814; world/lighthouse.js built it): its lamp and the lighting of it, the bed, the chest, the
// gulls, the sea thrown up on its rock. All of it is kept in the tower's own numbers, which are the sea's while a ship is near
// (`Light.pinned`; game/crossing.js moves them there), and is put away while they are not.
//   What is remembered is one flag of the world's, `lit:light`: from the moment it is lit it burns for good.
import { G, say } from '../game/ctx.js';
import { flag, setFlag } from '../game/state.js';
import { addPoint } from '../game/rest.js';
import { Zones } from './collide.js';
import { shelter } from './shelter.js';
import { GLOWS } from './cavedark.js';
import { lying } from './beds.js';
import { perch } from '../render/perched.js';
import { Beacon } from '../fx/beacon.js';
import { U } from '../render/shared.js';
import { Swell } from './swell.js';
import { THINGS } from './seachart.js';
import { BED, CHEST, LIGHT, at, inner, outer, rockAt, shoreline } from './lighthouse.js';
import { clamp, smooth } from '../core/util.js';

const Q = THINGS.light, AT = LIGHT.top, V3 = THREE.Vector3, _v = new V3();
/* seconds: the hand at the tinder, the flame running round the bowl, and until it is whole */
const HAND = 1.7, CATCH = 5.5;
const gulls = () => { const o = []; for (const [a, r, y] of [[355, 7.76, AT + 0.45], [20, 7.76, AT + 0.95], [70, 7.76, AT + 0.95], [115, 7.76, AT + 0.95], [205, 7.76, AT + 0.95], [250, 7.76, AT + 0.95], [290, 7.76, AT + 0.95]]) o.push([at(a, r)[0], y, at(a, r)[1], a]); return o; };
const low = () => { const o = []; for (const [a, r] of [[300, 17], [285, 20], [332, 19], [15, 21], [70, 20], [90, 17], [250, 18]]) { const [x, z] = at(a, r); o.push([x, Math.max(0.6, rockAt(x, z)) + 0.02, z, a, 0.7]); } return o; };
const quay = () => [[-5, 1], [0.6, -1], [5.4, 0.8]].map(([u, v]) => { const c = Math.SQRT1_2, r = LIGHT.quay.r + v; return [c * r - c * u, LIGHT.quay.top + 0.02, c * r + c * u, u, 0.9]; });

export const Light = {
  pinned: false, made: false, beacon: null, k: 0, at: -1, box: null, chest: null, next: 0, shore: null, glow: null, answers: [], warm: 0,
  get lit() { return flag('lit:light'); },
  /* once, as the sea is made. `root`: what is drawn there */
  build(root, traders) {
    if (this.made) return; this.made = true; const rings = shoreline(); this.shore = rings.flat(); this.beacon = new Beacon(LIGHT.lamp, traders, rings); root.add(this.beacon.group); this.answers = new Array(traders).fill(0);
    const c = Math.cos, side = at(330, 2.1); addPoint('sea-light', { region: 'sea', zone: 'sea', kind: 'bed', name: 'The Keeper’s Bed', travel: false /* no road leads here, and to leave by one would leave the ship behind (docs/devlog/3814.md) */, cost: 0, at: () => ({ x: BED.x, z: BED.z }), bed: () => lying([BED.x, BED.z], [-c(Math.PI / 2 - 318 * Math.PI / 180), Math.sin(Math.PI / 2 - 318 * Math.PI / 180)], BED.top, [side[0], side[1], BED.floor]), wake: [side[0], side[1], 0] });
    const n = Zones.sea.n; G.emit('built', 'sea', { chests: [{ ...CHEST }], spots: [{ id: 'sea:lamp', x: 0, z: 0, y: AT, r: 2.3, label: 'Light the lamp', when: () => this.pinned && !this.lit && this.at < 0, act: () => this.light() }] });
    this.chest = (G.chests || []).find((q) => q.def.id === CHEST.id); for (const l of Zones.sea.grid.values()) for (const it of l) if (it.id === n) this.box = it;
    { const q = LIGHT.quay, k = LIGHT.lee * Math.PI / 180, [x, z] = at(LIGHT.lee, q.r); (Zones.sea.landings || (Zones.sea.landings = [])).push(...[-1, 1].map((e) => ({ x: x - Math.sin(k) * e * (q.along + 3.6), z: z + Math.cos(k) * e * (q.along + 3.6), r: 4.5, wide: 4.5, light: true }))); }   /* the quay's two water stairs let a swimmer out: the lowest step is over the reach of the feet, and nobody could (Session 3860) */
    for (const [id, l, up] of [['top', gulls(), 1], ['rock', low(), 0], ['quay', quay(), 0]]) perch({ region: 'sea', id: 'sea:light:' + id, kind: 'gull', at: l, near: up ? 9 : 14, r: up ? 14 : 20, far: 420, when: () => this.pinned });
    this.glow = { zone: 'sea', x: 0, y: LIGHT.lamp - 0.4, z: 0, glow: true, r: 1.5, reach: 34, dark: 0.35, color: [1, 0.68, 0.34] }; this.pin(false, true);
  },
  /* the sea's numbers begin at the tower's middle, or they do not */
  pin(on, now) {
    if (on === this.pinned && !now) return; this.pinned = on; if (this.box) this.box.dead = !on; for (const q of Zones.sea.landings || []) if (q.light) q.r = on ? q.wide : 0; if (this.chest) this.chest.group.visible = on && G.zone === 'sea';
    const r = (id, x, z, h, top, o) => shelter({ id: 'sea:light:' + id, zone: 'sea', kind: 'stone', x, z, hx: on ? h : 0, hz: on ? h : 0, top, ...o }); r('tower', 0, 0, 4.6, AT - 0.6, { floor: LIGHT.base - 1 }); r('lamp', 0, 0, 4, AT + 4.6, { floor: AT - 0.5, open: true });
    this.shine();
  },
  shine() { const on = this.pinned && this.k > 0, i = GLOWS.indexOf(this.glow); if (on && i < 0) GLOWS.push(this.glow); else if (!on && i >= 0) GLOWS.splice(i, 1); },
  /* the player's own hand: a spark struck at the bowl, and it takes */
  light() {
    const p = G.player; if (this.lit || this.at >= 0) return; this.at = 0; G.control = false; p.vel.set(0, 0, 0); p.yaw = Math.atan2(p.pos.x, p.pos.z); p.armed = false; p.pose = strike; this.struck = 0;
  },
  update(dt) {
    if (!this.made) return; const p = G.player, night = U.uNight.value, w = G.weather && G.weather.now, thick = clamp((w ? w.rain * 0.8 + w.mist * 0.8 : 0) + (G.crossing ? G.crossing.m : 0), 0, 1), b = this.beacon;
    if (this.chest) this.chest.group.visible = this.pinned && G.zone === 'sea';
    if (this.at >= 0) {
      const was = this.at; this.at += dt; for (const s of [0.45, 0.85, 1.25]) if (was < s && this.at >= s) { say('parry', p.pos, 0.22); if (G.fx && !G.noDraw) for (let i = 0; i < 9; i++) G.fx.glow.emit(-Math.sin(p.yaw) * 1 + p.pos.x * 0.3, AT + 1.65, -Math.cos(p.yaw) * 1 + p.pos.z * 0.3, (Math.random() - 0.5) * 2, 1 + Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.4, 0.05, 2.4, 1.5, 0.6, 1, 5); }
      if (was < HAND && this.at >= HAND) { setFlag('lit:light'); if (p.pose === strike) p.pose = null; G.control = !p.dead; this.k = 0.001; b.slow = 0; b.a = Math.atan2(Math.cos(p.yaw), Math.sin(p.yaw)) + 0.9; say('light_catch', _v.set(0, LIGHT.lamp, 0), 1); G.emit('banner', 'The light burns', ''); G.emit('save'); }
      if (this.at > HAND + 26) this.at = -1; if (p.dead && this.at < HAND) { this.at = -1; if (p.pose === strike) p.pose = null; }
    }
    const lit = this.lit; if (!lit) { this.k = 0; this.answers.fill(0); } else if (this.at < 0) { this.k = 1; b.slow = 1; this.answers.fill(1); }
    else { const t = this.at - HAND; this.k = Math.max(this.k, smooth(0, CATCH, t)); b.slow = smooth(2.5, 10, t); if (this.at - dt < HAND + 3 && this.at >= HAND + 3) say('light_turn', _v.set(0, LIGHT.lamp - 1, 0), 0.9); this.answers.forEach((_, i) => { const q = 9 + i * 2.6; if (t > q && !this.answers[i]) say('bell', null, 0.16 - i * 0.02); this.answers[i] = smooth(q, q + 1.2, t); }); }   /* and one after another the ships that are out show theirs */
    this.shine();
  },
  /* drawn: `x`, `z` where the tower is in the loaded numbers; `ships`, from it */
  draw(dt, x, z, ships) {
    if (!this.made) return; const w = G.weather && G.weather.now, thick = clamp((w ? w.rain * 0.8 + w.mist * 0.8 : 0) + (G.crossing ? G.crossing.m : 0), 0, 1), e = G.camera.position; this.beacon.k = this.k; this.beacon.update(dt, G.t, x, z, e, U.uNight.value, thick, ships.map((q, i) => [q[0], q[1], q[2], this.answers[i]]), G.renderer ? G.renderer.domElement.height : 720);
    this.beacon.surf.visible = Math.hypot(e.x - x, e.z - z) < 1800; if (!this.beacon.surf.visible || !Swell.k) return;
    /* a wave comes in on the weather side, and is thrown up */
    if ((this.next -= dt) > 0) return; this.next = 0.12; const n = this.shore.length; for (let j = 0; j < 5; j++) {
      const i = Math.floor(Math.random() * n), [sx, sz, c, s] = this.shore[i], face = -(c * 0.8 + s * 0.6); if (face < 0.15) continue; const h = Swell.at(x + sx + c * 2, z + sz + s * 2), k = clamp((h - 0.35) / 2.2, 0, 1) * face; if (k < 0.12) continue;
      const near = Math.hypot(e.x - x - sx, e.z - z - sz); if (near < 170 && G.t - (this.boom || 0) > 1.1) { this.boom = G.t; say('ship_slap', _v.set(x + sx, h, z + sz), (0.35 + 0.65 * k) * smooth(170, 30, near)); }
      if (G.noDraw || !G.fx || near > 420) continue; const m = 14 + 46 * k; for (let q = 0; q < m; q++) { const t = (Math.random() - 0.5) * 5; G.fx.soft.emit(x + sx + c * 1.2 - s * t, h + 0.2, z + sz + s * 1.2 + c * t, c * (1 + Math.random() * 2.5) + 0.8, (3.5 + Math.random() * 6) * (0.6 + 0.9 * k), s * (1 + Math.random() * 2.5) + 0.6, 0.9 + Math.random() * 0.9, 0.16 + Math.random() * 0.22, 0.92, 0.95, 0.97, 0.45, 8, 0.5, 0.5); }
      break;
    }
  },
};
/* flint to steel over the bowl, three times */
function strike(P) { const t = Math.max(0, Light.at), k = Math.max(0, Math.sin((t - 0.25) / 0.4 * Math.PI * 2)); P.rw = P.lw = 1; P.lh.set(-0.05, 1.32, -0.5); P.rh.set(0.07, 1.36 + k * 0.16, -0.46 + k * 0.08); P.rd.set(-0.4, 0.2, -1); P.lean = 0.14; P.head = 0.1; }
G.light = Light;
