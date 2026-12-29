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
import { Bodies } from './bodies.js';   /* the shapes of bodies, cut on a thread beside the game (Session 3778) */
import { Actor } from './actor.js';
import { buildHuman, heldItem } from './rig.js';
import { buildFigure, LEVELS, fairOf } from './figure.js';
import { HAT, HAT_DY, sunk } from './figure-shape.js'; export { HAT, HAT_DY };
import { cloakOf } from './cloaks.js';
import { FACE } from './gaze.js';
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

/* ---- Everyone (Session 3610) ---------------------------------------------------------------------------------------
   THE SWITCH. `EVERYONE` is the one value that puts every person in the game in the new body: the player at B, and each
   other person B within `NEAR` metres of the eye and the far body beyond. It has been on since Michael's yes of
   26 Dec 2026 (Session 3674). `?people=off` on any link puts the old bodies back for that page (nothing is saved), to set
   the two side by side or to measure a machine with `?perf&people=off`; the flag `people-all` that some jump-ins set was
   how the new bodies were seen before then, and does nothing more now.

   ONE PLACE DECIDES A BODY: `person(look, o)`. Whoever builds a person calls it where it called buildHuman, and is
   handed what buildHuman hands back, to the bone: the same nineteen bones, root, rest and mesh, so an owner, its
   animator, its cloak and what it holds never learn which body is drawn. With the switch off that is all that happens.
   With it on, `People.update` (once a frame, main.js) dresses each person who can be seen in the new figure's meshes,
   bound to those same nineteen bones (and twenty-two of the figure's own, hung under them: jaw, lids, eyes, brows, lips, the mouth's corners, fingers), and
   hides the old mesh; switched off again it takes them away. The far body is made when a person is first seen within
   `REACH`; the near one when they first come within `NEAR`, and it is let go when they have been well away for a
   while. Every shape is cut on a thread beside the game (actors/bodies.js; Session 3778) and put on when it has come, a
   few hundredths of a second later, one of the finer ones a frame: until then they wear what they had on. On the spot it
   is cut only behind a dark screen, for one who stands before you out of nowhere, and for one who has waited `LATE` frames; one who has not been seen at all for `GONE` seconds (another region's, a room's) wears nothing of it. People of one look share one geometry. Whoever fights (`o.who`, an actor with a mind) is near wherever they
   stand. Nothing may lean on a body being finished: until it is, the old one is drawn.

   WHO IS NEVER CHANGED: a look with anything of `NEVER` (what is no longer a person: rig.js's hollow, reach, claws,
   gaunt, skull, float, tatters), and whoever is built with `o.old` (the undead, the Warden, the wraith). WHO IS NOT
   CHANGED YET: a look that wears what actors/figure.js does not draw (`NOT_YET`). A name leaves that list when the
   figure draws it. And a look whose bones do not rest where the figure's do is left alone and counted (`misfit`). */
export const EVERYONE = true;
export const NEAR = 30, MARGIN = 2.5, REACH = 110, FIRST = 60, AWAY = 46, KEEP = 6, GONE = 25;
export const NEVER = ['hollow', 'reach', 'claws', 'gaunt', 'skull', 'float', 'tatters'];
export const NOT_YET = [];   /* (emptied by Session 3611: actors/figure-wear.js draws hoods, aprons, mantles, dresses, coats and a wide span) */
let forced = null; try { const q = new URLSearchParams(location.search).get('people'); if (q === 'on') forced = true; if (q === 'off') forced = false; } catch (e) { /* no page: a test */ }
export function peopleOn() { return forced !== null ? forced : EVERYONE || !!flag('people-all'); }
export function fits(look) { for (const k of NEVER) if (look[k]) return false; for (const k of NOT_YET) if (look[k]) return false; return true; }

