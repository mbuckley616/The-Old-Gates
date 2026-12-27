/* global THREE */
/* The Crypt of Embers (Session 3618, its first piece; docs/regions/ironhaven-dungeons.md): the numbers, and what its
   pieces are put together from. The whole dungeon is one zone, `iron-embers`, and one room of Ironhaven's
   (ironhaven-rooms-embers.js). x runs east from the iron door, z south; the last fire is at the origin, its floor y 0.

   WHAT A LATER PIECE HANDS OVER. A piece is a module of its own (`world/embers-<what>.js`) that exports one row, listed in
   `embers-pieces.js` on two lines. It edits nothing else: not this file, not the first piece, not game/embers.js.
     { id,
       rooms: [{ id: 'chimney', box: [x0, x1, z0, z1],      its place on the plan: who stands in it is in it
                 hearth: { x, z, y, r },                    its fire: `y` where it burns, `r` its bowl. Cold until it is lit;
                                                            `always` one that always burns; none: a room that cannot be lit.
                                                            `take`: the torch is held to it so many seconds, not HEARTH's.
                                                            `reach`: its light stops so many metres from it (none: it fills the room)
                 dead: [{ x, z, yaw, heap, sight }] }],          its dead, who stand up again while it is cold. `heap`: one that lies
                                                            as ash and gets up as you come within so many metres
       (`tall: [y0, y1]` in a room's row where another lies over or under its box)
       floor(x, z, pad) => y or null,                       its ground, null outside it; with `pad` as though its walls stood that
                                                            much further back (the camera behind one with their back to a wall)
       roof(x, z, pad) => y,                                its ceiling, asked only where it has a floor. Its walls are drawn by
                                                            it and made solid by `kit.hold(x0, z0, x1, z1, inx, inz, y0, y1)`,
                                                            a line each, solid from y0 to y1 (-3 to 30)
       draughts: [{ x, z, hx, hz, to: [dx, dz] }],          where a torch gutters if you run, and which way the flame leans
       drips: [{ x, z, r }],                                where water falls: a torch gutters there at any pace
       opens: ['chimney'],                                  the ways shut by the pieces before it that it takes away (`shut`)
       shut: [{ id, hold(kit) }],                           a way it leaves shut: `hold` makes it solid; what is drawn for it goes
                                                            into the group `shutGroup(id)`. Neither is there once it is opened
       (Session 3641: `y: [from, to]` on a draught or a drip where another room lies under it; `k` on a drip, how many times
        quicker it kills a torch; `foot` on a hearth, the floor you light it from when that is a floor laid over the ground;
        `y` on one of the dead, its floor's height; `throws` on one that throws embers and keeps its post)
       (and `sees` on a room: the ids of rooms it is seen into that are not next to it in the list)
       foes() its enemies that are not of the dead, as rows of a region's `foes` (Session 3644),
       outside(g, zone) what it builds on the heath, once, as Ironhaven is built,
       step(x, z) => a sound's name or null, plan: [[x0, z0, x1, z1]], jumps(kit), heard(p) => { bed: 0..1 },
       build(g, zone, kit) => what a room's build returns (spots, fires, glows, chests), tick(p, dt) }
   `kit.stone(room)` is the stone of a room: its baked light (`light`, ironhaven-rooms-light.js, with the lamps the room has
   when its hearth burns) is dark until the hearth is lit, and then runs out over it from the hearth, grey to amber, the
   cut writing (SURF.etched) with it. The rules (what lighting does, how one stands up, the torch) are game/embers.js and
   ask only for the rows above. A hearth can be put out again (Session 3624): `kit.douse(room)`, with `kit.light(room)` and
   `kit.lit(room)` beside it, each handed the room's own row; `hearth` and `hearthOut` are said on the bus with the room's id. Its
   light goes back to it, its dead may stand again, and a save has it cold. A place with several hearths is several rooms, one
   to a hearth, side by side on the plan, each with a `reach` that keeps its light inside its own. A hearth is remembered by the world's flag `hearth:embers:<room>`, one of the dead by its
   id `embers:<room>:<n>`: neither is ever renamed. Every number is a first guess */
import { SURF, kitMaterial } from './kit.js';
import { U, bothSides } from '../render/shared.js';
import { G } from '../game/ctx.js';
void U;

