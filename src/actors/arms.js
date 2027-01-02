// Who holds what (Session 3642). A row says what an enemy or a soldier fights with ('sword', 'axe', 'longsword', 'bow',
// 'greataxe', a shield), and that alone decides how the blow goes: its moves, its harm, the light on its edge. This says what
// it looks like in this one's hand, by who they are. The shapes are gear.js's, each as long as what it stands in for (`len`),
// so the blade a blow is tested with is the one it always was. Where two of a kind may differ, which it is comes off a
// stream of their id. The dead's own are dead.js's (`deadBlade`), and a halberd is the guards' kit's.
import { rng } from '../core/util.js';
import { heldItem } from './rig.js';
import { crownShield } from '../world/ironhaven-guards-kit.js';
import { lambert, RIM } from '../render/shared.js';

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
/* An enemy's bow is no brighter at night than the hand on it (Session 4150; his note, "Bright White"). Its string was a
   line no light touched, as bright at midnight as at noon; and a stave is so thin that the metal's rim of sky light was all
   of it (the arrow's fault of Session 3186, mended the arrow's way). Your own bow is built by `heldItem` and is not touched */
let _stave = null, _string = null;
export function enemyBow(m) {
  const u = m.userData; if (!u.bow) return m;
  m.material = _stave || (_stave = lambert({ vertexColors: true }, { key: 'dull', fpars: '#define RIM_K 0.2', flight: RIM }));
  u.string.material = _string || (_string = lambert({ color: 0x6e6656 }, { key: 'bowstring' }));
  const g = u.string.geometry; g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  return m;
}
export const armOf = (o, w) => enemyBow(heldItem(armKind(o, w)));
export const shieldOf = (o) => (o.who === 'crown' ? crownShield() : heldItem(armKind(o, 'shield')));
