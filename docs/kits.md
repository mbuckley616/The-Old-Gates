# The ready pieces
What is already built and can be stood in a place by one call. Look here before drawing anything. Each kit has a **sheet** (a picture of every piece, drawn by the game) and a table below it.

## To find a piece
| For | Look on |
|---|---|
| a seat, a table, a barrel, a lamp, cups and plates, a rug, a window | [the first kit](look/kits/rooms.jpg). It is right for a poor house anywhere |
| a chest, a sack, a bucket, a basket, a book, arms on a wall, a door, a curtain, a chimney, a stair | [the joinery](look/kits/joinery.jpg) |
| a bed, a shop’s counter | `cot` and `counter`, [shared by Portclare’s rooms](look/kits/portclare-shared.jpg); `cot` and a cat, [by the old town’s](look/kits/lane.jpg). Both are for the Gilded Coast’s rooms only: see *What is missing*. Boxed in, [the Mark’s bunk](look/kits/mark-rooms.jpg) |
| crates, bales, nets, oars, rope, fish, washing, tiles | [the capital’s rooms](look/kits/coast-rooms.jpg); greyer and more worn, [Portclare’s](look/kits/portclare-rooms.jpg) |
| furs, an open hearth, a stove, a cauldron, a captain’s plunder | [the Mark’s rooms](look/kits/mark-rooms.jpg) |
| papers, an ink pot, a run of books, a candlestick, the Crown’s banner | [the Herald’s](look/kits/square-rooms.jpg) |
| a farmyard: a well, a trough, a cart, firewood, a washing line, beehives, a fence, a cottage | [the farms](look/kits/farms.jpg) |
| a camp by a road, a wagon, a rowing boat | [camps](look/kits/camps.jpg); in the snow, [the heights](look/kits/heights.jpg) |
| a garden, a balustrade, a street lantern | [the gardens](look/kits/gardens.jpg) |
| what stands by a door in the north | [the Mark’s things](look/kits/mark-things.jpg) |
| a whole house | [Ironhaven](look/kits/ironhaven-houses.jpg), [the coast](look/kits/coast-houses.jpg), [the Mark](look/kits/mark-houses.jpg) |
| boulders, field stones, a field wall | [the heath](look/kits/heath.jpg) |

## To stand a piece in a room
```js
import { Joiner, W, SURF } from './ironhaven-rooms-joinery.js';   // in a room's own file: see ironhaven-rooms-sworn.js
const K = new Joiner(zone, 3930);              // zone and g are handed to the room's `build`; the number is any seed
K.lit([{ x: 0, y: 1.8, z: 0, r: 3 }]);         // where its light is, BEFORE anything is drawn: things are shaded by it
K.at(0, 0, 0);                                 // the middle of the floor
K.barrel(-1.65, -1.65);                        // in a corner
K.lantern(0, 1.86, 0, 0.3);                    // y is the lantern's foot: 1.86 + 0.44 + 0.3 is a ceiling at 2.6
K.sub(-1.8, 0, 0, Math.PI / 2, () => K.bench(0, 0, 0.8));   // along the west wall, its front to the room
return K.done(g, 'my-room');
```
- **Which way.** `x` runs to the right, `z` comes toward you, `y` is up. A piece’s front is toward +z unless its row says otherwise, and its back goes to a wall at −z. A turn (`yaw`, in radians) brings the front round from +z to +x: π/2 for the west wall, −π/2 for the east, π for the near one.
- A piece with no `yaw` of its own is turned with `K.sub(x, y, z, yaw, () => …)`, which puts the kit back after. The first kit alone has not got `sub`; the joinery and all built on it have.
- **Sizes in a call are halves**: `hx` is half a width, `hz` half a depth, `r` a radius. `h` is a whole height. The table shows each call as the sheet made it beside what it came to, so the two can be compared.
- **Hung things differ**: for one `y` is the foot, for another the middle or the top. Their rows say from what height to what height the sheet’s own call came.
- **A flame drawn is not a light.** A lamp or a candle is only its shape. The room gives light by `K.lit`, and by the `glows` its `build` returns.
- **Which class.** Ironhaven’s and the vale’s rooms begin with the joinery (`Joiner`), which has all of the first kit in it. The capital’s, Portclare’s and the Mark’s kits have both in them as well. Out of doors a piece stands itself on the ground.

## To read a row
- **The size** is measured from the piece as the sheet draws it. Where a line `z −0.30 to 0.24` follows, the piece’s place is not its middle: with the call shown it goes that far back and that far forward. Keep the back one clear of the wall.
- **Solid:** a body is stopped by it; **stood on:** one can land on it. `no` is right for a mug; for anything larger give the room its own `K.solid`. What is solid can be a little smaller than what is drawn.
- **Used in** counts the files of each region that call it by name, found by searching. A common word (`table`, `door`) can be counted once too often. *Nobody yet*: it works, but no place has proved it.
- Words in *italics* after a call are a second look of the same piece.
- The kits are frozen: call them, never change them.

**To draw it all again** after a kit changes: `node tools/kits.mjs` (half a minute). It stops with the name of any new piece that has no line in `tools/kits-list.js`. Write nothing by hand between the two marks: it is written over.

## The kits
<!-- kits: written by tools/kits.mjs from here -->

### Rooms: the first kit
Dark oak, limewash and iron. Every furnished room but the Herald’s is built on it, for the three kits after it add to this one.

`src/world/ironhaven-rooms-kit.js`, class `Kit` · [the sheet](look/kits/rooms.jpg)

