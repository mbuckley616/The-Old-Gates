/* global THREE */
// Who sails with you, on a page (Session 4055; Michael, 29 Dec 2026: "There should be some sort of 'crew management' interface in your journal or pause menu - or maybe something onboard the
// ship", and "you should be strongly advised against [setting sail without them]"). Three things, and all of them only read what is so: nothing is decided here.
//   the page    the book's fifth chapter, *Your crew* (ui/journal.js asks `G.crewpage` for it), from the day she floats: your ship and how she is, and her four bunks. A bunk that is taken
//               has a face, what they do for you, where they are now and whether they have eaten; an empty one has who might fill it and where they are, with the map; the last is nobody's
//   the list    the same page, opened by a paper on the wall of the hold, by the bunks (`prompt`, asked by game/sail.js)
//   the word    a leaf, for one who takes the wheel at Portclare with bunks empty (`stops`): who is missing, what you will go without, *Not yet* and *Sail anyway*. Sail, and it is not said
//               again until she has been away and come back (the world's flag `crew:sailed`). It is asked where the wheel is taken by hand, never in `Sail.take`
// WHAT IT SAYS ONE GOES WITHOUT IS TRUE. Change what one of them does aboard, and change it here (`DOES`, `WITHOUT`).
import { G, say } from '../game/ctx.js';
import { S, flag, fedShare, setFlag } from '../game/state.js';
import { DISH } from '../game/crew-words.js';
import { Meals } from '../game/meals.js';
import { SUPPER, afloat, atSupper, burned, fourth, hands, hers, left, onDeck, round, staying, tiedAt } from '../game/crew.js';
import { shipName } from '../game/one-tag.js';
import { sat } from '../game/sitters.js';
import { MARKS } from '../world/layout.js';
import { HARBOURS } from '../world/seachart.js';
import { LF } from '../world/ship-below.js';
import { SHIP } from '../world/ship.js';
import { LOOKS } from '../actors/folk.js';
import { buildFigure } from '../actors/figure.js';
import { lambert } from '../render/shared.js';
import { expose, studio } from './figure.js';
import { Panels } from './panels.js';

/* ---- the four bunks */
export const NAME = { gervase: 'Gervase', sera: 'Sera', idir: 'Idir', mildred: 'Mildred', wilf: 'Wilf' };
const PLACE = { gervase: 'Carpenter', sera: 'Lookout', idir: 'Cook', mildred: 'Sailor', wilf: 'Sailor' };
const holed = () => !!(G.hull && G.hull.has);
const DOES = {
  gervase: () => (holed() ? 'He goes round her with his hammer. If she is holed at sea he goes below and nails boards over it.' : 'He goes round her with his hammer, all day, and listens to her.'),
  sera: () => 'She stands in the bow, and calls out what is ahead before you can see it.',
  idir: () => 'He cooks. Sit down to supper at seven and you are healed, and stronger for a day. Each of the crew at the table adds to it.',
  mildred: () => 'She hauls on the ropes. When raiders come, she tells you what kind they are and who leads them.',
  wilf: () => 'He hauls on the ropes. Some nights he has a trader to supper, who knows of somewhere you have not been.',
};
/* where to look for whoever might have it. Nobody is named before they have told you who they are */
const LOOK = {
  gervase: () => (round() ? 'Gervase is aboard, and has not said yes. Take him round the four floats in the harbour.' : 'Gervase mended her. He is on the bench outside the harbour office at Portclare, with nothing to do.'),
  sera: () => (!burned() ? 'Nobody at Portclare wants it yet.' : flag('crew:watch') ? 'Sera has slept, at last. She is on the quay at Portclare.' : 'Sera, the guard from Ashenmoor, is on the quay at Portclare. She has not slept since it burned.'),
  idir: () => (sat('idir:asked') ? 'Idir is at the end of the harbour arm at Portclare. ' + (flag('crew:soup') ? 'You have found his bad soup.' : 'One of his three soups is wrong, and he wants to know which.') : 'A man is cooking three pots of soup at the end of the harbour arm at Portclare. Follow the smell.') + ' With a cook aboard, you choose what is for supper.',
};
export function bunks() {
  const out = ['gervase', 'sera', 'idir'].map((id) => ({ id, who: hers(id) ? id : null })), f = fourth(); out.push({ id: 'fourth', who: f }); return out;
}