export function figureLevel() {
  if (!(flag('people-new') || flag('people-new-fight'))) return peopleOn() ? RECOMMENDED : null;
  let q = null; try { q = new URLSearchParams(location.search).get('level'); } catch (e) { /* no page: a test */ }
  return q && LEVELS[q] && q !== 'far' ? q : RECOMMENDED;
}
/* the player's body, and the inventory's figure of it: the new figure whole, at its level, or the game's own */
export function bodyFor(look) {
  const L = figureLevel();
  const k = cloakOf(look);   /* the roll of cloth at the neck is the cloak's, and is not there with none on (Session 3640) */
  return L ? buildFigure(k ? { ...look, cowl: k.cowl } : look, { level: L, r: rng('face:you') }) : buildHuman(look);
}

const FACES = [], ownerOf = (rig) => { for (const a of G.actors) if (a.rig === rig) return a; for (const a of G.folk) if (a.rig === rig) return a; return null; };
const ALL = [], GEO = new Map(), SPHERE = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2.6), _w = new THREE.Vector3(), _c = new THREE.Vector3();
const HIDDEN = 30;   /* a layer no camera draws */
let worn = 0, frame = 0, sweepAt = 0;
const keyOf = (look, o) => { const ks = Object.keys(look).sort(); let k = (o.cowl ? 'cowl' + o.cowl : '') + (o.over ? 'over:' + o.id : '') + (o.also ? 'also:' + JSON.stringify(o.also) : ''); for (const n of ks) { const v = look[n]; if (v !== undefined && typeof v !== 'function') k += '|' + n + ':' + (typeof v === 'object' && v ? JSON.stringify(v) : v); } return k; };
const specOf = (e) => ({ ...e.look, ...(e.o.cowl ? { cowl: e.o.cowl } : null), ...e.o.also, fair: fairOf(e.look) /* everyone but you has a place on the scale of faces: their own, or one off their look (Session 3647) */ });   /* (`o.also`: what the new body alone is told of a look) */
/* the shapes made for one look: `far`, `mid` and `near`, each { geo, n (how many wear it), q (what is asked of the thread) } */
const LV = { far: 'far', mid: 'A', near: RECOMMENDED }, LATE = 90;
const SOON = 2000;  /* and at the least this many milliseconds: a check steps the game faster than a thread can answer */
const slot = () => ({ geo: null, n: 0, q: {}, since: -1, from: 0, asked: 0 });
function geoOf(key) { let g = GEO.get(key); if (!g) GEO.set(key, g = { far: slot(), mid: slot(), near: slot() }); return g; }
/* behind the fade, where a second's work is a second's wait and not a stutter */
const dark = () => !!G.post && G.post.final.uniforms.uFade.value > 0.9;
let laying = 0;   /* how many shapes have been put on this frame: one, but behind the fade (each is made ready for the card as it is first drawn) */
/* a look's shape at one of the three, if it is there: asked for if it is not, by how far off its person is. `now`: cut here and at once */
function shaped(e, L, d, now) {
  const g = geoOf(e.key)[L]; if (g.geo) return g.geo; const spec = e.spec || (e.spec = specOf(e));
  if (g.since < 0 || frame - g.asked > 40) { g.since = frame; g.from = performance.now(); } g.asked = frame;
  if (!now && !g.q.geo) { if (Bodies.dead || g.q.bad ? frame - g.since > 20 && !laying : frame - g.since > LATE && !laying && performance.now() - g.from > SOON) now = true; }
  if (now) Bodies.cutNow(g.q, spec, LV[L], own(e)); else if (!Bodies.ask(g.q, spec, LV[L], d, own(e)) || laying) return null;
  laying++; g.geo = g.q.geo; g.q = {}; g.since = -1; People.built[L]++; return g.geo;
}
/* one fewer wears it: the last to take it off lets it go */
function let1(g, L) { const s = g[L]; if (--s.n <= 0) { s.n = 0; if (s.geo) s.geo.dispose(); s.geo = null; s.q = {}; } }
/* What a person wears that is their module's own (Session 3612): `o.over(HS)` hands back a geometry made on rig.js's
   nineteen bones (a hat, a kerchief, a long apron: world/ironhaven-folk-body.js), with what sits on the head made for a
   head `HS` times the size the hat was drawn for. It is laid into the new body's own geometry, near and far, as it is
   laid into the old one's, so a person dressed is still one draw; such a geometry is that person's alone (`o.id`).
   The figure's first nineteen bones are rig.js's in rig.js's order, so the hat's weights mean the same on both */
