// Poison, as it runs (Session 3449; game/state.js, `poison`, has the rule). While there are seconds of it left on the
// character their health goes down by `VENOM.rate` a second, to `VENOM.floor` and no lower; the seconds pass on the
// game's clock, so a pause holds them, and they are saved with the character. Dying ends it, and so does a rest
// (game/play.js). One who is being carried, pinned or hung is not also poisoned to the floor while they can do
// nothing: it waits, and runs again when they are on their feet.
import { G } from './ctx.js';
import { S, VENOM, wane, cure } from './state.js';
import { theirs } from './challenge.js';   /* venom is an enemy's harm, and follows the challenge (Session 3598) */
import { sayP } from '../actors/spider-sounds.js';

export const Venom = {
  update(dt) {
    const p = G.player; if (!(S.c.poison > 0) || !p || dt <= 0) return;
    if (p.dead) { cure(); return; }
    /* its pulse in your ears while it runs (Session 3496): slower as it wanes, and heard whatever holds you */
    if (!p.dying && G.t >= (this.beatT || 0)) { const k = Math.min(1, S.c.poison / VENOM.most); sayP('venom_pulse', null, 0.45 + 0.35 * k, 0.9 + 0.2 * k); this.beatT = G.t + 1.15 - 0.4 * k; }
    if (p.dying || p.down || !G.control) return;
    if (p.hp > VENOM.floor) p.hp = Math.max(VENOM.floor, p.hp - VENOM.rate * theirs() * dt);
    wane(dt);
  },
};
G.on('playerDead', () => cure());
