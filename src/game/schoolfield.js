// The practice field for the schools' powers, and the panel that says what is on which key (Session 3595): there on the
// powers' own test links and nowhere else. Its foes come back when they are called, magicka can be made endless, and the
// weapon in the hand is changed with a key, so that every power can be tried with every weapon in a minute. Every word
// here is a plain draft for a test and is not for the game.
import { G, say } from './ctx.js';
import { S, equip } from './state.js';
import { spawnFoes } from '../actors/foes.js';

/* level grass on the vale's south shore: nothing stands on it for thirty metres round, and the bay is sixty metres north */
export const FIELD_AT = [600, 604, 0], HILL_AT = [2, 522, -0.79];
const WEAPONS = [['iron_sword', 'Sword'], ['iron_greatsword', 'Greatsword'], ['iron_dagger', 'Dagger'], ['hunting_bow', 'Bow'], ['old_staff', 'Staff'], ['old_wand', 'Wand']];
const NAME = { tine: 'Fire', uisce: 'Water', cloch: 'Stone', gaoth: 'Wind', scath: 'Shadow', solas: 'Light' }, KEYS = Object.keys(NAME);
/* what each does with each kind of weapon, how it moves you, and its big act */
const DOES = {
  tine: { blade: 'Every swing throws a lash of flame', bow: 'Arrows burst into flame', staff: 'Held cast leaves the ground burning', wand: 'Held bolt leaps to a second enemy', move: 'In the air, hold: fly where you look', big: 'Hold to aim, let go: crash there as fire' },
  uisce: { blade: 'Blows chill, then freeze. A heavy blow shatters', bow: 'Arrows chill. A full draw shatters', staff: 'Held cast chills a group', wand: 'Held bolt chills hard, and shatters', move: 'Ice underfoot, on and off: skate, cross water', big: 'A wave that sweeps enemies away' },
  cloch: { blade: 'Blows go through a guard. A heavy blow breaks a shield', bow: 'A full draw goes through a shield', staff: 'Held cast staggers a group', wand: 'Held bolt breaks a shield', move: 'No key: hold jump, let go, for the great jump', big: 'Everything near is forced to its knees' },
  gaoth: { blade: 'Heavy blows throw enemies', bow: 'A full draw throws an enemy', staff: 'Held cast scatters a group', wand: 'Held bolt throws one far', move: 'No key: hold sprint to run on the wind', big: 'Hold to aim, let go: a whirlwind there' },
  scath: { blade: 'Every blow lands again a moment later', bow: 'A second arrow follows', staff: 'A second burst follows', wand: 'A second bolt follows', move: 'Step through the dark, behind an enemy if one is near', big: 'Darkness: enemies lose you' },
  solas: { blade: 'A perfect parry blinds those near', bow: 'A shot that catches an enemy striking blinds it', staff: 'A burst that catches an enemy striking blinds it', wand: 'A bolt that catches an enemy striking blinds it', move: 'In the air: a pane of light to stand on', big: 'A dome that stops blows and arrows' },
};
const CSS = `.schools{position:absolute;right:22px;bottom:22px;width:318px;padding:11px 13px 10px;background:rgba(14,10,7,.8);border:1px solid var(--bronze-lo);border-radius:4px;color:#d8cfb8;font:14px/1.38 var(--body);pointer-events:none;display:none}.schools.on{display:block}
.schools .row{display:flex;gap:4px;margin-bottom:8px}.schools .row b{flex:1;text-align:center;font-weight:400;font-size:12.5px;padding:3px 0 4px;border:1px solid #3a2f22;border-radius:3px;color:#9d937c;white-space:nowrap}.schools .row b u{display:block;text-decoration:none;font-size:11px;color:#7d745f}
.schools .row b.sel{border-color:#b08d4c;color:#f2e7c8}.schools .row b.lit{background:#5a4420;color:#fff3cf}
.schools p{margin:0 0 3px;display:flex;gap:8px}.schools p i{flex:0 0 54px;font-style:normal;color:#c8a765}.schools p em{font-style:normal;color:#e98e5c}.schools .foot{margin-top:7px;padding-top:6px;border-top:1px solid #3a2f22;font-size:12.5px;color:#a89e86}`;

