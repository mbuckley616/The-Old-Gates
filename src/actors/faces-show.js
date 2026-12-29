/* global THREE */
// The range of faces, on a test link (Session 3647; his note of 26 Dec 2026: "a beautiful face and an ugly face to help
// define the scale / range of faces"). `faces-range` stands eighteen of the new figure on boards by the west road: in
// front, in the middle of the first view, the two ends for a man and for a woman; behind them the whole scale, seven men
// and seven women from the plainest to the fairest (`fair` and `faceSeed`, actors/figure.js). Bodies only: no lines,
// nothing saved, and there only while the world's flag `faces-range` is set, which this link alone sets, on the
// jump-ins' own save. The words over them are plain labels.
import { G } from '../game/ctx.js';
import { flag, setFlag, bodyOf, dressed, usualOf, setLooks, PEOPLES } from '../game/state.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { HERO } from './player.js';
import { cloakFor } from './cloaks.js';
import { heldItem } from './rig.js';
import { buildFigure } from './figure.js';
import { FACE } from './gaze.js';
import { HumanAnim } from './anim.js';
import { SHOW, deckTop } from './people.js';
import { Zones } from '../world/collide.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';

const FLAG = 'faces-range', SIX = 'peoples';
/* who you can be (Session 4102): the three peoples, a man and a woman of each, as each begins on the glass and in the clothes a game begins in. `worn` is what they have on, for a check */
export const sixLook = (people, sex, worn = { body: 'travel_clothes' }) => { const d = dressed(worn, { ...HERO, ...bodyOf(usualOf(people, sex)) }); return Object.assign({}, d.spec, { easy: 1, hold: d.weapon, off: d.off }); };
export const SIXES = () => Object.keys(PEOPLES).flatMap((k, i) => ['man', 'woman'].map((sex, j) => [PEOPLES[k].name[j] + (PEOPLES[k].name[0] === PEOPLES[k].name[1] ? ', ' + sex : ''), 3.1 - (i * 2 + j) * 1.12 - i * 0.25, 0, sixLook(k, sex, G.sixWorn || undefined)]));
export const STEPS = 7, SEED = { man: 3, woman: 5 };
/* seven different people of each, not one face moved along: a skin, a hair, its colour, a beard and a build each */
const MEN = [['olive', 'bald', 'dark', 'none', 'broad'], ['fair', 'short', 'grey', 'short', 'middling'], ['tan', 'tail', 'brown', 'none', 'slight'], ['pale', 'short', 'red', 'full', 'middling'], ['brown', 'short', 'black', 'none', 'broad'], ['fair', 'long', 'straw', 'short', 'middling'], ['tan', 'short', 'dark', 'none', 'middling']];
const WOMEN = [['fair', 'bun', 'grey', 'none', 'broad'], ['tan', 'tail', 'dark', 'none', 'middling'], ['pale', 'long', 'red', 'none', 'slight'], ['olive', 'bun', 'black', 'none', 'middling'], ['fair', 'tail', 'straw', 'none', 'middling'], ['brown', 'long', 'black', 'none', 'slight'], ['tan', 'long', 'auburn', 'none', 'middling']];
const CLOTH = [0x4a5a48, 0x5a4660, 0x6a4630, 0x3c6054, 0x7c3a32, 0x3a4a5a, 0x80602c];
const body = (woman, i) => { const [skin, hair, tint, beard, build] = (woman ? WOMEN : MEN)[i]; return { ...bodyOf({ skin, hair, tint, beard, build }), ...(woman ? { woman: true, skirt: 'long', dress: CLOTH[(i + 3) % 7] } : null), tunic: CLOTH[(i + (woman ? 3 : 0)) % 7], sleeve: 0x8a8672 }; };
/* one of the scale: the look of the i-th of seven (0 the plainest) */
export const rangeLook = (woman, i) => ({ ...body(woman, i), fair: i / (STEPS - 1), faceSeed: (woman ? SEED.woman : SEED.man) + i * 7 });
/* in the row's own space (x along the row, z back from the road): [the words over it, x, z, its look] */
export const ROW = () => {
  const rows = [['Plainest man', 1.5, 0, rangeLook(false, 0)], ['Fairest man', 0.5, 0, rangeLook(false, STEPS - 1)], ['Fairest woman', -0.5, 0, rangeLook(true, STEPS - 1)], ['Plainest woman', -1.5, 0, rangeLook(true, 0)]];
  for (let i = 0; i < STEPS; i++) rows.push([i === 0 ? 'Men: 1, plainest' : i === STEPS - 1 ? '7, fairest' : String(i + 1), 7.1 - i * 0.95, 3, rangeLook(false, i)]);
  for (let i = 0; i < STEPS; i++) rows.push([i === 0 ? 'Women: 1, plainest' : i === STEPS - 1 ? '7, fairest' : String(i + 1), -1.4 - i * 0.95, 3, rangeLook(true, i)]);
  return rows;
};
const at = (lx, lz) => { const c = Math.cos(SHOW.yaw), s = Math.sin(SHOW.yaw); return [SHOW.x + lx * c + lz * s, SHOW.z - lx * s + lz * c]; };