export const ID = 'iron-embers', ROCK = 40;
export const E = {
  /* [1] the iron door and its stair */
  door: { x: -21.5, w: 2.6, h: 2.7, rise: 0.8 }, top: 6, stair: { x0: -18.5, x1: -6.5, hz: 2, n: 20, h: 2.9, rise: 0.95 },
  /* [2] the last fire: eight sides under one dome */
  fire: { hx: 6.5, hz: 6, cut: 2.5, spring: 3, rise: 2, hearth: { x: 0, z: 0, y: 0.5, r: 0.95 }, stand: { x: 3.55, z: -3.35 }, grille: { hx: 1.1, z0: 3.1, z1: 5.2 }, wake: [2.7, 1.6, -Math.PI / 2] },
  link: { x0: 6.5, x1: 10, hz: 1.3, h: 2.9, rise: 1.0 },
  /* [3] the ash hall: a long vault that narrows behind its hearth */
  ash: { x0: 10, x1: 36, hz: 6, taper: 32, end: 2.6, spring: 2.7, rise: 2.3, piers: [14.5, 20, 25.5, 31], hearth: { x: 30.6, z: 0, y: 1.0, r: 0.72 }, ankle: 0.13, chapel: 22.75,
    dead: [{ x: 18, z: -0.6, yaw: Math.PI / 2 }, { x: 28.7, z: -1.3, yaw: Math.PI / 2, sight: 17 }, { x: 25.2, z: 2.0, yaw: Math.PI / 2, heap: 13 }],
    draught: { x: 22, z: 4.1, hx: 5.4, hz: 1.9, to: [0.35, 1] } },
  /* its dead: as strong as the ones that stand round its court by night */
  dead: { hp: undefined, power: undefined },
  shut: { x0: 35.0, x1: 39.4, hz: 1.3 },
};
/* the dead: seconds from the blow (`lie`: the body has come apart; `stir`: seen and heard; `up`: it begins to stand; `stand`: it is
   on its feet), then `calm` before it can strike. It waits while you are within `foot` of it. `teach`: what blows given
   and taken with it are worth in practice, by how often it has fallen */
export const RISE = { lie: 1.0, stir: 3.6, up: 6.3, stand: 8, calm: 1.5, foot: 1.3, reel: 1.8, teach: [1, 0.25, 0] };
/* a hearth: how long the torch is held to it, how far you may stir in that time, how near, how fast its light runs out (metres a second), and how fast it goes back when it is put out */
export const HEARTH = { take: 1.5, stir: 0.7, near: 2.5, run: 8.5, ebb: 12 };
/* a torch in moving air: how long it gutters before it dies, over what pace (a walk is 1.9, a run 4.9), how fast it comes back */
export const FLAME = { gutter: 2, pace: 2.6, mend: 0.8 };

/* ---------------- the pieces, once they are listed ---------------- */
export const PIECES = [], ROOMSOF = {};
const opened = new Set(), shutG = {};
export function gather(list) {
  PIECES.length = 0; PIECES.push(...list);
  for (const p of list) { for (const id of p.opens || []) opened.add(id); for (const r of p.rooms || []) ROOMSOF[r.id] = Object.assign(r, { front: -1, u: { uFront: { value: -1 }, uBand: { value: 0 }, uHearthAt: { value: new THREE.Vector3(r.hearth ? r.hearth.x : 0, r.hearth ? r.hearth.y : 0, r.hearth ? r.hearth.z : 0) }, uLampCol: { value: new THREE.Vector3(1.0, 0.56, 0.24) }, uSkyIn: { value: new THREE.Vector3() } } }); }
}
export const isShut = (id) => !opened.has(id);
export const shutGroup = (id) => { const g = shutG[id] || (shutG[id] = new THREE.Group()); g.name = ID + ':shut:' + id; g.visible = isShut(id); return g; };
/* the ground, and rock where no piece has any. Asked within the walls first, then up to PAD behind them, so that where two
   places meet the one you are in is the one that answers */
const PAD = 0.9;
/* where one piece lies under another (the ring under the chimney's grate, the stair under the last fire's grille; Session
   3624) the one meant is the highest whose floor is not over the feet that ask, or the lowest if all are. Feet are the body's when
   a body asks (`byFeet`), and yours when the roof or a sound does */
