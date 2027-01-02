---
role: places
order: 10
files: docs/kits.md, docs/look/kits/, tools/kits*
from: his word on 30 Dec 2026 (the token proposal, "a catalogue of ready pieces") and on 31 Dec (the roles)
---
# A catalogue of the pieces the game already has

**His words.** The proposal he brought asks for a library of ready pieces "so that agents assemble and do not make again"; he approved it with the roles.
**Make.** `docs/kits.md`: every kit under `src/world/` (`*kit*.js`, 30-odd files), one row a piece: its name as it is called, what it is, its size in metres, whether it is solid, which regions use it. A sheet a kit, drawn by the game itself (`tools/kits.mjs`), so that it can be drawn again when a kit changes. Then half a page: what is missing that a place finisher would want first, and which kits do the same thing twice.
**Free.** The form of the sheets, and how the script finds the pieces. Nothing in the game changes.
**Read.** `docs/team/sonnet.md` (who will use it), `tools/look.mjs` for how a picture is taken. The kits' own first lines; not their insides, unless a row cannot be filled without.
**See it.** Your own sheets: could a stranger pick a barrel, a bench and a lamp for a poor man's house from them, and call them right?
**Done when.** Every exported piece has a row or is named as left out, and why. `node tools/kits.mjs` draws all sheets in under two minutes. Each picture under 400 KB. No card: it is the team's.
