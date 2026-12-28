// Being stopped on the road (Session 3899). Michael, 28 Dec 2026, of the toll: "if you approach within (X) meters of him, he automatically stops you and forces a dialog."
// The one way somebody in the world begins a talk with you. Whoever does it is a body with `pos`, `name`, `talkId` and `scale`, and moves itself; this file says only when.
//
//   const stop = waylay({ npc, talk, when, call, r, warn });      made once
//   stop.tick(dt)                                                 each frame, by whoever owns the body
//
//   when()      whether there is anything to stop you for: asked every frame, so that "once" is a flag its owner keeps, and sets in `call` or in the talk
//   call(from)  the warning, once: it calls out and steps toward you. `from` is 'foot', or 'horse' for one who rides, who is called to and left to ride
//   r, warn     how near (metres), and how long after the call the talk begins (seconds). `leave` metres off you have got away, and it will call again
//
// The rules, for the next one as much as for the first:
//   - Never in a fight, nor for one who is down, in the air, swimming, at a page, in a talk or in a scene. It waits, and asks again.
//   - Never of one on a horse. It is called to, and is stopped when it is on its own feet.
//   - One on foot has `warn` seconds in which the game is still theirs: to stop, to turn, to walk out of reach, or to draw.
//   - The view is the hand's (Session 3684). A talk you begin brings the view round to a face; one that is begun FOR you does not. It stays exactly where it is until you first
//     answer, and that press, which is your own, brings it round as in any other talk.
import { G } from './ctx.js';
import { startTalk } from './play.js';
import { Talk } from './quests.js';

export const WAYLAY = { r: 7, warn: 1.4, leave: 4, quiet: 22, high: 2 };
const fight = (p) => G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === p.zone && f.dist(p) < WAYLAY.quiet);
/* the game is in the player's hands, and nothing else is going on */
const free = (p) => !!G.started && !p.dead && !p.down && !p.rapt && !!G.control && !G.paused && !G.talking && !Talk.id && !G.panelOpen && !G.cinematic && !G.opening && !fight(p);
const afoot = (p) => p.mode === 'move' && p.grounded && !(p.wet > 0.6) && !p.act;

/* a talk opened for you: as `startTalk` opens one, with the view it asked for kept back until you answer */
let kept = null;
export function stopFor(id, npc) {
  startTalk(id, npc); const cam = G.cam, V = G.talkView && G.talkView.V;
  kept = Talk.id ? { cut: cam.cut, on: !!(V && V.on) } : null; cam.cut = null; cam.out = null;
}
G.on('talk', () => {   /* (the first line's own is said while the talk is being opened, before anything is kept) */
  if (!kept || !G.talking) return; const k = kept, V = G.talkView && G.talkView.V; kept = null; if (!k.cut) return;
  G.cam.cut = k.cut; G.cam.cutK = 0; if (k.on && V) { V.on = true; V.cut = k.cut; }
});
G.on('talkClose', () => { kept = null; });

export function waylay({ npc, talk = npc.talkId, when, call, r = WAYLAY.r, warn = WAYLAY.warn, leave = WAYLAY.leave }) {
  const W = { t: -1, rode: false, called: () => W.t >= 0, reset() { W.t = -1; W.rode = false; },
    tick(dt) {
      const p = G.player; if (!p || p.zone !== npc.zone || !when()) { W.reset(); return; }
      const d = npc.dist(p); if (d > r + leave || Math.abs(p.pos.y - npc.pos.y) > WAYLAY.high) { W.reset(); return; }
      if (!free(p)) return;
      if (p.mode === 'ride') { if (d < r + 2 && !W.rode) { W.rode = true; call('horse'); } W.t = -1; return; }
      if (W.t < 0) { if (d < r && afoot(p)) { W.t = 0; call('foot'); } return; }
      W.t += dt; if (W.t >= warn && d < r && afoot(p)) { W.reset(); stopFor(talk, npc); }
    } };
  return W;
}
