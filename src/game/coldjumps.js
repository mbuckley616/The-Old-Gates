// Where the cold is tried (Session 3988; game/coldland.js): the snow over the vale, with two fires in it, and the ice at sea. These alone set the world's flag `cold`
import { S, chillTo, equip, give, setFlag } from './state.js';
import { CAMP } from '../world/coldcamp.js';
import { out } from '../world/seaice.js';

const WARMEST = ['fur_cloak', 'studded_coat', 'deerhide_hood', 'deerhide_gloves', 'otter_boots'];
/* the clothes on your back, and the warmest there is in the pack */
const packed = (v) => { for (const id of WARMEST) give(id, 1, true); give('torch', 1, true); give('orla_soup', 2, true); equip('travel_clothes'); if (S.c.equip.cloak) equip(S.c.equip.cloak) /* (asked again, it is taken off) */; chillTo(v, 0); };
export const coldJumps = ({ facing, seasoned }) => ({
  'cold-snow': { name: 'The cold: snow, wind and two fires', hour: 16, bare: true, at: facing(-844, -910, ...CAMP.a), pitch: 0.16,
    what: 'A test: high in the snow over the vale on a windy afternoon, in thin clothes and already cold. A fire burns by a tent just ahead, and another far beyond it up the hill. Watch the small flame under your bars. Get warm at the fire, then put on the furs in your pack and walk to the other one',
    say: 'You are cold already. Get to the fire ahead.', setup() { seasoned(); packed(46); setFlag('cold', 'wind'); setFlag('cold:sea'); } },
});
/* (one of the ship's links, whose table makes the sea and lays her alongside: game/shipjumps.js) */
export const coldRows = (row) => {
  const [x, z] = out(-29, 58.6), [fx, fz] = out(-46, 65);   /* on the ash steps at the low end of the shelf, the one place to come out of the water (world/seaice-way.js) */
  return { 'cold-sea': row('icehall', ['redmouth', 'portclare', 'aurenne'], { name: 'The cold: the sea that kills', hour: 11.5, ashore: true, pitch: 0.1, at: [x, z, Math.atan2(-(fx - x), -(fz - z))], y: 2.1, kit: () => { packed(0); equip('fur_cloak'); equip('studded_coat'); S.c.found['sea-ice'] = true; setFlag('cold', 'still'); },
    what: 'A test: the shelf of a mountain of ice at sea, dressed as warmly as you can be. Jump into the water ahead. It kills in half a minute whatever you wear, and says so. Swim back to where you went in, climb out, and run up the steps to the fire behind you', say: 'Jump in. Then get out, and to the fire behind you.' }) };
};