/* (how it is laid in, and the hair drawn in under a hat by `o.under(HS)`, the hat's hollow: actors/figure-shape.js) */
function own(e) {
  if (!e.o.over) return null; if (e.dress) return e.dress; const g = sunk(e.o.over(HAT)), at = {}; for (const k in g.attributes) at[k] = g.attributes[k].array;
  return (e.dress = { over: { at, index: g.index.array }, under: e.o.under ? e.o.under(HAT) : null });
}
/* The middle body (level A, under half the near one's triangles and its shadow's; Session 3736), for a crowd. Whoever has many people about
   says of each, as `rig.detail`, the finest body they may wear: 0 the far one, 1 this, 2 or nothing said the near one. One who fights
   wears the near one whatever is said. It has no moving face and no fingers, so it is for those a few metres off. `rig.soon` is the finest they may be about to
   wear, which is then cut before it is wanted (Session 3778) */
function showMid(e, d, now) {
  if (!e.mid) { const geo = shaped(e, 'mid', d, now); if (!geo) return false; const m = new THREE.SkinnedMesh(geo, e.rig.mesh.material); m.bind(e.fig.sk, e.fig.F.mesh.bindMatrix); m.castShadow = m.receiveShadow = true; m.boundingSphere = SPHERE; m.userData.person = 'mid'; e.rig.root.add(m); e.mid = m; geoOf(e.key).mid.n++; }
  if (e.near) e.near.visible = false; e.fig.far.visible = false; e.mid.visible = true; e.isNear = false; e.isMid = true; e.fig.F.tick(1, {}); return true;
}
function dropMid(e) { if (!e.mid) return; if (e.isMid) showFar(e); e.mid.parent?.remove(e.mid); e.mid = null; let1(geoOf(e.key), 'mid'); }

export function person(look = {}, o = {}) {
  const rig = buildHuman(look);
  if (o.old || !fits(rig.spec)) { const why = o.old ? 'old' : NEVER.concat(NOT_YET).filter((k) => rig.spec[k]).concat(rig.spec.skirt === 'long' ? ['long'] : []).join('+'); People.kept[why] = (People.kept[why] || 0) + 1; return rig; }
  People.made++; Bodies.begin();
  ALL.push(rig.person = { rig, look, o, key: null, fig: null, near: null, isNear: false, seen: false, gone: 0, away: 0, hid: 0, misfit: false });
  return rig;
}
/* a body's owner is done with it: what it wore of the new figure goes with it */
export function unperson(rig) { const i = ALL.findIndex((e) => e.rig === rig); if (i >= 0) { strip(ALL[i]); ALL.splice(i, 1); } }
/* the same person in another look, where they stand (Session 3983): what they wear, never how they are built, so their bones, their animator and what they hold are the same. The body under the
   new one is left as it was made. Behind a dark, or out of sight: they are dressed again as one first seen is */
export function redress(rig, look) { const e = rig.person; if (!e || e.look === look) return; strip(e); e.look = look; e.key = e.spec = null; }

