// Places under rock, for the ear (Session 3404). The cave behind the scarp fall, the barrow and whatever is dug next are
// each a pocket of their own making, and the sound knew none of them: the wind, the birds and the rain went on inside
// as they do on the grass. A place opts in with one call as it is built:
//
//   under({ id, zone, kind, size, box: [x0, x1, z0, z1], at(x, y, z) })
//
// `kind` is 'cave' or 'chamber' (UNDER in core/audio.js: what each sounds like). `size` is the place's length in metres,
// which sizes its echo. `box` is a quick bound in the world's x and z. `at` answers for a point inside the box: nothing
// if it is not under the rock, or { k } with how far in it is, 0 at the threshold to 1 a few strides inside, so that
// the open air falls away over those strides; and, where the place keeps one bed of the open air, { keep, kept }: its
// name and how much of it, 0 to 1 (the fall, heard from the cave behind it, most at the mouth).
// The flow asks `underAt` every frame for where the player stands and tells the sound (game/play.js). Nothing else reads
// it but the footstep, which is on stone under rock (main.js): no rule of play, nothing saved, nothing an enemy knows.
export const UNDER = [];
export function under(def) {
  const i = UNDER.findIndex((u) => u.id === def.id);
  if (i >= 0) UNDER[i] = def; else UNDER.push(def);
  return def;
}
export function underAt(zone, x, y, z) {
  for (const u of UNDER) {
    if (u.zone !== zone || x < u.box[0] || x > u.box[1] || z < u.box[2] || z > u.box[3]) continue;
    const r = u.at(x, y, z);
    if (r && r.k > 0) return { id: u.id, kind: u.kind, size: u.size, k: r.k, keep: r.keep || null, kept: r.kept || 0, dark: r.dark || 0 };   /* `dark`: how much of the day is put out there (render/gloom.js, Session 3443) */
  }
  return null;
}
