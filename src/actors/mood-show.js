/* global THREE */
// Faces that show what they feel, on a test link (Session 3646): `faces-moods` stands ten of the new figure in a row on
// boards by the west road, a name over each. Each is calm until you come within a few steps, and then takes the
// expression it is named for (actors/mood.js) and holds it until you go. Bodies only: no lines, nothing saved, and they
// are there only while the world's flag `faces-moods` is set, which this link alone sets, on the jump-ins' own save.
import { G } from '../game/ctx.js';
import { flag, setFlag, bodyOf } from '../game/state.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { buildFigure } from './figure.js';
import { FACE } from './gaze.js';
import { MOOD_NAMES } from './mood.js';
import { HumanAnim } from './anim.js';
import { SHOW, deckTop } from './people.js';
import { at, label, boards } from './gaze-show.js';

const FLAG = 'faces-moods', GAP = 1.45, NEAR = 4.6;
/* three faces, turn about: a man with a beard, a woman, an old man; and the dress differs so the row is not a file of triplets */
const MAN = (tunic, o = {}) => ({ ...bodyOf({ skin: 'tan', hair: 'short', tint: 'brown', beard: 'full', ...o }), tunic });
const WOMAN = (dress, o = {}) => ({ ...bodyOf({ skin: 'fair', hair: 'bun', tint: 'auburn', ...o }), woman: true, skirt: 'long', dress });
const OLD = (tunic, o = {}) => ({ ...bodyOf({ skin: 'pale', hair: 'short', tint: 'white', build: 'slight', ...o }), tunic });
export const FACES3 = [MAN(0x5d4a34), WOMAN(0x41586b), OLD(0x4f5148)];
const LOOKS10 = [MAN(0x5d4a34), WOMAN(0x41586b), OLD(0x4f5148), MAN(0x6a4a2e, { skin: 'brown', tint: 'black' }), WOMAN(0x5a3f52, { skin: 'olive', hair: 'long', tint: 'black' }), OLD(0x5d6b46, { beard: 'short' }),
  MAN(0x4a3a2a, { skin: 'dark', tint: 'black', build: 'broad' }), WOMAN(0x6b5a3a, { skin: 'tan', hair: 'tail', tint: 'dark' }), OLD(0x41455a, { skin: 'fair', tint: 'grey', hair: 'bald' }), MAN(0x55603f, { skin: 'pale', tint: 'red', beard: 'short' })];
const title = (n) => (n === 'pain' ? 'In pain' : n[0].toUpperCase() + n.slice(1));

const _v = new THREE.Vector3(), _e = new THREE.Vector3();
class Moody extends Actor {
  constructor(i, top) {
    const lx = (i - (MOOD_NAMES.length - 1) / 2) * -GAP, [x, z] = at(lx, 0);
    super({ id: 'moody:' + i, team: 'folk', name: '', x, z, yaw: SHOW.yaw, hp: 999 });
    this.shows = MOOD_NAMES[i]; this.mood = 'calm'; this.pos.y = top; this.force = null;
    this.rig = buildFigure(LOOKS10[i], { level: 'B', far: true, r: rng('face:moody:' + i) }); this.anim = new HumanAnim(this.rig, { r: rng('moody:' + i) });
    this.gs = { owner: this, role: null, look: null, far: false, eye: null };
    this.sign = label(title(this.shows)); this.sign.position.y = 2.16; this.rig.root.add(this.sign); G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 160;
    this.rig.root.visible = near; if (!near) return;
    this.vel.set(0, 0, 0);
    if (d < 0.7 && !p.dead) { const k = (0.7 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    this.mood = this.force || (d < NEAR && !p.dead ? this.shows : 'calm');   /* (what its owner holds: mood.js's moodPull) */
    this.gs.thing = d < NEAR + 1.5 && !p.dead ? p.rig.bones.head : null;   /* they are here to be looked at, and look back */
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = 0; s.vz = 0; s.vy = 0; s.mode = 'move'; s.u = 0; s.look = null; s.armed = false; s.block = false; s.action = null; s.gesture = null;
    this.anim.update(dt, s);
    const g = this.gs, c = G.cam && G.cam.c ? G.cam.c.getWorldPosition(_e) : null; g.eye = c; g.far = c ? c.distanceTo(this.pos) > FACE : false;
    this.rig.tick(dt, g);
  }
  dispose() { const r = this.rig; r.root.parent?.remove(r.root); r.mesh.geometry.dispose(); r.mesh.material.dispose(); if (r.farMesh) r.farMesh.geometry.dispose(); this.sign.material.map.dispose(); this.sign.material.dispose(); }
}

export function syncMoody() {
  const show = !!flag(FLAG);
  if (!show && G.moody) { for (const a of G.moody.list) { a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); } G.moody.deck.dispose(); G.moody = null; }
  if (show && !G.moody) { const deck = boards(), list = MOOD_NAMES.map((n, i) => new Moody(i, deck.top)); G.actors.push(...list); G.moody = { deck, list }; }
  return G.moody;
}
G.on('foes', (add) => { if (!add) syncMoody(); });

/* the link's row for game/jumps.js: `ready` is that file's own way of making a character who has begun */
export const moodsJump = (ready) => ({
  name: 'The new bodies: faces that show what they feel', what: 'A clear morning by the west road, on a floor of boards, with the new bodies switched on for this link only. Ten people stand in a row six metres ahead with a word over each: calm, noticing, pleased, amused, wary, angry, afraid, sad, in pain, tired. Each is calm until you come within a few steps of them, then takes the look they are named for and holds it until you walk on. Bodies only: nobody speaks.',
  hour: 8.5, at: [SHOW.x - Math.sin(SHOW.yaw) * 6, SHOW.z - Math.cos(SHOW.yaw) * 6, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { ready(); setFlag('people-all'); setFlag(FLAG); }, open() { G.cam.pitch = -0.06; },
});
