// The jumps suite's second half (Session 3057; tests/jumpskit.mjs): the odd ids of JUMPS, each opened and checked as jumps.test.mjs
// checks its own, with the player's saves seeded before and read after.
// Session 3063: the second of four quarters, every fourth id from 1.
import { jumpSuite } from './jumpskit.mjs';
await jumpSuite(1, 4);
