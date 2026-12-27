/* global THREE */
// The level's screen (Session 3457; Michael, 23 Dec 2026: "I like C's level up screen with attributes, and their
// descriptions. I don't think it should dominate the screen though, it should go to one side, with the player clearly
// visible on the other"). One narrow leaf of parchment at the left; the camera is brought round to face the character,
// who stands in the other half. Five rows, each a name, a line of what it is, the number now and the number after, a
// minus and a plus; under them what the points placed would change, in the game's own numbers; then Confirm and Back.
//
// It is not a leaf of the book (ui/panels.js), because a leaf there holds the world still and this must not lean on
// that (the co-op rules): the game goes on under it, and it shuts by itself if you are hit. Nothing is changed until
// Confirm, which is one named action (`placePoints`, game/state.js); shut any other way, the points are still owed.
// Keys: up and down choose a row, left and right (or minus and plus) take a point back or place one, Enter places one
// on a row and presses a button, Esc is Back. A pad's cross or stick, A and B do the same. The mouse presses anything.
import { G, say } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Zones } from '../world/collide.js';
import { S, ITEMS, placePoints, foresee, takeLevel } from '../game/state.js';
import { ATTRS, ORDER, blank, placed, attrFor, harmOf } from '../game/attrs.js';

/* where the camera stands: `dist` metres in front of the character at `fov`, looking past them by `side` of the
   screen's half-width so that they stand in the middle of what the leaf leaves clear; `tries`: the turns from the way
   they face that are tried, in order, for one with nothing between. First guesses */
const VIEW = { dist: 3.7, fov: 40, side: 0.4, eye: 1.3, at: 1.02, ease: 0.7, out: 0.6, tries: [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI] };
const PAD = { first: 0.4, next: 0.14 };
const CONFIRM = ORDER.length, BACK = ORDER.length + 1;

let seated = false, who = null, root = null, ui = null, open = false, linger = 0, spend = blank(), row = 0, hpWas = 0, camYaw = 0, padDir = '', padT = 0, padWait = false;
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
const left = () => (S.c.points | 0) - placed(spend);
const one = (v) => (Math.abs(v - Math.round(v)) < 0.05 ? String(Math.round(v)) : v.toFixed(1));
const pct = (k) => '+' + Math.round((k - 1) * 100) + '%';

function build(el) {
  root = h('div', 'lv'); root.hidden = true;
  const leaf = h('div', 'lv-leaf'), head = h('div', 'lv-h'), sub = h('div', 'lv-sub'), gets = h('div', 'lv-gets'), rows = {};
  add(leaf, head, sub, h('div', 'lv-rule'));
  ORDER.forEach((k, i) => {
    const a = ATTRS[k], r = h('div', 'lv-row'), minus = h('button', 'lv-pm', '−'), plus = h('button', 'lv-pm', '+'), now = h('span', 'lv-num', '0'), then = h('span', 'lv-num lv-then', '0');
    minus.type = plus.type = 'button'; minus.title = 'Take a point back'; plus.title = 'Place a point';
    minus.addEventListener('click', () => { row = i; step(k, -1); }); plus.addEventListener('click', () => { row = i; step(k, 1); });
    r.addEventListener('mouseenter', () => { if (row !== i) { row = i; draw(); } });
    add(leaf, add(r, add(h('div', 'lv-name'), h('b', null, a.name), h('span', null, a.what)), minus, now, h('span', 'lv-arrow', '›'), then, plus));
    rows[k] = { r, minus, plus, now, then };
  });
  const ok = h('button', 'lv-btn is-hot', 'Confirm'), back = h('button', 'lv-btn', 'Back'), keys = h('p', 'lv-keys'); ok.type = back.type = 'button';
  ok.addEventListener('click', confirm); back.addEventListener('click', () => shut('back'));
  add(leaf, h('div', 'lv-h2', 'What this changes'), gets, h('p', 'lv-final', 'Once confirmed, a point stays where you put it.'), add(h('div', 'lv-acts'), ok, back),
    keys);
  add(root, leaf); (el || document.body).appendChild(root);
  ui = { leaf, head, sub, gets, rows, ok, back, keys };
  addEventListener('keydown', onKey);
}

