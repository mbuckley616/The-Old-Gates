/* What stone's places share (Sessions 4046 and 4070; the Mark's piece 15). The stones are asleep until the gate of stone is ended, mended or taken, and they ask the gate itself: nothing is set to wake them.
   This one line is where it is switched. Their links end the gate first, as a player will have (`ended`) */
import { gateOf, setGate } from '../game/sealgates.js';
import { setFlag } from '../game/state.js';
export const awake = () => !!gateOf('cloch');
export const ended = () => { setFlag('mark:gatehall:giant'); setGate('cloch', 'mend'); };
