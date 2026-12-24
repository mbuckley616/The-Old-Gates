# Writers' room, session 10: the board

Laid out by Ruth, the chair. 24 Dec 2026. The question is the one his answer of 23 Dec 2026 handed the room
(`docs/team/writers-room.md`, "The next session's question"; `docs/decisions.md`, "The vale's gate is the Wind gate").

## The question
**The big gate at the head of the starting valley is now the gate of wind, not the gate of light and the dead. So
where do light's gate and its dead go, what guards a gate of wind, and whose are the great jump and the glide?**

His words (23 Dec 2026): "am I right in thinking that the main gate in the starting area should be the Gaoth gate,
for Wind? All of the powers we've built so far really align with speed / swiftness / flying." And: "Yes, treat the
main gate (the one currently in the starting area with the guards in front of it) as the wind gate from here on!"

**A pitch answers five things, in about 100 words:**
1. **Where light's great gate stands now,** and what the player meets of light and the dead before they ever get
   there (the crypt, the lesser gate, nothing);
2. **What guards the Wind gate** in place of the skeletons, the wraiths and the Warden (the hall's boss) as they are,
   and what becomes of those three;
3. **Whose the powers are:** the sprint is the air word alone (his, 21 Dec). Are the great jump and the glide still
   the stone word's and both words', or wind's alone now?
4. **What the last beat of the story comes home to** (it was "light's gate, beside Bram's grave");
5. what it would cost to build, and what already built is thrown away.

Every pitch names the image it grew from. Nothing here is the story until he approves it.

## What is fixed, and where it is written
- **The vale's gate is wind's** (his words above). Its inside is built as one hall 112 m tall, with great stairs, a
  viaduct, a hung bridge, wind you hear and see, and rising air a glider can ride (`src/world/oldgate.js`,
  `gatewind.js`). He approved the hall (23 Dec) and asked for its carving to glow white or white-grey, "the color
  of this magic" (24 Dec).
- **The gate is earned late** (his notes of 23 Dec, `docs/decisions.md`). "I feel like the Main Gate in the starting
  area should be locked/blocked by the guards there, until you proceed far enough in the main story… akin to an
  'Oblivion Gate'… We can use the lesser gates as a means to drive some of the early quests first." And: "having
  the player at some point have to travel all the way to Ironhaven, receive some sort of permission to enter the
  gate, and then return all the way to the main gate, feels like the proper pacing." The door stays open in the
  game only until the road to Ironhaven is built.
- **The three powers and their order** (`docs/story/the-glide-and-the-great-jump.md`): the magic sprint, the great
  jump, the glide. A gate lights you, then three old stones teach you. The great jump's stone is on the roof of the
  tall ruined tower; the glide's is the milestone on the old road over the bay and answers only one who has the
  other two. The sprint's stone has no place yet.
- **His answer of 8 Dec** (`docs/decisions.md`): the glide is the wind word (Gaoth) and the stone word (Cloch)
  together, each useful alone first. It is this the room is asked whether to keep.
- **Six great gates, one for each kind of magic** (settled 7 and 8 Dec, not the room's to reopen): light (Solas),
  fire (Tine), stone (Cloch), water (Uisce), wind (Gaoth), shadow (Scáth). Two an island. On 7 Dec the home
  island's two were light (the vale) and water (the Vault of the Tide, at Ironhaven). Stone and shadow are on the
  Mark; fire and wind were on Aurenne. **Wind has now come home, so one great gate is owed to Aurenne in its
  place, and light is the one without a home.**
- **What each gate gives the world** (his 5A, 7 Dec): light gives day, colour, and the dead staying dead; wind
  gives breath, wind and sound.
- **The secret** (`docs/story/story-so-far.md`): the gates hold the world still, and "the dead are burned out of the
  world there, so it can go on holding the living". The story bible (§9a) makes that light's work: a gate of light
  is "where the dead are burned out of the world; when one fails, the dead walk". It gives a gate of wind "open
  shafts, sky through the rock", and for its guardians "wisps, Gargoyle, something winged".
- **The ten beats** (`docs/story/the-ten-beats.md`, shape approved 17 Dec). Beat 2: "At the ring of marks you break
  it open or lock it", in the vale's dungeon, before you go north. Beat 8: "Fire's gate and wind's" on Aurenne.
  Beat 10: "The last gate. Light's gate, beside Bram's grave, his neighbours watching." Its open list already said:
  "The game already lets you break or lock the vale's ring in beat 2, with no tool… How the first choice sits
  beside the last was not answered."
- **Edna the healer's secret** (the story bible): at twenty she went into the vale's dungeons and saw markings she
  could not read, and said nothing for thirty years.
- **Varek** keeps a list of every death. He walks down the air and spends nothing (the glide page).
- **You** die and come back. Nobody says why.
- **The tone** (`docs/design_brief.md`): pleasant, uplifting, strange where it counts, the horror underneath and
  never said aloud.
- **Not the room's to change:** the story bible's text. The room proposes; he edits his own page.

## What the game holds today
- **The Old Gate (wind's hall):** three skeletons and two wraiths (floating hooded dead that throw embers) off the
  way, and the Warden, a huge armoured keeper with a maul, on his ground at the far end, before the ring of marks
  where you break or lock. All of them were made for a gate of light.
- **The crypt you wake in is called the Crypt of First Light** (`docs/story/the-crypt.md`): five rooms that run
  from dark to light, in the vale, on a hill of its own. Skeletons are its tutorial enemies.
- **The Deepwood's lesser gate** (`src/world/gate2.js`): ten rooms under a meadow. A gargoyle's ambush, a guardian
  of stone and light midway (the "Clearing Light", a name that is a draft), a fire elemental for its boss. Its
  name and its school are not chosen. Nothing on its way needs a power, so it may be a player's first gate.
- **Enemies built and living nowhere in a gate's story yet:** the gargoyle (the first flyer; it sleeps as stone
  in a ruined court of the six gods), the Clearing Light, the mimic.
- **Enemies not built:** a wisp; anything else winged.
- **The powers:** the tall tower, the old road and its milestone are built. The unlock (the ring, then the stones)
  is not: it waits on where the first two stones stand.

## The pictures
A name written inside an image was made up by the image's generator. The canon wins.
- **OG-119** — the six schools' halls at great-gate scale. Wind's: tall spires, hung bridges, great chambers of
  air. Light's: a ring window and statues, shafts of light from a vault. The Old Gate's hall was built from the
  wind panel.
- **OG-105** — the Six Gates, each a fortress the size of a mountainside. The sheet put fire, light and wind on
  Aurenne, stone and shadow on the Mark, water in the Gatelands: "a starting point, not fixed".
- **OG-018** — the bestiary by gate: each school's hall and guardians. Wind's are a wisp and a winged thing.
- **OG-088** — creatures of the Gatelands: a giant eagle; corrupted, a dusk eagle and a sky leviathan for wind.
- **OG-073** — one monster a school at steady, failing and catastrophic. Light's is the skeleton; wind's the
  gargoyle.
- **OG-011** — a skeleton in a rusted helm fought in a gate hall: the dead as the game has them.
- **OG-121** — places that are not gates: burial crypts and family tombs, statues in niches. The art's own note:
  the dead are given to the gates, so a crypt of coffins is something old.
- **OG-128** — the six schools as cards. Wind's four words on the sheet: a wind blade, a gust, "levitate" and
  "haste".
- **OG-103** — the map of Aurenne: a mirrored valley and a glass shore, where the sheet had put light and wind.
