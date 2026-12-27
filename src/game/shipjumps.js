// The jump-ins of the ship to steer (backlog stage 7; Session 3698; game/sail.js), handed to game/jumps.js as rows. They alone set the
// world's flag `ship`, on save rows of their own: the ordinary game never does. Day 1, whose weather is always clear.
import { G } from './ctx.js';
import { S, give, setBeside, setFlag } from './state.js';
import { Sail, START } from './sail.js';
import { SHIP } from '../world/ship.js';

/* a place aboard as she lies at the start of a link, in the world */
const aboard = (k, x, z) => { const [X, Z, yaw] = START[k], c = Math.cos(yaw), s = Math.sin(yaw); return [X + x * c + z * s, Z - x * s + z * c, yaw]; };
const with_ = (kind, kit) => () => { kit(); S.w.day = 1; setFlag('ship', kind); };
export const shipJumps = ({ seasoned }) => {
  const kit = () => { seasoned(); give('hunting_bow', 1, true); give('arrow', 30, true); S.c.swift = S.c.leap = S.c.glide = true; S.c.bonus.mp = 60; };
  return {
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
