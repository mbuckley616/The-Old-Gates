# Concept art — the catalogue

Michael's concept art (made with ChatGPT from the concept art brief, October 2026) lives in Google Drive, in the folder *The Old Gates* (`01_Originals/`, by topic, as full-size JPEGs). Since 29 Nov 2026 (Session 2798) every kept image is also in the repo at full size, in `_full/`. This folder holds what the team works from:

- `catalogue.csv`: one row per image, keyed by its stable id (`OG-###`). Columns:
  - `drive_url`: the original in Drive (sessions without the Drive connector cannot open it; use `_full/<image_id>.jpg`).
  - `thumbnail`: a 480 px copy in `thumbs/`, for the review page and a glance; too small to read a face or a caption.
  - `review_status`: Michael's call, `KEEP`, `MAYBE` or `NO`. It reads `UNREVIEWED` until he has made it.
  - `claude_recommendation`: the intake's suggestion, to save him time. It is not a decision.
  - `sheet_or_frame`, `island`, `tags`: what the image is and where it belongs.
  - `ideas_to_keep`: the concrete things in it that the game could take, in plain words.
  - `notes`: conflicts with the canon, superseded passes, questions it raises.
- `_full/`: **the kept images at full size** (1536 by 1024, the size the generator made them), one `OG-###.jpg` per `KEEP` row, 113 in all. Read these, not the thumbnails, when the picture matters: a face, a build, a costume, a caption. The first round's and the second's are the Drive's JPEGs byte for byte; the third round's were PNGs and are JPEG at quality 90 here. `NO` images have no full copy. The underscore keeps them off the GitHub Pages site (Jekyll skips `_` folders): they are for sessions, which have them in every checkout, not for the deployed game.
- `thumbs/`: the 480 px copies.

Rules for using it:

- **Images are proposals, not specs.** Names, factions, numbers and text drawn inside an image were invented by the image generator (`decisions_and_canon.md` in the Drive folder says so too). The canon (`lore_canon.md`) wins; a conflict is noted in `notes` and, where it matters, raised in `decisions.md`.
- **Only `KEEP` rows feed the backlog.** An idea becomes a backlog item once Michael has kept the image it comes from. The item cites the image id.
- **Several passes of one subject are kept on purpose.** The refined pass is usually the one to keep; earlier passes are `MAYBE` for their details.

Intake: all 96 images, OG-001 to OG-096 (Session 755): batch 1 by hand, the rest by four parallel agents to the same format. Recommendations: 54 KEEP, 37 MAYBE, 5 NO.

Review: Michael marked all 96 on the review page (12 Oct 2026, Session 767): 62 KEEP, 32 NO, 2 MAYBE; he then dropped OG-015 and kept OG-094 with Tine redone as fire, so 63 KEEP and 33 NO. His marks are in `review_status`, and his note on OG-025 is in its `notes`. The kept images feed backlog L.

Second round (Session 771): Michael added *Concept Art Session 2* to the Drive folder, 16 sheets with his own ids OG-U2-001 to 016, in `01_Artwork/` under K_Equipment, L_Landmarks_Maps and M_Culture. They are catalogued as OG-097 to OG-112, in his order, with his id at the head of each row's notes, and a new folder, `08_Culture_Daily_Life`, for the festival, food and music sheets. Recommendations: 14 KEEP and 2 MAYBE (the Gatelands and Mark maps, whose names fight the canon). Michael kept all sixteen on the review page (12 Oct 2026), the two maps with a note: “Keep the shape of the island and the geography / regions. Anything that conflicts with Canon we can replace or repurpose.” Session 827 wrote the marks into `review_status` (they had stayed in the page's database a day) and folded the sheets into backlog L; it also re-quoted OG-107's notes, whose unquoted commas had split the row into fifteen columns. Two things to know: OG-U2-001 is filed as *Jewelry and Relics* but the sheet is H2, *Rare Alchemical Specimens*, so the jewelry sheet may be missing; and OG-U2-009, *The Six Gates*, raised a question for Michael, answered A: six great gates above the many lesser ones (decisions.md).

Third and final round (Session 828): Michael added *Concept Art Session 3* to the Drive folder (13 Oct 2026), 35 sheets with his own ids OG-F001 to F035 (sheets M5 to M10, N1 to N8, O1 to O10, P1 to P10b) under `01_Originals/` in four folders: M_Culture_Faith, N_Dungeons, O_Gameplay and P_Living_World. They are catalogued as OG-113 to OG-147, in his order, with his id at the head of each row's notes, and three new folders: `09_Dungeons_Exploration`, `10_Gameplay_Systems` and `11_Living_World_Atmosphere` (the M sheets join `08_Culture_Daily_Life`). Recommendations: 27 KEEP and 8 MAYBE. His folder's own catalogue marks every sheet "Keep (accepted in conversation)"; its README says that means he received it well in the generator chat, not that it is canon, so the rows read UNREVIEWED until he marks them on the review page. The O sheets draw mechanics, and each row names where a sheet departs from a design he has already chosen (the Morrowind book, combat B, survival B, platforming B, the parchment HUD). P10a and P10b are two takes on the final art direction; which leads is his call.

Cleanup (Session 2798, 29 Nov 2026): the NO images were never moved out of the Drive folder, so an agent browsing the Drive found them beside the kept ones. All 34 are now in `Concept Art/99_Rejected/` (moved the same day, so every `drive_url` still works); `drive-cleanup.md` lists them. A new NO goes there too. It also holds **which sheet leads for each of the four peoples** (Michael, 29 Nov 2026): Gatelanders OG-048, Markmen OG-025, Aurennais OG-056, Old Blood none (the canon's body, OG-066 for the skin only). A builder working on the peoples reads that table first.

New images: give them the next ids (OG-148 on), add rows and thumbnails the same way, a full copy in `_full/` once Michael keeps one (and a NO's original moved into `Concept Art/99_Rejected/` in Drive), and add them to `review.html`'s data before republishing it to the same artifact. The marks already made stay in its database.
