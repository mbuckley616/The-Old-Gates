// What a face is doing (Session 3646; Michael, 26 Dec 2026: "The expressions could be more exaggerated"). An expression
// is a row of MOODS: how far each thing of the new figure's face and carriage is moved from rest. It is held, and eased
// into over a fifth to a third of a second. Theatre, not a portrait: at four metres a head is fifty pixels tall, so what
// tells one from another there is the mouth's shape and whether it is open, the white of the eye, the slope of the
// brows, and above all how the head is carried and where the shoulders are.
//
//   setMood(rig, name, secs)   hold `name` until told otherwise (`setMood(rig, null)` lets go); with `secs`, for that long
//   baseMood(rig, name)        its standing one, which it goes back to (gaze.js sets this for itself a few times a second)
//   feel(owner, name, secs)    the same asked of whoever owns the body; `owner.mood = name` holds one for as long as it is set
// A rig that is no new figure has no `gz`, and both do nothing. actors/gaze.js calls `moodTick` and reads `mood.v` for
// the lids, the brows and the head; figure.js reads `v.jaw`.
//
// A row's numbers (all 0 where not given):
//   cu, co   a corner of the mouth up, and out from the middle (metres)        asym  one corner more than the other (0..1)
//   jaw      the mouth open (1 is as far as talk opens it)                     lu    the upper lip drawn up off the teeth (m)
//   lid      the upper lids, radians: up is wider                             un    the lower lids up (radians)
//   bu, bi   the brows up (m), and their inner ends up (radians; down is a scowl)
//   hp, hy, hr   the head: chin up, turned aside (the eyes stay on what they look at), tipped to a shoulder (radians)
//   np       the neck: the head carried forward (down is forward)              cp    the chest bowed (radians)
//   cy, cr   the chest turned aside and bent to one side (radians)
//   sh, sa   the shoulders up (m), and the right one more than the left
//                                                        ease  seconds to get there
//   shake    the shoulders shaking, as in a laugh (1 is a laugh)             ct    the chest turned toward what is looked at (a share)
//   ao, af, fb   the arms: out from the sides (in is negative), brought forward, and bent at the elbow (radians). These
//            are added to what the animation does, and only for one who is not fighting (gaze.js)
import { G } from '../game/ctx.js';

export const MOODS = {
  calm: { ease: 0.3 },
  noticing: { bu: 0.0065, bi: 0.05, lid: 0.17, jaw: 0.3, hp: 0.17, np: 0.06, cp: -0.07, ct: 0.5, sh: 0.012, fb: 0.22, ease: 0.2 },
  pleased: { cu: 0.0095, co: 0.0055, un: 0.32, lid: -0.07, bu: 0.002, hr: 0.21, hp: 0.04, cp: -0.09, cr: -0.05, ao: 0.14, af: -0.06, ease: 0.3 },
  amused: { cu: 0.0095, co: 0.0095, jaw: 0.12, lu: 0.0008, un: 0.42, lid: -0.12, bu: 0.004, hp: 0.26, hr: -0.06, asym: 0.07, cp: -0.2, np: 0.08, ao: 0.1, af: -0.1, sh: 0.008, shake: 1, ease: 0.25 },
  wary: { cu: -0.0025, co: -0.0015, lid: -0.2, un: 0.32, bu: -0.004, bi: -0.14, hp: -0.1, hy: 0.3, hr: 0.06, cy: 0.16, cp: -0.04, sh: 0.008, af: 0.1, fb: 0.25, ease: 0.3 },
  angry: { cu: -0.0035, co: 0.002, jaw: 0.4, lu: 0.004, lid: 0.06, un: 0.2, bu: -0.0055, bi: -0.24, hp: -0.08, np: -0.22, cp: 0.14, sh: 0.022, ao: 0.3, af: -0.06, fb: 0.5, ease: 0.2 },
  afraid: { cu: -0.003, co: 0.004, jaw: 1.0, lid: 0.26, bu: 0.007, bi: 0.24, hp: 0.02, np: 0.14, cp: -0.2, sh: 0.045, hr: 0.05, ao: -0.06, af: 0.45, fb: 1.5, ease: 0.2 },
  sad: { cu: -0.009, co: -0.001, lid: -0.14, bu: -0.001, bi: 0.28, hp: -0.3, hr: 0.12, np: -0.16, cp: 0.16, sh: -0.022, af: 0.08, ease: 0.33 },
  pain: { cu: -0.0025, co: 0.008, jaw: 0.14, lu: 0.005, lid: -0.74, un: 0.42, bu: -0.006, bi: -0.2, hp: -0.02, hr: -0.24, np: -0.08, cp: 0.22, cr: -0.2, sh: 0.012, sa: 0.03, ao: -0.05, af: 0.3, fb: 1.2, ease: 0.2 },
  tired: { cu: -0.001, jaw: 0.32, lid: -0.58, bu: 0.0045, hp: -0.13, hr: -0.08, np: -0.22, cp: 0.2, cr: -0.05, sh: -0.03, af: 0.12, ease: 0.33 },
};
export const MOOD_NAMES = Object.keys(MOODS);
/* three more that the game's moments want and the sheet does not show: hunched in the rain, an enemy's shout as a heavy
   blow is drawn back (a mouth that wide is seen across a fight), and the set teeth of somebody hauling themselves up */
