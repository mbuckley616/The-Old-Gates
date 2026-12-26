/* global THREE */
/* A chase over Ironhaven's roofs by night, to try (Session 3652; his note of 26 Dec 2026: "chasing a bandit or
   suspicious figure across rooftops or something would be fun"). On the jump-in `ironhaven-chase` and nowhere else:
   no quest, no name, no line of talk, nothing saved, nothing left standing in the city when the jump-in is left.

   What it is. A hooded figure stands on a roof's edge in sight of you, looks at you, and runs. You run it down.
   - THE ROUTE is `ROUTE` (game/chase-route.js): where a body with no powers at all ran, written down as it ran, a
     row every tenth of a second: [x, y, z, what it was doing]. The runner goes where that body went, so everything
     it does a player can do: it was done by the player's own body, on the player's own rules.
   - PACE. The runner plays that run back faster or slower by how far behind you are (`PACE`): a little faster than
     a sprint when you are close, slower when you are far, so that it is in sight at nearly every moment. It never
     leaves the line and never jumps along it.
   - TWO WAYS at the places in `FORKS`: the runner takes the one you are not standing on.
   - WHAT WAS MENDED is `PROPS`: a roofer's ladder or a builder's stage where the roofs as built leave a step no
     plain jump climbs. They stand only while the chase does.
   - LOST: farther behind than `LOSE.far` for `LOSE.secs` and it is gone, and the chase begins again. So does a death.
   - CAUGHT: a blow that reaches it, or running into it, brings it down: on its knees, hood up. There it ends. */
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';
import { lambert } from '../render/shared.js';
import { ROUTE, FORKS, PROPS, STAND } from './chase-route.js';

export const PACE = { close: 9, far: 34, fast: 1.12, slow: 0.62, least: 0.3, head: 1.6 };
export const LOSE = { far: 60, secs: 10 };
export const CATCH = { reach: 1.5, blow: 2.6 };

/* ---------------- what was mended: ladders and stages, standing only while the chase does ---------------- */
const WOOD = 0x6b5138, POLE = 0x4a3a2a;
function buildProps(zone) {
  const root = new THREE.Group(); root.name = 'chase:props'; const solid = [];
  const wood = lambert({ color: WOOD }), pole = lambert({ color: POLE });
  const box = (m, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; return b; };
  for (const p of PROPS) {
    if (p.t === 'ramp') {
      /* a ladder or a plank from a to b: a floor that climbs with it */
      const [ax, ay, az] = p.a, [bx, by, bz] = p.b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), len = Math.hypot(L, by - ay), w = p.w || 1.1;
      const f = zone.floor((ax + bx) / 2, (az + bz) / 2, w / 2, L / 2, Math.atan2(dx, dz), (lx, lz) => (ay + by) / 2 + lz * (by - ay) / L, true); f.high = false; solid.push(f);
      const g = new THREE.Group(); g.position.set((ax + bx) / 2, (ay + by) / 2 - 0.04, (az + bz) / 2); g.lookAt(bx, by - 0.04, bz);
      if (p.plank) g.add(box(wood, w, 0.06, len, 0, 0, 0));
      else { g.add(box(pole, 0.09, 0.1, len, -w / 2 + 0.05, 0, 0), box(pole, 0.09, 0.1, len, w / 2 - 0.05, 0, 0)); for (let s = -len / 2 + 0.2; s < len / 2; s += 0.34) g.add(box(wood, w - 0.1, 0.05, 0.09, 0, 0.01, s)); g.add(box(wood, w * 0.5, 0.03, len, 0, -0.03, 0)); }
      root.add(g);
    } else if (p.t === 'deck') {
      /* a builder's stage: boards on poles, down to the ground or to `foot` */
      const [x, y, z] = p.at, hx = p.hx, hz = p.hz, yaw = p.yaw || 0, foot = p.foot ?? zone.ground(x, z);
      solid.push(zone.floor(x, z, hx, hz, yaw, y, false));
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.add(box(wood, hx * 2, 0.07, hz * 2, 0, y - 0.035, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(pole, 0.11, y - foot + 0.9, 0.11, sx * (hx - 0.06), (y + 0.9 + foot) / 2, sz * (hz - 0.06)));
      for (const sx of [-1, 1]) g.add(box(pole, 0.07, 0.07, hz * 2, sx * (hx - 0.06), y + 0.9, 0));
      root.add(g);
    }
  }
  G.scene.add(root);
  return { root, remove() { G.scene.remove(root); root.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const f of solid) zone.remove(f); const a = zone.floors; for (let i = a.length - 1; i >= 0; i--) if (solid.includes(a[i])) a.splice(i, 1); } };
}

export const Chase = {
  on: false, props: null,
  /* the props alone, for a check that tries the route before anything runs it */
  mend(on = true) { if (this.props) { this.props.remove(); this.props = null; } if (on) this.props = buildProps(Zones.ironhaven); return this.props; },
  begin() { this.end(); this.mend(true); this.on = true; G.chase = this; },
  end() { this.mend(false); this.on = false; },
  update() {},
};
G.chaseKit = { Chase, ROUTE, FORKS, PROPS, STAND };
