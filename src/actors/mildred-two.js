/* global THREE */
// Mildred alone, to be looked at (Session 4141, when there were two of her to choose between; Session 4186): on the link `mildred-two` she stands on your deck at Portclare by day and turns slowly,
// in her mail and the wolf's pelt, as the raid and your crew have her (actors/mildred-queen.js). A body only: she says nothing, nothing is saved, and she is gone when the place is left.
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { HumanAnim } from './anim.js';
import { LOOKS, SCALE } from './folk.js';
import { queenLook, wear } from './mildred-queen.js';
import { person, unperson } from './people.js';
import { heldItem } from './rig.js';

const TURN = 0.42;   /* radians a second: once round in a quarter of a minute */
const _v = new THREE.Vector3();
/* the axe low at her side, its head before her foot; her other arm hangs */
const EASY = (P) => { P.rw = 1; P.rh.set(0.33, 0.88, -0.12); P.rd.set(0.06, -0.62, -0.78); P.head = -0.02; };

class Queen extends Actor {
  constructor(deck, x, y, z, yaw) {
    const look = queenLook(LOOKS.mildred_crew), h = SCALE.mildred_crew; deck.world(x, y, z, _v);
    super({ id: 'queen:wolf', team: 'folk', name: '', x: _v.x, z: _v.z, yaw: deck.yaw + yaw, hp: 999, scale: h }); this.pos.copy(_v); this.zone = deck.zone;
    this.on = deck; this.l = [x, y, z]; this.lyaw = yaw; this.rig = person(look); this.rig.face = null; this.anim = new HumanAnim(this.rig, { scale: h, r: rng('queen:wolf') });
    wear(this.rig, look); this.anim.hold(heldItem('rogueaxe'), null); G.scene.add(this.rig.root);
  }
  update(dt) {
    const d = this.on, p = G.player, s = this.st; this.rig.root.visible = this.zone === G.zone; if (!this.rig.root.visible) return;
    this.lyaw += TURN * dt; d.world(...this.l, this.pos); this.yaw = d.yaw + this.lyaw; this.vel.set(0, 0, 0); this.grounded = true;
    const r = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); if (r < 0.7 && !p.dead && Math.abs(p.pos.y - this.pos.y) < 1.5) { const k = (0.7 - r) / (r || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = true; s.block = false; s.action = null; s.look = null; s.gesture = EASY; this.anim.update(dt, s);
  }
  dispose() { unperson(this.rig); super.dispose(); }
}

let her = null;
function away() { if (!her) return; her.dispose(); const i = G.actors.indexOf(her); if (i >= 0) G.actors.splice(i, 1); her = G.queen = null; }
/* `x`, `y`, `z`: where she stands, in the ship's own space; `yaw`: the way she looks to begin with */
export function showQueen(deck, x, y, z, yaw) { away(); G.actors.push(her = G.queen = new Queen(deck, x, y, z, yaw)); }
G.on('foes', (add) => { if (!add) away(); });
