// One place for words (Session 4096; Michael, 29 Dec 2026, of the first day out: "the chat that pops up is mixed between popups that overlap with 'Press E to let go of the wheel' and random callouts by the
// crew at the bottom right"). Whatever somebody says to you that you are not stopped to hear is one box, in the middle at the foot of the screen, with their name first; and the lesson is in the same box.
// One at a time, by the table below. What says a thing calls `G.emit('note', 'Name: “…”', 'said')`, as it always did (`said`, world/crew-ashore.js), and `ui/hud.js` hands it here; the lesson is `G.words.teach`.
//   WHERE       the box, and what else stands at the foot of the screen, are in one column (`.foot`, ui/hud.css), one over another, so that no two of them can overlap whatever is in them: the words, the
//               boss's bar and her hull's, the prompt, and the line that says her sails and the wind. Notices keep to the left of it (`.hud.helm`), and *Let go of the wheel* goes to the corner on the right
//               once it has been read. What raiders and the crew shout in a fight is Session 4068's (ui/shout.js), high on the screen, and while it stands nothing is said here.
import { G } from '../game/ctx.js';
import { Input } from '../core/input.js';
import { Talk } from '../game/quests.js';
import { Shouts } from './shout.js';

/* who may speak, the first over the rest. `wait`: the seconds a line will wait for its turn before it is stale and is never said. `cuts`: it does not wait for the one that stands */
export const WEIGHT = {
  peril: { n: 4, wait: 5, cuts: true },   /* leave the ship */
  lesson: { n: 3 },                       /* the first day out: it stands until it is done, and gives way to nothing but the first */
  word: { n: 2, wait: 25 },               /* somebody with something for you to do, or to answer you: on Gervase's round, on the sand, before the raid */
  call: { n: 1, wait: 6 },                /* what the lookout sees. Stale in a moment: the thing has gone by */
};
const sinks = () => !!(G.hull && G.hull.sink && G.hull.sink.going), kindOf = (who) => (sinks() ? 'peril' : who === 'Sera' && G.crew && G.crew.hers('sera') ? 'call' : 'word');
const READ = 4 /* s the prompt at the wheel stays in the middle */, LET = 'Let go of the wheel';

export const Words = {
  WEIGHT, list: [], now: null, left: 0, held: 0, gap: 0, lesson: null, el: null, foot: null, helmT: 0, home: null,
  /* a line that came as a note: “Name: “…””; true if it is taken */
  heard(text) { const m = /^([^:“]{1,24}): “([\s\S]*)”$/.exec(text); if (!m) return false; this.say(m[1], m[2]); return true; },
  say(who, words, kind = kindOf(who)) { this.list.push({ who, words, kind, at: G.t }); },
  /* the lesson's line, or nothing: { who, say, key } */
  teach(l) { this.lesson = l || null; },
  clear() { this.list.length = 0; this.now = null; this.left = 0; },
  make() {
    const h = G.hud.root, f = this.foot = document.createElement('div'); f.className = 'foot'; h.appendChild(f); const e = this.el = document.createElement('div'); e.className = 'words'; e.innerHTML = '<b></b><p></p><i></i>'; f.appendChild(e);
    /* the prompt lives in the column for good: with nothing else in it, it stands where it always stood */
    f.appendChild(G.hud.prompt); G.on('shout', (a, b, c, secs) => { this.held = Math.max(this.held, (secs || 0) + 0.4); });
  },
  /* the next to speak: by weight, and then by who came first. The stale are let go */
  next() { this.list = this.list.filter((q) => G.t - q.at < WEIGHT[q.kind].wait && G.t >= q.at); const taught = !!(G.lesson && G.lesson.stands()); let b = null; for (const q of this.list) if (!(taught && q.kind === 'call') /* (between two lines of the lesson too, the lookout is quiet) */ && (!b || WEIGHT[q.kind].n > WEIGHT[b.kind].n)) b = q; return b; },
  draw(q) {
    const on = !!q, L = q && q.key !== undefined, sig = q ? q.who + q.words + (q.key || '') + (L ? Input.pad : '') : ''; if (sig !== this.sig) { this.sig = sig; this.el.classList.toggle('on', on); this.el.classList.toggle('lesson', !!L);
      if (q) { this.el.children[0].textContent = q.who; this.el.children[1].innerHTML = ''; this.el.children[1].append('“' + q.words + '”'); this.el.children[2].innerHTML = L ? (q.key ? `<u>${q.key}</u>${q.does || ''}` : '') + `<s>${Input.pad ? 'R3' : 'Tab'} skips the lesson</s>` : ''; } }
  },
  /* `dt`, the game's own: a line does not go by while the game is held */
  update(dt) {
    if (!G.hud || !G.hud.root) return; if (!this.el) this.make(); if (this.w !== G.S?.w) { this.w = G.S?.w; this.clear(); this.lesson = null; }
    const s = G.sail, helm = !!(s && s.on && s.helm), quiet = !!Talk.id || G.cinematic || (G.player && G.player.dead);
    if (Shouts.on) this.held = Math.max(this.held, 0.4); else if (this.held > 0) this.held -= dt; if (this.gap > 0) this.gap -= dt;
    const cut = this.next(); if (this.now && cut && WEIGHT[cut.kind].cuts && !WEIGHT[this.now.kind].cuts) this.now = null;
    if (this.now && (this.left -= dt) <= 0) { this.now = null; this.gap = 0.4; }
    const hush = quiet || (this.held > 0 && !(cut && cut.kind === 'peril'));
    if (!this.now && !hush && this.gap <= 0 && cut && (!this.lesson || WEIGHT[cut.kind].n > WEIGHT.lesson.n)) { this.list.splice(this.list.indexOf(cut), 1); this.now = cut; this.left = 2.4 + cut.words.length * 0.05; G.emit('words', cut.who, cut.words, cut.kind); }
    this.draw(quiet ? null : this.now && !(this.held > 0 && this.now.kind !== 'peril') ? this.now : !hush && this.lesson ? { who: this.lesson.who, words: this.lesson.say, key: this.lesson.key || '', does: this.lesson.does } : null);
    /* the foot of the screen: what else is there goes into the column while she is steered, and *Let go of the wheel* to its corner */
    this.helmT = helm ? this.helmT + dt : 0; const H = G.hud.root.classList; H.toggle('helm', helm); const pr = G.prompt && G.prompt.label === LET; H.toggle('steady', helm && this.helmT > READ && (!!pr || !G.prompt));
    const f = this.foot; for (const e of [G.hud.boss, G.hull && G.hull.meter, s && s.bar]) if (e) { if (e === G.hud.boss) { if (helm && e.parentNode !== f) { this.home = e.nextSibling; f.insertBefore(e, G.hud.prompt); } else if (!helm && e.parentNode === f) G.hud.root.insertBefore(e, this.home && this.home.parentNode === G.hud.root ? this.home : null); }
      else if (e.parentNode !== f) { e.style.cssText = ''; if (e === s.bar) f.appendChild(e); else f.insertBefore(e, G.hud.prompt); } }
  },
};
G.words = Words;
G.actors.push({ id: 'ui:words', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update: (dt) => { if (G.started) Words.update(dt); } });
