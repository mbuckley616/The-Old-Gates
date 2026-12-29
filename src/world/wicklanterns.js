/* global THREE */
// A lantern on a sill for each of the nine (Session 3962; docs/story/the-deepwood-road.md: "a lantern on a sill for each name: a town still trusted with people's things"; Michael's A
// on #3444, 28 Dec 2026). They are there once Wat has been told to keep the horses (game/wick.js, `town`), on the windows that look on the road, lit from dusk to morning. Each has
// its horse's tag tied to it, and the tag may be read: what the lanterns are for is told by nothing else. By day one of them is on Hild's knee (world/hild.js).
import { G } from '../game/ctx.js';
import { town } from '../game/wick.js';
import { Ride } from '../game/ride.js';
import { mergeGeos } from '../render/shared.js';
import { SILLS } from './hearthwick.js';
import { box, drum, thing } from './wickprops.js';
import { heightAt } from './land.js';
import { FIELDED, STABLED } from './wickstable.js';

/* the tags of the nine who were left (world/wickstable.js); two of those in the paddock have none written there, and "everybody's a week" */
const NAMES = [...STABLED.filter((q) => q[2]).map((q) => q[2]), ...FIELDED.map((q) => q[6] || 'A week')];
export const LAMPS = [], hour = () => G.sky.hour, dark = () => hour() >= 17.6 || hour() < 6.8;
let made = null, glow = null;
/* nine of the sills there are, the inn's four, and one at each house along the road */
export function pick() {
  const by = {}; for (const s of SILLS) (by[s.house] ||= []).push(s); const out = [];
  out.push(...by.inn || []); for (let r = 0; out.length < 9 && r < 6; r++) for (const k in by) if (k !== 'inn' && by[k][r] && out.length < 9) out.push(by[k][r]);
  return out;
}
function make() {
  const g = made = new THREE.Group(); g.name = 'hearthwick:lanterns'; (G.builtOf.deepwood.group || G.scene).add(g); glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 0.95, 0.32) });
  const iron = 0x35332f, body = thing([[box(0.15, 0.018, 0.15, 0, 0.009, 0), iron], [box(0.15, 0.018, 0.15, 0, 0.225, 0), iron], [drum(0.085, 0.02, 0.06, 0, 0.262, 0, 4).rotateY(Math.PI / 4), iron], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [box(0.012, 0.2, 0.012, a * 0.066, 0.117, b * 0.066), iron]), [drum(0.026, 0.024, 0.08, 0, 0.058, 0, 8), 0xe0d6b8], [box(0.004, 0.09, 0.004, 0.05, 0.19, -0.083, 0, 0.3), 0xa89a78], [box(0.055, 0.075, 0.004, 0.06, 0.12, -0.086, 0, 0.1), 0xe6dcc4], [box(0.036, 0.005, 0.0052, 0.06, 0.13, -0.087, 0, 0.1), 0x4a4034], [box(0.026, 0.005, 0.0052, 0.056, 0.112, -0.087, 0, 0.1), 0x4a4034]]);
  const flame = mergeGeos([drum(0.017, 0.003, 0.055, 0, 0.128, 0, 7).toNonIndexed(), drum(0.004, 0.017, 0.02, 0, 0.094, 0, 7).toNonIndexed()]);
  pick().forEach((s, i) => {
    const m = body.clone(), f = new THREE.Mesh(flame, glow), halo = { x: s.x, y: s.y + 0.12, z: s.z, zone: '', lit: 0.7, big: true }; m.position.set(s.x, s.y, s.z); m.rotation.y = s.yaw; m.scale.setScalar(1.3); m.add(f); g.add(m); if (G.fx && G.fx.lamps) G.fx.lamps.push(halo); LAMPS.push({ m, f, halo, s, tag: NAMES[i] });
  });
}
function tick() {
  if (!G.started || G.zone !== 'deepwood' || !G.builtOf || !G.builtOf.deepwood || !SILLS.length || (!made && town() !== 'keep')) return;
  if (!made) make(); const on = town() === 'keep', street = G.wickstreet, by = (i) => on && (street && street.knows(i) ? street.lit(i) : dark()) /* (by whoever goes round with the light, once they are about: world/wickstreet-crowd.js; Session 3980) */, held = !!(G.hild && G.hild.T.holds); made.visible = on;
  for (let i = 0; i < LAMPS.length; i++) { const L = LAMPS[i], here = !(i === 8 && held), lit = by(i); L.m.visible = here; L.f.visible = lit; L.halo.zone = lit && here ? 'deepwood' : ''; }
}
const step = Ride.sync; Ride.sync = function () { step.call(this); tick(); };
/* the low ones may be read from the road */
export const lampSpots = (add) => { for (let i = 0; i < 9; i++) add({ id: 'wick:lantern:' + i, zone: 'deepwood', get x() { const L = LAMPS[i]; return L ? L.s.x - Math.sin(L.s.yaw) * 0.7 : 0; }, get z() { const L = LAMPS[i]; return L ? L.s.z - Math.cos(L.s.yaw) * 0.7 : -9999; }, get y() { const L = LAMPS[i]; return L ? heightAt(L.s.x - Math.sin(L.s.yaw), L.s.z - Math.cos(L.s.yaw)) : 0; }, r: 1.3, label: 'Read the tag on the lantern', when: () => !!LAMPS[i] && made.visible && LAMPS[i].m.visible, act: () => G.emit('note', '“' + LAMPS[i].tag + '.”') }); };
G.wicklanterns = { LAMPS, NAMES };
