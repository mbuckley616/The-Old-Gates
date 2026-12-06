# The budgets — QA's ledger

Draw calls and triangles at fixed spots, one table a QA run, written by the `budget` suites (`budget`, `budgetfield`, `budgetport`,
`budgetindoor`, and since S2800 `budgetterrace`, a terraced Aurenne port; `BUDGET_LEDGER=1 node tests/run.mjs budget` runs all five). The ceilings are `docs/design/streaming-and-quality-build.md`'s ("The ceilings", from v2-scope.md §5), counted on the world's
frame by `REN.info`, the sun's shadow pass and the bloom's passes included:

| Level | Draw calls | Triangles |
|---|---|---|
| Low | 700 | 1.5 M (1.2 M until S2749; Michael's C on #2125) |
| Middle | 1,000 | 2.4 M (2.0 M until S2749) |
| High | 1,300 | 4.0 M |

The five views are the build sheet's: Dunmore's street (from the site's centre, 4 m south, looking north) and the field 160 m west of it
(looking west) at noon, the field at dawn (6h), the street at midnight, and Portclare's square at noon. The inn's hall (Dunmore's inn
from its door, 20h) and a gate's floor (a medium ruins gate, seed 11, from its entrance) are counted at Middle for the ledger; the
ceilings are the world's. A count is one frame; three back to back at one spot differ by 0–2 calls (the townsfolk walk).
Dunmore's four views are `budget`, Portclare and the indoor spots `budgetport`; a run's two tables are joined under one heading.

The columns: **Shadow**, the sun's pass (the frame less the same frame without it; Low draws no shadow); **Post**, the bloom's passes
(Middle and High); **Bodies**, **Houses**, **Land** and **Other**, the eye's calls by what draws them, counted as the renderer culls (a
mesh in the camera's frustum, one call a material group), so they come near the eye's own count but are not it. Bodies are anything
under a rig or a builder body; houses what a settlement's group holds; land what a chunk's group holds (terrain, trees, grass, roads);
other is the rest, its largest top-level parents named in the last column.

Frame rate is not measured here: software GL is not a target machine. It is Michael's reading on his laptop at F14. A rise of more than
10% at any spot from the run before goes in QA's Slack post's *Need* line for the producer.

### s825 — 2026-10-22 07:29 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 783 **over** | 1.29 M | 0 | 0 | 113 | 144 | 272 | 254 | Mesh 194, Group 36, oldGate 24 |
| Dunmore street, noon | Middle | 935 | 1.98 M | 135 | 6 | 114 | 144 | 281 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | High | 936 | 2.18 M | 136 | 6 | 114 | 144 | 281 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, midnight | Low | 840 **over** | 1.23 M | 0 | 0 | 107 | 206 | 272 | 255 | Mesh 194, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Middle | 1011 **over** | 1.93 M | 155 | 6 | 107 | 206 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | High | 1011 | 2.13 M | 155 | 6 | 107 | 206 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| the field west of Dunmore, noon | Low | 651 | 748k | 0 | 0 | 105 | 111 | 303 | 132 | Mesh 78, Group 44, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | Middle | 729 | 1.13 M | 59 | 6 | 105 | 111 | 315 | 133 | Mesh 79, Group 44, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | High | 729 | 1.44 M | 59 | 6 | 105 | 111 | 315 | 133 | Mesh 79, Group 44, oldGate 8, quaywall 2 |
| the field west of Dunmore, dawn | Low | 734 **over** | 738k | 0 | 0 | 108 | 190 | 303 | 133 | Mesh 78, Group 44, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Middle | 872 | 1.22 M | 119 | 6 | 108 | 190 | 315 | 134 | Mesh 79, Group 44, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | High | 872 | 1.53 M | 119 | 6 | 108 | 190 | 315 | 134 | Mesh 79, Group 44, oldGate 8, quaywall 2, Points 1 |
| Portclare square, noon | Low | 534 | 803k | 0 | 0 | 30 | 72 | 215 | 217 | Mesh 145, Group 58, oldGate 14 |
| Portclare square, noon | Middle | 686 | 1.48 M | 133 | 6 | 31 | 72 | 226 | 218 | Mesh 146, Group 58, oldGate 14 |
| Portclare square, noon | High | 688 | 1.72 M | 133 | 6 | 31 | 72 | 227 | 219 | Mesh 146, Group 59, oldGate 14 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 49 | 44k | 0 | 0 | 1 | 0 | 0 | 48 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 253 | 403k | 0 | 0 | 32 | 0 | 0 | 221 |  |

### s839 — 2026-10-22 19:52 UTC (QA, Session 1331)

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 784 **over** | 1.29 M | 0 | 0 | 113 | 144 | 272 | 255 | Mesh 194, Group 37, oldGate 24 |
| Dunmore street, noon | Middle | 937 | 1.98 M | 135 | 6 | 114 | 144 | 281 | 257 | Mesh 195, Group 38, oldGate 24 |
| Dunmore street, noon | High | 937 | 2.18 M | 136 | 6 | 115 | 144 | 281 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, midnight | Low | 840 **over** | 1.23 M | 0 | 0 | 107 | 206 | 272 | 255 | Mesh 194, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Middle | 1011 **over** | 1.93 M | 155 | 6 | 107 | 206 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | High | 1011 | 2.13 M | 155 | 6 | 107 | 206 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| the field west of Dunmore, noon | Low | 653 | 748k | 0 | 0 | 105 | 111 | 303 | 134 | Mesh 78, Group 46, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | Middle | 731 | 1.13 M | 59 | 6 | 105 | 111 | 315 | 135 | Mesh 79, Group 46, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | High | 731 | 1.44 M | 59 | 6 | 105 | 111 | 315 | 135 | Mesh 79, Group 46, oldGate 8, quaywall 2 |
| the field west of Dunmore, dawn | Low | 736 **over** | 738k | 0 | 0 | 108 | 190 | 303 | 135 | Mesh 78, Group 46, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Middle | 874 | 1.22 M | 119 | 6 | 108 | 190 | 315 | 136 | Mesh 79, Group 46, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | High | 874 | 1.53 M | 119 | 6 | 108 | 190 | 315 | 136 | Mesh 79, Group 46, oldGate 8, quaywall 2, Points 1 |
| Portclare square, noon | Low | 529 | 803k | 0 | 0 | 30 | 72 | 215 | 212 | Mesh 145, Group 52, oldGate 14, Points 1 |
| Portclare square, noon | Middle | 683 | 1.49 M | 133 | 6 | 32 | 72 | 226 | 214 | Mesh 146, Group 53, oldGate 14, Points 1 |
| Portclare square, noon | High | 685 | 1.72 M | 133 | 6 | 32 | 72 | 227 | 215 | Mesh 146, Group 54, oldGate 14, Points 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 49 | 44k | 0 | 0 | 1 | 0 | 0 | 48 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 268 | 410k | 0 | 0 | 32 | 0 | 0 | 236 |  |

### s871 — 2026-10-24 13:52 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 782 **over** | 1.29 M | 0 | 0 | 110 | 149 | 268 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | Middle | 940 | 2.01 M | 136 | 6 | 113 | 149 | 281 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | High | 991 | 2.35 M | 168 | 6 | 113 | 149 | 300 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, midnight | Low | 846 **over** | 1.25 M | 0 | 0 | 107 | 215 | 268 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Middle | 1021 **over** | 1.97 M | 156 | 6 | 107 | 215 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | High | 1082 | 2.33 M | 198 | 6 | 107 | 215 | 300 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| the field west of Dunmore, noon | Low | 641 | 733k | 0 | 0 | 105 | 111 | 296 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | Middle | 726 | 1.13 M | 59 | 6 | 105 | 111 | 316 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | High | 774 | 1.56 M | 97 | 6 | 105 | 111 | 326 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, dawn | Low | 740 **over** | 781k | 0 | 0 | 124 | 190 | 296 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Middle | 869 | 1.22 M | 119 | 6 | 108 | 190 | 316 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | High | 922 | 1.65 M | 162 | 6 | 108 | 190 | 326 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |

### s871 — 2026-10-24 14:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 528 | 767k | 0 | 0 | 30 | 72 | 207 | 219 | Mesh 146, Group 58, oldGate 14, Points 1 |
| Portclare square, noon | Middle | 687 | 1.48 M | 133 | 6 | 31 | 72 | 226 | 219 | Mesh 146, Group 58, oldGate 14, Points 1 |
| Portclare square, noon | High | 731 | 1.83 M | 163 | 6 | 32 | 72 | 239 | 219 | Mesh 146, Group 58, oldGate 14, Points 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 55 | 45k | 0 | 0 | 1 | 0 | 0 | 54 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 252 | 427k | 0 | 0 | 46 | 0 | 0 | 205 |  |

### s884 — 2026-10-25 01:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 523 | 758k | 0 | 0 | 30 | 72 | 207 | 214 | Mesh 146, Group 54, oldGate 14 |
| Portclare square, noon | Middle | 682 | 1.48 M | 133 | 6 | 31 | 72 | 226 | 214 | Mesh 146, Group 54, oldGate 14 |
| Portclare square, noon | High | 725 | 1.82 M | 163 | 6 | 31 | 72 | 239 | 214 | Mesh 146, Group 54, oldGate 14 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 269 | 431k | 0 | 0 | 43 | 0 | 0 | 225 |  |

### s884 — 2026-10-25 01:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 782 **over** | 1.29 M | 0 | 0 | 110 | 149 | 268 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | Middle | 940 | 2.02 M | 136 | 6 | 113 | 149 | 281 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | High | 991 | 2.35 M | 168 | 6 | 113 | 149 | 300 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, midnight | Low | 846 **over** | 1.25 M | 0 | 0 | 107 | 215 | 268 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Middle | 1020 **over** | 1.97 M | 155 | 6 | 107 | 215 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | High | 1082 | 2.33 M | 198 | 6 | 107 | 215 | 300 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| the field west of Dunmore, noon | Low | 640 | 731k | 0 | 0 | 105 | 111 | 295 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | Middle | 725 | 1.13 M | 59 | 6 | 105 | 111 | 315 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | High | 773 | 1.55 M | 97 | 6 | 105 | 111 | 325 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, dawn | Low | 723 **over** | 722k | 0 | 0 | 108 | 190 | 295 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Middle | 868 | 1.23 M | 119 | 6 | 108 | 190 | 315 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | High | 921 | 1.65 M | 162 | 6 | 108 | 190 | 325 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |

### s956 — 2026-10-27 07:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 525 | 767k | 0 | 0 | 30 | 72 | 207 | 216 | Mesh 146, Group 56, oldGate 14 |
| Portclare square, noon | Middle | 684 | 1.48 M | 133 | 6 | 31 | 72 | 226 | 216 | Mesh 146, Group 56, oldGate 14 |
| Portclare square, noon | High | 727 | 1.83 M | 163 | 6 | 31 | 72 | 239 | 216 | Mesh 146, Group 56, oldGate 14 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 286 | 427k | 0 | 0 | 43 | 0 | 0 | 242 |  |

### s956 — 2026-10-27 07:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 784 **over** | 1.29 M | 0 | 0 | 111 | 149 | 268 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, noon | Middle | 941 | 2.01 M | 136 | 6 | 113 | 149 | 281 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, noon | High | 992 | 2.35 M | 168 | 6 | 113 | 149 | 300 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Low | 847 **over** | 1.25 M | 0 | 0 | 107 | 215 | 268 | 257 | Mesh 195, Group 36, oldGate 24, Points 2 |
| Dunmore street, midnight | Middle | 1022 **over** | 1.97 M | 156 | 6 | 107 | 215 | 281 | 257 | Mesh 195, Group 36, oldGate 24, Points 2 |
| Dunmore street, midnight | High | 1084 | 2.33 M | 199 | 6 | 107 | 215 | 300 | 257 | Mesh 195, Group 36, oldGate 24, Points 2 |
| the field west of Dunmore, noon | Low | 637 | 729k | 0 | 0 | 105 | 111 | 295 | 126 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, noon | Middle | 722 | 1.13 M | 59 | 6 | 105 | 111 | 315 | 126 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, noon | High | 770 | 1.55 M | 97 | 6 | 105 | 111 | 325 | 126 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Low | 720 **over** | 714k | 0 | 0 | 108 | 190 | 295 | 127 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | Middle | 866 | 1.22 M | 120 | 6 | 108 | 190 | 315 | 127 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | High | 919 | 1.65 M | 163 | 6 | 108 | 190 | 325 | 127 | Mesh 79, Group 36, oldGate 8, quaywall 2, Points 2 |

*s956, QA Session 1481: `node tests/run.mjs budget` matches `budgetport` too, so the square and the indoor spots were measured twice (07:05 and 07:11). The second read the same to ±4 calls outdoors; the gate read 241 calls, not 286 (other 197): the gate's count moves by about 45 between boots. Since s884 no view has moved more than 6% (the gate, 269 to 286), and every outdoor view within 1%.*

### s972 — 2026-10-27 19:27 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 1235 **over** | 1.29 M | 0 | 0 | 110 | 149 | 721 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | Middle | 1393 **over** | 2.03 M | 136 | 6 | 113 | 149 | 734 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, noon | High | 1444 **over** | 2.35 M | 168 | 6 | 113 | 149 | 753 | 255 | Mesh 195, Group 36, oldGate 24 |
| Dunmore street, midnight | Low | 1299 **over** | 1.25 M | 0 | 0 | 107 | 215 | 721 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | Middle | 1475 **over** | 1.97 M | 157 | 6 | 107 | 215 | 734 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| Dunmore street, midnight | High | 1536 **over** | 2.34 M | 199 | 6 | 107 | 215 | 753 | 256 | Mesh 195, Group 36, oldGate 24, Points 1 |
| the field west of Dunmore, noon | Low | 1120 **over** | 734k | 0 | 0 | 105 | 111 | 775 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | Middle | 1205 **over** | 1.13 M | 59 | 6 | 105 | 111 | 795 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, noon | High | 1253 | 1.56 M | 97 | 6 | 105 | 111 | 805 | 129 | Mesh 79, Group 40, oldGate 8, quaywall 2 |
| the field west of Dunmore, dawn | Low | 1203 **over** | 725k | 0 | 0 | 108 | 190 | 775 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | Middle | 1349 **over** | 1.22 M | 120 | 6 | 108 | 190 | 795 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |
| the field west of Dunmore, dawn | High | 1402 **over** | 1.65 M | 163 | 6 | 108 | 190 | 805 | 130 | Mesh 79, Group 40, oldGate 8, quaywall 2, Points 1 |

### s972 — 2026-10-27 19:33 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 881 **over** | 771k | 0 | 0 | 30 | 72 | 569 | 210 | Mesh 146, Group 50, oldGate 14 |
| Portclare square, noon | Middle | 1040 **over** | 1.48 M | 133 | 6 | 31 | 72 | 588 | 210 | Mesh 146, Group 50, oldGate 14 |
| Portclare square, noon | High | 1083 | 1.83 M | 163 | 6 | 31 | 72 | 601 | 210 | Mesh 146, Group 50, oldGate 14 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 267 | 432k | 0 | 0 | 44 | 0 | 0 | 222 |  |

*s972, QA Session 1497: every outdoor view rose 360–480 calls since s956 (Dunmore at noon, Middle, 941 → 1,393; Portclare's square 684 → 1,040), all of it in the land column (281 → 734 on Dunmore's street) and none in bodies, houses, the shadow pass or the rest. It is S1491's ore veins (#796): four meshes a vein, 265 of them in the 81 chunks round Dunmore; hiding them in the same frame takes Dunmore's street at noon from 1,382 to 929. Filed in backlog section I for the systems builder. Triangles did not move (the veins are 20 and 8 faces). The indoor spots are unchanged (the inn 38; the gate 237 and 267, inside its ±45).*

### s979 — 2026-10-28 00:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 593 | 1.29 M | 0 | 0 | 110 | 135 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | Middle | 751 | 2.02 M | 136 | 6 | 113 | 135 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | High | 802 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Low | 657 | 1.25 M | 0 | 0 | 107 | 201 | 268 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | Middle | 832 | 1.97 M | 156 | 6 | 107 | 201 | 281 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | High | 894 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| the field west of Dunmore, noon | Low | 577 | 738k | 0 | 0 | 105 | 107 | 301 | 64 | Mesh 28, Group 24, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 684 | 1.14 M | 81 | 6 | 105 | 107 | 321 | 64 | Mesh 28, Group 24, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 732 | 1.56 M | 119 | 6 | 105 | 107 | 331 | 64 | Mesh 28, Group 24, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 660 | 729k | 0 | 0 | 108 | 186 | 301 | 65 | Mesh 28, Group 24, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | Middle | 827 | 1.23 M | 141 | 6 | 108 | 186 | 321 | 65 | Mesh 28, Group 24, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | High | 881 | 1.66 M | 185 | 6 | 108 | 186 | 331 | 65 | Mesh 28, Group 24, oldGate 8, quaywall 2, Points 2 |

### s979 — 2026-10-28 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 398 | 770k | 0 | 0 | 30 | 67 | 208 | 93 | Group 40, Mesh 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 566 | 1.49 M | 141 | 6 | 32 | 67 | 227 | 93 | Group 40, Mesh 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | High | 614 | 1.83 M | 176 | 6 | 32 | 67 | 240 | 93 | Group 40, Mesh 36, oldGate 14, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 241 | 428k | 0 | 0 | 43 | 0 | 0 | 197 |  |

*s979, QA Session 1505 (`budget` 431 s, `budgetport` 375 s, one pass each): every view is under its draw-call ceiling at every level for the first time since the ledger began. Against s972: Dunmore at noon, Middle, 1,393 → 751; at midnight 1,475 → 832; the field west at dawn 1,349 → 827; Portclare's square 1,040 → 566; Low's worst view 1,299 → 660 (ceiling 700). The fall is the land column (734 → 281 on Dunmore's street, Session 1498's one-mesh veins) and the other column (255 → 80, Session 1502's stand-ins, keep lights and lettering as one mesh each). Triangles did not move, and they are now the suite's only red: Dunmore's street at noon reads 1.29 M at Low (ceiling 1.2 M) and 2.02 M at Middle (2.0 M), and at midnight 1.25 M at Low. Split by draw (each mesh's share of `REN.info` read in `onBeforeRender`, noon, Low then Middle): the land's instanced scatter 402k / 597k (leaf-card trees 348k of it, in five species of 174–444 triangles a card set; Middle adds the grass, 189k), the kit houses 341k, the town's other house meshes 97k, top-level unnamed meshes 222k (182k opaque, 39k transparent), bodies 166k / 172k, the old gate 30k, impostors 12k; at Middle the sun's shadow pass adds 519k. The inn's hall 38, the gate 241.*

### s1000 — 2026-10-28 13:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 593 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | Middle | 752 | 1.86 M | 136 | 6 | 113 | 135 | 282 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | High | 803 | 2.35 M | 168 | 6 | 113 | 135 | 301 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Low | 657 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | Middle | 833 | 1.77 M | 156 | 6 | 107 | 201 | 282 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | High | 895 | 2.33 M | 199 | 6 | 107 | 201 | 301 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| the field west of Dunmore, noon | Low | 583 | 642k | 0 | 0 | 105 | 107 | 301 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 690 | 1.06 M | 81 | 6 | 105 | 107 | 321 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 738 | 1.55 M | 119 | 6 | 105 | 107 | 331 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 665 | 632k | 0 | 0 | 108 | 186 | 301 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 833 | 1.12 M | 142 | 6 | 108 | 186 | 321 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 886 | 1.64 M | 185 | 6 | 108 | 186 | 331 | 70 | Group 30, Mesh 28, oldGate 8, quaywall 2, impostors 1 |

### s1000 — 2026-10-28 13:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 393 | 673k | 0 | 0 | 30 | 67 | 208 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 560 | 1.42 M | 141 | 6 | 31 | 67 | 227 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | High | 609 | 1.83 M | 176 | 6 | 32 | 67 | 240 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 261 | 422k | 0 | 0 | 43 | 0 | 0 | 217 |  |

*s1000, QA Session 1532 (`budget` and `budgetport` 763 s and 385 s, run beside `autumn` and `scaleratio` on 4 cores; one pass each): every view under its draw calls and its triangles at every level, 18/18 and 9/9, so `budget` leaves `tests/skip.json`. Against s979: Dunmore's street at noon, Middle, 751 → 752 calls and 2.02 M → 1.86 M triangles (Low 1.29 M → 1.10 M: Session 1515's far trees); at midnight 832 → 833; the field west at dawn 827 → 833; Portclare's square 566 → 560; the inn's hall 38 → 38; the medium gate 241 → 261 (+8%, all in the other column, 197 → 217). No spot rose by more than 10%.*

### s1017 — 2026-10-29 01:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 392 | 678k | 0 | 0 | 31 | 67 | 208 | 86 | Mesh 36, Group 34, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 559 | 1.43 M | 141 | 6 | 32 | 67 | 227 | 86 | Mesh 36, Group 34, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | High | 607 | 1.83 M | 176 | 6 | 32 | 67 | 240 | 86 | Mesh 36, Group 34, oldGate 14, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 243 | 422k | 0 | 0 | 45 | 0 | 0 | 197 |  |

*s1017, QA Session 1553 (`budgetport` 9/9, run beside `budget`; `budget` hit the 900 s cap with five browsers on four cores, its table owed): Portclare's square at noon, Middle, 560 → 559 calls and 1.42 M → 1.43 M triangles; the inn's hall 38 → 38; the medium gate 261 → 243 (the other column 217 → 197). No spot rose by more than 10%.*

### s1035 — 2026-10-29 13:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 750 | 1.86 M | 136 | 6 | 113 | 135 | 281 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | High | 801 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 656 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Middle | 831 | 1.77 M | 156 | 6 | 107 | 201 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | High | 893 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| the field west of Dunmore, noon | Low | 573 | 643k | 0 | 0 | 105 | 107 | 302 | 59 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 680 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 59 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 728 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 59 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 656 | 634k | 0 | 0 | 108 | 186 | 302 | 60 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 824 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 60 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 877 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 60 | Mesh 28, Group 20, oldGate 8, quaywall 2, impostors 1 |

### s1035 — 2026-10-29 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 593 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | Middle | 751 | 1.86 M | 136 | 6 | 113 | 135 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, noon | High | 802 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Low | 657 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | Middle | 832 | 1.77 M | 156 | 6 | 107 | 201 | 281 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| Dunmore street, midnight | High | 894 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 81 | Mesh 52, oldGate 24, LOD 2, Points 2, impostors 1 |
| the field west of Dunmore, noon | Low | 576 | 644k | 0 | 0 | 105 | 107 | 302 | 62 | Mesh 28, Group 22, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 683 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 62 | Mesh 28, Group 22, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 731 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 62 | Mesh 28, Group 22, oldGate 8, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 659 | 634k | 0 | 0 | 108 | 186 | 302 | 63 | Mesh 28, Group 22, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | Middle | 827 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 63 | Mesh 28, Group 22, oldGate 8, quaywall 2, Points 2 |
| the field west of Dunmore, dawn | High | 880 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 63 | Mesh 28, Group 22, oldGate 8, quaywall 2, Points 2 |

### s1035 — 2026-10-29 13:14 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 393 | 673k | 0 | 0 | 30 | 67 | 208 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 560 | 1.42 M | 141 | 6 | 31 | 67 | 227 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| Portclare square, noon | High | 608 | 1.83 M | 176 | 6 | 31 | 67 | 240 | 88 | Mesh 36, Group 36, oldGate 14, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 254 | 427k | 0 | 0 | 46 | 0 | 0 | 207 |  |

*s1035, QA Session 1569 (`budget` 18/18 and `budgetport` 9/9, alone on 4 cores: 605 s and 322 s; the 13:07 table is a first pass of `budget` whose run was stopped during `budgetport`, the 13:08 table the second; the two agree to 3 calls, the triangles to the digit). This pays the `budget` table s1017 owed. Against s1000: Dunmore's street at noon, Middle, 752 → 751 calls and 1.86 M → 1.86 M triangles; at midnight 833 → 832; the field west at noon 690 → 683 and at dawn 833 → 827 (the other column 70 → 62–63); against s1017: Portclare's square 559 → 560, the inn's hall 38 → 38, the medium gate 243 → 254 (+4.5%: bodies 45 → 46, the gate's own 197 → 207; it read 261 at s1000). No spot rose by more than 10%. The ships' holds (S1555, S1564) and the kit wolves' fur (S1561) stand at none of these spots.*