```js
const K = new Joiner(zone, seed).at(0, 0, 0);  K.lit([{ x, y, z, r }]);  … return K.done(g, 'name');
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `table(x, z, hx, hz = 0.45, h = 0.78, { trestle = true } = {})` | A plank table on trestles | 1.8 × 0.89 × 0.78<br>`table(0, 0, 0.9)` | solid, stood on | Coast 18, Ironhaven 10, Mark 5 |
| `table(x, z, hx, hz = 0.45, h = 0.78, { trestle = true } = {})` *trestle: false* | The same on four legs | 1.2 × 0.89 × 0.78<br>`table(0, 0, 0.6, 0.45, 0.78, { trestle: false })` | solid, stood on | Coast 18, Ironhaven 10, Mark 5 |
| `bench(x, z, hx, hz = 0.16, h = 0.46)` | A plain bench to go by a table | 1.6 × 0.32 × 0.46<br>`bench(0, 0, 0.8)` | solid, stood on | Coast 12, Ironhaven 7, Mark 5 |
| `stool(x, z, h = 0.5, r = 0.17)` | A three-legged stool | 0.36 × 0.36 × 0.50<br>`stool(0, 0)` | solid, stood on | Coast 12, Ironhaven 9, Mark 7 |
| `chair(x, z, yaw = 0, { arms = false, ink = W.crimson } = {})` | A plain chair. Its back is to −z | 0.50 × 0.42 × 1.0<br>`chair(0, 0, 0)` | solid, stood on | Ironhaven 7, Coast 7, Mark 1 |
| `chair(x, z, yaw = 0, { arms = false, ink = W.crimson } = {})` *arms* | A deep chair with arms and a cushion, `ink` its cloth | 0.73 × 0.63 × 1.2<br>`chair(0, 0, 0, { arms: true })`<br>z −0.30 to 0.33 | solid, stood on | Ironhaven 7, Coast 7, Mark 1 |
| `settle(x, z, yaw, hx = 0.85, h = 1.55)` | A high-backed seat for two by a fire. Its back is to −z | 1.8 × 0.54 × 1.6<br>`settle(0, 0, 0)`<br>z −0.30 to 0.24 | solid, stood on | Ironhaven 4, Mark 4, Coast 3 |
| `shelves(x0, x1, z0, z1, ys, step, fill)` | Open shelves against a wall; `fill(x, y, z, i)` puts a thing at each step | 1.5 × 0.27 × 1.6<br>z −0.15 to 0.12 | no | Coast 16, Ironhaven 6, Mark 6 |
| `barrel(x, z, r = 0.32, h = 0.9, y = 0)` | An upright barrel with iron hoops | 0.64 × 0.64 × 0.90<br>`barrel(0, 0)` | solid, stood on | Coast 13, Ironhaven 6, Mark 6 |
| `cask(x, y, z, r, hl)` | A cask on its side with a tap, its head to +z. Put a rack or a block under it | 0.65 × 0.97 × 0.63<br>`cask(0, 0.34, 0, 0.32, 0.42)`<br>z −0.42 to 0.55 | no | Coast 3, Ironhaven 1, Mark 1 |
| `lantern(x, y, z, drop = 0.6, s = 1)` | A hanging lantern. `y` is its **foot**; it is 0.44 high, and the chain goes `drop` above that: for a ceiling at `c`, `drop` = c − y − 0.44 | 0.32 × 0.28 × 0.94<br>`lantern(0, 1.9, 0, 0.5)`<br>from 1.90 up to 2.84 | no | Ironhaven 10 |
| `wheel(x, y, z, r, top, n = 12)` | A hanging iron wheel of candles, for a hall. `top` is the ceiling | 1.7 × 1.6 × 1.1<br>`wheel(0, 2.3, 0, 0.8, 3.1)`<br>from 2.18 up to 3.30 | no | Ironhaven 5, Mark 3 |
| `candle(x, y, z, k = 0.16)` | One candle, lit | 0.05 × 0.05 × 0.25<br>`candle(0, 0, 0)` | no | Coast 18, Ironhaven 11, Mark 5 |
| `mug(x, y, z, s = 1)` | A mug: pewter, clay or wood, as it falls | 0.12 × 0.10 × 0.12<br>`mug(0, 0, 0)` | no | Coast 12, Ironhaven 10, Mark 6 |
| `bottle(x, y, z)` | A bottle, in one of four colours | 0.09 × 0.09 × 0.31<br>`bottle(0, 0, 0)` | no | Coast 7, Ironhaven 5, Mark 4 |
| `jug(x, y, z, ink = W.clay)` | A clay jug | 0.20 × 0.19 × 0.25<br>`jug(0, 0, 0)` | no | Coast 14, Ironhaven 9, Mark 6 |
| `plate(x, y, z, on = 0)` | A plate: `on` 0 empty, 1 bread, 2 cheese, 3 a wooden one with meat | 0.24 × 0.23 × 0.09<br>`plate(0, 0, 0, 1)` | no | Ironhaven 9, Coast 8, Mark 3 |
| `rug(x, z, hx, hz, ink = W.crimson, edge = W.gold, y = 0.012)` | A rug with a border | 1.8 × 1.2 × 0.01<br>`rug(0, 0, 0.9, 0.6)` | no | Coast 11, Ironhaven 8, Mark 4 |
| `picture(x, y, z, hx, hy, inks)` | A framed picture in bands of colour | 0.72 × 0.05 × 0.88<br>`picture(0, 1.5, 0, 0.3, 0.38, [W.blue, W.cream, W.green])`<br>from 1.06 up to 1.94<br>z 0.00 to 0.05 | no | Ironhaven 5, Coast 3 |
| `banner(x, y, z, hx, h, ink, sign = W.gold)` | A hung cloth, its foot cut to a point, with a wheel on it | 0.84 × 0.07 × 1.6<br>`banner(0, 2.3, 0.01, 0.3, 1.3, W.crimson)`<br>from 0.76 up to 2.34<br>z −0.02 to 0.05 | no | Ironhaven 6, Coast 1 |
| `spokes(x, y, z, r, ink = W.gold, surf = SURF.plain, d = 0)` | The inn’s wheel sign, flat on a wall | 0.70 × flat × 0.70<br>`spokes(0, 1.6, 0.01, 0.35)`<br>from 1.25 up to 1.95 | no | Coast 2, Ironhaven 1 |
| `logs(x, y, z, r = 0.8, wide = 0.9)` | A wood fire on a hearth. The game’s flames are added in the room | 1.4 × 1.4 × 0.48<br>`logs(0, 0, 0)` | no | Coast 2, Ironhaven 1, Mark 1 |
| `window([x0, x1, y0, y1], z, s, { lights = 2, th = 0.5, badge = null, sill = true } = {})` | A leaded window with an oak frame and a sill (drawn here in its wall) | 2.4 × 0.60 × 2.8<br>z −0.50 to 0.10 | no | Ironhaven 8 |
| `wall(x0, x1, y0, y1, z, s, holes = [], th = 0.5, n = 1.1)` | A stretch of wall with holes left for windows and doors. Draws only: give it its `solid` | 3.2 × 0.50 × 2.8<br>`wall(-1.6, 1.6, 0, 2.8, 0, 1, [[-0.9, -0.1, 0, 2.1], [0.5, 1.1, 1.1, 2]])`<br>z −0.50 to 0.00 | no | Ironhaven 13, Coast 7, Mark 2 |
| `boards(x0, x1, z0, z1, y, wide = 0.28, along = 'x', inks = [W.board, W.board2, W.board3], up = 1)` | A floor of boards, each its own shade | 2.0 × 1.6 × 0.01<br>`boards(-1, 1, -0.8, 0.8, 0)` | no | Ironhaven 7, Coast 4, Mark 2 |
| `beam(a, b, w, h)` | A timber from one point to another | 2.0 × 0.18 × 0.22<br>`beam([-1, 2, 0], [1, 2, 0], 0.18, 0.22)`<br>from 1.89 up to 2.11 | no | Coast 20, Ironhaven 11, Mark 9 |
| `bend(pts, w, h)` | A bent timber through several points: a brace, a crook | 1.1 × 0.16 × 0.98<br>`bend([[-0.6, 1.2, 0], [-0.5, 1.7, 0], [-0.2, 2, 0], [0.4, 2.1, 0]], 0.14, 0.16)`<br>from 1.20 up to 2.18 | no | Coast 12, Ironhaven 7, Mark 2 |

Left out: `at` `w` `ink` `lit` `b` `solid` `top` `sheet` `shellOf` `done` (the pen itself: where one stands, its colour, a plain block, what is solid, the finish); `flame` `lick` `embers` (fire: the flame on a wick, the flames over a hearth, a bed of coals. Drawn by `done`, on the room’s own fire meshes); `spokesAt` (`spokes`, carved small on a beam); `W` (its colours).

### Rooms: the joinery
What was added to the first kit: storage, arms, cloth, stairs, arches, a chimney. Use this class, not the one under it.

`src/world/ironhaven-rooms-joinery.js`, class `Joiner`, over *Rooms: the first kit* · [the sheet](look/kits/joinery.jpg)

```js
const K = new Joiner(zone, seed).at(0, 0, 0);   // and every piece of the sheet before
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `kist(x, z, hw = 0.4, hd = 0.23, h = 0.42, ink = W.oak3, y = 0)` | A chest that is only furniture (it does not open). Its front is to +z | 0.83 × 0.51 × 0.43<br>`kist(0, 0)` | solid, stood on | Coast 12, Mark 6, Ironhaven 4 |
| `sack(x, z, r = 0.26, h = 0.55, y = 0, ink = 0x9a8a68)` | A full sack, tied | 0.50 × 0.51 × 0.55<br>`sack(0, 0)` | solid | Coast 9, Ironhaven 4, Mark 4 |
| `basket(x, y, z, r = 0.24, h = 0.24, full = null)` | A woven basket; `full` a colour to heap in it | 0.49 × 0.50 × 0.28<br>`basket(0, 0, 0, 0.24, 0.24, 0xa8763c)` | no | Coast 10, Ironhaven 7, Mark 4 |
| `bucket(x, y, z, r = 0.16, h = 0.28, water = false)` | A wooden bucket, with or without water | 0.33 × 0.31 × 0.45<br>`bucket(0, 0, 0, 0.16, 0.28, true)` | solid | Coast 13, Ironhaven 8, Mark 1 |
| `coil(x, y, z, r = 0.2, hung = false, ink = 0x9c8658)` | A coil of rope on the floor, or `hung` on a wall | 0.43 × 0.42 × 0.09<br>`coil(0, 0, 0)` | no | Coast 10, Ironhaven 3, Mark 1 |
| `boots(x, y, z, a = 0)` | A pair of boots | 0.26 × 0.24 × 0.31<br>`boots(0, 0, 0)` | no | Mark 5, Ironhaven 4, Coast 4 |
| `book(x, y, z, a = 0, ink = W.crimson, s = 1)` | A shut book | 0.18 × 0.24 × 0.04<br>`book(0, 0, 0)` | no | Ironhaven 5, Coast 5 |
| `open(x, y, z, a = 0)` | A book lying open | 0.38 × 0.26 × 0.03<br>`open(0, 0, 0)` | no | Coast 10, Ironhaven 7, Mark 3 |
| `helm(x, y, z, a = 0, s = 1)` | A helmet, to stand on a shelf | 0.33 × 0.31 × 0.23<br>`helm(0, 0, 0)` | no | Ironhaven 2, Coast 1 |
| `sword(x, y, z, l = 0.95, up = false)` | A sword against a wall, point down | 0.20 × 0.04 × 0.99<br>`sword(0, 1.6, 0.04)`<br>from 0.82 up to 1.81<br>z 0.02 to 0.06 | no | Ironhaven 3 |
| `shield(x, y, z, r, ink = W.crimson, kind = 0)` | A round shield on a wall | 0.72 × 0.15 × 0.70<br>`shield(0, 1.5, 0.05, 0.36)`<br>from 1.15 up to 1.85<br>z 0.04 to 0.19 | no | Ironhaven 4, Mark 1 |
| `spear(x, z0, z1, h = 2.35, kind = 0)` | A spear or other long arm leant on a wall, `kind` its head | 0.09 × 0.32 × 2.3<br>`spear(0, 0.3, 0.04)`<br>z −0.00 to 0.32 | no | Ironhaven 2, Coast 1 |
| `sconce(x, y, z, ink = W.brass)` | A candle on a brass bracket, its plate to the wall (−z), lit | 0.14 × 0.30 × 0.34<br>`sconce(0, 1.7, 0)`<br>from 1.58 up to 1.92<br>z −0.05 to 0.25 | no | Ironhaven 4, Coast 1, Mark 1 |
| `drape(x0, x1, y, h, z, ink, ink2 = null, gather = 0.09)` | A curtain gathered on a rail | 1.2 × 0.10 × 1.9<br>`drape(-0.6, 0.6, 2.1, 1.9, 0.05, W.crimson)`<br>from 0.20 up to 2.10<br>z 0.00 to 0.10 | no | Coast 3, Ironhaven 1 |
| `hung(a, b, h, ink, folds = 5)` | Cloth folded over a line | 1.0 × 0.08 × 0.73<br>`hung([-0.5, 1.7, 0], [0.5, 1.7, 0], 0.7, 0x8d8268)`<br>from 0.97 up to 1.70 | no | Ironhaven 6, Coast 3 |
| `heap(x, y, z, a, b, h, ink, seed = 1)` | Cloth let fall in a mound: a rumpled bed, a dropped cloak | 0.96 × 0.82 × 0.19<br>`heap(0, 0, 0, 0.5, 0.35, 0.18, W.blue)` | no | Coast 8, Ironhaven 4, Mark 1 |
| `door(x, y, z, hw, h, { leaves = 1, ink = null, frame = W.oak, stone = false } = {})` | A shut door of planks and iron in its frame, one leaf or two. Not solid: the wall is | 1.5 × 0.15 × 2.3<br>`door(0, 0, 0, 0.5, 2.05)`<br>z 0.00 to 0.15 | solid | Ironhaven 10, Coast 5, Mark 4 |
| `chimney(x, hw, d, top, ow, oh, r, { y = 0, look = 'stone', taper = 0.75, shelf = 0.3, fire = true } = {})` | A chimney breast with its fireplace, the fire lit | 2.3 × 1.5 × 2.7<br>`chimney(0, 0.95, 0.55, 2.7, 1.1, 1.0, 0.8)`<br>z −0.30 to 1.15 | solid, stood on | Ironhaven 7, Mark 1, Coast 1 |
| `flight(x0, x1, z0, z1, y0, y1, n, { ink = W.board, riser = W.oak3, string = W.oak, under = null } = {})` | A wooden stair, climbed as it is drawn | 1.0 × 2.6 × 2.2<br>`flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11)` | solid, stood on | Ironhaven 2 |
| `rail(a, b, { h = 0.92, gap = 0.14, ink = W.oak3, cap = W.oak, solid = true, ends = 3 } = {})` | A rail of turned balusters between two newels | 2.0 × 0.20 × 1.2<br>`rail([-0.9, 0, 0], [0.9, 0, 0])` | solid | Coast 19, Mark 4, Ironhaven 2 |
| `baluster(x, y, z, h, ink = W.oak3)` | One turned baluster | 0.06 × 0.06 × 0.90<br>`baluster(0, 0, 0, 0.9)` | no | only inside its own kit |
| `newel(x, y, z, h, ink = W.oak)` | One newel post with its ball | 0.20 × 0.20 × 1.2<br>`newel(0, 0, 0, 1.05)` | no | only inside its own kit |
| `planks(x0, x1, y0, y1, z, ink = W.board2, wide = 0.19, th = 0.04)` | Boards on end along a wall: wainscot, a partition’s face | 1.8 × 0.04 × 1.1<br>`planks(-0.9, 0.9, 0, 1.1, 0.02)`<br>z 0.02 to 0.06 | no | Ironhaven 3, Coast 3, Mark 2 |
| `pillar(x, z, r, h)` | An eight-sided stone pillar | 0.86 × 0.86 × 2.9<br>`pillar(0, 0, 0.26, 2.9)` | solid | Ironhaven 2 |
| `head(xc, hw, ys, yt, z, s, th, { point = false, n = 10, ring = 0 } = {})` | The arched head of an opening `wall` left square (drawn here in its wall) | 2.6 × 0.55 × 2.9<br>z −0.50 to 0.05 | no | Ironhaven 2, Coast 2 |
| `groin(x0, x1, z0, z1, ys, rise, ink = W.lime, rib = W.dress, n = 10)` | A groined vault over a square, with ribs | 3.3 × 3.3 × 1.2<br>`groin(-1.5, 1.5, -1.5, 1.5, 1.6, 1.1)`<br>from 1.52 up to 2.75 | no | Ironhaven 1 |
| `arcRib(a, b, ys, rise, w = 0.26, h = 0.24, n = 10)` | One rib of a vault | 2.8 × 0.26 × 1.1<br>`arcRib([-1.3, 0], [1.3, 0], 1.4, 1)`<br>from 1.32 up to 2.46 | no | Ironhaven 2 |

Left out: `sub` `round` `whole` `shellOf` (the pen: a frame within a frame, solid all round); `deck` (an upper floor as it is stood on, not drawn: lay `boards` on it); `SURF` `W` `roll` (its surfaces and colours, and a seeded roll).

### Rooms of the capital (Gilded Coast)
The two sheets before in driftwood, paint and tile, and what lies about in a warm port. Its light is laid on by `K.lamp`.

`src/world/coast-rooms-kit.js`, class `Port`, over *Rooms: the joinery* · [the sheet](look/kits/coast-rooms.jpg)

