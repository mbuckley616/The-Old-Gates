// In a talk, the view is on the person speaking (Session 3658; Michael's C on DECISION #3165, 26 Dec 2026: "On the
// person speaking", "I think this is right"). With somebody who wears the new body (actors/people.js) the camera of
// `startTalk` (game/play.js) is taken further: in beside the hero, on the other's head and shoulders, over half a
// second, and back the same way. With the old body nothing here runs and a talk is seen as it always was.
//
// It is a view and nothing else. It reads who is spoken to and where the talk's page lies on the screen; it writes the
// camera's `cut` and one number, `G.talkOut` (the seconds the view takes to go back, which play.js hands to
// `Cam.release`). It holds nothing still, changes no line and is saved nowhere.
//
// - WHERE THE CAMERA STANDS: `places()` below, tried in order: either side of the hero, then nearer the speaker, then
//   at the hero's shoulder. A place is taken when nothing solid is at it, nothing solid and nobody stands between it
//   and the speaker's head and chest. With none clear the talk keeps the camera it had (`V.how === 'old'`).
// - WHERE THE SPEAKER IS ON THE SCREEN: read off the page's real box (`.talk`), never a guess: over the page where there
//   is the height for a head and shoulders, else in the wider margin beside it. The page only ever pushes the view one
//   way in a talk (its highest top so far), so the picture does not bob as lines grow and shrink.
// - The hero's answers move nothing: the view stays on the other person.
import { G } from './ctx.js';
import { Zones } from '../world/collide.js';

