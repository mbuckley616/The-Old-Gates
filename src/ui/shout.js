// What is said in a raid, in one place (Sessions 4068 and 4145). Michael, 31 Dec 2026: "The chat popups are super distracting, in that they appear on like 3 different places on screen": what was called
// over the water stood high in the middle, what the raid told you was a note at the lower left, and the crew spoke at the foot. Now all of it is at the foot, in the box where anybody speaks to you who
// does not stop you (ui/words.js, whose look and whose column this has), and while a line of it stands nothing else is said there. One at a time; the clock is the game's.
//   shout(from, to, words, secs)     somebody says it: the name over it. `to` is for who listens to the event, and is not shown
//   tell(words, now)                 you are told it, with no name and no quotation marks. `now`: it does not wait for the line that stands
// A line that has waited `STALE` seconds for its turn is not said: in a fight what was true then is not true now.
import { G } from '../game/ctx.js';
export const STALE = 5;
const Q = []; let e = null, by = null, says = null, left = 0, gap = 0;
export function shout(from, to, words, secs = 3.4 + words.length * 0.022) { Q.push([from, to, words, secs, G.t]); }
export function tell(words, now) { if (now) { Q.length = 0; left = gap = 0; } Q.push(['', '', words, 2.2 + words.length * 0.04, G.t]); }
export const Shouts = {
  get on() { return left > 0 || Q.length > 0; }, get now() { return left > 0 ? says.textContent : ''; },
  clear() { Q.length = 0; left = 0; if (e) e.classList.remove('on'); },
  tick(dt) {
    if (left > 0) { left -= dt; if (left > 0 && !G.talking) return; left = 0; e.classList.remove('on'); gap = 0.35; } while (Q.length && !(G.t - Q[0][4] < STALE)) Q.shift(); if ((gap -= dt) > 0 || !Q.length || G.talking) return;
    const W = G.words, foot = (W && W.foot) || document.querySelector('.hud') || document.body; if (!e) { e = document.createElement('div'); e.className = 'words'; by = e.appendChild(document.createElement('b')); says = e.appendChild(document.createElement('p')); } if (e.parentNode !== foot) foot.insertBefore(e, W && W.foot ? W.el.nextSibling : null);
    const [from, to, words, secs] = Q.shift(); by.textContent = from; by.style.display = from ? '' : 'none'; says.textContent = from ? `“${words}”` : words; left = secs; e.classList.add('on'); if (from) G.emit('shout', from, to || '', words, secs);
  },
};