```js
const K = new Port(zone, h, seed, 'sun');   // h: the house’s sheet. Ends: return K.close(g, 'coast-inn', {});
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `crate(x, z, hx, hz, h, { y = 0, yaw = 0, ink = W.board2, bands = true } = {})` | A slatted crate, stood on; `ink` its paint | 0.83 × 0.63 × 0.50<br>`crate(0, 0, 0.4, 0.3, 0.5)` | solid, stood on | Coast 5, Mark 1 |
| `bale(x, z, hx, hz, h, { y = 0, yaw = 0, ink = 0xb8a47c } = {})` | A roped bale in sacking, stood on | 1.0 × 0.75 × 0.60<br>`bale(0, 0, 0.5, 0.35, 0.6)` | solid, stood on | Coast 1, Mark 1 |
| `tun(x, z, r, hl, { yaw = 0, y = 0 } = {})` | A great cask lying in a cradle, its head to +z, climbed onto | 1.1 × 1.5 × 1.2<br>`tun(0, 0, 0.55, 0.7)`<br>z −0.70 to 0.83 | solid, stood on | Mark 3, Coast 1 |
| `amphora(x, y, z, h = 0.9, ink = C.clay, solid = true)` | A tall clay jar with two handles | 0.37 × 0.37 × 0.90<br>`amphora(0, 0, 0)` | solid | Coast 3, Mark 1 |
| `lemons(x, y, z, r = 0.16, n = 8)` | A bowl of lemons | 0.31 × 0.32 × 0.19<br>`lemons(0, 0, 0)` | no | Coast 5, Mark 3 |
| `lemon(x, y, z, s = 1)` | One lemon | 0.07 × 0.06 × 0.07<br>`lemon(0, 0, 0)` | no | Coast 2 |
| `bunch(x, y, z, kind = 0, s = 1)` | A hanging bunch: 0 thyme, 1 bay, 2 garlic, 3 red peppers, 4 lavender | 0.24 × 0.25 × 0.62<br>`bunch(0, 2, 0, 0)`<br>from 1.58 up to 2.20 | no | Coast 4, Mark 1 |
| `fishOf(x, y, z, s = 1, flat = false, ink = C.fish)` | A fish, hung by its tail or laid `flat` | 0.52 × 0.12 × 0.04<br>`fishOf(0, 0.02, 0, 1, true)` | no | Mark 4, Coast 1 |
| `net(a, b, drop, { sag = 0.12, n = 14, m = 9, ink = C.net, corks = true, swag = 0.12, lean = 0 } = {})` | A net hung between two points, with corks | 1.8 × 0.16 × 1.1<br>`net([-0.9, 2, 0], [0.9, 2, 0], 1.1)`<br>from 0.90 up to 2.02<br>z −0.04 to 0.12 | no | Coast 4, Mark 3 |
| `float(x, y, z, r = 0.1, ink = C.glass)` | A glass float in its netting | 0.21 × 0.19 × 0.21<br>`float(0, 0.1, 0)` | no | Coast 3, Mark 2 |
| `pot(x, y, z, yaw = 0, s = 1)` | A lobster pot | 0.68 × 0.46 × 0.31<br>`pot(0, 0, 0)` | no | Coast 2 |
| `oar(a, b, blade = true)` | An oar, or a bare spar | 1.8 × 0.20 × 0.05<br>`oar([-0.9, 0.05, 0], [0.9, 0.05, 0.1])`<br>z −0.02 to 0.17 | no | Coast 5, Mark 2 |
| `block(x, y, z, s = 1)` | A pulley block | 0.10 × 0.15 × 0.25<br>`block(0, 0.12, 0)` | no | Coast 4 |
| `fake(x, y, z, r, n = 4, ink = C.rope, th = 0.06)` | Rope laid down in a heaped coil | 0.66 × 0.66 × 0.21<br>`fake(0, 0, 0, 0.3)` | no | Coast 3, Mark 1 |
| `ship(x, y, z, yaw, s = 0.8, drop = 0.4)` | A model ship hung on threads | 0.80 × 0.32 × 0.62<br>`ship(0, 1.8, 0, 0)`<br>from 1.66 up to 2.28 | no | Coast 2, Mark 2 |
| `cage(x, y, z, drop = 0.4, bird = 0xc9a227)` | A hanging cane cage with a finch | 0.36 × 0.35 × 0.89<br>`cage(0, 1.7, 0)`<br>from 1.70 up to 2.59 | no | Coast 3 |
| `hammock(a, b, sag = 0.55, ink = C.sail, w = 0.36)` | A hammock between two hooks. Nobody can lie in it | 2.4 × 0.72 × 0.48<br>`hammock([-1.2, 1.6, 0], [1.2, 1.6, 0])`<br>from 1.12 up to 1.60 | no | Mark 3, Coast 1 |
| `chart(x, y, z, hx, hy, { frame = true, lon = 0, lat = 3, span = 58 } = {})` | A chart of the three islands on a wall | 1.3 × 0.04 × 0.88<br>`chart(0, 1.5, 0.02, 0.6, 0.4)`<br>from 1.06 up to 1.94<br>z 0.00 to 0.04 | no | Coast 4, Mark 2 |
| `wash(a, b, inks, h = 0.7)` | A line of washing or of flags | 2.4 × 0.08 × 0.81<br>`wash([-1.2, 2, 0], [1.2, 2, 0], [0xd8ccb0, 0x4d7180, 0xd3a98a, 0xd8ccb0])`<br>from 1.20 up to 2.01 | no | Coast 4, Mark 4 |
| `lantern(x, y, z, drop = 0.6, s = 1)` | The hanging lantern, `y` its foot. Its chain is cut or drawn out to the ceiling over it by itself | 0.32 × 0.28 × 0.94<br>`lantern(0, 1.9, 0, 0.5)`<br>from 1.90 up to 2.84 | no | Coast 15 |
| `louvre(x0, x1, y0, y1, z)` | A louvred shutter in a wall’s plane | 0.70 × 0.04 × 1.2<br>`louvre(-0.35, 0.35, 0.9, 2.1, 0)`<br>from 0.90 up to 2.10 | no | only inside its own kit |
| `ajar(x, y0, y1, w, th, s)` | A shutter leaf folded back in a window’s side | 0.04 × 0.30 × 1.2<br>`ajar(0, 0.9, 2.1, 0.45, 0.3, 1)`<br>from 0.89 up to 2.10<br>z −0.55 to −0.25 | no | only inside its own kit |
| `hatch(o, th)` | A warehouse hatch, its doors open and a bar to lean on | 1.3 × 0.72 × 2.7<br>`hatch({ u: 0, w: 1.3, sill: 0, head: 2.1, y0: 0, y1: 2.1 }, 0.35)`<br>z −0.90 to −0.18 | solid | only inside its own kit |
| `leafDoor(o, { ink = this.paint \|\| C.sea, arch = false } = {})` | The street door from inside: two painted leaves, shut | 1.8 × 0.15 × 2.4<br>`leafDoor({ u: 0, w: 1.4, head: 2.2, sill: 0 })`<br>z −0.16 to −0.01 | solid | Coast 14 |
| `pavers(x0, x1, z0, z1, y = 0.004, size = 0.34, inks = C.terra, surf = SURF.plain)` | A floor of square clay tiles | 2.0 × 1.6 × 0.01<br>`pavers(-1, 1, -0.8, 0.8)` | no | Coast 9, Mark 3 |
| `tiles(u0, u1, y0, y1, z = 0.012, size = 0.19, a = C.tile, b = C.tileblue, skip = [])` | Glazed tiles on a wall, white and blue | 1.8 × 0.02 × 1.1<br>`tiles(-0.9, 0.9, 0, 1.1)` | no | Coast 3 |
| `ceiling(x0, x1, z0, z1, y, { joist = 'z', paint = C.lime, beams = W.oak3, gap = 0.62, lid = true } = {})` | A limewashed ceiling on joists | 2.6 × 2.0 × 0.47<br>`ceiling(-1.3, 1.3, -1, 1, 2.6)`<br>from 2.45 up to 2.92 | no | Coast 5 |
| `storey(y, rects, { along = 'x', wide = 0.24, joist = 'z', under = 0.3, paint = C.lime, beams = W.oak3, gap = 0.62, floor = true, ceil = true, inks } = {})` | A floor of boards with the ceiling under it | 2.6 × 2.0 × 0.28<br>`storey(2.6, [[-1.3, 1.3, -1, 1]])`<br>from 2.32 up to 2.60 | solid, stood on | Coast 15, Mark 3 |
| `flight(x0, x1, z0, z1, y0, y1, n, o)` | The joinery’s stair, here a floor one climbs from below | 1.0 × 2.6 × 2.2<br>`flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11)` | solid, stood on | Mark 4, Coast 1 |
| `tread(x0, x1, z0, z1, y0, y1, n, o = {})` | The same with painted tiles on its risers | 1.0 × 2.6 × 2.2<br>`tread(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11)` | solid, stood on | Coast 13 |

Left out: `mesher` `take` `home` `light1` `anchorAt` `into` `shellOf` `thin` `dark` `lamp` `face` `sunny` `close` (the pen, the light and the finish); `shell` (the four walls of a whole house with the windows its street has: see any `coast-rooms-*.js`); `ball` (a plain ball, for fruit and the like); `rowOf` `planOf` (a room’s own line, for `coast-rooms-city.js`); `C` `LIGHT` `SURF` `W` `roll` `DAY` (colours, light and rolls).

### Rooms of Portclare (Gilded Coast)
The joinery in grey, salt-worn wood and damp plaster, for the half-empty fishing town. Another `Port` than the one before.

`src/world/coast-rooms-port-kit.js`, class `Port`, over *Rooms: the joinery* · [the sheet](look/kits/portclare-rooms.jpg)

```js
export const build = room(turn, (K, g, zone) => { K.on(x, y, z, yaw); … });   // K.on, never K.at
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `crate(x, z, y, s = 0.4, h = 0.7, yaw = 0, ink = null)` | A plain grey crate, stood on | 0.90 × 0.90 × 0.71<br>`crate(0, 0, 0)` | solid, stood on | Coast 6 |
| `bale(x, z, y, hx = 0.6, hz = 0.45, h = 0.8, yaw = 0)` | A bale of hemp in its bands, stood on | 1.2 × 0.93 × 0.81<br>`bale(0, 0, 0)` | solid, stood on | Coast 1 |
| `ladder(x, y0, y1, z0, z1, hw = 0.24)` | A ladder to look at, not to climb | 0.53 × 0.58 × 2.4<br>`ladder(0, 0, 2.4, 0.5, 0)`<br>z −0.04 to 0.54 | no | Coast 1 |
| `net(a, b, drop, ink = P.net, sag = 0.35)` | A hung net, sagging | 1.8 × 0.11 × 1.7<br>`net([-0.9, 2, 0], [0.9, 2, 0], 1.3)`<br>from 0.35 up to 2.02 | no | Coast 5 |
| `rope(pts, r = 0.035, ink = P.rope)` | Rope through a line of points | 1.6 × 0.37 × 0.07<br>`rope([[-0.8, 0.04, 0], [-0.3, 0.04, 0.2], [0.2, 0.04, -0.1], [0.8, 0.04, 0.1]])`<br>z −0.13 to 0.23 | no | Coast 1 |
| `hang(a, b, sag, r = 0.03, ink = P.rope, n = 8)` | A rope slung between two points | 1.8 × 0.06 × 0.45<br>`hang([-0.9, 2, 0], [0.9, 2, 0], 0.4)`<br>from 1.57 up to 2.02 | no | Coast 3 |
| `pegs(a, b, y, gap, full)` | A rail of pegs on a wall; `full(i)` hangs a thing on one | 1.6 × 0.20 × 0.12<br>from 1.54 up to 1.66<br>z 0.00 to 0.20 | no | Coast 5 |
| `worn(x, z, hw, hd, y)` | The pale worn middle of a bench’s top, laid over a bench | 1.2 × 0.28 × flat<br>`worn(0, 0, 0.6, 0.14, 0.465)` | no | Coast 3 |
| `way(x, h = 2.2, hw = 0.55, ink = P.blue, y = 0)` | The way out: a door of tarred boards, its bar, a step and a mat | 1.5 × 0.95 × 2.4<br>`way(0)`<br>z 0.00 to 0.95 | no | Coast 7 |
| `shutter([x0, x1, y0, y1, how], th)` | What stands in a window: ‘open’ panes, ‘shut’ shutters, or ‘board’ed up | 1.0 × 0.32 × 1.1<br>`shutter([-0.4, 0.4, 1, 2, 'open'], 0.3)`<br>from 0.93 up to 2.05<br>z −0.23 to 0.09 | no | Coast 1 |
| `damp(a, b, y0, h, holes = [], ink = P.lime, surf = SURF.plaster, z = 0.012)` | The wet and the salt rising in a plaster wall | 3.0 × flat × 1.9<br>`damp(-1.5, 1.5, 0, 1.1)` | no | Coast 1 |
| `pale(x, y, w, h, ink = P.lime, surf = SURF.plaster)` | A pale patch and a nail, where a picture was | 0.70 × 0.04 × 0.90<br>`pale(0, 1.5, 0.3, 0.4)`<br>from 1.05 up to 1.95<br>z 0.01 to 0.05 | no | Coast 7 |
| `walls({ x0, x1, z0, z1, y0 = 0, y1, th = 0.4, ink = P.lime, surf = SURF.plaster, win = {}, damp = 1.1, sides = 'nsew', floor = y0 })` | Four plastered walls with their windows and the damp in them, solid | 4.4 × 3.6 × 2.6<br>z −2.00 to 1.60 | solid | Coast 6 |
| `deckBoards(x0, x1, z0, z1, y, along = 'z', wide = 0.24)` | A floor of old grey boards | 2.0 × 1.6 × 0.01<br>`deckBoards(-1, 1, -0.8, 0.8, 0)` | no | Coast 6 |
| `flags(x0, x1, z0, z1, y, ink = P.flag)` | A floor of stone flags | 2.0 × 1.6 × flat<br>`flags(-1, 1, -0.8, 0.8, 0)` | no | Coast 4 |
| `over(x0, x1, z0, z1, y, { along = 'x', gap = 0.9, d = 0.2, w = 0.13 } = {})` | The underside of the floor above: boards on joists | 2.6 × 2.0 × 0.20<br>`over(-1.3, 1.3, -1, 1, 2.6)`<br>from 2.40 up to 2.60 | no | Coast 5 |
| `rafters(hx, z0, z1, eave, ridge, { gap = 1.1, sky = 0, seed = 1 } = {})` | A pitched roof from within | 3.6 × 3.0 × 1.5<br>`rafters(1.8, -1.5, 1.5, 1.6, 3)`<br>from 1.47 up to 3.00 | no | Coast 4 |
| `flight(...a)` | The joinery’s stair, here come at from below | 1.0 × 2.6 × 2.2<br>`flight(-0.5, 0.5, 1.2, -1.2, 0, 2.1, 11)` | solid, stood on | Coast 5 |

