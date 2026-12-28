// The jump-ins of the fight in the water (Session 3920; game/waterfight.js), handed to game/shipjumps.js as rows: by day in the clear sea of the drowned town, out on the way in to its tower.
import { G } from './ctx.js';
import { S, give, equip } from './state.js';
import { startUnder } from './diving.js';

const DX = 0.6, DZ = 0.8, at = (u, v) => [u * DX - v * DZ, u * DZ + v * DX];   /* down the slide of the tower and across it, as game/townjumps.js has it */
const made = ['redmouth', 'portclare', 'aurenne'], P = [6, 150], yawOf = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
const kit = (arm) => () => { for (const id of ['steel_sword', 'iron_shield', 'steel_greatsword', 'steel_axe', 'iron_dagger', 'war_bow', 'steel_staff', 'studded_coat']) give(id, 1, true); give('arrow', 60, true); equip('studded_coat'); if (arm !== 'steel_staff') equip('iron_shield'); equip(arm); Object.assign(S.c.skills, { blade: [30, 0], blunt: [30, 0], bow: [30, 0], arcana: [30, 0], guard: [24, 0] }); S.c.level = 7; S.c.bonus.hp = 40; S.c.bonus.stam = 20; };
const on = (off) => at(P[0] + off[0], P[1] + off[1]), here = at(...P), moored = () => { G.seatown.moor(); G.seatown.tie = 1; };
/* where they are: before you, down the way you look */
const ONE = [[0, -8]], TWO = [[-2.4, -8], [3, -11]], face = yawOf(here, on([0, -8]));
const top = (arm, o) => ({ dive: true, ashore: true, plain: true, hour: 11.5, pitch: 0.12, at: [...here, face], y: -1.25, kit: kit(arm), then() { moored(); ONE.forEach((q, i) => G.seatown.dead.station(i, ...on(q))); G.player.armed = true; }, ...o });
const below = (arm, o) => ({ dive: true, ashore: true, plain: true, hour: 12.2, at: [...here, face], y: -4.5, kit: kit(arm), then() { moored(); startUnder({ x: here[0], y: -4.5, z: here[1], yaw: face }); G.cam.yaw = face; G.cam.pitch = 0.02; TWO.forEach((q, i) => G.seatown.dead.station(i, ...on(q), 3)); }, ...o });
export const waterRows = (row) => ({
  'swim-fight': row('townrock', made, top('steel_sword', { name: 'Fighting in the water: on top', what: 'You are swimming at sea by day, and one of the drowned dead is before you. The attack button thrusts at it. Hold it for a long lunge. It rears up before it grabs: raise your guard, or kick away with the dodge button. If it has hold of you, strike it and it lets go. A bow, an axe, a dagger, a greatsword and a staff are in your pack', say: 'Attack thrusts. Hold it to lunge. Dodge kicks you away.' })),
  'swim-fight-staff': row('townrock', made, top('steel_staff', { name: 'Fighting in the water: on top, with a staff', what: 'The same swim and the same drowned man, with a staff in your hand. On top of the water it casts as it does on land', say: 'Attack casts. Hold it to gather. Dodge kicks you away.' })),
  'dive-fight': row('townrock', made, below('steel_sword', { name: 'Fighting in the water: under it', what: 'A test: you are four metres under clear water by day, and two of the drowned come at you. The attack button thrusts where you look, up and down too. Hold it for a lunge that carries you. Each costs a little breath. The dodge button kicks you away. Tab locks on. Space swims up for air, C swims down', say: 'Attack thrusts where you look. Hold it to lunge. Space swims up for air.' })),
  'dive-fight-staff': row('townrock', made, below('steel_staff', { name: 'Fighting in the water: under it, with a staff', what: 'The same two drowned men under clear water, with a staff in your hand. Its light goes slower and not so far through water, and trails bubbles. With no magicka left the attack button thrusts with the staff itself', say: 'Attack casts where you look. Hold it to gather. Space swims up for air.' })),
});
