// The practice field for the schools' powers, and the panel that says what is on which key (Session 3601): there on the
// powers' own test links and nowhere else. Its foes come back when they are called, magicka can be made endless, and the
// weapon in the hand is changed with a key, so that every power can be tried with every weapon in a minute. Every word
// here is a plain draft for a test and is not for the game.
import { G, say } from './ctx.js';
import { S, equip } from './state.js';
import { spawnFoes } from '../actors/foes.js';
import { MixPage } from '../ui/mixpage.js';
import { ACTIONS } from './mixed.js';   /* a power for each action (Session 3682), on a line of its own */

/* level grass on the vale's south shore: nothing stands on it for thirty metres round, and the bay is sixty metres north */
export const FIELD_AT = [600, 604, 0], HILL_AT = [2, 522, -0.79];
const WEAPONS = [['iron_sword', 'Sword'], ['iron_greatsword', 'Greatsword'], ['iron_greataxe', 'Great axe'], ['iron_maul', 'Maul'], ['iron_dagger', 'Dagger'], ['hunting_bow', 'Bow'], ['old_staff', 'Staff'], ['old_wand', 'Wand']];
const NAME = { tine: 'Fire', uisce: 'Water', cloch: 'Stone', gaoth: 'Wind', scath: 'Shadow', solas: 'Light' }, KEYS = Object.keys(NAME);
/* what each does with each kind of weapon, how it moves you, and its big act */
const DOES = {
  tine: { blade: 'Every swing throws flame the way the blade goes', bow: 'Arrows burst into flame', staff: 'Held cast leaves the ground burning', wand: 'Held bolt leaps to a second enemy', move: 'In the air, hold: fly where you look', big: 'Hold to aim, let go: crash there as fire' },
  uisce: { blade: 'Blows slow, then freeze. A strong blow throws ice, and shatters the frozen', bow: 'Arrows slow, then freeze. A full draw shatters', staff: 'Every dart slows. A held cast chills a group', wand: 'Every dart slows. A held bolt nearly freezes', move: 'Ice underfoot, on and off: skate, cross water', big: 'A wave that carries enemies off. Cast it while skating' },
  cloch: { blade: 'Blows go through a guard. A strong blow sends the ground up ahead', bow: 'A full draw goes through a shield', staff: 'Held cast staggers a group', wand: 'Held bolt breaks a shield', move: 'No key: hold sprint to charge, or hold jump and let go to leap', big: 'The ground heaves. Then F again throws each boulder', also: ['Guard', 'Raises a slab of rock. Strike from behind it to send it at them'] },
  gaoth: { blade: 'Every blow sends a gust. A strong one throws all it reaches', bow: 'A full draw throws an enemy', staff: 'Held cast scatters a group', wand: 'Held bolt throws one far', move: 'No key: hold sprint to run on the wind', big: 'Hold to aim, let go: a whirlwind there' },
  scath: { blade: 'Your double strikes each blow again, from where you stood', bow: 'A second arrow follows', staff: 'A second burst follows', wand: 'A second bolt follows', move: 'Step through the dark. Enemies near lose you for a moment', big: 'The dark, on and off: unseen past arm’s reach, for magicka' },
  solas: { blade: 'More harm to the dead. A perfect parry blinds those near, free', bow: 'More harm to the dead. Hit one as it strikes to blind it', staff: 'More harm to the dead. Catch one as it strikes to blind it', wand: 'More harm to the dead. Catch one as it strikes to blind it', move: 'In the air: a pane of light to stand on', big: 'A dome of light that stops blows and arrows' },
};
/* the second way of moving (`ways` in game/schools.js): what the lit school does to the run, the jump and the dodge */
const OWN = { tine: 'Hold jump in the air: fly where you look', uisce: 'Hold sprint: skate, and cross water', cloch: 'Hold sprint: charge. Hold jump, let go: the great leap', gaoth: 'Hold sprint: run on the wind. Hold jump in the air: glide', scath: 'Dodge: step through the dark', solas: 'Jump again in the air: a pane of light' };
const CSS = `.schools{position:absolute;right:22px;bottom:22px;width:332px;padding:11px 13px 10px;background:rgba(14,10,7,.8);border:1px solid var(--bronze-lo);border-radius:4px;color:#d8cfb8;font:14px/1.38 var(--body);pointer-events:none;display:none}.schools.on{display:block}
.schools .row{display:flex;gap:4px;margin-bottom:8px}.schools .row b{flex:1;text-align:center;font-weight:400;font-size:12.5px;padding:3px 0 4px;border:1px solid #3a2f22;border-radius:3px;color:#9d937c;white-space:nowrap}.schools .row b u{display:block;text-decoration:none;font-size:11px;color:#7d745f}
.schools .row b.sel{border-color:#b08d4c;color:#f2e7c8}.schools .row b.lit{background:#5a4420;color:#fff3cf}
.schools p{margin:0 0 3px;display:flex;gap:8px}.schools p i{flex:0 0 54px;font-style:normal;color:#c8a765}.schools p em{font-style:normal;color:#e98e5c}.schools .foot{margin-top:7px;padding-top:6px;border-top:1px solid #3a2f22;font-size:12.5px;color:#a89e86}`;

