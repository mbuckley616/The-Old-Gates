/* global THREE */
// The new figure on its two test links (Session 3536), and nowhere else. Michael, 25 Dec 2026: "I would like our
// humanoids to look more realistic." One figure, the player, is rebuilt (actors/figure.js) and shown beside the old one
// (actors/rig.js) for him to choose how far everyone is to be taken.
//
// Which body the player has is read in ONE place, `figureLevel()`: the world's flag `people-new` or `people-new-fight`,
// which only those two jump-ins set, on the jump-ins' own save rows. With neither set (a new game, a save, every other
// jump-in) it answers nothing and the player is built by buildHuman as before. `?level=A`, `B` or `C` on either link
// picks the level the player wears there; B is what is recommended.
//
// `people-new` also stands a row of bodies by the road: the old figure and levels A, B and C, idle and named, and behind
// them five of the recommended level doing things, so the joints can be judged. They are bodies only: they have no
// lines, nothing is saved of them, and they are gone when the flag is.
import { G } from '../game/ctx.js';
import { flag, bodyOf, ITEMS } from '../game/state.js';
import { rng } from '../core/util.js';
import { Actor } from './actor.js';
import { buildHuman, heldItem } from './rig.js';
import { buildFigure, LEVELS } from './figure.js';
import { buildFigure as buildWas } from './figure-3543.js';   /* the body as Session 3543 left it, kept for the row's comparison (Session 3609) */
import { HumanAnim } from './anim.js';
import { MOVES } from '../game/moves.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { lambert, mergeGeos, paint } from '../render/shared.js';

export const RECOMMENDED = 'B';
/* where the row stands (the vale: level ground beside the road) and which way it faces; where the fight's two stand */
export const SHOW = { x: -194.65, z: 137.6, yaw: 2.99, from: 7 };
export const FIGHT = { x: -190, z: 150.9, yaw: Math.PI / 2, from: 12 };
/* the boards the row stands on, in the row's own space: the meadow's grass stands to the knee and would hide every
   boot. Its top is `DECK.y` over the highest land under it, and it is stepped down to the grass all round */
export const DECK = { x0: -8, x1: 8, z0: -9.5, z1: 6.8, lift: 0.12, rise: 0.19, tread: 0.42, steps: 7 };
const W = (lx, lz) => { const c = Math.cos(SHOW.yaw), s = Math.sin(SHOW.yaw); return [SHOW.x + lx * c + lz * s, SHOW.z - lx * s + lz * c]; };
export function deckTop() { let hi = -1e9; for (let x = DECK.x0; x <= DECK.x1; x += 2) for (let z = DECK.z0; z <= DECK.z1; z += 2) { const q = W(x, z); hi = Math.max(hi, heightAt(q[0], q[1])); } return hi + DECK.lift; }
function buildDeck() {
  const Z = Zones.vale, D = DECK, top = deckTop(), cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2, hx = (D.x1 - D.x0) / 2, hz = (D.z1 - D.z0) / 2, [wx, wz] = W(cx, cz);
  const solid = [], floors = [], parts = [];
  const tier = (i) => { const g = i * D.tread, y = top - i * D.rise; floors.push(Z.floor(wx, wz, hx + g, hz + g, SHOW.yaw, y)); solid.push(Z.box(wx, wz, hx + g, hz + g, SHOW.yaw, -1e9, y - 0.02)); const b = new THREE.BoxGeometry((hx + g) * 2, 3, (hz + g) * 2); b.translate(cx, -i * D.rise - 1.5, cz); parts.push(paint(b, i % 2 ? 0x5a4a38 : 0x66543e)); };
  for (let i = D.steps; i >= 1; i--) tier(i);
  floors.push(Z.floor(wx, wz, hx, hz, SHOW.yaw, top)); solid.push(Z.box(wx, wz, hx, hz, SHOW.yaw, -1e9, top - 0.02));
  /* the boards, each a little its own colour */
  const n = Math.round((D.x1 - D.x0) / 0.32), bw = (D.x1 - D.x0) / n;
  for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(bw - 0.012, 0.06, hz * 2); b.translate(D.x0 + (i + 0.5) * bw, -0.03 + 0.004 * ((i * 7) % 3), cz); parts.push(paint(b, [0x7a6548, 0x6f5b40, 0x826c4e, 0x75603f][(i * 5 + (i >> 2)) % 4])); }
  const mesh = new THREE.Mesh(mergeGeos(parts), lambert({ vertexColors: true }, { key: 'peopledeck' })); mesh.receiveShadow = true; mesh.castShadow = true;
  mesh.position.set(SHOW.x, top, SHOW.z); mesh.rotation.y = SHOW.yaw; G.scene.add(mesh);
  return { mesh, top, dispose() { for (const it of solid) it.dead = true; for (const f of floors) { const i = Z.floors.indexOf(f); if (i >= 0) Z.floors.splice(i, 1); } mesh.parent?.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } };
}