### s1049 — 2026-10-30 01:13 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 750 | 1.85 M | 136 | 6 | 113 | 135 | 281 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | High | 801 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 656 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Middle | 832 | 1.77 M | 157 | 6 | 107 | 201 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | High | 893 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| the field west of Dunmore, noon | Low | 557 | 646k | 0 | 0 | 105 | 107 | 302 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 664 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 712 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 640 | 636k | 0 | 0 | 108 | 186 | 302 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 808 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 861 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |

### s1049 — 2026-10-30 01:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 678k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 532 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 580 | 1.83 M | 176 | 6 | 31 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 262 | 422k | 0 | 0 | 44 | 0 | 0 | 217 |  |

*s1049, QA Session 1597 (`budget` and `budgetport` passed every check, alone on 4 cores: 506 s and 395 s). Against s1035, at Middle: Dunmore's street at noon 751 → 750 calls, 1.86 M → 1.85 M triangles; at midnight 832 → 832; the field west at noon 683 → 664 and at dawn 827 → 808; Portclare's square 560 → 532, 1.42 M → 1.43 M; the inn's hall 38 → 38; the medium gate 254 → 262 calls (+3.1%: bodies 46 → 44, the gate's own 207 → 217), 427k → 422k triangles. The falls are all in the other column's `Group` rows (field west 22 → 4, Portclare 36 → 8); which merge took them is not traced. No spot rose by more than 10%.*

### s1072 — 2026-10-31 07:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 750 | 1.85 M | 136 | 6 | 113 | 135 | 281 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | High | 801 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 656 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Middle | 831 | 1.77 M | 156 | 6 | 107 | 201 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | High | 893 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| the field west of Dunmore, noon | Low | 557 | 646k | 0 | 0 | 105 | 107 | 302 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 664 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 712 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 640 | 636k | 0 | 0 | 108 | 186 | 302 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 808 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 861 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |

### s1072 — 2026-10-31 07:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 678k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 532 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 581 | 1.84 M | 176 | 6 | 32 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 247 | 429k | 0 | 0 | 44 | 0 | 0 | 202 |  |

*s1072, QA Session 1650, numbered 1634 when written (`budget` and `budgetport` passed every check, alone on 4 cores: about 480 s and 343 s). Against s1049, 23 builds and every merge of 30–31 Oct (magic B's held, laid and sent forms, the Skyfall Fields, the herring, the slime and the elemental's deaths), at Middle: Dunmore's street at noon 750 → 750 calls, 1.85 M → 1.85 M triangles; at midnight 832 → 831; the field west at noon 664 → 664 and at dawn 808 → 808; Portclare's square 532 → 532, 1.43 M → 1.43 M (High 580 → 581, a body more); the inn's hall 38 → 38; the medium gate 262 → 247 calls (−5.7%: the gate's own 217 → 202, bodies 44 → 44), 422k → 429k triangles (+1.7%). No spot rose by more than 10%. The herring's quay schools (S1599) do not reach Portclare's square from where it stands.*

### s1093 — 2026-11-01 01:24 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 750 | 1.86 M | 136 | 6 | 113 | 135 | 281 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | High | 801 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 656 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Middle | 832 | 1.77 M | 157 | 6 | 107 | 201 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | High | 893 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| the field west of Dunmore, noon | Low | 557 | 646k | 0 | 0 | 105 | 107 | 302 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 664 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 712 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 640 | 636k | 0 | 0 | 108 | 186 | 302 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 808 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 861 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |

### s1093 — 2026-11-01 01:30 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 678k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 532 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 580 | 1.83 M | 176 | 6 | 31 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 280 | 425k | 0 | 0 | 44 | 0 | 0 | 235 |  |

### s1093 — 2026-11-01 01:36 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 670k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 532 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 580 | 1.83 M | 176 | 6 | 31 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 242 | 427k | 0 | 0 | 44 | 0 | 0 | 197 |  |

