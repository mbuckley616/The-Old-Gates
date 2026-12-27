/* Piece 21, Portclare's rooms: what the old harbour town keeps behind its doors (Session 3730). A room to a file; what
   they are all built with is coast-rooms-port-kit.js. The doors are Portclare's own (coast-portclare-town.js, `DOORS`), each
   shut until its room here is listed. `KEEPERS` is where somebody could stand in each, for the piece that brings the people:
   room by room, in the zone's metres. Every name is a draft */
import { WALK } from './coast-rooms-port-walk.js';
import { TOWER } from './coast-rooms-port-tower.js';
import { LOFT } from './coast-rooms-port-sails.js';
import { KEEP } from './coast-rooms-port-keep.js';
import { STORE } from './coast-rooms-port-store.js';
import { INN, RENT, BEDROW } from './coast-rooms-port-inn.js';
import { CHAPEL, OFFICE_ROOM } from './coast-rooms-port-chapel.js';
import { LAMPS, FISH, STARS, GULLS, EMPTY } from './coast-rooms-port-houses.js';

const ROOMS = [WALK, TOWER, LOFT, KEEP, STORE, INN, RENT, CHAPEL, OFFICE_ROOM, LAMPS, FISH, STARS, GULLS, EMPTY];
export const KEEPERS = Object.fromEntries(ROOMS.map((r) => [r.id, (r.keep || []).map((k) => { const q = r.pt(k.x, k.z); return { ...k, x: q[0], z: q[1], y: k.y || 0, yaw: k.yaw + r.turn }; })]));
export const ROOMS_PORT = {
  id: 'rooms-port', order: 21, replaces: [], rooms: ROOMS, beds: [BEDROW],
  jumps: (kit) => Object.assign({}, ...ROOMS.map((r) => (r.jumps ? r.jumps(kit) : {}))),
};