export const Field = {
  at: 0, seen: '',
  init(schools, ui) {
    this.S = schools; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    const e = this.e = document.createElement('div'); e.className = 'schools'; (document.querySelector('.hud') || ui || document.body).appendChild(e);
  },
  show(on) { this.e.classList.toggle('on', on); this.seen = ''; },
  begin() { const b = S.c.schoolsBegin || {}; this.at = Math.max(0, WEAPONS.findIndex((w) => w[0] === S.c.equip.weapon)); if (b.school) this.S.pick(b.school); },
  /* the foes of the field: outlaws with a shield and a bow among them ahead, wolves to the left, the bear far off to the right.
     None is roused by you where you start, and none leaves its thing behind for good */
  rows() {
    const at = (id, kind, x, z, o) => ({ id: 'schools:' + id, kind, x, z, yaw: Math.PI, ...o });
    return [at('shield', 'bandit', 599, 571, { shield: true, weapon: 'sword' }), at('a', 'bandit', 603.5, 570), at('b', 'bandit', 596, 567.5), at('c', 'bandit', 607, 566), at('bow', 'archer', 601, 562),
      at('w0', 'wolf', 566, 601), at('w1', 'wolf', 563, 606), at('w2', 'wolf', 560, 599), at('w3', 'wolf', 566, 609),
      at('bear', 'bear', 636, 584)];
  },
  keys(I) {
    const p = G.player, c = this.S;
    if (I.pressed('tryWeapon') && (p.mode === 'move' || p.mode === 'attack') && !p.icy) { p.act = null; if (p.mode === 'attack') p.mode = 'move'; this.at = (this.at + 1) % WEAPONS.length; equip(WEAPONS[this.at][0]); p.armed = true; p.combatT = G.t; }
    if (I.pressed('tryMagicka')) { c.free = !c.free; say('ui_tick'); }
    if (I.pressed('tryFoes')) { c.clear(); spawnFoes(); p.hp = p.hpMax; p.mp = p.mpMax; p.stam = p.stamMax; p.flasks = p.flaskMax; say('ui_tick'); G.emit('note', 'Enemies back, health and magicka full'); }
    if (I.pressed('tryHour')) { const h = G.sky.hour > 6 && G.sky.hour < 19 ? 22.5 : 10.5; G.sky.hour = h; S.w.hour = h; say('ui_tick'); }
  },
  update(c, real) {
    const hand = G.player.hand.name, kind = hand === 'bow' || hand === 'staff' || hand === 'wand' ? hand : 'blade', d = DOES[c.sel], w = Math.ceil(c.waits()), night = !(G.sky.hour > 6 && G.sky.hour < 19);
    const key = [c.sel, c.lit, kind, this.at, w, c.free, night].join(); if (key === this.seen) return; this.seen = key;
    const line = (k, t) => '<p><i>' + k + '</i><span>' + t + '</span></p>';
    this.e.innerHTML = '<div class="row">' + KEYS.map((k, i) => '<b class="' + (k === c.sel ? 'sel ' : '') + (k === c.lit ? 'lit' : '') + '"><u>' + (i + 1) + '</u>' + NAME[k] + '</b>').join('') + '</div>'
      + line('Weapon', c.lit ? d[kind] : '<em>Out. Press ' + (KEYS.indexOf(c.sel) + 1) + ' to light it</em>') + line('V', d.move) + line('F', d.big + (w ? ' <em>(' + w + ' s)</em>' : ''))
      + '<div class="foot">Z weapon: ' + WEAPONS[this.at][1] + ' · N enemies back · G ' + (night ? 'day' : 'night') + '<br>B endless magicka: ' + (c.free ? '<em>on</em>, and no wait on F' : 'off') + '</div>';
  },
};
