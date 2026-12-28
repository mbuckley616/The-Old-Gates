// Where the right weapon is tried (Session 3928; game/weakness.js), on the vale's south field and on the jump-in `right-weapon` alone: four enemies in a row, one of each sort of looks, who
// stand where they are put, do nothing, cannot be killed, and are whole again three seconds after they are left alone. So the same blow can be tried with each weapon and the number compared.
// They are the game's own bodies and take a blow as any of their kind does. A test's furniture, as world/aimfield.js is, and taken away as freely.
import { G } from '../game/ctx.js';
import { S } from '../game/state.js';
import { GUESTS, KINDS } from '../actors/foes.js';
import { steel } from '../game/grades.js';
import { damp } from '../core/util.js';
import { heightAt } from './land.js';

/* where you stand, and the four from the left: x and z */
export const ROW = { from: [600, 604], bear: [589.5, 592.5], gargoyle: [596, 590], wisp: [603, 590.5], steel: [609, 592.5] }, HP = 400, MEND = 3;
const one = (n, kind, more) => { GUESTS['weak:' + n] = { k: KINDS[kind], flag: 'weak_field', row: () => ({ id: 'weak:' + n, kind, x: ROW[n][0], z: ROW[n][1], yaw: Math.PI, grade: 2, hp: HP, stay: true, sight: 0, ...(typeof more === 'function' ? more() : more) }) }; };
one('bear', 'bear', { yaw: 1.9 } /* its side to you */); one('gargoyle', 'gargoyle'); one('wisp', 'wisp', () => ({ y: heightAt(...ROW.wisp) + 1.0 })); one('steel', 'bandit', () => ({ look: steel({ id: 'weak:steel' }), weapon: 'sword', shield: false }));

/* one of them held: struck, it flinches, sways or is thrown as its kind is, and comes back to its place */
export function hold(f) {
  const wing = f.type === 'wisp', y0 = wing ? f.row.y : 0; f.held = true; f.aggro = () => {}; f.onStagger = () => { f.post = 0; }; f.leash = 1e9;
  if (f.gg) { f.gg.state = 'ground'; f.pos.y = heightAt(f.pos.x, f.pos.z); }
  const hurt = f.onHurt.bind(f); f.onHurt = (from, def, kx, kz) => { hurt(from, def, kx, kz); f.act = null; f.hp = Math.max(f.hp, 1); if (!wing) { f.vel.x *= 0.3; f.vel.z *= 0.3; } };
  f.onDie = () => { f.hp = f.hpMax; f.hpShown = G.t; };
  f.update = (dt) => {
    f.rig.root.visible = f.zone === G.zone; if (!f.rig.root.visible) return; f.u += dt;
    if (G.t - f.hpShown > MEND) f.hp = f.hpMax; if (f.mode === 'hurt') { f.mt -= dt; if (f.mt <= 0) f.mode = 'move'; }
    /* thrown, it flies for a moment before it turns back */
    const dx = f.home.x - f.pos.x, dz = f.home.z - f.pos.z, k = wing ? 2.2 : 3; f.vel.x = damp(f.vel.x, dx * 1.4, k, dt); f.vel.z = damp(f.vel.z, dz * 1.4, k, dt); if (wing) f.vel.y = (y0 + Math.sin(G.t * 1.6) * 0.12 - f.pos.y) * 3;
    f.yaw = f.home.yaw; f.physics(dt); if (f.gg) f.armor = 0.4; f.tickBody(dt); f.pose(dt, null);
  };
}
G.on('foes', () => { if (S.w && S.w.flags.weak_field) for (const f of G.foes) if (!f.held && /^weak:/.test(f.id)) hold(f); });
