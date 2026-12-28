// The crypt teaches by one short line at a time, at the foot of the screen, the first time a button is needed: it goes
// when the thing has been done, and it names the key or the pad's button, whichever was used last (Input.pad). Only in
// the crypt: "no button hints" stands everywhere else (docs/story/the-crypt.md, "How it teaches"; Session 3276).
// The words are drafts, and his to change. A line is `when` it may be shown, the `key` and `pad` it names, what it
// `say`s, and what makes it `done`; the first line in the list that may be shown and is not done is the one shown.
import { G } from './ctx.js';
import { S, ITEMS, count, flag } from './state.js';
import { Input } from '../core/input.js';
import { handOf } from './moves.js';

const seen = { turned: 0, walked: 0, ran: 0, hits: 0, guarded: 0, rolled: 0, fell: 0, near: false, yaw: 0, x: 0, z: 0 }, done = new Set();
/* the fight (the long hall): who is coming, and what the left button is called with this in the hand */
const coming = () => G.foes.filter((f) => !f.dead && f.zone === 'crypt' && f.ai === 'fight'), hand = () => (ITEMS[S.c.equip.weapon] || {}).hand || 'steel';
const STRIKE = { steel: ['Left click', 'RB', 'Strike'], bow: ['Hold left click', 'Hold RB', 'Draw, and let go to shoot'], staff: ['Hold left click', 'Hold RB', 'Gather, and let go to cast'], wand: ['Left click', 'RB', 'Cast'] };
const strike = (i) => (STRIKE[hand()] || STRIKE.steel)[i];
/* whether anything lies on the crypt's floor waiting to be picked up */
const lying = () => (S.w.drops || []).filter((d) => d.zone === 'crypt').length;
/* metres (first guesses): how near one must be before the line for the left button is shown. A bow, a staff and a wand have it while there are shots to be had: "your first three
   shots are free" (docs/story/the-crypt.md; Session 3882: at 3 m it was shown 7.5 s after the enemy set out, with all of them gone) */
