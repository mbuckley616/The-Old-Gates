// Who holds what (Session 3642). A row says what an enemy or a soldier fights with ('sword', 'axe', 'longsword', 'bow',
// 'greataxe', a shield), and that alone decides how the blow goes: its moves, its harm, the light on its edge. This says what
// it looks like in this one's hand, by who they are. The shapes are gear.js's, each as long as what it stands in for (`len`),
// so the blade a blow is tested with is the one it always was. Where two of a kind may differ, which it is comes off a
// stream of their id. The dead's own are dead.js's (`deadBlade`), and a halberd is the guards' kit's.
import { rng } from '../core/util.js';
import { heldItem } from './rig.js';
import { crownShield } from '../world/ironhaven-guards-kit.js';

const CROWN = { sword: 'crownsword', longsword: 'crownlong' }, SOLDIER = { sword: 'ironsword', shield: 'ironshield' };
const ROGUE = { sword: ['roguesword', 'roguefalchion', 'rogueknife'], axe: ['rogueaxe', 'roguewedge'], bow: ['roguebow', 'oldbow'], shield: ['rogueshield', 'roguemend'] };
const ROGUES = new Set(['bandit', 'archer']);
/* the kind of thing `o` (a foe's row, a soldier's) holds for `w`; `w` itself where nothing here answers */
export function armKind(o, w) {
  if (o.who === 'crown') return CROWN[w] || w;
  if (o.arm && w === 'bow') return o.arm;   /* the bow of one of a higher grade (game/grades.js; Session 3917) */
  if (o.kind === 'duelist') return w === 'longsword' ? 'duelblade' : w;
  if (o.kind === 'chieftain') return w === 'greataxe' ? 'chiefaxe' : w;
  /* who leads carries a sword a soldier of the Crown once did */
  if (w === 'sword' && (o.kind === 'chief' || (o.lead && ROGUES.has(o.kind)))) return 'takensword';
  if (o.kind === 'chief') return w === 'shield' ? 'rogueshield' : w;
  if (ROGUES.has(o.kind) && ROGUE[w]) { const L = ROGUE[w]; return L[Math.floor(rng('arms:' + w + ':' + (o.id || ''))() * L.length) % L.length]; }
  if (o.kind === 'soldier') return SOLDIER[w] || w;
  return w;
}
export const armOf = (o, w) => heldItem(armKind(o, w));
export const shieldOf = (o) => (o.who === 'crown' ? crownShield() : heldItem(armKind(o, 'shield')));
