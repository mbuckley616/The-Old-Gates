// The rest of Hearthwick's people, one line each, and what of theirs can be looked at (Session 3962). Loaded once a game is on (game/late-all.js).
import { addSpot } from '../game/play.js';
import { tagSpots } from './sorcha.js';
import './aoife.js';
import './hild.js';
import './godric.js';
import { roofSpots } from './ninth.js';
import { lampSpots } from './wicklanterns.js';

tagSpots(addSpot); roofSpots(addSpot); lampSpots(addSpot);
