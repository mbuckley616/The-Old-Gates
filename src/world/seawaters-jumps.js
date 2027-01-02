// The jump-ins of the five waters (Session 4173; world/seawaters.js), handed to game/jumps.js as rows: each at the wheel of your ship under full sail, by day, and the Floes by night as well. The words are drafts.
import { G } from '../game/ctx.js';
import { S, setFlag } from '../game/state.js';
import { Sail, START } from '../game/sail.js';
import { SHIP } from './ship.js';

/* where each has her, in the world, and which way: the Drum and the Hush from a little outside, so that one sails into them */
const AT = {
  green: { x: 7900, z: -7150, yaw: 0.95 }, blue: { x: 2750, z: -9750, yaw: 1.25 }, drum: { x: -4330, z: -7560, yaw: Math.PI / 2 }, hush: { x: -2050, z: -7420, yaw: -0.98 }, floes: { x: 700, z: -16840, yaw: 2.75 },
};
for (const id in AT) START['water-' + id] = { zone: 'sea', ...AT[id], v: 14, set: 2 };
const row = (id, o) => {
  const q = AT[id], b = SHIP.helm[2] + 0.74, go = 14 * 1.5; return { zone: 'sea', far: true, at: [(b - go) * Math.sin(q.yaw), (b - go) * Math.cos(q.yaw), q.yaw], y: SHIP.quarter + 0.02, ...o,
    setup() { S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = 1; setFlag('ship', 'water-' + id); setFlag('sea'); for (const k of ['redmouth', 'portclare', 'aurenne']) setFlag('sailed:' + k); G.Seas.build(); [G.Seas.region.origin[0], G.Seas.region.origin[1]] = [q.x, q.z]; },
    open() { Sail.sync(); Sail.take(); G.cam.yaw = G.player.yaw + (o.look || 0); G.cam.pitch = o.pitch ?? 0.14; } };
};
const OFF = ' Let go of the wheel with the use key to walk about her.';
export const waterJumps = ({ seasoned }) => Object.fromEntries(Object.entries({
  'sea-shoals': row('green', { name: 'The Green Shoals', hour: 11, pitch: 0.3, what: 'The warm water off the island of Aurenne: clear and green, with pale sand and dark reef under your ship, and hardly a wave. The reefs do not hurt her yet. Jump in and dive, if you like: the floor you see is there.' + OFF, say: 'Hold her as she goes, and look over the side.' }),
  'sea-blue': row('blue', { name: 'The Long Blue', hour: 13, what: 'The open middle of the sea: dark blue water, and the longest and highest waves there are, which your ship climbs and comes down one after another.' + OFF, say: 'Hold her straight, over the waves.' }),
  'sea-drum': row('drum', { name: 'The Drum', hour: 12.5, what: 'The far west. A black wall of storm stands on the sea ahead of you, with lightning in it, and the thunder comes long after the flash. In about a minute you sail into it. The lightning does not strike you yet.' + OFF, say: 'Straight on, into the storm.' }),
  'sea-hush': row('hush', { name: 'The Hush', hour: 10.5, what: 'The water round the fog that never lifts: flat, grey and nearly silent, with the fog itself ahead of you, a minute off.' + OFF, say: 'Listen.' }),
  'sea-floes': row('floes', { name: 'The Floes', hour: 13, what: 'The far north, by day: broken white ice to the edge of the sky, hills of it standing in the water, and a low gold sun. Your ship pushes the ice apart as she goes. It does not hurt her yet.' + OFF, say: 'Steer between the hills of ice.' }),
  'sea-floes-night': row('floes', { name: 'The Floes by night', hour: 23.5, pitch: 0.02, what: 'The same ice at night, with coloured lights moving over the sky.' + OFF, say: 'Look up.' }),
}).map(([k, r]) => { const own = r.setup; r.setup = () => { seasoned(); own(); }; return [k, r]; }));
