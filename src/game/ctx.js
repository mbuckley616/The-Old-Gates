// What every part of the game can reach: the scene, the player, who is alive, the clock, and a bus for what happens.
const subs = {};
export const G = {
  t: 0, dt: 0, frame: 0, scene: null, camera: null, cam: null, player: null,
  floors: {} /* what the small map draws of a place under rock: rows of [polygons, ink] (Session 3872) */, actors: [], foes: [], folk: [], ally: null, zone: 'vale', region: 'vale', builtOf: {},
  hitstop: 0, paused: false, control: true, started: false,
  fx: null, sound: null, ui: null, quality: 1,
  on(name, fn) { (subs[name] = subs[name] || []).push(fn); },
  emit(name, a, b, c, d) { const l = subs[name]; if (l) for (const f of l) f(a, b, c, d); },
};
/* what a wall leaves of a sound made the other side of it: a hearth heard from the road, Bram's hammer from the inn
   (Session 3237; a first guess). `G.here` is the id of the room you stand in, or null (game/play.js) */
export const WALL = 0.35;
/* whether an enemy's blow is drawn on the ground before it lands (a ring, a line, a lane of light): off unless the player
   turns it on in the settings (Michael's note, 26 Dec 2026; Session 3633). It is asked by what draws the warning and by
   nothing that decides a blow, so a fight is the same fight either way; and a new enemy that warns so asks it too. What a
   blow looks like as it lands, fire that lies on the ground and burns, and a wave that is itself the blow are not warnings */
export const groundMarks = () => !!(G.settings && G.settings.marks);
export const say = (name, at, vol) => { if (G.sound) G.sound.play(name, at ? { at, vol } : { vol }); };