Left out: `pt` `on` `pools` `glow` `chest` `spot` `loose` `side` `sunny` `dirIn` `well` `part` `inside` `room` (the frame, the light and the row of a room); `lamp` (the kit’s `lantern`, and the light it gives); `strand` (one thin line); `tread` (a `deck` that is one low step: not drawn); `water` (the sea under a floor, one mesh that moves); `P` `SURF` `Mesher` `W` `G` `DAY` `v3` `w3` `say` (colours, and what the rooms share).

### Shared by the old town’s rooms (Gilded Coast)
Not a kit: pieces one room made and its neighbours borrow. It has the plain bed.

`src/world/coast-rooms-lane.js` · [the sheet](look/kits/lane.jpg)

```js
cot(K, x, z, { ink });   // functions; K is the capital’s `Port`
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `cot(K, x, z, { hw = 0.45, hl = 0.98, ink = C.sage, stripe = C.sail, top = 0.46, wood = W.oak3, head = 0.9, y = 0, n = 1, legs = true } = {})` | A plain bed made up with a blanket, its head to −z; wide enough for two with `hw: 0.7, n: 2` | 0.97 × 2.0 × 0.90<br>`cot(K, 0, 0)` | solid, stood on | Coast 4 |
| `cot(K, x, z, { hw = 0.45, hl = 0.98, ink = C.sage, stripe = C.sail, top = 0.46, wood = W.oak3, head = 0.9, y = 0, n = 1, legs = true } = {})` *legs: false* | The same as a box of boards: a bunk, or a pallet on the floor | 0.94 × 2.0 × 0.32<br>`cot(K, 0, 0, { legs: false, top: 0.3 })` | solid, stood on | Coast 4 |
| `cat(K, x, y, z, yaw = 0.7, ink = 0x35302c, s = 1, white = null)` | A cat asleep | 0.43 × 0.35 × 0.19<br>`cat(K, 0, 0, 0)`<br>z −0.12 to 0.23 | no | Coast 1 |
| `scallop(K, x, y, z, s = 0.06, yaw = 0, ink = 0xe2cdb4, thread = 0)` | A scallop shell, on a thread or a wall | 0.11 × 0.01 × 0.07<br>`scallop(K, 0, 0.1, 0)` | no | Coast 1 |
| `rafters(K, H, hx, hz, { wall = C.lime2, boards = 0x8a7452, wood = W.oak3, step = 0.8 } = {})` | A pitched roof from under, with its gables | 5.1 × 5.0 × 2.3<br>`rafters(K, { ridge: 'z', w: 5, d: 5, E: 2.4, top: 4.6 }, 2.5, 2.5)`<br>from 2.07 up to 4.39 | no | Coast 3 |

Left out: `sideDoor` `sideLeaf` `outdoors` (a second door in a house of the street, in and out); `pitch` `disc` `roll` (sums, and a round face).

### Shared by Portclare’s rooms (Gilded Coast)
Not a kit either: what Portclare’s houses, shops and inn borrow from one another.

`src/world/coast-rooms-port-home.js` · [the sheet](look/kits/portclare-shared.jpg)

```js
counter(K, -2.2, 1.3, -1.1);   // functions; K is Portclare’s `Port`
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `cot(K, x, z, y, yaw, cover = P.blue, hx = 0.48)` | A bed of grey planks with a straw tick and a blanket | 1.0 × 2.0 × 0.95<br>`cot(K, 0, 0, 0, 0)` | solid, stood on | Coast 2 |
| `counter(K, x0, x1, z, d = 0.6, h = 0.95)` | A shop’s counter with a plank top | 2.1 × 0.65 × 0.95<br>`counter(K, -1, 1, 0)` | solid, stood on | Coast 3 |
| `sheeted(K, x, z, y, hx, hz, h, yaw = 0, seat = 0)` | A thing under a dust sheet; `seat` if it is a chair | 1.4 × 1.0 × 0.80<br>`sheeted(K, 0, 0, 0, 0.6, 0.4, 0.8)` | solid | Coast 1 |
| `hearth(K, side, at, x, { hw = 0.95, top = 2.7, fire = true, r = 0.5 } = {})` | A hearth on a wall with a pot over it, burning small | 2.0 × 1.2 × 2.7<br>z −0.12 to 1.10 | solid, stood on | Coast 3 |
| `house(K, { X, Z, h, eave, ridge, e = -1, foot = 2.2, head = -2.2, wide = 0.95, win = {}, winUp = {}, door = 0, ink = P.blue, floor = 'boards', damp = 1.0, flat = false, sky = 1, lime = P.lime, n = 13 })` | The whole inside of a small house: walls, two floors, a roof and its stair | 6.8 × 7.8 × 6.0<br>`house(K, { X: 3, Z: 3.5, h: 2.7, eave: 4.2, ridge: 6 })` | solid, stood on | Coast 1 |

Left out: `locked` `pick` `twoWays` (a locked street door, and a second way out by the roof).

### Rooms of the Mark
Everything of the capital’s rooms in tarred ship’s timber, and furs, fires, and what raiders brought home.

`src/world/mark-rooms-kit.js`, class `Berth`, over *Rooms of the capital (Gilded Coast)* · [the sheet](look/kits/mark-rooms.jpg)

```js
const K = new Berth(zone, seed, yaw);   … return K.close(g, 'mark-inn', {});
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `bunk(x, z, yaw, { l = 2.1, d = 0.95, tiers = 1, y = 0.42, up = 1.15, cloth = [N.silk], cover = [N.red, N.blue], fur = N.fur, post = 0.1, top = null } = {})` | A bed built into a wall, one or more over another, with a curtain | 2.2 × 1.0 × 2.9<br>`bunk(0, 0, 0, { tiers: 2 })`<br>z 0.00 to 1.00 | solid, stood on | Mark 5 |
| `bunk(x, z, yaw, { l = 2.1, d = 0.95, tiers = 1, y = 0.42, up = 1.15, cloth = [N.silk], cover = [N.red, N.blue], fur = N.fur, post = 0.1, top = null } = {})`, one bed | The same as a single bed, boxed in. The plain bed on four legs is `cot`, two sheets up | 2.2 × 0.97 × 1.7<br>`bunk(0, 0, 0, { cloth: [] })`<br>z 0.00 to 0.97 | solid, stood on | Mark 5 |
| `skin(x, y, z, yaw, s = 1.7, ink = N.fur, fleece = false)` | A fur thrown down: bear, elk, or sheep (`fleece`) | 1.7 × 1.2 × 0.04<br>`skin(0, 0, 0, 0)` | no | Mark 7 |
| `tubseat(x, z, yaw, fur = N.fur)` | A seat cut from a cask, with a fur | 0.72 × 0.71 × 0.98<br>`tubseat(0, 0, 0)` | solid, stood on | Mark 5 |
| `vertebra(x, z, yaw = 0, s = 1)` | A whale’s bone to sit on | 0.83 × 0.86 × 0.44<br>`vertebra(0, 0)` | solid, stood on | Mark 4 |
| `gilded(x, z, yaw, ink = N.rose)` | A worn gilt chair out of a palace | 0.55 × 0.52 × 1.2<br>`gilded(0, 0, 0)` | solid, stood on | Mark 6 |
| `fire(x, z, { hx = 1.6, hz = 0.8, kerb = 0.32, r = 0.9, p = 5, reach = 15, n = 1, ink = N.rock2, tiles = false, hi = 0.36 } = {})` | An open hearth in the middle of a floor, lit | 3.8 × 2.2 × 0.53<br>`fire(0, 0)` | solid, stood on | Mark 4 |
| `stove(x, z, top, yaw = 0)` | A stove made of an iron buoy, its pipe up to `top` | 1.5 × 1.6 × 2.8<br>`stove(0, 0, 2.8)`<br>z −0.70 to 0.86 | solid, stood on | Mark 3 |
| `cauldron(x, y, z, r, top)` | An iron pot on three chains from `top` | 0.67 × 0.67 × 1.3<br>`cauldron(0, 0.7, 0, 0.32, 2)`<br>from 0.70 up to 2.00 | no | Mark 3 |
| `lantern(x, y, z, drop = 0.6, s = 1)` | The hanging lantern, as the first kit’s: `y` is its foot | 0.32 × 0.28 × 0.94<br>`lantern(0, 1.9, 0, 0.5)`<br>from 1.90 up to 2.84 | no | nobody yet |
| `crystal(x, y, z, r, top, n = 10)` | A chandelier from a palace | 1.1 × 1.1 × 0.91<br>`crystal(0, 2.1, 0, 0.5, 2.8)`<br>from 1.89 up to 2.80 | no | Mark 2 |
| `bell(x, y, z, r, top, ink = 0x7d6638, rope = 0.9)` | A hung bell with its rope | 0.61 × 0.61 × 2.0<br>`bell(0, 1.5, 0, 0.3, 2.5)`<br>from 0.50 up to 2.50 | no | Mark 4 |
| `lady(x, z, yaw, { coat = N.red, hat = true, y = 0, s = 1 } = {})` | A marble statue wearing coats and a hat | 0.97 × 0.74 × 2.0<br>`lady(0, 0, 0)`<br>z −0.30 to 0.44 | solid | Mark 6 |
| `head(kind, x, y, z, yaw, s = 1, paint = N.blue)` | A ship’s figurehead: ‘lady’, ‘horse’, ‘bird’ or ‘seal’ | 0.69 × 1.2 × 2.5<br>`head('lady', 0, 1, 0, 0)`<br>from 0.00 up to 2.46 | no | Mark 4 |
| `portrait(x, y, z, hx, hy, kind = 0, { turned = false } = {})` | A great painting in gilt: `kind` 0 a lady, 1 a man, 2 the sea | 1.0 × 0.08 × 1.2<br>`portrait(0, 1.6, 0, 0.4, 0.5, 0)`<br>from 0.99 up to 2.21<br>z 0.00 to 0.08 | no | Mark 4 |
| `nameboard(x, y, z, hw, ink = N.blue)` | A ship’s name board, its letters planed off | 2.4 × 0.06 × 0.38<br>`nameboard(0, 1.8, 0, 0.9)`<br>from 1.61 up to 1.99<br>z 0.00 to 0.06 | no | Mark 1 |
| `colours(x, y, z, hx, h, ink, sign, mark = N.bone)` | A captain’s flag hung from a pole | 1.3 × 0.13 × 2.2<br>`colours(0, 2.6, 0, 0.5, 1.8, N.red, 'wave')`<br>from 0.45 up to 2.67 | no | Mark 3 |
| `rack(x, hw, n = 6, { h = 2.3 } = {})` | Spears and harpoons in a rack on a wall | 1.5 × 0.34 × 2.5<br>`rack(0, 0.7)`<br>z 0.00 to 0.34 | solid | Mark 2 |
| `tray(x, y, z, r = 0.34, ink = 0x5c1a17)` | A shield laid flat to carry cups | 0.70 × 0.69 × 0.15<br>`tray(0, 0, 0)` | no | Mark 4 |
| `place(x, y, z, i)` | Somebody’s dinner: a plate, a cup, a loaf | 0.37 × 0.26 × 0.12<br>`place(0, 0, 0, 0)`<br>z −0.11 to 0.15 | no | Mark 4 |
| `spread(x, y, z, hx, hz, { lat = 3, span = 60 } = {})` | A chart spread flat on a table | 1.2 × 0.80 × flat<br>`spread(0, 0, 0, 0.6, 0.4)` | no | Mark 2 |
| `boat(x, y, z, yaw, l = 4.2, top = null, ink = [0x6b7f86, 0x8a6846])` | A rowing boat hung from ropes, or standing | 4.2 × 1.3 × 0.74<br>`boat(0, 0.5, 0, 0)` | no | Mark 4 |
| `hung(a, b, h, ink, folds = 5)` | Cloth over a line, thicker than the joinery’s | 1.0 × 0.10 × 0.73<br>`hung([-0.5, 1.7, 0], [0.5, 1.7, 0], 0.7, N.red)`<br>from 0.97 up to 1.70 | no | Mark 3 |
| `decking(x0, x1, z0, z1, y = 0, along = 'x', wide = 0.27)` | A floor of planks from a dozen ships | 2.4 × 1.8 × 0.01<br>`decking(-1.2, 1.2, -0.9, 0.9)` | no | Mark 6 |
| `bulkhead(x0, x1, top, { y0 = 0, inks = N.tar, wide = 0.3, seed = 1, rail = [] } = {})` | A wall of ship’s planks on end, solid | 2.6 × 0.02 × 2.4 | solid | Mark 2 |
| `rock(u0, u1, y0, y1, { z = 0, ink = N.rock, surf = SURF.stone, thick = 0.8, solid = true, cell = 1.1 } = {})` | A wall of rough black stone, solid | 2.6 × flat × 2.4<br>`rock(-1.3, 1.3, 0, 2.4)` | solid | nobody yet |
| `pane(u, y, w, h, z = 0, { gain = 1, tint, frame = 0.12, deep = 0.16, bars = 1, rows = 1, ink = W.oak2, flat = true } = {})` | A window in an oak box, set on a wall | 1.0 × 0.49 × 1.0<br>`pane(0, 1.4, 0.8, 0.8)`<br>from 1.28 up to 2.32<br>z −0.30 to 0.19 | no | Mark 5 |

Left out: `tube` (a limb or a horn: a shape); `hullOf` `flanks` (the inside of an upturned ship, drawn and solid: see `mark-rooms-inn.js`); `lamp1` `close` `chestAt` `keepOf` `back` (the finish and the rows of a room); `DIM` `N` `W` `SURF` `roll` `C` `spot` `DAY` (colours, light and rolls).

### The Herald’s and the supply rooms (Ironhaven)
A second furniture kit, older and apart from the others: its calls are like the first kit’s but not the same. New rooms use the joinery.

`src/world/ironhaven-rooms-square-kit.js`, class `Fit` · [the sheet](look/kits/square-rooms.jpg)

```js
const F = new Fit(zone, seed);   F.at(x, y, z, yaw).bench(2.2);   // each piece stands at F.at
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `bench(L = 2.2)` | A walnut bench | 1.6 × 0.40 × 0.46<br>`bench(1.6)` | solid, stood on | Ironhaven 1 |
| `chair(x = 0, z = 0, back = 1)` | A plain chair; `back` 1 or −1 is which way its back is | 0.46 × 0.46 × 1.0<br>`chair(0, 0, -1)` | solid, stood on | Ironhaven 1 |
| `stool(x, z)` | A round stool | 0.40 × 0.38 × 0.45<br>`stool(0, 0)` | solid, stood on | Ironhaven 2 |
| `barrel(x, z, r = 0.36, h = 0.95, ink = C.pine2)` | An upright barrel | 0.72 × 0.72 × 0.95<br>`barrel(0, 0)` | solid, stood on | Ironhaven 1 |
| `crate(x0, x1, y0, y1, z0, z1, ink = C.pine)` | A pine crate, by its corners, stood on | 0.80 × 0.60 × 0.60<br>`crate(-0.4, 0.4, 0, 0.6, -0.3, 0.3)` | solid, stood on | Ironhaven 1 |
| `candle(x, y, z, h = 0.16, lit = true)` | A candle, lit or not | 0.05 × 0.04 × 0.22<br>`candle(0, 0, 0)` | no | Ironhaven 1 |
| `stick(x, y, z, h = 0.16)` | A brass candlestick and its candle | 0.14 × 0.14 × 0.34<br>`stick(0, 0, 0)` | no | Ironhaven 2 |
| `lantern(x, y, z, s = 1)` | A lantern of iron and glass, its top at `y` | 0.34 × 0.29 × 0.46<br>`lantern(0, 2, 0)`<br>from 1.54 up to 2.00 | no | only inside its own kit |
| `hung(x, y, z, top, s = 1)` | The same on its chain, which goes up to `top` | 0.34 × 0.29 × 1.1<br>`hung(0, 2, 0, 2.6)`<br>from 1.54 up to 2.60 | no | Ironhaven 2 |
| `sheets(x, y, z, n = 3)` | Loose papers on a table | 0.51 × 0.51 × 0.02<br>`sheets(0, 0, 0, 4)` | no | Ironhaven 2 |
| `open(x, y, z, a = 0)` | A large book lying open | 0.60 × 0.40 × 0.05<br>`open(0, 0, 0)` | no | Ironhaven 2 |
| `pot(x, y, z)` | An ink pot and its quill | 0.14 × 0.09 × 0.28<br>`pot(0, 0, 0)` | no | Ironhaven 2 |
| `books(x0, x1, y, z0, z1, h, dense = 0.93)` | A run of books along a shelf | 0.98 × 0.20 × 0.28<br>`books(-0.5, 0.5, 0, -0.1, 0.1, 0.3)` | no | Ironhaven 2 |
| `banner(x, y, z, w, h, kind)` | A long crimson banner of the Crown | 0.94 × 0.07 × 2.5<br>`banner(0, 2.8, 0, 0.7, 2, 'horn')`<br>from 0.34 up to 2.83<br>z 0.00 to 0.07 | no | Ironhaven 2 |
| `sign(kind, x, y, z, R, disc = true)` | A round sign: ‘horn’ or ‘sword’ | 0.77 × 0.02 × 0.77<br>`sign('horn', 0, 1.6, 0, 0.35)`<br>from 1.22 up to 1.99 | no | Ironhaven 2 |
| `door(w, h, two = false)` | A shut door of planks | 1.6 × 0.18 × 2.3<br>`door(1, 2.1)`<br>z 0.00 to 0.18 | solid, stood on | Ironhaven 1 |
| `stair(run, rise, w, { ink, surf = SURF.slab, deep = 0.3, floor = true, solid = false } = {})` | A straight stair | 2.4 × 1.0 × 2.1<br>`stair(2.4, 2.1, 1, { ink: C.walnut, surf: SURF.wood })` | stood on | Ironhaven 2 |
| `wall({ x0, x1, y0, y1, t = 0.5, ops = [], ink, surf = SURF.plaster, trim = C.trim, shaft = null })` | A wall with windows and arches cut in it | 3.2 × 0.66 × 2.8<br>z −0.50 to 0.16 | solid, stood on | Ironhaven 2 |

