/* The Lake Gate's portcullis, as one thing with two sides (Session 3585): it is wound from the room over the arch
   (`ironhaven-rooms-lakegate-winding.js`) and seen in the arch from the street (`ironhaven-wall.js`). This is where it is,
   and nothing else: no room is imported here, so the wall may ask it.
   THE WAY THROUGH IS NEVER CLOSED. Let down, it stops with its points 3.2 m over the paving, for good: a body stands 1.8 m,
   a horse and rider under 3. So nobody on the road can be shut out, shut in or struck, and no crowd or patrol has to know.
   Where it is is read off the clock (`at`), never counted by frames, and it is not saved: a game loaded has it up. */
import { G } from '../game/ctx.js';
export const PORT = { up: 10, travel: 6.35, points: 0.45, secs: 8, k: 0, to: 0, t0: -99, top: 23.6 };
const ease = (t) => t * t * (3 - 2 * t);
/* 0 drawn up, 1 let down */
export function at() { const P = PORT, t = (G.t - P.t0) / P.secs; return t >= 1 || t < 0 ? P.to : P.k + (P.to - P.k) * ease(t); }
export const moving = () => { const t = (G.t - PORT.t0) / PORT.secs; return t >= 0 && t < 1; };
/* let it down, or wind it up. Answers false while it is still moving */
export function wind(to = PORT.to ? 0 : 1) { if (moving() || to === PORT.to) return false; PORT.k = PORT.to; PORT.to = to; PORT.t0 = G.t; return true; }
/* the watch does not leave it so: half a minute after whoever let it down has gone out, it is wound up again. `after` is the game's own */
let waiting = false;
export function watchWindsIt(after, zone, secs = 30) {
  if (waiting) return; waiting = true; let gone = 0;
  const look = () => { if (!PORT.to) { waiting = false; return; } gone = G.zone === zone ? 0 : gone + 3; if (gone >= secs && wind(0)) { waiting = false; return; } after(3, look); };
  after(3, look);
}
