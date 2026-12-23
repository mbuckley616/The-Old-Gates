/* global THREE */
// The giant spider (Session 3449): stub while the body is drawn.
import { G } from '../game/ctx.js';
import { buildSpider, SpiderAnim } from './spider-body.js';
import { rng } from '../core/util.js';

export const SPIDER = { hp: 28, power: 13, posture: 30, radius: 0.95, height: 1.5, nose: 1.1, mass: 1.6, walk: 1.6, run: 10.5, fight: 4.2, turn: 9, sight: 24, leash: 70, keep: 4, gap: [0.5, 1.0], moves: [], gold: [0, 0], loot: [], idle: 'stand', voice: 'stalker_hiss', cry: 'stalker_rattle', dies: 'stalker_shriek', name: 'Giant Spider' };
export function attachSpider(f, T) {
  f.sp = { state: 'ground', pose: 'stand', feet: 'plant' };
  f.rig = buildSpider({ r: rng('spider-look:' + f.id) }); f.anim = new SpiderAnim(f.rig, f, T); f.heavies = false;
}
SPIDER.think = (f, dt) => { f.vel.x *= 0.9; f.vel.z *= 0.9; return true; };
