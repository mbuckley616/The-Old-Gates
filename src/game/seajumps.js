// The jump-ins of the sea in grey (Session 3789; game/crossing.js, world/sea.js), handed to game/jumps.js as rows. They alone set the world's
// flag `sea`, on save rows of their own. Day 1, whose weather is always clear.
import { G } from './ctx.js';
import { S, setFlag } from './state.js';
import { Sail, START } from './sail.js';
import { SHIP } from '../world/ship.js';

/* where each link has her: in the world, `v` metres a second under `set` of her sails */
Object.assign(START, {
  leave: [560, 380, -Math.PI / 2 - 0.02], middle: { zone: 'sea', x: 2376, z: -3420, yaw: -0.02, v: 14, set: 2 }, arrive: { zone: 'sea', x: 3390, z: -1560, yaw: Math.PI / 2 - 0.05, v: 14, set: 2 },
});
export const seaJumps = ({ seasoned }) => {
  const row = (kind, made, o) => { const q = START[kind], sea = !Array.isArray(q), [x, z, yaw] = sea ? [0, 0, q.yaw] : q, b = SHIP.helm[2] + 0.74, go = sea ? q.v * 1.5 : 0;
    return { ...o, zone: sea ? 'sea' : 'vale', far: true, at: [x + (b - go) * Math.sin(yaw), z + (b - go) * Math.cos(yaw), yaw] /* (at the wheel of a ship under way: where she will have carried him in a second and a half, when the `links` suite looks) */, y: SHIP.quarter + 0.02,
      setup() { seasoned(); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = 1; setFlag('ship', kind); setFlag('sea'); for (const id of made) setFlag('sailed:' + id); G.Seas.build(); if (sea) { const o = G.Seas.region.origin; o[0] = q.x; o[1] = q.z; } },
      open() { Sail.sync(); Sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.2; } }; };
  return {
    'sea-leave': row('leave', ['redmouth', 'portclare'], { name: 'The sea: leaving the vale', hour: 14.5, what: 'A test, in plain grey: you are at the wheel of your ship in the first village’s bay. Press forward twice for full sail and hold straight out to sea. In about a minute you sail into a bank of mist, and out of it onto the open sea. Turn left after it and Portclare, a town on the next coast, is three minutes north. You can let go of the wheel and walk about her all the way', say: 'Forward twice for full sail. Straight out, into the mist.' }),
    'sea-middle': row('middle', ['redmouth', 'portclare', 'aurenne'], { name: 'The sea: half way across', hour: 11, what: 'A test, in plain grey: your ship under full sail in the middle of the six-minute crossing from Portclare to the island of Aurenne, and you at her wheel. On the right is a ship standing on a pillar of rock. Everything out here is a grey block for now. T at the wheel skips to a harbour you have made before', say: 'Hold her as she goes for Aurenne. T skips to a harbour.' }),
    'sea-arrive': row('arrive', ['redmouth', 'portclare'], { name: 'The sea: coming in to Portclare', hour: 16.3, what: 'A test: your ship under full sail, two minutes off the harbour town of Portclare, and you at her wheel. Hold her straight. A bank of mist lies off the coast. You go into it on the open sea in plain grey, and come out of it with the real coast before you: the town, its harbour and the capital beyond', say: 'Hold her straight for the land, through the mist.' }),
  };
};
