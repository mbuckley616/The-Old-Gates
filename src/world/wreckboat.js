// The boatman at Portclare while your ship lies off it (Session 4059; world/sinking.js, `moored`): he sits in her own boat at the foot of the south quay, by the round tower, and rows you out to her and back. The first
// time is free, and after that a few coins, or what you have. He has no talk: what he does is on the prompt.
import { G } from '../game/ctx.js';
import { addSpot } from '../game/play.js';
import { LOOKS } from '../actors/folk.js';
import { sitting } from '../actors/sitting.js';
import { Sinking } from './sinking.js';

LOOKS['wreck:boatman'] = { fair: 0.4, faceSeed: 63, skin: 0xa8764e, hair: 0x8c8478, hairStyle: 'short', beard: 0x8c8478, tunic: 0x8a4a32, sleeve: 0xc9bd9f, trousers: 0x4a4a52, boots: 0x2f261d, leather: 0x4a3524, skirt: 'tunic', trim: 0x5a4a34, bulk: 1.05 };
const on = () => !!(Sinking.wreck && Sinking.wreck.home), here = () => on() && Sinking.ferry === 'quay' && !Sinking.busy; let man = null;
export const LANDING = { x: 601.4, z: 762.5 };
G.actors.push({ id: 'wreck:boatman:tick', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update() {
  if (man || !G.started || G.zone !== 'coast' || !on() || !Sinking.boat) return; const q = Sinking.man;
  man = sitting('wreck:boatman', { x: q.x, z: q.z, yaw: q.yaw, zone: 'coast', name: '', where: () => q, shown: () => on() && G.region === 'coast' && !!Sinking.boat }); const was = man.sits; man.sits = (dt, d) => { was(dt, d); man.mute = true; }; man.mute = true;
  addSpot({ id: 'wreck:boatman', zone: 'coast', x: LANDING.x, z: LANDING.z, r: 3.2, get label() { const n = Sinking.fare(); return 'Be rowed out to your ship (' + (n ? n + ' gold' : 'free') + ')'; }, when: here, act: () => Sinking.rowed(true) });
} });