/* the far body, on this person's own bones */
function dress(e, d, now) {
  const rig = e.rig; e.key = e.key || keyOf(e.look, e.o); const geo = shaped(e, 'far', d, now); if (!geo) return false;
  const g = geoOf(e.key), F = buildFigure(e.spec, { level: 'far', geo });
  /* (a woman's shoulders are narrower on the figure and its arms hang that much nearer, two centimetres: her arms' bones
     go in with them while she wears it, and back when she does not. Nothing else may differ) */
  let inX = 0;
  for (const n in rig.bones) {
    const a = rig.rest[n], b = F.rest[n];
    if (b && e.look.woman && /^(arm|fore|hand)[RL]$/.test(n) && Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < 2e-3 && Math.abs(a.x - b.x) < 0.04) { if (n === 'armR') inX = b.x - a.x; continue; }
    if (!b || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) > 2e-3) { e.misfit = true; People.misfit++; if (!g.far.n) { g.far.n = 1; let1(g, 'far'); } F.mesh.material.dispose(); return false; }
  }
  e.inX = inX; rig.bones.armR.position.x += inX; rig.bones.armL.position.x -= inX;
  g.far.n++;
  /* the figure's twelve bones of its own are hung under this person's; its nineteen are let go */
  const added = [], bones = F.mesh.skeleton.bones.map((b) => { if (rig.bones[b.name]) return rig.bones[b.name]; if (rig.bones[b.parent.name]) { rig.bones[b.parent.name].add(b); added.push(b); } return b; });
  const sk = new THREE.Skeleton(bones, F.mesh.skeleton.boneInverses), mat = rig.mesh.material;
  F.mesh.material.dispose();
  const far = new THREE.SkinnedMesh(geo, mat); far.bind(sk, F.mesh.bindMatrix); far.castShadow = true; far.receiveShadow = true; far.boundingSphere = SPHERE; far.frustumCulled = rig.mesh.frustumCulled; far.userData.person = 'far';
  rig.root.add(far); rig.mesh.layers.set(HIDDEN);   /* (not `visible`: the bones hang under the old mesh, and what is held hangs on the bones) */
  F.bones = rig.bones; F.root = rig.root; F.rest = rig.rest;
  e.fig = { F, sk, far, added }; e.isNear = false; worn++;
  return true;
}
function showNear(e, d, now) {
  const f = e.fig;
  if (!e.near) { const geo = shaped(e, 'near', d, now); if (!geo) return false; const m = new THREE.SkinnedMesh(geo, e.rig.mesh.material); m.bind(f.sk, f.F.mesh.bindMatrix); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = SPHERE; m.userData.person = 'near'; e.rig.root.add(m); e.near = m; geoOf(e.key).near.n++; }
  if (e.mid) e.mid.visible = false; e.isMid = false; e.near.visible = true; f.far.visible = false; e.isNear = true; f.F.tick(1, {});   /* (the fingers close at once on what is held) */ return true;
}
function showFar(e) { if (e.near) e.near.visible = false; if (e.mid) e.mid.visible = false; e.isMid = false; e.fig.far.visible = true; e.isNear = false; }
function dropNear(e) {
  if (!e.near) return; if (e.isNear) showFar(e);
  e.near.parent?.remove(e.near); e.near = null; let1(geoOf(e.key), 'near');
}
function strip(e) {
  if (!e.fig) return; dropMid(e); dropNear(e); const f = e.fig, g = geoOf(e.key);
  f.far.parent?.remove(f.far); for (const b of f.added) b.parent?.remove(b); f.sk.dispose();
  if (g.far.n <= 1) { for (const L in g) { g[L].n = 0; let1(g, L); } GEO.delete(e.key); } else g.far.n--;
  if (e.inX) { e.rig.bones.armR.position.x -= e.inX; e.rig.bones.armL.position.x += e.inX; e.inX = 0; }
  e.rig.mesh.layers.set(0); e.fig = null; e.dress = null; e.isNear = false; e.seen = false; worn--;
}
const shown = (o) => { for (let n = o; n; n = n.parent) { if (!n.visible) return false; if (n.isScene) return true; } return false; };
/* where a body stands, into `_w`: most hang in the scene itself or in a group of it that was never moved, and then it is their own place (a walk up
   the tree for each of a city's people, each frame, was a tenth of what the crowd cost; Session 3778) */
function placeOf(o) { const p = o.parent; if (p.isScene || (p.parent && p.parent.isScene && p.position.x === 0 && p.position.y === 0 && p.position.z === 0 && p.quaternion.w === 1 && p.scale.x === 1)) _w.copy(o.position); else o.getWorldPosition(_w); }

