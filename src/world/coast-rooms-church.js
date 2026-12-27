/* The Gilded Coast, piece 19: the great church and the mages’ court inside. What a piece is and what its row may hold: the head
   of world/coast-parts.js, and docs/regions/gilded-coast-pieces.md. Its ground (x; z): a zone each room.
   The mages' three rooms (Session 3731) are behind the three doors of the court on the hill (`DOORS`, coast-hill-court.js):
   the round hall, the library and the tower's works. The great church
   is coast-church.js, its outside coast-oldtown-church.js */
import { learn } from '../game/state.js';
import { CHURCHROOM, turretWalls } from './coast-church.js';
import { HALLROOM } from './coast-mages-hall.js';
import { LIBROOM } from './coast-mages-library.js';
import { TOWERROOM } from './coast-mages-tower.js';
import { heard } from './coast-mages-sounds.js';
import { DOORS } from './coast-hill-court.js';

/* one's back to a door of the court, `out` metres from it */
const at = (id, out = 1.15, up = 0.28) => { const d = DOORS.find((q) => q.id === id), [tx, tz] = d.to; return { x: d.x + tx * out, z: d.z + tz * out, y: d.y + up, yaw: Math.atan2(-tx, -tz) }; };
HALLROOM.door = at('hall'); LIBROOM.door = at('library'); TOWERROOM.door = at('tower');
const day = (name, what, zone, at, y, hour, say, more) => ({ name, what, hour, zone, say, at, y, setup() {}, ...more });
export const ROOMS_CHURCH = {
  id: 'rooms-church', order: 19, replaces: [], build: (g, zone) => { turretWalls(g, zone); return { spots: [...TOWERROOM.more, ...CHURCHROOM.more] }; }, tick: heard, rooms: [HALLROOM, LIBROOM, TOWERROOM, CHURCHROOM],
  jumps: () => ({
    'coast-church': day('The Gilded Coast: the great church', 'Inside the great church late in the morning, just within the doors, looking up the nave. The colours on the floor are the windows: they cross the church with the sun. Behind the altar are six chapels, and by a bare niche on the left a low door leads up to the roof and the bells.', 'coast-church', [-36.4, 0.95, -Math.PI / 2 - 0.02], 0, 11, 'The great church.', { pitch: -0.06 }),
    'coast-church-walk': day('The Gilded Coast: the church’s high walk', 'Inside the great church with the great jump, at the west end of the nave, before the pews. Behind the small arches half way up the wall on the left runs a walk, and at this end of it is a chest: leap straight up and push toward the wall.', 'coast-church', [-23.05, -6.5, 0], 0, 11, 'Leap to the walk.', { pitch: -0.45, setup() { learn('leap'); } }),
    'coast-mages-hall': day('The Gilded Coast: the mages’ round hall', 'Inside the round hall of the mages’ court, mid-morning, on the lowest step with the door behind you. At your feet are the three islands, in relief in a sea of glazed stone; a sphere of gilt hoops hangs over them with six lamps that are not lit.', 'coast-mages-hall', [0, 4.25, 0], -0.84, 9.6, 'The round hall.', { pitch: 0.12 }),
    'coast-mages-library': day('The Gilded Coast: the mages’ library', 'Inside the mages’ library, mid-morning, with the door behind you. In the middle of the floor is a pool so still that the whole dome is in it. A white stair on your left goes up inside the wall to a gallery, and at the gallery’s far end is a chest.', 'coast-mages-library', [3.6, 0, Math.PI / 2], 0, 9.2, 'The library.', { pitch: 0.1 }),
    'coast-mages-works': day('The Gilded Coast: the tower’s works', 'At the foot of the shaft inside the mages’ tower, with the great jump: the works that turn the golden rings go up 38 metres over you. Two ledges and a hatch lead up, each a leap over the last, and on the second ledge is a chest.', 'coast-mages-tower', [2.6, -4.6, 2.62], 0, 9.2, 'Leap to the ledge.', { pitch: -0.42, setup() { learn('leap'); } }),
    'coast-mages-top': day('The Gilded Coast: the room under the rings', 'In the round room at the top of the mages’ tower, by the door off the gallery: a window to each quarter, and the wheels that turn the rings.', 'coast-mages-tower', [TOWERROOM.up.at[0] - Math.sin(TOWERROOM.up.at[2]) * 1.5, TOWERROOM.up.at[1] - Math.cos(TOWERROOM.up.at[2]) * 1.5, TOWERROOM.up.at[2]], TOWERROOM.up.y, 8.2, 'The room under the rings.'),
  }),
};
