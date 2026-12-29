/* The Mark, piece 17: what is heard indoors, and the hum in the gate's hall (Session 4050). The open air's half is mark-sounds.js; the sounds are core/markinsounds.js, the hum `mark-hum` in core/mark-scores.js.
   Its ground: none, and nobody's file is touched: a room's row may say what is `heard` in it (game/play.js) and have `music` of its own, and those this file knows are given both the first time somebody stands in them,
   unless their own maker has said it already. A new room of the Mark that wants a bed is a line of `AIRS`; one that is not here is as quiet as it was.
   THE HALL OF THE GATE OF STONE. A very large still air; the stone that carries the mountain, for as long as it does; the chains, by how near you are to one that still hangs. Now and then one of those chains takes up its load,
   the stone cracks, or grit comes down past you. And his call, hummed by the basses, with one voice more for each of his faces that is awake. A fight in there has its own music, as anywhere; when it is over with him there is none.
   PEOPLE are not in this (core/chatter.js has the rooms' talk), nor fires, which are heard as fires are */
import { G } from '../game/ctx.js';
import { KIT } from '../core/audio.js';
import { clamp } from '../core/util.js';
import { Wood } from '../core/wood.js';
import { join, tuneMarkIn, markInLevels, SILENT } from '../core/markinsounds.js';
import { WEIGHTS, LOAD } from './mark-gatehall-plan.js';
import { HERE, Him } from '../actors/titan.js';

join(KIT);
const HALL = 'mark-gatehall', RND = (a, b) => a + Math.random() * (b - a);
/* the bed of each room, and what is heard in it now and then: [sound, the least wait and the most, seconds, how loud, how far off, how high] */
export const AIRS = {
  'mark-port-alehouse': { bed: { hull: 0.7, timber: 0.45 }, now: [['mi_timber', 6, 19, 0.5, [3, 7], 2.4], ['timber_groan', 18, 50, 0.28, [4, 8], 1]] },
  'mark-port-hall': { bed: { hull: 0.9, timber: 0.35 }, now: [['mi_timber', 7, 22, 0.5, [4, 9], 3], ['timber_groan', 14, 40, 0.34, [5, 10], 1]] },
  'mark-keep-hall': { bed: { draught: 1, timber: 0.15 }, now: [['mi_timber', 14, 44, 0.45, [7, 14], 7]] },
  'mark-east-baths': { bed: { spring: 1, timber: 0.2 }, now: [['mi_drip', 1.6, 7, 0.55, [2, 7], 0], ['mi_timber', 20, 60, 0.35, [4, 8], 4]] },
  /* (the look-out's: the wind comes up through the boards at the back, and the breath of it is what they sleep to) */
  'mark-west-over': { bed: { drop: 0.9, timber: 0.4 }, now: [['mi_gust', 11, 30, 0.45, [1, 3], -2], ['mi_timber', 6, 20, 0.5, [2, 4], 1.5]] },
};
/* the hall's: which weights hang still is asked of the flags' own count through what he holds (`LOAD.at`): at the last height nothing is held up any more */
const held = () => { let n = 0; while (n < 3 && HERE.load >= LOAD.at[n + 1] - 0.05) n++; return HERE.zone === HALL ? n : 0; };
export function hallAt(x, y, z, down) {
  let d = 1e9; WEIGHTS.forEach((w, i) => { if (i >= down) d = Math.min(d, Math.hypot(x - w.x, (y - w.top[0]) * 0.5, z - w.z)); });
  return { ...SILENT(), vast: 1, bear: down < 3 ? clamp(1.1 - Math.hypot(x, z) / 210, 0.4, 1) : 0.12, chain: clamp(1 - (d - 10) / 55, 0, 1) ** 1.4 * 0.9 };
}
export const over = () => { const F = G.titanFight && G.titanFight.Fight, e = F && F.e; return !!(e && e.over && e.stage >= 3 && G.zone === HALL); };
const fighting = () => G.foes.some((f) => !f.dead && f.ai === 'fight' && f.zone === G.zone && f.dist(G.player) < 40);
export const IN = { last: SILENT(), rung: 0 };
function heard(p) { const q = fighting() ? 0.5 : 1, id = G.zone, o = id === HALL ? hallAt(p.pos.x, p.pos.y, p.pos.z, held()) : { ...SILENT(), ...AIRS[id].bed }; for (const k in o) o[k] *= q; IN.last = o; tuneMarkIn(o); return { markin: 1, cave: 0 }; }
/* a room is told once (its own maker's word stands) */
function tell(id) { const r = G.rooms && G.rooms[id], row = r && r.row; if (!row || row.airs) return; row.airs = true; if (!row.heard) row.heard = heard; if (id === HALL && !row.music) row.music = (fight) => (fight ? null : over() ? 'none' : 'mark-hum'); }

const next = {}; let zone = '';
const due = (k, dt, lo, hi) => { if (next[k] === undefined) next[k] = RND(lo * 0.4, hi * 0.6); if ((next[k] -= dt) > 0) return false; next[k] = RND(lo, hi); return true; };
const play = (n, x, y, z, vol, pitch, carry) => { if (!G.sound || !G.sound.ready) return; IN.rung++; G.sound.play(n, { at: { x, y, z }, vol, pitch, carry }); };
function tick(dt, p) {
  const id = G.zone, A = AIRS[id]; if (id !== zone) { zone = id; for (const k in next) delete next[k]; } if (id !== HALL && !A) return; tell(id); if (!(dt > 0) || !G.camera) return;
  const c = G.camera.position, round = ([lo, hi], h) => { const a = Math.random() * 6.283, r = RND(lo, hi); return [c.x + Math.cos(a) * r, p.pos.y + h, c.z + Math.sin(a) * r]; };
  if (A) { for (const [n, lo, hi, vol, r, h] of A.now) if (due(n, dt, lo, hi)) play(n, ...round(r, h), vol, RND(0.85, 1.18)); return; }
  const down = held(), q = fighting() ? 0.5 : 1; Wood.grow('mark-hum', Him.awake.filter(Boolean).length);
  if (down < 3 && due('chain', dt, 13, 36)) { const w = WEIGHTS[down + Math.floor(Math.random() * (3 - down))]; play('mi_chain', w.x, w.top[0] + 14, w.z, 0.9 * q, RND(0.8, 1.05), [40, 260]); }
  if (down < 3 && due('strain', dt, 20, 55)) play('mi_strain', RND(-14, 14), HERE.load, RND(-14, 14), 1 * q, RND(0.8, 1.1), [60, 300]);
  if (due('grit', dt, 16, 48)) play('mi_grit', ...round([8, 26], 1), 0.6 * q, RND(0.8, 1.2));
}
Object.assign(IN, { hallAt, levels: markInLevels, held }); G.MarkIn = IN;

/* asked by the row of mark-sounds.js, so that there is one row for the sounds (its jump-ins are the rooms' own and the hall's: `mark-gatehall`, `mark-room-over`) */
export const indoors = tick;
