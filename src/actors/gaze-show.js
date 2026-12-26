/* global THREE */
// Eyes that look at things, on a test link (Session 3617): `people-eyes` stands six of the new figure on boards by the
// west road, each doing something different, so that what actors/gaze.js gives a face can be judged: one who waits for
// you, two who talk, one at work, a guard, and one who watches a bird. They are bodies only: no lines, nothing saved,
// and they are there only while the world's flag `people-eyes` is set, which this link alone sets, on the jump-ins' own
// save. The names over them are plain drafts.
import { G } from '../game/ctx.js';
import { flag, setFlag, bodyOf } from '../game/state.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { buildFigure } from './figure.js';
import { FACE } from './gaze.js';
import { HumanAnim } from './anim.js';
import { heldItem } from './rig.js';
import { LOOKS } from './folk.js';
import { SHOW, deckTop } from './people.js';
import { Zones } from '../world/collide.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';

const FLAG = 'people-eyes';
/* the six, in the row's own space (x along the row, z back from the road): [the name over it, what it does, x, z, the turn from the row's facing, its look] */
export const ROW = () => [
  ['Watching a bird', 'bird', 6.0, 0.2, 0.25, { ...bodyOf({ skin: 'tan', hair: 'short', tint: 'straw', build: 'slight' }), tunic: 0x5d6b46, sleeve: 0x8a8672 }],
  ['Talking', 'talkA', 3.9, 0.1, 1.15, { ...bodyOf({ skin: 'olive', hair: 'long', tint: 'black' }), woman: true, skirt: 'long', dress: 0x5a3f52 }],
  ['Talking', 'talkB', 2.6, 0.1, -1.15, { ...bodyOf({ skin: 'brown', hair: 'tail', tint: 'black', beard: 'short' }), tunic: 0x6a4a2e }],
  ['Waiting for you', 'wait', 0, 0, 0, { ...bodyOf({ skin: 'pale', hair: 'bun', tint: 'auburn' }), woman: true, tunic: 0x41586b }],
  ['At work', 'work', -2.6, 0.3, 0.55, { ...bodyOf({ skin: 'dark', hair: 'short', tint: 'black', build: 'broad' }), tunic: 0x4a3a2a, apron: 0x3a2c20 }],
  ['On watch', 'guard', -5.4, -0.4, -0.3, LOOKS.captain],
];
export const at = (lx, lz) => { const c = Math.cos(SHOW.yaw), s = Math.sin(SHOW.yaw); return [SHOW.x + lx * c + lz * s, SHOW.z - lx * s + lz * c]; };

export function label(text) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,16,12,0.72)'; x.fillRect(0, 6, 320, 52); x.fillStyle = '#d9cdb4'; x.font = '600 28px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 160, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: 0xd0d0d0 })); s.scale.set(1.75, 0.35, 1);
  return s;
}
export function boards() {
  const Z = Zones.vale, top = deckTop(), hx = 9, hz = 6.5, [wx, wz] = at(0, -3.5), parts = [];
  const floor = Z.floor(wx, wz, hx, hz, SHOW.yaw, top), solid = Z.box(wx, wz, hx, hz, SHOW.yaw, -1e9, top - 0.02);
  const under = new THREE.BoxGeometry(hx * 2, 3, hz * 2); under.translate(0, -1.56, 0); parts.push(paint(under, 0x5a4a38));
  const n = 56, bw = (hx * 2) / n;
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(bw - 0.012, 0.06, hz * 2); b.translate(-hx + (i + 0.5) * bw, -0.03 + 0.004 * ((i * 7) % 3), 0); parts.push(paint(b, [0x7a6548, 0x6f5b40, 0x826c4e, 0x75603f][(i * 5 + (i >> 2)) % 4])); }
  /* the block the one at work stands at, in the boards' own space (they are centred 3.5 m before the row) */
  const blk = new THREE.BoxGeometry(0.44, 0.7, 0.3); blk.translate(-2.6 - 0.2, 0.35, 3.5 + 0.3 - 0.5); parts.push(paint(blk, 0x4a4038));
  const mesh = new THREE.Mesh(mergeGeos(parts), lambert({ vertexColors: true }, { key: 'peopledeck' })); mesh.receiveShadow = true; mesh.castShadow = true;
  mesh.position.set(wx, top, wz); mesh.rotation.y = SHOW.yaw; G.scene.add(mesh);
  return { top, dispose() { solid.dead = true; const i = Z.floors.indexOf(floor); if (i >= 0) Z.floors.splice(i, 1); mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}
/* a bird that wheels over the boards: two wings and a body, plain and dark */
function makeBird(top) {
  const body = new THREE.ConeGeometry(0.05, 0.3, 5); body.rotateX(Math.PI / 2);
  const wing = (s) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ color: 0x16130f, side: THREE.DoubleSide })); w.geometry.translate(0.17 * s, 0, 0); w.geometry.rotateX(-Math.PI / 2); return w; };
  const g = new THREE.Group(), b = new THREE.Mesh(body, new THREE.MeshBasicMaterial({ color: 0x1c1814 })), wr = wing(1), wl = wing(-1); g.add(b, wr, wl); G.scene.add(g);
  const [cx, cz] = at(3.5, -4.5);
  return { g, update(t) { const a = t * 0.55, r = 3.4 + Math.sin(t * 0.23) * 0.8; g.position.set(cx + Math.cos(a) * r, top + 5 + Math.sin(t * 0.4) * 0.7, cz + Math.sin(a) * r); g.rotation.y = -a; const f = Math.sin(t * 9) * 0.6; wr.rotation.z = f; wl.rotation.z = -f; g.updateMatrixWorld(true); },
    dispose() { g.parent?.remove(g); for (const m of [b, wr, wl]) { m.geometry.dispose(); m.material.dispose(); } } };
}

