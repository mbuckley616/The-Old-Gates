/* Ironhaven's table of places one may ask the way to (world/ways.js says what a row holds; Session 3787). The streets are
   the ones whose names its own files give them (ironhaven-kingsway.js, ironhaven-hammers.js), on the same lines */
import { addTown } from './ways.js';

addTown({
  id: 'ironhaven', region: 'ironhaven', voice: 1, who: 'A soldier of the Crown', title: 'On watch',
  holds: (x, z) => (x > -260 && x < 270 && z > -520 && z < -50) || (Math.abs(x) < 14 && z >= -50 && z < 335),
  streets: [
    { name: 'the causeway', pts: [[0, 330], [0, -72]], wide: 12 },
    { name: 'the King’s Way', pts: [[0, -72], [0, -300]], wide: 17 },
    { name: 'the street under the wall', pts: [[-184, -98.5], [-112, -95.4], [-30, -96.6], [0, -97.6], [30, -96.6], [78, -95], [184, -98.5]], wide: 9 },
    { name: 'Smiths’ Street', pts: [[0, -300], [-80, -300], [-231, -300]], wide: 9.5 },
    { name: 'Hammer Lane', pts: [[-118, -198], [-118, -410]], wide: 8 },
  ],
  places: [
    { id: 'inn', label: 'The Inn in Low Town', the: 'the inn', room: 'iron-inn', near: 'just inside the Lake Gate' },
    { id: 'smith', label: 'Wulfric’s Armory', the: 'Wulfric’s Armory', room: 'iron-smithy', near: 'off the King’s Square, on the west side' },
    { id: 'market', label: 'The Market Hall', the: 'the Market Hall', at: [-76, -116], near: 'in Low Town, west of the King’s Way' },
    { id: 'keep', label: 'The Keep', the: 'the Keep', room: 'iron-keep', near: 'up the stair behind the King’s Square' },
    { id: 'supplies', label: 'War Supplies', the: 'War Supplies', room: 'iron-supplies', near: 'on the King’s Square' },
    { id: 'herald', label: 'The Royal Herald’s Office', the: 'the Royal Herald’s Office', room: 'iron-herald', near: 'on the King’s Square' },
    { id: 'chapel', label: 'The Chapel in the Close', the: 'the chapel', room: 'iron-chapel', near: 'in the Close' },
    { id: 'gate', label: 'The Lake Gate', the: 'the Lake Gate', at: [0, -70], near: 'at the foot of the King’s Way' },
  ],
  inns: [{ place: 'inn', bed: 'ironhaven', let: 'iron-room', room: 'iron-inn' }],
});
