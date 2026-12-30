# People, voices and sound
For the body files of `src/actors/` (figure, rig, wear, faces, folk), the crowds, and `src/core/`'s sounds and music. The first part is the rules; a hook
hands it to a session the first time it touches one of those files. Numbers are sessions (`docs/devlog/`, and `build-log.md`).

## Musts
**Bodies**
- `person` and `EVERYONE` (`actors/people.js`) are the one place that says who wears the new body. The undead, the Warden, Varek and the wraith are never changed by it; the old build in `rig.js` stays for them.
- A mouth has seven bones: move them through `MOODS`, never one by one. A new face's jaw is `deep`. Somebody who should not greet you with a smile has a `bearing`.
- Every item has a row in `THINGS` (`actors/things.js`), or `smoke` names it. What is held or hung is the look only.
- A person far from you is not stepped: one wanted elsewhere is set down with `settle()`. A person in a crowd's way needs nothing written: the ways bend round what is built.
- A shape file imports only shape files (`actors/bodyworker.js` works them out off the page's thread).
- A Markman is `world/markmen.js` (`mass` on a look; 4063). Everything a player wears comes off but the underclothes (`figure-bare.js`; 4095), and a child is never undressed.
- No new line of talk is written here: a line is Michael's, or one inside a page of `docs/story/` he has approved.

**Voices**
- People and creatures are recordings (3935). A sound a body makes is asked for with **that body's own `pos`**, never a copy.
- A new creature's voice: a row of `VOICES` (`core/voicetable.js`), a line of `voiceOf` and of `ASKED`, and its takes in `tools/voiceset.py`.
- Voices are a high T at most (his word; 3996). `core/chant.js` is only what is sung until a file has come. Nothing in the game plays `sounds/voices/`.

**Sounds and music**
- A new sound wants a line in `src/soundlist.js` (its set, how loud, a plain name), and a new file of sounds one in `src/soundsall.js`, in alphabetical order; or `smoke` names it.
- What a power given sounds like is `elementPiece(school, …)` (`core/elementpiece.js`; 3915), one piece an element: never write another.
- Recipes go in a `…-sounds.js` that imports nothing of the world. `node tools/sounds.mjs --only=<name>` measures one.
- `G.sound` is null for the first moment of a start: use `say`.
- A new room needs only its people and, if it is unlike the rest, its manner in `PLACE` (`game/voices.js`).

## What has bitten us here, word for word
- Equipping rebuilds the body: `equip` and `recalc(true)` leave `player.anim` a new object. A check that keeps
  `p.anim` from before an equip reads a body that is no longer drawn (Session 3183: a torch that was not there).
- A blow's hit-stop makes one step a twentieth of the next. The cloak scaled each point's speed by that ratio, and a
  thrown body's cloak went to NaN and drew as a band across the screen; a point is now held within its length of the
  shoulder (`actors/cape.js`; Session 3420). Anything that divides by the last step must bound what it gets.
- A library checked out with a `.gitattributes` of `* text eol=crlf` has its recordings broken with its line ends (Session 3915): `* -text` in `.git/info/attributes` and a fresh checkout mend it.