const _v = new THREE.Vector3(), _e = new THREE.Vector3();
class Eyed extends Actor {
  constructor(i, row, top, bird) {
    const [name, does, lx, lz, turn, look] = row, [x, z] = at(lx, lz);
    super({ id: 'eyed:' + i, team: 'folk', name: '', x, z, yaw: SHOW.yaw + turn, hp: 999 });
    this.does = does; this.t = i * 1.7; this.pos.y = top; this.eyed = true;
    this.rig = buildFigure(look, { level: 'B', far: true, r: rng('face:eyed:' + i) }); this.anim = new HumanAnim(this.rig, { r: rng('eyed:' + i) });
    if (does === 'work') this.anim.hold(heldItem('hammer'), null);
    if (does === 'guard') this.anim.hold(heldItem('ironsword'), null);
    this.gs = { owner: this, role: does === 'guard' ? 'guard' : null, look: null, thing: does === 'bird' ? bird.g : null, far: false, eye: null };
    this.sign = label(name); this.sign.position.y = 2.16; this.rig.root.add(this.sign); G.scene.add(this.rig.root);
  }
  /* the link opens on people already at what they do and looking at things: three seconds of it, the first time you are by */
  update(dt) {
    const E = G.eyed; if (E && !E.warm && this.zone === G.zone && this.dist(G.player) < 40) { E.warm = true; for (let k = 0; k < 90; k++) for (const o of E.list) o.step(1 / 30); }
    this.step(dt);
  }
  step(dt) {
    const p = G.player, d = this.dist(p), near = this.zone === G.zone && d < 160;
    this.rig.root.visible = near; if (!near) return;
    this.t += dt; this.vel.set(0, 0, 0); if (this.gs.thing && G.eyed) G.eyed.bird.update(G.t);
    /* the one who waits turns their head to you, as the people of the vale do; nobody else's animation looks at anything */
    const look = this.does === 'wait' && d < 9 && !p.dead ? p.headPos(_v) : null;
    if (d < 0.7 && !p.dead) { const k = (0.7 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    /* the two who talk take it in turns, some seconds each */
    const turnA = Math.floor(G.t / 3.4) % 2 === 0, says = (this.does === 'talkA' && turnA) || (this.does === 'talkB' && !turnA);
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = 0; s.vz = 0; s.vy = 0; s.mode = 'move'; s.u = 0; s.look = look; s.armed = false; s.block = false; s.action = null;
    s.gesture = this.does === 'work' ? 'hammer' : says ? 'talk' : null;
    this.anim.update(dt, s);
    this.rig.talking = says;
    const g = this.gs, c = G.cam && G.cam.c ? G.cam.c.getWorldPosition(_e) : null; g.look = look; g.eye = c; g.far = c ? c.distanceTo(this.pos) > FACE : false;
    this.rig.tick(dt, g);
  }
  dispose() { const r = this.rig; this.anim.hold(null, null); r.root.parent?.remove(r.root); r.mesh.geometry.dispose(); r.mesh.material.dispose(); if (r.farMesh) r.farMesh.geometry.dispose(); this.sign.material.map.dispose(); this.sign.material.dispose(); }
}

export function syncEyed() {
  const show = !!flag(FLAG);
  if (!show && G.eyed) { for (const a of G.eyed.list) { a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); } G.eyed.deck.dispose(); G.eyed.bird.dispose(); G.eyed = null; }
  if (show && !G.eyed) {
    const deck = boards(), bird = makeBird(deck.top), list = ROW().map((row, i) => new Eyed(i, row, deck.top, bird));
    G.actors.push(...list); G.eyed = { deck, list, bird };
  }
  return G.eyed;
}
G.on('foes', (add) => { if (!add) syncEyed(); });

/* the link's row for game/jumps.js: `ready` is that file's own way of making a character who has begun */
export const eyesJump = (ready) => ({
  name: 'The new bodies: eyes that look at things', what: 'A clear morning by the west road, on a floor of boards, with the new bodies switched on for this link only. Six people stand four and a half metres ahead with a name over each: one waiting for you, two talking to each other, one hammering at a block, a guard on watch and one watching a bird that wheels overhead. Walk among them: they notice you, look away and look back; stop in front of one and they look for longer. You are the new figure too, and your own eyes go where the camera looks.', hour: 8.5,
  at: [SHOW.x - Math.sin(SHOW.yaw) * 4.5, SHOW.z - Math.cos(SHOW.yaw) * 4.5, SHOW.yaw + Math.PI], get y() { return deckTop(); }, setup() { ready(); setFlag('people-all'); setFlag(FLAG); }, open() { G.cam.pitch = -0.06; },
});