Left out: `mesh` `rnd` `rng` `pick` `at` `ink` `W` `d` `s` `b` `round` `drum` `bar` (the pen); `lamp` `pool` `wallpool` `Light` (light); `C` (its colours).

### Gardens and pale stone (Gilded Coast)
Dressed stone and clipped green for the palace’s terraces, in six meshes.

`src/world/coast-gardens-kit.js`, class `Mason` · [the sheet](look/kits/gardens.jpg)

```js
const m = new Mason(zone);   …   const q = yield* m.meshes('coast:name');   // then g.add what is in q
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `bench(x, y, z, dx, dz)` | A stone garden seat; (dx, dz) is the way it looks | 1.9 × 0.52 × 0.49<br>`bench(0, 0, 0, 0, 1)` | solid, stood on | Coast 5 |
| `urn(x, y, z, k = 1)` | A stone urn | 0.72 × 0.68 × 1.0<br>`urn(0, 0, 0)` | solid | Coast 4 |
| `ball(x, y, z)` | A stone ball on a foot, for a pier | 0.47 × 0.47 × 0.57<br>`ball(0, 0, 0)` | solid | Coast 1 |
| `lantern(x, y, z, h = 2.7)` | A street lantern on an iron stem | 0.40 × 0.40 × 3.3<br>`lantern(0, 0, 0)` | solid | Coast 6 |
| `hedge(x0, x1, y0, y1, z0, z1, hex = C.box)` | A hedge clipped square | 2.4 × 0.70 × 1.1<br>`hedge(-1.2, 1.2, 0, 1.1, -0.35, 0.35)` | solid, stood on | Coast 2 |
| `cone(x, y, z, r = 0.8, h = 3, hex = C.yew)` | A clipped yew | 1.6 × 1.5 × 3.0<br>`cone(0, 0, 0)` | solid | Coast 3 |
| `rail(ax, az, bx, bz, y, o = {})` | A stone balustrade along x or z, `piers` at its ends | 4.2 × 0.62 × 0.99<br>`rail(-1.8, 0, 1.8, 0, 0, { piers: true })` | solid, stood on | Coast 3 |
| `block(x0, x1, y0, y1, z0, z1, o = {})` | A plain block of stone, solid and stood on | 1.2 × 0.80 × 0.90<br>`block(-0.6, 0.6, 0, 0.9, -0.4, 0.4)` | solid, stood on | Coast 5 |
| `low(x0, x1, y0, y1, z0, z1, hex = C.light, surf = SURF.plain)` | Low stone one steps up on: a kerb, a rim | 2.0 × 0.80 × 0.25<br>`low(-1, 1, 0, 0.25, -0.4, 0.4)` | stood on | Coast 2 |
| `pave(x0, x1, z0, z1, y, hex = C.gravel, surf = SURF.plain)` | A sheet of paving | 2.4 × 1.8 × flat<br>`pave(-1.2, 1.2, -0.9, 0.9, 0)` | no | Coast 3 |
| `gravel(x0, x1, z0, z1, y, holes = [])` | Gravel, with holes left for beds | 2.4 × 1.8 × flat<br>`gravel(-1.2, 1.2, -0.9, 0.9, 0, [[-0.4, 0.4, -0.3, 0.3]])` | no | Coast 1 |
| `flight(x, z, dx, dz, w, y1, y0, side = [-1, 1])` | A wide stone stair between solid parapets | 4.0 × 6.8 × 3.8<br>`flight(0, 0, 0, 1, 3, 3, 0)`<br>z −0.05 to 6.74 | solid, stood on | Coast 3 |

Left out: `meshes` (the finish); `lathe` `look` `dome` (shapes: a turned thing, a face, a half ball of leaves); `greenMaterial` `C` (the green’s own surface, and the colours).

### Great fronts (Gilded Coast)
What the gates and arches of the great street are cut from, over the sheet before.

`src/world/coast-avenue-kit.js`, class `Builder`, over *Gardens and pale stone (Gilded Coast)* · [the sheet](look/kits/avenue.jpg)

```js
const m = new Builder(zone);   // and every piece of the gardens
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `column(x, y, z, r, h)` | A turned column on a square foot | 1.2 × 1.2 × 5.0<br>`column(0, 0, 0, 0.4, 5)` | solid | Coast 2 |
| `parapet(ax, az, bx, bz, y)` | A balustrade along any line | 4.7 × 1.3 × 1.1<br>`parapet(-2, 0, 2, 0.6, 0)`<br>z −0.36 to 0.96 | solid, stood on | Coast 1 |
| `band(x0, x1, z0, z1, y, h, out, hex = C.light)` | A moulding round a box: a cornice, a plinth | 2.7 × 1.9 × 0.30<br>`band(-1.2, 1.2, -0.8, 0.8, 0, 0.3, 0.15)` | no | Coast 2 |
| `face(ax, at, n, a, b, y0, y1, holes, deep, o = {})` | A face of wall with round-headed openings | 6.0 × 0.72 × 5.0<br>`face('z', 0, 1, -3, 3, 0, 5, [{ c: 0, w: 2, y0: 0, spring: 2.6 }], 0.6)`<br>z −0.60 to 0.12 | no | Coast 2 |


### The harbour’s pen (Gilded Coast)
No furniture: a pen that draws and makes solid at once. The boats and the quays’ clutter drawn with it live in `coast-basins-life.js`.

`src/world/coast-basins-kit.js`, class `Build` · [the sheet](look/kits/basins.jpg)