/* ---- how she is, and where */
const harbour = () => tiedAt() || flag('tied') || null, sunk = () => !!(G.hull && G.hull.sink.down);
export function lies() { if (sunk()) return G.hull.sink.going ? 'Going down' : 'Lost, and waiting to be raised'; const h = harbour(); return h && HARBOURS[h] ? 'Tied up at ' + HARBOURS[h].say : G.zone === 'sea' || (G.sail && G.sail.on) ? (G.sail && G.sail.set ? 'Under sail' : 'Lying with her sails in') : 'Waiting for you'; }
export function state() { if (sunk()) return 'She lies in the shallows off Portclare. The harbour master there can raise her.'; if (!holed()) return 'She is sound.'; const n = G.hull.holes().length, hp = G.hull.hp; return n ? (n > 1 ? n + ' holes in her' : 'A hole in her') + ', and the sea coming in.' : hp > 99 ? 'She is sound.' : hp < 60 ? 'She is badly hurt. A shipwright can mend her.' : 'She is knocked about, and dry.'; }
/* where one of them is this minute, in a few words */
const NEAR = [[(l) => l.y < 0.9 && l.z < -3 && l.z > -7, 'Below, by the bunks'], [(l) => l.y < 0.9, 'Below, in the hold'], [(l) => l.y < 3.2 && l.z > 5.4, 'In your cabin, at the stove'], [(l) => l.y > SHIP.quarter - 0.6 && l.z > 5, 'By the wheel'], [(l) => l.z < -7, 'In the bow'], [() => true, 'On the main deck']];
export function whereIs(id) {
  if (sunk()) return G.hull.sink.going ? 'In the boat' : 'On the quay at Portclare'; const f = G.crewmates && G.crewmates.F[id], q = f && f.place(), live = f && f.aboard && G.t - f.last < 1; if (!live) return 'Aboard. ' + lies();
  if (q && q.lie !== undefined && !f.busy()) return 'Asleep below'; if (q && q === G.crewmates.P.chair[id] && !f.busy()) return 'Below, at the table'; return NEAR.find(([w]) => w(f.l))[1];
}
/* supper is one a day, and yours is the one that counts: they sit down to it whether you come or not */
export function eaten() { const h = G.sky ? G.sky.hour : 12, had = !!(S.c.fed && S.c.fed.day === S.w.day); return had ? 'Has had supper with you today' : h < SUPPER[0] ? 'Supper is at seven' : atSupper() ? 'At supper now. There is a chair for you' : 'Ate tonight without you'; }
const gives = (id) => fedShare(Math.max(1, hands().length), id) + '% more ' + DISH[id || 'none'].gives;
/* what the cook makes: three to choose from, the one asked for marked (Session 4105; game/meals.js). `lit`: the one the keys are at. With the table laid there is nothing to choose */
let lit = 0;
function menu(h, add, page, again) {
  const L = Meals.laid(), next = Meals.next(), asked = Meals.asked(), box = h('div', 'pn-cmeals'), take = (id) => { lit = Meals.IDS.indexOf(id); if (Meals.ask(id)) { say('ui_tick'); again(); } };
  add(page, h('p', 'pn-cmealh', L ? 'On the table tonight' : 'Supper at seven'), box, h('p', 'pn-cnote', L ? 'The table is laid. You can choose again after supper.' : asked ? 'He makes it every night until you choose again.' : 'Nothing chosen, so Idir picks. Next is ' + DISH[next].name.toLowerCase() + '.'));
  for (const id of Meals.IDS) { const on = id === (L ? next : asked), b = h('button', 'pn-cmeal' + (on ? ' is-on' : '')); b.type = 'button'; b.disabled = L; b.dataset.meal = id; b.setAttribute('aria-pressed', String(on)); add(b, h('i', null, on ? '✦' : ''), h('b', null, DISH[id].name), h('span', null, gives(id) + ' for a day')); b.addEventListener('click', () => take(id)); add(box, b); }
  const show = (on) => [...box.children].forEach((b, i) => b.classList.toggle('is-lit', on && i === lit));
  return L ? null : { step(d) { lit = Math.max(0, Math.min(2, lit + d)); show(true); say('ui_tick'); }, take: () => take(Meals.IDS[lit]), show, words: 'to have it made' };
}

