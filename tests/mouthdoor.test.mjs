// The Mouth's rules (words-and-the-mouth-build.md session 4; Michael's 2 A on #695: the Mouth is the Uisce great gate, and A on #735:
// its carving raises any word you hold at Comprehension, your choice; Session 3019). Inis Rua is not yet in the open world, so the
// gate is a stand-in flagged by devMouth(seed), as corruption flags a great gate with devGreatGate.
// The door lets in only a character holding a word at Comprehension (raw tier); the carving at the ring's dais's foot gives one Mastery
// once per character, if the Intelligence is met, and fires a Mastery touch; later touches give 15 mana; the choice rides the character row.
import { boot, check } from './lib/game.mjs';
import { enterDungeon } from './lib/dungeonshot.mjs';
const g = await boot(); const { page } = g;
await g.intoWorld();
const SEED = 2055;
const a = await page.evaluate((SEED) => {
  const out = {};
  for (const k of Object.keys(knownWords)) delete knownWords[k];
  knownWords.caor = 1; knownWords.tonn = 1; ATTRS.intelligence = 30;
  out.flag = devMouth(SEED); out.school = greatSchoolOf({ seed: SEED }); out.plain = mouthDoorShut({ seed: SEED + 1 });
  // the door, by interact: a portal under your feet that is the Mouth
  const p = Object.assign({}, PORTALS[0] || {}, { x: px, z: pz, seed: SEED, theme: 'ruins', size: 'medium', zone: 'world', tutorial: false, lair: null, name: 'The Mouth' });
  PORTALS.push(p); MSGEL.textContent = ''; interact(); out.refused = [activeZoneId, MSGEL.textContent]; PORTALS.splice(PORTALS.indexOf(p), 1);
  out.shut = mouthDoorShut({ seed: SEED });
  out.deepen = deepenWord('tonn', 'tutor'); out.open = mouthDoorShut({ seed: SEED });
  return out;
}, SEED);
console.log(JSON.stringify(a));
check(`the stand-in Mouth is Uisce's great gate (${a.school}); another gate's door is not the Mouth`, a.flag && a.school === 'uisce' && a.plain === false, a);
check(`every word at Impression: the door says the canon's line and you stay outside (${a.refused})`, a.refused[0] === 'world' && a.refused[1] === 'You are not ready to go in.' && a.shut === true, a);
check('a word at Comprehension (the tutor\'s) opens it', a.deepen === 'upgraded' && a.open === false, a);
await enterDungeon(page, { theme: 'ruins', size: 'medium', seed: SEED });
const b = await page.evaluate(() => {
  const L = MOUTH_LIE, K = KNOT_LIE, out = { laid: !!L, knot: !!K };
  if (!L || !K) return out;
  out.d = +Math.hypot(L.x - K.x, L.z - K.z).toFixed(2); out.floor = L.floor === K.floor; out.inScene = !!L.mesh.parent;
  px = L.x; pz = L.z + .8; currentFloor = L.floor; out.mapOpen = !dSolid(L.x, L.z);
  out.near = mouthNear(); out.knotNear = knotNear(); out.prompt = mouthPrompt();
  ATTRS.intelligence = 30; MSGEL.textContent = '';
  out.short = [mouthTouch(), MSGEL.textContent, knownWords.tonn];
  ATTRS.intelligence = 50; const m0 = worldState.masteries || 0;
  out.choose = mouthTouch(); out.dialog = !!dlgOpen;
  try { closeDialog(); } catch (e) {}
  out.notHeld = mouthMaster('caor');
  out.master = [mouthMaster('tonn'), knownWords.tonn, registerOf().mouth, (worldState.masteries || 0) - m0];
  knownWords.caor = 2; out.again = mouthMaster('caor');
  mana = 0; MSGEL.textContent = ''; out.warm = [mouthTouch(), Math.round(mana), MSGEL.textContent];
  out.prompt2 = mouthPrompt();
  const sp = ssSplitPayload(_buildSavePayload()); out.row = [sp.c && sp.c.wS && sp.c.wS.register && sp.c.wS.register.mouth, !!(sp.w && sp.w.wS && sp.w.wS.register)];
  return out;
});
console.log(JSON.stringify(b));
check(`the carving stands at the ring's dais's foot, 5.9 m from the knot on its floor (${b.d})`, b.laid && b.knot && b.d > 5.5 && b.d < 6.5 && b.floor && b.inScene && b.mapOpen, b);
check('standing at it, its prompt and not the knot\'s', b.near && !b.knotNear && /Press 'E'/.test(b.prompt || ''), b);
check(`short of the Intelligence for Mastery: it gives nothing and names the need (${b.short[1]})`, b.short[0] === 'none' && /Intelligence 40/.test(b.short[1]) && b.short[2] === 2, b);
check('with it, the carving asks which word', b.choose === 'choose' && b.dialog, b);
check('a word not held at Comprehension is refused', b.notHeld === 'word', b);
check(`the chosen word goes to Mastery, kept as the Mouth's, a Mastery touch (${b.master})`, b.master[0] === 'mastered' && b.master[1] === 3 && b.master[2] === 'tonn' && b.master[3] === 1, b);
check('once per character: a second word is refused', b.again === 'spent', b);
check(`later touches warm the hand: 15 mana (${b.warm[1]})`, b.warm[0] === 'warm' && b.warm[1] === 15 && !/Press/.test(b.prompt2), b);
check('the Mouth\'s word rides the character row', b.row[0] === 'tonn' && b.row[1] === false, b);
check('no page errors', g.errs.length === 0, g.errs);
await g.close();