export const Field = {
  own: (id) => OWN[id], keyOf: (id) => KEYS.indexOf(id) + 1,
  at: 0, seen: '',
  init(schools, ui) {
    this.S = schools; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const e = this.e = document.createElement('div'); e.className = 'schools'; (document.querySelector('.hud') || ui || document.body).appendChild(e);
  },
  show(on) { this.e.classList.toggle('on', on); this.seen = ''; },
  begin() { this.begun = S.c.schoolsBegin; this.S.mix.begin(this.begun); const b = S.c.schoolsBegin || {}; this.at = Math.max(0, WEAPONS.findIndex((w) => w[0] === S.c.equip.weapon)); if (b.school) this.S.pick(b.school); },
  /* the foes of the field: outlaws with a shield and a bow among them ahead, wolves to the left, the bear far off to the right.
     None is roused by you where you start, and none leaves its thing behind for good */
  rows() {
    const at = (id, kind, x, z, o) => ({ id: 'schools:' + id, kind, x, z, yaw: Math.PI, ...o });
    /* where the course stands on the field (world/mixcourse.js) the outlaws are off to its left, with their backs to it */
    if (S.c.schoolsBegin && S.c.schoolsBegin.mix) return [at('shield', 'bandit', 552, 592, { shield: true, weapon: 'sword', yaw: Math.PI / 2 }), at('a', 'bandit', 549, 596, { yaw: Math.PI / 2 }), at('b', 'bandit', 548, 588, { yaw: Math.PI / 2 }), at('bow', 'archer', 543, 592, { yaw: Math.PI / 2 }),
      at('d0', 'dead', 638, 598, { yaw: -Math.PI / 2 }), at('d1', 'dead', 641, 593, { yaw: -Math.PI / 2 })];   /* and two of the dead off to its right, for light's jump (Session 3699) */
    return [at('shield', 'bandit', 599, 571, { shield: true, weapon: 'sword' }), at('a', 'bandit', 603.5, 570), at('b', 'bandit', 596, 567.5), at('c', 'bandit', 607, 566), at('bow', 'archer', 601, 562),
      at('w0', 'wolf', 566, 601), at('w1', 'wolf', 563, 606), at('w2', 'wolf', 560, 599), at('w3', 'wolf', 566, 609),
      at('bear', 'bear', 636, 584),
      /* three of the dead, off to the right: light does them more harm than anybody (Session 3602) */
      at('d0', 'dead', 627, 604), at('d1', 'dead', 631, 599), at('d2', 'dead', 632, 607)];
  },
  keys(I) {
    const p = G.player, c = this.S;
    if (I.pressed('tryWeapon') && (p.mode === 'move' || p.mode === 'attack') && !p.icy) { p.act = null; if (p.mode === 'attack') p.mode = 'move'; this.at = (this.at + 1) % WEAPONS.length; equip(WEAPONS[this.at][0]); p.armed = true; p.combatT = G.t; }
    if (I.pressed('tryMagicka')) { c.free = !c.free; say('ui_tick'); }
    const M = c.mix; if (M.page && I.pressed('tryPage')) MixPage.open();
    if (M.page && I.pressed('tryMoves')) { M.change(() => { M.on = !M.on; }); say('ui_tick'); G.emit('note', M.on ? 'Movement: each action has the power you chose for it' : 'Movement: the lit school changes everything at once'); }
    else if (I.pressed('tryMoves')) { c.own = !c.own; if (p.icy) c.icy(false); say('ui_tick'); G.emit('note', c.own ? 'Movement: the lit school changes your sprint, jump and dodge' : 'Movement: the wind’s sprint, the great jump and the glide, all at once. V is the lit school’s own'); }
    if (I.pressed('tryFoes')) { c.clear(); if (M.page) M.restart(); spawnFoes(); p.hp = p.hpMax; p.mp = p.mpMax; p.stam = p.stamMax; p.flasks = p.flaskMax; say('ui_tick'); G.emit('note', M.page ? 'Back at the start, everything full' : 'Enemies back, health and magicka full'); }
    if (I.pressed('tryHour')) { const h = G.sky.hour > 6 && G.sky.hour < 19 ? 22.5 : 10.5; G.sky.hour = h; S.w.hour = h; say('ui_tick'); }
  },
  update(c, real) {
    const hand = G.player.hand.name, kind = hand === 'bow' || hand === 'staff' || hand === 'wand' ? hand : 'blade', d = DOES[c.sel], dark = c.dark, rocks = c.stoneway.boulders.length, night = !(G.sky.hour > 6 && G.sky.hour < 19);
    const key = [c.sel, c.lit, kind, this.at, dark, rocks, c.own, c.free, night, c.mix.on, c.mix.page, c.mix.page && ACTIONS.map((a) => c.mix.set[a])].join(); if (key === this.seen) return; this.seen = key;
    const line = (k, t) => '<p><i>' + k + '</i><span>' + t + '</span></p>';
    this.e.innerHTML = '<div class="row">' + KEYS.map((k, i) => '<b class="' + (k === c.sel ? 'sel ' : '') + (k === c.lit ? 'lit' : '') + '"><u>' + (i + 1) + '</u>' + NAME[k] + '</b>').join('') + '</div>'
      + line('Weapon', c.lit ? d[kind] : '<em>Out. Press ' + (KEYS.indexOf(c.sel) + 1) + ' to light it</em>') + (d.also ? line(...d.also) : '') + (c.mix.on ? line('P', 'Choose a power for each action') : line(c.own ? 'Moving' : 'V', c.own ? OWN[c.sel] : d.move)) + line('F', d.big + (dark && c.sel === 'scath' ? ' <em>(on)</em>' : rocks && c.sel === 'cloch' ? ' <em>(' + rocks + ' left)</em>' : ''))
      + '<div class="foot">Z weapon: ' + WEAPONS[this.at][1] + ' · N ' + (c.mix.page ? 'back to the start' : 'enemies back') + ' · G ' + (night ? 'day' : 'night') + '<br>B endless magicka: ' + (c.free ? '<em>on</em>' : 'off') + '<br>L movement: ' + (c.mix.page ? (c.mix.on ? '<em>a power for each action</em>' : 'the lit school changes everything') + '<br>Hold 1 to 6: every action to that school' : c.own ? 'the lit school changes sprint, jump and dodge' : '<em>sprint, jump and glide all at once</em>, V for the rest') + '</div>';
  },
};
