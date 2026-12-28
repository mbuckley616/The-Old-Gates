/* global THREE */
/* What turns on the loading page and is no item (Session 3961; ui/loading.js, `SHAPES`): those whose files come after a start. Until they are here no line that shows one is said.
   A shape is made when it is first shown and kept, since each is worked out in a tenth of a second or so */
import { SHAPES, plain } from './loading.js';
import { buildHare } from '../actors/hare-body.js';
import { buildOldStone } from '../world/oldstone.js';
import { modelShip } from '../world/ship.js';

const once = (make) => { let o = null; return () => { if (!o) o = make(); o.position.set(0, 0, 0); return o; }; };
SHAPES.hare = { yaw: 0.9, above: 0.12, make: once(() => plain(buildHare())) };
SHAPES.ship = { yaw: 0.7, above: 0.1, make: once(modelShip) };
SHAPES.stone = { yaw: 0.35, above: 0.06, make: once(() => {
  const parent = new THREE.Group(), st = buildOldStone({ id: 'loading:stone', form: 'small', magic: 'wind', x: 0, y: 0, z: 0, yaw: 0, parent });
  st.tick(0, { k: 1, near: 1, glow: 0, wide: 0, spin: 0, had: () => true }); return parent;
}) };
