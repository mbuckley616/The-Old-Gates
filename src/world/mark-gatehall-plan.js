/* The hall of the gate of stone (Session 4033): its numbers. A zone of its own, in metres: the giant stands at 0, 0 on the floor at 0 and looks south, +z, to the ledge one comes in by.
   The page had it 176 long by 118 wide and 150 tall. He is wider than that was drawn for: his arms and what is in them sweep 57 m round him (measured through his whole round, Session 4033) and the
   floor he has broken is 78 m round. So the page's drawing is kept, and is a third larger: 230 by 180, and 190 to the roof. */
export const ID = 'mark-gatehall';
export const HALL = { x: 90, z0: -100, z1: 130, top: 190 };
/* what he holds: half its breadth, and how high its underside is with no weight down, one, two, three. For two it goes up only as far as his arms can follow; at the third they are left empty */
export const LOAD = { half: 36, at: [100.2, 102.2, 104.2, 140] };
/* his hands reach 87 m from his middle once they are free (Session 4036): what stands on the floor stands outside that, the bridge's legs too, and the weights hang at the corners */
export const CLEAR = 90;
/* the walks, by their height. `edge` names the sides with a drop (n is -z, w is -x), `gaps` where along an edge there is no kerb; `broken`: an end that has fallen */
export const UP = 70, MID = 36;
export const WALKS = [
  { id: 'ledge', x0: -17, x1: 17, z0: 122, z1: 136, y: UP, edge: 'new', gaps: { n: [[-9.4, 9.4]], e: [[119, 137]], w: [[119, 137]] } },
  { id: 'south', x0: 17, x1: 96, z0: 120, z1: 136, y: UP, edge: 'n', gaps: { n: [[79, 97]] } },
  { id: 'east', x0: 80, x1: 96, z0: 40, z1: 120, y: UP, edge: 'wn', gaps: { w: [[61.6, 74.4]] }, broken: 'n' },
  { id: 'stub', x0: -52, x1: -17, z0: 120, z1: 136, y: UP, edge: 'nw', gaps: {}, broken: 'w' },
  { id: 'east-mid', x0: 80, x1: 96, z0: 40, z1: 106, y: MID, edge: 'wns', gaps: { w: [[61.6, 74.4], [93.5, 101.5]] }, broken: 'n' },
  { id: 'bridge', x0: -80, x1: 80, z0: 94, z1: 101, y: MID, edge: 'ns', gaps: {} },
  { id: 'west-mid', x0: -96, x1: -80, z0: 44, z1: 106, y: MID, edge: 'ens', gaps: { e: [[63.4, 72.6], [93.5, 101.5]] }, broken: 'n' },
];
/* the stair in the east wall, from the middle walk to the upper: shut at both ends until the first weight has gone down, which hauls its bars up */
export const STAIR = { x0: 98.2, x1: 102.6, lo: 48, hi: 120, z0: 53, z1: 115 };
export const stairY = (z) => MID + (UP - MID) * Math.min(1, Math.max(0, (z - STAIR.z0) / (STAIR.z1 - STAIR.z0)));
/* the weights: each one hewn mass 19.2 m high and across, whose top is a floor. `top`: that floor's height as it hangs, and when it has come down. `square`: how square its outline is (2 is round; it is
   the power of a superellipse). `body`: its outline's breadth, down from its top: [y, share] */
export const SIDE = 9.6, DEEP = 19.2;
export const WEIGHTS = [
  { n: 1, square: 8, body: [[-13.4, 1], [-13.4, 0.86], [-15.3, 0.85], [-15.3, 0.66], [-17.2, 0.65], [-17.2, 0.44], [-19.2, 0.42]], x: 70.36, z: 68, top: [70, 36], staple: [30, 37.2] },
  { n: 2, square: 4, body: [[-12.6, 1.0], [-14.2, 0.92], [-14.2, 0.8], [-19.2, 0.62]], x: -70.36, z: 68, top: [36, 19.4], staple: [-30, 37.2] },
  { n: 3, square: 5, body: [[-12.2, 1], [-12.2, 0.9], [-13.8, 0.89], [-13.8, 0.76], [-15.4, 0.75], [-15.4, 0.6], [-17, 0.59], [-17, 0.42], [-19.2, 0.3]], x: 60, z: -75, top: [84, 19.4], staple: [37.6, -37.6] },
];
/* the way in: its floor stands `up` over the ledge, and steps go down from it, so that from the door one looks over the ledge's edge */
export const WAY = { z0: 134, z1: 145, half: 6, high: 13, up: 2.4, steps: 8, z: 130.4 };
export const FIRES = [[-14.2, 126, UP, 1.1], [14.2, 126, UP, 1.1], [84.2, 82, UP, 0.8], [93.4, 44, MID, 0.8], [93.2, 103, MID, 0.8], [-93.2, 103, MID, 0.8], [-93.4, 48, MID, 0.8], [80, 104, 0, 1.6], [-80, 104, 0, 1.6], [82, -82, 0, 1.6], [-82, -82, 0, 1.6], [84, 0, 0, 1.4], [-84, -20, 0, 1.4], [0, 118, 0, 1.4]];
