/* global THREE */
// The people of the vale: each at their work, each with a face of their own, each turning to look when you come near.
import { G, say, WALL } from '../game/ctx.js';
import { Actor, yawTo } from './actor.js';
import { buildHuman, heldItem } from './rig.js';
import { HumanAnim } from './anim.js';
import { FOLK, roomAt } from '../world/layout.js';
import { Talk } from '../game/quests.js';
import { damp, dampAngle, TAU, rng } from '../core/util.js';

const _a = new THREE.Vector3();
// where in a swing of the smith's hammer it lands (the pose's `up` falls from 0.6 to 0.72: anim.js)
const STRIKE = 0.72;
const CROWN = { skin: 0xc09674, hair: 0x2a1c14, tunic: 0x8c1d19, surcoat: 0x7a1a16, mantle: 0x6e1713, armour: 0x42464c, sleeve: 0x3e4248, trousers: 0x2a2626, boots: 0x241a14, leather: 0x2a1c12, trim: 0xb08a2e, pauldron: 0x5a5e65, bracer: 0x3e3a34, glove: 0x3a2a1a, hood: 0x44484e, helm: 'nasal', helmC: 0x62676e, helmTrim: 0xb08a2e, gauntlet: 0x42464c, greaves: 0x50545a, greavesTrim: 0x666b72 };
const LOOKS = {
  bram: { skin: 0xb88660, hair: 0x6a6a68, hairStyle: 'short', beard: 0x6e6e6a, tunic: 0x6a4630, sleeve: 0x8a7a64, trousers: 0x2e2a26, boots: 0x2a1c12, leather: 0x241810, apron: 0x33261a, bracer: 0x3a2a1a, bulk: 1.18, shoulders: 1.12, skirt: 'tunic' },
  edna: { skin: 0xc9a488, hair: 0xcfcfc8, hairStyle: 'bun', tunic: 0x4a5a50, dress: 0x4a5a50, sleeve: 0x8a8a78, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x4a3a2a, trim: 0x33403a, skirt: 'long', bulk: 0.92, shoulders: 0.92 },
  mira: { skin: 0xd0a482, hair: 0x7a3c1c, hairStyle: 'tail', tunic: 0x3c6054, dress: 0x3c6054, sleeve: 0xd8d0bc, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x2a443c, apron: 0xd8d0bc, skirt: 'long', bulk: 0.9, shoulders: 0.9 },
  barnaby: { skin: 0xc4926c, hair: 0x3a2a1a, hairStyle: 'short', beard: 0x3a2a1a, tunic: 0x80602c, sleeve: 0xb8a888, trousers: 0x3a3026, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0xa88a3a, bulk: 1.26, shoulders: 1.02, skirt: 'tunic' },
  oswin: { skin: 0xc8a080, hair: 0x4a4a48, tunic: 0x5c5648, dress: 0x5c5648, sleeve: 0x5c5648, trousers: 0x2a2a26, boots: 0x2a2018, leather: 0x8a7a50, trim: 0x4a4438, hood: 0x565042, skirt: 'long' },
  sera: { skin: 0xc49470, hair: 0x8a5a2a, hairStyle: 'tail', tunic: 0x3a4a5a, armour: 0x4c4e56, sleeve: 0x3a4a5a, trousers: 0x2a2826, boots: 0x241a14, leather: 0x241a14, trim: 0x7a6a3a, pauldron: 0x62656c, bracer: 0x3c3e44, glove: 0x2a2018, bulk: 0.96, shoulders: 0.96, skirt: 'tunic' },
  nessa: { skin: 0xcc9e7c, hair: 0x2a1a10, hairStyle: 'bun', tunic: 0x7c3a32, dress: 0x7c3a32, sleeve: 0xd8ceb8, trousers: 0x2a2a26, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x5a2a24, apron: 0xcfc6ae, skirt: 'long', bulk: 1.02, shoulders: 0.94 },
  corwin: { skin: 0xb48a68, hair: 0x18140f, hairStyle: 'long', beard: 0x18140f, tunic: 0x3c2a5c, sleeve: 0x2a2030, trousers: 0x201c22, boots: 0x1c1410, leather: 0x1c1410, trim: 0xc49a3a, bracer: 0x1c1410, glove: 0x1c1410, bulk: 0.96, skirt: 'tunic' },
  tom: { skin: 0xb98660, hair: 0x8a6a3a, hairStyle: 'short', beard: 0x8a6a3a, tunic: 0x6c6c44, sleeve: 0xb0a484, trousers: 0x4a3c2a, boots: 0x2a1c12, leather: 0x3a2a1a, trim: 0x55552f, bulk: 1.06, skirt: 'tunic' },
  finn: { skin: 0xd2a684, hair: 0xa8642a, hairStyle: 'short', tunic: 0x5a7a8a, sleeve: 0xc8bea4, trousers: 0x4a3c2a, boots: 0x3a2818, leather: 0x3a2a1a, trim: 0x44606c, headScale: 1.34, bulk: 0.9, skirt: 'tunic' },
  captain: { ...CROWN, hood: undefined, helm: undefined, hair: 0x3a3a38, hairStyle: 'short', beard: 0x3a3a38, bulk: 1.08, shoulders: 1.06 },
  guard: CROWN,
};
const SCALE = { finn: 0.66, edna: 0.93, mira: 0.95, nessa: 0.96, bram: 1.03, captain: 1.02 };
const ARMED = { sera: 'sword', captain: 'longsword', guard: 'sword' };