```js
const M = new Build(seed, zone);   M.at(x, y, z, yaw).ink(hex, SURF.wood).blk(…);
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `blk(x, y, z, hx, hy, hz, yaw = 0, top = true, foot = 0.86)` | A block, drawn and solid, and stood on | 1.0 × 0.70 × 0.80<br>`blk(0, 0.4, 0, 0.5, 0.4, 0.35)` | solid, stood on | Coast 3 |
| `cyl(x, y, z, r0, r1, h, seg = 9, cap = true, top = true, soft = false)` | A round post or drum, drawn and solid | 0.48 × 0.49 × 1.1<br>`cyl(0, 0, 0, 0.25, 0.22, 1.1)` | solid, stood on | Coast 3 |
| `rope(a, b, r = 0.025, sag = 0, n = sag ? 7 : 1)` | A rope or a thin spar, with a sag | 2.0 × 0.06 × 0.40<br>`rope([-1, 1.2, 0], [1, 1.2, 0], 0.03, 0.35)`<br>from 0.83 up to 1.23 | no | Coast 3 |
| `bar(a, b, r, r2 = r)` | A round bar between two points | 1.8 × 0.14 × 0.63<br>`bar([-0.9, 0.1, 0], [0.9, 0.6, 0], 0.07)` | no | Coast 3 |
| `lump(x, y, z, rx, ry, rz, seg = 8, rows = 5, rough = 0, yaw = 0)` | A rounded lump: a bush, a sack, a sleeping cat | 0.86 × 0.67 × 0.55<br>`lump(0, 0.25, 0, 0.45, 0.3, 0.35)` | no | Coast 3 |

Left out: `at` `W` `sol` `floor` `post` `mesh` (the pen, and what is solid but not drawn); `basinMaterial` `C` `SURF` `pick` (its surface, colours and rolls).

### Round rooms (the mages, Gilded Coast)
For a round hall under a dome: everything is placed by an angle and a distance from the middle.

`src/world/coast-mages-rooms-kit.js`, class `Round` · [the sheet](look/kits/mages.jpg)

```js
const R = new Round(zone, seed);   // P(a, r, y) is a place at angle a, r metres out
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `rail(r, y, a0, a1, n, { h = 0.95, hue = HUE.white, posts = 3, slope = 0 } = {})` | A curved rail of turned posts, solid | 3.8 × 0.86 × 0.95<br>`rail(3, 0, 0.9, 2.2, 8)`<br>z 2.26 to 3.12 | solid | Coast 2 |
| `leaves(R, a, r, w, h, d, hue = 0x4a5f6b)` | A tall pair of shut doors in the round wall | 1.8 × 0.19 × 3.2<br>`leaves(R, -PI / 2, 3, 1.8, 3.2, 0.1)`<br>z −3.20 to −3.01 | solid | Coast 3 |
| `sconce(R, a, r, y, lamps, p = 0.9)` | A lamp of glass and brass on the wall | 0.18 × 0.41 × 0.41<br>`sconce(R, -PI / 2, 3, 1.8, [])`<br>from 1.62 up to 2.03<br>z −3.00 to −2.59 | no | Coast 3 |
| `drum(R, { r, n = 24, a0 = 0, lo = 0, top, wins, ink, trim, thick = 0.6, panes = [], foot = 0.9, skin = false })` | The round wall itself, in flat faces, with its windows | 6.0 × 6.0 × 3.4 | solid | Coast 3 |
| `hoop(c, r, w, u, v, n = 40, w2 = w)` | A hoop in any plane, as on a great instrument | 1.9 × 0.08 × 1.9<br>`hoop([0, 1.2, 0], 0.9, 0.04, [1, 0, 0], [0, 1, 0])`<br>from 0.27 up to 2.13 | no | Coast 4 |
| `ball(x, y, z, r, seg = 12, rows = 8)` | A smooth ball | 0.80 × 0.80 × 0.80<br>`ball(0, 0.4, 0, 0.4)` | no | Coast 5 |
| `turn(x, y, z, prof, seg = 24, out = 1, a0 = 0, a1 = TAU)` | Anything turned on a lathe, by its outline | 0.70 × 0.70 × 0.92<br>`turn(0, 0, 0, [[0.3, 0], [0.3, 0.1], [0.08, 0.25], [0.1, 0.7], [0.35, 0.9], [0, 0.92]])` | no | Coast 5 |

Left out: `ink` `ring` `skirt` `tube` `plate` `block` `plates` `blocks` (the pen: rings, and what is solid by its angles); `metal` `seaGlass` `SEEN` `mirror` `still` (surfaces: brass that shines, a window on the sea, still water); `domeAt` `domeProf` `P` `TAU` `HUE` `lerp` `yawOf` `G` (sums and colours).

### The great church (Gilded Coast)
White stone, pointed arches and stained glass, drawn with the round rooms’ pen.

`src/world/coast-church-kit.js`, over *Round rooms (the mages, Gilded Coast)* · [the sheet](look/kits/church.jpg)

```js
const R = new Round(zone, seed);   pillar(R, x, z, y1);   // functions, not methods
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `pillar(R, x, z, y1, { r = 0.55, y0 = 0, solid = true } = {})` | A great pillar with four shafts | 1.9 × 1.9 × 6.0<br>`pillar(R, 0, 0, 6)` | solid | Coast 1 |
| `shaft(R, x, z, y0, y1, r = 0.17)` | A slim shaft up a wall, from a bracket | 0.65 × 0.65 × 5.0<br>`shaft(R, 0, 0, 1, 6)`<br>from 1.00 up to 6.00 | no | Coast 1 |
| `vault(R, q, spring, apex, { c = null, ink = [HUE.white, SURF.plain, 0.02], ribs = true, sides = [], w = 0.13 } = {})` | One bay of ribbed vault | 6.3 × 6.3 × 4.2<br>`vault(R, [[-3, -3], [3, -3], [3, 3], [-3, 3]], 2, 5.5)`<br>from 1.38 up to 5.58 | no | Coast 1 |
| `face(R, F, y0, y1, holes = [], { ink = [HUE.white, SURF.stone, 0.03], trim = [HUE.light, SURF.plain, 0.03], thick = 1, panes = null, u0 = 0, u1 = F.L, foot = 0.86 } = {})` | A face of wall with pointed windows, solid | 7.0 × 0.70 × 7.0<br>z −0.70 to 0.00 | solid | Coast 1 |

Left out: `Round` `turn` (the pen of the round rooms, that can also stand in a frame of its own); `P` `plane` `head` `spr` `arc` (sums for a wall and a pointed arch); `stained` `coloured` `skies` `sunTick` (the coloured glass and what the sun does after it); `NAVE` `CHOIR` `PORCH` `AISLE` `ARM` `APSE` `Y` `WIN` `GLASS` `HUE` `TAU` `lerp` (this church’s own plan and colours).

### Camps and finds (Gilded Coast)
A bandits’ camp or a wreck by the road, standing on whatever ground there is. Its front is toward −w.

`src/world/coast-danger-kit.js`, class `Site` · [the sheet](look/kits/camps.jpg)

```js
const s = new Site('name', { x, z, yaw }, zone, seed);   s.crate(u, w, 0.4);   … s.out(g, o);
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `fire(u, w, on)` | A camp fire in a ring of stones, lit or cold | 1.7 × 1.7 × 0.27<br>`fire(0, 0, true)` | solid | Coast 2 |
| `lean(u, w, t, col)` | A shelter of sailcloth on poles, with a bed under it | 4.1 × 2.7 × 2.1<br>`lean(0, 0, 0, 0xb9ab8a)`<br>z −0.95 to 1.75 | solid | Coast 2 |
| `roll(u, w, t, col)` | A bedroll | 0.96 × 2.0 × 0.25<br>`roll(0, 0, 0, 0x74705c)` | no | Coast 1 |
| `log(u, w, t, l = 0.9, r = 0.2)` | A log to sit on | 1.8 × 0.40 × 0.37<br>`log(0, 0, 0)` | solid | Coast 2 |
| `crate(u, w, s, t = 0, up = 0)` | A crate; `s` is half its side | 0.80 × 0.80 × 0.76<br>`crate(0, 0, 0.38)` | solid, stood on | Coast 2 |
| `cask(u, w, k = 1, lie)` | A cask, standing or (`lie`, an angle) on its side | 0.64 × 0.61 × 0.86<br>`cask(0, 0)` | solid, stood on | Coast 2 |
| `sack(u, w, k = 1)` | A sack | 0.64 × 0.64 × 0.55<br>`sack(0, 0)` | no | Coast 2 |
| `wagon(u, w, t, hood, col, tilt = 0)` | A merchant’s wagon, `hood` 0 to 3 of its cover left, tipped by `tilt` | 2.2 × 6.1 × 2.5<br>`wagon(0, 0, 0, 2, 0xb9ab8a)`<br>z −4.11 to 1.99 | solid | Coast 2 |
| `skiff(u, w, t, over, ink)` | A five-metre rowing boat, or turned over on the ground | 1.8 × 5.3 × 1.1<br>`skiff(0, 0, 0, false, 0x6b7f86)` | solid | Coast 1 |
| `skiff(u, w, t, over, ink)` *over* | The same, turned over | 1.8 × 5.3 × 1.1<br>`skiff(0, 0, 0, true, 0x6b7f86)` | solid | Coast 1 |

Left out: `g` `put` `solid` `chest` `box` `out` (where a thing stands, and the finish); `wheel` (the wagon’s own wheel); `WOOD` `DARK` `IRON` `CHALK` `LINEN` `PALE` `LICHEN` `GREY` `beam` `hex` `face` `SURF` (colours, and shapes of other kits).

### Farms (Ironhaven)
The low dark farms outside the walls, and all that stands in a farmyard. Much of it would serve any poor country.

`src/world/ironhaven-farms-kit.js` · [the sheet](look/kits/farms.jpg)

```js
const K = plot(M, zone, true, out);   K.on(x, z, yaw);   THINGS.trough(K);   … g.add(yield* finishSteps(M, 'name'));
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `longhouse(K, o)` | House and byre under one roof, of thatch or `turf`. A shell | 12.0 × 6.6 × 6.0<br>z −3.14 to 3.50 | solid, stood on | Ironhaven 1 |
| `cottage(K, o)` | A square cottage with a slate roof; a great barn is one five times the size. A shell | 8.5 × 5.9 × 6.2<br>z −2.78 to 3.12 | solid, stood on | Ironhaven 1 |
| `kiln(K, o)` | A round tower for drying corn | 5.8 × 6.7 × 8.3<br>`kiln(K, { r: 2.5, h: 3.5, rise: 3.6, seed: 77 })`<br>z −2.95 to 3.75 | solid, stood on | Ironhaven 1 |
| `cart(K, seed, load)` | A two-wheeled hand or pony cart, empty or with ‘hay’ or ‘peat’ | 1.9 × 4.5 × 1.4<br>`cart(K, 2)`<br>z −1.38 to 3.12 | solid, stood on | Ironhaven 1 |
| `cart(K, seed, load)` *hay* | The same with a load | 1.9 × 4.5 × 1.9<br>`cart(K, 1, 'hay')`<br>z −1.38 to 3.12 | solid, stood on | Ironhaven 1 |
| `rick(K, r, h, seed)` | A hay rick | 4.4 × 4.2 × 3.3<br>`rick(K, 1.8, 3.3, 3)`<br>z −2.09 to 2.15 | solid, stood on | Ironhaven 1 |
| `peats(K, L, W, h, seed)` | A stack of cut peat | 3.8 × 1.7 × 1.3<br>`peats(K, 1.9, 0.85, 1.25, 3)` | solid, stood on | Ironhaven 1 |
| `hurdles(K, pts, seed, h = 1.15)` | Woven willow fence through points of the world | 4.3 × 0.13 × 1.3<br>z −0.05 to 0.08 | solid | Ironhaven 1 |
| `dykes(M, zone, lines, open, seed)` | Dry stone walls along lines of the world | 6.6 × 0.72 × 1.4 | solid, stood on | Ironhaven 1 |
| `THINGS.trough(K)` | A stone water trough | 2.2 × 0.76 × 0.57<br>`trough(K)` | solid, stood on | Ironhaven 1 |
| `THINGS.well(K)` | A well with its roof and bucket | 2.4 × 1.9 × 2.6<br>`well(K)` | solid, stood on | Ironhaven 1 |
| `THINGS.wood(K, seed)` | A stack of firewood | 2.8 × 0.82 × 1.0<br>`wood(K, 6)` | solid, stood on | Ironhaven 1 |
| `THINGS.washing(K, seed)` | A washing line on two posts | 6.5 × 0.09 × 2.1<br>`washing(K, 11)` | solid | Ironhaven 1 |
| `THINGS.midden(K, seed)` | A dung heap | 4.0 × 3.8 × 2.1<br>`midden(K, 5)`<br>z −2.07 to 1.71 | stood on | Ironhaven 1 |
| `THINGS.rail(K)` | A length of post and rail | 5.2 × 0.16 × 1.1<br>`rail(K)` | solid | Ironhaven 1 |
| `THINGS.skeps(K, seed)` | Straw beehives on a stone shelf | 3.4 × 0.64 × 0.92<br>`skeps(K, 1)` | solid, stood on | Ironhaven 1 |
| `THINGS.stook(K, seed)` | Sheaves of corn stood together | 1.3 × 1.3 × 1.3<br>`stook(K, 2)` | solid, stood on | Ironhaven 1 |
| `THINGS.scarecrow(K)` | A scarecrow | 1.5 × 0.60 × 2.1<br>`scarecrow(K)` | solid | Ironhaven 1 |
| `THINGS.nets(K)` | Nets hung to dry on a frame | 4.0 × 1.1 × 1.9<br>`nets(K)` | solid | Ironhaven 1 |
| `THINGS.kale(K, seed, w = 3.2, d = 2.4)` | A bed of kale | 4.0 × 2.8 × 0.38<br>`kale(K, 8, 2, 1.4)` | no | Ironhaven 1 |
| `THINGS.churns(K, seed)` | Three milk churns | 1.7 × 0.65 × 0.68<br>`churns(K, 3)`<br>z −0.25 to 0.40 | solid, stood on | Ironhaven 1 |

Left out: `plot` `round` `finish` `finishSteps` `farmMaterial` `windowLights` (the frame, the finish and its surface); `INK` `TURF` `H` `roll` (colours and sums).

### The Hammers (Ironhaven’s forges)
A pen for forges and sheds; the furnaces and trip hammers drawn with it live in `ironhaven-hammers-works.js`.

`src/world/ironhaven-hammers-kit.js` · [the sheet](look/kits/hammers.jpg)

```js
const K = frame(M, zone, tops, x, y, z, yaw);
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `pipe(M, pts, r, n = 6)` | An iron pipe along a line of points | 1.6 × 0.18 × 1.3 | no | Ironhaven 1 |

