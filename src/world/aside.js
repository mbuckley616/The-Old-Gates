/* The land a start is made on, worked out by several hands (Session 3774): two or three threads (world/landworker.js) and the game itself,
   which fills the same sheets from the middle while it waits (world/sheet.js). A browser with no threads, one whose thread fails
   and one whose thread is slow all come out the same way: the game has done more of it itself, and the land is the same.
   `layLand(def, over)` resolves when the sheets are full and `Land.use` finds them so. A region that has no threads (`beginLand`, index.html)
   has only as much done as there is time for until `over()`, or with no `over` nothing.
   The title's threads are begun by the page itself, before any of the game's code has come */
import * as Land from './land.js';
import { put, refuse } from './sheet.js';
import { meanwhile } from '../core/idle.js';

export function layLand(def, over) {
  const L = window.beginLand ? window.beginLand(def.id) : null; if (!L && !over) return null;
  const H = (def.hands || Land.hands)(def), all = Object.values(H.sheets), full = () => all.every((S) => !S.left), end = () => { if (L) L.end(); };
  if (L) L.listen((d) => { if (full() || L.over) return; if (d.lean ? !H.take(d.lean) : !put(H.sheets[d.key], d.s, d.D)) { console.warn(def.id, d.key || 'lean', 'not taken: worked out here'); end(); all.forEach(refuse); } });
  return new Promise((done) => meanwhile(H.work(), L ? full : () => full() || over(), () => { end(); done(); }));
}
