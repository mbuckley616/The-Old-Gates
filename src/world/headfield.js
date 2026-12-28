// Where a shot in the head is tried (Session 3956; game/headshots.js), on the vale's south field and on the jump-in `headshot` alone: an outlaw, a wolf, an outlaw in steel, and an outlaw who
// walks to and fro. They do nothing, cannot be killed, and are whole again a moment after they are left alone: held as those of world/weakfield.js are, whose furniture this is a second piece of.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { GUESTS, KINDS } from '../actors/foes.js';
import { steel } from '../game/grades.js';
import { hold } from './weakfield.js';

/* where you stand, and the four: x and z. `walks`: metres to each side of its place, and metres a second */
export const HEADS = { from: [600, 604], near: [598.5, 594], wolf: [605, 589], steel: [593, 584], far: [601, 576], walks: [5, 1.5] };
const one = (n, kind, more) => { GUESTS['head:' + n] = { k: KINDS[kind], flag: 'head_field', row: () => ({ id: 'head:' + n, kind, x: HEADS[n][0], z: HEADS[n][1], yaw: Math.PI, grade: 2, hp: 400, stay: true, sight: 0, ...(more && more()) }) }; };
one('near', 'bandit', () => ({ weapon: 'sword', shield: false })); one('wolf', 'wolf'); one('steel', 'bandit', () => ({ look: steel({ id: 'head:steel' }), weapon: 'sword', shield: false })); one('far', 'bandit', () => ({ weapon: 'axe', shield: false }));

/* the one who walks: its place goes to and fro, and it goes after it, turned the way it goes */
function pace(f) {
  const x0 = f.home.x, [wide, v] = HEADS.walks, up = f.update; let dir = 1;
  f.update = (dt) => { f.home.x += dir * v * dt; if ((f.home.x - x0) * dir > wide) dir = -dir; f.home.yaw = dir > 0 ? -Math.PI / 2 : Math.PI / 2; up(dt); };
}
G.on('foes', () => { if (S.w && S.w.flags.head_field) for (const f of G.foes) if (!f.held && /^head:/.test(f.id)) { hold(f); if (f.id === 'head:far') pace(f); } });
