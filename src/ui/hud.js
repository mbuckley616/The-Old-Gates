/* global THREE */
// What sits over the world while you play: the three bars, the compass, the small map, what is asked of you,
// what you just gained, who you are talking to, and how hurt the thing in front of you is.
import { COMING } from '../core/idle.js';
import { G, say, shown } from '../game/ctx.js';
import * as Land from '../world/land.js';
import { S, ITEMS, SKILLS, RARITY, levelDue, count } from '../game/state.js';
/* the ladder of rarity's inks, handed to the pages' styles from the one table (Session 3909) */
RARITY.forEach((r, i) => { if (r.ink) { const s = document.documentElement.style; s.setProperty('--r' + i, r.ink); s.setProperty('--r' + i + '-pale', r.pale); } });
import { tintOf } from '../game/brew.js';
G.on('mendStopped', () => G.emit('note', 'The mending stops.'));
import { QUESTS, active, objective, stage, Talk, SPELLS } from '../game/quests.js';
import { marks, followed, isStory, STORY } from '../game/questmarks.js';
import { mapOf, LETTERED } from '../world/mapmarks.js';   /* what a region's map marks (Session 3492), on a line of its own */
import { angDelta, clamp, damp } from '../core/util.js';
import { watched } from '../actors/foes.js';

/* the words over the play screen until the mouse is taken: the game's first to you. They name what was laid on you when
   you were made (state.js, LAID), whatever is in your hand since (his A of 11 Dec 2026; the sword's stays as it was) */
const HEADED = 0.4;   /* seconds the mark of a headshot stands (game/headshots.js; Session 3956) */
const POOR = 0.5;   /* seconds a bar is grey after a blow that was mostly turned aside (game/combat.js; Session 3884), and gold after the right one (`keenT`; Session 3928) */
const GRAB = { sword: 'Click to take up the sword', bow: 'Click to take up the bow', staff: 'Click to take up the staff', wand: 'Click to take up the wand' };

const _v = new THREE.Vector3();
const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } };
const txt = (e, v) => { if (e._t !== v) { e._t = v; e.textContent = v; } };

