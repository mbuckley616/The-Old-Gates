// What the great whales are heard to do (Session 4187; world/seawhales.js): a breath let go, a call through the water, the tail going under. Every one is a sound the game has already, at another pitch and
// let carry further, so nothing here is laid (`def`, core/audio.js). A name that is not laid yet is silent and no fault.
import { G } from '../game/ctx.js';

const play = (name, at, vol, pitch, carry) => { if (G.sound && G.sound.play && !G.noDraw) G.sound.play(name, { at, vol, pitch, carry }); }, off = (r) => 1 + (Math.random() - 0.5) * 2 * r;
/* `size`: 1 for a grown one, 0.4 for a calf. The breath of a big one is lower and lasts; heard across half a mile of water */
export const breath = (at, size) => { play('isle_blow', at, 0.55 + 0.75 * size, 2.5 * off(0.06) / Math.pow(size, 0.45), [55, 620]); play('perch_wash', at, 0.35 * size, 1.5 / Math.sqrt(size), [18, 90]); };
/* a long low call that slides: `high` is the calf's */
export const call = (at, size, vol = 0.8) => play('deep_far', at, vol, 2.15 * off(0.1) / Math.pow(size, 0.9), [90, 900]);
/* to the one whose hand is on it: low, close, and not for anybody else */
export const hum = (at, size) => play('deep_far', at, 0.95, 1.5 / size, [9, 60]);
export const under = (at, size) => play('plunge', at, 0.75 * size, 0.62 / Math.sqrt(size), [30, 260]);
/* struck: the one cry that is not low */
export const hurt = (at, size) => { play('deep_far', at, 1.3, 3.6 / size, [60, 600]); play('plunge', at, 1, 0.55, [30, 260]); };
