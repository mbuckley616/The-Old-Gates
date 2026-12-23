# Writers' room, session 9: the board

Laid out by Ruth, the chair. 23 Dec 2026. The question is his, asked on 21 Dec 2026 and next in the room's order
(`docs/team/writers-room.md`, "After Varek's conversation, also asked by him").

## The question
**There is a fishing hamlet on the bay with nobody in it. Who lives there, what is it called, and what is wrong
there that you can do something about?**

His words (21 Dec 2026): "a small harbor town with a few boats, and some boats moving around." And of its size:
"Start with the hamlet": four or five buildings and a handful of people.

**A pitch answers seven things, in about 100 words:**
1. the hamlet's name (the Gatelands name things in plain old English or in Irish: Ashenmoor, Hearthwick, Redwater
   Ford, Droichead, An Dearg);
2. who lives there: three to five people, each with one thing they want;
3. what is wrong there;
4. what the player does about it, and the decision in it;
5. what looks different in the hamlet afterwards, where a player would see it;
6. what Marren Hob wants of you (below: the room owes her a job);
7. what it would cost to build (people, places, anything new).

Every pitch names the image it grew from.

## What is fixed, and where it is written
- **The hamlet is small** (his word, 21 Dec 2026, `docs/decisions.md`): four or five buildings, a handful of people.
- **Where it stands** (his *Not right* of 22 Dec, `docs/decisions.md`): on the south bank of the river (An Dearg)
  where it meets the bay, at the end of the farm road out of Ashenmoor.
- **The old road hangs over the bay, in sight of it** (`docs/story/the-old-road.md`, approved 23 Dec). An ancient
  road once crossed the bay on a bridge; the piers fell and the road did not. Its far end is a pasture in the air.
  The hamlet's whole account of it, a draft: "It was a bridge. The piers fell and the road didn't." The glide's
  stone is the road's milestone. A first glide that fails is a swim, "and the boats see it".
- **The Hobs** (the same page; the family's name is still his to pass, and goes to him with this session). They are
  of the hamlet, graze goats on the pasture in the air and pay rent on it. The lift they used is broken, and Marren
  Hob has not seen her herd since spring. Her draft line: "Mind the acre. It rains goat." **Owed by this session:
  what Marren wants of you.** A broken lift and a lost herd are a want without a job.
- **You cannot reach the old road in the first hours.** The three powers come after the vale's dungeon (the sprint,
  the great jump, the glide, in that order: `docs/story/the-glide-and-the-great-jump.md`). So a player may walk into
  the hamlet on the first evening with a rusty sword, or late with all three powers. It must work for both.
- **Who you are** (`docs/story/story-so-far.md`): a capable stranger for hire who woke in a crypt. No prophecy.
- **What happens to the vale** (`docs/story/the-ten-beats.md`, beats 4 and 10): while you are away north, Ashenmoor
  burns and Bram the smith dies; about forty survive. You come home at the very end. Nothing written says what
  becomes of the hamlet in the burning. A pitch may say, and need not.
- **The room's own rule** (the ten beats, Derek's): nothing in the middle happens whatever you did.
- **The tone** (`docs/design_brief.md`): the world is largely pleasant; uplifting, a little funny, strange where it
  counts, the horror underneath and never said aloud. "Real decisions with tangible consequences. Choices change
  the world you can see."
- **Coast people in the story bible** (`docs/lore_canon.md` 520 to 565; the old game's, a quarry and not a plan):
  the Gatelands' coast has a folk religion of its own, an open-walled Sea-Folk Shrine, apart from Brother Oswin's
  church in the village; an old net-mender who sells herbs and calls everyone "dear"; an innkeeper who was a sailor
  and will not speak of the hook on his wall. Those people belong to another town (Salthaven), which is not among
  the eight regions. Their manner may be borrowed; they may not be moved here without his word.
- **The river runs rust-red further up** (Redwater Ford, `docs/lore_canon.md` 773): "The red water makes visitors
  uneasy; locals stopped noticing."

## What the game holds today
- **The hamlet, built and empty** (`src/world/hamlet.js`, `harbour.js`; jump-in `hamlet`): four cottages, a net
  shed, a jetty on piles, two boats tied at its end and two drawn up on the shore. Two more sail the bay by day and
  lie at anchor by night. "Nobody lives there yet, and the doors are shut." It has no name in the game.
- **Things to find there, with no story yet:** a stack of rock 70 m off the jetty with a chest on top; a lookout's
  tub at the larger boat's mast-head; chests in the net shed, under the jetty and on a cottage roof.
- **Nearby:** a river barge wrecked on a rock at the river's mouth, bow in the air (`world/wreck.js`). The old road
  over the bay with its milestone (`world/oldroad.js`). Nobody speaks of either.
- **The village, an easy walk inland:** eleven named people. Bram the smith, Edna the healer, Corwin the merchant,
  Nessa at the inn, Barnaby's goods, Mira the apothecary, Brother Oswin, Sera of the guard, Tom, Finn, Captain
  Ronan at the Crown's camp.
- **What a quest can do today:** talk in trees with answers that are offered only when something is true and that
  set what the game remembers; give and take things and gold; a fight; a chest; a lock to pick; a person who stands
  in one place by day and another by night. The boats sail on fixed rounds. Nobody in the game sails a boat, swims
  after you or climbs.
- **Hares, birds and fish are drawn**; goats are not yet.

## The pictures
A name written inside an image was made up by the image's generator. The canon wins.
- **OG-004** — ships of the three islands. The Gatelands' fishing boat, pointed at both ends, a mast a third back.
  The hamlet's boats were built from it.
- **OG-048** — the Gatelanders: short, wiry, freckled, red or dark hair; hooded wool cloaks in moss green and
  madder red, pinned at the throat. A castle above a harbour town; a tavern.
- **OG-059** — eight everyday Gatelanders: a villager with a pitchfork, a tradesperson, faces of every age.
- **OG-046** — ports and roads: a fishing harbour, a ferry, a lighthouse and beacon, a toll gate, a giant goat among
  the beasts of burden.
- **OG-016** — sea life: a tidecrab, a lantern jelly that blooms on warm nights and draws fish and birds, a gate eel
  "drawn to the gates", a pierwinkle.
- **OG-049** — sea legends: a green ship heard singing in fog; an unknown ship seen sailing against the wind before
  great change; a ship that sails between the world and somewhere else.
- **OG-006** — the underworld: a braided smuggler and river runner with ropes, spyglass and charts; a cheerful,
  round fence who knows more about relics than she says.
- **OG-106** — strange places: the sheet the old road grew from. Reefs where ships vanish; a sunken gate still
  pulsing.
- **OG-009** — Gatelands wildlife: otter, heron, pike.
