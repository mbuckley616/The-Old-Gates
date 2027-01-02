// The first act's conversations for the Dialog tab (Session 3813; read by talk.mjs). The act's lines are trees of the game's own
// shape in src/game/act-one-talk.js, spoken instead of the ordinary ones while the act runs, so talk.mjs reads their words
// from the game. What a machine cannot put into plain words is written out here by hand: who and where, which line opens
// a talk, and what a rule of the act's means. A key here that the game has lost, or a line there that this file has no
// words for, is printed to stderr by talk.mjs: mend it here.

/* who: the document's id, the name and the line above it, and which line opens (`to`, a node) and when */
export const ACT = {
  bram: { name: 'Bram: the first act', title: 'Step 2: you have just walked down from the crypt and in at his forge.', starts: [
    ['first', 'The first time'], ['offer', 'You put him off'], ['wait', 'The four are not all dead'], ['tools', 'The four are dead, but the tongs are still lying there'], ['done', 'All four are dead, and you have the tongs'],
    ['hammer', 'You have not had the forge hammer from him yet'], ['street', 'The great gate is burning'], ['parting', 'Corwin has given you the road'], ['after', 'Any other time']] },
  edna: { name: 'Edna: the first act', title: 'Steps 3 and 4: Bram sent you to the healer; later you come back to her from the ring fort, with the gate burning.', starts: [
    ['look', 'The first time'], ['early', 'You have not finished with Bram'], ['send', 'Bram is done and she has looked at you'], ['wait', 'You have not been down yet'], ['back', 'You have been down, and the gate is burning'],
    ['ring', 'She has written it, and has not asked about the small gate yet'], ['ringback', 'She has asked about the small gate, you have been to its ring, and you have not told her'], ['mended', 'You mended the ring in the small gate'], ['taken', 'You took from the ring in the small gate'], ['parting', 'Corwin has given you the road'], ['after', 'Any other time']] },
  street: { name: 'The street, as the gate burns', title: 'Step 4: you come home from the ring fort. The writing on the great gate is burning over the valley and nobody is indoors. One line each.', starts: [
    ['mira', 'You speak to Mira'], ['tom', 'Tom'], ['finn', 'Finn'], ['sera', 'Sera'], ['oswin', 'Brother Oswin'], ['barnaby', 'Barnaby'], ['nessa', 'Nessa'], ['ronan', 'Captain Ronan, if you walk up to the door'], ['sheep', 'Tom, before the gate burns, if you ask about his sheep']] },
  corwin: { name: 'Corwin: the road to Ironhaven', title: 'Step 4: you bring Edna’s four pages to the merchant at the east edge of the village. The gate is still burning.', starts: [
    ['first', 'The first time you meet him'], ['account', 'You have Edna’s account'], ['later', 'He has already told you where to go']] },
  thurstan: { name: 'Thurstan, the Royal Herald: the first act', title: 'Steps 6 and 9: his office in Ironhaven. First with Edna’s pages, then back from the Crypt of Embers; at the end, with her rubbing.', starts: [
    ['hello', 'You come with Edna’s pages'], ['believe', 'He has read them, and you left before he sent you'], ['wait', 'The Crypt is still to do'], ['back', 'You have been to the Crypt'], ['home', 'He has sent you home'],
    ['notyet', 'You have the rubbing, but have not climbed the great gate'], ['shut', 'You have the rubbing, and have climbed the gate'], ['rest', 'The act is over']] },
  ronan: { name: 'Captain Ronan, at the great gate', title: 'Steps 4 to 8: he guards the great door above Ashenmoor. By the time you may go in, the village below him has burned.', starts: [
    ['stirs', 'The great gate has just begun to burn'], ['turned', 'Any time before the village burns'], ['paper', 'The village has burned, and you have the paper'], ['strike1', 'You strike him once'], ['strike2', 'You strike him again'], ['fight', 'A third time, and he fights'],
    ['beaten', 'You have beaten him'], ['open', 'The door is open, by the paper'], ['openfought', 'The door is open, because you beat him'], ['out', 'You have climbed the gate and come out']] },
  after: { name: 'After the fire: Edna and Brother Oswin', title: 'Step 7: the wolf-thing is dead. Edna lies hurt by her hearth in a burned room; Brother Oswin has drawn the bar of the oratory to let you in.', starts: [
    ['sit', 'Edna, first'], ['cameback', 'Edna, when you come back'], ['tea', 'Edna, after that'], ['gone', 'Edna, once you have the rubbing'], ['knocked', 'Oswin, first: you knocked, and the bar was drawn'], ['held', 'Oswin, when you come back'], ['up', 'Oswin, after that']] },
  brynn: { name: 'Captain Brynn: after the first act', title: 'Ironhaven’s gatehouse. She has nothing for you until the first act is over; then the lower floor, the gate under the lake, and the Keep.', starts: [
    ['hello', 'The first time'], ['q5', 'The act is over, and you have met her'], ['q5r', 'The lower floor of the Vault is clear'], ['below', 'After that, before you have been to the gate under the lake'], ['back', 'The gate under the lake has answered, and you come up'], ['relay', 'Later: she sends you to the Keep'],
    ['w_hail', 'The fire on the tower: you have met, and she has no orders for you'], ['w_wait', 'You said you would find out, and have not yet'], ['w_done', 'The gargoyle is dead, and Nell has sent you'], ['w_after', 'The tower burns every night']] },
  nell: { name: 'Nell, the baker', src: 'src/game/widow.js', title: 'The Fire on the Tower: the wall’s tower over the lake in Ironhaven, after midnight. You have followed her lantern over the roofs.', starts: [
    ['hello', 'You have caught her up, by her fire'], ['after', 'The gargoyle is dead'], ['faced', 'You have answered her, and you had asked her to put it out'], ['kept', 'You have answered her, and you had said you would keep her secret'], ['later', 'Any evening after, when she brings the watch their bread']] },
  caldric: { name: 'Lord Caldric', src: 'src/game/act-two-talk.js', title: 'The great hall of Ironhaven’s Keep, in the evening: the second act. Captain Brynn has sent you up to him.', starts: [
    ['come', 'The first time'], ['after', 'He has sent you after the four gates']] },
};