export function figureLevel() {
  if (!(flag('people-new') || flag('people-new-fight'))) return null;
  let q = null; try { q = new URLSearchParams(location.search).get('level'); } catch (e) { /* no page: a test */ }
  return q && LEVELS[q] && q !== 'far' ? q : RECOMMENDED;
}
/* a body for this look: the new figure on the test links, the game's own everywhere else */
export function bodyFor(look) {
  const L = figureLevel();
  return L ? buildFigure({ ...look, cowl: look.cloak || 0x34485c }, { level: L, r: rng('face:you') }) : buildHuman(look);
}

const _v = new THREE.Vector3(), _e = new THREE.Vector3();
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(20,16,12,0.72)'; x.fillRect(0, 6, 256, 52); x.fillStyle = '#d9cdb4'; x.font = '600 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: 0xd0d0d0 })); s.scale.set(1.4, 0.35, 1); s.position.y = 2.14; s.userData.label = true;
  return s;
}

/* one of the bodies shown: `level` is 'old' or a level of the new figure; `does` is what it is doing */
class Shown extends Actor {
  constructor(o, look) {
    super({ id: 'shown:' + o.i, team: 'folk', name: '', x: o.x, z: o.z, yaw: o.yaw, hp: 999 });
    this.o = o; this.home = { x: o.x, z: o.z, yaw: o.yaw }; this.t = 0; this.shown = true;
    const spec = { ...look, ...(o.spec || {}) };
    this.rig = o.level === 'old' ? buildHuman(spec) : (o.level === 'was' ? buildWas : buildFigure)(spec, { level: o.level === 'was' ? 'B' : o.level, far: true, r: rng('face:' + (o.face || o.label)) });
    this.anim = new HumanAnim(this.rig, { r: rng('shown:' + o.i) });
    const armed = o.does === 'guard' || o.does === 'swing';
    this.anim.hold(armed ? heldItem('sword') : null, o.does === 'guard' ? heldItem('shield') : null);
    this.armed = armed;
    if (o.does === 'swing') { const def = MOVES.light3; this.act = { def, t: def.hit[0] + 0.02, hit: new Set(), n: 1, keys: def.keys, two: def.two, left: def.left, swing: true, charge: 1, held: 0, lungeK: 1, pb: new THREE.Vector3(), pt: new THREE.Vector3(), has: false, rate: 1, sfx: true }; }
    this.sign = label(o.label); this.rig.root.add(this.sign);
    G.scene.add(this.rig.root);
  }
  update(dt) {
    const p = G.player, d = this.dist(p), o = this.o, near = this.zone === G.zone && d < 160;
    this.rig.root.visible = near; if (!near) return;
    this.t += dt;
    let look = null;
    if (o.does === 'walk') {
      /* six metres up and six back, turning at each end */
      const leg = 6, per = (leg / 1.3) * 2 + 2.4, u = (this.t + (o.lag || 0)) % per, half = per / 2, out = u < half, uu = out ? u : u - half, going = uu < leg / 1.3;
      const want = this.home.yaw - Math.PI / 2 + (out ? 0 : Math.PI);
      let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 5);
      const sp = going ? 1.3 : 0; this.vel.x += (this.fx * sp - this.vel.x) * Math.min(1, dt * 6); this.vel.z += (this.fz * sp - this.vel.z) * Math.min(1, dt * 6);
      this.physics(dt);
    } else {
      this.vel.set(0, 0, 0);
      if (d < 9 && !p.dead && (o.does === 'idle' || o.does === 'speak')) look = p.headPos(_v);
    }
    if (d < 0.7 && !p.dead) { const k = (0.7 - d) / (d || 1); p.pos.x += (p.pos.x - this.pos.x) * k; p.pos.z += (p.pos.z - this.pos.z) * k; }
    const s = this.st; s.x = this.pos.x; s.y = this.pos.y; s.z = this.pos.z; s.yaw = this.yaw; s.vx = this.vel.x; s.vz = this.vel.z; s.vy = 0; s.mode = 'move'; s.u = 0;
    s.armed = this.armed; s.block = o.does === 'guard'; s.action = this.act || null; s.gesture = null; s.look = look; s.rest = o.does === 'sit' ? (this.rst || (this.rst = { kind: 'sit', k: 1, h: 0 })) : null;
    this.anim.update(dt, s);
    if (this.rig.tick) { this.rig.talking = o.does === 'speak' && d < 6; this.rig.tick(dt, { look, eye: G.cam && G.cam.c ? G.cam.c.getWorldPosition(_e) : null }); }
    /* the name hangs over the head wherever the body has gone, and faces whoever looks */
    this.sign.position.y = (o.does === 'sit' ? 1.6 : 2.14);
  }
  dispose() {
    const r = this.rig; this.anim.hold(null, null); r.root.parent?.remove(r.root); r.mesh.geometry.dispose(); r.mesh.material.dispose(); if (r.farMesh) r.farMesh.geometry.dispose();
    this.sign.material.map.dispose(); this.sign.material.dispose();
  }
}

