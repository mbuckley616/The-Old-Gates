// What every part of the game can reach: the scene, the player, who is alive, the clock, and a bus for what happens.
const subs = {};
export const G = {
  t: 0, dt: 0, frame: 0, scene: null, camera: null, cam: null, player: null,
  actors: [], foes: [], folk: [], zone: 'vale',
  hitstop: 0, paused: false, control: true, started: false,
  fx: null, sound: null, ui: null, quality: 1,
  on(name, fn) { (subs[name] = subs[name] || []).push(fn); },
  emit(name, a, b, c, d) { const l = subs[name]; if (l) for (const f of l) f(a, b, c, d); },
};
export const say = (name, at, vol) => { if (G.sound) G.sound.play(name, at ? { at, vol } : { vol }); };