Left out: `coals` `hotBed` (glowing coals, drawn by the district’s own fire mesh, and a floor that burns); `pitched` (what is solid of a pitched roof); `frame` `Tops` `INK` `beam` `rod` (the pen).

### The heath (Ironhaven)
Rocks, field stones and dry walls for wild ground.

`src/world/ironhaven-heath-kit.js` · [the sheet](look/kits/heath.jpg)

```js
lump(M, zone, R, x, z, r, y0, h);   // R = rng('name')
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `lump(M, zone, R, x, z, r, y0, h, o = {})` | A broken boulder, solid and stood on | 2.0 × 2.0 × 1.6<br>z −1.03 to 0.97 | solid, stood on | Ironhaven 2, Coast 1 |
| `stones(M, R, n, at, s0, s1, ink)` | Loose stones from a fist to a stool | 1.8 × 1.3 × 0.22<br>z −0.71 to 0.61 | no | Ironhaven 2, Coast 1 |
| `dryWall(M, zone, R, pts, h, o = {})` | A wall of field stones, as high as you say, broken where you say | 4.1 × 0.65 × 1.1 | solid, stood on | Ironhaven 1 |
| `hearth(M, zone, x, z, lit)` | A fire in a ring of stones, burning or cold | 1.7 × 1.7 × 0.27 | solid | Ironhaven 2, Coast 1 |

Left out: `skin` `skinSteps` (a sheet of ground over a stretch of land); `frame` `RED` `GREY` `RGB` (a place’s frame, and colours).

### Shapes for stone and timber
The shapes other kits are made of: a beam, a rod, a mass of rock. Everybody borrows `beam` and `nearFar` from here.

`src/world/ironhaven-outside-kit.js` · [the sheet](look/kits/outside.jpg)

```js
beam(M, a, b, w, h);   // on any Mesher
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `beam(M, a, b, w, h, o = {})` | A squared timber between two points | 1.9 × 0.16 × 1.1<br>`beam(M.ink(0x5b4934, SURF.wood), [-0.9, 0.1, 0], [0.9, 1, 0], 0.16, 0.2)` | no | Ironhaven 6, Coast 3 |
| `rod(M, a, b, r)` | A thin iron tie | 1.8 × 0.04 × 0.94<br>`rod(M.ink(0x2e3137), [-0.9, 0.1, 0], [0.9, 1, 0], 0.025)` | no | Ironhaven 3 |
| `mass(M, R, pts, y0, y1, o = {})` | A mass of rock or masonry to an outline. Draws only | 4.3 × 3.3 × 1.8 | no | Ironhaven 3, Coast 1 |
| `portal(M, zone, o)` | A great round-headed doorway in several orders, its doors shut. Its front is to −z | 3.0 × 0.75 × 3.5<br>z 0.00 to 0.75 | solid | Ironhaven 1 |

Left out: `hex` `face` (a six-sided block and one face); `ring` `grow` `inRing` `floorIn` (outlines, and a floor to one); `nearFar` (a place drawn finely near to and plainly far off); `sub` `add` `mul` `cross` `norm` `mix3` (sums).

### Houses of Ironhaven
The city’s houses, a street at a time or one by one. All are shells.

`src/world/ironhaven-kit.js` · [the sheet](look/kits/ironhaven-houses.jpg)

```js
const D = layDistrict({ id, look: 'grey', bounds, streets: [{ pts, wide: 8 }] });   D.add(g, zone);   watch(g, [D]);
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `house(spec, place)`, grey side | look ‘grey’, roof ‘side’: the working town, dark stone and timber | 7.9 × 10.7 × 14.7<br>z −5.07 to 5.64 | solid, stood on | Ironhaven 4 |
| `house(spec, place)`, grey front | look ‘grey’, roof ‘front’: the working town, dark stone and timber | 8.1 × 11.0 × 16.2<br>z −4.90 to 6.10 | solid, stood on | Ironhaven 4 |
| `house(spec, place)`, grey hip | look ‘grey’, roof ‘hip’: the working town, dark stone and timber | 8.1 × 10.7 × 12.4<br>z −5.07 to 5.63 | solid, stood on | Ironhaven 4 |
| `house(spec, place)`, pale side | look ‘pale’, roof ‘side’: the Crown’s street, pale stone | 7.9 × 11.0 × 15.2<br>z −5.17 to 5.81 | solid, stood on | Ironhaven 2 |
| `house(spec, place)`, pale hip | look ‘pale’, roof ‘hip’: the Crown’s street, pale stone | 8.3 × 11.0 × 11.7<br>z −5.17 to 5.81 | solid, stood on | Ironhaven 2 |
| `house(spec, place)`, pale mansard | look ‘pale’, roof ‘mansard’: the Crown’s street, pale stone | 7.9 × 10.7 × 15.7<br>z −4.87 to 5.81 | solid, stood on | Ironhaven 2 |

Left out: `layDistrict` `districtSteps` `standAlone` `aloneSteps` `watch` (a street of them, one by itself, and the switch between near and far); `KIT` `LOOKS` `ROOFS` `SWITCH` (its links, and the lists of looks and roofs).

### Houses of the Gilded Coast
The same for the coast: six kinds of house, by the street or one by one. All are shells.

`src/world/coast-kit.js` · [the sheet](look/kits/coast-houses.jpg)

```js
lay(g, zone, { id, look: 'old', bounds, streets: [{ pts, wide: 4.5 }] });
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `house(spec, place)` *avenue* | look ‘avenue’: a great stone front | 11.5 × 13.8 × 18.7<br>z −6.62 to 7.20 | solid, stood on | Coast 4 |
| `house(spec, place)` *hill* | look ‘hill’: a villa | 13.4 × 11.4 × 13.5 | solid, stood on | Coast 2 |
| `house(spec, place)` *old* | look ‘old’: a narrow worn house of the old town | 6.6 × 9.8 × 12.0<br>z −4.42 to 5.40 | solid, stood on | Coast 2 |
| `house(spec, place)` *store* | look ‘store’: a warehouse | 9.3 × 11.7 × 14.2<br>z −5.20 to 6.50 | solid, stood on | Coast 1 |
| `house(spec, place)` *sailor* | look ‘sailor’: a sailor’s painted house | 7.1 × 9.5 × 8.4<br>z −4.39 to 5.09 | solid, stood on | Coast 2 |
| `house(spec, place)` *farm* | look ‘farm’: a country house | 10.6 × 9.1 × 6.6<br>z −4.42 to 4.64 | solid, stood on | Coast 1 |

Left out: `lay` `laySteps` `raise` (a street of them, or a list placed by hand); `KIT` (its links).

### Houses of the Mark
Timber halls on stone feet under snow, nine kinds, and the walls of the terraces. All are shells.

`src/world/mark-kit.js` · [the sheet](look/kits/mark-houses.jpg)

```js
const D = begin(g, zone, { id });   D.house({ kind: 'hall', x, z, yaw });   … return yield* D.done();
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `D.house({ kind: 'hall', x, z, y, yaw, id, seed, width, tall })` | kind ‘hall’: a long hall, its door in the long side | 18.9 × 12.5 × 13.0<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −5.71 to 6.75 | solid, stood on | Mark 5 |
| `D.house({ kind: 'house', x, z, y, yaw, id, seed, width, tall })` | kind ‘house’: stone below, logs or planks above | 9.4 × 13.9 × 12.7<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −6.45 to 7.47 | solid, stood on | Mark 2 |
| `D.house({ kind: 'tall', x, z, y, yaw, id, seed, width, tall })` | kind ‘tall’: the same with two storeys over the stone | 9.3 × 14.4 × 15.9<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })` | solid, stood on | Mark 1 |
| `D.house({ kind: 'store', x, z, y, yaw, id, seed, width, tall })` | kind ‘store’: a storehouse on stone posts | 8.6 × 9.7 × 11.3<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −4.77 to 4.93 | solid, stood on | Mark 3 |
| `D.house({ kind: 'inn', x, z, y, yaw, id, seed, width, tall })` | kind ‘inn’: a long inn with a gallery to stand on | 22.2 × 13.2 × 14.7<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −5.76 to 7.48 | solid, stood on | Mark 2 |
| `D.house({ kind: 'smithy', x, z, y, yaw, id, seed, width, tall })` | kind ‘smithy’: a smithy with an open front and a forge that burns | 13.8 × 11.6 × 9.0<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −4.17 to 7.41 | solid, stood on | Mark 4 |
| `D.house({ kind: 'shed', x, z, y, yaw, id, seed, width, tall })` | kind ‘shed’: a small dark shed | 7.6 × 4.7 × 4.9<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −2.18 to 2.48 | solid, stood on | Mark 3 |
| `D.house({ kind: 'hull', x, z, y, yaw, id, seed, width, tall })` | kind ‘hull’: an old ship turned over on stone walls | 23.1 × 8.0 × 6.9<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −3.41 to 4.61 | solid, stood on | Mark 2 |
| `D.house({ kind: 'tower', x, z, y, yaw, id, seed, width, tall })` | kind ‘tower’: a round watch tower | 11.9 × 11.7 × 34.2<br>`house({ x: 0, z: 0, y: 0, yaw: 0, id: 'h', ...o })`<br>z −5.80 to 5.91 | solid, stood on | Mark 3 |

Left out: `begin` (the start of it all. `D.house`, `D.thing` (next sheet), and the city’s own `D.row`, `D.terrace`, `D.wall` and `D.stair`, which are laid by its plan); `KIT` (its links).

### Things before the Mark’s doors
What stands outside a northern house. Each sets its back to the place you name.

`src/world/mark-kit-things.js` · [the sheet](look/kits/mark-things.jpg)