Object.assign(MOODS, {
  cold: { cu: -0.002, lid: -0.1, un: 0.14, bu: -0.002, hp: -0.14, np: -0.1, cp: 0.08, sh: 0.03, ao: -0.05, ease: 0.33 },
  roar: { cu: -0.002, co: 0.006, jaw: 1.7, lu: 0.005, lid: 0.2, un: 0.1, bu: -0.006, bi: -0.3, hp: 0.06, np: -0.2, cp: 0.1, sh: 0.02, ease: 0.2 },
  /* and those who sit and wait (Session 3919). `noticing` is a start, brows up and mouth open, and it was hung on lines that are only listened to: his note of Orla, 28 Dec 2026, is that
     she looks surprised, and she has been there thirty years. `heed` listens; `dour` is a face at rest that has set that way; `firm` is that with its chin up; `wry`, one corner of it gives */
  heed: { bu: 0.0008, bi: -0.03, lid: -0.02, un: 0.08, hp: -0.02, np: -0.08, ct: 0.5, ease: 0.33 },
  dour: { cu: -0.0052, co: -0.001, lid: -0.17, un: 0.2, bu: -0.0038, bi: -0.11, hp: -0.1, np: -0.05, cp: 0.05, ease: 0.33 },
  firm: { cu: -0.0035, co: 0.0008, lid: -0.09, un: 0.24, bu: -0.0048, bi: -0.17, hp: 0.05, cp: -0.05, ct: 0.4, ease: 0.3 },
  wry: { cu: 0.0036, co: 0.0015, asym: 1, lid: -0.17, un: 0.28, bu: -0.002, bi: -0.06, hp: 0.05, hr: 0.07, ease: 0.3 },
  strain: { co: 0.006, cu: 0.001, jaw: 0.3, lu: 0.004, lid: -0.22, un: 0.3, bu: -0.005, bi: -0.12, ease: 0.2 },
});
const KEYS = ['cu', 'co', 'jaw', 'lu', 'lid', 'un', 'bu', 'bi', 'hp', 'hy', 'hr', 'np', 'cp', 'cy', 'cr', 'sh', 'sa', 'shake', 'ct', 'ao', 'af', 'fb', 'asym'];
/* how much of a row is used: 1 is the table. One number to turn the whole theatre up or down (G.mood.GAIN) */
export const TUNE = { gain: 1 };

export function makeMood(rig, r) {
  const m = rig.more, b = rig.bones, v = {}, to = {};
  for (const k of KEYS) { v[k] = 0; to[k] = 0; }
  const M = {
    rig, name: 'calm', hold: null, temper: 'calm', until: 0, t: 0, rate: 10, v, to, live: false, wrote: false, bob: 0, side: r() < 0.5 ? 1 : -1,
    /* no two faces rest alike: a mouth a little up or down at its corners, brows a little high or low, a head carried a little to one side */
    rest: { cu: (r() - 0.5) * 0.0024, bu: (r() - 0.5) * 0.002, bi: (r() - 0.5) * 0.07, lid: (r() - 0.5) * 0.05, hr: (r() - 0.5) * 0.06, hp: (r() - 0.5) * 0.05 },
    cR: m.cornR || null, cL: m.cornL || null, lipU: m.lipU || null, lipL: m.lipL || null, jR: m.cornRj || null, jL: m.cornLj || null, under: m.under || null, bR: m.browR || null, bL: m.browL || null,
    armR: b.armR, armL: b.armL, p0: null,
  };
  if (M.cR) M.p0 = { cR: M.cR.position.clone(), cL: M.cL.position.clone(), lu: M.lipU.position.clone(), ll: M.lipL.position.clone(), jR: M.jR.position.clone(), jL: M.jL.position.clone(), aR: b.armR.position.y, aL: b.armL.position.y };
  aim(M, 'calm');
  for (const k of KEYS) v[k] = to[k];
  return M;
}
function aim(M, name) {
  const row = MOODS[name] || MOODS.calm, g = TUNE.gain; M.name = MOODS[name] ? name : 'calm';
  for (const k of KEYS) M.to[k] = (row[k] || 0) * (k === 'asym' ? 1 : g) + (M.rest[k] || 0);
  if (M.rig.spec && M.rig.spec.child) { const T = M.to; if (row.cu > 0) { T.cu *= 1.2; T.co *= 1.25; T.asym = 0; } T.un *= 0.45; T.hr *= 0.6; }   /* a child's smile is open: wide, even, and the eyes not narrowed by it (Session 3707) */
  M.rate = 3.2 / (row.ease || 0.3); M.live = true;
}
export function setMood(rig, name, secs) { const g = rig && rig.gz, M = g && g.mood; if (!M) return; if (secs > 0) { if (M.name !== name) aim(M, name); M.until = M.t + secs; } else M.hold = MOODS[name] ? name : null; }
export function baseMood(rig, name) { const g = rig && rig.gz, M = g && g.mood; if (M && MOODS[name]) M.temper = name; }
/* A moment, asked of whoever owns a body (an enemy, a villager, you): `name` for `secs`, over whatever it was showing.
   It is written on the owner, so it does nothing to one in the old body, and nothing is saved */
