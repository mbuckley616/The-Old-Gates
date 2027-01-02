/* The Mark, piece 10: the giant's fight in his own hall (Session 4036). The fight itself is actors/titan-fight.js, -second.js and -third.js, and knows no hall; this is where the hall of piece 9 and it meet.
     THE BEGINNING  the third weight comes to rest, the mountain stands clear of his hands (`titan-free`), and they come down. Whoever fell in the fight, or left it, finds him with his hands hanging: he minds
                    nobody who has not come down to him (`NEAR`), so that the ledge inside the doors is a place to look from
     THE END        `titanBeaten`: he is beaten and still up, and that is kept (`mark:gatehall:giant`). What is done at the seal after it is mark-gatehall-seal.js; whoever comes back finds him as that left him
   The mountain's foot is this hall's, and goes where he says (`Him.bears`). */
import { G } from '../game/ctx.js';
import { flag, give, setFlag } from '../game/state.js';
import { spawnFoes } from '../actors/foes.js';
import { Save } from '../game/save.js';
import { setGate } from '../game/sealgates.js';
import { found } from './mark-gatehall-seal.js';
import { metBefore } from '../game/gatetalk.js';
import { on, PEAK } from './mark-plan.js';
import { ID, FLAG3, WEIGHTS } from './mark-gatehall-plan.js';

const PK = on(PEAK.s, PEAK.w), LAND = on(424, 70);
export const GIANT = 'mark:titan', BEATEN = 'mark:gatehall:giant', NEAR = 101;
export const giantRow = () => (flag(FLAG3) && !flag(BEATEN) ? [{ id: GIANT, kind: 'titan', zone: ID, x: 0, z: 47, y: 0, yaw: 0 }] : []);
const fight = () => G.titanFight && G.titanFight.Fight;
G.on('titan-free', () => { const F = fight(); if (G.zone !== ID || !F) return; F.holds = true; F.near = near; spawnFoes(true); });
G.on('titanBeaten', () => { if (G.zone !== ID || flag(BEATEN)) return; setFlag(BEATEN, true); Save.write(); });
/* he minds one who is on the floor, or as near as his hands come */
const near = (p) => Math.hypot(p.pos.x, p.pos.z) < NEAR && p.pos.y < 60;
/* how he is found by one who comes in. True once it is seen to */
export function left() { const F = fight(); if (!F) return false; F.near = near; if (flag(BEATEN)) G.titanFight.ends(found(), true); return true; }
/* (whoever has come this far has steel, a stout coat and the glide) */
export const fightJumps = (row, get, kit) => { const with_ = (beaten) => get(3, () => { if (kit.cityward) kit.cityward(); kit.S.c.glide = true; kit.S.c.bonus.mp = 60; give('hunting_bow', 1, true); give('arrow', 90, true); setFlag(BEATEN, beaten); if (kit.S.w.gates) delete kit.S.w.gates.cloch; }), begin = (how) => () => { G.sealAsked = { how, w: kit.S.w }; }, met = (how) => () => { with_(true)(); metBefore(how, 'gaoth', 'uisce'); setGate('cloch', how); }; return {
  'mark-giant': row('The gate of stone: the giant, set free', 'on the third weight as it lies on the floor, with the mountain gone up out of the giant’s hands. All three parts of the fight, in the hall it is meant for', 'Get down to the floor and let him lift you. Strike what glows. When his other hand comes, get away.', [53, -80, Math.atan2(53, -80)], WEIGHTS[2].top[1], with_(false)),
  'mark-seal': row('The gate of stone: its seal', 'before the seal of the gate of stone, under the north wall of the hall, with the giant beaten behind you, and still standing. E mends it and F tears its light out for yourself; let go early and nothing has happened', 'Mend it, or take its light. Then turn round.', [0, -84, 0], 0, with_(true)),
  'mark-seal-mend': { ...row('The gate of stone: its seal, mended', 'the moment the gate of stone is mended, from its first second: the giant straightens, goes back to his place and takes the mountain up again. About half a minute', 'Watch. Then look at him.', [0, -89.8, 0], 0, with_(true)), open: begin('mend') },
  'mark-seal-take': { ...row('The gate of stone: its light, taken', 'the same moment, with the light torn out of the seal instead: the giant falls, the mountain comes down over him, and from the loch you see its peak sink', 'Watch. Then look at him.', [0, -89.8, 0], 0, with_(true)), open: begin('take') },
  /* and who comes after it (Session 4083; game/gatetalk.js, `cloch`): the moment over, and what was done at the two gates before */
  'mark-varek-mend': { ...row('The gate of stone: the stranger, after mending', 'straight to the man who is there once the gate of stone is mended, with the giant on his knees behind him and the mountain up again. You mended the two gates before it. Talk to him, walk past him, or swing at him', 'Talk to the man.', [0.25, -84.1, Math.PI], 0, met('mend')) },
  'mark-varek-take': { ...row('The gate of stone: the stranger, after taking', 'straight to the man who is there once its light is torn out, with the mountain come down on the giant behind him. You took the light of the two gates before it. Talk to him, walk past him, or swing at him', 'Talk to the man.', [0.25, -84.1, Math.PI], 0, met('take')) },
  'mark-peak': { name: 'The gate of stone: the peak, sunk', what: 'on the landing across the loch from the city, with the light of the gate of stone taken: the giant holds the mountain up no more, and its peak stands lower over the great doors than it did', say: 'Look up the loch, over the great doors.', hour: 9.8, zone: 'mark', at: [...LAND, Math.atan2(LAND[0] - PK[0], LAND[1] - PK[1])], y: 2.39, pitch: -0.14, setup: () => { with_(true)(); (kit.S.w.gates || (kit.S.w.gates = {})).cloch = 'take'; } },
  'mark-giant-lies': row('The gate of stone: the giant, beaten', 'on the ledge inside the great doors, with the fight won: the giant stands bowed on the floor of the hall, one hand down to hold him up, and the mountain hangs over him with nobody under it', 'Look at him. A glide goes down to him.', [0, 128, 0], 70, with_(true)),
}; };
