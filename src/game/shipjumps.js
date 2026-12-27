// The jump-ins of the ship to steer (backlog stage 7; Session 3698; game/sail.js), handed to game/jumps.js as rows. They alone set the
// world's flag `ship`, on save rows of their own: the ordinary game never does. Day 1, whose weather is always clear.
import { G } from './ctx.js';
import { S, give, setBeside, setFlag } from './state.js';
import { Sail, START } from './sail.js';
import { SHIP } from '../world/ship.js';
import { findDay } from '../render/weather.js';

/* The sea in grey (Session 3789; game/crossing.js, world/sea.js): these alone set the world's flag `sea` */
/* where each link has her: in the world, `v` metres a second under `set` of her sails */
Object.assign(START, {
  leave: [560, 380, -Math.PI / 2 - 0.02], middle: { zone: 'sea', x: 2376, z: -3420, yaw: -0.02, v: 14, set: 2 }, arrive: { zone: 'sea', x: 3390, z: -1560, yaw: Math.PI / 2 - 0.05, v: 14, set: 2 },
  skate: { zone: 'sea', x: 2374, z: -3300, yaw: 0.5, v: 0, set: 0, blow: 0.7 },   /* skating alone (Session 3825) */
  rough: { zone: 'sea', x: 2374, z: -3300, yaw: -0.02, v: 14, set: 2, blow: 1 /* a stiff wind, whatever the day's is (world/swell.js) */ },
  /* the lighthouse (Session 3814): coming to it under sail, and lying off its quay (`on`: where she is from the middle of the numbers, which are the tower's) */
  light: { zone: 'sea', x: 985, z: -4740, yaw: 0.44, v: 14, set: 2 }, foot: { zone: 'sea', x: 620, z: -5250, on: [32.9, 32.9], yaw: Math.PI * 0.75, v: 0, set: 0 }, lamp: { zone: 'sea', x: 620, z: -5250, on: [32.9, 32.9], yaw: Math.PI * 0.75, v: 0, set: 0 }, night: { zone: 'sea', x: 1185, z: -4540, yaw: 0.95, v: 14, set: 2 },
});
const seaJumps = ({ seasoned }) => {
  const row = (kind, made, o) => { const q = START[kind], sea = !Array.isArray(q), [x, z, yaw] = sea ? [...(q.on || [0, 0]), q.yaw] : q, b = SHIP.helm[2] + 0.74, go = sea ? q.v * 1.5 : 0;
    return { zone: sea ? 'sea' : 'vale', far: true, at: [x + (b - go) * Math.sin(yaw), z + (b - go) * Math.cos(yaw), yaw] /* (at the wheel of a ship under way: where she will have carried him in a second and a half, when the `links` suite looks) */, y: SHIP.quarter + 0.02, ...o,
      setup() { seasoned(); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; S.w.day = o.day ? o.day() : 1; setFlag('ship', kind); setFlag('sea'); for (const id of made) setFlag('sailed:' + id); if (o.lit) setFlag('lit:light'); if (o.skate) { S.c.moves = ['uisce:sprint']; S.c.moveOn = { ...S.c.moveOn, sprint: 'uisce' }; } G.Seas.build(); if (sea) { const o = G.Seas.region.origin; o[0] = q.x; o[1] = q.z; } },
      open() { Sail.sync(); if (o.ashore) { G.cam.yaw = G.player.yaw; G.cam.pitch = o.pitch || 0; if (G.crossing) G.crossing.pin(...G.crossing.at()); return; } Sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.2; } }; };
  return {
    'sea-leave': row('leave', ['redmouth', 'portclare'], { name: 'The sea: leaving the vale', hour: 14.5, what: 'A test, in plain grey: you are at the wheel of your ship in the first village’s bay. Press forward twice for full sail and hold straight out to sea. In about a minute you sail into a bank of mist, and out of it onto the open sea. Turn left after it and Portclare, a town on the next coast, is three minutes north. You can let go of the wheel and walk about her all the way', say: 'Forward twice for full sail. Straight out, into the mist.' }),
    'sea-middle': row('middle', ['redmouth', 'portclare', 'aurenne'], { name: 'The sea: half way across', hour: 11, what: 'A test, in plain grey: your ship under full sail in the middle of the six-minute crossing from Portclare to the island of Aurenne, and you at her wheel. On the right is a ship standing on a pillar of rock. Everything out here is a grey block for now. T at the wheel skips to a harbour you have made before', say: 'Hold her as she goes for Aurenne. T skips to a harbour.' }),
    'sea-rough': row('rough', ['redmouth', 'portclare', 'aurenne'], { name: 'The sea: a stiff wind and a high swell', hour: 13.5, day: () => findDay('dull', 13.5), what: 'A test: the middle of the open sea under a grey sky in a stiff wind, your ship under full sail, and you at her wheel. Long waves with white tops come at her, and she climbs them, comes down and throws spray from her bow. Let go of the wheel and run about her deck, climb a mast, or jump over the side and swim: the sea lifts you too', say: 'Hold her as she goes, or let go and walk about her.' }),
    'sea-skate': row('skate', ['redmouth', 'portclare', 'aurenne'], { name: 'Skating on the open sea', hour: 10.2, ashore: true, pitch: 0.16, at: [62, 24, 2.4], y: -1.2, skate: true, what: 'A test: you are swimming in the middle of the sea, in a good wind, with the power to skate. Hold Shift and go: ice forms under you. Run down the back of a wave for speed, and from the top of a steep one you fly. Your ship lies near. Skate hard at her side to leap aboard', say: 'Hold Shift and go. Skate hard at your ship to leap aboard.' }),
    'sea-arrive': row('arrive', ['redmouth', 'portclare'], { name: 'The sea: coming in to Portclare', hour: 16.3, what: 'A test: your ship under full sail, two minutes off the harbour town of Portclare, and you at her wheel. Hold her straight. A bank of mist lies off the coast. You go into it on the open sea in plain grey, and come out of it with the real coast before you: the town, its harbour and the capital beyond', say: 'Hold her straight for the land, through the mist.' }),
    'sea-light': row('light', ['redmouth', 'portclare', 'aurenne'], { name: 'The dark lighthouse: coming to it', hour: 10.5, what: 'A lighthouse that nobody has lit, alone in the middle of the sea, forty seconds ahead of you under full sail. Take the sails in with back, lie alongside the stone quay on its near side, and jump across or swim to the steps. Then find the way up, outside and in. No magic is needed. Your ship waits where you leave her', say: 'Take in sail before the rock. The quay is on this side.' }),
    'sea-light-foot': row('foot', ['redmouth', 'portclare', 'aurenne'], { name: 'The dark lighthouse: the foot of the climb', hour: 15.5, ashore: true, pitch: -0.12, at: [5.6, 11.2, 0.35], y: 9, what: 'You stand at the lighthouse’s door with your ship lying off the quay behind you. The stair inside has fallen, so look for another way up. There is a bed on the way, a chest off it, and the lamp at the top', say: 'The stair inside is gone. Look round the outside.' }),
    'sea-light-top': row('lamp', ['redmouth', 'portclare', 'aurenne'], { name: 'The dark lighthouse: the lamp', hour: 18.7, ashore: true, pitch: 0.05, at: [0, 3.1, 0], y: 36.5, what: 'You are at the top as it gets dark, before the lamp. Light it, and watch the sea for half a minute. The plank on the open side of the gallery is the quick way down: the water is deep under it', say: 'Light the lamp.' }),
    'sea-light-night': row('night', ['redmouth', 'portclare', 'aurenne'], { name: 'The crossing by night, with the lighthouse lit', hour: 22.3, lit: true, what: 'Your ship under full sail at night in the middle of the sea, and the lighthouse burning ahead: its beam goes round over the waves. It can be seen from every way across', say: 'Steer by the light.' }),
  };
};