```js
D.thing('barrel', { x, z, yaw });   // D as on the sheet before; what one gets is rolled from its `seed`
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `D.thing('logs', { x, z, y, yaw, seed })` | Firewood in a rick, with snow on it | 3.2 × 0.67 × 1.3<br>z 0.00 to 0.67 | solid, stood on | Mark 10 |
| `D.thing('barrel', { x, z, y, yaw, seed })` | One to three barrels | 2.1 × 0.79 × 0.99<br>z 0.03 to 0.81 | solid, stood on | Mark 7 |
| `D.thing('sacks', { x, z, y, yaw, seed })` | Three sacks in a pile | 1.2 × 0.60 × 0.91<br>z 0.01 to 0.61 | solid, stood on | Mark 6 |
| `D.thing('bench', { x, z, y, yaw, seed })` | A bench against the wall | 1.8 × 0.51 × 0.53<br>z 0.03 to 0.54 | solid, stood on | Mark 10 |
| `D.thing('skis', { x, z, y, yaw, seed })` | Two pairs of skis leaning | 0.64 × 0.39 × 2.1<br>z 0.03 to 0.42 | solid | Mark 4 |
| `D.thing('shield', { x, z, y, yaw, seed })` | A painted shield on the wall | 0.84 × 0.19 × 0.84<br>from 1.33 up to 2.17<br>z 0.00 to 0.19 | no | Mark 5 |
| `D.thing('antlers', { x, z, y, yaw, seed })` | Antlers on the wall | 1.6 × 0.37 × 1.2<br>from 1.50 up to 2.67<br>z −0.05 to 0.32 | no | Mark 2 |
| `D.thing('sledge', { x, z, y, yaw, seed })` | A sledge | 2.0 × 0.61 × 0.60<br>z 0.09 to 0.70 | solid, stood on | Mark 9 |
| `D.thing('fish', { x, z, y, yaw, seed })` | A rack of drying cod | 4.2 × 1.6 × 2.5<br>z −0.06 to 1.56 | solid | Mark 7 |
| `D.thing('hides', { x, z, y, yaw, seed })` | Hides laced in frames to dry | 3.6 × 0.48 × 1.8<br>z 0.07 to 0.55 | solid | Mark 9 |
| `D.thing('nets', { x, z, y, yaw, seed })` | Nets hung to mend | 2.9 × 0.12 × 1.9<br>z 0.30 to 0.42 | solid | Mark 7 |
| `D.thing('boat', { x, z, y, yaw, seed })` | A small boat keel up on logs | 4.6 × 1.6 × 1.0<br>z 0.15 to 1.71 | solid, stood on | Mark 7 |
| `D.thing('fire', { x, z, y, yaw, seed })` | An iron basket of fire: it warms | 1.2 × 1.2 × 1.2<br>z −0.07 to 1.17 | solid | Mark 9 |
| `D.thing('banner', { x, z, y, yaw, seed })` | A banner on a tall pole | 1.5 × 0.27 × 5.8<br>z 0.20 to 0.47 | solid | Mark 7 |
| `D.thing('heap', { x, z, y, yaw, seed })` | A heap of shovelled snow | 3.4 × 1.5 × 0.37<br>z 0.01 to 1.47 | stood on | Mark 6 |

Left out: `thing` (the call `D.thing` makes for you).

### The Keep (the Mark)
Shapes for towers a great deal larger than a house, and their dressing.

`src/world/mark-keep-kit.js` · [the sheet](look/kits/mark-keep.jpg)

```js
D.shape({ x, z, y }, (K, r) => { cap(K, 8, 5, 12, 9, r); });
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `basket(K, x, y, z, k = 1)` | A great iron basket of fire on a stone foot | 2.0 × 2.0 × 3.1 | solid | Mark 1 |
| `banner(K, x, y, w, l, i, z = 0.5)` | A captain’s banner down a wall; `i` 0 to 6 is whose | 3.1 × 0.61 × 9.4<br>from -0.02 up to 9.36<br>z −0.02 to 0.59 | no | Mark 1 |
| `beast(P, y, z, k)` | A carved beast’s head for the end of a roof | 0.76 × 4.1 × 4.3<br>z −1.06 to 3.01 | no | Mark 2 |
| `slit(K, x, y, w, h, lit, sl, hex = PALE)` | A tall pointed window in a stone frame, lit or dark | 1.5 × 0.30 × 3.5<br>from 0.66 up to 4.21<br>z −0.02 to 0.28 | no | Mark 2 |
| `cap(K, n, e, y, h, r, { hex = SLATE, cover = 0.8, spike = 2.4, bell = 0.16, solid = true } = {})` | A pointed roof of any number of sides, under snow | 8.0 × 8.0 × 10.4 | solid, stood on | Mark 2 |
| `gable(K, { xc, hw, y, rise, z0, z1, over = 1.2, end = 1.1, cover = 0.8, r, boards = true, thick = 0.28, solid = true })` | A long steep roof, under snow, stood on | 11.3 × 12.6 × 7.2 | solid, stood on | Mark 2 |
| `course(P, n, a, y, h, out, hex = PALE, snow = true)` | A band of stone round a tower | 7.0 × 7.0 × 1.2 | no | Mark 1 |
| `drum(P, n, a0, a1, y0, y1, k0 = 0.86, k1 = 1, lid = false)` | The walls of a tower of `n` sides | 6.8 × 6.8 × 7.0 | no | Mark 3 |
| `flames(P, y, R, h, n = 15)` | Tongues of a great fire | 2.2 × 2.2 × 2.3<br>z −1.04 to 1.11 | no | Mark 1 |

Left out: `snowOn` `stand` `side` (snow on a slope, what is solid, and the frame of one side); `lerp` `PI` `OUT` `ROUND` `ALL` `TONE` `PALE` `DARK` `TAR` `OAK` `FRAME` `SLATE` `SEVEN` (colours and sums).

### The heights (the Mark)
A camp in the snow, and ice.

`src/world/mark-heights-kit.js` · [the sheet](look/kits/heights.jpg)

```js
campfire(M, zone, out, x, y, z);   // on any Mesher; out is what the piece’s build returns
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `campfire(M, zone, out, x, y, z, { k = 1, dark = 0.5 } = {})` | A lit camp fire, the snow melted round it: it warms | 2.5 × 2.4 × 0.32<br>`campfire(M, zone, M.out, 0, 0, 0)` | solid | Mark 2 |
| `logSeat(M, zone, x, y, z, yaw)` | A log to sit on, with snow along it | 2.0 × 0.41 × 0.41<br>`logSeat(M, zone, 0, 0, 0, 0)` | solid | Mark 2 |
| `windbreak(M, zone, x, y, z, yaw, hx = 1.7)` | A leaning shelter of poles and hide | 3.7 × 2.1 × 2.1<br>`windbreak(M, zone, 0, 0, 0, 0)`<br>z −1.25 to 0.86 | solid | Mark 2 |
| `pole(M, x, y, z, { lean = [0, 0], rag = 0x8c2f28, h = 2.3, rags = true } = {})` | A pole with a rag, to mark a way | 0.55 × 0.21 × 2.3<br>`pole(M, 0, 0, 0)`<br>z −0.05 to 0.15 | no | Mark 2 |
| `pillar(M, zone, x, z, r, y0, y1, seed, { cap = true, solid = true, seg = 20, tone = 1, flare = 0.5 } = {})` | A pillar of ice | 2.1 × 2.3 × 4.0<br>`pillar(M, zone, 0, 0, 0.6, 0, 4, 3)` | solid, stood on | Mark 1 |
| `spike(M, x, y, z, l, r, hex)` | One icicle, hanging from its `y` | 0.18 × 0.18 × 0.90<br>`spike(M, 0, 1.5, 0, 0.9, 0.09, Heights.ICE[2])`<br>from 0.60 up to 1.50 | no | Mark 2 |

Left out: `sheet` (a skin of ice or snow laid over the land); `ICE` `SNOW` `ROCK` `WOOD` `ROPE` (colours).

### The Landing’s pen (the Mark)
No furniture: a pen that draws and makes solid. Prows and halls drawn with it live in `mark-landing-*.js`.

`src/world/mark-landing-kit.js`, class `Build` · [the sheet](look/kits/landing.jpg)

```js
const M = new Build(seed, zone);   M.at(x, y, z, yaw);
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `wall(x, y, z, hx, hy, hz, yaw = 0)` | A block one cannot walk through | 1.8 × 0.40 × 1.0<br>`wall(0, 0.5, 0, 0.9, 0.5, 0.2)` | solid | Mark 2 |
| `beam(a, b, w = 0.12, h = w)` | A squared timber | 1.9 × 0.16 × 1.0<br>`beam([-0.9, 0.1, 0], [0.9, 1, 0], 0.16)` | no | Mark 5 |
| `loft(L, ink, z = 0)` | A carved thing along a line of points: a prow, a horn | 1.2 × 0.40 × 1.8 | no | Mark 2 |

Left out: `at` `mid` `world` `face` `hard` `stand` `climb` `ring` `post` (the pen, and what is solid but not drawn); `C` `S` `pol` (its colours and a seeded roll).

### Ships and wrecks (the sea)
Old hulls for the fog, and the spars every sea place borrows.

`src/world/fogship-kit.js` · [the sheet](look/kits/ships.jpg)

```js
spar(M, a, b, r0, r1);   // on any Mesher
```

| Piece | What it is | Across × deep × high (m) | Solid | Used in |
|---|---|---|---|---|
| `hulk(M, D, s)` | A whole old ship, or a broken part of one, by its numbers (`fogships.js` has eight) | 7.1 × 20.2 × 5.0 | solid, stood on | sea 1 |
| `spar(M, a, b, r0, r1 = r0, seg = 7, caps = true)` | A round spar, thinner at one end | 2.8 × 0.25 × 0.54<br>`spar(M.ink(0x6b5a44, SURF.wood), [-1.4, 0.15, 0], [1.4, 0.5, 0], 0.13, 0.07)` | no | sea 10 |
| `beam(M, a, b, w, h)` | A squared timber | 1.8 × 0.32 × 1.2<br>`beam(M.ink(0x6b5a44, SURF.wood), [-0.9, 0.1, 0], [0.9, 1, 0], 0.16, 0.2)` | no | sea 9 |
| `splinter(M, p, r, h, R)` | The broken end of a mast | 0.49 × 0.50 × 0.71<br>`splinter(M.ink(0x8a7656, SURF.wood), [0, 0.05, 0], 0.25, 0.6, rng('sheet:splinter'))` | no | sea 1 |
| `lantern(M, x, y, z, k = 1)` | A ship’s lantern. Its light is the place’s to add | 0.30 × 0.30 × 0.44<br>`lantern(M, 0, 1.6, 0)`<br>from 1.43 up to 1.87 | no | sea 4 |

Left out: `OLD` `NEW` `WEED` (its colours).

### Kit files with no sheet
- `kit.js`: the pen all the others draw with (`Mesher`: box, drum, log, roof, gable, cloth, quad, tri) and the surfaces (`SURF`).
- `roomkit.js`: what makes a room a room: light, doors, the way in and out. Nothing to stand in it.
- `ironhaven-garrison-kit.js`: a frame, colours and rolls for the walls and the barracks.
- `coast-guards-kit.js`: the guards’ bodies and arms: people, not places.
- `ironhaven-guards-kit.js`: the same, for Ironhaven.
- `coast-rooms-palace-kitchen.js`: not a kit: the palace’s kitchen, which has the letters in its name.
- `ironhaven-kit-house.js`: the inside of `ironhaven-kit.js`.
- `coast-kit-house.js`: the inside of `coast-kit.js`.
- `coast-kit-mat.js`: the same: its surfaces.
- `coast-kit-quarter.js`: the same: its streets.
- `coast-kit-bits.js`: the same: windows, doors, arcades, balconies, awnings, signs, vines. Parts of a house’s front, that only a house can carry.
- `mark-kit-house.js`: the inside of `mark-kit.js`.
- `mark-kit-mat.js`: the same: its surfaces.

<!-- kits: to here -->

## What is missing
What a place finisher would want first, in order. Nearly all of it is drawn somewhere already, inside one room, so the work is mostly to choose the best one and move it into a kit.
1. **A bed that any room may use.** Ten files draw a bed of their own. The best, `cot` in `coast-rooms-lane.js`, takes a size, colours and legs, but it is in a room’s file, and no other region may reach into one. It belongs in the joinery.
2. **A shop’s counter**, for the same reason: `counter` in `coast-rooms-port-home.js`.
3. **A market stall.** Four files draw one, for the Mark’s streets and the palace. No kit has it.
4. **A cupboard or a dresser with doors.** The kits have open `shelves` only; a cottage in the vale and a fine house in Ironhaven draw their own.
5. **A small cart for any road.** At least five files draw one. The farms’ is the best, and it stands only in the farms’ own frame.
6. **A wash tub, a washstand, an anvil, a writing desk, a loom.** All drawn by hand in the room that needed them. The anvil is the same lines in two smithies.
7. **A signpost and a cradle.** One of each stands somewhere, and no kit has them.
8. **Broken things:** a cracked barrel, a chair on its side, a table with a leg gone. Every piece is whole, and the burned and empty places want the other kind.

## What is done twice
| The same thing | In | Take |
|---|---|---|
| bench, stool, chair, barrel, candle, open book, door, banner, wall | the first kit and joinery; the Herald’s kit (`Fit`) | the first. `Fit` differs in its arguments, not its look: new rooms leave it alone |
| crate | the capital, Portclare, the Herald’s, camps | the capital’s indoors, the camps’ on open ground |
| bale; net | the capital, Portclare (net also the farms and the Mark’s things) | the one whose town it is |
| plain bed `cot` | the old town’s rooms, Portclare’s rooms | the old town’s: it takes more sizes |
| hanging lantern | the first kit, the capital, the Mark (one design); the Herald’s (another); ships (a third) | the first kit’s |
| sack; barrel out of doors | joinery, camps, the Mark’s things | joinery indoors; the Mark’s only in snow |
| camp fire | camps `fire`, heath `hearth` (near enough the same ring of stones), heights `campfire` (melts the snow, and warms) | heath’s, but the heights’ in snow |
| shelter of cloth on poles | camps `lean`, heights `windbreak` | by the weather |
| field wall | farms `dykes`, heath `dryWall` | `dykes` round a field, `dryWall` for a broken stretch |
| washing line | the capital `wash`, farms `THINGS.washing` | `wash` between walls, the farms’ on its own posts |
| stair | joinery, the Herald’s, gardens | joinery indoors, gardens for stone |
| rowing boat | camps `skiff`, the Mark’s rooms `boat`, the Mark’s things `boat` | the skiff |
| balustrade | avenue `parapet`, gardens `rail` | `parapet`: it goes in any direction |
| timber, rope, lump | five kits have a `beam` of their own, two a `rope`, two a `lump` | `beam` from *Shapes for stone and timber* |

**Names that mislead.** Two classes are called `Port` (the capital’s, Portclare’s), two `Round` (the mages’, the church’s) and two `Build` (the harbour’s, the Landing’s): go by the file. A `pot` is a lobster pot in the capital and an ink pot at the Herald’s. A `head` is an arch in the joinery and a figurehead in the Mark.