*s1093, QA Session 1673 (`budget` 18/18 on its retry: the first try was killed at the 900 s cap with three `shuttle` boots of this session's on the same four cores, about 480 s alone before; `budgetport` 9/9 twice, about 349 s each, because `run.mjs budget` also names it by prefix). Against s1072, 21 builds and every merge of 31 Oct–1 Nov (the ring and its post, TOUCH in dungeons, the fur mantle's hair), at Middle: Dunmore's street at noon 750 → 750 calls, 1.85 M → 1.86 M triangles; at midnight 831 → 832; the field west at noon 664 → 664 and at dawn 808 → 808; Portclare's square 532 → 532, 1.43 M → 1.43 M; the inn's hall 38 → 38. The medium gate read 280 calls in the first boot and 242 in the second, on the same build (the gate's own 235 and 197; bodies 44 both; 425k and 427k triangles): against s1072's 247 that is +13% and −2%. Not a rise between builds but a spread between boots, so what the gate draws from its entrance is not fixed by the seed; QA's to narrow next (the gate's zones shown, `dZoneShown`, against when the count is taken). No spot rose by more than 10% between builds.*

Session 1684: the gate's row is counted as the game draws it from here on (through `dRender`, which hides the spaces you cannot see), on a
seeded build of its cosmetic rolls, once its count holds still. It is not comparable with the rows above (242–280): those counted
every space in the frustum, about 2.2× what the game draws, on whatever rubble and torches that boot rolled. Two boots read 100 and 100.

### s1106 — 2026-11-01 07:50 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 678k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 532 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 580 | 1.83 M | 176 | 6 | 31 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 100 | 394k | 0 | 0 | 33 | 0 | 0 | 66 |  |

### s1113 — 2026-11-01 13:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 750 | 1.86 M | 136 | 6 | 113 | 135 | 281 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, noon | High | 801 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 79 | Mesh 52, oldGate 24, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 656 | 1.06 M | 0 | 0 | 107 | 201 | 268 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | Middle | 832 | 1.77 M | 157 | 6 | 107 | 201 | 281 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| Dunmore street, midnight | High | 893 | 2.33 M | 199 | 6 | 107 | 201 | 300 | 80 | Mesh 52, oldGate 24, LOD 2, impostors 1, Points 1 |
| the field west of Dunmore, noon | Low | 557 | 646k | 0 | 0 | 105 | 107 | 302 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 664 | 1.06 M | 81 | 6 | 105 | 107 | 322 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 712 | 1.55 M | 119 | 6 | 105 | 107 | 332 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 640 | 636k | 0 | 0 | 108 | 186 | 302 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 808 | 1.12 M | 142 | 6 | 108 | 186 | 322 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 861 | 1.65 M | 185 | 6 | 108 | 186 | 332 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| Portclare square, noon | Low | 365 | 678k | 0 | 0 | 30 | 67 | 208 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 533 | 1.43 M | 141 | 6 | 32 | 67 | 227 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 581 | 1.84 M | 176 | 6 | 32 | 67 | 240 | 60 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1113, QA Session 1694 (`budget` 678 s and `budgetport` 339 s, each green on its first try, alone on four cores). Every spot is within 2 calls
of the last table that held it (Dunmore s1093, Portclare, the inn and the gate s1106): nothing rose, nothing near the 10% line. The closest
to a ceiling is still Dunmore's street at midnight on Low, 656 of 700.*

### s1147 — 2026-11-02 13:29 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 596 | 1.10 M | 0 | 0 | 110 | 135 | 268 | 83 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| Dunmore street, noon | Middle | 754 | 1.85 M | 136 | 6 | 113 | 135 | 281 | 83 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| Dunmore street, noon | High | 805 | 2.35 M | 168 | 6 | 113 | 135 | 300 | 83 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| Dunmore street, midnight | Low | 660 | 1.07 M | 0 | 0 | 107 | 201 | 268 | 84 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| Dunmore street, midnight | Middle | 840 | 1.77 M | 161 | 6 | 107 | 201 | 281 | 84 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| Dunmore street, midnight | High | 901 | 2.33 M | 203 | 6 | 107 | 201 | 300 | 84 | Mesh 52, oldGate 24, Group 4, LOD 2, impostors 1 |
| the field west of Dunmore, noon | Low | 557 | 646k | 0 | 0 | 105 | 107 | 302 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | Middle | 668 | 1.06 M | 85 | 6 | 105 | 107 | 322 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, noon | High | 716 | 1.55 M | 123 | 6 | 105 | 107 | 332 | 43 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Low | 640 | 636k | 0 | 0 | 108 | 186 | 302 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | Middle | 811 | 1.12 M | 145 | 6 | 108 | 186 | 322 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |
| the field west of Dunmore, dawn | High | 865 | 1.65 M | 189 | 6 | 108 | 186 | 332 | 44 | Mesh 28, oldGate 8, Group 4, quaywall 2, impostors 1 |

### s1147 — 2026-11-02 13:36 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 366 | 678k | 0 | 0 | 30 | 67 | 208 | 61 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | Middle | 533 | 1.43 M | 141 | 6 | 31 | 67 | 227 | 61 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| Portclare square, noon | High | 581 | 1.84 M | 176 | 6 | 31 | 67 | 240 | 61 | Mesh 36, oldGate 14, Group 8, impostors 1, LOD 1 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1147, QA Session 1748 (`budget` 8/8 on its retry, about 700 s: the first try was killed at the 900 s cap alone on four cores, its first boot's
Hearthwick wait 130 s and stand 201 s, then 73 s to set Middle at midnight's High; `budgetport` 9/9 in 382 s). Against s1113, 34 builds and every
merge of 1–2 Nov (F8's abbey, tower house and cairn, the 24 animals and 9 birds, the ship's fittings and figureheads), at Middle: Dunmore's street
at noon 750 → 754 calls, 1.86 M → 1.85 M triangles; at midnight 832 → 840 (Low 656 → 660 of its 700); the field west at noon 664 → 668 and at dawn
808 → 811; Portclare's square 533 → 533; the inn's hall 38 → 38; the medium gate 102 → 102. The four calls more in town are "other" (79 → 83: a
`Group` of 4 meshes now in view), the same four at every level. No spot rose by more than 10%; the largest is +1.0%.*

### s1183 — 2026-11-03 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 612 | 1.13 M | 0 | 0 | 111 | 135 | 268 | 98 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, noon | Middle | 769 | 1.87 M | 136 | 6 | 113 | 135 | 281 | 98 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, noon | High | 820 | 2.37 M | 168 | 6 | 113 | 135 | 300 | 98 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | Low | 675 | 1.09 M | 0 | 0 | 107 | 201 | 268 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | Middle | 850 | 1.80 M | 156 | 6 | 107 | 201 | 281 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | High | 912 | 2.36 M | 199 | 6 | 107 | 201 | 300 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| the field west of Dunmore, noon | Low | 563 | 652k | 0 | 0 | 105 | 107 | 302 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 671 | 1.07 M | 82 | 6 | 105 | 107 | 322 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 719 | 1.56 M | 120 | 6 | 105 | 107 | 332 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 646 | 643k | 0 | 0 | 108 | 186 | 302 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 815 | 1.13 M | 143 | 6 | 108 | 186 | 322 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 868 | 1.66 M | 186 | 6 | 108 | 186 | 332 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |


### s1183 — 2026-11-03 13:15 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 381 | 704k | 0 | 0 | 30 | 65 | 208 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| Portclare square, noon | Middle | 548 | 1.46 M | 141 | 6 | 31 | 65 | 227 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| Portclare square, noon | High | 596 | 1.86 M | 176 | 6 | 31 | 65 | 240 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1183, QA Session 1786 (`budget` 18/18 in 877 s and `budgetport` 9/9 in 431 s, two boots side by side on four cores, one try each). Against s1147, 36 builds and
every merge of 2–3 Nov (the limestone cave and the smugglers' sea cave, the Weaver doors, the burnous's hood, the islands' own animals), at Middle: Dunmore's street at
noon 754 → 769 calls (+2.0%), 1.85 M → 1.87 M triangles; at midnight 840 → 850 (+1.2%; Low 660 → 675 of its 700); the field west at noon 668 → 671 and at dawn
811 → 815; Portclare's square 533 → 548 (+2.8%; Low 366 → 381, +4.1%, the largest), 1.43 M → 1.46 M; the inn's hall 38 → 38; the medium gate 102 → 102. Every
rise is in the other column (Dunmore 83 → 98, Portclare 61 → 78, the field 43 → 49): the far cave mouths now in view (`cave mouth` 8 and `sea cave mouth` 4 at
Portclare, Look Sessions 1768 and 1772) and four `weaver door` calls in Dunmore at midnight (Session 1780). No spot rose by more than 10%. `budget` took 877 s
of `run.mjs`'s 900 s cap with one other boot beside it.*

### s1198 — 2026-11-04 01:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 614 | 1.13 M | 0 | 0 | 111 | 135 | 269 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, noon | Middle | 771 | 1.88 M | 136 | 6 | 113 | 135 | 282 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, noon | High | 822 | 2.38 M | 168 | 6 | 113 | 135 | 301 | 99 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | Low | 677 | 1.09 M | 0 | 0 | 107 | 201 | 269 | 100 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | Middle | 852 | 1.80 M | 156 | 6 | 107 | 201 | 282 | 100 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| Dunmore street, midnight | High | 914 | 2.36 M | 199 | 6 | 107 | 201 | 301 | 100 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 4, weaver door 4 |
| the field west of Dunmore, noon | Low | 564 | 652k | 0 | 0 | 105 | 107 | 302 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 673 | 1.07 M | 83 | 6 | 105 | 107 | 322 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 720 | 1.56 M | 120 | 6 | 105 | 107 | 332 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 663 | 695k | 0 | 0 | 124 | 186 | 302 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 816 | 1.13 M | 143 | 6 | 108 | 186 | 322 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 869 | 1.66 M | 186 | 6 | 108 | 186 | 332 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |

### s1198 — 2026-11-04 01:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 382 | 710k | 0 | 0 | 31 | 65 | 208 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| Portclare square, noon | Middle | 548 | 1.45 M | 141 | 6 | 31 | 65 | 227 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| Portclare square, noon | High | 596 | 1.86 M | 176 | 6 | 31 | 65 | 240 | 78 | Mesh 36, oldGate 14, cave mouth 8, Group 8, sea cave mouth 4 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1198, QA Session 1810 (`budget` 18/18 in 625 s and `budgetport` 9/9 in 366 s, two boots side by side on four cores, one try each; `budgetport` ran a
second time, since `run.mjs budget` names both, and read within one call of it: Low 381 and 705k). Against s1183, 15 builds and every merge of 3 Nov after 13:00 UTC (Look 1787–1788 and 1790,
Systems 1789–1808, Bodies 1792, 1798–1799 and 1809's lantern), at Middle: Dunmore's street at noon 769 → 771 calls,
1.87 M → 1.88 M triangles; at midnight 850 → 852 (Low 675 → 677 of its 700); the field west at noon 671 → 673 and at dawn 815 → 816; Portclare's square
548 → 548; the inn's hall 38 → 38; the medium gate 102 → 102. The two calls more in Dunmore are one in the land and one in the other column, at every level.
The largest rise is the field at dawn at Low, 646 → 663 (+2.6%) and 643k → 695k triangles (+8.1%), all of it bodies (108 → 124, 16 calls): someone
walking into the view at that level only, since Middle and High read 108 as before. No spot rose by more than 10%. `budget` took 625 s of the 900 s cap,
against 877 s last time with the same two boots: the margin is back.*

### s1220 — 2026-11-04 13:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 615 | 1.14 M | 0 | 0 | 110 | 135 | 268 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | Middle | 773 | 1.88 M | 136 | 6 | 113 | 135 | 281 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | High | 824 | 2.38 M | 168 | 6 | 113 | 135 | 300 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Low | 679 | 1.09 M | 0 | 0 | 107 | 201 | 268 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Middle | 854 | 1.81 M | 156 | 6 | 107 | 201 | 281 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | High | 916 | 2.37 M | 199 | 6 | 107 | 201 | 300 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| the field west of Dunmore, noon | Low | 563 | 652k | 0 | 0 | 105 | 107 | 302 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 671 | 1.07 M | 82 | 6 | 105 | 107 | 322 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 719 | 1.56 M | 120 | 6 | 105 | 107 | 332 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 646 | 638k | 0 | 0 | 108 | 186 | 302 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 815 | 1.13 M | 143 | 6 | 108 | 186 | 322 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 868 | 1.66 M | 186 | 6 | 108 | 186 | 332 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |

### s1220 — 2026-11-04 13:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 385 | 712k | 0 | 0 | 30 | 65 | 208 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | Middle | 552 | 1.46 M | 141 | 6 | 31 | 65 | 227 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | High | 600 | 1.87 M | 176 | 6 | 31 | 65 | 240 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1220, QA Session 1833 (`budget` 18/18 in 423 s and `budgetport` 9/9 in 380 s, one try each, run in series by `run.mjs budget` on four cores with no
other boot). Against s1198, 22 builds and every merge of 4 Nov to 12:40 UTC (Look 1811–1812, 1818, 1827 and 1830, Systems 1813–1830, Bodies 1816, 1825,
1829 and 1832), at Middle: Dunmore's street at noon 771 → 773 calls, 1.88 M → 1.88 M triangles; at midnight 852 → 854 (Low 677 → 679 of its 700); the field
west at noon 673 → 671 and at dawn 816 → 815; Portclare's square 548 → 552 (+0.7%), 1.45 M → 1.46 M; the inn's hall 38 → 38; the medium gate 102 → 102. The
rise is `sea cave mouth`, 4 → 8 calls in Dunmore's and Portclare's views: the smugglers' bolt-hole, the cave mouth's outcrop at 0.55 size at each tunnel's end
(Look Session 1811). The field at dawn at Low is back to 646 calls and 108 bodies (s1198's 663 and 124 were someone walking into view). The largest rise is
Portclare at Low, 382 → 385 (+0.8%). No spot rose by more than 10%. Dunmore at midnight at Low is 679 of its 700 calls: 21 left.*

### s1247 — 2026-11-05 07:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 616 | 1.13 M | 0 | 0 | 110 | 135 | 268 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | Middle | 773 | 1.88 M | 135 | 6 | 113 | 135 | 281 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | High | 824 | 2.37 M | 167 | 6 | 113 | 135 | 300 | 103 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Low | 680 | 1.09 M | 0 | 0 | 107 | 201 | 268 | 104 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Middle | 854 | 1.80 M | 155 | 6 | 107 | 201 | 281 | 104 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | High | 916 | 2.36 M | 198 | 6 | 107 | 201 | 300 | 104 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| the field west of Dunmore, noon | Low | 564 | 652k | 0 | 0 | 105 | 107 | 302 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 672 | 1.07 M | 82 | 6 | 105 | 107 | 322 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 720 | 1.56 M | 120 | 6 | 105 | 107 | 332 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 647 | 643k | 0 | 0 | 108 | 186 | 302 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 816 | 1.13 M | 143 | 6 | 108 | 186 | 322 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 869 | 1.66 M | 186 | 6 | 108 | 186 | 332 | 51 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 386 | 713k | 0 | 0 | 31 | 65 | 208 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | Middle | 552 | 1.46 M | 141 | 6 | 31 | 65 | 227 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | High | 600 | 1.87 M | 176 | 6 | 31 | 65 | 240 | 82 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1247, QA Session 1861 (`budget` 18/18 in 421 s and `budgetport` 9/9 in 455 s, one try each, run in series by `run.mjs budget` on four cores with no
other boot). Against s1220, 27 builds and every merge from 4 Nov 13:00 to 5 Nov 05:20 UTC (Look 1836, 1843, 1847, 1855 and 1860 with the forge and its
room, Systems 1834–1859 with the naval rules, the implements and the guild's stock, Bodies 1835–1856 with the cast's pieces, five strange beasts and the
implements' meshes, Quests 1857), at Middle: Dunmore's street at noon 773 → 773 calls, 1.88 M → 1.88 M triangles; at midnight 854 → 854 (Low 679 → 680 of its
700); the field west at noon 671 → 672 and at dawn 815 → 816; Portclare's square 552 → 552, 1.46 M → 1.46 M; the inn's hall 38 → 38; the medium gate 102 → 102.
The one call more in each outdoor view is in *Other* (102 → 103 in Dunmore's street). The largest rise is Portclare at Low, 385 → 386 (+0.3%). No spot rose by
more than 10%, and nothing merged since s1220 stands in these views: the forge's room, the beasts and the implements are elsewhere. Dunmore at midnight at Low
is 680 of its 700 calls: 20 left.*

### s1287 — 2026-11-06 07:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 618 | 1.14 M | 0 | 0 | 112 | 136 | 269 | 101 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | Middle | 774 | 1.88 M | 136 | 6 | 113 | 136 | 282 | 101 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, noon | High | 825 | 2.38 M | 168 | 6 | 113 | 136 | 301 | 101 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Low | 682 | 1.09 M | 0 | 0 | 109 | 202 | 269 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | Middle | 861 | 1.82 M | 160 | 6 | 109 | 202 | 282 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| Dunmore street, midnight | High | 922 | 2.38 M | 202 | 6 | 109 | 202 | 301 | 102 | Mesh 52, oldGate 24, cave mouth 8, sea cave mouth 8, weaver door 4 |
| the field west of Dunmore, noon | Low | 563 | 652k | 0 | 0 | 105 | 107 | 302 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 672 | 1.07 M | 83 | 6 | 105 | 107 | 322 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 721 | 1.56 M | 122 | 6 | 105 | 107 | 332 | 49 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 646 | 643k | 0 | 0 | 108 | 186 | 302 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 815 | 1.13 M | 143 | 6 | 108 | 186 | 322 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 869 | 1.67 M | 187 | 6 | 108 | 186 | 332 | 50 | Mesh 28, oldGate 8, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 387 | 727k | 0 | 0 | 31 | 65 | 208 | 83 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | Middle | 556 | 1.48 M | 144 | 6 | 31 | 65 | 227 | 83 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| Portclare square, noon | High | 604 | 1.89 M | 179 | 6 | 31 | 65 | 240 | 83 | Mesh 36, oldGate 14, cave mouth 8, sea cave mouth 8, Group 8 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 38 | 26k | 0 | 0 | 1 | 0 | 0 | 37 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1287, QA Session 1916 (`budget` 18/18 in 463 s, one try; `budgetport` 9/9 in its fixed form, one try, run after it on four cores with no other
boot. The unchanged `budgetport` was red twice here first, at its wait for the inn's exit, Session 1916's devlog). Against s1247, 40 builds later (every merge to
6 Nov 05:20 UTC, among them the look builder's market house on the square, its room and its stair, and the bodies builder's strange beasts), at
Middle: Dunmore's street at noon 773 → 774 calls, 1.88 M → 1.88 M triangles; at midnight 854 → 861 (+0.8%), 1.80 M → 1.82 M (Low 680 → 682 of its 700);
the field west at noon 672 → 672 and at dawn 816 → 815; Portclare's square 552 → 556 (+0.7%), 1.46 M → 1.48 M (+1.5%); the inn's hall 38 → 38; the medium
gate 102 → 102. Dunmore's *Houses* rose by one call in each view (135 → 136 at noon, 201 → 202 at midnight): the market house on the square (Look 1904),
which its builder put at 21 draws, mostly out of this view. Midnight's shadow pass rose 155 → 160 at Middle. The largest rise is Portclare at Low in
triangles, 713k → 727k (+2.0%). No spot rose by more than 10%. Dunmore at midnight at Low is 682 of its 700 calls: 18 left.*

### s1324 — 2026-11-07 07:03 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 570 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 725 | 1.82 M | 136 | 6 | 108 | 120 | 265 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 775 | 2.30 M | 168 | 6 | 108 | 120 | 283 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 625 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 802 | 1.77 M | 159 | 6 | 105 | 176 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 863 | 2.31 M | 202 | 6 | 105 | 176 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 627k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.05 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 618k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 356 | 680k | 0 | 0 | 28 | 60 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 523 | 1.39 M | 144 | 6 | 29 | 60 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 570 | 1.73 M | 179 | 6 | 30 | 60 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1324, QA Session 1954 (`budget` 18/18 in 409 s and `budgetport` 9/9 in 416 s, one try each, run in series by `run.mjs budget budgetport` on four
cores with no other boot). Against s1287, 37 builds later (every merge to 7 Nov 05:44 UTC, among them the impacts by surface, the tunnel lanes, the islands'
herbs, Aurenne's warehouses, the deckhands and the cart in the ditch), every outdoor view **fell** 4–8% in calls, at Middle:
Dunmore's street at noon 774 → 725 (−6.3%), 1.88 M → 1.82 M; at midnight 861 → 802 (−6.9%; Low 682 → 625 of its 700); the field west at noon 672 → 644
and at dawn 815 → 787; Portclare's square 556 → 523 (−5.9%), 1.48 M → 1.39 M; the inn's hall 38 → 34; the medium gate 102 → 102. The cause is the
frame, not the game's content: Session 1943 made `#g` 100vh, so the harness's 1280×720 page now draws a 1280×720 canvas where it drew 1280×600, and at
the same 75° vertical field of view the horizontal one narrows from 117° to 108°. Houses, land and the old gates at the edges fall out of the view;
the bodies near the centre hardly move (Dunmore noon 113 → 108). Proof: the same build with only `#g` set back to 600 px high (a scratch copy, `--src`)
read 774, 861, 672, 815 and 556 at Middle, s1287's numbers to the call, and Portclare at Low 386 against s1287's 387. So nothing merged since s1287
added a call in these views. From here on every row is on the 1280×720 canvas, and s1324 is the base the next run compares against. No spot rose.
Dunmore at midnight at Low is 625 of its 700 calls: 75 left (18 at s1287, on the wider view).*

### s1342 — 2026-11-07 19:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 571 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 727 | 1.82 M | 136 | 6 | 109 | 120 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 777 | 2.30 M | 168 | 6 | 109 | 120 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 626 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 803 | 1.77 M | 159 | 6 | 105 | 176 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 864 | 2.31 M | 202 | 6 | 105 | 176 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 537 | 627k | 0 | 0 | 105 | 107 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 645 | 1.05 M | 83 | 6 | 105 | 107 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 692 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 620 | 618k | 0 | 0 | 108 | 186 | 281 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 788 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 840 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 356 | 682k | 0 | 0 | 29 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 522 | 1.39 M | 144 | 6 | 29 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 569 | 1.73 M | 179 | 6 | 30 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1342, QA Session 1970 (`budget` 8/8 in about 8 min and `budgetport` 9/9 in about 9.5 min, one try each, run in series by `run.mjs budget budgetport` on
four cores with no other boot). Against s1324, 18 builds later (every merge to 7 Nov 17:38 UTC, among them the impacts thrown off walls and foes'
blows, the Register, the cloak's even columns and the braids over it, the cart's two fixes, the tithe house, the academy and its library, and
Aurenne's one-storey homes' room), every view held within two calls, at Middle: Dunmore's street at noon 725 → 727 (+0.3%; one more body, one more
other), at midnight 802 → 803; the field west at noon 644 → 645 and at dawn 787 → 788 (the other column +1 in each: one more draw in the old gates'
and caves' neighbourhood, not traced); Portclare's square 523 → 522; the inn's hall 34 → 34; the medium gate 102 → 102. Triangles moved by under
0.3% everywhere (Portclare at Low 680k → 682k). Nothing merged in these 18 builds stands in these views: the academy, the tithe house and the
one-storey homes are Aurenne's, and the new rooms are behind doors this suite does not open. No spot rose by more than 10%. Dunmore at midnight
at Low is 626 of its 700 calls: 74 left.*

### s1368 — 2026-11-08 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 570 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 725 | 1.82 M | 136 | 6 | 108 | 120 | 265 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 775 | 2.30 M | 168 | 6 | 108 | 120 | 283 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 625 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 802 | 1.77 M | 159 | 6 | 105 | 176 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 863 | 2.31 M | 202 | 6 | 105 | 176 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 627k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.05 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 618k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 357 | 693k | 0 | 0 | 30 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 523 | 1.39 M | 144 | 6 | 30 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 569 | 1.72 M | 179 | 6 | 30 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1368, QA Session 1991 (`budget` 8/8 in 446 s and `budgetport` 9/9 in 530 s, one try each, run in series by `run.mjs budget budgetport` on four cores with no other boot). Against s1342, 26 builds later (every merge to 8 Nov 11:03 UTC, among them the Roman homes' rooms and the wall plate, the elders' staffs and their walk, the long cloak weighted to the legs, the braids on the cloak, the farms' hens and herds, the lair reloaded as a lair, and the fire orb's ward), every view held within two calls at every level: Dunmore's street at noon 727 → 725 at Middle, at midnight 803 → 802; the field west at noon 645 → 644 and at dawn 788 → 787 (each the other column −1, and a body fewer at noon in the street); Portclare's square 522 → 523 (Low 356 → 357, 682k → 693k triangles, +1.6%, the one triangle move over 0.3%); the inn's hall 34 → 34; the medium gate 102 → 102. The farms' stock stands in none of these views (the field west is not a farm's), and the rooms and the plate are behind doors. No spot rose by more than 10%. Dunmore at midnight at Low is 625 of its 700 calls: 75 left.*

### s1404 — 2026-11-09 13:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 584 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 104 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| Dunmore street, noon | Middle | 739 | 1.82 M | 136 | 6 | 108 | 120 | 265 | 104 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| Dunmore street, noon | High | 789 | 2.30 M | 168 | 6 | 108 | 120 | 283 | 104 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| Dunmore street, midnight | Low | 639 | 1.05 M | 0 | 0 | 105 | 176 | 253 | 105 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| Dunmore street, midnight | Middle | 816 | 1.77 M | 159 | 6 | 105 | 176 | 265 | 105 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| Dunmore street, midnight | High | 877 | 2.31 M | 202 | 6 | 105 | 176 | 283 | 105 | Mesh 46, oldGate 20, wayside carriage 13, sea cave mouth 8, cave mouth 7 |
| the field west of Dunmore, noon | Low | 537 | 627k | 0 | 0 | 105 | 107 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 645 | 1.05 M | 83 | 6 | 105 | 107 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 692 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 620 | 618k | 0 | 0 | 108 | 186 | 281 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 788 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 840 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| Portclare square, noon | Low | 369 | 702k | 0 | 0 | 29 | 60 | 192 | 88 | Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8, sea cave mouth 8 |
| Portclare square, noon | Middle | 535 | 1.40 M | 144 | 6 | 29 | 60 | 208 | 88 | Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8, sea cave mouth 8 |
| Portclare square, noon | High | 581 | 1.74 M | 179 | 6 | 29 | 60 | 219 | 88 | Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8, sea cave mouth 8 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1404, QA Session 2039 (`budget` 8/8 in 453 s and `budgetport` 9/9 in 522 s, one try each, run in series by `run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1368, 36 builds later (every merge to 9 Nov 12:14 UTC, among them the places by a road (the overturned coach, the hunters' and charcoal burners' camps, the locked cellar, the perched stone), the Mark's town houses, water B and cooking B, the cloak's hem bones and the house roofs keyed by lot), every view rose by 1–14 calls and no triangle count moved by more than 1.3%. The rise is one thing: a `wayside carriage`, the overturned coach (S2007), stands in view of Dunmore's street and of Portclare's square at 13 draws (the other column +14 and +13). Dunmore's street at noon 725 → 739 at Middle (+1.9%), at midnight 802 → 816 (+1.7%); the field west 644 → 645 and 787 → 788 (no coach in view; the other column +1); Portclare's square 523 → 535 (+2.3%; Low 357 → 369, +3.4%, the largest rise, and a body fewer); the inn's hall 34 → 34; the medium gate 102 → 102. No spot rose by more than 10%. Dunmore at midnight at Low is 639 of its 700 calls: 61 left (75 at s1368), and one more coach-sized place in that view would take 13 of them.*

### s1430 — 2026-11-10 07:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 615 | 1.12 M | 0 | 0 | 107 | 120 | 253 | 135 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| Dunmore street, noon | Middle | 770 | 1.86 M | 136 | 6 | 108 | 120 | 265 | 135 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| Dunmore street, noon | High | 820 | 2.34 M | 168 | 6 | 108 | 120 | 283 | 135 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| Dunmore street, midnight | Low | 670 | 1.08 M | 0 | 0 | 105 | 176 | 253 | 136 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| Dunmore street, midnight | Middle | 847 | 1.80 M | 159 | 6 | 105 | 176 | 265 | 136 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| Dunmore street, midnight | High | 908 | 2.34 M | 202 | 6 | 105 | 176 | 283 | 136 | Mesh 46, offroad shepherd 32, oldGate 20, wayside carriage 13, sea cave mouth 8 |
| the field west of Dunmore, noon | Low | 536 | 627k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.05 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 618k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1430 — 2026-11-10 07:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 401 | 734k | 0 | 0 | 29 | 60 | 192 | 120 | offroad shepherd 32, Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8 |
| Portclare square, noon | Middle | 567 | 1.44 M | 144 | 6 | 29 | 60 | 208 | 120 | offroad shepherd 32, Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8 |
| Portclare square, noon | High | 613 | 1.77 M | 179 | 6 | 29 | 60 | 219 | 120 | offroad shepherd 32, Mesh 31, oldGate 14, wayside carriage 13, cave mouth 8 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1430, QA Session 2060 (`budget` 8/8 in 474 s and `budgetport` 9/9 in 566 s, one try each, run in series by `BUDGET_LEDGER=1 run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1404, 26 builds later (every merge to 10 Nov 06:24 UTC, among them the places off the road (the shepherd's hut, the peat camp, the Mark's cabin, logging camp and unfinished camp), the coach's lacquer and lamp, the long-cloaked foes' hem bones, the fed ×10 and *Under Another Flag*), the two towns' views rose and the field west and the indoor spots did not move. The rise is one thing: two `offroad shepherd` huts, 2,504 and 2,646 m from Dunmore's centre, 16 meshes and 17–18k triangles each, are drawn whole from both towns (the other column +31 and +32). Dunmore's street at noon 739 → 770 at Middle (+4.2%), at midnight 816 → 847 (+3.8%; Low 639 → 670, +4.9%); the field west 645 → 644 and 788 → 787; Portclare's square 535 → 567 (+6.0%; Low 369 → 401, +8.7%, the largest rise; 702k → 734k triangles, +4.6%); the inn's hall 34 → 34; the medium gate 102 → 102. No spot rose by more than 10%. Dunmore at midnight at Low is 670 of its 700 calls: 30 left (61 at s1404). A place off the road has no draw distance: one more hut-sized place in view of Dunmore takes half of what is left.*

### s1441 — 2026-11-10 13:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 572 | 1.08 M | 0 | 0 | 107 | 120 | 254 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 728 | 1.81 M | 136 | 6 | 109 | 120 | 266 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 778 | 2.29 M | 168 | 6 | 109 | 120 | 284 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 627 | 1.04 M | 0 | 0 | 105 | 176 | 254 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 805 | 1.75 M | 160 | 6 | 105 | 176 | 266 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 865 | 2.29 M | 202 | 6 | 105 | 176 | 284 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 537 | 624k | 0 | 0 | 105 | 107 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 645 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 692 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 620 | 615k | 0 | 0 | 108 | 186 | 281 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 788 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 840 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 45 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1441 — 2026-11-10 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 355 | 690k | 0 | 0 | 28 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 522 | 1.40 M | 144 | 6 | 29 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 568 | 1.73 M | 179 | 6 | 29 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1441, QA Session 2068 (`budget` 8/8 in 415 s and `budgetport` 9/9 in 373 s, one try each, run in series by `BUDGET_LEDGER=1 run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1430, 11 builds later (every merge to 10 Nov 11:42 UTC, among them Look 2063's `placesFar` and Look 2065's expedition). The towns fell 42–45 calls and the field, the inn and the gate held within one: the two shepherd's huts (32 calls) and the wayside carriage (13) are gone from both towns' views, hidden past 450 m by `placesFar`. No expedition is in view of any spot. Dunmore at midnight at Low is 627 of 700, 73 left (30 at s1430, 61 at s1404).*

### s1448 — 2026-11-10 19:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 570 | 1.07 M | 0 | 0 | 107 | 120 | 253 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 725 | 1.81 M | 136 | 6 | 108 | 120 | 265 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 775 | 2.29 M | 168 | 6 | 108 | 120 | 283 | 90 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 625 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 803 | 1.75 M | 160 | 6 | 105 | 176 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 863 | 2.29 M | 202 | 6 | 105 | 176 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 624k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 615k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1448 — 2026-11-10 19:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 355 | 690k | 0 | 0 | 28 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 521 | 1.39 M | 144 | 6 | 28 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 568 | 1.73 M | 179 | 6 | 29 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1448, QA Session 2078 (`budget` 8/8 in 447 s and `budgetport` 9/9 in 451 s, one try each, run in series by `BUDGET_LEDGER=1 run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1441, 7 builds later (every merge to 10 Nov 18:16 UTC, among them Look 2069–2076's falls kit, the snowed snowpine and the hut's bracken, and Bodies 2070's cloak). Flat: every spot within 3 calls and 1% of its triangles (Dunmore noon at Middle 728 → 725, midnight 805 → 803, Portclare 522 → 521, the field 645 → 644, the inn 34 and the gate 102 the same). Land fell one call at Low and Middle in both towns' views. No falls, merchants' camp or expedition is in any spot's list. Dunmore at midnight at Low is 625 of 700, 75 left.*

### s1458 — 2026-11-11 01:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 571 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 726 | 1.81 M | 136 | 6 | 108 | 120 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 776 | 2.29 M | 168 | 6 | 108 | 120 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 626 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 803 | 1.76 M | 159 | 6 | 105 | 176 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 864 | 2.30 M | 202 | 6 | 105 | 176 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 624k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 615k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1458 — 2026-11-11 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 355 | 690k | 0 | 0 | 28 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 522 | 1.39 M | 144 | 6 | 29 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 568 | 1.73 M | 179 | 6 | 29 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1458, QA Session 2086 (`budget` 8/8 in 387 s and `budgetport` 9/9 in 359 s, one try each, run in series by `BUDGET_LEDGER=1 run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1448, 10 builds later (every merge to 10 Nov 23:13 UTC, among them Look 2083's second chance, which draws five merchants' camps and four falls on the Gatelands, Systems 2084's falls sound and 2085's beds by grade, Look 2079–2081's peat camp and cabin lights, Bodies 2082's Gaoth gargoyle). Flat: every spot within 1 call and 1% of its triangles (Dunmore noon at Middle 725 → 726, midnight 803 → 803, Portclare 521 → 522, the field 644, the inn 34 and the gate 102 the same). The "other" column's lists are unchanged at every spot: the new camps and falls stand past `placesFar`'s 450 m from all of them. Dunmore at midnight at Low is 626 of 700, 74 left.*

### s1468 — 2026-11-11 07:03 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 573 | 1.08 M | 0 | 0 | 108 | 120 | 254 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 727 | 1.81 M | 136 | 6 | 108 | 120 | 266 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 777 | 2.29 M | 168 | 6 | 108 | 120 | 284 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 627 | 1.04 M | 0 | 0 | 105 | 176 | 254 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 805 | 1.76 M | 160 | 6 | 105 | 176 | 266 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 865 | 2.30 M | 202 | 6 | 105 | 176 | 284 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 624k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 635 | 667k | 0 | 0 | 124 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1468 — 2026-11-11 07:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 695k | 0 | 0 | 30 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 523 | 1.39 M | 144 | 6 | 30 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 570 | 1.73 M | 179 | 6 | 31 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

### s1478 — 2026-11-11 13:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 573 | 1.08 M | 0 | 0 | 108 | 120 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 728 | 1.82 M | 136 | 6 | 109 | 120 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 778 | 2.30 M | 168 | 6 | 109 | 120 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 627 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 804 | 1.76 M | 159 | 6 | 105 | 176 | 265 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 865 | 2.30 M | 202 | 6 | 105 | 176 | 283 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 537 | 624k | 0 | 0 | 105 | 107 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 645 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 692 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 615k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1478 — 2026-11-11 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 695k | 0 | 0 | 30 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 538 | 1.48 M | 144 | 6 | 45 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 585 | 1.81 M | 179 | 6 | 46 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1478, QA Session 2104 (`budget` 8/8 in 390 s and `budgetport` 9/9 in 483 s, one try each, run in series by `BUDGET_LEDGER=1 run.mjs budget budgetport --no-retry` on four cores with no other boot). Against s1468, ten builds later (Bodies 2100's fittings as a texture and 2103's Aldwyn, who stands in Ironhaven; Look 2098's ice mouth and 2101's watchtower, both off the road and past 450 m; Systems 2102's camp rules). Dunmore noon at Middle 727 → 728, midnight 805 → 804, the field at noon 644 → 645, the inn 34 and the gate 102 the same. The field at dawn at Low is back to 619 (Bodies 108), so s1468's 635 was a one-off. Portclare at Middle read 523 → 538 and at High 570 → 585, all of it in Bodies (30 → 45); a second boot of the same build without the ledger read 522 with 29 bodies. Both swings are the bodies, not the build: see Session 2104's devlog. Dunmore at midnight at Low is 627 of 700, 73 left.*

### s1483 — 2026-11-11 19:26 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 571 | 1.08 M | 0 | 0 | 107 | 120 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 726 | 1.81 M | 136 | 6 | 108 | 120 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 793 | 2.56 M | 168 | 6 | 125 | 120 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 626 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 804 | 1.76 M | 160 | 6 | 105 | 176 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 864 | 2.30 M | 202 | 6 | 105 | 176 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 624k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.04 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.51 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 615k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.10 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.62 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1483 — 2026-11-11 19:51 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 356 | 684k | 0 | 0 | 29 | 60 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 537 | 1.48 M | 144 | 6 | 44 | 60 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 592 | 2.05 M | 179 | 6 | 53 | 60 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1483, QA Session 2110 (`budget` 8/8, then `budgetport` 9/9 in about 700 s, one try, run alone; an earlier boot read Portclare 357 / 538 / 584 and was cut off at the inn by my own `timeout` wrapper; a third, unrecorded, read 356 / 536 / 583). From this table on, every count is taken with the bodies in reach built: `budgetkit`'s `bodies()` runs the builder (`hbTick`) on its own clock until none in 46 m of the camera waits, which took 78–92 s at Portclare and 4 s at Dunmore. Portclare's Bodies column was a sample of a build in progress before this (S2104: 29 to 45 at Middle on one build); it now reads 43–45 at Middle in three boots. High's 53 here is 21 bodies in reach against 19 at Low, a townsperson who walked in. A body still waiting when counted would show in the Bodies cell as "(n of m unbuilt)".*

### s1490 — 2026-11-12 01:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 572 | 1.08 M | 0 | 0 | 108 | 120 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 726 | 1.81 M | 136 | 6 | 108 | 120 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 776 | 2.29 M | 168 | 6 | 108 | 120 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 626 | 1.04 M | 0 | 0 | 105 | 176 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 804 | 1.76 M | 160 | 6 | 105 | 176 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 864 | 2.30 M | 202 | 6 | 105 | 176 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 534 | 623k | 0 | 0 | 103 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 642 | 1.04 M | 83 | 6 | 103 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 689 | 1.51 M | 122 | 6 | 103 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 633 | 666k | 0 | 0 | 122 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 785 | 1.09 M | 143 | 6 | 106 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 837 | 1.62 M | 187 | 6 | 106 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1490 — 2026-11-12 01:22 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 682k | 0 | 0 | 29 | 60 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 539 | 1.48 M | 144 | 6 | 45 | 60 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 585 | 1.81 M | 179 | 6 | 45 | 60 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 394k | 0 | 0 | 33 | 0 | 0 | 68 |  |

*s1490, QA Session 2122 (`budget` 8/8, then `budgetport` 9/9, one try each, `--no-retry`; `run.mjs budget` also ran `budgetport` once, which read Portclare 355 / 538 / 585 with 28 / 45 / 46 body calls, 9/9). Seven builds after s1483, among them the campfire (S2114), the swords by island and Gaoth's gates (S2115–2117) and the satchel (S2113); none stands at these spots. Every spot is within 2.3% of s1483. Dunmore at noon on High 793 → 776: 108 body calls where s1483 had 125, the townsperson who walked in then. The field at dawn on Low 619 → 633: 122 body calls against 108 at Middle and High in the same boot, someone in reach at Low's moment; Middle and High 787 → 785, 839 → 837. Portclare's drain took 58 s, then 0–1 s per level; `budgetport` took about 7 minutes by the tables' clocks, with `cookfed` running beside it for part of that.*

### s1515 — 2026-11-12 19:51 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 576 | 1.10 M | 0 | 0 | 108 | 124 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 734 | 1.84 M | 140 | 6 | 108 | 124 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 801 | 2.58 M | 172 | 6 | 125 | 124 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 630 | 1.06 M | 0 | 0 | 105 | 180 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 812 | 1.78 M | 164 | 6 | 105 | 180 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 872 | 2.32 M | 206 | 6 | 105 | 180 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 647k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.06 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.53 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 638k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.12 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.64 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1515 — 2026-11-12 20:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 361 | 690k | 0 | 0 | 30 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 553 | 1.49 M | 154 | 6 | 46 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 599 | 1.82 M | 189 | 6 | 46 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 401k | 0 | 0 | 36 | 0 | 0 | 68 |  |

### s1536 — 2026-11-13 07:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 575 | 1.10 M | 0 | 0 | 107 | 124 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 751 | 2.10 M | 140 | 6 | 125 | 124 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 801 | 2.58 M | 172 | 6 | 125 | 124 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 630 | 1.06 M | 0 | 0 | 105 | 180 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 812 | 1.78 M | 164 | 6 | 105 | 180 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 872 | 2.32 M | 206 | 6 | 105 | 180 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 647k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.06 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.53 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 619 | 638k | 0 | 0 | 108 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.12 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.64 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1536 — 2026-11-13 07:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 359 | 688k | 0 | 0 | 28 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 551 | 1.49 M | 154 | 6 | 44 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 608 | 2.06 M | 189 | 6 | 55 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 401k | 0 | 0 | 36 | 0 | 0 | 68 |  |

s1536 (QA, Session 2179): **Dunmore street, noon, Middle is over** 2.0 M triangles (2.10 M), red in `budget` twice (the second run: 2.11 M,
every other row within 1% of these). Not a build change: Bodies is 125 calls with one townsperson inside 16 m at the full level, against 108 at
s1515's Middle, and that crossing fell at High at s1483 and s1515. One near body is about +0.26 M at Middle. Filed in backlog I for the bodies
builder. Every other spot is within 4% of s1515.

### s1545 — 2026-11-13 13:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 576 | 1.10 M | 0 | 0 | 107 | 124 | 254 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 752 | 1.96 M | 140 | 6 | 125 | 124 | 266 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 802 | 2.58 M | 172 | 6 | 125 | 124 | 284 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 631 | 1.06 M | 0 | 0 | 105 | 180 | 254 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 813 | 1.78 M | 164 | 6 | 105 | 180 | 266 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 873 | 2.32 M | 206 | 6 | 105 | 180 | 284 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 536 | 647k | 0 | 0 | 105 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 644 | 1.06 M | 83 | 6 | 105 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 691 | 1.53 M | 122 | 6 | 105 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 635 | 677k | 0 | 0 | 124 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 787 | 1.12 M | 143 | 6 | 108 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 839 | 1.64 M | 187 | 6 | 108 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1545 — 2026-11-13 13:14 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 360 | 690k | 0 | 0 | 29 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 550 | 1.46 M | 154 | 6 | 43 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 596 | 1.82 M | 189 | 6 | 43 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 401k | 0 | 0 | 36 | 0 | 0 | 68 |  |

s1545 (QA, Session 2186): **Dunmore street, noon, Middle is back under** 2.0 M: 1.96 M, with the same one townsperson inside 16 m at the full
level (Bodies 125 calls) that read 2.10 M at s1536. Session 2182's hair (cards join every 3rd strand point at Middle and Low) took 0.14 M off
that frame. `budget` and `budgetport` green, 1/1 each. The headroom is 40k: by the bodies builder's measure a second near body puts the
street at about 2.03 M, so a walk that brings two people inside 16 m would still be red. The field at dawn, Low, read 677k (one body crossed
into reach, 108 → 124 calls; inside 1.2 M). Every other row is within 1% of s1536.

### s1565 — 2026-11-14 07:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 590 | 1.11 M | 0 | 0 | 122 | 124 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 765 | 1.96 M | 140 | 6 | 139 | 124 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 834 | 2.64 M | 172 | 6 | 158 | 124 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 644 | 1.06 M | 0 | 0 | 119 | 180 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 826 | 1.78 M | 164 | 6 | 119 | 180 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 886 | 2.32 M | 206 | 6 | 119 | 180 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 552 | 647k | 0 | 0 | 121 | 107 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 660 | 1.06 M | 83 | 6 | 121 | 107 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 707 | 1.53 M | 122 | 6 | 121 | 107 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 651 | 677k | 0 | 0 | 140 | 186 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 803 | 1.12 M | 143 | 6 | 124 | 186 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 855 | 1.64 M | 187 | 6 | 124 | 186 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1565 — 2026-11-14 07:14 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 688k | 0 | 0 | 33 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 556 | 1.46 M | 154 | 6 | 49 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 613 | 2.06 M | 189 | 6 | 60 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  |

s1565 (QA, Session 2207): `budget` and `budgetport` green, 1/1 each, after tonight's drowned arches (S2200) and sunken village (S2203).
Neither shows at any spot: Land and Other are the same calls as s1545 everywhere. Dunmore's street at noon, Middle, 1.96 M again (765 calls,
Bodies 139); High 2.64 M (+2%). **Portclare's square at noon, High, 2.06 M against 1.82 M at s1545 (+13%)** is the square's known swing,
not a build's: Bodies 43 → 60 calls, one townsperson inside the full level's ring when High is counted. The same view has read 1.81–1.82 M
(s1478, s1490, s1515, s1545) and 2.05–2.06 M (s1483, s1536, s1565), under High's 4 M either way. Every other row is within 4% of s1545.

### s1582 — 2026-11-14 19:16 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 592 | 1.10 M | 0 | 0 | 121 | 127 | 253 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 766 | 1.84 M | 155 | 6 | 122 | 127 | 265 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 816 | 2.32 M | 187 | 6 | 122 | 127 | 283 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 647 | 1.06 M | 0 | 0 | 119 | 183 | 253 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 832 | 1.78 M | 167 | 6 | 119 | 183 | 265 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 892 | 2.32 M | 209 | 6 | 119 | 183 | 283 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 558 | 648k | 0 | 0 | 121 | 113 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 666 | 1.07 M | 83 | 6 | 121 | 113 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 713 | 1.53 M | 122 | 6 | 121 | 113 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 641 | 633k | 0 | 0 | 124 | 192 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 809 | 1.12 M | 143 | 6 | 124 | 192 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 861 | 1.64 M | 187 | 6 | 124 | 192 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1582 — 2026-11-14 19:24 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 363 | 688k | 0 | 0 | 32 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 558 | 1.46 M | 157 | 6 | 48 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 613 | 2.06 M | 192 | 6 | 57 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  |

s1582 (QA, Session 2231): `budget` and `budgetport` green, 1/1 each, after the day's six merges (the Gatelands' stocks S2226, the bench and
garden fits S2222–2223, the rod's and net's casts S2224–2225, the spyglass S2221). No spot rose by more than 3% in calls or triangles. Houses
is the only family that moved everywhere: +3 calls in Dunmore's street (124 → 127), +6 in the field (107 → 113, 186 → 192), which is the
stocks and the fitted racks and gardens; Land and Other are the same calls as s1565 at every spot. Dunmore's street at noon, Middle, 1.84 M
against 1.96 M (−6%) and High 2.32 M against 2.64 M (−12%) is the known swing the other way: Bodies 139 → 122 at Middle, nobody inside the
full level's ring when it was counted. Portclare's square at High is 2.06 M again (Bodies 57). The inn (34 calls, 26k) and the gate (102 calls,
397k) are unchanged to the triangle. A second run of `budget` an hour earlier, unrecorded, read the same within 1% (Dunmore noon Middle 1.97 M
with a body near).

### s1591 — 2026-11-15 00:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 594 | 1.10 M | 0 | 0 | 121 | 127 | 254 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | Middle | 768 | 1.84 M | 155 | 6 | 122 | 127 | 266 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, noon | High | 835 | 2.59 M | 187 | 6 | 139 | 127 | 284 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Low | 649 | 1.06 M | 0 | 0 | 119 | 183 | 254 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | Middle | 834 | 1.78 M | 167 | 6 | 119 | 183 | 266 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| Dunmore street, midnight | High | 894 | 2.32 M | 209 | 6 | 119 | 183 | 284 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 |
| the field west of Dunmore, noon | Low | 559 | 648k | 0 | 0 | 121 | 113 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | Middle | 667 | 1.07 M | 83 | 6 | 121 | 113 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, noon | High | 714 | 1.53 M | 122 | 6 | 121 | 113 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Low | 657 | 678k | 0 | 0 | 140 | 192 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | Middle | 809 | 1.12 M | 143 | 6 | 124 | 192 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |
| the field west of Dunmore, dawn | High | 861 | 1.64 M | 187 | 6 | 124 | 192 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 |

### s1591 — 2026-11-15 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 363 | 688k | 0 | 0 | 32 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 558 | 1.46 M | 157 | 6 | 48 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 604 | 1.82 M | 192 | 6 | 48 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  |

### s1591 — 2026-11-15 01:13 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other |
|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 688k | 0 | 0 | 32 | 64 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | Middle | 558 | 1.46 M | 157 | 6 | 47 | 64 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| Portclare square, noon | High | 604 | 1.82 M | 192 | 6 | 47 | 64 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  |

s1591 (QA, Session 2239): `budget` 1/1 and `budgetport` 1/1, after nine merges since s1582 (the goods shops' rods, net and spyglass S2237,
the spyglass raised S2236, the bald middle level's hair S2231, gardens off the walks S2233, poaching S2235 and the producer's and concept
artist's docs). Draw calls are flat everywhere: +1 to +19, all in Land (+1) and Other (+1) and the one swing below. Houses is unchanged at
every spot, so the goods shops' racks are indoors only, as built. Triangles move only with Bodies, the known swing: Dunmore's street at
noon, High, reads 2.59 M against 2.32 M (+12%), with Bodies 122 → 139 calls, a townsperson inside the full level's ring this time (s1565
read 2.64 M the same way); the field at dawn, Low, 678k against 633k (+7%), Bodies 124 → 140. Portclare's square at High went the other way,
2.06 M → 1.82 M (Bodies 57 → 48). The middle level's hair ribbons (S2231, +33–50k a long-haired body) do not show at any spot. The inn
(34 calls, 26k) and the gate (102 calls, 397k) are unchanged to the triangle. Every ceiling held.

### s1600 — 2026-11-15 07:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 690k | 0 | 0 | 33 | 64 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 621k |
| Portclare square, noon | Middle | 557 | 1.46 M | 157 | 6 | 47 | 64 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 603 | 1.82 M | 192 | 6 | 47 | 64 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.64 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

### s1600 — 2026-11-15 07:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.22 M | 0 | 0 | 139 | 127 | 254 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 472, 923k |
| Dunmore street, noon | Middle | 785 | 1.97 M | 155 | 6 | 140 | 127 | 266 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 617, 1.60 M |
| Dunmore street, noon | High | 873 | 2.71 M | 187 | 6 | 178 | 127 | 284 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 666, 2.08 M |
| Dunmore street, midnight | Low | 648 | 1.06 M | 0 | 0 | 119 | 183 | 254 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 529, 923k |
| Dunmore street, midnight | Middle | 833 | 1.78 M | 167 | 6 | 119 | 183 | 266 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 711, 1.63 M |
| Dunmore street, midnight | High | 893 | 2.32 M | 209 | 6 | 119 | 183 | 284 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 766, 2.16 M |
| the field west of Dunmore, noon | Low | 558 | 648k | 0 | 0 | 121 | 113 | 281 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 437, 484k |
| the field west of Dunmore, noon | Middle | 666 | 1.07 M | 83 | 6 | 121 | 113 | 300 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 544, 898k |
| the field west of Dunmore, noon | High | 713 | 1.53 M | 122 | 6 | 121 | 113 | 308 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 589, 1.36 M |
| the field west of Dunmore, dawn | Low | 657 | 678k | 0 | 0 | 140 | 192 | 281 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 517, 485k |
| the field west of Dunmore, dawn | Middle | 809 | 1.12 M | 143 | 6 | 124 | 192 | 300 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 682, 963k |
| the field west of Dunmore, dawn | High | 861 | 1.64 M | 187 | 6 | 124 | 192 | 308 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 728, 1.47 M |

### s1600 — 2026-11-15 07:17 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 363 | 688k | 0 | 0 | 32 | 64 | 191 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 621k |
| Portclare square, noon | Middle | 560 | 1.46 M | 157 | 6 | 50 | 64 | 207 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 617 | 2.06 M | 192 | 6 | 61 | 64 | 218 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 544, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2249 (QA): the tables from s1600 on carry a last column, the frame counted again with every body hidden (the place's own calls
and triangles). The two Portclare tables above are two runs of `budgetport` side by side with `budget` (the second suite runs both). Against
s1591, booted from that commit with the same kit, the place's own triangles are unchanged at every spot (to 640 triangles); only the
bodies moved. Dunmore's street at noon read 1.22 M at Low, over the 1.2 M ceiling (`budget` red), with 300k of it bodies; a second run
read 1.10 M with 181k of bodies, and s1591's 1.10 M with 178k. At High the same spot's bodies read 504k and 240k on two runs of one build,
Portclare's 425k and 186k. A townsperson inside the full level's ring adds 100–260k triangles; at Low the street has 277k of room over
the place's 923k. Filed in backlog I for the bodies builder.

### s1627 — 2026-11-16 01:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 595 | 1.10 M | 0 | 0 | 124 | 129 | 251 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 471, 921k |
| Dunmore street, noon | Middle | 770 | 1.85 M | 156 | 6 | 125 | 129 | 263 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 619, 1.61 M |
| Dunmore street, noon | High | 820 | 2.34 M | 188 | 6 | 125 | 129 | 281 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 668, 2.09 M |
| Dunmore street, midnight | Low | 650 | 1.07 M | 0 | 0 | 122 | 185 | 251 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 528, 922k |
| Dunmore street, midnight | Middle | 836 | 1.79 M | 168 | 6 | 122 | 185 | 263 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 711, 1.63 M |
| Dunmore street, midnight | High | 898 | 2.34 M | 212 | 6 | 122 | 185 | 281 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 766, 2.16 M |
| the field west of Dunmore, noon | Low | 561 | 658k | 0 | 0 | 126 | 114 | 278 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 435, 482k |
| the field west of Dunmore, noon | Middle | 669 | 1.08 M | 83 | 6 | 126 | 114 | 297 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 542, 899k |
| the field west of Dunmore, noon | High | 715 | 1.57 M | 121 | 6 | 126 | 114 | 305 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 586, 1.39 M |
| the field west of Dunmore, dawn | Low | 644 | 649k | 0 | 0 | 129 | 193 | 278 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 515, 483k |
| the field west of Dunmore, dawn | Middle | 812 | 1.14 M | 143 | 6 | 129 | 193 | 297 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 680, 963k |
| the field west of Dunmore, dawn | High | 865 | 1.68 M | 188 | 6 | 129 | 193 | 305 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 727, 1.50 M |

### s1627 — 2026-11-16 01:15 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 366 | 691k | 0 | 0 | 33 | 65 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 333, 622k |
| Portclare square, noon | Middle | 560 | 1.46 M | 157 | 6 | 48 | 65 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 504, 1.31 M |
| Portclare square, noon | High | 614 | 2.05 M | 192 | 6 | 56 | 65 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 548, 1.64 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2279 (QA): s1627, 27 merges after s1600. `budget` 1/1 and `budgetport` 1/1, every ceiling held; no spot rose more than 10%. The
place's own frame (every body hidden) is unchanged at every spot to 3k triangles and 4 calls, so the moves are the bodies'. Dunmore's
street at noon, Low, is back under the ceiling, 1.22 → 1.10 M (bodies 300k → 179k, 139 → 124 calls), after the bodies builder's lighter
hair at Low (Session 2253); Middle 1.97 → 1.85 M, High 2.71 → 2.34 M, the same swing. The largest rise is the field at dawn, High,
1.64 → 1.68 M (+2.4%, the place +30k). Portclare, the inn and the gate are within 1% of s1600.

### s1668 — 2026-11-17 07:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 594 | 1.10 M | 0 | 0 | 124 | 129 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 470, 919k |
| Dunmore street, noon | Middle | 769 | 1.85 M | 156 | 6 | 125 | 129 | 262 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 617, 1.61 M |
| Dunmore street, noon | High | 819 | 2.33 M | 188 | 6 | 125 | 129 | 280 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 666, 2.08 M |
| Dunmore street, midnight | Low | 649 | 1.07 M | 0 | 0 | 122 | 185 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 527, 919k |
| Dunmore street, midnight | Middle | 835 | 1.79 M | 168 | 6 | 122 | 185 | 262 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 710, 1.63 M |
| Dunmore street, midnight | High | 897 | 2.34 M | 212 | 6 | 122 | 185 | 280 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 765, 2.16 M |
| the field west of Dunmore, noon | Low | 561 | 656k | 0 | 0 | 126 | 114 | 278 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 435, 480k |
| the field west of Dunmore, noon | Middle | 669 | 1.08 M | 83 | 6 | 126 | 114 | 297 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 542, 897k |
| the field west of Dunmore, noon | High | 715 | 1.57 M | 121 | 6 | 126 | 114 | 305 | 43 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 586, 1.39 M |
| the field west of Dunmore, dawn | Low | 644 | 647k | 0 | 0 | 129 | 193 | 278 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 515, 481k |
| the field west of Dunmore, dawn | Middle | 812 | 1.14 M | 143 | 6 | 129 | 193 | 297 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 680, 961k |
| the field west of Dunmore, dawn | High | 865 | 1.68 M | 188 | 6 | 129 | 193 | 305 | 44 | Mesh 28, oldGate 4, cave mouth 4, Group 4, quaywall 2 | 727, 1.50 M |

### s1668 — 2026-11-17 07:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 687k | 0 | 0 | 33 | 65 | 191 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 560 | 1.46 M | 157 | 6 | 49 | 65 | 207 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 607 | 1.82 M | 192 | 6 | 50 | 65 | 218 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2323 (QA): s1668, 41 merges after s1627. `budget` 2/2 (it runs `budgetport` too, by its name) and `budgetport` 1/1. Every
ceiling held, and no spot rose more than 10%. The place's own frame, with every body hidden, is within 3k triangles and 2 calls at every
spot. Dunmore's four views, the inn and the gate are within 1% of s1627. The one move over 10% is a fall: Portclare's square at High,
2.05 M → 1.82 M (−11%), and 614 → 607 calls. The place is 1.64 → 1.63 M, so the bodies went from about 410k to 190k triangles (56 → 50
calls), and Middle and Low are unchanged there. Not bisected. A second `budgetport` run at 07:14 read the same to 0.1k and is not kept.

### s1692 — 2026-11-18 01:25 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.11 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.85 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 840 | 2.32 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.07 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.78 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.31 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.14 M |

### s1692 — 2026-11-18 01:33 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 539k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 941k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.42 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 526k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 996k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.53 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1692 — 2026-11-18 01:44 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 689k | 0 | 0 | 33 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 560 | 1.46 M | 157 | 6 | 49 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 606 | 1.82 M | 192 | 6 | 49 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 26k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2360 (QA): s1692, 24 merges after s1668. `budget` had grown past `run.mjs`'s 900 s cap alone, so its field went to a new file,
`budgetfield`: the first table above is `budget` (the street, 7/7) and the second `budgetfield` (7/7), then `budgetport` (10/10, 515 s).
Every ceiling held, and no spot rose more than 10%. The street is within 3% of s1668 (its houses +16 calls at every level). Portclare's
square, the inn and the gate read the same as s1668 to 1 call and 2k triangles. The field reads lower (noon Low 561 → 451 calls) because
its own boot has not loaded the street's chunks or built its bodies first (land 278 → 232, bodies 126 → 56): a new baseline, not a fall.

### s1716 — 2026-11-18 19:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.11 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.85 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 839 | 2.31 M | 194 | 6 | 124 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 687, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.07 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.78 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.31 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.14 M |

### s1716 — 2026-11-18 19:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 539k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 941k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.42 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 526k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 996k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.53 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1716 — 2026-11-18 19:32 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 686k | 0 | 0 | 33 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 558 | 1.46 M | 157 | 6 | 48 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 604 | 1.82 M | 192 | 6 | 48 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2388 (QA): s1716, 24 merges after s1692 (the gate's keep and its delver, the guards' tabards and capes, the ovens, the Weavers'
ring). Each table is its own suite, run one after another alone in a cloud container: `budget` 7/7, `budgetfield` 7/7, `budgetport` 10/10.
Every ceiling held. The street and the field read the same as s1692 to 1 call and 10k triangles. Portclare's square and the gate are
the same to 2 calls and 3k triangles; the gate's keep is not in view from the entrance. **The inn's hall rose 34 → 39 calls (+15%,
over the 10% line), 26k → 27k triangles**: the 5 draws are the island's clay oven by a bare wall that S2366 put in every inn (580
triangles, 5 draws, as built). The hall is far under any ceiling (39 of 1000 calls); the rise is reported for the producer, not filed.

