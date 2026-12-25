/* Where the bed of the inn in Low Town stands, in its room's own frame: its middle, half its size, its top, the floor it is
   on. On its own and importing nothing, because the towns' beds (`beds.js`) load before Ironhaven's land does, and the room
   (`ironhaven-rooms-inn.js`) after it: each reads it from here (Session 3569) */
export const BED = { x: -10.75, z: 0.5, hx: 1.08, hz: 0.82, top: 0.72, floor: 4.8 };
