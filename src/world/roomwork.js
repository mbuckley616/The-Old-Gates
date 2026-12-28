/* What a room's making leaves for when it has been built (Session 3880; world/roomkit.js): the light laid on every corner of it, a picture painted
   pixel by pixel. That was most of the third of a second to a second and a half behind a room's first door. A room's `build` hands each over here as
   a generator, and the room does them after it, a piece at a time while somebody walks up to its door, or all at once if they are in already. What is
   put off fills in an array that the room's mesh already holds, so nobody may read it before the room is whole; and it takes hold of what it needs
   before it is put off (its first piece is done at once), so that what the build does next cannot change it */
const waiting = []; let open = false;
export function whenBuilt(work) { const r = work.next(); if (r.done) return; if (open) waiting.push(work); else for (const _ of work); }
/* a room's build, itself in steps or not, and all that it put off. Another's may be made between its pieces, never inside one */
export function* built(build) {
  const mine = [], step = (fn) => { const was = open; open = true; try { return fn(); } finally { open = was; mine.push(...waiting.splice(0)); } };
  let out = step(build); if (out && out.next) for (;;) { const r = step(() => out.next()); if (r.done) { out = r.value; break; } yield; }
  yield; for (const w of mine) yield* w;
  return out || {};
}
