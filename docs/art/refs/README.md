# Full-size references for the look's eight views (Michael's A on #2514)

Michael, 6 Dec 2026: one full-size reference for each of the eight views in `docs/art/shotlist.json`, made image-to-image from its
P10b panel (OG-147) in the same style, 1536×1024 or wider, each offered to him KEEP/NO; the kept ones go to `docs/art/_full/` and
`shotlist.json` points at them, so `scripts/look_shots.mjs` lays them beside each view. Until then the small panels stand.

The concept artist's part (7 Dec 2026, run `auto/concept-1207`): the crops and the prompts, below. **The images themselves are not
made yet: no session in the cloud has an image model.** Whoever has one (the desktop runner on Michael's PC, or Michael) runs each
prompt on its `-in.jpg`, saves the result as `<id>-ref-<n>.jpg` beside it, and the next concept run lays them out for KEEP/NO.

## The files
- `panels.jpg` — the eight crops side by side, as they stand (contact sheet).
- `<id>-panel.png` — the panel cut from `docs/art/_full/OG-147.jpg` (1536×1024) at the shot list's box ×3.2, the sheet's painted frame,
  its labels and the neighbouring panel trimmed off (1 to 8 px a side). 112×80 to 208×142 px: this is all the art there is.
- `<id>-in.jpg` — the same crop lifted to 1536 wide by Lanczos, the panel's own aspect (987 to 1428 tall). The image-to-image input.
  It is a blur, on purpose: the model keeps its composition and colour and paints the detail.

## How to run them
- Image-to-image, output 1536×1024 (or 1792×1024; the view's frame is 16:9, so a wider output is welcome, extended at the sides,
  never cropped top and bottom). Keep the input's composition: strength (denoise) about **0.55** for the four big panels
  (valley, upland, harbour, gate), about **0.65** for the four small ones (street, coast, night, storm), which are 80 to 119 px tall.
- The style line goes first in every prompt and is the same for all eight, so the eight read as one sheet, as P10b does:
  > *Painterly fantasy concept art, the same hand as the input: a digital matte painting with visible brushwork, warm saturated light,
  > soft atmospheric haze into the distance, believable scale, weathered surfaces, crisp silhouettes. No text, no frame, no border,
  > no logo, no people in the foreground unless named, no modern objects.*
- The negative, for every one: *photograph, 3D render, CGI, video game screenshot, cartoon, anime, flat colours, oversharpened,
  HDR halos, text, watermark, signature, frame, border, lens flare, modern buildings, power lines.*
- Make three of each; the KEEP/NO page shows them side by side against the panel and the game's view.

## The prompts (the style line, then this)
What each one must keep is what the view is judged on, so the reference must not invent what the game will never draw: the canon and
Michael's decisions win over the panel (CLAUDE.md, `docs/art/`: "Images are proposals; the canon wins").

1. **gatelands-valley** — *Hope & Life · Green Valley.* (strength 0.55)
   > A Gatelands valley at ten in the morning, clear sky with tall white cumulus. A square stone tower keep, roofless and half ruined
   > at its top, stands on a low green rise in the middle distance, grey stone with darker weathering. Rolling green hills, patchwork
   > of meadow and oak copses, hedges and scattered boulders in the foreground, blue hills fading into haze behind. Sunlight from
   > the left, warm yellow-green grass, deep green tree shade, a pale blue sky. Seen through a long lens: the keep is the subject,
   > the hills behind it compressed.
   - The view (Michael's A on #2549) is a 16° lens on Dunmore's keep from 818 m: the reference should keep the keep large and
     central, as the panel has it. The game's keep is whole, not ruined: say *whole and roofed* in place of *roofless* if
     Michael wants the reference to match the town's keep rather than the panel.
2. **gatelands-street** — *Architecture: Gatelander, stone & thatch.* (strength 0.65)
   > A Gatelands village cottage seen from its lane at a person's eye height, ten in the morning. Rubble stone walls of brown and grey
   > field stone, small deep-set windows, a round-headed door, a steep roof of thick weathered thatch with a ridge, the gable end on the
   > left and the roof running away to the right. A dark pine and a garden of shrubs and flowers against the walls, a blue sky with
   > white clouds.
   - The panel's roof reads as stone slabs at this size; the view is Droichead's thatched cottage (S2957, #2334 A), so the prompt
     asks for thatch. That is the one place this prompt departs from the panel on purpose.
3. **mark-upland** — *Solitude & Endurance · Snowy Peaks.* (strength 0.55)
   > A Mark upland at one in the afternoon, clear and cold. A great snow mountain massif with sharp peaks and glaciers fills the
   > distance under a deep blue sky with a few white clouds. A broad snowy moor in front of it, dark snow-laden pines in stands at both
   > sides, rocks breaking through the snow, the edge of a pine stand in the near foreground. Cold blue shadows, white snow lit warm
   > on its sunlit faces.
4. **aurenne-harbour** — *Beauty & Prosperity · Golden Hour.* (strength 0.55)
   > An Aurenne harbour town at half past five in the evening, the sun low over the sea behind it. A town of pale plaster walls and
   > terracotta tile roofs climbs a rocky headland in terraces, towers and a domed church against the sunset, warm windows lit. The bay
   > below in calm water reflecting gold and violet, rocks and Mediterranean shrubs in the foreground. An orange, pink and violet sky
   > with long clouds.
   - The panel's town reads as dark spired towers; Aurenne is plaster and tile with flat roofs mixed in (Michael's B on #259), so the
     prompt names them. Strength 0.55 keeps the panel's silhouette and lets the walls go pale.
5. **gatelands-coast** — *Coastal Cliffs.* (strength 0.65)
   > The Gatelands' west coast at one in the afternoon, seen from just over the water. Dark umber rock cliffs fall straight into white
   > surf on both sides, sea stacks and rocks in a blue-green sea, a tall stone tower on the headland at the right, distant blue
   > headlands, a bright sky with soft white clouds.
   - The tower on the headland is the panel's; the game's view (S3131–S3135) has no tower there. Michael's call whether the reference
     keeps it.
6. **town-night** — *Night.* (strength 0.65)
   > A Gatelands town street at eleven at night, seen at a person's eye height. A full moon high in a deep blue sky with stars and
   > thin cloud, the roofs and gables of stone and thatch houses dark blue against it, pines and a hill behind. Warm orange firelight
   > in a few windows, a fire basket burning in the square and torches by an inn's door, their light pooling on wet cobbles. Everything
   > else in cold moonlit blue.
   - The fire basket and the torches are Michael's B on #2497, now built (S3102); the panel has only the window lights.
7. **storm** — *Storm.* (strength 0.65)
   > A storm over open Gatelands country at three in the afternoon. A heavy slate-grey sky, a fork of violet-white lightning striking
   > the distant hills, rain slanting across the land, dark trees bent by wind, a road and a few far cottages with lit windows, the
   > grass dark and wet. Grey-blue light, low contrast except the lightning.
   - The panel has a lone figure on the road; the view is the valley camera turned east with no one placed, so the prompt leaves him out.
8. **gate-dusk** — *Mystery & the Unknown · Gate Light.* (strength 0.55)
   > A lesser gate's court at dusk, half past six. Black weathered stone towers and broken pillars of an ancient gate, carved with
   > runes, ring the court; amber-orange light burns from inside the gate and its doorways, sparks and embers rising in the air, the
   > stone lit orange on its near faces and violet-blue in shadow. Rubble and fallen blocks on the ground, a dusk sky going violet above.
   - The gate is the ring gate, seed 137 (S2697). The light is the panel's amber.

## Once they are made
For each view: KEEP or NO, by Michael, on a sheet of panel | the three refs | the game's latest `look_shots` tile. A kept one is
copied to `docs/art/_full/OG-147-<id>.jpg` and the view's `panel` in `shotlist.json` gets a `ref` path beside its `box` (the script
reads `ref` when it is there and cuts the box when it is not: a look builder's change, one line, since the script is theirs).
