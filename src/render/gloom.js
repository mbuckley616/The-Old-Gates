// Under rock the day does not reach you (Session 3443). Michael, 23 Dec 2026, of the troll's lair: "the cave should be
// VERY dark without a torch."
/* A place under the sky is lit by the sun and the sky wherever in it you stand, a cave's inside as its hillside: until
   this a cave was made dim by painting its rock darker, and whoever stood in it (you, a troll) was as bright as at noon.
   A place that is heard as under rock (world/under.js) may now say how dark it is as well: what its `at` answers may
   carry `dark`, 0 to 1, how much of the day is put out for one who stands there. This reads it where the player
   stands, eases to it, and takes that much off the sun and the sky's light for the frame (render/sky.js and
   render/weather.js have set them just before). The sky itself is not dimmed, so a mouth or a hole in a roof is still
   bright from inside. `G.gloom` is how dark it is where you stand: the fires near you, and a torch in your hand, are
   lit by it as they are by the night (game/play.js). A cave that says nothing of `dark` is what it was.

   What it cannot do: one who stands outside a dark cave sees its inside by the day, and one inside sees the land
   outside dimmed. The first is hidden by painting the rock darker the deeper, as before; the second is a mouth's worth
   of land seen from the dark. Every number is a first guess */
import { G } from '../game/ctx.js';
import { U } from './shared.js';
import { underAt } from '../world/under.js';
import { isOpen } from '../world/collide.js';
import { damp } from '../core/util.js';

export const GLOOM = { ease: 3.5 };   // how fast the eye follows, a second
export const Gloom = {
  v: 0,
  update(real, sky) {
    const p = G.player; let want = 0;
    if (G.started && !G.opening && p && isOpen(G.zone)) { const r = underAt(G.zone, p.pos.x, p.pos.y, p.pos.z); if (r && r.dark) want = Math.min(1, r.dark); }
    this.v = Math.abs(want - this.v) < 0.002 ? want : damp(this.v, want, GLOOM.ease, Math.min(real, 0.25)); G.gloom = this.v;
    if (this.v <= 0) return;
    const k = 1 - this.v; sky.sun.intensity *= k; sky.hemi.intensity *= k; U.uSunColor.value.multiplyScalar(k); U.uSkyColor.value.multiplyScalar(k); U.uFogColor.value.multiplyScalar(k);
  },
};