/* a place aboard as she lies at the start of a link, in the world */
const aboard = (k, x, z) => { const [X, Z, yaw] = START[k], c = Math.cos(yaw), s = Math.sin(yaw); return [X + x * c + z * s, Z - x * s + z * c, yaw]; };
const with_ = (kind, kit) => () => { kit(); S.w.day = 1; setFlag('ship', kind); };
export const shipJumps = ({ seasoned }) => {
  const kit = () => { seasoned(); give('hunting_bow', 1, true); give('arrow', 30, true); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; };
  return {
    ...seaJumps({ seasoned }),
    ship: { name: 'A ship to steer', what: 'A test: a ship of your own, at anchor in the first village’s bay late in the afternoon, and you are at her wheel. Forward gives her more sail and back takes it in: stopped, half, full. Left and right turn the wheel, and the mouse looks about. Ahead of you, to the east, is open sea for as far as you like. Let go of the wheel with the use key and walk about her while she sails.', hour: 16.6,
      say: 'Press forward for sail. Left and right steer.', at: aboard('helm', 0, SHIP.helm[2] + 0.74), y: SHIP.quarter + 0.02, setup: with_('helm', kit), open() { Sail.sync(); Sail.take(); G.cam.yaw = G.player.yaw; G.cam.pitch = 0.2; } },
    'ship-deck': { name: 'On deck while she sails', what: 'A test: the same ship under full sail on a long round of the open sea, steering herself, and you are free on her deck. Run, jump, climb onto her stairs and rails, leap up to a yard and glide off it. After ten seconds two enemies come at you from the bow. Fall in and she takes her sails in and waits: swim to the rungs on her side.', hour: 15.5,
      say: 'She steers herself. Run about her deck.', at: aboard('deck', 1.7, -1.6), y: SHIP.waist + 0.02, setup: with_('deck', kit), open() { Sail.sync(); G.cam.yaw = G.player.yaw; } },
    'companion-ship': { name: 'On a ship with a soldier beside you', what: 'A test: a ship under full sail on the open sea, steering herself, with the soldier beside you on her deck. After ten seconds two enemies come at you from the bow, and he fights them with you. Tell him to wait, and he keeps his place on the planks while she turns.', hour: 15.5,
      say: 'She steers herself. Two enemies come from the bow in ten seconds.', at: aboard('deck', 1.7, -1.6), y: SHIP.waist + 0.02, setup: with_('deck', () => { kit(); setBeside('soldier'); }), open() { Sail.sync(); G.cam.yaw = G.player.yaw; } },
    'ship-shore': { name: 'The ship from the jetty', what: 'A test: you stand at the end of the fishing hamlet’s jetty and the ship lies thirty metres off it, to see how big she is. Swim to her, and climb the rungs on her side.', hour: 17.2,
      say: 'Look at her. Swim out if you like.', at: [342.5, 352.5, -Math.PI / 2 - 0.42], setup: with_('shore', kit), open() { Sail.sync(); } },
  };
};