/* what the points placed so far would change, as rows of [what, from, to]: only what moves is listed */
function changes() {
  const out = [], f = foresee(spend), a = S.c.attrs, w = ITEMS[S.c.equip.weapon], row3 = (what, x, y) => { if (Math.abs(x - y) > 1e-6) out.push([what, one(x), one(y)]); };
  row3('Health', f.now.hp, f.then.hp);
  row3('Stamina', f.now.stam, f.then.stam); row3('A roll costs', f.now.roll, f.then.roll); row3('Magicka', f.now.mp, f.then.mp); if (Math.abs(f.now.regen - f.then.regen) > 1e-6) out.push(['Magicka comes back', f.now.regen.toFixed(2), f.then.regen.toFixed(2) + ' a second']);
  for (const k of ORDER) {
    if (!ATTRS[k].harm || !spend[k]) continue;
    const x = harmOf(a[k]), y = harmOf((a[k] | 0) + spend[k]), mine = w && attrFor(w) === k;
    if (mine) row3('A blow of your ' + w.name, f.now.power, f.then.power);
    out.push([k === 'might' ? 'Swords, axes and maces hit' : k === 'fin' ? 'Bows and daggers hit' : 'A staff or a wand hits', pct(x), pct(y) + ' harder']);
  }
  return out;
}

let keysFor = '', openAt = -1;
function draw() {
  if (!ui) return;
  const c = S.c, n = left(), put = placed(spend);
  ui.head.textContent = 'Level ' + c.level;
  ui.sub.innerHTML = ''; add(ui.sub, h('b', null, String(n)), document.createTextNode(n === 1 ? ' point left to place' : ' points left to place'));
  ORDER.forEach((k, i) => {
    const o = ui.rows[k], was = c.attrs[k] | 0;
    o.now.textContent = was; o.then.textContent = was + spend[k];
    o.r.classList.toggle('is-lit', row === i); o.r.classList.toggle('is-more', spend[k] > 0);
    o.minus.disabled = spend[k] <= 0; o.plus.disabled = n <= 0;
  });
  ui.ok.disabled = put <= 0; ui.ok.classList.toggle('is-lit', row === CONFIRM); ui.back.classList.toggle('is-lit', row === BACK);
  ui.keys.textContent = 'Up and down choose. Left and right take back and place. ' + (keysFor = Input.pad ? 'A on Confirm confirms, B goes back.' : 'Enter on Confirm confirms, Esc goes back.');
  ui.gets.innerHTML = '';
  const ch = put ? changes() : [];
  if (!ch.length) add(ui.gets, h('p', 'lv-none', put ? 'Nothing you would feel yet.' : 'Place a point to see what it would change.'));
  for (const [what, x, y] of ch) add(ui.gets, add(h('div', 'lv-get'), h('span', null, what), h('b', null, x + ' › ' + y)));
}

function step(k, d) {
  if (!open) return;
  if (d > 0 ? left() <= 0 : spend[k] <= 0) { say('deny'); return; }
  spend[k] += d; say('ui_tick'); draw();
}
function confirm() {
  if (!open) return;
  const put = placed(spend); if (!put) { say('deny'); return; }
  const told = ORDER.filter((k) => spend[k]).map((k) => ATTRS[k].name + ' +' + spend[k]).join(', ');
  if (!placePoints(spend)) { say('deny'); return; }
  G.emit('note', told, 'gain'); if (G.Save) G.Save.write();
  hpWas = G.player.hp;   /* health that Vigour has just given is not a blow */
  if (seated && G.rest && G.rest.on) G.rest.hide();   /* (the rest's own leaf redraws itself when a skill or the pack changes) */
  spend = blank();
  if ((S.c.points | 0) > 0) { row = 0; draw(); } else shut('done');
}

