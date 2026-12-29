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
export const UP = 70, MID = 36, LOW = 19.4, NORTH = 48;
export const WALKS = [
  { id: 'ledge', x0: -17, x1: 17, z0: 122, z1: 136, y: UP, edge: 'new', gaps: { n: [[-9.4, 9.4]], e: [[119, 137]], w: [[119, 137]] } },
  { id: 'south', x0: 17, x1: 96, z0: 120, z1: 136, y: UP, edge: 'n', gaps: { n: [[79, 97]] } },
  { id: 'east', x0: 80, x1: 96, z0: 40, z1: 120, y: UP, edge: 'wn', gaps: { w: [[61.6, 74.4]] }, broken: 'n' },
  { id: 'stub', x0: -52, x1: -17, z0: 120, z1: 136, y: UP, edge: 'nw', gaps: {}, broken: 'w' },
  { id: 'east-mid', x0: 80, x1: 96, z0: 40, z1: 106, y: MID, edge: 'wns', gaps: { w: [[61.6, 74.4], [93.5, 101.5]] }, broken: 'n' },
  { id: 'bridge', x0: -80, x1: 80, z0: 94, z1: 101, y: MID, edge: 'ns', gaps: {} },
  { id: 'west-mid', x0: -96, x1: -80, z0: 44, z1: 106, y: MID, edge: 'ens', gaps: { e: [[63.4, 72.6], [93.5, 101.5]] }, broken: 'n' },
  { id: 'landing', x0: -96, x1: -80, z0: 46, z1: 76, y: LOW, edge: 'ens', gaps: { e: [[63.4, 72.6]], s: [[-90.4, -84.2]] } },
  /* (its floor goes back into the arches behind it: until Session 4091 it stopped at the wall's face, and whoever stepped into one fell the height of it) */
  { id: 'north', x0: 30, x1: 86, z0: -105.8, z1: -84.64, y: NORTH, edge: 'ews', gaps: { s: [[55.4, 64.6]], w: [[-106, -94]] } },
  { id: 'foot', x0: 56, x1: 66, z0: -89.7, z1: -84.64, y: LOW, edge: 'en', gaps: {} },
];
/* the stair in the east wall, from the middle walk to the upper: shut at both ends until the first weight has gone down, which hauls its bars up */
export const STAIR = { e: 1, x0: 98.2, x1: 102.6, lo: 48, hi: 120, z0: 53, z1: 115, y0: MID, y1: UP, a: 49.5, b: 118.5 };
/* and its fellow in the west wall, from the landing the second weight comes down to up to the middle walk, whose bars the second hauls up */
export const STAIR2 = { e: -1, x0: 98.2, x1: 102.6, lo: 48, hi: 97, z0: 53, z1: 92, y0: LOW, y1: MID, a: 49.5, b: 95.5 };
export const stairY = (T, z) => T.y0 + (T.y1 - T.y0) * Math.min(1, Math.max(0, (z - T.z0) / (T.z1 - T.z0)));
/* the open stairs: along `x` or `z`, from a foot at `a` to a head at `b`; `u`, the two sides of it. The two by a wall go back into its niches: whoever stepped off behind them was in a pit with no way out */
export const FLIGHTS = [
  { along: 'z', a: 112, b: 76, u: [-95.8, -84.7], y0: 0, y1: LOW },
  /* (beside where the third comes to lie, for whoever is on it) */
  { along: 'x', a: 22, b: 56, u: [-89.7, -84.64], y0: 0, y1: LOW }, { along: 'x', a: -68, b: -25, u: [-105.8, -94.7], y0: 0, y1: 24 }, { along: 'x', a: -15, b: 30, u: [-105.8, -94.7], y0: 24, y1: NORTH },
];
export const REST = { x: -80, z: -70 }, PINS = [[66.8, -69], [57.6, -67.8], [71.4, -88.2]] /* (the second clear of the hatch's stair, whose head is at 53, -68: it stood in the mouth of it) */;
/* the weights: each one hewn mass 19.2 m high and across, whose top is a floor. `top`: that floor's height as it hangs, and when it has come down. `square`: how square its outline is (2 is round; it is
   the power of a superellipse). `body`: its outline's breadth, down from its top: [y, share] */
export const SIDE = 9.6, DEEP = 19.2;
export const WEIGHTS = [
  { n: 1, square: 8, yaw: 0, blind: 0, gap: 6.2, body: [[-13.4, 1], [-13.4, 0.86], [-15.3, 0.85], [-15.3, 0.66], [-17.2, 0.65], [-17.2, 0.44], [-19.2, 0.42]], x: 70.36, z: 68, top: [70, 36], staple: [30, 37.2] },
  { n: 2, square: 4, yaw: -Math.PI / 2, blind: 1, gap: 4.4, body: [[-12.6, 1.0], [-14.2, 0.92], [-14.2, 0.8], [-19.2, 0.62]], x: -70.36, z: 68, top: [36, 19.4], staple: [-30, 37.2] },
  { n: 3, square: 5, yaw: Math.PI / 2, blind: 0, gap: 4.4, body: [[-12.2, 1], [-12.2, 0.9], [-13.8, 0.89], [-13.8, 0.76], [-15.4, 0.75], [-15.4, 0.6], [-17, 0.59], [-17, 0.42], [-19.2, 0.3]], x: 60, z: -75, top: [NORTH, 19.4], staple: [37.6, -37.6] },
];
/* the way in: its floor stands `up` over the ledge, and steps go down from it, so that from the door one looks over the ledge's edge */
export const WAY = { z0: 134, z1: 145, half: 6, high: 13, up: 2.4, steps: 8, z: 130.4 };
export const FIRES = [[-14.2, 126, UP, 1.1], [14.2, 126, UP, 1.1], [93.8, 91, UP, 0.8], [93.4, 44, MID, 0.8], [93.2, 103, MID, 0.8], [-93.2, 103, MID, 0.8], [-93.4, 48, MID, 0.8], [80, 104, 0, 1.6], [-72, 110, 0, 1.6], [82, -82, 0, 1.6], [-20, -103, 24, 1], [84, 0, 0, 1.4], [-84, -20, 0, 1.4], [0, 118, 0, 1.4], [REST.x, REST.z, 0, 0.62]];
/* the world's flag that the third weight is down */
export const FLAG3 = 'mark:gatehall:w3';
