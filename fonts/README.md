# The two typefaces

The six files in this folder are two typefaces, both given out under the **SIL Open Font License, Version 1.1**.
The licence asks that its text and each font's copyright notice go wherever the font files go: they are the two
`OFL-*.txt` files here, each a copy of its family's `OFL.txt` in <https://github.com/google/fonts>, byte for byte.

| Family | Files | Designers | Licence file |
| --- | --- | --- | --- |
| **EB Garamond** | `EBGaramond-normal-400.woff2`, `EBGaramond-normal-500.woff2`, `EBGaramond-italic-400.woff2` | Georg Duffner and Octavio Pardo | [`OFL-EBGaramond.txt`](OFL-EBGaramond.txt) |
| **IM Fell English** | `IMFellEnglish-normal-400.woff2`, `IMFellEnglish-italic-400.woff2` | Igino Marini | [`OFL-IMFell.txt`](OFL-IMFell.txt) |
| **IM Fell English SC** | `IMFellEnglishSC-normal-400.woff2` | Igino Marini | [`OFL-IMFell.txt`](OFL-IMFell.txt) |

## EB Garamond

- Copyright, as its `OFL.txt` and the font files themselves both give it:
  `Copyright 2017 The EB Garamond Project Authors (https://github.com/octaviopardo/EBGaramond12)`
- The project's authors, by its own `AUTHORS.txt`, are Georg Duffner and Octavio Pardo. It is a revival of Claude
  Garamont's roman and Robert Granjon's italic from the Egenolff-Berner specimen of 1592: Georg Duffner's project
  (<https://github.com/georgd/EB-Garamond>), carried on by Octavio Pardo
  (<https://github.com/octaviopardo/EBGaramond12>).
- Licence text from <https://github.com/google/fonts/blob/main/ofl/ebgaramond/OFL.txt>.
- The files are version 1.003. The roman is one variable font kept under two names, so `-400` and `-500` are the
  same file.

## IM Fell English and IM Fell English SC

- Copyright, as each family's `OFL.txt` gives it: `Copyright (c) 2010, Igino Marini (mail@iginomarini.com)`
- Copyright, as the font files themselves give it, one line a face:
  - `© 2007 Igino Marini (www.iginomarini.com) With Reserved Font Name IM FELL English Roman`
  - `© 2007 Igino Marini (www.iginomarini.com) With Reserved Font Name IM FELL English Italic`
  - `© 2007 Igino Marini (www.iginomarini.com) With Reserved Font Name IM FELL English SC`
- The Fell Types are the types John Fell left to the University of Oxford in 1686, made into digital fonts by
  Igino Marini (<https://www.iginomarini.com>). This is their English size, with its small capitals.
- Licence text from <https://github.com/google/fonts/blob/main/ofl/imfellenglish/OFL.txt>. The one in
  `ofl/imfellenglishsc/` is the same file to the byte, so one copy here serves both families.
- The files are version 3.00.

## Where the files are from

Google Fonts, as it serves them to a browser: the Latin part of each face, as woff2. They are unchanged (checked
again byte for byte against `fonts.gstatic.com` on 21 Dec 2026: EB Garamond v33, IM Fell English v14, IM Fell
English SC v16). Only the file names are ours; nothing inside a font, its own name included, has been touched.
`ui.css` at the top of the repository is what loads them.

The licence texts are kept exactly as upstream has them, line endings included (`.gitattributes`): EB Garamond's
is 4,398 bytes with Unix line ends, IM Fell's 4,452 bytes with Windows ones.
