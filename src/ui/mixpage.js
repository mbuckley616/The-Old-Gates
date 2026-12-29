// The page where a school is chosen for each action, and the four marks under the bars that show the choice (Session 3682;
// game/mixed.js has the rules). On the schools' test link `schools-mix` alone. One leaf of parchment over a game that goes
// on: actions down the side, schools across, and a cell with nothing in it says why. It opens on P or at the slab, and shuts
// on P or Esc, or if you are hit. The mouse presses a cell; the arrows move and Enter chooses; so do a pad's cross and A.
// In the game itself it shows what has been earned and nothing else (game/earned.js; Session 3809): a column for each school
// something is had of, a row for each action something is had for. It is made again whenever that changes. Under them is a row for each
// spell a great gate gave (game/gatecast.js; Session 3933): what it does at your Arcana, what the next step brings, and which is on F.
// One who has spells and no such move has those rows alone.
// Every word is a plain draft for a test.
import { G, say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { Input } from '../core/input.js';
import { ACTIONS, HAS, SETS } from '../game/mixed.js';
import { hasMove } from '../game/earned.js';

const NAME = { tine: 'Fire', uisce: 'Water', cloch: 'Stone', gaoth: 'Wind', scath: 'Shadow', solas: 'Light' }, IDS = Object.keys(NAME), COLS = [null, ...IDS];
const INK = { tine: '#b8481c', uisce: '#2c6a96', cloch: '#76603c', gaoth: '#5d7a74', scath: '#5b3f86', solas: '#a67a14' }, LIGHT = { tine: '#f0884a', uisce: '#82c4ea', cloch: '#cbb184', gaoth: '#c4dcd6', scath: '#b395e2', solas: '#f0d27c' };
const ROW = { sprint: ['Sprint', 'Shift', 'L3'], jump: ['Jump', 'Space', 'A'], dodge: ['Dodge', 'Q', 'B'], air: ['In the air', 'Space', 'A'], guard: ['Guard', 'Right mouse', 'LB'], rise: ['Guard and jump', 'Right mouse, Space', 'LB, A'], blow: ['Strong blow', 'Left mouse, held', 'RB, held'] };
/* what each is: its name, and what it does with what it costs */
const WHAT = {
  sprint: { uisce: ['Skate', 'Hold sprint. Ice under your feet, over water and down slopes. 3 magicka a second, 5 on water.'], cloch: ['Charge', 'Hold sprint. You knock enemies flying. 5 magicka a second, 3 an enemy.'], gaoth: ['Wind’s run', 'Hold sprint. More than twice as fast. 8 magicka a second.'] },
  jump: { uisce: ['Spout', 'Hold jump. Water carries you up, nine metres at most, out of the bay too. 13 magicka a second.'], cloch: ['Great leap', 'Hold jump, then let go. A metre up for each magicka, 80 at most.'], scath: ['Left behind', 'Hold jump. You go up unseen, and your double stays: enemies go for it. 20 magicka by day, 8 in the dark, where you stay hidden longer.'], solas: ['Daybreak', 'Hold jump. Light goes off under your feet: everyone near is blinded, and the undead are burnt and thrown. 20 magicka.'] },
  dodge: { tine: ['Burst', 'Dodge. Thrown eight metres, burning what you pass. In the air too, once a jump. 14 magicka.'], uisce: ['Turn to water', 'Dodge. You stay where you are, and for half a second blows go through you. Whoever struck is chilled. A fall that ends in it does no harm. 9 magicka.'], gaoth: ['Blown apart', 'Dodge. The wind throws you one way and enemies behind you the other. In the air too, once a jump. 14 magicka.'], scath: ['Step', 'Dodge. Twelve metres through the dark, behind an enemy if one is near. 20 magicka by day, 8 in the dark.'] },
  guard: { cloch: ['Wall', 'A tap of guard is still the parry. Hold it, and stone comes up before you and stops what a shield would not. Strike from behind it, and it goes at them. 4 magicka a blow, 10 to throw it.'] },
  rise: { cloch: ['Pillar', 'Hold guard and press jump. A pillar comes up under your feet, four and a half metres, and stands for a quarter of a minute. 14 magicka.'] },
  blow: { cloch: ['Crack', 'A strong blow opens the ground before you, nine metres on, and throws whoever stands along it. 10 magicka.'] },
  air: { tine: ['Flight', 'Hold jump in the air. Fly where you look. 25 magicka a second, more going up.'], gaoth: ['Glide', 'Hold jump in the air. Sink slowly and go far. 4.5 magicka a second.'], solas: ['Pane', 'Press jump in the air. A pane of light to stand on for four seconds. 15 magicka.'] },
};
/* and why a cell is empty */
const WHY = {
  sprint: { tine: 'It flies', scath: 'It steps', solas: 'Not made' }, jump: { tine: 'It flies', gaoth: 'It glides' },
  dodge: { cloch: 'It stands firm', solas: 'Not made' }, air: { uisce: 'Not made', cloch: 'Too heavy', scath: 'Not made' },
  ...Object.fromEntries(['guard', 'rise', 'blow'].map((a) => [a, { tine: 'Not made', uisce: 'Not made', gaoth: 'Not made', scath: 'Not made', solas: 'Not made' }])),
};
const PLAIN = { sprint: 'An ordinary sprint.', jump: 'An ordinary jump.', dodge: 'An ordinary roll.', air: 'Nothing: you fall as anybody does.', guard: 'An ordinary guard.', rise: 'An ordinary jump.', blow: 'An ordinary strong blow.' };
const D = { tine: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z', uisce: 'M12 2.5C15 8 18.5 11 18.5 15a6.5 6.5 0 0 1-13 0C5.5 11 9 8 12 2.5zM8.6 15.2c0 2 1.4 3.4 3.2 3.4', cloch: 'M4 18l2.5-9L12 5l6 3.5L20.5 18zM6.5 9l6 3.5L18 8.5M12.5 12.5l-1 5.5', gaoth: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2.2 2.2 0 1 1-2 3', scath: 'M16.5 3.5A9 9 0 1 0 20.5 16 7.5 7.5 0 0 1 16.5 3.5z', solas: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1', none: 'M7 12h10' };
const icon = (id) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + D[id || 'none'] + '"/></svg>';
const CSS = `.mx{position:absolute;inset:0;z-index:55;display:none;align-items:center;justify-content:center;background:rgba(8,5,2,.42);font:clamp(12px,2.1vh,16.5px)/1.3 var(--body);color:var(--ink);cursor:default;text-align:left}.mx.on{display:flex;pointer-events:auto}
.mx-leaf{box-sizing:border-box;width:min(64em,95vw);max-height:95vh;overflow:auto;padding:1.3em 1.6em 1.1em;border-radius:3px;background:radial-gradient(ellipse at 50% 40%,rgba(255,250,230,.34) 0,transparent 55%),radial-gradient(ellipse at 50% 50%,transparent 58%,rgba(110,60,15,.22) 92%,rgba(80,40,8,.4) 100%),linear-gradient(170deg,var(--paper-hi),var(--paper) 55%,var(--paper-lo));box-shadow:0 0 0 1px rgba(60,36,12,.55),0 14px 30px rgba(0,0,0,.6),inset 0 0 22px rgba(110,60,15,.25)}
.mx h1{font:400 1.75em/1.1 var(--display);color:var(--rubric);letter-spacing:.02em}.mx-sub{font:italic 1.05em/1.3 var(--fell);color:var(--ink-soft);margin:.2em 0 .7em}
.mx button{all:unset;box-sizing:border-box;cursor:pointer}
.mx-sets{display:flex;flex-wrap:wrap;gap:.5em;align-items:center;margin-bottom:.8em}.mx-sets span{font:.92em var(--display);letter-spacing:.08em;color:var(--ink-soft);margin-right:.2em}.mx-sets button{font:1.02em/1 var(--display);padding:.5em .9em .55em;border:1.5px solid var(--ink-soft);border-radius:2px;background:rgba(120,80,30,.08)}.mx-sets button:hover,.mx-sets button.is{color:var(--rubric);border-color:var(--rubric);background:rgba(122,31,16,.1)}
.mx-grid{display:grid;grid-template-columns:7.2em repeat(7,minmax(0,1fr));gap:4px;border-top:1px solid rgba(90,65,40,.6);padding-top:.5em}
.mx-h{text-align:center;font:1.05em/1.1 var(--display);padding-bottom:.25em}.mx-h svg,.mx-c svg{display:block;width:1.7em;height:1.7em;margin:0 auto .1em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.mx-r{align-self:center;font:1.2em/1.1 var(--display)}.mx-r small{display:block;font:.74em var(--body);color:var(--ink-soft)}
.mx .mx-c{min-height:4.3em;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:1.5px solid rgba(90,65,40,.42);border-radius:3px;font:1em/1.1 var(--fell);padding:.25em .2em;background:rgba(255,248,225,.24)}
.mx .mx-c.no{cursor:default;border-color:transparent;background:rgba(90,65,40,.07);font:italic .86em/1.15 var(--fell);color:var(--ink-faint)}
.mx .mx-c.is{color:#fff6dc;background:var(--c,#5a4128);border-color:#2e1c0c;box-shadow:inset 0 0 0 2px rgba(255,240,200,.35)}
.mx .mx-c.at{outline:2px solid var(--rubric);outline-offset:1px}
.mx-what{min-height:2.9em;margin-top:.7em;padding-top:.45em;border-top:1px solid rgba(90,65,40,.35);font-size:1.06em}.mx-what b{font:400 1.1em var(--display);color:var(--rubric);margin-right:.5em}
.mx-foot{margin-top:.7em;font:italic .92em/1.3 var(--fell);color:var(--ink-soft)}
.mxm{display:none;gap:7px;margin-top:5px}.mxm.on{display:flex}.mxm div{width:46px;text-align:center;font:12px/1.1 var(--body);color:#d8cfb8;text-shadow:0 1px 2px #000,0 0 3px #000}
.mxm i{display:block;width:32px;height:32px;margin:0 auto 2px;padding:5px;box-sizing:border-box;border-radius:50%;border:1.5px solid currentColor;background:rgba(14,10,7,.78);color:var(--c)}.mxm svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.mxm div.use i{background:var(--c);color:#17100a;box-shadow:0 0 9px var(--c)}`;
const SPELLS_CSS = `.mx-s{margin-top:.8em;padding-top:.55em;border-top:1px solid rgba(90,65,40,.6)}.mx-s:first-of-type{margin-top:0}.mx-s h2{font:400 1.2em/1.1 var(--display);margin-bottom:.4em}
.mx .mx-w{display:flex;gap:.9em;align-items:center;width:100%;padding:.55em .8em;margin-top:.4em;border:1.5px solid rgba(90,65,40,.42);border-radius:3px;background:rgba(255,248,225,.24);font:1em/1.32 var(--body)}
.mx .mx-w>svg{flex:none;width:2.1em;height:2.1em;fill:none;stroke:var(--c);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.mx-w b{font:400 1.2em var(--display);color:var(--c);margin-right:.5em}.mx-w i{font:italic 1em var(--fell);color:var(--ink-soft)}.mx-w p{margin:.12em 0 0}.mx-w p.nx{color:var(--ink-soft);font-style:italic}
.mx-w u{flex:none;margin-left:auto;min-width:3.6em;text-align:center;text-decoration:none;font:1.05em/1.15 var(--display);color:var(--ink-soft)}.mx .mx-w.is{border-color:var(--c);box-shadow:inset 0 0 0 1.5px var(--c);background:rgba(255,248,225,.5)}.mx .mx-w.is u{color:var(--c)}.mx .mx-w.at{outline:2px solid var(--rubric);outline-offset:1px}`;
const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

export const MixPage = {
  M: null, acts: ACTIONS, cols: COLS, kind: '', shown: false, at: [0, 1], hp: 0, seen: '', pad: '',
  name: (id) => NAME[id], numberOf: (id) => IDS.indexOf(id) + 1,
  init(M, ui) { this.M = M; this.ui = ui || document.body; addEventListener('keydown', (e) => this.key(e), true); },
  /* made the first time the link is opened, so an ordinary game has none of it */
  make() {
    const mine = this.M.earned, has = (id, a) => HAS[a].includes(id) && (!mine || hasMove(id, a)), none = !this.M.page, C = G.gatecast, sp = this.spells = (none || mine) && C ? C.had().map((q) => C.about(q)) : [], lore = S.c.skills.arcana[0], kind = none ? 'spells ' + Input.pad + JSON.stringify(sp) + lore : mine ? 'earned ' + JSON.stringify(sp) + lore + Input.pad + ACTIONS.map((a) => HAS[a].filter((id) => hasMove(id, a))).join('/') : 'all'; if (this.root && this.kind === kind) return; this.kind = kind;
    this.acts = none ? [] : mine ? ACTIONS.filter((a) => HAS[a].some((id) => has(id, a))) : ACTIONS; this.cols = none ? [null] : mine ? [null, ...IDS.filter((id) => ACTIONS.some((a) => has(id, a)))] : COLS;
    if (!this.styled) { this.styled = true; el('style', '', document.head).textContent = CSS + SPELLS_CSS; } if (this.root) this.root.remove(); const r = this.root = el('div', 'mx', this.ui), leaf = el('div', 'mx-leaf', r);
    el('h1', '', leaf, none ? 'Your spells' : mine ? 'Your powers' : 'A power for each action'); el('div', 'mx-sub', leaf, none ? 'What the great gates gave you. They grow with Arcana, which is ' + lore + '.' : mine ? 'Choose which one answers each action.' : 'Choose one school for each. The keys 1 to 6 still light your weapon, and change nothing here.');
    this.sets = []; if (!mine && !none) { const sets = el('div', 'mx-sets', leaf, '<span>Begin from</span>'); this.sets = SETS.map((s) => { const b = el('button', '', sets, s.name); b.type = 'button'; b.addEventListener('click', () => { this.M.take(s.set); say('equip'); this.draw(); }); return b; }); }
    const g = el('div', 'mx-grid', leaf); if (none) { g.style.display = 'none'; leaf.style.width = 'min(44em,95vw)'; } else if (mine) { g.style.gridTemplateColumns = '7.2em repeat(' + this.cols.length + ',minmax(6.6em,9em))'; leaf.style.width = 'min(' + Math.max(34, 11 + this.cols.length * 9) + 'em,95vw)'; } el('div', '', g); for (const id of this.cols) { const h = el('div', 'mx-h', g, icon(id) + (id ? NAME[id] : 'Plain')); if (id) h.style.color = INK[id]; }
    this.cells = this.acts.map((a, i) => { el('div', 'mx-r', g, ROW[a][0] + '<small>' + ROW[a][Input.pad ? 2 : 1] + '</small>'); return this.cols.map((id, j) => {
      const ok = !id || has(id, a), c = el(ok ? 'button' : 'div', 'mx-c' + (ok ? '' : ' no'), g, id ? (ok ? icon(id) + WHAT[a][id][0] : mine ? '' : WHY[a][id]) : 'Plain'); if (ok) c.type = 'button'; if (id) c.style.setProperty('--c', INK[id]);
      c.addEventListener('mouseenter', () => { this.at = [i, j]; this.draw(); }); c.addEventListener('click', () => { this.at = [i, j]; this.take(); }); return c; }); });
    this.what = el('div', 'mx-what', leaf); if (none) this.what.style.display = 'none';
    if (sp.length) { const q = el('div', 'mx-s', leaf); if (!none) el('h2', '', q, 'Your spells, which grow with Arcana (' + lore + ')'); this.casts = sp.map((o, n) => { const b = el('button', 'mx-w', q, icon(o.school) + '<div><b>' + o.name + '</b><p>' + [o.line, o.now].join(' ') + '</p><p>' + [o.way, ...o.got].join(' ') + '</p>' + (o.next ? '<p class="nx">At Arcana ' + o.next.at + ': ' + o.next.say + '</p>' : '') + '</div><u></u>'); b.type = 'button'; b.style.setProperty('--c', INK[o.school]); b.addEventListener('mouseenter', () => { this.at = [this.acts.length + n, 0]; this.draw(); }); b.addEventListener('click', () => { this.at = [this.acts.length + n, 0]; this.take(); }); return b; }); } else this.casts = [];
    el('div', 'mx-foot', leaf, none || mine ? 'Click, or the arrows and Enter. P or Esc to close.' : 'Click, or the arrows and Enter. P or Esc to go and try it.');
    if (this.mk) return;
    this.mk = el('div', 'mxm', (G.hud && G.hud.root && G.hud.root.querySelector('.vitals')) || document.querySelector('.vitals') || this.ui); this.mm = ACTIONS.map((a) => el('div', '', this.mk));
  },
  marks(on) { if (on) this.make(); if (this.mk) this.mk.classList.toggle('on', on); this.seen = ''; },
  open() {
    const p = G.player; const page = !!(this.M && this.M.page); if (this.shown || !this.M || (!page && !(G.gatecast && G.gatecast.had().length))) return; if (!G.control || G.paused || G.talking || G.panelOpen || p.dead) return; if (p.mode !== 'move' || !p.grounded) { G.emit('note', 'Stand on something first, then press P'); return; }
    this.make(); if (page) this.M.change(() => { this.M.on = true; }); this.shown = true; this.hp = p.hp; this.pad = 'wait'; this.root.classList.add('on'); G.control = false; G.mouseFree = true; Input.release(); p.block = false; p.target = null; this.at = page ? [0, Math.max(0, this.cols.indexOf(this.M.set[this.acts[0]]))] : [Math.max(0, this.spells.findIndex((q) => q.on)), 0]; say('ui_open'); this.draw();
  },
  close() { if (!this.shown) return; this.shown = false; this.root.classList.remove('on'); G.mouseFree = false; G.control = true; for (const a of ['attack', 'jump', 'dodge', 'interact']) Input.clear(a); say('ui_close'); Input.capture(); },
  take() { if (this.at[0] >= this.acts.length) { if (G.gatecast.pick(this.spells[this.at[0] - this.acts.length].id, true)) say('ui_tick'); this.draw(); return; } const [i, j] = this.at, a = this.acts[i], id = this.cols[j]; if (id && (!HAS[a].includes(id) || (this.M.earned && !hasMove(id, a)))) { say('deny'); return; } if ((this.M.set[a] || null) !== id) this.M.choose(a, id); say('ui_tick'); this.draw(); },
  move(di, dj) { const n = this.acts.length + this.casts.length; this.at = [(this.at[0] + di + n) % n, (this.at[1] + dj + this.cols.length) % this.cols.length]; say('ui_tick', null, 0.4); this.draw(); },
  key(e) {
    if (!this.shown || e.ctrlKey || e.metaKey || e.altKey || G.paused) return; const c = e.code; let used = true;
    if (c === 'ArrowDown' || c === 'KeyS') this.move(1, 0); else if (c === 'ArrowUp' || c === 'KeyW') this.move(-1, 0); else if (c === 'ArrowLeft' || c === 'KeyA') this.move(0, -1); else if (c === 'ArrowRight' || c === 'KeyD') this.move(0, 1);
    else if ((c === 'Enter' || c === 'NumpadEnter' || c === 'KeyE' || c === 'Space') && !e.repeat) this.take(); else if ((c === 'KeyP' || c === 'Escape' || c === 'Backspace') && !e.repeat) this.close(); else used = c !== 'F5' && c !== 'F12';
    if (used) { e.preventDefault(); e.stopPropagation(); }
  },
  draw() {
    this.casts.forEach((b, n) => { const id = this.spells[n].id, on = S.c.spell === id; b.classList.toggle('is', on); b.classList.toggle('at', this.at[0] === this.acts.length + n); b.lastChild.innerHTML = on ? 'on ' + (Input.pad ? 'LT' : 'F') : Input.pad ? 'A' : 'press ' + G.gatecast.number(id); });
    const M = this.M, [i, j] = this.at, a = this.acts[i], id = this.cols[j]; this.sets.forEach((b, k) => b.classList.toggle('is', M.same(M.set, SETS[k].set)));
    this.cells.forEach((r, x) => r.forEach((c, y) => { c.classList.toggle('is', (M.set[this.acts[x]] || null) === this.cols[y]); c.classList.toggle('at', x === i && y === j); })); if (!a) return;
    const w = id && (!M.earned || hasMove(id, a)) && WHAT[a][id]; this.what.innerHTML = '<b>' + (id ? (w ? w[0] : NAME[id] + ', ' + ROW[a][0].toLowerCase()) : 'Plain') + '</b>' + (id ? (w ? w[1] : M.earned ? 'You have nothing here.' : 'Nothing here yet. ' + WHY[a][id] + '.') : PLAIN[a]);
  },
  update() {
    const M = this.M, p = G.player;
    if (this.shown) {
      if (p.dead || p.hp < this.hp - 0.5 || G.paused || G.talking) this.close(); else { G.control = false; const d = Input.navY > 0 ? 'd' : Input.navY < 0 ? 'u' : Input.navX > 0 ? 'r' : Input.navX < 0 ? 'l' : ''; if (this.pad === 'wait') { if (!d && !Input.down('interact')) this.pad = ''; } else { if (d !== this.pad) { this.pad = d; if (d) this.move(d === 'd' ? 1 : d === 'u' ? -1 : 0, d === 'r' ? 1 : d === 'l' ? -1 : 0); } if (Input.navTake) this.take(); else if (Input.navBack) this.close(); } }
    }
    if (!M.page) return; const now = ACTIONS.map((a) => { const id = M.S.way(a); return (id && HAS[a].includes(id) ? id : '') + (M.using(a) ? '*' : ''); }), key = now.join(); if (key === this.seen) return; this.seen = key;
    now.forEach((k, i) => { const use = k.endsWith('*'), id = use ? k.slice(0, -1) : k, m = this.mm[i]; m.style.display = id || !M.earned ? '' : 'none'; m.className = use && id ? 'use' : ''; m.style.setProperty('--c', id ? LIGHT[id] : '#8f866f'); m.innerHTML = '<i>' + icon(id) + '</i>' + (i === 3 ? 'In air' : ROW[ACTIONS[i]][0]); });
  },
};