// the vale drawn small, as a clerk might ink it: paper, a wash for the woods, a line for the road and the river
function drawMap() { const w = inkMap(); let r; while (!(r = w.next()).done); return r.value; }
/* a few rows at a time, for a region being made ready (Session 3880) */
function* inkMap(n = 512) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n), d = img.data, cell = Land.SIZE / n, mb = Land.maskB, MB = Land.MASKB_N;
  const wet = Land.region().water;   /* a river that lies at a height is water on the map too (the Deepwood's An Dearg; Session 3492) */
  for (let j = 0; j < n; j++) for (let i = (j % 8 || (yield), 0); i < n; i++) {
    const x = (i + 0.5) * cell - Land.HALF, z = (j + 0.5) * cell - Land.HALF, h = Land.heightAt(x, z), hx = Land.heightAt(x + cell, z), hz = Land.heightAt(x, z + cell);
    const f = mb[(Math.min(MB - 1, Math.floor(j * MB / n)) * MB + Math.min(MB - 1, Math.floor(i * MB / n))) * 4] / 255;
    const sl = clamp((h - hx + (h - hz) * 0.6) / cell * 0.6, -1, 1), road = Land.maskAt(x, z, 0), cob = Land.maskAt(x, z, 1);
    let r = 214, gg = 196, b = 150;
    const lift = clamp(h / 260, 0, 1); r -= lift * 46; gg -= lift * 50; b -= lift * 44;
    r -= f * 50; gg -= f * 34; b -= f * 52;
    const sh = 1 + sl * 0.5; r *= sh; gg *= sh; b *= sh;
    if (h < 0.02) { r = 128; gg = 148; b = 150; } else if (h < 0.5) { r = 170; gg = 172; b = 150; }
    const k = Math.max(road, cob * 0.7); r += (122 - r) * k; gg += (88 - gg) * k; b += (52 - b) * k;
    if (wet && wet(x, z) > h + 0.05) { r = 128; gg = 148; b = 150; }
    const o = (j * n + i) * 4; d[o] = r; d[o + 1] = gg; d[o + 2] = b; d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/* the one line there is for trading, wherever it is shown */
const tradeLine = (t) => `<b>${G.Input.pad ? 'Y' : 'G'}</b>${t.word}${t.why ? ` <i>${t.why}</i>` : ''}`;
export const HUD = {
  init(root) {
    const h = this.root = el('div', 'hud', root); h.style.opacity = '0';
    // vitals
    const v = el('div', 'vitals', h);
    this.bars = {};
    for (const k of ['hp', 'st', 'mp']) { const b = el('div', 'bar ' + k, v); const ghost = el('i', 'ghost', b), mend = k === 'hp' ? el('i', 'mend', b) : null, fill = el('i', 'fill', b); this.bars[k] = { b, ghost, mend, fill, g: 1 }; }
    this.flasks = el('div', 'flasks', v); G.on('refilled', (n) => { this._pour = [n, ((this._pour || [])[1] || 0) + 1]; this._pourT = G.t; }); this.boost = el('div', 'boost', v); this.arrows = el('div', 'arrows', v);
    /* the charge of what is in the hand, where it holds one: a small bar the ember's colour under the flasks, with no word
       on it, there only while such a thing is held (his note of 16 Dec 2026; Session 3319) */
    this.warm = el('div', 'warm', v, '<b></b><u><i></i></u>'); this.warmFill = this.warm.querySelector('i');
    this.spell = el('div', 'spell', v); this.spellToo = el('div', 'spell', v);   /* the one on F, and what else there is to put on it (game/gatecast.js; Session 3933) */
    this.lvl = el('div', 'lvl', v);
    // compass
    const c = this.compass = el('div', 'compass', h); this.cItems = [];
    for (const [t, yaw, big] of [['N', 0, 1], ['NE', -Math.PI / 4, 0], ['E', -Math.PI / 2, 1], ['SE', -Math.PI * 0.75, 0], ['S', Math.PI, 1], ['SW', Math.PI * 0.75, 0], ['W', Math.PI / 2, 1], ['NW', Math.PI / 4, 0]]) this.cItems.push({ e: el('span', big ? 'card' : 'card small', c, t), yaw });
    this.cMarks = []; for (let i = 0; i < 4; i++) this.cMarks.push(el('span', 'mark', c, '◆'));
    this.place = el('div', 'place', h);
    // small map and what is asked
    const m = el('div', 'mini', h); this.mini = el('canvas', '', m); this.mini.width = this.mini.height = 168; this.mctx = this.mini.getContext('2d'); this.miniBox = m;
    this.track = el('div', 'track', h);
    this.notes = el('div', 'notes', h);
    this.banner = el('div', 'banner', h); this.bTitle = el('div', 'b-title', this.banner); this.bSub = el('div', 'b-sub', this.banner); this.bq = []; this.bt = 0;
    this.prompt = el('div', 'prompt', h); this.grab = el('div', 'grab', h, GRAB.sword);
    /* bound by an enemy (actors/taken.js, `bind`; Session 3449): the meter that fast presses fill, and the words under it. Plain draft words */
    this.slip = el('div', 'slip', h, '<u><i></i></u><span></span>'); this.slipFill = this.slip.querySelector('i'); this.slipText = this.slip.querySelector('span');
    this.tutor = el('div', 'tutor', h); this._teach = '';   /* the crypt's one line at a time (game/tutor.js) */
    this.boss = el('div', 'boss', h); this.bossName = el('div', 'boss-name', this.boss); const bb = el('div', 'boss-bar', this.boss); this.bossGhost = el('i', 'ghost', bb); this.bossFill = el('i', 'fill', bb); this.bossG = 1; this.bossMarks = null;
    this.foeBars = []; for (let i = 0; i < 8; i++) { const b = el('div', 'foebar', h); this.foeBars.push({ b, f: el('i', '', b), p: el('u', '', b), c: null }); }
    this.ret = el('div', 'reticle', h, '<i class="l"></i><i class="r"></i>'); this.retL = this.ret.children[0]; this.retR = this.ret.children[1]; this.retAt = { x: 0, y: 0, k: 0, on: null, part: null }; this.dot = el('div', 'aimdot', h); this.headM = el('div', 'headmark', h, '<i></i><i></i><i></i><i></i>');
    /* the sign for sneaking (his A of 15 Dec 2026): an eye at the foot of the crosshair, shown while you are crouched.
       Shut while nothing knows of you, half open while something is looking for you, open when you are seen */
    this.eye = el('div', 'eye', h, '<svg viewBox="0 0 34 20"><g class="e0"><path d="M3 8 Q17 17 31 8"/><path d="M9 13.2 L7.6 16 M17 14.6 L17 17.6 M25 13.2 L26.4 16"/></g>'
      + '<g class="e1"><path d="M2 10 Q17 4.5 32 10 Q17 16.5 2 10 Z"/><circle cx="17" cy="10.4" r="2.5"/></g>'
      + '<g class="e2"><path d="M2 10 Q17 -2.5 32 10 Q17 22.5 2 10 Z"/><circle cx="17" cy="10" r="4.2"/></g></svg>');
    this.hint = el('div', 'hint', h, '<b>W A S D</b> move · <b>Shift</b> run · <b>Space</b> jump · <b>Q</b> roll<br><b>Left mouse</b> strike — hold for a heavy blow · <b>Right mouse</b> guard — tap as a blow lands to turn it<br><b>Tab</b> lock on, flick to change · <b>R</b> flask · <b>F</b> your spell · <b>E</b> use · <b>I J M K</b> the book · <b>H</b> these lines');
    // talk
    const t = this.talk = el('div', 'talk', root); const th = el('div', 't-head', t); this.tName = el('div', 't-name', th); this.tTitle = el('div', 't-title', th); this.tTell = el('div', 't-tell', t); this.tText = el('div', 't-text', t); this.tOpts = el('div', 't-opts', t); this.tTrade = el('button', 't-trade', t); this.tTrade.onclick = () => G.trade && G.trade.inTalk();
    this.intro = el('div', 'intro', root);
    /* nothing is written over the fall itself: the one death screen is the panel that follows it (ui/panels.js, 'death').
       "You have fallen" stood here until Session 3204, and faded out under that panel as it came in (his verdict of 10 Dec) */
    this.map = drawMap();
    G.mapCanvas = this.map;
    /* the small map is the loaded region's land, drawn again when another is loaded (world/regions.js) */
    const drawn = { [Land.region().id]: this.map };   /* and kept (Session 3587) */
    G.on('region', (id) => { this.map = drawn[id] || (drawn[id] = drawMap()); G.mapCanvas = this.map; });
    COMING.push(function* map(id) { if (drawn[id]) return; const m = yield* inkMap(); drawn[id] = drawn[id] || m; });

    G.on('note', (text, kind) => { if (text) this.note(text, kind); });
    G.on('banner', (a, b) => { this.bq.push([a, b]); });
    G.on('talk', (view) => this.showTalk(view));
    G.on('talkClose', () => { this.talk.classList.remove('on'); });
    G.on('nomp', () => { const b = this.bars.mp.b; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); say('deny'); });
    G.on('mpback', () => { const b = this.bars.mp.b; b.classList.remove('back'); void b.offsetWidth; b.classList.add('back'); });   /* a blow let through while water gives some of it back (game/mixfour.js; Session 3850) */
    G.on('nostam', () => { const b = this.bars.st.b; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); say('deny'); });
    G.on('quest', () => { this.trackDirty = true; this.quiet = false; }); G.on('inv', () => (this.trackDirty = true));
    addEventListener('keydown', (e) => {
      if (Talk.id && this.talk.classList.contains('on') && e.code === 'KeyG') { if (!e.repeat && !(Talk.view.until > G.t) && G.trade) G.trade.inTalk(); return; }
      if (Talk.id && this.talk.classList.contains('on')) { const n = e.code.startsWith('Digit') ? +e.code.slice(5) : e.code.startsWith('Numpad') ? +e.code.slice(6) : e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space' ? (this.nOpts === 1 && !this.more() ? 1 : -1) : 0, up = e.code === 'ArrowUp', dn = e.code === 'ArrowDown', side = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
        /* the arrows move the light over the answers and Enter takes the lit one, as the pad's cross and A do (Session 3779). A key held down is one press: the one that began the talk, took an answer or ended the writing-out never also takes what it brought */
        if (e.repeat && !up && !dn) { if (n) e.preventDefault(); return; }
        if (up || dn) { e.preventDefault(); this.moveLight(dn ? 1 : -1); return; }
        if (side) { e.preventDefault(); this.crossLight(side); return; }
        if (n < 0 && e.code.endsWith('Enter') && this.typed >= this.full.length) { e.preventDefault(); if (this.lit < 0) this.lightTo(0); else { this.pickAt = performance.now(); Talk.pick(this.lit); } return; }
        if (n > 0) { e.preventDefault(); this.pickAt = performance.now(); Talk.pick(n - 1); } else if (n < 0) this.endWriting(); return; }
      if (e.code === 'KeyH' && G.started) { this.hintT = this.hintT > 0 ? 0 : 20; }
    });
    this.trackDirty = true; this.hintT = 0; this.pt = 0; this.typed = 0; this.full = ''; this.placeT = 0; this.lastPlace = '';
  },
  note(text, kind) {
    if (kind === 'said' && G.words && G.words.heard(text)) return;   /* what somebody says has a place of its own (ui/words.js; Session 4096) */
    const e = el('div', 'note ' + (kind || ''), this.notes, text); while (this.notes.children.length > 6) this.notes.firstChild.remove();
    setTimeout(() => e.classList.add('out'), 4200); setTimeout(() => e.remove(), 5200);
  },
  hideTalk() { this.talk.classList.remove('on'); },
  /* what is always at the foot of a talk with one who trades, apart from the answers (game/trade.js; Session 4090) */
  /* one answer and trade besides: a press while the words arrive brings the rest, as on a page of several answers, and does not end the talk */
  more() { return !!this._trade && this.typed < this.full.length; },
  footTrade() { const t = G.trade && G.trade.here(), k = t ? (G.Input.pad ? 'Y' : 'G') + '|' + t.word + '|' + t.why : ''; if (this._trade === k) return; this._trade = k; this.talk.classList.toggle('trades', !!t); this.tTrade.classList.toggle('is-off', !!(t && t.why)); this.tTrade.innerHTML = t ? tradeLine(t) : ''; },
  showTalk(view) {
    txt(this.tName, view.name); txt(this.tTitle, view.title || ''); this.full = view.text || ''; this.typed = 0; this.tText.textContent = ''; this.tText.dataset.rest = this.full; this.tText.scrollTop = 0;
    /* what is told, in italics over what is said (Talk.go); a node that only tells has no room kept for words */
    this.tTell.textContent = view.tell || ''; this.talk.classList.toggle('tells', !!view.tell); this.talk.classList.toggle('mute', !this.full); this.talk.classList.toggle('held', view.until > G.t);
    this.tOpts.innerHTML = ''; this.nOpts = view.options.length; this.lit = G.Input.usedPad && this.nOpts > 1 ? 0 : -1; this.shownAt = G.frame;
    view.options.forEach((o, i) => { const b = el('button', 't-opt', this.tOpts, `<i>${i + 1}</i>${o}`); b.onclick = () => Talk.pick(i); b.onmouseenter = () => say('ui_tick', null, 0.3); b.classList.toggle('is-on', i === this.lit); b.classList.toggle('is-new', !!(view.fresh && view.fresh[i])) /* not picked yet (Session 4165) */; });
    /* six answers or more, all short, stand in two columns: the page keeps low, and the face over it (Session 3806) */
    const two = this.nOpts > 5 && view.options.every((o) => o.length < 30); this.tOpts.classList.toggle('two', two); this.rows = two ? Math.ceil(this.nOpts / 2) : 0; this.tOpts.style.setProperty('--rows', this.rows || 1); this.tOpts.scrollTop = 0; this.talk.classList.toggle('long', this.full.length + view.options.join('').length + (view.tell || '').length > 420);
    this.talk.classList.add('on'); this.tOpts.classList.remove('show');
  },
  // lines on black before the world: resolves when they have been read
  /* `hold`: the lines go by themselves that many seconds after the last has arrived, and nothing asks for a key (his
     "keep the one line" of 16 Dec 2026: one line, which fades in and out as you open your eyes). A key, a click or the
     pad's A still sends them on early. Counted in `update`, on the frame's own clock, not by a timer */
  teach(html) { if (html === this._teach) return; this._teach = html; this.tutor.classList.toggle('on', !!html); if (html) this.tutor.innerHTML = html; },
  showIntro(lines, done, hold = 0) {
    const I = this.intro; I.innerHTML = ''; I.classList.add('on');
    lines.forEach((l, i) => { const p = el('p', '', I, l); setTimeout(() => p.classList.add('in'), 500 + i * 1900); });
    if (!hold) { const k = el('small', '', I, 'press any key'); setTimeout(() => k.classList.add('in'), 600 + lines.length * 1900); }
    let ended = false;
    this.introT = hold ? 0.5 + (lines.length - 1) * 1.9 + 1.6 + hold : 0;
    const end = () => { if (ended) return; ended = true; this.introPad = null; this.introT = 0; this.introEnd = null; removeEventListener('keydown', key); I.removeEventListener('click', end); I.classList.add('out'); setTimeout(() => { I.classList.remove('on', 'out'); I.innerHTML = ''; }, 1500); done(); };
    /* (a line that goes by itself is not sent on by a key still held from before it, which says itself again and again:
       W, held as you stepped off the glass, took the line down nine tenths of a second in; nor by any key until the line
       has arrived, nor by one you walk with. Enter, Space, E or Escape, pressed afresh, send it on; his note of 23 Dec
       2026, Session 3372) */
    const wait = hold ? 2100 : 900, key = (e) => { if (hold && (e.repeat || !/^(Enter|NumpadEnter|Space|KeyE|Escape)$/.test(e.code))) return; if (performance.now() - t0 > wait) { e.preventDefault(); end(); } }, t0 = performance.now();
    addEventListener('keydown', key); I.addEventListener('click', end);
    /* and a pad's A or X is any key (update) */
    this.introPad = () => { if (performance.now() - t0 > wait) end(); };
    this.introEnd = end;
    /* and it can be taken down unanswered: what it was to begin is not begun (a jump opened while it stood; Session 3293) */
    this.introDrop = () => { if (ended) return; ended = true; this.introPad = null; this.introT = 0; this.introEnd = this.introDrop = null; removeEventListener('keydown', key); I.removeEventListener('click', end); I.classList.remove('on', 'out'); I.innerHTML = ''; };
  },
  /* E, or the pad's A, while the words are still arriving: they are all there at once, and the answers with them. (It
     used to stop the writing-out where it stood: a line left half said and its answers left faint. Found and mended in
     Session 3211, for the keys as well as the pad) */
  endWriting() { this.typed = this.full.length; this.tText.textContent = this.full; this.tText.dataset.rest = ''; this.tOpts.classList.add('show'); },
  /* The pad where someone is speaking, and over the opening lines. A or X is what E is: it ends the writing-out, or takes
     the one answer. With more answers than one the pad's cross or its stick moves a light among them and A takes the lit
     one; the light shows at once only to one who has used a pad. The keys' arrows and Enter do the same, and a number
     still takes an answer by itself (Session 3779) */
  lightTo(i) { this.lit = i; [...this.tOpts.children].forEach((b, j) => { b.classList.toggle('is-on', j === i); if (j === i) b.scrollIntoView({ block: 'nearest' }); }); say('ui_tick', null, 0.3); },
  /* across, from one column of answers to the other */
  crossLight(d) { if (!this.rows) return; const i = this.lit < 0 ? 0 : this.lit + d * this.rows; if (i >= 0 && !(d > 0 && this.lit >= this.rows)) this.lightTo(Math.min(i, this.nOpts - 1)); },
  moveLight(d) { const n = this.nOpts; if (n > 1) this.lightTo(this.lit < 0 ? (d > 0 ? 0 : n - 1) : (this.lit + d + n) % n); },
  padTalk() {
    /* the press that began the talk, or took the answer before this one, is not also a press on what it brought */
    const I = G.Input, n = this.nOpts, d = I.navY, took = (I.navTake || I.navUse) && G.frame !== this.shownAt;
    if (this.introPad) { if (took) { this.introPad(); I.eatPad(); } return; }
    if (!Talk.id || !this.talk.classList.contains('on')) { this.navWas = d; return; }
    if (d !== this.navWas) { this.navWas = d; if (d) this.moveLight(d); }
    if (I.navX !== this.navXWas) { this.navXWas = I.navX; if (I.navX) this.crossLight(I.navX); }
    if (I.pad && I.pressed('trade') && G.frame !== this.shownAt && !(Talk.view.until > G.t) && G.trade && G.trade.here()) { I.eatPad(); G.trade.inTalk(); return; }
    if (!took) return;
    I.eatPad();
    if (n === 1 && !this.more()) { this.pickAt = performance.now(); Talk.pick(0); }
    else if (this.typed < this.full.length) this.endWriting();
    else if (this.lit < 0) this.lightTo(0);
    else { this.pickAt = performance.now(); Talk.pick(this.lit); }
  },
  placeName(name) { if (name === this.lastPlace) return; this.lastPlace = name; if (!name) return; txt(this.place, name); this.placeT = 4.5; },

  update(dt) {
    const p = G.player, cam = G.camera, on = G.started && !G.cinematic && !G.opening && !Talk.id;
    this.padTalk();
    if (this.introT > 0 && !G.paused) { this.introT -= dt; if (this.introT <= 0 && this.introEnd) this.introEnd(); }
    set(this.root, 'opacity', on ? '1' : '0'); if (!G.started) return;
    // ---- bars
    const B = this.bars, vals = { hp: [p.hp, p.hpMax], st: [p.stam, p.stamMax], mp: [p.mp, p.mpMax] };
    for (const k in B) {
      const b = B[k], f = clamp(vals[k][0] / vals[k][1], 0, 1); b.g = f > b.g ? f : damp(b.g, f, 2.2, dt);
      set(b.b, 'width', Math.round(110 + vals[k][1] * 1.5) + 'px'); set(b.fill, 'width', (f * 100).toFixed(1) + '%'); set(b.ghost, 'width', (b.g * 100).toFixed(1) + '%');
    }
    B.hp.b.classList.toggle('low', p.hp < p.hpMax * 0.3);
    B.hp.b.classList.toggle('venom', S.c.poison > 0);   /* poisoned: the health bar goes green for as long as it runs (game/state.js, `poison`; Session 3449) */
    { const bd = p.dead || p.dying ? null : p.down ? p.down.bound : p.clutch || null /* (held under water: world/foggrab.js; Session 3904) */, k = bd ? Math.round(bd.v * 200) : -1, sy = bd && bd.say; if (bd && this._slip >= 0 && this._say !== sy) this._slip = -1; this._say = sy;
      if (this._slip !== k) { if ((this._slip >= 0) !== (k >= 0)) { this.slip.classList.toggle('on', k >= 0); if (k >= 0) this.slipText.innerHTML = 'Press <b>' + (G.Input.pad ? 'RB' : 'Left mouse') + (sy === undefined ? '</b> fast to tear free' : '</b> fast to break free' + (sy === 'power' ? ', or hold <b>' + (G.Input.pad ? 'A' : 'Space') + '</b>' : '')); } this._slip = k; if (k >= 0) this.slipFill.style.width = k / 2 + '%'; }
      if (bd) this.slip.classList.toggle('pull', G.t - bd.last < 0.14); }
    /* food mending (Session 3447): the health still to come is a pale green stretch ahead of the bar, which the bar
       grows into; a blow takes the stretch away */
    /* what a changed drink left running, with its seconds; and the flask's measures in the colour of what they hold
       (game/brew.js; Session 3458) */
    { const bs = Object.values(p.boosts || {}), b = bs[0], s = bs.map((q) => q.tag + ' · ' + Math.ceil(q.left) + 's').join('   '); txt(this.boost, s); const c = 'boost' + (b ? ' on ' + (bs.length > 1 ? 'both' : b.what) : ''); if (this._bc !== c) { this._bc = c; this.boost.className = c; }
      const t = 'flasks' + (tintOf() ? ' ' + tintOf() : ''); if (this._ft !== t) { this._ft = t; this.flasks.className = t; } }
    { const m = p.mend, to = m ? clamp((p.hp + m.left) / p.hpMax, 0, 1) : 0; set(B.hp.mend, 'width', (to * 100).toFixed(1) + '%'); B.hp.b.classList.toggle('mending', !!m); }
    if (this._pour && G.t - this._pourT > 1) this._pour = [0, this._pour[1]];   /* (one filling, one pulse) */
    const fk = G.Input.pad ? 'Y' : 'R', fl = fk + p.flasks + '/' + p.flaskMax + '/' + (this._pour || ''); if (this._fl !== fl) { this._fl = fl; this.flasks.innerHTML = '<b>' + fk + '</b>' + Array.from({ length: p.flaskMax }, (_, i) => `<i class="${i < p.flasks ? 'full' + (this._pour && i >= p.flasks - this._pour[0] ? ' poured' : '') : ''}"></i>`).join(''); }
    /* with a bow in the hand, what is in the quiver; and the mark a held draw is aimed by, when no foe is locked */
    const ar = p.hand && p.hand.name === 'bow' ? String(count('arrow')) : ''; if (this._ar !== ar) { this._ar = ar; this.arrows.innerHTML = ar ? '<i></i>' + ar + (ar === '1' ? ' arrow' : ' arrows') : ''; this.arrows.classList.toggle('none', ar === '0'); }
    { const w = S.c.equip && S.c.equip.weapon, has = !!(w && ITEMS[w] && ITEMS[w].charge), k = has ? Math.round(clamp(p.warmth || 0, 0, 1) * 1000) : -1;
      if (this._wm !== k) { this._wm = k; this.warm.className = 'warm' + (has ? ' on' : '') + (k === 0 ? ' cold' : k > 0 && k <= 200 ? ' low' : ''); this.warmFill.style.width = Math.max(k, 0) / 10 + '%'; } }
    /* (and with a staff, a wand or a bow out, always: every shot of theirs goes where it points; Sessions 3896 and 3956) */
    { const k = clamp(1 - (G.t - (G.headT ?? -9)) / HEADED, 0, 1); set(this.headM, 'opacity', k > 0 ? Math.min(1, k * 2).toFixed(2) : '0'); if (k > 0) set(this.headM, 'transform', `scale(${(1 + 0.7 * k * k).toFixed(3)})`); }   /* a shot in the head: four red strokes about the middle, for a moment, locked or not */
    this.dot.classList.toggle('on', (!!p.aiming || (!!p.shoots && !!p.armed && !p.block && !p.gliding && G.control && !G.talking && (p.mode === 'move' || p.mode === 'attack' || p.mode === 'roll' || p.mode === 'dive'))) && !p.target && !p.dead);
    { const on = !!p.sneak && !p.dead, w = on ? watched(p) : 0; if (this._eye !== (on ? w : -1)) { this._eye = on ? w : -1; this.eye.className = 'eye' + (on ? ' on s' + w : ''); } }
    const sp = S.c.spell ? SPELLS[S.c.spell] : null; txt(this.spell, sp ? (G.Input.pad ? 'LT' : 'F') + '  ' + sp.name + ' — “' + sp.gloss + '”' + (sp.out && sp.out() ? ' · ' + sp.again() : sp.left && sp.left() > 0 ? ' · ' + Math.ceil(sp.left()) : '') : ''); this.spell.classList.toggle('dim', !!sp && (p.mp < (p.spell ? p.spell.cost : 0) || (sp.left && sp.left() > 0)));
    { const C = G.gatecast, had = C && sp && !S.c.schools ? C.had() : [], more = had.filter((id) => id !== S.c.spell), n = C && had.includes(S.c.spell) ? C.number(S.c.spell) : 0, pair = more.some((id) => C.number(id) === n); /* two on one number: the one in hand has it ringed, and the number stands before the other (Session 4100) */ if (this.pair !== (pair ? n : 0)) { this.pair = pair ? n : 0; this.spell.dataset.n = pair ? n : ''; this.spell.classList.toggle('pair', pair); } txt(this.spellToo, more.map((id) => (G.Input.pad ? '←' : C.number(id) + (C.number(id) === n ? ' again' : '')) + '  ' + SPELLS[id].name + (C.left(id) > 0 ? ' · ' + Math.ceil(C.left(id)) : '')).join('    ')); this.spellToo.classList.toggle('dim', more.length > 0 && more.every((id) => C.left(id) > 0)); }
    txt(this.lvl, S.c.points > 0 ? 'Points to place: rest, or open your character sheet (' + (G.Input.pad ? 'View' : 'K') + ')' : levelDue() ? 'A level is earned: rest at a shrine, a bed or a camp fire' : '');
    // ---- compass
    const cy = G.cam.yaw, W = 460, K = W / 2.2;
    for (const it of this.cItems) { const x = -angDelta(cy, it.yaw) * K; set(it.e, 'transform', `translateX(${x.toFixed(1)}px)`); set(it.e, 'opacity', Math.abs(x) > W / 2 - 14 ? '0' : '1'); }
    const marks = this.marks();
    this.cMarks.forEach((e, i) => {
      const m = marks[i]; if (!m) { set(e, 'opacity', '0'); return; }
      const x = clamp(-angDelta(cy, Math.atan2(-(m.x - p.pos.x), -(m.z - p.pos.z))) * K, -W / 2 + 12, W / 2 - 12), d = Math.hypot(m.x - p.pos.x, m.z - p.pos.z);
      set(e, 'transform', `translateX(${x.toFixed(1)}px)`); set(e, 'opacity', d < (m.r || 4) /* (within an area it has nothing more to say) */ ? '0' : '1'); e.classList.toggle('main', !!m.main); if (e._story !== !!m.story) { e._story = !!m.story; e.classList.toggle('story', e._story); e.innerHTML = e._story ? STORY : '◆'; }
    });
    if (G.WorldMarks) G.WorldMarks.update(dt, marks);   /* and in the world (ui/worldmarks.js) */
    if (this.placeT > 0) { this.placeT -= dt; set(this.place, 'opacity', String(clamp(Math.min(this.placeT, 4.5 - this.placeT) * 1.5, 0, 1))); } else set(this.place, 'opacity', '0');
    // ---- small map
    this.pt -= dt; if (this.pt <= 0 || (this.pt <= 0.067 && Math.abs(angDelta(this.turned || 0, G.cam.yaw)) > 0.012) /* (it is turned with the view, and as smoothly; Session 3975) */) { this.pt = 0.1; this.drawMini(marks); }
    if (this.trackZone !== G.zone) { this.trackZone = G.zone; this.trackDirty = true; }   /* (an errand may say the next leg of its road by where one stands: game/act-one.js; Session 3822) */
    if (this.trackDirty) { this.trackDirty = false; const a = this.quiet ? [] /* a jump-in that is about no quest (game/play.js, `startJump`) */ : active().filter((q) => objective(q)) /* (a stage may ask nothing yet) */.reverse(); { const f = S.c.follow && followed(), i = a.indexOf(f); if (i > 0) { a.splice(i, 1); a.unshift(f); } if (a.length > 3) a.length = 3; } /* (the one you follow first, then the newest; Session 3977) */ const row = !this.quiet && G.act && G.act.row(); this.track.innerHTML = (row ? `<div class="tq story"><b>${STORY}${row.name}</b><span>${row.obj}</span></div>` : '') + a.map((q) => `<div class="tq${isStory(q) ? ' story' : ''}"><b>${isStory(q) ? STORY : ''}${QUESTS[q].name}</b><span>${objective(q)}</span></div>`).join(''); }
    // ---- banner
    if (this.bt > 0) { this.bt -= dt; if (this.bt <= 0) this.banner.classList.remove('on'); }
    else if (this.bq.length && this.bt <= -0.5 && !Talk.id && !G.panelOpen) { const [a, b] = this.bq.shift(); txt(this.bTitle, a || ''); txt(this.bSub, b || ''); this.banner.classList.toggle('minor', !a); this.banner.classList.add('on'); this.bt = Math.max(a ? 3.6 : 2.8, Math.min(7, (b || '').length / 16)); /* (two sentences stay up long enough to be read; Session 4131) */ }
    else this.bt -= dt;
    // ---- prompt
    const hd = G.held && G.t - G.held.t < 0.12 && !G.paused ? G.held : null; /* a key being held to something: its prompt stays, and fills (world/embers-push.js; Session 3659) */ this.prompt.classList.toggle('held', !!hd); if (hd) this.prompt.style.setProperty('--held', (100 * hd.k).toFixed(1) + '%');
    const use = G.Input.pad ? 'X' : 'E', pr = hd ? hd.label : G.prompt && !Talk.id && !G.paused ? G.prompt.label : ''; const tr = !hd && pr && G.prompt.trade, key = use + pr + (tr ? '|' + tr.word + '|' + tr.why : ''); if (this._pr !== key) { this._pr = key; this.prompt.innerHTML = !pr ? '' : (tr && tr.only ? '' : '<b>' + use + '</b>' + pr) + (tr ? `<span class="pr-trade${tr.why ? ' is-off' : ''}">${tradeLine(tr)}</span>` : ''); this.prompt.classList.toggle('on', !!pr); }
    // ---- talk: the words arrive as speech does
    if (Talk.id) this.footTrade();
    /* (while something told is being shown in the world, the words and the answers wait for it: Talk.view.until) */
    const held = Talk.id && Talk.view && Talk.view.until > G.t; if (Talk.id) { this.talk.classList.toggle('held', !!held); if (!held && Talk.view && Talk.view.name !== this.tName.textContent) { txt(this.tName, Talk.view.name); txt(this.tTitle, Talk.view.title || ''); } }
    if (Talk.id && !held && this.typed < this.full.length) { this.typed = Math.min(this.full.length, this.typed + dt * 90); this.tText.textContent = this.full.slice(0, Math.floor(this.typed)); this.tText.dataset.rest = this.full.slice(Math.floor(this.typed)); if (this.typed >= this.full.length) this.tOpts.classList.add('show'); }
    else if (Talk.id && !held && !this.full.length) this.tOpts.classList.add('show');
    // ---- foes
    const w = innerWidth, hgt = innerHeight; let n = 0;
    const boss = G.boss && !G.boss.dead && shown(G.boss) ? G.boss : null;
    this.boss.classList.toggle('on', !!boss);
    if (boss) { const f = clamp(boss.hp / boss.hpMax, 0, 1); this.bossG = f > this.bossG ? f : damp(this.bossG, f, 1.6, dt); txt(this.bossName, boss.name); this.boss.classList.toggle('poor', G.t - (boss.poorT ?? -9) < POOR); this.boss.classList.toggle('keen', G.t - (boss.keenT ?? -9) < POOR); if (G.grades || this.bossMarks) { if (!this.bossMarks) this.bossMarks = el('div', 'grade', this.boss); if (G.grades) G.grades.draw(this.bossMarks, boss); else this.bossMarks.innerHTML = this.bossMarks._key = ''; } set(this.bossFill, 'width', (f * 100).toFixed(1) + '%'); set(this.bossGhost, 'width', (this.bossG * 100).toFixed(1) + '%'); }
    /* one who fights beside you has a bar as they do, in a colour of his own, while he is being hurt or mending */
    for (const o of G.crown && G.crown.length ? [...G.crown, ...(G.ally ? [G.ally] : []), ...G.foes] /* the Crown's soldiers afield (actors/crown.js) */ : G.ally ? [G.ally, ...G.foes] : G.foes) {
      if (n >= this.foeBars.length) break;
      const seen = G.grades && G.boss !== o && G.grades.looked(o);   /* (a boss too, until its own bar is up) */
      if (o.dead || !shown(o) || (o.boss && !seen) || o.zone !== G.zone || (G.t - o.hpShown > 5 && p.target !== o && !seen)) continue;
      o.headPos(_v); _v.y += 0.38 * o.scale; _v.project(cam); if (_v.z > 1 || Math.abs(_v.x) > 1.1) continue;
      const fb = this.foeBars[n++]; set(fb.b, 'opacity', '1'); set(fb.b, 'transform', `translate(${((_v.x * 0.5 + 0.5) * w).toFixed(0)}px,${((-_v.y * 0.5 + 0.5) * hgt).toFixed(0)}px) translate(-50%,-50%)`);
      set(fb.f, 'width', (clamp(o.hp / o.hpMax, 0, 1) * 100).toFixed(0) + '%'); set(fb.p, 'width', (clamp(o.post / o.postMax, 0, 1) * 100).toFixed(0) + '%'); fb.b.classList.toggle('open', o.mode === 'stagger'); fb.b.classList.toggle('poor', G.t - (o.poorT ?? -9) < POOR); fb.b.classList.toggle('keen', G.t - (o.keenT ?? -9) < POOR); fb.b.classList.toggle('ally', o.team === 'ally');
      if (G.grades || fb.g) { if (!fb.g) fb.g = el('div', 'grade', fb.b); if (G.grades) G.grades.draw(fb.g, o); else fb.g.innerHTML = fb.g._key = ''; fb.b.classList.toggle('only', !!G.grades && (o.boss || (G.t - o.hpShown > 5 && p.target !== o))); }   /* how hard it is, before the fight (game/grades.js; its test links alone) */
      if (G.schools || fb.c) { const cold = G.schools && o.sch ? (o.sch.ice > G.t ? 1 : o.sch.chill || 0) : 0; if (!fb.c && cold) fb.c = el('s', '', fb.b); if (fb.c) { set(fb.c, 'width', (cold * 100).toFixed(0) + '%'); fb.b.classList.toggle('cold', cold > 0.01); fb.b.classList.toggle('ice', cold >= 1); } }   /* how near it is to frozen, over the bar (game/schools.js; its test links alone) */
    }
    for (; n < this.foeBars.length; n++) set(this.foeBars[n].b, 'opacity', '0');
    const t = p.target;
    { /* the mark. Moved by a flick it slides over in a moment, and now and then shows on which side there is another (actors/lockon.js; Session 3857) */
      const R = this.retAt, L = G.lock, part = L ? L.part : null;
      if (t && !t.dead) {
        t.centre(_v).project(cam); let x = (_v.x * 0.5 + 0.5) * w, y = (-_v.y * 0.5 + 0.5) * hgt; const ok = _v.z < 1; if ((R.on !== t || R.part !== part) && R.on && R.ok && L && L.moveT < 0.1) { R.k = 1; R.dx = R.x - x; R.dy = R.y - y; }
        R.on = t; R.part = part; R.ok = ok; R.k = Math.max(0, R.k - dt / 0.16); if (R.k > 0) { const e = R.k * R.k * (3 - 2 * R.k); x += R.dx * e; y += R.dy * e; } R.x = x; R.y = y;
        set(this.ret, 'opacity', ok ? '1' : '0'); set(this.ret, 'transform', `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-50%)`);
      } else { R.on = null; set(this.ret, 'opacity', '0'); }
      const k = L && t ? L.k : 0; set(this.retL, 'opacity', (k && L.l ? k * 0.85 : 0).toFixed(2)); set(this.retR, 'opacity', (k && L.r ? k * 0.85 : 0).toFixed(2));
    }
    const grab = GRAB[S.c && S.c.laid] || GRAB.sword; if (grab !== this.grabbed) this.grab.textContent = this.grabbed = grab;
    this.grab.classList.toggle('on', !G.Input.locked && !G.Input.usedPad && !G.paused && !G.testing && !p.dead);
    if (this.hintT > 0) this.hintT -= dt; this.hint.classList.toggle('on', this.hintT > 0);
  },
  // where the compass and the map should point: game/questmarks.js, which everything that marks a place reads (Session 3977)
  marks,
  drawMini(marks) {
    const g = this.mctx, n = 168, r = n / 2, p = G.player, R = G.rooms && G.rooms[G.zone], M = G.miniMap /* the ground close to, and the doors' signs (ui/minimap.js; Session 3975) */, span = R && R.plan ? 44 : G.zone === 'sea' && G.seachart ? 2400 : M && G.Zones[G.zone].open ? M.span() : 150, sea = span === 2400;   /* at sea the chart, by its own rule and at its own scale (ui/seachart-ink.js; Session 3858) */
    const open = !!G.Zones[G.zone].open; this.miniBox.classList.toggle('inside', !open);
    /* (drawn finer where a large screen shows it larger: `--z`, ui/hud.css; Session 3776) */
    const fine = Math.max(2, Math.min(3, Math.ceil(Math.min(innerWidth / 1920, innerHeight / 1000) * (window.devicePixelRatio || 1) - 0.1))); if (this.mini.width !== n * fine) this.mini.width = this.mini.height = n * fine; g.setTransform(fine, 0, 0, fine, 0, 0);
    g.clearRect(0, 0, n, n); g.save(); g.beginPath(); g.arc(r, r, r - 2, 0, 7); g.clip();
    const k = n / span, turn = sea ? 0 : G.cam.yaw, tc = Math.cos(turn), ts = Math.sin(turn), P0 = (x, z) => [r + (x - p.pos.x) * k, r + (z - p.pos.z) * k], P = (x, z) => { const a = (x - p.pos.x) * k, b = (z - p.pos.z) * k; return [r + a * tc - b * ts, r + a * ts + b * tc]; }; this.turned = G.cam.yaw;
    g.save(); g.translate(r, r); g.rotate(turn); g.translate(-r, -r);   /* the ground, turned so that what is ahead is at the top */
    if (sea) { g.fillStyle = '#8ca2a4'; g.fillRect(0, 0, n, n); if (G.seachart.ready) { const cv = G.seachart.sheet(false), C = G.seachart.CHART, o = G.Seas.region.origin, s = C.n / C.span; g.drawImage(cv, (p.pos.x + o[0] - C.x + C.span / 2 - span / 2) * s, (p.pos.z + o[1] - C.z + C.span / 2 - span / 2) * s, span * s, span * s, 0, 0, n, n); } const w = G.sail; if (w && w.on && p.deck !== w.ship.deck) { let q = P0(w.x, w.z); const d = Math.hypot(q[0] - r, q[1] - r); if (d > r - 9) q = [r + (q[0] - r) / d * (r - 9), r + (q[1] - r) / d * (r - 9)]; g.fillStyle = '#7a1f10'; g.strokeStyle = '#f0e0b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(q[0] - 6, q[1] + 1); g.lineTo(q[0] + 6, q[1] + 1); g.lineTo(q[0] + 3, q[1] + 4.6); g.lineTo(q[0] - 3, q[1] + 4.6); g.closePath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 7); g.lineTo(q[0] + 5, q[1] - 1); g.closePath(); g.stroke(); g.fill(); } }
    else if (open) { const s = this.map.width / Land.SIZE; g.drawImage(this.map, (p.pos.x + Land.HALF - span / 2) * s, (p.pos.z + Land.HALF - span / 2) * s, span * s, span * s, 0, 0, n, n); if (M) M.ground(g, p.pos.x, p.pos.z, span, n, fine); }
    else if (R && R.plan) { g.fillStyle = '#cdb787'; g.fillRect(0, 0, n, n); g.strokeStyle = '#5a4128'; g.lineWidth = 3; g.fillStyle = '#b39a66'; for (const only of [1, 0]) for (const q of R.plan) { const a = P0(q[0], q[1]), b = P0(q[2], q[3]); if (only) g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); else g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); } }   /* a room's own floors (world/ironhaven-rooms.js; Session 3569) */
    else if (G.floors[G.zone]) { g.fillStyle = '#cdb787'; g.fillRect(0, 0, n, n); g.strokeStyle = '#5a4128'; g.lineWidth = 3; for (const [list, ink] of G.floors[G.zone]) { for (const only of [1, 0]) for (const q of list) { g.beginPath(); for (const [x, z] of q) g.lineTo(...P0(x, z)); g.closePath(); if (only) g.stroke(); else { g.fillStyle = ink || '#b39a66'; g.fill(); } } } }   /* the two gates' own floors (Session 3872: both were drawn as the first hall's straight aisle) */
    else { g.fillStyle = '#cdb787'; g.fillRect(0, 0, n, n); g.fillStyle = '#b39a66'; const a = P0(-13, -262), b = P0(13, 0); g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeStyle = '#5a4128'; g.lineWidth = 1.5; g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeStyle = '#b06a1c'; g.beginPath(); g.moveTo(...P0(0, -8)); g.lineTo(...P0(0, -246)); g.stroke(); g.beginPath(); g.arc(...P0(0, -252), 3.3 * k, 0, 7); g.stroke(); }
    if (M && !open) M.stairs(g, P0); g.restore();
    if (!sea) /* (a dot would tell of a place not yet found) */ for (const f of G.folk) { if (f.zone !== G.zone) continue; const q = P(f.pos.x, f.pos.z); g.fillStyle = '#2e1c0c'; g.beginPath(); g.arc(q[0], q[1], 2, 0, 7); g.fill(); }
    if (!sea) for (const f of G.foes) { if (f.dead || f.zone !== G.zone || f.ai !== 'fight' || !shown(f)) continue; const q = P(f.pos.x, f.pos.z); g.fillStyle = '#8c1d10'; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 7); g.fill(); }
    if (G.ally && G.ally.zone === G.zone) { const q = P(G.ally.pos.x, G.ally.pos.z); g.fillStyle = G.ally.dead ? '#5c6a78' : '#6fa8dc'; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 7); g.fill(); }
    /* what the region's map marks, where it is near: a bridge as its line, anything else as a small dark square */
    if (open) for (const m of mapOf(G.region).marks) {
      if (LETTERED[m.kind] || m.kind === 'way' || m.quiet || (m.kind === 'shrine' && !m.name && G.rest && G.rest.pointAt(G.region, m.x, m.z)) || Math.abs(m.x - p.pos.x) > span || Math.abs(m.z - p.pos.z) > span || (M && M.signed(m))) continue;
      const q = P(m.x, m.z); g.strokeStyle = '#2e1c0c'; g.fillStyle = '#2e1c0c';
      if (m.kind === 'bridge' && m.to) { g.lineWidth = 2.6; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(...P(m.to[0], m.to[1])); g.stroke(); }
      else { g.fillRect(q[0] - 2.6, q[1] - 2.6, 5.2, 5.2); g.strokeStyle = '#f0e0b8'; g.lineWidth = 1; g.strokeRect(q[0] - 2.6, q[1] - 2.6, 5.2, 5.2); }
    }
    /* a wayshrine or a bed you have found, where it is near: a small gold square (Session 3518) */
    if (open && !sea && G.rest) for (const m of G.rest.marks(G.region)) { if (Math.abs(m.x - p.pos.x) > span || Math.abs(m.z - p.pos.z) > span) continue; const q = P(m.x, m.z); g.fillStyle = '#e0b040'; g.strokeStyle = '#2e1c0c'; g.lineWidth = 1; g.fillRect(q[0] - 2.6, q[1] - 2.6, 5.2, 5.2); g.strokeRect(q[0] - 2.6, q[1] - 2.6, 5.2, 5.2); }
    if (M && !sea) { M.over(g, P, r, open); M.north(g, turn, r); }
    for (const m of marks) {
      let q = P(m.x, m.z); const dx = q[0] - r, dy = q[1] - r, d = Math.hypot(dx, dy), lim = r - 9; if (m.on === 'area' && m.r && d < lim) { g.strokeStyle = m.story ? '#1f4e9c' : m.main ? '#b8860b' : '#7a6a4a'; g.lineWidth = 1.8; g.beginPath(); g.arc(q[0], q[1], Math.max(6, m.r * k), 0, 7); g.stroke(); continue; } /* somewhere about here: the ground it may be on (game/questmarks.js) */ if (d > lim) q = [r + dx / d * lim, r + dy / d * lim];
      if (m.story) { for (const [s, c] of [[7.4, '#f0e0b8'], [6, '#1f4e9c'], [4.2, '#f0e0b8'], [2.7, '#1f4e9c']]) { g.fillStyle = c; g.beginPath(); g.moveTo(q[0], q[1] - s * 1.25); g.lineTo(q[0] + s, q[1]); g.lineTo(q[0], q[1] + s * 1.25); g.lineTo(q[0] - s, q[1]); g.closePath(); g.fill(); } continue; }   /* the main quest's: a lozenge in a lozenge, lapis (game/questmarks.js, `STORY`; Session 4144) */
      g.fillStyle = m.main ? '#b8860b' : '#7a6a4a'; g.strokeStyle = '#2e1c0c'; g.lineWidth = 1; g.beginPath(); g.moveTo(q[0], q[1] - 5); g.lineTo(q[0] + 4, q[1]); g.lineTo(q[0], q[1] + 5); g.lineTo(q[0] - 4, q[1]); g.closePath(); g.fill(); g.stroke();
    }
    if (G.Anchors) G.Anchors.mini(g, P, r, marks, turn);   /* a place to tie up (ui/anchors.js; Session 3987) */
    g.translate(r, r); g.rotate(turn - p.yaw); g.fillStyle = '#7a1f10'; g.strokeStyle = '#f0e0b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -7); g.lineTo(4.6, 5); g.lineTo(0, 2.4); g.lineTo(-4.6, 5); g.closePath(); g.fill(); g.stroke();
    g.restore();
  },
  SKILLS,
};