export const People = {
  misfit: 0, built: { far: 0, mid: 0, near: 0 }, made: 0, kept: {},   /* (`kept`: who stayed in the old body since the page loaded, by what they wear) */
  get on() { return peopleOn(); }, get all() { return ALL; },
  force(v) { forced = v === undefined ? null : v; },
  /* how many are in the old body, the far one and the near one, of those the switch can change; and of the shared geometries */
  count() { let old = 0, far = 0, near = 0; for (const e of ALL) if (!e.fig) old++; else if (e.isNear) near++; else far++; let gf = 0, gn = 0; for (const g of GEO.values()) { if (g.far.geo) gf++; if (g.near.geo) gn++; } return { people: ALL.length, old, far, near, geos: { far: gf, near: gn }, misfit: People.misfit }; },
  dark,   /* (whoever makes many people at once makes them all behind the fade, and one a frame in front of it) */
  /* One who is about to be shown, by whoever keeps them out of sight until then (a crowd's body, for which a small figure stands): asked
     each frame, it says when they are dressed, so that nobody is ever seen changing (Session 3778) */
  get laid() { return laying > 0; }, took() { laying++; },   /* (a person made by a crowd counts as one of the frame's too) */
  ready(rig, d) { const e = rig.person; if (!e || e.misfit || !peopleOn()) return true; e.hid = 0; if (!e.fig) dress(e, d, dark()); return !!e.fig || e.misfit; },
  /* one who is out of sight and will stand `d` metres off when a door opens (a crowd's, from the room you are in; Session 3886): their body for it is asked of
     the thread and put on unseen, one shape a frame, and kept for as long as this is asked. `finest` as `rig.detail` */
  comes(rig, d, finest) { const e = rig.person; if (!e || e.misfit || !peopleOn()) return; e.hid = 0; if (!e.fig) dress(e, d, false); else if (finest === 2 && !e.near) showNear(e, d, false); else if (finest === 1 && !e.mid) showMid(e, d, false); },
  update(dt, cam) {
    const on = peopleOn();
    FACES.length = 0;
    if (!on) { if (worn) for (const e of ALL) strip(e); if (ALL.length && Math.abs(G.t - sweepAt) > 1.5) this.sweep(); return; }
    frame++; cam.getWorldPosition(_c);
    const t0 = performance.now(), hush = dark(); let spent = 0;
    for (let i = 0; i < ALL.length; i++) {
      const e = ALL[i]; if (e.misfit) continue;
      const root = e.rig.root, see = shown(root);
      if (!see) { e.seen = false; if (e.fig && (e.hid += dt) > KEEP) { if (e.near) dropNear(e); if (e.mid) dropMid(e); if (e.hid > GONE) strip(e); } continue; }
      e.hid = 0;
      placeOf(root); const d = _w.distanceTo(_c), who = e.o.who, fights = !!who && !who.dead && who.ai !== undefined && who.ai !== 'idle' && who.ai !== 'home';
      const first = !e.seen, now = hush; e.seen = true;   /* (behind the fade: now, whatever it costs) */
      if (!e.fig) {
        if (d > REACH && !fights) continue;
        /* one who comes into sight close by is dressed there and then, in the far body, which is small; further off, as they come */
        if (!((first || hush) && d < FIRST) && spent > 4) continue;
        if (!dress(e, d, (first || hush) && d < FIRST)) continue; spent = performance.now() - t0;
      }
      const f = e.fig; f.far.frustumCulled = e.rig.mesh.frustumCulled; if (e.near) e.near.frustumCulled = f.far.frustumCulled; if (e.mid) e.mid.frustumCulled = f.far.frustumCulled;
      const most = fights || e.rig.detail === undefined ? 2 : e.rig.detail, close = d < (e.isNear || e.isMid ? NEAR + MARGIN : NEAR - MARGIN), want = most === 2 && (fights || close);
      if (e.rig.soon > most) { if (e.rig.soon === 2) { if (!e.near) shaped(e, 'near', d + 20); } else if (!e.mid) shaped(e, 'mid', d + 20); }
      if (most === 1 && d < NEAR + 10) {   /* (until theirs is made, they wear what they had on) */
        if (!e.isMid) showMid(e, d, now);
        if (e.near && (e.away += dt) > KEEP) dropNear(e); if (e.isNear) { e.d = d; FACES.push(e); } continue;
      }
      if (want && !e.isNear) showNear(e, d, now);
      else if (!want && e.isNear) showFar(e);
      else if (!want && most === 2 && d < NEAR + 10 && !e.near) shaped(e, 'near', d + 20);   /* (coming: its near body is begun before it is wanted) */
      if (e.isMid && !want) showFar(e);
      if (e.near) { if (d > AWAY && !fights) { if ((e.away += dt) > KEEP) dropNear(e); } else e.away = 0; }
      if (e.isNear) { e.d = d; FACES.push(e); }   /* (ticked by `faces`, when everyone's animation has run) */
    }
    Bodies.send(); laying = 0;   /* (here and not as it begins: the crowd has asked before this, in the same frame) */
    if (Math.abs(G.t - sweepAt) > 1.5) this.sweep();
  },
  /* The near bodies' eyes, lids, jaws and fingers, and what each is looking at (actors/gaze.js; Session 3617). Called
     once a frame AFTER everything that animates a person (main.js), because the look adds to the head's turn and an
     animation that ran later would take it off again. Whose body it is is found once, by the body */
  faces(dt) {
    for (let i = 0; i < FACES.length; i++) {
      const e = FACES[i], f = e.fig; if (!f || !e.isNear) continue;
      if (e.own === undefined || (e.own === null && e.tries < 3 && G.t > e.tryAt)) { e.own = e.o.who || ownerOf(e.rig); e.tries = (e.tries || 0) + 1; e.tryAt = G.t + 1.5; }
      const s = e.gs || (e.gs = { owner: null, far: false, look: null }), own = e.own;
      s.owner = own; s.far = e.d > FACE; s.look = own && own.st && own.st.look ? own.st.look : null;
      f.F.shut = !!(own && (own.dead || own.k && own.k.asleep)) || !!e.rig.asleep;   /* (or walks in its sleep: world/fogcrew.js; Session 3851) */
      f.F.tick(dt, s);
    }
    FACES.length = 0;
  },
  /* whoever's body is in no scene any more (an enemy made again at a rest, a room left) is forgotten */
  sweep() { sweepAt = G.t; for (let i = ALL.length - 1; i >= 0; i--) { const e = ALL[i]; if (e.rig.root.parent) { e.gone = 0; continue; } if (++e.gone > 1) { strip(e); ALL.splice(i, 1); } } },
};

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
    this.rig = o.level === 'old' ? buildHuman(spec) : buildFigure(spec, { level: o.level, far: true, r: rng('face:' + (o.face || o.label)) });
    this.anim = new HumanAnim(this.rig, { r: rng('shown:' + o.i) });
    const armed = o.does === 'guard' || o.does === 'swing';
    this.anim.hold(armed ? heldItem('ironsword') : null, o.does === 'guard' ? heldItem('shield') : null);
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
    { level: 'old', does: 'idle', label: 'As it was', x: 2.4, z: 0 },
    { level: 'B', does: 'idle', label: 'As it is', face: 'Level B', x: -2.4, z: 0 },
    { level: R, does: 'walk', label: 'Walking', x: 3, z: 5.6, spec: bodyOf({ skin: 'tan', hair: 'short', tint: 'auburn', build: 'broad' }) }, { level: R, does: 'guard', label: 'On guard', x: 2.4, z: 3.6, spec: { ...bodyOf({ skin: 'brown', hair: 'tail', tint: 'black', beard: 'short' }), ...ITEMS.kettle_hat.look, ...ITEMS.hide_gauntlets.look, ...ITEMS.leather_greaves.look } }, { level: R, does: 'swing', label: 'Mid-swing', x: 0, z: 3.6, spec: bodyOf({ skin: 'pale', hair: 'short', tint: 'straw', build: 'slight' }) },
    { level: R, does: 'sit', label: 'Seated', x: -2.4, z: 3.6, spec: { ...bodyOf({ skin: 'olive', hair: 'long', tint: 'black' }), woman: true, skirt: 'long', dress: 0x5a3f52 } }, { level: R, does: 'speak', label: 'Speaking', x: -4.8, z: 3.6, spec: { ...bodyOf({ skin: 'dark', hair: 'bun', tint: 'black' }), glove: undefined, woman: true } }, { level: 'old', does: 'walk', label: 'Walking, as it was', x: 3, z: 6.3, lag: 2.2 },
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
G.people = { MOVES, LEVELS, buildFigure, buildHuman, heldItem, HumanAnim, figureLevel, bodyOf, person, People, fits, EVERYONE /* (for a check that must hold whichever way the switch stands; Session 3623) */ };
export function wirePeople() { G.on('foes', (add) => { if (!add) syncPeople(); }); }
/* the two outlaws of `people-new-fight`: the game's own bodies, to be fought in the new one. And the three of `people-fight`
   and of `people-soldiers` (Session 3610), bare-headed and capped so that all three can wear the new body: rows of the
   enemy table made only under those links' flags. `OUTLAWS.soldiers` is where the patrol's three stand, set by the jump-in */
