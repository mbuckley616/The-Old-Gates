// What is called out to somebody, across water or over a fight (Session 4068). The small notes at the lower left are for what you may miss: a warning said there was missed (Michael, 29 Dec 2026:
// "The raiders did not greet mildred, they just attacked"; it had been a note, the third of four in one second and a half). This is one line in the upper middle of the screen, by itself, and
// over it who calls and to whom. One at a time, the rest waiting; and the clock is the game's, so a line does not go by while the game is held.
//   shout(from, to, words, secs)     `to` may be left out; `you` is you
import { G } from '../game/ctx.js';
const Q = []; let e = null, by = null, says = null, left = 0, gap = 0;
export function shout(from, to, words, secs = 3.4 + words.length * 0.022) { Q.push([from, to, words, secs]); }
export const Shouts = {
  get on() { return left > 0 || Q.length > 0; }, get now() { return left > 0 ? says.textContent : ''; },
  clear() { Q.length = 0; left = 0; if (e) e.classList.remove('on'); },
  tick(dt) {
    if (left > 0) { left -= dt; if (left > 0) return; e.classList.remove('on'); gap = 0.35; } if ((gap -= dt) > 0 || !Q.length || G.talking) return; const root = document.querySelector('.hud') || document.body;
    if (!e) { e = document.createElement('div'); e.className = 'shout'; by = e.appendChild(document.createElement('b')); says = e.appendChild(document.createElement('p')); } if (e.parentNode !== root) root.appendChild(e);
    const [from, to, words, secs] = Q.shift(); by.textContent = to ? `${from}, to ${to}` : from; says.textContent = `“${words}”`; left = secs; e.classList.add('on'); G.emit('shout', from, to || '', words, secs);
  },
};
