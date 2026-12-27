// The old stones that stand in the vale (Session 3826; the family is world/oldstone.js, what one gives and when is game/earned.js). The wind's three:
//   'milestone'  the glide's, at the far end of the old road over the bay (world/oldroad.js), its face to one who has come over the falling slabs. Awake to one who has the run and the great jump
//   'act:leap'   the great jump's, on the roof of the tall ruin over the bay, broad to the breach the climb comes up by. It stands there in every game, asleep; it
//                answers in the first act alone, once the great gate has given its light
//   'act:run'    the run's, a STAND-IN beside the way up to the north door, in the first act alone (world/act-gate.js): its real place is the ring fort's or another's
import { G } from '../game/ctx.js';
import { S, flag } from '../game/state.js';
import { acting, LIT } from '../game/act-one.js';
import { earnStone, stoneWhen } from '../game/earned.js';
import { TALL } from './layout.js';
import { heightAt } from './land.js';
import { ROAD, ROAD_YAW, roadAt } from './oldroad.js';
import { RUN } from './act-gate.js';

const lit = () => acting() && flag(LIT), away = () => !acting();
stoneWhen(() => G.zone === 'vale' && !!G.built, () => {
  const [x, z] = roadAt(ROAD.stone, 0);
  earnStone({ id: 'milestone', zone: 'vale', x, z, y: ROAD.top, yaw: ROAD_YAW + Math.PI, move: 'glide', when: () => S.c.swift && S.c.leap, label: 'Touch the milestone' });
  earnStone({ id: 'act:leap', zone: 'vale', x: TALL.x, z: TALL.z, y: heightAt(TALL.x, TALL.z) + TALL.top, yaw: -Math.PI / 3, move: 'leap', when: lit, off: away, ruin: true, grown: 0.5 });
  earnStone({ id: 'act:run', zone: 'vale', x: RUN.x, z: RUN.z, y: RUN.y, yaw: Math.PI, move: 'swift', form: 'small', when: lit, there: acting, ruin: true });
});