const REACH = 3, REACH_FAR = 9, reach = () => (/^(bow|staff|wand)$/.test(hand()) ? REACH_FAR : REACH);
const LINES = [
  /* the fight's, first: they outrank where you stand. The flask is shown the first time your health has dropped */
  /* the rest, over the flask: one who stands hurt before the first wayshrine is told of it and not of the drink (Session 3785) */
  { id: 'rest', key: 'E', pad: 'X', say: 'Rest here: it heals you, fills your flask and saves, and you wake here if you die', when: (p) => p.pos.z < -70 && p.pos.z > -80 && !coming().length, done: () => !!flag('crypt_shrine') },
  { id: 'flask', key: 'R', pad: 'Y', say: 'Drink from your flask', when: (p) => p.hp < p.hpMax * 0.7 && p.flasks > 0, done: (p) => p.flasks < p.flaskMax },
  /* *Lock on* first, while it walks to you (docs/story/the-crypt.md: "Lock on, hit, block, roll"), and *Strike* once you have, or once one is in reach, so that whoever never
     locks on is told how to hit too; *Lock on* is shown again after a blow has landed, if nothing has been locked (Session 3872) */
  { id: 'strike', key: () => strike(0), pad: () => strike(1), say: () => strike(2), when: (p) => coming().length > 0 && (done.has('lock') || (seen.near = seen.near || coming().some((f) => f.dist(p) < reach()))), done: () => seen.hits > 0 },
  { id: 'lock', key: 'Tab', pad: 'R3', say: 'Lock on', when: () => coming().length > 0, done: (p) => !!p.target },
  { id: 'guard', key: 'Right click', pad: 'LB', say: 'Guard', when: (p) => coming().some((f) => f.dist(p) < 5), done: () => seen.guarded > 0.25 },
  { id: 'roll', key: 'Q', pad: 'B', say: 'Roll clear', when: () => coming().length > 1, done: () => seen.rolled > 0 },
  /* quietly past two at prayer (Session 3785): from the moment the stone door is down until they are behind you */
  { id: 'crouch', key: 'Ctrl', pad: 'Up', say: 'Crouch, and those at prayer will not hear you', when: (p) => !!flag('crypt_shrine') && p.pos.z < -70 && p.pos.z > -95 && !coming().length, done: (p) => (p.sneak && p.pos.z < -83) || p.pos.z < -99 || (!!S.w.dead['crypt:3'] && !!S.w.dead['crypt:4']) },
  { id: 'look', key: 'Mouse', pad: 'RS', say: 'Look around', when: (p) => p.pos.z > -5, done: () => seen.turned > 1.2 },
  { id: 'walk', key: 'W A S D', pad: 'LS', say: 'Walk', when: (p) => p.pos.z > -5, done: () => seen.walked > 3 },
  { id: 'run', key: 'Shift', pad: 'L3', say: 'Hold to run', when: (p) => p.pos.z < -5.5 && p.pos.z > -11.6, done: () => seen.ran > 0.6 },
  { id: 'jump', key: 'Space', pad: 'A', say: 'Jump the gap', when: (p) => p.pos.z < -11.6 && p.pos.z > -16.1, done: (p) => p.pos.z < -16.1 && p.pos.y > 1.1 && p.grounded },
  { id: 'climb', key: 'Space', pad: 'A', say: 'Jump at the ledge to climb it', when: (p) => p.pos.z < -16.1 && p.pos.z > -19.1 && p.pos.y > 1.1, done: (p) => p.pos.z < -19 && p.pos.y > 2.1 && p.grounded },
  /* what a chest held lies where it fell until you go to it (game/drops.js; Session 3294). A draft, as all of these are */
  { id: 'gather', key: 'W A S D', pad: 'LS', say: 'Walk to what fell out to pick it up', when: () => lying() > 0, done: () => { const n = lying(); if (n < seen.fell) return true; seen.fell = n; return false; } /* (one thing taken up is enough) */ },
  /* the grille (Session 3785): shown to one who has come to it without what opens it, and gone with the lid of the chest */
  { id: 'grille', key: '', pad: '', say: 'The way on is locked. Look in the chest', when: (p) => p.pos.z < -34.2 && p.pos.z > -37.3, done: () => !!flag('crypt_grille') || !!S.w.taken['chest:crypt-gifts'] },
  { id: 'cap', key: 'I', pad: 'View', say: 'Open your pack and put the cap on', when: () => count('leather_cap') > 0 && !S.c.equip.head, done: () => !!S.c.equip.head },
  { id: 'torch', key: 'I', pad: 'View', say: 'It is dark ahead. A torch goes in your other hand', when: (p) => count('torch') > 0 && !handOf(ITEMS[S.c.equip.weapon]).two /* (a bow and a staff take both hands, and the torch is put away: it was asked of them to no end; Session 3775) */ && S.c.equip.shield !== 'torch' && p.pos.z < -35.5 && p.pos.z > -42, done: (p) => S.c.equip.shield === 'torch' || p.pos.z < -43 },
];

export const Tutor = {
  line: null,
  /* a new waking: every line may be shown again (a new game, a jump); dying does not call this */
  init() { G.on('hit', (att, tgt) => { if (att === G.player && tgt.team === 'foe') seen.hits++; }); },
  reset() { done.clear(); Object.assign(seen, { turned: 0, walked: 0, ran: 0, hits: 0, guarded: 0, rolled: 0, fell: 0, near: false }); this.line = null; },
  update(dt) {
    const p = G.player, on = G.zone === 'crypt' && G.control && !G.cinematic && !p.dead;
    if (!on) { if (this.line) { this.line = null; G.hud.teach(''); } seen.yaw = G.cam.yaw; seen.x = p.pos.x; seen.z = p.pos.z; return; }
    let dy = G.cam.yaw - seen.yaw; dy = Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))); if (dy < 1) seen.turned += dy;
    const d = Math.hypot(p.pos.x - seen.x, p.pos.z - seen.z); if (d < 1) { seen.walked += d; if (p.sprinting) seen.ran += dt; }
    seen.yaw = G.cam.yaw; seen.x = p.pos.x; seen.z = p.pos.z;
    if (p.block) seen.guarded += dt; if (p.mode === 'roll') seen.rolled += dt;
    let show = null;
    for (const l of LINES) { if (done.has(l.id)) continue; if (l.done(p)) { done.add(l.id); continue; } if (!show && l.when(p)) show = l; }
    this.line = show ? show.id : null;
    const v = (x) => (typeof x === 'function' ? x() : x);
    const key = show ? v(Input.pad ? show.pad : show.key) : '';
    G.hud.teach(show ? (key ? '<b>' + key + '</b>' : '') + v(show.say) : '');
  },
};