export const VIEW = { ease: 0.5, out: 0.5, side: 0.45, fwd: 0.4, eye: 1.62, head: 0.4 /* of the screen's height */, tall: 0.28 /* a head, in metres (12% larger since Session 3647) */, fovMin: 12, fovMax: 56, min: 0.95 /* never nearer the head than this */, lead: 0.17 /* how far to one side of the middle the head is put, of the screen's width */ };
const V3 = THREE.Vector3;
const V = { on: false, how: '', e: null, npc: null, zone: '', cut: null, pos: new V3(), head: new V3(), at: new V3(), fov: 21, top: 1, boxT: 0, sign: 1, n: 0 };
const _h = new V3(), _d = new V3(), _r = new V3(), _u = new V3(), _c = new V3(), UP = new V3(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* who is spoken to, as a body on the screen: the nearest of the new bodies to where the talk says they are */
function bodyOf(npc) {
  const all = G.people && G.people.People.all; if (!all || !npc || !npc.pos) return null;
  let best = null, bd = 0.8;
  for (const e of all) {
    if (!e.fig || !e.isNear || !e.near || !e.near.visible) continue;
    const m = e.fig.F.bones.head.matrixWorld.elements;
    const d = Math.hypot(m[12] - npc.pos.x, m[14] - npc.pos.z); if (d < bd && Math.abs(e.fig.F.bones.head.matrixWorld.elements[13] - npc.pos.y - 1.2) < 1.6) { bd = d; best = e; }
  }
  return best;
}
function headOf(e, out) { const m = e.fig.F.bones.head.matrixWorld.elements; return out.set(m[12], m[13] + 0.1, m[14]); }

/* everybody a view could be blocked by: where each stands, but for the two who are talking */
function others(e, npc) {
  const out = [], p = G.player, add = (x, y, z) => { if (Math.hypot(x - npc.pos.x, z - npc.pos.z) > 0.5 && Math.hypot(x - p.pos.x, z - p.pos.z) > 0.3) out.push(x, y, z); };
  const all = G.people.People.all;
  for (const o of all) { if (o === e || !o.rig || !o.rig.root || !o.rig.root.visible) continue; const w = o.rig.root.getWorldPosition(_c); if (Math.abs(w.x - p.pos.x) < 8 && Math.abs(w.z - p.pos.z) < 8) add(w.x, w.y, w.z); }
  for (const L of [G.folk, G.foes]) if (L) for (const f of L) { if (f === npc || f.dead || !f.pos || (f.zone && f.zone !== G.zone) || (f.rig && f.rig.root && !f.rig.root.visible)) continue; if (Math.abs(f.pos.x - p.pos.x) < 8 && Math.abs(f.pos.z - p.pos.z) < 8) add(f.pos.x, f.pos.y, f.pos.z); }
  return out;
}
/* is the way from a place to a point clear of what is solid and of whoever stands about */
function clearTo(zn, pos, to, who) {
  const dx = to.x - pos.x, dy = to.y - pos.y, dz = to.z - pos.z, d = Math.hypot(dx, dy, dz); if (d < 0.01) return false;
  if (zn.ray(pos.x, pos.y, pos.z, dx / d, dy / d, dz / d, d - 0.3, 0.1) < d - 0.3 - 0.11) return false;
  const l2 = dx * dx + dz * dz || 1;
  for (let i = 0; i < who.length; i += 3) {
    const t = clamp(((who[i] - pos.x) * dx + (who[i + 2] - pos.z) * dz) / l2, 0, 1), y = pos.y + dy * t;
    if (y < who[i + 1] - 0.2 || y > who[i + 1] + 2.0) continue;
    if (Math.hypot(pos.x + dx * t - who[i], pos.z + dz * t - who[i + 2]) < 0.42) return false;
  }
  return true;
}
/* the places a camera may stand, best first: [how far toward the speaker, which side, its name] */
const places = () => [[VIEW.fwd, 1, 'side'], [VIEW.fwd, -1, 'other side'], [1, 1, 'nearer'], [1, -1, 'nearer, other side'], [VIEW.fwd, 2.1, 'wide'], [VIEW.fwd, -2.1, 'wide, other side'], [0, 1, 'shoulder'], [0, -1, 'shoulder, other side']];

function choose(e, npc) {
  const p = G.player, zn = Zones[G.zone]; if (!zn) return null;
  const head = headOf(e, _h), dx = head.x - p.pos.x, dz = head.z - p.pos.z, l = Math.hypot(dx, dz); if (l < 0.6 || l > 6) return null;
  const fx = dx / l, fz = dz / l, who = others(e, npc), eye = p.pos.y + VIEW.eye;
  V.why = '';
  const no = (name, w) => { V.why += name + ': ' + w + '; '; };   /* (why each place was passed over: for a check to read) */
  for (const [f, side, name] of places()) {
    const fw = f === 1 ? Math.max(VIEW.fwd, l - 1.5) : f; if (f === 1 && fw < VIEW.fwd + 0.25) continue;   /* (no nearer place: it is the first again) */
    const x = p.pos.x + fx * fw - fz * VIEW.side * side, z = p.pos.z + fz * fw + fx * VIEW.side * side;
    const y = head.y + clamp(eye - head.y, -0.22, 0.32);   /* near the hero's eye, and never far over or under the one looked at: seated, or up a step */
    V.pos.set(x, y, z); if (V.pos.distanceTo(head) < VIEW.min) { no(name, 'too near'); continue; }
    if (zn.blocked(x, y, z, 0.3) || zn.blocked(x, y - 0.25, z, 0.3)) { no(name, 'in something'); continue; }
    /* and the camera must be somewhere the hero could have looked from: nothing solid between it and their own eye */
    _c.set(p.pos.x, eye, p.pos.z); if (!clearTo(zn, _c, V.pos, [])) { no(name, 'behind something'); continue; }
    if (!clearTo(zn, V.pos, head, who)) { no(name, 'head hidden'); continue; }
    _c.set(head.x, head.y - 0.34, head.z); if (!clearTo(zn, V.pos, _c, who)) { no(name, 'chest hidden'); continue; }
    V.sign = Math.sign(side); return name;
  }
  return null;
}

/* where the page lies: its top, from the screen's top, as a part of the screen's height; and the margins beside it */
function box() {
  let W = 1920, H = 1080, top = 0.68, left = 0.3, right = 0.3;
  try {
    W = window.innerWidth || W; H = window.innerHeight || H;
    const el = document.querySelector('.talk'), r = el && el.getBoundingClientRect();
    if (r && r.height > 40 && r.width > 40) { top = r.top / H; left = r.left / W; right = 1 - r.right / W; }
    else { const w = Math.min(760, 0.84 * W) + 62; left = right = (1 - w / W) / 2; top = 1 - 0.05 - 300 / H; }
  } catch (err) { /* no page */ }
  return { W, H, top: clamp(top, 0.05, 0.95), left, right };
}
/* the head's place and size on the screen, by the room the page leaves: [x, y] from the top left as parts of the
   screen, and the head's height as a part of the screen's height */
export function layout(b, heroSide) {
  /* to one side of the page: the speaker looks toward the hero, so the head goes to the other side and the room is
     left where they look. On a narrow screen there is less of a side to go to */
  const lead = -heroSide * Math.min(VIEW.lead, Math.max(0.06, Math.max(b.left, b.right) + 0.02));
  if (b.top >= 0.42) { const h = Math.min(VIEW.head, b.top * 0.6); return { x: 0.5 + lead, y: b.top * 0.4, h, where: 'over' }; }
  const col = Math.max(b.left, b.right);
  if (col >= 0.12) { const h = Math.min(VIEW.head, col * b.W / b.H * 0.6); return { x: b.left >= b.right ? b.left / 2 : 1 - b.right / 2, y: 0.4, h, where: 'beside' }; }
  return { x: 0.5 + lead, y: b.top * 0.5, h: Math.max(0.08, b.top * 0.7), where: 'over, small' };
}
function aim(dt, first) {
  const p = G.player, head = headOf(V.e, _h);
  if (first) V.head.copy(head); else V.head.lerp(head, 1 - Math.exp(-3 * dt));
  const b = box(); V.top = Math.min(V.top, b.top); b.top = V.top;
  _d.subVectors(V.head, V.pos); const d = _d.length(); _d.multiplyScalar(1 / d);
  _r.crossVectors(_d, UP).normalize(); _u.crossVectors(_r, _d);
  const heroSide = Math.sign((p.pos.x - V.pos.x) * _r.x + (p.pos.z - V.pos.z) * _r.z) || 1;
  const L = layout(b, heroSide); V.where = L.where;
  const fov = clamp(2 * Math.atan(VIEW.tall / (2 * d * L.h)) * 180 / Math.PI, VIEW.fovMin, VIEW.fovMax), th = Math.tan(fov * Math.PI / 360);
  const nx = (L.x * 2 - 1) * th * b.W / b.H, ny = (1 - L.y * 2) * th;
  /* the point to look at that leaves the head at (nx, ny): the head, less its place across and up the picture */
  _c.copy(_d).addScaledVector(_r, -nx).addScaledVector(_u, -ny).normalize().multiplyScalar(d).add(V.pos);
  const k = first ? 1 : 1 - Math.exp(-5 * dt);
  V.at.lerp(_c, k); V.fov += (fov - V.fov) * k;
}

function begin(t) {
  V.on = false; V.how = ''; G.talkOut = 0;
  const p = G.player, npc = t && t.npc;
  if (!npc || !p || p.mode !== 'talk' || G.cinematic || !G.cam.cut || t.id === 'draft') return;
  const e = bodyOf(npc); if (!e) { V.how = 'old body'; return; }
  const how = choose(e, npc); V.n++;
  if (!how) { V.how = 'old'; return; }
  V.e = e; V.npc = npc; V.zone = G.zone; V.how = how; V.top = 1; aim(0, true);
  G.cam.frame(V.pos, V.at, V.fov, VIEW.ease); V.cut = G.cam.cut; V.on = true;
}
/* each frame, after everyone's animation has run (actors/gaze.js calls it) */
export function talkViewTick(dt) {
  if (!V.on || V.stamp === G.t) return; V.stamp = G.t;   /* (asked by every face that is ticked: once a frame is enough) */
  if (G.cam.cut !== V.cut || !G.talking || !V.e.fig || G.zone !== V.zone) { V.on = false; return; }   /* (another view was asked for, or the body was put away: this one lets go and touches nothing) */
  V.boxT -= dt; aim(dt, false);
  V.cut.at.copy(V.at); V.cut.fov = V.fov;
}
G.on('talkOpen', (t) => { try { begin(t); } catch (err) { V.on = false; G.talkOut = 0; if (G.errs) G.errs.push('talkview: ' + err.message); } });
/* the way back: eased when the talk ended as a talk does, and at once when something took it (a blow, a death, a door) */
G.on('talkClose', () => {
  const p = G.player, was = V.on && G.cam.cut === V.cut; V.on = false; V.cut = null;
  G.talkOut = was && p && p.mode === 'talk' && !p.dead && G.zone === V.zone && !G.cinematic ? VIEW.out : 0;
});
G.talkView = { VIEW, V, layout, places };
