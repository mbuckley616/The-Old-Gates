/* global THREE */
// The new figure in everyone's clothes, on a test link (Session 3611): `people-clothes` stands eight of them in a row
// on boards by the west road, each in a look the game already has, drawn by actors/figure.js and
// actors/figure-wear.js at the level Michael chose (B). They are bodies only: no lines, nothing saved, and they are
// there only while the world's flag `people-clothes` is set, which this link alone sets, on the jump-ins' own save.
// The names over them are plain drafts.
import { G } from '../game/ctx.js';
import { flag, setFlag, ITEMS } from '../game/state.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { buildFigure } from './figure.js';
import { HumanAnim } from './anim.js';
import { LOOKS } from './folk.js';
import { CHIEF_LOOK } from './chief.js';
import { SHOW, deckTop } from './people.js';
import { Zones } from '../world/collide.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';

const FLAG = 'people-clothes';
const PLAIN = { skin: 0xc9966f, hair: 0x3a2618, hairStyle: 'short', tunic: 0x41586b, sleeve: 0x8a8672, trousers: 0x2c2a27, boots: 0x3d2a1a, leather: 0x5c4024, trim: 0xa88a4a };
/* the eight, left to right as you face them: [the name over it, its look, how tall] */
export const ROW = () => [
  ['Hood', { ...PLAIN, tunic: 0x574536, hood: 0x4a4036, beard: 0x3a2618 }, 1],
  ['Dress and apron', LOOKS.nessa, 0.97],
  ['Robe and hood', LOOKS.oswin, 1],
  ['Crown captain', LOOKS.captain, 1.03],
  ['Crown soldier', LOOKS.guard || LOOKS.captain, 1],
  ['Hide coat and hood', { ...PLAIN, ...ITEMS.deerhide_hood.look, ...ITEMS.studded_coat.look, ...ITEMS.deerhide_gloves.look, ...ITEMS.deerhide_boots.look }, 1],
  ['Mail and steel', { ...PLAIN, hairStyle: 'tail', ...ITEMS.crown_mail.look, ...ITEMS.crown_helm.look, ...ITEMS.steel_gauntlets.look, ...ITEMS.steel_greaves.look }, 1],
  ['Outlaw Chief', CHIEF_LOOK, 1.12],
];
const at = (lx, lz) => { const c = Math.cos(SHOW.yaw), s = Math.sin(SHOW.yaw); return [SHOW.x + lx * c + lz * s, SHOW.z - lx * s + lz * c]; };

function label(text) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,16,12,0.72)'; x.fillRect(0, 6, 320, 52); x.fillStyle = '#d9cdb4'; x.font = '600 28px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: 0xd0d0d0 })); s.scale.set(1.75, 0.35, 1);
  return s;
}
function boards() {
  const Z = Zones.vale, top = deckTop(), hx = 9, hz = 6.5, [wx, wz] = at(0, -3.5), parts = [];
  const floor = Z.floor(wx, wz, hx, hz, SHOW.yaw, top), solid = Z.box(wx, wz, hx, hz, SHOW.yaw, -1e9, top - 0.02);
  const under = new THREE.BoxGeometry(hx * 2, 3, hz * 2); under.translate(0, -1.56, 0); parts.push(paint(under, 0x5a4a38));
  const n = 56, bw = (hx * 2) / n;
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(bw - 0.012, 0.06, hz * 2); b.translate(-hx + (i + 0.5) * bw, -0.03 + 0.004 * ((i * 7) % 3), 0); parts.push(paint(b, [0x7a6548, 0x6f5b40, 0x826c4e, 0x75603f][(i * 5 + (i >> 2)) % 4])); }
  const mesh = new THREE.Mesh(mergeGeos(parts), lambert({ vertexColors: true }, { key: 'peopledeck' })); mesh.receiveShadow = true; mesh.castShadow = true;
  mesh.position.set(wx, top, wz); mesh.rotation.y = SHOW.yaw; G.scene.add(mesh);
  return { top, dispose() { solid.dead = true; const i = Z.floors.indexOf(floor); if (i >= 0) Z.floors.splice(i, 1); mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}

const _v = new THREE.Vector3(), _e = new THREE.Vector3();
class Worn extends Actor {
  constructor(i, name, look, h, x, z) {
    super({ id: 'worn:' + i, team: 'folk', name: '', x, z, yaw: SHOW.yaw, hp: 999, scale: h });
    this.rig = buildFigure(look, { level: 'B', far: true, r: rng('face:worn:' + i) }); this.anim = new HumanAnim(this.rig, { scale: h, r: rng('worn:' + i) });
    this.sign = label(name); this.sign.position.y = 2.16; this.rig.root.add(this.sign); G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 160;
    this.rig.root.visible = near; if (!near) return;
    this.vel.set(0, 0, 0);
    const look = d < 9 && !p.dead ? p.headPos(_v) : null;
    if (d < 0.7 && !p.dead) { const k = (0.7 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = 0; s.vz = 0; s.vy = 0; s.mode = 'move'; s.u = 0; s.look = look;
    this.anim.update(dt, s);
    this.rig.tick(dt, { look, eye: G.cam && G.cam.c ? G.cam.c.getWorldPosition(_e) : null });
  }
  dispose() { const r = this.rig; r.root.parent?.remove(r.root); r.mesh.geometry.dispose(); r.mesh.material.dispose(); if (r.farMesh) r.farMesh.geometry.dispose(); this.sign.material.map.dispose(); this.sign.material.dispose(); }
}

export function syncWorn() {
  const show = !!flag(FLAG);
  if (!show && G.worn) { for (const a of G.worn.list) { a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); } G.worn.deck.dispose(); G.worn = null; }
  if (show && !G.worn) {
    const deck = boards(), list = ROW().map(([name, look, h], i) => { const [x, z] = at(5.6 - i * 1.6, 0); const a = new Worn(i, name, look, h, x, z); a.pos.y = deck.top; return a; });
    G.actors.push(...list); G.worn = { deck, list };
  }
  return G.worn;
}
G.on('foes', (add) => { if (!add) syncWorn(); });

/* the link's row for game/jumps.js: `ready` is that file's own way of making a character who has begun */
export const clothesJump = (ready) => ({
  name: 'Everyone’s clothes on the new figure', what: 'A clear morning by the west road, on a floor of boards. Seven metres ahead eight people stand in a row with a name over each, every one the new figure in clothes the game already has: a hood, a dress and apron, a robe, two of the Crown’s soldiers in helmet, mantle and surcoat, the hide coat and hood, mail with steel gauntlets and greaves, and the Outlaw Chief. Walk up to them and round their backs; they watch you. You are in the body everyone has now, to stand beside them. Nothing else in the game has changed its body.', hour: 8.5,
  at: [SHOW.x - Math.sin(SHOW.yaw) * SHOW.from, SHOW.z - Math.cos(SHOW.yaw) * SHOW.from, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { ready(); setFlag(FLAG); }, open() { G.cam.pitch = -0.08; },
});
