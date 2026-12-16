// The crypt teaches by one short line at a time, at the foot of the screen, the first time a button is needed: it goes
// when the thing has been done, and it names the key or the pad's button, whichever was used last (Input.pad). Only in
// the crypt: "no button hints" stands everywhere else (docs/story/the-crypt.md, "How it teaches"; Session 3276).
// The words are drafts, and his to change. A line is `when` it may be shown, the `key` and `pad` it names, what it
// `say`s, and what makes it `done`; the first line in the list that may be shown and is not done is the one shown.
import { G } from './ctx.js';
import { S, count } from './state.js';
import { Input } from '../core/input.js';

const seen = { turned: 0, walked: 0, ran: 0, yaw: 0, x: 0, z: 0 }, done = new Set();
const LINES = [
  { id: 'look', key: 'Mouse', pad: 'RS', say: 'Look around', when: (p) => p.pos.z > -5, done: () => seen.turned > 1.2 },
  { id: 'walk', key: 'W A S D', pad: 'LS', say: 'Walk', when: (p) => p.pos.z > -5, done: () => seen.walked > 3 },
  { id: 'run', key: 'Shift', pad: 'L3', say: 'Hold to run', when: (p) => p.pos.z < -5.5 && p.pos.z > -11.6, done: () => seen.ran > 0.6 },
  { id: 'jump', key: 'Space', pad: 'A', say: 'Jump the gap', when: (p) => p.pos.z < -11.6 && p.pos.z > -16.1, done: (p) => p.pos.z < -16.1 && p.pos.y > 1.1 && p.grounded },
  { id: 'climb', key: 'Space', pad: 'A', say: 'Jump at the ledge to climb it', when: (p) => p.pos.z < -16.1 && p.pos.z > -19.1 && p.pos.y > 1.1, done: (p) => p.pos.z < -19 && p.pos.y > 2.1 && p.grounded },
  { id: 'cap', key: 'I', pad: 'View', say: 'Open your pack and put the cap on', when: () => count('leather_cap') > 0 && !S.c.equip.head, done: () => !!S.c.equip.head },
  { id: 'torch', key: 'I', pad: 'View', say: 'It is dark ahead. A torch goes in your other hand', when: (p) => count('torch') > 0 && S.c.equip.shield !== 'torch' && p.pos.z < -35.5 && p.pos.z > -42, done: (p) => S.c.equip.shield === 'torch' || p.pos.z < -43 },
];

export const Tutor = {
  line: null,
  /* a new waking: every line may be shown again (a new game, a jump); dying does not call this */
  reset() { done.clear(); Object.assign(seen, { turned: 0, walked: 0, ran: 0 }); this.line = null; },
  update(dt) {
    const p = G.player, on = G.zone === 'crypt' && G.control && !G.cinematic && !p.dead;
    if (!on) { if (this.line) { this.line = null; G.hud.teach(''); } seen.yaw = G.cam.yaw; seen.x = p.pos.x; seen.z = p.pos.z; return; }
    let dy = G.cam.yaw - seen.yaw; dy = Math.abs(Math.atan2(Math.sin(dy), Math.cos(dy))); if (dy < 1) seen.turned += dy;
    const d = Math.hypot(p.pos.x - seen.x, p.pos.z - seen.z); if (d < 1) { seen.walked += d; if (p.sprinting) seen.ran += dt; }
    seen.yaw = G.cam.yaw; seen.x = p.pos.x; seen.z = p.pos.z;
    let show = null;
    for (const l of LINES) { if (done.has(l.id)) continue; if (l.done(p)) { done.add(l.id); continue; } if (!show && l.when(p)) show = l; }
    this.line = show ? show.id : null;
    G.hud.teach(show ? '<b>' + (Input.pad ? show.pad : show.key) + '</b>' + show.say : '');
  },
};