/* ---- faces: each drawn once, from the body they wear, and kept */
const FACE = 220, kept = new Map(); let S0 = null, queue = [], busy = false;
function shoot(id) {
  if (!S0) { S0 = studio(); S0.cam.aspect = 1; S0.cam.fov = 13.5; S0.cam.updateProjectionMatrix(); S0.rt = new THREE.WebGLRenderTarget(FACE, FACE, { type: THREE.HalfFloatType, depthBuffer: true, samples: 4 }); S0.out = new THREE.WebGLRenderTarget(FACE, FACE, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); }
  const look = LOOKS[id + '_crew'] || LOOKS[id], rig = buildFigure(look, { level: 'B', r: () => 0.5 }), v = new THREE.Vector3(); S0.scene.add(rig.root); rig.bones.head.rotation.y = 0.1; rig.root.updateMatrixWorld(true); v.setFromMatrixPosition(rig.bones.head.matrixWorld);
  S0.cam.position.set(v.x + 0.42, v.y + 0.12, v.z - 1.55); S0.cam.lookAt(v.x, v.y + 0.085, v.z); for (let i = 0; i < 20; i++) rig.tick(1 / 20, { page: true, eye: S0.cam.position }); rig.root.updateMatrixWorld(true);
  expose(S0.scene, S0.cam, S0.rt, S0.out); S0.scene.remove(rig.root); rig.mesh.geometry.dispose(); rig.mesh.material.dispose(); rig.mesh.skeleton.dispose(); const buf = new Uint8Array(FACE * FACE * 4);
  return G.renderer.readRenderTargetPixelsAsync(S0.out, 0, 0, FACE, FACE, buf).then(() => { const cv = document.createElement('canvas'); cv.width = cv.height = FACE; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), FACE, FACE), 0, 0); kept.set(id, cv); });
}
const lay = (cv, pic) => { cv.width = cv.height = FACE; cv.getContext('2d').drawImage(pic, 0, 0); };
/* one at a time, between two frames of the page; asked for again by the next page if the card refuses it */
function work() { if (busy || !G.renderer) return; const q = queue.find((o) => !kept.has(o.id) && o.cv.isConnected); if (!q) { for (const o of queue) if (kept.has(o.id)) lay(o.cv, kept.get(o.id)); queue = []; return; } busy = true; shoot(q.id).then(() => { busy = false; for (const o of queue) if (o.id === q.id) lay(o.cv, kept.get(q.id)); setTimeout(work, 15); }, () => { busy = false; queue = []; }); }
/* a bunk with nobody in it: made up, its blanket folded at the foot */
const BUNK = '<svg viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20v30M56 26v24M8 44h48M8 36h48"/><path d="M11 35c0-5 2-7 7-7s7 2 7 7"/><path d="M40 35v-6h13v6M40 32h13"/><path d="M13 40h38" opacity=".45"/></g></svg>';
function face(h, id, cls) { if (!id) { const e = h('div', 'pn-cface is-none ' + cls); e.innerHTML = BUNK; return e; } const cv = h('canvas', 'pn-cface ' + cls); cv.setAttribute('aria-hidden', 'true'); if (kept.has(id)) lay(cv, kept.get(id)); else { cv.width = cv.height = 2; queue.push({ id, cv }); setTimeout(work, 30); } return cv; }