const ROGUES = [
  { skin: 0xc49a78, hair: 0x5a3a1a, hairStyle: 'short', tunic: 0x5a4a34, armour: 0x4a4436, sleeve: 0x3c3a34, trousers: 0x33291e, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x6a5a34, bracer: 0x2a1e14, beard: 0x5a3a1a, helm: 'cap', helmC: 0x4a3420, helmTrim: 0x2e2116 },
  { skin: 0xa87a58, hair: 0x14100c, hairStyle: 'bald', tunic: 0x3a3a34, armour: 0x3a3a34, sleeve: 0x4a4034, trousers: 0x26221c, boots: 0x1e1610, leather: 0x1e1610, trim: 0x4a4034, pauldron: 0x4a4a4a, bracer: 0x33332e, bulk: 1.1, greaves: 0x3a2c1e },
  { skin: 0xb98a66, hair: 0x2a1a12, hairStyle: 'tail', tunic: 0x4a3a2a, armour: 0x54402c, sleeve: 0x5a5244, trousers: 0x2c2620, boots: 0x2a1c12, leather: 0x2a1c12, trim: 0x5a4a2a, pauldron: 0x3a2c1e, bracer: 0x2a1e14, beard: 0x2a1a12 },
];
export const OUTLAWS = { soldiers: null };
const three = (id, x, z, yaw) => [0, 1, 2].map((i) => ({ id: id + ':' + i, kind: 'bandit', look: ROGUES[i], x: x + (i - 1) * 1.6 * Math.cos(yaw), z: z - (i - 1) * 1.6 * Math.sin(yaw), yaw, shield: i === 0, weapon: ['sword', 'axe', 'axe'][i] }));
export const fightRows = () => [
  ...(flag('people-new-fight') ? [0, 1].map((i) => ({ id: 'peoplefight:' + i, kind: 'bandit', x: FIGHT.x + (i ? 1.4 : -1.4) * Math.cos(FIGHT.yaw), z: FIGHT.z - (i ? 1.4 : -1.4) * Math.sin(FIGHT.yaw), yaw: FIGHT.yaw })) : []),
  ...(flag('people-fight') ? three('peoplethree', FIGHT.x, FIGHT.z, FIGHT.yaw) : []),
  ...(flag('people-soldiers') && OUTLAWS.soldiers ? three('peoplesoldiers', ...OUTLAWS.soldiers) : []),
];