export function feel(a, name, secs = 1.2) { if (a && MOODS[name]) { a.feel = name; a.feelTo = G.t + secs; } }
/* what a body shows this frame: its owner's moment; else what its owner holds (`owner.mood`: a line of talk, a show);
   else a moment of its own (`setMood` with seconds); else what it was told to hold; else its standing one, which gaze.js reads off where it is */
export function moodPull(M, o) {
  let name = M.temper;
  if (o && o.feel && G.t < o.feelTo) { name = o.feel; M.until = 0; }
  else if (o && o.mood) { name = o.mood; M.until = 0; }
  else if (M.until) return;
  else if (M.hold) name = M.hold;
  if (name !== M.name) aim(M, name);
}
export const moodOf = (rig) => (rig && rig.gz && rig.gz.mood ? rig.gz.mood.name : '');

/* each frame: ease toward what is held, and set the face's own bones. `far` leaves the face alone (nobody can see it) */
export function moodTick(M, dt, far) {
  M.t += dt;
  if (M.until && M.t >= M.until) { M.until = 0; aim(M, M.temper); }
  if (M.v.shake > 0.02 && M.p0) { const b = M.v.shake * 0.007 * Math.sin(M.t * 31) * (0.6 + 0.4 * Math.sin(M.t * 4.3)); M.armR.position.y = M.p0.aR + M.v.sh + M.v.sa + b; M.armL.position.y = M.p0.aL + M.v.sh - M.v.sa + b; M.bob = b; } else M.bob = 0;
  if (!M.live) return;
  const v = M.v, to = M.to, k = Math.min(1, dt * M.rate); let left = 0;
  for (const key of KEYS) { const d = to[key] - v[key]; v[key] += d * k; left += Math.abs(d) * (key === 'cu' || key === 'co' || key === 'lu' || key === 'bu' || key === 'sh' || key === 'sa' ? 40 : 1); }
  if (left < 1e-4) { for (const key of KEYS) v[key] = to[key]; M.live = false; }
  if (!M.p0) return;
  const p = M.p0, sh = v.sh, sa = v.sa; M.armR.position.y = p.aR + sh + sa + M.bob; M.armL.position.y = p.aL + sh - sa + M.bob;
  if (far) { if (M.wrote) { M.wrote = false; M.cR.position.copy(p.cR); M.cL.position.copy(p.cL); M.lipU.position.copy(p.lu); M.lipL.position.copy(p.ll); M.jR.position.copy(p.jR); M.jL.position.copy(p.jL); M.under.quaternion.set(0, 0, 0, 1); M.bR.quaternion.set(0, 0, 0, 1); M.bL.quaternion.set(0, 0, 0, 1); } M.live = true; return; }
  M.wrote = true;
  const a = v.asym * M.side, uR = v.cu * (1 + a), uL = v.cu * (1 - a);
  /* a corner drawn out goes back round the face as well as across it, and one drawn up comes a little forward on the cheek */
  M.cR.position.set(p.cR.x + v.co, p.cR.y + uR, p.cR.z + v.co * 0.55 - Math.max(0, uR) * 0.3);
  M.cL.position.set(p.cL.x - v.co, p.cL.y + uL, p.cL.z + v.co * 0.55 - Math.max(0, uL) * 0.3);
  M.jR.position.copy(p.jR).add(M.cR.position).sub(p.cR); M.jL.position.copy(p.jL).add(M.cL.position).sub(p.cL);   /* (the same two, as the jaw carries them) */
  /* the middle of both lips goes part of the way with the corners, so a smile is one curve and not two sides hung from a
     point (Session 3676; his note of 26 Dec 2026: "the top lip bends too much in the middle") */
  const mid = v.cu * (v.cu > 0 ? 0.45 : 0.15), back = Math.max(0, v.cu) * 0.12;
  M.lipU.position.set(p.lu.x, p.lu.y + v.lu + mid, p.lu.z - v.lu * 0.25 + back); M.lipL.position.set(p.ll.x, p.ll.y + mid, p.ll.z + back);
  M.under.quaternion.set(Math.sin(v.un * 0.5), 0, 0, Math.cos(v.un * 0.5));
  M.bR.quaternion.set(0, 0, Math.sin(-v.bi * 0.5), Math.cos(v.bi * 0.5)); M.bL.quaternion.set(0, 0, Math.sin(v.bi * 0.5), Math.cos(v.bi * 0.5));
}