/* a rule of the act's, as it stands in the game's source, in plain words. Joined by && they are asked for one at a time */
const STEP = { bram: 'Bram’s errand', marks: 'Edna’s errand to the ring fort', ring: 'the small gate', merchant: 'the errand to Corwin', crypt: 'the Crypt of Embers', home: 'the road home', wind: 'the great gate', order: 'Brynn’s order' };
export const WHEN = [
  [/^someDead\(\)$/, 'once any of the four is dead'], [/^S\.c\.met\.had_torch$/, 'if you had a torch already'], [/^seen\(\)$/, 'if you have been to her ring before she asks'], 
  [/^heardTom\(\)$/, 'once Tom has asked you'], [/^heardTom\(\) \|\| S\.c\.met\.wolf_notice$/, 'once Tom has asked you, or you took the notice'], [/^!!S\.c\.met\.old_skin$/, 'once you have taken the old wolf’s skin'], [/^count\('wolf_pelt'\) > 0$/, 'with a wolf’s skin in your pack'],
  [/^S\.w\.flags\.ronan_beaten\b/, 'once you have beaten Captain Ronan'], [/^atInn\(\)$/, 'where he sits at the inn'], [/^!S\.w\.sigil$/, 'before you have mended or broken a ring'],
  [/^at\(\) < 50$/, ''], [/^!asked\(\)$/, 'until you have said you will find out'], [/^ANY\[2\]\(\)$/, 'until you have said you will find out'],   /* the fire on the tower (game/widow.js) */
  [/^at\('bram'\) < 100$/, 'before Bram’s errand is done'], [/^at\('bram'\) >= 100$/, 'after Bram’s errand is done'],
  [/^at\('merchant'\) >= 20$/, 'once Corwin has told you of him'], [/^at\('merchant'\) === (10|20)$/, 'while you carry Edna’s pages'], [/^at\('marks'\) === 10$/, 'once Edna has asked you'],
  [/^at\('order'\) >= 5$/, 'once the first act is over'], [/^at\('order'\) < 20$/, ''], [/^at\('order'\) < 5$/, 'before the first act is over'],
  [/^at\('(\w+)'\)/, (m) => `at a step of ${STEP[m[1]] || m[1]}`],
  [/^count\('faolchu_mark'\)(?: > 0)?$/, 'with the beast’s Mark in your pack'], [/^!count\('faolchu_mark'\)$/, 'without the beast’s Mark'], [/^count\('edna_account'\)$/, ''], [/^count\(PAPER\)(?: > 0)?$/, 'if the door is still shut'],
  [/^S\.c\.met\.act_names$|^!!S\.c\.met\.act_names$/, 'if you asked him who went before you'], [/^flag\(LIT\)$/, 'after you have climbed the great gate'], [/^!flag\(LIT\)$/, 'before you have climbed the great gate'],
  [/^untold\('seal'\)$/, 'if you mended the ring and have not told her'], [/^untold\('tear'\)$/, 'if you took from the ring and have not told her'], [/^S\.w\.sigil === 'seal'$/, 'if you mended the ring'], [/^S\.w\.sigil === 'tear'$/, 'if you took from the ring'],
  [/^has\('(\w+)'\)$/, (m) => `once you have spoken to ${cap(m[1])}`], [/^!has\('(\w+)'\)$/, (m) => `before you have spoken to ${cap(m[1])}`], [/^flag\('torn'\)$/, 'after you took from the ring'],
  [/^!!S\.c\.want$/, 'if you answered the voice on the glass'], [/^open\(\)$/, 'before you have the rubbing'],
];
export const DOES = {
  /* whole statements of the game's own trees, as they are written (talk.mjs asks for them when nothing else has words) */
  'Talk.atClose = () => G.emit(\'ending\')': 'The last page opens when the talk is shut', '/* (the last page once he has had his word) */': null, 'return': null,
  'S.c.met.tom_skin = true': 'Tom has asked you for the skin', 'S.c.met.tom_ask = true': 'Tom has asked you', 'S.c.met.wolf_notice = true': 'You took the errand from the notice',
  say_out: 'She remembers that you asked her to put it out. The gargoyle comes', say_keep: 'She remembers that you said you would keep her secret. The gargoyle comes',
  farmGiven: ['The errand begins'], rathGiven: ['The errand begins', 'You get: Torch, if you have none'], bramPaid: ['You hand over: Bram’s tongs', 'You get: a better weapon of your own kind', 'You get 50 coins'], hammerLent: ['You get: Smith’s hammer'],
  account: ['You get: Edna’s Account', 'You get 80 coins', 'You get: Yarrow ×2'], ringAsked: ['The errand to the small gate begins (you need not go)'], roadGiven: ['The road to Ironhaven is yours to take'], ringTold: ['You get 80 coins', 'You get: Yarrow ×2', 'You get: a charm, if you mended it'],
  marksTold: ['You hand over: Edna’s Account', 'You get 60 coins', 'You get: his book'], toCrypt: ['The Crypt of Embers is marked on your map'], helped: ['You get: the paper for Captain Ronan, if the door is still shut'], cryptTold: ['You get 100 coins', 'Ashenmoor burns while he speaks'],
  rubbing: ['You get: Edna’s Rubbing'], commission: ['You get: your Mage’s Commission', 'The first act ends'], toVault: ['The errand begins'], vaultTold: ['You get: Crown mail', 'You get 120 coins'],
  taken: ['The errand begins'], say: ['The gargoyle comes'], thanked: ['You get: Bread ×3'], paid: ['You get 80 coins', 'The tower burns every night'],
  called: ['Lord Caldric expects you'], charged: ['The house near the chapel is yours', 'He sends you after the four other gates'],
};
const cap = (s) => s[0].toUpperCase() + s.slice(1);
