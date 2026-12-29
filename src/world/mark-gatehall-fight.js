/* The Mark, piece 10: the giant's fight in his own hall (Session 4036). The fight itself is actors/titan-fight.js, -second.js and -third.js, and knows no hall; this is where the hall of piece 9 and it meet.
     THE BEGINNING  the third weight comes to rest, the mountain stands clear of his hands (`titan-free`), and they come down. Whoever fell in the fight, or left it, finds him with his hands hanging: he minds
                    nobody who has not come down to him (`NEAR`), so that the ledge inside the doors is a place to look from
     THE END        `titanBeaten`: he lies where he fell, and that is kept (`mark:gatehall:giant`). What is done at the seal after it is another piece: actors/titan-fight.js' `ends` is what it asks
   The mountain's foot is this hall's, and goes where he says (`Him.bears`). */
import { G } from '../game/ctx.js';
import { flag, give, setFlag } from '../game/state.js';
import { spawnFoes } from '../actors/foes.js';
import { Save } from '../game/save.js';
import { ID, FLAG3, WEIGHTS } from './mark-gatehall-plan.js';

export const GIANT = 'mark:titan', BEATEN = 'mark:gatehall:giant', NEAR = 101;
export const giantRow = () => (flag(FLAG3) && !flag(BEATEN) ? [{ id: GIANT, kind: 'titan', zone: ID, x: 0, z: 47, y: 0, yaw: 0 }] : []);
const fight = () => G.titanFight && G.titanFight.Fight;
G.on('titan-free', () => { const F = fight(); if (G.zone !== ID || !F) return; F.holds = true; F.near = near; spawnFoes(true); });
G.on('titanBeaten', () => { if (G.zone !== ID || flag(BEATEN)) return; setFlag(BEATEN, true); Save.write(); });
/* he minds one who is on the floor, or as near as his hands come */
const near = (p) => Math.hypot(p.pos.x, p.pos.z) < NEAR && p.pos.y < 60;
/* how he is found by one who comes in. True once it is seen to */
export function left() { const F = fight(); if (!F) return false; F.near = near; if (flag(BEATEN)) G.titanFight.ends('lies'); return true; }
/* (whoever has come this far has steel, a stout coat and the glide) */
export const fightJumps = (row, get, kit) => { const with_ = (beaten) => get(3, () => { if (kit.cityward) kit.cityward(); kit.S.c.glide = true; kit.S.c.bonus.mp = 60; give('hunting_bow', 1, true); give('arrow', 90, true); setFlag(BEATEN, beaten); }); return {
  'mark-giant': row('The gate of stone: the giant, set free', 'on the third weight as it lies on the floor, with the mountain gone up out of the giant’s hands. All three parts of the fight, in the hall it is meant for', 'His hands are empty. Each face fights its own way: get down to the floor, and watch the hands.', [53, -80, Math.atan2(53, -80)], WEIGHTS[2].top[1], with_(false)),
  'mark-giant-lies': row('The gate of stone: the giant, beaten', 'on the ledge inside the great doors, with the fight won: the giant lies on the floor of the hall, and the mountain hangs over him with nobody under it', 'Look at him. A glide goes down to him.', [0, 128, 0], 70, with_(true)),
}; };
