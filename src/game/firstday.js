// The first day out (Session 4055; Michael, 29 Dec 2026: "A quick ship tutorial after recruiting all of your crew members wouldn't be a terrible idea"). When the third of them has said yes, the next
// time you take the wheel each of the three tells you what is theirs, a line at a time at the foot of the screen (`G.hud.teach`, as the crypt's hints are: game/tutor.js), on the way out of the harbour
// and for about three minutes. A line goes as soon as you have done what it asks; one that you leave undone goes by itself after a while; and one press (`lock`: Tab, or the right stick) ends all of it
// for good. How she is steered is not here: Gervase's round of the floats has taught that (game/crew.js), and it is not taught twice.
//   what is kept: the world's flag `crew:lesson`, 1 and up while there is something left to tell (one more than the line it is at), and nothing once it is over. A world whose crew was whole before this
//   session never has it, and is never taught.
//   a row of LINES: who says it, `key` and `pad` it names, what is `say`d, `when` it may be shown (it waits, and nothing is shown, until then), what makes it `done`, and `most`, the seconds it stays at
//   the most. `skip` leaves it out of a world where it is not so. The words are drafts, and his to change
import { G } from './ctx.js';
import { S, flag, setFlag } from './state.js';
import { Input } from '../core/input.js';
import { Talk } from './quests.js';
import { CREW, hers, onDeck } from './crew.js';
import { Gangway } from '../world/gangway.js';

const KEY = 'crew:lesson', GAP = 1.6, seen = { map: false, called: null, below: false };
const s = () => G.sail, out = () => s().set > 0 && !Gangway.tied, clear = () => G.zone === 'sea' || Math.hypot(s().x - 613, s().z - 755) > 150, holed = () => !!(G.hull && G.hull.has);
export const LINES = [
  { id: 'cast', who: 'gervase', key: 'W', pad: 'LS', say: 'One sail, to begin with. She’ll cast off by herself.', when: () => s().helm, done: out, most: 90 },
  { id: 'full', who: 'gervase', key: 'W', pad: 'LS', say: 'You’re clear of the stone. Give her the other sail.', when: () => s().helm && clear(), done: () => s().set === 2, most: 30 },
  { id: 'wind', who: 'gervase', key: '', pad: '', say: 'It says down there where the wind is. Put it behind you and she runs.', when: () => s().helm && clear(), done: () => s().fair() > 0.5, least: 4, most: 22 },
  { id: 'chart', who: 'sera', key: 'M', pad: 'View', say: 'Look at the chart. Whatever you find out here gets drawn on it.', when: () => clear(), done: () => seen.map, most: 40 },
  { id: 'ahead', who: 'sera', key: '', pad: '', say: 'I’ll be in the bow. When I call something, look where I say. I’ll see it first.', when: () => G.zone === 'sea', done: () => false, most: 9 },
  { id: 'wheel', who: 'gervase', key: 'E', pad: 'X', say: 'Let go of the wheel. She’ll go on as you’ve set her, and you can walk about.', when: () => G.zone === 'sea' && s().helm, done: () => !s().helm, most: 40 },
  { id: 'hull', who: 'gervase', key: '', pad: '', say: 'If she’s holed, there are boards below. I’ll take one hole. You take the other.', skip: () => !holed(), when: () => G.zone === 'sea', done: () => false, most: 9 },
  { id: 'supper', who: 'idir', key: '', pad: '', say: 'Supper is at seven, below, by the bunks. The chair at the end is yours.', when: () => G.zone === 'sea', done: () => false, most: 9 },
  /* the last waits, with nothing on the screen, for the first quay she is brought to */
  { id: 'tie', who: 'gervase', key: 'S', pad: 'LS', say: 'Take her sails in, and let her come to the quay. Then tie her up.', when: () => s().helm && near(), done: () => !!Gangway.tied, most: 90 },
];
const NAME = { gervase: 'Gervase', sera: 'Sera', idir: 'Idir' };
function near() { const q = Gangway.near(s()); return !!q && q.d < 110; }

export const Lesson = {
  LINES, line: null, t: 0, gap: 0, w: null,
  get at() { return (Number(flag(KEY)) || 0) - 1; },
  /* the third has said yes */
  owe() { if (CREW.every(hers) && !flag(KEY)) setFlag(KEY, 1); },
  over() { setFlag(KEY, false); this.show(null); G.emit('save'); },
  next() { let n = this.at + 1; while (LINES[n] && LINES[n].skip && LINES[n].skip()) n++; this.show(null); this.gap = GAP; this.t = 0; if (LINES[n]) setFlag(KEY, n + 1); else this.over(); },
  /* Gervase stands by the wheel until the last thing of his that is told out there (world/crew-mends.js) */
  stands() { const n = this.at; return n >= 0 && n < LINES.findIndex((l) => l.id === 'supper') && !!s() && s().on && (s().helm || out()); },
  show(l) {
    if (!l) { if (this.line) { this.line = null; G.hud.teach(''); G.hud.tutor.classList.remove('above'); } return; } this.line = l.id; G.hud.tutor.classList.add('above'); /* (over the line that says her sails and the wind) */ const key = Input.pad ? l.pad : l.key;
    G.hud.teach((key ? '<b>' + key + '</b>' : '') + NAME[l.who] + ': “' + l.say + '”<i>' + (Input.pad ? 'R3' : 'Tab') + ' skips all of this</i>');
  },
  update(dt) {
    if (this.w !== S.w) { this.w = S.w; this.t = 0; this.gap = GAP; seen.map = false; } if (this.at < 0) { this.show(null); return; }
    const q = s(), l = LINES[this.at], p = G.player; if (!l) { this.over(); return; }
    const free = q && q.on && q.ship && (q.helm || onDeck()) && G.control && !G.cinematic && !p.dead && !Talk.id && !(G.raid && G.raid.on) && !(G.quayraid && G.quayraid.on) && !(G.hull && G.hull.sink.down) && !G.fogHeld && !G.tradeHeld;
    if (!free) { this.show(null); return; } if (this.line && Input.pressed('lock')) { Input.clear('lock'); this.over(); return; }
    if (this.gap > 0) { this.gap -= dt; return; }
    if (!this.line && !l.when()) return;
    if (!this.line) { this.t = 0; seen.map = false; } this.show(l); this.t += dt; if ((this.t > (l.least || 1.2) && l.done()) || this.t > l.most) this.next();
  },
};
G.on('panel', (name) => { if (name === 'map') seen.map = true; });
G.on('crew', () => Lesson.owe());
G.actors.push({ id: 'crew:lesson', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: (dt) => { if (G.started && S.w) Lesson.update(dt); } });
G.lesson = Lesson;
