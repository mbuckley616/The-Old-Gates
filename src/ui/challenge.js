// The page of the challenge (backlog 3.8; Session 3598; game/challenge.js): five names, each with what it does to a blow in
// plain words, the one in force marked. Opened from the pause, at any time. The arrows move the light, Enter or a click
// chooses, Esc goes back. It takes hold with the next blow, and it is kept with the world.
import { say } from '../game/ctx.js';
import { S } from '../game/state.js';
import { CHALLENGE, setChallenge, stepOf } from '../game/challenge.js';

const times = (k) => '×' + String(k).replace('.', '·');
export function challengeLeaf(h, back) {
  const add = (p, ...kids) => { for (const k of kids) if (k) p.appendChild(k); return p; };
  const el = add(h('div', 'pn-view pn-sheet pn-challenge'), h('div', 'pn-paper')), list = h('div', 'pn-chlist'), orn = add(h('div', 'pn-orn'), h('span', null, '✦')), out = h('button', 'pn-btn', 'Back');
  out.type = 'button'; out.addEventListener('click', () => back()); let lit = 0;
  const take = (i) => { lit = i; if (setChallenge(i)) say('ui_open'); else say('ui_tick'); draw(); };
  const rows = CHALLENGE.map((c, i) => {
    const b = h('button', 'pn-chrow'); b.type = 'button'; b.dataset.id = c.id;
    add(b, h('span', 'pn-chmk', '❦'), h('b', null, c.name), h('span', 'pn-chline', c.line), h('span', 'pn-chnum', 'you ' + times(c.yours)), h('span', 'pn-chnum', 'they ' + times(c.theirs)));
    b.addEventListener('mouseenter', () => { lit = i; draw(); }); b.addEventListener('click', () => take(i)); add(list, b); return b;
  });
  add(el, h('div', 'pn-h pn-c', 'Challenge'), h('p', 'pn-chsub', 'How hard blows land. Change it whenever you like.'), orn, list,
    h('p', 'pn-chfoot', 'Only damage changes. Enemies, loot and gold stay the same. It is kept with this character’s world.'), add(h('div', 'pn-sheetfoot'), out));
  function draw() { const on = stepOf(S.w); rows.forEach((b, i) => { b.classList.toggle('is-set', i === on); b.classList.toggle('is-on', i === lit); }); out.classList.toggle('pn-hot', lit === rows.length); }
  return {
    el, draw,
    show() { lit = stepOf(S.w); draw(); },
    key(e) {
      if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { const to = Math.min(rows.length, Math.max(0, lit + (e.code === 'ArrowDown' ? 1 : -1))); if (to !== lit) { lit = to; say('ui_tick'); draw(); } return true; }
      if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) { if (lit === rows.length) back(); else take(lit); return true; }
      return false;
    },
  };
}