### s1733 — 2026-11-19 07:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 612 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 487, 917k |
| Dunmore street, noon | Middle | 786 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.60 M |
| Dunmore street, noon | High | 841 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 689, 2.06 M |
| Dunmore street, midnight | Low | 666 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 544, 918k |
| Dunmore street, midnight | Middle | 852 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 727, 1.62 M |
| Dunmore street, midnight | High | 919 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 787, 2.13 M |

### s1733 — 2026-11-19 07:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1733 — 2026-11-19 07:21 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 684k | 0 | 0 | 33 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 558 | 1.45 M | 157 | 6 | 48 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 604 | 1.82 M | 192 | 6 | 48 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2400 (QA): s1733, 17 merges after s1716 (the children kept out of dead towns, the side-opened capes, the Scarred Gate's prototype,
the guards' and gate's follow-ups). The three suites ran one after another alone in a cloud container, all green (`budget` 498 s,
`budgetfield` 489 s, `budgetport` 529 s). Every ceiling held, and no view moved more than 1 call or 13k triangles from s1716: the street
+1 call at each level (an extra piece in "Other"), the field identical in calls and 9–12k triangles lighter, Portclare's square, the inn's hall
and the gate identical in calls. Nothing is up 10%; nothing filed.

### s1745 — 2026-11-19 13:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 839 | 2.30 M | 194 | 6 | 124 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1745 — 2026-11-19 13:17 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1745 — 2026-11-19 13:28 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 684k | 0 | 0 | 34 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 560 | 1.45 M | 157 | 6 | 50 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 606 | 1.82 M | 192 | 6 | 50 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 102 | 397k | 0 | 0 | 33 | 0 | 0 | 68 |  | 68, 352k |

