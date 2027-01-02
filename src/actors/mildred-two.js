/* global THREE */
// The two raider queens Michael chooses between (Session 4141): on the link `mildred-two` alone they stand side by side on your deck at Portclare and turn slowly, the wolf's pelt (A) and the
// bear's (B), each with Mildred's own face, build and axe. Bodies only: they say nothing, nothing is saved, and they are gone when the place is left. The names over them are plain drafts.
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { HumanAnim } from './anim.js';
import { LOOKS, SCALE } from './folk.js';
import { queen, queenLook } from './mildred-queen.js';
import { person, unperson } from './people.js';
import { heldItem } from './rig.js';

const TURN = 0.42;   /* radians a second: once round in a quarter of a minute */
const _v = new THREE.Vector3();
function sign(text) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,16,12,0.72)'; x.fillRect(0, 6, 320, 52); x.fillStyle = '#d9cdb4'; x.font = '600 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: 0xd0d0d0 })); s.scale.set(1.3, 0.26, 1); return s;
}
/* the axe low at her side, its head before her foot; her other arm hangs */
const EASY = (P) => { P.rw = 1; P.rh.set(0.33, 0.88, -0.12); P.rd.set(0.06, -0.62, -0.78); P.head = -0.02; };

class Queen extends Actor {
  constructor(kind, name, deck, x, y, z, yaw) {
    const look = queenLook(LOOKS.mildred_crew), h = SCALE.mildred_crew; deck.world(x, y, z, _v);
    super({ id: 'queen:' + kind, team: 'folk', name: '', x: _v.x, z: _v.z, yaw: deck.yaw + yaw, hp: 999, scale: h }); this.pos.copy(_v); this.zone = deck.zone;
    this.on = deck; this.l = [x, y, z]; this.lyaw = yaw; this.rig = person(look); this.rig.face = null; this.anim = new HumanAnim(this.rig, { scale: h, r: rng('queen:' + kind) });
    this.worn = queen(kind)(this.rig, look); this.anim.hold(heldItem('rogueaxe'), null);
    this.sign = sign(name); this.sign.position.y = 2.12; this.rig.root.add(this.sign); G.scene.add(this.rig.root);
  }
  update(dt) {
    const d = this.on, p = G.player, s = this.st; this.rig.root.visible = this.zone === G.zone; if (!this.rig.root.visible) return;
    this.lyaw += TURN * dt; d.world(...this.l, this.pos); this.yaw = d.yaw + this.lyaw; this.vel.set(0, 0, 0); this.grounded = true;
    const r = Math.hypot(p.pos.x - this.pos.x, p.pos.z - this.pos.z); if (r < 0.7 && !p.dead && Math.abs(p.pos.y - this.pos.y) < 1.5) { const k = (0.7 - r) / (r || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = s.vz = s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = true; s.block = false; s.action = null; s.look = null; s.gesture = EASY; this.anim.update(dt, s);
  }
  dispose() {
    unperson(this.rig); this.rig.root.parent?.remove(this.rig.root); this.sign.material.map.dispose(); this.sign.material.dispose();
    for (const o of this.rig.root.children) if (/:mildred$/.test(o.name) && o.material !== this.rig.mesh.material) o.material.dispose();
  }
}

let two = null;
function away() { if (!two) return; for (const q of two) { q.dispose(); const i = G.actors.indexOf(q); if (i >= 0) G.actors.splice(i, 1); } two = G.queens = null; }
/* `x`, `y`, `z`: the middle between them, in the ship's own space; `yaw`: the way they look to begin with */
export function showQueens(deck, x, y, z, yaw) {
  away(); const c = Math.cos(yaw), s = Math.sin(yaw), at = (k) => [x + k * c, y, z - k * s];
  two = G.queens = [new Queen('wolf', 'A: the wolf', deck, ...at(0.95), yaw + 0.35), new Queen('bear', 'B: the bear', deck, ...at(-0.95), yaw - 0.35)]; G.actors.push(...two);
}
G.on('foes', (add) => { if (!add) away(); });