export class Folk extends Actor {
  constructor(id, f) {
    super({ id, team: 'folk', name: f.name, x: f.x, z: f.z, yaw: f.yaw, hp: 999, scale: SCALE[id] || 1 });
    const key = f.plain ? 'guard' : id;
    this.title = f.title || ''; this.home = { x: f.x, z: f.z, yaw: f.yaw }; this.gesture = f.gesture || null; this.wander = f.wander || 0; this.talkId = key; this.plain = !!f.plain;
    /* where each walks is its own stream too: a villager can stand in a fight's way */
    const T = this.turns = rng('walk:' + id);
    this.rig = buildHuman(LOOKS[key] || LOOKS.tom); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: T });
    if (ARMED[key]) this.anim.hold(heldItem(ARMED[key]), null);
    this.goal = null; this.goalT = T() * 4; this.turnT = 0; this.rig.root.visible = false; G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 130;
    this.rig.root.visible = near; if (!near) return;
    const talking = Talk.id && Talk.npc === this; let gesture = this.gesture, look = null, sp = 0;
    if (talking) { this.yaw = dampAngle(this.yaw, this.yawTo(p), 6, dt); gesture = 'talk'; look = p.headPos(_a); this.goal = null; }
    else if (this.wander) {
      this.goalT -= dt;
      if (this.goalT <= 0) { const T = this.turns; this.goalT = 2.5 + T() * 5; const a = T() * TAU, r = 2 + T() * this.wander; this.goal = T() < 0.75 ? { x: this.home.x + Math.cos(a) * r, z: this.home.z + Math.sin(a) * r } : null; }
      if (this.goal) { const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, l = Math.hypot(dx, dz); if (l < 0.5) this.goal = null; else { sp = 3.1; this.yaw = dampAngle(this.yaw, Math.atan2(-dx, -dz), 7, dt); } }
      if (d < 5) { look = p.headPos(_a); if (!this.goal) this.yaw = dampAngle(this.yaw, this.yawTo(p), 3, dt); }
    } else {
      if (d < 7) { look = p.headPos(_a); if (d < 3.2 && !this.gesture) this.yaw = dampAngle(this.yaw, this.yawTo(p), 2.5, dt); else this.yaw = dampAngle(this.yaw, this.home.yaw, 2, dt); }
      else this.yaw = dampAngle(this.yaw, this.home.yaw, 2, dt);
      if (d < 4 && this.gesture === 'hammer') gesture = null;
    }
    this.vel.x = damp(this.vel.x, this.fx * sp, 8, dt); this.vel.z = damp(this.vel.z, this.fz * sp, 8, dt);
    this.physics(dt);
    // people are solid enough not to be walked through
    if (d < 0.8 && !p.dead) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st;
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = false; s.block = false; s.action = null; s.gesture = gesture; s.look = look;
    this.anim.update(dt, s);
    /* the forge at work (Session 3245): the anvil rings as the hammer lands, at STRIKE of each swing (anim.js draws the
       swing off the same clock), and is not heard while he has stopped to look at you. Through a wall, WALL of it */
    if (gesture === 'hammer') {
      const k = (this.anim.t * 0.9) % 1, was = this.swing ?? k; this.swing = k;
      if (k >= was ? was < STRIKE && k >= STRIKE : was < STRIKE || k >= STRIKE) { if (this.room === undefined) this.room = roomAt(this.pos.x, this.pos.z)?.id ?? null; say('anvil', this.pos, this.room === (G.here ?? null) ? 1 : WALL); }
    } else this.swing = undefined;
  }
}
export function spawnFolk() {
  for (const id in FOLK) { const f = new Folk(id, FOLK[id]); G.folk.push(f); G.actors.push(f); }
}
export { yawTo };