Session 2408 (QA): s1745, 12 merges after s1733 (the Lamps on the Water, spells as keys' seals and keys, arrows that fly until they land,
the capes' fronts and bibs). The three suites ran one after another alone, each green (`budget` 572 s, `budgetfield` 577 s, `budgetport`
680 s, slower than s1733's 498–529 s in a different container). Every ceiling held, and no view moved more than 2 calls from s1733: the
street 1–2 calls fewer at every level (one fewer body), the field identical in calls, Portclare's square +1 or +2 at each level, all in
Bodies (33 → 34 at Low, 48 → 50 at Middle and High: a townsperson's piece more in view; Other unchanged), the inn's hall and the gate identical. Nothing is
up 10%; nothing filed.

### s1754 — 2026-11-19 19:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 840 | 2.30 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1754 — 2026-11-19 19:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1754 — 2026-11-19 19:23 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 684k | 0 | 0 | 33 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 558 | 1.45 M | 157 | 6 | 48 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 614 | 2.05 M | 192 | 6 | 58 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1754 — 2026-11-19 19:33 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 684k | 0 | 0 | 33 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 557 | 1.45 M | 157 | 6 | 47 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 603 | 1.81 M | 192 | 6 | 47 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

Session 2421 (QA): s1754, 9 merges after s1745 (the gate's mechanisms: the sliding wall, barricade, stair under the floor, sluice and
counterweight lift; the Northlight Altar and the Drowned Spires in the game; the five travellers in the builder's cast; the capes' notch).
`budget` 585 s, `budgetfield` 569 s, `budgetport` 647 s, each alone and green. The street and the field are identical to s1745 to the call
(the street at High +1). The gate from its entrance is 102 → 105 calls (+3, all in the gate's own column, 68 → 71: S2409–S2418's mechanisms
in sight), triangles unchanged at 397k. The inn's hall is unchanged. On the first pass Portclare's square at High read 614 calls and 2.05 M
triangles (+13% over s1745's 1.82 M), all of it in Bodies: 21 builder bodies built against 19, and 416k body triangles against 182k. The place
without bodies was unchanged (546 calls, 1.63 M). So a second `budgetport` ran alone (the table at 19:33 UTC above): 603 calls
and 1.81 M at High, 19 bodies, 182k body triangles. The first pass had two townsfolk passing within the full level's ring when the count was
taken. That is the swing the ledger's last column exists for, and the place did not move. Nothing is up 10%; nothing filed.

### s1762 — 2026-11-20 01:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 839 | 2.30 M | 194 | 6 | 124 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 687, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1762 — 2026-11-20 01:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1762 — 2026-11-20 01:19 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 366 | 684k | 0 | 0 | 33 | 65 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 333, 620k |
| Portclare square, noon | Middle | 560 | 1.45 M | 157 | 6 | 48 | 65 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 504, 1.31 M |
| Portclare square, noon | High | 606 | 1.82 M | 192 | 6 | 48 | 65 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 548, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

Session 2429 (QA): s1762, 9 merges after s1754 (three with game code at these spots' reach: the Drowned Spires' hulls and cut script,
the plates, script and turning chamber, a foe kept off an opened stair's hole; two shoulder-cape fixes; the rest docs and concepts).
`budget` 508 s, `budgetfield` 496 s, `budgetport` 558 s, each alone and green on one pass. The field, the inn's hall and the gate from its
entrance are identical to s1754. The street at noon is identical but for High, 840 → 839 calls (one body draw). Portclare's square is +2 calls
at every level (one in Land, one in Other: 364 / 557 / 603 → 366 / 560 / 606), triangles unchanged to the thousand (684k / 1.45 M / 1.82 M,
19 builder bodies at High as on s1754's second pass). Nothing is up 10%; nothing filed.

### s1771 — 2026-11-20 07:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 840 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1771 — 2026-11-20 07:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1771 — 2026-11-20 07:26 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 367 | 684k | 0 | 0 | 35 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 560 | 1.45 M | 157 | 6 | 49 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 615 | 2.05 M | 192 | 6 | 58 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1771 — 2026-11-20 07:34 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 684k | 0 | 0 | 33 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 559 | 1.45 M | 157 | 6 | 48 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 614 | 2.05 M | 192 | 6 | 57 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 547, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1782 — 2026-11-20 13:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 840 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1782 — 2026-11-20 13:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1782 — 2026-11-20 13:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 684k | 0 | 0 | 33 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 560 | 1.46 M | 157 | 6 | 49 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 617 | 2.05 M | 192 | 6 | 60 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1796 — 2026-11-21 00:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 840 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1796 — 2026-11-21 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1796 — 2026-11-21 01:13 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 366 | 684k | 0 | 0 | 34 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 560 | 1.45 M | 157 | 6 | 49 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 614 | 2.05 M | 192 | 6 | 57 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 547, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1816 — 2026-11-21 13:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 840 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 687, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1816 — 2026-11-21 13:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1816 — 2026-11-21 13:22 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 684k | 0 | 0 | 33 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 558 | 1.45 M | 157 | 6 | 48 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 615 | 2.05 M | 192 | 6 | 59 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 39 | 27k | 0 | 0 | 1 | 0 | 0 | 38 |  | 38, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1855 — 2026-11-22 13:29 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 786 | 1.84 M | 157 | 6 | 126 | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 841 | 2.31 M | 194 | 6 | 126 | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1855 — 2026-11-22 13:37 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 56 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 450k |
| the field west of Dunmore, noon | Middle | 562 | 932k | 87 | 6 | 56 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 849k |
| the field west of Dunmore, noon | High | 608 | 1.41 M | 124 | 6 | 56 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 514k | 0 | 0 | 61 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 451k |
| the field west of Dunmore, dawn | Middle | 706 | 984k | 146 | 6 | 61 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 912k |
| the field west of Dunmore, dawn | High | 760 | 1.52 M | 191 | 6 | 61 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1855 — 2026-11-22 13:45 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 684k | 0 | 0 | 33 | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 559 | 1.45 M | 157 | 6 | 48 | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 605 | 1.82 M | 192 | 6 | 48 | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 37 | 27k | 0 | 0 | 1 | 0 | 0 | 36 |  | 36, 20k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1874 — 2026-11-23 01:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 612 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 487, 917k |
| Dunmore street, noon | Middle | 786 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 634, 1.60 M |
| Dunmore street, noon | High | 841 | 2.31 M | 194 | 6 | 125 | 145 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 666 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 544, 918k |
| Dunmore street, midnight | Middle | 852 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 727, 1.62 M |
| Dunmore street, midnight | High | 919 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 787, 2.13 M |

### s1874 — 2026-11-23 01:29 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 529k | 0 | 0 | 55 | 122 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 396, 450k |
| the field west of Dunmore, noon | Middle | 561 | 931k | 87 | 6 | 54 | 122 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 506, 849k |
| the field west of Dunmore, noon | High | 607 | 1.41 M | 124 | 6 | 54 | 122 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 552, 1.32 M |
| the field west of Dunmore, dawn | Low | 535 | 513k | 0 | 0 | 59 | 201 | 232 | 43 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Points 2 | 476, 451k |
| the field west of Dunmore, dawn | Middle | 705 | 983k | 146 | 6 | 59 | 201 | 250 | 43 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Points 2 | 643, 912k |
| the field west of Dunmore, dawn | High | 759 | 1.52 M | 191 | 6 | 59 | 201 | 259 | 43 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Points 2 | 691, 1.43 M |

### s1874 — 2026-11-23 01:39 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 366 | 684k | 0 | 0 | 35 | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 560 | 1.45 M | 157 | 6 | 50 | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 606 | 1.82 M | 192 | 6 | 50 | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1893 — 2026-11-23 13:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 612 | 1.10 M | 0 | 0 | 125 | 145 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 487, 917k |
| Dunmore street, noon | Middle | 786 | 1.84 M | 157 | 6 | 125 | 145 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.60 M |
| Dunmore street, noon | High | 841 | 2.30 M | 194 | 6 | 125 | 145 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 689, 2.06 M |
| Dunmore street, midnight | Low | 666 | 1.06 M | 0 | 0 | 122 | 201 | 250 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 544, 918k |
| Dunmore street, midnight | Middle | 852 | 1.77 M | 169 | 6 | 122 | 201 | 261 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 727, 1.62 M |
| Dunmore street, midnight | High | 919 | 2.30 M | 218 | 6 | 122 | 201 | 279 | 93 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 787, 2.13 M |

### s1893 — 2026-11-23 13:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 450 | 528k | 0 | 0 | 55 | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 449k |
| the field west of Dunmore, noon | Middle | 561 | 929k | 87 | 6 | 55 | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 847k |
| the field west of Dunmore, noon | High | 607 | 1.40 M | 124 | 6 | 55 | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 534 | 512k | 0 | 0 | 59 | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 450k |
| the field west of Dunmore, dawn | Middle | 704 | 981k | 146 | 6 | 59 | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 910k |
| the field west of Dunmore, dawn | High | 758 | 1.51 M | 191 | 6 | 59 | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1893 — 2026-11-23 14:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 365 | 684k | 0 | 0 | 33 | 65 | 191 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 559 | 1.45 M | 157 | 6 | 48 | 65 | 207 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 614 | 2.05 M | 192 | 6 | 57 | 65 | 218 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 | 0 | 0 | 71 |  | 71, 352k |

### s1911 — 2026-11-24 01:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 (0 full) | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 (0 full) | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 839 | 2.30 M | 194 | 6 | 124 (0 full) | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 688, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 (0 full) | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 (0 full) | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 (0 full) | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1911 — 2026-11-24 01:15 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 528k | 0 | 0 | 56 (0 full) | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 449k |
| the field west of Dunmore, noon | Middle | 562 | 929k | 87 | 6 | 56 (0 full) | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 847k |
| the field west of Dunmore, noon | High | 608 | 1.40 M | 124 | 6 | 56 (0 full) | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 513k | 0 | 0 | 61 (0 full) | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 450k |
| the field west of Dunmore, dawn | Middle | 706 | 982k | 146 | 6 | 61 (0 full) | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 910k |
| the field west of Dunmore, dawn | High | 760 | 1.51 M | 191 | 6 | 61 (0 full) | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1911 — 2026-11-24 01:24 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 684k | 0 | 0 | 33 (0 full) | 65 | 191 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 331, 620k |
| Portclare square, noon | Middle | 559 | 1.46 M | 157 | 6 | 49 (1 full) | 65 | 207 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 502, 1.31 M |
| Portclare square, noon | High | 616 | 2.05 M | 192 | 6 | 60 (2 full) | 65 | 218 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 545, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1930 — 2026-11-24 13:01 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 611 | 1.10 M | 0 | 0 | 125 (0 full) | 145 | 250 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 486, 917k |
| Dunmore street, noon | Middle | 785 | 1.84 M | 157 | 6 | 125 (0 full) | 145 | 261 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 633, 1.60 M |
| Dunmore street, noon | High | 840 | 2.30 M | 194 | 6 | 125 (0 full) | 145 | 279 | 91 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 687, 2.06 M |
| Dunmore street, midnight | Low | 665 | 1.06 M | 0 | 0 | 122 (0 full) | 201 | 250 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 543, 918k |
| Dunmore street, midnight | Middle | 851 | 1.77 M | 169 | 6 | 122 (0 full) | 201 | 261 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 1.62 M |
| Dunmore street, midnight | High | 918 | 2.30 M | 218 | 6 | 122 (0 full) | 201 | 279 | 92 | Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7, weaver door 4 | 786, 2.13 M |

### s1930 — 2026-11-24 13:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 528k | 0 | 0 | 56 (0 full) | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 449k |
| the field west of Dunmore, noon | Middle | 562 | 929k | 87 | 6 | 56 (0 full) | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 847k |
| the field west of Dunmore, noon | High | 608 | 1.40 M | 124 | 6 | 56 (0 full) | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 513k | 0 | 0 | 61 (0 full) | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 450k |
| the field west of Dunmore, dawn | Middle | 706 | 982k | 146 | 6 | 61 (0 full) | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 910k |
| the field west of Dunmore, dawn | High | 760 | 1.51 M | 191 | 6 | 61 (0 full) | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1930 — 2026-11-24 13:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 367 | 684k | 0 | 0 | 35 (0 full) | 65 | 192 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 332, 620k |
| Portclare square, noon | Middle | 561 | 1.45 M | 157 | 6 | 50 (1 full) | 65 | 208 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 503, 1.31 M |
| Portclare square, noon | High | 607 | 1.81 M | 192 | 6 | 50 (2 full) | 65 | 219 | 75 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 546, 1.63 M |
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1938 — 2026-11-24 19:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 367 | 684k | 0 | 0 | 34 (0 full) | 65 | 192 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 333, 620k |
| Portclare square, noon | Middle | 562 | 1.46 M | 157 | 6 | 50 (1 full) | 65 | 208 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 504, 1.31 M |
| Portclare square, noon | High | 618 | 1.92 M | 192 | 6 | 60 (2 full) | 65 | 219 | 76 | Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8, Group 6 | 547, 1.63 M |

### s1938 — 2026-11-24 19:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1947 — 2026-11-25 01:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 430 | 702k | 0 | 0 | 34 (0 full) | 65 | 191 | 140 | mill 65, Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8 | 396, 638k |
| Portclare square, noon | Middle | 625 | 1.47 M | 157 | 6 | 50 (1 full) | 65 | 207 | 140 | mill 65, Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8 | 567, 1.33 M |
| Portclare square, noon | High | 680 | 1.93 M | 192 | 6 | 59 (2 full) | 65 | 218 | 140 | mill 65, Mesh 31, oldGate 14, cave mouth 8, sea cave mouth 8 | 610, 1.65 M |

### s1947 — 2026-11-25 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 689 | 1.12 M | 0 | 0 | 125 (0 full) | 145 | 250 | 169 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 564, 939k |
| Dunmore street, noon | Middle | 863 | 1.86 M | 157 | 6 | 125 (0 full) | 145 | 261 | 169 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 712, 1.62 M |
| Dunmore street, noon | High | 917 | 2.32 M | 194 | 6 | 124 (0 full) | 145 | 279 | 169 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 766, 2.08 M |
| Dunmore street, midnight | Low | 743 **over** | 1.08 M | 0 | 0 | 122 (0 full) | 201 | 250 | 170 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 621, 940k |
| Dunmore street, midnight | Middle | 929 | 1.79 M | 169 | 6 | 122 (0 full) | 201 | 261 | 170 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 804, 1.64 M |
| Dunmore street, midnight | High | 996 | 2.32 M | 218 | 6 | 122 (0 full) | 201 | 279 | 170 | mill 78, Mesh 46, oldGate 20, sea cave mouth 8, cave mouth 7 | 864, 2.15 M |

### s1947 — 2026-11-25 01:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1947 — 2026-11-25 01:23 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 528k | 0 | 0 | 56 (0 full) | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 449k |
| the field west of Dunmore, noon | Middle | 562 | 929k | 87 | 6 | 56 (0 full) | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 847k |
| the field west of Dunmore, noon | High | 608 | 1.40 M | 124 | 6 | 56 (0 full) | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 536 | 513k | 0 | 0 | 61 (0 full) | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 450k |
| the field west of Dunmore, dawn | Middle | 706 | 982k | 146 | 6 | 61 (0 full) | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 910k |
| the field west of Dunmore, dawn | High | 760 | 1.51 M | 191 | 6 | 61 (0 full) | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1955 — 2026-11-25 07:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 374 | 702k | 0 | 0 | 33 (0 full) | 65 | 191 | 85 | Mesh 31, oldGate 14, mill 10, cave mouth 8, sea cave mouth 8 | 341, 638k |
| Portclare square, noon | Middle | 568 | 1.47 M | 157 | 6 | 48 (1 full) | 65 | 207 | 85 | Mesh 31, oldGate 14, mill 10, cave mouth 8, sea cave mouth 8 | 512, 1.33 M |
| Portclare square, noon | High | 614 | 1.83 M | 192 | 6 | 48 (2 full) | 65 | 218 | 85 | Mesh 31, oldGate 14, mill 10, cave mouth 8, sea cave mouth 8 | 555, 1.65 M |

### s1955 — 2026-11-25 07:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 623 | 1.12 M | 0 | 0 | 125 (0 full) | 145 | 250 | 103 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 498, 939k |
| Dunmore street, noon | Middle | 797 | 1.86 M | 157 | 6 | 125 (0 full) | 145 | 261 | 103 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 646, 1.62 M |
| Dunmore street, noon | High | 852 | 2.33 M | 194 | 6 | 125 (0 full) | 145 | 279 | 103 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 700, 2.08 M |
| Dunmore street, midnight | Low | 677 | 1.08 M | 0 | 0 | 122 (0 full) | 201 | 250 | 104 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 555, 940k |
| Dunmore street, midnight | Middle | 863 | 1.79 M | 169 | 6 | 122 (0 full) | 201 | 261 | 104 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 738, 1.64 M |
| Dunmore street, midnight | High | 930 | 2.32 M | 218 | 6 | 122 (0 full) | 201 | 279 | 104 | Mesh 46, oldGate 20, mill 12, sea cave mouth 8, cave mouth 7 | 798, 2.15 M |

### s1955 — 2026-11-25 07:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1955 — 2026-11-25 07:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 451 | 528k | 0 | 0 | 56 (0 full) | 122 | 232 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 395, 449k |
| the field west of Dunmore, noon | Middle | 562 | 929k | 87 | 6 | 56 (0 full) | 122 | 250 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 505, 847k |
| the field west of Dunmore, noon | High | 608 | 1.40 M | 124 | 6 | 56 (0 full) | 122 | 259 | 41 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 551, 1.32 M |
| the field west of Dunmore, dawn | Low | 537 | 516k | 0 | 0 | 62 (0 full) | 201 | 232 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 475, 450k |
| the field west of Dunmore, dawn | Middle | 707 | 985k | 146 | 6 | 62 (0 full) | 201 | 250 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 642, 910k |
| the field west of Dunmore, dawn | High | 761 | 1.52 M | 191 | 6 | 62 (0 full) | 201 | 259 | 42 | Mesh 28, oldGate 4, cave mouth 4, quaywall 2, Group 2 | 690, 1.43 M |

### s1967 — 2026-11-25 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 361 | 689k | 0 | 0 | 32 (0 full) | 65 | 191 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 329, 627k |
| Portclare square, noon | Middle | 555 | 1.46 M | 157 | 6 | 47 (1 full) | 65 | 207 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 500, 1.32 M |
| Portclare square, noon | High | 612 | 1.92 M | 192 | 6 | 58 (2 full) | 65 | 218 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 544, 1.64 M |

### s1967 — 2026-11-25 13:19 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 605 | 1.10 M | 0 | 0 | 125 (0 full) | 145 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 480, 921k |
| Dunmore street, noon | Middle | 779 | 1.84 M | 157 | 6 | 125 (0 full) | 145 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 628, 1.60 M |
| Dunmore street, noon | High | 834 | 2.30 M | 194 | 6 | 125 (0 full) | 145 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 682, 2.06 M |
| Dunmore street, midnight | Low | 659 | 1.06 M | 0 | 0 | 122 (0 full) | 201 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 537, 922k |
| Dunmore street, midnight | Middle | 845 | 1.77 M | 169 | 6 | 122 (0 full) | 201 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 720, 1.62 M |
| Dunmore street, midnight | High | 912 | 2.30 M | 218 | 6 | 122 (0 full) | 201 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 780, 2.13 M |

### s1967 — 2026-11-25 13:28 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 453 | 544k | 0 | 0 | 56 (0 full) | 122 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 397, 464k |
| the field west of Dunmore, noon | Middle | 564 | 945k | 87 | 6 | 56 (0 full) | 122 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 507, 863k |
| the field west of Dunmore, noon | High | 610 | 1.42 M | 124 | 6 | 56 (0 full) | 122 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 553, 1.34 M |
| the field west of Dunmore, dawn | Low | 539 | 531k | 0 | 0 | 62 (0 full) | 201 | 232 | 44 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 477, 465k |
| the field west of Dunmore, dawn | Middle | 709 | 1.00 M | 146 | 6 | 62 (0 full) | 201 | 250 | 44 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 644, 925k |
| the field west of Dunmore, dawn | High | 763 | 1.53 M | 191 | 6 | 62 (0 full) | 201 | 259 | 44 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 692, 1.44 M |

### s1967 — 2026-11-25 13:32 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 34 | 27k | 0 | 0 | 1 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 397k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 352k |

### s1967 — 2026-11-25 13:41 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 364 | 692k | 0 | 0 | 34 (0 full) | 65 | 191 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 330, 627k |
| Portclare square, noon | Middle | 556 | 1.45 M | 157 | 6 | 47 (1 full) | 65 | 207 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 501, 1.32 M |
| Portclare square, noon | High | 611 | 1.91 M | 192 | 6 | 56 (2 full) | 65 | 218 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 544, 1.64 M |

### s2046 — 2026-11-27 13:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 677 | 1.43 M | 0 | 0 | 182 (3 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.02 M |
| Dunmore street, noon | Middle | 881 | 2.25 M | 147 | 6 | 221 (5 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 945 | 2.76 M | 193 | 6 | 221 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.24 M |
| Dunmore street, midnight | Low | 674 | 1.17 M | 0 | 0 | 122 (1 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.02 M |
| Dunmore street, midnight | Middle | 796 | 1.86 M | 104 | 6 | 122 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.71 M |
| Dunmore street, midnight | High | 858 | 2.36 M | 148 | 6 | 122 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.22 M |

### s2046 — 2026-11-27 13:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 473 | 629k | 0 | 0 | 56 (0 full) | 142 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 417, 550k |
| the field west of Dunmore, noon | Middle | 577 | 1.08 M | 80 | 6 | 56 (0 full) | 142 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 520, 1.00 M |
| the field west of Dunmore, noon | High | 626 | 1.58 M | 119 | 6 | 56 (0 full) | 143 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 569, 1.49 M |
| the field west of Dunmore, dawn | Low | 558 | 617k | 0 | 0 | 62 (0 full) | 221 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 496, 551k |
| the field west of Dunmore, dawn | Middle | 723 | 1.14 M | 141 | 6 | 62 (0 full) | 221 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 655, 1.06 M |
| the field west of Dunmore, dawn | High | 772 | 1.67 M | 180 | 6 | 62 (0 full) | 222 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 701, 1.59 M |

### s2046 — 2026-11-27 13:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 436 | 888k | 0 | 0 | 99 (3 full) | 73 | 191 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 337, 708k |
| Portclare square, noon | Middle | 616 | 1.69 M | 147 | 6 | 108 (3 full) | 75 | 207 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 500, 1.38 M |
| Portclare square, noon | High | 670 | 2.18 M | 186 | 6 | 111 (3 full) | 76 | 218 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 553, 1.75 M |

### s2046 — 2026-11-27 13:23 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2046 — 2026-11-27 13:37 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 659 | 1.33 M | 0 | 0 | 164 (1 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.02 M |
| Dunmore street, noon | Middle | 862 | 2.23 M | 147 | 6 | 202 (4 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 942 | 2.75 M | 193 | 6 | 218 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.24 M |
| Dunmore street, midnight | Low | 674 | 1.17 M | 0 | 0 | 122 (0 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.02 M |
| Dunmore street, midnight | Middle | 796 | 1.86 M | 104 | 6 | 122 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.71 M |
| Dunmore street, midnight | High | 858 | 2.36 M | 148 | 6 | 122 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.22 M |

### s2066 — 2026-11-28 01:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 799k | 0 | 0 | 20 (0 full) | 73 | 191 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 337, 710k |
| Portclare square, noon | Middle | 603 | 1.67 M | 147 | 6 | 95 (2 full) | 75 | 207 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 500, 1.39 M |
| Portclare square, noon | High | 662 | 2.10 M | 186 | 6 | 103 (3 full) | 76 | 218 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 553, 1.75 M |

### s2066 — 2026-11-28 01:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 542 | 1.18 M | 0 | 0 | 47 (0 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.03 M |
| Dunmore street, noon | Middle | 802 | 2.18 M | 147 | 6 | 142 (5 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 866 | 2.71 M | 193 | 6 | 142 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.24 M |
| Dunmore street, midnight | Low | 593 | 1.12 M | 0 | 0 | 41 (0 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.03 M |
| Dunmore street, midnight | Middle | 715 | 1.81 M | 104 | 6 | 41 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.71 M |
| Dunmore street, midnight | High | 777 | 2.31 M | 148 | 6 | 41 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.22 M |

### s2066 — 2026-11-28 01:14 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2066 — 2026-11-28 01:19 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 443 | 612k | 0 | 0 | 26 (0 full) | 142 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 417, 552k |
| the field west of Dunmore, noon | Middle | 547 | 1.07 M | 80 | 6 | 26 (0 full) | 142 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 520, 1.00 M |
| the field west of Dunmore, noon | High | 596 | 1.56 M | 119 | 6 | 26 (0 full) | 143 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 569, 1.50 M |
| the field west of Dunmore, dawn | Low | 516 | 599k | 0 | 0 | 20 (0 full) | 221 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 496, 553k |
| the field west of Dunmore, dawn | Middle | 681 | 1.13 M | 141 | 6 | 20 (0 full) | 221 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 655, 1.06 M |
| the field west of Dunmore, dawn | High | 733 | 1.66 M | 180 | 6 | 23 (0 full) | 222 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 701, 1.59 M |

### s2085 — 2026-11-28 13:06 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 808k | 0 | 0 | 20 (0 full) | 73 | 191 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 337, 717k |
| Portclare square, noon | Middle | 603 | 1.68 M | 147 | 6 | 95 (2 full) | 75 | 207 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 500, 1.39 M |
| Portclare square, noon | High | 662 | 2.13 M | 186 | 6 | 103 (3 full) | 76 | 218 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 551, 1.76 M |

### s2085 — 2026-11-28 13:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 542 | 1.18 M | 0 | 0 | 47 (0 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.03 M |
| Dunmore street, noon | Middle | 784 | 2.15 M | 147 | 6 | 124 (4 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 866 | 2.72 M | 193 | 6 | 142 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.26 M |
| Dunmore street, midnight | Low | 593 | 1.12 M | 0 | 0 | 41 (0 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.03 M |
| Dunmore street, midnight | Middle | 715 | 1.81 M | 104 | 6 | 41 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.72 M |
| Dunmore street, midnight | High | 777 | 2.33 M | 148 | 6 | 41 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.23 M |

### s2085 — 2026-11-28 13:13 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2085 — 2026-11-28 13:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 443 | 612k | 0 | 0 | 26 (0 full) | 142 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 417, 552k |
| the field west of Dunmore, noon | Middle | 547 | 1.07 M | 80 | 6 | 26 (0 full) | 142 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 520, 1.00 M |
| the field west of Dunmore, noon | High | 596 | 1.56 M | 119 | 6 | 26 (0 full) | 143 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 569, 1.50 M |
| the field west of Dunmore, dawn | Low | 516 | 599k | 0 | 0 | 20 (0 full) | 221 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 496, 553k |
| the field west of Dunmore, dawn | Middle | 681 | 1.13 M | 141 | 6 | 20 (0 full) | 221 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 655, 1.06 M |
| the field west of Dunmore, dawn | High | 733 | 1.66 M | 180 | 6 | 23 (0 full) | 222 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 701, 1.59 M |

### s2118 — 2026-11-29 06:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 358 | 796k | 0 | 0 | 20 (0 full) | 73 | 191 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 338, 717k |
| Portclare square, noon | Middle | 586 | 1.62 M | 147 | 6 | 77 (1 full) | 75 | 207 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 501, 1.39 M |
| Portclare square, noon | High | 663 | 2.12 M | 186 | 6 | 103 (3 full) | 76 | 218 | 74 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 552, 1.76 M |

### s2118 — 2026-11-29 07:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 542 | 1.19 M | 0 | 0 | 47 (0 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.03 M |
| Dunmore street, noon | Middle | 802 | 2.18 M | 147 | 6 | 142 (5 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 866 | 2.72 M | 193 | 6 | 142 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.26 M |
| Dunmore street, midnight | Low | 593 | 1.12 M | 0 | 0 | 41 (1 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.03 M |
| Dunmore street, midnight | Middle | 715 | 1.81 M | 104 | 6 | 41 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.72 M |
| Dunmore street, midnight | High | 777 | 2.33 M | 148 | 6 | 41 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.23 M |

### s2118 — 2026-11-29 07:11 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2118 — 2026-11-29 07:19 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 443 | 612k | 0 | 0 | 26 (0 full) | 142 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 417, 552k |
| the field west of Dunmore, noon | Middle | 547 | 1.07 M | 80 | 6 | 26 (0 full) | 142 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 520, 1.00 M |
| the field west of Dunmore, noon | High | 596 | 1.56 M | 119 | 6 | 26 (0 full) | 143 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 569, 1.50 M |
| the field west of Dunmore, dawn | Low | 516 | 599k | 0 | 0 | 20 (0 full) | 221 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 496, 553k |
| the field west of Dunmore, dawn | Middle | 681 | 1.13 M | 141 | 6 | 20 (0 full) | 221 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 655, 1.06 M |
| the field west of Dunmore, dawn | High | 733 | 1.66 M | 180 | 6 | 23 (0 full) | 222 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 701, 1.59 M |

### s2118 — 2026-11-29 07:25 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 378 | 676k | 0 | 0 | 60 (0 full) | 121 | 126 | 67 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 314, 572k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 535 | 1.09 M | 138 | 6 | 60 (0 full) | 122 | 138 | 67 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 467, 978k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 598 | 1.35 M | 164 | 6 | 60 (0 full) | 147 | 150 | 67 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 530, 1.23 M |

### s2172 — 2026-11-30 13:34 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 542 | 1.18 M | 0 | 0 | 47 (0 full) | 160 | 250 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 495, 1.03 M |
| Dunmore street, noon | Middle | 782 | 2.15 M | 147 | 6 | 122 (4 full) | 161 | 261 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 635, 1.74 M |
| Dunmore street, noon | High | 866 | 2.72 M | 193 | 6 | 142 (6 full) | 161 | 279 | 85 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 697, 2.26 M |
| Dunmore street, midnight | Low | 593 | 1.12 M | 0 | 0 | 41 (1 full) | 216 | 250 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 552, 1.03 M |
| Dunmore street, midnight | Middle | 715 | 1.81 M | 104 | 6 | 41 (1 full) | 217 | 261 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 672, 1.72 M |
| Dunmore street, midnight | High | 777 | 2.33 M | 148 | 6 | 41 (1 full) | 217 | 279 | 86 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 734, 2.23 M |

### s2172 — 2026-11-30 13:44 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 443 | 612k | 0 | 0 | 26 (0 full) | 142 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 417, 552k |
| the field west of Dunmore, noon | Middle | 547 | 1.07 M | 80 | 6 | 26 (0 full) | 142 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 520, 1.00 M |
| the field west of Dunmore, noon | High | 596 | 1.56 M | 119 | 6 | 26 (0 full) | 143 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 569, 1.50 M |
| the field west of Dunmore, dawn | Low | 516 | 599k | 0 | 0 | 20 (0 full) | 221 | 232 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 496, 553k |
| the field west of Dunmore, dawn | Middle | 681 | 1.13 M | 141 | 6 | 20 (0 full) | 221 | 250 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 655, 1.06 M |
| the field west of Dunmore, dawn | High | 733 | 1.66 M | 180 | 6 | 23 (0 full) | 222 | 259 | 43 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, Group 2 | 701, 1.59 M |

### s2172 — 2026-11-30 13:48 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2172 — 2026-11-30 13:57 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 357 | 808k | 0 | 0 | 20 (0 full) | 73 | 191 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 337, 717k |
| Portclare square, noon | Middle | 594 | 1.58 M | 147 | 6 | 86 (2 full) | 75 | 207 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 500, 1.39 M |
| Portclare square, noon | High | 651 | 2.02 M | 186 | 6 | 92 (3 full) | 76 | 218 | 73 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 553, 1.76 M |

### s2172 — 2026-11-30 14:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 389 | 719k | 0 | 0 | 62 (0 full) | 127 | 127 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 323, 610k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 553 | 1.19 M | 142 | 6 | 62 (1 full) | 129 | 141 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 480, 1.06 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 657 | 1.51 M | 174 | 6 | 94 (1 full) | 156 | 154 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 551, 1.32 M |

### s2222 — 2026-12-02 01:05 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 547 | 1.22 M | 0 | 0 | 47 (0 full) | 160 | 250 | 90 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 500, 1.07 M |
| Dunmore street, noon | Middle | 808 | 2.22 M | 147 | 6 | 143 (5 full) | 161 | 261 | 90 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 639, 1.77 M |
| Dunmore street, noon | High | 872 | 2.76 M | 193 | 6 | 143 (6 full) | 161 | 279 | 90 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 701, 2.29 M |
| Dunmore street, midnight | Low | 598 | 1.16 M | 0 | 0 | 41 (0 full) | 216 | 250 | 91 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 557, 1.07 M |
| Dunmore street, midnight | Middle | 720 | 1.85 M | 104 | 6 | 41 (1 full) | 217 | 261 | 91 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 677, 1.75 M |
| Dunmore street, midnight | High | 782 | 2.36 M | 148 | 6 | 41 (1 full) | 217 | 279 | 91 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 739, 2.27 M |

### s2222 — 2026-12-02 01:15 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 449 | 634k | 0 | 0 | 26 (0 full) | 142 | 232 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 423, 575k |
| the field west of Dunmore, noon | Middle | 553 | 1.09 M | 80 | 6 | 26 (0 full) | 142 | 250 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 526, 1.03 M |
| the field west of Dunmore, noon | High | 602 | 1.58 M | 119 | 6 | 26 (0 full) | 143 | 259 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 575, 1.52 M |
| the field west of Dunmore, dawn | Low | 522 | 622k | 0 | 0 | 20 (0 full) | 221 | 232 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 502, 575k |
| the field west of Dunmore, dawn | Middle | 687 | 1.15 M | 141 | 6 | 20 (0 full) | 221 | 250 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 661, 1.09 M |
| the field west of Dunmore, dawn | High | 739 | 1.68 M | 180 | 6 | 23 (0 full) | 222 | 259 | 49 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 707, 1.61 M |

### s2222 — 2026-12-02 01:20 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 390 | 719k | 0 | 0 | 62 (0 full) | 127 | 127 | 70 | Mesh 53, Group 12, Points 1, impostors 1, wayside laid ground 1 | 324, 610k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 554 | 1.19 M | 142 | 6 | 62 (1 full) | 129 | 141 | 70 | Mesh 53, Group 12, Points 1, impostors 1, wayside laid ground 1 | 480, 1.06 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 626 | 1.47 M | 174 | 6 | 62 (1 full) | 156 | 154 | 70 | Mesh 53, Group 12, Points 1, impostors 1, wayside laid ground 1 | 551, 1.32 M |

### s2222 — 2026-12-02 01:28 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 361 | 827k | 0 | 0 | 19 (0 full) | 73 | 191 | 78 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 342, 739k |
| Portclare square, noon | Middle | 607 | 1.70 M | 147 | 6 | 94 (2 full) | 75 | 207 | 78 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 505, 1.42 M |
| Portclare square, noon | High | 666 | 2.14 M | 186 | 6 | 102 (3 full) | 76 | 218 | 78 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 558, 1.79 M |

### s2222 — 2026-12-02 01:32 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2247 — 2026-12-02 19:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 547 | 1.19 M | 0 | 0 | 45 (0 full) | 160 | 250 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 502, 1.07 M |
| Dunmore street, noon | Middle | 787 | 2.17 M | 147 | 6 | 120 (4 full) | 161 | 261 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 642, 1.78 M |
| Dunmore street, noon | High | 871 | 2.75 M | 193 | 6 | 140 (6 full) | 161 | 279 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 704, 2.29 M |
| Dunmore street, midnight | Low | 598 | 1.15 M | 0 | 0 | 39 (0 full) | 216 | 250 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 559, 1.07 M |
| Dunmore street, midnight | Middle | 720 | 1.84 M | 104 | 6 | 39 (1 full) | 217 | 261 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 679, 1.75 M |
| Dunmore street, midnight | High | 782 | 2.36 M | 148 | 6 | 39 (1 full) | 217 | 279 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 741, 2.27 M |

### s2247 — 2026-12-02 19:14 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 362 | 831k | 0 | 0 | 19 (0 full) | 73 | 191 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 343, 739k |
| Portclare square, noon | Middle | 599 | 1.60 M | 147 | 6 | 85 (2 full) | 75 | 207 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 506, 1.42 M |
| Portclare square, noon | High | 666 | 2.14 M | 186 | 6 | 101 (3 full) | 76 | 218 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 558, 1.78 M |

### s2247 — 2026-12-02 19:19 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2267 — 2026-12-03 06:57 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 367 | 816k | 0 | 0 | 18 (0 full) | 73 | 197 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 349, 740k |
| Portclare square, noon | Middle | 588 | 1.61 M | 147 | 6 | 66 (1 full) | 75 | 215 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 514, 1.48 M |
| Portclare square, noon | High | 663 | 2.15 M | 186 | 6 | 90 (3 full) | 76 | 226 | 79 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 567, 1.92 M |

### s2267 — 2026-12-03 07:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2267 — 2026-12-03 07:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 547 | 1.21 M | 0 | 0 | 45 (0 full) | 160 | 250 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 502, 1.07 M |
| Dunmore street, noon | Middle | 789 | 2.26 M | 147 | 6 | 117 (4 full) | 161 | 266 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 647, 1.87 M |
| Dunmore street, noon | High | 857 | 2.89 M | 193 | 6 | 121 (6 full) | 161 | 284 | 92 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 709, 2.49 M |
| Dunmore street, midnight | Low | 598 | 1.15 M | 0 | 0 | 39 (0 full) | 216 | 250 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 559, 1.07 M |
| Dunmore street, midnight | Middle | 725 | 1.94 M | 104 | 6 | 39 (1 full) | 217 | 266 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 684, 1.85 M |
| Dunmore street, midnight | High | 787 | 2.56 M | 148 | 6 | 39 (1 full) | 217 | 284 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 746, 2.47 M |

### s2284 — 2026-12-03 18:58 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 369 | 831k | 0 | 0 | 20 (0 full) | 73 | 196 | 80 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 349, 740k |
| Portclare square, noon | Middle | 608 | 1.67 M | 147 | 6 | 86 (2 full) | 75 | 214 | 80 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 514, 1.48 M |
| Portclare square, noon | High | 674 | 2.27 M | 186 | 6 | 101 (3 full) | 76 | 225 | 80 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 567, 1.92 M |

### s2284 — 2026-12-03 19:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2284 — 2026-12-03 19:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 548 | 1.19 M | 0 | 0 | 45 (0 full) | 160 | 250 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 503, 1.07 M |
| Dunmore street, noon | Middle | 813 | 2.31 M | 147 | 6 | 140 (5 full) | 161 | 266 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 648, 1.87 M |
| Dunmore street, noon | High | 877 | 2.95 M | 193 | 6 | 140 (6 full) | 161 | 284 | 93 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 710, 2.49 M |
| Dunmore street, midnight | Low | 599 | 1.15 M | 0 | 0 | 39 (0 full) | 216 | 250 | 94 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 560, 1.07 M |
| Dunmore street, midnight | Middle | 726 | 1.94 M | 104 | 6 | 39 (1 full) | 217 | 266 | 94 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 685, 1.85 M |
| Dunmore street, midnight | High | 788 | 2.56 M | 148 | 6 | 39 (1 full) | 217 | 284 | 94 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 747, 2.47 M |

### s2294 — 2026-12-04 00:57 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 414 | 645k | 0 | 0 | 20 (0 full) | 86 | 258 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 394, 598k |
| the field west of Dunmore, noon | Middle | 537 | 1.19 M | 99 | 6 | 20 (0 full) | 86 | 276 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 516, 1.14 M |
| the field west of Dunmore, noon | High | 586 | 1.72 M | 138 | 6 | 20 (0 full) | 87 | 285 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 565, 1.67 M |
| the field west of Dunmore, dawn | Low | 456 | 637k | 0 | 0 | 16 (0 full) | 132 | 258 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 440, 599k |
| the field west of Dunmore, dawn | Middle | 639 | 1.25 M | 159 | 6 | 16 (0 full) | 132 | 276 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 617, 1.20 M |
| the field west of Dunmore, dawn | High | 691 | 1.82 M | 198 | 6 | 19 (0 full) | 133 | 285 | 50 | Mesh 28, lighthouse 6, cave mouth 4, quaywall 2, sea stacks 2 | 663, 1.76 M |

### s2294 — 2026-12-04 01:00 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 389 | 719k | 0 | 0 | 62 (0 full) | 127 | 127 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 323, 610k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 553 | 1.21 M | 142 | 6 | 62 (1 full) | 129 | 141 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 479, 1.08 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 657 | 1.57 M | 174 | 6 | 94 (2 full) | 156 | 154 | 69 | Mesh 53, Group 12, impostors 1, wayside laid ground 1, LOD 1 | 550, 1.37 M |

### s2330 — 2026-12-05 00:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 415 | 981k | 0 | 0 | 29 (0 full) | 73 | 227 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 386, 858k |
| Portclare square, noon | Middle | 679 | 1.90 M | 174 | 6 | 93 (2 full) | 75 | 245 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 575, 1.68 M |
| Portclare square, noon | High | 821 | 2.84 M | 213 | 6 | 184 (5 full) | 76 | 256 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 629, 2.13 M |

### s2330 — 2026-12-05 01:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2330 — 2026-12-05 01:08 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 568 | 1.29 M | 0 | 0 | 48 (0 full) | 160 | 261 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 520, 1.14 M |
| Dunmore street, noon | Middle | 845 | 2.43 M | 159 | 6 | 143 (5 full) | 161 | 277 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 675, 1.98 M |
| Dunmore street, noon | High | 905 | 3.06 M | 205 | 6 | 139 (6 full) | 161 | 295 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 737, 2.60 M |
| Dunmore street, midnight | Low | 619 | 1.23 M | 0 | 0 | 42 (1 full) | 216 | 261 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 577, 1.14 M |
| Dunmore street, midnight | Middle | 756 | 2.05 M | 114 | 6 | 42 (1 full) | 217 | 277 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 712, 1.96 M |
| Dunmore street, midnight | High | 818 | 2.67 M | 158 | 6 | 42 (1 full) | 217 | 295 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 774, 2.58 M |

### s2330 — 2026-12-05 01:13 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 473 | 702k | 0 | 0 | 22 (0 full) | 142 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 451, 647k |
| the field west of Dunmore, noon | Middle | 596 | 1.27 M | 99 | 6 | 22 (0 full) | 142 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 573, 1.21 M |
| the field west of Dunmore, noon | High | 645 | 1.79 M | 138 | 6 | 22 (0 full) | 143 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 622, 1.74 M |
| the field west of Dunmore, dawn | Low | 547 | 690k | 0 | 0 | 17 (0 full) | 221 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 530, 648k |
| the field west of Dunmore, dawn | Middle | 730 | 1.32 M | 159 | 6 | 17 (0 full) | 221 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 707, 1.27 M |
| the field west of Dunmore, dawn | High | 782 | 1.89 M | 198 | 6 | 20 (0 full) | 222 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 753, 1.83 M |

### s2330 — 2026-12-05 01:16 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 356 | 664k | 0 | 0 | 51 (0 full) | 117 | 118 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 301, 577k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 520 | 1.14 M | 144 | 6 | 51 (0 full) | 118 | 131 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 457, 1.03 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 540 | 1.37 M | 150 | 6 | 51 (1 full) | 120 | 143 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 477, 1.26 M |

### s2338 — 2026-12-05 06:57 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 568 | 1.26 M | 0 | 0 | 48 (0 full) | 160 | 261 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 520, 1.11 M |
| Dunmore street, noon | Middle | 833 | 2.36 M | 147 | 6 | 143 (5 full) | 161 | 277 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 663, 1.92 M |
| Dunmore street, noon | High | 897 | 3.00 M | 193 | 6 | 143 (7 full) | 161 | 295 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 725, 2.54 M |
| Dunmore street, midnight | Low | 619 | 1.20 M | 0 | 0 | 42 (0 full) | 216 | 261 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 577, 1.11 M |
| Dunmore street, midnight | Middle | 744 | 1.98 M | 102 | 6 | 42 (1 full) | 217 | 277 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 700, 1.89 M |
| Dunmore street, midnight | High | 806 | 2.60 M | 146 | 6 | 42 (1 full) | 217 | 295 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 762, 2.51 M |

### s2338 — 2026-12-05 07:02 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 416 | 914k | 0 | 0 | 29 (0 full) | 73 | 228 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 387, 803k |
| Portclare square, noon | Middle | 660 | 1.77 M | 154 | 6 | 93 (2 full) | 75 | 246 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 556, 1.55 M |
| Portclare square, noon | High | 803 | 2.71 M | 193 | 6 | 185 (5 full) | 76 | 257 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 610, 1.99 M |

### s2359 — 2026-12-05 19:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 416 | 926k | 0 | 0 | 29 (0 full) | 73 | 228 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 387, 803k |
| Portclare square, noon | Middle | 671 | 1.81 M | 154 | 6 | 104 (2 full) | 75 | 246 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 557, 1.56 M |
| Portclare square, noon | High | 794 | 2.61 M | 193 | 6 | 176 (5 full) | 76 | 257 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 610, 1.99 M |

### s2359 — 2026-12-05 19:09 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 568 | 1.26 M | 0 | 0 | 48 (0 full) | 160 | 261 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 520, 1.11 M |
| Dunmore street, noon | Middle | 833 | 2.36 M | 147 | 6 | 143 (5 full) | 161 | 277 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 663, 1.92 M |
| Dunmore street, noon | High | 897 | 3.00 M | 193 | 6 | 143 (7 full) | 161 | 295 | 99 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 725, 2.54 M |
| Dunmore street, midnight | Low | 633 | 1.20 M | 0 | 0 | 42 (0 full) | 230 | 261 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 591, 1.11 M |
| Dunmore street, midnight | Middle | 758 | 1.98 M | 102 | 6 | 42 (1 full) | 231 | 277 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 714, 1.89 M |
| Dunmore street, midnight | High | 820 | 2.60 M | 146 | 6 | 42 (1 full) | 231 | 295 | 100 | Mesh 46, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 776, 2.51 M |

### s2359 — 2026-12-05 19:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2359 — 2026-12-05 19:16 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 412 | 589k | 0 | 0 | 17 (0 full) | 86 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 395, 547k |
| the field west of Dunmore, noon | Middle | 516 | 1.06 M | 80 | 6 | 17 (0 full) | 86 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 498, 1.02 M |
| the field west of Dunmore, noon | High | 565 | 1.59 M | 119 | 6 | 17 (0 full) | 87 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 547, 1.54 M |
| the field west of Dunmore, dawn | Low | 467 | 581k | 0 | 0 | 14 (0 full) | 144 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 453, 547k |
| the field west of Dunmore, dawn | Middle | 632 | 1.12 M | 141 | 6 | 14 (0 full) | 144 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 612, 1.08 M |
| the field west of Dunmore, dawn | High | 684 | 1.69 M | 180 | 6 | 17 (0 full) | 145 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 658, 1.64 M |

### s2359 — 2026-12-05 19:18 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 358 | 665k | 0 | 0 | 51 (0 full) | 119 | 118 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 303, 578k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 524 | 1.14 M | 146 | 6 | 51 (0 full) | 120 | 131 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 462, 1.04 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 544 | 1.37 M | 152 | 6 | 51 (1 full) | 122 | 143 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 482, 1.26 M |

### s2372 — 2026-12-06 00:59 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Dunmore street, noon | Low | 570 | 1.24 M | 0 | 0 | 48 (1 full) | 160 | 261 | 101 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 522, 1.11 M |
| Dunmore street, noon | Middle | 835 | 2.36 M | 147 | 6 | 143 (5 full) | 161 | 277 | 101 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 664, 1.91 M |
| Dunmore street, noon | High | 899 | 3.00 M | 193 | 6 | 143 (7 full) | 161 | 295 | 101 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 726, 2.53 M |
| Dunmore street, midnight | Low | 635 | 1.20 M | 0 | 0 | 42 (0 full) | 230 | 261 | 102 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 593, 1.11 M |
| Dunmore street, midnight | Middle | 760 | 1.98 M | 102 | 6 | 42 (1 full) | 231 | 277 | 102 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 716, 1.89 M |
| Dunmore street, midnight | High | 822 | 2.60 M | 146 | 6 | 42 (1 full) | 231 | 295 | 102 | Mesh 47, mill 12, sea cave mouth 8, cave mouth 7, weaver door 4 | 778, 2.51 M |

### s2372 — 2026-12-06 01:04 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Portclare square, noon | Low | 415 | 926k | 0 | 0 | 28 (0 full) | 73 | 228 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 387, 803k |
| Portclare square, noon | Middle | 679 | 1.91 M | 154 | 6 | 112 (2 full) | 75 | 246 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 557, 1.56 M |
| Portclare square, noon | High | 804 | 2.71 M | 193 | 6 | 186 (5 full) | 76 | 257 | 86 | Mesh 31, mill 10, cave mouth 8, sea cave mouth 8, Group 6 | 610, 1.99 M |

### s2372 — 2026-12-06 01:07 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| The Bramble Hearth (Dunmore's inn), the hall from the door, 20h | Middle (indoors) | 33 | 21k | 0 | 0 | 0 (0 full) | 0 | 0 | 33 |  | 33, 21k |
| a medium gate (ruins, seed 11), from its entrance | Middle (indoors) | 105 | 396k | 0 | 0 | 33 (0 full) | 0 | 0 | 71 |  | 71, 351k |

### s2372 — 2026-12-06 01:10 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| the field west of Dunmore, noon | Low | 412 | 589k | 0 | 0 | 17 (0 full) | 86 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 395, 547k |
| the field west of Dunmore, noon | Middle | 516 | 1.06 M | 80 | 6 | 17 (0 full) | 86 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 498, 1.02 M |
| the field west of Dunmore, noon | High | 565 | 1.59 M | 119 | 6 | 17 (0 full) | 87 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 547, 1.54 M |
| the field west of Dunmore, dawn | Low | 467 | 581k | 0 | 0 | 14 (0 full) | 144 | 258 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 453, 547k |
| the field west of Dunmore, dawn | Middle | 632 | 1.12 M | 141 | 6 | 14 (0 full) | 144 | 276 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 612, 1.08 M |
| the field west of Dunmore, dawn | High | 684 | 1.69 M | 180 | 6 | 17 (0 full) | 145 | 285 | 51 | Mesh 28, lighthouse 6, cave mouth 4, sea keep 3, quaywall 2 | 658, 1.64 M |

### s2372 — 2026-12-06 01:12 UTC

| View | Level | Calls | Triangles | Shadow | Post | Bodies | Houses | Land | Other | Most of the other | Without bodies (calls, triangles) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Low | 358 | 665k | 0 | 0 | 51 (0 full) | 119 | 118 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 303, 578k |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | Middle | 524 | 1.14 M | 146 | 6 | 51 (0 full) | 120 | 131 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 461, 1.03 M |
| Qarara (c7_1_s1, aurenne, 4 terraces), its quay at noon, up the stack | High | 544 | 1.37 M | 152 | 6 | 51 (1 full) | 122 | 143 | 66 | Mesh 51, Group 12, impostors 1, wayside laid ground 1, aqueduct lod 1 | 481, 1.26 M |