let feet = null; const LIP = 1.5;
const at = (x, z, fn) => {
  for (const pad of [0, PAD]) {
    let P = null, Y = 0, f = 0; for (const p of PIECES) { const y = p.floor(x, z, pad); if (y === null) continue; if (!P) { P = p; Y = y; f = (feet ?? (G.player && G.zone === ID ? G.player.pos.y : 1e9)) + LIP; } else if (Y > f ? y < Y : y <= f && y > Y) { P = p; Y = y; } }
    if (P) return fn(P, Y, pad);
  }
  return null;
};
export function byFeet(zone) { const ask = zone.groundAt; zone.groundAt = function (x, z, y = 1e9) { feet = y; try { return ask.call(this, x, z, y); } finally { feet = null; } }; }
export const ground = (x, z) => at(x, z, (p, y) => y) ?? ROCK;
export const roof = (x, z) => at(x, z, (p, y, pad) => p.roof(x, z, pad)) ?? 12;
/* a wall that is solid: its face on a line, its stone on the side away from (inx, inz) */
export function hold(zone, x0, z0, x1, z1, inx, inz, y0 = -3, y1 = 30) {
  const l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, s = (inx - mx) * nx + (inz - mz) * nz > 0 ? -1 : 1;
  zone.box(mx + nx * s * 0.4, mz + nz * s * 0.4, l / 2, 0.4, Math.atan2(-(z1 - z0), x1 - x0), y0, y1);
}
export const roomAt = (x, z, y = 0) => { for (const k in ROOMSOF) { const b = ROOMSOF[k].box, t = ROOMSOF[k].tall; if ((!t || (y >= t[0] && y < t[1])) && x >= b[0] && x < b[1] && z >= b[2] && z < b[3]) return ROOMSOF[k]; } return null; };
export const flagOf = (r) => 'hearth:embers:' + r.id;
export const deadId = (r, i) => `embers:${r.id}:${i}`;
/* how far the light of a room's hearth has come over a place, 0 to 1 */
export const lightOver = (r, x, z) => (r.front < 0 ? 0 : Math.min(1, Math.max(0, (r.front - Math.hypot(x - r.hearth.x, z - r.hearth.z)) / 3)));

/* ---------------- its stone ----------------
   the kit's surface with the room's own light over it. Cold, everything is drained to grey, and the cut writing is only
   cut; as the front comes over it the colour comes back, the writing burns, and the front itself is seen as a warm band */
export function stone(room) {
  if (room.mat) return room.mat;
  const base = kitMaterial(), m = room.mat = bothSides(new THREE.MeshLambertMaterial({ vertexColors: true })); m.customProgramCacheKey = () => 'ogembers'; m.userData.u = room.u;
  m.onBeforeCompile = (sh, r) => {
    base.onBeforeCompile(sh, r); Object.assign(sh.uniforms, room.u, { uLampOn: { value: new THREE.Vector4(0, 0, 0, 0) } });   /* its light is baked: it does not ask the table the bodies do (embers-light.js) */
   
    sh.vertexShader = 'attribute vec2 aLamp; varying vec2 vLamp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = aLamp;');
    sh.fragmentShader = 'varying vec2 vLamp; uniform vec3 uLampCol; uniform vec3 uSkyIn; uniform vec3 uHearthAt; uniform float uFront; uniform float uBand; float emD_; float emK_;\n' + sh.fragmentShader
      .replace('* 0.5 * inner;', `* 0.5 * inner;
        emD_ = distance(vWPos, uHearthAt); emK_ = smoothstep(0.0, 3.0, uFront - emD_);
        float emL_ = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(vec3(0.95, 0.98, 1.04) * emL_, mix(vec3(emL_), diffuseColor.rgb, 0.75) * vec3(1.06, 0.97, 0.86), emK_);`)
      .replace('outgoingLight += kEm;', `float emB_ = uFront > 90.0 || uFront < 0.0 ? 0.0 : uBand * exp(-pow((emD_ - uFront + 0.9) / 1.0, 2.0));
        outgoingLight += kEm * emK_ * (1.0 + 2.2 * emB_) + diffuseColor.rgb * (uLampCol * (vLamp.x * emK_ + 0.55 * emB_) + uSkyIn * vLamp.y);`);
  };
  return m;
}
export { SURF };