function onKey(e) {
  if (!open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (key(e.code, e.repeat)) e.preventDefault();
}
function key(code, repeat) {
  const up = code === 'ArrowUp' || code === 'KeyW', down = code === 'ArrowDown' || code === 'KeyS';
  if (up || down) { row = (row + (down ? 1 : BACK)) % (BACK + 1); if (row === CONFIRM && !placed(spend)) row = down ? BACK : CONFIRM - 1; say('ui_tick'); draw(); return true; }
  const less = code === 'ArrowLeft' || code === 'KeyA' || code === 'Minus' || code === 'NumpadSubtract', more = code === 'ArrowRight' || code === 'KeyD' || code === 'Equal' || code === 'NumpadAdd';
  if (less || more) {
    if (row < CONFIRM) step(ORDER[row], more ? 1 : -1); else { const to = row === CONFIRM ? BACK : placed(spend) ? CONFIRM : BACK; if (to !== row) { row = to; say('ui_tick'); draw(); } }
    return true;
  }
  if ((code === 'Enter' || code === 'NumpadEnter') && !repeat) { if (row < CONFIRM) step(ORDER[row], 1); else if (row === CONFIRM) confirm(); else shut('back'); return true; }
  if (code === 'Escape' || code === 'Backspace') { shut('back'); return true; }
  return false;
}
const padLean = () => (Input.navY > 0 ? 'ArrowDown' : Input.navY < 0 ? 'ArrowUp' : Input.navX > 0 ? 'ArrowRight' : Input.navX < 0 ? 'ArrowLeft' : '');
function pad(dt) {
  if (G.frame === openAt) return;   /* the A that opened this leaf is not also a point placed on it (Session 3776) */
  const d = padLean();
  if (padWait) { padWait = d !== ''; padDir = ''; }
  else if (d !== padDir) { padDir = d; padT = PAD.first; if (d) key(d, false); }
  else if (d && (padT -= dt) <= 0) { padT = PAD.next; key(d, true); }
  if (!open) return;
  if (Input.navTake) key('Enter', false); else if (Input.navBack) shut('back');
}

/* the camera, each frame: before the character on the side found clear when the leaf opened, looking past them so
   that they stand in the clear half. Where it stands follows them, so a shove does not take them out of the view */
const _p = new THREE.Vector3(), _a = new THREE.Vector3();
/* where the camera would stand and look for a turn of `yaw`, into _p and _a */
function spot(p, yaw) {
  const s = p.scale || 1, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = fz, rz = -fx;
  const off = VIEW.side * VIEW.dist * Math.tan(VIEW.fov * Math.PI / 360) * (G.camera.aspect || 1.6);
  _p.set(p.pos.x + fx * VIEW.dist - rx * off, p.pos.y + VIEW.eye * s, p.pos.z + fz * VIEW.dist - rz * off);
  _a.set(p.pos.x - rx * off, p.pos.y + VIEW.at * s, p.pos.z - rz * off);
}
function view(first) {
  const p = G.player, cam = G.cam, zone = Zones[p.zone]; spot(p, camYaw);
  /* never under the ground it stands over */
  if (zone && zone.groundAt) { const gy = zone.groundAt(_p.x, _p.z, _p.y) + 0.35; if (_p.y < gy) _p.y = gy; }
  if (first || !cam.cut) cam.frame(_p, _a, VIEW.fov, VIEW.ease); else { cam.cut.pos.copy(_p); cam.cut.at.copy(_a); }
}
/* the turn from the way they face that leaves the camera's own place in clear sight of them, with room behind it:
   the first of `tries` that does, or the one with the most room */
function clearYaw(p) {
  const zone = Zones[p.zone], y = p.pos.y + VIEW.eye * (p.scale || 1); let best = p.yaw, room = -1;
  for (const t of VIEW.tries) {
    const yaw = p.yaw + t; spot(p, yaw);
    const dx = _p.x - p.pos.x, dz = _p.z - p.pos.z, d = Math.hypot(dx, dz) || 1, free = zone && zone.ray ? zone.ray(p.pos.x, y, p.pos.z, dx / d, 0, dz / d, d + 1.5, 0.2) : 99;
    if (free >= d + 1.2) return yaw;
    if (free - d > room) { room = free - d; best = yaw; }
  }
  return best;
}

function shut(why) {
  if (!open) return;
  open = false; linger = 2; spend = blank(); root.hidden = true;
  const p = G.player, sat = seated; seated = false;
  say('ui_close');
  /* opened from a rest's menu (game/rest.js): the view, the hands and the mouse are the rest's, and its leaf comes
     back; if the rest itself has ended (a blow, an enemy near), it has already given everything back */
  if (sat) { if (G.rest && G.rest.on && why !== 'gone') G.rest.show(); }
  else {
    G.cam.release(why === 'hit' ? 0 : VIEW.out); G.mouseFree = false;
    if (p && !p.dead && !G.talking && !G.cinematic) { G.control = true; Input.capture(); }
  }
  G.emit('levelShut', why);
  if (why === 'hit') G.emit('note', 'You were struck: your points are still to place.');
}

export const Level = {
  get shown() { return open; },
  /* for a check and for a picture: what is placed and not yet confirmed, and the row that is lit */
  get state() { return { open, spend: { ...spend }, left: open ? left() : S.c.points | 0, row }; },
  /* (the rest's list shows the last row of an id, so this one is put in as the game stands up, after every module has
     added its own: game/rest.js keeps a stand-in `level` row until then) */
  init(el) { if (root) return; build(el); G.restOptions = (G.restOptions || []).filter((o) => o && o.id !== 'level'); G.restOptions.push(ROW); },
  /* opened where a level is taken: a rest, or the character sheet's line. Answers false where it cannot be */
  open(place) {
    const p = G.player;
    if (!root || open || !p || p.dead || !G.started || G.talking || G.cinematic || G.opening || G.paused) return false;
    if (!((S.c.points | 0) > 0)) { G.emit('note', 'You have no points to place.'); say('deny'); return false; }
    open = true; openAt = G.frame; who = S.c; G.levelling = true; linger = 0; spend = blank(); row = 0; hpWas = p.hp; padWait = true; padDir = '';
    /* from a rest's menu the body is already seated in the right half of a view the rest holds: that leaf steps aside
       for this one, and nothing else is taken */
    seated = !!(G.rest && G.rest.on);
    G.control = false; G.mouseFree = true; Input.release(); p.block = false; p.target = null;
    if (seated) G.rest.hide(); else { camYaw = clearYaw(p); p.yaw = camYaw; view(true); }
    root.hidden = false; draw(); say('ui_open'); G.emit('levelOpen', place || null);
    return true;
  },
  close() { shut('back'); },
  /* by name, for a check or a pad: a point placed in or taken back from one of the five, and the two buttons */
  plus(k) { step(k, 1); }, minus(k) { step(k, -1); }, confirm, key,
  update(dt) {
    if (!open) { if (linger > 0 && --linger === 0) G.levelling = false; return; }
    const p = G.player;
    /* struck, down, or taken up by something else: it shuts, and nothing placed is kept */
    if (!p || p.dead) { shut('dead'); return; }
    /* another telling has begun under it (a new game, a jump-in): this one's points are not that one's */
    if (S.c !== who) { shut('gone'); return; }
    if (p.hp < hpWas - 0.01 || p.mode === 'hurt' || p.mode === 'stagger') { shut('hit'); return; }
    if (G.talking || G.cinematic) { shut('taken'); return; }
    if (seated && !(G.rest && G.rest.on)) { shut('rose'); return; }
    hpWas = p.hp; G.control = false;
    if (Input.pressed('pause')) { shut('back'); return; }
    /* (a pad's A and B are the jump and the roll: what pressed a button here must not reach the body as the leaf shuts) */
    pad(dt); Input.eatPad(); if (!open) return; if (!keysFor.startsWith(Input.pad ? 'A' : 'E')) draw();   /* (the hand has changed from the keys to a pad, or back) */
    if (!seated) view(false);
  },
};
G.levelUp = Level;
/* The rest's own list (game/rest.js, Session 3459): the level is taken as each rest begins (`rest`), and the row is
   there only while points are owed */
const ROW = { id: 'level', label: 'Level up', order: 20, note: () => { const n = S.c.points | 0; return n === 1 ? '1 point' : n + ' points'; }, when: () => (S.c.points | 0) > 0, rest: () => takeLevel(), open: (place) => Level.open(place) };
