# The orchestra in the battle music, and in the Deepwood's

The fifty-three notes in this folder (thirty-eight for the battle music, Session 3450, and fifteen woodwind notes for
the Deepwood's music, Session 3494) are cut from the **VSCO 2 Community Edition** (Versilian Studios Chamber
Orchestra 2: Community Edition), recorded by **Sam Gossner** and **Simon Dalzell**, with sample cutting by Elan
Hickler, and given to the public domain under the [Creative Commons CC0 1.0 Universal dedication](https://creativecommons.org/publicdomain/zero/1.0/).

- The library: <https://github.com/sgossner/VSCO-2-CE> (its `LICENSE` is the CC0 text).
- CC0 asks for no credit. It is given here because the players earned it.

What is kept, and how it was made from the library's files (`tools/orchestra.py` is the script, and makes it again):
the first seconds of each note, brought to one level, as mono mp3 at 32 kHz: 562 KB for the thirty-eight, and 256 KB
for the fifteen woodwind notes (`python3 tools/orchestra.py <folder> sounds/orchestra winds` makes those alone).

| files | what | from the library's |
|---|---|---|
| `vc36` … `vc64` (5) | a section of cellos, bowed and held | Strings/Cello Section/susvib, loud |
| `vn55` … `vn83` (5) | a section of violins, bowed and held | Strings/Violin Section/susVib, loud |
| `vcs36a` … `vcs64b` (10) | the cellos, bow thrown at the string, two takes a note | Strings/Cello Section/spic |
| `vns59` … `vns79` (4) | the violins, the same | Strings/Violin Section/Spic |
| `hn46` … `hn60` (5) | a horn, held | Brass/F Horn/sus, loud |
| `tb41` … `tb53` (4) | a tenor trombone, held | Brass/Tenor Trombone/sus, loud |
| `tp41`, `tp47`, `tp50` | three kettledrums, struck | Percussion/Timpani |
| `bd` | a bass drum | Percussion/BDrumNewhit |
| `roll` | a kettledrum roll | Percussion/Timpani/Rolls |
| `fl60`, `fl69`, `fl76`, `fl84` | a flute, one player, held | Woodwinds/Flute/susvib, soft |
| `cl50`, `cl58`, `cl65`, `cl74` | a clarinet, held | Woodwinds/Clarinet/susLong, soft |
| `bn41`, `bn48`, `bn55`, `bn63` | a bassoon, held | Woodwinds/Bassoon/sus, soft |
| `ob65`, `ob70`, `ob77` | an oboe, held | Woodwinds/Oboe/Vib, soft |
| `fid55`, `fid64`, `fid72`, `fid81` | one violin, bowed and held: the town's fiddle | Strings/Solo Violin/Arco Vib, loud |
| `hc38` … `hc78` (6) | a harpsichord, plucked | VCSL: Harpsichord, French/Sustains |
| `hp45` … `hp76` (5) | a concert harp, plucked | VCSL: Concert Harp, middling loud |
| `sq47` … `sq76` (6) | a button accordion, held | FreePats: Button Accordion HN |
| `tr60` … `tr81` (6) | a trumpet, held | Brass/Trumpet/sus, loud |
| `tu34`, `tu39`, `tu46` | a tuba, held | Brass/Tuba/sus, loud |
| `hh74` | the horn's top, held | Brass/F Horn/sus |
| `cb30` … `cb45` (4) | a double bass, bowed and held | Strings/Solo Contrabass/SusVib, loud |
| `va48` … `va69` (4) | a section of violas, bowed and held | Strings/Viola Section/susvib, loud |
| `cp36` … `cp64` (5) | the cellos, plucked | Strings/Cello Section/pizzT |
| `sna` … `snd` | a marching snare, two strokes loud and two soft | VSCO 1 Percussion/drums/snare/drum3_marching |
| `gda`, `gdb`, `gdc` | a great drum struck with a mallet | VSCO 1 Percussion/drums/other/ethnic/giant/mallet |
| `crash`, `swell` | cymbals clashed; a cymbal rolled till it is loud | VSCO 1 Percussion/varMetal/Cymbals |
| `taba`, `tabb` | a tenor drum struck once, two takes: the town's small drum | Percussion/Tenor Drum (lower) |

The number in a name is the note's MIDI number as measured (the library's own names run an octave under it). The game
plays the notes between them by playing the nearest one a little faster or slower (`src/core/orchestra.js`), asks for
the files the first time a fight wants music and never when it loads, and plays instruments made in code until they
have come. The music they play was written for this game (`src/core/battle-scores.js`, Session 3450).

The woodwinds are a set of their own: the game asks for them, and for the strings beside them, the first time the
Deepwood's music is wanted (`src/core/wood.js`), and a fight alone never fetches them. That music was written for this
game too (`src/core/wood-scores.js`, Session 3494).

The fiddle and the small drum are a third set (six files, 81 KB): asked for the first time Hearthwick's music is
wanted and never before. The solo violin's names in the library are its true pitches, as measured. That music was
written for this game as well (`src/core/town-scores.js`, Session 3523).

The harpsichord, the harp and the accordion are a fourth set (seventeen files, 284 KB): asked for the first time the
Gilded Coast's music is wanted and never before. They come from two other libraries, both given to the public domain under the same
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/):

- The harpsichord and the harp: the **Versilian Community Sample Library**, <https://github.com/sgossner/VCSL>.
- The accordion: a **Hohner button accordion recorded by Jeff Stauffer** in November 2023, published by FreePats,
  <https://github.com/freepats/button-accordion-HN>. It stands about a fifth of a semitone sharp and is put right here, and each
  of its notes is given a stretch that can be gone round without a join (`tools/orchestra.py`, `turn`).

`python3 tools/orchestra.py <folder> sounds/orchestra coast` makes those alone. The music they play was written for this
game (`src/core/coast-scores.js`, Session 3733).

The trumpets, the tuba, the basses, the violas, the drums and the cymbals are a fifth set (thirty-two files, 481 KB; Session 3794), from the
VSCO 2 Community Edition again, on the same terms: asked for when the Gilded Coast is entered, or the first time its music is wanted, and never before.
`python3 tools/orchestra.py <folder> sounds/orchestra big` makes those alone. The music they play was written for this game
(`src/core/coast-grand.js`).
