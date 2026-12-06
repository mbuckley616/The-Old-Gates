// The jumps suite's quarter 3 of four (Session 3063; tests/jumpskit.mjs): every fourth id of JUMPS from 2 (the look's places are
// jumpslook's), each opened and checked as jumps.test.mjs checks its own, with the player's saves seeded before and read after.
import { jumpSuite } from './jumpskit.mjs';
await jumpSuite(2, 4);
