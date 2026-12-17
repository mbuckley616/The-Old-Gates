# The piano on the glass

The fifteen notes in this folder are from the **Salamander Grand Piano** (a Yamaha C5), recorded by **Alexander Holm**
and given out under the [Creative Commons Attribution 3.0 Unported licence](https://creativecommons.org/licenses/by/3.0/).

- The instrument: <https://github.com/sfzinstruments/SalamanderGrandPiano>
- These files: the mp3 set of one soft layer, a note every minor third, as hosted at
  <https://github.com/Tonejs/audio/tree/master/salamander>. They are unchanged. Only the notes that the piece needs
  are kept, and the game plays the notes between them by playing the nearest one a little faster or slower.

They are the only recorded sound in the game: everything else is made in code (`src/core/audio.js`). Michael chose
them by ear over a piano made in code, 17 Dec 2026 (Session 3284; `docs/decisions.md`).

The piece they play, Erik Satie's Gymnopédie No. 2 (1888), is in the public domain, and its notes are from the Mutopia
Project's edition, which its typesetter gave to the public domain (CC0): `src/core/scores.js`.
