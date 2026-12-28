/* global THREE */
/* The Wind gate awake (Session 3831). Once its seal is mended (game/sealmoment.js; Session 3932, which took over the moment itself: until then the ring in the floor gave the light and
   this file ran a wave of it through the hall), the hall is awake in that world: the writing is always lit, low; the hung rings turn together, one way; the wind is warmer. In the moment
   the rings swing into line as the wind reaches them (`line`). Taken from, it is not awake: what it is then is the seal's to say, which is ticked after this. */
import { G } from '../game/ctx.js';
import { gateOf } from '../game/sealgates.js';
import { GLOW_U } from './glow.js';
import { HOLD } from './gatewind.js';

const clamp = (x) => Math.max(0, Math.min(1, x)), ramp = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
export const Wake = {
  awake: false, line: 0,
  update() {
    const u = GLOW_U.uWake.value; if (G.zone !== 'gate' || !G.player) { if (this.awake) { this.awake = G.gateAwake = false; this.line = 0; u.set(-99, 1, 0, 0); HOLD.k = HOLD.bed = 1; HOLD.blow = HOLD.warm = 0; } return; }
    const o = G.Sealing && G.Sealing.scene, lit = gateOf('gaoth') === 'mend' && (!o || o.t > 9);
    this.awake = G.gateAwake = lit; u.set(-99, 1, lit ? 1 : 0, 0); HOLD.k = HOLD.bed = 1; HOLD.blow = 0; HOLD.warm = lit ? 1 : 0; this.line = lit && o ? ramp(o.t, 9, 10.4) * (1 - ramp(o.t, 11.8, 13.6)) : 0;
  },
};
G.Wake = Wake;