/* ---- the page */
const title = (b) => (b.who ? NAME[b.who] : b.id === 'fourth' ? 'The last bunk' : 'An empty bunk'), sub = (b) => (b.who ? PLACE[b.who] : b.id === 'fourth' ? (staying('wilf') ? 'two people want it' : 'nobody’s') : 'for a ' + PLACE[b.id].toLowerCase());
export const Page = {
  has: () => !!S.w && afloat(),
  stamp: () => [bunks().map((b) => b.who).join(), shipName(), lies(), state(), eaten(), Meals.next(), Meals.asked(), Meals.laid(), round(), hands().map(whereIs).join()].join('|'),
  list(el, { h, add, row }) {
    const top = h('div', 'pn-cship'); add(top, h('b', null, shipName() || 'Your ship'), h('span', null, lies() + '. ' + state())); add(el, top);
    for (const b of bunks()) { const r = row('b' + b.id, title(b), sub(b), b.who ? 'pn-cbunk' : 'pn-cbunk is-empty'); r.insertBefore(face(h, b.who, 'is-small'), r.firstChild); add(el, r); }
    if (hands().length && !sunk()) add(el, h('p', 'pn-cnote', DISH[Meals.next() || 'none'].name + ' for supper: ' + gives(Meals.next()) + ', for a day.'));
  },
  page(row, { h, add, page, heading, mapBtn, again }) {
    const b = bunks().find((q) => 'b' + q.id === row) || bunks()[0], id = b.who; heading(title(b)); const line = (a, t) => add(h('div', 'pn-cline'), h('b', null, a), h('span', null, t));
    if (id) { add(page, face(h, id, id === 'idir' ? 'is-large is-cook' : 'is-large'), h('p', 'pn-cwhat', PLACE[id]), h('p', 'pn-cdoes', DOES[id]()), line('Now', whereIs(id)), id === 'idir' && !(S.c.fed && S.c.fed.day === S.w.day) ? '' : line('Supper', eaten())); return id === 'idir' ? menu(h, add, page, again) : null; }
    add(page, face(h, null, 'is-large'));
    if (b.id === 'fourth') { add(page, h('p', 'pn-cwhat', staying('wilf') ? 'Mildred and Wilf both want it' : 'Nobody’s'), h('p', 'pn-cdoes', staying('wilf') ? 'They are both aboard. One of them can stay, and you choose at Portclare, by telling them.' : 'It is made up, and nobody has asked for it yet.')); return; }
    add(page, h('p', 'pn-cwhat', 'For a ' + PLACE[b.id].toLowerCase()), h('p', 'pn-cdoes', LOOK[b.id]())); if (left().includes(b.id)) { const m = MARKS['sitter_crew_' + b.id]; add(page, add(h('div', 'pn-jacts'), mapBtn({ x: m.x, z: m.z, zone: 'coast', name: PLACE[b.id] }))); }
  },
  /* the book opened at it */
  open(id) { Panels.open('journal'); const j = Panels.journal; if (j) j.turn('crew', id ? 'b' + id : undefined); },
};

/* ---- the word at the wheel */
const WITHOUT = {
  gervase: () => ['No carpenter', holed() ? 'If she is holed at sea, there is only you to mend her.' : 'There will be nobody to look her over, or to mend her.'], sera: () => ['No lookout', 'Nobody will call out what is ahead.'],
  idir: () => ['No cook', hands().length ? 'Supper will be bread and cheese.' : 'There will be no supper.'],
};
export const missing = () => (round() ? [] : left()), SAILED = 'crew:sailed';
Panels.leaf('bunks', () => {
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, el = h('div', 'pn-view pn-title pn-make pn-cword'), box = h('div', 'pn-tbox pn-cless'), rows = h('div', 'pn-cgaps'), foot = h('nav', 'pn-mfoot'), help = h('p', 'pn-mhelp');
  const no = h('button', 'pn-link pn-begin', 'Not yet'), yes = h('button', 'pn-link', 'Sail anyway'); no.type = yes.type = 'button'; let go = null, lit = 0; const light = () => { no.classList.toggle('is-on', lit === 0); yes.classList.toggle('is-on', lit === 1); };
  const stay = () => { go = null; Panels.close(); }, sail = () => { const f = go; go = null; Panels.close(); if (f) f(); }; no.addEventListener('click', stay); yes.addEventListener('click', sail); no.addEventListener('mouseenter', () => { lit = 0; light(); }); yes.addEventListener('mouseenter', () => { lit = 1; light(); });
  foot.append(no, yes); const top = h('h1'); box.append(top, rows, help, foot); el.append(box);
  return { el, show(a) { go = (a && a.done) || null; lit = 0; light(); top.textContent = hands().length ? 'You Are Short of Crew' : 'You Have No Crew'; rows.replaceChildren(...missing().map((id) => { const [a, b] = WITHOUT[id](), r = h('div', 'pn-cgap'); r.append(h('b', null, a), h('span', null, b)); return r; })); help.textContent = missing().length > 1 ? 'They can be found here at Portclare. Your journal says where.' : 'One can be found here at Portclare. Your journal says where.'; },
    key(e) { if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) (lit ? sail : stay)(); return true; } if (/^Arrow/.test(e.code)) { lit = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? 0 : 1; light(); say('ui_tick'); return true; } return false; }, get state() { return { lit, rows: rows.children.length }; } };
});
/* true: they were stopped, and the leaf has the rest of it */
function stops() {
  if (!afloat() || tiedAt() !== 'portclare' || flag(SAILED) || !missing().length) return false;
  Panels.open('bunks', { done: () => { setFlag(SAILED); G.emit('save'); if (G.sail && G.sail.on && onDeck()) G.sail.take(); } }); return true;
}