/* the rows, in the showroom's own space: x along the row, z back from the road; turned by SHOW.yaw into the world */
export function showRows() {
  const R = RECOMMENDED, rows = [
    { level: 'old', does: 'idle', label: 'As it is now', x: 2.4, z: 0 }, { level: 'was', does: 'idle', label: 'Level B, before', face: 'Level B', x: 0, z: 0 },
    { level: 'B', does: 'idle', label: 'Level B, now', face: 'Level B', x: -2.4, z: 0 },
    { level: R, does: 'walk', label: 'Walking', x: 3, z: 5.6, spec: bodyOf({ skin: 'tan', hair: 'short', tint: 'auburn', build: 'broad' }) }, { level: R, does: 'guard', label: 'On guard', x: 2.4, z: 3.6, spec: { ...bodyOf({ skin: 'brown', hair: 'tail', tint: 'black', beard: 'short' }), ...ITEMS.kettle_hat.look, ...ITEMS.hide_gauntlets.look, ...ITEMS.leather_greaves.look } }, { level: R, does: 'swing', label: 'Mid-swing', x: 0, z: 3.6, spec: bodyOf({ skin: 'pale', hair: 'short', tint: 'straw', build: 'slight' }) },
    { level: R, does: 'sit', label: 'Seated', x: -2.4, z: 3.6, spec: { ...bodyOf({ skin: 'olive', hair: 'long', tint: 'black' }), woman: true, skirt: 'long', dress: 0x5a3f52 } }, { level: R, does: 'speak', label: 'Speaking', x: -4.8, z: 3.6, spec: { ...bodyOf({ skin: 'dark', hair: 'bun', tint: 'black' }), glove: undefined, woman: true } }, { level: 'old', does: 'walk', label: 'Walking, as now', x: 3, z: 6.3, lag: 2.2 },
  ];
  /* (a body faces (-sin yaw, -cos yaw): the row's own +z is behind it) */
  return rows.map((r, i) => { const q = W(r.x, r.z); return { ...r, i, x: q[0], z: q[1], yaw: SHOW.yaw }; });
}

/* asked whenever the world's enemies are made (a new game, a jump-in, a rest), as Varek and the statue are */
export function syncPeople() {
  const p = G.player, want = figureLevel();
  if (p && p.rig && (p.rig.level || null) !== want) p.rebuild();
  const show = !!flag('people-new');
  if (!show && G.shown) { for (const a of G.shown) { a.dispose(); const i = G.actors.indexOf(a); if (i >= 0) G.actors.splice(i, 1); } G.shown = null; G.peopleDeck.dispose(); G.peopleDeck = null; }
  if (show && !G.shown) { G.peopleDeck = buildDeck(); const look = { ...p.plain }; G.shown = showRows().map((o) => new Shown(o, look)); G.actors.push(...G.shown); }
  return G.shown || null;
}
/* for the console and for a check's pictures: the two builders and what is needed to pose a body by hand */
G.people = { MOVES, LEVELS, buildFigure, buildHuman, heldItem, HumanAnim, figureLevel, bodyOf };
export function wirePeople() { G.on('foes', (add) => { if (!add) syncPeople(); }); }
/* the two outlaws of `people-new-fight`: the game's own bodies, to be fought in the new one */
export const fightRows = () => (flag('people-new-fight') ? [0, 1].map((i) => ({ id: 'peoplefight:' + i, kind: 'bandit', x: FIGHT.x + (i ? 1.4 : -1.4) * Math.cos(FIGHT.yaw), z: FIGHT.z - (i ? 1.4 : -1.4) * Math.sin(FIGHT.yaw), yaw: FIGHT.yaw })) : []);