function label(text) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,16,12,0.72)'; x.fillRect(0, 6, 320, 52); x.fillStyle = '#d9cdb4'; x.font = '600 26px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: 0xd0d0d0 })); s.scale.set(0.9, 0.18, 1);
  return s;
}
function boards() {
  const Z = Zones.vale, top = deckTop(), hx = 9.5, hz = 6.5, [wx, wz] = at(0, -1.5), parts = [];
  const floor = Z.floor(wx, wz, hx, hz, SHOW.yaw, top), solid = Z.box(wx, wz, hx, hz, SHOW.yaw, -1e9, top - 0.02);
  const under = new THREE.BoxGeometry(hx * 2, 3, hz * 2); under.translate(0, -1.56, 0); parts.push(paint(under, 0x5a4a38));
  const n = 58, bw = (hx * 2) / n;
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(bw - 0.012, 0.06, hz * 2); b.translate(-hx + (i + 0.5) * bw, -0.03 + 0.004 * ((i * 7) % 3), 0); parts.push(paint(b, [0x7a6548, 0x6f5b40, 0x826c4e, 0x75603f][(i * 5 + (i >> 2)) % 4])); }
  const mesh = new THREE.Mesh(mergeGeos(parts), lambert({ vertexColors: true }, { key: 'peopledeck' })); mesh.receiveShadow = true; mesh.castShadow = true;
  mesh.position.set(wx, top, wz); mesh.rotation.y = SHOW.yaw; G.scene.add(mesh);
  return { top, dispose() { solid.dead = true; const i = Z.floors.indexOf(floor); if (i >= 0) Z.floors.splice(i, 1); mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}

const _v = new THREE.Vector3(), _e = new THREE.Vector3();
class Faced extends Actor {
  constructor(i, row, top) {
    const [name, lx, lz, look] = row, [x, z] = at(lx, lz);
    super({ id: 'faced:' + i, team: 'folk', name: '', x, z, yaw: SHOW.yaw, hp: 999 });
    this.t = i * 1.3; this.pos.y = top; this.faced = true;
    this.easy = look.easy || 0; this.rig = buildFigure(look, { level: 'B', far: true, r: rng('face:faced:' + i) }); this.anim = new HumanAnim(this.rig, { scale: look.tall || 1, r: rng('faced:' + i) });
    if (look.hold || look.off) this.anim.hold(look.hold ? heldItem(look.hold) : null, look.off ? heldItem(look.off) : null); this.cape = cloakFor(this.rig, look); if (this.cape) G.scene.add(this.cape.mesh);
    this.gs = { owner: this, role: null, look: null, thing: null, far: false, eye: null };
    this.sign = label(name); this.sign.position.y = 2.02 + (look.tall ? 0.06 : 0); this.rig.root.add(this.sign); G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 160;
    this.rig.root.visible = near; if (!near) return;
    this.t += dt; this.vel.set(0, 0, 0);
    const look = d < 6 && !p.dead ? p.headPos(_v) : null;
    if (d < 0.6 && !p.dead) { const k = (0.6 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = 0; s.vz = 0; s.vy = 0; s.mode = 'move'; s.u = 0; s.look = look; s.armed = false; s.block = false; s.action = null; s.gesture = null; s.easy = this.easy;
    this.anim.update(dt, s); if (this.cape) { this.cape.floor = s.y; this.cape.update(dt, this.t); }
    const g = this.gs, c = G.cam && G.cam.c ? G.cam.c.getWorldPosition(_e) : null; g.look = look; g.eye = c; g.far = c ? c.distanceTo(this.pos) > FACE : false;
    this.rig.tick(dt, g);
  }
  dispose() { const r = this.rig; if (this.cape) this.cape.dispose(); r.root.parent?.remove(r.root); r.mesh.geometry.dispose(); r.mesh.material.dispose(); if (r.farMesh) r.farMesh.geometry.dispose(); this.sign.material.map.dispose(); this.sign.material.dispose(); }
}

export function syncFaced() {
  const show = flag(FLAG) || flag(SIX) || G.sixWorn, rows = flag(FLAG) ? ROW : SIXES;
  if (!show && G.faced) { for (const a of G.faced.list) { a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); } G.faced.deck.dispose(); G.faced = null; }
  if (show && !G.faced) { const deck = boards(), list = rows().map((row, i) => new Faced(i, row, deck.top)); G.actors.push(...list); G.faced = { deck, list }; }
  return G.faced;
}
G.on('foes', (add) => { if (!add) syncFaced(); });

/* the link's row for game/jumps.js: `ready` is that file's own way of making a character who has begun */
export const facesJump = (ready) => ({
  name: 'The new bodies: a range of faces', what: 'A clear morning by the west road, on a floor of boards. Four people stand five metres ahead: the plainest man and the fairest, the fairest woman and the plainest. Three metres behind them stands the whole scale in one line: seven men on the left and seven women on the right, each from the plainest to the fairest, with a number over each. Walk up to their faces and round them. They are bodies only, and nobody else in the game has changed.', hour: 9.5,
  at: [SHOW.x - Math.sin(SHOW.yaw) * 5, SHOW.z - Math.cos(SHOW.yaw) * 5, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { ready(); setFlag('people-all'); setFlag(FLAG); }, open() { G.cam.pitch = -0.04; },
});
/* who you can be: the six (Session 4102) */
export const sixJump = (ready) => ({
  name: 'Who you can be', what: 'A clear morning by the west road. Six people stand in one line five metres ahead: a man and a woman of the Gatelands, of the Mark and of Aurenne, each as they begin when a new game does. Add &as=markwoman (or gateman, gatewoman, markman, coastman, coastwoman) to any link to play it as one of them.', hour: 10,
  at: [SHOW.x - Math.sin(SHOW.yaw) * 5, SHOW.z - Math.cos(SHOW.yaw) * 5, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { ready(); setFlag('people-all'); setFlag(SIX); }, open() { G.cam.pitch = -0.02; },
});
/* `&as=` on a link: which of the six you are there, as they begin. Nothing is changed by a word it does not know */
export function actAs(word) { const m = /^(gate|mark|coast)(man|woman)$/.exec(word || ''); return !!m && setLooks(usualOf(m[1], m[2])); }
