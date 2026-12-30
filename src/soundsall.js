// Every sound there is, laid into the audio without the world (Session 3864): for the page of them (soundspage.js, index.html?sounds) and the tool that
// measures them (tools/sounds.mjs). In the game a place lays its own sounds as it is built; here each file of them is asked for by itself.
//
// A new file of sounds is one line here, or in `core/audio.js`, where the most of them are laid as it starts. Nobody need remember it: `node tools/sounds.mjs --list`
// and the `smoke` suite read `src/` and name a sound that is in the code and not here, and one that has no row on the page (soundlist.js).
import { KIT, Sound } from './core/audio.js';

/* these lay themselves as they are fetched */
const SELF = [
  () => import('./actors/colossus-sounds.js'), () => import('./actors/faolchu-sounds.js'), () => import('./actors/gate-wisps-sounds.js'), () => import('./actors/ice-sounds.js'),
  () => import('./fx/struck-sounds.js'),
  () => import('./fx/thump-sounds.js'),
  () => import('./fx/unmake-sounds.js'),
  () => import('./fx/head-sounds.js'),
  () => import('./actors/leviathan-sounds.js'), () => import('./actors/spider-sounds.js'), () => import('./actors/wisp-sounds.js'),
  () => import('./world/mark-heights-sounds.js'),
  () => import('./world/mark-mine-sounds.js'),
  () => import('./world/mark-stones-sounds.js'),
  () => import('./world/mark-wild-sounds.js'),
  () => import('./world/coast-fountain-sounds.js'), () => import('./world/coast-mages-sounds.js'), () => import('./world/coast-quarry-sounds.js'), () => import('./world/coast-scarp-sounds.js'), () => import('./world/coast-wreck-sounds.js'),
];
/* and these are asked to: [the file, its function, whether it takes only the kit] */
const ASKED = [
  [() => import('./core/marksounds.js'), 'join', true],
  [() => import('./core/markinsounds.js'), 'join', true],
  [() => import('./core/burnedsounds.js'), 'burnedSounds'], [() => import('./core/coastsounds.js'), 'join', true], [() => import('./core/divesounds.js'), 'diveSounds'], [() => import('./core/gatecastsounds.js'), 'gateCastSounds'], [() => import('./core/haresounds.js'), 'hareSounds'],
  [() => import('./actors/icebound-sounds.js'), 'iceboundSounds'], [() => import('./core/islesounds.js'), 'isleSounds'], [() => import('./core/perchsounds.js'), 'perchSounds'], [() => import('./core/ringsounds.js'), 'ringSounds'],
  [() => import('./core/roadsounds.js'), 'roadSounds'],
  [() => import('./core/schoolsounds.js'), 'schoolSounds'], [() => import('./core/seashipsounds.js'), 'seaShipSounds', true], [() => import('./core/sealsounds.js'), 'sealSounds'], [() => import('./core/stonesounds.js'), 'stoneSounds'], [() => import('./core/townsounds.js'), 'townSounds'],
  [() => import('./core/watersounds.js'), 'waterSounds'],
  [() => import('./core/coldsounds.js'), 'coldSounds'],
  [() => import('./core/hullsounds.js'), 'hullSounds'],
  [() => import('./core/whirlsounds.js'), 'whirlSounds', true],
  [() => import('./core/raidsounds.js'), 'raidSounds', true],
  [() => import('./actors/wardenwind-sounds.js'), 'wardenWindSounds'],
];
let all = null;
/* resolves to what there is, `{ once, beds, held, twice }` */
export function layAll() {
  return (all ??= (async () => {
    await Promise.all(SELF.map((f) => f()));
    for (const [m, [, name, kit]] of (await Promise.all(ASKED.map(([f]) => f()))).map((m, i) => [m, ASKED[i]])) { if (kit) m[name](KIT); else m[name](KIT.def, KIT); }
    return Sound.names();
  })());
}

/* ---- one of them played: the page and the tool do it alike ---- */
const PARTS = { coast: ['sea', 'lap', 'fount', 'roar', 'rig', 'down', 'murmur'], iron: ['forge', 'lap', 'flame', 'high'], mark: ['snow', 'brash', 'fall', 'lap', 'rig', 'work'], markin: ['vast', 'bear', 'chain', 'timber', 'hull', 'draught', 'spring', 'drop'] };
let tune = null, roofs = null;
/* a bed of several parts is told which of them; asked for once, before the first is played */
export async function readyParts() {
  if (tune) return; const t = {}; await (await import('./actors/icebound-voice.js')).voiceHere();   /* the recorded voice of the thing in the ice (Session 3963) */
  const [coast, iron, roof, mark, markin] = await Promise.all([import('./core/coastsounds.js'), import('./core/ironsounds.js'), import('./core/roofrain.js'), import('./core/marksounds.js'), import('./core/markinsounds.js')]);
  t.coast = coast.tuneCoast; t.iron = iron.tuneIron; t.mark = mark.tuneMark; t.markin = markin.tuneMarkIn; roofs = roof.tuneRoof; tune = t;
}
/* 'once' (over by itself), or 'on' (goes on until it is stopped), or '' (nothing answers to the name) */
export function kindOf(name) { const n = Sound.names(), [a, b] = name.split(':'); return a === 'crowd' ? 'on' : n.once.includes(name) ? 'once' : n.held.includes(a) || (n.beds.includes(a) && (!b || a === 'roof' || PARTS[a]?.includes(b))) ? 'on' : ''; }
/* a room of eight, round you, two of them speaking at a time; one for a hum or a snore */
const crowd = (manner, t) => { const n = manner === 'hum' || manner === 'dirge' || manner === 'snore' ? 1 : 8, now = Math.floor(t / 4); return Array.from({ length: n }, (_, i) => ({ id: 'l' + i, x: Math.sin(i * 0.785 + 0.4) * (3 + i % 3), y: 0, z: -Math.cos(i * 0.785 + 0.4) * (3 + i % 3), v: i, rate: 0.95 + (i % 4) * 0.03, manner, vol: manner === 'snore' ? 0.3 : manner === 'hum' ? 0.32 : 1, on: n === 1 || i % 4 === now % 4 || (manner !== 'talk' && i % 4 === (now + 2) % 4) })); };
/* begin it. One that goes on hands back what must be called every frame with the seconds since; `stopAll` ends it */
export function begin(name, vol = 1) {
  const [a, b] = name.split(':'), n = Sound.names();
  if (a === 'crowd') { const how = { half: 9, room: 0.4, hall: b === 'prayer' ? 0.6 : 0.03, laugh: b === 'merry' ? 1.2 : 0 }; return (t) => Sound.chat(crowd(b, t), how); }
  if (n.once.includes(name)) { Sound.play(name, { vol }); return null; }
  /* a held one is taken up and down through all it can do, four seconds each way */
  if (n.held.includes(a)) return (t) => Sound.hold(a, vol, 0.5 - 0.5 * Math.cos(t * Math.PI / 4));
  if (a === 'rock' || a === 'tomb') return () => Sound.under(a === 'rock' ? 'cave' : 'chamber', 1, { size: 12 });
  if (a === 'roof' && b) roofs(b);
  if (PARTS[a]) tune[a](Object.fromEntries(PARTS[a].map((k) => [k, !b || k === b ? 1 : 0])), true);
  return () => Sound.ambience({ [a]: vol });
}
export function stopAll() { Sound.ambience({}); Sound.under(null); Sound.chat([], {}); Sound.cut(); }
