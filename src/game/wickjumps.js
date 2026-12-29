// The jump-ins of Hearthwick's people (Session 3901; world/wat.js, world/oda.js): the stable before you have said anything, and the town a week after each answer.
// `kit` is what game/jumps.js hands over. Nothing here is asked of the player's own save.
import { S, give } from './state.js';
import { setStage } from './quests.js';
import { sit } from './sitters.js';
import { goOn, turnNow } from './wick.js';

/* the top of the tower at Greywatch: where you have come up, looking at whoever lies along its west wall (world/ninth.js: written out, for no land is there as this is read) */
const ROOFTOP = { look: null, y: 172 }; { const c = Math.cos(0.3), s = Math.sin(0.3), at = (u, w) => [-310 + u * c + w * s, -332 - u * s + w * c], a = at(-0.95, -7.3), b = at(-2.86, -8.0); ROOFTOP.look = [a[0], a[1], Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))]; }
/* (what the errand's own file does is asked for when a link opens: it is a file that comes late, game/late-all.js) */
const went = () => { const a = (S.c.sit || {})['aoife:went']; if (!a) sit('aoife:went', 'mill'); };

export const wickJumps = ({ seasoned, facing }) => {
  /* told some days since: six, and the rider has not come yet; or eight, for him */
  const after = (said, day = 3) => { seasoned(); S.w.day = 9; S.w.wick = { said, day, hour: 10, north: false }; sit('wat:asked'); setStage('till_theyre_back', 100); if (said === 'sell') sit('wat:ifsell'); turnNow(); };
  /* and Ashenmoor burned since: Wat has made ready, you have been to see it, and gone, and this is the visit after (`n` steps on; world/wickafter.js) */
  const burned = (said, n = 2) => {
    seasoned(); S.w.flags.burned = true; S.c.quests.the_rubbing = { s: 100, n: 0 }; S.w.day = 9;
    if (said) { S.w.wick = { said, day: 1, hour: 10, north: true }; sit('wat:asked'); sit('wat:met'); S.c.quests.till_theyre_back = { s: 100, n: 0 }; }
    turnNow(); for (let i = 0; i < n; i++) { goOn(); if (S.w.wick && i < n - 1) S.w.wick.seen = S.w.wick.met = true; }
  };
  return {
    'wick-stable': { name: 'Hearthwick: Wat and the nine horses', what: 'The inn’s yard at Hearthwick in the morning. Every stall has a horse in it, three more stand in the shut paddock behind you, and most were left by riders who have not come back. Wat, the stablemaster, goes down the row with a bucket. Talk to him: he asks you what to do with them, and your answer cannot be taken back. The mill’s wheel is broken.', hour: 9.2, zone: 'deepwood',
      say: 'Talk to Wat, in the stable. Oda keeps the inn, across the yard.', at: facing(361.4, 363.4, 366.2, 362), setup() { seasoned(); S.w.day = 1; } },
    'wick-sold': { name: 'Hearthwick a week after: sold', what: 'You told Wat to sell. The mill’s wheel, before you, has new boards on it and turns. Up in the town, in the yard behind the inn, six stalls are swept and empty, the paddock’s gate stands open, and the trader by the road sells bread for next to nothing.', hour: 10.2, zone: 'deepwood',
      say: 'Look at the wheel, then find Wat in the stable behind the inn.', at: facing(288, 411, 291.4, 424), setup() { after('sell'); } },
    'wick-kept': { name: 'Hearthwick a week after: kept', what: 'You told Wat to keep them. The nine horses are all still there and eating; his own old grey is gone from the rail and its collar hangs on the nail. The mill’s wheel is still broken, and the trader by the road asks a great deal for bread.', hour: 10.2, zone: 'deepwood',
      say: 'Find Wat in the stable. Then look at the mill, down the lane by the brook.', at: facing(351.2, 357.9, 349.2, 362.6), setup() { after('keep'); } },
    'wick-after-sold': { name: 'Hearthwick after the fire: sold', what: 'Ashenmoor has burned, and you had told Wat to sell. Four who got out have stopped here. Each is taking it in a different way. In the stable Mira kneels at a stall’s door and Tom sits at the back of the next one. In the inn, across the yard, Nessa is behind the bar and Barnaby at the long table. You killed the thing in the square: tell them. Go well away and come back, and they say something else.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Mira and Tom in the stable, then find Nessa and Barnaby in the inn.', at: facing(361.6, 364.6, 367.4, 363.6), setup() { burned('sell'); } },
    'wick-after-washed': { name: 'Hearthwick after the fire: washed', what: 'The same four in the same places, some days later. They have washed, and have on clothes that the town has lent them: a gown each for Mira and Nessa from Oda, a shirt and coat each for Tom and Barnaby from Wat. They came out of Ashenmoor black with soot and in burned clothes, and that does not come back.', hour: 10.2, zone: 'deepwood',
      say: 'See Mira and Tom in the stable, then Nessa and Barnaby in the inn.', at: facing(361.6, 364.6, 367.4, 363.6), setup() { burned('sell'); S.w.wick.came = 5; S.w.wick.seen = S.w.wick.washed = true; } },
    'wick-after-kept': { name: 'Hearthwick after the fire: kept', what: 'Ashenmoor has burned, and you had told Wat to keep the horses. Four who got out are riding through: eight horses stand on a rope on the north road, below the inn, with Barnaby and Nessa up on the first two, Mira going along the line, and Tom at its end. This is the one time they are met. Go well away and come back, and they have gone.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to the four on the north road. Wat is in the stable, behind the inn.', at: facing(341.5, 389.5, 334, 384.6), setup() { burned('keep'); } },
    'wick-after-ready': { name: 'Hearthwick after the fire: the horses lent', what: 'The visit before: Ashenmoor has burned, and you have come back up the road. Wat has eight horses roped in a line down the yard, with their tags on, to take over the pass to anybody who cannot walk. Go well away and come back, and four people from Ashenmoor are on the north road with them.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Wat, at the head of the horses.', at: facing(354.4, 382.6, 357, 379), setup() { burned('keep', 1); } },
    'wick-after-never': { name: 'Hearthwick after the fire: Wat never answered', what: 'Ashenmoor has burned, and you had never said a word to Wat. All nine horses stand in the stable and the paddock as they did, and nobody from Ashenmoor is here.', hour: 10.2, zone: 'deepwood',
      say: 'Look along the stalls. Wat still has his question.', at: facing(361.6, 364.6, 367.4, 363.6), setup() { burned(null); } },
    /* the quiet rider (Session 3940; world/wickrider.js), a week after either answer */
    'wick-rider-sold': { name: 'Hearthwick: a rider comes back, sold', what: 'A week after you told Wat to sell. One of the riders has come back on foot for his mare. He stands at her empty stall, and Wat counts coins into his hand. He is here this once.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to the rider, then to Wat beside him.', at: facing(363.4, 355.4, 366.5, 353.4), setup() { after('sell', 1); goOn(); } },
    'wick-rider-kept': { name: 'Hearthwick: a rider comes back, kept', what: 'A week after you told Wat to keep the horses. One of the riders has come back on foot, and is in the last stall with his mare. He says he will be off in the morning. He is there every day.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to the rider in the last stall, and to Wat. Wait a day and talk to them again.', at: facing(365.9, 354.9, 369, 353.2), setup() { after('keep', 1); goOn(); } },
    /* the rest of the town (Session 3962): one a person, and the lanterns */
    'wick-sorcha': { name: 'Hearthwick: Sorcha and her tags', what: 'The front room of the inn at Hearthwick, in the morning. Sorcha, the inn’s girl, sits by a wall of hooks with a hatbox on her knee. Each hook has half a tag on it for something somebody has left behind. Ask about the one with no name: it starts a small quest. You have twenty gold for Oda, who sells what she knows.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Sorcha, by the hooks. Then ask Oda who left number nine.', at: facing(342.6, 372.6, 345.6, 373.05), setup() { seasoned(); S.w.day = 1; S.c.gold = Math.max(S.c.gold, 20); sit('oda:met'); } },
    'wick-child': { name: 'Hearthwick: who number nine is', what: 'The top of the ruined tower at Greywatch, over the outlaws’ yard. Somebody is lying along the wall with half a loaf. You have met Sorcha, who has a tag with no name, and Aoife the miller.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to whoever is lying by the wall. Ask what you should tell people.', at: ROOFTOP.look, y: ROOFTOP.y, setup() { seasoned(); S.w.day = 1; sit('sorcha:met'); sit('sorcha:nine'); sit('aoife:met'); sit('oda:met'); setStage('tag_nine', 10); } },
    'wick-aoife': { name: 'Hearthwick: Aoife the miller', what: 'The mill on the brook, its wheel broken. Aoife, the miller, grinds by hand at the door, and shouts out of habit. You have been up the tower and met her eldest, who asked you not to say so. Tell her or not.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Aoife, at the stone by the door.', at: facing(305.4, 422.2, 302, 422.8), setup() { seasoned(); S.w.day = 1; sit('sorcha:met'); sit('sorcha:nine'); sit('ninth:met'); sit('ninth:tag'); sit('ninth:mother'); give('half_tag_nine', 1, true); setStage('tag_nine', 30); } },
    'wick-aoife-home': { name: 'Hearthwick: Aoife, and somebody home', what: 'The mill again, after you told Wat to sell and told Aoife where her eldest was. The wheel turns, and there is somebody in a floury apron on the bench by the wall, sewing up a sack.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Aoife, then say something to her eldest.', at: facing(306.2, 425.2, 302, 426), setup() { after('sell'); for (const k of ['sorcha:met', 'sorcha:nine', 'ninth:met', 'ninth:tag', 'ninth:mother', 'aoife:met']) sit(k); S.c.quests.tag_nine = { s: 100, n: 0 }; sit('aoife:told', 7); went(); } },
    'wick-hild': { name: 'Hearthwick: Hild the mason', what: 'The graveyard on the rise west of the brook, a week after you told Wat to sell. Hild, who cuts the stones, sits before one with nothing on it. Beside it another lies on its face in the grass: she cut a name for a man who then came back and read it.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Hild, before the blank stone.', at: facing(237.6, 407.2, 238.6, 410.4), setup() { after('sell', 1); goOn(); } },
    'wick-godric': { name: 'Hearthwick: Godric the trader', what: 'The trader’s counter on the road at Hearthwick, after you told Wat to sell. Godric has a coat over his arm and says all of it was honestly come by. Seven more hang on the stall by the market cross. There is a pair of boots on the counter.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Godric. Ask whose boots those are.', at: facing(336.6, 393.9, 335.4, 397.4), setup() { after('sell'); } },
    'wick-lanterns': { name: 'Hearthwick at dusk: a lantern for each', what: 'The road through Hearthwick at dusk, before the inn, after you told Wat to keep the horses. Nine lanterns are lit on the window sills along the road, four of them here. Each has a tag on it.', hour: 18.4, zone: 'deepwood',
      say: 'Go up to a window and read the tag on its lantern.', at: facing(346.5, 388.5, 338, 377), setup() { after('keep'); } },
    /* the street itself (Session 3980; world/wickstreet.js) */
    'wick-noon': { name: 'Hearthwick at noon: sold', what: 'Noon at the market cross in Hearthwick, a week after you told Wat to sell. A woman keeps the stall and sells you what is on it. Beside her somebody holds one of Godric’s coats up against himself and hangs it back. Others go by with water and sacks, and nod to one another.', hour: 11.75, zone: 'deepwood',
      say: 'Watch the man by the coats. Then buy something at the stall.', at: facing(347.2, 391.4, 343.6, 395.8), setup() { after('sell'); S.c.gold = Math.max(S.c.gold, 60); } },
    'wick-dusk': { name: 'Hearthwick at dusk: the lanterns are lit', what: 'Before the inn at Hearthwick as it gets dark, after you told Wat to keep the horses. An old man and his dog come along the road, and he lights the nine lanterns on the window sills, one after another.', hour: 16.76, zone: 'deepwood',
      say: 'Wait for the old man, then follow him west.', at: facing(349.5, 385.8, 343, 378.4), setup() { after('keep'); } },
    'wick-late': { name: 'Hearthwick late: sold', what: 'Nine at night in the yard of the inn at Hearthwick, after you told Wat to sell. Two men stand talking by the side door, with a dog. The lamps down the street are lit.', hour: 21, zone: 'deepwood',
      say: 'Walk round the front of the inn and down the road.', at: facing(354.4, 377, 349.5, 372.4), setup() { after('sell'); } },
    'wick-west': { name: 'Hearthwick: the west houses', what: 'Mid-morning at the houses over the brook, after you told Wat to keep the horses. There is washing out, three horses’ blankets among it, a woman bringing water, a child swinging on a gate, and a door that stands open at noon.', hour: 10.6, zone: 'deepwood',
      say: 'Go up through the gate.', at: facing(272.4, 366, 277.5, 358), setup() { after('keep'); } },
    /* Dunstan (Session 3940; world/dunstan.js): before the fire, on the way back from it, and after he has been told */
    'wick-smith': { name: 'Hearthwick: Dunstan the smith', what: 'The smithy on the road at Hearthwick, in the morning. Dunstan, whom Bram taught, is at the anvil. There is something on the bench beside him, and he covers it as you speak to him. Ask him things in any order: leave, and talk to him again.', hour: 9.4, zone: 'deepwood',
      say: 'Talk to Dunstan, at the anvil.', at: facing(365.9, 393.9, 366.2, 397.6), setup() { seasoned(); S.w.day = 1; } },
    'wick-smith-told': { name: 'Hearthwick: Dunstan, who has not been told', what: 'The same smithy, after Ashenmoor has burned. You have met Dunstan before, and he asked you to tell Bram the tongs are done. They are out on the bench, he has stopped work, and you carry Bram’s hammer.', hour: 10.2, zone: 'deepwood',
      say: 'Talk to Dunstan. Nobody has told him.', at: facing(365.9, 393.9, 366.2, 397.6), setup() { burned('sell'); for (const k of ['met', 'cloth', 'from', 'who', 'rivet', 'asked']) sit('dunstan:' + k); give('forge_hammer', 1, true); } },
    'wick-smith-after': { name: 'Hearthwick: Dunstan, afterwards', what: 'The visit after he was told. He is at work, and the tongs hang on the wall behind him, by themselves.', hour: 10.2, zone: 'deepwood',
      say: 'Look at the wall behind the anvil, then talk to him.', at: facing(365.9, 393.9, 366.2, 397.6), setup() { burned('sell'); sit('dunstan:met'); sit('dunstan:cloth'); sit('dunstan:dead'); } },
  };
};
