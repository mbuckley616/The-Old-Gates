/* The fountain that never ran, laid out (Session 3810): where each thing stands. Numbers only; metres, the region's own. A small
   square at the back of the Avenue, under the mages' hill. South of z -470 its ground is the Avenue's paving, north of it this
   piece's. The water's way round it, as one standing in the square sees it: the cistern to the north (`TANK`), west along a flume
   to the roofs, south along the eaves (`WEST`), east over four arches (`SOUTH`), down the front of the laundry (`WASH`) and under
   the paving's edge to the basin. Each `GATES` row holds it back until it is opened */
export const Y = 36.07, TOP = 40;
export const F = { x: 201, z: -471, r: 4.6, rim: 0.46, steps: [[2.95, 0.33], [2.45, 0.66], [2.0, 1.0]], stone: 1.25, thick: 0.34 };
export const LIP = -482;                                                  /* the terrace's face, over the square's north side */
export const TANK = { x0: 195, x1: 207, z0: -491, z1: -484.6, y: 46, in: 45.05, level: 45.6, mouth: -487.6 };
export const HW = 0.7, WEST = { x: 189.2, bed: 43.55, top: 44.05, z0: -487.6, z1: -460 }, SOUTH = { z: -460, bed: 43.25, top: 43.75, x0: 189.2, x1: 214.3, piers: [189.2, 195.2, 201.2, 207.2, 213.2] };
export const WASH = { x0: 214, x1: 222, z0: -463.3, z1: -457.3, f0: 36.15, f1: 39.85, top: 43.55 };
export const DINE = { x: 214, z: -469, w: 11, d: 11, y: 44.65, x0: 209.6, z0: -474.4, z1: -467, land: [211.7, -468.5], table: [211.5, -472.3], foot: 226 };
/* x, z where its wheel stands, y of what one stands on, which way its paddle lies across the water ('x': the water runs along x) */
export const GATES = [
  { id: 'a', x: 195.35, z: -487.6, y: TANK.y, sill: TANK.in + 0.3, runs: 'x', label: 'Turn the wheel' },
  { id: 'b', x: 189.2, z: -462.2, y: WEST.bed, sill: WEST.bed, runs: 'z', label: 'Turn the wheel' },
  { id: 'c', x: 212.6, z: -460, y: SOUTH.bed, sill: SOUTH.bed, runs: 'x', label: 'Turn the wheel' },
];
export const HOPPER = { x: 213.35, z: -461.25, y: 42.35 };