/* ---- the paper by the bunks: on the hold's side of the wall one comes in by, at the height of the eyes, its edges and one nail; and as many lines on it as there are bunks */
const PAPER = { x: -0.02, y: LF + 1.5, z: -0.9 - 0.055 }; let sheet = null, of = null, wrote = '';
function write() {
  const key = shipName() + bunks().map((b) => b.who).join(); if (key === wrote) return; wrote = key; const c = sheet.cv, g = c.getContext('2d'), W = c.width, H = c.height; g.fillStyle = '#dccda4'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(80,55,25,.35)'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6); g.fillStyle = '#3a2413'; g.textAlign = 'center';
  g.font = '34px "IM Fell English", Georgia, serif'; g.fillText(shipName() || 'Your ship', W / 2, 52, W - 30); g.fillRect(40, 68, W - 80, 2); g.textAlign = 'left'; g.font = '28px "IM Fell English", Georgia, serif';
  bunks().forEach((b, i) => { const y = 122 + i * 56; if (b.who) g.fillText(NAME[b.who], 30, y, W - 60); g.fillStyle = 'rgba(58,36,19,.45)'; g.fillRect(28, y + 10, W - 56, 1.5); g.fillStyle = '#3a2413'; }); sheet.tex.needsUpdate = true;
}
function paper() {
  const B = G.Below, r = B && B.root; if (!r || !afloat()) { if (sheet) sheet.mesh.visible = false; return; }
  if (!sheet) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 352; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const g = new THREE.PlaneGeometry(0.32, 0.44, 1, 6), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const v = 0.5 - P.getY(i) / 0.44; P.setZ(i, 0.012 * v * v); } g.rotateY(Math.PI); g.computeVertexNormals(); const m = new THREE.Mesh(g, lambert({ map: tex })); m.name = 'ship:crewlist'; m.position.set(PAPER.x, PAPER.y, PAPER.z); m.rotation.z = 0.02; m.receiveShadow = true; sheet = { cv, tex, mesh: m }; }
  if (of !== r) { of = r; r.add(sheet.mesh); } sheet.mesh.visible = true; if (B.has(G.player)) write();
}
const _p = new THREE.Vector3();
Page.stops = stops;
Page.prompt = () => { const p = G.player, d = G.sail && G.sail.on && G.sail.ship && G.sail.ship.deck; if (!sheet || !sheet.mesh.visible || !d || p.deck !== d) return null; const l = d.local(p.pos, _p); return Math.abs(l.y - LF) < 0.6 && l.z < PAPER.z && l.z > PAPER.z - 1.3 && Math.abs(l.x - PAPER.x) < 0.75 ? { type: 'ship', label: 'Read the crew list', go: () => Page.open() } : null; };
/* she has been away: whoever comes back short-handed is told again */
function tick() { if (!G.started || !S.w) return; paper(); if (!flag(SAILED)) return; const s = G.sail; if (G.zone === 'sea' || (s && s.on && !tiedAt() && Math.hypot(s.x - 613, s.z - 755) > 350)) setFlag(SAILED, false); }
G.actors.push({ id: 'crew:page', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: tick });
G.crewpage = Page; Page.PAPER = PAPER; Page.faces = { get kept() { return kept.size; } };
